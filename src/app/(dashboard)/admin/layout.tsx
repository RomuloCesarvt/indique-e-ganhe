import { requireAdmin } from "@/lib/auth";

/**
 * Trava de acesso da área administrativa: quem não é ADMIN é redirecionado
 * para o painel de corretor. A verificação acontece no servidor, em toda
 * navegação, e vale para qualquer página sob `/admin`.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return <>{children}</>;
}
