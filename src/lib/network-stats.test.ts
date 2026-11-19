import { describe, expect, it, vi } from "vitest";

// network-stats.ts importa o banco; aqui só testamos as funções puras.
vi.mock("./prisma", () => ({ default: {} }));

import { countByKind, filterMembers, type NetworkMemberRow } from "./network-stats";

const totals = { leads: 0, sold: 0, owed: 0, awarded: 0 };

function member(partial: Partial<NetworkMemberRow> & Pick<NetworkMemberRow, "id" | "kind">): NetworkMemberRow {
  return {
    name: partial.id,
    code: `XX-${partial.id}`,
    phone: null,
    email: null,
    pixKey: null,
    detail: "",
    brokers: [],
    accessToken: "tok",
    createdAt: new Date(2026, 0, 1),
    totals,
    plazaIds: [],
    campaignIds: [],
    ...partial,
  };
}

// Avaré (av) e Tatuí (ta); campanhas c1 (Avaré) e c2 (Tatuí).
const ana = member({ id: "ana", kind: "CLIENTE", plazaIds: ["av"], campaignIds: ["c1"], brokers: [{ id: "b1", name: "Carlos" }] });
const bia = member({ id: "bia", kind: "PARCEIRO", plazaIds: ["av", "ta"], campaignIds: [], brokers: [{ id: "b1", name: "Carlos" }] });
const caio = member({ id: "caio", kind: "PARCEIRO", plazaIds: ["ta"], campaignIds: ["c2"], brokers: [{ id: "b2", name: "Juliana" }] });
const davi = member({ id: "davi", kind: "INDICADOR", plazaIds: ["ta"], campaignIds: ["c2"], brokers: [] });
const all = [ana, bia, caio, davi];
const ids = (list: NetworkMemberRow[]) => list.map((m) => m.id);

describe("filterMembers por praça", () => {
  it("traz quem atua na praça (corretor que a atende ou campanha em que indicou)", () => {
    expect(ids(filterMembers(all, { praca: "av" }))).toEqual(["ana", "bia"]);
    expect(ids(filterMembers(all, { praca: "ta" }))).toEqual(["bia", "caio", "davi"]);
  });

  it("quem atua em duas praças aparece nas duas", () => {
    expect(filterMembers(all, { praca: "av" })).toContain(bia);
    expect(filterMembers(all, { praca: "ta" })).toContain(bia);
  });

  it("praça sem ninguém devolve lista vazia", () => {
    expect(filterMembers(all, { praca: "itu" })).toEqual([]);
  });
});

describe("filterMembers por campanha", () => {
  it("traz só quem já indicou na campanha", () => {
    expect(ids(filterMembers(all, { campanha: "c2" }))).toEqual(["caio", "davi"]);
  });

  it("quem ainda não indicou em nenhuma campanha não entra", () => {
    expect(filterMembers(all, { campanha: "c1" })).not.toContain(bia);
  });
});

describe("filtros combinados", () => {
  it("praça + tipo responde 'quantos afiliados tem em Tatuí'", () => {
    expect(ids(filterMembers(all, { praca: "ta", tipo: "PARCEIRO" }))).toEqual(["bia", "caio"]);
  });

  it("campanha + corretor", () => {
    expect(ids(filterMembers(all, { campanha: "c2", corretor: "b2" }))).toEqual(["caio"]);
  });

  it("corretor=none traz quem indicou sem corretor", () => {
    expect(ids(filterMembers(all, { corretor: "none" }))).toEqual(["davi"]);
  });

  it("sem filtro, devolve todos", () => {
    expect(filterMembers(all, {})).toHaveLength(4);
  });
});

describe("countByKind", () => {
  it("conta cada tipo e o total", () => {
    expect(countByKind(all)).toEqual({ CLIENTE: 1, PARCEIRO: 2, INDICADOR: 1, total: 4 });
  });

  it("conta o resultado de um filtro", () => {
    expect(countByKind(filterMembers(all, { praca: "ta" }))).toEqual({
      CLIENTE: 0,
      PARCEIRO: 2,
      INDICADOR: 1,
      total: 3,
    });
  });

  it("lista vazia dá zeros", () => {
    expect(countByKind([])).toEqual({ CLIENTE: 0, PARCEIRO: 0, INDICADOR: 0, total: 0 });
  });
});
