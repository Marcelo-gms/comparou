import { formatBRL } from "@/lib/format";
import { dayFmt, formatCheckedAt, priceWindow, type PriceWindowInput } from "@/lib/price-history";

/** Histórico de preço dos últimos 30 dias (SVG renderizado no servidor). */
export function PriceHistoryChart(props: PriceWindowInput) {
  const { series, min, max, periodLabel, lastChange } = priceWindow(props);
  const checked = formatCheckedAt(props.checkedAt);

  if (min === max) {
    return (
      <div className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">
        <p className="text-base font-semibold text-brand">
          Preço estável em {formatBRL(props.currentCents)} desde {dayFmt.format(lastChange)}
        </p>
        <p className="mt-1">
          Registramos cada mudança de preço. Última verificação na loja: {checked}.
        </p>
      </div>
    );
  }

  const W = 640;
  const H = 180;
  const PAD = 24;
  const t0 = series[0].recordedAt.getTime();
  const t1 = series[series.length - 1].recordedAt.getTime();
  const span = Math.max(t1 - t0, 1);
  const range = Math.max(max - min, 1);
  const x = (d: Date) => PAD + ((d.getTime() - t0) / span) * (W - PAD * 2);
  const y = (c: number) => PAD + (1 - (c - min) / range) * (H - PAD * 2);

  // Linha em degraus: o preço vale até a próxima mudança.
  let d = `M ${x(series[0].recordedAt)} ${y(series[0].priceCents)}`;
  for (let i = 1; i < series.length; i++) {
    d += ` H ${x(series[i].recordedAt)} V ${y(series[i].priceCents)}`;
  }

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 p-3">
          <dt className="text-xs text-emerald-800">Menor {periodLabel}</dt>
          <dd className="font-bold text-emerald-800 tabular-nums">{formatBRL(min)}</dd>
        </div>
        <div className="rounded-xl bg-zinc-50 p-3">
          <dt className="text-xs text-zinc-500">Preço atual</dt>
          <dd className="font-bold text-brand tabular-nums">{formatBRL(props.currentCents)}</dd>
        </div>
        <div className="rounded-xl bg-zinc-50 p-3">
          <dt className="text-xs text-zinc-500">Maior {periodLabel}</dt>
          <dd className="font-bold text-zinc-700 tabular-nums">{formatBRL(max)}</dd>
        </div>
      </dl>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Histórico de preço ${periodLabel}`}>
        <line x1={PAD} x2={W - PAD} y1={y(min)} y2={y(min)} stroke="#a7f3d0" strokeDasharray="4 4" />
        <path d={d} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinejoin="round" />
        {series.map((p, i) => (
          <circle key={i} cx={x(p.recordedAt)} cy={y(p.priceCents)} r="3.5" fill="var(--color-brand)">
            <title>{`${dayFmt.format(p.recordedAt)}: ${formatBRL(p.priceCents)}`}</title>
          </circle>
        ))}
        <text x={PAD} y={H - 4} fontSize="11" fill="#71717a">
          {dayFmt.format(series[0].recordedAt)}
        </text>
        <text x={W - PAD} y={H - 4} fontSize="11" fill="#71717a" textAnchor="end">
          {dayFmt.format(series[series.length - 1].recordedAt)}
        </text>
      </svg>
      <p className="text-xs text-zinc-500">Última verificação na loja: {checked}.</p>
    </div>
  );
}
