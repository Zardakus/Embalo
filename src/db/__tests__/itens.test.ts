import type { SQLiteDatabase } from "expo-sqlite";

import {
  adicionarItens,
  apagarItem,
  marcarConcluido,
  moverItem,
  renomearItem,
} from "../itens";

jest.mock("expo-crypto", () => {
  let contador = 0;
  return { randomUUID: () => `uuid-${++contador}` };
});

type Escrita = { sql: string; params: Record<string, unknown>; emTransacao: boolean };

/** Banco falso: devolve as respostas dadas às leituras e registra as escritas. */
function bancoFalso({ primeiro = null, todos = [] }: { primeiro?: unknown; todos?: unknown[] } = {}) {
  const escritas: Escrita[] = [];
  let emTransacao = false;
  const db = {
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      emTransacao = true;
      try {
        await tarefa();
      } finally {
        emTransacao = false;
      }
    },
    getFirstAsync: async () => primeiro,
    getAllAsync: async () => todos,
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params, emTransacao });
      return { lastInsertRowId: escritas.length, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, escritas };
}

describe("adicionarItens", () => {
  it("grava no fim da trilha, depois da maior posição, numa transação", async () => {
    const { db, escritas } = bancoFalso({ primeiro: { maior: 4 } });

    await adicionarItens(db, "trilha-1", ["Lição 6", "Lição 7"]);

    expect(escritas.map((e) => e.params)).toEqual([
      expect.objectContaining({ $trilhaId: "trilha-1", $titulo: "Lição 6", $posicao: 5 }),
      expect.objectContaining({ $trilhaId: "trilha-1", $titulo: "Lição 7", $posicao: 6 }),
    ]);
    expect(escritas.every((e) => e.emTransacao)).toBe(true);
  });

  it("começa da posição 0 quando a trilha não tem itens", async () => {
    const { db, escritas } = bancoFalso({ primeiro: { maior: null } });

    await adicionarItens(db, "trilha-1", ["Lição 1"]);

    expect(escritas[0].params).toMatchObject({ $posicao: 0 });
  });

  it("recusa lista vazia", async () => {
    const { db, escritas } = bancoFalso();
    await expect(adicionarItens(db, "trilha-1", [])).rejects.toThrow("item");
    expect(escritas).toHaveLength(0);
  });
});

describe("renomearItem", () => {
  it("grava o título sem espaços nas pontas", async () => {
    const { db, escritas } = bancoFalso();

    await renomearItem(db, "item-1", "  Lição 1 — revisão  ");

    expect(escritas[0].params).toEqual({ $id: "item-1", $titulo: "Lição 1 — revisão" });
  });

  it("recusa título vazio", async () => {
    const { db, escritas } = bancoFalso();
    await expect(renomearItem(db, "item-1", "   ")).rejects.toThrow("título");
    expect(escritas).toHaveLength(0);
  });
});

describe("moverItem", () => {
  const ordem = [
    { id: "a", posicao: 0 },
    { id: "b", posicao: 1 },
    { id: "c", posicao: 2 },
  ];

  it("troca de lugar com o vizinho e só regrava o que mudou", async () => {
    const { db, escritas } = bancoFalso({ todos: ordem });

    await moverItem(db, "c", -1);

    expect(escritas.map((e) => e.params)).toEqual([
      { $id: "c", $posicao: 1 },
      { $id: "b", $posicao: 2 },
    ]);
    expect(escritas.every((e) => e.emTransacao)).toBe(true);
  });

  it("normaliza posições com buracos (depois de apagar itens)", async () => {
    const comBuracos = [
      { id: "a", posicao: 0 },
      { id: "b", posicao: 3 },
      { id: "c", posicao: 7 },
    ];
    const { db, escritas } = bancoFalso({ todos: comBuracos });

    await moverItem(db, "a", 1);

    expect(escritas.map((e) => e.params)).toEqual([
      { $id: "b", $posicao: 0 },
      { $id: "a", $posicao: 1 },
      { $id: "c", $posicao: 2 },
    ]);
  });

  it("na ponta, não grava nada", async () => {
    const { db, escritas } = bancoFalso({ todos: ordem });

    await moverItem(db, "a", -1);

    expect(escritas).toHaveLength(0);
  });
});

describe("apagarItem", () => {
  it("apaga quando a trilha tem outros itens", async () => {
    const { db, escritas } = bancoFalso({ primeiro: { total: 2 } });

    await apagarItem(db, "item-1");

    expect(escritas).toHaveLength(1);
    expect(escritas[0].sql).toContain("DELETE FROM itens");
    expect(escritas[0].params).toEqual({ $id: "item-1" });
  });

  it("recusa apagar o último item da trilha", async () => {
    const { db, escritas } = bancoFalso({ primeiro: { total: 1 } });

    await expect(apagarItem(db, "item-1")).rejects.toThrow("ao menos um item");
    expect(escritas).toHaveLength(0);
  });
});

describe("marcarConcluido", () => {
  it("grava 1 ao marcar e 0 ao desmarcar", async () => {
    const { db, escritas } = bancoFalso();

    await marcarConcluido(db, "item-1", true);
    await marcarConcluido(db, "item-1", false);

    expect(escritas.map((e) => e.params)).toEqual([
      { $id: "item-1", $valor: 1 },
      { $id: "item-1", $valor: 0 },
    ]);
  });
});
