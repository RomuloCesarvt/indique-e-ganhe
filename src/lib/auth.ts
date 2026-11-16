import { redirect } from "next/navigation";
import prisma from "./prisma";
import { DEMO_SESSIONS, getSession, isDemoLoginEnabled } from "./session";

export type Role = "ADMIN" | "BROKER";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  approved: boolean;
  /** Praças (cidades) que o corretor atende — define quais campanhas ele enxerga. */
  plazaIds: string[];
};

/**
 * Quem está logado, com o papel vindo do banco de dados.
 *
 * O cookie prova a identidade; o papel e a aprovação são sempre relidos do
 * banco. Assim, revogar um corretor no painel tem efeito imediato.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;

  let user = await prisma.user.findUnique({
    where: { id: session.uid },
    include: { plazas: { select: { plazaId: true } } },
  });

  // Em desenvolvimento, os logins de demonstração criam a própria conta na
  // primeira visita para que o sistema seja navegável num banco vazio.
  if (!user && isDemoLoginEnabled()) {
    const demo = Object.values(DEMO_SESSIONS).find((d) => d.uid === session.uid);
    if (demo) {
      user = await prisma.user.create({
        data: {
          id: demo.uid,
          email: demo.email,
          name: demo.name,
          role: demo.uid === DEMO_SESSIONS.mock_admin_session.uid ? "ADMIN" : "BROKER",
          approved: true,
        },
        include: { plazas: { select: { plazaId: true } } },
      });
    }
  }

  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name ?? user.email,
    role: user.role === "ADMIN" ? "ADMIN" : "BROKER",
    approved: user.approved,
    plazaIds: user.plazas.map((p) => p.plazaId),
  };
}

/** Exige alguém logado; caso contrário volta para o login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Exige um administrador. Corretores são devolvidos ao próprio painel. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/corretor");
  return user;
}

/**
 * Exige um corretor aprovado. Admins vão para o painel administrativo e
 * corretores ainda não homologados veem a tela de "aguardando aprovação".
 */
export async function requireBroker(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role === "ADMIN") redirect("/admin");
  if (!user.approved) redirect("/aguardando-aprovacao");
  return user;
}

/** Para onde levar alguém logo depois do login. */
export function homeFor(role: Role) {
  return role === "ADMIN" ? "/admin" : "/corretor";
}
