"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  GraduationCap,
  Handshake,
  HeartHandshake,
  IdCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Package,
  Repeat,
  Send,
  Store,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
import { LogoMark } from "./LogoMark";
import { cx } from "./ui/primitives";

type NavItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Explica em uma linha para que serve a tela — aparece no menu. */
  hint: string;
};

const ADMIN_NAV: NavItem[] = [
  { name: "Visão geral", href: "/admin", icon: LayoutDashboard, hint: "Números da operação" },
  { name: "Indicações", href: "/admin/leads", icon: Handshake, hint: "Atender e mudar status" },
  { name: "Pagamentos", href: "/admin/pagamentos", icon: Wallet, hint: "Benefícios a pagar no PIX" },
  { name: "Rede de indicação", href: "/admin/rede", icon: HeartHandshake, hint: "Promotores, afiliados e indicadores" },
  { name: "Campanhas", href: "/admin/campaigns", icon: Megaphone, hint: "Prêmio, vigência e link" },
  { name: "Automações", href: "/admin/automacoes", icon: Send, hint: "Réguas de WhatsApp e e-mail" },
  { name: "Empreendimentos", href: "/admin/products", icon: Package, hint: "Loteamentos e vitrine" },
  { name: "Praças", href: "/admin/plazas", icon: MapPin, hint: "Cidades de atuação" },
  { name: "Corretores", href: "/admin/brokers", icon: Users, hint: "Aprovar e dar praças" },
];

const BROKER_NAV: NavItem[] = [
  { name: "Minhas campanhas", href: "/corretor", icon: Megaphone, hint: "Links, QR code e saldo" },
  { name: "Meu portal", href: "/corretor/portal", icon: IdCard, hint: "CRECI, comissões e histórico" },
  { name: "Como indicar", href: "/corretor/como-indicar", icon: GraduationCap, hint: "Passo a passo e vídeos" },
  { name: "Clientes promotores", href: "/corretor/clientes-promotores", icon: HeartHandshake, hint: "Quem já comprou e indica" },
  { name: "Meus afiliados", href: "/corretor/afiliados", icon: Store, hint: "Comércios e influenciadores" },
  { name: "Meu relatório", href: "/corretor/relatorio", icon: BarChart3, hint: "Indicações e benefícios" },
];

export function AppShell({
  role,
  userName,
  userEmail,
  logoSrc,
  iegLogoSrc,
  demoEnabled,
  children,
}: {
  role: "ADMIN" | "BROKER";
  userName: string;
  userEmail: string;
  /** Vem do servidor: logo oficial (PNG) se existir, senão o redesenho SVG. */
  logoSrc: string;
  /** Marca "Indique e Ganhe", escolhida no servidor do mesmo jeito. */
  iegLogoSrc: string;
  /** Em desenvolvimento, mostra o atalho para alternar entre admin e corretor. */
  demoEnabled: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = role === "ADMIN" ? ADMIN_NAV : BROKER_NAV;
  const current = nav.find((item) => item.href === pathname);
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleLogout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    try {
      await signOut(auth);
    } catch {
      // Firebase pode não estar configurado em desenvolvimento.
    }
    router.push("/login");
    // Descarta o cache do roteador para que as páginas do painel não voltem
    // renderizadas com os dados de quem acabou de sair.
    router.refresh();
  };

  const sidebar = (
    <div className="flex h-full w-[17rem] flex-col border-r border-ink-200/70 bg-white">
      <div aria-hidden className="brand-stripe h-1" />

      <div className="flex justify-center px-6 pb-4 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- arquivo local e pequeno; dispensa o otimizador */}
        <img src={iegLogoSrc} alt="Indique e Ganhe" className="h-20 w-auto" />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <p className="px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400">
          {role === "ADMIN" ? "Administração" : "Painel do corretor"}
        </p>
        {nav.map((item) => {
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
        {demoEnabled && (
          // `<a>` e não `<Link>`: a rota troca o cookie de sessão, então
          // precisa de uma navegação completa, sem cache do roteador.
          <a
            href={role === "ADMIN" ? "/demo/corretor" : "/demo/admin"}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-sun-300 bg-sun-100/60 px-3 py-2 text-xs font-semibold text-sun-700 transition-colors hover:bg-sun-100"
          >
            <Repeat className="h-3.5 w-3.5" strokeWidth={2} />
            {role === "ADMIN" ? "Ver como corretor" : "Ver como admin"}
          </a>
        )}
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-800 text-xs font-bold text-white">
            {initials || "ML"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-forest-900">{userName}</p>
            <p className="truncate text-[11px] text-ink-500">{userEmail}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sair"
            aria-label="Sair"
            className="rounded-lg p-2 text-ink-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.9} />
          </button>
        </div>
        <div className="flex justify-center border-t border-ink-100 pt-3">
          <LogoMark src={logoSrc} className="h-14" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-sand-50">
      {/* Desktop */}
      <aside className="hidden shrink-0 lg:block">{sidebar}</aside>

      {/* Móvel: gaveta sobre o conteúdo */}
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
