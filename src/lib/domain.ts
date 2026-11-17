/**
 * Fonte única de verdade para os "estados" do sistema.
 *
 * O banco guarda strings cruas (o SQLite não tem enum), então é aqui que
 * definimos o que cada string significa, como ela aparece na tela e em que
 * ordem ela acontece no funil. Qualquer tela que mostre status deve importar
 * daqui — assim o rótulo nunca diverge entre o painel do admin e o do corretor.
 */

export type LeadStatus =
  | "NEW"
  | "VALID"
  | "IN_SERVICE"
  | "RESERVED"
  | "SOLD"
  | "CANCELED";

export type PaymentStatus = "A_LIBERAR" | "LIBERADO" | "PAGO" | "CANCELADO";

type Tone = "neutral" | "info" | "warning" | "success" | "danger" | "brand";

export const LEAD_STATUS: Record<
  LeadStatus,
  { label: string; description: string; tone: Tone }
> = {
  NEW: {
    label: "Novo",
    description: "Indicação recém-recebida, ainda não conferida.",
    tone: "info",
  },
  VALID: {
    label: "Válido",
    description: "Dados conferidos: é um contato real e elegível.",
    tone: "brand",
  },
  IN_SERVICE: {
    label: "Em atendimento",
    description: "Um corretor já está conversando com o indicado.",
    tone: "warning",
  },
  RESERVED: {
    label: "Reserva",
    description: "O indicado reservou um lote; falta assinar.",
    tone: "warning",
  },
  SOLD: {
    label: "Venda concluída",
    description: "Contrato fechado — gera benefício para quem indicou.",
    tone: "success",
  },
  CANCELED: {
    label: "Cancelado / Distrato",
    description: "Não avançou ou o contrato foi desfeito.",
    tone: "danger",
  },
};

export const PAYMENT_STATUS: Record<
  PaymentStatus,
  { label: string; description: string; tone: Tone }
> = {
  A_LIBERAR: {
    label: "A liberar",
    description: "Aguardando a venda ser confirmada pelo financeiro.",
    tone: "neutral",
  },
  LIBERADO: {
    label: "Liberado",
    description: "Aprovado para pagamento, ainda não pago.",
    tone: "warning",
  },
  PAGO: {
    label: "Pago",
    description: "Benefício já transferido para quem indicou.",
    tone: "success",
  },
  CANCELADO: {
    label: "Cancelado",
    description: "Benefício não será pago (distrato, fraude, etc).",
    tone: "danger",
  },
};

/**
 * Valor do benefício de uma indicação: o congelado na criação, ou o da campanha
 * para as indicações antigas, anteriores ao congelamento.
 */
export function leadReward(lead: {
  rewardAmountBrl?: number | null;
  campaign: { rewardAmountBrl: number };
}) {
  return lead.rewardAmountBrl ?? lead.campaign.rewardAmountBrl;
}

/** Ordem em que o lead caminha no funil — usada nos gráficos do dashboard. */
export const FUNNEL_ORDER: LeadStatus[] = [
  "NEW",
  "VALID",
  "IN_SERVICE",
  "RESERVED",
  "SOLD",
];

export const LEAD_STATUS_KEYS = Object.keys(LEAD_STATUS) as LeadStatus[];
export const PAYMENT_STATUS_KEYS = Object.keys(PAYMENT_STATUS) as PaymentStatus[];

export function leadStatus(value: string) {
  return LEAD_STATUS[value as LeadStatus] ?? LEAD_STATUS.NEW;
}

export function paymentStatus(value: string) {
  return PAYMENT_STATUS[value as PaymentStatus] ?? PAYMENT_STATUS.A_LIBERAR;
}

/** Templates de landing page disponíveis para uma campanha. */
export const LP_TEMPLATES = [
  { value: "v1", label: "Clássico", hint: "Formulário direto, carrega rápido." },
  { value: "v2", label: "Moderno", hint: "Capa colorida e prova social." },
  { value: "v3", label: "Destaque no prêmio", hint: "O valor do benefício vira o herói da página." },
] as const;

/** Situação de uma campanha em relação à data de hoje. */
export type CampaignPhase = "scheduled" | "active" | "expired";

export function campaignPhase(
  start: Date,
  end: Date,
  now: Date = new Date(),
): { phase: CampaignPhase; label: string; tone: Tone } {
  if (now < start) {
    return { phase: "scheduled", label: "Agendada", tone: "info" };
  }
  if (now > endOfDay(end)) {
    return { phase: "expired", label: "Encerrada", tone: "neutral" };
  }
  return { phase: "active", label: "Ativa", tone: "success" };
}

/* ------------------------------------------------------------ Empreendimentos */

export type ProductStage = "EM_BREVE" | "LANCAMENTO" | "ULTIMAS_UNIDADES" | "EM_OBRAS" | "ENTREGUE";

export const PRODUCT_STAGE: Record<ProductStage, { label: string; tone: Tone }> = {
  EM_BREVE: { label: "Em breve", tone: "info" },
  LANCAMENTO: { label: "Lançamento", tone: "warning" },
  ULTIMAS_UNIDADES: { label: "Últimas unidades", tone: "danger" },
  EM_OBRAS: { label: "Em obras", tone: "brand" },
  ENTREGUE: { label: "Entregue", tone: "success" },
};

export const PRODUCT_STAGE_KEYS = Object.keys(PRODUCT_STAGE) as ProductStage[];

export function productStage(value: string | null | undefined) {
  return PRODUCT_STAGE[value as ProductStage] ?? PRODUCT_STAGE.LANCAMENTO;
}

/** Diferenciais são gravados como "a|b|c" para caber num único campo. */
export function parseHighlights(value: string | null | undefined) {
  return (value ?? "")
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Números institucionais da Moura Leite (site oficial, set/2026). */
export const COMPANY_FACTS = [
  { value: "30+", label: "anos de urbanismo" },
  { value: "12 mil+", label: "famílias com seu lote" },
  { value: "12", label: "municípios transformados" },
  { value: "100%", label: "das obras entregues no prazo" },
] as const;

/* --------------------------------------------------------- Níveis do corretor */

/**
 * Jornada do corretor, inspirada na árvore da logo. Quanto mais vendas
 * validadas, mais a árvore cresce — um incentivo visível, sem regra de
 * comissão diferente por trás (isso continua definido na campanha).
 */
export const BROKER_LEVELS = [
  { name: "Semente", minSales: 0 },
  { name: "Muda", minSales: 3 },
  { name: "Árvore", minSales: 10 },
  { name: "Floresta", minSales: 25 },
] as const;

export function brokerLevel(sales: number) {
  let index = 0;
  BROKER_LEVELS.forEach((level, i) => {
    if (sales >= level.minSales) index = i;
  });
  const current = BROKER_LEVELS[index];
  const next = BROKER_LEVELS[index + 1];
  const progress = next
    ? (sales - current.minSales) / (next.minSales - current.minSales)
    : 1;
  return {
    current,
    next,
    index,
    progress: Math.max(0, Math.min(1, progress)),
    missing: next ? next.minSales - sales : 0,
  };
}

/** As datas são gravadas à meia-noite; o último dia da campanha vale inteiro. */
export function endOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}
