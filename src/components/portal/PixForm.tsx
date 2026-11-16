"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { savePixKey } from "@/app/portal-actions";
import type { ActionResult } from "@/lib/validation";

/** Formulário da chave PIX na área de quem indica. */
export function PixForm({
  area,
  token,
  currentPix,
}: {
  area: "rede" | "indicador";
  token: string;
  currentPix: string | null;
}) {
  const [state, action] = useActionState<ActionResult | null, FormData>(savePixKey, null);
  const error = state && !state.ok ? state : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="token" value={token} />

      <Field
        label="Chave PIX"
        hint="CPF, e-mail, telefone ou chave aleatória. É nela que o benefício é pago."
      >
        <input
          name="pixKey"
          className="field"
          defaultValue={currentPix ?? ""}
          placeholder="Ex.: seu CPF ou e-mail"
          autoComplete="off"
          required
        />
      </Field>
      {error?.errors?.pixKey && <p className="text-xs text-rose-600">{error.errors.pixKey}</p>}

      {error && !error.errors?.pixKey && (
        <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error.message}
        </p>
      )}
      {state?.ok && (
        <p className="flex items-center gap-2 rounded-xl bg-forest-50 px-3 py-2 text-sm text-forest-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {state.message}
        </p>
      )}

      <SubmitButton pendingLabel="Salvando...">
        {currentPix ? "Atualizar chave PIX" : "Salvar chave PIX"}
      </SubmitButton>
    </form>
  );
}
