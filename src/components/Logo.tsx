import { existsSync } from "node:fs";
import path from "node:path";
import { LOGO_OFFICIAL_SRC, LOGO_VECTOR_SRC, LogoMark } from "./LogoMark";

/** Versão negativa (textos claros), para rodapés e fundos escuros. */
const LOGO_NEGATIVE_OFFICIAL_SRC = "/logo-moura-leite-negativo.png";
const LOGO_NEGATIVE_VECTOR_SRC = "/logo-moura-leite-negativo.svg";

export type LogoTone = "positive" | "negative";

/**
 * Logo da Moura Leite para componentes de servidor.
 *
 * Arquivos oficiais em `public/` têm prioridade sobre os redesenhos em SVG:
 *  - positiva: `logo-moura-leite.png`
 *  - negativa: `logo-moura-leite-negativo.png`
 * Componentes de cliente não podem importar este arquivo (ele usa `node:fs`):
 * recebem o caminho por prop e usam `LogoMark` direto.
 */
export function getLogoSrc(tone: LogoTone = "positive") {
  const [official, vector] =
    tone === "negative"
      ? [LOGO_NEGATIVE_OFFICIAL_SRC, LOGO_NEGATIVE_VECTOR_SRC]
      : [LOGO_OFFICIAL_SRC, LOGO_VECTOR_SRC];
  return existsSync(path.join(process.cwd(), "public", official)) ? official : vector;
}

export function Logo({ className, tone = "positive" }: { className?: string; tone?: LogoTone }) {
  return <LogoMark src={getLogoSrc(tone)} className={className} />;
}
