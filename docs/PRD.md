# Embalo — PRD do MVP

> Versão 1.1 · 29/11/2026 · Fonte: [`decisoes-grill-me.md`](decisoes-grill-me.md).
> Tudo o que está aqui deriva das decisões registradas nesse documento. Os pontos que o grill-me não tinha decidido foram propostos na versão 1 e confirmados em 29/11/2026 — ver [Decisões complementares](#decisões-complementares).

## Problema

Quem estuda por conta própria (idioma, pós, concurso, curso online) raramente falha por falta de plano ou de cronômetro: falha por não **começar**. Três coisas quebram a rotina:

1. **Começar dá trabalho.** Abrir o material, decidir o que estudar e "entrar no clima" custa mais que os primeiros minutos de estudo. A procrastinação vence nessa fricção.
2. **Um dia ruim derruba tudo.** Apps com sequência diária transformam uma falta em "sequência zerada", e a culpa faz a pessoa abandonar de vez.
3. **Não há sensação de progresso.** Sem ver que está avançando, a motivação some.

Os concorrentes brasileiros (Aprovado, Estudaqui, Estudei) já resolvem cronômetro e planejamento semanal. Isso **não** é diferencial.

## Solução

Um app Android em que o caminho entre abrir e estar estudando é **um toque**, e que traz o usuário de volta depois de uma falta sem cobrança.

- O usuário cadastra **trilhas** (ex.: "Inglês — Dynamic Unlimited") colando a lista de lições/aulas.
- A tela inicial já mostra **o que estudar hoje** (trilha do dia + próximo item) e um botão **"Começar"**.
- Basta **5 minutos** para o dia contar. A constância é medida por **semana** (meta de dias por semana + sequência de semanas), não por dia.
- Depois de uma falta, o botão vira **"Volta com 5 min"**, sem mensagem de culpa.
- Um **lembrete local** diário traz a ação "Começar 5 min", que já inicia o cronômetro.
- Iniciar uma sessão **nunca** depende de internet.

O problema 3 fica fora do MVP; o MVP mostra só um indicador simples (minutos estudados na semana).

## Histórias de usuário

### Primeiro acesso e conta

1. Como usuário novo, quero criar conta com e-mail ou Google logo no primeiro acesso, para meus dados ficarem salvos na nuvem desde o início.
2. Como usuário, quero continuar logado entre aberturas do app, para não precisar entrar toda vez.
3. Como usuário novo, depois de entrar quero ser levado a criar minha primeira trilha, para chegar logo ao "Começar".
4. Como usuário novo, quero definir minha meta semanal de dias (ex.: 5 dias/semana), para o app saber o que é uma semana boa para mim.
5. Como usuário, quero sair da conta, para usar outro login no aparelho.

### Trilhas e itens

6. Como usuário, quero criar uma trilha com nome, para organizar um assunto que estou estudando.
7. Como usuário, quero colar uma lista de texto em que cada linha vira um item da trilha, para cadastrar um curso inteiro em segundos.
8. Como usuário, quero que linhas vazias e espaços sobrando sejam ignorados ao colar, para não criar itens em branco.
9. Como usuário, quero ver a prévia dos itens antes de salvar, para conferir se a lista foi lida certo.
10. Como usuário, quero definir a frequência semanal da trilha (ex.: 3x/semana), para o app saber com que frequência sugeri-la.
11. Como usuário, quero definir opcionalmente uma meta suave de minutos por sessão na trilha (ex.: ~20 min), para ter uma referência sem ser obrigado.
12. Como usuário, quero adicionar itens ao fim de uma trilha existente (colando mais linhas), para acompanhar cursos que ganham aulas novas.
13. Como usuário, quero editar o nome de um item e reordenar ou apagar itens, para corrigir a lista.
14. Como usuário, quero marcar ou desmarcar um item como concluído manualmente, para ajustar o progresso sem abrir sessão.
15. Como usuário, quero arquivar uma trilha que terminei ou pausei, para ela sair da tela inicial sem perder o histórico.
16. Como usuário gratuito, quero ter 1 trilha ativa com todo o núcleo do app funcionando, para usar o Embalo de verdade sem pagar.
17. Como usuário gratuito, ao tentar ativar uma segunda trilha, quero ver que trilhas ilimitadas fazem parte do acesso vitalício, sem perder o que já cadastrei.

### Tela inicial

18. Como usuário, ao abrir o app quero ver a trilha do dia e o próximo item não concluído, para não ter que decidir o que estudar.
19. Como usuário, quero que o botão principal seja **"Começar"**, para iniciar a sessão com um toque.
20. Como usuário com mais de uma trilha ativa, quero poder escolher outra trilha hoje por uma opção secundária, sem atrapalhar o caminho de um toque.
21. Como usuário, quero ver quantos dias já estudei nesta semana em relação à minha meta (ex.: 3 de 5), para saber como está a semana.
22. Como usuário, quero ver minha sequência de semanas que bateram a meta, para sentir constância.
23. Como usuário, quero ver os minutos estudados na semana, como indicador simples de esforço.
24. Como usuário, quero ver o percentual de dias estudados nos últimos 7 dias como informação secundária.
25. Como usuário que faltou ontem, quero que o botão principal mostre **"Volta com 5 min"**, para recomeçar sem peso.
26. Como usuário que faltou, **não** quero ver destaque de "sequência zerada" nem mensagens de culpa.
27. Como usuário cuja trilha do dia acabou (todos os itens concluídos), quero ser avisado e convidado a arquivá-la ou adicionar itens.
28. Como usuário sem nenhuma trilha ativa, quero ver um convite claro para criar uma.

### Sessão de estudo

29. Como usuário, ao tocar "Começar" quero que o cronômetro comece a contar para cima imediatamente, mesmo sem internet.
30. Como usuário, quero ver na tela da sessão a trilha, o item e o tempo decorrido.
31. Como usuário, quero sair do app durante a sessão (para abrir o material) e encontrar o tempo certo ao voltar, mesmo que o sistema tenha fechado o app.
32. Como usuário, quero que a sessão só conte para a consistência se durar pelo menos 5 minutos.
33. Como usuário, quero saber na tela quando passei dos 5 minutos, para saber que o dia já valeu.
34. Como usuário com meta suave na trilha, quero ser avisado "meta atingida, quer continuar?" quando a atingir, sem o cronômetro parar.
35. Como usuário que esqueceu a sessão aberta, quero que após 90 minutos sem interação o app pause e pergunte se ainda estou estudando, para não registrar horas falsas.
36. Como usuário, quero encerrar a sessão com um toque.
37. Como usuário, ao encerrar quero responder "Concluiu o item?" com **"Sim, próximo"** ou **"Continuo na próxima"**, porque um item pode levar várias sessões.
38. Como usuário, se encerrar antes de 5 minutos quero saber que essa sessão não conta para o dia, e poder continuar ou encerrar mesmo assim.
39. Como usuário, quero descartar uma sessão iniciada por engano, para ela não entrar no histórico.

### Consistência

40. Como usuário, quero que qualquer sessão válida em qualquer trilha conte o dia como estudado, porque o dia de estudo é global.
41. Como usuário que estuda de madrugada, quero que o dia só vire às 4h, para uma sessão à 1h contar no dia anterior.
42. Como usuário, quero que cada semana que bate minha meta de dias some 1 na sequência de semanas.
43. Como usuário, quero que a semana em andamento não quebre a sequência antes de terminar, para ainda ter chance de bater a meta.
44. Como usuário, quero poder mudar minha meta semanal de dias, valendo a partir da semana atual.

### Lembretes

45. Como usuário, quero escolher o horário do lembrete diário, para recebê-lo quando costumo ter tempo.
46. Como usuário, quero opcionalmente horários diferentes por dia da semana.
47. Como usuário, quero receber o lembrete com o texto da trilha e do item (ex.: "Inglês · Lição 5") e a ação **"Começar 5 min"**.
48. Como usuário, ao tocar "Começar 5 min" na notificação quero que o app abra já com o cronômetro rodando.
49. Como usuário, quero ativar um lembrete opcional de "última chance" à noite.
50. Como usuário que já estudou no dia, **não** quero receber o lembrete nem a "última chance".
51. Como usuário, quero desativar os lembretes.
52. Como usuário, quero que os lembretes funcionem sem internet, porque são agendados no próprio aparelho.
53. Como usuário, quero que o app peça permissão de notificação no momento em que configuro o lembrete, com explicação do porquê.

### Offline e sincronização

54. Como usuário, quero que tudo da sessão (iniciar, contar, encerrar, concluir item) funcione sem internet.
55. Como usuário, quero que minhas sessões feitas offline sejam enviadas à nuvem quando a conexão voltar, sem eu fazer nada.
56. Como usuário, quero ver minhas trilhas e itens mesmo offline, a partir da última cópia baixada.
57. Como usuário que reinstalou o app ou trocou de aparelho, quero ao entrar recuperar trilhas, itens, sessões e preferências.

## Decisões de implementação

### Plataforma e stack
- Android primeiro; Expo SDK 58 + React Native + TypeScript + Expo Router (rotas em `src/app/`, resto em `src/`). Pacote `com.zardakus.embalo`.
- Somente pt-BR.
- Supabase: Auth (e-mail + Google), Postgres, RLS por usuário. Chaves em `.env.local`.
- **Login obrigatório no primeiro acesso:** o app só é usado depois de entrar, o que exige internet uma única vez. Depois disso, a sessão do Supabase fica persistida e o núcleo funciona offline. Não há uso anônimo nem migração de dados locais para uma conta.
- Sem servidor de push: todos os lembretes e avisos de sessão são **notificações locais**.
- Bibliotecas nativas usadas (`expo-sqlite`, `expo-notifications` etc.) exigem **development build**, não Expo Go. Antes de cada uso, conferir a API na documentação da versão 58.

### Regras de domínio (decididas)
- **Dia de estudo:** vai das 4h00 de um dia às 3h59 do dia seguinte, no fuso do aparelho. Uma sessão pertence ao dia em que **começou**.
- **Sessão válida:** duração ≥ 5 min.
- **Dia estudado:** dia com ao menos uma sessão válida, em qualquer trilha.
- **Semana:** começa na segunda-feira às 4h.
- **Semana batida:** dias estudados ≥ meta semanal de dias vigente naquela semana.
- **Sequência de semanas:** número de semanas batidas consecutivas até a última semana fechada, +1 se a semana atual já estiver batida. A semana em andamento nunca quebra a sequência.
- **Percentual 7 dias:** dias estudados entre os últimos 7 dias de estudo (incluindo hoje) ÷ 7.
- **Modo de volta:** ativo quando o dia de estudo anterior não teve sessão válida e o usuário já tem ao menos uma sessão válida no histórico. Some ao registrar a primeira sessão válida do dia.
- **Cronômetro:** grava o instante de início; o tempo decorrido é sempre `agora − início`. Nada roda em segundo plano.
- **Meta suave atingida:** notificação local agendada para `início + meta` ao iniciar a sessão, cancelada ao encerrar. Com o app aberto, aviso dentro da tela.
- **Corte de 90 min:** cada interação na tela da sessão registra `última interação` e reagenda uma notificação local para `última interação + 90 min` perguntando "Ainda estudando?". Se o usuário responder "sim", o prazo recomeça. Se responder "não", ou abrir o app depois do prazo sem confirmar, a sessão é encerrada com **fim = última interação**, para não contar os 90 min ociosos.
- **Conclusão de item:** fica registrada na própria sessão (`concluiu_item`). Um item está concluído se alguma sessão o concluiu ou se o usuário o marcou manualmente. Isso deixa a conclusão funcionar offline sem conflito.
- **Lembrete do dia:** um por dia no horário configurado, mais "última chance" opcional. Ao registrar a primeira sessão válida do dia, cancela os dois do dia. Reagendamento ao abrir o app e ao encerrar sessão, cobrindo os próximos dias.
- **Acesso gratuito:** 1 trilha **ativa**. Arquivadas não contam. O acesso vitalício libera trilhas ilimitadas. O núcleo (começar, sessão, consistência, modo de volta, lembretes) nunca é bloqueado.

### Trilha do dia
Entre as trilhas ativas com item pendente, escolher a de maior **déficit semanal** (frequência − dias com sessão nela nesta semana). Empate: a estudada há mais tempo. Depois, a criada primeiro. Com uma única trilha ativa (caso gratuito), é sempre ela. Com mais de uma, a tela inicial oferece um link discreto "Estudar outra trilha" abaixo do "Começar"; a escolha vale só para aquela sessão. O próximo item é o primeiro não concluído na ordem da trilha.

### Módulos
Módulos de regra pura (sem I/O, fáceis de testar) separados dos de infraestrutura:

| Módulo | Responsabilidade | Tipo |
|---|---|---|
| `dia-de-estudo` | Converter instante → dia de estudo (virada às 4h) e dia → semana. | Puro |
| `consistencia` | A partir de sessões e metas: dias estudados na semana, semana batida, sequência, % 7 dias, minutos da semana, modo de volta. | Puro |
| `plano-do-dia` | Escolher trilha do dia e próximo item. | Puro |
| `importar-itens` | Transformar texto colado em lista de itens (uma linha = um item, ignora vazias, apara espaços). | Puro |
| `sessao` | Ciclo de vida: iniciar, tempo decorrido, meta atingida, corte de 90 min, encerrar, descartar, validade ≥ 5 min. | Regra + persistência local |
| `armazenamento-local` | Banco SQLite no aparelho (`expo-sqlite`): cópia de trilhas/itens/preferências e fonte de verdade das sessões até sincronizar. | Infra |
| `sincronizacao` | Fila de saída das sessões e conclusões; envio idempotente (upsert por UUID gerado no aparelho) quando houver rede; download das trilhas para o cache. | Infra |
| `lembretes` | Agendar/cancelar notificações locais (lembrete diário, última chance, meta, corte), com a ação "Começar 5 min". | Infra |
| `acesso` | Saber se o usuário tem vitalício e aplicar o limite de 1 trilha ativa. | Regra |
| `auth` | Login e-mail/Google com Supabase, sessão persistida. | Infra |

### Modelo de dados (Postgres, todas as tabelas com RLS `user_id = auth.uid()`)
- `perfis` — `user_id`, `meta_semanal_dias`, `entitlement` (`gratis` | `vitalicio`), timestamps.
- `historico_meta_semanal` — `user_id`, `semana_inicio`, `meta_dias` (para a semana fechada ser avaliada com a meta que valia nela).
- `trilhas` — `id`, `user_id`, `nome`, `frequencia_semanal`, `meta_minutos` (nulo = sem meta), `status` (`ativa` | `arquivada`), `criada_em`.
- `itens` — `id`, `trilha_id`, `user_id`, `titulo`, `posicao`, `concluido_manual` (nulo | `true` | `false`), `criado_em`.
- `sessoes` — `id` (UUID gerado no aparelho), `user_id`, `trilha_id`, `item_id`, `inicio`, `fim`, `duracao_seg`, `concluiu_item`, `dia_estudo` (data), `criada_em`.
- `lembretes` — `user_id`, `ativo`, `horario_padrao`, `horarios_por_dia` (opcional), `ultima_chance_ativa`, `ultima_chance_horario`.

O SQLite local espelha essas tabelas, com uma coluna de estado de sincronização nas sessões. O limite de 1 trilha ativa também é garantido no servidor (regra no banco), não só na interface.

### Telas (rotas)
- `/entrar` — login.
- `/` — tela inicial (trilha do dia, "Começar"/"Volta com 5 min", semana, sequência).
- `/sessao` — sessão em andamento; também é o destino da ação "Começar 5 min" da notificação (deep link `embalo://sessao?...`).
- `/trilhas`, `/trilhas/nova`, `/trilhas/[id]` — lista, criação (colar lista + prévia), detalhe/edição.
- `/ajustes` — meta semanal, lembretes, conta.

### Monetização no MVP
O MVP **não** integra pagamento. O campo `entitlement` existe e o limite de trilhas é aplicado. A compra (Google Play Billing via RevenueCat, produto não consumível) vem depois do MVP e só atualiza esse campo.

## Decisões de teste

- **O que é um bom teste aqui:** testa comportamento observável pela interface pública do módulo (entrada → saída), não detalhes internos. Datas sempre injetadas (nunca `Date.now()` direto dentro das regras), para testar a virada das 4h, semanas e fusos de forma determinística.
- **Testados com unidade (prioridade máxima):** `dia-de-estudo`, `consistencia`, `plano-do-dia`, `importar-itens`, as regras de `sessao` e o limite de `acesso`. São o coração do produto e são funções puras.
- **Casos obrigatórios:** sessão às 3h59 e às 4h00; sessão de 4min59s e de 5min; semana em andamento sem quebrar a sequência; mudança de meta no meio do histórico; modo de volta no primeiro uso (não deve ativar) e depois de falta; empate na escolha da trilha do dia; texto colado com linhas vazias, espaços e quebras `\r\n`.
- **Sincronização:** testar que reenviar a mesma sessão não duplica (idempotência) e que sessões offline sobem quando a rede volta, com o cliente Supabase simulado.
- **Ferramenta:** `jest-expo` (preset oficial do Expo), instalado com `npx expo install` na primeira issue que trouxer regra testável.
- **Manual em aparelho Android (development build):** ação da notificação iniciando a sessão, cronômetro correto após o sistema matar o app, cancelamento do lembrete depois de estudar, fluxo offline completo em modo avião.
- Antes de fechar cada issue: `npx expo lint` e `npm run typecheck`.

## Fora do escopo

- Progresso por conteúdo (ex.: % do livro, gráficos, histórico detalhado).
- Lembrete adaptativo.
- IA (futuro: só no cadastro, transformando sumário colado em itens).
- iOS (a stack permite, mas não é alvo do MVP).
- Outros idiomas além de pt-BR.
- Backend próprio (.NET ou outro); servidor de push.
- Integração de pagamento (RevenueCat/Play Billing) — prevista só no modelo de dados.
- Cronômetro regressivo, Pomodoro, planejamento semanal detalhado por horário.
- Edição de trilhas offline: no MVP, criar/editar trilhas e itens exige conexão; só a sessão e a conclusão de item funcionam offline.

## Decisões complementares

Propostas da versão 1 deste PRD, confirmadas em 29/11/2026:

1. **Início da semana:** segunda-feira às 4h.
2. **Trilha do dia:** a de maior déficit semanal; empate pela estudada há mais tempo, depois pela criada primeiro.
3. **Trocar a trilha do dia:** sim, por uma opção secundária na tela inicial; o caminho de um toque não muda.
4. **Corte de 90 min:** a sessão registrada termina na última interação.
5. **Trilhas offline:** criar e editar trilhas e itens exige conexão no MVP; offline o app mostra a cópia em cache.
6. **Primeiro acesso:** login obrigatório antes de qualquer uso.
7. **Testes:** `jest-expo`.

## Notas

- Pendência que continua de pé: verificar o nome "Embalo" no INPI, domínio e Play Store antes de publicar.
- Próximo passo: `/prd-to-issues`, quebrando este PRD em issues verticais (cada uma entrega algo usável), começando pelo núcleo offline — sessão e tela inicial — antes de Supabase e sincronização.
