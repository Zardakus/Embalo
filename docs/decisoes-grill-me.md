# Embalo — decisões do grill-me

> Origem: sessão de grill-me de 28/11/2026. Este documento é a entrada para o `/write-a-prd`.
> Itens marcados como **pendente** ainda precisam de confirmação.

## Visão

- App de **rotina de estudos** focado em **aderência**.
- Primeiro usuário: o próprio desenvolvedor (dogfooding). Destino: produto B2C.
- **Diferencial:** reduzir o atrito de *começar* e trazer o usuário de volta depois de faltas.
  Cronômetro e planejamento semanal **não** são diferencial — concorrentes brasileiros (Aprovado, Estudaqui, Estudei) já têm.

## Problemas atacados (em ordem de prioridade)

1. **Começar** (procrastinação) + **decidir o que estudar** → núcleo do MVP.
2. **Dia ruim quebra tudo** → resolvido pela regra de consistência.
3. **Sem sensação de progresso** → fora do MVP; no MVP só um indicador simples (minutos na semana).

## Produto

### Trilhas
- O usuário cria **trilhas** (ex.: "Inglês — Dynamic Unlimited", "Pós — Engenharia de IA").
- Cada trilha tem **itens ordenados** (lições, aulas). Cadastro **colando uma lista**: uma linha = um item.
- Cada trilha tem uma **frequência semanal** (ex.: 3x/semana), usada só para escolher o que aparece hoje — não para cobrar.

### Tela inicial (núcleo)
- Mostra a **trilha do dia** (escolhida pelo plano) e o **próximo item não concluído**.
- Botão **"Começar"**: caminho de **um toque** entre abrir o app e estar estudando.

### Sessão
- **Cronômetro livre** (conta para cima). Implementação: grava o horário de início; o tempo decorrido é calculado — não depende de execução em segundo plano.
- **Mínimo de 5 min** para a sessão contar na consistência.
- **Meta suave opcional** por trilha (ex.: ~20 min): ao atingir, avisa "meta atingida, quer continuar?" — não para nada.
- **Corte automático:** após 90 min sem interação, pausa e pergunta se ainda está estudando.
- **Sessão ≠ item:** ao encerrar, pergunta "Concluiu o item?" → "Sim, próximo" / "Continuo na próxima". Um item pode levar várias sessões.

### Consistência
- **Meta semanal de dias** (ex.: 5 dias/semana) + **sequência de semanas** (cada semana que bate a meta soma 1).
- **Dia de estudo é global:** qualquer sessão válida em qualquer trilha conta.
- O dia **vira às 4h** da manhã.
- Percentual dos últimos 7 dias como informação secundária.
- **Modo de volta:** no dia seguinte a uma falta, o botão principal vira **"Volta com 5 min"**, sem mensagem de culpa. Nunca destacar "sequência zerada".

### Lembretes
- **Notificação local** (agendada no aparelho) com ação direta: "Inglês · Lição 5 — **Começar 5 min**" (o botão já inicia o cronômetro).
- Horário escolhido pelo usuário (opcionalmente por dia da semana).
- **Um lembrete por dia** + "última chance" opcional à noite.
- **Não dispara** se o usuário já estudou no dia (ao concluir sessão, cancela o lembrete do dia).

## Técnico

- **Plataforma:** Android primeiro. iOS fica aberto pela stack, mas fora do MVP.
- **Idioma:** só português (pt-BR).
- **App:** React Native + Expo (TypeScript), Expo Router.
- **Backend:** Supabase — Auth (e-mail + Google), Postgres, Row Level Security por usuário.
- **Offline:** sessões gravadas **primeiro localmente** e sincronizadas depois. "Começar" **nunca** depende de internet. Trilhas/itens/metas: leitura da nuvem com cache simples.
- **Sem servidor de push** no MVP (lembretes são notificações locais).
- **IA fora do núcleo.** Futuro: só no cadastro (sumário colado → itens da trilha).

## Monetização (pós-MVP, mas prevista no modelo de dados)

- **Acesso vitalício** via Google Play Billing (produto não consumível), integrado pelo **RevenueCat**; o Supabase guarda apenas o *entitlement* do usuário.
- **Fronteira grátis × pago (decidido em 29/11/2026):** grátis = 1 trilha ativa + núcleo completo (começar, lembretes, consistência, modo de volta); vitalício = trilhas ilimitadas e, no futuro, progresso detalhado/histórico completo. O núcleo de aderência nunca fica atrás do pagamento.
- Cuidado: receita única × custo recorrente — evitar funcionalidades com custo por uso (ex.: IA) no vitalício sem limite.

## Decisões complementares (29/11/2026, durante o PRD)

- Semana começa na **segunda-feira às 4h**.
- **Trilha do dia:** a de maior déficit semanal (frequência − dias estudados nela na semana); empate pela estudada há mais tempo.
- Trocar a trilha do dia: **opção secundária** na tela inicial, sem afetar o caminho de um toque.
- **Corte de 90 min:** a sessão termina na última interação.
- Criar/editar trilhas e itens **exige conexão** no MVP (sessão e conclusão de item continuam offline).
- **Login obrigatório** no primeiro acesso.
- Testes unitários com **`jest-expo`**.

## Fora do MVP

- Progresso por conteúdo (ex.: % do livro), lembrete adaptativo, IA, iOS, inglês, backend próprio em .NET.

## Pendências

- [x] Confirmar a fronteira grátis × pago → 1 trilha ativa grátis; vitalício libera trilhas ilimitadas.
- [x] Definir o `android.package` → `com.zardakus.embalo` (já no `app.json`; não pode ser alterado depois de publicado).
- [ ] Nome "Embalo" é nome de projeto: verificar INPI, domínio e Play Store antes de publicar.
