interface Point {
  priceCents: number;
  recordedAt: Date;
}

export interface PriceWindowInput {
  /** Mudanças de preço dentro da janela (o histórico só grava mudanças). */
  points: Point[];
  /** Último preço registrado antes da janela: vale no início dela. */
  before: Point | null;
  since: Date;
  currentCents: number;
  /** Última verificação na loja (sync). */
  checkedAt: Date;
  /** Desde quando acompanhamos o produto. */
  trackedSince: Date;
}

const TZ = "America/Sao_Paulo";
export const dayFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: TZ });
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

export function formatCheckedAt(d: Date): string {
  return dateTimeFmt.format(d).replace(", ", " às ");
}

/** Verificação mais antiga que isso não sustenta o selo "menor preço". */
const FRESH_MS = 36 * 3_600_000;

/** Série da janela (do início dela até a última verificação) e menor/maior preço. */
export function priceWindow(
  { points, before, since, currentCents, checkedAt, trackedSince }: PriceWindowInput,
  now = new Date(),
) {
  const start = before ? [{ priceCents: before.priceCents, recordedAt: since }] : [];
  const last = points.at(-1)?.recordedAt ?? since;
  const series = [
    ...start,
    ...points,
    { priceCents: currentCents, recordedAt: checkedAt > last ? checkedAt : last },
  ];
  const prices = series.map((p) => p.priceCents);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const fullWindow = trackedSince <= since;
  return {
    series,
    min,
    max,
    // Só é "menor em 30 dias" se acompanhamos os 30 dias, o preço já foi maior e a verificação é recente.
    lowestInWindow: fullWindow && min < max && currentCents === min && now.getTime() - checkedAt.getTime() < FRESH_MS,
    periodLabel: fullWindow ? "nos últimos 30 dias" : `desde ${dayFmt.format(trackedSince)}`,
    lastChange: points.at(-1)?.recordedAt ?? before?.recordedAt ?? trackedSince,
  };
}
