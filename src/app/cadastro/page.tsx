import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { isSupabaseAuthEnabled } from "@/lib/supabase/config";
import { RegisterForm } from "./RegisterForm";
import { SupabaseRegisterForm } from "./SupabaseRegisterForm";

export const metadata: Metadata = { title: "Cadastro de corretor" };

export default function BrokerRegistrationPage() {
  return (
    <AuthLayout
      title="Cadastro de corretor"
      subtitle="Preencha seus dados. Depois da aprovação da Moura Leite você recebe seus links de indicação."
    >
      {isSupabaseAuthEnabled() ? <SupabaseRegisterForm /> : <RegisterForm />}
    </AuthLayout>
  );
}
