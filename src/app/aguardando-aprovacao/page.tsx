import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Aguardando aprovação" };

/**
 * Sala de espera do corretor recém-cadastrado.
 * Assim que o admin aprova, esta página deixa de aparecer — o redirecionamento
 * abaixo leva direto ao painel.
 */
export default async function PendingApprovalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN" || user.approved) redirect(homeFor(user.role));

  return (
    <AuthLayout title="Cadastro em análise">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <Clock className="h-8 w-8 text-amber-600" strokeWidth={1.75} />
        <h2 className="mt-3 text-base font-semibold text-ink-900">
          Olá, {user.name.split(" ")[0]}!
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          Seu cadastro chegou e está esperando a homologação da equipe Moura
          Leite. Enquanto isso, seus links de indicação ficam indisponíveis.
        </p>
        <p className="mt-3 text-sm text-ink-600">
          Assim que a aprovação sair, é só entrar de novo com{" "}
          <span className="font-medium text-ink-900">{user.email}</span> que o
          painel abre normalmente.
        </p>
      </div>

      <div className="mt-6">
        <LogoutButton className="w-full" />
      </div>
    </AuthLayout>
  );
}
