import { cache } from "react";
import prisma from "@/lib/prisma";
import { campaignPhase } from "@/lib/domain";
import { getBaseUrl, referralPath } from "@/lib/links";
import {
  affiliateType,
  PARTNER_SEGMENT,
  partnerSegment,
  type NetworkKind,
} from "@/lib/network";
import { getOverview } from "@/lib/stats";

/**
 * Painel de quem indica (cliente promotor, afiliado ou indicador avulso).
 *
 * É a mesma ideia do painel do corretor, só que sem login: o link secreto
 * (`accessToken`) abre a área. As duas portas de entrada devolvem o mesmo
 * formato, então as telas do painel não precisam saber de onde a pessoa veio:
 *  - `/rede/<token>`      → cliente promotor ou afiliado;
 *  - `/indicador/<token>` → indicador avulso.
 */

export type PortalArea = "rede" | "indicador";

export const AREA_LABEL: Record<NetworkKind, string> = {
  CLIENTE: "Cliente promotor",
  PARCEIRO: "Afiliado",
  INDICADOR: "Indicador",
};

export const loadPortal = cache(async (area: PortalArea, token: string) => {
  if (area === "rede") {
    const affiliate = await prisma.affiliate.findUnique({
      where: { accessToken: token },
      include: {
        user: { select: { name: true, phone: true, plazas: { select: { plazaId: true } } } },
        purchasedProduct: { select: { id: true, name: true, coverImage: true } },
        leads: {
          include: { campaign: { include: { product: { include: { plaza: true } } } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!affiliate) return null;

    const kind: NetworkKind = affiliateType(affiliate.type);
    const plazaIds = affiliate.user.plazas.map((plaza) => plaza.plazaId);
    const [overview, campaigns, baseUrl] = await Promise.all([
      getOverview({ affiliateId: affiliate.id }),
      prisma.campaign.findMany({
        where: { product: { plazaId: { in: plazaIds } } },
        include: { product: { include: { plaza: true } } },
        orderBy: { endDate: "asc" },
      }),
      getBaseUrl(),
    ]);

    return build({
      area,
      kind,
      id: affiliate.id,
      name: affiliate.name,
      code: affiliate.code,
      phone: affiliate.phone,
      pixKey: affiliate.pixKey,
      token,
      segment: kind === "PARCEIRO" ? partnerSegment(affiliate.segment) : null,
      purchasedProduct: affiliate.purchasedProduct,
      broker: { name: affiliate.user.name ?? "Equipe Moura Leite", phone: affiliate.user.phone },
      leads: affiliate.leads,
      overview,
      campaigns,
      baseUrl,
      linkOptions: { affiliateId: affiliate.id },
    });
  }

  const referrer = await prisma.referrer.findUnique({
    where: { accessToken: token },
    include: {
      leads: {
        include: {
          campaign: { include: { product: { include: { plaza: true } } } },
          broker: { select: { name: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!referrer) return null;

  const [overview, campaigns, baseUrl] = await Promise.all([
    getOverview({ referrerId: referrer.id }),
    prisma.campaign.findMany({
      include: { product: { include: { plaza: true } } },
      orderBy: { endDate: "asc" },
    }),
    getBaseUrl(),
  ]);
  const contact = referrer.leads.find((lead) => lead.broker)?.broker ?? null;

  return build({
    area,
    kind: "INDICADOR",
    id: referrer.id,
    name: referrer.name,
    code: referrer.code,
    phone: referrer.phone,
    pixKey: referrer.pixKey,
    token,
    segment: null,
    purchasedProduct: null,
    broker: contact ? { name: contact.name ?? "Equipe Moura Leite", phone: contact.phone } : null,
    leads: referrer.leads,
    overview,
    campaigns,
    baseUrl,
    linkOptions: { indicatorCode: referrer.code },
  });
});

type Campaign = Awaited<ReturnType<typeof prisma.campaign.findMany<{
  include: { product: { include: { plaza: true } } };
}>>>[number];

function build(input: {
  area: PortalArea;
  kind: NetworkKind;
  id: string;
  name: string;
  code: string;
  phone: string | null;
  pixKey: string | null;
  token: string;
  segment: ReturnType<typeof partnerSegment> | null;
  purchasedProduct: { id: string; name: string; coverImage: string | null } | null;
  broker: { name: string; phone: string | null } | null;
  leads: Array<{
    id: string;
    name: string;
    createdAt: Date;
    status: string;
    paymentStatus: string;
    campaign: Campaign;
  }>;
  overview: Awaited<ReturnType<typeof getOverview>>;
  campaigns: Campaign[];
  baseUrl: string;
  linkOptions: { affiliateId?: string; indicatorCode?: string };
}) {
  // Quem já comprou vê primeiro o empreendimento onde comprou.
  const active = input.campaigns
    .filter((campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active")
    .sort(
      (a, b) =>
        Number(b.productId === input.purchasedProduct?.id) -
        Number(a.productId === input.purchasedProduct?.id),
    );

  return {
    ...input,
    label: AREA_LABEL[input.kind],
    segmentLabel: input.segment ? PARTNER_SEGMENT[input.segment].label : null,
    firstName: input.name.split(" ")[0],
    basePath: `/${input.area}/${input.token}`,
    active,
    topReward: Math.max(0, ...active.map((campaign) => campaign.rewardAmountBrl)),
    topDiscount: Math.max(0, ...active.map((campaign) => campaign.buyerDiscountBrl)),
    linkFor: (slug: string) => `${input.baseUrl}${referralPath(slug, input.linkOptions)}`,
  };
}

export type Portal = NonNullable<Awaited<ReturnType<typeof loadPortal>>>;
