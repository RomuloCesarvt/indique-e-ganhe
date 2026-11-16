"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardBody, CardHeader } from "./primitives";
import { SubmitButton } from "./SubmitButton";
import type { ActionResult } from "@/lib/validation";

/**
 * Cartão com formulário e faixa de resultado.
 *
 * Serve para os cadastros simples (praça, produto): a página passa os campos
 * como filhos e a ação; aqui cuidamos do estado de envio e da mensagem de
 * sucesso/erro, que antes não existia — os formulários falhavam em silêncio.
 */
export function FormPanel({
  title,
  description,
  submitLabel,
  pendingLabel,
  action,
  children,
  layout = "grid",
}: {
  title: string;
  description?: string;
  submitLabel: string;
  pendingLabel?: string;
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  children: ReactNode;
  /** "grid" empilha os campos; "inline" deixa tudo numa linha só. */
  layout?: "grid" | "inline";
}) {
  const [state, formAction] = useActionState<ActionResult | null, FormData>(
    action,
    null,
  );

  return (
    <Card className="mb-6">
      <CardHeader title={title} description={description} />
      <CardBody>
        {state?.message && (
          <div
            className={
              state.ok
                ? "mb-4 flex gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-inset ring-brand-200"
                : "mb-4 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200"
            }
          >
            {state.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{state.message}</span>
          </div>
        )}

        <form
          action={formAction}
          className={
            layout === "inline"
              ? "flex flex-col gap-3 sm:flex-row sm:items-end"
              : "grid gap-4 sm:grid-cols-2"
          }
        >
          {children}
          <div
            className={
              layout === "inline" ? "shrink-0" : "flex justify-end sm:col-span-2"
            }
          >
            <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
