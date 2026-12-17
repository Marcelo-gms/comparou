import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PriceHistoryChart } from "@/components/PriceHistoryChart";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { TelegramIcon } from "@/components/TelegramIcon";
import { publicEnv } from "@/lib/env";
import { formatBRL, truncate } from "@/lib/format";
import { buildDeepLink } from "@/lib/lomadee";
import {
  getComparableOffers,
  getProductBySlug,
  getRelatedOffers,
  getStoreCoupons,
  type ProductDetail,
} from "@/lib/queries";

type Params = Promise<{ slug: string }>;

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

  const [comparable, related, coupons] = await Promise.all([
    getComparableOffers(product),
    getRelatedOffers(product),
    getStoreCoupons(product.storeId),
  ]);

  // mdasc identifica a origem do clique nos relatórios da Lomadee.
  const buyUrl = buildDeepLink(product.productUrl, "site_produto");

  return (
    <div className="space-y-10">
      <JsonLd product={product} />

      <nav className="text-sm text-zinc-500" aria-label="Navegação">
        <Link href="/" className="hover:text-orange-700">
          Ofertas
        </Link>
        {product.category && (
          <>
            {" / "}
            <Link href={`/?category=${encodeURIComponent(product.category)}`} className="hover:text-orange-700">
              {product.category}
            </Link>
          </>
        )}
      </nav>

      <section className="grid gap-8 rounded-2xl border border-zinc-200 bg-white p-6 md:grid-cols-2">
        <div className="relative aspect-square">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full" />
          {product.discountPct > 0 && (
            <span className="absolute top-0 left-0 rounded-full bg-orange-600 px-3 py-1 text-sm font-bold text-white">
              -{product.discountPct}%
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium tracking-wide text-zinc-500 uppercase">{product.store.name}</p>
          <h1 className="text-2xl font-bold text-zinc-900">{product.name}</h1>

          <div>
            {product.listPriceCents && (
              <p className="text-zinc-400 line-through">{formatBRL(product.listPriceCents)}</p>
            )}
            <p className="text-4xl font-extrabold text-zinc-900">{formatBRL(product.priceCents)}</p>
            {product.discountPct > 0 && (
              <p className="mt-1 text-sm font-semibold text-emerald-700">
                Economia de {formatBRL(product.listPriceCents! - product.priceCents)} ({product.discountPct}% off)
              </p>
            )}
          </div>

          {coupons.filter((c) => c.code).length > 0 && (
            <div className="rounded-xl border border-dashed border-orange-300 bg-orange-50 p-3 text-sm">
              <p className="font-semibold text-orange-800">Cupons da {product.store.name}</p>
              <ul className="mt-1 space-y-1">
                {coupons
                  .filter((c) => c.code)
                  .map((c) => (
                    <li key={c.id}>
                      <code className="rounded bg-white px-1.5 py-0.5 font-bold">{c.code}</code>{" "}
                      <span className="text-zinc-600">{c.name}</span>
                    </li>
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
            className="rounded-xl bg-orange-600 px-6 py-3.5 text-center text-lg font-bold text-white transition hover:bg-orange-700"
          >
            Ir para a loja
          </a>

          <a
            href={publicEnv.telegramLink}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="produto-alerta"
            data-ev="clique_telegram"
            data-local="produto-alerta"
            data-produto_id={product.id}
            className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 transition hover:bg-sky-100"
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

          <p className="text-xs text-zinc-400">
            Preço verificado em {product.lastSyncedAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.
            Pode mudar a qualquer momento.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Histórico de preço</h2>
        <PriceHistoryChart points={product.priceHistory} currentCents={product.priceCents} />
      </section>

      {comparable.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold">Compare em outras lojas</h2>
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left text-zinc-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Produto</th>
                  <th className="px-4 py-2 font-medium">Loja</th>
                  <th className="px-4 py-2 text-right font-medium">Preço</th>
                </tr>
              </thead>
              <tbody>
                {comparable.map((o) => (
                  <tr key={o.id} className="border-t border-zinc-100">
                    <td className="px-4 py-3">
                      <Link href={`/produto/${o.slug}`} className="line-clamp-1 hover:text-orange-700">
                        {o.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{o.store.name}</td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${o.priceCents < product.priceCents ? "text-emerald-700" : ""}`}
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
          <h2 className="mb-3 text-lg font-bold">Descrição</h2>
          <p className="text-sm leading-relaxed whitespace-pre-line text-zinc-700">
            {truncate(product.description, 2000)}
          </p>
        </section>
      )}

      {related.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold">Ofertas relacionadas</h2>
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
