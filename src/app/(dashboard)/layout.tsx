import { AppShell } from "@/components/AppShell";
import { getLogoSrc } from "@/components/Logo";
import { getIegLogoSrc } from "@/components/IndiqueGanheLogo";
import { requireUser } from "@/lib/auth";
import { isDemoLoginEnabled } from "@/lib/session";
import { getAdminNotifications } from "@/lib/notifications";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  // Sino do topo: só o admin tem pendências para resolver.
  const notifications = user.role === "ADMIN" ? await getAdminNotifications() : null;

  return (
    <AppShell
      notifications={notifications}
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
