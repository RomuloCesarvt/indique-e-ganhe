"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { fireLeadEvent, type Trigger } from "@/lib/automation";
import { LEAD_STATUS, PAYMENT_STATUS } from "@/lib/domain";

const STATUS_TRIGGER: Record<string, Trigger> = {
  VALID: "LEAD_VALID",
  IN_SERVICE: "LEAD_IN_SERVICE",
  RESERVED: "LEAD_RESERVED",
  SOLD: "LEAD_SOLD",
  CANCELED: "LEAD_CANCELED",
};
const PAYMENT_TRIGGER: Record<string, Trigger> = {
  LIBERADO: "BENEFIT_RELEASED",
  PAGO: "BENEFIT_PAID",
};

/**
 * Registra quando o benefício foi liberado e quando foi pago, e por quem.
 * Voltar a um estado anterior apaga a marca, para o histórico não mentir.
 */
function paymentStamps(from: string, to: string, adminEmail: string) {
  if (from === to) return {};
  const now = new Date();
  return {
    releasedAt: to === "LIBERADO" || to === "PAGO" ? (from === "LIBERADO" || from === "PAGO" ? undefined : now) : null,
    paidAt: to === "PAGO" ? now : null,
    paidBy: to === "PAGO" ? adminEmail : null,
  };
}

/** Marca um benefício liberado como pago (usado pela fila de pagamentos). */
export async function markAsPaid(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const lead = await prisma.lead.findUnique({
    where: { id },
    select: { paymentStatus: true },
  });
  // Só paga o que foi liberado: nunca pula a etapa nem paga um cancelado.
  if (!lead || lead.paymentStatus !== "LIBERADO") return;

  await prisma.lead.update({
    where: { id },
    data: { paymentStatus: "PAGO", ...paymentStamps("LIBERADO", "PAGO", admin.email) },
  });
  await fireLeadEvent(id, "BENEFIT_PAID");

  revalidatePath("/admin/pagamentos");
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}

/**
 * Atualiza a situação de uma indicação.
 *
 * Regra de negócio embutida: marcar a venda como concluída libera o benefício
 * automaticamente (de "A liberar" para "Liberado"), e um distrato cancela o
 * benefício que ainda não foi pago. Antes isso dependia de o operador lembrar
 * de mexer nos dois campos.
 */
export async function updateLeadStatus(formData: FormData) {
  const admin = await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  let paymentStatus = String(formData.get("paymentStatus") ?? "");

  if (!id || !(status in LEAD_STATUS) || !(paymentStatus in PAYMENT_STATUS)) {
    return;
  }

  const current = await prisma.lead.findUnique({
    where: { id },
    select: { status: true, paymentStatus: true },
  });
  if (!current) return;

  const statusChanged = current.status !== status;
  const paymentUntouched = current.paymentStatus === paymentStatus;

  if (statusChanged && paymentUntouched) {
    if (status === "SOLD" && paymentStatus === "A_LIBERAR") {
      paymentStatus = "LIBERADO";
    } else if (status === "CANCELED" && paymentStatus !== "PAGO") {
      paymentStatus = "CANCELADO";
    }
  }

  await prisma.lead.update({
    where: { id },
    data: {
      status,
      paymentStatus,
      ...paymentStamps(current.paymentStatus, paymentStatus, admin.email),
    },
  });

  // Dispara as réguas do que mudou: a situação da indicação e/ou do benefício.
  if (statusChanged && STATUS_TRIGGER[status]) await fireLeadEvent(id, STATUS_TRIGGER[status]);
  if (current.paymentStatus !== paymentStatus && PAYMENT_TRIGGER[paymentStatus]) {
    await fireLeadEvent(id, PAYMENT_TRIGGER[paymentStatus]);
  }

  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}
