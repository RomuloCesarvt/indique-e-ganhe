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
 * Atualiza a situação de uma indicação.
 *
 * Regra de negócio embutida: marcar a venda como concluída libera o benefício
 * automaticamente (de "A liberar" para "Liberado"), e um distrato cancela o
 * benefício que ainda não foi pago. Antes isso dependia de o operador lembrar
 * de mexer nos dois campos.
 */
export async function updateLeadStatus(formData: FormData) {
  await requireAdmin();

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
    data: { status, paymentStatus },
  });

  // Dispara as réguas do que mudou: a situação da indicação e/ou do benefício.
  if (statusChanged && STATUS_TRIGGER[status]) await fireLeadEvent(id, STATUS_TRIGGER[status]);
  if (current.paymentStatus !== paymentStatus && PAYMENT_TRIGGER[paymentStatus]) {
    await fireLeadEvent(id, PAYMENT_TRIGGER[paymentStatus]);
  }

  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}
