import type { Metadata } from "next";
import { PortalLayout } from "@/components/portal/pages";

export const metadata: Metadata = {
  title: { default: "Meu painel", template: "%s | Indique e Ganhe" },
  robots: { index: false, follow: false },
};

type Props = { children: React.ReactNode; params: Promise<{ token: string }> };

export default async function Layout({ children, params }: Props) {
  const { token } = await params;
  return (
    <PortalLayout area="indicador" token={token}>
      {children}
    </PortalLayout>
  );
}
