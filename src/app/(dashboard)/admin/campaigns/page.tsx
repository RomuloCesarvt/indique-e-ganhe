import type { Metadata } from "next";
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
  TableWrap,
  Td,
  Th,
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

      <Card>
        {campaigns.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="h-5 w-5" />}
            title="Nenhuma campanha criada"
            description="A campanha é o que os corretores divulgam. Crie uma para gerar o primeiro link de indicação."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Campanha</Th>
                <Th>Produto</Th>
                <Th align="right">Benefício</Th>
                <Th>Vigência</Th>
                <Th align="center">Indicações</Th>
                <Th align="right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => {
                const phase = campaignPhase(campaign.startDate, campaign.endDate);
                return (
                  <tr key={campaign.id} className="align-top">
                    <Td>
                      <div className="font-medium text-ink-900">
                        {campaign.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={phase.tone}>{phase.label}</Badge>
                        <Badge tone="neutral">
                          LP {templateLabel.get(campaign.lpVersion) ?? campaign.lpVersion}
                        </Badge>
                      </div>
                      <div className="mt-2 max-w-xs">
                        <CopyField
                          compact
                          value={`${baseUrl}${referralPath(campaign.slug)}`}
                        />
                      </div>
                    </Td>

                    <Td>
                      <div className="text-ink-900">{campaign.product.name}</div>
                      <div className="text-xs text-ink-500">
                        {campaign.product.plaza.name}
                      </div>
                    </Td>

                    <Td align="right" className="whitespace-nowrap tabular-nums">
                      <div className="font-semibold text-forest-900">
                        {formatBRL(campaign.rewardAmountBrl)}
                      </div>
                      <div className="text-xs text-ink-500">
                        {campaign.buyerDiscountBrl > 0
                          ? `+ ${formatBRL(campaign.buyerDiscountBrl)} desc.`
                          : "sem desconto"}
                      </div>
                    </Td>

                    <Td className="whitespace-nowrap text-xs">
                      {formatDate(campaign.startDate)}
                      <br />
                      até {formatDate(campaign.endDate)}
                    </Td>

                    <Td align="center">
                      <span className="font-medium tabular-nums text-ink-900">
                        {campaign._count.leads}
                      </span>
                    </Td>

                    <Td align="right">
                      <div className="flex flex-col items-end gap-2">
                        <ButtonLink href={`/admin/campaigns/${campaign.id}`} variant="secondary" size="sm">
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Editar
                        </ButtonLink>
                        {campaign._count.leads > 0 ? (
                          <span className="max-w-[11rem] text-right text-xs text-ink-500">
                            Tem indicações: não pode ser excluída. Para encerrar, edite a data final.
                          </span>
                        ) : (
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
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </>
  );
}
