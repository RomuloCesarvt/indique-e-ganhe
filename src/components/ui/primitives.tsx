import Link from "next/link";
import type { ReactNode } from "react";

/** Junta classes ignorando valores vazios — evita `clsx` como dependência. */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ Card */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-soft",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-6 py-5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-forest-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-ink-500">{description}</p>
        )}
      </div>
      {action}
    </header>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cx("p-6", className)}>{children}</div>;
}

/* ----------------------------------------------------------- PageHeader */

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sun-600">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl tracking-tight text-forest-900 sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-500">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------- Badge */

export type Tone =
  | "neutral"
  | "info"
  | "warning"
  | "success"
  | "danger"
  | "brand";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-600 ring-ink-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
  warning: "bg-sun-100 text-sun-700 ring-sun-300/60",
  success: "bg-forest-50 text-forest-700 ring-forest-200",
  danger: "bg-rose-50 text-rose-700 ring-rose-200",
  brand: "bg-brand-50 text-brand-800 ring-brand-200",
};

export function Badge({
  children,
  tone = "neutral",
  title,
}: {
  children: ReactNode;
  tone?: Tone;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------------------------------------- EmptyState */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sand-100 text-forest-500">
          {icon}
        </div>
      )}
      <p className="font-display text-lg text-forest-900">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-500">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Field */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink-700">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-500">{hint}</span>}
    </label>
  );
}

/* ---------------------------------------------------------------- Table */

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto scroll-slim">
      {/* Cada linha é um registro: divisória visível, linhas alternadas e
          destaque ao passar o mouse, para não virar um bloco de texto corrido. */}
      <table className="min-w-full text-sm [&_tbody_tr:last-child>td]:border-b-0 [&_tbody_tr:nth-child(even)]:bg-sand-50/80 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-sun-100/30">
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  align = "left",
  className,
}: {
  children?: ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
}) {
  return (
    <th
      className={cx(
        "whitespace-nowrap border-b border-ink-200/70 bg-sand-100/70 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500",
        align === "right" && "text-right",
        align === "center" && "text-center",
        align === "left" && "text-left",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  align = "left",
  className,
  colSpan,
}: {
  children?: ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cx(
        "border-b border-ink-200/80 px-5 py-4 align-middle text-ink-700",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </td>
  );
}

/* -------------------------------------------------------------- Section */

/**
 * Bloco de conteúdo: cada assunto da página mora no seu próprio painel, com
 * fundo levemente tingido, título e uma linha dizendo para que serve. Os
 * cartões brancos ficam dentro dele, então dá para ver onde um assunto começa
 * e termina ("cada coisa é uma coisa"), em vez de títulos soltos no meio da tela.
 */
export function Section({
  title,
  description,
  action,
  icon,
  children,
  id,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** Ícone pequeno ao lado do título, para reconhecer o assunto de relance. */
  icon?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cx(
        "mt-8 scroll-mt-6 rounded-3xl border border-ink-200/60 bg-sand-100/60 p-4 first:mt-0 sm:p-6",
        className,
      )}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 px-1">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-forest-700 shadow-soft">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-forest-900">{title}</h2>
            {description && (
              <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-ink-500">{description}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * Grupo de campos de um formulário: junta o que é do mesmo assunto (ex.:
 * "Benefício" ou "Vigência") num bloco com título, para o formulário não virar
 * uma lista corrida de campos.
 */
export function FormGroup({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={cx("rounded-2xl border border-ink-200/70 bg-sand-50/60 p-4 sm:p-5", className)}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-4">
        <p className="text-sm font-semibold text-forest-900">{title}</p>
        {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/* ----------------------------------------------------------------- Tabs */

/**
 * Abas por link (`?aba=`): cada aba é um endereço próprio, então dá para
 * recarregar, voltar e compartilhar a aba certa.
 */
export function Tabs({
  items,
}: {
  items: Array<{ label: string; href: string; active: boolean; count?: number }>;
}) {
  return (
    <nav
      aria-label="Seções desta página"
      className="mb-10 flex w-full flex-wrap gap-1 rounded-2xl border border-ink-200/70 bg-white p-1.5 shadow-soft sm:inline-flex sm:w-auto"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cx(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
            item.active
              ? "bg-forest-900 text-white"
              : "text-ink-600 hover:bg-sand-100 hover:text-forest-900",
          )}
        >
          {item.label}
          {item.count !== undefined && (
            <span
              className={cx(
                "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
                item.active ? "bg-white/15 text-white" : "bg-sand-100 text-ink-500",
              )}
            >
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
