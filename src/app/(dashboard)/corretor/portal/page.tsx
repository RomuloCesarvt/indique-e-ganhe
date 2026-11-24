import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Award, CalendarClock, History, IdCard, MapPin, Megaphone, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { brokerLevel, campaignPhase } from "@/lib/domain";
import { formatBRL, formatDate, formatPhone } from "@/lib/format";
import { referralPath } from "@/lib/links";
import { getOverview } from "@/lib/stats";
import { Badge, Card, CardBody, CardHeader, EmptyState, PageHeader, Section, TableWrap, Td, Th } from "@/components/ui/primitives";
import { StatCard } from "@/components/ui/charts";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Meu portal" };

/** "123.456.789-09" → "***.456.***-**": o CPF aparece, mas nunca inteiro na tela. */
function maskCPF(value: string | null) {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length !== 11) return "Não informado";
  return `***.${digits.slice(3, 6)}.***-**`;
}

const MONTH = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });

/**
 * Portal do corretor: cadastro (com CRECI), comissões, campanhas de que
 * participa e histórico de produtos com a Moura Leite.
 *
 * "Comissão" aqui é o benefício do Indique e Ganhe pago no PIX pelo link direto
 * do corretor. A comissão de corretagem da venda do lote não é calculada por
 * este sistema.
 */
