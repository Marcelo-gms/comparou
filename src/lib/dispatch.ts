/**
 * Seleção e disparo de ofertas para o Telegram, com deduplicação:
 * - produto nunca enviado: vai se o desconto >= TELEGRAM_MIN_DISCOUNT;
 * - produto já enviado: só volta se o preço cair >= TELEGRAM_PRICE_DROP_PCT
 *   em relação ao último preço enviado com sucesso.
 */
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { publicEnv, telegramEnv } from "./env";
import { getShortAffiliateLink } from "./lomadee";
import { sendOffer, type OfferMessageInput } from "./telegram";
import { VISIBLE_PRODUCT } from "./visibility";

/** Nunca envia ao canal os produtos fictícios do seed de demonstração. */
export const NOT_DEMO = { NOT: { storeId: { startsWith: "demo-" } } } as const;

const DELAY_BETWEEN_POSTS_MS = 3_000; // canais aceitam ~20 msgs/min
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const productInclude = { store: true } as const;
type ProductWithStore = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export interface Candidate {
  product: ProductWithStore;
  reason: "new" | "price_drop";
  lastSentPriceCents?: number;
}

/** Ofertas elegíveis, das maiores para as menores descontos. */
export async function findCandidates(limit?: number): Promise<Candidate[]> {
  const env = telegramEnv();
  const max = limit ?? env.TELEGRAM_MAX_POSTS_PER_RUN;

  // Quedas de preço de produtos já enviados têm prioridade.
  const alreadySent = await prisma.product.findMany({
    where: { available: true, ...NOT_DEMO, ...VISIBLE_PRODUCT, telegramPosts: { some: { status: "SENT" } } },
    include: {
      ...productInclude,
      telegramPosts: { where: { status: "SENT" }, orderBy: { sentAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
    take: 500,
  });

  const drops: Candidate[] = [];
  for (const { telegramPosts, ...product } of alreadySent) {
    const last = telegramPosts[0];
    const threshold = last.priceCents * (1 - env.TELEGRAM_PRICE_DROP_PCT / 100);
    if (product.priceCents <= threshold) {
      drops.push({ product, reason: "price_drop", lastSentPriceCents: last.priceCents });
    }
  }
  drops.sort((a, b) => a.product.priceCents / a.lastSentPriceCents! - b.product.priceCents / b.lastSentPriceCents!);

  const remaining = Math.max(max - drops.length, 0);
  const fresh = remaining
    ? await prisma.product.findMany({
        where: {
          available: true,
          ...NOT_DEMO,
          ...VISIBLE_PRODUCT,
          discountPct: { gte: env.TELEGRAM_MIN_DISCOUNT },
          telegramPosts: { none: { status: "SENT" } },
        },
        include: productInclude,
        orderBy: [{ discountPct: "desc" }, { updatedAt: "desc" }],
        take: remaining,
      })
    : [];

  return [...drops.slice(0, max), ...fresh.map((product) => ({ product, reason: "new" as const }))];
}

async function activeCouponCode(storeId: string): Promise<string | null> {
  const coupon = await prisma.coupon.findFirst({
    where: {
      storeId,
      status: "onTime",
      code: { not: null },
      OR: [{ endAt: null }, { endAt: { gt: new Date() } }],
    },
    orderBy: [{ isHighlight: "desc" }, { updatedAt: "desc" }],
  });
  return coupon?.code ?? null;
}

/** Link curto de afiliado, cacheado no produto para não gastar requisições. */
async function affiliateLinkFor(product: ProductWithStore): Promise<string> {
  if (product.shortUrl) return product.shortUrl;
  const link = await getShortAffiliateLink(product.storeId, product.productUrl, "telegram");
  if (!link.includes("/deep/")) {
    await prisma.product.update({ where: { id: product.id }, data: { shortUrl: link.slice(0, 512) } });
  }
  return link;
}

export async function buildOfferMessage(c: Candidate): Promise<OfferMessageInput> {
  const p = c.product;
  return {
    name: p.name,
    priceCents: p.priceCents,
    listPriceCents: c.reason === "price_drop" ? (c.lastSentPriceCents ?? p.listPriceCents) : p.listPriceCents,
    discountPct: p.discountPct,
    storeName: p.store.name,
    couponCode: await activeCouponCode(p.storeId),
    affiliateUrl: await affiliateLinkFor(p),
    siteUrl: `${publicEnv.siteUrl}/produto/${p.slug}`,
    imageUrl: p.imageUrl,
    headline: c.reason === "price_drop" ? "PREÇO CAIU" : "OFERTA RELÂMPAGO",
  };
}

export async function sendCandidate(c: Candidate) {
  const message = await buildOfferMessage(c);
  try {
    const sent = await sendOffer(message);
    await prisma.telegramPost.create({
      data: { productId: c.product.id, priceCents: c.product.priceCents, status: "SENT", messageId: sent.message_id },
    });
    return { ok: true as const, productId: c.product.id, messageId: sent.message_id };
  } catch (err) {
    const error = (err as Error).message;
    await prisma.telegramPost.create({
      data: { productId: c.product.id, priceCents: c.product.priceCents, status: "FAILED", error },
    });
    return { ok: false as const, productId: c.product.id, error };
  }
}

/** Envia as melhores ofertas pendentes. */
export async function dispatchOffers(opts: { limit?: number; dryRun?: boolean } = {}) {
  const candidates = await findCandidates(opts.limit);
  if (opts.dryRun) {
    return { candidates: candidates.length, results: [], preview: await Promise.all(candidates.map(buildOfferMessage)) };
  }

  const results = [];
  for (const [i, c] of candidates.entries()) {
    if (i > 0) await sleep(DELAY_BETWEEN_POSTS_MS);
    results.push(await sendCandidate(c));
  }
  return { candidates: candidates.length, results };
}
