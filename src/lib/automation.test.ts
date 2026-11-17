import { describe, expect, it, vi } from "vitest";

// automation.ts importa o banco e o Next; aqui só testamos as funções puras.
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("./prisma", () => ({ default: {} }));

import { formatDelay, renderTemplate } from "./automation";

describe("renderTemplate (mensagens da régua)", () => {
  it("troca {{variavel}} pelo valor", () => {
    const { text } = renderTemplate("Oi, {{nome}}! Você ganha {{premio}}.", { nome: "Ana", premio: "R$ 500" });
    expect(text).toBe("Oi, Ana! Você ganha R$ 500.");
  });

  it("devolve os valores na ordem em que aparecem (modelos da Meta numeram assim)", () => {
    const { ordered } = renderTemplate("{{indicado}} foi indicado por {{indicador}}", {
      indicador: "Carlos",
      indicado: "Marina",
    });
    expect(ordered).toEqual(["Marina", "Carlos"]);
  });

  it("aceita espaços e maiúsculas dentro das chaves", () => {
    expect(renderTemplate("{{ Nome }}", { nome: "Ana" }).text).toBe("Ana");
  });

  it("variável sem valor vira vazio, sem mostrar a chave crua ao cliente", () => {
    const { text, ordered } = renderTemplate("Desconto: {{desconto}}.", {});
    expect(text).toBe("Desconto: .");
    expect(ordered).toEqual([""]);
  });

  it("texto sem variáveis passa igual", () => {
    expect(renderTemplate("Olá!", {}).text).toBe("Olá!");
  });
});

describe("formatDelay", () => {
  it("descreve o atraso em linguagem natural", () => {
    expect(formatDelay(0)).toBe("Imediato");
    expect(formatDelay(30)).toBe("30 min depois");
    expect(formatDelay(60)).toBe("1 hora depois");
    expect(formatDelay(180)).toBe("3 horas depois");
    expect(formatDelay(1440)).toBe("1 dia depois");
    expect(formatDelay(4320)).toBe("3 dias depois");
  });
});
