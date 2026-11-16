import type { Metadata } from "next";
import { ProfilePage } from "@/components/portal/pages";

export const metadata: Metadata = { title: "Meus dados" };

type Props = { params: Promise<{ token: string }> };

export default async function Page({ params }: Props) {
  const { token } = await params;
  return <ProfilePage area="indicador" token={token} />;
}
