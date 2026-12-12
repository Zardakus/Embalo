import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { Suspense } from "react";
import { ActivityIndicator, View } from "react-native";

import { migrarSeNecessario } from "@/db/migracoes";
import { useVigiaDaSessao } from "@/hooks/use-vigia-da-sessao";

function Carregando() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator size="large" />
    </View>
  );
}

/** Aplica o corte de 90 min e as respostas às notificações; precisa do banco. */
function VigiaDaSessao() {
  useVigiaDaSessao();
  return null;
}

export default function RootLayout() {
  return (
    <Suspense fallback={<Carregando />}>
      <SQLiteProvider
        databaseName="embalo.db"
        onInit={migrarSeNecessario}
        useSuspense
      >
        <Stack>
          <Stack.Screen name="index" options={{ title: "Embalo" }} />
          <Stack.Screen name="sessao" options={{ title: "Sessão" }} />
          <Stack.Screen name="escolher-trilha" options={{ title: "Estudar outra trilha" }} />
          <Stack.Screen name="ajustes" options={{ title: "Ajustes" }} />
          <Stack.Screen name="trilhas/index" options={{ title: "Minhas trilhas" }} />
          <Stack.Screen name="trilhas/nova" options={{ title: "Nova trilha" }} />
          <Stack.Screen name="trilhas/[id]/index" options={{ title: "Trilha" }} />
          <Stack.Screen name="trilhas/[id]/adicionar" options={{ title: "Adicionar itens" }} />
        </Stack>
        <VigiaDaSessao />
      </SQLiteProvider>
    </Suspense>
  );
}
