import {
  duracaoSegundos,
  formatarCronometro,
  formatarHora,
  instanteDaMeta,
  metaAtingida,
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

describe("meta suave", () => {
  it("é atingida no início + meta", () => {
    expect(instanteDaMeta(inicio, 20)).toEqual(depois(20 * 60));
  });

  it("vale a partir do instante da meta e o cronômetro segue", () => {
    expect(metaAtingida(inicio, 20, depois(20 * 60 - 1))).toBe(false);
    expect(metaAtingida(inicio, 20, depois(20 * 60))).toBe(true);
    expect(metaAtingida(inicio, 20, depois(3 * 3600))).toBe(true);
  });

  it("sem meta, nunca é atingida", () => {
    expect(instanteDaMeta(inicio, null)).toBeNull();
    expect(metaAtingida(inicio, null, depois(10 * 3600))).toBe(false);
  });
});

describe("formatarHora", () => {
  it("mostra a hora local com dois dígitos", () => {
    expect(formatarHora(new Date(2026, 11, 2, 9, 5))).toBe("09:05");
    expect(formatarHora(new Date(2026, 11, 2, 14, 32, 59))).toBe("14:32");
  });
});
