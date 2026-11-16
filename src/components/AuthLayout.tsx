import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { COMPANY_FACTS } from "@/lib/domain";
import { Logo } from "./Logo";
import { IndiqueGanheLogo } from "./IndiqueGanheLogo";
import { BrandStripe, ProductCover } from "./brand";

const HIGHLIGHTS = [
  "Um link exclusivo por campanha — a indicação chega com o seu nome.",
  "QR code pronto para placa de plantão e material impresso.",
  "Saldo a receber e cada etapa da venda, em tempo real.",
];

/** Moldura das telas públicas de acesso: login, cadastro e avisos. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  highlights = HIGHLIGHTS,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Frases do painel de marca; por padrão, as do corretor. */
  highlights?: string[];
}) {
  return (
    <div className="flex min-h-screen bg-sand-50">
      {/* Painel de marca com render real de empreendimento. */}
      <ProductCover
        image="/empreendimentos/altavista-portaria.jpg"
        name="Altavista Itu"
        tone="full"
        priority
        sizes="45vw"
        className="hidden w-[46%] max-w-2xl lg:block"
      >
        <div className="flex h-full flex-col justify-between p-10 xl:p-12">
          <Link href="/" className="self-start">
            <IndiqueGanheLogo tone="negative" className="h-20" />
          </Link>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sun-300">
              Indique e Ganhe
            </p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight text-white text-balance">
              Cada indicação, <em className="font-normal italic text-sun-300">um novo vizinho.</em>
            </h2>
            <ul className="mt-8 space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex gap-3 text-sm text-white/85">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sun-300" strokeWidth={2} />
                  {item}
                </li>
              ))}
            </ul>

            <dl className="mt-10 grid grid-cols-4 gap-4 border-t border-white/15 pt-6">
              {COMPANY_FACTS.map((fact) => (
                <div key={fact.label}>
                  <dt className="sr-only">{fact.label}</dt>
                  <dd>
                    <span className="block font-display text-2xl text-white">{fact.value}</span>
                    <span className="mt-1 block text-[11px] leading-tight text-white/65">
                      {fact.label}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <Logo tone="negative" className="h-14 self-start" />
        </div>
      </ProductCover>

      <div className="flex flex-1 flex-col">
        <BrandStripe className="lg:hidden" />
        <div className="flex flex-1 items-center justify-center px-5 py-12">
          <div className="w-full max-w-md">
            <Link href="/" className="mb-10 inline-flex lg:hidden">
              <IndiqueGanheLogo className="h-20" />
            </Link>

            <h1 className="font-display text-4xl tracking-tight text-forest-900">{title}</h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{subtitle}</p>
            )}

            <div className="mt-8">{children}</div>

            {footer && <div className="mt-6 border-t border-ink-200 pt-5">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
