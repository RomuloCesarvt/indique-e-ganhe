"use client";

import { useState } from "react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/config";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { formatCPF, formatPhone, onlyDigits } from "@/lib/format";
import { registerBrokerInDb } from "./actions";

export function RegisterForm() {
  const [form, setForm] = useState({
    name: "",
    cpf: "",
    phone: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<null | { alreadyApproved: boolean }>(null);

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setErrors({});

    if (form.password.length < 6) {
      setErrors({ password: "Use ao menos 6 caracteres." });
      setMessage("Senha muito curta.");
      setLoading(false);
      return;
    }

    try {
      let credential;
      try {
        credential = await createUserWithEmailAndPassword(auth, form.email, form.password);
        await sendEmailVerification(credential.user).catch(() => {});
      } catch (error) {
        // Quem já criou a conta e voltou depois de confirmar o e-mail.
        if ((error as { code?: string }).code !== "auth/email-already-in-use") throw error;
        credential = await signInWithEmailAndPassword(auth, form.email, form.password);
        await credential.user.reload();
      }

      const result = await registerBrokerInDb({
        idToken: await credential.user.getIdToken(true),
        name: form.name,
        phone: form.phone,
        cpf: form.cpf,
      });

      if (!result.ok) {
        if (result.errors?._code === "email_unverified") {
          // O pré-cadastro só vale com o e-mail confirmado: reenvia o link na hora.
          let resent = true;
          try {
            await sendEmailVerification(credential.user);
          } catch {
            resent = false; // limite de reenvios do Firebase: o link anterior continua válido
          }
          setMessage(
            resent
              ? `Reenviamos o link de confirmação para ${form.email}. Abra o e-mail (veja também o spam), clique no link e depois clique em Criar minha conta de novo.`
              : `Já enviamos o link de confirmação para ${form.email} há pouco. Procure na caixa de entrada e no spam, clique no link e depois clique em Criar minha conta de novo.`,
          );
          return;
        }
        setMessage(result.message);
        setErrors(result.errors ?? {});
        return;
      }

      setDone({ alreadyApproved: Boolean(result.message) });
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      setMessage(
        code === "auth/email-already-in-use"
          ? "Este e-mail já está em uso. Tente entrar."
          : code === "auth/weak-password"
            ? "Escolha uma senha mais forte."
            : code === "auth/operation-not-allowed"
              ? "O cadastro por e-mail e senha ainda não foi ativado no Firebase. Avise a administração."
              : code === "auth/invalid-api-key" || code === "auth/api-key-not-valid.-please-pass-a-valid-api-key."
                ? "O login ainda não foi configurado neste ambiente (chave do Firebase). Avise a administração."
                : code === "auth/network-request-failed"
                  ? "Sem conexão com o servidor de login. Verifique a internet e tente de novo."
                  : code === "auth/invalid-credential" || code === "auth/wrong-password"
                    ? "Este e-mail já tem conta, mas a senha não confere. Use a senha que você criou."
                    : "Não foi possível criar a conta. Tente novamente em instantes.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-6 text-center">
        <CheckCircle2
          className="mx-auto h-8 w-8 text-brand-600"
          strokeWidth={1.75}
        />
        <h2 className="mt-3 text-base font-semibold text-ink-900">
          {done.alreadyApproved ? "Tudo certo!" : "Cadastro enviado!"}
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          {done.alreadyApproved
            ? "Sua conta já estava pré-aprovada pela equipe Moura Leite. Pode entrar e pegar seus links de indicação."
            : "Sua conta foi criada. Um administrador da Moura Leite precisa aprová-la antes de você acessar as campanhas."}
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline"
        >
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <>
      {message && (
        <div className="mb-4 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-4">
        <Field label="Nome completo" hint={errors.name}>
          <input
            type="text"
            className="field"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            autoComplete="name"
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CPF" hint={errors.cpf}>
            <input
              type="text"
              inputMode="numeric"
              className="field"
              value={formatCPF(form.cpf) || form.cpf}
              onChange={(event) =>
                update("cpf", onlyDigits(event.target.value).slice(0, 11))
              }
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
              onChange={(event) =>
                update("phone", onlyDigits(event.target.value).slice(0, 11))
              }
              placeholder="(15) 99999-9999"
              required
            />
          </Field>
        </div>

        <Field label="E-mail">
          <input
            type="email"
            className="field"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            autoComplete="email"
            required
          />
        </Field>

        <Field label="Senha" hint={errors.password ?? "Mínimo de 6 caracteres."}>
          <input
            type="password"
            className="field"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Enviando cadastro..." : "Criar minha conta"}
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
