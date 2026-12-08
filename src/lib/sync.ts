/**
 * Sincronização Lomadee -> MySQL.
 * Grava lojas, produtos (com histórico de preço) e cupons, servindo de cache
 * local para o site e de base para a deduplicação dos envios ao Telegram.
 */
import { prisma } from "./db";
import { lomadeeEnv } from "./env";
import { slugify } from "./format";
import { iterateProducts, listBrands, listCampaigns, normalizeProduct, type NormalizedProduct } from "./lomadee";

export interface SyncReport {
  stores: number;
  products: { created: number; updated: number; priceChanges: number; skipped: number };
  coupons: number;
  errors: string[];
}

/** Lojas parceiras. Cada página custa 1 req do limite geral (60/min). */
export async function syncStores(maxPages = 10): Promise<number> {
  let count = 0;
  for (let page = 1; page <= maxPages; page++) {
    const { data, pagination } = await listBrands({ page });
    for (const b of data ?? []) {
      const values = {
        name: b.name.slice(0, 191),
        slug: b.slug?.slice(0, 191) ?? null,
        logoUrl: b.logo ?? null,
        siteUrl: b.site ?? null,
        commission: b.commission?.value ?? null,
      };
      await prisma.store.upsert({ where: { id: b.id }, create: { id: b.id, ...values }, update: values });
      count++;
    }
    if (!data?.length || (pagination && page >= pagination.totalPages)) break;
  }
  return count;
}

/** Garante que a loja exista (produto de uma loja ainda não sincronizada). */
async function ensureStore(storeId: string) {
  await prisma.store.upsert({
    where: { id: storeId },
    create: { id: storeId, name: "Loja parceira" },
    update: {},
  });
}

async function uniqueSlug(name: string, externalId: string): Promise<string> {
  const base = slugify(name) || "produto";
  const suffix = slugify(externalId).slice(-10) || Math.random().toString(36).slice(2, 8);
  // Máximo de 191 caracteres (coluna indexada; ver schema.prisma).
  const slug = `${base.slice(0, 170)}-${suffix}`.slice(0, 191);
  const taken = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  return taken ? `${slug.slice(0, 180)}-${Date.now().toString(36)}` : slug;
}

async function saveProduct(p: NormalizedProduct, report: SyncReport["products"]) {
  const existing = await prisma.product.findUnique({
    where: { storeId_externalId: { storeId: p.storeId, externalId: p.externalId } },
    select: { id: true, priceCents: true, productUrl: true },
  });

  const data = {
    name: p.name,
    description: p.description,
    category: p.category,
    imageUrl: p.imageUrl,
    productUrl: p.productUrl,
    priceCents: p.priceCents,
    listPriceCents: p.listPriceCents,
    discountPct: p.discountPct,
    available: p.available,
    lastSyncedAt: new Date(),
  };

  if (!existing) {
    await ensureStore(p.storeId);
    await prisma.product.create({
      data: {
        ...data,
        externalId: p.externalId,
        storeId: p.storeId,
        slug: await uniqueSlug(p.name, p.externalId),
        priceHistory: { create: { priceCents: p.priceCents, listPriceCents: p.listPriceCents } },
      },
    });
    report.created++;
    return;
  }

  const priceChanged = existing.priceCents !== p.priceCents;
  await prisma.product.update({
    where: { id: existing.id },
    data: {
      ...data,
      // A URL do produto mudou: o link curto cacheado aponta para a antiga.
      ...(existing.productUrl !== p.productUrl ? { shortUrl: null } : {}),
      ...(priceChanged
        ? { priceHistory: { create: { priceCents: p.priceCents, listPriceCents: p.listPriceCents } } }
        : {}),
    },
  });
  report.updated++;
  if (priceChanged) report.priceChanges++;
}

/**
 * Produtos. Cada página (até 100 itens) custa 1 req do limite de 10/min,
 * então `terms × maxPages` acima de ~9 já implica esperar o rate limit.
 */
export async function syncProducts(opts: { terms?: string[]; maxPages?: number } = {}) {
  const env = lomadeeEnv();
  const terms =
    opts.terms ??
    (env.LOMADEE_SYNC_SEARCH_TERMS ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  const maxPages = opts.maxPages ?? env.LOMADEE_SYNC_MAX_PAGES;
  const report: SyncReport["products"] = { created: 0, updated: 0, priceChanges: 0, skipped: 0 };
  const errors: string[] = [];

  // Sem termos configurados: percorre o catálogo por cursor.
  const searches: (string | undefined)[] = terms.length ? terms : [undefined];

  for (const search of searches) {
    try {
      for await (const page of iterateProducts({ search, isAvailable: true, limit: 100 }, maxPages)) {
        for (const raw of page) {
          const p = normalizeProduct(raw);
          if (!p) {
            report.skipped++;
            continue;
          }
          try {
            await saveProduct(p, report);
          } catch (err) {
            report.skipped++;
            errors.push(`produto ${raw.id}: ${(err as Error).message}`);
          }
        }
      }
    } catch (err) {
      errors.push(`busca "${search ?? "catálogo"}": ${(err as Error).message}`);
    }
  }

  return { report, errors };
}

/** Cupons e ofertas vigentes. 1 req do limite geral por página. */
export async function syncCoupons(maxPages = 5): Promise<number> {
  let count = 0;
  for (let page = 1; page <= maxPages; page++) {
    const { data, meta } = await listCampaigns({
      page,
      types: ["GenericCoupon", "Offer"],
      status: ["onTime"],
    });
    for (const c of data) {
      await ensureStore(c.organizationId);
      const values = {
        storeId: c.organizationId,
        name: c.name.slice(0, 512),
        description: c.description ?? null,
        code: c.code?.slice(0, 191) ?? null,
        url: c.url ?? null,
        type: c.type,
        status: c.status,
        isHighlight: Boolean(c.isHighlight),
        startAt: c.period?.startAt ? new Date(c.period.startAt) : null,
        endAt: c.period?.endAt ? new Date(c.period.endAt) : null,
      };
      await prisma.coupon.upsert({ where: { id: c.id }, create: { id: c.id, ...values }, update: values });
      count++;
    }
    if (!data.length || (meta && page >= meta.totalPages)) break;
  }
  // Cupons que deixaram de vir como vigentes passam a "expired".
  await prisma.coupon.updateMany({
    where: { status: "onTime", endAt: { lt: new Date() } },
    data: { status: "expired" },
  });
  return count;
}

/** Sincronização completa: lojas, cupons e produtos. */
export async function syncAll(): Promise<SyncReport> {
  const errors: string[] = [];
  let stores = 0;
  let coupons = 0;

  try {
    stores = await syncStores();
  } catch (err) {
    errors.push(`lojas: ${(err as Error).message}`);
  }
  try {
    coupons = await syncCoupons();
  } catch (err) {
    errors.push(`cupons: ${(err as Error).message}`);
  }
  const { report, errors: productErrors } = await syncProducts();

  return { stores, coupons, products: report, errors: [...errors, ...productErrors] };
}
