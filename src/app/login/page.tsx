import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { isDemoLoginEnabled } from "@/lib/session";
import { isAzureLoginEnabled, isSupabaseAuthEnabled } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { SupabaseLoginForm } from "./SupabaseLoginForm";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; semconta?: string; link?: string }>;
}) {
  const { next, semconta, link } = await searchParams;

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Acesse o painel para acompanhar suas indicações."
    >
      {isSupabaseAuthEnabled() ? (
        <SupabaseLoginForm
          next={next}
          noAccount={semconta !== undefined}
          expiredLink={link === "expirado"}
          microsoft={isAzureLoginEnabled()}
        />
      ) : (
        <LoginForm demoEnabled={isDemoLoginEnabled()} next={next} noAccount={semconta !== undefined} />
      )}
    </AuthLayout>
  );
}
