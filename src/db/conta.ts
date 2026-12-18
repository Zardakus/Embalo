import type { SQLiteDatabase } from "expo-sqlite";

import type { ContaNoAparelho } from "@/dominio/entrada";

type LinhaConta = { userId: string; email: string | null; ativa: number };

/** A última conta que entrou neste aparelho, ainda logada (`ativa`) ou não. */
export async function lerConta(db: SQLiteDatabase): Promise<ContaNoAparelho | null> {
  const linha = await db.getFirstAsync<LinhaConta>(
    "SELECT user_id AS userId, email, ativa FROM conta WHERE id = 1",
    [],
  );
  return linha ? { userId: linha.userId, email: linha.email, ativa: linha.ativa === 1 } : null;
}

function gravarEntrada(
  db: SQLiteDatabase,
  conta: { userId: string; email: string | null },
): Promise<unknown> {
  return db.runAsync(
    `INSERT INTO conta (id, user_id, email, ativa) VALUES (1, $userId, $email, 1)
       ON CONFLICT (id) DO UPDATE SET user_id = excluded.user_id, email = excluded.email, ativa = 1`,
    { $userId: conta.userId, $email: conta.email },
  );
}

/** Registra que a conta entrou; os dados locais continuam como estão. */
export async function registrarEntrada(
  db: SQLiteDatabase,
  conta: { userId: string; email: string | null },
): Promise<void> {
  await gravarEntrada(db, conta);
}

/** Saiu da conta: o aparelho lembra quem era, para não misturar dados se outra pessoa entrar. */
export async function registrarSaida(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("UPDATE conta SET ativa = 0 WHERE id = 1", {});
}

/** Tabelas com dados do usuário, na ordem em que podem ser apagadas sem quebrar referências. */
const TABELAS_DE_DADOS = ["sessoes", "itens", "trilhas", "historico_meta_semanal", "lembretes"];

/**
 * Outra conta entrou: apaga os dados da anterior e registra a nova, numa transação só,
 * para o aparelho nunca ficar com dados de uma conta atribuídos a outra.
 */
export async function trocarDeConta(
  db: SQLiteDatabase,
  conta: { userId: string; email: string | null },
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const tabela of TABELAS_DE_DADOS) {
      await db.runAsync(`DELETE FROM ${tabela}`, {});
    }
    await gravarEntrada(db, conta);
  });
}
