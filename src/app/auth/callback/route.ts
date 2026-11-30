import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { ensureAccount } from "@/lib/accounts";
import { safeRedirectPath } from "@/lib/redirect";
import { isSupabaseAuthEnabled } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Volta do Supabase: link de confirmação de e-mail, de troca de senha ou login
 * pela Microsoft. Abre a sessão, garante o cadastro no sistema e redireciona.
 */
export async function GET(request: NextRequest) {
  if (!isSupabaseAuthEnabled()) return new NextResponse("Não encontrado.", { status: 404 });

  const params = request.nextUrl.searchParams;
  const next = safeRedirectPath(params.get("next"));
  const supabase = await createSupabaseServer();

  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("link sem código") };

  if (error) {
    console.error("[login] link recusado:", error.message);
    return NextResponse.redirect(new URL("/login?link=expirado", request.url));
  }

  const { data } = await supabase.auth.getUser();
  if (data.user) {
    try {
      await ensureAccount(data.user);
    } catch (failure) {
      console.error("[login] falha ao preparar o cadastro:", failure);
    }
  }

  return NextResponse.redirect(new URL(next, request.url));
}
