import type { Metadata } from "next";
import Link from "next/link";
import {
  CircleCheck,
  Download,
  ExternalLink,
  Handshake,
  HeartHandshake,
  Compass,
  MapPin,
  Megaphone,
  TrendingUp,
  ListFilter,
  Store,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { formatBRL, formatDate, formatPhone } from "@/lib/format";
import { affiliateAreaPath, getBaseUrl, referrerAreaPath } from "@/lib/links";
import {
  countByKind,
  filterMembers,
  getNetworkPanel,
  type KindCount,
  originBarItems,
  rankMembers,
  type NetworkFilter,
} from "@/lib/network-stats";
import {
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  Section,
  TableWrap,
  Tabs,
  Td,
  Th,
  cx,
} from "@/components/ui/primitives";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BarList, InlineBar, StatCard } from "@/components/ui/charts";
import { KindBadge, TopMembers } from "./TopMembers";

export const metadata: Metadata = { title: "Rede de indicação" };

type PageParams = NetworkFilter & { aba?: string };

/**
 * Visão do administrador sobre toda a rede: clientes promotores, afiliados e
 * indicadores avulsos, de qual corretor é cada um, os dados de contato e
 * pagamento, e quanto cada pessoa gera.
 *
 * Três abas, uma pergunta por aba:
 *  - Resumo: como a rede está indo?
 *  - Por corretor: quem está construindo rede?
 *  - Pessoas: quem é quem, e como falo/pago cada um?
 */
