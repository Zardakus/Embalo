import { Link, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ResumoSemana } from "@/components/resumo-semana";
import { carregarConsistencia } from "@/db/consistencia";
import { carregarProximoEstudo, type SituacaoEstudo } from "@/db/estudo";
import { iniciarSessao, sessaoEmAndamento, type SessaoAberta } from "@/db/sessoes";
import type { Consistencia } from "@/dominio/consistencia";
import { duracaoSegundos, formatarCronometro } from "@/dominio/sessao";
import { useAgora } from "@/hooks/use-agora";

type Estado = {
  situacao: SituacaoEstudo;
  sessao: SessaoAberta | null;
  consistencia: Consistencia;
};

export default function Inicio() {
  const db = useSQLiteContext();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [iniciando, setIniciando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      Promise.all([
        carregarProximoEstudo(db),
        sessaoEmAndamento(db),
        carregarConsistencia(db),
      ]).then(([situacao, sessao, consistencia]) => {
        if (ativo) setEstado({ situacao, sessao, consistencia });
      });
      return () => {
        ativo = false;
      };
    }, [db]),
  );

  const agora = useAgora(estado?.sessao != null);

  if (estado === null) {
    return null;
  }

  const { situacao, sessao, consistencia } = estado;

  async function comecar() {
    if (situacao.tipo !== "proximo" || iniciando) return;
    setIniciando(true);
    try {
      await iniciarSessao(db, situacao.proximo.trilha.id, situacao.proximo.item.id);
      router.push("/sessao");
    } finally {
      setIniciando(false);
    }
  }

  return (
    <View style={styles.tela}>
      <View style={styles.centro}>
        {sessao ? (
          <>
            <Text style={styles.rotulo}>Sessão em andamento</Text>
            <Text style={styles.trilha}>{sessao.nomeTrilha}</Text>
            {sessao.tituloItem && <Text style={styles.item}>{sessao.tituloItem}</Text>}
            <BotaoPrincipal
              titulo={`Voltar à sessão · ${formatarCronometro(duracaoSegundos(sessao.inicio, agora))}`}
              onPress={() => router.push("/sessao")}
            />
          </>
        ) : situacao.tipo === "proximo" ? (
          <>
            <Text style={styles.rotulo}>Hoje</Text>
            <Text style={styles.trilha}>{situacao.proximo.trilha.nome}</Text>
            <Text style={styles.item}>{situacao.proximo.item.titulo}</Text>
            <BotaoPrincipal
              titulo={consistencia.modoDeVolta ? "Volta com 5 min" : "Começar"}
              onPress={comecar}
              desabilitado={iniciando}
            />
          </>
        ) : situacao.tipo === "tudo-concluido" ? (
          <>
            <Text style={styles.trilha}>Você concluiu todos os itens</Text>
            <Text style={styles.texto}>
              Adicione itens a uma trilha ou crie uma nova para continuar.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.trilha}>Crie sua primeira trilha</Text>
            <Text style={styles.texto}>
              Cole a lista de lições ou aulas do que você estuda. Depois é só tocar em Começar.
            </Text>
            <BotaoPrincipal
              titulo="Criar trilha"
              onPress={() => router.push("/trilhas/nova")}
            />
          </>
        )}
      </View>

      {situacao.tipo !== "sem-trilha" && <ResumoSemana consistencia={consistencia} />}

      <View style={styles.rodape}>
        <Link href="/trilhas" style={styles.link}>
          Minhas trilhas
        </Link>
        <Link href="/ajustes" style={styles.link}>
          Ajustes
        </Link>
      </View>
    </View>
  );
}

function BotaoPrincipal({
  titulo,
  onPress,
  desabilitado = false,
}: {
  titulo: string;
  onPress: () => void;
  desabilitado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        (pressed || desabilitado) && styles.botaoPressionado,
      ]}
    >
      <Text style={styles.botaoTexto}>{titulo}</Text>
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
  rotulo: {
    fontSize: 14,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#666",
  },
  trilha: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  item: {
    fontSize: 18,
    textAlign: "center",
    color: "#333",
  },
  texto: {
    textAlign: "center",
    color: "#555",
  },
  botao: {
    marginTop: 24,
    alignSelf: "stretch",
    alignItems: "center",
    paddingVertical: 18,
    borderRadius: 16,
    backgroundColor: "#208AEF",
  },
  botaoPressionado: {
    opacity: 0.8,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "700",
  },
  rodape: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 32,
    marginTop: 8,
  },
  link: {
    paddingVertical: 12,
    fontSize: 16,
    color: "#208AEF",
  },
});
