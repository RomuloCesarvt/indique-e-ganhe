import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleCheck, Handshake, TrendingUp, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import { getBrokerRanking, getOverview } from "@/lib/stats";
import { getNetworkPanel, originBarItems } from "@/lib/network-stats";
import { campaignPhase } from "@/lib/domain";
import { formatBRL } from "@/lib/format";
import { percentChange } from "@/lib/chart-scale";
import { Card, EmptyState, PageHeader, cx } from "@/components/ui/primitives";
import { BarList, FunnelChart, InlineBar, StatCard } from "@/components/ui/charts";
import { TrendChart } from "@/components/ui/TrendChart";

export const metadata: Metadata = { title: "Visão geral" };

const TREND_DAYS = 30;

/**
 * Dashboard do administrador: só dados, de cima para baixo e com espaço.
 * 1) Os quatro números, cada um no seu bloco; 2) a tendência na largura toda;
 * 3) dois gráficos por linha (funil e origem; campanhas e corretores).
 * Pendências não moram aqui: ficam no sino do topo, em todas as telas.
 */
export default async function AdminDashboardPage() {
  const [overview, campaigns, network, ranking] = await Promise.all([
    getOverview({}, { days: TREND_DAYS }),
    prisma.campaign.findMany({
      select: {
        id: true,
        startDate: true,
        endDate: true,
        product: { select: { name: true, plaza: { select: { name: true } } } },
        leads: { select: { status: true } },
      },
    }),
    getNetworkPanel(),
    getBrokerRanking(5),
  ]);

  const activeCampaigns = campaigns.filter(
    (campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active",
  ).length;

  const periodTotal = overview.daily.reduce((sum, point) => sum + point.value, 0);
  const change = percentChange(periodTotal, overview.previousPeriod);

  const byCampaign = campaigns
    .map((campaign) => {
      const sold = campaign.leads.filter((lead) => lead.status === "SOLD").length;
      return {
        label: campaign.product.name,
        value: campaign.leads.length,
        caption: `${campaign.product.plaza.name} · ${sold} ${sold === 1 ? "venda" : "vendas"}`,
      };
    })
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const maxRanking = Math.max(...ranking.map((row) => row.leads), 1);

  const kpis = [
    {
      label: "Indicações recebidas",
      href: "/admin/leads",
      icon: <Handshake className="h-4 w-4" strokeWidth={1.75} />,
      value: overview.total,
      hint: `${activeCampaigns} ${activeCampaigns === 1 ? "campanha ativa" : "campanhas ativas"}`,
    },
    {
      label: "Vendas concluídas",
      href: "/admin/leads?status=SOLD",
      icon: <CircleCheck className="h-4 w-4" strokeWidth={1.75} />,
      value: overview.sold,
      hint: `${overview.conversionRate.toFixed(1)}% de conversão`,
    },
    {
      label: "Benefícios a pagar",
      href: "/admin/pagamentos",
      icon: <Wallet className="h-4 w-4" strokeWidth={1.75} />,
      value: formatBRL(overview.rewards.totalOwed),
      hint: `${formatBRL(overview.rewards.releasable)} já liberados`,
    },
    {
      label: "Benefícios pagos",
      href: "/admin/pagamentos#pagos",
      icon: <TrendingUp className="h-4 w-4" strokeWidth={1.75} />,
      value: formatBRL(overview.rewards.awarded),
      hint:
        overview.canceled > 0
          ? `${overview.canceled} ${overview.canceled === 1 ? "cancelada" : "canceladas"}`
          : "Nenhum distrato",
    },
  ];

  return (
    <>
      <PageHeader eyebrow="Administração" title="Visão geral" description="Como o programa está e em que ritmo." />

      <div className="space-y-8">
        {/* ------------------------------------------------ Números, numa faixa */}
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi, index) => (
            <StatCard
              key={kpi.label}
              label={kpi.label}
              value={kpi.value}
              hint={kpi.hint}
              icon={kpi.icon}
              accent={index === 0}
              href={kpi.href}
            />
          ))}
        </div>

        {/* ------------------------------------------- Tendência, largura toda */}
        <Panel
          title={`Indicações nos últimos ${TREND_DAYS} dias`}
          subtitle={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <b className="font-display text-xl font-normal text-forest-900">{periodTotal}</b>
              <span>no período</span>
              {change !== null && (
                <span
                  className={cx(
                    "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                    change >= 0 ? "bg-forest-50 text-forest-700" : "bg-rose-50 text-rose-700",
                  )}
                  title={`${overview.previousPeriod} nos ${TREND_DAYS} dias anteriores`}
                >
                  {change >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  )}
                  {change >= 0 ? "+" : ""}
                  {change}% vs. {TREND_DAYS} dias anteriores
                </span>
              )}
            </span>
          }
          link={{ href: "/admin/leads", label: "Ver indicações" }}
        >
          <TrendChart points={overview.daily} height={260} />
        </Panel>

        {/* ------------------------------------------- Funil + origem */}
        <div className="grid gap-8 lg:grid-cols-2">
          <Panel title="Funil de conversão" subtitle="Quantas chegaram a cada etapa (acumulado).">
            {overview.total === 0 ? (
              <EmptyState title="Ainda sem indicações" description="O funil aparece com a primeira indicação." />
            ) : (
              <FunnelChart steps={overview.funnel} />
            )}
          </Panel>

          <Panel
            title="De onde vêm as indicações"
            subtitle="Quantas cada canal trouxe e quantas viraram venda."
            link={{ href: "/admin/rede", label: "Ver rede" }}
          >
            {network.totals.allLeads === 0 ? (
              <EmptyState title="Ainda sem indicações" />
            ) : (
              <BarList items={originBarItems(network.origins)} />
            )}
          </Panel>
        </div>

        {/* ------------------------------------------- Campanhas + corretores */}
        <div className="grid gap-8 lg:grid-cols-2">
          <Panel
            title="Por campanha"
            subtitle="Indicações de cada empreendimento."
            link={{ href: "/admin/campaigns", label: "Ver campanhas" }}
          >
            {byCampaign.length === 0 ? (
              <EmptyState title="Nenhuma campanha com indicações" />
            ) : (
              <BarList items={byCampaign} />
            )}
          </Panel>

          <Panel
            title="Top corretores"
            subtitle="Inclui as indicações da rede de cada um."
            link={{ href: "/admin/rede?aba=corretores", label: "Ver corretores" }}
          >
            {ranking.length === 0 ? (
              <EmptyState title="Nenhuma indicação atribuída" />
            ) : (
              <ol className="space-y-4">
                {ranking.map((row, index) => (
                  <li key={row.id} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand-100 text-xs font-semibold text-forest-800">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-medium text-ink-900">{row.name}</span>
                        <span className="shrink-0 text-xs tabular-nums text-ink-500">
                          <b className="text-sm text-forest-900">{row.leads}</b> · {row.sold}{" "}
                          {row.sold === 1 ? "venda" : "vendas"}
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <InlineBar value={row.leads} max={maxRanking} />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

/** Cartão da dashboard: título, subtítulo e o atalho "Ver …" no próprio cabeçalho. */
function Panel({
  title,
  subtitle,
  link,
  className,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  link?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cx("flex flex-col", className)}>
      <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-7">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-forest-900">{title}</h2>
          {subtitle && <div className="mt-1 text-sm text-ink-500">{subtitle}</div>}
        </div>
        {link && (
          <Link
            href={link.href}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-forest-700 transition-colors hover:bg-sand-100 hover:text-forest-900"
          >
            {link.label}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </Link>
        )}
      </header>
      <div className="flex-1 px-6 pb-7 pt-5 sm:px-7">{children}</div>
    </Card>
  );
}
