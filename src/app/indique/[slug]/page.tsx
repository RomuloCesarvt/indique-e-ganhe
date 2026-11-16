import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  CalendarClock,
  Check,
  Gift,
  MapPin,
  Ruler,
  Wallet,
} from "lucide-react";
import prisma from "@/lib/prisma";
import {
  campaignPhase,
  COMPANY_FACTS,
  parseHighlights,
  productStage,
} from "@/lib/domain";
import { formatBRLShort, formatDate } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { IndiqueGanheLogo } from "@/components/IndiqueGanheLogo";
import { BrandStripe, Leaves, ProductCover } from "@/components/brand";
import { cx } from "@/components/ui/primitives";
import { LeadForm } from "./LeadForm";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string; aff?: string; ind?: string }>;
};

/** Busca a campanha com o que a página precisa mostrar. */
async function findCampaign(slug: string) {
  return prisma.campaign.findUnique({
    where: { slug },
    include: { product: { include: { plaza: true } } },
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const campaign = await findCampaign(slug);
  if (!campaign) return { title: "Campanha não encontrada" };

  const reward = formatBRLShort(campaign.rewardAmountBrl);
  const discount =
    campaign.buyerDiscountBrl > 0 ? formatBRLShort(campaign.buyerDiscountBrl) : null;
  const description = `Indique alguém para o ${campaign.product.name}, em ${campaign.product.plaza.name}: você ganha ${reward} no PIX${discount ? ` e quem você indica ganha ${discount} de desconto` : ""}.`;

  return {
    title: campaign.product.name,
    description,
    openGraph: {
      title: `Indique e Ganhe · ${campaign.product.name}`,
      description,
      images: campaign.product.coverImage ? [campaign.product.coverImage] : undefined,
    },
  };
}

/* ----------------------------------------------------------- Peças locais */

function RewardTile({
  icon,
  label,
  value,
  caption,
  dark,
  accent = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  caption: string;
  dark: boolean;
  accent?: boolean;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl p-4 backdrop-blur-sm",
        dark
          ? accent
            ? "bg-sun-500/95 text-white"
            : "bg-white/10 text-white ring-1 ring-inset ring-white/20"
          : accent
            ? "bg-forest-800 text-white"
            : "bg-forest-300/35 text-forest-900",
      )}
    >
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-90">
        {icon}
        {label}
      </p>
      <p className="mt-2 font-display text-3xl leading-none">{value}</p>
      <p className="mt-1.5 text-sm opacity-85">{caption}</p>
    </div>
  );
}

function SectionTitle({
  eyebrow,
  title,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
        {eyebrow}
      </p>
      <h2 className="mt-3 max-w-2xl font-display text-3xl leading-tight tracking-tight text-forest-900 text-balance sm:text-4xl">
        {title}
      </h2>
    </div>
  );
}

/* ------------------------------------------------------------------ Página */

