import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  Compass,
  HeartHandshake,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { COMPANY_FACTS, leadReward, paymentStatus, parseHighlights } from "@/lib/domain";
import { formatBRL, formatBRLShort, formatDate, formatPhone } from "@/lib/format";
import { clientScripts, maskName, partnerScripts, publicLeadStatus, type ScriptContext } from "@/lib/network";
import { loadPortal, type Portal, type PortalArea } from "@/lib/portal";
import { AREA_TUTORIALS } from "@/lib/tutorials";
import { getLogoSrc } from "@/components/Logo";
import { getIegLogoSrc } from "@/components/IndiqueGanheLogo";
import { PortalShell } from "@/components/PortalShell";
import { AreaFaq, BrokerContact, CampaignShareCard, LeadProgressList } from "@/components/area";
import { VideoCard } from "@/components/VideoCard";
import { BrandStripe } from "@/components/brand";
import { Badge, Card, EmptyState, PageHeader, Section, TableWrap, Td, Th } from "@/components/ui/primitives";
import { StatCard } from "@/components/ui/charts";
import { ButtonLink } from "@/components/ui/Button";
import { CopyText } from "@/components/ui/CopyText";
import { PixForm } from "./PixForm";

/**
 * Telas do painel de quem indica. As duas portas de entrada
 * (`/rede/<token>` e `/indicador/<token>`) usam exatamente estas telas.
 */

type Args = { area: PortalArea; token: string };

async function mustLoad({ area, token }: Args) {
  const portal = await loadPortal(area, token);
  if (!portal) notFound();
  return portal;
}

/* ------------------------------------------------------------------ Moldura */

export async function PortalLayout({ area, token, children }: Args & { children: React.ReactNode }) {
  const portal = await mustLoad({ area, token });
  return (
    <PortalShell
      basePath={portal.basePath}
      roleLabel={portal.label}
      name={portal.name}
      code={portal.code}
      logoSrc={getLogoSrc()}
      iegLogoSrc={getIegLogoSrc()}
    >
      {children}
    </PortalShell>
  );
}

/* ----------------------------------------------------------------- Mensagens */

function shareMessage(portal: Portal, productName: string, city: string, discount: number) {
  const off = discount > 0 ? formatBRLShort(discount) : null;
  if (portal.kind === "CLIENTE") {
    return `Oi! Comprei meu lote com a Moura Leite e recomendo. O ${productName}, em ${city}, está no Indique e Ganhe${off ? `: comprando pela minha indicação você ganha ${off} de desconto` : ""}. Cadastre-se pelo link:`;
  }
  if (portal.kind === "PARCEIRO") {
    return `Procurando lote em ${city}? O ${productName}, da Moura Leite, está no Indique e Ganhe${off ? `: quem compra por indicação ganha ${off} de desconto` : ""}. Cadastre-se pelo link:`;
  }
  return `Oi! Indiquei a Moura Leite e lembrei de você: o ${productName}, em ${city}, está no Indique e Ganhe${off ? ` e quem compra por indicação ganha ${off} de desconto` : ""}. Cadastre-se pelo link:`;
}

