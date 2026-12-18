import type { SQLiteDatabase } from "expo-sqlite";

import { lerConta, registrarEntrada, registrarSaida, trocarDeConta } from "../conta";

type Chamada = { sql: string; params: Record<string, unknown>; emTransacao: boolean };

/** Banco falso com a linha única da conta: o que é gravado, `lerConta` devolve. */
function bancoFalso() {
  const escritas: Chamada[] = [];
  let emTransacao = false;
  let linha: { userId: string; email: string | null; ativa: number } | null = null;
  const db = {
    getFirstAsync: async () => linha,
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      emTransacao = true;
      await tarefa();
      emTransacao = false;
    },
    runAsync: async (sql: string, params: Record<string, unknown>) => {
      escritas.push({ sql, params, emTransacao });
      if (sql.startsWith("INSERT INTO conta")) {
        linha = { userId: params.$userId as string, email: params.$email as string | null, ativa: 1 };
      } else if (sql.startsWith("UPDATE conta SET ativa = 0") && linha) {
        linha = { ...linha, ativa: 0 };
      }
      return { lastInsertRowId: 1, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, escritas };
}

describe("conta no aparelho", () => {
  it("sem ninguém ter entrado, não há conta", async () => {
    const { db } = bancoFalso();
    await expect(lerConta(db)).resolves.toBeNull();
  });

  it("entrar grava a conta como ativa, sem apagar nada", async () => {
    const { db, escritas } = bancoFalso();

    await registrarEntrada(db, { userId: "u1", email: "ana@exemplo.com" });

    await expect(lerConta(db)).resolves.toEqual({
      userId: "u1",
      email: "ana@exemplo.com",
      ativa: true,
    });
    expect(escritas.some((chamada) => chamada.sql.startsWith("DELETE"))).toBe(false);
  });

  it("entrar de novo atualiza a mesma linha", async () => {
    const { db, escritas } = bancoFalso();

    await registrarEntrada(db, { userId: "u1", email: "ana@exemplo.com" });
    await registrarEntrada(db, { userId: "u1", email: "ana@exemplo.com" });

    expect(escritas[1].sql).toContain("ON CONFLICT (id) DO UPDATE");
  });

  it("sair mantém quem era, mas desativa a conta", async () => {
    const { db } = bancoFalso();
    await registrarEntrada(db, { userId: "u1", email: "ana@exemplo.com" });

    await registrarSaida(db);

    await expect(lerConta(db)).resolves.toEqual({
      userId: "u1",
      email: "ana@exemplo.com",
      ativa: false,
    });
  });

  it("trocar de conta apaga os dados e registra a nova numa transação só", async () => {
    const { db, escritas } = bancoFalso();
    await registrarEntrada(db, { userId: "u1", email: "ana@exemplo.com" });
    await registrarSaida(db);
    escritas.length = 0;

    await trocarDeConta(db, { userId: "u2", email: "bia@exemplo.com" });

    expect(escritas.map((chamada) => chamada.sql.split(" (")[0].trim())).toEqual([
      "DELETE FROM sessoes",
      "DELETE FROM itens",
      "DELETE FROM trilhas",
      "DELETE FROM historico_meta_semanal",
      "DELETE FROM lembretes",
      "INSERT INTO conta",
    ]);
    expect(escritas.every((chamada) => chamada.emTransacao)).toBe(true);
    await expect(lerConta(db)).resolves.toMatchObject({ userId: "u2", ativa: true });
  });
});
