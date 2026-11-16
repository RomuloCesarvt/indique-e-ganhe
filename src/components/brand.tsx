import Image from "next/image";
import type { ReactNode } from "react";
import { cx } from "./ui/primitives";

/**
 * Elementos de identidade visual da Moura Leite, tirados das peças oficiais
 * de campanha: a faixa de 8 cores, as três folhas e as capas de empreendimento.
 */

/** A faixa colorida que assina os banners de campanha. */
export function BrandStripe({ className }: { className?: string }) {
  return <div aria-hidden className={cx("brand-stripe h-1.5 w-full", className)} />;
}

/** As três folhas (coral, sálvia e verde) que decoram as artes do Indique e Ganhe. */
export function Leaves({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 64"
      className={cx("h-10 w-10", className)}
    >
      <path d="M8 28 C 16 20, 30 20, 36 26 C 28 32, 16 34, 8 28 Z" fill="#ea5d55" />
      <path d="M40 10 C 48 14, 50 26, 46 34 C 40 28, 36 18, 40 10 Z" fill="#1f5a45" />
      <path d="M44 40 C 54 36, 62 42, 62 50 C 54 52, 46 48, 44 40 Z" fill="#8cbc9a" />
    </svg>
  );
}

/** Folha grande e translúcida usada como marca d'água em superfícies escuras. */
function LeafWatermark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={className}>
      <path
        d="M20 180 C 20 90, 80 20, 180 20 C 180 120, 110 180, 20 180 Z"
        fill="currentColor"
      />
      <path
        d="M20 180 C 70 130, 120 80, 180 20"
        stroke="rgb(0 0 0 / 0.15)"
        strokeWidth="3"
        fill="none"
      />
    </svg>
  );
}

/**
 * Capa de um empreendimento.
 *
 * Com foto, usamos o render oficial com um degradê verde por cima (para o
 * texto continuar legível). Sem foto, desenhamos uma capa própria em verde
 * profundo com folha em marca d'água — nunca um espaço cinza vazio.
 */
export function ProductCover({
  image,
  name,
  className,
  children,
  priority = false,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  tone = "bottom",
  objectPosition = "center",
}: {
  image?: string | null;
  name: string;
  className?: string;
  children?: ReactNode;
  priority?: boolean;
  sizes?: string;
  /**
   * "bottom" escurece a base (texto embaixo); "full" escurece por inteiro;
   * "hero" escurece só o lado do texto e deixa a foto aparecer na abertura.
   */
  tone?: "bottom" | "full" | "hero";
  /** Parte da foto que fica visível ao cortar (CSS object-position). */
  objectPosition?: string;
}) {
  return (
    <div className={cx("relative isolate overflow-hidden bg-forest-800", className)}>
      {image ? (
        <Image
          src={image}
          alt={`Imagem do empreendimento ${name}`}
          fill
          priority={priority}
          sizes={sizes}
          style={{ objectPosition }}
          className="-z-10 object-cover"
        />
      ) : (
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-forest-600 via-forest-800 to-forest-950">
          <LeafWatermark className="absolute -right-10 -top-6 h-72 w-72 text-forest-500/25" />
          <LeafWatermark className="absolute -bottom-16 left-6 h-48 w-48 rotate-180 text-brand-600/20" />
        </div>
      )}
      {tone === "hero" ? (
        <>
          {/* lado do texto escuro o bastante para ler; o resto deixa a foto aparecer */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/85 via-forest-950/45 to-transparent sm:via-forest-950/30"
          />
          {/* faixa suave no topo para o logotipo e o botão do cabeçalho */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-forest-950/55 to-transparent"
          />
        </>
      ) : (
        <div
          aria-hidden
          className={cx(
            "absolute inset-0 -z-10",
            tone === "full"
              ? "bg-gradient-to-br from-forest-950/85 via-forest-900/60 to-forest-900/30"
              : "bg-gradient-to-t from-forest-950/90 via-forest-950/35 to-transparent",
          )}
        />
      )}
      {children}
    </div>
  );
}
