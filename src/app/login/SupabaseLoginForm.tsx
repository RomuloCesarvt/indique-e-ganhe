"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { safeRedirectPath } from "@/lib/redirect";
import { createSupabaseBrowser, supabaseErrorMessage } from "@/lib/supabase/client";

/** Login pelo Supabase: e-mail e senha para corretores, Microsoft para a equipe. */
export function SupabaseLoginForm({
  next,
  noAccount = false,
  expiredLink = false,
  microsoft = false,
}: {
  next?: string;
  noAccount?: boolean;
  expiredLink?: boolean;
  microsoft?: boolean;
}) {
  // Limpa a sessão que não leva a lugar nenhum, para não prender a pessoa.
  useEffect(() => {
    if (noAccount) void fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  }, [noAccount]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    expiredLink ? { ok: false, text: "Esse link venceu ou já foi usado. Peça um novo." } : null,
  );
  const [loading, setLoading] = useState(false);
  const destination = safeRedirectPath(next);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    const { error } = await createSupabaseBrowser().auth.signInWithPassword({ email, password });
    if (error) {
      setMessage({ ok: false, text: supabaseErrorMessage(error) });
      setLoading(false);
      return;
    }
    window.location.href = destination;
  };

  const handleMicrosoft = async () => {
    setMessage(null);
    const { error } = await createSupabaseBrowser().auth.signInWithOAuth({
      provider: "azure",
      options: {
        scopes: "email",
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    });
    if (error) setMessage({ ok: false, text: supabaseErrorMessage(error) });
  };

  const handleForgot = async () => {
    if (!email) {
      setMessage({ ok: false, text: "Digite o seu e-mail acima e toque em Esqueci minha senha." });
      return;
    }
    const { error } = await createSupabaseBrowser().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
    });
    setMessage(
      error
        ? { ok: false, text: supabaseErrorMessage(error) }
        : { ok: true, text: "Se esse e-mail tiver conta, o link para criar uma senha nova chega em instantes." },
    );
  };

  return (
    <>
      {noAccount && (
        <div className="mb-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            O login deu certo, mas não há cadastro no sistema para este e-mail. Corretores: façam o{" "}
            <Link href="/cadastro" className="font-semibold underline">
              cadastro
            </Link>
            . Equipe Moura Leite: peçam a liberação do acesso.
          </span>
        </div>
      )}
      {message && (
        <div
          className={`mb-4 flex gap-2 rounded-lg p-3 text-sm ring-1 ring-inset ${
            message.ok ? "bg-forest-50 text-forest-800 ring-forest-200" : "bg-rose-50 text-rose-700 ring-rose-200"
          }`}
          role="alert"
        >
          {message.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {microsoft && (
        <>
          <Button type="button" variant="secondary" className="w-full" onClick={handleMicrosoft}>
            Entrar com Microsoft (equipe Moura Leite)
          </Button>
          <p className="my-4 text-center text-xs uppercase tracking-wide text-ink-400">ou, para corretores</p>
        </>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <Field label="E-mail">
          <input type="email" className="field" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Senha">
          <input type="password" className="field" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      <button type="button" onClick={handleForgot} className="mt-3 block w-full text-center text-sm font-medium text-brand-700 hover:underline">
        Esqueci minha senha
      </button>

      <p className="mt-4 text-center text-sm text-ink-500">
        É corretor e ainda não tem acesso?{" "}
        <Link href="/cadastro" className="font-medium text-brand-700 hover:underline">
          Faça seu cadastro
        </Link>
      </p>
    </>
  );
}
