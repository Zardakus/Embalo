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
} from "react-native";

import { CampoItensColados } from "@/components/campo-itens-colados";
import { SeletorMeta } from "@/components/seletor-meta";
import { SeletorPasso } from "@/components/seletor-passo";
import {
  criarTrilha,
  FREQUENCIA_MAXIMA,
  FREQUENCIA_MINIMA,
  FREQUENCIA_PADRAO,
} from "@/db/trilhas";
import { importarItens } from "@/dominio/importar-itens";

export default function NovaTrilha() {
  const db = useSQLiteContext();
  const [nome, setNome] = useState("");
  const [frequencia, setFrequencia] = useState(FREQUENCIA_PADRAO);
  const [meta, setMeta] = useState<number | null>(null);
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
      await criarTrilha(db, nome, itens, frequencia, meta);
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

        <Text style={styles.rotulo}>Quantas vezes por semana?</Text>
        <SeletorPasso
          valor={frequencia}
          minimo={FREQUENCIA_MINIMA}
          maximo={FREQUENCIA_MAXIMA}
          rotulo={`${frequencia}x por semana`}
          onMudar={setFrequencia}
          descricaoMenos="Diminuir frequência"
          descricaoMais="Aumentar frequência"
        />

        <Text style={styles.rotulo}>Meta por sessão</Text>
        <Text style={styles.dica}>Só um aviso: o cronômetro continua depois dela.</Text>
        <SeletorMeta minutos={meta} onMudar={setMeta} />

        <CampoItensColados texto={texto} onMudarTexto={setTexto} itens={itens} />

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
  dica: {
    color: "#666",
  },
  campo: {
    borderWidth: 1,
    borderColor: "#C8CDD3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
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
