import { headers } from "next/headers";

/**
 * Monta os links do programa.
 *
 * Link de indicação: `/indique/<slug-da-campanha>` com UM destes parâmetros:
 *  - `ref=<corretor>`: link direto do corretor (ele recebe o benefício);
 *  - `aff=<afiliado>`: link de um cliente promotor ou afiliado (ele recebe);
 *  - `ind=<código>`: indicador avulso indicando de novo (ele recebe).
 *
 * Áreas pessoais (sem login, por link secreto):
 *  - `/rede/<token>`: cliente promotor ou afiliado;
 *  - `/indicador/<token>`: indicador avulso.
 * O token nunca vai nos links de indicação — só o código público vai.
 */
export async function getBaseUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  // Sem variável configurada, deduzimos do próprio pedido — assim o link
  // copiado em localhost aponta para localhost.
  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export function referralPath(
  slug: string,
  options: { brokerId?: string; affiliateId?: string; indicatorCode?: string } = {},
) {
  const params = new URLSearchParams();
  if (options.brokerId) params.set("ref", options.brokerId);
  if (options.affiliateId) params.set("aff", options.affiliateId);
  if (options.indicatorCode) params.set("ind", options.indicatorCode);
  const query = params.toString();
  return `/indique/${slug}${query ? `?${query}` : ""}`;
}

export async function referralUrl(
  slug: string,
  options: { brokerId?: string; affiliateId?: string; indicatorCode?: string } = {},
) {
  return `${await getBaseUrl()}${referralPath(slug, options)}`;
}

export function affiliateAreaPath(accessToken: string) {
  return `/rede/${accessToken}`;
}

export function referrerAreaPath(accessToken: string) {
  return `/indicador/${accessToken}`;
}
