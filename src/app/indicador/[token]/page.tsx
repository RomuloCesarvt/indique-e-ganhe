import type { Metadata } from "next";
import { OverviewPage } from "@/components/portal/pages";

export const metadata: Metadata = { title: "Meu painel" };

type Props = { params: Promise<{ token: string }> };

export default async function Page({ params }: Props) {
  const { token } = await params;
  return <OverviewPage area="indicador" token={token} />;
}
