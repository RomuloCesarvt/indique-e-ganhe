import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";

/**
 * Ponte pós-login: descobre o papel de quem entrou e manda para o painel certo.
 * Existe porque o proxy roda na borda e não consulta o banco de dados.
 */
export default async function EntrarPage() {
  const user = await getCurrentUser();

  // Sessão sem usuário no banco (cadastro incompleto ou cookie vencido): volta ao
  // login com um aviso, sem cair no laço /login -> /entrar -> /login.
  if (!user) redirect("/login?semconta=1");
  if (user.role === "BROKER" && !user.approved) redirect("/aguardando-aprovacao");

  redirect(homeFor(user.role));
}
