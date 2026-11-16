import { requireBroker } from "@/lib/auth";

/** Somente corretores aprovados entram aqui. */
export default async function BrokerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireBroker();
  return <>{children}</>;
}
