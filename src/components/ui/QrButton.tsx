"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Download, QrCode, X } from "lucide-react";
import { Button } from "./Button";

/**
 * QR code do link de indicação.
 *
 * Pensado para o dia a dia do corretor: mostrar na tela do celular durante uma
 * conversa ou baixar o PNG para placa de plantão, panfleto e cartão de visita.
 * O código é gerado no próprio navegador — nenhum serviço externo recebe o link.
 */
export function QrButton({ link, title }: { link: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState<string | null>(null);

  const show = async () => {
    setOpen(true);
    if (!src) {
      const dataUrl = await QRCode.toDataURL(link, {
        width: 640,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#0f2e22", light: "#ffffff" },
      });
      setSrc(dataUrl);
    }
  };

  const fileName = `qrcode-${title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.png`;

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={show}>
        <QrCode className="h-3.5 w-3.5" strokeWidth={2} />
        QR code
      </Button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR code de ${title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-forest-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="animate-rise relative w-full max-w-sm overflow-hidden rounded-[1.75rem] bg-white shadow-lift">
            <div aria-hidden className="brand-stripe h-1.5" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
              className="absolute right-3 top-4 rounded-full p-2 text-ink-400 hover:bg-sand-100 hover:text-ink-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-7 pb-7 pt-6 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sun-600">
                Seu link exclusivo
              </p>
              <h3 className="mt-2 font-display text-2xl text-forest-900">{title}</h3>

              <div className="mx-auto mt-5 aspect-square w-56 rounded-2xl bg-white p-2 ring-1 ring-ink-200">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- imagem gerada em data URL
                  <img src={src} alt={`QR code do link de ${title}`} className="h-full w-full" />
                ) : (
                  <div className="h-full w-full animate-pulse rounded-xl bg-sand-100" />
                )}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-500">
                Aponte a câmera do celular para abrir a página de indicação já
                com o seu nome.
              </p>

              {src && (
                <a
                  href={src}
                  download={fileName}
                  className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-forest-800 text-sm font-semibold text-white transition-colors hover:bg-forest-900"
                >
                  <Download className="h-4 w-4" strokeWidth={2} />
                  Baixar para impressão
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
