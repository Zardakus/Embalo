import type { SQLiteDatabase } from "expo-sqlite";

import { planejarDia, type DadosDoPlano } from "@/dominio/plano-do-dia";
import {
  ordenarPorCriacao,
  type ProximoEstudo,
  type TrilhaParaPlano,
} from "@/dominio/progresso";

import { idsConcluidosEmSessao, lerItens } from "./itens";

export type SituacaoEstudo =
  /** Nenhuma trilha ativa; `temArquivadas` muda o convite da tela inicial. */
  | { tipo: "sem-trilha"; temArquivadas: boolean }
  /** Todas as trilhas ativas sem item pendente; `trilha` é a criada primeiro. */
  | { tipo: "tudo-concluido"; trilha: TrilhaParaPlano }
  /** `proximo` é a trilha do dia; `outras` são as demais com item pendente, em ordem. */
  | { tipo: "proximo"; proximo: ProximoEstudo; outras: ProximoEstudo[] };

type LinhaSessao = { trilhaId: string; inicio: string; duracaoSeg: number };

function lerTrilhasAtivas(db: SQLiteDatabase): Promise<TrilhaParaPlano[]> {
  return db.getAllAsync<TrilhaParaPlano>(
    "SELECT id, nome, criada_em AS criadaEm, frequencia_semanal AS frequenciaSemanal FROM trilhas WHERE status = 'ativa'",
    [],
  );
}

/** Itens das trilhas ativas, o que já foi concluído e as sessões encerradas. */
async function lerRestoDoPlano(
  db: SQLiteDatabase,
  trilhas: TrilhaParaPlano[],
): Promise<DadosDoPlano> {
  const itens = await lerItens(db, { somenteAtivas: true });
  const sessoes = await db.getAllAsync<LinhaSessao>(
    "SELECT trilha_id AS trilhaId, inicio, duracao_seg AS duracaoSeg FROM sessoes WHERE fim IS NOT NULL AND duracao_seg IS NOT NULL",
    [],
  );
  return {
    trilhas,
    itens,
    idsConcluidosEmSessao: await idsConcluidosEmSessao(db),
    sessoes: sessoes.map((sessao) => ({ ...sessao, inicio: new Date(sessao.inicio) })),
  };
}

/** Tudo o que o `planejarDia` precisa; os lembretes planejam os próximos dias com isso. */
export async function lerDadosDoPlano(db: SQLiteDatabase): Promise<DadosDoPlano> {
  return lerRestoDoPlano(db, await lerTrilhasAtivas(db));
}

/** Lê trilhas ativas, itens e sessões e decide o que estudar agora. */
export async function carregarProximoEstudo(
  db: SQLiteDatabase,
  agora: Date = new Date(),
): Promise<SituacaoEstudo> {
  const trilhas = await lerTrilhasAtivas(db);
  if (trilhas.length === 0) {
    const arquivada = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM trilhas WHERE status = 'arquivada' LIMIT 1",
      [],
    );
    return { tipo: "sem-trilha", temArquivadas: arquivada !== null };
  }

  const [proximo, ...outras] = planejarDia({ ...(await lerRestoDoPlano(db, trilhas)), agora });
  return proximo
    ? { tipo: "proximo", proximo, outras }
    : { tipo: "tudo-concluido", trilha: ordenarPorCriacao(trilhas)[0] };
}
