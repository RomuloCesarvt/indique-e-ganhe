/**
 * Vídeos de treinamento do Indique e Ganhe.
 *
 * Para publicar um vídeo, preencha UM destes campos:
 *  - `youtubeId`: o código depois de "v=" no link do YouTube (vídeos "não
 *    listados" funcionam e não aparecem em buscas);
 *  - `videoSrc`: um arquivo .mp4 colocado em `public/videos/`, ex: "/videos/link.mp4".
 *
 * Enquanto os dois estiverem vazios, a tela mostra "Vídeo em produção" e o
 * passo a passo escrito — nada fica quebrado e o conteúdo já é útil.
 */

export type Tutorial = {
  id: string;
  title: string;
  description: string;
  duration?: string;
  youtubeId?: string;
  videoSrc?: string;
  steps: string[];
};

/** Trilha do corretor, na área "Como indicar". */
export const BROKER_TUTORIALS: Tutorial[] = [
  {
    id: "link-direto",
    title: "Seu link e seu QR code",
    description: "Onde encontrar, como mandar no WhatsApp e imprimir para o plantão.",
    duration: "2 min",
    steps: [
      "Abra Minhas campanhas e escolha o empreendimento.",
      "Toque em Enviar no WhatsApp: a mensagem já vai pronta com o seu link.",
      "Use QR code → Baixar para imprimir em placa, panfleto ou cartão.",
      "Toda indicação feita pelo seu link chega com o seu nome.",
    ],
  },
  {
    id: "clientes",
    title: "Transforme clientes em indicadores",
    description: "Cadastre quem já comprou e registre indicações que surgem na conversa.",
    duration: "3 min",
    steps: [
      "Em Meus clientes, cadastre quem já comprou: nome, WhatsApp e empreendimento.",
      "Toque em Enviar acesso: o cliente recebe no WhatsApp o link da área dele.",
      "Na área, ele encontra links, textos prontos e o andamento de cada indicação.",
      "Cliente indicou alguém numa conversa? Use Registrar indicação na mesma tela.",
    ],
  },
  {
    id: "afiliados",
    title: "Monte sua rede de afiliados",
    description: "Comércios e influenciadores com link próprio e material pronto.",
    duration: "3 min",
    steps: [
      "Em Meus afiliados, cadastre o comércio, influenciador ou imobiliária.",
      "Escolha o segmento: ele define os textos prontos que o afiliado recebe.",
      "Envie o acesso e explique em uma frase: você indica, a Moura Leite atende.",
      "Acompanhe quais afiliados trazem indicações e dê atenção a eles.",
    ],
  },
  {
    id: "acompanhar",
    title: "Da indicação ao PIX",
    description: "As etapas de cada indicação e quando o benefício é pago.",
    duration: "2 min",
    steps: [
      "Toda indicação começa como Nova e avança: atendimento, reserva e venda.",
      "Em Meu relatório você vê a origem de cada uma: seu link, cliente ou afiliado.",
      "Venda validada libera o benefício e o financeiro faz o PIX para quem indicou.",
      "Clientes e afiliados acompanham o mesmo andamento pela área deles.",
    ],
  },
];

/** Vídeo de boas-vindas de cada área acessada por link. */
export const AREA_TUTORIALS: Record<"CLIENTE" | "PARCEIRO" | "INDICADOR", Tutorial> = {
  CLIENTE: {
    id: "area-cliente",
    title: "Como indicar em 1 minuto",
    description: "Seu link, a mensagem pronta e onde acompanhar.",
    duration: "1 min",
    steps: [
      "Escolha um empreendimento abaixo e toque em Enviar no WhatsApp.",
      "Mande para quem está pensando em comprar um lote.",
      "A pessoa se cadastra pelo link e a Moura Leite entra em contato.",
      "Acompanhe aqui: com a venda validada, você recebe no PIX.",
    ],
  },
  PARCEIRO: {
    id: "area-afiliado",
    title: "Como funciona para afiliados",
    description: "Você divulga, a Moura Leite atende e você ganha por venda.",
    duration: "2 min",
    steps: [
      "Conheça os empreendimentos e os argumentos logo abaixo.",
      "Use um texto pronto ou imprima o QR code para o balcão ou o perfil.",
      "Quem se cadastrar pelo seu link é atendido pela equipe Moura Leite.",
      "Venda validada, benefício no PIX. Acompanhe tudo nesta página.",
    ],
  },
  INDICADOR: {
    id: "area-indicador",
    title: "Acompanhe sua indicação",
    description: "O que cada etapa significa e quando você recebe.",
    duration: "1 min",
    steps: [
      "Aqui aparece cada pessoa que você indicou.",
      "A barra mostra a etapa: recebida, em atendimento, reserva e venda.",
      "Com a venda validada, o benefício é liberado e pago no PIX.",
      "Quer indicar mais alguém? Use os links no fim da página.",
    ],
  },
};
