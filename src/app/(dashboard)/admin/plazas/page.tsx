import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import prisma from "@/lib/prisma";
import {
  Card,
  EmptyState,
  Field,
  PageHeader,
  Section,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { FormPanel } from "@/components/ui/FormPanel";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { createPlaza, deletePlaza } from "./actions";

export const metadata: Metadata = { title: "Praças" };

export default async function PlazasPage() {
  const plazas = await prisma.plaza.findMany({
    include: {
      _count: { select: { products: true, users: true } },
      products: { select: { campaigns: { select: { _count: { select: { leads: true } } } } } },
    },
    orderBy: { name: "asc" },
  });

  const leadsOf = (plaza: (typeof plazas)[number]) =>
    plaza.products.reduce(
      (sum, product) => sum + product.campaigns.reduce((inner, campaign) => inner + campaign._count.leads, 0),
      0,
    );

  return (
    <>
      <PageHeader
        title="Praças"
        description="As cidades onde a Moura Leite atua. Toda a estrutura começa aqui: praça → produto (loteamento) → campanha."
      />

      <FormPanel
        title="Nova praça"
        description="Use o nome da cidade, como aparece para o público."
        submitLabel="Adicionar praça"
        pendingLabel="Adicionando..."
        action={createPlaza}
        layout="inline"
      >
        <Field label="Nome da praça" className="flex-1">
          <input
            type="text"
            name="name"
            className="field"
            placeholder="Tatuí"
            required
          />
        </Field>
      </FormPanel>

      <Section
        icon={<MapPin className="h-4 w-4" strokeWidth={1.9} />}
        title={`${plazas.length} ${plazas.length === 1 ? "praça cadastrada" : "praças cadastradas"}`}
        description="Quantos empreendimentos e corretores cada cidade tem."
      >
      <Card>
        {plazas.length === 0 ? (
          <EmptyState
            icon={<MapPin className="h-5 w-5" />}
            title="Nenhuma praça cadastrada"
            description="Comece pela cidade do primeiro loteamento. Depois cadastre o produto e a campanha."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Praça</Th>
                <Th align="center">Produtos</Th>
                <Th align="center">Corretores</Th>
                <Th align="right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {plazas.map((plaza) => (
                <tr key={plaza.id}>
                  <Td className="font-medium text-ink-900">{plaza.name}</Td>
                  <Td align="center" className="tabular-nums">
                    {plaza._count.products}
                  </Td>
                  <Td align="center" className="tabular-nums">
                    {plaza._count.users}
                  </Td>
                  <Td align="right">
                    {leadsOf(plaza) > 0 ? (
                      <span className="text-xs text-ink-500">
                        Tem {leadsOf(plaza)} {leadsOf(plaza) === 1 ? "indicação" : "indicações"}: não pode ser excluída
                      </span>
                    ) : (
                      <form action={deletePlaza}>
                        <input type="hidden" name="id" value={plaza.id} />
                        <SubmitButton
                          variant="danger"
                          size="sm"
                          pendingLabel="Excluindo..."
                          confirm={
                            plaza._count.products > 0
                              ? `Excluir "${plaza.name}"? Os ${plaza._count.products} produtos desta praça e as campanhas deles também serão apagados.`
                              : `Excluir a praça "${plaza.name}"?`
                          }
                        >
                          Excluir
                        </SubmitButton>
                      </form>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
      </Section>
    </>
  );
}
