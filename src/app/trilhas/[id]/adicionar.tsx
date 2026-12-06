import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";

import { CampoItensColados } from "@/components/campo-itens-colados";
import { adicionarItens } from "@/db/itens";
import { carregarTrilha, type DetalheTrilha } from "@/db/trilhas";
import { importarItens } from "@/dominio/importar-itens";

export default function AdicionarItens() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [trilha, setTrilha] = useState<DetalheTrilha | null>(null);
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarTrilha(db, id).then((carregada) => {
      if (ativo) setTrilha(carregada);
    });
    return () => {
      ativo = false;
    };
  }, [db, id]);

  if (trilha === null) {
    return null;
  }

  const itens = importarItens(texto);
  const podeSalvar = itens.length > 0 && !salvando;

  async function salvar() {
    if (!podeSalvar) return;
    setSalvando(true);
    setErro(null);
    try {
      await adicionarItens(db, id, itens);
      router.back();
    } catch {
      setErro("Não foi possível adicionar os itens. Tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.tela}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.explicacao}>Os novos itens entram no fim de {trilha.nome}.</Text>

        <CampoItensColados
          texto={texto}
          onMudarTexto={setTexto}
          itens={itens}
          primeiroNumero={trilha.itens.length + 1}
        />

        {erro && <Text style={styles.erro}>{erro}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !podeSalvar }}
          disabled={!podeSalvar}
          onPress={salvar}
          style={[styles.botao, !podeSalvar && styles.botaoDesabilitado]}
        >
          <Text style={styles.botaoTexto}>
            {salvando
              ? "Adicionando…"
              : itens.length > 0
                ? `Adicionar ${itens.length} ${itens.length === 1 ? "item" : "itens"}`
                : "Adicionar"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
  },
  conteudo: {
    padding: 16,
    gap: 8,
  },
  explicacao: {
    color: "#555",
  },
  erro: {
    color: "#C62828",
  },
  botao: {
    marginTop: 16,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#208AEF",
  },
  botaoDesabilitado: {
    opacity: 0.4,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
