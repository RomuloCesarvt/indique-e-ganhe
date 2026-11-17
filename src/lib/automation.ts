import { after } from "next/server";
import prisma from "./prisma";
import { formatBRLShort } from "./format";
import { getBaseUrl, affiliateAreaPath, referrerAreaPath } from "./links";

/**
 * Réguas de comunicação (WhatsApp e e-mail).
 *
 * Como funciona:
 *  1. Um evento acontece com uma indicação (cadastrada, virou venda, benefício
 *     pago...). A tela chama `scheduleLeadEvent`.
 *  2. Para cada régua ativa daquele evento e público, cada mensagem vira uma
 *     linha da fila (`Message`), com data de envio = agora + atraso.
 *  3. `processDue` envia o que já venceu. Roda logo após o evento (mensagens
 *     imediatas), no botão "Processar agora" e no cron.
 *
 * Sem credenciais configuradas nada sai do sistema: a mensagem fica como
 * "Simulada" no histórico. Assim dá para montar e testar as réguas antes de
 * ligar o WhatsApp e o e-mail de verdade.
 */

/* --------------------------------------------------------------- Vocabulário */

export const TRIGGERS = {
  LEAD_CREATED: { label: "Indicação recebida", hint: "Assim que alguém é indicado" },
  LEAD_VALID: { label: "Indicação validada", hint: "Dados conferidos pela equipe" },
  LEAD_IN_SERVICE: { label: "Em atendimento", hint: "Um consultor começou a conversar" },
  LEAD_RESERVED: { label: "Lote reservado", hint: "A reserva foi feita" },
  LEAD_SOLD: { label: "Venda concluída", hint: "A venda foi validada" },
  LEAD_CANCELED: { label: "Cancelada ou distrato", hint: "A negociação não avançou" },
  BENEFIT_RELEASED: { label: "Benefício liberado", hint: "O financeiro liberou o PIX" },
  BENEFIT_PAID: { label: "Benefício pago", hint: "O PIX foi enviado" },
} as const;
export type Trigger = keyof typeof TRIGGERS;
export const TRIGGER_KEYS = Object.keys(TRIGGERS) as Trigger[];

export const CHANNELS = {
  WHATSAPP: { label: "WhatsApp" },
  EMAIL: { label: "E-mail" },
} as const;
export type Channel = keyof typeof CHANNELS;

/** Cada público tem a sua régua: tom e conteúdo mudam conforme quem recebe. */
export const AUDIENCES = {
  INDICADO: { label: "Indicado", hint: "Quem foi indicado e vai ser atendido" },
  CLIENTE: { label: "Cliente promotor", hint: "Já comprou e indica" },
  PARCEIRO: { label: "Afiliado", hint: "Comércio, influenciador ou imobiliária" },
  AVULSO: { label: "Indicador avulso", hint: "Indicou sem ter link próprio" },
  CORRETOR: { label: "Corretor", hint: "Responsável pelo atendimento" },
} as const;
export type Audience = keyof typeof AUDIENCES;
export const AUDIENCE_KEYS = Object.keys(AUDIENCES) as Audience[];

export const MESSAGE_STATUS = {
  PENDING: { label: "Na fila", tone: "info" },
  SENDING: { label: "Enviando", tone: "info" },
  SENT: { label: "Enviada", tone: "success" },
  SIMULATED: { label: "Simulada", tone: "brand" },
  FAILED: { label: "Falhou", tone: "danger" },
  SKIPPED: { label: "Ignorada", tone: "neutral" },
} as const;

/** Variáveis que o texto pode usar: `{{nome}}`. */
export const VARIABLES: Array<{ key: string; label: string }> = [
  { key: "nome", label: "Primeiro nome de quem recebe" },
  { key: "indicado", label: "Nome de quem foi indicado" },
  { key: "indicador", label: "Nome de quem indicou" },
  { key: "empreendimento", label: "Nome do empreendimento" },
  { key: "cidade", label: "Cidade (praça)" },
  { key: "premio", label: "Valor do PIX de quem indica" },
  { key: "desconto", label: "Desconto de quem compra" },
  { key: "link", label: "Link: da área de quem indica, ou da campanha para o indicado" },
  { key: "corretor", label: "Nome do corretor responsável" },
  { key: "codigo", label: "Código do indicador" },
];

/* ---------------------------------------------------------------- Modelos */

/** Troca `{{variavel}}` pelo valor; devolve também os valores na ordem em que aparecem. */
export function renderTemplate(template: string, vars: Record<string, string>) {
  const ordered: string[] = [];
  const text = template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_match, key: string) => {
    const value = vars[key.toLowerCase()] ?? "";
    ordered.push(value);
    return value;
  });
  return { text, ordered };
}

