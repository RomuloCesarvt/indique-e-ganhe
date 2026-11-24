import { ExternalLink, MessageCircle, Trash2 } from "lucide-react";
import { accessMessage, networkKindLabel, whatsappTo, type NetworkKind } from "@/lib/network";
import { CopyField } from "@/components/ui/CopyField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { cx } from "@/components/ui/primitives";
import { deleteAffiliate } from "./actions";

export type NetworkMember = {
  kind: NetworkKind;
  id: string;
  name: string;
  code: string;
  phone: string | null;
  /** Linha de contexto: "Comprou no X", "Influenciador · @perfil"... */
  detail: string | null;
  hasPix: boolean;
  leads: Array<{ status: string }>;
  areaUrl: string;
};

const ACCENT: Record<NetworkKind, string> = {
  CLIENTE: "bg-forest-700",
  PARCEIRO: "bg-sun-500",
  INDICADOR: "bg-coral-500",
};

/**
 * Cartão de uma pessoa da rede do corretor, com o que ele mais faz no dia a
 * dia: mandar o acesso pelo WhatsApp e conferir como a área aparece para ela.
 */
export function MemberCard({
  member,
  brokerName,
}: {
  member: NetworkMember;
  brokerName: string;
}) {
  const sold = member.leads.filter((lead) => lead.status === "SOLD").length;
  const initials = member.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <article className="flex flex-col rounded-2xl border border-ink-300/80 bg-white p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <span
          className={cx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white",
            ACCENT[member.kind],
          )}
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-forest-900">{member.name}</p>
          <p className="text-xs text-ink-500">
            {networkKindLabel(member.kind)} · <span className="font-mono">{member.code}</span>
          </p>
          {member.detail && (
            <p className="mt-0.5 truncate text-xs text-ink-500">{member.detail}</p>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-sand-100/70 p-3 text-center">
        <div>
          <dt className="text-[11px] text-ink-500">Indicações</dt>
          <dd className="font-display text-lg text-forest-900">{member.leads.length}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-500">Vendas</dt>
          <dd className="font-display text-lg text-forest-900">{sold}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-500">PIX</dt>
          <dd
            className={cx(
              "mt-1.5 text-xs font-semibold",
              member.hasPix ? "text-forest-700" : "text-sun-700",
            )}
          >
            {member.hasPix ? "Cadastrado" : "Pendente"}
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-2.5">
        <CopyField value={member.areaUrl} compact />
        <div className="flex flex-wrap items-center gap-2">
          {member.phone && (
            <a
              href={whatsappTo(
                member.phone,
                accessMessage(member.kind, member.name, brokerName, member.areaUrl),
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-forest-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-forest-800"
            >
              <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
              Enviar acesso
            </a>
          )}
          <a
            href={member.areaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-forest-800 ring-1 ring-inset ring-ink-300 transition-colors hover:bg-sand-100"
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
            Ver área
          </a>
          {member.kind !== "INDICADOR" && (
            <form action={deleteAffiliate} className="ml-auto">
              <input type="hidden" name="id" value={member.id} />
              <SubmitButton
                variant="ghost"
                size="sm"
                pendingLabel="Removendo..."
                confirm={`Remover ${member.name} da sua rede? A área e os links deixam de funcionar; as indicações já feitas continuam registradas.`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                <span className="sr-only">Remover</span>
              </SubmitButton>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}