export default async function NetworkAdminPage({
  searchParams,
}: {
  searchParams: Promise<PageParams>;
}) {
  const { aba, ...filter } = await searchParams;
  const tab = aba === "corretores" || aba === "pessoas" || aba === "contagem" ? aba : "resumo";

  const [panel, baseUrl] = await Promise.all([getNetworkPanel(), getBaseUrl()]);
  const { totals } = panel;

  const ranked = rankMembers(panel.members);
  const filtered = rankMembers(filterMembers(panel.members, filter));
  const hasFilters = Boolean(
    filter.q || filter.tipo || filter.corretor || filter.praca || filter.campanha,
  );
  const filteredCount = countByKind(filtered);
  const networkShare = totals.allLeads
    ? Math.round((totals.network.leads / totals.allLeads) * 100)
    : 0;
  const networkConversion = totals.network.leads
    ? ((totals.network.sold / totals.network.leads) * 100).toFixed(1)
    : "0";
  const maxBrokerNetwork = Math.max(...panel.brokers.map((broker) => broker.network.leads), 1);
  const exportQuery = new URLSearchParams(
    Object.entries(filter).filter(([, value]) => Boolean(value)) as [string, string][],
  ).toString();

  return (
    <>
      <PageHeader
        eyebrow="Visão completa"
        title="Rede de indicação"
        description="Clientes promotores, afiliados e indicadores: de qual corretor é cada um, dados de contato e PIX, e quanto cada pessoa gera."
        action={
          tab === "pessoas" ? (
            <ButtonLink
              href={`/admin/rede/export${exportQuery ? `?${exportQuery}` : ""}`}
              variant="secondary"
              prefetch={false}
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Exportar CSV
            </ButtonLink>
          ) : undefined
        }
      />

      <Tabs
        items={[
          { label: "Resumo", href: "/admin/rede", active: tab === "resumo" },
          {
            label: "Por corretor",
            href: "/admin/rede?aba=corretores",
            active: tab === "corretores",
            count: panel.brokers.length,
          },
          {
            label: "Por praça e campanha",
            href: "/admin/rede?aba=contagem",
            active: tab === "contagem",
          },
          {
            label: "Pessoas",
            href: "/admin/rede?aba=pessoas",
            active: tab === "pessoas",
            count: panel.members.length,
          },
        ]}
      />

      {/* ============================================================ Resumo */}
      {tab === "resumo" && (
        <>
          <Section
            icon={<Users className="h-4 w-4" strokeWidth={1.9} />}
            title="Quem faz parte da rede"
            description="Pessoas que indicam pelo programa, além do link direto dos corretores."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Clientes promotores"
                value={totals.clients}
                hint="Já compraram e indicam com link próprio"
                icon={<HeartHandshake className="h-4 w-4" strokeWidth={1.75} />}
                accent
              />
              <StatCard
                label="Afiliados"
                value={totals.partners}
                hint="Comércios, influenciadores e imobiliárias"
                icon={<Store className="h-4 w-4" strokeWidth={1.75} />}
              />
              <StatCard
                label="Indicadores avulsos"
                value={totals.referrers}
                hint="Indicaram sem link próprio"
                icon={<UserRound className="h-4 w-4" strokeWidth={1.75} />}
              />
            </div>
          </Section>

          <Section
            icon={<TrendingUp className="h-4 w-4" strokeWidth={1.9} />}
            title="O que a rede gera"
            description="Indicações, vendas e benefícios que vieram de clientes promotores, afiliados e indicadores."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Indicações pela rede"
                value={totals.network.leads}
                hint={`${networkShare}% de todas as ${totals.allLeads} indicações`}
                icon={<Handshake className="h-4 w-4" strokeWidth={1.75} />}
              />
              <StatCard
                label="Vendas pela rede"
                value={totals.network.sold}
                hint={`${networkConversion}% de conversão`}
                icon={<CircleCheck className="h-4 w-4" strokeWidth={1.75} />}
              />
              <StatCard
                label="A pagar para a rede"
                value={formatBRL(totals.network.owed)}
                hint={`${formatBRL(totals.network.awarded)} já pagos`}
                icon={<Wallet className="h-4 w-4" strokeWidth={1.75} />}
              />
            </div>
          </Section>

          <Section
            icon={<Compass className="h-4 w-4" strokeWidth={1.9} />}
            title="Origem e destaques"
            description="De onde vêm as indicações e quem mais gera vendas."
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader
                  title="De onde vêm as indicações"
                  description="Quantas cada canal trouxe, e quantas viraram venda."
                />
                <CardBody>
                  {totals.allLeads === 0 ? (
                    <EmptyState title="Ainda sem indicações" />
                  ) : (
                    <BarList items={originBarItems(panel.origins)} />
                  )}
                </CardBody>
              </Card>
              <Card>
                <CardHeader
                  title="Quem mais vende"
                  description="Os cinco da rede com mais vendas."
                  action={
                    <Link
                      href="/admin/rede?aba=pessoas"
                      className="text-sm font-semibold text-forest-700 hover:text-forest-900"
                    >
                      Ver todos →
                    </Link>
                  }
                />
                <TopMembers members={ranked} />
              </Card>
            </div>
          </Section>
        </>
      )}

      {/* ====================================================== Por corretor */}
      {tab === "corretores" && (
        <Section
          icon={<UserRound className="h-4 w-4" strokeWidth={1.9} />}
            title="Rede por corretor"
          description="Quantas pessoas cada corretor trouxe para o programa e o que elas geram. Clique em “Ver pessoas” para a lista de cada um."
        >
          <Card>
            {panel.brokers.length === 0 ? (
              <EmptyState title="Nenhum corretor cadastrado" />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Corretor</Th>
                    <Th align="center">Clientes promotores</Th>
                    <Th align="center">Afiliados</Th>
                    <Th align="center">Indicadores</Th>
                    <Th align="right">Indicações</Th>
                    <Th align="right">Vendas da rede</Th>
                    <Th align="right" />
                  </tr>
                </thead>
                <tbody>
                  {panel.brokers.map((broker) => (
                    <tr key={broker.id}>
                      <Td>
                        <div className="font-medium text-forest-900">{broker.name}</div>
                        <div className="mt-2 max-w-40">
                          <InlineBar value={broker.network.leads} max={maxBrokerNetwork} />
                        </div>
                      </Td>
                      <Td align="center" className="tabular-nums">{broker.clients}</Td>
                      <Td align="center" className="tabular-nums">{broker.partners}</Td>
                      <Td align="center" className="tabular-nums">{broker.referrers}</Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums">
                        <div className="font-semibold text-forest-900">
                          {broker.network.leads} pela rede
                        </div>
                        <div className="text-xs text-ink-500">
                          {broker.own.leads} pelo link dele
                        </div>
                      </Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums">
                        <div className="font-semibold text-forest-900">{broker.network.sold}</div>
                        <div className="text-xs text-ink-500">
                          {formatBRL(broker.network.owed)} a pagar
                        </div>
                      </Td>
                      <Td align="right">
                        <Link
                          href={`/admin/rede?aba=pessoas&corretor=${encodeURIComponent(broker.id)}`}
                          className="whitespace-nowrap text-sm font-semibold text-forest-700 hover:text-forest-900"
                        >
                          Ver pessoas →
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>
        </Section>
      )}

      {/* ============================================= Por praça e campanha */}
      {tab === "contagem" && (
        <>
          <Section
            icon={<MapPin className="h-4 w-4" strokeWidth={1.9} />}
            title="Por praça"
            description="Quantas pessoas da rede atuam em cada praça: as que têm corretor responsável na praça e as que já indicaram numa campanha dela. Quem atua em duas praças conta nas duas."
          >
            <CountTable
              rows={panel.plazas.map((plaza) => ({
                key: plaza.id,
                label: plaza.name,
                people: plaza.people,
                href: `/admin/rede?aba=pessoas&praca=${encodeURIComponent(plaza.id)}`,
              }))}
              firstColumn="Praça"
              empty="Nenhuma praça cadastrada."
            />
          </Section>

          <Section
            icon={<Megaphone className="h-4 w-4" strokeWidth={1.9} />}
            title="Por campanha"
            description="Quantas pessoas da rede já indicaram alguém em cada campanha, e quantas indicações isso gerou. O link de quem indica vale para qualquer campanha; aqui conta quem efetivamente indicou."
          >
            <CountTable
              rows={panel.campaigns.map((campaign) => ({
                key: campaign.id,
                label: campaign.title,
                sublabel: `${campaign.product} · ${campaign.plaza}`,
                people: campaign.people,
                extra: campaign.networkLeads,
                href: `/admin/rede?aba=pessoas&campanha=${encodeURIComponent(campaign.id)}`,
              }))}
              firstColumn="Campanha"
              extraColumn="Indicações da rede"
              empty="Nenhuma campanha cadastrada."
            />
          </Section>
        </>
      )}

      {/* =========================================================== Pessoas */}
      {tab === "pessoas" && (
        <Section
          icon={<HeartHandshake className="h-4 w-4" strokeWidth={1.9} />}
            title={`Pessoas da rede${hasFilters ? ` · ${filtered.length} de ${panel.members.length}` : ""}`}
          description="Ordenadas por vendas. Busque por nome, código ou telefone e filtre por tipo, corretor, praça ou campanha. Abra a área para ver exatamente o que a pessoa vê."
        >
          <Card>
            <form
              method="get"
              action="/admin/rede"
              className="flex flex-wrap items-end gap-3 border-b border-ink-100 bg-sand-50/60 px-6 py-4"
            >
              <input type="hidden" name="aba" value="pessoas" />
              <input
                type="search"
                name="q"
                defaultValue={filter.q ?? ""}
                placeholder="Nome, código ou telefone"
                aria-label="Buscar na rede"
                className="field min-w-56 flex-1"
              />
              <select
                name="tipo"
                defaultValue={filter.tipo ?? ""}
                aria-label="Filtrar por tipo"
                className="field w-auto"
              >
                <option value="">Todos os tipos</option>
                <option value="CLIENTE">Clientes promotores</option>
                <option value="PARCEIRO">Afiliados</option>
                <option value="INDICADOR">Indicadores avulsos</option>
              </select>
              <select
                name="corretor"
                defaultValue={filter.corretor ?? ""}
                aria-label="Filtrar por corretor"
                className="field w-auto max-w-60"
              >
                <option value="">Todos os corretores</option>
                {panel.brokers.map((broker) => (
                  <option key={broker.id} value={broker.id}>
                    {broker.name}
                  </option>
                ))}
                <option value="none">Sem corretor (pela página)</option>
              </select>
              <select
                name="praca"
                defaultValue={filter.praca ?? ""}
                aria-label="Filtrar por praça"
                className="field w-auto max-w-48"
              >
                <option value="">Todas as praças</option>
                {panel.plazas.map((plaza) => (
                  <option key={plaza.id} value={plaza.id}>
                    {plaza.name}
                  </option>
                ))}
              </select>
              <select
                name="campanha"
                defaultValue={filter.campanha ?? ""}
                aria-label="Filtrar por campanha"
                className="field w-auto max-w-72"
              >
                <option value="">Todas as campanhas</option>
                {panel.campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.plaza} · {campaign.title}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="secondary">
                <ListFilter className="h-4 w-4" strokeWidth={1.9} />
                Filtrar
              </Button>
              {hasFilters && (
                <Link
                  href="/admin/rede?aba=pessoas"
                  className="inline-flex h-10 items-center px-2 text-sm text-ink-600 hover:text-forest-900"
                >
                  Limpar
                </Link>
              )}
            </form>

            <p className="border-b border-ink-100 px-6 py-3 text-sm text-ink-600" aria-live="polite">
              <b className="text-ink-900">{filteredCount.total}</b>{" "}
              {filteredCount.total === 1 ? "pessoa" : "pessoas"}
              {hasFilters ? " com esses filtros" : " na rede"}:{" "}
              {filteredCount.CLIENTE} {filteredCount.CLIENTE === 1 ? "cliente promotor" : "clientes promotores"} ·{" "}
              {filteredCount.PARCEIRO} {filteredCount.PARCEIRO === 1 ? "afiliado" : "afiliados"} ·{" "}
              {filteredCount.INDICADOR} {filteredCount.INDICADOR === 1 ? "indicador avulso" : "indicadores avulsos"}
            </p>

            {filtered.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title={hasFilters ? "Ninguém com esses filtros" : "A rede ainda está vazia"}
                description={
                  hasFilters
                    ? "Tente limpar os filtros."
                    : "Os corretores cadastram clientes promotores e afiliados nas telas deles; indicadores surgem pela página ou por indicação registrada."
                }
              />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Pessoa</Th>
                    <Th>Corretor responsável</Th>
                    <Th>Contato e PIX</Th>
                    <Th align="center">Resultado</Th>
                    <Th align="right">Benefício</Th>
                    <Th align="right" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((member) => {
                    const areaUrl = `${baseUrl}${
                      member.kind === "INDICADOR"
                        ? referrerAreaPath(member.accessToken)
                        : affiliateAreaPath(member.accessToken)
                    }`;
                    return (
                      <tr key={`${member.kind}-${member.id}`} className="align-top">
                        <Td>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink-900">{member.name}</span>
                            <KindBadge kind={member.kind} />
                          </div>
                          <div className="mt-1 text-xs text-ink-500">{member.detail}</div>
                          <div className="mt-1 text-xs text-ink-400">
                            <span className="font-mono">{member.code}</span> · desde{" "}
                            {formatDate(member.createdAt)}
                          </div>
                        </Td>
                        <Td>
                          {member.brokers.length ? (
                            member.brokers.map((broker) => (
                              <div key={broker.id} className="text-ink-800">
                                {broker.name}
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-ink-400">Sem corretor</span>
                          )}
                        </Td>
                        <Td>
                          {member.phone && (
                            <div className="whitespace-nowrap text-ink-700">
                              {formatPhone(member.phone)}
                            </div>
                          )}
                          {member.email && (
                            <div className="text-xs text-ink-500">{member.email}</div>
                          )}
                          <div
                            className={cx(
                              "mt-1 text-xs",
                              member.pixKey ? "text-forest-700" : "text-sun-700",
                            )}
                          >
                            {member.pixKey ? `PIX: ${member.pixKey}` : "PIX pendente"}
                          </div>
                        </Td>
                        <Td align="center" className="whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-forest-900">
                            {member.totals.sold} {member.totals.sold === 1 ? "venda" : "vendas"}
                          </div>
                          <div className="text-xs text-ink-500">
                            {member.totals.leads} indicações
                          </div>
                        </Td>
                        <Td align="right" className="whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-forest-900">
                            {formatBRL(member.totals.owed)}
                          </div>
                          <div className="text-xs text-ink-500">
                            pago {formatBRL(member.totals.awarded)}
                          </div>
                        </Td>
                        <Td align="right">
                          <div className="flex flex-col items-end gap-2 whitespace-nowrap">
                            <a
                              href={areaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
                            >
                              <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                              Ver área
                            </a>
                            <Link
                              href={`/admin/leads?q=${encodeURIComponent(member.code)}`}
                              className="text-xs font-semibold text-ink-600 hover:text-forest-900"
                            >
                              Indicações →
                            </Link>
                          </div>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </TableWrap>
            )}
          </Card>
        </Section>
      )}
    </>
  );
}

/**
 * Tabela de contagem da rede: uma linha por praça ou campanha, com quantas
 * pessoas de cada tipo e o link para ver a lista filtrada.
 */
function CountTable({
  rows,
  firstColumn,
  extraColumn,
  empty,
}: {
  rows: Array<{
    key: string;
    label: string;
    sublabel?: string;
    people: KindCount;
    extra?: number;
    href: string;
  }>;
  firstColumn: string;
  extraColumn?: string;
  empty: string;
}) {
  return (
    <Card>
      {rows.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title={empty} />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <Th>{firstColumn}</Th>
              <Th align="center">Clientes promotores</Th>
              <Th align="center">Afiliados</Th>
              <Th align="center">Indicadores</Th>
              <Th align="center">Total</Th>
              {extraColumn && <Th align="right">{extraColumn}</Th>}
              <Th align="right" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <Td>
                  <div className="font-medium text-ink-900">{row.label}</div>
                  {row.sublabel && <div className="text-xs text-ink-500">{row.sublabel}</div>}
                </Td>
                <Td align="center" className="tabular-nums">{row.people.CLIENTE}</Td>
                <Td align="center" className="tabular-nums">{row.people.PARCEIRO}</Td>
                <Td align="center" className="tabular-nums">{row.people.INDICADOR}</Td>
                <Td align="center" className="font-semibold tabular-nums text-forest-900">
                  {row.people.total}
                </Td>
                {extraColumn && (
                  <Td align="right" className="tabular-nums">{row.extra ?? 0}</Td>
                )}
                <Td align="right">
                  {row.people.total > 0 ? (
                    <Link
                      href={row.href}
                      className="whitespace-nowrap text-xs font-semibold text-forest-700 hover:text-forest-900"
                    >
                      Ver pessoas →
                    </Link>
                  ) : (
                    <span className="text-xs text-ink-400">—</span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </Card>
  );
}
