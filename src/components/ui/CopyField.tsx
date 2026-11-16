"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { cx } from "./primitives";

/**
 * Campo de link somente-leitura com botão de copiar.
 * É a peça central das telas de corretor/afiliado: o link é o produto.
 */
export function CopyField({
  value,
  label,
  compact = false,
}: {
  value: string;
  label?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return; // navegador bloqueou a área de transferência; o texto segue selecionável
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div>
      {label && (
        <span className="mb-1 block text-sm font-medium text-ink-700">
          {label}
        </span>
      )}
      <div className="flex items-stretch gap-1.5">
        <input
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className={cx(
            "field font-mono",
            compact ? "h-8 py-0 text-xs" : "text-xs",
          )}
        />
        <button
          type="button"
          onClick={copy}
          title="Copiar link"
          aria-label="Copiar link"
          className={cx(
            "flex shrink-0 items-center justify-center rounded-lg px-2.5 ring-1 ring-inset transition-colors",
            copied
              ? "bg-brand-50 text-brand-700 ring-brand-300"
              : "bg-white text-ink-500 ring-ink-300 hover:bg-ink-50",
          )}
        >
          {copied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          title="Abrir link em nova aba"
          aria-label="Abrir link em nova aba"
          className="flex shrink-0 items-center justify-center rounded-lg bg-white px-2.5 text-ink-500 ring-1 ring-inset ring-ink-300 transition-colors hover:bg-ink-50"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      {copied && (
        <p className="mt-1 text-xs text-brand-700">Link copiado!</p>
      )}
    </div>
  );
}

/** Botão que abre o WhatsApp já com a mensagem de divulgação pronta. */
export function WhatsAppShare({
  link,
  message,
}: {
  link: string;
  message: string;
}) {
  const href = `https://wa.me/?text=${encodeURIComponent(`${message}\n\n${link}`)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 text-xs font-medium text-white transition-colors hover:bg-brand-700"
    >
      Enviar no WhatsApp
    </a>
  );
}
