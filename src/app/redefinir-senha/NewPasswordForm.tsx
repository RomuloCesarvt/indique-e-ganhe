"use client";

import { useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/primitives";
import { createSupabaseBrowser, supabaseErrorMessage } from "@/lib/supabase/client";

export function NewPasswordForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return setError("Use ao menos 8 caracteres.");
    setLoading(true);
    setError("");
    const { error: failure } = await createSupabaseBrowser().auth.updateUser({ password });
    if (failure) {
      setError(supabaseErrorMessage(failure));
      setLoading(false);
      return;
    }
    window.location.href = "/entrar";
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <Field label="Nova senha" hint="Mínimo de 8 caracteres.">
        <input type="password" className="field" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />
      </Field>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {loading ? "Salvando..." : "Salvar senha e entrar"}
      </Button>
    </form>
  );
}
