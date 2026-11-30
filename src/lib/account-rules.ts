/**
 * O que fazer com o cadastro do sistema quando alguém entra pelo Supabase.
 * Regra pura (sem banco), para poder ser testada.
 */

export type ExistingAccount = { id: string; role: string };

export type AccountDecision =
  /** Já existe com este id: nada a fazer. */
  | { action: "keep" }
  /** Mesmo e-mail com outro id (conta antiga ou pré-cadastro): passa para o id novo. */
  | { action: "relink"; fromId: string }
  /** Equipe interna entrando pela Microsoft pela primeira vez. */
  | { action: "createAdmin" }
  /** Corretor novo: nasce aguardando aprovação. */
  | { action: "createBroker" }
  /** Não há o que criar: a pessoa precisa concluir o cadastro. */
  | { action: "none" };

export function parseAdminEmails(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function decideAccount(input: {
  byId: ExistingAccount | null;
  byEmail: ExistingAccount | null;
  /** "email" (senha) ou "azure" (conta Microsoft). */
  provider: string;
  email: string;
  emailConfirmed: boolean;
  adminEmails: string[];
  /** O cadastro de corretor trouxe nome, CPF e WhatsApp válidos. */
  hasBrokerData: boolean;
}): AccountDecision {
  if (input.byId) return { action: "keep" };
  // Sem e-mail confirmado ninguém assume nem cria cadastro.
  if (!input.email || !input.emailConfirmed) return { action: "none" };

  const microsoft = input.provider === "azure";

  if (input.byEmail) {
    // Conta de administrador só é assumida entrando pela Microsoft da empresa.
    if (input.byEmail.role === "ADMIN" && !microsoft) return { action: "none" };
    return { action: "relink", fromId: input.byEmail.id };
  }

  // Administrador novo: só pela Microsoft E com o e-mail na lista ADMIN_EMAILS.
  if (microsoft && input.adminEmails.includes(input.email.toLowerCase())) {
    return { action: "createAdmin" };
  }
  if (!microsoft && input.hasBrokerData) return { action: "createBroker" };
  return { action: "none" };
}
