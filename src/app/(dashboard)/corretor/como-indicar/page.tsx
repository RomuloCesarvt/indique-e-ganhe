import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  HeartHandshake,
  Link2,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { requireBroker } from "@/lib/auth";
import { affiliateAreaPath, referrerAreaPath } from "@/lib/links";
import { BROKER_TUTORIALS } from "@/lib/tutorials";
import { PageHeader, Section, cx } from "@/components/ui/primitives";
import { VideoCard } from "@/components/VideoCard";
import { CopyText } from "@/components/ui/CopyText";

export const metadata: Metadata = { title: "Como indicar" };

type PathCard = {
  icon: LucideIcon;
  who: string;
  title: string;
  audience: string;
  approach: string;
  payee: string;
  href: string;
  cta: string;
  dark?: boolean;
};

const PATHS: PathCard[] = [
  {
    icon: Link2,
    who: "Você",
    title: "Seu link direto",
    audience: "Seus contatos, redes sociais e plantão de vendas.",
    approach: "Apresente o empreendimento e o desconto de quem compra por indicação.",
    payee: "O benefício é seu.",
    href: "/corretor",
    cta: "Pegar meus links",
    dark: true,
  },
  {
    icon: HeartHandshake,
    who: "Cliente promotor",
    title: "Quem já comprou",
    audience: "Clientes satisfeitos, que conhecem o produto por dentro.",
    approach: "Tom de confiança: “você já é da família, indique quem você gosta”.",
    payee: "O cliente promotor recebe o PIX. Você segue no atendimento.",
    href: "/corretor/clientes-promotores",
    cta: "Cadastrar cliente promotor",
  },
  {
    icon: Store,
    who: "Afiliado",
    title: "Comércios e influenciadores",
    audience: "Quem tem público, mas não comprou nem conhece o produto.",
    approach: "Apresente antes: a área do afiliado traz o produto, argumentos e textos prontos.",
    payee: "O afiliado recebe o PIX. Você segue no atendimento.",
    href: "/corretor/afiliados",
    cta: "Cadastrar afiliado",
  },
];

const GOOD_PRACTICES = [
  "Registre a indicação na hora: cada pessoa conta uma vez por campanha, e vale a primeira.",
  "Peça autorização antes de passar o contato de alguém para a Moura Leite.",
  "Afiliados não prometem condições além das que aparecem na área deles.",
  "Influenciadores sinalizam publicidade (#publi) em posts sobre o programa.",
  "Mantenha a chave PIX da sua rede em dia para o pagamento sair rápido.",
];

/**
 * Central de treinamento do corretor, em passos numerados: escolher o
 * caminho, assistir, ver o que a rede recebe, convidar e seguir as regras.
 */
