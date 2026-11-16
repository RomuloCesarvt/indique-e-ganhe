"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { onlyDigits } from "@/lib/format";
import {
  fail,
  isValidCPF,
  isValidEmail,
  isValidPhone,
  succeed,
  type ActionResult,
} from "@/lib/validation";

/**
 * Ações da tela de corretores. Todas revalidam a própria página para que a
 * tabela reflita a mudança imediatamente.
 *
 * Cada ação confirma que quem chamou é administrador: uma Server Action é um
 * endpoint HTTP: não basta a página estar protegida.
 */

const PATH = "/admin/brokers";

/**
 * Pré-cadastro feito pelo administrador.
 *
 * Ainda não existe conta no Firebase (só a pessoa pode definir a própria
 * senha), então guardamos o registro com o id `pending:<email>`. Quando o
 * corretor se cadastrar em /cadastro com esse mesmo e-mail, o registro é
 * assumido e ele já entra aprovado, com as praças definidas aqui.
 */
export async function preRegisterBroker(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = onlyDigits(String(formData.get("phone") ?? ""));
  const cpf = onlyDigits(String(formData.get("cpf") ?? ""));
  const plazaIds = formData.getAll("plazaIds").map(String).filter(Boolean);

  if (name.length < 3) {
    return fail("Informe o nome completo do corretor.", { name: "Nome muito curto." });
  }
  if (!isValidEmail(email)) {
    return fail("E-mail inválido.", { email: "Confira o endereço digitado." });
  }
  if (cpf && !isValidCPF(cpf)) {
    return fail("CPF inválido.", { cpf: "Confira os números do CPF." });
  }
  if (phone && !isValidPhone(phone)) {
    return fail("Telefone inválido.", { phone: "Use DDD + número." });
  }

  const duplicate = await prisma.user.findFirst({
    where: cpf ? { OR: [{ email }, { cpf }] } : { email },
    select: { email: true },
  });

  if (duplicate) {
    return fail(
      duplicate.email === email
        ? "Já existe um cadastro com este e-mail."
        : "Já existe um cadastro com este CPF.",
    );
  }

  await prisma.user.create({
    data: {
      id: `pending:${email}`,
      email,
      name,
      phone: phone || null,
      cpf: cpf || null,
      role: "BROKER",
      approved: true, // pré-aprovado: o admin já conhece esta pessoa
      plazas: { create: plazaIds.map((plazaId) => ({ plazaId })) },
    },
  });

  revalidatePath(PATH);
  return succeed(
    `Corretor pré-cadastrado. Peça para ${name.split(" ")[0]} criar a senha em /cadastro usando ${email}.`,
  );
}

/** Aprova ou revoga o acesso de um corretor. */
export async function setApproval(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const approved = formData.get("approved") === "true";
  if (!id) return;

  await prisma.user.update({ where: { id }, data: { approved } });
  revalidatePath(PATH);
}

/**
 * Define em quais praças o corretor atua.
 *
 * Isto não é detalhe: um corretor só enxerga as campanhas dos produtos das
 * praças dele. Sem nenhuma praça, o painel dele fica vazio.
 */
export async function setBrokerPlazas(formData: FormData) {
  await requireAdmin();

  const userId = String(formData.get("userId") ?? "");
  const plazaIds = formData.getAll("plazaIds").map(String).filter(Boolean);
  if (!userId) return;

  await prisma.$transaction([
    prisma.userPlaza.deleteMany({ where: { userId } }),
    prisma.userPlaza.createMany({
      data: plazaIds.map((plazaId) => ({ userId, plazaId })),
    }),
  ]);

  revalidatePath(PATH);
}

/** Remove um pré-cadastro que ainda não foi assumido por ninguém. */
export async function deletePreRegistration(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id.startsWith("pending:")) return; // contas reais nunca são apagadas aqui

  await prisma.user.delete({ where: { id } });
  revalidatePath(PATH);
}
