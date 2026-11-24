import { describe, expect, it } from "vitest";
import { niceCeiling, percentChange } from "./chart-scale";
import { buildDailySeries, countBetween } from "./stats";
import { vi } from "vitest";

vi.mock("./prisma", () => ({ default: {} }));

describe("niceCeiling (topo do eixo)", () => {
  it("nunca fica abaixo do maior valor e divide em metades inteiras", () => {
    for (const max of [1, 2, 3, 4, 5, 6, 7, 9, 11, 13, 19, 23, 37, 48, 51, 99, 101, 240, 999]) {
      const top = niceCeiling(max);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(Number.isInteger(top / 2)).toBe(true);
    }
  });

  it("escolhe números fáceis de ler", () => {
    expect(niceCeiling(3)).toBe(4);
    expect(niceCeiling(7)).toBe(10);
    expect(niceCeiling(13)).toBe(20);
    expect(niceCeiling(23)).toBe(50);
    expect(niceCeiling(48)).toBe(50);
    expect(niceCeiling(240)).toBe(250);
  });

  it("série vazia ou zerada ainda tem eixo", () => {
    expect(niceCeiling(0)).toBe(2);
    expect(niceCeiling(Number.NaN)).toBe(2);
  });
});

describe("percentChange", () => {
  it("calcula a variação", () => {
    expect(percentChange(30, 20)).toBe(50);
    expect(percentChange(10, 20)).toBe(-50);
  });

  it("sem período anterior não inventa porcentagem", () => {
    expect(percentChange(10, 0)).toBeNull();
  });
});

describe("série diária e período anterior", () => {
  const now = new Date(2026, 10, 24, 15, 0); // 24/11/2026
  const day = (d: number, m = 10) => new Date(2026, m, d, 10, 0);

  it("tem um ponto por dia, terminando hoje", () => {
    // Janela de 30 dias terminando em 24/11: de 26/10 a 24/11.
    const series = buildDailySeries([day(24), day(24), day(1), day(20, 9)], 30, now);
    expect(series).toHaveLength(30);
    expect(series.at(-1)?.value).toBe(2);
    expect(series.reduce((sum, p) => sum + p.value, 0)).toBe(3); // 01/11 entra; 20/10 fica fora
  });

  it("período anterior = os 30 dias antes dos últimos 30", () => {
    // últimos 30 dias: 26/10 a 24/11; anteriores: 26/09 a 25/10
    const dates = [day(24), day(26, 9), day(25, 9), day(26, 8), day(25, 8)];
    expect(countBetween(dates, 60, 30, now)).toBe(2); // 25/10 e 26/09
  });
});