export default async function HowToIndicatePage() {
  const user = await requireBroker();
  const firstName = user.name.split(" ")[0];

  const [client, affiliate, referrer] = await Promise.all([
    prisma.affiliate.findFirst({
      where: { userId: user.id, type: "CLIENTE" },
      select: { accessToken: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.affiliate.findFirst({
      where: { userId: user.id, type: "PARCEIRO" },
      select: { accessToken: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.referrer.findFirst({
      where: { leads: { some: { brokerId: user.id } } },
      select: { accessToken: true, name: true },
    }),
  ]);

  const previews = [
    {
      label: "Área do cliente promotor",
      description: "Tom de família, links e mensagens pessoais.",
      member: client,
      href: client ? affiliateAreaPath(client.accessToken) : null,
      fallback: "/corretor/clientes-promotores",
    },
    {
      label: "Área do afiliado",
      description: "Apresentação do produto e textos por segmento.",
      member: affiliate,
      href: affiliate ? affiliateAreaPath(affiliate.accessToken) : null,
      fallback: "/corretor/afiliados",
    },
    {
      label: "Área do indicador",
      description: "Acompanhamento da indicação até o PIX.",
      member: referrer,
      href: referrer ? referrerAreaPath(referrer.accessToken) : null,
      fallback: "/corretor/clientes-promotores?aba=avulsas",
    },
  ];

  const invites = [
    {
      title: "Convidar um cliente promotor",
      channel: "WhatsApp",
      text: `Oi! Aqui é ${firstName}, da Moura Leite. Tudo certo com seu lote? A Moura Leite tem o Indique e Ganhe: você indica amigos e família e, a cada venda validada, recebe no PIX. E quem você indica ganha desconto. Posso criar seu link? Leva um minuto.`,
    },
    {
      title: "Convidar um comércio para ser afiliado",
      channel: "Presencial / WhatsApp",
      text: `Olá! Sou ${firstName}, da Moura Leite Loteamentos. Estamos formando afiliados na cidade para o Indique e Ganhe: vocês divulgam nossos loteamentos para os clientes e ganham no PIX a cada venda validada. Não tem custo, e eu mando todo o material pronto. Posso explicar em 5 minutos?`,
    },
    {
      title: "Convidar um influenciador",
      channel: "Instagram",
      text: `Oi! Sou ${firstName}, da Moura Leite Loteamentos. Seu público tem tudo a ver com nossos empreendimentos. Temos um programa de afiliados com ganho por venda validada, link rastreável e textos prontos. Topa conversar?`,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Treinamento"
        title="Como indicar"
        description="Um passo a passo em cinco partes: escolha o caminho, assista aos vídeos, veja o que sua rede recebe, convide pessoas e siga as regras."
      />

      <Section
        title="1. Escolha o caminho"
        description="São três formas de gerar indicações, cada uma com a sua abordagem."
      >
        <div className="grid gap-6 lg:grid-cols-3">
          {PATHS.map((path) => {
            const Icon = path.icon;
            return (
              <div
                key={path.title}
                className={cx(
                  "flex flex-col rounded-[1.5rem] p-7 shadow-soft",
                  path.dark ? "bg-forest-900 text-white" : "border border-ink-200/70 bg-white",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cx(
                      "flex h-11 w-11 items-center justify-center rounded-2xl",
                      path.dark ? "bg-white/10 text-sun-300" : "bg-sand-100 text-forest-600",
                    )}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <span
                    className={cx(
                      "text-[11px] font-semibold uppercase tracking-[0.18em]",
                      path.dark ? "text-sun-300" : "text-sun-600",
                    )}
                  >
                    {path.who}
                  </span>
                </div>
                <h3 className={cx("mt-4 font-display text-2xl", path.dark ? "text-white" : "text-forest-900")}>
                  {path.title}
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className={path.dark ? "text-forest-300" : "text-ink-400"}>Para quem</dt>
                    <dd className={path.dark ? "text-forest-50" : "text-ink-700"}>{path.audience}</dd>
                  </div>
                  <div>
                    <dt className={path.dark ? "text-forest-300" : "text-ink-400"}>Abordagem</dt>
                    <dd className={path.dark ? "text-forest-50" : "text-ink-700"}>{path.approach}</dd>
                  </div>
                  <div>
                    <dt className={path.dark ? "text-forest-300" : "text-ink-400"}>Quem recebe</dt>
                    <dd className={cx("font-semibold", path.dark ? "text-white" : "text-forest-900")}>
                      {path.payee}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={path.href}
                  className={cx(
                    "mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold",
                    path.dark ? "text-sun-300 hover:text-sun-100" : "text-forest-700 hover:text-forest-900",
                  )}
                >
                  {path.cta}
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            );
          })}
        </div>
      </Section>

      <Section
        title="2. Assista ao passo a passo"
        description="Vídeos curtos, com o roteiro escrito embaixo de cada um."
      >
        <div className="grid gap-6 md:grid-cols-2">
          {BROKER_TUTORIALS.map((tutorial, index) => (
            <VideoCard key={tutorial.id} tutorial={tutorial} index={index} />
          ))}
        </div>
      </Section>

      <Section
        title="3. Veja o que sua rede recebe"
        description="Cada pessoa acessa a própria área por um link pessoal, sem senha. Abra para ver exatamente o que ela vê."
      >
        <div className="grid gap-6 md:grid-cols-3">
          {previews.map((preview) => (
            <div key={preview.label} className="flex flex-col rounded-2xl border border-ink-200/70 bg-white p-6 shadow-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sand-100 text-forest-600">
                <UserRound className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <p className="mt-4 font-semibold text-forest-900">{preview.label}</p>
              <p className="mt-1 text-sm text-ink-600">{preview.description}</p>
              {preview.href && preview.member ? (
                <a
                  href={preview.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-forest-700 hover:text-forest-900"
                >
                  <Eye className="h-4 w-4" strokeWidth={2} />
                  Ver como {preview.member.name.split(" ")[0]}
                </a>
              ) : (
                <Link href={preview.fallback} className="mt-auto pt-5 text-sm text-ink-500 hover:text-forest-800">
                  Cadastre alguém para visualizar →
                </Link>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="4. Convide pessoas"
        description="Mensagens para chamar alguém para a sua rede. Ajuste do seu jeito antes de enviar."
      >
        <div className="grid gap-6 md:grid-cols-3">
          {invites.map((invite) => (
            <CopyText key={invite.title} {...invite} />
          ))}
        </div>
      </Section>

      <Section
        title="5. Regras e boas práticas"
        description="O que garante que cada indicação seja validada e paga sem problema."
      >
        <ul className="grid gap-3 md:grid-cols-2">
          {GOOD_PRACTICES.map((item, index) => (
            <li key={item} className="flex gap-3 rounded-2xl border border-ink-200/70 bg-white px-5 py-4 text-sm text-ink-700">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-xs font-bold text-forest-700">
                {index + 1}
              </span>
              {item}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
