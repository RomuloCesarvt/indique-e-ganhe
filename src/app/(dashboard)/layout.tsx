import { AppShell } from "@/components/AppShell";
import { getLogoSrc } from "@/components/Logo";
import { getIegLogoSrc } from "@/components/IndiqueGanheLogo";
import { requireUser } from "@/lib/auth";
import { isDemoLoginEnabled } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <AppShell
      role={user.role}
      userName={user.name}
      userEmail={user.email}
      logoSrc={getLogoSrc()}
      iegLogoSrc={getIegLogoSrc()}
      demoEnabled={isDemoLoginEnabled()}
    >
      {children}
    </AppShell>
  );
}
