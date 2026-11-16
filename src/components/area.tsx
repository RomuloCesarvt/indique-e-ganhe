import type { ReactNode } from "react";
import { CalendarClock, Gift, MessageCircle, Wallet } from "lucide-react";
import { formatBRL, formatBRLShort, formatDate } from "@/lib/format";
import { maskName, PUBLIC_STEPS, publicLeadStatus, whatsappTo } from "@/lib/network";
import type { Overview } from "@/lib/stats";
import { Logo } from "./Logo";
import { IndiqueGanheLogo } from "./IndiqueGanheLogo";
import { BrandStripe, ProductCover } from "./brand";
import { CopyField, WhatsAppShare } from "./ui/CopyField";
import { QrButton } from "./ui/QrButton";
import { cx } from "./ui/primitives";

/**
 * Peças das áreas acessadas por link: cliente promotor, afiliado e indicador.
 * Quem abre essas páginas não é da Moura Leite, então o tom é de vitrine, não
 * de sistema — nada de tabelas, e os dados de terceiros aparecem mascarados.
 */

/* ---------------------------------------------------------------- Moldura */

export function AreaShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-sand-50">
      <BrandStripe />
      <header>
        <div className="mx-auto flex max-w-6xl items-center px-5 py-4">
          <IndiqueGanheLogo className="h-16 sm:h-20" />
        </div>
      </header>

      <main>{children}</main>

      <footer className="mt-20 bg-forest-950 text-forest-200">
        <BrandStripe />
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-10 text-sm sm:flex-row sm:items-center sm:justify-between">
          <Logo tone="negative" className="h-14 self-start sm:self-auto" />
          <p className="max-w-md text-xs leading-relaxed text-forest-300">
            Esta página é pessoal. Compartilhe os links de indicação, não o
            endereço desta área.
          </p>
        </div>
      </footer>
    </div>
  );
}

export function AreaHero({
  eyebrow,
  title,
  subtitle,
  image,
  imageName,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  image?: string | null;
  imageName: string;
  aside?: ReactNode;
}) {
  return (
    <ProductCover image={image} name={imageName} tone="full" priority sizes="100vw">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:py-16 lg:grid-cols-[1.35fr_1fr] lg:items-center">
        <div className="animate-rise">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sun-300">
            {eyebrow}
          </p>
          <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-tight text-white text-balance sm:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {subtitle}
            </p>
          )}
        </div>
        {aside}
      </div>
    </ProductCover>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="mb-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
        {eyebrow}
      </p>
      <h2 className="mt-2 font-display text-3xl tracking-tight text-forest-900 text-balance">
        {title}
      </h2>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">{description}</p>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Ganhos */

