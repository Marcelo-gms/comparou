import { formatBRL } from "@/lib/format";

interface Point {
  priceCents: number;
  recordedAt: Date;
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

/** Gráfico de linha do histórico de preços (SVG renderizado no servidor). */
export function PriceHistoryChart({ points, currentCents }: { points: Point[]; currentCents: number }) {
  // Acrescenta o ponto atual para a linha chegar até "hoje".
  const series = [...points, { priceCents: currentCents, recordedAt: new Date() }];
  const prices = series.map((p) => p.priceCents);
  const min = Math.min(...prices);
  const max = Math.max(...prices);

  const stats = (
    <dl className="grid grid-cols-3 gap-3 text-center">
      <div className="rounded-xl bg-emerald-50 p-3">
        <dt className="text-xs text-emerald-700">Menor preço</dt>
        <dd className="font-bold text-emerald-800">{formatBRL(min)}</dd>
      </div>
      <div className="rounded-xl bg-zinc-50 p-3">
        <dt className="text-xs text-zinc-500">Preço atual</dt>
        <dd className="font-bold text-zinc-900">{formatBRL(currentCents)}</dd>
      </div>
      <div className="rounded-xl bg-rose-50 p-3">
        <dt className="text-xs text-rose-700">Maior preço</dt>
        <dd className="font-bold text-rose-800">{formatBRL(max)}</dd>
      </div>
    </dl>
  );

  if (points.length < 2) {
    return (
      <div className="space-y-4">
        {stats}
        <p className="text-sm text-zinc-500">
          Começamos a acompanhar este preço em {dateFmt.format(points[0]?.recordedAt ?? new Date())}. O gráfico aparece
          assim que houver variação.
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
      {stats}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Histórico de preços">
        <line x1={PAD} x2={W - PAD} y1={y(min)} y2={y(min)} stroke="#d1fae5" strokeDasharray="4 4" />
        <path d={d} fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinejoin="round" />
        {series.map((p, i) => (
          <circle key={i} cx={x(p.recordedAt)} cy={y(p.priceCents)} r="3.5" fill="#ea580c">
            <title>{`${dateFmt.format(p.recordedAt)}: ${formatBRL(p.priceCents)}`}</title>
          </circle>
        ))}
        <text x={PAD} y={H - 4} fontSize="11" fill="#71717a">
          {dateFmt.format(series[0].recordedAt)}
        </text>
        <text x={W - PAD} y={H - 4} fontSize="11" fill="#71717a" textAnchor="end">
          hoje
        </text>
      </svg>
    </div>
  );
}
