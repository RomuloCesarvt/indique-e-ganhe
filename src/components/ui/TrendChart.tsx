"use client";

import { useRef, useState } from "react";
import { niceCeiling } from "@/lib/chart-scale";

type Point = { label: string; fullLabel: string; value: number };

/**
 * Tendência diária em área: uma série, um tom (verde da marca), sem legenda —
 * o título do cartão diz o que é. Eixo discreto (0, metade e topo) e, ao passar
 * o mouse ou o dedo, uma linha-guia com o valor do dia. Os números ficam em
 * cor de texto; a cor é só do dado.
 */
export function TrendChart({
  points,
  height = 220,
  unit = ["indicação", "indicações"],
  emptyLabel = "Nenhuma indicação no período.",
}: {
  points: Point[];
  height?: number;
  unit?: [string, string];
  emptyLabel?: string;
}) {
  const plotRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(0, ...points.map((point) => point.value));
  if (points.length === 0 || max === 0) {
    return (
      <p className="flex items-center justify-center text-sm text-ink-500" style={{ height }}>
        {emptyLabel}
      </p>
    );
  }

  const top = niceCeiling(max);
  const last = points.length - 1;
  const x = (index: number) => (last === 0 ? 50 : (index / last) * 100);
  const y = (value: number) => 100 - (value / top) * 100;
  const line = smoothPath(points.map((point, index) => [x(index), y(point.value)]));
  const area = `${line} L100,100 L0,100 Z`;

  const pick = (clientX: number) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setActive(Math.round(ratio * last));
  };

  const activePoint = active === null ? null : points[active];
  const word = (value: number) => (value === 1 ? unit[0] : unit[1]);
  // O balão não pode sair do cartão: encosta à esquerda no início e à direita no fim.
  const tipAlign =
    active === null ? "" : x(active) < 15 ? "translate-x-0" : x(active) > 85 ? "-translate-x-full" : "-translate-x-1/2";

  return (
    <div>
      <div className="flex gap-3" style={{ height }}>
        {/* Eixo vertical: 0, metade e topo, em tinta discreta. */}
        <div className="relative w-7 shrink-0 text-right text-[11px] tabular-nums text-ink-400" aria-hidden>
          {[top, top / 2, 0].map((tick, index) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 50}%` }}>
              {Number.isInteger(tick) ? tick : tick.toFixed(1)}
            </span>
          ))}
        </div>

        <div
          ref={plotRef}
          className="relative flex-1 touch-pan-y"
          onMouseMove={(event) => pick(event.clientX)}
          onMouseLeave={() => setActive(null)}
          onTouchStart={(event) => pick(event.touches[0].clientX)}
          onTouchMove={(event) => pick(event.touches[0].clientX)}
          role="img"
          aria-label={`Gráfico de ${unit[1]} por dia, de ${points[0].fullLabel} a ${points[last].fullLabel}. Máximo de ${max} em um dia.`}
        >
          {/* Grade recessiva. */}
          {[0, 50, 100].map((pct) => (
            <div
              key={pct}
              aria-hidden
              className={pct === 100 ? "absolute inset-x-0 border-t border-ink-300" : "absolute inset-x-0 border-t border-dashed border-ink-200"}
              style={{ top: `${pct}%` }}
            />
          ))}

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#trend-fill)" className="text-brand-600" />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="text-brand-600"
            />
          </svg>

          {activePoint && active !== null && (
            <>
              <div aria-hidden className="pointer-events-none absolute inset-y-0 border-l border-forest-900/30" style={{ left: `${x(active)}%` }} />
              <div
                aria-hidden
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 ring-2 ring-white"
                style={{ left: `${x(active)}%`, top: `${y(activePoint.value)}%` }}
              />
              <div
                className={`pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-forest-950 px-2.5 py-1.5 text-xs text-white shadow-lift ${tipAlign}`}
                style={{ left: `${x(active)}%` }}
                aria-live="polite"
              >
                <span className="text-forest-200">{activePoint.fullLabel}</span>
                <span className="ml-2 font-semibold tabular-nums">
                  {activePoint.value} {word(activePoint.value)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Datas: início, meio e fim. */}
      <div className="ml-10 mt-2 flex justify-between text-[11px] text-ink-400" aria-hidden>
        <span>{points[0].label}</span>
        <span>{points[Math.floor(last / 2)].label}</span>
        <span>{points[last].label}</span>
      </div>

      <table className="sr-only">
        <caption>{unit[1]} por dia</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.fullLabel}>
              <th scope="row">{point.fullLabel}</th>
              <td>{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Curva suave que passa por todos os pontos sem inventar picos (interpolação
 * cúbica monótona, Fritsch–Carlson): entre dois dias, a linha nunca sobe acima
 * do maior nem desce abaixo do menor valor real.
 */
function smoothPath(pts: Array<[number, number]>) {
  if (pts.length < 3) return pts.map(([px, py], i) => `${i ? "L" : "M"}${px},${py}`).join(" ");
  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    slope.push((pts[i + 1][1] - pts[i][1]) / dx[i]);
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tangent.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  tangent.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangent[i] = t * a * slope[i];
      tangent[i + 1] = t * b * slope[i];
    }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    d += ` C${x0 + h},${y0 + tangent[i] * h} ${x1 - h},${y1 - tangent[i + 1] * h} ${x1},${y1}`;
  }
  return d;
}
