/**
 * Consultas do site (somente leitura).
 * Cada uma começa com `await io()`: avisa o Next (Cache Components) que segue
 * I/O por requisição, já que o driver do MySQL lê o relógio internamente.
 */
import { cache } from "react";
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { PLACEHOLDER_STORE_NAME, VISIBLE_PRODUCT } from "./visibility";

export const SORTS = {
  desconto: { label: "Maior desconto", orderBy: [{ discountPct: "desc" }, { updatedAt: "desc" }] },
  "menor-preco": { label: "Menor preço", orderBy: [{ priceCents: "asc" }] },
  "maior-preco": { label: "Maior preço", orderBy: [{ priceCents: "desc" }] },
  recentes: { label: "Mais recentes", orderBy: [{ createdAt: "desc" }] },
} satisfies Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput[] }>;

export type SortKey = keyof typeof SORTS;

export interface OfferFilters {
  q?: string;
  store?: string;
  category?: string;
  sort?: SortKey;
  page?: number;
}

export const PER_PAGE = 24;

export async function getOffers(f: OfferFilters) {
  await io();
  const where: Prisma.ProductWhereInput = {
    available: true,
    ...VISIBLE_PRODUCT,
    ...(f.q ? { name: { contains: f.q } } : {}),
    ...(f.store ? { storeId: f.store } : {}),
    ...(f.category ? { category: f.category } : {}),
  };
  const page = Math.max(f.page ?? 1, 1);
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { store: { select: { name: true, logoUrl: true } } },
      orderBy: SORTS[f.sort ?? "desconto"].orderBy,
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.product.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(Math.ceil(total / PER_PAGE), 1) };
}

export type OfferListItem = Awaited<ReturnType<typeof getOffers>>["items"][number];

/** Lojas e categorias com produtos disponíveis, para os filtros. */
export async function getFilterOptions() {
  await io();
  const [stores, categories] = await Promise.all([
    prisma.store.findMany({
      where: { products: { some: { available: true, ...VISIBLE_PRODUCT } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.groupBy({
      by: ["category"],
      where: { available: true, ...VISIBLE_PRODUCT, category: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { category: "desc" } },
      take: 30,
    }),
  ]);
  return {
    stores,
    categories: categories.map((c) => c.category).filter((c): c is string => Boolean(c)),
  };
}

/** Deduplicado por requisição: usado em generateMetadata e na página. */
export const getProductBySlug = cache(async (slug: string) => {
  await io();
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      store: true,
      priceHistory: { orderBy: { recordedAt: "asc" }, take: 120 },
    },
  });
  // Loja não aprovada no canal: a página não existe para o público.
  return product && product.store.name !== PLACEHOLDER_STORE_NAME ? product : null;
});

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

const STOPWORDS = new Set(["de", "da", "do", "com", "para", "e", "o", "a", "em", "kit", "novo"]);

/**
 * Mesmo produto (ou muito parecido) em outras lojas: compara pelas
 * primeiras palavras relevantes do nome.
 */
export async function getComparableOffers(product: ProductDetail, take = 6) {
  await io();
  const words = product.name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ""))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w.toLowerCase()))
    .slice(0, 3);
  if (!words.length) return [];

  return prisma.product.findMany({
    where: {
      id: { not: product.id },
      available: true,
      ...VISIBLE_PRODUCT,
      AND: words.map((w) => ({ name: { contains: w } })),
    },
    include: { store: { select: { name: true, logoUrl: true } } },
    orderBy: { priceCents: "asc" },
    take,
  });
}

export async function getRelatedOffers(product: ProductDetail, take = 8) {
  await io();
  if (!product.category) return [];
  return prisma.product.findMany({
    where: { id: { not: product.id }, available: true, ...VISIBLE_PRODUCT, category: product.category },
    include: { store: { select: { name: true, logoUrl: true } } },
    orderBy: [{ discountPct: "desc" }],
    take,
  });
}

export async function getStoreCoupons(storeId: string, take = 3) {
  await io();
  return prisma.coupon.findMany({
    where: { storeId, status: "onTime", OR: [{ endAt: null }, { endAt: { gt: new Date() } }] },
    orderBy: [{ isHighlight: "desc" }, { updatedAt: "desc" }],
    take,
  });
}
