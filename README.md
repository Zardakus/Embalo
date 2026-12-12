# Embalo

App de rotina de estudos focado em aderência: comece com 5 minutos, mantenha a constância semanal.

As decisões de produto estão em [`docs/decisoes-grill-me.md`](docs/decisoes-grill-me.md).

## Rodando localmente

```bash
npm install
npx expo start          # abre o servidor de desenvolvimento
npm run android         # abre no emulador/dispositivo Android
```

### Development build (Android)

O app usa notificações com botões ("Ainda estudando?"), que o Expo Go não suporta. Para testar no celular, use um *development build*, gerado na nuvem pelo EAS (perfil `development` do `eas.json`, que gera um APK):

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile development
```

Instale o APK pelo link ou QR code que o build mostra no fim. Depois, rode `npx expo start` e abra o projeto pelo app **Embalo** instalado (não pelo Expo Go). Só é preciso gerar outro build quando mudar uma dependência nativa ou o `app.json`; mudanças no código chegam pelo servidor de desenvolvimento.

O development build é um app separado do Expo Go, com banco próprio: as trilhas criadas no Expo Go não aparecem nele.

### Testar o corte sem esperar 90 minutos

Em desenvolvimento, `EXPO_PUBLIC_CORTE_MINUTOS` encurta o prazo sem interação. Crie (ou edite) o `.env.local`, que não vai para o git:

```bash
EXPO_PUBLIC_CORTE_MINUTOS=2
```

Reinicie o `expo start` para valer. Remova a linha ao terminar; em builds de produção o prazo é sempre 90 minutos.

## Verificações

```bash
npm test                # testes unitários (jest-expo)
npx expo lint
npm run typecheck
```

Se o `npx` falhar com `Cannot find module ...npm-prefix.js` (acontece com o Node instalado pelo nvm4w), rode o lint com `node_modules/.bin/eslint .`, que faz a mesma checagem.

Testes ficam em pastas `__tests__` ao lado do código (ex.: `src/dominio/__tests__/`), nunca dentro de `src/app/`: ali todo arquivo vira rota.
