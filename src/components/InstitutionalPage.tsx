import Link from "next/link";
import type { ReactNode } from "react";

/** Moldura das páginas institucionais (Sobre, Contato, Privacidade, Termos). */
export function InstitutionalPage({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="mb-4 text-sm text-zinc-500" aria-label="Navegação">
        <Link href="/" className="hover:text-orange-700">
          Início
        </Link>
        {" / "}
        <span>{title}</span>
      </nav>
      <article className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-brand">{title}</h1>
        {updatedAt && <p className="mt-2 text-sm text-zinc-500">Última atualização: {updatedAt}</p>}
        <div className="mt-6 space-y-4 leading-relaxed text-zinc-700 [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-zinc-900 [&_li]:mt-1 [&_strong]:text-zinc-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          {children}
        </div>
      </article>
    </div>
  );
}
