import type { SQLiteDatabase } from "expo-sqlite";

import {
  arquivarTrilha,
  criarTrilha,
  definirFrequencia,
  reativarTrilha,
  renomearTrilha,
} from "../trilhas";

jest.mock("expo-crypto", () => {
  let contador = 0;
  return { randomUUID: () => `uuid-${++contador}` };
});

type Chamada = { sql: string; params: Record<string, unknown>; emTransacao: boolean };

function bancoFalso() {
  const chamadas: Chamada[] = [];
  let emTransacao = false;
  const db = {
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      emTransacao = true;
      await tarefa();
      emTransacao = false;
    },
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      chamadas.push({ sql, params, emTransacao });
      return { lastInsertRowId: chamadas.length, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, chamadas };
}

describe("criarTrilha", () => {
  it("grava a trilha com nome aparado e os itens em ordem, numa transação", async () => {
    const { db, chamadas } = bancoFalso();

    const id = await criarTrilha(db, "  Inglês  ", ["Lição 1", "Lição 2"]);

    expect(chamadas).toHaveLength(3);
    expect(chamadas.every((c) => c.emTransacao)).toBe(true);
    expect(chamadas[0].sql).toContain("INSERT INTO trilhas");
    expect(chamadas[0].params).toMatchObject({ $id: id, $nome: "Inglês", $frequencia: 3 });
    expect(chamadas.slice(1).map((c) => c.params)).toEqual([
      expect.objectContaining({ $trilhaId: id, $titulo: "Lição 1", $posicao: 0 }),
      expect.objectContaining({ $trilhaId: id, $titulo: "Lição 2", $posicao: 1 }),
    ]);
  });

  it("recusa trilha sem nome", async () => {
    const { db, chamadas } = bancoFalso();
    await expect(criarTrilha(db, "   ", ["Lição 1"])).rejects.toThrow("nome");
    expect(chamadas).toHaveLength(0);
  });

  it("recusa trilha sem itens", async () => {
    const { db, chamadas } = bancoFalso();
    await expect(criarTrilha(db, "Inglês", [])).rejects.toThrow("item");
    expect(chamadas).toHaveLength(0);
  });

  it("grava a frequência escolhida", async () => {
    const { db, chamadas } = bancoFalso();
    await criarTrilha(db, "Inglês", ["Lição 1"], 5);
    expect(chamadas[0].params).toMatchObject({ $frequencia: 5 });
  });

  it("recusa frequência fora de 1 a 7", async () => {
    const { db, chamadas } = bancoFalso();
    await expect(criarTrilha(db, "Inglês", ["Lição 1"], 0)).rejects.toThrow("frequência");
    expect(chamadas).toHaveLength(0);
  });
});

describe("definirFrequencia", () => {
  it("grava de 1 a 7 vezes por semana", async () => {
    const { db, chamadas } = bancoFalso();
    await definirFrequencia(db, "trilha-1", 1);
    await definirFrequencia(db, "trilha-1", 7);
    expect(chamadas.map((c) => c.params)).toEqual([
      { $id: "trilha-1", $vezes: 1 },
      { $id: "trilha-1", $vezes: 7 },
    ]);
  });

  it.each([0, 8, 2.5])("recusa %p", async (vezes) => {
    const { db, chamadas } = bancoFalso();
    await expect(definirFrequencia(db, "trilha-1", vezes)).rejects.toThrow("frequência");
    expect(chamadas).toHaveLength(0);
  });
});

describe("renomearTrilha", () => {
  it("grava o nome aparado e recusa nome vazio", async () => {
    const { db, chamadas } = bancoFalso();
    await renomearTrilha(db, "trilha-1", "  Pós  ");
    await expect(renomearTrilha(db, "trilha-1", "  ")).rejects.toThrow("nome");
    expect(chamadas.map((c) => c.params)).toEqual([{ $id: "trilha-1", $nome: "Pós" }]);
  });
});

describe("arquivar e reativar", () => {
  it("muda só o status; itens e sessões ficam", async () => {
    const { db, chamadas } = bancoFalso();
    await arquivarTrilha(db, "trilha-1");
    await reativarTrilha(db, "trilha-1");
    expect(chamadas.map((c) => c.params)).toEqual([
      { $id: "trilha-1", $status: "arquivada" },
      { $id: "trilha-1", $status: "ativa" },
    ]);
    expect(chamadas.every((c) => c.sql.startsWith("UPDATE trilhas SET status"))).toBe(true);
  });
});
