import { Link, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { confirmarArquivar } from "@/components/confirmar";
import { ResumoSemana } from "@/components/resumo-semana";
import { carregarConsistencia, metaSemanalDefinida } from "@/db/consistencia";
import { carregarProximoEstudo, type SituacaoEstudo } from "@/db/estudo";
import { iniciarSessao, sessaoEmAndamento, type SessaoAberta } from "@/db/sessoes";
import { arquivarTrilha } from "@/db/trilhas";
import type { Consistencia } from "@/dominio/consistencia";
import { duracaoSegundos, formatarCronometro } from "@/dominio/sessao";
import { useAgora } from "@/hooks/use-agora";
import { aoMudarSessao } from "@/hooks/use-vigia-da-sessao";

type Estado = {
  situacao: SituacaoEstudo;
  sessao: SessaoAberta | null;
  consistencia: Consistencia;
};

export default function Inicio() {
  const db = useSQLiteContext();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [iniciando, setIniciando] = useState(false);
  /** Leva aos primeiros passos uma vez só; quem volta de lá vê o convite para criar a trilha. */
  const levouAosPrimeirosPassos = useRef(false);

  const carregar = useCallback(async (): Promise<Estado> => {
    const [situacao, sessao, consistencia] = await Promise.all([
      carregarProximoEstudo(db),
      sessaoEmAndamento(db),
      carregarConsistencia(db),
    ]);
    return { situacao, sessao, consistencia };
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      carregar().then(async (carregado) => {
        if (!ativo) return;
        setEstado(carregado);
        // Primeiro acesso: sem trilha nenhuma e sem meta escolhida.
        const { situacao } = carregado;
        if (
          !levouAosPrimeirosPassos.current &&
          situacao.tipo === "sem-trilha" &&
          !situacao.temArquivadas &&
          !(await metaSemanalDefinida(db))
        ) {
          levouAosPrimeirosPassos.current = true;
          if (ativo) router.push("/primeiros-passos");
        }
      });
      return () => {
        ativo = false;
      };
    }, [carregar, db]),
  );

  // Um corte ou uma resposta à notificação muda a sessão sem passar por esta tela.
  useEffect(
    () =>
      aoMudarSessao(() => {
        carregar().then(setEstado);
      }),
    [carregar],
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

  async function arquivar(trilha: { id: string; nome: string }) {
    if (!(await confirmarArquivar(trilha.nome))) return;
    try {
      await arquivarTrilha(db, trilha.id);
      setEstado(await carregar());
    } catch {
      Alert.alert("Não foi possível arquivar", "Tente de novo.");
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
            {situacao.outras.length > 0 && (
              <Link href="/escolher-trilha" style={styles.linkDiscreto}>
                Estudar outra trilha
              </Link>
            )}
          </>
        ) : situacao.tipo === "tudo-concluido" ? (
          <>
            <Text style={styles.rotulo}>Trilha concluída</Text>
            <Text style={styles.trilha}>{situacao.trilha.nome}</Text>
            <Text style={styles.texto}>
              Você concluiu todos os itens. Adicione mais para continuar ou arquive a trilha.
            </Text>
            <BotaoPrincipal
              titulo="Adicionar itens"
              onPress={() =>
                router.push({
                  pathname: "/trilhas/[id]/adicionar",
                  params: { id: situacao.trilha.id },
                })
              }
            />
            <Pressable accessibilityRole="button" onPress={() => arquivar(situacao.trilha)}>
              <Text style={styles.link}>Arquivar trilha</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.trilha}>
              {situacao.temArquivadas ? "Nenhuma trilha ativa" : "Crie sua primeira trilha"}
            </Text>
            <Text style={styles.texto}>
              {situacao.temArquivadas
                ? "Crie uma trilha nova ou reative uma arquivada em Minhas trilhas."
                : "Cole a lista de lições ou aulas do que você estuda. Depois é só tocar em Começar."}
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
  linkDiscreto: {
    paddingVertical: 12,
    fontSize: 15,
    color: "#666",
    textDecorationLine: "underline",
  },
});
