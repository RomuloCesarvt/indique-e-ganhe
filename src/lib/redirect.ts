/**
 * Destino seguro depois do login.
 *
 * `?next=` vem da URL, ou seja, de quem quiser montar um link. Aceitar tudo o
 * que começa com "/" deixa passar `//outro-site` e `/\outro-site` (o navegador
 * trata os dois como "outro host") e a pessoa seria levada para fora do site
 * logo depois de digitar a senha. Só passa um caminho do próprio site.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = "/entrar") {
  if (!next) return fallback;

  // Precisa ser caminho absoluto do site, e não "//host".
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;

  // Barra invertida vira barra no navegador; tabulação e quebra de linha são
  // removidas antes de interpretar o endereço (`/\t/host` vira `//host`).
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return fallback;

  // Confere de verdade: resolvido contra um host fixo, tem de continuar nele.
  try {
    const base = "http://site.local";
    if (new URL(next, base).origin !== base) return fallback;
  } catch {
    return fallback;
  }

  return next;
}
