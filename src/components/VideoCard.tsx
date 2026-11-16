import { Clock, PlayCircle } from "lucide-react";
import type { Tutorial } from "@/lib/tutorials";
import { cx } from "./ui/primitives";

/**
 * Cartão de vídeo de treinamento.
 *
 * Toca YouTube (modo sem cookies) ou um .mp4 local. Sem vídeo configurado,
 * mostra uma capa "Vídeo em produção" — e o passo a passo escrito logo abaixo
 * cumpre o papel do vídeo enquanto ele não existe.
 */
export function VideoCard({
  tutorial,
  index,
  className,
}: {
  tutorial: Tutorial;
  index?: number;
  className?: string;
}) {
  return (
    <article
      className={cx(
        "flex flex-col overflow-hidden rounded-[1.5rem] border border-ink-200/70 bg-white shadow-soft",
        className,
      )}
    >
      <div className="relative aspect-video overflow-hidden bg-forest-900">
        {tutorial.youtubeId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${tutorial.youtubeId}?rel=0`}
            title={tutorial.title}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="absolute inset-0 h-full w-full"
          />
        ) : tutorial.videoSrc ? (
          <video
            src={tutorial.videoSrc}
            controls
            preload="metadata"
            className="absolute inset-0 h-full w-full bg-black object-contain"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-forest-600 via-forest-800 to-forest-950 text-center">
            <div
              aria-hidden
              className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-sun-500/25 blur-2xl"
            />
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/25">
              <PlayCircle className="h-7 w-7 text-sun-300" strokeWidth={1.6} />
            </span>
            <span className="relative rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-100">
              Vídeo em produção
            </span>
          </div>
        )}
        {index !== undefined && (
          <span className="absolute left-3 top-3 rounded-full bg-sun-500 px-2.5 py-0.5 text-xs font-bold text-white">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl leading-tight text-forest-900">
            {tutorial.title}
          </h3>
          {tutorial.duration && (
            <span className="mt-1 flex shrink-0 items-center gap-1 text-xs text-ink-400">
              <Clock className="h-3 w-3" strokeWidth={2} />
              {tutorial.duration}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-500">{tutorial.description}</p>
        <ol className="mt-4 space-y-2.5">
          {tutorial.steps.map((step, i) => (
            <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-ink-700">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-700">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
