import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";

/**
 * Ponte pós-login: descobre o papel de quem entrou e manda para o painel certo.
 * Existe porque o proxy roda na borda e não consulta o banco de dados.
 */
export default async function EntrarPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  if (user.role === "BROKER" && !user.approved) redirect("/aguardando-aprovacao");

  redirect(homeFor(user.role));
}
