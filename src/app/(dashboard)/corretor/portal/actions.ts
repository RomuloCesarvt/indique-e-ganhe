"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { onlyDigits } from "@/lib/format";
import { fail, isValidPhone, succeed, type ActionResult } from "@/lib/validation";

/**
 * O corretor atualiza os próprios dados profissionais: CRECI, WhatsApp e a
 * chave PIX em que recebe. A ação confere quem está logado a cada envio — o
 * `id` nunca vem do formulário.
 */
export async function updateBrokerProfile(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireBroker();

  const creci = String(formData.get("creci") ?? "").trim().toUpperCase().slice(0, 40);
  const phone = onlyDigits(String(formData.get("phone") ?? ""));
  const pixKey = String(formData.get("pixKey") ?? "").trim().slice(0, 140);

  // Aceita "123456-F/SP", "CRECI 123456", "SP-123456"…: letras, números e - / . espaço.
  if (creci && !/^[A-Z0-9 .\-/]{3,40}$/.test(creci)) {
    return fail("CRECI inválido.", { creci: "Use só letras, números, ponto, hífen e barra." });
  }
  if (phone && !isValidPhone(phone)) {
    return fail("Telefone inválido.", { phone: "Use DDD + número." });
  }
  if (pixKey && pixKey.length < 5) {
    return fail("Chave PIX muito curta.", { pixKey: "Confira a chave." });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { creci: creci || null, phone: phone || null, pixKey: pixKey || null },
  });

  revalidatePath("/corretor/portal");
  revalidatePath("/admin/brokers");
  return succeed("Dados salvos.");
}
