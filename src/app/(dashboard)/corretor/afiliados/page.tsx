import type { Metadata } from "next";
import { BookOpen, GraduationCap, Megaphone, QrCode, Store } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { formatPhone } from "@/lib/format";
import { affiliateAreaPath, getBaseUrl } from "@/lib/links";
import { PARTNER_SEGMENT, PARTNER_SEGMENT_KEYS, partnerSegment } from "@/lib/network";
import { Card, EmptyState, Field, PageHeader, Section } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Disclosure } from "@/components/ui/Disclosure";
import { FormPanel } from "@/components/ui/FormPanel";
import { createAffiliate } from "../rede/actions";
import { MemberCard } from "../rede/MemberCard";

export const metadata: Metadata = { title: "Meus afiliados" };

/** O que a área do afiliado entrega — explica ao corretor por que cadastrar. */
const AFFILIATE_AREA = [
  {
    icon: BookOpen,
    title: "Apresentação do produto",
    text: "Quem é a Moura Leite, os empreendimentos e para quem indicar.",
  },
  {
    icon: Megaphone,
    title: "Textos por segmento",
    text: "Legendas para influenciador, mensagens para comércio e imobiliária.",
  },
  {
    icon: QrCode,
    title: "Links e QR code",
    text: "Um link por empreendimento, prontos para post, balcão ou cartaz.",
  },
];

/**
 * Afiliados: comércios, influenciadores e imobiliárias. Diferente do cliente
 * promotor, o afiliado não comprou e não conhece o produto — a área dele
 * existe para apresentar antes de pedir a indicação.
 */
export default async function AffiliatesPage() {
  const user = await requireBroker();

  const [affiliates, baseUrl] = await Promise.all([
    prisma.affiliate.findMany({
      where: { userId: user.id, type: "PARCEIRO" },
      include: { leads: { select: { status: true } } },
      orderBy: { createdAt: "desc" },
    }),
    getBaseUrl(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Sua rede"
        title="Meus afiliados"
        description="Comércios, influenciadores e imobiliárias que divulgam os empreendimentos sem ter comprado."
        action={
          <ButtonLink href="/corretor/como-indicar" variant="secondary">
            <GraduationCap className="h-4 w-4" strokeWidth={1.9} />
            Como indicar
          </ButtonLink>
        }
      />

      <Disclosure label="Cadastrar afiliado" defaultOpen={affiliates.length === 0}>
        <FormPanel
          title="Novo afiliado"
          description="O segmento define os textos prontos que o afiliado recebe na área dele."
          submitLabel="Cadastrar afiliado"
          pendingLabel="Cadastrando..."
          action={createAffiliate}
        >
          <input type="hidden" name="type" value="PARCEIRO" />
          <Field label="Nome ou estabelecimento">
            <input type="text" name="name" className="field" placeholder="Empório Tatuí" required />
          </Field>
          <Field label="Segmento">
            <select name="segment" className="field" defaultValue="COMERCIO">
              {PARTNER_SEGMENT_KEYS.map((key) => (
                <option key={key} value={key}>
                  {PARTNER_SEGMENT[key].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="WhatsApp">
            <input type="tel" name="phone" className="field" placeholder="(14) 99999-9999" required />
          </Field>
          <Field label="Instagram ou site (opcional)">
            <input type="text" name="handle" className="field" placeholder="@perfil" />
          </Field>
          <Field label="Chave PIX (opcional)">
            <input type="text" name="pixKey" className="field" placeholder="CNPJ, CPF, e-mail ou celular" />
          </Field>
          <Field label="E-mail (opcional)">
            <input type="email" name="email" className="field" />
          </Field>
        </FormPanel>
      </Disclosure>

      <Section
        title={`Seus afiliados (${affiliates.length})`}
        description="Toque em “Enviar acesso” para mandar a área pelo WhatsApp, ou em “Ver área” para conferir o que ele vê."
      >
        {affiliates.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="Nenhum afiliado ainda"
              description="Pense em quem conversa com muita gente na sua cidade: lojas, salões, academias e perfis locais."
            />
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {affiliates.map((affiliate) => (
              <MemberCard
                key={affiliate.id}
                brokerName={user.name}
                member={{
                  kind: "PARCEIRO",
                  id: affiliate.id,
                  name: affiliate.name,
                  code: affiliate.code,
                  phone: affiliate.phone,
                  detail: [
                    PARTNER_SEGMENT[partnerSegment(affiliate.segment)].label,
                    affiliate.handle,
                    affiliate.phone ? formatPhone(affiliate.phone) : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  hasPix: Boolean(affiliate.pixKey),
                  leads: affiliate.leads,
                  areaUrl: `${baseUrl}${affiliateAreaPath(affiliate.accessToken)}`,
                }}
              />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="O que seu afiliado recebe"
        description="O afiliado não conhece o produto, então a área dele apresenta tudo antes de pedir a indicação."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {AFFILIATE_AREA.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex gap-4 rounded-2xl border border-ink-200/70 bg-white p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sun-100 text-sun-700">
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="font-semibold text-forest-900">{item.title}</p>
                  <p className="mt-1 text-sm text-ink-600">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}
