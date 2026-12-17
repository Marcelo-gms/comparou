import { Fragment, Suspense } from "react";
import { Pagination } from "@/components/Pagination";
import { TrackEvent } from "@/components/Analytics";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { TelegramBanner } from "@/components/TelegramBanner";
import { getFilterOptions, getOffers, PER_PAGE, SORTS, type SortKey } from "@/lib/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Posição (após quantos cards) do banner do Telegram no meio da listagem. */
const MID_BANNER_AFTER = 8;

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <TelegramBanner variant="hero" source="topo" />

      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand sm:text-3xl">
            Compare preços. <span className="text-brand-orange">Economize de verdade!</span>
          </h1>
          <p className="mt-2 max-w-2xl text-zinc-600">
            Comparamos preços entre lojas parceiras e mostramos se o desconto é real. Filtre por loja ou categoria e
            encontre o menor preço.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <Suspense fallback={<OffersSkeleton />}>
          <Offers searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Offers({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sortParam = first(sp.sort);
  const filters = {
    q: first(sp.q),
    store: first(sp.store),
    category: first(sp.category),
    sort: (sortParam && sortParam in SORTS ? sortParam : "desconto") as SortKey,
    page: Number(first(sp.page)) || 1,
  };

  const [{ items, total, page, pages }, options] = await Promise.all([getOffers(filters), getFilterOptions()]);
  const origin = filters.q ? "busca" : filters.category ? "categoria" : filters.store ? "loja" : "home";

  return (
    <div className="space-y-6">
      {filters.q && <TrackEvent event="busca" params={{ termo: filters.q, total_resultados: total }} />}
      <form method="get" action="/" className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-5">
        <input
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Buscar produto"
          aria-label="Buscar produto"
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm sm:col-span-2"
        />
        <select
          name="store"
          defaultValue={filters.store ?? ""}
          aria-label="Loja"
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as lojas</option>
          {options.stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          name="category"
          defaultValue={filters.category ?? ""}
          aria-label="Categoria"
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as categorias</option>
          {options.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            name="sort"
            defaultValue={filters.sort}
            aria-label="Ordenar por"
            className="min-w-0 flex-1 rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          >
            {Object.entries(SORTS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
            Filtrar
          </button>
        </div>
      </form>

      <p className="text-sm text-zinc-500">
        {total === 0
          ? "Nenhuma oferta encontrada."
          : `${total} oferta${total > 1 ? "s" : ""}${filters.q ? ` para "${filters.q}"` : ""}`}
      </p>

      {items.length === 0 ? (
        <EmptyState hasFilters={Boolean(filters.q || filters.store || filters.category)} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((product, i) => (
            <Fragment key={product.id}>
              <ProductCard product={product} position={(page - 1) * PER_PAGE + i + 1} origin={origin} />
              {i === MID_BANNER_AFTER - 1 && items.length > MID_BANNER_AFTER && (
                <TelegramBanner variant="inline" source="meio-listagem" />
              )}
            </Fragment>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        pages={pages}
        params={{
          q: filters.q,
          store: filters.store,
          category: filters.category,
          sort: filters.sort === "desconto" ? undefined : filters.sort,
        }}
      />
    </div>
  );
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-zinc-600">
        {hasFilters
          ? "Nada por aqui com esses filtros. Tente outra busca."
          : "Ainda não há ofertas sincronizadas. Rode `npm run sync` para buscar produtos na Lomadee."}
      </div>
      <TelegramBanner variant="inline" source="vazio" />
    </div>
  );
}

function OffersSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-16 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
