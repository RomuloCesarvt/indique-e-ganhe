import { redirect } from "next/navigation";

/**
 * Endereço antigo de "Meus afiliados". A rede agora se divide em clientes
 * promotores (/corretor/clientes-promotores) e afiliados (/corretor/afiliados).
 */
export default function LegacyAffiliatesPage() {
  redirect("/corretor/afiliados");
}
