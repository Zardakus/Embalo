@AGENTS.md

# Embalo

App de rotina de estudos focado em aderência: comece com 5 minutos, mantenha a constância semanal.

## Contexto do produto

- Leia `docs/decisoes-grill-me.md` antes de propor funcionalidades, PRD ou modelo de dados. Ele registra as decisões já tomadas e o que está fora do MVP.
- Não reabra decisões já fechadas nesse documento sem apontar o motivo.
- Princípio central: o caminho entre abrir o app e estar estudando é **um toque**, e iniciar uma sessão **nunca** depende de internet.

## Fluxo de trabalho

`/grill-me` (feito) → `/write-a-prd` (gerar `docs/PRD.md`) → `/prd-to-issues` → executar cada issue com `/plan`.

## Stack

- Expo + React Native + TypeScript, Expo Router (rotas em `src/app/`, demais códigos em `src/`).
- Supabase (Auth, Postgres, RLS) — ainda não configurado.
- Alvo: Android primeiro.

## Convenções

- Textos da interface em português do Brasil.
- Antes de concluir uma tarefa: `npx expo lint` e `npm run typecheck`.
- Segredos (chaves do Supabase etc.) em `.env.local`, nunca versionados.
