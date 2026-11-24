import { describe, expect, it, vi } from "vitest";

vi.mock("./prisma", () => ({ default: {} }));

import { buildAdminNotifications } from "./notifications";

const nbsp = (text: string) => text.replace(/ /g, " ");

describe("buildAdminNotifications (sino do admin)", () => {
  it("sem pendências, não há avisos", () => {
    expect(
      buildAdminNotifications({ pendingBrokers: 0, newLeads: 0, releasedCount: 0, releasedAmount: 0 }),
    ).toEqual([]);
  });

  it("só entra o que tem pendência, na ordem: corretores, indicações, pagamentos", () => {
    const items = buildAdminNotifications({ pendingBrokers: 2, newLeads: 0, releasedCount: 3, releasedAmount: 1500 });
    expect(items.map((item) => item.kind)).toEqual(["corretores", "pagamentos"]);
    expect(items[0]).toMatchObject({ count: 2, href: "/admin/brokers", title: "corretores aguardam aprovação" });
    expect(nbsp(items[1].title)).toBe("benefícios liberados · R$ 1.500,00");
  });

  it("singular e plural", () => {
    const items = buildAdminNotifications({ pendingBrokers: 1, newLeads: 1, releasedCount: 1, releasedAmount: 500 });
    expect(items.map((item) => item.title.split(" ·")[0])).toEqual([
      "corretor aguarda aprovação",
      "indicação nova para conferir",
      "benefício liberado",
    ]);
  });

  it("indicações novas levam à lista já filtrada", () => {
    const [item] = buildAdminNotifications({ pendingBrokers: 0, newLeads: 11, releasedCount: 0, releasedAmount: 0 });
    expect(item.href).toBe("/admin/leads?status=NEW");
  });
});
