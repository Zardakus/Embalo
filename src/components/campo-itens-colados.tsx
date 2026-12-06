import { StyleSheet, Text, TextInput, View } from "react-native";

/**
 * Caixa para colar a lista (uma linha = um item) com a prévia do que foi lido.
 * Quem usa transforma o texto em itens com `importarItens` e passa o resultado em `itens`.
 */
export function CampoItensColados({
  texto,
  onMudarTexto,
  itens,
  primeiroNumero = 1,
}: {
  texto: string;
  onMudarTexto: (texto: string) => void;
  itens: readonly string[];
  /** Número do primeiro item na prévia; ao adicionar, continua a numeração da trilha. */
  primeiroNumero?: number;
}) {
  return (
    <>
      <Text style={styles.rotulo}>Cole a lista de itens (um por linha)</Text>
      <TextInput
        value={texto}
        onChangeText={onMudarTexto}
        placeholder={`Lição ${primeiroNumero}\nLição ${primeiroNumero + 1}\nLição ${primeiroNumero + 2}`}
        multiline
        textAlignVertical="top"
        style={styles.campo}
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
              {primeiroNumero + indice}. {item}
            </Text>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  rotulo: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
  },
  campo: {
    minHeight: 160,
    borderWidth: 1,
    borderColor: "#C8CDD3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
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
});
