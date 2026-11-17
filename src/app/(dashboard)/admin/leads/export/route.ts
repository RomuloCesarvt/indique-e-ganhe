import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { leadReward, leadStatus, paymentStatus } from "@/lib/domain";
import { formatCPF, formatDateTime, formatPhone } from "@/lib/format";
import { AFFILIATE_TYPE, affiliateType } from "@/lib/network";
import { buildLeadFilter, type LeadSearchParams } from "../filters";

/**
 * Exporta as indicações filtradas em CSV — o formato que o financeiro e o
 * comercial já usam. Respeita exatamente os filtros da tela.
 *
 * Usamos ";" como separador e BOM UTF-8 porque é o que o Excel em pt-BR abre
 * corretamente sem pedir configuração de importação.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Acesso negado.", { status: 403 });
  }

  const url = new URL(request.url);
  const params: LeadSearchParams = {
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    payment: url.searchParams.get("payment") ?? undefined,
    campaign: url.searchParams.get("campaign") ?? undefined,
  };

  const leads = await prisma.lead.findMany({
    where: buildLeadFilter(params),
    include: {
      campaign: { select: { title: true, rewardAmountBrl: true } },
      broker: { select: { name: true, email: true } },
      affiliate: {
        select: {
          name: true,
          type: true,
          code: true,
          phone: true,
          email: true,
          pixKey: true,
          user: { select: { name: true, email: true } },
        },
      },
      referrer: { select: { name: true, phone: true, email: true, code: true, pixKey: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const header = [
    "Data",
    "ID da indicacao",
    "Indicado",
    "Telefone",
    "E-mail do indicado",
    "CPF",
    "Campanha",
    "Beneficio (R$)",
    "Corretor responsavel",
    "Origem",
    "Quem recebe",
    "Codigo do indicador",
    "Contato de quem recebe",
    "E-mail de quem recebe",
    "Chave PIX",
    "Situacao do lead",
    "Situacao do beneficio",
  ];

  const rows = leads.map((lead) => {
    const broker = lead.broker ?? lead.affiliate?.user;
    const origin = lead.affiliate
      ? AFFILIATE_TYPE[affiliateType(lead.affiliate.type)].label
      : lead.referrer
        ? "Indicador avulso"
        : lead.broker
          ? "Link do corretor"
          : "Sem origem";
    const payee = lead.affiliate ?? lead.referrer;

    return [
      formatDateTime(lead.createdAt),
      lead.id,
      lead.name,
      formatPhone(lead.phone),
      lead.email ?? "",
      formatCPF(lead.cpf),
      lead.campaign.title,
      leadReward(lead).toFixed(2).replace(".", ","),
      broker?.name ?? broker?.email ?? "",
      origin,
      payee?.name ?? broker?.name ?? "",
      payee?.code ?? "",
      formatPhone(payee?.phone),
      payee?.email ?? "",
      payee?.pixKey ?? "",
      leadStatus(lead.status).label,
      paymentStatus(lead.paymentStatus).label,
    ];
  });

  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvCell).join(";"))
    .join("\r\n");

  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="indicacoes-${stamp}.csv"`,
    },
  });
}

/** Envolve em aspas e duplica as aspas internas, como manda o formato CSV. */
function escapeCsvCell(value: string) {
  // Células que começam com = + - @ viram fórmula no Excel: prefixa com apóstrofo.
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
