import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

/** Cliente do Supabase no navegador. */
export function createSupabaseBrowser() {
  const { url, key } = supabaseConfig();
  return createBrowserClient(url, key);
}

/** Traduz os erros de login do Supabase para algo que a pessoa entende. */
export function supabaseErrorMessage(error: { code?: string; message?: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou senha inválidos. Confira os dados e tente de novo.";
    case "email_not_confirmed":
      return "Falta confirmar o seu e-mail. Abra o link que enviamos e tente de novo.";
    case "user_already_exists":
    case "email_exists":
      return "Este e-mail já está em uso. Tente entrar.";
    case "weak_password":
      return "Escolha uma senha mais forte.";
    case "same_password":
      return "A senha nova precisa ser diferente da anterior.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    default:
      return `Não foi possível concluir agora${error.code ? ` (${error.code})` : ""}. Tente novamente em instantes.`;
  }
}
