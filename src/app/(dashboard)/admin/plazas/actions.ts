"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { fail, succeed, type ActionResult } from "@/lib/validation";

const PATH = "/admin/plazas";

/**
 * Praça = cidade onde a Moura Leite atua. É o primeiro nível da hierarquia:
 * praça → produto (loteamento) → campanha. Também é o que liga um corretor às
 * campanhas que ele pode divulgar.
 */
export async function createPlaza(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) {
    return fail("Informe o nome da cidade.", { name: "Nome muito curto." });
  }

  const existing = await prisma.plaza.findUnique({ where: { name } });
  if (existing) return fail(`A praça "${name}" já existe.`);

  await prisma.plaza.create({ data: { name } });
  revalidatePath(PATH);
  return succeed(`Praça "${name}" criada.`);
}

/** Apagar a praça apaga em cascata seus produtos e campanhas. */
export async function deletePlaza(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Nunca apaga praça com indicações: a cascata levaria o histórico junto.
  const leads = await prisma.lead.count({ where: { campaign: { product: { plazaId: id } } } });
  if (leads > 0) return;

  await prisma.plaza.delete({ where: { id } });
  revalidatePath(PATH);
}
