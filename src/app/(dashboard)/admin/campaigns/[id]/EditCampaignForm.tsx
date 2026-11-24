"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Field, FormGroup } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { LP_TEMPLATES } from "@/lib/domain";
import type { ActionResult } from "@/lib/validation";
import { updateCampaign } from "../actions";

type Props = {
  campaign: {
    id: string;
    title: string;
    rewardAmountBrl: number;
    buyerDiscountBrl: number;
    startDate: string;
    endDate: string;
    lpVersion: string;
    leadCount: number;
  };
};

export function EditCampaignForm({ campaign }: Props) {
  const [state, action] = useActionState<ActionResult | null, FormData>(updateCampaign, null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={campaign.id} />

      {state && (
        <div
          className={
            state.ok
              ? "flex gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-inset ring-brand-200"
              : "flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200"
          }
          role="status"
        >
          {state.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{state.message}</span>
        </div>
      )}

      <FormGroup title="Campanha" description="O nome que aparece para corretores e no painel.">
        <Field label="Título da campanha" hint={errors.title} className="sm:col-span-2">
          <input type="text" name="title" className="field" defaultValue={campaign.title} required />
        </Field>
      </FormGroup>

      <FormGroup title="Benefício" description="Quanto vale cada venda por indicação.">
        <Field
          label="Quem indica recebe (R$)"
          hint={
            errors.rewardAmountBrl ??
            (campaign.leadCount > 0
              ? `Vale só para as próximas indicações. As ${campaign.leadCount} já recebidas mantêm o valor prometido.`
              : "Pago no PIX a quem indicou, por venda validada.")
          }
        >
          <input
            type="number"
            name="rewardAmountBrl"
            step="0.01"
            min="0.01"
            className="field"
            defaultValue={campaign.rewardAmountBrl}
            required
          />
        </Field>

        <Field
          label="Desconto para o indicado (R$)"
          hint={errors.buyerDiscountBrl ?? "Use 0 se não houver desconto."}
        >
          <input
            type="number"
            name="buyerDiscountBrl"
            step="0.01"
            min="0"
            className="field"
            defaultValue={campaign.buyerDiscountBrl}
          />
        </Field>
      </FormGroup>

      <FormGroup title="Vigência" description="Fora deste período a página para de aceitar indicações.">
        <Field label="Início da vigência">
          <input type="date" name="startDate" className="field" defaultValue={campaign.startDate} required />
        </Field>

        <Field
          label="Fim da vigência"
          hint={errors.endDate ?? "Para encerrar a campanha, coloque uma data que já passou."}
        >
          <input type="date" name="endDate" className="field" defaultValue={campaign.endDate} required />
        </Field>
      </FormGroup>

      <FormGroup title="Página do indicado">
        <Field
          label="Modelo da landing page"
          hint="Define o visual da página que o indicado vê."
          className="sm:col-span-2"
        >
          <select name="lpVersion" className="field" defaultValue={campaign.lpVersion}>
            {LP_TEMPLATES.map((template) => (
              <option key={template.value} value={template.value}>
                {template.label} — {template.hint}
              </option>
            ))}
          </select>
        </Field>
      </FormGroup>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Salvando...">Salvar alterações</SubmitButton>
      </div>
    </form>
  );
}
