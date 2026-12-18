import "expo-sqlite/localStorage/install";

import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

// Lidas no build pelo Metro: precisam aparecer assim, por extenso.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Falso quando o `.env.local` não tem as chaves; a tela de entrada avisa. */
export const supabaseConfigurado = Boolean(url && chave);

/** Para onde o Google devolve o usuário depois do login (liberado no painel do Supabase). */
export const RETORNO_LOGIN = "embalo://entrar";

/**
 * Cliente único do Supabase. A sessão fica no SQLite do aparelho (`localStorage` do
 * expo-sqlite), então o usuário continua logado entre aberturas, mesmo sem internet.
 */
export const supabase = createClient(url || "http://supabase.invalido", chave || "sem-chave", {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "pkce",
  },
});

// Renovar o token só com o app em primeiro plano (recomendação do Supabase para apps).
AppState.addEventListener("change", (estado) => {
  if (estado === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

/**
 * Se o servidor do Supabase responde. O login com Google abre o navegador antes de
 * falar com o servidor; sem isso, sem internet o usuário só veria uma página de erro.
 */
export async function alcancaSupabase(limiteMs = 8000): Promise<boolean> {
  const controle = new AbortController();
  const prazo = setTimeout(() => controle.abort(), limiteMs);
  try {
    await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: chave ?? "" },
      signal: controle.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(prazo);
  }
}
