import type { Metadata } from "next";
import { GuidePage } from "@/components/portal/pages";

export const metadata: Metadata = { title: "Como indicar" };

type Props = { params: Promise<{ token: string }> };

export default async function Page({ params }: Props) {
  const { token } = await params;
  return <GuidePage area="indicador" token={token} />;
}
