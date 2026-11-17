"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ArrowRight, Gift, PartyPopper, Send } from "lucide-react";
import { Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { formatCPF, formatPhone, onlyDigits } from "@/lib/format";
import { submitLead, type LeadActionResult } from "./actions";

/** Campo de telefone com máscara — o estado guarda só os dígitos. */
export function PhoneInput({ name, placeholder }: { name: string; placeholder: string }) {
  const [value, setValue] = useState("");
  return (
    <input
      type="tel"
      name={name}
      inputMode="numeric"
      autoComplete="tel"
      className="field"
      placeholder={placeholder}
      value={formatPhone(value) || value}
      onChange={(event) => setValue(onlyDigits(event.target.value).slice(0, 11))}
      required
    />
  );
}

export function LeadForm({
  campaignId,
  brokerRef,
  affiliateRef,
  indicatorCode,
  needsReferrer,
  discountLabel,
}: {
  campaignId: string;
  brokerRef?: string;
  affiliateRef?: string;
  indicatorCode?: string;
  /** Sem dono no link, quem indica precisa se identificar para receber. */
  needsReferrer: boolean;
  discountLabel: string | null;
}) {
  const [state, action] = useActionState<LeadActionResult | null, FormData>(
    submitLead,
    null,
  );
  const [cpf, setCpf] = useState("");

  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  if (state?.ok) {
    return (
      <div className="animate-rise py-4 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest-50 text-forest-600 ring-8 ring-forest-50/50">
          <PartyPopper className="h-7 w-7" strokeWidth={1.75} />
        </span>
        <h3 className="mt-5 font-display text-3xl text-forest-900">
          Indicação enviada!
        </h3>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-600">
          {state.message}
        </p>
        {discountLabel && (
          <p className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-2 rounded-2xl bg-sun-100 px-4 py-3 text-sm text-sun-700">
            <Gift className="h-4 w-4 shrink-0" strokeWidth={2} />
            Seu indicado tem <b>{discountLabel}</b> de desconto garantido.
          </p>
        )}
        {"trackingPath" in state && (
          <a
            href={state.trackingPath}
            className="mx-auto mt-5 flex h-12 max-w-sm items-center justify-center gap-2 rounded-2xl bg-forest-800 text-sm font-semibold text-white transition-colors hover:bg-forest-900"
          >
            Acompanhar minhas indicações
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </a>
        )}
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Indicar outra pessoa
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="campaignId" value={campaignId} />
      {brokerRef && <input type="hidden" name="ref" value={brokerRef} />}
      {affiliateRef && <input type="hidden" name="aff" value={affiliateRef} />}
      {indicatorCode && <input type="hidden" name="ind" value={indicatorCode} />}

      {state && !state.ok && (
        <div className="flex gap-2 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      {needsReferrer && (
        <fieldset className="space-y-4">
          <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-sun-600">
            Seus dados
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Seu nome" hint={errors.referrerName}>
              <input
                type="text"
                name="referrerName"
                className="field"
                autoComplete="name"
                placeholder="Como você se chama"
                required
              />
            </Field>
            <Field label="Seu WhatsApp" hint={errors.referrerPhone}>
              <PhoneInput name="referrerPhone" placeholder="(14) 99999-9999" />
            </Field>
          </div>
          <Field label="Seu e-mail" hint={errors.referrerEmail}>
            <input
              type="email"
              name="referrerEmail"
              className="field"
              autoComplete="email"
              placeholder="voce@email.com"
              required
            />
          </Field>
        </fieldset>
      )}

      <fieldset className="space-y-4">
        {needsReferrer && (
          <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-600">
            Quem você indica
          </legend>
        )}
        <Field label="Nome da pessoa indicada" hint={errors.name}>
          <input
            type="text"
            name="name"
            className="field"
            placeholder="Nome e sobrenome"
            required
          />
        </Field>
        <Field label="WhatsApp da pessoa indicada" hint={errors.phone}>
          <PhoneInput name="phone" placeholder="(14) 99999-9999" />
        </Field>
        <Field label="E-mail da pessoa indicada" hint={errors.email}>
          <input
            type="email"
            name="email"
            className="field"
            autoComplete="off"
            placeholder="pessoa@email.com"
            required
          />
        </Field>
        <Field
          label="CPF (opcional)"
          hint={errors.cpf ?? "Ajuda nossa equipe a confirmar o cadastro mais rápido."}
        >
          <input
            type="text"
            name="cpf"
            inputMode="numeric"
            className="field"
            placeholder="000.000.000-00"
            value={formatCPF(cpf) || cpf}
            onChange={(event) => setCpf(onlyDigits(event.target.value).slice(0, 11))}
          />
        </Field>
      </fieldset>

      <SubmitButton variant="sun" size="lg" className="w-full" pendingLabel="Enviando...">
        <Send className="h-4 w-4" strokeWidth={2} />
        Enviar indicação
      </SubmitButton>

      <p className="text-center text-xs leading-relaxed text-ink-500">
        Ao enviar, você confirma que a pessoa indicada autorizou compartilhar o
        contato dela com a Moura Leite.
      </p>
    </form>
  );
}
