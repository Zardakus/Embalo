import {
  contarConcluidos,
  escolherProximoEstudo,
  itemConcluido,
  ordenarPorCriacao,
  type ItemParaPlano,
  type TrilhaParaPlano,
} from "../progresso";

const trilha = (id: string, criadaEm: string): TrilhaParaPlano => ({
  id,
  nome: `Trilha ${id}`,
  criadaEm,
});

const item = (
  id: string,
  trilhaId: string,
  posicao: number,
  concluidoManual: boolean | null = null,
): ItemParaPlano => ({ id, trilhaId, titulo: `Item ${id}`, posicao, concluidoManual });

const nenhum = new Set<string>();

describe("itemConcluido", () => {
  it("sem marcação manual, vale o que as sessões dizem", () => {
    expect(itemConcluido(item("a", "t", 0), new Set(["a"]))).toBe(true);
    expect(itemConcluido(item("a", "t", 0), nenhum)).toBe(false);
  });

  it("marcação manual como concluído prevalece", () => {
    expect(itemConcluido(item("a", "t", 0, true), nenhum)).toBe(true);
  });

  it("marcação manual como não concluído prevalece sobre as sessões", () => {
    expect(itemConcluido(item("a", "t", 0, false), new Set(["a"]))).toBe(false);
  });
});

describe("escolherProximoEstudo", () => {
  const ingles = trilha("ingles", "2026-11-01T00:00:00.000Z");
  const pos = trilha("pos", "2026-11-10T00:00:00.000Z");

  it("pega o primeiro item não concluído pela posição", () => {
    const itens = [item("i2", "ingles", 1), item("i1", "ingles", 0)];
    expect(escolherProximoEstudo([ingles], itens, nenhum)?.item.id).toBe("i1");
  });

  it("pula itens concluídos", () => {
    const itens = [item("i1", "ingles", 0), item("i2", "ingles", 1)];
    expect(escolherProximoEstudo([ingles], itens, new Set(["i1"]))?.item.id).toBe("i2");
  });

  it("escolhe a trilha criada primeiro, independentemente da ordem recebida", () => {
    const itens = [item("p1", "pos", 0), item("i1", "ingles", 0)];
    const proximo = escolherProximoEstudo([pos, ingles], itens, nenhum);
    expect(proximo?.trilha.id).toBe("ingles");
    expect(proximo?.item.id).toBe("i1");
  });

  it("pula a trilha sem item pendente", () => {
    const itens = [item("i1", "ingles", 0, true), item("p1", "pos", 0)];
    expect(escolherProximoEstudo([ingles, pos], itens, nenhum)?.trilha.id).toBe("pos");
  });

  it("devolve null quando nada está pendente", () => {
    const itens = [item("i1", "ingles", 0)];
    expect(escolherProximoEstudo([ingles], itens, new Set(["i1"]))).toBeNull();
    expect(escolherProximoEstudo([], [], nenhum)).toBeNull();
  });
});

describe("contarConcluidos", () => {
  it("conta total e concluídos por trilha, com a marcação manual prevalecendo", () => {
    const itens = [
      item("a", "ingles", 0), // concluído em sessão
      item("b", "ingles", 1, false), // concluído em sessão, mas desmarcado à mão
      item("c", "ingles", 2, true), // marcado à mão
      item("d", "pos", 0),
    ];

    const progresso = contarConcluidos(itens, new Set(["a", "b"]));

    expect(progresso.get("ingles")).toEqual({ total: 3, concluidos: 2 });
    expect(progresso.get("pos")).toEqual({ total: 1, concluidos: 0 });
    expect(progresso.get("outra")).toBeUndefined();
  });
});

describe("ordenarPorCriacao", () => {
  it("põe as criadas primeiro na frente, sem alterar a lista recebida", () => {
    const recente = trilha("pos", "2026-11-10T00:00:00.000Z");
    const antiga = trilha("ingles", "2026-11-01T00:00:00.000Z");
    const lista = [recente, antiga];

    expect(ordenarPorCriacao(lista)).toEqual([antiga, recente]);
    expect(lista).toEqual([recente, antiga]);
  });
});
