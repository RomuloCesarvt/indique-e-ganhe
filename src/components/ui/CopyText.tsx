"use client";

import { useState } from "react";
import { Check, Copy, Send } from "lucide-react";

/**
 * Texto pronto para divulgar, com "copiar" e "enviar no WhatsApp".
 * Pensado para afiliados e clientes que não querem escrever do zero.
 */
export function CopyText({
  title,
  channel,
  text,
}: {
  title: string;
  channel?: string;
  text: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return; // navegador bloqueou a área de transferência; o texto segue selecionável
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-ink-200/70 bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-forest-900">{title}</p>
        {channel && (
          <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-medium text-ink-600">
            {channel}
          </span>
        )}
      </div>
      <p className="mt-3 flex-1 whitespace-pre-line rounded-xl bg-sand-50 p-3.5 text-sm leading-relaxed text-ink-700">
        {text}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-forest-800 ring-1 ring-inset ring-ink-300 transition-colors hover:bg-sand-100"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={2} />
          )}
          {copied ? "Copiado!" : "Copiar texto"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-forest-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-forest-800"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={2} />
          Enviar no WhatsApp
        </a>
      </div>
    </div>
  );
}
