import { randomUUID } from "expo-crypto";
import type { SQLiteDatabase } from "expo-sqlite";

import { contarConcluidos, itemConcluido } from "@/dominio/progresso";

import { idsConcluidosEmSessao, lerItens } from "./itens";

export type StatusTrilha = "ativa" | "arquivada";

/** Vezes por semana em que a trilha deve aparecer. */
export const FREQUENCIA_PADRAO = 3;
export const FREQUENCIA_MINIMA = 1;
export const FREQUENCIA_MAXIMA = 7;

/** Meta suave opcional por sessão, em minutos: só avisa, nunca para o cronômetro. */
export const META_MINIMA = 5;
export const META_MAXIMA = 120;
export const PASSO_META = 5;

type DadosTrilha = {
  id: string;
  nome: string;
  status: StatusTrilha;
  frequenciaSemanal: number;
  metaMinutos: number | null;
};

export type ResumoTrilha = DadosTrilha & {
  totalItens: number;
  concluidos: number;
};

export type ItemDaTrilha = {
  id: string;
  titulo: string;
  concluido: boolean;
};

export type DetalheTrilha = DadosTrilha & { itens: ItemDaTrilha[] };

const SELECT_TRILHA =
  "SELECT id, nome, status, frequencia_semanal AS frequenciaSemanal, meta_minutos AS metaMinutos FROM trilhas";

function limparNome(nome: string): string {
  const limpo = nome.trim();
  if (limpo.length === 0) {
    throw new Error("A trilha precisa de um nome.");
  }
  return limpo;
}

function validarFrequencia(vezes: number): void {
  if (!Number.isInteger(vezes) || vezes < FREQUENCIA_MINIMA || vezes > FREQUENCIA_MAXIMA) {
    throw new Error(
      `A frequência deve ser de ${FREQUENCIA_MINIMA} a ${FREQUENCIA_MAXIMA} vezes por semana.`,
    );
  }
}

function validarMeta(minutos: number | null): void {
  if (minutos === null) return;
  if (!Number.isInteger(minutos) || minutos < META_MINIMA || minutos > META_MAXIMA) {
    throw new Error(`A meta deve ser de ${META_MINIMA} a ${META_MAXIMA} minutos.`);
  }
}

/**
 * Cria uma trilha ativa com os itens na ordem recebida.
 * Exige nome (sem contar espaços nas pontas) e ao menos um item.
 */
export async function criarTrilha(
  db: SQLiteDatabase,
  nome: string,
  titulos: string[],
  frequenciaSemanal: number = FREQUENCIA_PADRAO,
  metaMinutos: number | null = null,
): Promise<string> {
  const nomeLimpo = limparNome(nome);
  if (titulos.length === 0) {
    throw new Error("A trilha precisa de ao menos um item.");
  }
  validarFrequencia(frequenciaSemanal);
  validarMeta(metaMinutos);

  const trilhaId = randomUUID();
  const agora = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "INSERT INTO trilhas (id, nome, frequencia_semanal, meta_minutos, criada_em) VALUES ($id, $nome, $frequencia, $meta, $criadaEm)",
      {
        $id: trilhaId,
        $nome: nomeLimpo,
        $frequencia: frequenciaSemanal,
        $meta: metaMinutos,
        $criadaEm: agora,
      },
    );
    for (const [posicao, titulo] of titulos.entries()) {
      await db.runAsync(
        "INSERT INTO itens (id, trilha_id, titulo, posicao, criado_em) VALUES ($id, $trilhaId, $titulo, $posicao, $criadoEm)",
        {
          $id: randomUUID(),
          $trilhaId: trilhaId,
          $titulo: titulo,
          $posicao: posicao,
          $criadoEm: agora,
        },
      );
    }
  });

  return trilhaId;
}

/** Todas as trilhas, ativas e arquivadas, das mais recentes para as mais antigas, com o progresso. */
export async function listarTrilhas(db: SQLiteDatabase): Promise<ResumoTrilha[]> {
  const trilhas = await db.getAllAsync<DadosTrilha>(
    `${SELECT_TRILHA} ORDER BY criada_em DESC, rowid DESC`,
    [],
  );
  const itens = await lerItens(db, { somenteAtivas: false });
  const progresso = contarConcluidos(itens, await idsConcluidosEmSessao(db));
  return trilhas.map((trilha) => ({
    ...trilha,
    totalItens: progresso.get(trilha.id)?.total ?? 0,
    concluidos: progresso.get(trilha.id)?.concluidos ?? 0,
  }));
}

/** A trilha com os itens em ordem e o estado de cada um; `null` se não existe. */
export async function carregarTrilha(
  db: SQLiteDatabase,
  id: string,
): Promise<DetalheTrilha | null> {
  const trilha = await db.getFirstAsync<DadosTrilha>(`${SELECT_TRILHA} WHERE id = $id`, {
    $id: id,
  });
  if (!trilha) {
    return null;
  }
  const itens = await lerItens(db, { trilhaId: id });
  const concluidosEmSessao = await idsConcluidosEmSessao(db);
  return {
    ...trilha,
    itens: itens.map((item) => ({
      id: item.id,
      titulo: item.titulo,
      concluido: itemConcluido(item, concluidosEmSessao),
    })),
  };
}

export async function renomearTrilha(
  db: SQLiteDatabase,
  id: string,
  nome: string,
): Promise<void> {
  await db.runAsync("UPDATE trilhas SET nome = $nome WHERE id = $id", {
    $id: id,
    $nome: limparNome(nome),
  });
}

export async function definirFrequencia(
  db: SQLiteDatabase,
  id: string,
  vezes: number,
): Promise<void> {
  validarFrequencia(vezes);
  await db.runAsync("UPDATE trilhas SET frequencia_semanal = $vezes WHERE id = $id", {
    $id: id,
    $vezes: vezes,
  });
}

/** `null` tira a meta. */
export async function definirMetaMinutos(
  db: SQLiteDatabase,
  id: string,
  minutos: number | null,
): Promise<void> {
  validarMeta(minutos);
  await db.runAsync("UPDATE trilhas SET meta_minutos = $minutos WHERE id = $id", {
    $id: id,
    $minutos: minutos,
  });
}

async function definirStatus(db: SQLiteDatabase, id: string, status: StatusTrilha) {
  await db.runAsync("UPDATE trilhas SET status = $status WHERE id = $id", {
    $id: id,
    $status: status,
  });
}

/** Tira a trilha da tela inicial. As sessões dela continuam no histórico. */
export function arquivarTrilha(db: SQLiteDatabase, id: string): Promise<void> {
  return definirStatus(db, id, "arquivada");
}

export function reativarTrilha(db: SQLiteDatabase, id: string): Promise<void> {
  return definirStatus(db, id, "ativa");
}
