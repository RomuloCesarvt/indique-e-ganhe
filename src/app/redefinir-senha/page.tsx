import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { getSession } from "@/lib/session";
import { isSupabaseAuthEnabled } from "@/lib/supabase/config";
import { NewPasswordForm } from "./NewPasswordForm";

export const metadata: Metadata = { title: "Nova senha" };

/** Destino do link "Esqueci minha senha": a pessoa já chega com a sessão aberta. */
export default async function NewPasswordPage() {
  if (!isSupabaseAuthEnabled()) notFound();
  if (!(await getSession())) redirect("/login?link=expirado");

  return (
    <AuthLayout title="Criar nova senha" subtitle="Escolha a senha que você vai usar para entrar.">
      <NewPasswordForm />
    </AuthLayout>
  );
}