export function formatDelay(minutes: number) {
  if (minutes <= 0) return "Imediato";
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? "dia" : "dias"} depois`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hora" : "horas"} depois`;
  }
  return `${minutes} min depois`;
}

/* --------------------------------------------------------- Agendar mensagens */

type Recipient = { name: string; phone: string | null; email: string | null; area: string | null };

/**
 * Registra, na fila, as mensagens das réguas ativas para este evento.
 * Nunca lança erro: uma falha na automação não pode derrubar a indicação.
 */
export async function scheduleLeadEvent(leadId: string, trigger: Trigger) {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        campaign: { include: { product: { include: { plaza: true } } } },
        affiliate: true,
        referrer: true,
        broker: { select: { name: true, email: true, phone: true } },
      },
    });
    if (!lead) return 0;

    const cadences = await prisma.cadence.findMany({
      where: {
        active: true,
        trigger,
        OR: [{ campaignId: null }, { campaignId: lead.campaignId }],
      },
      include: { steps: { orderBy: { position: "asc" } } },
    });
    if (cadences.length === 0) return 0;

    const baseUrl = await getBaseUrl();
    const campaign = lead.campaign;
    const indicator =
      lead.affiliate?.name ?? lead.referrer?.name ?? lead.broker?.name ?? "um amigo";
    const indicatorCode = lead.affiliate?.code ?? lead.referrer?.code ?? "";
    const areaPath = lead.affiliate
      ? affiliateAreaPath(lead.affiliate.accessToken)
      : lead.referrer
        ? referrerAreaPath(lead.referrer.accessToken)
        : null;

    const recipientFor = (audience: string): Recipient | null => {
      switch (audience) {
        case "INDICADO":
          return {
            name: lead.name,
            phone: lead.phone,
            email: lead.email,
            area: `/indique/${campaign.slug}`,
          };
        case "CLIENTE":
        case "PARCEIRO":
          return lead.affiliate && lead.affiliate.type === audience
            ? {
                name: lead.affiliate.name,
                phone: lead.affiliate.phone,
                email: lead.affiliate.email,
                area: areaPath,
              }
            : null;
        case "AVULSO":
          return lead.referrer
            ? { name: lead.referrer.name, phone: lead.referrer.phone, email: lead.referrer.email, area: areaPath }
            : null;
        case "CORRETOR":
          return lead.broker
            ? { name: lead.broker.name ?? "", phone: lead.broker.phone, email: lead.broker.email, area: "/corretor" }
            : null;
        default:
          return null;
      }
    };

    let created = 0;
    for (const cadence of cadences) {
      const recipient = recipientFor(cadence.audience);
      if (!recipient) continue;

      const contact = cadence.channel === "EMAIL" ? recipient.email : recipient.phone;
      const vars: Record<string, string> = {
        nome: recipient.name.split(" ")[0] ?? "",
        indicado: lead.name.split(" ")[0] ?? lead.name,
        indicador: indicator.split(" ")[0] ?? indicator,
        empreendimento: campaign.product.name,
        cidade: campaign.product.plaza.name,
        premio: formatBRLShort(campaign.rewardAmountBrl),
        desconto: campaign.buyerDiscountBrl > 0 ? formatBRLShort(campaign.buyerDiscountBrl) : "",
        link: recipient.area ? `${baseUrl}${recipient.area}` : baseUrl,
        corretor: lead.broker?.name?.split(" ")[0] ?? "nossa equipe",
        codigo: indicatorCode,
      };

      for (const step of cadence.steps) {
        const body = renderTemplate(step.body, vars);
        const subject = step.subject ? renderTemplate(step.subject, vars).text : null;
        try {
          await prisma.message.create({
            data: {
              leadId: lead.id,
              stepId: step.id,
              cadenceName: cadence.name,
              channel: cadence.channel,
              audience: cadence.audience,
              toName: recipient.name,
              to: contact,
              subject,
              body: body.text,
              waTemplate: step.waTemplate,
              params: JSON.stringify(body.ordered),
              status: contact ? "PENDING" : "SKIPPED",
              error: contact
                ? null
                : cadence.channel === "EMAIL"
                  ? "Destinatário sem e-mail cadastrado."
                  : "Destinatário sem WhatsApp cadastrado.",
              scheduledAt: new Date(Date.now() + step.delayMinutes * 60_000),
            },
          });
          created += 1;
        } catch {
          // Já existe (lead + mensagem): o evento foi repetido; não duplica.
        }
      }
    }
    return created;
  } catch (error) {
    console.error("[automação] falha ao agendar", error);
    return 0;
  }
}

