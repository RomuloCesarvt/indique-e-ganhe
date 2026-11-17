import { describe, expect, it } from "vitest";
import { cleanText, fail, isValidCPF, isValidEmail, isValidPhone, succeed } from "./validation";

describe("cleanText (limite de tamanho nas entradas públicas)", () => {
  it("tira os espaços das pontas e corta no máximo", () => {
    expect(cleanText("  Ana Paula  ", 140)).toBe("Ana Paula");
    expect(cleanText("a".repeat(5000), 140)).toHaveLength(140);
  });

  it("aceita o que não é texto (campo ausente do formulário)", () => {
    expect(cleanText(null, 10)).toBe("");
    expect(cleanText(undefined, 10)).toBe("");
    expect(cleanText(42, 10)).toBe("42");
  });

  it("corta depois de tirar os espaços, para não gastar o limite com eles", () => {
    expect(cleanText("   " + "b".repeat(200), 10)).toBe("b".repeat(10));
  });
});

describe("isValidCPF", () => {
  it("aceita um CPF válido, com ou sem máscara", () => {
    expect(isValidCPF("52998224725")).toBe(true);
    expect(isValidCPF("529.982.247-25")).toBe(true);
  });

  it("recusa dígito verificador errado", () => {
    expect(isValidCPF("52998224726")).toBe(false);
    expect(isValidCPF("52998224715")).toBe(false);
  });

  it("recusa sequências repetidas, que passam na conta mas não existem", () => {
    for (const digit of "0123456789") expect(isValidCPF(digit.repeat(11))).toBe(false);
  });

  it("recusa tamanho errado e vazio", () => {
    expect(isValidCPF("123")).toBe(false);
    expect(isValidCPF("")).toBe(false);
    expect(isValidCPF(null)).toBe(false);
    expect(isValidCPF(undefined)).toBe(false);
  });
});

describe("isValidPhone", () => {
  it("aceita fixo (10 dígitos) e celular (11) com DDD", () => {
    expect(isValidPhone("1433211234")).toBe(true);
    expect(isValidPhone("(14) 99188-4926")).toBe(true);
  });

  it("recusa número sem DDD ou com dígitos a mais", () => {
    expect(isValidPhone("991884926")).toBe(false);
    expect(isValidPhone("551499188492600")).toBe(false);
    expect(isValidPhone("")).toBe(false);
  });
});

describe("isValidEmail", () => {
  it("aceita endereços comuns", () => {
    expect(isValidEmail("nome@empresa.com.br")).toBe(true);
    expect(isValidEmail("  nome@empresa.com  ")).toBe(true);
  });

  it("recusa vazio, sem arroba, sem domínio e com espaço", () => {
    for (const value of ["", "nome", "nome@", "@empresa.com", "nome@empresa", "no me@empresa.com"]) {
      expect(isValidEmail(value)).toBe(false);
    }
    expect(isValidEmail(null)).toBe(false);
  });
});

describe("resultado das ações", () => {
  it("fail devolve ok:false com mensagem e erros por campo", () => {
    expect(fail("Algo falhou", { cpf: "CPF inválido." })).toEqual({
      ok: false,
      message: "Algo falhou",
      errors: { cpf: "CPF inválido." },
    });
  });

  it("succeed devolve ok:true, com mensagem opcional", () => {
    expect(succeed()).toEqual({ ok: true, message: undefined });
    expect(succeed("Pronto")).toEqual({ ok: true, message: "Pronto" });
  });
});
