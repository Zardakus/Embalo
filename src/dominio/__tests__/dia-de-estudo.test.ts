import { diaDeEstudo, inicioDaSemana, somarDias } from "../dia-de-estudo";

// Datas montadas no fuso local, para os testes não dependerem do fuso da máquina.
// Meses de 1 a 12. 30/11/2026 é uma segunda-feira.
const local = (ano: number, mes: number, dia: number, hora: number, minuto = 0) =>
  new Date(ano, mes - 1, dia, hora, minuto);

describe("diaDeEstudo", () => {
  it("antes das 4h a sessão conta no dia anterior", () => {
    expect(diaDeEstudo(local(2026, 11, 30, 3, 59))).toBe("2026-11-29");
  });

  it("a partir das 4h00 conta no próprio dia", () => {
    expect(diaDeEstudo(local(2026, 11, 30, 4, 0))).toBe("2026-11-30");
  });

  it("vira o mês e o ano corretamente", () => {
    expect(diaDeEstudo(local(2027, 1, 1, 1, 30))).toBe("2026-12-31");
  });
});

describe("inicioDaSemana", () => {
  it("segunda-feira é o início da própria semana", () => {
    expect(inicioDaSemana("2026-11-30")).toBe("2026-11-30");
  });

  it("domingo pertence à semana que começou na segunda anterior", () => {
    expect(inicioDaSemana("2026-12-06")).toBe("2026-11-30");
  });

  it("segunda às 3h59 ainda é a semana anterior; às 4h00 já é a nova", () => {
    expect(inicioDaSemana(diaDeEstudo(local(2026, 11, 30, 3, 59)))).toBe("2026-11-23");
    expect(inicioDaSemana(diaDeEstudo(local(2026, 11, 30, 4, 0)))).toBe("2026-11-30");
  });

  it("atravessa a virada do ano", () => {
    expect(inicioDaSemana("2027-01-01")).toBe("2026-12-28");
  });
});

describe("somarDias", () => {
  it("soma e subtrai atravessando meses e anos", () => {
    expect(somarDias("2026-11-30", 1)).toBe("2026-12-01");
    expect(somarDias("2027-01-01", -1)).toBe("2026-12-31");
    expect(somarDias("2028-02-28", 1)).toBe("2028-02-29");
  });
});
