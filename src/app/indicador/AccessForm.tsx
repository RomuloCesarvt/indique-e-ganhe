"use client";

import { useActionState, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { formatPhone, onlyDigits } from "@/lib/format";
import { accessIndicatorArea } from "@/app/portal-actions";
import type { ActionResult } from "@/lib/validation";

/** Entrada da área do indicador: WhatsApp + código de indicador. */
export function AccessForm() {
  const [state, action] = useActionState<ActionResult | null, FormData>(accessIndicatorArea, null);
  const [phone, setPhone] = useState("");
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  return (
    <form action={action} className="space-y-4">
      {state && !state.ok && (
        <div className="flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <Field label="Seu WhatsApp" hint={errors.phone || undefined}>
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          className="field"
          placeholder="(15) 99999-9999"
          value={formatPhone(phone) || phone}
          onChange={(event) => setPhone(onlyDigits(event.target.value).slice(0, 11))}
          required
        />
      </Field>

      <Field label="Seu código de indicador" hint={errors.code || "Está no link ou na mensagem que você recebeu. Ex.: IN-4MZ8Q."}>
        <input name="code" className="field uppercase" placeholder="IN-XXXXX" autoComplete="off" required />
      </Field>

      <SubmitButton className="w-full" pendingLabel="Abrindo...">
        Acessar minha área
      </SubmitButton>
    </form>
  );
}
