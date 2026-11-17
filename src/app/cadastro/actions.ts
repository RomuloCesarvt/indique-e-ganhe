"use server";

import prisma from "@/lib/prisma";
import { onlyDigits } from "@/lib/format";
import {
  cleanText,
  fail,
  isValidCPF,
  isValidPhone,
  succeed,
  type ActionResult,
} from "@/lib/validation";

/**
 * Conclui o auto-cadastro do corretor.
 *
 * Existem dois caminhos que chegam aqui:
 *
 *  1. Cadastro novo — a conta nasce com `approved: false` e só um
 *     administrador libera o acesso, em /admin/brokers.
 *  2. Pré-cadastro feito pelo admin — quando já existe um registro com o mesmo
 *     e-mail (ou CPF) sem conta Firebase vinculada, a pessoa "assume" esse
 *     registro: trocamos o id pelo UID do Firebase e ela já entra aprovada,
 *     com as praças que o admin escolheu.
 */
export async function registerBrokerInDb(data: {
  idToken: string;
  name: string;
  phone: string;
  cpf: string;
}): Promise<ActionResult> {
  // Identidade e e-mail vêm do token do Firebase, nunca do navegador: assim
  // ninguém assume o pré-cadastro (já aprovado) de outra pessoa.
  let uid: string;
  let email: string;
  let emailVerified: boolean;
  let adminAuth: Awaited<typeof import("@/lib/firebase/admin")>["adminAuth"];
  try {
    ({ adminAuth } = await import("@/lib/firebase/admin"));
  } catch (error) {
    // Credenciais do servidor ausentes ou inválidas (FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY).
    console.error("[cadastro] Firebase Admin não inicializou:", error instanceof Error ? error.message : error);
    return fail("O servidor ainda não está configurado para o login. Avise a administração.");
  }

  try {
    const decoded = await adminAuth.verifyIdToken(data.idToken);
    if (!decoded.email) return fail("Sua conta não tem e-mail.");
    uid = decoded.uid;
    email = decoded.email.trim().toLowerCase();
    emailVerified = decoded.email_verified === true;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "desconhecido";
    console.error(`[cadastro] token recusado (${code}):`, error instanceof Error ? error.message : error);
    return fail("Não foi possível confirmar a sua identidade. Entre novamente e tente de novo.");
  }

  // A ação é um endpoint HTTP: os campos podem chegar de qualquer tipo e tamanho.
  const name = cleanText(data.name, 140);
  const phone = onlyDigits(cleanText(data.phone, 40));
  const cpf = onlyDigits(cleanText(data.cpf, 40));

  if (name.length < 3) {
    return fail("Informe seu nome completo.", { name: "Nome muito curto." });
  }
  if (!isValidCPF(cpf)) {
    return fail("CPF inválido.", { cpf: "Confira os números do CPF." });
  }
  if (!isValidPhone(phone)) {
    return fail("Telefone inválido.", {
      phone: "Use DDD + número, ex: (15) 99999-9999.",
    });
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { cpf }] },
  });

  if (existing) {
    // Pré-cadastros criados pelo admin ficam com id `pending:<email>` até
    // alguém assumir a conta — ver `preRegisterBroker` em /admin/brokers.
    const isPreRegistration = existing.id.startsWith("pending:");

    // Mesma conta do Firebase repetindo o envio (clique duplo, volta à tela): já está feito.
    if (existing.id === uid) {
      return succeed(existing.approved ? "Cadastro concluído! Seu acesso já está liberado." : undefined);
    }

    if (isPreRegistration && !emailVerified) {
      // `_code` avisa a tela para reenviar o e-mail de confirmação sozinha.
      return fail(
        "Este e-mail tem um pré-cadastro da Moura Leite. Confirme o e-mail pelo link que enviamos e clique em Criar minha conta de novo.",
        { _code: "email_unverified" },
      );
    }

    if (!isPreRegistration) {
      return fail(
        existing.email === email
          ? "Este e-mail já possui cadastro. Tente entrar."
          : "Este CPF já possui cadastro.",
      );
    }

    // O id é chave primária e é referenciado por praças/afiliados/leads, então
    // a troca acontece numa transação junto com as tabelas que apontam para ele.
    await prisma.$transaction(async (tx) => {
      // E-mail e CPF são únicos: libera os valores do registro antigo antes de
      // criar o novo, senão o banco recusa (P2002). Tudo é desfeito se algo falhar.
      await tx.user.update({
        where: { id: existing.id },
        data: { email: `substituido:${existing.id}`, cpf: null },
      });
      await tx.user.create({
        data: {
          id: uid,
          email,
          name,
          phone,
          cpf,
          creci: existing.creci,
          pixKey: existing.pixKey,
          role: existing.role,
          approved: existing.approved,
        },
      });
      await tx.userPlaza.updateMany({
        where: { userId: existing.id },
        data: { userId: uid },
      });
      await tx.affiliate.updateMany({
        where: { userId: existing.id },
        data: { userId: uid },
      });
      await tx.lead.updateMany({
        where: { brokerId: existing.id },
        data: { brokerId: uid },
      });
      await tx.user.delete({ where: { id: existing.id } });
    });

    return succeed(
      existing.approved
        ? "Cadastro concluído! Seu acesso já está liberado."
        : undefined,
    );
  }

  await prisma.user.create({
    data: { id: uid, email, name, phone, cpf, role: "BROKER", approved: false },
  });

  return succeed();
}
