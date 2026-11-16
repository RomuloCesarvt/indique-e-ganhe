/**
 * A rede de indicação: quem indica, como falamos com cada um e quem recebe.
 *
 * Pela especificação do programa, cliente e afiliado "são, na prática, a mesma
 * coisa", mas pedem comunicação segmentada. O modelo é um só (Affiliate, com
 * `type`) e é aqui que moram as diferenças de linguagem, rótulos e roteiros.
 *
 * Quem recebe o benefício de uma indicação:
 *  - veio pelo link de um afiliado ou cliente promotor → o afiliado;
 *  - veio de um indicador avulso (pela página ou registrada pelo corretor) → o indicador;
 *  - veio pelo link direto do corretor → o corretor.
 * Em todos os casos o corretor continua responsável pelo atendimento.
 */

/* ------------------------------------------------------------------ Tipos */

export type AffiliateType = "CLIENTE" | "PARCEIRO";
export type NetworkKind = AffiliateType | "INDICADOR";

export const AFFILIATE_TYPE: Record<
  AffiliateType,
  { label: string; plural: string; codePrefix: "CL" | "PA"; description: string }
> = {
  CLIENTE: {
    label: "Cliente promotor",
    plural: "Clientes promotores",
    codePrefix: "CL",
    description: "Já comprou com a Moura Leite e conhece o produto por dentro.",
  },
  PARCEIRO: {
    label: "Afiliado",
    plural: "Afiliados",
    codePrefix: "PA",
    description:
      "Comércio, influenciador ou imobiliária que divulga sem conhecer o produto a fundo.",
  },
};

export function affiliateType(value: string | null | undefined): AffiliateType {
  return value === "CLIENTE" ? "CLIENTE" : "PARCEIRO";
}

export function networkKindLabel(kind: NetworkKind) {
  return kind === "INDICADOR" ? "Indicador" : AFFILIATE_TYPE[kind].label;
}

export type PartnerSegment = "COMERCIO" | "INFLUENCER" | "IMOBILIARIA" | "OUTRO";

export const PARTNER_SEGMENT: Record<PartnerSegment, { label: string; hint: string }> = {
  COMERCIO: {
    label: "Comércio local",
    hint: "Loja, padaria, salão, academia: quem conversa com clientes todo dia.",
  },
  INFLUENCER: {
    label: "Influenciador digital",
    hint: "Perfis com público na região, em qualquer rede social.",
  },
  IMOBILIARIA: {
    label: "Imobiliária ou corretor externo",
    hint: "Profissionais com carteira de clientes procurando imóvel.",
  },
  OUTRO: { label: "Outro", hint: "Qualquer pessoa ou empresa com público para indicar." },
};

export const PARTNER_SEGMENT_KEYS = Object.keys(PARTNER_SEGMENT) as PartnerSegment[];

export function partnerSegment(value: string | null | undefined): PartnerSegment {
  return value && value in PARTNER_SEGMENT ? (value as PartnerSegment) : "OUTRO";
}

/* ---------------------------------------------- Status para quem indicou */

/**
 * O funil interno tem seis estados; quem indicou vê só quatro etapas, em
 * linguagem de cliente. "Válido" e "Em atendimento" viram uma coisa só.
 */
export const PUBLIC_STEPS = ["Recebida", "Em atendimento", "Reserva", "Venda validada"] as const;

export function publicLeadStatus(status: string, paymentStatus: string) {
  if (status === "CANCELED") {
    return {
      label: "Não avançou",
      step: -1,
      detail: "A negociação não seguiu adiante desta vez. Obrigado por indicar!",
    };
  }

  const stepByStatus: Record<string, number> = {
    NEW: 0,
    VALID: 1,
    IN_SERVICE: 1,
    RESERVED: 2,
    SOLD: 3,
  };
  const step = stepByStatus[status] ?? 0;

  const detail =
    step === 3
      ? paymentStatus === "PAGO"
        ? "Benefício pago no PIX."
        : paymentStatus === "LIBERADO"
          ? "Benefício liberado. O PIX sai em breve."
          : "Venda confirmada. O benefício está sendo liberado."
      : step === 2
        ? "Lote reservado! Falta a assinatura do contrato."
        : step === 1
          ? "Um consultor da Moura Leite já está conversando com a pessoa."
          : "Recebemos a indicação. Nossa equipe vai entrar em contato.";

  return { label: PUBLIC_STEPS[step], step, detail };
}

/* ----------------------------------------------------------- Privacidade */

/** "Ana Paula Siqueira" → "Ana S." — a área de quem indicou não expõe dados completos. */
export function maskName(name: string) {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1] : null;
  return last ? `${parts[0]} ${last[0]}.` : parts[0];
}

/* -------------------------------------------------------------- WhatsApp */

