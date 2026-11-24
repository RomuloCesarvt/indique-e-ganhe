import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import prisma from "@/lib/prisma";
import { formatPhone } from "@/lib/format";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Section,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { PreRegisterForm } from "./PreRegisterForm";
import { deletePreRegistration, setApproval, setBrokerPlazas } from "./actions";

export const metadata: Metadata = { title: "Corretores" };

export default async function BrokersPage() {
  const [brokers, plazas] = await Promise.all([
    prisma.user.findMany({
      where: { role: "BROKER" },
      include: {
        plazas: { select: { plazaId: true } },
        _count: { select: { leads: true, affiliates: true } },
      },
      orderBy: [{ approved: "asc" }, { createdAt: "desc" }],
    }),
    prisma.plaza.findMany({ orderBy: { name: "asc" } }),
  ]);

  const plazaName = new Map(plazas.map((plaza) => [plaza.id, plaza.name]));
  const pendingCount = brokers.filter((broker) => !broker.approved).length;

  return (
    <>
      <PageHeader
        title="Corretores"
        description="Aprove quem se cadastrou, defina em quais praças cada um atua e cadastre corretores da casa."
      />

      {pendingCount > 0 && (
        <div className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          <b>
            {pendingCount} {pendingCount === 1 ? "corretor aguarda" : "corretores aguardam"}
          </b>{" "}
          homologação. Sem a aprovação eles não conseguem acessar as campanhas.
        </div>
      )}

      <div className="mb-6">
        <PreRegisterForm plazas={plazas} />
      </div>

      <Section
        icon={<Users className="h-4 w-4" strokeWidth={1.9} />}
        title={`${brokers.length} ${brokers.length === 1 ? "corretor" : "corretores"}`}
        description="Quem aguarda aprovação aparece primeiro."
      >
      <Card>
        {brokers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Nenhum corretor ainda"
            description="Cadastre um corretor da casa acima, ou compartilhe o link /cadastro para que eles se inscrevam sozinhos."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Corretor</Th>
                <Th>Praças</Th>
                <Th align="center">Indicações</Th>
                <Th>Situação</Th>
                <Th align="right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {brokers.map((broker) => {
                const isPreRegistration = broker.id.startsWith("pending:");
                const selected = new Set(broker.plazas.map((p) => p.plazaId));

                return (
                  <tr key={broker.id} className="align-top">
                    <Td>
                      <div className="font-medium text-ink-900">
                        {broker.name ?? "Sem nome"}
                      </div>
                      <div className="text-xs text-ink-500">{broker.email}</div>
                      {broker.phone && (
                        <div className="text-xs text-ink-500">
                          {formatPhone(broker.phone)}
                        </div>
                      )}
                      {broker.creci && (
                        <div className="text-xs text-ink-500">CRECI {broker.creci}</div>
                      )}
                    </Td>

                    <Td>
                      {selected.size === 0 ? (
                        <Badge tone="warning">Nenhuma praça</Badge>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {[...selected].map((id) => (
                            <Badge key={id} tone="neutral">
                              <MapPin className="h-3 w-3" strokeWidth={2} />
                              {plazaName.get(id) ?? "?"}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {plazas.length > 0 && (
                        <details className="group mt-1.5">
                          <summary className="cursor-pointer text-xs font-medium text-brand-700 hover:underline">
                            Editar praças
                          </summary>
                          <form
                            action={setBrokerPlazas}
                            className="mt-2 rounded-lg border border-ink-200 bg-ink-50 p-3"
                          >
                            <input
                              type="hidden"
                              name="userId"
                              value={broker.id}
                            />
                            <div className="flex flex-col gap-1.5">
                              {plazas.map((plaza) => (
                                <label
                                  key={plaza.id}
                                  className="flex cursor-pointer items-center gap-2 text-sm text-ink-700"
                                >
                                  <input
                                    type="checkbox"
                                    name="plazaIds"
                                    value={plaza.id}
                                    defaultChecked={selected.has(plaza.id)}
                                    className="accent-brand-600"
                                  />
                                  {plaza.name}
                                </label>
                              ))}
                            </div>
                            <div className="mt-3">
                              <SubmitButton size="sm">Salvar praças</SubmitButton>
                            </div>
                          </form>
                        </details>
                      )}
                    </Td>

                    <Td align="center">
                      <span className="font-medium tabular-nums text-ink-900">
                        {broker._count.leads}
                      </span>
                      {broker._count.affiliates > 0 && (
                        <Link
                          href={`/admin/rede?aba=pessoas&corretor=${encodeURIComponent(broker.id)}`}
                          className="text-xs font-medium text-brand-700 hover:underline"
                        >
                          Ver rede ({broker._count.affiliates})
                        </Link>
                      )}
                    </Td>

                    <Td>
                      {isPreRegistration ? (
                        <Badge
                          tone="info"
                          title="Registro criado pelo admin; falta a pessoa criar a senha em /cadastro."
                        >
                          Aguardando 1º acesso
                        </Badge>
                      ) : broker.approved ? (
                        <Badge tone="success">Aprovado</Badge>
                      ) : (
                        <Badge tone="warning">Pendente</Badge>
                      )}
                    </Td>

                    <Td align="right">
                      {isPreRegistration ? (
                        <form action={deletePreRegistration}>
                          <input type="hidden" name="id" value={broker.id} />
                          <SubmitButton
                            variant="danger"
                            size="sm"
                            confirm="Excluir este pré-cadastro?"
                            pendingLabel="Excluindo..."
                          >
                            Excluir
                          </SubmitButton>
                        </form>
                      ) : (
                        <form action={setApproval}>
                          <input type="hidden" name="id" value={broker.id} />
                          <input
                            type="hidden"
                            name="approved"
                            value={String(!broker.approved)}
                          />
                          <SubmitButton
                            variant={broker.approved ? "danger" : "primary"}
                            size="sm"
                            confirm={
                              broker.approved
                                ? "Revogar o acesso deste corretor? Os links dele param de funcionar para novas indicações."
                                : undefined
                            }
                          >
                            {broker.approved ? "Revogar acesso" : "Aprovar"}
                          </SubmitButton>
                        </form>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
      </Section>
    </>
  );
}
