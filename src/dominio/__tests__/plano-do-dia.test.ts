import { planejarDia, type SessaoDaTrilha } from "../plano-do-dia";
import type { ItemParaPlano, TrilhaParaPlano } from "../progresso";

// Datas no fuso local. Semana atual: segunda 30/11/2026; hoje é quarta, 02/12.
const local = (mes: number, dia: number, hora = 10, minuto = 0) =>
  new Date(2026, mes - 1, dia, hora, minuto);
const agora = local(12, 2, 20);

const trilha = (id: string, frequenciaSemanal = 3, criadaEm = "2026-11-01"): TrilhaParaPlano => ({
  id,
  nome: `Trilha ${id}`,
  criadaEm: `${criadaEm}T00:00:00.000Z`,
  frequenciaSemanal,
});

const item = (
  id: string,
  trilhaId: string,
  posicao = 0,
  concluidoManual: boolean | null = null,
): ItemParaPlano => ({ id, trilhaId, titulo: `Item ${id}`, posicao, concluidoManual });

/** Um item pendente em cada trilha. */
const umItemEm = (...trilhas: TrilhaParaPlano[]) => trilhas.map((t) => item(`${t.id}-1`, t.id));

const sessao = (trilhaId: string, inicio: Date, minutos = 10): SessaoDaTrilha => ({
  trilhaId,
  inicio,
  duracaoSeg: minutos * 60,
});

const nenhum = new Set<string>();

const ordem = ({
  trilhas,
  itens = umItemEm(...trilhas),
  sessoes = [],
  concluidos = nenhum,
}: {
  trilhas: TrilhaParaPlano[];
  itens?: ItemParaPlano[];
  sessoes?: SessaoDaTrilha[];
  concluidos?: ReadonlySet<string>;
}) =>
  planejarDia({ trilhas, itens, idsConcluidosEmSessao: concluidos, sessoes, agora }).map(
    (candidata) => candidata.trilha.id,
  );

describe("planejarDia — déficit semanal", () => {
  const ingles = trilha("ingles");
  const pos = trilha("pos");

  it("escolhe a trilha com maior déficit (frequência − dias estudados nela na semana)", () => {
    const sessoes = [sessao("ingles", local(11, 30)), sessao("ingles", local(12, 1))];
    expect(ordem({ trilhas: [ingles, pos], sessoes })).toEqual(["pos", "ingles"]);
  });

  it("frequência maior gera déficit maior", () => {
    expect(ordem({ trilhas: [trilha("a", 2), trilha("b", 5)] })).toEqual(["b", "a"]);
  });

  it("déficit pode ficar negativo e a trilha continua candidata", () => {
    const sessoes = [
      sessao("ingles", local(11, 30)),
      sessao("ingles", local(12, 1)),
      sessao("ingles", local(12, 2)),
    ];
    expect(ordem({ trilhas: [trilha("ingles", 1), trilha("pos", 1)], sessoes })).toEqual([
      "pos",
      "ingles",
    ]);
  });
});

describe("planejarDia — o que conta como dia estudado na trilha", () => {
  const ingles = trilha("ingles");
  const pos = trilha("pos", 3, "2026-11-10");

  it("sessão com menos de 5 min não reduz o déficit", () => {
    // Inglês só tem sessão curta: empata com Pós e vence por ter sido criada antes.
    const sessoes = [sessao("ingles", local(12, 1), 4)];
    expect(ordem({ trilhas: [pos, ingles], sessoes })).toEqual(["ingles", "pos"]);
  });

  it("duas sessões no mesmo dia contam um dia só", () => {
    const sessoes = [
      sessao("ingles", local(12, 1, 9)),
      sessao("ingles", local(12, 1, 21)),
      sessao("pos", local(11, 30)),
      sessao("pos", local(12, 1)),
    ];
    // Inglês: 3 − 1 = 2; Pós: 3 − 2 = 1.
    expect(ordem({ trilhas: [pos, ingles], sessoes })).toEqual(["ingles", "pos"]);
  });

  it("sessão da semana passada não conta", () => {
    const sessoes = [sessao("ingles", local(11, 27)), sessao("ingles", local(11, 28))];
    // Os dois têm déficit 3; Pós nunca foi estudada, então vence o desempate.
    expect(ordem({ trilhas: [ingles, pos], sessoes })).toEqual(["pos", "ingles"]);
  });

  it("sessão às 3h59 de segunda conta na semana anterior", () => {
    const sessoes = [
      sessao("ingles", local(11, 30, 3, 59)), // ainda é domingo
      sessao("pos", local(11, 30, 4, 0)), // já é segunda
    ];
    // Inglês: déficit 3; Pós: déficit 2.
    expect(ordem({ trilhas: [ingles, pos], sessoes })).toEqual(["ingles", "pos"]);
  });
});

