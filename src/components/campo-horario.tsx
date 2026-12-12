import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Pressable, StyleSheet, Text } from "react-native";

import { horarioDeMinutos, minutosDoHorario, type Horario } from "@/dominio/lembretes";

/** Rótulo e horário; tocar abre o relógio do Android, em 24h. */
export function CampoHorario({
  rotulo,
  horario,
  onMudar,
}: {
  rotulo: string;
  horario: Horario;
  onMudar: (horario: Horario) => void;
}) {
  function abrirRelogio() {
    const minutos = minutosDoHorario(horario) ?? 0;
    const valor = new Date();
    valor.setHours(Math.floor(minutos / 60), minutos % 60, 0, 0);
    DateTimePickerAndroid.open({
      value: valor,
      mode: "time",
      is24Hour: true,
      onValueChange: (_evento, escolhido) =>
        onMudar(horarioDeMinutos(escolhido.getHours() * 60 + escolhido.getMinutes())),
    });
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${rotulo}: ${horario}`}
      accessibilityHint="Abre o relógio para mudar o horário"
      onPress={abrirRelogio}
      style={({ pressed }) => [styles.campo, pressed && styles.pressionado]}
    >
      <Text style={styles.rotulo}>{rotulo}</Text>
      <Text style={styles.horario}>{horario}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  campo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#F2F4F7",
  },
  pressionado: {
    opacity: 0.7,
  },
  rotulo: {
    fontSize: 16,
  },
  horario: {
    fontSize: 18,
    fontWeight: "600",
    color: "#208AEF",
    fontVariant: ["tabular-nums"],
  },
});
