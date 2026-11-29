import type { SQLiteDatabase } from "expo-sqlite";

import { criarTrilha } from "../trilhas";

jest.mock("expo-crypto", () => {
  let contador = 0;
  return { randomUUID: () => `uuid-${++contador}` };
});

type Chamada = { sql: string; params: Record<string, unknown> };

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
      if (!emTransacao) throw new Error("escrita fora da transação");
      chamadas.push({ sql, params });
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
    expect(chamadas[0].sql).toContain("INSERT INTO trilhas");
    expect(chamadas[0].params).toMatchObject({ $id: id, $nome: "Inglês" });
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
});
