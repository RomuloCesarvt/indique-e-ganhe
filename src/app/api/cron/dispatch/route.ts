import { NextResponse } from "next/server";
import { processDue } from "@/lib/automation";

/**
 * Envia as mensagens das réguas que já venceram na fila.
 *
 * Chamado por um agendador (a cada 5 minutos) com o cabeçalho
 * `Authorization: Bearer <CRON_SECRET>`. Sem CRON_SECRET configurado, só
 * responde fora de produção — nunca fica aberto na internet.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? request.headers.get("authorization") === `Bearer ${secret}`
    : process.env.NODE_ENV !== "production";

  if (!authorized) return new NextResponse("Não autorizado.", { status: 401 });

  const result = await processDue(50);
  return NextResponse.json(result);
}
