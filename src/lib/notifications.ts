import prisma from "./prisma";
import { leadReward } from "./domain";
import { formatBRL } from "./format";

/** Tipos de aviso: o ícone é escolhido no navegador a partir daqui. */
export type NotificationKind = "corretores" | "indicacoes" | "pagamentos";

export type NotificationItem = {
  kind: NotificationKind;
  count: number;
  title: string;
  href: string;
  action: string;
};

/**
 * O que precisa do administrador agora. Aparece no sino do topo de todas as
 * telas do painel, não na dashboard: é aviso, não dado. Só entra o que tem
 * pendência (contagem maior que zero).
 */
export async function getAdminNotifications(): Promise<NotificationItem[]> {
  const [pendingBrokers, newLeads, released] = await Promise.all([
    prisma.user.count({ where: { role: "BROKER", approved: false } }),
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.findMany({
      where: { paymentStatus: "LIBERADO" },
      select: { rewardAmountBrl: true, campaign: { select: { rewardAmountBrl: true } } },
    }),
  ]);
  return buildAdminNotifications({
    pendingBrokers,
    newLeads,
    releasedCount: released.length,
    releasedAmount: released.reduce((sum, lead) => sum + leadReward(lead), 0),
  });
}

/** Monta os avisos a partir das contagens (separado para poder testar sem banco). */
export function buildAdminNotifications({
  pendingBrokers,
  newLeads,
  releasedCount,
  releasedAmount,
}: {
  pendingBrokers: number;
  newLeads: number;
  releasedCount: number;
  releasedAmount: number;
}): NotificationItem[] {
  const items: NotificationItem[] = [];
  if (pendingBrokers > 0) {
    items.push({
      kind: "corretores",
      count: pendingBrokers,
      title: pendingBrokers === 1 ? "corretor aguarda aprovação" : "corretores aguardam aprovação",
      href: "/admin/brokers",
      action: "Aprovar",
    });
  }
  if (newLeads > 0) {
    items.push({
      kind: "indicacoes",
      count: newLeads,
      title: newLeads === 1 ? "indicação nova para conferir" : "indicações novas para conferir",
      href: "/admin/leads?status=NEW",
      action: "Conferir",
    });
  }
  if (releasedCount > 0) {
    items.push({
      kind: "pagamentos",
      count: releasedCount,
      title: `${releasedCount === 1 ? "benefício liberado" : "benefícios liberados"} · ${formatBRL(releasedAmount)}`,
      href: "/admin/pagamentos",
      action: "Pagar",
    });
  }
  return items;
}
