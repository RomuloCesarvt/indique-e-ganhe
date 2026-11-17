import { describe, expect, it } from "vitest";
import {
  formatBRL,
  formatBRLShort,
  formatCPF,
  formatPhone,
  onlyDigits,
  slugify,
} from "./format";

// O Intl do pt-BR separa "R$" do número com um espaço não separável (U+00A0).
const nbsp = (text: string) => text.replace(/\u00a0/g, " ");

describe("formatPhone", () => {
  it("formata celular e fixo", () => {
    expect(formatPhone("14991884926")).toBe("(14) 99188-4926");
    expect(formatPhone("1433211234")).toBe("(14) 3321-1234");
  });

  it("devolve a entrada quando não reconhece e vazio quando não há valor", () => {
    expect(formatPhone("123")).toBe("123");
    expect(formatPhone(null)).toBe("");
    expect(formatPhone(undefined)).toBe("");
  });
});

describe("formatCPF", () => {
  it("formata 11 dígitos", () => {
    expect(formatCPF("52998224725")).toBe("529.982.247-25");
  });

  it("não mexe no que não tem 11 dígitos", () => {
    expect(formatCPF("5299")).toBe("5299");
    expect(formatCPF("")).toBe("");
  });
});

describe("onlyDigits", () => {
  it("tira tudo que não é número", () => {
    expect(onlyDigits("(14) 99188-4926")).toBe("14991884926");
    expect(onlyDigits(null)).toBe("");
  });
});

describe("slugify", () => {
  it("tira acentos e vira endereço de URL", () => {
    expect(slugify("Reserva dos Ramos")).toBe("reserva-dos-ramos");
    expect(slugify("Jardim dos Ipês III")).toBe("jardim-dos-ipes-iii");
    expect(slugify("  Mês do Cliente — Avaré!  ")).toBe("mes-do-cliente-avare");
  });

  it("limita o tamanho a 60 caracteres", () => {
    expect(slugify("a".repeat(100))).toHaveLength(60);
  });
});

describe("valores em reais", () => {
  it("formatBRL mostra os centavos", () => {
    expect(nbsp(formatBRL(1500))).toBe("R$ 1.500,00");
    expect(nbsp(formatBRL(0.5))).toBe("R$ 0,50");
  });

  it("formatBRLShort tira os centavos só quando o valor é inteiro", () => {
    expect(nbsp(formatBRLShort(500))).toBe("R$ 500");
    expect(nbsp(formatBRLShort(1000))).toBe("R$ 1.000");
    expect(nbsp(formatBRLShort(1250.5))).toBe("R$ 1.250,50");
  });
});
