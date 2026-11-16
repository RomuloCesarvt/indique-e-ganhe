"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { formatPhone, onlyDigits } from "@/lib/format";
import type { ActionResult } from "@/lib/validation";
import { updateBrokerProfile } from "./actions";

/** Dados profissionais do corretor: CRECI, WhatsApp e chave PIX. */
export function ProfileForm({
  creci,
  phone,
  pixKey,
}: {
  creci: string | null;
  phone: string | null;
  pixKey: string | null;
}) {
  const [state, action] = useActionState<ActionResult | null, FormData>(updateBrokerProfile, null);
  const [phoneValue, setPhoneValue] = useState(onlyDigits(phone));
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  return (
    <form action={action} className="space-y-4">
      <Field label="CRECI" hint={errors.creci ?? "Seu registro profissional, ex: 123456-F/SP."}>
        <input name="creci" className="field" defaultValue={creci ?? ""} placeholder="123456-F/SP" autoComplete="off" />
      </Field>

      <Field label="WhatsApp" hint={errors.phone}>
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          className="field"
          placeholder="(15) 99999-9999"
          value={formatPhone(phoneValue) || phoneValue}
          onChange={(event) => setPhoneValue(onlyDigits(event.target.value).slice(0, 11))}
        />
      </Field>

      <Field label="Chave PIX" hint={errors.pixKey ?? "Onde você recebe os benefícios do seu link."}>
        <input name="pixKey" className="field" defaultValue={pixKey ?? ""} placeholder="CPF, e-mail, telefone ou chave aleatória" autoComplete="off" />
      </Field>

      {state && !state.ok && !Object.keys(errors).length && (
        <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {state.message}
        </p>
      )}
      {state?.ok && (
        <p className="flex items-center gap-2 rounded-xl bg-forest-50 px-3 py-2 text-sm text-forest-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {state.message}
        </p>
      )}

      <SubmitButton pendingLabel="Salvando...">Salvar meus dados</SubmitButton>
    </form>
  );
}
