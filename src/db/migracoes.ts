import type { SQLiteDatabase } from "expo-sqlite";

const VERSAO_ATUAL = 6;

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

  if (versao === 1) {
    await db.execAsync(`
      CREATE TABLE sessoes (
        id TEXT PRIMARY KEY NOT NULL,
        trilha_id TEXT NOT NULL REFERENCES trilhas (id),
        item_id TEXT REFERENCES itens (id) ON DELETE SET NULL,
        inicio TEXT NOT NULL,
        fim TEXT,
        duracao_seg INTEGER,
        concluiu_item INTEGER NOT NULL DEFAULT 0,
        criada_em TEXT NOT NULL
      );
      CREATE INDEX sessoes_item ON sessoes (item_id);
    `);
    versao = 2;
  }

  if (versao === 2) {
    await db.execAsync(`
      CREATE TABLE historico_meta_semanal (
        semana_inicio TEXT PRIMARY KEY NOT NULL,
        meta_dias INTEGER NOT NULL CHECK (meta_dias BETWEEN 1 AND 7)
      );
    `);
    versao = 3;
  }

  if (versao === 3) {
    // Para o corte de 90 min: sem interação desde então, a sessão termina aqui.
    await db.execAsync("ALTER TABLE sessoes ADD COLUMN ultima_interacao TEXT;");
    versao = 4;
  }

  if (versao === 4) {
    // Ajustes dos lembretes diários: uma linha só. Horários em "HH:MM";
    // horarios_por_dia é um JSON com 7 horários (segunda a domingo) ou nulo.
    await db.execAsync(`
      CREATE TABLE lembretes (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        ativo INTEGER NOT NULL DEFAULT 0,
        horario_padrao TEXT NOT NULL,
        horarios_por_dia TEXT,
        ultima_chance_ativa INTEGER NOT NULL DEFAULT 0,
        ultima_chance_horario TEXT NOT NULL
      );
    `);
    versao = 5;
  }

  if (versao === 5) {
    // A conta que entrou por último neste aparelho. Continua aqui depois de sair
    // (ativa = 0), para saber se quem entra depois é a mesma pessoa.
    await db.execAsync(`
      CREATE TABLE conta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        user_id TEXT NOT NULL,
        email TEXT,
        ativa INTEGER NOT NULL DEFAULT 1
      );
    `);
    versao = 6;
  }

  await db.execAsync(`PRAGMA user_version = ${VERSAO_ATUAL}`);
}
