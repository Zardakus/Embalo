import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { confirmar, confirmarArquivar } from "@/components/confirmar";
import { SeletorMeta } from "@/components/seletor-meta";
import { SeletorPasso } from "@/components/seletor-passo";
import { apagarItem, marcarConcluido, moverItem, renomearItem } from "@/db/itens";
import {
  arquivarTrilha,
  carregarTrilha,
  definirFrequencia,
  definirMetaMinutos,
  FREQUENCIA_MAXIMA,
  FREQUENCIA_MINIMA,
  reativarTrilha,
  renomearTrilha,
  type DetalheTrilha,
  type ItemDaTrilha,
} from "@/db/trilhas";

export default function Trilha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  /** `undefined` enquanto carrega; `null` se a trilha não existe. */
  const [trilha, setTrilha] = useState<DetalheTrilha | null | undefined>(undefined);
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(() => carregarTrilha(db, id).then(setTrilha), [db, id]);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      carregarTrilha(db, id).then((carregada) => {
        if (ativo) setTrilha(carregada);
      });
      return () => {
        ativo = false;
      };
    }, [db, id]),
  );

  if (trilha === undefined) {
    return null;
  }
  if (trilha === null) {
    return (
      <View style={styles.vazio}>
        <Text style={styles.texto}>Trilha não encontrada.</Text>
      </View>
    );
  }

  const atual = trilha;
  const arquivada = atual.status === "arquivada";
  const total = atual.itens.length;
  const concluidos = atual.itens.filter((item) => item.concluido).length;

  /** Grava e recarrega; em caso de falha, avisa e mostra o que está no banco. */
  async function executar(acao: () => Promise<void>) {
    setErro(null);
    try {
      await acao();
    } catch {
      setErro("Não foi possível salvar. Tente de novo.");
    }
    await recarregar();
  }

  async function arquivar() {
    if (await confirmarArquivar(atual.nome)) {
      await executar(() => arquivarTrilha(db, atual.id));
    }
  }

  async function apagar(item: ItemDaTrilha) {
    const confirmado = await confirmar({
      titulo: `Apagar “${item.titulo}”?`,
      mensagem: "As sessões feitas nesse item continuam no histórico.",
      acao: "Apagar",
    });
    if (confirmado) {
      await executar(() => apagarItem(db, item.id));
    }
  }

  const cabecalho = (
    <View style={styles.cabecalho}>
      {arquivada && (
        <View style={styles.aviso}>
          <Text style={styles.avisoTexto}>Trilha arquivada. Ela não aparece na tela inicial.</Text>
          <Botao titulo="Reativar" onPress={() => executar(() => reativarTrilha(db, atual.id))} />
        </View>
      )}

      {editando && (
        <>
          <Text style={styles.rotulo}>Nome da trilha</Text>
          <CampoTexto
            valor={atual.nome}
            descricao="Nome da trilha"
            onSalvar={(nome) => executar(() => renomearTrilha(db, atual.id, nome))}
          />
        </>
      )}

      <Text style={styles.progresso}>
        {concluidos} de {total} {total === 1 ? "item concluído" : "itens concluídos"}
      </Text>

      <Text style={styles.rotulo}>Quantas vezes por semana?</Text>
      <SeletorPasso
        valor={atual.frequenciaSemanal}
        minimo={FREQUENCIA_MINIMA}
        maximo={FREQUENCIA_MAXIMA}
        rotulo={`${atual.frequenciaSemanal}x por semana`}
        onMudar={(vezes) => executar(() => definirFrequencia(db, atual.id, vezes))}
        descricaoMenos="Diminuir frequência"
        descricaoMais="Aumentar frequência"
      />

      <Text style={styles.rotulo}>Meta por sessão</Text>
      <SeletorMeta
        minutos={atual.metaMinutos}
        onMudar={(minutos) => executar(() => definirMetaMinutos(db, atual.id, minutos))}
      />

      <View style={styles.acoes}>
        <Botao
          titulo="Adicionar itens"
          onPress={() =>
            router.push({ pathname: "/trilhas/[id]/adicionar", params: { id: atual.id } })
          }
        />
        <Botao
          titulo={editando ? "Concluir edição" : "Editar lista"}
          secundario
          onPress={() => setEditando(!editando)}
        />
      </View>

      <Text style={styles.dica}>
        {editando
          ? "Toque no título para renomear e use as setas para mudar a ordem."
          : "Toque em um item para marcar ou desmarcar como concluído."}
      </Text>
      {erro && <Text style={styles.erro}>{erro}</Text>}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: atual.nome }} />
      <FlatList
        data={atual.itens}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.lista}
        ListHeaderComponent={cabecalho}
        ListFooterComponent={
          arquivada ? undefined : (
            <Pressable accessibilityRole="button" onPress={arquivar} style={styles.arquivar}>
              <Text style={styles.arquivarTexto}>Arquivar trilha</Text>
            </Pressable>
          )
        }
        renderItem={({ item, index }) =>
          editando ? (
            <View style={styles.linha}>
              <CampoTexto
                valor={item.titulo}
                descricao={`Título do item ${index + 1}`}
                naLinha
                onSalvar={(titulo) => executar(() => renomearItem(db, item.id, titulo))}
              />
              <BotaoIcone
                simbolo="↑"
                descricao="Mover para cima"
                desabilitado={index === 0}
                onPress={() => executar(() => moverItem(db, item.id, -1))}
              />
              <BotaoIcone
                simbolo="↓"
                descricao="Mover para baixo"
                desabilitado={index === total - 1}
                onPress={() => executar(() => moverItem(db, item.id, 1))}
              />
              <BotaoIcone
                simbolo="✕"
                descricao="Apagar item"
                desabilitado={total === 1}
                onPress={() => apagar(item)}
              />
            </View>
          ) : (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.concluido }}
              onPress={() => executar(() => marcarConcluido(db, item.id, !item.concluido))}
              style={styles.linha}
            >
              <View style={[styles.caixa, item.concluido && styles.caixaMarcada]}>
                {item.concluido && <Text style={styles.marca}>✓</Text>}
              </View>
              <Text style={[styles.tituloItem, item.concluido && styles.tituloConcluido]}>
                {index + 1}. {item.titulo}
              </Text>
            </Pressable>
          )
        }
      />
    </>
  );
}

