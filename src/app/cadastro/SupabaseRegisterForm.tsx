"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { formatCPF, formatPhone, onlyDigits } from "@/lib/format";
import { createSupabaseBrowser, supabaseErrorMessage } from "@/lib/supabase/client";
import { isValidCPF, isValidPhone } from "@/lib/validation";

/**
 * Cadastro do corretor pelo Supabase. Os dados vão junto da conta e o cadastro
 * no sistema só é criado depois que o e-mail é confirmado (ver `ensureAccount`).
 */
export function SupabaseRegisterForm() {
  const [form, setForm] = useState({ name: "", cpf: "", phone: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const callback = () => `${window.location.origin}/auth/callback?next=/entrar`;

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");

    const found: Record<string, string> = {};
    if (form.name.trim().length < 3) found.name = "Nome muito curto.";
    if (!isValidCPF(form.cpf)) found.cpf = "Confira os números do CPF.";
    if (!isValidPhone(form.phone)) found.phone = "Use DDD + número.";
    if (form.password.length < 8) found.password = "Use ao menos 8 caracteres.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    const { error } = await createSupabaseBrowser().auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { name: form.name.trim(), phone: form.phone, cpf: form.cpf },
        emailRedirectTo: callback(),
      },
    });
    setLoading(false);
    if (error) return setMessage(supabaseErrorMessage(error));
    setSent(true);
  };

  const handleResend = async () => {
    setMessage("");
    const { error } = await createSupabaseBrowser().auth.resend({
      type: "signup",
      email: form.email,
      options: { emailRedirectTo: callback() },
    });
    setMessage(error ? supabaseErrorMessage(error) : "E-mail reenviado. Veja também o spam.");
  };

  if (sent) {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-6 text-center" role="status">
        <MailCheck className="mx-auto h-8 w-8 text-brand-600" strokeWidth={1.75} />
        <h2 className="mt-3 text-base font-semibold text-ink-900">Falta confirmar o seu e-mail</h2>
        <p className="mt-2 text-sm text-ink-600">
          Enviamos um link para <b className="break-all text-ink-900">{form.email}</b>. Clique nele para concluir o
          cadastro. Depois, um administrador da Moura Leite precisa aprovar o seu acesso.
        </p>
        {message && <p className="mt-3 text-sm text-ink-600">{message}</p>}
        <Button type="button" variant="secondary" className="mt-4 w-full" onClick={handleResend}>
          Reenviar e-mail
        </Button>
        <Link href="/login" className="mt-3 block text-sm font-medium text-brand-700 hover:underline">
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <>
      {message && (
        <div className="mb-4 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      <form onSubmit={handleRegister} className="space-y-4">
        <Field label="Nome completo" hint={errors.name}>
          <input type="text" className="field" value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="name" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CPF" hint={errors.cpf}>
            <input
              type="text"
              inputMode="numeric"
              className="field"
              value={formatCPF(form.cpf) || form.cpf}
              onChange={(event) => update("cpf", onlyDigits(event.target.value).slice(0, 11))}
              placeholder="000.000.000-00"
              required
            />
          </Field>
          <Field label="WhatsApp" hint={errors.phone}>
            <input
              type="tel"
              inputMode="numeric"
              className="field"
              value={formatPhone(form.phone) || form.phone}
              onChange={(event) => update("phone", onlyDigits(event.target.value).slice(0, 11))}
              placeholder="(15) 99999-9999"
              required
            />
          </Field>
        </div>
        <Field label="E-mail">
          <input type="email" className="field" value={form.email} onChange={(event) => update("email", event.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Senha" hint={errors.password ?? "Mínimo de 8 caracteres."}>
          <input type="password" className="field" value={form.password} onChange={(event) => update("password", event.target.value)} autoComplete="new-password" required />
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Criando sua conta..." : "Criar minha conta"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-ink-500">
        Já tem acesso?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
