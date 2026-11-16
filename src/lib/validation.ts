import { onlyDigits } from "./format";

/**
 * Validações de cadastro. Ficam separadas das telas porque valem tanto no
 * formulário público de indicação quanto no auto-cadastro do corretor.
 */

/** Valida CPF pelos dígitos verificadores (não só pelo tamanho). */
export function isValidCPF(value: string | null | undefined) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return false;
  // Sequências repetidas (000..., 111...) passam na conta, mas não existem.
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  for (const [length, position] of [
    [9, 10],
    [10, 11],
  ] as const) {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(cpf[i]) * (position - i);
    }
    const remainder = (sum * 10) % 11 % 10;
    if (remainder !== Number(cpf[length])) return false;
  }

  return true;
}

/** Telefone brasileiro com DDD: 10 dígitos (fixo) ou 11 (celular). */
export function isValidPhone(value: string | null | undefined) {
  const digits = onlyDigits(value);
  return digits.length === 10 || digits.length === 11;
}

export function isValidEmail(value: string | null | undefined) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((value ?? "").trim());
}

/** Erros de formulário no formato `{ campo: "mensagem" }`. */
export type FieldErrors = Record<string, string>;

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; message: string; errors?: FieldErrors };

export function fail(message: string, errors?: FieldErrors): ActionResult {
  return { ok: false, message, errors };
}

export function succeed(message?: string): ActionResult {
  return { ok: true, message };
}
