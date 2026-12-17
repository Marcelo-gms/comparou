/**
 * Consultas do site (somente leitura).
 * Cada uma começa com `await io()`: avisa o Next (Cache Components) que segue
 * I/O por requisição, já que o driver do MySQL lê o relógio internamente.
 */
import { cache } from "react";
import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { diversify, groupVariants, isSameModel, modelCodes } from "./variants";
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
  const sort = f.sort ?? "desconto";
  const page = Math.max(f.page ?? 1, 1);

  // Variantes (cor/voltagem) viram um card só: agrupa sobre a lista ordenada inteira.
  // shortcut: lê id/nome/loja de todos os filtrados a cada visita; acima de ~20 mil produtos, gravar o grupo no banco.
  const rows = await prisma.product.findMany({
    where,
    select: { id: true, name: true, storeId: true, category: true },
    orderBy: SORTS[sort].orderBy,
  });
  let groups = groupVariants(rows);
  // Na ordenação padrão, a mesma loja (e a mesma categoria, sem filtro de categoria) não ocupa mais de 2 posições seguidas.
  if (sort === "desconto" && !f.store) {
    groups = diversify(groups, ([p]) => (f.category ? [p.storeId] : [p.storeId, p.category ?? `#${p.id}`]));
  }

  const slice = groups.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const full = await prisma.product.findMany({
    where: { id: { in: slice.map((g) => g[0].id) } },
    include: { store: { select: { name: true, logoUrl: true } } },
  });
  const byId = new Map(full.map((p) => [p.id, p]));
  const items = slice.flatMap((g) => {
    const p = byId.get(g[0].id);
    return p ? [{ ...p, variantCount: g.length }] : [];
  });
  const total = groups.length;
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

export const HISTORY_DAYS = 30;

/** Deduplicado por requisição: usado em generateMetadata e na página. */
export const getProductBySlug = cache(async (slug: string) => {
  await io();
  const historySince = new Date(Date.now() - HISTORY_DAYS * 86_400_000);
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      store: true,
      // O histórico só grava mudanças de preço: a janela de 30 dias + o último preço antes dela.
      priceHistory: { where: { recordedAt: { gte: historySince } }, orderBy: { recordedAt: "asc" } },
    },
  });
  // Loja não aprovada no canal: a página não existe para o público.
  if (!product || product.store.name === PLACEHOLDER_STORE_NAME) return null;
  const priceBefore = await prisma.priceHistory.findFirst({
    where: { productId: product.id, recordedAt: { lt: historySince } },
    orderBy: { recordedAt: "desc" },
  });
  return { ...product, priceBefore, historySince };
});

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

/** Outras opções (cor, voltagem…) do mesmo produto na mesma loja, do menor preço ao maior. */
export async function getVariants(product: ProductDetail) {
  await io();
  const rows = await prisma.product.findMany({
    where: { storeId: product.storeId, available: true, ...VISIBLE_PRODUCT },
    select: { id: true, slug: true, name: true, storeId: true, priceCents: true },
  });
  if (!rows.some((r) => r.id === product.id)) rows.push(product);
  const group = groupVariants(rows).find((g) => g.some((r) => r.id === product.id)) ?? [];
  return group.length > 1 ? group.sort((a, b) => a.priceCents - b.priceCents) : [];
}

/**
 * O mesmo produto em outras lojas: mesmo código de modelo (BFR40PI, P32CRB…) e
 * nome parecido. Uma linha por loja (a mais barata), sem a loja atual.
 */
export async function getComparableOffers(product: ProductDetail, take = 6) {
  await io();
  const codes = modelCodes(product.name);
  if (!codes.length) return [];

  const rows = await prisma.product.findMany({
    where: {
      storeId: { not: product.storeId },
      available: true,
      ...VISIBLE_PRODUCT,
      OR: codes.map((c) => ({ name: { contains: c } })),
    },
    include: { store: { select: { name: true, logoUrl: true } } },
    orderBy: { priceCents: "asc" },
    take: 60,
  });
  const stores = new Set<string>();
  return rows
    .filter((r) => isSameModel(product.name, r.name) && !stores.has(r.storeId) && stores.add(r.storeId))
    .slice(0, take);
}

/** Mesma categoria, sem as variantes do produto atual e uma por grupo. */
export async function getRelatedOffers(product: ProductDetail, excludeIds: number[] = [], take = 8) {
  await io();
  if (!product.category) return [];
  const rows = await prisma.product.findMany({
    where: {
      id: { notIn: [product.id, ...excludeIds] },
      available: true,
      ...VISIBLE_PRODUCT,
      category: product.category,
    },
    include: { store: { select: { name: true, logoUrl: true } } },
    orderBy: [{ discountPct: "desc" }],
    take: take * 3,
  });
  return groupVariants(rows)
    .slice(0, take)
    .map((g) => ({ ...g[0], variantCount: g.length }));
}

export async function getStoreCoupons(storeId: string, take = 3) {
  await io();
  return prisma.coupon.findMany({
    where: { storeId, status: "onTime", OR: [{ endAt: null }, { endAt: { gt: new Date() } }] },
    orderBy: [{ isHighlight: "desc" }, { updatedAt: "desc" }],
    take,
  });
}
