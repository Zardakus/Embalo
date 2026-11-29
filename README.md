# Embalo

App de rotina de estudos focado em aderência: comece com 5 minutos, mantenha a constância semanal.

As decisões de produto estão em [`docs/decisoes-grill-me.md`](docs/decisoes-grill-me.md).

## Rodando localmente

```bash
npm install
npx expo start          # abre o servidor de desenvolvimento
npm run android         # abre no emulador/dispositivo Android
```

Para testar no celular, instale o **Expo Go** no Android e leia o QR code exibido pelo `expo start`. O banco local (`expo-sqlite`) já vem no Expo Go.
Quando o projeto passar a usar módulos nativos fora do Expo Go (notificações com ação, issue #6), será preciso um *development build* (`npx eas-cli@latest build --profile development`).

## Verificações

```bash
npm test                # testes unitários (jest-expo)
npx expo lint
npm run typecheck
```

Se o `npx` falhar com `Cannot find module ...npm-prefix.js` (acontece com o Node instalado pelo nvm4w), rode o lint com `node_modules/.bin/eslint .`, que faz a mesma checagem.

Testes ficam em pastas `__tests__` ao lado do código (ex.: `src/dominio/__tests__/`), nunca dentro de `src/app/`: ali todo arquivo vira rota.
