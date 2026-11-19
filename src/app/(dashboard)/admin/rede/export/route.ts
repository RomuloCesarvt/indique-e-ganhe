import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatPhone } from "@/lib/format";
import { networkKindLabel } from "@/lib/network";
import {
  filterMembers,
  getNetworkPanel,
  rankMembers,
  type NetworkFilter,
} from "@/lib/network-stats";

/**
 * Exporta a rede de indicação em CSV, respeitando os filtros da tela — útil
 * para o financeiro conferir chaves PIX e valores a pagar.
 *
 * O link secreto das áreas fica de fora de propósito: quem tem o link entra
 * na área da pessoa, então ele não deve circular em planilhas.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Acesso negado.", { status: 403 });
  }

  const url = new URL(request.url);
  const filter: NetworkFilter = {
    q: url.searchParams.get("q") ?? undefined,
    tipo: url.searchParams.get("tipo") ?? undefined,
    corretor: url.searchParams.get("corretor") ?? undefined,
    praca: url.searchParams.get("praca") ?? undefined,
    campanha: url.searchParams.get("campanha") ?? undefined,
  };

  const panel = await getNetworkPanel();
  const members = rankMembers(filterMembers(panel.members, filter));
  const money = (value: number) => value.toFixed(2).replace(".", ",");

  const header = [
    "Tipo",
    "Nome",
    "Codigo",
    "Detalhe",
    "Corretor responsavel",
    "WhatsApp",
    "E-mail",
    "Chave PIX",
    "Indicacoes",
    "Vendas",
    "A pagar (R$)",
    "Pago (R$)",
    "Cadastrado em",
  ];

  const rows = members.map((member) => [
    networkKindLabel(member.kind),
    member.name,
    member.code,
    member.detail,
    member.brokers.map((broker) => broker.name).join(", ") || "Sem corretor",
    formatPhone(member.phone),
    member.email ?? "",
    member.pixKey ?? "",
    String(member.totals.leads),
    String(member.totals.sold),
    money(member.totals.owed),
    money(member.totals.awarded),
    formatDate(member.createdAt),
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => {
      // Neutraliza células que o Excel leria como fórmula (= + - @).
      const text = String(cell ?? "");
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    }).join(";"))
    .join("\r\n");

  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rede-indicacao-${stamp}.csv"`,
    },
  });
}
