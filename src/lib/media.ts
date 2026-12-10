/**
 * Consultas para a API de mídia (somente leitura).
 * Usada pela automação de redes sociais em /api/media/offers.
 */
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { formatBRL } from "./format";
import { publicEnv } from "./env";
import { SORTS, type SortKey } from "./queries";

export interface MediaOfferQuery {
  limit: number;
  sort: SortKey;
  category?: string;
  store?: string;
  minDiscount: number;
}

export async function getMediaOffers(q: MediaOfferQuery) {
  await io();
  const where: Prisma.ProductWhereInput = {
    available: true,
    discountPct: { gte: q.minDiscount },
    ...(q.category ? { category: q.category } : {}),
    ...(q.store ? { storeId: q.store } : {}),
  };
  const products = await prisma.product.findMany({
    where,
    include: { store: { select: { name: true } } },
    orderBy: SORTS[q.sort].orderBy,
    take: q.limit,
  });

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    store: p.store.name,
    priceCents: p.priceCents,
    priceBRL: formatBRL(p.priceCents),
    listPriceCents: p.listPriceCents,
    listPriceBRL: p.listPriceCents ? formatBRL(p.listPriceCents) : null,
    discountPct: p.discountPct,
    imageUrl: p.imageUrl,
    siteUrl: `${publicEnv.siteUrl}/produto/${p.slug}`,
    affiliateUrl: p.shortUrl,
    updatedAt: p.updatedAt.toISOString(),
  }));
}