function ShareGrid({ portal, limit }: { portal: Portal; limit?: number }) {
  const campaigns = limit ? portal.active.slice(0, limit) : portal.active;
  if (campaigns.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="Nenhuma campanha aberta agora"
          description="Assim que houver uma campanha no ar, os seus links aparecem aqui."
        />
      </Card>
    );
  }
  return (
    <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
      {campaigns.map((campaign, index) => (
        <CampaignShareCard
          key={campaign.id}
          campaign={campaign}
          link={portal.linkFor(campaign.slug)}
          priority={index < 3}
          highlight={
            portal.purchasedProduct && campaign.productId === portal.purchasedProduct.id
              ? "Onde você comprou"
              : undefined
          }
          message={shareMessage(
            portal,
            campaign.product.name,
            campaign.product.plaza.name,
            campaign.buyerDiscountBrl,
          )}
        />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- Meu painel */

export async function OverviewPage(args: Args) {
  const portal = await mustLoad(args);
  const o = portal.overview;
  const inProgress = o.byStatus.NEW + o.byStatus.VALID + o.byStatus.IN_SERVICE + o.byStatus.RESERVED;

  return (
    <>
      <PageHeader
        eyebrow={`Área do ${portal.label.toLowerCase()}`}
        title={`Olá, ${portal.firstName}`}
        description="Acompanhe seus ganhos, cada indicação e compartilhe os links das campanhas."
      />

      <Section title="Seu saldo" description="O que você tem a receber e o que já recebeu, no PIX.">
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
                {formatBRL(o.rewards.totalOwed)}
              </p>
              <p className="mt-2 text-sm text-forest-200">
                {o.rewards.releasable > 0
                  ? `${formatBRL(o.rewards.releasable)} já liberados pelo financeiro`
                  : "Vendas validadas das suas indicações entram aqui até o pagamento"}
              </p>
              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
                <div>
                  <dt className="text-xs text-forest-200">Já recebido</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">{formatBRLShort(o.rewards.awarded)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-forest-200">Indicações</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">{o.total}</dd>
                </div>
                <div>
                  <dt className="text-xs text-forest-200">Vendas</dt>
                  <dd className="mt-1 font-display text-xl sm:text-2xl">{o.sold}</dd>
                </div>
              </dl>
            </div>
            <BrandStripe />
          </div>

          <Card className="flex flex-col p-7">
            <p className="text-sm font-semibold text-forest-900">Seu código de indicador</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-forest-900">{portal.code}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              Informe este código se falar com a Moura Leite por telefone. Os links da área já levam o
              código, então cada indicação conta para você.
            </p>
            <div className="mt-auto pt-5">
              <p
                className={`rounded-xl px-3 py-2 text-xs ${
                  portal.pixKey ? "bg-forest-50 text-forest-800" : "bg-sun-100 text-sun-700"
                }`}
              >
                {portal.pixKey
                  ? "Chave PIX cadastrada. Você recebe assim que a venda for validada."
                  : "Falta a sua chave PIX para receber."}
              </p>
              <Link
                href={`${portal.basePath}/meus-dados`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:text-forest-900"
              >
                {portal.pixKey ? "Conferir meus dados" : "Cadastrar minha chave PIX"}
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Em números" description="Como estão as suas indicações agora.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Indicações" value={o.total} hint="Pessoas que você indicou" />
          <StatCard label="Em andamento" value={inProgress} hint="Sendo atendidas pela equipe" />
          <StatCard label="Vendas validadas" value={o.sold} hint="Geram benefício no PIX" accent />
          <StatCard label="Conversão" value={`${Math.round(o.conversionRate)}%`} hint="Indicações que viraram venda" />
        </div>
      </Section>

      <Section
        title="Indique agora"
        description="Cada link já leva o seu código. Quem se cadastrar por ele conta para você."
        action={
          portal.active.length > 3 ? (
            <ButtonLink href={`${portal.basePath}/indicar`} variant="secondary" size="sm">
              Ver todas as campanhas
            </ButtonLink>
          ) : undefined
        }
      >
        <ShareGrid portal={portal} limit={3} />
      </Section>

      <Section
        title="Últimas indicações"
        description="Por privacidade, mostramos só o primeiro nome e a inicial de quem você indicou."
        action={
          portal.leads.length > 4 ? (
            <ButtonLink href={`${portal.basePath}/indicacoes`} variant="secondary" size="sm">
              Ver todas
            </ButtonLink>
          ) : undefined
        }
      >
        <LeadProgressList
          leads={portal.leads.slice(0, 4)}
          emptyText="Compartilhe um dos seus links. Assim que alguém se cadastrar, a indicação aparece aqui."
        />
      </Section>
    </>
  );
}

/* -------------------------------------------------------- Minhas indicações */

export async function LeadsPage(args: Args) {
  const portal = await mustLoad(args);
  const o = portal.overview;

  return (
    <>
      <PageHeader
        eyebrow={`Área do ${portal.label.toLowerCase()}`}
        title="Minhas indicações"
        description="Cada pessoa que você indicou, a etapa em que está e o benefício que ela gera."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="A receber" value={formatBRL(o.rewards.totalOwed)} hint="Vendas validadas ainda não pagas" accent />
        <StatCard label="Já recebido" value={formatBRL(o.rewards.awarded)} hint="Benefícios pagos no PIX" />
        <StatCard label="Indicações" value={o.total} hint={`${o.sold} virou venda`} />
      </div>

      <ol className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="As etapas de uma indicação">
        {[
          { title: "Recebida", text: "Registramos a indicação e a equipe entra em contato." },
          { title: "Em atendimento", text: "Um consultor já está conversando com a pessoa." },
          { title: "Reserva", text: "O lote foi reservado. Falta assinar o contrato." },
          { title: "Venda validada", text: "O contrato foi fechado: o benefício é liberado e depois pago no seu PIX." },
        ].map((item, index) => (
          <li key={item.title} className="rounded-xl border border-sand-200 bg-white p-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-sun-700">Etapa {index + 1}</span>
            <span className="mt-1 block text-sm font-semibold text-forest-900">{item.title}</span>
            <span className="mt-1 block text-xs leading-relaxed text-ink-600">{item.text}</span>
          </li>
        ))}
      </ol>

      <Card className="overflow-hidden">
        {portal.leads.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Nenhuma indicação ainda"
            description="Compartilhe um dos seus links. Assim que alguém se cadastrar, a indicação aparece aqui."
            action={
              <ButtonLink href={`${portal.basePath}/indicar`} variant="primary" size="sm">
                Ir para os meus links
              </ButtonLink>
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Indicado</Th>
                <Th>Empreendimento</Th>
                <Th>Data</Th>
                <Th>Etapa</Th>
                <Th>Benefício</Th>
                <Th align="right">Valor</Th>
              </tr>
            </thead>
            <tbody>
              {portal.leads.map((lead) => {
                const step = publicLeadStatus(lead.status, lead.paymentStatus);
                const pay = paymentStatus(lead.paymentStatus);
                const sold = lead.status === "SOLD";
                return (
                  <tr key={lead.id} className="hover:bg-sand-50/70">
                    <Td className="font-semibold text-forest-900">{maskName(lead.name)}</Td>
                    <Td>
                      <span className="block">{lead.campaign.product.name}</span>
                      <span className="block text-xs text-ink-500">{lead.campaign.product.plaza.name}</span>
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(lead.createdAt)}</Td>
                    <Td>
                      <Badge tone={step.step === -1 ? "neutral" : step.step === 3 ? "success" : "warning"} title={step.detail}>
                        {step.label}
                      </Badge>
                    </Td>
                    <Td>{sold ? <Badge tone={pay.tone}>{pay.label}</Badge> : <span className="text-ink-400">—</span>}</Td>
                    <Td align="right" className="whitespace-nowrap font-semibold text-forest-900">
                      {sold ? formatBRL(leadReward(lead)) : <span className="font-normal text-ink-400">—</span>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
      <p className="mt-4 text-xs text-ink-500">
        Por privacidade, mostramos só o primeiro nome e a inicial de quem você indicou. O benefício só
        existe depois que a venda do lote é validada.
      </p>
    </>
  );
}

/* ------------------------------------------------------------ Indicar agora */

export async function SharePage(args: Args) {
  const portal = await mustLoad(args);
  return (
    <>
      <PageHeader
        eyebrow={`Área do ${portal.label.toLowerCase()}`}
        title="Indicar agora"
        description="Escolha o empreendimento e compartilhe: link, WhatsApp com um toque ou QR code para imprimir."
      />
      <ShareGrid portal={portal} />
    </>
  );
}

/* ------------------------------------------------------------- Como indicar */

type Argument = { icon: LucideIcon; title: string; text: string };

const CLIENT_ARGUMENTS: Argument[] = [
  { icon: HeartHandshake, title: "Você fala com propriedade", text: "Já passou pela compra, conhece o atendimento e o empreendimento por dentro." },
  { icon: ShieldCheck, title: "Confiança que convence", text: "A recomendação de quem comprou vale mais do que qualquer anúncio." },
  { icon: Users, title: "Seus futuros vizinhos", text: "Indique amigos e família para construírem a vida perto de você." },
];

const AFFILIATE_ARGUMENTS: Argument[] = [
  { icon: ShieldCheck, title: "Mais de 30 anos de história", text: "Mais de 12 mil famílias com seu lote e 100% das obras entregues no prazo." },
  { icon: Compass, title: "Você só indica", text: "A equipe Moura Leite atende, apresenta o empreendimento, faz a visita e cuida do contrato." },
  { icon: Sparkles, title: "Vantagem para o seu público", text: "Quem compra pela sua indicação ganha desconto na compra do lote." },
];

const IDEAL_CUSTOMERS = [
  { title: "Quem paga aluguel", text: "E quer construir a casa própria." },
  { title: "Famílias crescendo", text: "Que precisam de espaço, quintal e segurança." },
  { title: "Quem quer investir", text: "Terreno em cidade que cresce é patrimônio." },
  { title: "Quem busca qualidade de vida", text: "Mais verde e tranquilidade, perto do que importa." },
];

function ArgumentGrid({ items }: { items: Argument[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.title} className="rounded-3xl bg-white p-7 shadow-soft ring-1 ring-ink-200/70">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-800 text-sun-300">
              <Icon className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-forest-900">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{item.text}</p>
          </div>
        );
      })}
    </div>
  );
}

export async function GuidePage(args: Args) {
  const portal = await mustLoad(args);
  const isClient = portal.kind === "CLIENTE";
  const isPartner = portal.kind === "PARCEIRO";
  const brokerFirst = portal.broker?.name.split(" ")[0];

  const featured = portal.active[0];
  const scriptContext: ScriptContext | null = featured
    ? {
        senderName: portal.name,
        productName: featured.product.name,
        city: featured.product.plaza.name,
        discount: featured.buyerDiscountBrl > 0 ? formatBRLShort(featured.buyerDiscountBrl) : null,
        link: portal.linkFor(featured.slug),
        purchasedProduct: portal.purchasedProduct?.name ?? null,
      }
    : null;
  const scripts =
    scriptContext && portal.kind !== "INDICADOR"
      ? isClient
        ? clientScripts(scriptContext)
        : partnerScripts(portal.segment ?? "OUTRO", scriptContext)
      : [];

  const faq = [
    {
      q: "Quando eu recebo?",
      a: `Depois que a venda do lote é validada pela Moura Leite. O benefício${portal.topReward ? ` de até ${formatBRLShort(portal.topReward)}` : ""} é liberado e pago no PIX.`,
    },
    {
      q: "Como informo minha chave PIX?",
      a: "Pela página Meus dados, no menu. É só digitar a chave e salvar.",
    },
    isClient
      ? { q: "Posso indicar para outros empreendimentos?", a: "Pode. Todos os empreendimentos do painel valem, não só o que você comprou." }
      : isPartner
        ? { q: "Preciso entender de loteamento para indicar?", a: "Não. Use os textos prontos e os links: a equipe Moura Leite tira todas as dúvidas de quem se cadastrar." }
        : { q: "Posso indicar mais pessoas?", a: "Pode, e cada venda validada gera um benefício." },
    { q: "E se a pessoa já tiver sido indicada?", a: "Cada pessoa conta uma vez por campanha. Vale a primeira indicação registrada." },
    portal.segment === "INFLUENCER"
      ? { q: "Preciso sinalizar publicidade?", a: "Sim. Em posts e stories sobre o programa, use a marcação de publicidade (#publi ou o recurso de parceria paga da rede)." }
      : null,
  ].filter((item): item is { q: string; a: string } => item !== null);

  const steps = [
    portal.topReward
      ? `Você recebe até ${formatBRLShort(portal.topReward)} no PIX por venda validada.`
      : "Você recebe no PIX por venda validada.",
    portal.topDiscount
      ? `Quem você indica ganha ${formatBRLShort(portal.topDiscount)} de desconto no lote.`
      : "Quem você indica é atendido sem compromisso.",
    "Não há custo nem meta: indique quando e quanto quiser.",
    brokerFirst ? `${brokerFirst} acompanha cada indicação com você.` : "A equipe Moura Leite acompanha cada indicação com você.",
  ];

  return (
    <>
      <PageHeader
        eyebrow={`Área do ${portal.label.toLowerCase()}`}
        title="Como indicar"
        description="Passo a passo, argumentos, textos prontos e respostas para as dúvidas mais comuns."
      />

      <Section title="Simples assim" description="Em quatro passos você começa a indicar.">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
          <VideoCard tutorial={AREA_TUTORIALS[portal.kind]} />
          <ul className="space-y-4 rounded-[1.5rem] bg-white p-7 shadow-soft ring-1 ring-ink-200/70">
            {steps.map((item) => (
              <li key={item} className="flex gap-3 text-ink-700">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-600 text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {isClient && (
        <Section
          title="Sua experiência é o melhor argumento"
          description="Não precisa vender nada: conte como foi a sua compra e deixe a equipe Moura Leite fazer o resto."
        >
          <ArgumentGrid items={CLIENT_ARGUMENTS} />
        </Section>
      )}

      {isPartner && (
        <Section
          title="Quem é a Moura Leite e para quem indicar"
          description="Você não precisa conhecer loteamento: estes são os pontos que fazem as pessoas confiarem."
        >
          <ArgumentGrid items={AFFILIATE_ARGUMENTS.filter((item) => portal.topDiscount > 0 || item.icon !== Sparkles)} />
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="rounded-3xl bg-forest-900 p-7 text-white">
              <p className="text-sm font-semibold text-sun-300">A Moura Leite em números</p>
              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7">
                {COMPANY_FACTS.map((fact) => (
                  <div key={fact.label} className="border-l border-white/15 pl-4">
                    <dt className="sr-only">{fact.label}</dt>
                    <dd>
                      <span className="block font-display text-4xl">{fact.value}</span>
                      <span className="mt-1 block text-xs text-forest-200">{fact.label}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-3xl bg-white p-7 shadow-soft ring-1 ring-ink-200/70">
              <p className="text-sm font-semibold text-forest-900">Para quem indicar</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {IDEAL_CUSTOMERS.map((item) => (
                  <li key={item.title} className="rounded-2xl bg-sand-100 p-4">
                    <p className="font-semibold text-forest-900">{item.title}</p>
                    <p className="mt-1 text-sm text-ink-600">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {portal.active.length > 0 && (
            <>
              <p className="mb-4 mt-10 text-sm font-semibold text-forest-900">Os empreendimentos que você pode indicar</p>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {portal.active.map((campaign) => {
                  const highlights = parseHighlights(campaign.product.highlights).slice(0, 3);
                  return (
                    <div key={campaign.id} className="rounded-2xl border border-ink-200/70 bg-white p-5">
                      <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-500">{campaign.product.plaza.name}</p>
                      <p className="mt-1 font-display text-xl text-forest-900">{campaign.product.name}</p>
                      {highlights.length > 0 && (
                        <ul className="mt-3 space-y-1.5">
                          {highlights.map((item) => (
                            <li key={item} className="flex gap-2 text-xs text-ink-600">
                              <Check className="mt-0.5 h-3 w-3 shrink-0 text-forest-600" strokeWidth={3} />
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Section>
      )}

      {scripts.length > 0 && featured && (
        <Section
          title={isClient ? "Mensagens para mandar agora" : "Textos prontos para divulgar"}
          description={`Prontos com o seu link do ${featured.product.name}. Copie, ajuste do seu jeito e envie.`}
        >
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {scripts.map((script) => (
              <CopyText key={script.title} {...script} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Perguntas frequentes">
        <AreaFaq items={faq} />
      </Section>
    </>
  );
}

/* --------------------------------------------------------------- Meus dados */

export async function ProfilePage(args: Args) {
  const portal = await mustLoad(args);
  const rows: Array<[string, string]> = [
    ["Nome", portal.name],
    ["Tipo", portal.segmentLabel ? `${portal.label} · ${portal.segmentLabel}` : portal.label],
    ["Código de indicador", portal.code],
    ...(portal.phone ? ([["WhatsApp", formatPhone(portal.phone) || portal.phone]] as Array<[string, string]>) : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow={`Área do ${portal.label.toLowerCase()}`}
        title="Meus dados"
        description="Confira seus dados e informe a chave PIX em que você quer receber."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-7">
          <h2 className="font-display text-xl text-forest-900">Seus dados</h2>
          <dl className="mt-5 divide-y divide-ink-100">
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                <dt className="text-sm text-ink-500">{label}</dt>
                <dd className={`text-sm font-semibold text-forest-900 ${label === "Código de indicador" ? "font-mono" : ""}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-7">
          <h2 className="font-display text-xl text-forest-900">Chave PIX</h2>
          <p className="mb-5 mt-1 text-sm text-ink-500">
            {portal.pixKey ? "Já temos uma chave sua. Você pode trocar quando quiser." : "Ainda não temos a sua chave PIX."}
          </p>
          <PixForm area={portal.area} token={portal.token} currentPix={portal.pixKey} />
        </Card>
      </div>

      {portal.broker && (
        <div className="mt-8">
          <BrokerContact brokerName={portal.broker.name} brokerPhone={portal.broker.phone} visitorName={portal.name} />
        </div>
      )}
    </>
  );
}
