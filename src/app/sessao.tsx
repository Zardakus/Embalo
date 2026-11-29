import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import {
  descartarSessao,
  encerrarSessao,
  sessaoEmAndamento,
  type SessaoAberta,
} from "@/db/sessoes";
import {
  duracaoSegundos,
  formatarCronometro,
  MINIMO_VALIDO_SEG,
  sessaoValida,
} from "@/dominio/sessao";
import { useAgora } from "@/hooks/use-agora";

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
  const agora = useAgora(fim === null);

  useEffect(() => {
    let ativo = true;
    sessaoEmAndamento(db).then((aberta) => {
      if (!ativo) return;
      if (aberta) {
        setSessao(aberta);
      } else {
        voltarParaInicio();
      }
    });
    return () => {
      ativo = false;
    };
  }, [db]);

  if (sessao === null) {
    return null;
  }

  const atual = sessao;
  const decorrido = duracaoSegundos(atual.inicio, fim ?? agora);
  const valeu = sessaoValida(decorrido);

  async function finalizar(instante: Date, concluiuItem: boolean) {
    setGravando(true);
    try {
      await encerrarSessao(db, atual, instante, concluiuItem);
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
            voltarParaInicio();
          },
        },
      ],
      { cancelable: true },
    );
  }

  return (
    <View style={styles.tela}>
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
      </View>

      {fim === null ? (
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
