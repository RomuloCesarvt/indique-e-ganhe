import type { Prisma } from "@prisma/client";
import prisma from "./prisma";
import { onlyDigits } from "./format";
import { affiliateType, PARTNER_SEGMENT, partnerSegment, type NetworkKind } from "./network";

/**
 * Números da rede de indicação para o administrador: quem são os clientes
 * afiliados, afiliados e indicadores, de qual corretor, e quanto cada um gera.
 *
 * Como em `stats.ts`, agregamos em memória: o volume do programa é pequeno e a
 * regra de negócio fica legível num lugar só.
 */

export type OriginKey = "CORRETOR" | "CLIENTE" | "PARCEIRO" | "INDICADOR" | "SEM_ORIGEM";

export const ORIGINS: Array<{ key: OriginKey; label: string }> = [
  { key: "CORRETOR", label: "Link do corretor" },
  { key: "CLIENTE", label: "Cliente promotor" },
  { key: "PARCEIRO", label: "Afiliado" },
  { key: "INDICADOR", label: "Indicador avulso" },
  { key: "SEM_ORIGEM", label: "Sem origem" },
];

type RewardLead = {
  status: string;
  paymentStatus: string;
  campaign: { rewardAmountBrl: number };
};

/** Indicações, vendas e benefícios (a pagar / pago) de um conjunto de leads. */
export function rewardTotals(leads: RewardLead[]) {
  let sold = 0;
  let owed = 0;
  let awarded = 0;
  for (const lead of leads) {
    if (lead.status === "SOLD") sold += 1;
    const reward = lead.campaign.rewardAmountBrl;
    if (lead.paymentStatus === "PAGO") awarded += reward;
    else if (
      lead.paymentStatus === "LIBERADO" ||
      (lead.paymentStatus === "A_LIBERAR" && lead.status === "SOLD")
    ) {
      owed += reward;
    }
  }
  return { leads: leads.length, sold, owed, awarded };
}

export type RewardTotals = ReturnType<typeof rewardTotals>;

export type NetworkMemberRow = {
  kind: NetworkKind;
  id: string;
  name: string;
  code: string;
  phone: string | null;
  email: string | null;
  pixKey: string | null;
  /** "Comprou no X", "Influenciador · @perfil", "Indicou pela página"... */
  detail: string;
  /** Corretor(es) responsável(eis). Indicador pela página pode não ter nenhum. */
  brokers: Array<{ id: string; name: string }>;
  accessToken: string;
  createdAt: Date;
  totals: RewardTotals;
  /**
   * Praças em que a pessoa atua: as que o corretor responsável atende e as das
   * campanhas em que ela já indicou. Um corretor de duas praças conta a pessoa
   * nas duas.
   */
  plazaIds: string[];
  /** Campanhas em que a pessoa já indicou alguém. */
  campaignIds: string[];
};

const leadSelect = {
  status: true,
  paymentStatus: true,
  campaign: { select: { rewardAmountBrl: true } },
} satisfies Prisma.LeadSelect;

/** Para as pessoas da rede: além do valor, a campanha e a praça de cada indicação. */
const memberLeadSelect = {
  status: true,
  paymentStatus: true,
  campaignId: true,
  campaign: { select: { rewardAmountBrl: true, product: { select: { plazaId: true } } } },
} satisfies Prisma.LeadSelect;

const unique = (values: Array<string | null | undefined>) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))];

