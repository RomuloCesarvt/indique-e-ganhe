"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  type User,
} from "firebase/auth";
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { auth } from "@/lib/firebase/config";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { formatCPF, formatPhone, onlyDigits } from "@/lib/format";
import { registerBrokerInDb } from "./actions";

type Step = "form" | "verify" | "done";
type Notice = { tone: "ok" | "warn"; text: string } | null;

/** Segundos de espera entre dois envios do e-mail de confirmação. */
const RESEND_COOLDOWN = 60;

/** Traduz os códigos do Firebase para algo que a pessoa entende. */
function authErrorMessage(code: string) {
  switch (code) {
    case "auth/email-already-in-use":
      return "Este e-mail já está em uso. Tente entrar.";
    case "auth/weak-password":
      return "Escolha uma senha mais forte.";
    case "auth/operation-not-allowed":
      return "O cadastro por e-mail e senha ainda não foi ativado no Firebase. Avise a administração.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "O login ainda não foi configurado neste ambiente (chave do Firebase). Avise a administração.";
    case "auth/network-request-failed":
      return "Sem conexão com o servidor de login. Verifique a internet e tente de novo.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Este e-mail já tem conta, mas a senha não confere. Use a senha que você criou.";
    case "auth/too-many-requests":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    default:
      return `Não foi possível concluir agora${code ? ` (${code})` : ""}. Tente novamente em instantes.`;
  }
}

