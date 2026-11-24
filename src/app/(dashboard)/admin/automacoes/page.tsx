import type { Metadata } from "next";
import { Mail, MessageCircle, Plus, Power, Send, Trash2, Workflow } from "lucide-react";
import prisma from "@/lib/prisma";
import {
  AUDIENCE_KEYS,
  AUDIENCES,
  CHANNELS,
  formatDelay,
  MESSAGE_STATUS,
  providerStatus,
  TRIGGER_KEYS,
  TRIGGERS,
  VARIABLES,
} from "@/lib/automation";
import { formatDateTime } from "@/lib/format";
import { Badge, Card, CardBody, CardHeader, EmptyState, Field, PageHeader, TableWrap, Tabs, Td, Th } from "@/components/ui/primitives";
import { StatCard } from "@/components/ui/charts";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  addStep,
  createCadence,
  createDefaultCadences,
  deleteCadence,
  deleteStep,
  processQueueNow,
  toggleCadence,
} from "./actions";

export const metadata: Metadata = { title: "Automações" };

type Search = { aba?: string };

/** As três réguas principais vêm primeiro; outros públicos aparecem depois. */
const AUDIENCE_ORDER = ["CLIENTE", "PARCEIRO", "INDICADO", "AVULSO", "CORRETOR"] as const;
const REGUA_TITLE: Record<string, string> = {
  CLIENTE: "Régua do cliente promotor",
  PARCEIRO: "Régua do afiliado",
  INDICADO: "Régua do indicado",
  AVULSO: "Régua do indicador avulso",
  CORRETOR: "Régua do corretor",
};

