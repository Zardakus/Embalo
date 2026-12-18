import type { SQLiteDatabase } from "expo-sqlite";

import { definirMetaSemanal, metaSemanalDefinida } from "../consistencia";

function bancoFalso() {
  const escritas: { sql: string; params: Record<string, unknown> }[] = [];
  const db = {
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params });
      return { lastInsertRowId: 1, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, escritas };
}

describe("definirMetaSemanal", () => {
  it("grava a meta na segunda-feira da semana atual", async () => {
    const { db, escritas } = bancoFalso();
    const quartaAnoite = new Date(2026, 11, 2, 21, 0); // 02/12/2026

    await definirMetaSemanal(db, 5, quartaAnoite);

    expect(escritas).toHaveLength(1);
    expect(escritas[0].sql).toContain("ON CONFLICT");
    expect(escritas[0].params).toEqual({ $semana: "2026-11-30", $meta: 5 });
  });

  it("de madrugada na segunda, antes das 4h, ainda vale a semana anterior", async () => {
    const { db, escritas } = bancoFalso();

    await definirMetaSemanal(db, 4, new Date(2026, 10, 30, 2, 0));

    expect(escritas[0].params).toMatchObject({ $semana: "2026-11-23" });
  });

  it.each([0, 8, 2.5])("recusa meta fora de 1 a 7 (%p)", async (meta) => {
    const { db, escritas } = bancoFalso();
    await expect(definirMetaSemanal(db, meta)).rejects.toThrow("1 a 7");
    expect(escritas).toHaveLength(0);
  });
});

describe("metaSemanalDefinida", () => {
  function bancoComMetas(linha: { semanaInicio: string } | null) {
    return { getFirstAsync: async () => linha } as unknown as SQLiteDatabase;
  }

  it("sem nenhuma meta escolhida, ainda não foi definida", async () => {
    await expect(metaSemanalDefinida(bancoComMetas(null))).resolves.toBe(false);
  });

  it("com uma meta no histórico, já foi definida", async () => {
    await expect(
      metaSemanalDefinida(bancoComMetas({ semanaInicio: "2026-11-30" })),
    ).resolves.toBe(true);
  });
});
