"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { fail, succeed, type ActionResult } from "@/lib/validation";

const PATH = "/admin/campaigns";

/**
 * Cria uma campanha-mãe.
 *
 * A campanha é a unidade que o corretor divulga: ela amarra um produto
 * (loteamento), o valor do benefício e o período de vigência. O `slug` vira a
 * URL pública (`/indique/<slug>`) — se não for informado, geramos a partir do
 * título.
 */
export async function createCampaign(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const productId = String(formData.get("productId") ?? "");
  const reward = Number(formData.get("rewardAmountBrl"));
  const buyerDiscount = Number(formData.get("buyerDiscountBrl") || 0);
  const startRaw = String(formData.get("startDate") ?? "");
  const endRaw = String(formData.get("endDate") ?? "");
  const lpVersion = String(formData.get("lpVersion") ?? "v1");

  if (title.length < 3) {
    return fail("Dê um título à campanha.", { title: "Título muito curto." });
  }
  if (!productId) {
    return fail("Escolha o produto da campanha.", {
      productId: "Selecione um loteamento.",
    });
  }
  if (!Number.isFinite(reward) || reward <= 0) {
    return fail("Informe o valor do benefício.", {
      rewardAmountBrl: "Precisa ser maior que zero.",
    });
  }

  if (!Number.isFinite(buyerDiscount) || buyerDiscount < 0) {
    return fail("O desconto do indicado não pode ser negativo.", {
      buyerDiscountBrl: "Use 0 para campanhas sem desconto.",
    });
  }

  const startDate = new Date(`${startRaw}T00:00:00`);
  const endDate = new Date(`${endRaw}T00:00:00`);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return fail("Informe as datas de início e término.");
  }
  if (endDate < startDate) {
    return fail("O término não pode ser antes do início.", {
      endDate: "Data de término inválida.",
    });
  }

  const slug = slugify(rawSlug || title);
  if (!slug) {
    return fail("Não foi possível gerar o endereço da campanha.", {
      slug: "Use letras e números.",
    });
  }

  const taken = await prisma.campaign.findUnique({ where: { slug } });
  if (taken) {
    return fail(`O endereço /indique/${slug} já está em uso.`, {
      slug: "Escolha outro endereço.",
    });
  }

  await prisma.campaign.create({
    data: {
      title,
      slug,
      productId,
      rewardAmountBrl: reward,
      buyerDiscountBrl: buyerDiscount,
      startDate,
      endDate,
      lpVersion,
    },
  });

  revalidatePath(PATH);
  return succeed(`Campanha criada. O link público é /indique/${slug}.`);
}

/**
 * Exclui a campanha. O banco apaga em cascata os leads e afiliados ligados a
 * ela — por isso a tela pede confirmação mostrando quantos leads serão perdidos.
 */
export async function deleteCampaign(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.campaign.delete({ where: { id } });
  revalidatePath(PATH);
}
