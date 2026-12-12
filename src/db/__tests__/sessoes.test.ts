import type { SQLiteDatabase } from "expo-sqlite";

import {
  continuarSessao,
  encerrarSessao,
  iniciarSessao,
  registrarConclusaoDaSessao,
  registrarInteracao,
} from "../sessoes";

jest.mock("expo-crypto", () => ({ randomUUID: () => "sessao-nova" }));

type Chamada = { sql: string; params: Record<string, unknown>; emTransacao: boolean };

function bancoFalso(sessaoAberta: { id: string } | null = null, linhasAlteradas = 1) {
  const escritas: Chamada[] = [];
  let emTransacao = false;
  const db = {
    getFirstAsync: async () => sessaoAberta,
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      emTransacao = true;
      await tarefa();
      emTransacao = false;
    },
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params, emTransacao });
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

describe("registrarInteracao", () => {
  const agora = new Date("2026-11-29T11:00:00.000Z");

  it("só grava se a última interação ainda está dentro do prazo", async () => {
    const { db, escritas } = bancoFalso();

    await expect(registrarInteracao(db, "s1", agora, 90)).resolves.toBe(true);

    expect(escritas[0].sql).toContain("SET ultima_interacao = $agora");
    expect(escritas[0].sql).toContain("fim IS NULL");
    expect(escritas[0].sql).toContain("COALESCE(ultima_interacao, inicio) > $limite");
    expect(escritas[0].params).toEqual({
      $id: "s1",
      $agora: "2026-11-29T11:00:00.000Z",
      $limite: "2026-11-29T09:30:00.000Z",
    });
  });

  it("depois do prazo não grava nada e avisa", async () => {
    const { db } = bancoFalso(null, 0);
    await expect(registrarInteracao(db, "s1", agora, 90)).resolves.toBe(false);
  });
});

describe("continuarSessao", () => {
  it("\"Sim\" grava a interação mesmo depois do prazo", async () => {
    const { db, escritas } = bancoFalso();
    const agora = new Date("2026-11-29T13:00:00.000Z");

    await continuarSessao(db, "s1", agora);

    expect(escritas[0].sql).toContain("SET ultima_interacao = $agora");
    expect(escritas[0].sql).toContain("fim IS NULL");
    expect(escritas[0].sql).not.toContain("$limite");
    expect(escritas[0].params).toEqual({ $id: "s1", $agora: agora.toISOString() });
  });
});

describe("registrarConclusaoDaSessao", () => {
  it("depois do corte, marca o item como concluído e desfaz o \"não concluído\" manual", async () => {
    const { db, escritas } = bancoFalso();

    await registrarConclusaoDaSessao(db, "s1");

    expect(escritas).toHaveLength(2);
    expect(escritas.every((e) => e.emTransacao)).toBe(true);
    expect(escritas[0].sql).toContain("SET concluiu_item = 1");
    expect(escritas[0].sql).toContain("fim IS NOT NULL");
    expect(escritas[1].sql).toContain("UPDATE itens SET concluido_manual = NULL");
    expect(escritas.map((e) => e.params)).toEqual([{ $id: "s1" }, { $id: "s1" }]);
  });

  it("sessão não encontrada não mexe no item", async () => {
    const { db, escritas } = bancoFalso(null, 0);
    await registrarConclusaoDaSessao(db, "s1");
    expect(escritas).toHaveLength(1);
  });
});
