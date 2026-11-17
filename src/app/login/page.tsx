import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { isDemoLoginEnabled } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; semconta?: string }>;
}) {
  const { next, semconta } = await searchParams;

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Acesse o painel para acompanhar suas indicações."
    >
      <LoginForm demoEnabled={isDemoLoginEnabled()} next={next} noAccount={semconta !== undefined} />
    </AuthLayout>
  );
}
