"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";
import { LEAD_STATUS, LEAD_STATUS_KEYS, PAYMENT_STATUS, PAYMENT_STATUS_KEYS } from "@/lib/domain";

/**
 * Filtros da lista de indicações.
 *
 * Tudo vive na URL (`?status=SOLD&campaign=...`), então o filtro sobrevive ao
 * recarregar a página e pode ser compartilhado por link com um colega.
 */
export function LeadFilters({
  campaigns,
}: {
  campaigns: Array<{ id: string; title: string }>;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`/admin/leads?${next.toString()}`));
  };

  const hasFilters = ["q", "status", "payment", "campaign"].some((key) =>
    params.get(key),
  );

  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="search"
          defaultValue={params.get("q") ?? ""}
          onChange={(event) => setParam("q", event.target.value)}
          placeholder="Buscar por nome, telefone, CPF, ID ou código do indicador"
          className="field pl-9"
          aria-label="Buscar indicações"
        />
      </div>

      <select
        className="field w-auto"
        defaultValue={params.get("status") ?? ""}
        onChange={(event) => setParam("status", event.target.value)}
        aria-label="Filtrar por situação do lead"
      >
        <option value="">Todas as situações</option>
        {LEAD_STATUS_KEYS.map((key) => (
          <option key={key} value={key}>
            {LEAD_STATUS[key].label}
          </option>
        ))}
      </select>

      <select
        className="field w-auto"
        defaultValue={params.get("payment") ?? ""}
        onChange={(event) => setParam("payment", event.target.value)}
        aria-label="Filtrar por situação do benefício"
      >
        <option value="">Todos os benefícios</option>
        {PAYMENT_STATUS_KEYS.map((key) => (
          <option key={key} value={key}>
            {PAYMENT_STATUS[key].label}
          </option>
        ))}
      </select>

      {campaigns.length > 0 && (
        <select
          className="field w-auto max-w-56"
          defaultValue={params.get("campaign") ?? ""}
          onChange={(event) => setParam("campaign", event.target.value)}
          aria-label="Filtrar por campanha"
        >
          <option value="">Todas as campanhas</option>
          {campaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.title}
            </option>
          ))}
        </select>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={() => startTransition(() => router.replace("/admin/leads"))}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm text-ink-600 hover:bg-ink-100"
        >
          <X className="h-4 w-4" />
          Limpar
        </button>
      )}

      {pending && <Loader2 className="mb-3 h-4 w-4 animate-spin text-ink-400" />}
    </div>
  );
}
