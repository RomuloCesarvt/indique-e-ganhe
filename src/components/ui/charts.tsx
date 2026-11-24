import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./primitives";

/**
 * Gráficos do painel, em HTML/CSS puro — sem biblioteca externa.
 *
 * Todos são de série única, então usam um só tom da marca (verde) e dispensam
 * legenda: o rótulo de cada barra já diz o que ela é. Os números ficam em cor
 * de texto, nunca na cor do dado.
 */

/* ------------------------------------------------------------- Stat tile */

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = false,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  /** Destaca o cartão principal da linha em verde profundo. */
  accent?: boolean;
  /** Se informado, o bloco inteiro leva à tela daquele número. */
  href?: string;
}) {
  const className = cx(
    "relative block overflow-hidden rounded-2xl p-5 shadow-soft",
    accent ? "bg-forest-900 text-white" : "border border-ink-300/80 bg-white",
    href &&
      "transition-all hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-500",
    href && !accent && "hover:border-forest-300",
  );
  const body = (
    <>
      {accent && (
        <div
          aria-hidden
          className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sun-500/20 blur-2xl"
        />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <p className={cx("text-sm", accent ? "text-forest-200" : "text-ink-500")}>
          {label}
        </p>
        {icon && (
          <span
            className={cx(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              accent ? "bg-white/10 text-sun-300" : "bg-sand-100 text-forest-600",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p
        className={cx(
          // Valores em reais ("R$ 12.500,00") não podem ser cortados: quebram em vez de vazar.
          "relative mt-3 font-display text-2xl leading-tight tracking-tight tabular-nums [overflow-wrap:anywhere] 2xl:text-3xl",
          accent ? "text-white" : "text-forest-900",
        )}
      >
        {value}
      </p>
      {hint && (
        <p
          className={cx(
            "relative mt-1.5 text-xs",
            accent ? "text-forest-200" : "text-ink-500",
          )}
        >
          {hint}
        </p>
      )}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/* ----------------------------------------------------------------- Funil */

/**
 * Funil de conversão: barras horizontais ordenadas pela etapa.
 * A rampa vai do claro ao escuro conforme o lead avança — a intensidade
 * acompanha o progresso, não o valor.
 */
const FUNNEL_SHADES = [
  "bg-brand-300",
  "bg-brand-400",
  "bg-brand-500",
  "bg-brand-600",
  "bg-brand-700",
];

export function FunnelChart({
  steps,
}: {
  steps: Array<{ label: string; value: number; hint?: string }>;
}) {
  const top = Math.max(...steps.map((s) => s.value), 1);

  return (
    <ol className="space-y-4">
      {steps.map((step, index) => {
        const pct = (step.value / top) * 100;
        const share = steps[0]?.value
          ? Math.round((step.value / steps[0].value) * 100)
          : 0;
        return (
          <li key={step.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink-700">{step.label}</span>
              <span className="text-sm tabular-nums text-ink-500">
                <span className="font-semibold text-forest-900">{step.value}</span>
                {index > 0 && <span className="ml-1.5 text-xs">({share}%)</span>}
              </span>
            </div>
            <div className="h-3 w-full rounded-r-[4px] bg-ink-100" title={step.hint}>
              <div
                className={cx(
                  "h-3 rounded-r-[4px] transition-[width]",
                  FUNNEL_SHADES[index % FUNNEL_SHADES.length],
                )}
                style={{ width: `${Math.max(pct, step.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* --------------------------------------------------------- Colunas / dia */

/**
 * Indicações por dia. Rotulamos apenas o pico; os demais valores aparecem no
 * tooltip ao passar o mouse, para não poluir o gráfico.
 */
export function DailyColumns({
  points,
  emptyLabel = "Nenhuma indicação no período.",
}: {
  points: Array<{ label: string; fullLabel: string; value: number }>;
  emptyLabel?: string;
}) {
  const top = Math.max(...points.map((p) => p.value), 0);

  if (top === 0) {
    return <p className="py-10 text-center text-sm text-ink-500">{emptyLabel}</p>;
  }

  // Rotulamos um pico só: se vários dias empatam no topo, o primeiro leva o
  // número e os demais ficam para o tooltip.
  const peakIndex = points.findIndex((point) => point.value === top);

  return (
    <div>
      {/* `items-stretch` (padrão) é essencial: as colunas precisam ocupar toda a
          altura da faixa para que a altura percentual de cada barra valha. */}
      <div className="flex h-40 gap-[2px] border-b border-ink-200">
        {points.map((point, index) => {
          const pct = (point.value / top) * 100;
          const isPeak = index === peakIndex;
          return (
            <div
              key={point.fullLabel}
              className="group relative flex flex-1 flex-col justify-end"
            >
              {isPeak && point.value > 0 && (
                <span className="mb-1 text-center text-[10px] font-semibold tabular-nums text-ink-700">
                  {point.value}
                </span>
              )}
              <div
                className="mx-auto w-full max-w-[24px] rounded-t-[4px] bg-brand-500 transition-colors group-hover:bg-forest-700"
                style={{ height: `${Math.max(pct, point.value > 0 ? 4 : 0)}%` }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-forest-950 px-2 py-1 text-[11px] text-white group-hover:block">
                {point.fullLabel}: <b className="tabular-nums">{point.value}</b>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-ink-400">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- Barra em tabela */

/** Barra fina usada dentro de tabelas de ranking. */
export function InlineBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-1.5 w-full min-w-16 rounded-r-[4px] bg-ink-100">
      <div
        className="h-1.5 rounded-r-[4px] bg-brand-600"
        style={{ width: `${Math.max(pct, value > 0 ? 3 : 0)}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------ Lista de barras */

/**
 * Barras horizontais para comparar grandezas entre categorias nomeadas (ex:
 * origem das indicações). Série única: um só tom, e o nome de cada linha já
 * identifica a barra — sem legenda e sem cor por categoria.
 */
export function BarList({
  items,
}: {
  items: Array<{ label: string; value: number; caption?: string }>;
}) {
  const top = Math.max(...items.map((item) => item.value), 1);
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <ul className="space-y-4">
      {items.map((item) => {
        const pct = (item.value / top) * 100;
        const share = total ? Math.round((item.value / total) * 100) : 0;
        return (
          <li key={item.label} title={`${item.label}: ${item.value} (${share}%)`}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink-700">{item.label}</span>
              <span className="text-sm tabular-nums text-ink-500">
                <span className="font-semibold text-forest-900">{item.value}</span>
                <span className="ml-1.5 text-xs">({share}%)</span>
              </span>
            </div>
            <div className="h-3 w-full rounded-r-[4px] bg-ink-100">
              <div
                className="h-3 rounded-r-[4px] bg-brand-600"
                style={{ width: `${Math.max(pct, item.value > 0 ? 2 : 0)}%` }}
              />
            </div>
            {item.caption && <p className="mt-1 text-xs text-ink-500">{item.caption}</p>}
          </li>
        );
      })}
    </ul>
  );
}