/**
 * Campo que grava ao sair dele; vazio volta ao valor anterior.
 * A lista não repassa toques enquanto o teclado está aberto: o primeiro toque fora
 * fecha o teclado e grava, então nada se perde ao tocar em outro botão.
 */
function CampoTexto({
  valor,
  descricao,
  onSalvar,
  naLinha = false,
}: {
  valor: string;
  descricao: string;
  onSalvar: (novo: string) => void;
  naLinha?: boolean;
}) {
  const [texto, setTexto] = useState(valor);

  function salvar() {
    const limpo = texto.trim();
    if (limpo.length === 0) {
      setTexto(valor);
    } else if (limpo !== valor) {
      onSalvar(limpo);
    }
  }

  return (
    <TextInput
      value={texto}
      onChangeText={setTexto}
      onEndEditing={salvar}
      accessibilityLabel={descricao}
      returnKeyType="done"
      style={[styles.campo, naLinha && styles.campoNaLinha]}
    />
  );
}

function Botao({
  titulo,
  onPress,
  secundario = false,
}: {
  titulo: string;
  onPress: () => void;
  secundario?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        secundario && styles.botaoSecundario,
        pressed && styles.pressionado,
      ]}
    >
      <Text style={[styles.botaoTexto, secundario && styles.botaoSecundarioTexto]}>{titulo}</Text>
    </Pressable>
  );
}

function BotaoIcone({
  simbolo,
  descricao,
  onPress,
  desabilitado,
}: {
  simbolo: string;
  descricao: string;
  onPress: () => void;
  desabilitado: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descricao}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.icone, desabilitado && styles.iconeDesabilitado]}
    >
      <Text style={styles.iconeTexto}>{simbolo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: 16,
    gap: 8,
  },
  cabecalho: {
    gap: 8,
    marginBottom: 8,
  },
  vazio: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  texto: {
    color: "#555",
  },
  aviso: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#FFF4E5",
    gap: 8,
  },
  avisoTexto: {
    color: "#6B4E16",
  },
  rotulo: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
  },
  progresso: {
    fontSize: 16,
    color: "#333",
  },
  acoes: {
    flexDirection: "row",
    gap: 12,
  },
  dica: {
    fontSize: 13,
    color: "#777",
  },
  erro: {
    color: "#C62828",
  },
  campo: {
    borderWidth: 1,
    borderColor: "#C8CDD3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
  },
  campoNaLinha: {
    flex: 1,
  },
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  caixa: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#208AEF",
    alignItems: "center",
    justifyContent: "center",
  },
  caixaMarcada: {
    backgroundColor: "#208AEF",
  },
  marca: {
    color: "#FFF",
    fontWeight: "700",
  },
  tituloItem: {
    flex: 1,
    fontSize: 16,
  },
  tituloConcluido: {
    color: "#999",
    textDecorationLine: "line-through",
  },
  botao: {
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#208AEF",
  },
  botaoSecundario: {
    backgroundColor: "#E8F1FD",
  },
  pressionado: {
    opacity: 0.8,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "600",
  },
  botaoSecundarioTexto: {
    color: "#208AEF",
  },
  icone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E8F1FD",
  },
  iconeDesabilitado: {
    opacity: 0.3,
  },
  iconeTexto: {
    fontSize: 18,
    color: "#208AEF",
    fontWeight: "700",
  },
  arquivar: {
    marginTop: 24,
    alignItems: "center",
    paddingVertical: 12,
  },
  arquivarTexto: {
    color: "#C62828",
    fontSize: 16,
  },
});
