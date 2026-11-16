"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { fireLeadEvent } from "@/lib/automation";
import { endOfDay } from "@/lib/domain";
import { onlyDigits } from "@/lib/format";
import { AFFILIATE_TYPE, affiliateType, partnerSegment } from "@/lib/network";
import { newAccessToken, uniqueCode } from "@/lib/tokens";
import {
  fail,
  isValidEmail,
  isValidPhone,
  succeed,
  type ActionResult,
} from "@/lib/validation";

/**
 * Ações da rede do corretor: clientes promotores, afiliados e indicações
 * registradas por ele. Cada ação confere o corretor logado — uma Server Action
 * é um endpoint HTTP, não basta a página estar protegida.
 */

function revalidateNetwork() {
  revalidatePath("/corretor/clientes-promotores");
  revalidatePath("/corretor/afiliados");
  revalidatePath("/corretor/como-indicar");
}

const text = (formData: FormData, key: string, max = 140) =>
  String(formData.get(key) ?? "").trim().slice(0, max);

/** Cadastra um cliente promotor ou um afiliado (o tipo vem de um campo oculto). */
export async function createAffiliate(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireBroker();

  const type = affiliateType(text(formData, "type"));
  const name = text(formData, "name");
  const phone = onlyDigits(text(formData, "phone"));
  const email = text(formData, "email").toLowerCase();
  const pixKey = text(formData, "pixKey");
  const handle = text(formData, "handle");
  const purchasedProductId = text(formData, "purchasedProductId");

  if (name.length < 2) return fail("Informe o nome.", { name: "Nome muito curto." });
  if (!isValidPhone(phone)) {
    return fail("Informe um WhatsApp válido: é por ele que o acesso é enviado.", {
      phone: "Use DDD + número.",
    });
  }
  if (email && !isValidEmail(email)) {
    return fail("E-mail inválido.", { email: "Confira o endereço." });
  }

  if (purchasedProductId) {
    const product = await prisma.product.findUnique({
      where: { id: purchasedProductId },
      select: { id: true },
    });
    if (!product) return fail("Empreendimento não encontrado.");
  }

  const duplicate = await prisma.affiliate.findFirst({
    where: { userId: user.id, type, phone },
    select: { name: true },
  });
  if (duplicate) {
    return fail(`Este WhatsApp já está na sua rede, como ${duplicate.name}.`);
  }

  const code = await uniqueCode(AFFILIATE_TYPE[type].codePrefix, async (candidate) =>
    Boolean(await prisma.affiliate.findUnique({ where: { code: candidate }, select: { id: true } })),
  );

  await prisma.affiliate.create({
    data: {
      userId: user.id,
      type,
      name,
      phone,
      email: email || null,
      pixKey: pixKey || null,
      segment: type === "PARCEIRO" ? partnerSegment(text(formData, "segment")) : null,
      handle: type === "PARCEIRO" ? handle || null : null,
      purchasedProductId: type === "CLIENTE" ? purchasedProductId || null : null,
      code,
      accessToken: newAccessToken(),
    },
  });

  revalidateNetwork();
  return succeed(
    `${name.split(" ")[0]} entrou para a sua rede com o código ${code}. Use "Enviar acesso" para mandar a área pelo WhatsApp.`,
  );
}

/** Remove um afiliado. As indicações feitas por ele continuam registradas. */
export async function deleteAffiliate(formData: FormData) {
  const user = await requireBroker();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // O dono na cláusula garante que ninguém apague afiliado de outro corretor.
  await prisma.affiliate.deleteMany({ where: { id, userId: user.id } });
  revalidateNetwork();
}

/**
 * Registra uma indicação que chegou por conversa: o cliente indicador contou
 * de alguém interessado e o corretor lança os dois de uma vez (fluxo 1 da
 * especificação). O indicador ganha uma área para acompanhar e receber.
 */
export async function registerClientIndication(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireBroker();

  const campaignId = text(formData, "campaignId");
  const referrerName = text(formData, "referrerName");
  const referrerPhone = onlyDigits(text(formData, "referrerPhone"));
  const referrerPix = text(formData, "referrerPix");
  const leadName = text(formData, "leadName");
  const leadPhone = onlyDigits(text(formData, "leadPhone"));

  if (referrerName.length < 3) {
    return fail("Informe o nome de quem indicou.", { referrerName: "Nome muito curto." });
  }
  if (!isValidPhone(referrerPhone)) {
    return fail("WhatsApp de quem indicou inválido.", { referrerPhone: "Use DDD + número." });
  }
  if (leadName.length < 3) {
    return fail("Informe o nome da pessoa indicada.", { leadName: "Nome muito curto." });
  }
  if (!isValidPhone(leadPhone)) {
    return fail("WhatsApp da pessoa indicada inválido.", { leadPhone: "Use DDD + número." });
  }
  if (referrerPhone === leadPhone) {
    return fail("Quem indica e quem é indicado precisam ser pessoas diferentes.");
  }

  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, product: { plazaId: { in: user.plazaIds } } },
    select: { id: true, startDate: true, endDate: true, rewardAmountBrl: true },
  });
  if (!campaign) return fail("Escolha uma campanha das suas praças.");

  const now = new Date();
  if (now < campaign.startDate || now > endOfDay(campaign.endDate)) {
    return fail("Esta campanha não está vigente.");
  }

  const duplicate = await prisma.lead.findFirst({
    where: { campaignId: campaign.id, phone: leadPhone },
    select: { id: true },
  });
  if (duplicate) {
    return fail("Esta pessoa já foi indicada nesta campanha. Cada indicado conta uma vez só.");
  }

  const existing = await prisma.referrer.findUnique({ where: { phone: referrerPhone } });
  // Quem já existe não é alterado por terceiros: nome e PIX só mudam pela
  // própria área do indicador. O PIX só é preenchido se ainda estiver vazio.
  const referrer = existing
    ? !existing.pixKey && referrerPix
      ? await prisma.referrer.update({ where: { id: existing.id }, data: { pixKey: referrerPix } })
      : existing
    : await prisma.referrer.create({
        data: {
          name: referrerName,
          phone: referrerPhone,
          pixKey: referrerPix || null,
          code: await uniqueCode("IN", async (candidate) =>
            Boolean(await prisma.referrer.findUnique({ where: { code: candidate }, select: { id: true } })),
          ),
          accessToken: newAccessToken(),
        },
      });

  const createdLead = await prisma.lead.create({
    data: {
      campaignId: campaign.id,
      name: leadName,
      phone: leadPhone,
      brokerId: user.id,
      referrerId: referrer.id,
      status: "NEW",
      rewardAmountBrl: campaign.rewardAmountBrl,
    },
  });

  await fireLeadEvent(createdLead.id, "LEAD_CREATED");

  revalidatePath("/corretor/clientes-promotores");
  revalidatePath("/admin/leads");
  return succeed(
    `Indicação registrada. ${referrerName.split(" ")[0]} (${referrer.code}) recebe o benefício se a venda for validada. Envie a área de acompanhamento para ele na lista abaixo.`,
  );
}
