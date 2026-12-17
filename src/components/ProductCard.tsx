import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { formatBRL, timeAgo } from "@/lib/format";
import { buildDeepLink } from "@/lib/lomadee";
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
  productUrl: string;
  lastSyncedAt: Date;
  store: { name: string };
  /** Quantas variantes (cor, voltagem…) o card representa. */
  variantCount?: number;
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
  // mdasc=site_card separa, nos relatórios da Lomadee, as compras que saíram direto do card.
  const buyUrl = buildDeepLink(product.productUrl, "site_card");
  const savings = product.listPriceCents && product.discountPct > 0 ? product.listPriceCents - product.priceCents : 0;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-colors hover:border-brand/40">
      <Link href={href} {...ev} className="relative block aspect-square bg-white p-4">
        <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full" />
        {product.discountPct > 0 && (
          <span className="absolute top-3 left-3 rounded-full bg-brand-orange px-2.5 py-1 text-xs font-bold text-white">
            -{product.discountPct}%
          </span>
        )}
        {(product.variantCount ?? 1) > 1 && (
          <span className="absolute bottom-3 left-3 rounded-full border border-brand/20 bg-white/95 px-2.5 py-1 text-xs font-semibold text-brand">
            {product.variantCount} opções
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 border-t border-zinc-100 p-4">
        <p className="text-xs font-medium text-zinc-500">{product.store.name}</p>
        <Link href={href} {...ev} className="line-clamp-2 min-h-10 text-sm font-medium text-zinc-900 hover:text-brand">
          {product.name}
        </Link>

        <div className="mt-auto">
          {savings > 0 && (
            <p className="text-xs text-zinc-400 line-through tabular-nums">{formatBRL(product.listPriceCents!)}</p>
          )}
          <p className="text-xl font-extrabold text-brand tabular-nums">{formatBRL(product.priceCents)}</p>
          {savings > 0 && (
            <p className="text-xs font-semibold text-emerald-700">
              economia de {formatBRL(savings)} ({product.discountPct}%)
            </p>
          )}
          <p className="mt-0.5 text-[11px] text-zinc-400">Verificado {timeAgo(product.lastSyncedAt)}</p>
        </div>

        <a
          href={buyUrl}
          target="_blank"
          rel="sponsored nofollow noopener"
          {...ev}
          data-ev="clique_ir_loja"
          className="mt-1 rounded-xl bg-brand-orange px-3 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-[#de6800]"
        >
          Ver na loja
        </a>
        <p className="-mt-1 text-center text-[11px] text-zinc-400">Link de afiliado, sem custo extra para você</p>
        <Link
          href={href}
          {...ev}
          className="rounded-xl border border-brand/30 px-3 py-2 text-center text-sm font-semibold text-brand transition-colors hover:bg-brand/5"
        >
          Ver detalhes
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
