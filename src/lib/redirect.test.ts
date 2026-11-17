import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./redirect";

/**
 * Depois do login, `?next=` decide para onde a pessoa vai. Se aceitar qualquer
 * coisa que comece com "/", `//outro-site` leva o navegador para fora do site
 * (redirecionamento aberto, usado em golpes de "entre de novo").
 */
describe("safeRedirectPath", () => {
  it("aceita caminhos do próprio site, com consulta", () => {
    expect(safeRedirectPath("/admin")).toBe("/admin");
    expect(safeRedirectPath("/admin/leads?status=NEW&q=ana")).toBe("/admin/leads?status=NEW&q=ana");
    expect(safeRedirectPath("/")).toBe("/");
  });

  it("recusa endereço sem protocolo explícito (//host), que o navegador trata como outro site", () => {
    expect(safeRedirectPath("//evil.example")).toBe("/entrar");
    expect(safeRedirectPath("///evil.example")).toBe("/entrar");
  });

  it("recusa a barra invertida, que o navegador converte em barra", () => {
    expect(safeRedirectPath(String.raw`/\evil.example`)).toBe("/entrar");
    expect(safeRedirectPath(String.raw`/\/evil.example`)).toBe("/entrar");
  });

  it("recusa tabulação e quebra de linha, que o navegador remove antes de interpretar", () => {
    expect(safeRedirectPath("/\t/evil.example")).toBe("/entrar");
    expect(safeRedirectPath("/\n/evil.example")).toBe("/entrar");
    expect(safeRedirectPath("/\r/evil.example")).toBe("/entrar");
  });

  it("recusa URLs completas e esquemas perigosos", () => {
    expect(safeRedirectPath("https://evil.example")).toBe("/entrar");
    expect(safeRedirectPath("http://evil.example/admin")).toBe("/entrar");
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/entrar");
    expect(safeRedirectPath("data:text/html,x")).toBe("/entrar");
  });

  it("recusa vazio, ausente e texto que não é caminho", () => {
    expect(safeRedirectPath("")).toBe("/entrar");
    expect(safeRedirectPath(null)).toBe("/entrar");
    expect(safeRedirectPath(undefined)).toBe("/entrar");
    expect(safeRedirectPath("admin")).toBe("/entrar");
  });

  it("aceita um destino padrão diferente", () => {
    expect(safeRedirectPath("//evil.example", "/corretor")).toBe("/corretor");
  });

  it("mantém caminhos com barras codificadas, que continuam no site", () => {
    expect(safeRedirectPath("/%2F%2Fevil.example")).toBe("/%2F%2Fevil.example");
  });
});
