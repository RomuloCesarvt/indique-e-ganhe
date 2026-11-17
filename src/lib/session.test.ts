import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { isDemoLoginEnabled, isDemoSession } from "./session";

afterEach(() => vi.unstubAllEnvs());

/**
 * O atalho de demonstração dá acesso de ADMIN a quem enviar o cookie fixo.
 * Estes testes travam a regra que o impede em produção.
 */
describe("isDemoLoginEnabled", () => {
  it("fica ligado fora de produção", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isDemoLoginEnabled()).toBe(true);
  });

  it("fica desligado em produção por padrão", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoLoginEnabled()).toBe(false);
  });

  it("DEMO_MODE=true libera só em deploy que não seja a produção da Vercel", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(isDemoLoginEnabled()).toBe(true);
  });

  it("fora da Vercel, em produção, NÃO liga nem com DEMO_MODE=true (falha fechada)", () => {
    // Sem a variável VERCEL_ENV (outro provedor, servidor próprio, Docker) não dá
    // para saber que o deploy é de pré-visualização: o padrão tem de ser negar.
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("VERCEL_ENV", "");
    expect(isDemoLoginEnabled()).toBe(false);
  });

  it("NUNCA liga na produção da Vercel, nem com DEMO_MODE=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(isDemoLoginEnabled()).toBe(false);
  });
});

describe("isDemoSession", () => {
  it("reconhece só as duas chaves de demonstração", () => {
    expect(isDemoSession("mock_admin_session")).toBe(true);
    expect(isDemoSession("mock_broker_session")).toBe(true);
    expect(isDemoSession("qualquer-outra-coisa")).toBe(false);
  });
});
