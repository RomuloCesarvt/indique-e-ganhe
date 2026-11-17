import { describe, expect, it } from "vitest";
import { maskName, publicLeadStatus, whatsappTo } from "./network";

describe("maskName (privacidade de quem foi indicado)", () => {
  it("mostra o primeiro nome e a inicial do último", () => {
    expect(maskName("Ana Paula Siqueira")).toBe("Ana S.");
    expect(maskName("  João   Silva ")).toBe("João S.");
  });

  it("nome único aparece inteiro", () => {
    expect(maskName("Marina")).toBe("Marina");
  });
});

describe("publicLeadStatus (o que quem indicou enxerga)", () => {
  it("agrupa válido e em atendimento na mesma etapa", () => {
    expect(publicLeadStatus("VALID", "A_LIBERAR").step).toBe(1);
    expect(publicLeadStatus("IN_SERVICE", "A_LIBERAR").step).toBe(1);
  });

  it("segue as quatro etapas até a venda", () => {
    expect(publicLeadStatus("NEW", "A_LIBERAR").label).toBe("Recebida");
    expect(publicLeadStatus("RESERVED", "A_LIBERAR").label).toBe("Reserva");
    expect(publicLeadStatus("SOLD", "A_LIBERAR").label).toBe("Venda validada");
  });

  it("cancelado vira 'Não avançou', com tom gentil", () => {
    const result = publicLeadStatus("CANCELED", "CANCELADO");
    expect(result.step).toBe(-1);
    expect(result.label).toBe("Não avançou");
  });

  it("na venda, o texto acompanha a situação do benefício", () => {
    expect(publicLeadStatus("SOLD", "A_LIBERAR").detail).toMatch(/sendo liberado/);
    expect(publicLeadStatus("SOLD", "LIBERADO").detail).toMatch(/PIX sai em breve/);
    expect(publicLeadStatus("SOLD", "PAGO").detail).toMatch(/pago no PIX/);
  });

  it("status desconhecido não quebra: vira Recebida", () => {
    expect(publicLeadStatus("???", "A_LIBERAR").step).toBe(0);
  });
});

describe("whatsappTo", () => {
  it("acrescenta o 55 e codifica o texto", () => {
    expect(whatsappTo("(14) 99188-4926", "Olá, tudo bem?")).toBe(
      "https://wa.me/5514991884926?text=Ol%C3%A1%2C%20tudo%20bem%3F",
    );
  });

  it("não repete o 55 quando o número já tem código do país", () => {
    expect(whatsappTo("5514991884926", "oi")).toBe("https://wa.me/5514991884926?text=oi");
  });
});
