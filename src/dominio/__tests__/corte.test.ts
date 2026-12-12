import {
  decidirCorte,
  deveGravarInteracao,
  INTERVALO_GRAVACAO_SEG,
  prazoDoCorte,
  prazoVencido,
} from "../corte";

const ultimaInteracao = new Date("2026-12-02T14:32:00.000Z");
const depois = (min: number) => new Date(ultimaInteracao.getTime() + min * 60_000);

describe("prazo sem interação", () => {
  it("vence 90 minutos depois da última interação", () => {
    expect(prazoDoCorte(ultimaInteracao, 90)).toEqual(depois(90));
  });

  it("vence no instante exato do prazo", () => {
    expect(prazoVencido(ultimaInteracao, depois(89.99), 90)).toBe(false);
    expect(prazoVencido(ultimaInteracao, depois(90), 90)).toBe(true);
  });
});

describe("decidirCorte", () => {
  const decidir = (minutosDepois: number, resposta: "sim" | "nao" | null) =>
    decidirCorte({ ultimaInteracao, agora: depois(minutosDepois), resposta, prazoMin: 90 });

  it("antes do prazo e sem resposta, não faz nada", () => {
    expect(decidir(89, null)).toEqual({ tipo: "nada" });
  });

  it("no prazo e depois dele, encerra na última interação", () => {
    expect(decidir(90, null)).toEqual({ tipo: "encerrar", fim: ultimaInteracao });
    expect(decidir(300, null)).toEqual({ tipo: "encerrar", fim: ultimaInteracao });
  });

  it("\"Sim\" continua, mesmo depois do prazo", () => {
    expect(decidir(95, "sim")).toEqual({ tipo: "continuar" });
    expect(decidir(10, "sim")).toEqual({ tipo: "continuar" });
  });

  it("\"Não\" encerra na última interação, mesmo antes do prazo", () => {
    expect(decidir(10, "nao")).toEqual({ tipo: "encerrar", fim: ultimaInteracao });
  });
});

describe("deveGravarInteracao", () => {
  const agora = new Date("2026-12-02T15:00:00.000Z");
  const segundosAntes = (seg: number) => new Date(agora.getTime() - seg * 1000);

  it("grava o primeiro toque", () => {
    expect(deveGravarInteracao(null, agora)).toBe(true);
  });

  it("grava no máximo uma vez por minuto", () => {
    expect(INTERVALO_GRAVACAO_SEG).toBe(60);
    expect(deveGravarInteracao(segundosAntes(59), agora)).toBe(false);
    expect(deveGravarInteracao(segundosAntes(60), agora)).toBe(true);
  });
});
