import { randomBytes } from "node:crypto";

/**
 * Identificadores da rede de indicação. Só roda no servidor.
 *
 *  - `accessToken`: segredo longo que abre a área de um afiliado ou indicador.
 *    Quem tem o link entra — por isso nunca aparece nos links de indicação.
 *  - `code`: código curto e público ("CL-7K2QX"), fácil de ditar ao telefone e
 *    usado na busca do admin e no parâmetro `?ind=` das landing pages.
 */

// Sem 0/O e 1/I, para ninguém confundir ao ler o código em voz alta.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function newAccessToken() {
  return randomBytes(18).toString("base64url");
}

export function newCode(prefix: "CL" | "PA" | "IN") {
  let body = "";
  for (const byte of randomBytes(5)) body += ALPHABET[byte % ALPHABET.length];
  return `${prefix}-${body}`;
}

/** Gera um código que ainda não existe, conferindo com a função informada. */
export async function uniqueCode(
  prefix: "CL" | "PA" | "IN",
  isTaken: (code: string) => Promise<boolean>,
) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = newCode(prefix);
    if (!(await isTaken(code))) return code;
  }
  throw new Error("Não foi possível gerar um código único. Tente novamente.");
}
