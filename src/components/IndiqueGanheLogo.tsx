import type { LogoTone } from "./Logo";
import { cx } from "./ui/primitives";

/**
 * Logo oficial do programa (PNG sem fundo, recortado da arte da marca).
 * Caminho fixo, sem checar o disco: na Vercel a pasta `public/` não vai junto
 * com as funções do servidor, então a checagem sempre caía no redesenho.
 */
const SOURCES: Record<LogoTone, string> = {
  positive: "/logo-indique-e-ganhe.png",
  // "E GANHE" em branco, para topos sobre foto ou verde escuro.
  negative: "/logo-indique-e-ganhe-negativo.png",
};

/** Caminho da marca "Indique e Ganhe" no tom pedido. */
export function getIegLogoSrc(tone: LogoTone = "positive") {
  return SOURCES[tone];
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
