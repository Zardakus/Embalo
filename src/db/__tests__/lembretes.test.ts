import type { SQLiteDatabase } from "expo-sqlite";

import { AJUSTES_PADRAO, type AjustesLembretes } from "@/dominio/lembretes";

import { lerAjustesLembretes, salvarAjustesLembretes } from "../lembretes";

type Chamada = { sql: string; params: Record<string, unknown> };

/** Banco falso de uma linha: o que `salvar` grava, `ler` devolve. */
function bancoFalso() {
  const escritas: Chamada[] = [];
  let linha: Record<string, unknown> | null = null;
  const db = {
    getFirstAsync: async () => linha,
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params });
      linha = {
        ativo: params.$ativo,
        horarioPadrao: params.$horarioPadrao,
        horariosPorDia: params.$horariosPorDia,
        ultimaChanceAtiva: params.$ultimaChanceAtiva,
        ultimaChanceHorario: params.$ultimaChanceHorario,
      };
      return { lastInsertRowId: 1, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, escritas };
}

describe("ajustes dos lembretes", () => {
  it("sem nada salvo, devolve os padrões: desligados, às 19:00", async () => {
    const { db } = bancoFalso();
    await expect(lerAjustesLembretes(db)).resolves.toEqual(AJUSTES_PADRAO);
    expect(AJUSTES_PADRAO).toMatchObject({ ativo: false, horarioPadrao: "19:00" });
  });

  it("salva e lê de volta, com horários por dia", async () => {
    const { db, escritas } = bancoFalso();
    const ajustes: AjustesLembretes = {
      ativo: true,
      horarioPadrao: "07:30",
      horariosPorDia: ["07:30", "07:30", "08:00", "07:30", "07:30", "10:00", "10:00"],
      ultimaChanceAtiva: true,
      ultimaChanceHorario: "22:00",
    };

    await salvarAjustesLembretes(db, ajustes);

    expect(escritas[0].sql).toContain("ON CONFLICT (id) DO UPDATE");
    await expect(lerAjustesLembretes(db)).resolves.toEqual(ajustes);
  });

  it("recusa horário fora de 05:00 a 23:59 sem gravar", async () => {
    const { db, escritas } = bancoFalso();
    await expect(
      salvarAjustesLembretes(db, { ...AJUSTES_PADRAO, ultimaChanceHorario: "01:00" }),
    ).rejects.toThrow("05:00");
    expect(escritas).toHaveLength(0);
  });
});
