"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { PRODUCT_STAGE } from "@/lib/domain";
import { fail, succeed, type ActionResult } from "@/lib/validation";

const PATH = "/admin/products";

/**
 * Lê os campos de vitrine do formulário. Compartilhado entre criar e editar.
 * Os diferenciais chegam um por linha e são gravados como "a|b|c".
 */
function readShowcase(formData: FormData) {
  const stage = String(formData.get("stage") ?? "LANCAMENTO");
  const lotSize = Number(formData.get("lotSizeM2"));
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  const highlights = String(formData.get("highlights") ?? "")
    .split(/\r?\n|\|/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("|");

  return {
    stage: stage in PRODUCT_STAGE ? stage : "LANCAMENTO",
    lotSizeM2: Number.isFinite(lotSize) && lotSize > 0 ? Math.round(lotSize) : null,
    tagline: String(formData.get("tagline") ?? "").trim().replace(/\.$/, "") || null,
    // Só aceitamos imagens da pasta pública de empreendimentos.
    coverImage: coverImage.startsWith("/empreendimentos/") ? coverImage : null,
    highlights: highlights || null,
  };
}

/** Empreendimento = o loteamento em si. Sempre pertence a uma praça. */
export async function createProduct(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const plazaId = String(formData.get("plazaId") ?? "");

  if (name.length < 2) {
    return fail("Informe o nome do empreendimento.", { name: "Nome muito curto." });
  }
  if (!plazaId) {
    return fail("Escolha a praça do empreendimento.", { plazaId: "Selecione uma praça." });
  }

  const duplicate = await prisma.product.findFirst({ where: { name, plazaId } });
  if (duplicate) return fail(`Já existe "${name}" nesta praça.`);

  await prisma.product.create({ data: { name, plazaId, ...readShowcase(formData) } });
  revalidatePath(PATH);
  revalidatePath("/");
  return succeed(`"${name}" cadastrado.`);
}

/** Atualiza a vitrine (fase, metragem, frase, foto e diferenciais). */
export async function updateProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.product.update({ where: { id }, data: readShowcase(formData) });
  revalidatePath(PATH);
  revalidatePath("/");
}

/** Apagar o empreendimento apaga em cascata as campanhas ligadas a ele. */
export async function deleteProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Nunca apaga quem já tem indicações: a exclusão em cascata levaria junto o
  // histórico de vendas e pagamentos. A tela também esconde o botão.
  const leads = await prisma.lead.count({ where: { campaign: { productId: id } } });
  if (leads > 0) return;

  await prisma.product.delete({ where: { id } });
  revalidatePath(PATH);
  revalidatePath("/");
}