/** Abre conversa com um número específico (DDD + número, sem o 55). */
export function whatsappTo(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** Mensagem com que o corretor entrega a área para cada tipo de pessoa. */
export function accessMessage(
  kind: NetworkKind,
  memberName: string,
  brokerName: string,
  areaUrl: string,
) {
  const first = memberName.split(" ")[0];
  const broker = brokerName.split(" ")[0];
  if (kind === "CLIENTE") {
    return `Oi, ${first}! Aqui é ${broker}, da Moura Leite. Criei sua área no Indique e Ganhe: lá estão seus links para indicar amigos e família, textos prontos e o andamento de cada indicação até o PIX. O link é só seu, guarde:\n${areaUrl}`;
  }
  if (kind === "PARCEIRO") {
    return `Olá, ${first}! Aqui é ${broker}, da Moura Leite. Sua área de afiliado do Indique e Ganhe está pronta: conheça os empreendimentos, pegue textos prontos para divulgar e acompanhe seus ganhos. O link é só seu:\n${areaUrl}`;
  }
  return `Oi, ${first}! Aqui é ${broker}, da Moura Leite. Registrei sua indicação no Indique e Ganhe. Por este link você acompanha cada etapa até o PIX:\n${areaUrl}`;
}

/* ------------------------------------------------------ Textos prontos */

export type ScriptContext = {
  /** Quem vai publicar — o nome do cliente, da loja ou do perfil. */
  senderName: string;
  productName: string;
  city: string;
  discount: string | null;
  link: string;
  /** Cliente: empreendimento onde comprou. */
  purchasedProduct?: string | null;
};

export type ShareScript = { title: string; channel: string; text: string };

/**
 * Afiliado não conhece o produto: o texto precisa apresentar o empreendimento
 * e a Moura Leite, sem prometer nada além do que a campanha oferece.
 */
export function partnerScripts(segment: PartnerSegment, c: ScriptContext): ShareScript[] {
  const offer = c.discount
    ? `quem comprar por indicação ganha ${c.discount} de desconto no lote`
    : "a equipe da Moura Leite atende sem compromisso";

  const status: ShareScript = {
    title: "Status do WhatsApp",
    channel: "WhatsApp",
    text: `🏡 Procurando lote em ${c.city}? O ${c.productName}, da Moura Leite, está no Indique e Ganhe: ${offer}.\n\nCadastre-se pelo link e um consultor te chama:\n${c.link}`,
  };

  const bySegment: Record<PartnerSegment, ShareScript[]> = {
    INFLUENCER: [
      {
        title: "Legenda para post ou Reels",
        channel: "Instagram",
        text: `Ter o próprio lote em ${c.city}, com quem entrega obra no prazo há mais de 30 anos 🌳\n\nO ${c.productName} é da Moura Leite e, pelo meu link, ${offer}.\n\n👉 Link nos stories. #publi`,
      },
      {
        title: "Resposta para direct",
        channel: "Instagram",
        text: `Oi! Que bom que se interessou 😊 Se cadastre por este link que um consultor da Moura Leite te chama no WhatsApp e explica tudo sobre o ${c.productName}:\n${c.link}`,
      },
    ],
    COMERCIO: [
      {
        title: "Mensagem para um cliente da loja",
        channel: "WhatsApp",
        text: `Oi! Aqui é do ${c.senderName}. Lembrei de você: a Moura Leite está com lotes no ${c.productName}, em ${c.city}, e ${offer}. Deixa seu cadastro por aqui que eles te chamam:\n${c.link}`,
      },
      {
        title: "Texto para cartaz ou grupo de clientes",
        channel: "Grupo / cartaz",
        text: `📢 ${c.senderName} indica: Moura Leite Loteamentos\nLotes no ${c.productName} (${c.city}).\n${offer.charAt(0).toUpperCase()}${offer.slice(1)}.\nAponte a câmera para o QR code ou acesse: ${c.link}`,
      },
    ],
    IMOBILIARIA: [
      {
        title: "Mensagem para sua carteira",
        channel: "WhatsApp",
        text: `Olá! Tenho uma oportunidade em ${c.city}: lotes no ${c.productName}, da Moura Leite, empresa com mais de 30 anos e obras entregues no prazo. Pela minha indicação, ${offer}. Cadastro rápido:\n${c.link}`,
      },
    ],
    OUTRO: [
      {
        title: "Mensagem para amigos",
        channel: "WhatsApp",
        text: `Oi! Conhece alguém procurando lote em ${c.city}? O ${c.productName}, da Moura Leite, está no Indique e Ganhe e ${offer}. Cadastro por aqui:\n${c.link}`,
      },
    ],
  };

  return [...bySegment[segment], status];
}

/** Cliente já comprou: o texto usa a experiência dele como argumento. */
export function clientScripts(c: ScriptContext): ShareScript[] {
  const where = c.purchasedProduct ? `no ${c.purchasedProduct}` : "com a Moura Leite";
  const gift = c.discount
    ? ` Comprando pela minha indicação, você ganha ${c.discount} de desconto.`
    : "";

  return [
    {
      title: "Para um amigo",
      channel: "WhatsApp",
      text: `Oi! Você sabe que comprei meu lote ${where}, né? Recomendo demais e lembrei de você: tem lote no ${c.productName}, em ${c.city}.${gift} Deixa seu contato aqui que a equipe te explica tudo:\n${c.link}`,
    },
    {
      title: "Para o grupo da família",
      channel: "Grupo",
      text: `Família, quem estiver pensando em terreno: comprei ${where} e recomendo. O ${c.productName} (${c.city}) está no Indique e Ganhe.${gift}\nCadastro: ${c.link}`,
    },
    {
      title: "Para vizinhos e colegas",
      channel: "WhatsApp",
      text: `Oi! Tô indicando a Moura Leite para quem quer ter o próprio lote: são mais de 30 anos e obra entregue no prazo. O ${c.productName} tem lotes em ${c.city}:\n${c.link}`,
    },
  ];
}
