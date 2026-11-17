import { describe, expect, it } from "vitest";
import {
  brokerLevel,
  campaignPhase,
  endOfDay,
  leadReward,
  leadStatus,
  paymentStatus,
  parseHighlights,
  productStage,
  PRODUCT_STAGE_KEYS,
} from "./domain";

describe("campaignPhase", () => {
  const start = new Date(2026, 0, 1);
  const end = new Date(2026, 0, 31); // gravada à meia-noite

  it("antes do início está agendada", () => {
    expect(campaignPhase(start, end, new Date(2025, 11, 31)).phase).toBe("scheduled");
  });

  it("dentro da vigência está ativa", () => {
    expect(campaignPhase(start, end, new Date(2026, 0, 15)).phase).toBe("active");
  });

  it("o último dia vale inteiro, até 23:59", () => {
    expect(campaignPhase(start, end, new Date(2026, 0, 31, 23, 30)).phase).toBe("active");
  });

  it("depois do último dia está encerrada", () => {
    expect(campaignPhase(start, end, new Date(2026, 1, 1, 0, 1)).phase).toBe("expired");
  });
});

describe("endOfDay", () => {
  it("leva a data ao fim do dia sem alterar a original", () => {
    const original = new Date(2026, 5, 10);
    const result = endOfDay(original);
    expect(result.getHours()).toBe(23);
    expect(result.getMinutes()).toBe(59);
    expect(original.getHours()).toBe(0);
  });
});

describe("leadReward (valor congelado do benefício)", () => {
  it("usa o valor gravado na indicação, mesmo que a campanha tenha mudado", () => {
    expect(leadReward({ rewardAmountBrl: 500, campaign: { rewardAmountBrl: 1000 } })).toBe(500);
  });

  it("cai no valor da campanha nas indicações antigas, sem valor gravado", () => {
    expect(leadReward({ rewardAmountBrl: null, campaign: { rewardAmountBrl: 1000 } })).toBe(1000);
    expect(leadReward({ campaign: { rewardAmountBrl: 750 } })).toBe(750);
  });

  it("respeita um valor gravado igual a zero", () => {
    expect(leadReward({ rewardAmountBrl: 0, campaign: { rewardAmountBrl: 1000 } })).toBe(0);
  });
});

describe("brokerLevel", () => {
  it("começa como Semente", () => {
    const level = brokerLevel(0);
    expect(level.current.name).toBe("Semente");
    expect(level.next?.name).toBe("Muda");
    expect(level.missing).toBe(3);
    expect(level.progress).toBe(0);
  });

  it("sobe de nível exatamente nos marcos", () => {
    expect(brokerLevel(2).current.name).toBe("Semente");
    expect(brokerLevel(3).current.name).toBe("Muda");
    expect(brokerLevel(10).current.name).toBe("Árvore");
    expect(brokerLevel(25).current.name).toBe("Floresta");
  });

  it("calcula o progresso até o próximo nível", () => {
    expect(brokerLevel(6).progress).toBeCloseTo((6 - 3) / (10 - 3));
  });

  it("no último nível o progresso fica cheio e não falta nada", () => {
    const level = brokerLevel(80);
    expect(level.next).toBeUndefined();
    expect(level.progress).toBe(1);
    expect(level.missing).toBe(0);
  });
});

describe("rótulos de status", () => {
  it("traduz os estados conhecidos", () => {
    expect(leadStatus("SOLD").label).toBe("Venda concluída");
    expect(paymentStatus("PAGO").label).toBe("Pago");
  });

  it("estado desconhecido cai no primeiro da lista, sem quebrar a tela", () => {
    expect(leadStatus("QUALQUER").label).toBe("Novo");
    expect(paymentStatus("QUALQUER").label).toBe("A liberar");
  });
});

describe("fases do empreendimento", () => {
  it("inclui 'Últimas unidades'", () => {
    expect(PRODUCT_STAGE_KEYS).toContain("ULTIMAS_UNIDADES");
    expect(productStage("ULTIMAS_UNIDADES").label).toBe("Últimas unidades");
  });

  it("fase desconhecida ou vazia vira Lançamento", () => {
    expect(productStage("???").label).toBe("Lançamento");
    expect(productStage(null).label).toBe("Lançamento");
  });
});

describe("parseHighlights", () => {
  it("separa os diferenciais por barra e ignora vazios", () => {
    expect(parseHighlights(" Clube completo | Portaria 24h ||")).toEqual(["Clube completo", "Portaria 24h"]);
    expect(parseHighlights(null)).toEqual([]);
  });
});
