import { Badge } from "@/components/ui/primitives";
import { InlineBar } from "@/components/ui/charts";
import { formatBRLShort } from "@/lib/format";
import { networkKindLabel, type NetworkKind } from "@/lib/network";
import type { NetworkMemberRow } from "@/lib/network-stats";

/** Mesmas cores usadas na lista de indicações, para o tipo ser reconhecível. */
const KIND_TONE: Record<NetworkKind, "success" | "warning" | "danger"> = {
  CLIENTE: "success",
  PARCEIRO: "warning",
  INDICADOR: "danger",
};

export function KindBadge({ kind }: { kind: NetworkKind }) {
  return <Badge tone={KIND_TONE[kind]}>{networkKindLabel(kind)}</Badge>;
}

/** Ranking de quem mais gera vendas na rede, com o corretor responsável. */
export function TopMembers({
  members,
  limit = 5,
}: {
  /** Já ordenados (ver `rankMembers`). */
  members: NetworkMemberRow[];
  limit?: number;
}) {
  const top = members.slice(0, limit);
  const max = Math.max(...top.map((member) => member.totals.leads), 1);

  if (top.length === 0) {
    return (
      <p className="px-6 py-10 text-center text-sm text-ink-500">
        Ninguém da rede indicou ainda.
      </p>
    );
  }

  return (
    <ol className="divide-y divide-ink-100">
      {top.map((member, index) => (
        <li key={`${member.kind}-${member.id}`} className="flex items-center gap-4 px-6 py-3.5">
          <span className="w-5 font-display text-xl text-ink-300">{index + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-medium text-forest-900">{member.name}</p>
              <KindBadge kind={member.kind} />
            </div>
            <p className="truncate text-xs text-ink-500">
              {member.brokers.length
                ? `Corretor: ${member.brokers.map((broker) => broker.name).join(", ")}`
                : "Sem corretor (indicou pela página)"}
            </p>
            <div className="mt-1.5 max-w-48">
              <InlineBar value={member.totals.leads} max={max} />
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold tabular-nums text-forest-900">
              {member.totals.sold} {member.totals.sold === 1 ? "venda" : "vendas"}
            </p>
            <p className="text-xs tabular-nums text-ink-500">
              {member.totals.leads} indicações ·{" "}
              {formatBRLShort(member.totals.owed + member.totals.awarded)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
