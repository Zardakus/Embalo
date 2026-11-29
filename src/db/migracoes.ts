import type { SQLiteDatabase } from "expo-sqlite";

const VERSAO_ATUAL = 1;

/**
 * Cria ou atualiza o banco local. Usado como `onInit` do `SQLiteProvider`.
 * Cada versão nova ganha um bloco `if (versao === N)` em sequência; nunca altere um bloco já publicado.
 */
export async function migrarSeNecessario(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const resultado = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  let versao = resultado?.user_version ?? 0;
  if (versao >= VERSAO_ATUAL) {
    return;
  }

  if (versao === 0) {
    await db.execAsync(`
      CREATE TABLE trilhas (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        frequencia_semanal INTEGER NOT NULL DEFAULT 3,
        meta_minutos INTEGER,
        status TEXT NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa', 'arquivada')),
        criada_em TEXT NOT NULL
      );
      CREATE TABLE itens (
        id TEXT PRIMARY KEY NOT NULL,
        trilha_id TEXT NOT NULL REFERENCES trilhas (id) ON DELETE CASCADE,
        titulo TEXT NOT NULL,
        posicao INTEGER NOT NULL,
        concluido_manual INTEGER,
        criado_em TEXT NOT NULL
      );
      CREATE INDEX itens_trilha_posicao ON itens (trilha_id, posicao);
    `);
    versao = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${VERSAO_ATUAL}`);
}
