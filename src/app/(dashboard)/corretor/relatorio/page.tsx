import type { Metadata } from "next";
import { Handshake } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { leadStatus, paymentStatus } from "@/lib/domain";
import { formatBRL, formatCPF, formatDate, formatPhone } from "@/lib/format";
import { AFFILIATE_TYPE, affiliateType } from "@/lib/network";
import { getOverview } from "@/lib/stats";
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
import { DailyColumns, FunnelChart, StatCard } from "@/components/ui/charts";

export const metadata: Metadata = { title: "Meu relatório" };

/**
 * Relatório do corretor, em três blocos: números, andamento e a lista de
 * indicações. Inclui tudo o que ele atende — o próprio link, os clientes
 * promotores, os afiliados e as indicações que registrou.
 *
 * O saldo, porém, é só o que é dele: indicações da rede pagam a quem indicou.
 */
export default async function BrokerReportPage() {
  const user = await requireBroker();

  const [network, own, leads] = await Promise.all([
    getOverview({ brokerId: user.id }),
    getOverview({ brokerId: user.id, affiliateId: null, referrerId: null }),
    prisma.lead.findMany({
      where: { brokerId: user.id },
      include: {
        campaign: { select: { title: true, rewardAmountBrl: true } },
        affiliate: { select: { name: true, type: true } },
        referrer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Painel do corretor"
        title="Meu relatório"
        description="Tudo o que você atende, em que etapa está e quanto já rendeu, para você e para a sua rede."
      />

      <Section
        title="Números"
        description="Indicações e vendas incluem sua rede; o saldo é só do seu link direto."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Indicações atendidas"
            value={network.total}
            hint="Seu link e sua rede"
            accent
          />
          <StatCard
            label="Vendas concluídas"
            value={network.sold}
            hint={`${network.conversionRate.toFixed(1)}% de conversão`}
          />
          <StatCard
            label="Seu saldo a receber"
            value={formatBRL(own.rewards.totalOwed)}
            hint="Indicações do seu link direto"
          />
          <StatCard
            label="Pago para sua rede"
            value={formatBRL(network.rewards.awarded - own.rewards.awarded)}
            hint={`Você já recebeu ${formatBRL(own.rewards.awarded)}`}
          />
        </div>
      </Section>

      <Section
        title="Andamento"
        description="Em que etapa estão as indicações e o ritmo dos últimos dias."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Etapas"
              description="Quantas indicações chegaram a cada ponto do funil."
            />
            <CardBody>
              {network.total === 0 ? (
                <EmptyState
                  title="Sem indicações ainda"
                  description="Compartilhe o link de uma campanha para começar."
                />
              ) : (
                <FunnelChart steps={network.funnel} />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Ritmo" description="Últimos 14 dias." />
            <CardBody>
              <DailyColumns
                points={network.daily}
                emptyLabel="Nenhuma indicação nos últimos 14 dias."
              />
            </CardBody>
          </Card>
        </div>
      </Section>

      <Section
        title="Indicações"
        description="As 100 mais recentes, com quem indicou e para quem vai o benefício."
      >
        <Card>
          {leads.length === 0 ? (
            <CardBody>
              <EmptyState
                icon={<Handshake className="h-5 w-5" />}
                title="Nada por aqui ainda"
                description="Assim que alguém se cadastrar pelo seu link ou pela sua rede, a indicação aparece nesta lista."
              />
            </CardBody>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Indicado</Th>
                  <Th>Quem indicou</Th>
                  <Th>Situação</Th>
                  <Th align="right">Benefício</Th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const status = leadStatus(lead.status);
                  const payment = paymentStatus(lead.paymentStatus);
                  const payee = lead.affiliate?.name ?? lead.referrer?.name ?? "você";
                  return (
                    <tr key={lead.id} className="align-top">
                      <Td>
                        <div className="font-medium text-ink-900">{lead.name}</div>
                        <div className="text-xs text-ink-500">
                          {formatPhone(lead.phone)}
                          {lead.cpf ? ` · ${formatCPF(lead.cpf)}` : ""}
                        </div>
                        <div className="mt-1 text-xs text-ink-400">
                          {lead.campaign.title} · {formatDate(lead.createdAt)}
                        </div>
                      </Td>
                      <Td>
                        {lead.affiliate ? (
                          <>
                            <Badge tone={lead.affiliate.type === "CLIENTE" ? "success" : "warning"}>
                              {AFFILIATE_TYPE[affiliateType(lead.affiliate.type)].label}
                            </Badge>
                            <div className="mt-1 text-ink-700">{lead.affiliate.name}</div>
                          </>
                        ) : lead.referrer ? (
                          <>
                            <Badge tone="danger">Indicador</Badge>
                            <div className="mt-1 text-ink-700">{lead.referrer.name}</div>
                          </>
                        ) : (
                          <span className="text-ink-500">Seu link</span>
                        )}
                      </Td>
                      <Td>
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={status.tone} title={status.description}>
                            {status.label}
                          </Badge>
                          <Badge tone={payment.tone} title={payment.description}>
                            {payment.label}
                          </Badge>
                        </div>
                      </Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums">
                        {lead.status === "SOLD" ? (
                          <>
                            <div className="font-semibold text-forest-900">
                              {formatBRL(lead.campaign.rewardAmountBrl)}
                            </div>
                            <div className="text-xs text-ink-500">para {payee}</div>
                          </>
                        ) : (
                          <span className="text-ink-400">—</span>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </Section>
    </>
  );
}
