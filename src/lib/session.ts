import { cookies } from "next/headers";
import { isSupabaseAuthEnabled } from "./supabase/config";

/**
 * Sessões de demonstração.
 *
 * O projeto pode rodar sem credenciais do Firebase: o cookie recebe um destes
 * valores fixos e o `getSession` devolve um usuário conhecido. Isso existe para
 * conseguir navegar pelo sistema em desenvolvimento e é bloqueado em produção
 * (ver `isDemoLoginEnabled`).
 */
export const DEMO_SESSIONS = {
  mock_admin_session: {
    uid: "demo-admin",
    email: "admin@mouraleite.com.br",
    name: "Administração Moura Leite",
  },
  mock_broker_session: {
    uid: "demo-corretor",
    email: "corretor@mouraleite.com.br",
    name: "Corretor Demonstração",
  },
} as const;

export type DemoSessionKey = keyof typeof DEMO_SESSIONS;

export function isDemoSession(value: string): value is DemoSessionKey {
  return value in DEMO_SESSIONS;
}

/**
 * O acesso de demonstração some assim que a aplicação vai para produção —
 * a menos que `DEMO_MODE=true` num deploy de PRÉ-VISUALIZAÇÃO da Vercel.
 *
 * O atalho dá acesso de ADMIN a quem enviar o cookie fixo, então a regra falha
 * fechada: só liga quando `VERCEL_ENV` diz explicitamente "preview". Se a
 * variável não existir (outro provedor, servidor próprio, Docker) ou for
 * "production", fica desligado, mesmo com `DEMO_MODE=true`.
 */
export function isDemoLoginEnabled() {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.DEMO_MODE === "true" && process.env.VERCEL_ENV === "preview";
}

export type Session = {
  uid: string;
  email: string;
  name?: string;
};

/**
 * Lê o cookie `session` e devolve quem está autenticado — ou `null`.
 * Repare que a sessão diz apenas *quem* é; o papel (ADMIN/BROKER) vem do banco,
 * em `getCurrentUser`, para que ninguém vire admin forjando um token.
 */
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;

  if (sessionCookie && isDemoSession(sessionCookie)) {
    return isDemoLoginEnabled() ? { ...DEMO_SESSIONS[sessionCookie] } : null;
  }

  // Com o Supabase ligado, a sessão vem dos cookies dele (o Firebase é ignorado).
  if (isSupabaseAuthEnabled()) {
    const { createSupabaseServer } = await import("./supabase/server");
    const supabase = await createSupabaseServer();
    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) return null;
    return {
      uid: claims.sub,
      email: claims.email ?? "",
      name: claims.user_metadata?.name ?? claims.user_metadata?.full_name,
    };
  }

  if (!sessionCookie) return null;

  try {
    const { adminAuth } = await import("./firebase/admin");
    const claims = await adminAuth.verifySessionCookie(sessionCookie, true);
    return {
      uid: claims.uid,
      email: claims.email ?? "",
      name: claims.name,
    };
  } catch (error) {
    // Cookie vencido é normal; falha ao iniciar o Firebase Admin não é: registra para diagnóstico.
    const code = (error as { code?: string }).code ?? "";
    if (code !== "auth/session-cookie-expired" && code !== "auth/argument-error") {
      console.error("[sessão] falha ao verificar o cookie:", code || (error instanceof Error ? error.message : error));
    }
    return null;
  }
}
