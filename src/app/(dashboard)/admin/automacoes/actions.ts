"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCES, CHANNELS, processDue, seedDefaultCadences, TRIGGERS } from "@/lib/automation";

/**
 * Ações da tela de automações. Todas conferem o administrador: uma Server
 * Action é um endpoint HTTP, não basta a página estar protegida.
 */

const text = (formData: FormData, key: string, max = 1000) =>
  String(formData.get(key) ?? "").trim().slice(0, max);

function refresh() {
  revalidatePath("/admin/automacoes");
}

export async function createDefaultCadences() {
  await requireAdmin();
  await seedDefaultCadences();
  refresh();
}

export async function createCadence(formData: FormData) {
  await requireAdmin();
  const name = text(formData, "name", 120);
  const channel = text(formData, "channel");
  const audience = text(formData, "audience");
  const trigger = text(formData, "trigger");
  const campaignId = text(formData, "campaignId");

  if (name.length < 3 || !(channel in CHANNELS) || !(audience in AUDIENCES) || !(trigger in TRIGGERS)) return;

  await prisma.cadence.create({
    data: { name, channel, audience, trigger, campaignId: campaignId || null },
  });
  refresh();
}

export async function toggleCadence(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const cadence = await prisma.cadence.findUnique({ where: { id }, select: { active: true } });
  if (!cadence) return;
  await prisma.cadence.update({ where: { id }, data: { active: !cadence.active } });
  refresh();
}

export async function deleteCadence(formData: FormData) {
  await requireAdmin();
  await prisma.cadence.deleteMany({ where: { id: text(formData, "id") } });
  refresh();
}

export async function addStep(formData: FormData) {
  await requireAdmin();
  const cadenceId = text(formData, "cadenceId");
  const body = text(formData, "body", 2000);
  const subject = text(formData, "subject", 200);
  const waTemplate = text(formData, "waTemplate", 120);
  const amount = Math.max(0, Math.floor(Number(text(formData, "delay")) || 0));
  const unit = text(formData, "unit");
  const delayMinutes = amount * (unit === "dias" ? 1440 : unit === "horas" ? 60 : 1);

  if (body.length < 3) return;
  const cadence = await prisma.cadence.findUnique({ where: { id: cadenceId }, select: { id: true } });
  if (!cadence) return;

  const last = await prisma.cadenceStep.findFirst({
    where: { cadenceId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  await prisma.cadenceStep.create({
    data: {
      cadenceId,
      position: (last?.position ?? -1) + 1,
      delayMinutes,
      body,
      subject: subject || null,
      waTemplate: waTemplate || null,
    },
  });
  refresh();
}

export async function deleteStep(formData: FormData) {
  await requireAdmin();
  await prisma.cadenceStep.deleteMany({ where: { id: text(formData, "id") } });
  refresh();
}

/** Envia agora o que já venceu na fila (o mesmo que o cron faz). */
export async function processQueueNow() {
  await requireAdmin();
  await processDue(50);
  refresh();
}
