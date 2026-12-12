import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import {
  continuarSessao,
  descartarSessao,
  encerrarSessao,
  registrarInteracao,
  sessaoEmAndamento,
  type SessaoAberta,
} from "@/db/sessoes";
import { deveGravarInteracao, prazoVencido } from "@/dominio/corte";
import {
  duracaoSegundos,
  formatarCronometro,
  formatarHora,
  metaAtingida,
  MINIMO_VALIDO_SEG,
  sessaoValida,
} from "@/dominio/sessao";
import { useAgora } from "@/hooks/use-agora";
import { aoMudarSessao } from "@/hooks/use-vigia-da-sessao";
import {
  agendarAvisos,
  agendarCorte,
  cancelarAvisos,
  pedirPermissao,
  permissaoPendente,
} from "@/notificacoes/avisos-da-sessao";
import { reagendarLembretes } from "@/notificacoes/lembretes";

function voltarParaInicio() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

export default function Sessao() {
  const db = useSQLiteContext();
  const [sessao, setSessao] = useState<SessaoAberta | null>(null);
  /** Instante congelado ao tocar em "Encerrar", enquanto o app pergunta se o item foi concluído. */
  const [fim, setFim] = useState<Date | null>(null);
  const [gravando, setGravando] = useState(false);
  /** Mostra o cartão que pede a permissão de notificações. */
  const [pedirAvisos, setPedirAvisos] = useState(false);
  /** Última tentativa de gravar um toque; limita a gravação a uma por minuto. */
  const ultimaGravada = useRef<Date | null>(null);
  const agora = useAgora(fim === null);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const aberta = await sessaoEmAndamento(db);
      if (!ativo) return;
      if (aberta === null) {
        voltarParaInicio();
        return;
      }
      // Abrir a tela conta como interação (se o prazo ainda não venceu).
      const instante = new Date();
      ultimaGravada.current = instante;
      let atualizada = aberta;
      try {
        if (await registrarInteracao(db, aberta.id, instante)) {
          atualizada = { ...aberta, ultimaInteracao: instante };
        }
      } catch {
        // O próximo toque tenta de novo.
      }
      if (!ativo) return;
      setSessao(atualizada);
      void agendarAvisos(atualizada, instante);
      // Com a sessão aberta, o lembrete de hoje não precisa chegar.
      void reagendarLembretes(db);
      const pendente = await permissaoPendente();
      if (ativo) setPedirAvisos(pendente);
    })();
    return () => {
      ativo = false;
    };
  }, [db]);

  // O vigia encerra a sessão (corte) ou a retoma ("Sim" na notificação).
  useEffect(
    () =>
      aoMudarSessao((evento) => {
        if (evento.tipo === "encerrada") {
          voltarParaInicio();
        } else if (evento.tipo === "continuada") {
          ultimaGravada.current = evento.ultimaInteracao;
          setSessao((s) => s && { ...s, ultimaInteracao: evento.ultimaInteracao });
        }
      }),
    [],
  );

  if (sessao === null) {
    return null;
  }

  const atual = sessao;
  const decorrido = duracaoSegundos(atual.inicio, fim ?? agora);
  const valeu = sessaoValida(decorrido);
  const bateuMeta = metaAtingida(atual.inicio, atual.metaMinutos, fim ?? agora);
  /** Prazo sem interação vencido com a tela aberta: a própria tela pergunta. */
  const parado = fim === null && prazoVencido(atual.ultimaInteracao, agora);

  function registrarToque() {
    if (fim !== null) return;
    const instante = new Date();
    if (!deveGravarInteracao(ultimaGravada.current, instante)) return;
    ultimaGravada.current = instante;
    registrarInteracao(db, atual.id, instante)
      .then((gravou) => {
        if (!gravou) return;
        setSessao((s) => s && { ...s, ultimaInteracao: instante });
        void agendarCorte({ ...atual, ultimaInteracao: instante }, instante);
      })
      .catch(() => {
        // O próximo toque tenta de novo.
      });
  }

  async function continuar() {
    const instante = new Date();
    setGravando(true);
    try {
      await continuarSessao(db, atual.id, instante);
      ultimaGravada.current = instante;
      const atualizada = { ...atual, ultimaInteracao: instante };
      setSessao(atualizada);
      void agendarCorte(atualizada, instante);
    } catch {
      Alert.alert("Não foi possível continuar", "Tente de novo.");
    } finally {
      setGravando(false);
    }
  }

  async function ativarAvisos() {
    setPedirAvisos(false);
    if (await pedirPermissao()) {
      void agendarAvisos(atual);
    }
  }

  async function finalizar(instante: Date, concluiuItem: boolean) {
    setGravando(true);
    try {
      await encerrarSessao(db, atual, instante, concluiuItem);
      void cancelarAvisos();
      void reagendarLembretes(db);
      voltarParaInicio();
    } catch {
      setGravando(false);
      Alert.alert("Não foi possível encerrar", "Tente de novo.");
    }
  }

  function pedirConclusao(instante: Date) {
    if (atual.itemId === null) {
      void finalizar(instante, false);
    } else {
      setFim(instante);
    }
  }

  function encerrar() {
    const instante = new Date();
    if (sessaoValida(duracaoSegundos(atual.inicio, instante))) {
      pedirConclusao(instante);
      return;
    }
    Alert.alert(
      "Sessão curta",
      "Menos de 5 minutos não conta para o dia.",
      [
        { text: "Continuar estudando", style: "cancel" },
        { text: "Encerrar mesmo assim", onPress: () => pedirConclusao(instante) },
      ],
      { cancelable: true },
    );
  }

  function descartar() {
    Alert.alert(
      "Descartar sessão?",
      "Ela não entra no seu histórico.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Descartar",
          style: "destructive",
          onPress: async () => {
            await descartarSessao(db, atual.id);
            void cancelarAvisos();
            void reagendarLembretes(db);
            voltarParaInicio();
          },
        },
      ],
      { cancelable: true },
    );
  }

  return (
    <View style={styles.tela} onTouchStart={registrarToque}>
      <View style={styles.centro}>
        <Text style={styles.trilha}>{atual.nomeTrilha}</Text>
        {atual.tituloItem && <Text style={styles.item}>{atual.tituloItem}</Text>}
        <Text style={styles.cronometro} accessibilityLabel="Tempo de estudo">
          {formatarCronometro(decorrido)}
        </Text>
        <Text style={[styles.selo, valeu && styles.seloValeu]}>
          {valeu
            ? "Já valeu o dia ✓"
            : `Faltam ${formatarCronometro(MINIMO_VALIDO_SEG - decorrido)} para contar o dia`}
        </Text>
        {atual.metaMinutos !== null && (
          <Text style={[styles.meta, bateuMeta && styles.metaAtingida]}>
            {bateuMeta
              ? `Meta de ~${atual.metaMinutos} min atingida. Continue se quiser.`
              : `Meta: ~${atual.metaMinutos} min`}
          </Text>
        )}
      </View>

      {pedirAvisos && fim === null && !parado && (
        <View style={styles.cartao}>
          <Text style={styles.cartaoTexto}>
            Ative as notificações para o Embalo avisar quando você atingir a meta e perguntar se
            ainda está estudando.
          </Text>
          <Botao titulo="Ativar" onPress={ativarAvisos} secundario />
        </View>
      )}

      {parado ? (
        <View style={styles.acoes}>
          <Text style={styles.pergunta}>Ainda estudando?</Text>
          <Text style={styles.detalhe}>
            Sem interação desde {formatarHora(atual.ultimaInteracao)}. Se você parou, a sessão
            termina nesse horário.
          </Text>
          <Botao titulo="Sim" onPress={continuar} desabilitado={gravando} />
          <Botao
            titulo="Não, encerrar"
            onPress={() => pedirConclusao(atual.ultimaInteracao)}
            desabilitado={gravando}
            secundario
          />
        </View>
      ) : fim === null ? (
        <View style={styles.acoes}>
          <Botao titulo="Encerrar" onPress={encerrar} />
          <Pressable accessibilityRole="button" onPress={descartar} style={styles.linkBotao}>
            <Text style={styles.linkTexto}>Descartar sessão</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.acoes}>
          <Text style={styles.pergunta}>Concluiu o item?</Text>
          <Botao
            titulo="Sim, próximo"
            onPress={() => finalizar(fim, true)}
            desabilitado={gravando}
          />
          <Botao
            titulo="Continuo na próxima"
            onPress={() => finalizar(fim, false)}
            desabilitado={gravando}
            secundario
          />
        </View>
      )}
    </View>
  );
}

