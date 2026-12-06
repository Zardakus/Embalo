import type { SQLiteDatabase } from "expo-sqlite";

import { encerrarSessao, iniciarSessao } from "../sessoes";

jest.mock("expo-crypto", () => ({ randomUUID: () => "sessao-nova" }));

type Chamada = { sql: string; params: Record<string, unknown> };

function bancoFalso(sessaoAberta: { id: string } | null = null, linhasAlteradas = 1) {
  const escritas: Chamada[] = [];
  const db = {
    getFirstAsync: async () => sessaoAberta,
    withTransactionAsync: async (tarefa: () => Promise<void>) => tarefa(),
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params });
      return { lastInsertRowId: escritas.length, changes: linhasAlteradas };
    },
  };
  return { db: db as unknown as SQLiteDatabase, escritas };
}

const inicio = new Date("2026-11-29T10:00:00.000Z");

describe("iniciarSessao", () => {
  it("grava o instante de início com UUID gerado no aparelho", async () => {
    const { db, escritas } = bancoFalso();

    const id = await iniciarSessao(db, "trilha-1", "item-1", inicio);

    expect(id).toBe("sessao-nova");
    expect(escritas).toHaveLength(1);
    expect(escritas[0].sql).toContain("INSERT INTO sessoes");
    expect(escritas[0].params).toMatchObject({
      $id: "sessao-nova",
      $trilhaId: "trilha-1",
      $itemId: "item-1",
      $inicio: "2026-11-29T10:00:00.000Z",
    });
  });

  it("reaproveita a sessão já aberta em vez de criar outra", async () => {
    const { db, escritas } = bancoFalso({ id: "sessao-aberta" });

    const id = await iniciarSessao(db, "trilha-1", "item-1", inicio);

    expect(id).toBe("sessao-aberta");
    expect(escritas).toHaveLength(0);
  });
});

describe("encerrarSessao", () => {
  it("grava fim, duração em segundos e item concluído", async () => {
    const { db, escritas } = bancoFalso();
    const fim = new Date(inicio.getTime() + 25 * 60 * 1000);

    await encerrarSessao(db, { id: "s1", inicio }, fim, true);

    expect(escritas[0].sql).toContain("UPDATE sessoes");
    expect(escritas[0].params).toEqual({
      $id: "s1",
      $fim: fim.toISOString(),
      $duracao: 1500,
      $concluiu: 1,
    });
  });

  it("grava 0 quando o usuário continua o item na próxima", async () => {
    const { db, escritas } = bancoFalso();

    await encerrarSessao(db, { id: "s1", inicio }, new Date(inicio.getTime() + 60_000), false);

    expect(escritas[0].params).toMatchObject({ $duracao: 60, $concluiu: 0 });
  });

  it("com \"Sim, próximo\", desfaz o \"não concluído\" marcado à mão no item", async () => {
    const { db, escritas } = bancoFalso();

    await encerrarSessao(db, { id: "s1", inicio }, new Date(inicio.getTime() + 600_000), true);

    expect(escritas).toHaveLength(2);
    expect(escritas[1].sql).toContain("UPDATE itens SET concluido_manual = NULL");
    expect(escritas[1].sql).toContain("concluido_manual = 0");
    expect(escritas[1].params).toEqual({ $id: "s1" });
  });

  it("com \"Continuo na próxima\", não mexe na marcação manual", async () => {
    const { db, escritas } = bancoFalso();

    await encerrarSessao(db, { id: "s1", inicio }, new Date(inicio.getTime() + 600_000), false);

    expect(escritas).toHaveLength(1);
  });

  it("sessão que já estava encerrada não mexe no item", async () => {
    const { db, escritas } = bancoFalso(null, 0);

    await encerrarSessao(db, { id: "s1", inicio }, new Date(inicio.getTime() + 600_000), true);

    expect(escritas).toHaveLength(1);
  });
});
