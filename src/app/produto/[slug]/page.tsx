import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CouponCode } from "@/components/CouponCode";
import { PriceHistoryChart } from "@/components/PriceHistoryChart";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { ShareButtons } from "@/components/ShareButtons";
import { TelegramIcon } from "@/components/TelegramIcon";
import { publicEnv } from "@/lib/env";
import { formatBRL, truncate } from "@/lib/format";
import { buildDeepLink } from "@/lib/lomadee";
import { formatCheckedAt, priceWindow } from "@/lib/price-history";
import {
  getComparableOffers,
  getProductBySlug,
  getRelatedOffers,
  getStoreCoupons,
  getVariants,
  type ProductDetail,
} from "@/lib/queries";
import { variantLabels } from "@/lib/variants";

type Params = Promise<{ slug: string }>;

const couponDateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produto não encontrado", robots: { index: false } };

  const price = formatBRL(product.priceCents);
  const off = product.discountPct > 0 ? ` (-${product.discountPct}%)` : "";
  const title = `${truncate(product.name, 60)} por ${price}${off}`;
  const description = truncate(
    `${product.name} por ${price} na ${product.store.name}${off}. Compare preços, veja o histórico e receba alertas de queda de preço.`,
    160,
  );
  const url = `/produto/${product.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: product.imageUrl ? [{ url: product.imageUrl, alt: product.name }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ProductPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <ProductView params={params} />
      </Suspense>
    </div>
  );
}

async function ProductView({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [variants, comparable, coupons] = await Promise.all([
    getVariants(product),
    getComparableOffers(product),
    getStoreCoupons(product.storeId),
  ]);
  const related = await getRelatedOffers(
    product,
    variants.map((v) => v.id),
  );
  const labels = variantLabels(variants.map((v) => v.name));
  const history = {
    points: product.priceHistory,
    before: product.priceBefore,
    since: product.historySince,
    currentCents: product.priceCents,
    checkedAt: product.lastSyncedAt,
    trackedSince: product.createdAt,
  };
  const { lowestInWindow } = priceWindow(history);
  const checkedAt = formatCheckedAt(product.lastSyncedAt);
  const codedCoupons = coupons.filter((c) => c.code);

  // mdasc identifica a origem do clique nos relatórios da Lomadee.
  const buyUrl = buildDeepLink(product.productUrl, "site_produto");

  return (
    <div className="space-y-10">
      <JsonLd product={product} />

      <nav className="text-sm text-zinc-500" aria-label="Navegação">
        <Link href="/" className="hover:text-brand">
          Ofertas
        </Link>
        {product.category && (
          <>
            {" / "}
            <Link href={`/?category=${encodeURIComponent(product.category)}`} className="hover:text-brand">
              {product.category}
            </Link>
          </>
        )}
      </nav>

      <section className="grid gap-8 rounded-2xl border border-zinc-200 bg-white p-6 md:grid-cols-2">
        <div className="relative aspect-square">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full" />
          {product.discountPct > 0 && (
            <span className="absolute top-0 left-0 rounded-full bg-brand-orange px-3 py-1 text-sm font-bold text-white">
              -{product.discountPct}%
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <p className="text-sm text-zinc-500">
              Vendido por <span className="font-semibold text-zinc-700">{product.store.name}</span>
            </p>
            <h1 className="mt-1 text-2xl leading-tight font-bold text-zinc-900">{product.name}</h1>
          </div>

          {/* O "comprovante": preço e, abaixo da linha, de onde ele vem. */}
          <div className="rounded-2xl border border-brand/15 bg-brand/[0.03] p-5">
            {lowestInWindow && (
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
                    clipRule="evenodd"
                  />
                </svg>
                Menor preço em 30 dias
              </p>
            )}
            <p className="text-4xl font-extrabold tracking-tight text-brand tabular-nums">
              {formatBRL(product.priceCents)}
            </p>
            {product.listPriceCents && product.discountPct > 0 && (
              <p className="mt-1 text-sm text-zinc-600">
                <span className="text-zinc-400 line-through tabular-nums">{formatBRL(product.listPriceCents)}</span>{" "}
                <span className="font-semibold text-emerald-700">
                  economia de {formatBRL(product.listPriceCents - product.priceCents)} ({product.discountPct}%)
                </span>
              </p>
            )}
            <div className="mt-4 border-t border-dashed border-brand/25 pt-3 text-xs leading-relaxed text-zinc-500">
              {product.listPriceCents && product.discountPct > 0 ? (
                <p>Preço riscado informado pela loja na verificação de {checkedAt}.</p>
              ) : null}
              <p>Preço verificado na loja em {checkedAt}. Pode mudar a qualquer momento.</p>
            </div>
          </div>

          {variants.length > 1 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-zinc-800">{variants.length} opções nesta loja</p>
              <ul className="flex flex-wrap gap-2">
                {variants.map((v, i) => {
                  const current = v.id === product.id;
                  return (
                    <li key={v.id}>
                      <Link
                        href={`/produto/${v.slug}`}
                        aria-current={current ? "page" : undefined}
                        data-ev="clique_variante"
                        data-produto_id={v.id}
                        data-produto_nome={v.name}
                        data-loja={product.store.name}
                        data-preco={(v.priceCents / 100).toFixed(2)}
                        data-pagina_origem="produto"
                        className={`flex flex-col rounded-xl border px-3 py-1.5 text-sm transition-colors ${
                          current
                            ? "border-brand bg-brand/5 font-semibold text-brand"
                            : "border-zinc-200 text-zinc-700 hover:border-brand/50"
                        }`}
                      >
                        <span>{labels[i]}</span>
                        <span className="text-xs tabular-nums opacity-80">{formatBRL(v.priceCents)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {codedCoupons.length > 0 && (
            <div className="rounded-xl border border-dashed border-brand-orange/50 bg-orange-50 p-3 text-sm">
              <p className="font-semibold text-zinc-800">Cupons da {product.store.name}</p>
              <ul className="mt-2 space-y-3">
                {codedCoupons.map((c) => (
                  <CouponCode
                    key={c.id}
                    code={c.code!}
                    name={c.name}
                    validity={c.endAt ? `válido até ${couponDateFmt.format(c.endAt)}` : "sem validade informada"}
                    store={product.store.name}
                    productId={product.id}
                  />
                ))}
              </ul>
            </div>
          )}

          <a
            href={buyUrl}
            target="_blank"
            rel="nofollow sponsored noopener"
            data-ev="clique_ir_loja"
            data-produto_id={product.id}
            data-produto_nome={product.name}
            data-loja={product.store.name}
            data-preco={(product.priceCents / 100).toFixed(2)}
            data-pagina_origem="produto"
            className="rounded-xl bg-brand-orange px-6 py-3.5 text-center text-lg font-bold text-white transition-colors hover:bg-[#de6800] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Ir para a loja
          </a>
          <p className="-mt-3 text-center text-xs text-zinc-500">Link de afiliado, sem custo extra para você.</p>

          <a
            href={publicEnv.telegramLink}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="produto-alerta"
            data-ev="clique_telegram"
            data-local="produto-alerta"
            data-produto_id={product.id}
            className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 transition-colors hover:bg-sky-100"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#229ED9] text-white">
              <TelegramIcon />
            </span>
            <span>
              <span className="block font-semibold text-zinc-900">Criar alerta de preço / Entrar no grupo VIP</span>
              <span className="block text-sm text-zinc-600">
                Avisamos no Telegram quando este e outros produtos baixarem de preço.
              </span>
            </span>
          </a>
        </div>
      </section>

      <ShareButtons url={`${publicEnv.siteUrl}/produto/${product.slug}`} title={product.name} productId={product.id} />

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold text-zinc-900">Histórico de preço</h2>
        <PriceHistoryChart {...history} />
      </section>

      {comparable.length > 0 && (
        <section>
          <h2 className="mb-1 text-lg font-bold text-zinc-900">O mesmo produto em outras lojas</h2>
          <p className="mb-4 text-sm text-zinc-500">Mesmo modelo, do menor para o maior preço.</p>
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left text-zinc-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Loja</th>
                  <th className="px-4 py-2 font-medium">Produto</th>
                  <th className="px-4 py-2 text-right font-medium">Preço</th>
                </tr>
              </thead>
              <tbody>
                {comparable.map((o) => (
                  <tr key={o.id} className="border-t border-zinc-100">
                    <td className="px-4 py-3 font-medium text-zinc-800">{o.store.name}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/produto/${o.slug}`}
                        data-ev="clique_comparacao"
                        data-produto_id={o.id}
                        data-produto_nome={o.name}
                        data-loja={o.store.name}
                        data-preco={(o.priceCents / 100).toFixed(2)}
                        data-pagina_origem="produto"
                        className="line-clamp-1 text-zinc-600 hover:text-brand"
                      >
                        {o.name}
                      </Link>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold tabular-nums ${o.priceCents < product.priceCents ? "text-emerald-700" : "text-zinc-900"}`}
                    >
                      {formatBRL(o.priceCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {product.description && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="mb-3 text-lg font-bold text-zinc-900">Descrição</h2>
          <p className="max-w-prose text-sm leading-relaxed whitespace-pre-line text-zinc-700">
            {truncate(product.description, 2000)}
          </p>
        </section>
      )}

      {related.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold text-zinc-900">Ofertas relacionadas</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} position={i + 1} origin="produto_relacionado" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Dados estruturados (schema.org/Product) para rich results no Google. */
function JsonLd({ product }: { product: ProductDetail }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.imageUrl ?? undefined,
    description: product.description ? truncate(product.description, 500) : undefined,
    category: product.category ?? undefined,
    offers: {
      "@type": "Offer",
      url: `${publicEnv.siteUrl}/produto/${product.slug}`,
      priceCurrency: "BRL",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: product.store.name },
    },
  };
  return (
    <script
      type="application/ld+json"
      // `<` escapado para não fechar a tag script com conteúdo vindo da API.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
