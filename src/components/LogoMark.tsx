import { cx } from "./ui/primitives";

/** Logo oficial enviada pela empresa — tem prioridade quando existe. */
export const LOGO_OFFICIAL_SRC = "/logo-moura-leite.png";

/** Redesenho vetorial da logo, usado enquanto o arquivo oficial não existir. */
export const LOGO_VECTOR_SRC = "/logo-moura-leite.svg";

/**
 * Desenho da logo, sem acesso a disco — pode ser usado em componentes de
 * cliente. Qual arquivo usar é decidido no servidor (ver `Logo.tsx`).
 */
export function LogoMark({
  src,
  className,
}: {
  src: string;
  /** Controla a altura; a largura acompanha a proporção da imagem. */
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- arquivo local e pequeno; dispensa o otimizador
    <img
      src={src}
      alt="Moura Leite Loteamentos"
      className={cx("h-16 w-auto", className)}
    />
  );
}
