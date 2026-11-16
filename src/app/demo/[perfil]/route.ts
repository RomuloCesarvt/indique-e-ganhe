import { NextResponse } from "next/server";
import { isDemoLoginEnabled, type DemoSessionKey } from "@/lib/session";

/**
 * Atalho de demonstração para trocar de perfil com um clique:
 *
 *   /demo/admin     → entra como administrador e abre /admin
 *   /demo/corretor  → entra como corretor e abre /corretor
 *
 * Funciona mesmo já estando logado (substitui a sessão atual), o que o botão
 * da tela de login não faz — ela devolve quem já tem sessão ao próprio painel.
 * Só existe em desenvolvimento; em produção responde 404.
 */
const PROFILES: Record<string, { session: DemoSessionKey; home: string }> = {
  admin: { session: "mock_admin_session", home: "/admin" },
  corretor: { session: "mock_broker_session", home: "/corretor" },
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ perfil: string }> },
) {
  const { perfil } = await params;
  const profile = PROFILES[perfil];

  if (!isDemoLoginEnabled() || !profile) {
    return new Response("Não encontrado.", { status: 404 });
  }

  const response = NextResponse.redirect(new URL(profile.home, request.url));
  response.cookies.set("session", profile.session, {
    maxAge: 60 * 60 * 24,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return response;
}