export default async function LandingPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { ref, aff, ind } = await searchParams;

  const campaign = await findCampaign(slug);
  if (!campaign) notFound();

  const product = campaign.product;
  const phase = campaignPhase(campaign.startDate, campaign.endDate);
  const isOpen = phase.phase === "active";
  const stage = productStage(product.stage);
  const highlights = parseHighlights(product.highlights);
  const reward = formatBRLShort(campaign.rewardAmountBrl);
  const discount =
    campaign.buyerDiscountBrl > 0 ? formatBRLShort(campaign.buyerDiscountBrl) : null;

  // Quem é o dono deste link — mostrado como prova de que a indicação tem dono.
  const affiliate = aff
    ? await prisma.affiliate.findUnique({
        where: { id: aff },
        select: { name: true, type: true },
      })
    : null;
  const indicator =
    !affiliate && ind
      ? await prisma.referrer.findUnique({
          where: { code: ind.toUpperCase() },
          select: { name: true, code: true },
        })
      : null;
  const broker =
    !affiliate && !indicator && ref
      ? await prisma.user.findUnique({
          where: { id: ref },
          select: { name: true, approved: true },
        })
      : null;

  const invite: ReactNode = affiliate ? (
    affiliate.type === "CLIENTE" ? (
      <>
        Indicação de <b>{affiliate.name}</b>, cliente Moura Leite
      </>
    ) : (
      <>
        Convite de <b>{affiliate.name}</b>, afiliado Moura Leite
      </>
    )
  ) : indicator ? (
    <>
      Olá, <b>{indicator.name.split(" ")[0]}</b>! Esta indicação conta no seu código{" "}
      {indicator.code}
    </>
  ) : broker?.approved ? (
    <>
      Convite de <b>{broker.name}</b>
    </>
  ) : null;

  /**
   * Três aberturas, escolhidas na campanha (lpVersion):
   *  v1 "photo"  — render do empreendimento em tela cheia;
   *  v2 "paper"  — creme com folhas, como os banners do Mês do Cliente;
   *  v3 "reward" — verde profundo com o prêmio como protagonista.
   * Empreendimento sem foto cai na abertura "reward" em vez de uma foto vazia.
   */
  const variant =
    campaign.lpVersion === "v2"
      ? "paper"
      : campaign.lpVersion === "v1" && product.coverImage
        ? "photo"
        : "reward";
  const dark = variant !== "paper";

  const heroCopy = (
    <div className="animate-rise">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.2em]">
        <span className={dark ? "text-sun-300" : "text-sun-600"}>Indique e Ganhe</span>
        <span className={dark ? "text-white/40" : "text-ink-300"}>/</span>
        <span className={dark ? "text-white/85" : "text-forest-700"}>
          {product.name} · {product.plaza.name}
        </span>
      </div>

      <h1
        className={cx(
          "mt-5 font-display text-[2.6rem] leading-[1.02] tracking-tight text-balance sm:text-6xl",
          dark ? "text-white" : "text-forest-900",
        )}
      >
        {variant === "reward" ? (
          <>
            Sua indicação vale{" "}
            <span className="whitespace-nowrap text-sun-400">{reward}</span> no
            PIX.
          </>
        ) : (
          <>
            Indique quem você gosta.{" "}
            <em
              className={cx(
                "font-normal italic",
                dark ? "text-sun-300" : "text-forest-600",
              )}
            >
              Vocês dois ganham.
            </em>
          </>
        )}
      </h1>

      <p
        className={cx(
          "mt-5 max-w-xl text-base leading-relaxed sm:text-lg",
          dark ? "text-white/80" : "text-ink-600",
        )}
      >
        {product.tagline ? `${product.tagline}. ` : ""}
        Conhece alguém procurando um lote em {product.plaza.name}? Indique e
        receba quando a venda for validada.
      </p>

      <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
        <RewardTile
          dark={dark}
          accent
          icon={<Wallet className="h-3.5 w-3.5" strokeWidth={2} />}
          label="Você indica"
          value={reward}
          caption="no PIX, por venda validada"
        />
        {discount && (
          <RewardTile
            dark={dark}
            icon={<Gift className="h-3.5 w-3.5" strokeWidth={2} />}
            label="Seu indicado"
            value={discount}
            caption="de desconto na compra do lote"
          />
        )}
      </div>
    </div>
  );

  const formCard = (
    <div
      id="indicar"
      className="animate-rise scroll-mt-24 rounded-[1.75rem] bg-white p-6 shadow-lift ring-1 ring-forest-900/5 [animation-delay:120ms] sm:p-8"
    >
      {invite && (
        <p className="mb-6 flex items-center gap-2.5 rounded-2xl bg-forest-50 px-4 py-3 text-sm text-forest-800">
          <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-forest-600" strokeWidth={2} />
          <span>{invite}</span>
        </p>
      )}

      {isOpen ? (
        <>
          <h2 className="font-display text-3xl tracking-tight text-forest-900">
            Faça sua indicação
          </h2>
          <p className="mb-6 mt-1.5 text-sm text-ink-500">
            Leva menos de um minuto. Campanha válida até{" "}
            {formatDate(campaign.endDate)}.
          </p>
          <LeadForm
            campaignId={campaign.id}
            brokerRef={ref}
            affiliateRef={aff}
            indicatorCode={indicator?.code}
            needsReferrer={!invite}
            discountLabel={discount}
          />
        </>
      ) : (
        <div className="py-6 text-center">
          <CalendarClock
            className="mx-auto h-9 w-9 text-forest-400"
            strokeWidth={1.5}
          />
          <h2 className="mt-4 font-display text-2xl text-forest-900">
            {phase.phase === "scheduled"
              ? "As indicações ainda não abriram"
              : "Esta campanha foi encerrada"}
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-sm text-ink-600">
            {phase.phase === "scheduled"
              ? `Volte a partir de ${formatDate(campaign.startDate)}.`
              : `O período terminou em ${formatDate(campaign.endDate)}. Fale com a Moura Leite sobre as campanhas em andamento.`}
          </p>
        </div>
      )}
    </div>
  );

  const heroGrid = (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-36 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-24 lg:pt-44">
      {heroCopy}
      {formCard}
    </div>
  );

  const steps = [
    {
      title: "Você indica",
      text: `Preencha o nome e o WhatsApp de quem pode querer um lote no ${product.name}.`,
    },
    {
      title: "A Moura Leite atende",
      text: "Nossa equipe entra em contato, apresenta o empreendimento e acompanha a visita.",
    },
    {
      title: "Venda validada, benefício liberado",
      text: discount
        ? `Você recebe ${reward} no PIX e quem você indicou economiza ${discount} na compra.`
        : `Você recebe ${reward} no PIX assim que a venda for validada.`,
    },
  ];

  const faq = [
    {
      q: "Quando eu recebo o benefício?",
      a: `Depois que a venda do lote é validada pela Moura Leite. A partir daí o valor de ${reward} é liberado e pago via PIX.`,
    },
    {
      q: "Quem eu indico precisa fazer alguma coisa?",
      a: discount
        ? `Nada além de conversar com a nossa equipe. Se comprar, garante ${discount} de desconto no lote.`
        : "Nada além de conversar com a nossa equipe, que apresenta o empreendimento sem compromisso.",
    },
    {
      q: "Posso indicar mais de uma pessoa?",
      a: "Pode, e cada venda validada gera um benefício. Só não vale indicar a mesma pessoa duas vezes na mesma campanha.",
    },
    {
      q: "Como acompanho minha indicação?",
      a: "Ao enviar, você recebe o link da sua área de indicador, onde vê cada etapa até o PIX. Se veio pelo link de alguém, é essa pessoa quem acompanha.",
    },
  ];

  return (
    <div className="min-h-screen bg-sand-50">
      {/* -------------------------------------------------------- Topo */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <IndiqueGanheLogo
            tone={dark ? "negative" : "positive"}
            className="h-16 sm:h-20"
          />
          {isOpen && (
            <a
              href="#indicar"
              className="hidden rounded-full bg-sun-500 px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-sun-600 sm:inline-flex"
            >
              Indicar agora
            </a>
          )}
        </div>
      </header>

      {/* ------------------------------------------------------- Abertura */}
      {variant === "photo" && (
        <ProductCover
          image={product.coverImage}
          name={product.name}
          tone="full"
          priority
          sizes="100vw"
        >
          {heroGrid}
        </ProductCover>
      )}

      {variant === "reward" && (
        <section className="relative isolate overflow-hidden bg-forest-950">
          <div
            aria-hidden
            className="absolute -right-40 -top-40 -z-10 h-[36rem] w-[36rem] rounded-full bg-sun-500/15 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-48 -left-32 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand-600/20 blur-3xl"
          />
          <Leaves className="absolute right-[8%] top-28 -z-10 hidden h-24 w-24 opacity-80 lg:block" />
          {heroGrid}
        </section>
      )}

      {variant === "paper" && (
        <section className="paper relative isolate overflow-hidden">
          <Leaves className="absolute left-[3%] top-28 -z-10 hidden h-16 w-16 lg:block" />
          <Leaves className="absolute bottom-10 right-[45%] -z-10 hidden h-20 w-20 rotate-45 lg:block" />
          {heroGrid}
        </section>
      )}

      <BrandStripe />

      {/* -------------------------------------------------- Como funciona */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
        <SectionTitle
          eyebrow="Como funciona"
          title={
            discount
              ? "Três passos, e o benefício é de vocês dois."
              : "Três passos até o seu benefício."
          }
        />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-3xl border border-ink-200/70 bg-white p-7 shadow-soft"
            >
              <span className="font-display text-5xl text-sun-500">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-forest-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* -------------------------------------------------- Empreendimento */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:py-24 lg:grid-cols-2">
          <ProductCover
            image={product.coverImage}
            name={product.name}
            className="aspect-[4/3] rounded-[2rem] shadow-lift"
          >
            <div className="absolute inset-x-0 bottom-0 p-6">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest-800">
                {stage.label}
              </span>
              <p className="mt-3 font-display text-3xl text-white">{product.name}</p>
            </div>
          </ProductCover>

          <div>
            <SectionTitle eyebrow="O empreendimento" title={product.name} />
            {product.tagline && (
              <p className="mt-4 text-lg leading-relaxed text-ink-600">
                {product.tagline}.
              </p>
            )}

            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl bg-sand-100 p-4">
                <MapPin className="h-5 w-5 text-forest-600" strokeWidth={1.75} />
                <div>
                  <dt className="text-xs text-ink-500">Cidade</dt>
                  <dd className="font-semibold text-forest-900">
                    {product.plaza.name} · SP
                  </dd>
                </div>
              </div>
              {product.lotSizeM2 && (
                <div className="flex items-center gap-3 rounded-2xl bg-sand-100 p-4">
                  <Ruler className="h-5 w-5 text-forest-600" strokeWidth={1.75} />
                  <div>
                    <dt className="text-xs text-ink-500">Lotes a partir de</dt>
                    <dd className="font-semibold text-forest-900">
                      {product.lotSizeM2} m²
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            {highlights.length > 0 && (
              <ul className="mt-8 space-y-3">
                {highlights.map((item) => (
                  <li key={item} className="flex gap-3 text-ink-700">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-600 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- Credibilidade */}
      <section className="relative overflow-hidden bg-forest-900 text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-300">
            Moura Leite Loteamentos
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl">
            Há mais de 30 anos transformando o interior de São Paulo.
          </h2>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {COMPANY_FACTS.map((fact) => (
              <div key={fact.label} className="border-l border-white/15 pl-5">
                <dt className="sr-only">{fact.label}</dt>
                <dd>
                  <span className="block font-display text-5xl text-white">
                    {fact.value}
                  </span>
                  <span className="mt-2 block text-sm text-forest-200">
                    {fact.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* -------------------------------------------------------------- FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-20 sm:py-24">
        <SectionTitle eyebrow="Dúvidas" title="Perguntas frequentes" />
        <div className="mt-10 divide-y divide-ink-200 rounded-3xl border border-ink-200 bg-white">
          {faq.map((item) => (
            <details key={item.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-forest-900">
                {item.q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand-100 text-forest-700 transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-600">{item.a}</p>
            </details>
          ))}
        </div>

        {isOpen && (
          <div className="mt-12 text-center">
            <a
              href="#indicar"
              className="inline-flex h-13 items-center rounded-2xl bg-sun-500 px-8 text-base font-semibold text-white shadow-soft transition-colors hover:bg-sun-600"
            >
              Quero indicar agora
            </a>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ Rodapé */}
      <footer className="bg-forest-950 text-forest-200">
        <BrandStripe />
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Logo tone="negative" className="h-16" />
            <p className="mt-5 text-sm">
              Rua Campos Salles, 2175 · Botucatu/SP
            </p>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-forest-300">
            Benefícios válidos conforme o regulamento da campanha. O valor para
            quem indica é pago após a venda validada; o desconto do indicado é
            aplicado na compra do lote. © {new Date().getFullYear()} Moura Leite
            Loteamentos.
          </p>
        </div>
      </footer>

      {/* Chamada fixa no celular: o formulário está sempre a um toque. */}
      {isOpen && (
        <a
          href="#indicar"
          className="fixed inset-x-4 bottom-4 z-30 flex h-13 items-center justify-center rounded-2xl bg-sun-500 text-base font-semibold text-white shadow-lift sm:hidden"
        >
          Indicar agora · ganhe {reward}
        </a>
      )}
    </div>
  );
}
