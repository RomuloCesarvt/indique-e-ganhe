"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { onlyDigits } from "@/lib/format";
import { affiliateAreaPath, referrerAreaPath } from "@/lib/links";
import { fail, succeed, type ActionResult } from "@/lib/validation";

/**
 * Chave PIX informada pela própria pessoa, no painel de quem indica.
 *
 * Não há login: quem tem o link secreto (`accessToken`) é quem pode alterar.
 * Por isso a ação confere o token no banco a cada envio — uma Server Action é
 * um endpoint HTTP e não pode confiar no que a tela mostrou.
 */
export async function savePixKey(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const area = String(formData.get("area") ?? "");
  const token = String(formData.get("token") ?? "").trim();
  const pixKey = String(formData.get("pixKey") ?? "").trim().slice(0, 140);

  if (!token || (area !== "rede" && area !== "indicador")) {
    return fail("Não foi possível confirmar o seu acesso. Abra o link da sua área novamente.");
  }
  if (pixKey.length < 5) {
    return fail("Informe uma chave PIX válida: CPF, e-mail, telefone ou chave aleatória.", {
      pixKey: "Chave muito curta.",
    });
  }

  if (area === "rede") {
    const updated = await prisma.affiliate.updateMany({ where: { accessToken: token }, data: { pixKey } });
    if (updated.count === 0) return fail("Área não encontrada.");
  } else {
    const updated = await prisma.referrer.updateMany({ where: { accessToken: token }, data: { pixKey } });
    if (updated.count === 0) return fail("Área não encontrada.");
  }

  revalidatePath(`/${area}/${token}`, "layout");
  return succeed("Chave PIX salva. Você recebe nela assim que a venda for validada.");
}

/**
 * Entrada da "Área do indicador" pela página inicial: quem indica informa o
 * WhatsApp e o código de indicador e é levado à própria área.
 *
 * Os dois dados precisam bater com a MESMA pessoa. A resposta de erro é sempre a
 * mesma, para não revelar se o WhatsApp ou o código existe. O endereço secreto
 * (`accessToken`) continua sendo a chave forte; este caminho é a conveniência
 * de quem perdeu o link.
 */
export async function accessIndicatorArea(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const phone = onlyDigits(String(formData.get("phone") ?? ""));
  const code = String(formData.get("code") ?? "").trim().toUpperCase().replace(/\s+/g, "");

  if (phone.length < 10 || code.length < 4) {
    return fail("Informe o WhatsApp e o código de indicador.", {
      phone: phone.length < 10 ? "Use DDD + número." : "",
      code: code.length < 4 ? "Ex.: IN-4MZ8Q." : "",
    });
  }

  const [affiliate, referrer] = await Promise.all([
    prisma.affiliate.findFirst({ where: { code, phone }, select: { accessToken: true } }),
    prisma.referrer.findFirst({ where: { code, phone }, select: { accessToken: true } }),
  ]);

  if (affiliate) redirect(affiliateAreaPath(affiliate.accessToken));
  if (referrer) redirect(referrerAreaPath(referrer.accessToken));

  return fail("Não encontramos uma área com esse WhatsApp e esse código. Confira os dados ou peça o link ao seu contato na Moura Leite.");
}