export async function getNetworkPanel() {
  const plazaSelect = { plazas: { select: { plazaId: true } } } as const;

  const [affiliates, referrers, leads, brokers, plazas, campaigns] = await Promise.all([
    prisma.affiliate.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, ...plazaSelect } },
        purchasedProduct: { select: { name: true } },
        leads: { select: memberLeadSelect },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.referrer.findMany({
      include: {
        leads: {
          select: {
            ...memberLeadSelect,
            broker: { select: { id: true, name: true, email: true, ...plazaSelect } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lead.findMany({
      select: {
        ...leadSelect,
        campaignId: true,
        brokerId: true,
        affiliateId: true,
        referrerId: true,
        affiliate: { select: { type: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: "BROKER" },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
    prisma.plaza.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.campaign.findMany({
      select: { id: true, title: true, product: { select: { name: true, plaza: { select: { name: true } } } } },
      orderBy: [{ product: { plaza: { name: "asc" } } }, { title: "asc" }],
    }),
  ]);

  /* ------------------------------------------------------------ Pessoas */

  const affiliateRows: NetworkMemberRow[] = affiliates.map((affiliate) => {
    const kind = affiliateType(affiliate.type);
    const detail =
      kind === "CLIENTE"
        ? affiliate.purchasedProduct
          ? `Comprou no ${affiliate.purchasedProduct.name}`
          : "Cliente Moura Leite"
        : [PARTNER_SEGMENT[partnerSegment(affiliate.segment)].label, affiliate.handle]
            .filter(Boolean)
            .join(" · ");
    return {
      kind,
      id: affiliate.id,
      name: affiliate.name,
      code: affiliate.code,
      phone: affiliate.phone,
      email: affiliate.email,
      pixKey: affiliate.pixKey,
      detail,
      brokers: [{ id: affiliate.user.id, name: affiliate.user.name ?? affiliate.user.email }],
      accessToken: affiliate.accessToken,
      createdAt: affiliate.createdAt,
      totals: rewardTotals(affiliate.leads),
      plazaIds: unique([
        ...affiliate.user.plazas.map((plaza) => plaza.plazaId),
        ...affiliate.leads.map((lead) => lead.campaign.product.plazaId),
      ]),
      campaignIds: unique(affiliate.leads.map((lead) => lead.campaignId)),
    };
  });

  const referrerRows: NetworkMemberRow[] = referrers.map((referrer) => {
    const brokerMap = new Map<string, { id: string; name: string }>();
    for (const lead of referrer.leads) {
      if (lead.broker) {
        brokerMap.set(lead.broker.id, {
          id: lead.broker.id,
          name: lead.broker.name ?? lead.broker.email,
        });
      }
    }
    return {
      kind: "INDICADOR",
      id: referrer.id,
      name: referrer.name,
      code: referrer.code,
      phone: referrer.phone,
      email: null,
      pixKey: referrer.pixKey,
      detail: brokerMap.size ? "Indicação registrada pelo corretor" : "Indicou pela página",
      brokers: [...brokerMap.values()],
      accessToken: referrer.accessToken,
      createdAt: referrer.createdAt,
      totals: rewardTotals(referrer.leads),
      plazaIds: unique([
        ...referrer.leads.flatMap((lead) => lead.broker?.plazas.map((plaza) => plaza.plazaId) ?? []),
        ...referrer.leads.map((lead) => lead.campaign.product.plazaId),
      ]),
      campaignIds: unique(referrer.leads.map((lead) => lead.campaignId)),
    };
  });

  const members = [...affiliateRows, ...referrerRows];

  /* ------------------------------------------------------------ Origens */

  const originOf = (lead: (typeof leads)[number]): OriginKey =>
    lead.affiliateId
      ? affiliateType(lead.affiliate?.type)
      : lead.referrerId
        ? "INDICADOR"
        : lead.brokerId
          ? "CORRETOR"
          : "SEM_ORIGEM";

  const buckets = new Map<OriginKey, typeof leads>(ORIGINS.map((origin) => [origin.key, []]));
  for (const lead of leads) buckets.get(originOf(lead))?.push(lead);
  const origins = ORIGINS.map((origin) => ({
    ...origin,
    ...rewardTotals(buckets.get(origin.key) ?? []),
  }));

  /* --------------------------------------------------------- Corretores */

  const isNetworkLead = (lead: (typeof leads)[number]) =>
    Boolean(lead.affiliateId || lead.referrerId);

  const brokerRows = brokers
    .map((broker) => {
      const brokerLeads = leads.filter((lead) => lead.brokerId === broker.id);
      const networkLeads = brokerLeads.filter(isNetworkLead);
      return {
        id: broker.id,
        name: broker.name ?? broker.email,
        clients: affiliateRows.filter(
          (member) => member.kind === "CLIENTE" && member.brokers[0]?.id === broker.id,
        ).length,
        partners: affiliateRows.filter(
          (member) => member.kind === "PARCEIRO" && member.brokers[0]?.id === broker.id,
        ).length,
        referrers: new Set(networkLeads.map((lead) => lead.referrerId).filter(Boolean)).size,
        own: rewardTotals(brokerLeads.filter((lead) => !isNetworkLead(lead))),
        network: rewardTotals(networkLeads),
      };
    })
    .sort((a, b) => b.network.leads - a.network.leads || b.own.leads - a.own.leads);

  /* ------------------------------------------------- Praças e campanhas */

  const plazaRows = plazas.map((plaza) => ({
    id: plaza.id,
    name: plaza.name,
    people: countByKind(members.filter((member) => member.plazaIds.includes(plaza.id))),
  }));

  const campaignRows = campaigns.map((campaign) => ({
    id: campaign.id,
    title: campaign.title,
    product: campaign.product.name,
    plaza: campaign.product.plaza.name,
    people: countByKind(members.filter((member) => member.campaignIds.includes(campaign.id))),
    /** Indicações da rede (cliente promotor, afiliado ou indicador) nesta campanha. */
    networkLeads: leads.filter((lead) => lead.campaignId === campaign.id && isNetworkLead(lead)).length,
  }));

  return {
    members,
    origins,
    brokers: brokerRows,
    plazas: plazaRows,
    campaigns: campaignRows,
    totals: {
      clients: affiliateRows.filter((member) => member.kind === "CLIENTE").length,
      partners: affiliateRows.filter((member) => member.kind === "PARCEIRO").length,
      referrers: referrerRows.length,
      allLeads: leads.length,
      network: rewardTotals(leads.filter(isNetworkLead)),
    },
  };
}

export type NetworkPanel = Awaited<ReturnType<typeof getNetworkPanel>>;

/** Linhas do gráfico "De onde vêm as indicações". */
export function originBarItems(origins: NetworkPanel["origins"]) {
  return origins
    .filter((origin) => origin.key !== "SEM_ORIGEM" || origin.leads > 0)
    .map((origin) => ({
      label: origin.label,
      value: origin.leads,
      caption: `${origin.sold} ${origin.sold === 1 ? "venda" : "vendas"} · ${
        origin.leads ? Math.round((origin.sold / origin.leads) * 100) : 0
      }% de conversão`,
    }));
}

/** Quantas pessoas de cada tipo há numa lista. */
export function countByKind(members: Array<Pick<NetworkMemberRow, "kind">>) {
  const count = { CLIENTE: 0, PARCEIRO: 0, INDICADOR: 0, total: members.length };
  for (const member of members) count[member.kind] += 1;
  return count;
}

export type KindCount = ReturnType<typeof countByKind>;

export type NetworkFilter = {
  tipo?: string;
  corretor?: string;
  q?: string;
  /** id da praça: quem atua nela (corretor responsável ou campanhas em que indicou). */
  praca?: string;
  /** id da campanha: quem já indicou alguém nela. */
  campanha?: string;
};

/** Filtros da tabela da rede. `corretor=none` traz quem não tem corretor. */
export function filterMembers(members: NetworkMemberRow[], filter: NetworkFilter) {
  const term = filter.q?.trim().toLowerCase() ?? "";
  const digits = onlyDigits(filter.q);
  const numeric = digits.length >= 4 && !/[a-z]/i.test(term);

  return members.filter((member) => {
    if (filter.tipo && member.kind !== filter.tipo) return false;
    if (filter.praca && !member.plazaIds.includes(filter.praca)) return false;
    if (filter.campanha && !member.campaignIds.includes(filter.campanha)) return false;
    if (filter.corretor) {
      const matchesBroker =
        filter.corretor === "none"
          ? member.brokers.length === 0
          : member.brokers.some((broker) => broker.id === filter.corretor);
      if (!matchesBroker) return false;
    }
    if (!term) return true;
    return numeric
      ? Boolean(member.phone?.includes(digits))
      : member.name.toLowerCase().includes(term) ||
          member.code.toLowerCase().includes(term) ||
          member.detail.toLowerCase().includes(term);
  });
}

/** Quem mais vende primeiro; empate decidido por número de indicações. */
export function rankMembers(members: NetworkMemberRow[]) {
  return [...members].sort(
    (a, b) => b.totals.sold - a.totals.sold || b.totals.leads - a.totals.leads,
  );
}
