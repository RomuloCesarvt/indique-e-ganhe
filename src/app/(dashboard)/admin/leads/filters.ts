import type { Prisma } from "@prisma/client";
import { LEAD_STATUS, PAYMENT_STATUS } from "@/lib/domain";
import { onlyDigits } from "@/lib/format";

export type LeadSearchParams = {
  q?: string;
  status?: string;
  payment?: string;
  campaign?: string;
};

/**
 * Traduz os filtros da URL em uma cláusula `where` do Prisma.
 * Compartilhado entre a tabela e a exportação em CSV, para que o arquivo
 * baixado contenha exatamente as linhas que estão na tela.
 *
 * A busca livre cobre o que a especificação pede: nome, telefone, CPF,
 * ID da indicação e código do indicador (cliente, afiliado ou avulso).
 */
export function buildLeadFilter(params: LeadSearchParams): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = {};

  if (params.status && params.status in LEAD_STATUS) where.status = params.status;
  if (params.payment && params.payment in PAYMENT_STATUS) {
    where.paymentStatus = params.payment;
  }
  if (params.campaign) where.campaignId = params.campaign;

  const term = params.q?.trim().replace(/^#/, "");
  if (term) {
    const digits = onlyDigits(term);
    // Só trata como telefone/CPF quando o termo parece um número: sem isso, o
    // "1" de um código como "IN-DEMO1" casaria com quase todo telefone.
    const looksLikeNumber = digits.length >= 4 && !/[a-z]/i.test(term);
    const code = term.toUpperCase();
    where.OR = [
      { name: { contains: term } },
      { affiliate: { name: { contains: term } } },
      { referrer: { name: { contains: term } } },
      { affiliate: { code } },
      { referrer: { code } },
      ...(term.length >= 6 ? [{ id: { endsWith: term.toLowerCase() } }] : []),
      ...(looksLikeNumber
        ? [{ phone: { contains: digits } }, { cpf: { contains: digits } }]
        : []),
    ];
  }

  return where;
}
