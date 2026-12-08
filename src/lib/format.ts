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
