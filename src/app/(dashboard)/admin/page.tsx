import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Handshake,
  TrendingUp,
  Wallet,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { getBrokerRanking, getOverview } from "@/lib/stats";
import { getNetworkPanel, originBarItems, rankMembers } from "@/lib/network-stats";
import { campaignPhase, leadStatus } from "@/lib/domain";
import { formatBRL, timeAgo } from "@/lib/format";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  Section,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import {
  BarList,
  DailyColumns,
  FunnelChart,
  InlineBar,
  StatCard,
} from "@/components/ui/charts";
import { TopMembers } from "./rede/TopMembers";

export const metadata: Metadata = { title: "Visão geral" };

/**
 * Painel inicial do administrador, em quatro blocos com título próprio:
 * resultados, andamento, rede de indicação e equipe.
 */
export default async function AdminDashboardPage() {
  const [overview, ranking, recentLeads, campaigns, pendingBrokers, network] =
    await Promise.all([
      getOverview(),
      getBrokerRanking(5),
      prisma.lead.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          campaign: { select: { title: true } },
          broker: { select: { name: true, email: true } },
          affiliate: { select: { name: true } },
          referrer: { select: { name: true } },
        },
      }),
      prisma.campaign.findMany({
        select: { id: true, title: true, startDate: true, endDate: true },
      }),
      prisma.user.count({ where: { role: "BROKER", approved: false } }),
      getNetworkPanel(),
    ]);

  const activeCampaigns = campaigns.filter(
    (campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active",
  ).length;
  const maxRanking = Math.max(...ranking.map((row) => row.leads), 1);
  const networkShare = network.totals.allLeads
    ? Math.round((network.totals.network.leads / network.totals.allLeads) * 100)
    : 0;

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Visão geral"
        description="Como está o programa de indicação hoje: quanto entra, quanto converte, quem indica e quanto já foi prometido em benefícios."
      />

      {pendingBrokers > 0 && (
        <Link
          href="/admin/brokers"
          className="mb-10 flex items-center justify-between gap-3 rounded-2xl bg-sun-100 px-5 py-4 text-sm text-sun-700 ring-1 ring-inset ring-sun-300/60 transition-colors hover:bg-sun-100/70"
        >
          <span>
            <b>
              {pendingBrokers}{" "}
              {pendingBrokers === 1 ? "corretor aguarda" : "corretores aguardam"}
            </b>{" "}
            homologação para começar a indicar.
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      )}

      {/* ------------------------------------------------------ Resultados */}
      <Section
        title="Resultados"
        description="Os quatro números que resumem o programa."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Indicações recebidas"
            value={overview.total}
            hint={`${activeCampaigns} ${activeCampaigns === 1 ? "campanha ativa" : "campanhas ativas"}`}
            icon={<Handshake className="h-4 w-4" strokeWidth={1.75} />}
            accent
          />
          <StatCard
            label="Vendas concluídas"
            value={overview.sold}
            hint={`${overview.conversionRate.toFixed(1)}% das indicações viraram venda`}
            icon={<CircleCheck className="h-4 w-4" strokeWidth={1.75} />}
          />
          <StatCard
            label="Benefícios a pagar"
            value={formatBRL(overview.rewards.totalOwed)}
            hint={`${formatBRL(overview.rewards.releasable)} já liberados`}
            icon={<Wallet className="h-4 w-4" strokeWidth={1.75} />}
          />
          <StatCard
            label="Benefícios pagos"
            value={formatBRL(overview.rewards.awarded)}
            hint={
              overview.canceled > 0
                ? `${overview.canceled} indicações canceladas/distratos`
                : "Nenhum distrato registrado"
            }
            icon={<TrendingUp className="h-4 w-4" strokeWidth={1.75} />}
          />
        </div>
      </Section>

      {/* ------------------------------------------------------- Andamento */}
      <Section
        title="Andamento"
        description="Em que etapa estão as indicações e o ritmo de chegada."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Funil de conversão"
              description="Quantas indicações chegaram a cada etapa (acumulado)."
            />
            <CardBody>
              {overview.total === 0 ? (
                <EmptyState
                  title="Ainda sem indicações"
                  description="O funil aparece assim que a primeira indicação chegar."
                />
              ) : (
                <FunnelChart steps={overview.funnel} />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Indicações por dia" description="Últimos 14 dias." />
            <CardBody>
              <DailyColumns points={overview.daily} />
            </CardBody>
          </Card>
        </div>
      </Section>

      {/* -------------------------------------------------------------- Rede */}
      <Section
        title="Rede de indicação"
        description={`Clientes promotores, afiliados e indicadores geram ${networkShare}% das indicações.`}
        action={
          <Link
            href="/admin/rede"
            className="text-sm font-semibold text-forest-700 hover:text-forest-900"
          >
            Abrir rede completa →
          </Link>
        }
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="De onde vêm as indicações"
              description="Quantas cada canal trouxe, e quantas viraram venda."
            />
            <CardBody>
              {network.totals.allLeads === 0 ? (
                <EmptyState title="Ainda sem indicações" />
              ) : (
                <BarList items={originBarItems(network.origins)} />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Quem mais vende na rede"
              description={`${network.totals.clients} clientes promotores · ${network.totals.partners} afiliados · ${network.totals.referrers} indicadores`}
            />
            <TopMembers members={rankMembers(network.members)} />
          </Card>
        </div>
      </Section>

      {/* ------------------------------------------------------------ Equipe */}
      <Section
        title="Equipe e atividade"
        description="Corretores que mais indicam e o que chegou por último."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Corretores que mais indicam"
              description="Inclui as indicações da rede de cada um."
            />
            {ranking.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="Nenhuma indicação atribuída"
                  description="Assim que alguém divulgar um link com identificação, o ranking aparece."
                />
              </CardBody>
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Corretor</Th>
                    <Th align="right">Indicações</Th>
                    <Th align="right">Vendas</Th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((row) => (
                    <tr key={row.id}>
                      <Td>
                        <div className="font-medium text-ink-900">{row.name}</div>
                        <div className="mt-1.5 max-w-40">
                          <InlineBar value={row.leads} max={maxRanking} />
                        </div>
                      </Td>
                      <Td align="right" className="tabular-nums">
                        {row.leads}
                      </Td>
                      <Td align="right" className="font-medium tabular-nums text-ink-900">
                        {row.sold}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Últimas indicações"
              description="O que chegou mais recentemente."
              action={
                <Link
                  href="/admin/leads"
                  className="text-sm font-semibold text-forest-700 hover:text-forest-900"
                >
                  Ver todas →
                </Link>
              }
            />
            {recentLeads.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="Caixa de entrada vazia"
                  description="Compartilhe o link de uma campanha para receber a primeira indicação."
                />
              </CardBody>
            ) : (
              <ul className="divide-y divide-ink-100">
                {recentLeads.map((lead) => {
                  const status = leadStatus(lead.status);
                  const source =
                    lead.affiliate?.name ??
                    lead.referrer?.name ??
                    lead.broker?.name ??
                    lead.broker?.email ??
                    "origem não identificada";
                  return (
                    <li
                      key={lead.id}
                      className="flex items-start justify-between gap-3 px-6 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-900">{lead.name}</p>
                        <p className="truncate text-xs text-ink-500">
                          {lead.campaign.title} · via {source}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Badge tone={status.tone}>{status.label}</Badge>
                        <span className="text-xs text-ink-400">{timeAgo(lead.createdAt)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </Section>
    </>
  );
}