/* ------------------------------------------------------------- Provedores */

export function providerStatus() {
  return {
    whatsapp: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
    cron: Boolean(process.env.CRON_SECRET),
  };
}

type Outgoing = {
  to: string;
  subject: string | null;
  body: string;
  waTemplate: string | null;
  params: string[];
};

async function sendWhatsApp(message: Outgoing) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return { simulated: true as const };

  const digits = message.to.replace(/\D/g, "");
  const to = digits.length <= 11 ? `55${digits}` : digits;
  const payload = message.waTemplate
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: message.waTemplate,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "pt_BR" },
          components: message.params.length
            ? [{ type: "body", parameters: message.params.map((text) => ({ type: "text", text })) }]
            : [],
        },
      }
    : { messaging_product: "whatsapp", to, type: "text", text: { body: message.body } };

  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as {
    messages?: Array<{ id: string }>;
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(data.error?.message ?? `WhatsApp respondeu ${response.status}`);
  return { simulated: false as const, provider: "meta", providerId: data.messages?.[0]?.id ?? null };
}

async function sendEmail(message: Outgoing) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { simulated: true as const };

  const html = message.body
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`)
    .join("");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [message.to], subject: message.subject ?? "Indique e Ganhe", html, text: message.body }),
  });
  const data = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!response.ok) throw new Error(data.message ?? `E-mail respondeu ${response.status}`);
  return { simulated: false as const, provider: "resend", providerId: data.id ?? null };
}

/* ------------------------------------------------------------------- Envio */

/** Envia o que já venceu na fila. Cada mensagem é "reservada" antes, para não sair duas vezes. */
export async function processDue(limit = 25) {
  const due = await prisma.message.findMany({
    where: { status: "PENDING", scheduledAt: { lte: new Date() } },
    orderBy: { scheduledAt: "asc" },
    take: limit,
  });

  let sent = 0;
  let failed = 0;
  for (const message of due) {
    const claimed = await prisma.message.updateMany({
      where: { id: message.id, status: "PENDING" },
      data: { status: "SENDING" },
    });
    if (claimed.count === 0 || !message.to) continue;

    try {
      const outgoing: Outgoing = {
        to: message.to,
        subject: message.subject,
        body: message.body,
        waTemplate: message.waTemplate,
        params: message.params ? (JSON.parse(message.params) as string[]) : [],
      };
      const result = message.channel === "EMAIL" ? await sendEmail(outgoing) : await sendWhatsApp(outgoing);
      await prisma.message.update({
        where: { id: message.id },
        data: result.simulated
          ? { status: "SIMULATED", sentAt: new Date(), provider: "teste" }
          : { status: "SENT", sentAt: new Date(), provider: result.provider, providerId: result.providerId },
      });
      sent += 1;
    } catch (error) {
      await prisma.message.update({
        where: { id: message.id },
        data: { status: "FAILED", error: error instanceof Error ? error.message.slice(0, 300) : "Erro ao enviar." },
      });
      failed += 1;
    }
  }
  return { due: due.length, sent, failed };
}

/* -------------------------------------------------------- Réguas já prontas */

type SeedStep = { delay: number; subject?: string; body: string };
type SeedCadence = { name: string; channel: Channel; audience: Audience; trigger: Trigger; steps: SeedStep[] };

const DAY = 1440;

/**
 * Ponto de partida: três réguas segmentadas, uma para cada público que recebe
 * comunicação do programa — o cliente promotor, o afiliado e o indicado. Cada
 * régua acompanha a indicação do início ao fim, no tom de quem recebe. Dá para
 * editar tudo na tela de automações.
 */
export const DEFAULT_CADENCES: SeedCadence[] = [
  /* ------------------------------------------------------ Régua do cliente */
  {
    name: "Cliente promotor · indicação recebida",
    channel: "WHATSAPP",
    audience: "CLIENTE",
    trigger: "LEAD_CREATED",
    steps: [
      { delay: 0, body: "Oi, {{nome}}! Recebemos sua indicação: {{indicado}} para o {{empreendimento}}. Obrigado por recomendar a Moura Leite! Acompanhe cada etapa na sua área: {{link}}" },
    ],
  },
  {
    name: "Cliente promotor · indicação recebida (e-mail)",
    channel: "EMAIL",
    audience: "CLIENTE",
    trigger: "LEAD_CREATED",
    steps: [
      { delay: 0, subject: "Recebemos a sua indicação, {{nome}}", body: "Olá, {{nome}}!\n\nRecebemos a sua indicação: {{indicado}}, para o {{empreendimento}}, em {{cidade}}. Quem é da família indica, e a sua recomendação vale muito para nós.\n\nA nossa equipe já está cuidando do atendimento. Você acompanha cada etapa na sua área: {{link}}\n\nUm abraço,\nMoura Leite Loteamentos" },
    ],
  },
  {
    name: "Cliente promotor · em atendimento",
    channel: "WHATSAPP",
    audience: "CLIENTE",
    trigger: "LEAD_IN_SERVICE",
    steps: [
      { delay: 0, body: "{{nome}}, a sua indicação {{indicado}} já está sendo atendida pela equipe Moura Leite. Quando houver novidade, avisamos por aqui." },
    ],
  },
  {
    name: "Cliente promotor · lote reservado",
    channel: "WHATSAPP",
    audience: "CLIENTE",
    trigger: "LEAD_RESERVED",
    steps: [
      { delay: 0, body: "{{nome}}, boa notícia: {{indicado}} reservou um lote no {{empreendimento}}! Falta só a assinatura do contrato. Você ganha mais um vizinho!" },
    ],
  },
  {
    name: "Cliente promotor · venda concluída",
    channel: "WHATSAPP",
    audience: "CLIENTE",
    trigger: "LEAD_SOLD",
    steps: [
      { delay: 0, body: "{{nome}}, a venda do {{empreendimento}} que você indicou foi concluída! Seu benefício de {{premio}} está sendo liberado. Detalhes na sua área: {{link}}" },
    ],
  },
  {
    name: "Cliente promotor · venda concluída (e-mail)",
    channel: "EMAIL",
    audience: "CLIENTE",
    trigger: "LEAD_SOLD",
    steps: [
      { delay: 0, subject: "Sua indicação virou venda!", body: "Olá, {{nome}}!\n\nA venda do {{empreendimento}} que você indicou foi concluída. O seu benefício de {{premio}} está sendo liberado pelo financeiro e será pago no PIX.\n\nConfira a sua chave PIX e acompanhe tudo aqui: {{link}}\n\nObrigado por fazer parte da família Moura Leite!" },
    ],
  },
  {
    name: "Cliente promotor · benefício pago",
    channel: "WHATSAPP",
    audience: "CLIENTE",
    trigger: "BENEFIT_PAID",
    steps: [
      { delay: 0, body: "{{nome}}, o PIX de {{premio}} pela sua indicação foi enviado. Obrigado por fazer parte da família Moura Leite!" },
    ],
  },

  /* ----------------------------------------------------- Régua do afiliado */
  {
    name: "Afiliado · indicação recebida",
    channel: "WHATSAPP",
    audience: "PARCEIRO",
    trigger: "LEAD_CREATED",
    steps: [
      { delay: 0, body: "Olá, {{nome}}! Uma nova indicação chegou pelo seu link: {{indicado}}, para o {{empreendimento}}. Nossa equipe já cuida do atendimento. Acompanhe na sua área: {{link}}" },
    ],
  },
  {
    name: "Afiliado · indicação recebida (e-mail)",
    channel: "EMAIL",
    audience: "PARCEIRO",
    trigger: "LEAD_CREATED",
    steps: [
      { delay: 0, subject: "Nova indicação pelo seu link: {{indicado}}", body: "Olá, {{nome}}!\n\nUma nova indicação chegou pelo seu link: {{indicado}}, para o {{empreendimento}}, em {{cidade}}.\n\nVocê só indica: a equipe Moura Leite atende, apresenta o empreendimento e cuida do contrato. Acompanhe cada etapa na sua área: {{link}}\n\nSeguimos juntos,\nMoura Leite Loteamentos" },
    ],
  },
  {
    name: "Afiliado · em atendimento",
    channel: "WHATSAPP",
    audience: "PARCEIRO",
    trigger: "LEAD_IN_SERVICE",
    steps: [
      { delay: 0, body: "{{nome}}, a indicação {{indicado}} já está em atendimento com a equipe Moura Leite. Você acompanha pela sua área: {{link}}" },
    ],
  },
  {
    name: "Afiliado · lote reservado",
    channel: "WHATSAPP",
    audience: "PARCEIRO",
    trigger: "LEAD_RESERVED",
    steps: [
      { delay: 0, body: "{{nome}}, {{indicado}} reservou um lote no {{empreendimento}}! Falta a assinatura do contrato para a venda ser validada e o seu benefício de {{premio}} ser liberado." },
    ],
  },
  {
    name: "Afiliado · venda concluída",
    channel: "WHATSAPP",
    audience: "PARCEIRO",
    trigger: "LEAD_SOLD",
    steps: [
      { delay: 0, body: "{{nome}}, a venda do {{empreendimento}} indicada por você foi concluída! O benefício de {{premio}} entra na fila de pagamento. Acompanhe: {{link}}" },
    ],
  },
  {
    name: "Afiliado · venda concluída (e-mail)",
    channel: "EMAIL",
    audience: "PARCEIRO",
    trigger: "LEAD_SOLD",
    steps: [
      { delay: 0, subject: "Venda concluída: {{empreendimento}}", body: "Olá, {{nome}}!\n\nA venda do {{empreendimento}} indicada pelo seu link foi concluída. O benefício de {{premio}} foi para a fila de pagamento do financeiro e sai no PIX.\n\nConfira os seus dados de pagamento: {{link}}\n\nObrigado pela parceria!" },
    ],
  },
  {
    name: "Afiliado · benefício pago",
    channel: "WHATSAPP",
    audience: "PARCEIRO",
    trigger: "BENEFIT_PAID",
    steps: [
      { delay: 0, body: "{{nome}}, o PIX de {{premio}} da indicação do {{empreendimento}} foi enviado. Seguimos juntos!" },
    ],
  },

  /* ----------------------------------------------------- Régua do indicado */
  {
    name: "Indicado · boas-vindas",
    channel: "WHATSAPP",
    audience: "INDICADO",
    trigger: "LEAD_CREATED",
    steps: [
      { delay: 0, body: "Oi, {{nome}}! {{indicador}} indicou você para o {{empreendimento}}, em {{cidade}}. Um consultor da Moura Leite vai falar com você em breve. Quem compra por indicação ganha {{desconto}} de desconto no lote." },
      { delay: 2 * DAY, body: "{{nome}}, ainda está pensando no {{empreendimento}}? Veja a página e tire suas dúvidas com a nossa equipe: {{link}}" },
      { delay: 7 * DAY, body: "{{nome}}, a indicação de {{indicador}} continua valendo para o {{empreendimento}}, com {{desconto}} de desconto no lote. Quer agendar uma visita? É só responder esta mensagem." },
    ],
  },
  {
    name: "Indicado · em atendimento",
    channel: "WHATSAPP",
    audience: "INDICADO",
    trigger: "LEAD_IN_SERVICE",
    steps: [
      { delay: 0, body: "{{nome}}, aqui é {{corretor}}, da Moura Leite. Fico à disposição para apresentar o {{empreendimento}}, tirar dúvidas e combinar a sua visita." },
    ],
  },
  {
    name: "Indicado · lote reservado",
    channel: "WHATSAPP",
    audience: "INDICADO",
    trigger: "LEAD_RESERVED",
    steps: [
      { delay: 0, body: "Parabéns, {{nome}}! Seu lote no {{empreendimento}} está reservado. Falta só a assinatura do contrato, e o seu desconto de {{desconto}} já está garantido." },
    ],
  },
  {
    name: "Indicado · venda concluída",
    channel: "WHATSAPP",
    audience: "INDICADO",
    trigger: "LEAD_SOLD",
    steps: [
      { delay: 0, body: "{{nome}}, bem-vindo à família Moura Leite! Sua compra no {{empreendimento}} foi concluída, com o desconto de {{desconto}} da indicação de {{indicador}}. Obrigado pela confiança!" },
    ],
  },
];

export async function seedDefaultCadences() {
  const existing = await prisma.cadence.count();
  if (existing > 0) return 0;
  for (const cadence of DEFAULT_CADENCES) {
    await prisma.cadence.create({
      data: {
        name: cadence.name,
        channel: cadence.channel,
        audience: cadence.audience,
        trigger: cadence.trigger,
        steps: {
          create: cadence.steps.map((step, index) => ({
            position: index,
            delayMinutes: step.delay,
            subject: step.subject ?? null,
            body: step.body,
          })),
        },
      },
    });
  }
  return DEFAULT_CADENCES.length;
}

/**
 * Atalho para as telas: agenda as mensagens do evento e, depois de responder
 * ao usuário, envia as que já venceram (as imediatas). Nunca lança erro.
 */
export async function fireLeadEvent(leadId: string, trigger: Trigger) {
  const created = await scheduleLeadEvent(leadId, trigger);
  if (created > 0) {
    try {
      after(async () => {
        await processDue(10).catch((error) => console.error("[automação] falha ao enviar", error));
      });
    } catch {
      // fora de uma requisição (script): a fila é processada no cron ou no botão
    }
  }
  return created;
}
