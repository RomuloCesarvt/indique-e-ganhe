import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Cadastro de corretor" };

export default function BrokerRegistrationPage() {
  return (
    <AuthLayout
      title="Cadastro de corretor"
      subtitle="Preencha seus dados. Depois da aprovação da Moura Leite você recebe seus links de indicação."
    >
      <RegisterForm />
    </AuthLayout>
  );
}
