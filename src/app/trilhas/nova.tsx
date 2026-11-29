import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { criarTrilha } from "@/db/trilhas";
import { importarItens } from "@/dominio/importar-itens";

export default function NovaTrilha() {
  const db = useSQLiteContext();
  const [nome, setNome] = useState("");
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const itens = importarItens(texto);
  const podeSalvar = nome.trim().length > 0 && itens.length > 0 && !salvando;

  async function salvar() {
    if (!podeSalvar) return;
    setSalvando(true);
    setErro(null);
    try {
      await criarTrilha(db, nome, itens);
      router.back();
    } catch {
      setErro("Não foi possível salvar a trilha. Tente de novo.");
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
        <Text style={styles.rotulo}>Nome da trilha</Text>
        <TextInput
          value={nome}
          onChangeText={setNome}
          placeholder="Ex.: Inglês — Dynamic Unlimited"
          style={styles.campo}
          returnKeyType="next"
        />

        <Text style={styles.rotulo}>Cole a lista de itens (um por linha)</Text>
        <TextInput
          value={texto}
          onChangeText={setTexto}
          placeholder={"Lição 1\nLição 2\nLição 3"}
          multiline
          textAlignVertical="top"
          style={[styles.campo, styles.campoLista]}
        />

        <Text style={styles.rotulo}>
          Prévia: {itens.length} {itens.length === 1 ? "item" : "itens"}
        </Text>
        {itens.length === 0 ? (
          <Text style={styles.dica}>Os itens aparecem aqui conforme você cola a lista.</Text>
        ) : (
          <View style={styles.previa}>
            {itens.map((item, indice) => (
              <Text key={indice} style={styles.itemPrevia}>
                {indice + 1}. {item}
              </Text>
            ))}
          </View>
        )}

        {erro && <Text style={styles.erro}>{erro}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !podeSalvar }}
          disabled={!podeSalvar}
          onPress={salvar}
          style={[styles.botao, !podeSalvar && styles.botaoDesabilitado]}
        >
          <Text style={styles.botaoTexto}>{salvando ? "Salvando…" : "Salvar"}</Text>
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
  rotulo: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
  },
  campo: {
    borderWidth: 1,
    borderColor: "#C8CDD3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  campoLista: {
    minHeight: 160,
  },
  dica: {
    color: "#666",
  },
  previa: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F2F4F7",
    gap: 4,
  },
  itemPrevia: {
    fontSize: 15,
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
