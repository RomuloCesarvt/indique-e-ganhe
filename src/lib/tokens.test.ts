import { describe, expect, it } from "vitest";
import { newAccessToken, newCode, uniqueCode } from "./tokens";

describe("newCode (código público do indicador)", () => {
  it("tem prefixo, hífen e 5 caracteres legíveis", () => {
    expect(newCode("IN")).toMatch(/^IN-[2-9A-HJ-NP-Z]{5}$/);
    expect(newCode("CL")).toMatch(/^CL-/);
    expect(newCode("PA")).toMatch(/^PA-/);
  });

  it("nunca usa caracteres que se confundem ao ditar (0, O, 1, I)", () => {
    for (let i = 0; i < 300; i++) expect(newCode("IN").slice(3)).not.toMatch(/[01OI]/);
  });
});

describe("newAccessToken (link secreto da área)", () => {
  it("é longo, seguro para URL e não se repete", () => {
    const tokens = new Set(Array.from({ length: 200 }, () => newAccessToken()));
    expect(tokens.size).toBe(200);
    for (const token of tokens) {
      expect(token.length).toBeGreaterThanOrEqual(24);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    }
  });
});

describe("uniqueCode", () => {
  it("devolve o primeiro código livre", async () => {
    const code = await uniqueCode("IN", async () => false);
    expect(code).toMatch(/^IN-/);
  });

  it("tenta de novo enquanto o código já existir", async () => {
    let calls = 0;
    const code = await uniqueCode("IN", async () => ++calls < 3);
    expect(calls).toBe(3);
    expect(code).toMatch(/^IN-/);
  });

  it("desiste depois de 8 tentativas com erro claro", async () => {
    let calls = 0;
    await expect(
      uniqueCode("IN", async () => {
        calls += 1;
        return true;
      }),
    ).rejects.toThrow(/código único/);
    expect(calls).toBe(8);
  });
});
