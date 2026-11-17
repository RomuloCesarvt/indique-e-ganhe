import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/AuthLayout";
import prisma from "@/lib/prisma";
import { endOfDay } from "@/lib/domain";
import { IndicarForm, type CampaignOption } from "./IndicarForm";

export const metadata: Metadata = { title: "Quero indicar" };
export const dynamic = "force-dynamic";

const HIGHLIGHTS = [
  "Escolha o loteamento e indique em menos de um minuto.",
  "Você recebe o benefício no PIX quando a venda for validada.",
  "Quem você indica ganha desconto na compra do lote.",
];

/**
 * Cadastro de quem quer indicar: a pessoa se identifica, escolhe um dos
 * loteamentos com campanha aberta e informa quem está indicando. Ao escolher,
 * o prêmio, o desconto e a metragem daquele loteamento já aparecem.
 */
export default async function IndicatePage({
  searchParams,
}: {
  searchParams: Promise<{ campanha?: string }>;
}) {
  const { campanha } = await searchParams;
  const now = new Date();

  const campaigns = await prisma.campaign.findMany({
    where: { startDate: { lte: now } },
    include: { product: { include: { plaza: true } } },
    orderBy: [{ product: { plaza: { name: "asc" } } }, { title: "asc" }],
  });

  const options: CampaignOption[] = campaigns
    .filter((campaign) => now <= endOfDay(campaign.endDate))
    .map((campaign) => ({
      id: campaign.id,
      slug: campaign.slug,
      plaza: campaign.product.plaza.name,
      product: campaign.product.name,
      reward: campaign.rewardAmountBrl,
      discount: campaign.buyerDiscountBrl,
      lotSizeM2: campaign.product.lotSizeM2,
    }));

  return (
    <AuthLayout
      title="Quero indicar"
      subtitle="Escolha o loteamento, informe seus dados e quem você quer indicar."
      highlights={HIGHLIGHTS}
      footer={
        <p className="text-sm text-ink-500">
          Já indicou antes?{" "}
          <Link href="/indicador" className="font-medium text-brand-700 hover:underline">
            Acesse a área do indicador
          </Link>
          .
        </p>
      }
    >
      {options.length === 0 ? (
        <p className="rounded-lg bg-sand-100 p-4 text-sm text-ink-600">
          Não há campanhas abertas no momento. Volte em breve.
        </p>
      ) : (
        <IndicarForm
          campaigns={options}
          initialSlug={options.some((option) => option.slug === campanha) ? campanha : undefined}
        />
      )}
    </AuthLayout>
  );
}
