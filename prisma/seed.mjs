/**
 * Popula o banco com a demonstração oficial: os empreendimentos da Moura Leite
 * com estoque e campanha ativa, e uma rede de indicação completa — corretores,
 * clientes promotores, afiliados e indicadores avulsos.
 *
 * Rode com `npm run db:seed`. É seguro repetir: o script apaga os dados antes
 * de recriá-los. Não use em produção.
 *
 * Ids e tokens fixos para navegar direto na demonstração:
 *  - /demo/admin e /demo/corretor (ver src/lib/session.ts)
 *  - /rede/demo-cliente, /rede/demo-afiliado e /indicador/demo-indicador
 *
 * Fontes dos dados dos empreendimentos: site mouraleite.com.br e peças de
 * campanha da Moura Leite (set/2026). Valores de benefício seguem a campanha
 * "Mês do Cliente": R$ 1.000 no PIX para quem indica e R$ 1.000 de desconto
 * para quem compra por indicação.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/* ---------------------------------------------------------------- Datas */

const now = new Date();

function day(offsetDays) {
  const date = new Date(now);
  date.setDate(date.getDate() + offsetDays);
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfMonth() {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function endOfMonth() {
  return new Date(now.getFullYear(), now.getMonth() + 1, 0);
}

function hoursAgo(hours) {
  return new Date(now.getTime() - hours * 60 * 60 * 1000);
}

/* ------------------------------------------------------ Empreendimentos */

const PRODUCTS = [
  {
    key: "rcp2",
    name: "Reserva Central Parque 2",
    city: "Avaré",
    stage: "EM_OBRAS",
    lotSizeM2: 200,
    tagline: "A nova fase do Reserva Central Parque, em Avaré",
    coverImage: "/empreendimentos/reserva-central-parque-2.jpg",
    highlights: "Lotes a partir de 200 m²|Obras em andamento|Financiamento direto com a Moura Leite",
    campaign: {
      title: "Mês do Cliente — Reserva Central Parque 2",
      slug: "reserva-central-parque-2",
      lpVersion: "v3",
      window: "month",
    },
  },
  {
    key: "cp2",
    name: "Central Parque 2",
    city: "Avaré",
    stage: "EM_OBRAS",
    lotSizeM2: 200,
    tagline: "Lazer e natureza para toda a família, em Avaré",
    coverImage: "/empreendimentos/central-parque-2.jpg",
    highlights: "Lotes a partir de 200 m²|Quadra poliesportiva e playground|Pet place e academia ao ar livre",
    campaign: {
      title: "Mês do Cliente — Central Parque 2",
      slug: "central-parque-2",
      lpVersion: "v2",
      window: "month",
    },
  },
  {
    key: "ipes3",
    name: "Jardim dos Ipês III",
    city: "Taguaí",
    stage: "ULTIMAS_UNIDADES",
    lotSizeM2: 140,
    tagline: "O lançamento que já é sucesso em Taguaí",
    coverImage: "/empreendimentos/jardim-ipes-3.jpg",
    highlights: "Lotes a partir de 140 m²|75% dos lotes vendidos no fim de semana de lançamento|Mais de 200 famílias já garantiram seu terreno",
    campaign: {
      title: "Indique e Ganhe — Jardim dos Ipês III",
      slug: "jardim-dos-ipes-3",
      lpVersion: "v1",
      window: "long",
    },
  },
  {
    key: "ramos",
    name: "Reserva dos Ramos",
    city: "Tatuí",
    stage: "EM_OBRAS",
    lotSizeM2: 175,
    tagline: "O Indique e Ganhe chegou ao Reserva dos Ramos",
    coverImage: "/empreendimentos/reserva-dos-ramos.jpg",
    highlights: "Lotes a partir de 175 m²|Lançamento em Tatuí|Financiamento direto com a Moura Leite",
    campaign: {
      title: "Mês do Cliente — Reserva dos Ramos",
      slug: "reserva-dos-ramos",
      lpVersion: "v2",
      window: "month",
    },
  },
  {
    key: "novohorizonte",
    name: "Novo Horizonte Linda Fanton",
    city: "Itatinga",
    stage: "EM_OBRAS",
    lotSizeM2: 150,
    tagline: "Seu novo horizonte começa em Itatinga",
    coverImage: "/empreendimentos/novo-horizonte-linda-fanton.jpg",
    highlights: "Lotes a partir de 150 m²|Lançamento em Itatinga|Financiamento direto com a Moura Leite",
    campaign: {
      title: "Indique e Ganhe — Novo Horizonte Linda Fanton",
      slug: "novo-horizonte-linda-fanton",
      lpVersion: "v3",
      window: "long",
    },
  },
  {
    key: "altavista",
    name: "Altavista Itu",
    city: "Itu",
    stage: "LANCAMENTO",
    lotSizeM2: 250,
    tagline: "Um território para quem enxerga mais longe",
    coverImage: "/empreendimentos/altavista-portaria.jpg",
    highlights: "Lotes a partir de 250 m²|Mais de 113 mil m² de áreas verdes|A apenas 2 km do centro de Itu|Residencial fechado com lazer completo",
    campaign: {
      title: "Pré-lançamento — Altavista Itu",
      slug: "altavista-itu",
      lpVersion: "v1",
      window: "prelaunch",
    },
  },
];

function campaignWindow(kind) {
  if (kind === "month") return { startDate: startOfMonth(), endDate: endOfMonth() };
  if (kind === "prelaunch") return { startDate: day(-10), endDate: day(180) };
  return { startDate: day(-45), endDate: day(105) };
}

/* ---------------------------------------------------------- Indicados */

const FIRST_NAMES = [
  "Ana Paula", "Bruno", "Camila", "Diego", "Eduarda", "Felipe", "Gabriela",
  "Henrique", "Isabela", "João Pedro", "Larissa", "Marcelo", "Natália",
  "Otávio", "Patrícia", "Rafael", "Sabrina", "Thiago", "Vanessa", "William",
];
const LAST_NAMES = [
  "Almeida", "Bertolini", "Cardoso", "Domingues", "Esteves", "Fogaça",
  "Guimarães", "Hidalgo", "Justino", "Lopes", "Menezes", "Nogueira",
  "Oliveira", "Prado", "Quintana", "Rezende", "Siqueira", "Toledo",
];

let personIndex = 0;
function nextPerson() {
  const i = personIndex++;
  return {
    name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`,
    phone: `14${String(991000000 + i * 104729).slice(0, 9)}`,
  };
}

function paymentFor(status) {
  if (status === "SOLD") return "LIBERADO";
  if (status === "CANCELED") return "CANCELADO";
  return "A_LIBERAR";
}

async function main() {
  // O seed APAGA todos os dados. Só roda em banco local, a menos que o
  // responsável confirme de propósito com ALLOW_SEED_REMOTE=true.
  const url = process.env.DATABASE_URL ?? "";
  const isLocal = /^file:|@(localhost|127\.0\.0\.1)[:/]/.test(url);
  if (!isLocal && process.env.ALLOW_SEED_REMOTE !== "true") {
    console.error(
      "Seed bloqueado: o DATABASE_URL não é um banco local e esta operação apaga todos os dados.\n" +
        "Se for mesmo um banco de demonstração, rode com ALLOW_SEED_REMOTE=true.",
    );
    process.exit(1);
  }

  console.log("Limpando dados de demonstração...");
  await prisma.lead.deleteMany();
  await prisma.referrer.deleteMany();
  await prisma.affiliate.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.product.deleteMany();
  await prisma.userPlaza.deleteMany();
  await prisma.plaza.deleteMany();
  await prisma.user.deleteMany();

  console.log("Criando praças...");
  const cities = [...new Set(PRODUCTS.map((p) => p.city))];
  const plaza = {};
  for (const city of cities) {
    plaza[city] = await prisma.plaza.create({ data: { name: city } });
  }

  console.log("Criando empreendimentos e campanhas...");
  const product = {};
  const campaign = {};
  for (const item of PRODUCTS) {
    product[item.key] = await prisma.product.create({
      data: {
        name: item.name,
        plazaId: plaza[item.city].id,
        stage: item.stage,
        lotSizeM2: item.lotSizeM2,
        tagline: item.tagline,
        coverImage: item.coverImage,
        highlights: item.highlights,
      },
    });
    campaign[item.key] = await prisma.campaign.create({
      data: {
        title: item.campaign.title,
        slug: item.campaign.slug,
        productId: product[item.key].id,
        lpVersion: item.campaign.lpVersion,
        rewardAmountBrl: 500,
        buyerDiscountBrl: 500,
        ...campaignWindow(item.campaign.window),
      },
    });
  }

  console.log("Criando usuários...");
  await prisma.user.create({
    data: {
      id: "demo-admin",
      email: "admin@mouraleite.com.br",
      name: "Administração Moura Leite",
      role: "ADMIN",
      approved: true,
    },
  });

  const carlos = await prisma.user.create({
    data: {
      id: "demo-corretor",
      email: "corretor@mouraleite.com.br",
      name: "Carlos Mendes",
      phone: "14991234567",
      cpf: "39053344705",
      role: "BROKER",
      approved: true,
      plazas: {
        create: ["Avaré", "Tatuí", "Itu"].map((city) => ({ plazaId: plaza[city].id })),
      },
    },
  });

  const juliana = await prisma.user.create({
    data: {
      id: "demo-corretor-2",
      email: "juliana.prado@mouraleite.com.br",
      name: "Juliana Prado",
      phone: "14998887766",
      role: "BROKER",
      approved: true,
      plazas: {
        create: ["Taguaí", "Itatinga"].map((city) => ({ plazaId: plaza[city].id })),
      },
    },
  });

  // Um corretor aguardando homologação, para a tela de aprovação ter conteúdo.
  await prisma.user.create({
    data: {
      id: "demo-corretor-pendente",
      email: "rafael.nogueira@exemplo.com.br",
      name: "Rafael Nogueira",
      phone: "14997775544",
      role: "BROKER",
      approved: false,
    },
  });

  console.log("Criando a rede de indicação...");
  const AFFILIATES = [
    // Clientes promotores: já compraram e conhecem o produto.
    {
      key: "marina", userId: carlos.id, type: "CLIENTE", name: "Marina Toledo",
      phone: "14996325870", email: "marina.toledo@exemplo.com.br", pixKey: "marina.toledo@exemplo.com.br",
      purchased: "rcp2", code: "CL-DEMO1", accessToken: "demo-cliente",
    },
    {
      key: "paulo", userId: carlos.id, type: "CLIENTE", name: "Paulo Henrique Siqueira",
      phone: "15997413652", purchased: "ramos", code: "CL-7K2QX", accessToken: "cl-paulo-2f8a91",
    },
    {
      key: "rogerio", userId: juliana.id, type: "CLIENTE", name: "Rogério Fanton",
      phone: "14998124477", purchased: "ipes3", code: "CL-R8G3R", accessToken: "cl-rogerio-5a7e10",
    },
    // Afiliados: têm público, mas não conhecem o produto.
    {
      key: "emporio", userId: carlos.id, type: "PARCEIRO", segment: "COMERCIO", name: "Empório Tatuí",
      handle: "@emporiotatui", phone: "15991110000", pixKey: "12.345.678/0001-90",
      code: "PA-DEMO1", accessToken: "demo-afiliado",
    },
    {
      key: "bianca", userId: carlos.id, type: "PARCEIRO", segment: "INFLUENCER", name: "Bianca Rezende",
      handle: "@bianca.casaecampo", phone: "11987452136", pixKey: "bianca@exemplo.com.br",
      code: "PA-B9R4M", accessToken: "pa-bianca-7c1d44",
    },
    {
      key: "imobiliaria", userId: carlos.id, type: "PARCEIRO", segment: "IMOBILIARIA",
      name: "Imobiliária Central Avaré", handle: "centralavare.com.br", phone: "1437321100",
      email: "contato@centralavare.com.br", code: "PA-C3NT4", accessToken: "pa-central-4e9b02",
    },
    {
      key: "padaria", userId: juliana.id, type: "PARCEIRO", segment: "COMERCIO",
      name: "Padaria Bom Dia Taguaí", phone: "14996650011", code: "PA-B7MD2", accessToken: "pa-padaria-c3d9f8",
    },
  ];

  const affiliate = {};
  for (const item of AFFILIATES) {
    affiliate[item.key] = await prisma.affiliate.create({
      data: {
        userId: item.userId,
        type: item.type,
        name: item.name,
        phone: item.phone,
        email: item.email ?? null,
        pixKey: item.pixKey ?? null,
        segment: item.segment ?? null,
        handle: item.handle ?? null,
        purchasedProductId: item.purchased ? product[item.purchased].id : null,
        code: item.code,
        accessToken: item.accessToken,
      },
    });
  }

  // Indicadores avulsos: indicaram sem ter link próprio.
  const luciana = await prisma.referrer.create({
    data: {
      name: "Luciana Prado", phone: "14996123344", pixKey: "14996123344",
      code: "IN-DEMO1", accessToken: "demo-indicador",
    },
  });
  const antonio = await prisma.referrer.create({
    data: { name: "Antônio Menezes", phone: "14997881200", code: "IN-4MZ8Q", accessToken: "in-antonio-91aa3c" },
  });

  console.log("Criando indicações...");
  let seq = 0;
  async function lead(campaignKey, status, payment, owner = {}) {
    const i = seq++;
    const person = nextPerson();
    const createdAt = hoursAgo(5 + ((i * 37) % (27 * 24)));
    await prisma.lead.create({
      data: {
        campaignId: campaign[campaignKey].id,
        brokerId: owner.brokerId ?? null,
        affiliateId: owner.affiliateId ?? null,
        referrerId: owner.referrerId ?? null,
        name: person.name,
        phone: person.phone,
        status,
        paymentStatus: payment ?? paymentFor(status),
        createdAt,
        updatedAt: createdAt,
      },
    });
  }

  const viaAffiliate = (key) => ({ brokerId: affiliate[key].userId, affiliateId: affiliate[key].id });

  // Carlos, link direto (o benefício é dele).
  const direct = { brokerId: carlos.id };
  await lead("rcp2", "SOLD", "PAGO", direct);
  await lead("cp2", "SOLD", "LIBERADO", direct);
  await lead("altavista", "SOLD", "A_LIBERAR", direct);
  await lead("ramos", "RESERVED", null, direct);
  await lead("rcp2", "IN_SERVICE", null, direct);
  await lead("cp2", "VALID", null, direct);
  await lead("altavista", "NEW", null, direct);
  await lead("ramos", "NEW", null, direct);
  await lead("rcp2", "CANCELED", null, direct);

  // Marina — cliente promotora da demonstração.
  await lead("rcp2", "SOLD", "PAGO", viaAffiliate("marina"));
  await lead("cp2", "SOLD", "LIBERADO", viaAffiliate("marina"));
  await lead("rcp2", "IN_SERVICE", null, viaAffiliate("marina"));
  await lead("ramos", "NEW", null, viaAffiliate("marina"));

  await lead("ramos", "VALID", null, viaAffiliate("paulo"));
  await lead("ramos", "NEW", null, viaAffiliate("paulo"));

  // Empório Tatuí — afiliado da demonstração.
  await lead("ramos", "RESERVED", null, viaAffiliate("emporio"));
  await lead("ramos", "VALID", null, viaAffiliate("emporio"));
  await lead("cp2", "NEW", null, viaAffiliate("emporio"));
  await lead("ramos", "NEW", null, viaAffiliate("emporio"));
  await lead("altavista", "CANCELED", null, viaAffiliate("emporio"));

  await lead("altavista", "SOLD", "LIBERADO", viaAffiliate("bianca"));
  await lead("altavista", "IN_SERVICE", null, viaAffiliate("bianca"));
  await lead("rcp2", "NEW", null, viaAffiliate("bianca"));

  await lead("rcp2", "SOLD", "PAGO", viaAffiliate("imobiliaria"));
  await lead("cp2", "IN_SERVICE", null, viaAffiliate("imobiliaria"));

  // Juliana e a rede dela.
  const julianaDirect = { brokerId: juliana.id };
  await lead("ipes3", "SOLD", "PAGO", julianaDirect);
  await lead("novohorizonte", "RESERVED", null, julianaDirect);
  await lead("ipes3", "VALID", null, julianaDirect);
  await lead("novohorizonte", "NEW", null, julianaDirect);
  await lead("ipes3", "SOLD", "LIBERADO", viaAffiliate("rogerio"));
  await lead("ipes3", "IN_SERVICE", null, viaAffiliate("rogerio"));
  await lead("novohorizonte", "NEW", null, viaAffiliate("padaria"));
  await lead("ipes3", "VALID", null, viaAffiliate("padaria"));

  // Luciana — indicadora da demonstração: duas pela página, uma registrada por Carlos.
  await lead("ramos", "SOLD", "LIBERADO", { referrerId: luciana.id });
  await lead("cp2", "IN_SERVICE", null, { referrerId: luciana.id, brokerId: carlos.id });
  await lead("ipes3", "NEW", null, { referrerId: luciana.id });

  await lead("rcp2", "NEW", null, { referrerId: antonio.id, brokerId: carlos.id });
  await lead("altavista", "VALID", null, { referrerId: antonio.id });

  const counts = {
    praças: await prisma.plaza.count(),
    empreendimentos: await prisma.product.count(),
    campanhas: await prisma.campaign.count(),
    afiliados: await prisma.affiliate.count(),
    indicadores: await prisma.referrer.count(),
    indicações: await prisma.lead.count(),
  };
  console.log("\nPronto!", counts);
  console.log("Admin:            http://localhost:3100/demo/admin");
  console.log("Corretor:         http://localhost:3100/demo/corretor");
  console.log("Cliente promotor: http://localhost:3100/rede/demo-cliente");
  console.log("Afiliado:         http://localhost:3100/rede/demo-afiliado");
  console.log("Indicador:        http://localhost:3100/indicador/demo-indicador\n");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
