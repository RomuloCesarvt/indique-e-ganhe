import type { Metadata } from "next";
import { SharePage } from "@/components/portal/pages";

export const metadata: Metadata = { title: "Indicar agora" };

type Props = { params: Promise<{ token: string }> };

export default async function Page({ params }: Props) {
  const { token } = await params;
  return <SharePage area="indicador" token={token} />;
}
