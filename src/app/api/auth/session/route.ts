import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isDemoLoginEnabled, isDemoSession } from "@/lib/session";
import { isSupabaseAuthEnabled } from "@/lib/supabase/config";

const DAY = 60 * 60 * 24;

/**
 * Troca um token do Firebase por um cookie de sessão HTTP-only.
 *
 * Em desenvolvimento também aceita as chaves de demonstração
 * (`mock_admin_session` / `mock_broker_session`) para permitir navegar pelo
 * sistema sem credenciais do Firebase.
 */
export async function POST(request: Request) {
  try {
    const { idToken } = await request.json();

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json({ error: "Token ausente." }, { status: 400 });
    }

    const cookieStore = await cookies();

    if (isDemoSession(idToken)) {
      if (!isDemoLoginEnabled()) {
        return NextResponse.json(
          { error: "Acesso de demonstração indisponível em produção." },
          { status: 403 },
        );
      }
      cookieStore.set("session", idToken, {
        maxAge: DAY,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      });
      return NextResponse.json({ status: "success", demo: true });
    }

    const { adminAuth } = await import("@/lib/firebase/admin");
    const expiresIn = DAY * 5 * 1000;
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn,
    });

    cookieStore.set("session", sessionCookie, {
      maxAge: expiresIn / 1000,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("Falha ao criar sessão", error);
    return NextResponse.json(
      { error: "Não foi possível iniciar a sessão." },
      { status: 500 },
    );
  }
}

/** Logout: apaga o cookie e revoga os tokens no Firebase quando aplicável. */
export async function DELETE() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;

  if (isSupabaseAuthEnabled()) {
    const { createSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
  }

  if (sessionCookie) {
    cookieStore.delete("session");

    if (!isDemoSession(sessionCookie) && !isSupabaseAuthEnabled()) {
      try {
        const { adminAuth } = await import("@/lib/firebase/admin");
        const claims = await adminAuth.verifySessionCookie(sessionCookie);
        await adminAuth.revokeRefreshTokens(claims.sub);
      } catch {
        // Cookie já inválido — apagá-lo basta.
      }
    }
  }

  return NextResponse.json({ status: "success" });
}
