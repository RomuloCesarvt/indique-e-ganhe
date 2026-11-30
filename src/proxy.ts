import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseAuthEnabled, supabaseConfig } from "@/lib/supabase/config";

/**
 * Primeira barreira de acesso (no Next 16 o antigo `middleware` chama-se `proxy`).
 *
 * Aqui só olhamos se existe cookie de sessão — é barato e roda na borda. Quem
 * decide *papel* e *aprovação* é o servidor, nos layouts de `/admin` e
 * `/corretor` (ver `src/lib/auth.ts`); o proxy não tem acesso ao banco.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });
  let hasSession = Boolean(request.cookies.get("session")?.value);

  // Supabase: renova a sessão aqui, porque Server Components não gravam cookies.
  if (isSupabaseAuthEnabled()) {
    const { url, key } = supabaseConfig();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    hasSession = hasSession || Boolean(data?.claims);
  }

  /** Redireciona sem perder os cookies renovados. */
  const redirectTo = (target: URL) => {
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  const isProtected =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/corretor") ||
    pathname.startsWith("/aguardando-aprovacao");

  if (isProtected && !hasSession) {
    const login = new URL("/login", request.url);
    // Guarda o destino para voltar a ele depois de entrar.
    login.searchParams.set("next", pathname);
    return redirectTo(login);
  }

  // Já autenticado? `/entrar` decide o painel certo conforme o papel.
  // Exceção: `?semconta` vem de `/entrar` quando há sessão mas não há usuário no
  // banco. Sem essa saída, /login e /entrar se redirecionariam para sempre.
  if (pathname === "/login" && hasSession && !request.nextUrl.searchParams.has("semconta")) {
    return redirectTo(new URL("/entrar", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/corretor/:path*",
    "/aguardando-aprovacao",
    "/login",
    "/entrar",
    "/redefinir-senha",
  ],
};
