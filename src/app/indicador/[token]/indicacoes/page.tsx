import type { Metadata } from "next";
import { LeadsPage } from "@/components/portal/pages";

export const metadata: Metadata = { title: "Minhas indicações" };

type Props = { params: Promise<{ token: string }> };

export default async function Page({ params }: Props) {
  const { token } = await params;
  return <LeadsPage area="indicador" token={token} />;
}
