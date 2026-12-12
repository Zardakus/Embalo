import { router, usePathname } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef } from "react";
import { Alert, AppState } from "react-native";

import {
  continuarSessao,
  encerrarSessao,
  registrarConclusaoDaSessao,
  sessaoEmAndamento,
  type SessaoAberta,
} from "@/db/sessoes";
import { decidirCorte } from "@/dominio/corte";
import { formatarHora } from "@/dominio/sessao";
import {
  agendarCorte,
  cancelarAvisos,
  configurarNotificacoes,
  lerUltimaResposta,
  ouvirRespostas,
  type RespostaAviso,
} from "@/notificacoes/avisos-da-sessao";

/** O que o vigia mudou na sessão aberta, para as telas se atualizarem. */
export type EventoSessao =
  | { tipo: "encerrada" }
  | { tipo: "continuada"; ultimaInteracao: Date }
  | { tipo: "item-concluido" };

const ouvintes = new Set<(evento: EventoSessao) => void>();

/** Assina os eventos do vigia. Devolve a função que cancela a assinatura. */
export function aoMudarSessao(ouvinte: (evento: EventoSessao) => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function emitir(evento: EventoSessao) {
  ouvintes.forEach((ouvinte) => ouvinte(evento));
}

/** Depois do corte a sessão já está gravada; só falta saber se o item foi concluído. */
function avisarCorte(db: ReturnType<typeof useSQLiteContext>, sessao: SessaoAberta, fim: Date) {
  const titulo = `Sessão encerrada: sem interação desde ${formatarHora(fim)}`;
  if (sessao.itemId === null) {
    Alert.alert(titulo);
    return;
  }
  Alert.alert(
    titulo,
    `Concluiu o item?\n${sessao.tituloItem ?? ""}`.trim(),
    [
      { text: "Continuo na próxima", style: "cancel" },
      {
        text: "Sim, próximo",
        onPress: async () => {
          try {
            await registrarConclusaoDaSessao(db, sessao.id);
            emitir({ tipo: "item-concluido" });
          } catch {
            Alert.alert("Não foi possível marcar o item", "Marque-o como concluído na trilha.");
          }
        },
      },
    ],
    { cancelable: true },
  );
}

/**
 * Aplica o corte de 90 minutos e as respostas a "Ainda estudando?". Roda na abertura do app,
 * quando ele volta ao primeiro plano e quando chega uma resposta de notificação.
 * Montado uma vez no layout raiz, dentro do `SQLiteProvider`.
 */
export function useVigiaDaSessao() {
  const db = useSQLiteContext();
  const caminho = usePathname();
  const caminhoAtual = useRef(caminho);
  /** Uma verificação por vez: um "Sim" precisa terminar de gravar antes de olhar o prazo. */
  const fila = useRef<Promise<void>>(Promise.resolve());
  const tratadas = useRef(new Set<string>());

  useEffect(() => {
    caminhoAtual.current = caminho;
  }, [caminho]);

  useEffect(() => {
    function abrirSessao() {
      if (caminhoAtual.current === "/sessao") return;
      try {
        router.push("/sessao");
      } catch {
        // Ainda montando a navegação: a tela inicial mostra "Voltar à sessão".
      }
    }

    async function verificar(resposta: RespostaAviso | null) {
      const sessao = await sessaoEmAndamento(db);
      if (sessao === null) return;

      const daSessao = resposta !== null && resposta.sessaoId === sessao.id;
      const agora = new Date();
      const decisao = decidirCorte({
        ultimaInteracao: sessao.ultimaInteracao,
        agora,
        resposta: daSessao && resposta.aviso === "corte" ? resposta.resposta : null,
      });

      if (decisao.tipo === "encerrar") {
        await encerrarSessao(db, sessao, decisao.fim, false);
        await cancelarAvisos();
        emitir({ tipo: "encerrada" });
        avisarCorte(db, sessao, decisao.fim);
      } else if (decisao.tipo === "continuar") {
        await continuarSessao(db, sessao.id, agora);
        await agendarCorte({ ...sessao, ultimaInteracao: agora }, agora);
        emitir({ tipo: "continuada", ultimaInteracao: agora });
        abrirSessao();
      } else if (daSessao) {
        abrirSessao();
      }
    }

    /** A mesma resposta pode chegar pelo ouvinte e por `lerUltimaResposta`; só a primeira vale. */
    function enfileirar(recebida: RespostaAviso | null) {
      const nova = recebida !== null && !tratadas.current.has(recebida.chave);
      if (nova) tratadas.current.add(recebida.chave);
      const resposta = nova ? recebida : null;
      fila.current = fila.current
        .then(() => verificar(resposta))
        .catch((erro) => {
          if (__DEV__) console.warn("Falha ao verificar a sessão:", erro);
        });
    }

    void configurarNotificacoes();
    enfileirar(lerUltimaResposta());

    const pararDeOuvir = ouvirRespostas(enfileirar);
    const assinatura = AppState.addEventListener("change", (estado) => {
      if (estado === "active") enfileirar(lerUltimaResposta());
    });
    return () => {
      pararDeOuvir();
      assinatura.remove();
    };
  }, [db]);
}
