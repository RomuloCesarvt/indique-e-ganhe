import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Handshake,
  Inbox,
  TrendingUp,
  UserCheck,
  Wallet,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { getOverview } from "@/lib/stats";
import { campaignPhase } from "@/lib/domain";
import { formatBRL } from "@/lib/format";
import {
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  Section,
} from "@/components/ui/primitives";
import { DailyColumns, FunnelChart, StatCard } from "@/components/ui/charts";

export const metadata: Metadata = { title: "Visão geral" };

/**
 * Painel inicial do administrador. Uma pergunta por bloco:
 *  1. O que precisa de mim agora? (só aparece o que pede ação)
 *  2. Como está o programa? (os quatro números)
 *  3. Em que ritmo? (funil e chegada por dia)
 *
 * Rede, ranking de corretores e lista de indicações têm telas próprias; aqui
 * ficam só os atalhos para elas, para a página caber num olhar.
 */
export default async function AdminDashboardPage() {
  const [overview, campaigns, pendingBrokers, newLeads, releasedCount] = await Promise.all([
    getOverview(),
    prisma.campaign.findMany({ select: { startDate: true, endDate: true } }),
    prisma.user.count({ where: { role: "BROKER", approved: false } }),
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count({ where: { paymentStatus: "LIBERADO" } }),
  ]);

  const activeCampaigns = campaigns.filter(
    (campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active",
  ).length;

  const todos = [
    pendingBrokers > 0 && {
      key: "corretores",
      href: "/admin/brokers",
      icon: UserCheck,
      count: pendingBrokers,
      title: pendingBrokers === 1 ? "corretor aguarda aprovação" : "corretores aguardam aprovação",
      action: "Aprovar",
    },
    newLeads > 0 && {
      key: "novas",
      href: "/admin/leads?status=NEW",
      icon: Inbox,
      count: newLeads,
      title: newLeads === 1 ? "indicação nova para conferir" : "indicações novas para conferir",
      action: "Conferir",
    },
    releasedCount > 0 && {
      key: "pagar",
      href: "/admin/pagamentos",
      icon: Wallet,
      count: releasedCount,
      title: `${releasedCount === 1 ? "benefício liberado" : "benefícios liberados"} · ${formatBRL(overview.rewards.releasable)}`,
      action: "Pagar",
    },
  ].filter(Boolean) as Array<{
    key: string;
    href: string;
    icon: typeof Inbox;
    count: number;
    title: string;
    action: string;
  }>;

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Visão geral"
        description="O que precisa de você, como o programa está e em que ritmo."
      />

      {/* ---------------------------------------------------- Precisa de você */}
      <Section title="Precisa de você">
        {todos.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl bg-forest-50 px-5 py-4 text-sm text-forest-800 ring-1 ring-inset ring-forest-200">
            <CircleCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
            Tudo em dia: nenhuma aprovação, indicação nova ou pagamento pendente.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {todos.map((todo) => {
              const Icon = todo.icon;
              return (
                <Link
                  key={todo.key}
                  href={todo.href}
                  className="group flex items-center gap-4 rounded-2xl border border-sun-300/70 bg-sun-100/60 p-5 transition-colors hover:bg-sun-100"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sun-700">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-2xl leading-none text-forest-900">
                      {todo.count}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-ink-700">{todo.title}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-sun-700">
                    {todo.action}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </Section>

      {/* ------------------------------------------------------ Resultados */}
      <Section title="Resultados" description="Os quatro números que resumem o programa.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
        action={
          <span className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
            <Link href="/admin/leads" className="text-forest-700 hover:text-forest-900">
              Todas as indicações →
            </Link>
            <Link href="/admin/rede" className="text-forest-700 hover:text-forest-900">
              Rede de indicação →
            </Link>
          </span>
        }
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
    </>
  );
}
