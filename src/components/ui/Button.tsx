import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "./primitives";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "sun";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-forest-700 text-white shadow-soft hover:bg-forest-800 focus-visible:outline-forest-600",
  secondary:
    "bg-white text-forest-800 ring-1 ring-inset ring-ink-300 hover:bg-sand-100 focus-visible:outline-ink-400",
  ghost: "text-ink-600 hover:bg-ink-100 focus-visible:outline-ink-400",
  danger:
    "bg-white text-rose-600 ring-1 ring-inset ring-rose-200 hover:bg-rose-50 focus-visible:outline-rose-500",
  /** Laranja do sol: reservado às chamadas principais, como nas campanhas. */
  sun: "bg-sun-500 text-white shadow-soft hover:bg-sun-600 focus-visible:outline-sun-500",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-xs",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
  lg: "h-13 gap-2 rounded-2xl px-6 text-base",
};

export function buttonClass(variant: ButtonVariant = "primary", size: Size = "md") {
  return cx(
    "inline-flex items-center justify-center font-semibold transition-all active:scale-[0.98]",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
    VARIANTS[variant],
    SIZES[size],
  );
}

export function Button({
  variant,
  size,
  className,
  children,
  ...rest
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: Size }) {
  return (
    <button {...rest} className={cx(buttonClass(variant, size), className)}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: Size;
  children: ReactNode;
}) {
  const classes = cx(buttonClass(variant, size), className);

  // Âncora na mesma página (#secao): o <a> nativo rola na hora. Pelo <Link> do
  // Next a navegação passa pelo roteador do cliente e a rolagem demorava.
  if (typeof rest.href === "string" && rest.href.startsWith("#")) {
    return (
      <a href={rest.href} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <Link {...rest} className={classes}>
      {children}
    </Link>
  );
}
