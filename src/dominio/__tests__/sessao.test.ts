import {
  duracaoSegundos,
  formatarCronometro,
  MINIMO_VALIDO_SEG,
  sessaoValida,
} from "../sessao";

const inicio = new Date("2026-11-29T10:00:00.000Z");
const depois = (seg: number) => new Date(inicio.getTime() + seg * 1000);

describe("duracaoSegundos", () => {
  it("conta segundos inteiros entre início e fim", () => {
    expect(duracaoSegundos(inicio, depois(125))).toBe(125);
  });

  it("descarta frações de segundo", () => {
    expect(duracaoSegundos(inicio, new Date(inicio.getTime() + 1999))).toBe(1);
  });

  it("nunca é negativa (relógio do aparelho voltou)", () => {
    expect(duracaoSegundos(inicio, depois(-30))).toBe(0);
  });
});

describe("sessaoValida", () => {
  it("4min59s não conta para o dia", () => {
    expect(sessaoValida(4 * 60 + 59)).toBe(false);
  });

  it("5min contam para o dia", () => {
    expect(sessaoValida(MINIMO_VALIDO_SEG)).toBe(true);
    expect(MINIMO_VALIDO_SEG).toBe(300);
  });
});

describe("formatarCronometro", () => {
  it.each([
    [0, "00:00"],
    [59, "00:59"],
    [60, "01:00"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3 * 3600 + 5 * 60 + 9, "3:05:09"],
  ])("%i segundos → %s", (seg, esperado) => {
    expect(formatarCronometro(seg)).toBe(esperado);
  });
});
