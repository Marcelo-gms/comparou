import Image from "next/image";
import Link from "next/link";
import { publicEnv } from "@/lib/env";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:gap-6">
        <Link href="/" className="shrink-0" aria-label={`${publicEnv.siteName}: página inicial`}>
          {/* Celular: só o ícone, para sobrar espaço para a busca. */}
          <Image
            src="/brand/logo-icon.png"
            alt={publicEnv.siteName}
            width={285}
            height={144}
            loading="eager"
            className="h-9 w-auto sm:hidden"
          />
          <Image
            src="/brand/logo-horizontal.png"
            alt={publicEnv.siteName}
            width={828}
            height={144}
            loading="eager"
            className="hidden h-10 w-auto sm:block"
          />
        </Link>
        <form action="/" method="get" role="search" className="flex min-w-0 flex-1">
          <label htmlFor="header-search" className="sr-only">
            Buscar produtos
          </label>
          <input
            id="header-search"
            name="q"
            type="search"
            placeholder="Busque um produto: celular, air fryer, TV..."
            className="w-full min-w-0 rounded-l-full border border-r-0 border-zinc-300 bg-zinc-50 px-4 py-2 text-sm outline-none focus:border-brand focus:bg-white"
          />
          <button
            type="submit"
            className="rounded-r-full bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Buscar
          </button>
        </form>
      </div>
    </header>
  );
}

/** CNPJ exibido no rodapé e nos dados estruturados da organização (layout.tsx). */
export const COMPANY_CNPJ = "69.951.654/0001-05";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-sm text-zinc-500 sm:flex-row sm:items-center">
        <Image
          src="/brand/logo-full.png"
          alt={`${publicEnv.siteName}: Compare preços. Economize de verdade!`}
          width={559}
          height={400}
          className="h-28 w-auto self-start"
        />
        <div className="max-w-2xl space-y-2">
          <p>
            Comparamos preços de lojas parceiras. Podemos receber comissão por compras feitas pelos links do site, sem
            custo extra para você. Preços e disponibilidade podem mudar a qualquer momento: confira na loja antes de
            comprar.
          </p>
          <p className="text-zinc-400">
            {publicEnv.siteName} · CNPJ {COMPANY_CNPJ}
          </p>
        </div>
      </div>
    </footer>
  );
}