export default async function BrokerPortalPage() {
  const user = await requireBroker();

  const [profile, campaigns, leads, own, network] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
        phone: true,
        cpf: true,
        creci: true,
        pixKey: true,
        approved: true,
        createdAt: true,
        plazas: { select: { plaza: { select: { name: true } } } },
      },
    }),
    prisma.campaign.findMany({
      where: { product: { plazaId: { in: user.plazaIds } } },
      include: { product: { include: { plaza: true } } },
      orderBy: { startDate: "desc" },
    }),
    prisma.lead.findMany({
      where: { brokerId: user.id },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true,
        campaignId: true,
        affiliateId: true,
        referrerId: true,
        campaign: {
          select: {
            rewardAmountBrl: true,
            product: { select: { id: true, name: true, plaza: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    getOverview({ brokerId: user.id, affiliateId: null, referrerId: null }),
    getOverview({ brokerId: user.id }),
  ]);
  if (!profile) return null;

  const isOwn = (lead: (typeof leads)[number]) => !lead.affiliateId && !lead.referrerId;
  const level = brokerLevel(network.sold);

  /* --------------------------------------------------------------- Comissões */
  const generated = leads
    .filter((lead) => isOwn(lead) && lead.status === "SOLD")
    .reduce((sum, lead) => sum + lead.campaign.rewardAmountBrl, 0);

  const byMonth = new Map<string, { label: string; sales: number; owed: number; paid: number }>();
  for (const lead of leads) {
    if (!isOwn(lead) || lead.status !== "SOLD") continue;
    const key = `${lead.updatedAt.getFullYear()}-${String(lead.updatedAt.getMonth() + 1).padStart(2, "0")}`;
    const row = byMonth.get(key) ?? { label: MONTH.format(lead.updatedAt), sales: 0, owed: 0, paid: 0 };
    row.sales += 1;
    if (lead.paymentStatus === "PAGO") row.paid += lead.campaign.rewardAmountBrl;
    else if (lead.paymentStatus !== "CANCELADO") row.owed += lead.campaign.rewardAmountBrl;
    byMonth.set(key, row);
  }
  const months = [...byMonth.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 12);

  /* --------------------------------------------------------------- Campanhas */
  const perCampaign = new Map<string, { leads: number; sold: number; benefit: number }>();
  for (const lead of leads) {
    const row = perCampaign.get(lead.campaignId) ?? { leads: 0, sold: 0, benefit: 0 };
    row.leads += 1;
    if (lead.status === "SOLD") {
      row.sold += 1;
      if (isOwn(lead) && lead.paymentStatus !== "CANCELADO") row.benefit += lead.campaign.rewardAmountBrl;
    }
    perCampaign.set(lead.campaignId, row);
  }

  /* ---------------------------------------------------- Histórico de produtos */
  const perProduct = new Map<
    string,
    { name: string; plaza: string; first: Date; lastSale: Date | null; leads: number; sold: number; canceled: number; benefit: number }
  >();
  for (const lead of leads) {
    const product = lead.campaign.product;
    const row = perProduct.get(product.id) ?? {
      name: product.name,
      plaza: product.plaza.name,
      first: lead.createdAt,
      lastSale: null,
      leads: 0,
      sold: 0,
      canceled: 0,
      benefit: 0,
    };
    row.leads += 1;
    if (lead.createdAt < row.first) row.first = lead.createdAt;
    if (lead.status === "SOLD") {
      row.sold += 1;
      if (!row.lastSale || lead.updatedAt > row.lastSale) row.lastSale = lead.updatedAt;
      if (isOwn(lead) && lead.paymentStatus !== "CANCELADO") row.benefit += lead.campaign.rewardAmountBrl;
    }
    if (lead.status === "CANCELED") row.canceled += 1;
    perProduct.set(product.id, row);
  }
  const products = [...perProduct.values()].sort((a, b) => b.sold - a.sold || b.leads - a.leads);

  const plazaNames = profile.plazas.map((item) => item.plaza.name);

  return (
    <>
      <PageHeader
        eyebrow="Painel do corretor"
        title="Meu portal"
        description="Seu cadastro, suas comissões, as campanhas de que você participa e o que já fez pela Moura Leite."
      />

      {/* ------------------------------------------------------------ Cadastro */}
      <Section title="Meu cadastro" description="Seus dados profissionais. Mantenha o CRECI e a chave PIX em dia.">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <Card>
            <CardHeader
              title={profile.name ?? "Corretor"}
              description="Dados do cadastro"
              action={<Badge tone={profile.approved ? "success" : "warning"}>{profile.approved ? "Aprovado" : "Aguardando aprovação"}</Badge>}
            />
            <CardBody>
              <dl className="divide-y divide-ink-100 text-sm">
                {[
                  ["E-mail", profile.email],
                  ["CPF", maskCPF(profile.cpf) === "Não informado" ? "Não informado" : maskCPF(profile.cpf)],
                  ["CRECI", profile.creci ? `CRECI ${profile.creci}` : "Não informado"],
                  ["WhatsApp", profile.phone ? formatPhone(profile.phone) : "Não informado"],
                  ["Chave PIX", profile.pixKey ?? "Não informada"],
                  ["Na Moura Leite desde", formatDate(profile.createdAt)],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                    <dt className="text-ink-500">{label}</dt>
                    <dd className="font-semibold text-forest-900">{value}</dd>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="text-ink-500">Praças em que atuo</dt>
                  <dd className="flex flex-wrap justify-end gap-1">
                    {plazaNames.length === 0 ? (
                      <Badge tone="warning">Nenhuma praça</Badge>
                    ) : (
                      plazaNames.map((name) => (
                        <Badge key={name} tone="neutral">
                          <MapPin className="h-3 w-3" strokeWidth={2} />
                          {name}
                        </Badge>
                      ))
                    )}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Atualizar meus dados" description="CRECI, WhatsApp e chave PIX." />
            <CardBody>
              <ProfileForm creci={profile.creci} phone={profile.phone} pixKey={profile.pixKey} />
            </CardBody>
          </Card>
        </div>
      </Section>

      {/* ------------------------------------------------------------ Comissões */}
      <Section
        title="Comissões"
        description="Benefícios do Indique e Ganhe pagos no PIX pelo seu link direto. A comissão de corretagem da venda do lote não é calculada por aqui."
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="A receber" value={formatBRL(own.rewards.totalOwed)} hint="Vendas validadas ainda não pagas" accent icon={<Wallet className="h-4 w-4" />} />
          <StatCard label="Liberado" value={formatBRL(own.rewards.releasable)} hint="Aprovado pelo financeiro" />
          <StatCard label="Já recebido" value={formatBRL(own.rewards.awarded)} hint="Pago no PIX" />
          <StatCard label="Total gerado" value={formatBRL(generated)} hint="Tudo o que suas vendas já renderam" />
        </div>

        <Card className="mt-6 overflow-hidden">
          {months.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Nenhuma venda validada ainda"
              description="Quando uma venda do seu link direto for validada, ela aparece aqui, mês a mês."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Mês</Th>
                  <Th align="center">Vendas</Th>
                  <Th align="right">A receber</Th>
                  <Th align="right">Recebido</Th>
                </tr>
              </thead>
              <tbody>
                {months.map(([key, row]) => (
                  <tr key={key}>
                    <Td className="font-medium capitalize text-forest-900">{row.label}</Td>
                    <Td align="center">{row.sales}</Td>
                    <Td align="right">{formatBRL(row.owed)}</Td>
                    <Td align="right" className="font-semibold text-forest-900">{formatBRL(row.paid)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </Section>

      {/* ----------------------------------------------------------- Campanhas */}
      <Section
        title="Campanhas de que participo"
        description="Todas as campanhas das suas praças, com o que você já fez em cada uma."
      >
        <Card className="overflow-hidden">
          {campaigns.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="Nenhuma campanha nas suas praças"
              description="Fale com a administração para liberar as cidades em que você atua."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Campanha</Th>
                  <Th>Vigência</Th>
                  <Th>Situação</Th>
                  <Th align="center">Indicações</Th>
                  <Th align="center">Vendas</Th>
                  <Th align="right">Meu benefício</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => {
                  const phase = campaignPhase(campaign.startDate, campaign.endDate);
                  const stats = perCampaign.get(campaign.id) ?? { leads: 0, sold: 0, benefit: 0 };
                  return (
                    <tr key={campaign.id}>
                      <Td>
                        <span className="block font-medium text-forest-900">{campaign.product.name}</span>
                        <span className="block text-xs text-ink-500">
                          {campaign.product.plaza.name} · {formatBRL(campaign.rewardAmountBrl)} por venda
                        </span>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <CalendarClock className="mr-1 inline h-3.5 w-3.5 text-ink-400" strokeWidth={2} />
                        {formatDate(campaign.startDate)} a {formatDate(campaign.endDate)}
                      </Td>
                      <Td>
                        <Badge tone={phase.tone}>{phase.label}</Badge>
                      </Td>
                      <Td align="center">{stats.leads}</Td>
                      <Td align="center">{stats.sold}</Td>
                      <Td align="right" className="font-semibold text-forest-900">{formatBRL(stats.benefit)}</Td>
                      <Td align="right">
                        {phase.phase === "active" && (
                          <Link
                            href={referralPath(campaign.slug, { brokerId: user.id })}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
                          >
                            Meu link
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                          </Link>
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

      {/* ------------------------------------------------------------ Histórico */}
      <Section
        title="Meu histórico com a Moura Leite"
        description="Os empreendimentos em que você já atuou e o resultado em cada um."
      >
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Empreendimentos" value={products.length} hint="Em que você já teve indicações" icon={<History className="h-4 w-4" />} />
          <StatCard label="Vendas na carreira" value={network.sold} hint={`${network.total} indicações atendidas`} />
          <StatCard
            label="Minha jornada"
            value={level.current.name}
            hint={level.next ? `Faltam ${level.missing} vendas para ${level.next.name}` : "Topo da jornada"}
            icon={<Award className="h-4 w-4" />}
          />
        </div>

        <Card className="overflow-hidden">
          {products.length === 0 ? (
            <EmptyState
              icon={<IdCard className="h-5 w-5" />}
              title="Seu histórico começa na primeira indicação"
              description="Compartilhe o link de uma campanha. Cada empreendimento em que você atuar aparece aqui."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Empreendimento</Th>
                  <Th>Primeira indicação</Th>
                  <Th>Última venda</Th>
                  <Th align="center">Indicações</Th>
                  <Th align="center">Vendas</Th>
                  <Th align="center">Canceladas</Th>
                  <Th align="right">Meu benefício</Th>
                </tr>
              </thead>
              <tbody>
                {products.map((row) => (
                  <tr key={row.name}>
                    <Td>
                      <span className="block font-medium text-forest-900">{row.name}</span>
                      <span className="block text-xs text-ink-500">{row.plaza}</span>
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(row.first)}</Td>
                    <Td className="whitespace-nowrap">{row.lastSale ? formatDate(row.lastSale) : "—"}</Td>
                    <Td align="center">{row.leads}</Td>
                    <Td align="center">{row.sold}</Td>
                    <Td align="center">{row.canceled}</Td>
                    <Td align="right" className="font-semibold text-forest-900">{formatBRL(row.benefit)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </Section>
    </>
  );
}
