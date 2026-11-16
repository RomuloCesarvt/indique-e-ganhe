"use client";

import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "./Button";

/**
 * Esconde um formulário atrás de um botão. As listas vêm primeiro e o
 * cadastro só ocupa a tela quando alguém quer cadastrar.
 */
export function Disclosure({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: ReactNode;
  /** Abre de início — útil quando a lista ainda está vazia. */
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (!open) {
    return (
      <div className="mb-8">
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          {label}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative mb-2">
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Fechar formulário"
        className="absolute right-4 top-4 z-10 rounded-lg p-2 text-ink-400 transition-colors hover:bg-sand-100 hover:text-ink-700"
      >
        <X className="h-4 w-4" />
      </button>
      {children}
    </div>
  );
}