export default async function AutomationsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { aba } = await searchParams;
  const tab = aba === "mensagens" || aba === "config" ? aba : "reguas";

  const [cadences, campaigns, counts] = await Promise.all([
    prisma.cadence.findMany({
      include: { steps: { orderBy: { position: "asc" } }, campaign: { select: { title: true } } },
    }),
    prisma.campaign.findMany({ select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prisma.message.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countOf = (status: string) => counts.find((row) => row.status === status)?._count._all ?? 0;
  const pending = countOf("PENDING");
  const total = counts.reduce((sum, row) => sum + row._count._all, 0);

  return (
    <>
      <PageHeader
        title="Automações"
        description="As réguas de WhatsApp e e-mail do Indique e Ganhe: o que cada público recebe, em que momento da indicação."
        action={
          <form action={processQueueNow}>
            <SubmitButton variant="secondary" size="sm" pendingLabel="Processando...">
              <Send className="h-3.5 w-3.5" strokeWidth={2} />
              Processar fila agora{pending > 0 ? ` (${pending})` : ""}
            </SubmitButton>
          </form>
        }
      />

      <Tabs
        items={[
          { label: "Réguas", href: "/admin/automacoes", active: tab === "reguas", count: cadences.length },
          { label: "Mensagens", href: "/admin/automacoes?aba=mensagens", active: tab === "mensagens", count: total },
          { label: "Configuração", href: "/admin/automacoes?aba=config", active: tab === "config" },
        ]}
      />

      {tab === "reguas" && <Cadences cadences={cadences} campaigns={campaigns} />}
      {tab === "mensagens" && <Messages />}
      {tab === "config" && <Config />}
    </>
  );
}

/* ------------------------------------------------------------------ Réguas */

type CadenceRow = Awaited<ReturnType<typeof prisma.cadence.findMany<{
  include: { steps: true; campaign: { select: { title: true } } };
}>>>[number];

function Cadences({ cadences, campaigns }: { cadences: CadenceRow[]; campaigns: Array<{ id: string; title: string }> }) {
  const groups = AUDIENCE_ORDER.map((audience) => ({
    audience,
    items: cadences
      .filter((cadence) => cadence.audience === audience)
      .sort(
        (a, b) =>
          TRIGGER_KEYS.indexOf(a.trigger as (typeof TRIGGER_KEYS)[number]) -
            TRIGGER_KEYS.indexOf(b.trigger as (typeof TRIGGER_KEYS)[number]) || a.channel.localeCompare(b.channel),
      ),
  }));

  return (
    <div className="space-y-12">
      {cadences.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Workflow className="h-5 w-5" />}
            title="Nenhuma régua criada ainda"
            description="Comece pelas três réguas prontas, uma para o cliente promotor, uma para o afiliado e uma para o indicado. Você edita tudo depois."
            action={
              <form action={createDefaultCadences}>
                <SubmitButton pendingLabel="Criando...">Criar as 3 réguas prontas</SubmitButton>
              </form>
            }
          />
        </Card>
      ) : null}

      {groups.map(({ audience, items }) =>
        items.length === 0 ? null : (
          <section key={audience}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-ink-200/70 pb-3">
              <div>
                <h2 className="font-display text-2xl text-forest-900">{REGUA_TITLE[audience]}</h2>
                <p className="mt-1 text-sm text-ink-500">{AUDIENCES[audience].hint}.</p>
              </div>
              <Badge tone="brand">
                {items.reduce((sum, cadence) => sum + cadence.steps.length, 0)} mensagens em {items.length} momentos
              </Badge>
            </div>
            <div className="space-y-4">
              {items.map((cadence) => (
                <CadenceCard key={cadence.id} cadence={cadence} />
              ))}
            </div>
          </section>
        ),
      )}

      <Card>
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-6 py-4 font-semibold text-forest-900">
            <Plus className="h-4 w-4" strokeWidth={2} />
            Nova régua
          </summary>
          <form action={createCadence} className="grid gap-4 border-t border-ink-100 p-6 sm:grid-cols-2">
            <Field label="Nome" className="sm:col-span-2">
              <input name="name" className="field" placeholder="Ex.: Afiliado · lembrete de campanha" required minLength={3} />
            </Field>
            <Field label="Quem recebe">
              <select name="audience" className="field" defaultValue="INDICADO">
                {AUDIENCE_KEYS.map((key) => (
                  <option key={key} value={key}>{AUDIENCES[key].label}</option>
                ))}
              </select>
            </Field>
            <Field label="Canal">
              <select name="channel" className="field" defaultValue="WHATSAPP">
                {Object.entries(CHANNELS).map(([key, value]) => (
                  <option key={key} value={key}>{value.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Quando dispara" hint="O evento da indicação que inicia a régua.">
              <select name="trigger" className="field" defaultValue="LEAD_CREATED">
                {TRIGGER_KEYS.map((key) => (
                  <option key={key} value={key}>{TRIGGERS[key].label}</option>
                ))}
              </select>
            </Field>
            <Field label="Campanha" hint="Em branco, vale para todas.">
              <select name="campaignId" className="field" defaultValue="">
                <option value="">Todas as campanhas</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>{campaign.title}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <SubmitButton pendingLabel="Criando...">Criar régua</SubmitButton>
            </div>
          </form>
        </details>
      </Card>
    </div>
  );
}

function CadenceCard({ cadence }: { cadence: CadenceRow }) {
  const trigger = TRIGGERS[cadence.trigger as keyof typeof TRIGGERS];
  const isEmail = cadence.channel === "EMAIL";
  const ChannelIcon = isEmail ? Mail : MessageCircle;

  return (
    <Card className={cadence.active ? "" : "opacity-70"}>
      <CardHeader
        title={cadence.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="warning">{trigger?.label ?? cadence.trigger}</Badge>
            <Badge tone="info">
              <ChannelIcon className="h-3 w-3" strokeWidth={2} />
              {CHANNELS[cadence.channel as keyof typeof CHANNELS]?.label ?? cadence.channel}
            </Badge>
            {cadence.campaign ? <Badge tone="neutral">{cadence.campaign.title}</Badge> : <Badge tone="neutral">Todas as campanhas</Badge>}
            {!cadence.active && <Badge tone="danger">Pausada</Badge>}
          </span>
        }
        action={
          <div className="flex items-center gap-2">
            <form action={toggleCadence}>
              <input type="hidden" name="id" value={cadence.id} />
              <SubmitButton variant="secondary" size="sm" pendingLabel="...">
                <Power className="h-3.5 w-3.5" strokeWidth={2} />
                {cadence.active ? "Pausar" : "Ativar"}
              </SubmitButton>
            </form>
            <form action={deleteCadence}>
              <input type="hidden" name="id" value={cadence.id} />
              <SubmitButton variant="danger" size="sm" confirm={`Excluir a régua "${cadence.name}" e as mensagens dela?`}>
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
              </SubmitButton>
            </form>
          </div>
        }
      />
      <CardBody>
        <ol className="space-y-3">
          {cadence.steps.map((step, index) => (
            <li key={step.id} className="flex gap-4 rounded-xl bg-sand-50 p-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-800 text-xs font-bold text-white">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="brand">{formatDelay(step.delayMinutes)}</Badge>
                  {step.waTemplate && <Badge tone="neutral">Modelo Meta: {step.waTemplate}</Badge>}
                </div>
                {step.subject && <p className="mt-2 text-sm font-semibold text-forest-900">{step.subject}</p>}
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">{step.body}</p>
              </div>
              <form action={deleteStep}>
                <input type="hidden" name="id" value={step.id} />
                <button
                  type="submit"
                  title="Excluir mensagem"
                  aria-label="Excluir mensagem"
                  className="rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </form>
            </li>
          ))}
        </ol>

        <details className="mt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-forest-700 hover:text-forest-900">
            <Plus className="h-4 w-4" strokeWidth={2} />
            Adicionar mensagem
          </summary>
          <form action={addStep} className="mt-4 grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="cadenceId" value={cadence.id} />
            <Field label="Enviar quanto tempo depois?">
              <div className="flex gap-2">
                <input name="delay" type="number" min={0} defaultValue={0} className="field" />
                <select name="unit" className="field" defaultValue="dias">
                  <option value="minutos">minutos</option>
                  <option value="horas">horas</option>
                  <option value="dias">dias</option>
                </select>
              </div>
            </Field>
            {isEmail ? (
              <Field label="Assunto">
                <input name="subject" className="field" placeholder="Ex.: Recebemos a sua indicação" />
              </Field>
            ) : (
              <Field label="Modelo aprovado na Meta" hint="Obrigatório para iniciar conversa. Deixe em branco para texto livre (só vale em 24 h de conversa).">
                <input name="waTemplate" className="field" placeholder="nome_do_modelo" />
              </Field>
            )}
            <Field label="Mensagem" className="sm:col-span-2" hint="Use variáveis como {{nome}}, {{indicado}}, {{empreendimento}}, {{premio}} e {{link}}.">
              <textarea name="body" rows={4} className="field" required minLength={3} />
            </Field>
            <div className="sm:col-span-2">
              <SubmitButton pendingLabel="Salvando...">Adicionar</SubmitButton>
            </div>
          </form>
        </details>
      </CardBody>
    </Card>
  );
}

/* --------------------------------------------------------------- Mensagens */

async function Messages() {
  const [messages, counts] = await Promise.all([
    prisma.message.findMany({ orderBy: { scheduledAt: "desc" }, take: 100 }),
    prisma.message.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countOf = (status: string) => counts.find((row) => row.status === status)?._count._all ?? 0;

  return (
    <>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Na fila" value={countOf("PENDING")} hint="Esperando a hora de sair" accent />
        <StatCard label="Enviadas" value={countOf("SENT")} hint="Entregues ao provedor" />
        <StatCard label="Simuladas" value={countOf("SIMULATED")} hint="Sem WhatsApp/e-mail ligado" />
        <StatCard label="Falhas e ignoradas" value={countOf("FAILED") + countOf("SKIPPED")} hint="Sem contato ou erro no envio" />
      </div>

      <Card className="overflow-hidden">
        {messages.length === 0 ? (
          <EmptyState
            icon={<Send className="h-5 w-5" />}
            title="Nenhuma mensagem ainda"
            description="Quando uma indicação chegar (ou mudar de etapa), as mensagens das réguas aparecem aqui."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Quando</Th>
                <Th>Para</Th>
                <Th>Régua</Th>
                <Th>Canal</Th>
                <Th>Situação</Th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => {
                const status = MESSAGE_STATUS[message.status as keyof typeof MESSAGE_STATUS] ?? MESSAGE_STATUS.PENDING;
                return (
                  <tr key={message.id} className="align-top">
                    <Td className="whitespace-nowrap text-xs">{formatDateTime(message.sentAt ?? message.scheduledAt)}</Td>
                    <Td>
                      <span className="block font-medium text-forest-900">{message.toName ?? "—"}</span>
                      <span className="block text-xs text-ink-500">{message.to ?? "sem contato"}</span>
                    </Td>
                    <Td>
                      <span className="block">{message.cadenceName}</span>
                      <span className="block max-w-md truncate text-xs text-ink-500" title={message.body}>{message.body}</span>
                    </Td>
                    <Td>{CHANNELS[message.channel as keyof typeof CHANNELS]?.label ?? message.channel}</Td>
                    <Td>
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {message.error && <span className="mt-1 block max-w-[14rem] text-xs text-rose-600">{message.error}</span>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </>
  );
}

/* ----------------------------------------------------------- Configuração */

function Config() {
  const status = providerStatus();
  const rows: Array<{ title: string; ok: boolean; vars: string; text: string }> = [
    {
      title: "WhatsApp (API oficial da Meta)",
      ok: status.whatsapp,
      vars: "WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID",
      text: "Mensagens enviadas pela API de nuvem da Meta. Para iniciar conversa é preciso um modelo aprovado: informe o nome dele em cada mensagem da régua.",
    },
    {
      title: "E-mail",
      ok: status.email,
      vars: "RESEND_API_KEY, EMAIL_FROM",
      text: "E-mails enviados pelo Resend, com o remetente de EMAIL_FROM (domínio verificado).",
    },
    {
      title: "Envio programado (cron)",
      ok: status.cron,
      vars: "CRON_SECRET",
      text: "As mensagens com atraso (ex.: 2 dias depois) saem quando alguém chama /api/cron/dispatch. Configure um agendador a cada 5 minutos, ou use o botão Processar fila agora.",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 lg:grid-cols-3">
        {rows.map((row) => (
          <Card key={row.title} className="p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg text-forest-900">{row.title}</h3>
              <Badge tone={row.ok ? "success" : "warning"}>{row.ok ? "Ligado" : "Não configurado"}</Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-600">{row.text}</p>
            <p className="mt-4 rounded-lg bg-sand-100 px-3 py-2 font-mono text-xs text-forest-900">{row.vars}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h3 className="font-display text-lg text-forest-900">Enquanto não estiver ligado</h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-600">
          Nada sai do sistema. As mensagens são montadas, entram na fila e ficam como <b>Simuladas</b> no histórico, para
          você conferir texto, público e horário antes de ligar o WhatsApp e o e-mail de verdade.
        </p>
      </Card>

      <Card className="p-6">
        <h3 className="font-display text-lg text-forest-900">Variáveis dos textos</h3>
        <p className="mt-2 text-sm text-ink-500">Escreva entre chaves duplas, como {"{{nome}}"}. Cada uma vira o dado da indicação.</p>
        <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {VARIABLES.map((variable) => (
            <div key={variable.key} className="flex gap-3 text-sm">
              <dt className="w-32 shrink-0 font-mono text-forest-800">{`{{${variable.key}}}`}</dt>
              <dd className="text-ink-600">{variable.label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-ink-500">
          Modelos da Meta usam {"{{1}}"}, {"{{2}}"}... no lugar das variáveis. O sistema envia os valores na mesma ordem em
          que as variáveis aparecem no texto da mensagem. Lembre de manter o consentimento (opt-in) de quem recebe,
          como pede a LGPD.
        </p>
      </Card>
    </div>
  );
}
