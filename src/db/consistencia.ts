import type { SQLiteDatabase } from "expo-sqlite";

import {
  calcularConsistencia,
  metaVigente,
  type Consistencia,
  type MetaSemanal,
} from "@/dominio/consistencia";
import { diaDeEstudo, inicioDaSemana } from "@/dominio/dia-de-estudo";

function carregarMetas(db: SQLiteDatabase): Promise<MetaSemanal[]> {
  return db.getAllAsync<MetaSemanal>(
    "SELECT semana_inicio AS semanaInicio, meta_dias AS metaDias FROM historico_meta_semanal",
    [],
  );
}

/** Lê sessões encerradas e o histórico de metas e calcula a consistência da semana. */
export async function carregarConsistencia(
  db: SQLiteDatabase,
  agora: Date = new Date(),
): Promise<Consistencia> {
  const linhas = await db.getAllAsync<{ inicio: string; duracaoSeg: number }>(
    "SELECT inicio, duracao_seg AS duracaoSeg FROM sessoes WHERE fim IS NOT NULL AND duracao_seg IS NOT NULL",
    [],
  );
  const metas = await carregarMetas(db);
  return calcularConsistencia({
    sessoes: linhas.map((linha) => ({
      inicio: new Date(linha.inicio),
      duracaoSeg: linha.duracaoSeg,
    })),
    metas,
    agora,
  });
}

/** A meta semanal de dias que vale na semana atual. */
export async function metaSemanalAtual(
  db: SQLiteDatabase,
  agora: Date = new Date(),
): Promise<number> {
  return metaVigente(await carregarMetas(db), inicioDaSemana(diaDeEstudo(agora)));
}

/** Se o usuário já escolheu uma meta semanal alguma vez (senão vale a meta padrão). */
export async function metaSemanalDefinida(db: SQLiteDatabase): Promise<boolean> {
  const linha = await db.getFirstAsync<{ semanaInicio: string }>(
    "SELECT semana_inicio AS semanaInicio FROM historico_meta_semanal LIMIT 1",
    [],
  );
  return linha !== null;
}

/** Define a meta a partir da semana atual; semanas anteriores mantêm a meta que tinham. */
export async function definirMetaSemanal(
  db: SQLiteDatabase,
  metaDias: number,
  agora: Date = new Date(),
): Promise<void> {
  if (!Number.isInteger(metaDias) || metaDias < 1 || metaDias > 7) {
    throw new Error("A meta semanal vai de 1 a 7 dias.");
  }
  await db.runAsync(
    `INSERT INTO historico_meta_semanal (semana_inicio, meta_dias) VALUES ($semana, $meta)
       ON CONFLICT (semana_inicio) DO UPDATE SET meta_dias = excluded.meta_dias`,
    { $semana: inicioDaSemana(diaDeEstudo(agora)), $meta: metaDias },
  );
}
