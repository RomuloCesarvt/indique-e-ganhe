/**
 * Teto "redondo" do eixo vertical, para as marcas do eixo serem números fáceis
 * de ler (0, 5, 10 — e não 0, 3,5, 7). Sempre >= o maior valor e divisível em
 * duas metades inteiras, porque o eixo mostra 0, metade e topo.
 */
export function niceCeiling(max: number) {
  if (!Number.isFinite(max) || max <= 0) return 2;
  if (max <= 2) return 2;
  if (max <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    const candidate = factor * magnitude;
    if (candidate >= max && Number.isInteger(candidate / 2)) return candidate;
  }
  return 10 * magnitude;
}

/** Variação percentual entre dois períodos; `null` quando não há base para comparar. */
export function percentChange(current: number, previous: number) {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
