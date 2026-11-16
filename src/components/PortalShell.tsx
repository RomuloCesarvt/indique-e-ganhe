"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  GraduationCap,
  Handshake,
  Home,
  LayoutDashboard,
  Megaphone,
  Menu,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "./LogoMark";
import { cx } from "./ui/primitives";

/**
 * Moldura do painel de quem indica (cliente promotor, afiliado, indicador).
 * Mesmo desenho do painel do corretor — menu lateral, gaveta no celular —, mas
 * sem login: o endereço da área já é a chave, então não há "Sair".
 */

type NavItem = { name: string; path: string; icon: LucideIcon; hint: string };

const NAV: NavItem[] = [
  { name: "Meu painel", path: "", icon: LayoutDashboard, hint: "Saldo e resumo" },
  { name: "Minhas indicações", path: "/indicacoes", icon: Handshake, hint: "Cada etapa, passo a passo" },
  { name: "Indicar agora", path: "/indicar", icon: Megaphone, hint: "Links, QR code e WhatsApp" },
  { name: "Como indicar", path: "/como-indicar", icon: GraduationCap, hint: "Textos prontos e dúvidas" },
  { name: "Meus dados", path: "/meus-dados", icon: UserRound, hint: "Chave PIX e contato" },
];

export function PortalShell({
  basePath,
  roleLabel,
  name,
  code,
  logoSrc,
  iegLogoSrc,
  children,
}: {
  basePath: string;
  roleLabel: string;
  name: string;
  code: string;
  logoSrc: string;
  iegLogoSrc: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = NAV.map((item) => ({ ...item, href: `${basePath}${item.path}` }));
  const current = items.find((item) => item.href === pathname);
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const sidebar = (
    <div className="flex h-full w-[17rem] flex-col border-r border-ink-200/70 bg-white">
      <div aria-hidden className="brand-stripe h-1" />

      <div className="flex justify-center px-6 pb-4 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- arquivo local e pequeno; dispensa o otimizador */}
        <img src={iegLogoSrc} alt="Indique e Ganhe" className="h-20 w-auto" />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <p className="px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400">
          Área do {roleLabel.toLowerCase()}
        </p>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cx(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all",
                isActive
                  ? "bg-forest-900 text-white shadow-soft"
                  : "text-ink-700 hover:bg-sand-100 hover:text-forest-900",
              )}
            >
              <span
                className={cx(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                  isActive
                    ? "bg-white/10 text-sun-300"
                    : "bg-sand-100 text-forest-600 group-hover:bg-white",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.name}</span>
                <span
                  className={cx(
                    "block truncate text-[11px]",
                    isActive ? "text-forest-200" : "text-ink-400",
                  )}
                >
                  {item.hint}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-ink-100 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-800 text-xs font-bold text-white">
            {initials || "ML"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-forest-900">{name}</p>
            <p className="truncate font-mono text-[11px] text-ink-500">{code}</p>
          </div>
          <Link
            href="/"
            title="Ir para o site"
            aria-label="Ir para o site"
            className="rounded-lg p-2 text-ink-400 transition-colors hover:bg-sand-100 hover:text-forest-700"
          >
            <Home className="h-4 w-4" strokeWidth={1.9} />
          </Link>
        </div>
        <div className="flex justify-center border-t border-ink-100 pt-3">
          <LogoMark src={logoSrc} className="h-14" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-sand-50">
      <aside className="hidden shrink-0 lg:block">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 shadow-lift">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-ink-200/70 bg-white px-4 lg:hidden">
          <button
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            className="rounded-lg p-2 text-ink-600 hover:bg-sand-100"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- arquivo local e pequeno; dispensa o otimizador */}
          <img src={iegLogoSrc} alt="Indique e Ganhe" className="h-10 w-auto" />
          <span className="ml-auto text-sm font-semibold text-forest-900">
            {current?.name ?? "Indique e Ganhe"}
          </span>
        </header>

        <main className="scroll-slim flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
