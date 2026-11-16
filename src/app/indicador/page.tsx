import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/AuthLayout";
import { isDemoLoginEnabled } from "@/lib/session";
import { AccessForm } from "./AccessForm";

export const metadata: Metadata = { title: "Área do indicador" };

const HIGHLIGHTS = [
  "Seu saldo a receber, o que já foi pago e cada etapa das suas indicações.",
  "Links, QR code e WhatsApp com um toque para indicar de novo.",
  "Sua chave PIX no lugar certo, para receber assim que a venda for validada.",
];

/**
 * Entrada pública da área de quem indica (cliente promotor, afiliado ou
 * indicador avulso). Quem tem o link secreto abre direto; quem perdeu informa
 * o WhatsApp e o código de indicador.
 */
export default function IndicatorEntryPage() {
  const demo = isDemoLoginEnabled();

  return (
    <AuthLayout
      title="Área do indicador"
      subtitle="Acompanhe suas indicações, seus valores a receber e indique de novo."
      highlights={HIGHLIGHTS}
      footer={
        <p className="text-sm text-ink-500">
          Ainda não indicou ninguém?{" "}
          <Link href="/#empreendimentos" className="font-medium text-brand-700 hover:underline">
            Veja as campanhas abertas
          </Link>
          . É corretor?{" "}
          <Link href="/login" className="font-medium text-brand-700 hover:underline">
            Entrar no painel
          </Link>
        </p>
      }
    >
      <AccessForm />

      {demo && (
        <div className="mt-6 rounded-lg border border-dashed border-ink-300 bg-ink-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Modo demonstração</p>
          <p className="mt-1 text-xs text-ink-500">Abra um exemplo de cada tipo de indicador:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              ["Cliente promotor", "/rede/demo-cliente"],
              ["Afiliado", "/rede/demo-afiliado"],
              ["Indicador avulso", "/indicador/demo-indicador"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-forest-800 ring-1 ring-inset ring-ink-300 hover:bg-sand-100"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
