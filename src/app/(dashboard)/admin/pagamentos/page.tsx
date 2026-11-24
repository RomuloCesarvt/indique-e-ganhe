import type { Metadata } from "next";
import { AlertTriangle, CircleCheck, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import { leadReward } from "@/lib/domain";
import { formatBRL, formatDateTime, formatPhone } from "@/lib/format";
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
import { SubmitButton } from "@/components/ui/SubmitButton";
import { markAsPaid } from "../leads/actions";

export const metadata: Metadata = { title: "Pagamentos" };

/**
 * Fila do financeiro: quem tem benefício liberado e ainda não recebeu.
 * Mostra para quem pagar, em qual chave PIX e quanto, sem precisar exportar CSV.
 */
export default async function PaymentsPage() {
  const [queue, recentlyPaid] = await Promise.all([
    prisma.lead.findMany({
      where: { paymentStatus: "LIBERADO" },
      include: payeeInclude,
      orderBy: { releasedAt: "asc" },
    }),
    prisma.lead.findMany({
      where: { paymentStatus: "PAGO" },
      include: payeeInclude,
      orderBy: { paidAt: "desc" },
      take: 15,
    }),
  ]);

  const rows = queue.map((lead) => ({
    lead,
    payee: payeeOf(lead),
    amount: leadReward(lead),
  }));
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const withoutPix = rows.filter((row) => !row.payee.pixKey).length;

  return (
    <>
      <PageHeader
        title="Pagamentos"
        description="Benefícios liberados que ainda não foram pagos. Pague no PIX da pessoa e marque como pago: a data e quem marcou ficam registrados."
      />

      <Section
        icon={<Wallet className="h-4 w-4" strokeWidth={1.9} />}
        title="A pagar agora"
        description="Benefícios liberados, do mais antigo para o mais novo."
      >
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <Summary
            label="Total a pagar"
            value={formatBRL(total)}
            hint={`${rows.length} ${rows.length === 1 ? "benefício liberado" : "benefícios liberados"}`}
          />
          <Summary
            label="Sem chave PIX"
            value={String(withoutPix)}
            hint={
              withoutPix > 0
                ? "Peça a chave antes de pagar"
                : "Todos têm chave cadastrada"
            }
            warn={withoutPix > 0}
          />
        </div>

        <Card>
          {rows.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Nada para pagar agora"
              description="Quando uma venda for marcada como concluída em Indicações, o benefício aparece aqui."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Quem recebe</Th>
                  <Th>Chave PIX</Th>
                  <Th>Indicação</Th>
                  <Th>Liberado em</Th>
                  <Th align="right">Valor</Th>
                  <Th align="right">Ação</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ lead, payee, amount }) => (
                  <tr key={lead.id} className="align-top">
                    <Td>
                      <div className="font-medium text-ink-900">
                        {payee.name}
                      </div>
                      <div className="text-xs text-ink-500">{payee.kind}</div>
                      {payee.phone && (
                        <div className="text-xs text-ink-500">
                          {formatPhone(payee.phone)}
                        </div>
                      )}
                    </Td>
                    <Td>
                      {payee.pixKey ? (
                        <span className="break-all font-mono text-xs text-ink-900">
                          {payee.pixKey}
                        </span>
                      ) : (
                        <Badge tone="warning">
                          <AlertTriangle
                            className="mr-1 inline h-3 w-3"
                            strokeWidth={2}
                          />
                          PIX pendente
                        </Badge>
                      )}
                    </Td>
                    <Td>
                      <div className="text-ink-900">{lead.name}</div>
                      <div className="text-xs text-ink-500">
                        {lead.campaign.title}
                      </div>
                    </Td>
                    <Td>
                      {lead.releasedAt ? formatDateTime(lead.releasedAt) : "—"}
                    </Td>
                    <Td align="right">
                      <span className="font-semibold text-ink-900">
                        {formatBRL(amount)}
                      </span>
                    </Td>
                    <Td align="right">
                      <form action={markAsPaid}>
                        <input type="hidden" name="id" value={lead.id} />
                        <SubmitButton
                          size="sm"
                          pendingLabel="Salvando"
                          confirm={`Confirmar o pagamento de ${formatBRL(amount)} para ${payee.name}?`}
                        >
                          Marcar como pago
                        </SubmitButton>
                      </form>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </Section>

      <Section
        id="pagos"
        icon={<CircleCheck className="h-4 w-4" strokeWidth={1.9} />}
        title="Pagos recentemente"
        description="Os últimos 15 pagamentos, com a data e quem marcou."
      >
        <Card>
          {recentlyPaid.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Nenhum pagamento registrado"
              description="Os pagamentos marcados aqui aparecem neste histórico."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Quem recebeu</Th>
                  <Th>Indicação</Th>
                  <Th>Pago em</Th>
                  <Th>Marcado por</Th>
                  <Th align="right">Valor</Th>
                </tr>
              </thead>
              <tbody>
                {recentlyPaid.map((lead) => {
                  const payee = payeeOf(lead);
                  return (
                    <tr key={lead.id}>
                      <Td>
                        <div className="font-medium text-ink-900">
                          {payee.name}
                        </div>
                        <div className="text-xs text-ink-500">{payee.kind}</div>
                      </Td>
                      <Td>
                        <div className="text-ink-900">{lead.name}</div>
                        <div className="text-xs text-ink-500">
                          {lead.campaign.title}
                        </div>
                      </Td>
                      <Td>
                        {lead.paidAt
                          ? formatDateTime(lead.paidAt)
                          : "Antes do registro de datas"}
                      </Td>
                      <Td>{lead.paidBy ?? "—"}</Td>
                      <Td align="right">{formatBRL(leadReward(lead))}</Td>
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

const payeeInclude = {
  campaign: { select: { title: true, rewardAmountBrl: true } },
  broker: { select: { name: true, email: true, phone: true, pixKey: true } },
  affiliate: { select: { name: true, phone: true, pixKey: true, type: true } },
  referrer: { select: { name: true, phone: true, pixKey: true } },
} as const;

type PayeeLead = {
  broker: {
    name: string | null;
    email: string;
    phone: string | null;
    pixKey: string | null;
  } | null;
  affiliate: {
    name: string;
    phone: string | null;
    pixKey: string | null;
    type: string;
  } | null;
  referrer: { name: string; phone: string; pixKey: string | null } | null;
};

/** Quem recebe: o afiliado do link, senão o indicador avulso, senão o corretor. */
function payeeOf(lead: PayeeLead) {
  if (lead.affiliate) {
    return {
      name: lead.affiliate.name,
      kind: lead.affiliate.type === "CLIENTE" ? "Cliente promotor" : "Afiliado",
      phone: lead.affiliate.phone,
      pixKey: lead.affiliate.pixKey,
    };
  }
  if (lead.referrer) {
    return {
      name: lead.referrer.name,
      kind: "Indicador avulso",
      phone: lead.referrer.phone,
      pixKey: lead.referrer.pixKey,
    };
  }
  return {
    name: lead.broker?.name ?? lead.broker?.email ?? "Sem origem",
    kind: lead.broker ? "Corretor" : "Sem origem",
    phone: lead.broker?.phone ?? null,
    pixKey: lead.broker?.pixKey ?? null,
  };
}

function Summary({
  label,
  value,
  hint,
  warn,
}: {
  label: string;
  value: string;
  hint: string;
  warn?: boolean;
}) {
  return (
    <Card>
      <div className="p-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          {label}
        </div>
        <div className="mt-1 text-2xl font-semibold text-ink-900">{value}</div>
        <div
          className={
            warn ? "mt-1 text-xs text-sun-700" : "mt-1 text-xs text-ink-500"
          }
        >
          {hint}
        </div>
      </div>
    </Card>
  );
}
