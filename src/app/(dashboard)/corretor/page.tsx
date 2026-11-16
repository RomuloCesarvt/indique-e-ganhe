import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Gift,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Megaphone,
  Sprout,
  Store,
  TreeDeciduous,
  Trees,
  Wallet,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { brokerLevel, BROKER_LEVELS, campaignPhase, productStage } from "@/lib/domain";
import { formatBRL, formatBRLShort, formatDate } from "@/lib/format";
import { getBaseUrl, referralPath } from "@/lib/links";
import { getOverview } from "@/lib/stats";
import { Badge, Card, EmptyState, PageHeader, Section, cx } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { CopyField, WhatsAppShare } from "@/components/ui/CopyField";
import { QrButton } from "@/components/ui/QrButton";
import { BrandStripe, ProductCover } from "@/components/brand";

export const metadata: Metadata = { title: "Minhas campanhas" };

/** Ícone de cada nível da jornada — a árvore da logo crescendo. */
const LEVEL_ICONS = [Sprout, Leaf, TreeDeciduous, Trees];

/**
 * Tela inicial do corretor, em três blocos com título: desempenho, rede e
 * campanhas. O corretor vê apenas campanhas das praças em que atua — quem
 * define isso é o administrador, em /admin/brokers.
 */
export default async function BrokerDashboardPage() {
  const user = await requireBroker();

  const [campaigns, network, own, clientCount, affiliateCount, baseUrl] = await Promise.all([
    prisma.campaign.findMany({
      where: { product: { plazaId: { in: user.plazaIds } } },
      include: { product: { include: { plaza: true } } },
      orderBy: { endDate: "asc" },
    }),
    // Tudo o que o corretor atende: link próprio + clientes promotores + afiliados.
    getOverview({ brokerId: user.id }),
    // O que é dele receber: só o link direto.
    getOverview({ brokerId: user.id, affiliateId: null, referrerId: null }),
    prisma.affiliate.count({ where: { userId: user.id, type: "CLIENTE" } }),
    prisma.affiliate.count({ where: { userId: user.id, type: "PARCEIRO" } }),
    getBaseUrl(),
  ]);

  const withPhase = campaigns.map((campaign) => ({
    campaign,
    phase: campaignPhase(campaign.startDate, campaign.endDate),
  }));
  const live = withPhase.filter(({ phase }) => phase.phase !== "expired");
  const expired = withPhase.filter(({ phase }) => phase.phase === "expired");

  // A jornada conta as vendas de toda a rede: o corretor é quem as fecha.
  const level = brokerLevel(network.sold);
  const LevelIcon = LEVEL_ICONS[level.index] ?? Sprout;
  const firstName = user.name.split(" ")[0];

  const shortcuts = [
    {
      href: "/corretor/clientes-promotores",
      icon: HeartHandshake,
      title: "Clientes promotores",
      count: clientCount,
      text: "Quem já comprou e indica com confiança",
    },
    {
      href: "/corretor/afiliados",
      icon: Store,
      title: "Afiliados",
      count: affiliateCount,
      text: "Comércios e influenciadores com material pronto",
    },
    {
      href: "/corretor/como-indicar",
      icon: GraduationCap,
      title: "Como indicar",
      count: null,
      text: "Passo a passo, vídeos e convites prontos",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Painel do corretor"
        title={`Olá, ${firstName}`}
        description="Acompanhe seus ganhos, cuide da sua rede e compartilhe os links das campanhas."
      />

      {/* ------------------------------------------------------ Desempenho */}
      <Section
        title="Seu desempenho"
        description="Saldo do seu link direto e sua jornada no programa."
      >
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-forest-900 text-white shadow-lift">
            <div
              aria-hidden
              className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-sun-500/25 blur-3xl"
            />
            <div className="p-7 sm:p-8">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-forest-200">
                <Wallet className="h-3.5 w-3.5" strokeWidth={2} />
                Seu saldo · pagamento via PIX
              </p>

              <p className="mt-6 text-sm text-forest-200">A receber</p>
              <p className="font-display text-5xl tracking-tight sm:text-6xl">
                {formatBRL(own.rewards.totalOwed)}
              </p>
              <p className="mt-2 text-sm text-forest-200">
                {own.rewards.releasable > 0
                  ? `${formatBRL(own.rewards.releasable)} já liberados pelo financeiro`
                  : "Vendas validadas do seu link entram aqui até o pagamento"}
              </p>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
                <div>
                  <dt className="text-xs text-forest-200">Já recebido</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">
                    {formatBRLShort(own.rewards.awarded)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-forest-200">Indicações*</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">{network.total}</dd>
                </div>
                <div>
                  <dt className="text-xs text-forest-200">Vendas*</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">{network.sold}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-forest-300">
                * Incluem as indicações da sua rede.
              </p>
            </div>
            <BrandStripe />
          </div>

          <Card className="flex flex-col p-7">
            <p className="text-sm font-semibold text-forest-900">Sua jornada</p>
            <div className="mt-5 flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-600">
                <LevelIcon className="h-8 w-8" strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-sm text-ink-500">Nível atual</p>
                <p className="font-display text-3xl text-forest-900">{level.current.name}</p>
              </div>
            </div>

            <div className="mt-6">
              {/* Medidor: preenchimento verde sobre trilho do mesmo tom, mais claro. */}
              <div
                className="h-2.5 w-full rounded-full bg-forest-100"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(level.progress * 100)}
                aria-label="Progresso até o próximo nível"
              >
                <div
                  className="h-2.5 rounded-full bg-forest-600"
                  style={{ width: `${Math.max(level.progress * 100, 4)}%` }}
                />
              </div>
              <p className="mt-2.5 text-sm text-ink-600">
                {level.next ? (
                  <>
                    Faltam <b className="text-forest-900">{level.missing}</b>{" "}
                    {level.missing === 1 ? "venda" : "vendas"} para{" "}
                    <b className="text-forest-900">{level.next.name}</b>
                  </>
                ) : (
                  "Você chegou ao topo. Obrigado por fazer a Moura Leite crescer!"
                )}
              </p>
            </div>

            <ol className="mt-auto flex justify-between gap-1 pt-6">
              {BROKER_LEVELS.map((item, index) => {
                const Icon = LEVEL_ICONS[index];
                const reached = index <= level.index;
                return (
                  <li key={item.name} className="flex flex-col items-center gap-1 text-center">
                    <span
                      className={cx(
                        "flex h-8 w-8 items-center justify-center rounded-full",
                        reached ? "bg-forest-700 text-white" : "bg-ink-100 text-ink-400",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <span className={cx("text-[11px]", reached ? "text-forest-800" : "text-ink-400")}>
                      {item.name}
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </Section>

      {/* ------------------------------------------------------------- Rede */}
      <Section
        title="Sua rede"
        description="Pessoas que indicam por você, e o treinamento para fazer isso bem."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                className="group flex items-center gap-4 rounded-2xl border border-ink-200/70 bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-forest-600 transition-colors group-hover:bg-forest-800 group-hover:text-sun-300">
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold text-forest-900">
                    {shortcut.title}
                    {shortcut.count !== null && (
                      <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs text-ink-600">
                        {shortcut.count}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-500">{shortcut.text}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-1"
                  strokeWidth={2}
                />
              </Link>
            );
          })}
        </div>
      </Section>

      {/* -------------------------------------------------------- Campanhas */}
      <Section
        title="Suas campanhas"
        description="Cada link já carrega o seu nome. Quem indicar por ele conta para você."
        action={
          <ButtonLink href="/corretor/como-indicar" variant="secondary" size="sm">
            <GraduationCap className="h-3.5 w-3.5" strokeWidth={2} />
            Como compartilhar
          </ButtonLink>
        }
      >
        {campaigns.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="Nenhuma campanha liberada ainda"
              description={
                user.plazaIds.length === 0
                  ? "Sua conta ainda não tem praças definidas. Fale com a administração para liberar as cidades em que você atua."
                  : "Não há campanhas para as suas praças no momento. Assim que uma for criada, o link aparece aqui."
              }
            />
          </Card>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {live.map(({ campaign, phase }, index) => {
              const product = campaign.product;
              const stage = productStage(product.stage);
              const link = `${baseUrl}${referralPath(campaign.slug, { brokerId: user.id })}`;
              const reward = formatBRLShort(campaign.rewardAmountBrl);
              const discount =
                campaign.buyerDiscountBrl > 0 ? formatBRLShort(campaign.buyerDiscountBrl) : null;

              return (
                <article
                  key={campaign.id}
                  className="flex flex-col overflow-hidden rounded-[1.5rem] border border-ink-200/70 bg-white shadow-soft transition-shadow hover:shadow-lift"
                >
                  <ProductCover
                    image={product.coverImage}
                    name={product.name}
                    priority={index < 2}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="aspect-[16/9]"
                  >
                    <div className="flex h-full flex-col justify-between p-5">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest-800">
                          {stage.label}
                        </span>
                        {phase.phase !== "active" && (
                          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                            {phase.label}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/75">
                          {product.plaza.name}
                          {product.lotSizeM2 ? ` · a partir de ${product.lotSizeM2} m²` : ""}
                        </p>
                        <h3 className="mt-1 font-display text-3xl leading-tight text-white">
                          {product.name}
                        </h3>
                      </div>
                    </div>
                  </ProductCover>

                  <div className="flex flex-1 flex-col gap-5 p-6">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                      <span className="flex items-center gap-1.5 text-ink-600">
                        <Wallet className="h-4 w-4 text-sun-600" strokeWidth={2} />
                        Você ganha <b className="text-forest-900">{reward}</b>
                      </span>
                      {discount && (
                        <span className="flex items-center gap-1.5 text-ink-600">
                          <Gift className="h-4 w-4 text-forest-600" strokeWidth={2} />
                          Cliente ganha <b className="text-forest-900">{discount}</b>
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 text-ink-500">
                        <CalendarClock className="h-4 w-4" strokeWidth={2} />
                        {phase.phase === "scheduled"
                          ? `Começa em ${formatDate(campaign.startDate)}`
                          : `Até ${formatDate(campaign.endDate)}`}
                      </span>
                    </div>

                    <div className="mt-auto space-y-3 border-t border-ink-100 pt-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-400">
                        Seu link
                      </p>
                      <CopyField value={link} compact />
                      <div className="flex flex-wrap items-center gap-2">
                        <WhatsAppShare
                          link={link}
                          message={`Oi! Conhece alguém procurando lote em ${product.plaza.name}? O ${product.name} está com o Indique e Ganhe da Moura Leite${discount ? `: quem compra por indicação ganha ${discount} de desconto` : ""}. É só se cadastrar pelo meu link:`}
                        />
                        <QrButton link={link} title={product.name} />
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
                        >
                          Ver página
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {expired.length > 0 && (
          <div className="mt-10">
            <h3 className="text-sm font-semibold text-ink-500">Campanhas encerradas</h3>
            <ul className="mt-3 divide-y divide-ink-100 rounded-2xl border border-ink-200/70 bg-white">
              {expired.map(({ campaign }) => (
                <li
                  key={campaign.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                >
                  <span className="text-ink-700">{campaign.title}</span>
                  <Badge tone="neutral">Encerrada em {formatDate(campaign.endDate)}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>
    </>
  );
}