function Botao({
  titulo,
  onPress,
  desabilitado = false,
  secundario = false,
}: {
  titulo: string;
  onPress: () => void;
  desabilitado?: boolean;
  secundario?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        secundario && styles.botaoSecundario,
        (pressed || desabilitado) && styles.botaoPressionado,
      ]}
    >
      <Text style={[styles.botaoTexto, secundario && styles.botaoTextoSecundario]}>
        {titulo}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    padding: 24,
  },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  trilha: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  item: {
    fontSize: 17,
    textAlign: "center",
    color: "#333",
  },
  cronometro: {
    marginTop: 24,
    fontSize: 64,
    fontWeight: "300",
    fontVariant: ["tabular-nums"],
  },
  selo: {
    fontSize: 15,
    color: "#666",
  },
  seloValeu: {
    color: "#1B7F3B",
    fontWeight: "600",
  },
  meta: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
  },
  metaAtingida: {
    color: "#1B7F3B",
    fontWeight: "600",
  },
  cartao: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F2F4F7",
    gap: 12,
  },
  cartaoTexto: {
    color: "#333",
    fontSize: 15,
  },
  detalhe: {
    color: "#555",
    textAlign: "center",
  },
  acoes: {
    gap: 12,
  },
  pergunta: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  botao: {
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: "#208AEF",
  },
  botaoSecundario: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#208AEF",
  },
  botaoPressionado: {
    opacity: 0.7,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "600",
  },
  botaoTextoSecundario: {
    color: "#208AEF",
  },
  linkBotao: {
    alignItems: "center",
    paddingVertical: 8,
  },
  linkTexto: {
    color: "#888",
    fontSize: 15,
  },
});
