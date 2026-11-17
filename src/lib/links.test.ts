import { afterEach, describe, expect, it, vi } from "vitest";

const headers = vi.fn();
vi.mock("next/headers", () => ({ headers: () => headers() }));

import { affiliateAreaPath, getBaseUrl, referralPath, referrerAreaPath } from "./links";

afterEach(() => {
  vi.unstubAllEnvs();
  headers.mockReset();
});

describe("referralPath (link de indicação)", () => {
  it("sem dono, é só o endereço da campanha", () => {
    expect(referralPath("reserva-dos-ramos")).toBe("/indique/reserva-dos-ramos");
  });

  it("leva o dono do link em um parâmetro", () => {
    expect(referralPath("x", { brokerId: "b1" })).toBe("/indique/x?ref=b1");
    expect(referralPath("x", { affiliateId: "a1" })).toBe("/indique/x?aff=a1");
    expect(referralPath("x", { indicatorCode: "IN-4MZ8Q" })).toBe("/indique/x?ind=IN-4MZ8Q");
  });
});

describe("áreas pessoais", () => {
  it("usam o token secreto no endereço", () => {
    expect(affiliateAreaPath("tok")).toBe("/rede/tok");
    expect(referrerAreaPath("tok")).toBe("/indicador/tok");
  });
});

describe("getBaseUrl", () => {
  it("usa NEXT_PUBLIC_APP_URL e tira a barra final", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.exemplo.com.br///");
    expect(await getBaseUrl()).toBe("https://app.exemplo.com.br");
  });

  it("sem a variável, deduz do pedido: http no localhost, https no resto", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    headers.mockResolvedValueOnce(new Headers({ host: "localhost:3100" }));
    expect(await getBaseUrl()).toBe("http://localhost:3100");
    headers.mockResolvedValueOnce(new Headers({ host: "meu-site.vercel.app" }));
    expect(await getBaseUrl()).toBe("https://meu-site.vercel.app");
  });
});