describe("planejarDia — desempates", () => {
  it("no mesmo déficit, a nunca estudada vem antes da estudada", () => {
    const sessoes = [sessao("ingles", local(11, 20))];
    expect(ordem({ trilhas: [trilha("ingles"), trilha("pos")], sessoes })).toEqual([
      "pos",
      "ingles",
    ]);
  });

  it("no mesmo déficit, vem a estudada há mais tempo", () => {
    const sessoes = [sessao("ingles", local(11, 25)), sessao("pos", local(11, 20))];
    expect(ordem({ trilhas: [trilha("ingles"), trilha("pos")], sessoes })).toEqual([
      "pos",
      "ingles",
    ]);
  });

  it("a última sessão curta não conta como estudo", () => {
    const sessoes = [
      sessao("ingles", local(11, 20)),
      sessao("ingles", local(11, 27), 3), // curta: não muda o último estudo
      sessao("pos", local(11, 24)),
    ];
    expect(ordem({ trilhas: [trilha("ingles"), trilha("pos")], sessoes })).toEqual([
      "ingles",
      "pos",
    ]);
  });

  it("empate em tudo vai para a criada primeiro, independentemente da ordem recebida", () => {
    const recente = trilha("pos", 3, "2026-11-10");
    const antiga = trilha("ingles", 3, "2026-11-01");
    expect(ordem({ trilhas: [recente, antiga] })).toEqual(["ingles", "pos"]);
  });
});

describe("planejarDia — itens", () => {
  const ingles = trilha("ingles", 7);
  const pos = trilha("pos", 1);

  it("deixa de fora a trilha sem item pendente, mesmo com maior déficit", () => {
    const itens = [item("i1", "ingles", 0, true), item("p1", "pos")];
    expect(ordem({ trilhas: [ingles, pos], itens })).toEqual(["pos"]);
  });

  it("o próximo item é o primeiro não concluído pela posição", () => {
    const itens = [
      item("i3", "ingles", 2),
      item("i1", "ingles", 0),
      item("i2", "ingles", 1),
    ];
    const [primeira] = planejarDia({
      trilhas: [ingles],
      itens,
      idsConcluidosEmSessao: new Set(["i1"]),
      sessoes: [],
      agora,
    });
    expect(primeira.item.id).toBe("i2");
  });

  it("a marcação manual prevalece sobre as sessões", () => {
    const itens = [item("i1", "ingles", 0, false), item("i2", "ingles", 1)];
    const [primeira] = planejarDia({
      trilhas: [ingles],
      itens,
      idsConcluidosEmSessao: new Set(["i1"]),
      sessoes: [],
      agora,
    });
    expect(primeira.item.id).toBe("i1");
  });

  it("devolve lista vazia quando nada está pendente", () => {
    const itens = [item("i1", "ingles")];
    expect(ordem({ trilhas: [ingles], itens, concluidos: new Set(["i1"]) })).toEqual([]);
    expect(ordem({ trilhas: [] })).toEqual([]);
  });

  it("devolve todas as candidatas, cada uma com seu próximo item", () => {
    const resultado = planejarDia({
      trilhas: [pos, ingles],
      itens: [item("p1", "pos"), item("i1", "ingles")],
      idsConcluidosEmSessao: nenhum,
      sessoes: [],
      agora,
    });
    expect(resultado.map(({ trilha: t, item: i }) => [t.id, i.id])).toEqual([
      ["ingles", "i1"],
      ["pos", "p1"],
    ]);
  });
});
