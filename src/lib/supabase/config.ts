/**
 * Chave de liga/desliga do login pelo Supabase.
 *
 * Com as duas variáveis preenchidas, o sistema passa a usar o Supabase Auth;
 * sem elas, continua no Firebase (e no acesso de demonstração, onde ele vale).
 * Assim a migração é feita só mudando variáveis, e dá para voltar atrás.
 *
 * Os nomes `NEXT_PUBLIC_*` precisam aparecer por extenso para o Next embutir os
 * valores no código do navegador.
 */
export function supabaseConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  };
}

export function isSupabaseAuthEnabled() {
  const { url, key } = supabaseConfig();
  return Boolean(url && key);
}

/** Mostra o botão "Entrar com Microsoft" (só depois de configurar o Azure no Supabase). */
export function isAzureLoginEnabled() {
  return isSupabaseAuthEnabled() && process.env.NEXT_PUBLIC_AZURE_LOGIN === "true";
}
