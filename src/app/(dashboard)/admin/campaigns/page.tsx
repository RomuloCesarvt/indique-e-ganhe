import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Megaphone, Pencil } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import prisma from "@/lib/prisma";
import { campaignPhase, LP_TEMPLATES } from "@/lib/domain";
import { formatBRL, formatDate } from "@/lib/format";
import { getBaseUrl, referralPath } from "@/lib/links";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Section,
} from "@/components/ui/primitives";
import { CopyField } from "@/components/ui/CopyField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { CampaignForm } from "./CampaignForm";
import { deleteCampaign } from "./actions";

export const metadata: Metadata = { title: "Campanhas" };

export default async function CampaignsPage() {
  const [campaigns, products, baseUrl] = await Promise.all([
    prisma.campaign.findMany({
      include: {
        product: { include: { plaza: true } },
        _count: { select: { leads: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      include: { plaza: true },
      orderBy: { name: "asc" },
    }),
    getBaseUrl(),
  ]);

  const templateLabel = new Map<string, string>(
    LP_TEMPLATES.map((template) => [template.value, template.label]),
  );

  return (
    <>
      <PageHeader
        title="Campanhas"
        description="Cada campanha tem um link público próprio, um prêmio por venda e um período de vigência. Fora da vigência a página para de aceitar indicações."
      />

      <div className="mb-6">
        <CampaignForm
          products={products.map((product) => ({
            id: product.id,
            name: product.name,
            plazaName: product.plaza.name,
          }))}
        />
      </div>

      <Section
        icon={<Megaphone className="h-4 w-4" strokeWidth={1.9} />}
        title={`${campaigns.length} ${campaigns.length === 1 ? "campanha" : "campanhas"}`}
        description="A mais recente primeiro. Cada uma com o seu link para os corretores divulgarem."
      >
        {campaigns.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="Nenhuma campanha criada"
              description="A campanha é o que os corretores divulgam. Crie uma para gerar o primeiro link de indicação."
            />
          </Card>
        ) : (
          <ul className="space-y-4">
            {campaigns.map((campaign) => {
              const phase = campaignPhase(campaign.startDate, campaign.endDate);
              return (
                <li
                  key={campaign.id}
                  className="overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-soft"
                >
                  {/* Nome, situação e ações */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 bg-sand-50/60 px-5 py-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-forest-900">{campaign.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={phase.tone}>{phase.label}</Badge>
                        <Badge tone="neutral">
                          LP {templateLabel.get(campaign.lpVersion) ?? campaign.lpVersion}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ButtonLink href={`/admin/campaigns/${campaign.id}`} variant="secondary" size="sm">
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Editar
                      </ButtonLink>
                      {campaign._count.leads === 0 && (
                        <form action={deleteCampaign}>
                          <input type="hidden" name="id" value={campaign.id} />
                          <SubmitButton
                            variant="danger"
                            size="sm"
                            pendingLabel="Excluindo..."
                            confirm={`Excluir a campanha "${campaign.title}"?`}
                          >
                            Excluir
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Dados da campanha, cada um com o seu rótulo */}
                  <dl className="grid grid-cols-2 gap-5 px-5 py-4 lg:grid-cols-4">
                    <Info label="Empreendimento">
                      <span className="text-ink-900">{campaign.product.name}</span>
                      <span className="block text-xs text-ink-500">{campaign.product.plaza.name}</span>
                    </Info>
                    <Info label="Benefício por venda">
                      <span className="font-semibold tabular-nums text-forest-900">
                        {formatBRL(campaign.rewardAmountBrl)}
                      </span>
                      <span className="block text-xs text-ink-500">
                        {campaign.buyerDiscountBrl > 0
                          ? `+ ${formatBRL(campaign.buyerDiscountBrl)} de desconto ao comprador`
                          : "sem desconto ao comprador"}
                      </span>
                    </Info>
                    <Info label="Vigência">
                      <span className="text-ink-900">
                        {formatDate(campaign.startDate)} até {formatDate(campaign.endDate)}
                      </span>
                    </Info>
                    <Info label="Indicações">
                      <span className="font-semibold tabular-nums text-forest-900">{campaign._count.leads}</span>
                      {campaign._count.leads > 0 && (
                        <span className="block text-xs text-ink-500">
                          Não pode ser excluída. Para encerrar, edite a data final.
                        </span>
                      )}
                    </Info>
                  </dl>

                  <div className="border-t border-ink-100 px-5 py-3">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                      Link de indicação
                    </p>
                    <CopyField compact value={`${baseUrl}${referralPath(campaign.slug)}`} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}

/** Um dado da campanha com o rótulo em cima. */
function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}
