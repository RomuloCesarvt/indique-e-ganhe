"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { endOfDay } from "@/lib/domain";
import { onlyDigits } from "@/lib/format";
import { fireLeadEvent } from "@/lib/automation";
import { referrerAreaPath } from "@/lib/links";
import { newAccessToken, uniqueCode } from "@/lib/tokens";
import {
  cleanText,
  fail,
  isValidCPF,
  isValidEmail,
  isValidPhone,
  succeed,
  type ActionResult,
} from "@/lib/validation";

/** Resultado da indicação: em caso de indicador, devolve o link da área dele. */
export type LeadActionResult =
  | ActionResult
  | { ok: true; message?: string; trackingPath: string };

/**
 * Recebe uma indicação da página pública.
 *
 * É a única ação do sistema aberta a qualquer visitante, então tudo é
 * reconferido aqui: a campanha existe? está vigente? o link é de alguém real?
 *
 * Quem recebe o benefício, por ordem:
 *  1. o afiliado do link (`aff`) — cliente promotor ou afiliado;
 *  2. o indicador avulso do código (`ind`);
 *  3. o corretor aprovado do link (`ref`);
 *  4. o próprio visitante, que informa nome e WhatsApp — vira indicador avulso
 *     e ganha uma área para acompanhar.
 */
export async function submitLead(
  _prev: LeadActionResult | null,
  formData: FormData,
): Promise<LeadActionResult> {
  const name = cleanText(formData.get("name"), 140);
  const phone = onlyDigits(String(formData.get("phone") ?? ""));
  const cpf = onlyDigits(String(formData.get("cpf") ?? ""));
  const referrerName = cleanText(formData.get("referrerName"), 140);
  const referrerPhone = onlyDigits(String(formData.get("referrerPhone") ?? ""));
  const email = cleanText(formData.get("email"), 160).toLowerCase();
  const referrerEmail = cleanText(formData.get("referrerEmail"), 160).toLowerCase();
  // Identificadores só servem de chave de busca: um teto evita consultas com texto gigante.
  const campaignId = cleanText(formData.get("campaignId"), 64);
  const brokerRef = cleanText(formData.get("ref"), 128);
  const affiliateRef = cleanText(formData.get("aff"), 64);
  const indicatorCode = cleanText(formData.get("ind"), 32).toUpperCase();

  if (name.length < 3) {
    return fail("Informe o nome de quem você está indicando.", {
      name: "Nome muito curto.",
    });
  }
  if (!isValidPhone(phone)) {
    return fail("WhatsApp inválido.", {
      phone: "Use DDD + número, ex: (14) 99999-9999.",
    });
  }
  if (cpf && !isValidCPF(cpf)) {
    return fail("CPF inválido.", {
      cpf: "Confira os números, ou deixe em branco. É opcional.",
    });
  }

  if (!isValidEmail(email)) {
    return fail("Informe um e-mail válido da pessoa indicada.", {
      email: "Ex.: nome@email.com.",
    });
  }
  // O e-mail de quem indica é conferido adiante, quando sabemos se ele precisa se identificar.
  if (referrerEmail && !isValidEmail(referrerEmail)) {
    return fail("Seu e-mail é inválido.", {
      referrerEmail: "Ex.: nome@email.com.",
    });
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { id: true, startDate: true, endDate: true, rewardAmountBrl: true },
  });
  if (!campaign) return fail("Campanha não encontrada.");

  const now = new Date();
  if (now < campaign.startDate) {
    return fail("Esta campanha ainda não começou.");
  }
  if (now > endOfDay(campaign.endDate)) {
    return fail("Esta campanha já foi encerrada e não aceita novas indicações.");
  }

  const affiliate = affiliateRef
    ? await prisma.affiliate.findUnique({
        where: { id: affiliateRef },
        select: { id: true, userId: true },
      })
    : null;

  let referrer =
    !affiliate && indicatorCode
      ? await prisma.referrer.findUnique({ where: { code: indicatorCode } })
      : null;

  let brokerId: string | null = null;
  if (!affiliate && !referrer && brokerRef) {
    const broker = await prisma.user.findUnique({
      where: { id: brokerRef },
      select: { id: true, approved: true },
    });
    if (broker?.approved) brokerId = broker.id;
  }

  // Sem nenhum dono no link, quem está indicando precisa se identificar.
  const needsNewReferrer = !affiliate && !referrer && !brokerId;

  if (needsNewReferrer) {
    if (referrerName.length < 3) {
      return fail("Informe seu nome, para sabermos a quem pagar o benefício.", {
        referrerName: "Nome muito curto.",
      });
    }
    if (!isValidPhone(referrerPhone)) {
      return fail("Informe seu WhatsApp, para combinarmos o PIX.", {
        referrerPhone: "Use DDD + número.",
      });
    }
    if (!isValidEmail(referrerEmail)) {
      return fail("Informe o seu e-mail.", {
        referrerEmail: "Ex.: nome@email.com.",
      });
    }
  }

  const selfPhone = referrer?.phone ?? (needsNewReferrer ? referrerPhone : null);
  if (selfPhone && selfPhone === phone) {
    return fail("Você não pode indicar a si mesmo.", {
      phone: "Informe o WhatsApp da pessoa indicada.",
    });
  }

  // Duplicidade dentro da mesma campanha. Só comparamos CPF quando ele veio
  // preenchido — um CPF vazio faria a consulta casar com qualquer lead.
  const duplicate = await prisma.lead.findFirst({
    where: {
      campaignId: campaign.id,
      OR: [{ phone }, ...(cpf ? [{ cpf }] : [])],
    },
    select: { id: true },
  });
  if (duplicate) {
    return fail(
      "Esta pessoa já foi indicada nesta campanha. Cada indicado conta uma vez só.",
    );
  }

  if (needsNewReferrer) {
    const existing = await prisma.referrer.findUnique({ where: { phone: referrerPhone } });
    // Quem já existe não é renomeado por um formulário público; o e-mail só
    // é preenchido se ainda estiver vazio.
    referrer = existing
      ? !existing.email && referrerEmail
        ? await prisma.referrer.update({ where: { id: existing.id }, data: { email: referrerEmail } })
        : existing
      : await prisma.referrer.create({
          data: {
            name: referrerName,
            phone: referrerPhone,
            email: referrerEmail || null,
            code: await uniqueCode("IN", async (candidate) =>
              Boolean(
                await prisma.referrer.findUnique({ where: { code: candidate }, select: { id: true } }),
              ),
            ),
            accessToken: newAccessToken(),
          },
        });
  }

  const createdLead = await prisma.lead.create({
    data: {
      campaignId: campaign.id,
      name,
      phone,
      cpf: cpf || null,
      email: email || null,
      brokerId: affiliate?.userId ?? brokerId,
      affiliateId: affiliate?.id ?? null,
      referrerId: referrer?.id ?? null,
      status: "NEW",
      rewardAmountBrl: campaign.rewardAmountBrl,
    },
  });

  await fireLeadEvent(createdLead.id, "LEAD_CREATED");

  revalidatePath("/admin/leads");

  const firstName = name.split(" ")[0];
  if (referrer) {
    return {
      ok: true,
      message: `A Moura Leite vai falar com ${firstName} em breve. Quando a venda for validada, você recebe o benefício no PIX.`,
      trackingPath: referrerAreaPath(referrer.accessToken),
    };
  }
  return succeed(`A Moura Leite vai falar com ${firstName} em breve.`);
}
