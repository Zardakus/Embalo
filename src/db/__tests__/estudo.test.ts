import type { SQLiteDatabase } from "expo-sqlite";

import { carregarProximoEstudo } from "../estudo";

type Trilha = { id: string; nome: string; criadaEm: string };
type LinhaItem = {
  id: string;
  trilhaId: string;
  titulo: string;
  posicao: number;
  concluidoManual: number | null;
};

/** Banco falso que responde cada consulta de `carregarProximoEstudo` pela tabela lida. */
function bancoFalso({
  ativas = [],
  itens = [],
  concluidosEmSessao = [],
  temArquivada = false,
}: {
  ativas?: Trilha[];
  itens?: LinhaItem[];
  concluidosEmSessao?: string[];
  temArquivada?: boolean;
}) {
  const db = {
    getAllAsync: async (sql: string) => {
      if (sql.includes("FROM sessoes")) return concluidosEmSessao.map((itemId) => ({ itemId }));
      if (sql.includes("FROM itens")) return itens;
      return ativas;
    },
    getFirstAsync: async () => (temArquivada ? { id: "arquivada" } : null),
  };
  return db as unknown as SQLiteDatabase;
}

const ingles: Trilha = { id: "ingles", nome: "Inglês", criadaEm: "2026-11-01T00:00:00.000Z" };
const pos: Trilha = { id: "pos", nome: "Pós", criadaEm: "2026-11-10T00:00:00.000Z" };
const item = (id: string, trilhaId: string, posicao: number, concluidoManual: number | null) => ({
  id,
  trilhaId,
  titulo: `Item ${id}`,
  posicao,
  concluidoManual,
});

describe("carregarProximoEstudo", () => {
  it("sem trilha ativa, informa se há arquivadas", async () => {
    await expect(carregarProximoEstudo(bancoFalso({}))).resolves.toEqual({
      tipo: "sem-trilha",
      temArquivadas: false,
    });
    await expect(carregarProximoEstudo(bancoFalso({ temArquivada: true }))).resolves.toEqual({
      tipo: "sem-trilha",
      temArquivadas: true,
    });
  });

  it("com item pendente, devolve o próximo, lendo a marcação manual do banco", async () => {
    const db = bancoFalso({
      ativas: [ingles],
      itens: [item("a", "ingles", 0, 1), item("b", "ingles", 1, null)],
    });

    const situacao = await carregarProximoEstudo(db);

    expect(situacao).toMatchObject({
      tipo: "proximo",
      proximo: { trilha: ingles, item: { id: "b", concluidoManual: null } },
    });
  });

  it("tudo concluído devolve a trilha criada primeiro", async () => {
    const db = bancoFalso({
      ativas: [pos, ingles],
      itens: [item("a", "ingles", 0, 1), item("b", "pos", 0, null)],
      concluidosEmSessao: ["b"],
    });

    await expect(carregarProximoEstudo(db)).resolves.toEqual({
      tipo: "tudo-concluido",
      trilha: ingles,
    });
  });
});
