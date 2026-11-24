"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bell, CircleCheck, Inbox, UserCheck, Wallet, type LucideIcon } from "lucide-react";
import type { NotificationItem, NotificationKind } from "@/lib/notifications";
import { cx } from "./ui/primitives";

const ICONS: Record<NotificationKind, LucideIcon> = {
  corretores: UserCheck,
  indicacoes: Inbox,
  pagamentos: Wallet,
};

/**
 * Sino de avisos do topo: o número diz quantas pendências há; o clique abre a
 * lista, cada item levando à tela certa. Fecha ao clicar fora, com Esc ou ao
 * escolher um item.
 */
export function NotificationBell({ items }: { items: NotificationItem[] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const total = items.reduce((sum, item) => sum + item.count, 0);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={total > 0 ? `Notificações: ${total} pendências` : "Notificações: nada pendente"}
        className={cx(
          "relative flex h-10 w-10 items-center justify-center rounded-xl text-ink-600 transition-colors hover:bg-sand-100 hover:text-forest-900",
          open && "bg-sand-100 text-forest-900",
        )}
      >
        <Bell className="h-5 w-5" strokeWidth={1.9} />
        {total > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sun-500 px-1 text-[11px] font-bold tabular-nums text-white ring-2 ring-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificações"
          className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-ink-300/80 bg-white shadow-lift"
        >
          <p className="border-b border-ink-100 px-5 py-3.5 text-sm font-semibold text-forest-900">Notificações</p>
          {items.length === 0 ? (
            <p className="flex items-center gap-2 px-5 py-6 text-sm text-forest-800">
              <CircleCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
              Tudo em dia: nada esperando por você.
            </p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {items.map((item) => {
                const Icon = ICONS[item.kind];
                return (
                  <li key={item.kind}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-sand-50"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sun-100 text-sun-700">
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1 text-sm leading-snug text-ink-700">
                        <b className="text-forest-900">{item.count}</b> {item.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-sun-700">
                        {item.action}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
