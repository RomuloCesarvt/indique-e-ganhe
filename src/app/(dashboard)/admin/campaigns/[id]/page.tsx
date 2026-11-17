import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import prisma from "@/lib/prisma";
import { campaignPhase } from "@/lib/domain";
import { Badge, Card, CardBody, PageHeader } from "@/components/ui/primitives";
import { EditCampaignForm } from "./EditCampaignForm";

export const metadata: Metadata = { title: "Editar campanha" };

/** `AAAA-MM-DD` no mesmo fuso em que as datas foram gravadas (meia-noite local do servidor). */
function toInputDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: { product: { include: { plaza: true } }, _count: { select: { leads: true } } },
  });
  if (!campaign) notFound();

  const phase = campaignPhase(campaign.startDate, campaign.endDate);

  return (
    <>
      <Link
        href="/admin/campaigns"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:text-forest-900"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        Voltar para campanhas
      </Link>

      <PageHeader
        title="Editar campanha"
        description={`${campaign.product.name} · ${campaign.product.plaza.name}. O endereço /indique/${campaign.slug} e o empreendimento não mudam, para não quebrar links já divulgados.`}
        action={<Badge tone={phase.tone}>{phase.label}</Badge>}
      />

      <Card>
        <CardBody>
          <EditCampaignForm
            campaign={{
              id: campaign.id,
              title: campaign.title,
              rewardAmountBrl: campaign.rewardAmountBrl,
              buyerDiscountBrl: campaign.buyerDiscountBrl,
              startDate: toInputDate(campaign.startDate),
              endDate: toInputDate(campaign.endDate),
              lpVersion: campaign.lpVersion,
              leadCount: campaign._count.leads,
            }}
          />
        </CardBody>
      </Card>
    </>
  );
}
