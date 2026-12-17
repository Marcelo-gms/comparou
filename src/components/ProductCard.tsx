import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { formatBRL } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { TelegramIcon } from "./TelegramIcon";

export interface ProductCardData {
  id: number;
  slug: string;
  name: string;
  imageUrl: string | null;
  priceCents: number;
  listPriceCents: number | null;
  discountPct: number;
  store: { name: string };
}

interface ProductCardProps {
  product: ProductCardData;
  /** Posição na listagem (1 = primeiro), para medir cliques por posição. */
  position?: number;
  /** De onde veio o clique: home, busca, categoria, loja, produto_relacionado. */
  origin?: string;
}

export function ProductCard({ product, position, origin = "home" }: ProductCardProps) {
  const href = `/produto/${product.slug}`;
  // Lido pelo listener de <Analytics /> em qualquer um dos links do card.
  const ev = {
    "data-ev": "clique_card_produto",
    "data-produto_id": product.id,
    "data-produto_nome": product.name,
    "data-loja": product.store.name,
    "data-preco": (product.priceCents / 100).toFixed(2),
    "data-posicao": position,
    "data-pagina_origem": origin,
  };
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={href} {...ev} className="relative block aspect-square bg-white p-4">
        <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full" />
        {product.discountPct > 0 && (
          <span className="absolute top-3 left-3 rounded-full bg-orange-600 px-2.5 py-1 text-xs font-bold text-white">
            -{product.discountPct}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 border-t border-zinc-100 p-4">
        <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">{product.store.name}</p>
        <Link href={href} {...ev} className="line-clamp-2 min-h-10 text-sm font-medium text-zinc-900 hover:text-orange-700">
          {product.name}
        </Link>

        <div className="mt-auto">
          {product.listPriceCents && (
            <p className="text-xs text-zinc-400 line-through">{formatBRL(product.listPriceCents)}</p>
          )}
          <p className="text-xl font-extrabold text-zinc-900">{formatBRL(product.priceCents)}</p>
        </div>

        <Link
          href={href}
          {...ev}
          className="mt-1 rounded-xl bg-orange-600 px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-orange-700"
        >
          Ver oferta
        </Link>
        <a
          href={publicEnv.telegramLink}
          target="_blank"
          rel="noopener noreferrer"
          data-cta="card"
          data-ev="clique_telegram"
          data-local="card"
          data-produto_id={product.id}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 px-3 py-2 text-center text-xs font-semibold text-[#1b8cc2] transition hover:bg-sky-50"
        >
          <TelegramIcon className="h-4 w-4" />
          Criar alerta de preço / Entrar no grupo VIP
        </a>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div className="aspect-square bg-zinc-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 rounded bg-zinc-100" />
        <div className="h-4 rounded bg-zinc-100" />
        <div className="h-6 w-1/2 rounded bg-zinc-100" />
        <div className="h-9 rounded-xl bg-zinc-100" />
      </div>
    </div>
  );
}
