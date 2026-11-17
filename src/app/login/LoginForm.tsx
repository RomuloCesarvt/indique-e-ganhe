"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AlertCircle, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/config";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { safeRedirectPath } from "@/lib/redirect";

export function LoginForm({
  demoEnabled,
  next,
  noAccount = false,
}: {
  demoEnabled: boolean;
  next?: string;
  /** Veio de /entrar: há login, mas o cadastro não foi concluído no sistema. */
  noAccount?: boolean;
}) {
  // Limpa a sessão que não leva a lugar nenhum, para não prender a pessoa.
  useEffect(() => {
    if (noAccount) void fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  }, [noAccount]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState<"form" | "admin" | "corretor" | null>(
    null,
  );

  // `/entrar` lê o papel no banco e encaminha para o painel correto.
  // `next` vem da URL: só caminhos do próprio site (nunca `//outro-site`).
  const destination = safeRedirectPath(next);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading("form");
    setError("");

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!response.ok) throw new Error("session");
      window.location.href = destination;
    } catch {
      setError("E-mail ou senha inválidos. Confira os dados e tente de novo.");
      setLoading(null);
    }
  };

  const enterAsDemo = async (key: "mock_admin_session" | "mock_broker_session") => {
    setLoading(key === "mock_admin_session" ? "admin" : "corretor");
    setError("");
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: key }),
    });
    if (response.ok) {
      window.location.href = destination;
    } else {
      setError("Não foi possível abrir a sessão de demonstração.");
      setLoading(null);
    }
  };

  return (
    <>
      {noAccount && (
        <div
          className="mb-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Seu e-mail e senha estão certos, mas o cadastro ainda não foi concluído no sistema. Abra o{" "}
            <Link href="/cadastro" className="font-semibold underline">
              cadastro
            </Link>
            , preencha com o mesmo e-mail e a mesma senha e toque em <b>Criar minha conta</b> para finalizar.
          </span>
        </div>
      )}
      {error && (
        <div className="mb-4 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <Field label="E-mail">
          <input
            type="email"
            className="field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="voce@mouraleite.com.br"
            required
          />
        </Field>
        <Field label="Senha">
          <input
            type="password"
            className="field"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <Button type="submit" className="w-full" disabled={loading !== null}>
          {loading === "form" && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading === "form" ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-500">
        É corretor e ainda não tem acesso?{" "}
        <Link href="/cadastro" className="font-medium text-brand-700 hover:underline">
          Faça seu cadastro
        </Link>
      </p>

      {demoEnabled && (
        <div className="mt-6 rounded-lg border border-dashed border-ink-300 bg-ink-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            Modo demonstração
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Disponível apenas em desenvolvimento, para conhecer o sistema sem
            configurar o Firebase.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading !== null}
              onClick={() => enterAsDemo("mock_admin_session")}
            >
              {loading === "admin" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Entrar como admin
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading !== null}
              onClick={() => enterAsDemo("mock_broker_session")}
            >
              {loading === "corretor" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Entrar como corretor
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
