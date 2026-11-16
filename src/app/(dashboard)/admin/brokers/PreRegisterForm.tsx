"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import { Card, CardBody, CardHeader, Field } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { formatCPF, formatPhone, onlyDigits } from "@/lib/format";
import type { ActionResult } from "@/lib/validation";
import { preRegisterBroker } from "./actions";

/**
 * Formulário do administrador para cadastrar um corretor.
 *
 * Fica recolhido por padrão — a tarefa mais comum nesta tela é aprovar quem já
 * se cadastrou sozinho, não criar contas na mão.
 */
export function PreRegisterForm({
  plazas,
}: {
  plazas: Array<{ id: string; name: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ActionResult | null, FormData>(
    preRegisterBroker,
    null,
  );
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <UserPlus className="h-4 w-4" strokeWidth={1.75} />
        Cadastrar corretor
      </Button>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader
        title="Cadastrar corretor"
        description="Use quando a pessoa já é da casa. Ela recebe acesso liberado assim que criar a senha em /cadastro com o mesmo e-mail."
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

        <form action={action} className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nome completo"
            hint={state && !state.ok ? state.errors?.name : undefined}
            className="sm:col-span-2"
          >
            <input type="text" name="name" className="field" required />
          </Field>

          <Field
            label="E-mail"
            hint={
              (state && !state.ok && state.errors?.email) ||
              "Precisa ser o mesmo e-mail que o corretor vai usar no cadastro."
            }
          >
            <input type="email" name="email" className="field" required />
          </Field>

          <Field
            label="WhatsApp (opcional)"
            hint={state && !state.ok ? state.errors?.phone : undefined}
          >
            <input
              type="tel"
              name="phone"
              inputMode="numeric"
              className="field"
              placeholder="(15) 99999-9999"
              value={formatPhone(phone) || phone}
              onChange={(event) =>
                setPhone(onlyDigits(event.target.value).slice(0, 11))
              }
            />
          </Field>

          <Field
            label="CPF (opcional)"
            hint={state && !state.ok ? state.errors?.cpf : undefined}
          >
            <input
              type="text"
              name="cpf"
              inputMode="numeric"
              className="field"
              placeholder="000.000.000-00"
              value={formatCPF(cpf) || cpf}
              onChange={(event) =>
                setCpf(onlyDigits(event.target.value).slice(0, 11))
              }
            />
          </Field>

          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-sm font-medium text-ink-700">
              Praças em que atua
            </legend>
            <p className="mb-2 text-xs text-ink-500">
              O corretor só enxerga campanhas dos produtos destas cidades.
            </p>
            {plazas.length === 0 ? (
              <p className="text-sm text-ink-500">
                Nenhuma praça cadastrada ainda — crie em Praças.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {plazas.map((plaza) => (
                  <label
                    key={plaza.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink-300 px-3 py-1.5 text-sm text-ink-700 hover:bg-ink-50 has-checked:border-brand-400 has-checked:bg-brand-50 has-checked:text-brand-800"
                  >
                    <input
                      type="checkbox"
                      name="plazaIds"
                      value={plaza.id}
                      className="accent-brand-600"
                    />
                    {plaza.name}
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <div className="flex justify-end sm:col-span-2">
            <SubmitButton pendingLabel="Cadastrando...">
              Cadastrar corretor
            </SubmitButton>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
