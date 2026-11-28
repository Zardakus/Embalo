# Embalo

App de rotina de estudos focado em aderência: comece com 5 minutos, mantenha a constância semanal.

As decisões de produto estão em [`docs/decisoes-grill-me.md`](docs/decisoes-grill-me.md).

## Rodando localmente

```bash
npm install
npx expo start          # abre o servidor de desenvolvimento
npm run android         # abre no emulador/dispositivo Android
```

Para testar no celular, instale o **Expo Go** no Android e leia o QR code exibido pelo `expo start`.
Quando o projeto passar a usar módulos nativos fora do Expo Go (ex.: notificações com ação), será preciso um *development build* (`npx eas-cli@latest build --profile development`).

## Verificações

```bash
npx expo lint
npm run typecheck
```
