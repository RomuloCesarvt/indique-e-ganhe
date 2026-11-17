import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Primeira barreira de acesso (no Next 16 o antigo `middleware` chama-se `proxy`).
 *
 * Aqui só olhamos se existe cookie de sessão — é barato e roda na borda. Quem
 * decide *papel* e *aprovação* é o servidor, nos layouts de `/admin` e
 * `/corretor` (ver `src/lib/auth.ts`); o proxy não tem acesso ao banco.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get("session")?.value);
  const { pathname } = request.nextUrl;

  const isProtected =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/corretor") ||
    pathname.startsWith("/aguardando-aprovacao");

  if (isProtected && !hasSession) {
    const login = new URL("/login", request.url);
    // Guarda o destino para voltar a ele depois de entrar.
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  // Já autenticado? `/entrar` decide o painel certo conforme o papel.
  // Exceção: `?semconta` vem de `/entrar` quando há sessão mas não há usuário no
  // banco. Sem essa saída, /login e /entrar se redirecionariam para sempre.
  if (pathname === "/login" && hasSession && !request.nextUrl.searchParams.has("semconta")) {
    return NextResponse.redirect(new URL("/entrar", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/corretor/:path*",
    "/aguardando-aprovacao",
    "/login",
  ],
};