export function RegisterForm() {
  const [form, setForm] = useState({ name: "", cpf: "", phone: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [step, setStep] = useState<Step>("form");
  const [alreadyApproved, setAlreadyApproved] = useState(false);

  // Etapa do envio, para a pessoa ver que algo está acontecendo.
  const [progress, setProgress] = useState("");
  const loading = progress !== "";

  // Tela "falta confirmar o e-mail".
  const userRef = useRef<User | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  /** Entrega os dados ao servidor e decide a próxima tela. Devolve false se ficou na tela de confirmação. */
  async function finish(user: User) {
    await user.reload();
    const result = await registerBrokerInDb({
      idToken: await user.getIdToken(true),
      name: form.name,
      phone: form.phone,
      cpf: form.cpf,
    });

    if (result.ok) {
      setAlreadyApproved(Boolean(result.message));
      setStep("done");
      return;
    }

    if (result.errors?._code === "email_unverified") {
      setStep("verify");
      return;
    }

    setStep("form");
    setMessage(result.message);
    setErrors(result.errors ?? {});
  }

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setErrors({});
    setNotice(null);

    if (form.password.length < 6) {
      setErrors({ password: "Use ao menos 6 caracteres." });
      setMessage("Senha muito curta.");
      return;
    }

    try {
      let user: User;
      let sendFailed = "";

      setProgress("Criando sua conta...");
      try {
        user = (await createUserWithEmailAndPassword(auth, form.email, form.password)).user;
        setProgress("Enviando o e-mail de confirmação...");
        try {
          await sendEmailVerification(user);
          setCooldown(RESEND_COOLDOWN);
        } catch (error) {
          sendFailed = (error as { code?: string }).code ?? "erro";
        }
      } catch (error) {
        // Quem já criou a conta e voltou depois de confirmar o e-mail.
        if ((error as { code?: string }).code !== "auth/email-already-in-use") throw error;
        setProgress("Entrando na conta que você já criou...");
        user = (await signInWithEmailAndPassword(auth, form.email, form.password)).user;
      }

      userRef.current = user;
      if (sendFailed) {
        setNotice({
          tone: "warn",
          text: `A conta foi criada, mas o e-mail de confirmação não saiu (${sendFailed}). Use "Reenviar e-mail".`,
        });
      }

      setProgress("Concluindo o cadastro...");
      await finish(user);
    } catch (error) {
      setMessage(authErrorMessage((error as { code?: string }).code ?? ""));
    } finally {
      setProgress("");
    }
  };

  /** "Já confirmei": confere de novo, agora com o e-mail verificado. */
  const handleChecked = async () => {
    const user = userRef.current;
    if (!user) return setStep("form");
    setChecking(true);
    setNotice(null);
    try {
      await finish(user);
      // Se continuou na tela de confirmação, o Firebase ainda não vê o clique no link.
      setNotice((current) =>
        current ?? {
          tone: "warn",
          text: "Ainda não vemos a confirmação. Abra o link do e-mail e, depois de clicar, volte e toque aqui de novo.",
        },
      );
    } catch (error) {
      setNotice({ tone: "warn", text: authErrorMessage((error as { code?: string }).code ?? "") });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    const user = userRef.current;
    if (!user || cooldown > 0) return;
    setResending(true);
    setNotice(null);
    try {
      await sendEmailVerification(user);
      setCooldown(RESEND_COOLDOWN);
      const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setNotice({ tone: "ok", text: `E-mail enviado para ${form.email} às ${hora}. Pode levar alguns minutos.` });
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      setNotice({
        tone: "warn",
        text:
          code === "auth/too-many-requests"
            ? "O Firebase limitou os reenvios por agora. Aguarde alguns minutos e tente de novo."
            : `Não foi possível enviar o e-mail${code ? ` (${code})` : ""}.`,
      });
    } finally {
      setResending(false);
    }
  };

  if (step === "done") {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-6 text-center" role="status">
        <CheckCircle2 className="mx-auto h-8 w-8 text-brand-600" strokeWidth={1.75} />
        <h2 className="mt-3 text-base font-semibold text-ink-900">
          {alreadyApproved ? "Cadastro concluído!" : "Cadastro criado!"}
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          {alreadyApproved
            ? "Sua conta já estava pré-aprovada pela equipe Moura Leite. Agora é só entrar."
            : "Sua conta foi criada. Um administrador da Moura Leite precisa aprová-la antes de você acessar as campanhas. Você pode entrar assim que ela for aprovada."}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-forest-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-forest-900"
        >
          Ir para o login
        </Link>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-6" role="status">
        <MailCheck className="mx-auto h-8 w-8 text-brand-600" strokeWidth={1.75} />
        <h2 className="mt-3 text-center text-base font-semibold text-ink-900">
          Conta criada! Falta confirmar o seu e-mail
        </h2>
        <p className="mt-2 text-center text-sm text-ink-600">
          Enviamos um link de confirmação para <b className="break-all text-ink-900">{form.email}</b>. Abra o e-mail,
          clique no link e volte aqui.
        </p>

        <ol className="mt-4 space-y-1.5 text-sm text-ink-600">
          <li>
            <b className="text-ink-900">1.</b> Abra o e-mail e clique no link de confirmação.
          </li>
          <li>
            <b className="text-ink-900">2.</b> Volte para esta tela e toque em <b>Já confirmei</b>.
          </li>
        </ol>

        <p className="mt-3 rounded-lg bg-white/70 p-3 text-xs leading-relaxed text-ink-500">
          Não chegou? Veja o <b>spam</b> e a aba <b>Promoções</b>. O remetente é{" "}
          <span className="break-all font-mono">noreply@{auth.app.options.authDomain ?? "firebaseapp.com"}</span>.
        </p>

        {notice && (
          <div
            className={
              notice.tone === "ok"
                ? "mt-4 flex gap-2 rounded-lg bg-white p-3 text-sm text-brand-800 ring-1 ring-inset ring-brand-200"
                : "mt-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200"
            }
            aria-live="polite"
          >
            {notice.tone === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        <div className="mt-5 space-y-2">
          <Button type="button" className="w-full" onClick={handleChecked} disabled={checking}>
            {checking && <Loader2 className="h-4 w-4 animate-spin" />}
            {checking ? "Conferindo..." : "Já confirmei, continuar"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleResend}
            disabled={resending || cooldown > 0}
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            {resending ? "Enviando..." : cooldown > 0 ? `Reenviar e-mail (em ${cooldown}s)` : "Reenviar e-mail"}
          </Button>
        </div>

        <button
          type="button"
          onClick={() => {
            setStep("form");
            setNotice(null);
          }}
          className="mt-4 block w-full text-center text-sm font-medium text-brand-700 hover:underline"
        >
          Usar outro e-mail
        </button>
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
          {loading ? progress : "Criar minha conta"}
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
