import { describe, expect, it } from "vitest";
import { decideAccount, parseAdminEmails } from "./account-rules";

const base = {
  byId: null,
  byEmail: null,
  provider: "email",
  email: "pessoa@exemplo.com",
  emailConfirmed: true,
  adminEmails: ["chefe@mouraleite.com.br"],
  hasBrokerData: true,
};

describe("decideAccount", () => {
  it("mantém quem já tem cadastro com o mesmo id", () => {
    expect(decideAccount({ ...base, byId: { id: "a", role: "BROKER" } })).toEqual({ action: "keep" });
  });

  it("não cria nem assume nada sem e-mail confirmado", () => {
    const decision = decideAccount({
      ...base,
      emailConfirmed: false,
      byEmail: { id: "pending:pessoa@exemplo.com", role: "BROKER" },
    });
    expect(decision).toEqual({ action: "none" });
  });

  it("passa o pré-cadastro ou a conta antiga para o id novo", () => {
    const decision = decideAccount({ ...base, byEmail: { id: "firebase-uid", role: "BROKER" } });
    expect(decision).toEqual({ action: "relink", fromId: "firebase-uid" });
  });

  it("não entrega conta de administrador a quem entra por senha", () => {
    const byEmail = { id: "antigo", role: "ADMIN" };
    expect(decideAccount({ ...base, byEmail })).toEqual({ action: "none" });
    expect(decideAccount({ ...base, byEmail, provider: "azure" })).toEqual({ action: "relink", fromId: "antigo" });
  });

  it("só cria administrador pela Microsoft e com e-mail na lista", () => {
    const email = "chefe@mouraleite.com.br";
    expect(decideAccount({ ...base, email, provider: "azure" })).toEqual({ action: "createAdmin" });
    // Mesmo e-mail por senha vira, no máximo, corretor aguardando aprovação.
    expect(decideAccount({ ...base, email })).toEqual({ action: "createBroker" });
    expect(decideAccount({ ...base, provider: "azure" })).toEqual({ action: "none" });
  });

  it("não cria corretor sem os dados do cadastro", () => {
    expect(decideAccount({ ...base, hasBrokerData: false })).toEqual({ action: "none" });
  });
});

describe("parseAdminEmails", () => {
  it("separa por vírgula, sem espaços e em minúsculas", () => {
    expect(parseAdminEmails(" A@x.com, b@x.com ,")).toEqual(["a@x.com", "b@x.com"]);
    expect(parseAdminEmails(undefined)).toEqual([]);
  });
});
