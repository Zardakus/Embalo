import type { SQLiteDatabase } from "expo-sqlite";

import { AJUSTES_PADRAO, validarAjustes, type AjustesLembretes } from "@/dominio/lembretes";

type LinhaLembretes = {
  ativo: number;
  horarioPadrao: string;
  horariosPorDia: string | null;
  ultimaChanceAtiva: number;
  ultimaChanceHorario: string;
};

function lerHorariosPorDia(json: string | null): string[] | null {
  if (json === null) return null;
  try {
    const lido: unknown = JSON.parse(json);
    return Array.isArray(lido) && lido.length === 7 && lido.every((h) => typeof h === "string")
      ? lido
      : null;
  } catch {
    return null;
  }
}

/** Os ajustes dos lembretes; os padrões (desligados, 19:00) se nunca foram salvos. */
export async function lerAjustesLembretes(db: SQLiteDatabase): Promise<AjustesLembretes> {
  const linha = await db.getFirstAsync<LinhaLembretes>(
    `SELECT ativo, horario_padrao AS horarioPadrao, horarios_por_dia AS horariosPorDia,
            ultima_chance_ativa AS ultimaChanceAtiva, ultima_chance_horario AS ultimaChanceHorario
       FROM lembretes WHERE id = 1`,
    [],
  );
  if (linha === null) return AJUSTES_PADRAO;
  return {
    ativo: linha.ativo === 1,
    horarioPadrao: linha.horarioPadrao,
    horariosPorDia: lerHorariosPorDia(linha.horariosPorDia),
    ultimaChanceAtiva: linha.ultimaChanceAtiva === 1,
    ultimaChanceHorario: linha.ultimaChanceHorario,
  };
}

/** Salva os ajustes, recusando horários fora de 05:00 a 23:59. */
export async function salvarAjustesLembretes(
  db: SQLiteDatabase,
  ajustes: AjustesLembretes,
): Promise<void> {
  validarAjustes(ajustes);
  await db.runAsync(
    `INSERT INTO lembretes (id, ativo, horario_padrao, horarios_por_dia, ultima_chance_ativa, ultima_chance_horario)
       VALUES (1, $ativo, $horarioPadrao, $horariosPorDia, $ultimaChanceAtiva, $ultimaChanceHorario)
       ON CONFLICT (id) DO UPDATE SET
         ativo = excluded.ativo,
         horario_padrao = excluded.horario_padrao,
         horarios_por_dia = excluded.horarios_por_dia,
         ultima_chance_ativa = excluded.ultima_chance_ativa,
         ultima_chance_horario = excluded.ultima_chance_horario`,
    {
      $ativo: ajustes.ativo ? 1 : 0,
      $horarioPadrao: ajustes.horarioPadrao,
      $horariosPorDia: ajustes.horariosPorDia === null ? null : JSON.stringify(ajustes.horariosPorDia),
      $ultimaChanceAtiva: ajustes.ultimaChanceAtiva ? 1 : 0,
      $ultimaChanceHorario: ajustes.ultimaChanceHorario,
    },
  );
}
