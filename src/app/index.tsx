import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Embalo</Text>
      <Text>Comece com 5 minutos.</Text>
      <Link href="/trilhas" style={styles.link}>
        Minhas trilhas
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
  },
  link: {
    marginTop: 16,
    fontSize: 16,
    color: "#208AEF",
  },
});
