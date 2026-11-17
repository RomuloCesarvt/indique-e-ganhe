import Link from "next/link";
import { ArrowRight, Gift, MapPin, QrCode, Ruler, Share2, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import { campaignPhase, COMPANY_FACTS, productStage } from "@/lib/domain";
import { formatBRLShort } from "@/lib/format";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/Logo";
import { IndiqueGanheLogo } from "@/components/IndiqueGanheLogo";
import { BrandStripe, Leaves, ProductCover } from "@/components/brand";

/**
 * Página pública de entrada: a vitrine do programa.
 *
 * Mostra os empreendimentos com campanha ativa, vindos do banco, e leva cada
 * visitante ao lugar certo — indicar (página da campanha) ou entrar como
 * corretor.
 */

// Sempre lida do banco: com cache, o primeiro F5 depois de mudar uma fase, um
// prêmio ou uma campanha no painel ainda mostrava a versão antiga.
export const dynamic = "force-dynamic";

export default async function Home() {
  const campaigns = await prisma.campaign.findMany({
    include: { product: { include: { plaza: true } } },
    orderBy: { endDate: "asc" },
  });

  const active = campaigns.filter(
    (campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active",
  );

  const topReward = Math.max(0, ...active.map((c) => c.rewardAmountBrl));
  const topDiscount = Math.max(0, ...active.map((c) => c.buyerDiscountBrl));

  const steps = [
    {
      icon: Share2,
      title: "Escolha o empreendimento",
      text: "Veja qual loteamento combina com quem você quer indicar e abra a página da campanha.",
    },
    {
      icon: Gift,
      title: "Indique em um minuto",
      text: "Informe nome e WhatsApp da pessoa. A Moura Leite cuida do atendimento e da visita.",
    },
    {
      icon: Wallet,
      title: "Venda validada, vocês ganham",
      text: "Você recebe no PIX e quem você indicou ganha desconto na compra do lote.",
    },
  ];

  return (
    <div className="min-h-screen bg-sand-50">
      {/* ------------------------------------------------------------ Topo */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <IndiqueGanheLogo tone="negative" className="h-16 sm:h-20" />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/indicador"
              className="rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur transition-colors hover:bg-white/25 sm:px-5"
            >
              <span className="sm:hidden">Indicador</span>
              <span className="hidden sm:inline">Área do indicador</span>
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur transition-colors hover:bg-white/25 sm:px-5"
            >
              <span className="sm:hidden">Corretor</span>
              <span className="hidden sm:inline">Área do corretor</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* --------------------------------------------------------- Abertura */}
      <ProductCover
        image="/empreendimentos/altavista-piscina.jpg"
        name="Altavista Itu"
        tone="hero"
        objectPosition="55% 68%"
        priority
        sizes="100vw"
      >
        <div className="mx-auto max-w-6xl px-5 pb-24 pt-40 sm:pb-32 sm:pt-48">
          <div className="animate-rise max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sun-300">
              Programa oficial de indicação · Moura Leite
            </p>
            <h1 className="mt-5 font-display text-5xl leading-[1.02] tracking-tight text-white text-balance sm:text-7xl">
              Indique um amigo.{" "}
              <em className="font-normal italic text-sun-300">Vocês dois ganham.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">
              {topReward > 0 ? (
                <>
                  Até <b className="text-white">{formatBRLShort(topReward)} no PIX</b> para
                  você
                  {topDiscount > 0 && (
                    <>
                      {" "}e <b className="text-white">{formatBRLShort(topDiscount)} de desconto</b>{" "}
                      para quem compra o lote
                    </>
                  )}
                  . Em loteamentos de quem transforma o interior de São Paulo há mais de 30 anos.
                </>
              ) : (
                "Indique quem procura um lote e ganhe quando a venda for concluída."
              )}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="#empreendimentos" variant="sun" size="lg">
                Ver empreendimentos
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </ButtonLink>
              <ButtonLink
                href="/cadastro"
                size="lg"
                className="bg-white/10 text-white ring-1 ring-inset ring-white/30 backdrop-blur hover:bg-white/20"
              >
                Sou corretor
              </ButtonLink>
              <ButtonLink
                href="/indicar"
                size="lg"
                className="bg-white/10 text-white ring-1 ring-inset ring-white/30 backdrop-blur hover:bg-white/20"
              >
                Quero indicar
              </ButtonLink>
            </div>
          </div>
        </div>
      </ProductCover>
      <BrandStripe />

      {/* -------------------------------------------------- Empreendimentos */}
      <section id="empreendimentos" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
              Campanhas abertas
            </p>
            <h2 className="mt-3 font-display text-4xl tracking-tight text-forest-900">
              Onde sua indicação vale agora
            </h2>
          </div>
          <p className="max-w-sm text-sm text-ink-500">
            {active.length} {active.length === 1 ? "empreendimento" : "empreendimentos"} com
            Indique e Ganhe ativo. Escolha um e indique em menos de um minuto.
          </p>
        </div>

        {active.length === 0 ? (
          <p className="mt-10 rounded-3xl border border-ink-200 bg-white p-10 text-center text-ink-500">
            Nenhuma campanha aberta no momento. Volte em breve!
          </p>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((campaign, index) => {
              const product = campaign.product;
              const stage = productStage(product.stage);
              return (
                <Link
                  key={campaign.id}
                  href={`/indique/${campaign.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-ink-200/70 bg-white shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift"
                >
                  <ProductCover
                    image={product.coverImage}
                    name={product.name}
                    priority={index < 3}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="aspect-[4/3]"
                  >
                    <div className="flex h-full flex-col justify-between p-5">
                      <span className="self-start rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest-800">
                        {stage.label}
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-white/80">
                          <MapPin className="h-3 w-3" strokeWidth={2.2} />
                          {product.plaza.name}
                        </p>
                        <h3 className="mt-1 font-display text-[1.7rem] leading-tight text-white">
                          {product.name}
                        </h3>
                      </div>
                    </div>
                  </ProductCover>

                  <div className="flex flex-1 flex-col p-5">
                    {product.tagline && (
                      <p className="text-sm leading-relaxed text-ink-600">{product.tagline}.</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-100 px-3 py-1.5 font-semibold text-sun-700">
                        <Wallet className="h-3 w-3" strokeWidth={2.2} />
                        {formatBRLShort(campaign.rewardAmountBrl)} no PIX
                      </span>
                      {campaign.buyerDiscountBrl > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1.5 font-semibold text-forest-700">
                          <Gift className="h-3 w-3" strokeWidth={2.2} />
                          {formatBRLShort(campaign.buyerDiscountBrl)} de desconto
                        </span>
                      )}
                      {product.lotSizeM2 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-3 py-1.5 font-medium text-ink-600">
                          <Ruler className="h-3 w-3" strokeWidth={2.2} />
                          a partir de {product.lotSizeM2} m²
                        </span>
                      )}
                    </div>
                    <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-forest-700 group-hover:text-forest-900">
                      Indicar para este empreendimento
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------------------------------------------------- Como funciona */}
      <section className="paper relative isolate overflow-hidden">
        <Leaves className="absolute right-[6%] top-12 -z-10 h-20 w-20" />
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
            Como funciona
          </p>
          <h2 className="mt-3 max-w-xl font-display text-4xl tracking-tight text-forest-900 text-balance">
            Simples para quem indica. Vantajoso para quem compra.
          </h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="rounded-3xl bg-white p-7 shadow-soft">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-800 text-sun-300">
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <span className="font-display text-4xl text-sand-300">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-forest-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600">{step.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------- Credibilidade */}
      <section className="bg-forest-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:py-24 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-300">
              Moura Leite Loteamentos
            </p>
            <h2 className="mt-3 font-display text-4xl leading-tight tracking-tight text-balance">
              Mais de 30 anos transformando o interior de São Paulo.
            </h2>
            <p className="mt-4 text-forest-200">
              Mais de 1 milhão de m² de áreas verdes preservadas e cada obra
              entregue no prazo prometido.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10">
            {COMPANY_FACTS.map((fact) => (
              <div key={fact.label} className="border-l border-white/15 pl-5">
                <dt className="sr-only">{fact.label}</dt>
                <dd>
                  <span className="block font-display text-5xl">{fact.value}</span>
                  <span className="mt-2 block text-sm text-forest-200">{fact.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* -------------------------------------------------------- Corretores */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-white p-8 shadow-lift ring-1 ring-ink-200/70 sm:p-12">
          <div aria-hidden className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-sun-100 blur-2xl" />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
                Para corretores
              </p>
              <h2 className="mt-3 font-display text-4xl tracking-tight text-forest-900 text-balance">
                Seu link, seu QR code e cada venda na palma da mão.
              </h2>
              <p className="mt-4 max-w-lg text-ink-600">
                Crie links para afiliados, compartilhe no WhatsApp com um toque,
                imprima o QR code para o plantão e acompanhe o saldo a receber em
                tempo real.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <ButtonLink href="/cadastro" size="lg" variant="primary">
                <QrCode className="h-4 w-4" strokeWidth={2} />
                Quero meu link de corretor
              </ButtonLink>
              <ButtonLink href="/login" size="lg" variant="secondary">
                Já tenho acesso
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- Indicadores */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:pb-24">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-forest-900 p-8 text-white shadow-lift sm:p-12">
          <div aria-hidden className="absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-sun-500/25 blur-3xl" />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-300">
                Para quem indica
              </p>
              <h2 className="mt-3 font-display text-4xl tracking-tight text-balance">
                Já indicou? Veja seus valores e cada etapa.
              </h2>
              <p className="mt-4 max-w-lg text-forest-200">
                Clientes, afiliados e indicadores têm uma área própria: saldo a
                receber, o andamento de cada indicação, links para indicar de novo
                e a chave PIX para receber.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <ButtonLink href="/indicador" size="lg" variant="sun">
                <Wallet className="h-4 w-4" strokeWidth={2} />
                Acessar a área do indicador
              </ButtonLink>
              <ButtonLink
                href="/indicar"
                size="lg"
                className="bg-white/10 text-white ring-1 ring-inset ring-white/30 hover:bg-white/20"
              >
                Quero indicar agora
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Rodapé */}
      <footer className="bg-forest-950 text-forest-200">
        <BrandStripe />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-center sm:justify-between">
          <Logo tone="negative" className="h-16 self-start" />
          <p className="text-sm">
            Rua Campos Salles, 2175 · Botucatu/SP · © {new Date().getFullYear()} Moura Leite Loteamentos
          </p>
        </div>
      </footer>
    </div>
  );
}