export function EarningsCard({
  overview,
  code,
  hasPix,
}: {
  overview: Overview;
  code: string;
  hasPix: boolean;
}) {
  return (
    <div className="animate-rise overflow-hidden rounded-[1.75rem] bg-white shadow-lift [animation-delay:120ms]">
      <div className="p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-sun-600">
            <Wallet className="h-3.5 w-3.5" strokeWidth={2} />
            Seus ganhos
          </p>
          <span
            className="rounded-full bg-sand-100 px-2.5 py-1 font-mono text-xs font-semibold text-forest-800"
            title="Seu código de indicador"
          >
            {code}
          </span>
        </div>
        <p className="mt-4 text-sm text-ink-500">A receber</p>
        <p className="font-display text-4xl tracking-tight text-forest-900">
          {formatBRL(overview.rewards.totalOwed)}
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-ink-100 pt-4 text-center">
          <div>
            <dt className="text-[11px] text-ink-500">Recebido</dt>
            <dd className="mt-0.5 font-display text-lg text-forest-900">
              {formatBRLShort(overview.rewards.awarded)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-500">Indicações</dt>
            <dd className="mt-0.5 font-display text-lg text-forest-900">{overview.total}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-500">Vendas</dt>
            <dd className="mt-0.5 font-display text-lg text-forest-900">{overview.sold}</dd>
          </div>
        </dl>
      </div>
      <p
        className={cx(
          "px-6 py-3 text-xs",
          hasPix ? "bg-forest-50 text-forest-800" : "bg-sun-100 text-sun-700",
        )}
      >
        {hasPix
          ? "Chave PIX cadastrada. Você recebe assim que a venda for validada."
          : "Falta sua chave PIX: envie para o seu contato na Moura Leite."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------- Indicações */

type ProgressLead = {
  id: string;
  name: string;
  createdAt: Date;
  status: string;
  paymentStatus: string;
  campaign: { rewardAmountBrl: number; product: { name: string } };
};

export function LeadProgressList({
  leads,
  emptyText,
}: {
  leads: ProgressLead[];
  emptyText: string;
}) {
  if (leads.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
        <p className="font-display text-xl text-forest-900">Nenhuma indicação ainda</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {leads.map((lead) => {
        const status = publicLeadStatus(lead.status, lead.paymentStatus);
        return (
          <li
            key={lead.id}
            className="rounded-2xl border border-ink-200/70 bg-white p-5 shadow-soft"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest-900">{maskName(lead.name)}</p>
                <p className="text-xs text-ink-500">
                  {lead.campaign.product.name} · {formatDate(lead.createdAt)}
                </p>
              </div>
              <span
                className={cx(
                  "rounded-full px-3 py-1 text-xs font-semibold",
                  status.step === -1
                    ? "bg-ink-100 text-ink-500"
                    : status.step === 3
                      ? "bg-forest-700 text-white"
                      : "bg-sun-100 text-sun-700",
                )}
              >
                {status.label}
              </span>
            </div>

            {status.step >= 0 && (
              // Medidor de etapas: preenchido em verde sobre trilho do mesmo tom, mais claro.
              <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Etapas da indicação">
                {PUBLIC_STEPS.map((label, index) => (
                  <li key={label}>
                    <div
                      className={cx(
                        "h-1.5 rounded-full",
                        index <= status.step ? "bg-forest-600" : "bg-forest-100",
                      )}
                    />
                    <p
                      className={cx(
                        "mt-1.5 text-[11px] leading-tight",
                        index <= status.step ? "text-forest-800" : "text-ink-400",
                      )}
                    >
                      {label}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-600">
              <span>{status.detail}</span>
              {lead.status === "SOLD" && (
                <span className="font-display text-lg text-forest-900">
                  {formatBRLShort(lead.campaign.rewardAmountBrl)}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- Links */

type ShareCampaign = {
  id: string;
  endDate: Date;
  rewardAmountBrl: number;
  buyerDiscountBrl: number;
  product: {
    name: string;
    coverImage: string | null;
    lotSizeM2: number | null;
    plaza: { name: string };
  };
};

export function CampaignShareCard({
  campaign,
  link,
  message,
  priority = false,
  highlight,
}: {
  campaign: ShareCampaign;
  link: string;
  /** Texto do WhatsApp; o link é acrescentado no fim automaticamente. */
  message: string;
  priority?: boolean;
  /** Selo opcional sobre a capa, ex: "Onde você comprou". */
  highlight?: string;
}) {
  const product = campaign.product;
  const discount =
    campaign.buyerDiscountBrl > 0 ? formatBRLShort(campaign.buyerDiscountBrl) : null;

  return (
    <article className="flex flex-col overflow-hidden rounded-[1.5rem] border border-ink-200/70 bg-white shadow-soft transition-shadow hover:shadow-lift">
      <ProductCover
        image={product.coverImage}
        name={product.name}
        priority={priority}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        className="aspect-[16/10]"
      >
        <div className="flex h-full flex-col justify-between p-5">
          {highlight ? (
            <span className="self-start rounded-full bg-sun-500 px-3 py-1 text-xs font-semibold text-white">
              {highlight}
            </span>
          ) : (
            <span />
          )}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/80">
              {product.plaza.name}
              {product.lotSizeM2 ? ` · a partir de ${product.lotSizeM2} m²` : ""}
            </p>
            <h3 className="mt-1 font-display text-2xl leading-tight text-white">
              {product.name}
            </h3>
          </div>
        </div>
      </ProductCover>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-100 px-3 py-1.5 font-semibold text-sun-700">
            <Wallet className="h-3 w-3" strokeWidth={2.2} />
            Você ganha {formatBRLShort(campaign.rewardAmountBrl)}
          </span>
          {discount && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1.5 font-semibold text-forest-700">
              <Gift className="h-3 w-3" strokeWidth={2.2} />
              Indicado ganha {discount}
            </span>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-500">
          <CalendarClock className="h-3.5 w-3.5" strokeWidth={2} />
          Válida até {formatDate(campaign.endDate)}
        </p>
        <div className="mt-auto space-y-3">
          <CopyField value={link} compact />
          <div className="flex flex-wrap items-center gap-2">
            <WhatsAppShare link={link} message={message} />
            <QrButton link={link} title={product.name} />
          </div>
        </div>
      </div>
    </article>
  );
}

/* --------------------------------------------------------------- Contato */

export function BrokerContact({
  brokerName,
  brokerPhone,
  visitorName,
}: {
  brokerName: string;
  brokerPhone: string | null;
  visitorName: string;
}) {
  return (
    <div className="relative isolate flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-3xl bg-forest-900 p-7 text-white sm:p-9">
      <div
        aria-hidden
        className="absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-sun-500/20 blur-3xl"
      />
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sun-300">
          Seu contato na Moura Leite
        </p>
        <p className="mt-2 font-display text-3xl">{brokerName}</p>
        <p className="mt-1 max-w-md text-sm text-forest-200">
          Dúvidas sobre os empreendimentos, sua chave PIX ou uma indicação? Fale
          direto com quem acompanha você.
        </p>
      </div>
      {brokerPhone && (
        <a
          href={whatsappTo(
            brokerPhone,
            `Oi, ${brokerName.split(" ")[0]}! Aqui é ${visitorName}, do Indique e Ganhe.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center gap-2 rounded-2xl bg-sun-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-sun-600"
        >
          <MessageCircle className="h-4 w-4" strokeWidth={2} />
          Chamar no WhatsApp
        </a>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ FAQ */

export function AreaFaq({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="divide-y divide-ink-200 rounded-3xl border border-ink-200 bg-white">
      {items.map((item) => (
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
  );
}

/* ------------------------------------------------------- Menu de seções */

export type AreaNavItem = { id: string; label: string };

/**
 * Índice numerado das seções, fixo no topo ao rolar. Resolve o "onde estou e
 * o que tem aqui" em páginas longas: cada seção tem número e nome.
 */
export function AreaNav({ items }: { items: AreaNavItem[] }) {
  return (
    <nav
      aria-label="Seções desta página"
      className="sticky top-0 z-30 border-b border-ink-200/70 bg-sand-50/90 backdrop-blur"
    >
      <div className="scroll-slim mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 py-2.5">
        {items.map((item, index) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium text-ink-600 transition-colors hover:bg-white hover:text-forest-900"
          >
            <span className="text-xs font-semibold tabular-nums text-sun-600">
              {String(index + 1).padStart(2, "0")}
            </span>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** Seção de uma área, já com âncora e numeração alinhadas ao `AreaNav`. */
export function AreaSection({
  items,
  id,
  title,
  description,
  children,
}: {
  items: AreaNavItem[];
  id: string;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  const index = items.findIndex((item) => item.id === id);
  const label = items[index]?.label ?? "";
  return (
    <section id={id} className="scroll-mt-20 border-t border-ink-200/70 pt-14 first:border-t-0 first:pt-0">
      <SectionHeading
        eyebrow={`${String(index + 1).padStart(2, "0")} · ${label}`}
        title={title}
        description={description}
      />
      {children}
    </section>
  );
}
