import {
  calcularConsistencia,
  META_PADRAO,
  metaVigente,
  type MetaSemanal,
  type SessaoEncerrada,
} from "../consistencia";

// Datas no fuso local. Semanas (segundas-feiras): 16/11, 23/11, 30/11/2026.
const local = (mes: number, dia: number, hora = 10, minuto = 0) =>
  new Date(2026, mes - 1, dia, hora, minuto);

const sessao = (inicio: Date, minutos = 10): SessaoEncerrada => ({
  inicio,
  duracaoSeg: minutos * 60,
});

/** Uma sessão válida em cada um dos dias indicados (mês 11 ou 12). */
const estudou = (dias: [number, number][]) => dias.map(([mes, dia]) => sessao(local(mes, dia)));

const calcular = (
  sessoes: SessaoEncerrada[],
  agora: Date,
  metas: MetaSemanal[] = [],
) => calcularConsistencia({ sessoes, metas, agora });

describe("metaVigente", () => {
  const metas = [
    { semanaInicio: "2026-11-16", metaDias: 3 },
    { semanaInicio: "2026-11-30", metaDias: 5 },
  ];

  it("usa a meta mais recente definida até a semana", () => {
    expect(metaVigente(metas, "2026-11-23")).toBe(3);
    expect(metaVigente(metas, "2026-11-30")).toBe(5);
    expect(metaVigente(metas, "2026-12-07")).toBe(5);
  });

  it("antes de qualquer meta definida, usa a padrão", () => {
    expect(metaVigente(metas, "2026-11-09")).toBe(META_PADRAO);
    expect(metaVigente([], "2026-11-30")).toBe(META_PADRAO);
  });
});

describe("calcularConsistencia", () => {
  const quarta = local(12, 2, 20); // semana de 30/11

  it("conta dias com sessão válida na semana, uma vez por dia", () => {
    const sessoes = [...estudou([[11, 30], [12, 1]]), sessao(local(12, 1, 21))];
    const r = calcular(sessoes, quarta);
    expect(r.diasNaSemana).toBe(2);
    expect(r.metaDaSemana).toBe(META_PADRAO);
    expect(r.semanaBatida).toBe(false);
  });

  it("sessão com menos de 5 min não conta o dia, mas conta os minutos", () => {
    const r = calcular([sessao(local(12, 1), 4), sessao(local(12, 2), 30)], quarta);
    expect(r.diasNaSemana).toBe(1);
    expect(r.minutosNaSemana).toBe(34);
  });

  it("minutos só da semana atual, arredondados para baixo", () => {
    const sessoes = [
      sessao(local(11, 27), 60), // semana anterior
      { inicio: local(12, 1), duracaoSeg: 10 * 60 + 59 },
    ];
    expect(calcular(sessoes, quarta).minutosNaSemana).toBe(10);
  });

  it("sessão às 3h59 de segunda conta na semana anterior", () => {
    const r = calcular([sessao(local(11, 30, 3, 59))], quarta);
    expect(r.diasNaSemana).toBe(0);
    expect(r.minutosNaSemana).toBe(0);
  });

  it("semana em andamento sem bater a meta não quebra a sequência", () => {
    const sessoes = estudou([
      [11, 16], [11, 17], [11, 18], // semana de 16/11: 3 dias
      [11, 23], [11, 24], [11, 25], // semana de 23/11: 3 dias
      [11, 30], // semana atual: só 1 dia até agora
    ]);
    const r = calcular(sessoes, quarta);
    expect(r.semanaBatida).toBe(false);
    expect(r.sequenciaSemanas).toBe(2);
  });

  it("semana atual batida soma 1 à sequência", () => {
    const sessoes = estudou([
      [11, 23], [11, 24], [11, 25],
      [11, 30], [12, 1], [12, 2],
    ]);
    const r = calcular(sessoes, quarta);
    expect(r.semanaBatida).toBe(true);
    expect(r.sequenciaSemanas).toBe(2);
  });

  it("semana fechada sem bater a meta quebra a sequência", () => {
    const sessoes = estudou([
      [11, 16], [11, 17], [11, 18], // batida
      [11, 23], // não batida
      [11, 30], [12, 1], [12, 2], // atual batida
    ]);
    expect(calcular(sessoes, quarta).sequenciaSemanas).toBe(1);
  });

  it("sem histórico, a sequência é zero", () => {
    expect(calcular([], quarta).sequenciaSemanas).toBe(0);
  });

  it("semanas fechadas usam a meta que valia nelas", () => {
    const sessoes = estudou([
      [11, 16], [11, 17], // 2 dias: batida com meta 2
      [11, 23], [11, 24], // 2 dias: não batida com meta 4
      [11, 30], [12, 1], // atual: 2 dias com meta 4
    ]);
    const metas = [
      { semanaInicio: "2026-11-16", metaDias: 2 },
      { semanaInicio: "2026-11-23", metaDias: 4 },
    ];
    const r = calcular(sessoes, quarta, metas);
    expect(r.metaDaSemana).toBe(4);
    expect(r.sequenciaSemanas).toBe(0);

    const metaReduzidaAgora = [...metas, { semanaInicio: "2026-11-30", metaDias: 2 }];
    // Reduzir a meta agora só afeta a semana atual: a de 23/11 continua não batida.
    expect(calcular(sessoes, quarta, metaReduzidaAgora).sequenciaSemanas).toBe(1);
  });

  it("% dos últimos 7 dias de estudo, incluindo hoje", () => {
    const sessoes = estudou([
      [11, 25], // 8 dias antes: fora da janela
      [11, 26], [11, 28], [12, 2],
    ]);
    expect(calcular(sessoes, quarta).percentual7Dias).toBe(43); // 3/7
  });
});

describe("modo de volta", () => {
  const quarta = local(12, 2, 20); // hoje = 02/12; ontem = 01/12; anteontem = 30/11

  it("não ativa no primeiro uso", () => {
    expect(calcular([], quarta).modoDeVolta).toBe(false);
  });

  it("não ativa quando o histórico só tem sessões curtas", () => {
    expect(calcular([sessao(local(11, 30), 4)], quarta).modoDeVolta).toBe(false);
  });

  it("ativa quando estudou anteontem e faltou ontem", () => {
    expect(calcular(estudou([[11, 30]]), quarta).modoDeVolta).toBe(true);
  });

  it("não ativa quando faltou anteontem mas estudou ontem", () => {
    expect(calcular(estudou([[11, 28], [12, 1]]), quarta).modoDeVolta).toBe(false);
  });

  it("some depois da primeira sessão válida do dia", () => {
    expect(calcular(estudou([[11, 30], [12, 2]]), quarta).modoDeVolta).toBe(false);
  });

  it("continua ativo se hoje só houve sessão curta", () => {
    const sessoes = [...estudou([[11, 30]]), sessao(local(12, 2, 9), 3)];
    expect(calcular(sessoes, quarta).modoDeVolta).toBe(true);
  });

  it("sessão às 3h59 de hoje conta como ontem", () => {
    const sessoes = [...estudou([[11, 29]]), sessao(local(12, 2, 3, 59))];
    expect(calcular(sessoes, quarta).modoDeVolta).toBe(false);
  });
});
