import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança em todas as respostas.
 *
 *  - nosniff: o navegador não "adivinha" o tipo de um arquivo;
 *  - X-Frame-Options: outros sites não podem embutir nossas páginas (clickjacking);
 *  - Referrer-Policy: o endereço completo (que nas áreas pessoais leva o token
 *    secreto) nunca sai para outro site, só a origem;
 *  - Permissions-Policy: o site não usa câmera, microfone, localização nem pagamento.
 *
 * Fica de fora uma Content-Security-Policy: o Next injeta scripts próprios e exige
 * nonce por requisição para uma política útil; isso é uma tarefa à parte.
 * O HSTS já é aplicado pela Vercel.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
