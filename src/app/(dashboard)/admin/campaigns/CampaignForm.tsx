"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";
import { Card, CardBody, CardHeader, Field, FormGroup } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/format";
import { LP_TEMPLATES } from "@/lib/domain";
import type { ActionResult } from "@/lib/validation";
import { createCampaign } from "./actions";

type Product = { id: string; name: string; plazaName: string };

export function CampaignForm({ products }: { products: Product[] }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ActionResult | null, FormData>(createCampaign, null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  // O endereço acompanha o título até alguém editá-lo à mão.
  const effectiveSlug = slugTouched ? slug : slugify(title);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" strokeWidth={2} />
        Nova campanha
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Nova campanha"
        description="A campanha define o que é divulgado, quanto vale a indicação e até quando vale."
        action={
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        }
      />
      <CardBody>
        {state && (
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

        {products.length === 0 ? (
          <p className="text-sm text-ink-500">
            Cadastre um produto antes de criar campanhas — a campanha sempre aponta para um loteamento.
          </p>
        ) : (
          <form action={action} className="space-y-4">
            <FormGroup title="Campanha" description="O nome, o endereço da página e o loteamento divulgado.">
              <Field label="Título da campanha" hint={errors.title}>
                <input
                  type="text"
                  name="title"
                  className="field"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Indique e Ganhe — Reserva dos Ramos"
                  required
                />
              </Field>

              <Field
                label="Endereço público"
                hint={errors.slug ?? `A página ficará em /indique/${effectiveSlug || "..."}`}
              >
                <input
                  type="text"
                  name="slug"
                  className="field"
                  value={effectiveSlug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(slugify(event.target.value));
                  }}
                  placeholder="reserva-dos-ramos-2026"
                />
              </Field>

              <Field label="Produto (loteamento)" hint={errors.productId} className="sm:col-span-2">
                <select name="productId" className="field" required>
                  <option value="">Selecione um produto</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {product.plazaName}
                    </option>
                  ))}
                </select>
              </Field>
            </FormGroup>

            <FormGroup title="Benefício" description="Quanto vale cada venda por indicação.">
              <Field
                label="Quem indica recebe (R$)"
                hint={errors.rewardAmountBrl ?? "Pago no PIX a quem indicou, por venda validada."}
              >
                <input
                  type="number"
                  name="rewardAmountBrl"
                  step="0.01"
                  min="0.01"
                  className="field"
                  placeholder="1500,00"
                  required
                />
              </Field>

              <Field
                label="Desconto para o indicado (R$)"
                hint={
                  errors.buyerDiscountBrl ??
                  "Quem compra por indicação ganha este desconto. Use 0 se não houver."
                }
              >
                <input
                  type="number"
                  name="buyerDiscountBrl"
                  step="0.01"
                  min="0"
                  className="field"
                  defaultValue={500}
                />
              </Field>
            </FormGroup>

            <FormGroup title="Vigência" description="Fora deste período a página para de aceitar indicações.">
              <Field label="Início da vigência">
                <input type="date" name="startDate" className="field" required />
              </Field>

              <Field label="Fim da vigência" hint={errors.endDate}>
                <input type="date" name="endDate" className="field" required />
              </Field>
            </FormGroup>

            <FormGroup title="Página do indicado">
              <Field
                label="Modelo da landing page"
                hint="Define o visual da página que o indicado vê."
                className="sm:col-span-2"
              >
                <select name="lpVersion" className="field" defaultValue="v1">
                  {LP_TEMPLATES.map((template) => (
                    <option key={template.value} value={template.value}>
                      {template.label} — {template.hint}
                    </option>
                  ))}
                </select>
              </Field>
            </FormGroup>

            <div className="flex justify-end">
              <SubmitButton pendingLabel="Criando...">Criar campanha</SubmitButton>
            </div>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
