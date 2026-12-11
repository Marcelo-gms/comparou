/**
 * Consultas para a API de mídia (somente leitura).
 * Usada pela automação de redes sociais em /api/media/offers.
 */
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { NOT_DEMO } from "./dispatch";
import { formatBRL } from "./format";
import { publicEnv } from "./env";
import { SORTS, type SortKey } from "./queries";
import { VISIBLE_PRODUCT } from "./visibility";

/** Pontos de histórico por produto (os mais recentes). */
const HISTORY_POINTS = 120;

export interface MediaOfferQuery {
  /** Um produto só. Ignora os outros filtros, menos a disponibilidade. */
  id?: number;
  limit: number;
  sort: SortKey;
  category?: string;
  store?: string;
  minDiscount: number;
}

/** Cupom vigente com código de cada loja, em uma consulta só. Destaques primeiro. */
async function activeCoupons(storeIds: string[]) {
  const coupons = await prisma.coupon.findMany({
    where: {
      storeId: { in: storeIds },
      status: "onTime",
      code: { not: null },
      OR: [{ endAt: null }, { endAt: { gt: new Date() } }],
    },
    select: { storeId: true, code: true, name: true },
    orderBy: [{ isHighlight: "desc" }, { updatedAt: "desc" }],
  });
  const byStore = new Map<string, { code: string; name: string }>();
  for (const c of coupons) {
    if (c.code && !byStore.has(c.storeId)) byStore.set(c.storeId, { code: c.code, name: c.name });
  }
  return byStore;
}

export async function getMediaOffers(q: MediaOfferQuery) {
  await io();
  const where: Prisma.ProductWhereInput = {
    available: true,
    ...NOT_DEMO,
    ...VISIBLE_PRODUCT,
    ...(q.id !== undefined
      ? { id: q.id }
      : {
          discountPct: { gte: q.minDiscount },
          ...(q.category ? { category: q.category } : {}),
          ...(q.store ? { storeId: q.store } : {}),
        }),
  };
  const products = await prisma.product.findMany({
    where,
    include: {
      store: { select: { name: true } },
      priceHistory: {
        select: { recordedAt: true, priceCents: true },
        orderBy: { recordedAt: "desc" },
        take: HISTORY_POINTS,
      },
    },
    orderBy: SORTS[q.sort].orderBy,
    take: q.limit,
  });

  const coupons = await activeCoupons([...new Set(products.map((p) => p.storeId))]);

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.category,
    store: p.store.name,
    storeId: p.storeId,
    priceCents: p.priceCents,
    priceBRL: formatBRL(p.priceCents),
    listPriceCents: p.listPriceCents,
    listPriceBRL: p.listPriceCents ? formatBRL(p.listPriceCents) : null,
    discountPct: p.discountPct,
    imageUrl: p.imageUrl,
    siteUrl: `${publicEnv.siteUrl}/produto/${p.slug}`,
    affiliateUrl: p.shortUrl,
    coupon: coupons.get(p.storeId) ?? null,
    /** Do mais antigo ao mais novo: um ponto por mudança de preço. */
    priceHistory: p.priceHistory.reverse().map((h) => ({
      recordedAt: h.recordedAt.toISOString(),
      priceCents: h.priceCents,
    })),
    /** Última vez que o preço foi confirmado na Lomadee. */
    lastSyncedAt: p.lastSyncedAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));
}
