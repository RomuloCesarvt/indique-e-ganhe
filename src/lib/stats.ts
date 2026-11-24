import type { Prisma } from "@prisma/client";
import prisma from "./prisma";
import { FUNNEL_ORDER, LEAD_STATUS, type LeadStatus } from "./domain";

/**
 * Números do painel.
 *
 * Buscamos os leads com o valor do benefício da campanha e agregamos em
 * memória. Para o volume deste projeto isso é rápido e — mais importante —
 * mantém a regra de negócio legível num só lugar. Se um dia a base crescer,
 * este é o arquivo a trocar por SQL agregado; nenhuma tela precisa mudar.
 */

export type Overview = Awaited<ReturnType<typeof getOverview>>;

export async function getOverview(
  where: Prisma.LeadWhereInput = {},
  /** Dias da série diária (padrão 14) — o painel do admin usa 30. */
  { days = DAYS }: { days?: number } = {},
) {
  const leads = await prisma.lead.findMany({
    where,
    select: {
      status: true,
      paymentStatus: true,
      createdAt: true,
      campaign: { select: { rewardAmountBrl: true } },
    },
  });

  const byStatus = Object.fromEntries(
    Object.keys(LEAD_STATUS).map((key) => [key, 0]),
  ) as Record<LeadStatus, number>;

  let awarded = 0; // já pago
  let releasable = 0; // liberado, aguardando pagamento
  let pending = 0; // vendas fechadas ainda não liberadas

  for (const lead of leads) {
    const status = (lead.status as LeadStatus) in byStatus
      ? (lead.status as LeadStatus)
      : "NEW";
    byStatus[status] += 1;

    const reward = lead.campaign.rewardAmountBrl;
    if (lead.paymentStatus === "PAGO") awarded += reward;
    else if (lead.paymentStatus === "LIBERADO") releasable += reward;
    else if (lead.paymentStatus === "A_LIBERAR" && lead.status === "SOLD") {
      pending += reward;
    }
  }

  const total = leads.length;
  const sold = byStatus.SOLD;

  return {
    total,
    sold,
    canceled: byStatus.CANCELED,
    /** Percentual de indicações que viraram venda. */
    conversionRate: total > 0 ? (sold / total) * 100 : 0,
    byStatus,
    rewards: { awarded, releasable, pending, totalOwed: releasable + pending },
    /** Etapas do funil, do topo até a venda. */
    funnel: buildFunnel(byStatus),
    daily: buildDailySeries(leads.map((l) => l.createdAt), days),
    /** Indicações no período anterior de mesmo tamanho, para comparar. */
    previousPeriod: countBetween(leads.map((l) => l.createdAt), days * 2, days),
  };
}

/** Quantas datas caem entre `fromDaysAgo` (inclusive) e `toDaysAgo` (exclusive) dias atrás. */
export function countBetween(dates: Date[], fromDaysAgo: number, toDaysAgo: number, now = new Date()) {
  const today = startOfDay(now);
  const start = new Date(today);
  start.setDate(start.getDate() - (fromDaysAgo - 1));
  const end = new Date(today);
  end.setDate(end.getDate() - (toDaysAgo - 1));
  return dates.filter((date) => date >= start && date < end).length;
}

/**
 * O funil é cumulativo: quem chegou em "Venda concluída" também passou por
 * "Válido". Sem isso o gráfico mostraria degraus invertidos e confundiria.
 */
function buildFunnel(byStatus: Record<LeadStatus, number>) {
  return FUNNEL_ORDER.map((status, index) => {
    const value = FUNNEL_ORDER.slice(index).reduce(
      (sum, later) => sum + byStatus[later],
      0,
    );
    return {
      label: LEAD_STATUS[status].label,
      hint: LEAD_STATUS[status].description,
      value,
    };
  });
}

const DAYS = 14;

export function buildDailySeries(dates: Date[], days = DAYS, now = new Date()) {
  const buckets = new Map<string, number>();
  const today = startOfDay(now);

  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    buckets.set(day.toISOString().slice(0, 10), 0);
  }

  for (const date of dates) {
    const key = startOfDay(date).toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return [...buckets.entries()].map(([key, value]) => {
    const date = new Date(`${key}T12:00:00`);
    return {
      label: date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      fullLabel: date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
      }),
      value,
    };
  });
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Ranking de corretores por vendas concluídas (inclui vendas via afiliado). */
export async function getBrokerRanking(limit = 5) {
  const leads = await prisma.lead.findMany({
    select: {
      status: true,
      broker: { select: { id: true, name: true, email: true } },
      affiliate: {
        select: { user: { select: { id: true, name: true, email: true } } },
      },
    },
  });

  const rows = new Map<
    string,
    { id: string; name: string; leads: number; sold: number }
  >();

  for (const lead of leads) {
    const owner = lead.broker ?? lead.affiliate?.user;
    if (!owner) continue;
    const row = rows.get(owner.id) ?? {
      id: owner.id,
      name: owner.name ?? owner.email,
      leads: 0,
      sold: 0,
    };
    row.leads += 1;
    if (lead.status === "SOLD") row.sold += 1;
    rows.set(owner.id, row);
  }

  return [...rows.values()]
    .sort((a, b) => b.sold - a.sold || b.leads - a.leads)
    .slice(0, limit);
}
