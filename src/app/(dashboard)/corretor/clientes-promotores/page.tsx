import type { Metadata } from "next";
import { GraduationCap, MessageSquarePlus, Users } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { campaignPhase } from "@/lib/domain";
import { formatPhone } from "@/lib/format";
import { affiliateAreaPath, getBaseUrl, referrerAreaPath } from "@/lib/links";
import { Card, EmptyState, Field, PageHeader, Section, Tabs } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Disclosure } from "@/components/ui/Disclosure";
import { FormPanel } from "@/components/ui/FormPanel";
import { createAffiliate, registerClientIndication } from "../rede/actions";
import { MemberCard } from "../rede/MemberCard";

export const metadata: Metadata = { title: "Clientes promotores" };

/**
 * Clientes que indicam, em duas abas:
 *  - Clientes promotores: ganham link próprio e uma área para indicar sempre;
 *  - Indicações avulsas: o cliente contou de alguém numa conversa e o corretor
 *    registra os dois de uma vez; o cliente acompanha pela área de indicador.
 */
export default async function ClientPromotersPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  const { aba } = await searchParams;
  const tab = aba === "avulsas" ? "avulsas" : "promotores";
  const user = await requireBroker();

  const [clients, products, campaigns, referrers, baseUrl] = await Promise.all([
    prisma.affiliate.findMany({
      where: { userId: user.id, type: "CLIENTE" },
      include: {
        purchasedProduct: { select: { name: true } },
        leads: { select: { status: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { plazaId: { in: user.plazaIds } },
      include: { plaza: true },
      orderBy: { name: "asc" },
    }),
    prisma.campaign.findMany({
      where: { product: { plazaId: { in: user.plazaIds } } },
      include: { product: true },
      orderBy: { title: "asc" },
    }),
    prisma.referrer.findMany({
      where: { leads: { some: { brokerId: user.id } } },
      include: { leads: { where: { brokerId: user.id }, select: { status: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    getBaseUrl(),
  ]);

  const activeCampaigns = campaigns.filter(
    (campaign) => campaignPhase(campaign.startDate, campaign.endDate).phase === "active",
  );

  return (
    <>
      <PageHeader
        eyebrow="Sua rede"
        title="Clientes promotores"
        description="Quem já comprou conhece o produto por dentro e indica com confiança."
        action={
          <ButtonLink href="/corretor/como-indicar" variant="secondary">
            <GraduationCap className="h-4 w-4" strokeWidth={1.9} />
            Como indicar
          </ButtonLink>
        }
      />

      <Tabs
        items={[
          {
            label: "Clientes promotores",
            href: "/corretor/clientes-promotores",
            active: tab === "promotores",
            count: clients.length,
          },
          {
            label: "Indicações avulsas",
            href: "/corretor/clientes-promotores?aba=avulsas",
            active: tab === "avulsas",
            count: referrers.length,
          },
        ]}
      />

      {/* ============================================== Clientes promotores */}
      {tab === "promotores" && (
        <>
          <Disclosure label="Cadastrar cliente promotor" defaultOpen={clients.length === 0}>
            <FormPanel
              title="Novo cliente promotor"
              description="Nome e WhatsApp bastam. Depois é só tocar em “Enviar acesso” no cartão dele."
              submitLabel="Cadastrar cliente promotor"
              pendingLabel="Cadastrando..."
              action={createAffiliate}
            >
              <input type="hidden" name="type" value="CLIENTE" />
              <Field label="Nome do cliente">
                <input type="text" name="name" className="field" placeholder="Marina Toledo" required />
              </Field>
              <Field label="WhatsApp">
                <input type="tel" name="phone" className="field" placeholder="(14) 99999-9999" required />
              </Field>
              <Field label="Onde comprou" hint="Aparece na área dele como argumento.">
                <select name="purchasedProductId" className="field" defaultValue="">
                  <option value="">Não informar</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {product.plaza.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Chave PIX (opcional)">
                <input type="text" name="pixKey" className="field" placeholder="CPF, e-mail ou celular" />
              </Field>
              <Field label="E-mail (opcional)" className="sm:col-span-2">
                <input type="email" name="email" className="field" />
              </Field>
            </FormPanel>
          </Disclosure>

          <Section
            title="Seus clientes promotores"
            description="Cada um tem link próprio, QR code, mensagens prontas e acompanha as indicações pela área dele."
          >
            {clients.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="Nenhum cliente promotor ainda"
                  description="Comece pelos clientes mais satisfeitos: eles são os que mais indicam."
                />
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {clients.map((client) => (
                  <MemberCard
                    key={client.id}
                    brokerName={user.name}
                    member={{
                      kind: "CLIENTE",
                      id: client.id,
                      name: client.name,
                      code: client.code,
                      phone: client.phone,
                      detail: [
                        client.purchasedProduct ? `Comprou no ${client.purchasedProduct.name}` : null,
                        client.phone ? formatPhone(client.phone) : null,
                      ]
                        .filter(Boolean)
                        .join(" · "),
                      hasPix: Boolean(client.pixKey),
                      leads: client.leads,
                      areaUrl: `${baseUrl}${affiliateAreaPath(client.accessToken)}`,
                    }}
                  />
                ))}
              </div>
            )}
          </Section>
        </>
      )}

      {/* ============================================== Indicações avulsas */}
      {tab === "avulsas" && (
        <>
          <Disclosure label="Registrar indicação de cliente" defaultOpen={referrers.length === 0}>
            <FormPanel
              title="Nova indicação de cliente"
              description="O cliente contou de alguém interessado? Registre os dois. Quem indicou recebe o benefício se a venda for validada."
              submitLabel="Registrar indicação"
              pendingLabel="Registrando..."
              action={registerClientIndication}
            >
              <Field label="Campanha" className="sm:col-span-2">
                <select name="campaignId" className="field" required defaultValue="">
                  <option value="" disabled>
                    {activeCampaigns.length ? "Selecione" : "Nenhuma campanha vigente"}
                  </option>
                  {activeCampaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.product.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quem indicou">
                <input type="text" name="referrerName" className="field" placeholder="Nome do cliente" required />
              </Field>
              <Field label="WhatsApp de quem indicou">
                <input type="tel" name="referrerPhone" className="field" placeholder="(14) 99999-9999" required />
              </Field>
              <Field label="Pessoa indicada">
                <input type="text" name="leadName" className="field" placeholder="Nome e sobrenome" required />
              </Field>
              <Field label="WhatsApp da pessoa indicada">
                <input type="tel" name="leadPhone" className="field" placeholder="(14) 99999-9999" required />
              </Field>
              <Field label="Chave PIX de quem indicou (opcional)" className="sm:col-span-2">
                <input type="text" name="referrerPix" className="field" placeholder="CPF, e-mail ou celular" />
              </Field>
            </FormPanel>
          </Disclosure>

          <Section
            title="Indicadores avulsos"
            description="Clientes que indicaram sem ter link próprio. Envie a área para eles acompanharem até o PIX."
          >
            {referrers.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<MessageSquarePlus className="h-5 w-5" />}
                  title="Nenhuma indicação registrada"
                  description="Quando você registrar uma indicação de cliente, quem indicou aparece aqui."
                />
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {referrers.map((referrer) => (
                  <MemberCard
                    key={referrer.id}
                    brokerName={user.name}
                    member={{
                      kind: "INDICADOR",
                      id: referrer.id,
                      name: referrer.name,
                      code: referrer.code,
                      phone: referrer.phone,
                      detail: formatPhone(referrer.phone),
                      hasPix: Boolean(referrer.pixKey),
                      leads: referrer.leads,
                      areaUrl: `${baseUrl}${referrerAreaPath(referrer.accessToken)}`,
                    }}
                  />
                ))}
              </div>
            )}
          </Section>
        </>
      )}
    </>
  );
}
