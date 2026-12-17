const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number): string {
  return brl.format(cents / 100);
}

/** Desconto inteiro (%) entre preço de tabela e preço atual; 0 se não houver. */
export function discountPct(priceCents: number, listPriceCents?: number | null): number {
  if (!listPriceCents || listPriceCents <= priceCents || priceCents <= 0) return 0;
  return Math.round(((listPriceCents - priceCents) / listPriceCents) * 100);
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

/** Remove tags HTML e normaliza espaços (descrições da API vêm em HTML). */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** "há 5 min", "há 3 h", "há 2 dias". */
export function timeAgo(date: Date, now = Date.now()): string {
  const min = Math.max(Math.round((now - date.getTime()) / 60_000), 1);
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "há 1 dia" : `há ${d} dias`;
}
