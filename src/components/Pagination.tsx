import Link from "next/link";

export function Pagination({
  page,
  pages,
  params,
}: {
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;

  const hrefFor = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `/?${qs}` : "/";
  };

  const linkCls = "rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100";
  return (
    <nav className="flex items-center justify-center gap-3" aria-label="Paginação">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className={linkCls} rel="prev">
          ← Anterior
        </Link>
      )}
      <span className="text-sm text-zinc-500">
        Página {page} de {pages}
      </span>
      {page < pages && (
        <Link href={hrefFor(page + 1)} className={linkCls} rel="next">
          Próxima →
        </Link>
      )}
    </nav>
  );
}
