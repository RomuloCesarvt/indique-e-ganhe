"use client";

import { useActionState, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Gift, PartyPopper, Send, Wallet } from "lucide-react";
import { Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { formatBRLShort, formatCPF, onlyDigits } from "@/lib/format";
import { submitLead, type LeadActionResult } from "../indique/[slug]/actions";
import { PhoneInput } from "../indique/[slug]/LeadForm";

export type CampaignOption = {
  id: string;
  slug: string;
  plaza: string;
  product: string;
  reward: number;
  discount: number;
  lotSizeM2: number | null;
};

export function IndicarForm({
  campaigns,
  initialSlug,
}: {
  campaigns: CampaignOption[];
  initialSlug?: string;
}) {
  const [state, action] = useActionState<LeadActionResult | null, FormData>(submitLead, null);
  const [campaignId, setCampaignId] = useState(
    campaigns.find((campaign) => campaign.slug === initialSlug)?.id ?? "",
  );
  const [cpf, setCpf] = useState("");

  const selected = campaigns.find((campaign) => campaign.id === campaignId);
  const byPlaza = useMemo(() => {
    const groups = new Map<string, CampaignOption[]>();
    for (const campaign of campaigns) {
      groups.set(campaign.plaza, [...(groups.get(campaign.plaza) ?? []), campaign]);
    }
    return [...groups.entries()];
  }, [campaigns]);

  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  if (state?.ok) {
    return (
      <div className="animate-rise py-4 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest-50 text-forest-600 ring-8 ring-forest-50/50">
          <PartyPopper className="h-7 w-7" strokeWidth={1.75} />
        </span>
        <h3 className="mt-5 font-display text-3xl text-forest-900">Indicação enviada!</h3>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-600">{state.message}</p>
        {selected && selected.discount > 0 && (
          <p className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-2 rounded-2xl bg-sun-100 px-4 py-3 text-sm text-sun-700">
            <Gift className="h-4 w-4 shrink-0" strokeWidth={2} />
            Seu indicado tem <b>{formatBRLShort(selected.discount)}</b> de desconto garantido.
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
        <Button variant="secondary" className="mt-4" onClick={() => window.location.reload()}>
          Indicar outra pessoa
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-6">
      {state && !state.ok && (
        <div className="flex gap-2 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-600">
          1 · Qual loteamento
        </legend>
        <Field label="Loteamento" hint={errors.campaignId}>
          <select
            name="campaignId"
            className="field"
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
            required
          >
            <option value="" disabled>
              Escolha o loteamento
            </option>
            {byPlaza.map(([plaza, items]) => (
              <optgroup key={plaza} label={plaza}>
                {items.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.product}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        {selected && (
          <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-sand-100 p-4 text-sm" aria-live="polite">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                <Wallet className="h-3.5 w-3.5" strokeWidth={2} /> Você recebe
              </dt>
              <dd className="mt-1 text-lg font-semibold text-forest-900">{formatBRLShort(selected.reward)}</dd>
              <dd className="text-xs text-ink-500">no PIX, por venda validada</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                <Gift className="h-3.5 w-3.5" strokeWidth={2} /> Seu indicado
              </dt>
              <dd className="mt-1 text-lg font-semibold text-forest-900">
                {selected.discount > 0 ? formatBRLShort(selected.discount) : "Sem desconto"}
              </dd>
              <dd className="text-xs text-ink-500">
                {selected.discount > 0 ? "de desconto no lote" : "atendimento sem compromisso"}
              </dd>
            </div>
            <p className="col-span-2 text-xs text-ink-500">
              {selected.product} · {selected.plaza}
              {selected.lotSizeM2 ? ` · lotes a partir de ${selected.lotSizeM2} m²` : ""}
            </p>
          </dl>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-sun-600">
          2 · Seus dados
        </legend>
        <Field label="Seu nome" hint={errors.referrerName}>
          <input type="text" name="referrerName" className="field" autoComplete="name" placeholder="Como você se chama" required />
        </Field>
        <Field label="Seu WhatsApp" hint={errors.referrerPhone}>
          <PhoneInput name="referrerPhone" placeholder="(14) 99999-9999" />
        </Field>
        <Field label="Seu e-mail (opcional)" hint={errors.referrerEmail}>
          <input type="email" name="referrerEmail" className="field" autoComplete="email" placeholder="voce@email.com" />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-600">
          3 · Quem você indica
        </legend>
        <Field label="Nome da pessoa indicada" hint={errors.name}>
          <input type="text" name="name" className="field" placeholder="Nome e sobrenome" required />
        </Field>
        <Field label="WhatsApp da pessoa indicada" hint={errors.phone}>
          <PhoneInput name="phone" placeholder="(14) 99999-9999" />
        </Field>
        <Field label="E-mail da pessoa indicada (opcional)" hint={errors.email}>
          <input type="email" name="email" className="field" autoComplete="off" placeholder="pessoa@email.com" />
        </Field>
        <Field label="CPF (opcional)" hint={errors.cpf ?? "Ajuda nossa equipe a confirmar o cadastro mais rápido."}>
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
        Ao enviar, você confirma que a pessoa indicada autorizou compartilhar o contato dela com a Moura Leite.
      </p>
    </form>
  );
}
