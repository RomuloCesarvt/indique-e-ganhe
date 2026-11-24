import type { Metadata } from "next";
import { Suspense } from "react";
import { Download, Handshake, ListFilter } from "lucide-react";
import prisma from "@/lib/prisma";
import {
  LEAD_STATUS,
  LEAD_STATUS_KEYS,
  PAYMENT_STATUS,
  PAYMENT_STATUS_KEYS,
  leadReward,
  leadStatus,
  paymentStatus,
} from "@/lib/domain";
import { formatBRL, formatCPF, formatPhone, timeAgo } from "@/lib/format";
import { AFFILIATE_TYPE, affiliateType } from "@/lib/network";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Section,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { buildLeadFilter, type LeadSearchParams } from "./filters";
import { LeadFilters } from "./LeadFilters";
import { updateLeadStatus } from "./actions";

export const metadata: Metadata = { title: "Indicações" };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<LeadSearchParams>;
}) {
  const params = await searchParams;
  const where = buildLeadFilter(params);

  const [leads, campaigns, totalCount] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: {
        campaign: { select: { title: true, rewardAmountBrl: true } },
        broker: { select: { name: true, email: true } },
        affiliate: {
          select: {
            name: true,
            type: true,
            code: true,
            user: { select: { name: true, email: true } },
          },
        },
        referrer: {
          select: { name: true, phone: true, email: true, code: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.campaign.findMany({
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    prisma.lead.count(),
  ]);

  const exportQuery = new URLSearchParams(
    Object.entries(params).filter(([, value]) => Boolean(value)) as [
      string,
      string,
    ][],
  ).toString();

  return (
    <>
      <PageHeader
        title="Indicações"
        description="Toda indicação recebida, de quem veio e em que etapa está. Mudar a situação aqui é o que alimenta os números do painel e as áreas de quem indicou."
        action={
          leads.length > 0 ? (
            <ButtonLink
              href={`/admin/leads/export${exportQuery ? `?${exportQuery}` : ""}`}
              variant="secondary"
              prefetch={false}
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Exportar CSV
            </ButtonLink>
          ) : undefined
        }
      />

      <Section
        icon={<ListFilter className="h-4 w-4" strokeWidth={1.9} />}
        title="Buscar e filtrar"
        description="Por nome, telefone, CPF, situação, benefício ou campanha."
      >
        <div className="rounded-2xl border border-ink-200/70 bg-white p-3 shadow-soft">
          <Suspense fallback={<div className="h-10" />}>
            <LeadFilters campaigns={campaigns} />
          </Suspense>
        </div>
      </Section>

      <Section
        icon={<Handshake className="h-4 w-4" strokeWidth={1.9} />}
        title={`${leads.length} ${leads.length === 1 ? "indicação" : "indicações"}${leads.length < totalCount ? ` de ${totalCount}` : ""}`}
        description="A mais recente primeiro. Mude a situação e o benefício e clique em Salvar na linha."
      >
        <Card>
          {leads.length === 0 ? (
            <EmptyState
              icon={<Handshake className="h-5 w-5" />}
              title={
                totalCount === 0
                  ? "Nenhuma indicação ainda"
                  : "Nenhuma indicação com esses filtros"
              }
              description={
                totalCount === 0
                  ? "Assim que um corretor divulgar o link de uma campanha, as indicações aparecem aqui."
                  : "Tente limpar os filtros para ver todas as indicações."
              }
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Indicado</Th>
                  <Th>Quem indicou</Th>
                  <Th>Campanha</Th>
                  <Th>Situação atual</Th>
                  <Th align="right">Atualizar</Th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const status = leadStatus(lead.status);
                  const payment = paymentStatus(lead.paymentStatus);

                  return (
                    <tr key={lead.id} className="align-top">
                      <Td>
                        <div className="font-medium text-ink-900">
                          {lead.name}
                        </div>
                        <div className="text-xs text-ink-500">
                          {formatPhone(lead.phone)}
                        </div>
                        {lead.email && (
                          <div className="break-all text-xs text-ink-500">
                            {lead.email}
                          </div>
                        )}
                        {lead.cpf && (
                          <div className="text-xs text-ink-500">
                            {formatCPF(lead.cpf)}
                          </div>
                        )}
                        <div className="mt-1 text-xs text-ink-400">
                          <span className="font-mono" title="ID da indicação">
                            #{lead.id.slice(-8)}
                          </span>{" "}
                          · {timeAgo(lead.createdAt)}
                        </div>
                      </Td>

                      <Td>
                        {lead.affiliate ? (
                          <>
                            <Badge
                              tone={
                                lead.affiliate.type === "CLIENTE"
                                  ? "success"
                                  : "warning"
                              }
                              title="Recebe o benefício desta indicação."
                            >
                              {
                                AFFILIATE_TYPE[
                                  affiliateType(lead.affiliate.type)
                                ].label
                              }
                            </Badge>
                            <div className="mt-1 text-ink-900">
                              {lead.affiliate.name}
                            </div>
                            <div className="text-xs text-ink-500">
                              <span className="font-mono">
                                {lead.affiliate.code}
                              </span>{" "}
                              · corretor{" "}
                              {lead.broker?.name ??
                                lead.affiliate.user.name ??
                                "—"}
                            </div>
                          </>
                        ) : lead.referrer ? (
                          <>
                            <Badge
                              tone="danger"
                              title="Indicador avulso: recebe o benefício desta indicação."
                            >
                              Indicador
                            </Badge>
                            <div className="mt-1 text-ink-900">
                              {lead.referrer.name}
                            </div>
                            <div className="text-xs text-ink-500">
                              {formatPhone(lead.referrer.phone)} ·{" "}
                              <span className="font-mono">
                                {lead.referrer.code}
                              </span>
                            </div>
                            {lead.referrer.email && (
                              <div className="break-all text-xs text-ink-500">
                                {lead.referrer.email}
                              </div>
                            )}
                            {lead.broker && (
                              <div className="text-xs text-ink-500">
                                registrada por{" "}
                                {lead.broker.name ?? lead.broker.email}
                              </div>
                            )}
                          </>
                        ) : lead.broker ? (
                          <>
                            <Badge tone="info">Corretor</Badge>
                            <div className="mt-1 text-ink-900">
                              {lead.broker.name ?? lead.broker.email}
                            </div>
                          </>
                        ) : (
                          <Badge
                            tone="neutral"
                            title="O link usado não identificava ninguém."
                          >
                            Sem origem
                          </Badge>
                        )}
                      </Td>

                      <Td>
                        <div className="text-ink-900">
                          {lead.campaign.title}
                        </div>
                        <div className="text-xs text-ink-500">
                          Benefício {formatBRL(leadReward(lead))}
                        </div>
                      </Td>

                      <Td>
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={status.tone} title={status.description}>
                            {status.label}
                          </Badge>
                          <Badge
                            tone={payment.tone}
                            title={payment.description}
                          >
                            {payment.label}
                          </Badge>
                        </div>
                      </Td>

                      <Td align="right">
                        <form
                          action={updateLeadStatus}
                          className="flex flex-wrap items-center justify-end gap-2"
                        >
                          <input type="hidden" name="id" value={lead.id} />
                          <select
                            name="status"
                            defaultValue={lead.status}
                            aria-label="Situação do lead"
                            className="field h-8 w-auto py-0 text-xs"
                          >
                            {LEAD_STATUS_KEYS.map((key) => (
                              <option key={key} value={key}>
                                {LEAD_STATUS[key].label}
                              </option>
                            ))}
                          </select>
                          <select
                            name="paymentStatus"
                            defaultValue={lead.paymentStatus}
                            aria-label="Situação do benefício"
                            className="field h-8 w-auto py-0 text-xs"
                          >
                            {PAYMENT_STATUS_KEYS.map((key) => (
                              <option key={key} value={key}>
                                {PAYMENT_STATUS[key].label}
                              </option>
                            ))}
                          </select>
                          <SubmitButton size="sm" pendingLabel="Salvando">
                            Salvar
                          </SubmitButton>
                        </form>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          )}
        </Card>

        {leads.length === 200 && (
          <p className="mt-3 text-xs text-ink-500">
            Mostrando as 200 indicações mais recentes. Use os filtros ou exporte
            em CSV para ver o restante.
          </p>
        )}
      </Section>
    </>
  );
}
