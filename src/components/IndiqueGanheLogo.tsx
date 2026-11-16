import { existsSync } from "node:fs";
import path from "node:path";
import type { LogoTone } from "./Logo";
import { cx } from "./ui/primitives";

/**
 * Arquivos da marca do programa. Os oficiais (PNG, sem fundo) têm prioridade
 * sobre os redesenhos em SVG quando colocados em `public/`.
 */
const SOURCES: Record<LogoTone, { official: string; vector: string }> = {
  positive: {
    official: "/logo-indique-e-ganhe.png",
    vector: "/logo-indique-e-ganhe.svg",
  },
  // "E GANHE" em branco, para topos sobre foto ou verde escuro.
  negative: {
    official: "/logo-indique-e-ganhe-negativo.png",
    vector: "/logo-indique-e-ganhe-negativo.svg",
  },
};

/** Só roda no servidor: escolhe o arquivo da marca "Indique e Ganhe". */
export function getIegLogoSrc(tone: LogoTone = "positive") {
  const { official, vector } = SOURCES[tone];
  return existsSync(path.join(process.cwd(), "public", official)) ? official : vector;
}

/**
 * Marca do programa, para componentes de servidor. Sempre aplicada sem fundo:
 * use `tone="negative"` sobre fotos e superfícies escuras.
 */
export function IndiqueGanheLogo({
  className,
  tone = "positive",
}: {
  className?: string;
  tone?: LogoTone;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- arquivo local e pequeno; dispensa o otimizador
    <img
      src={getIegLogoSrc(tone)}
      alt="Indique e Ganhe"
      className={cx("h-12 w-auto", className)}
    />
  );
}
