import type { User as AuthUser } from "@supabase/supabase-js";
import prisma from "./prisma";
import { decideAccount, parseAdminEmails } from "./account-rules";
import { onlyDigits } from "./format";
import { cleanText, isValidCPF, isValidPhone } from "./validation";

/**
 * Troca o id de um cadastro (conta antiga do Firebase ou pré-cadastro do admin)
 * pelo id da conta de login nova, levando junto praças, rede e indicações.
 *
 * O id é chave primária e é referenciado por outras tabelas, então tudo
 * acontece numa transação.
 */
export async function replaceUserId(
  fromId: string,
  next: { id: string; email: string; name?: string | null; phone?: string | null; cpf?: string | null },
) {
  await prisma.$transaction(async (tx) => {
    const old = await tx.user.findUniqueOrThrow({ where: { id: fromId } });
    // E-mail e CPF são únicos: libera os valores do registro antigo antes de criar o novo.
    await tx.user.update({
      where: { id: fromId },
      data: { email: `substituido:${fromId}`, cpf: null },
    });
    await tx.user.create({
      data: {
        id: next.id,
        email: next.email,
        name: next.name || old.name,
        phone: next.phone || old.phone,
        cpf: next.cpf || old.cpf,
        creci: old.creci,
        pixKey: old.pixKey,
        role: old.role,
        approved: old.approved,
        createdAt: old.createdAt,
      },
    });
    await tx.userPlaza.updateMany({ where: { userId: fromId }, data: { userId: next.id } });
    await tx.affiliate.updateMany({ where: { userId: fromId }, data: { userId: next.id } });
    await tx.lead.updateMany({ where: { brokerId: fromId }, data: { brokerId: next.id } });
    await tx.user.delete({ where: { id: fromId } });
  });
}

/**
 * Garante o cadastro no sistema para quem acabou de entrar pelo Supabase.
 * Recebe o usuário já verificado pelo servidor (`auth.getUser()`), nunca dados
 * soltos vindos do navegador.
 */
export async function ensureAccount(user: AuthUser) {
  const email = (user.email ?? "").trim().toLowerCase();
  // Metadados são escritos pelo próprio usuário: valem só como dados do
  // formulário (revalidados aqui), nunca para decidir papel ou aprovação.
  const meta = user.user_metadata ?? {};
  const name = cleanText(meta.name ?? meta.full_name, 140);
  const phone = onlyDigits(cleanText(meta.phone, 40));
  const cpf = onlyDigits(cleanText(meta.cpf, 40));

  const [byId, byEmail] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { id: true, role: true } }),
    email ? prisma.user.findUnique({ where: { email }, select: { id: true, role: true } }) : null,
  ]);

  const decision = decideAccount({
    byId,
    byEmail,
    provider: String(user.app_metadata?.provider ?? "email"),
    email,
    emailConfirmed: Boolean(user.email_confirmed_at),
    adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS),
    hasBrokerData: name.length >= 3 && isValidPhone(phone) && isValidCPF(cpf),
  });

  if (decision.action === "keep" || decision.action === "none") return decision.action;

  // CPF é único: se já pertence a outro cadastro, a conta nasce sem ele.
  const cpfTaken = cpf
    ? await prisma.user.findFirst({ where: { cpf, NOT: { email } }, select: { id: true } })
    : null;
  const safeCpf = !cpfTaken && isValidCPF(cpf) ? cpf : null;

  if (decision.action === "relink") {
    await replaceUserId(decision.fromId, {
      id: user.id,
      email,
      name,
      phone: isValidPhone(phone) ? phone : null,
      cpf: safeCpf,
    });
    return decision.action;
  }

  const admin = decision.action === "createAdmin";
  await prisma.user.create({
    data: {
      id: user.id,
      email,
      name: name || email,
      phone: isValidPhone(phone) ? phone : null,
      cpf: safeCpf,
      role: admin ? "ADMIN" : "BROKER",
      approved: admin,
    },
  });
  return decision.action;
}
