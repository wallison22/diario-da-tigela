# Diário da Tigela 🐱

App que fiz pra controlar a ração dos gatos aqui de casa (a Pinguinha e o Jacks).
Cada um acordava num horário e acabava dando comida de novo sem saber que alguém já tinha dado, e a Pinguinha tá gorda e precisa emagrecer.

Aí cada morador instala o app e quando serve aperta **SERVI!**. Os outros recebem notificação e veem na hora que os gatos já comeram.

## O que tem

- registro de quando serviu (com horário do cronograma configurável)
- push pros outros moradores + lembrete nos horários
- avatar em pixel art pra cada um, com animação
- se alguém servir duas vezes no mesmo horário ganha chapéu de burro por 24h e a Pinguinha engorda no desenho 😂
- "esqueci de registrar" (confessando o castigo cai pela metade)
- entrar na casa com código de convite

## Stack

- Expo / React Native + TypeScript
- expo-router
- Firebase (login anônimo + Firestore)
- expo-notifications (push pelo serviço do Expo)
- sprites desenhados na mão com react-native-svg

## Rodar

```
npm install
npx expo start
```

As regras do Firestore estão em `firestore.rules`.

APK:

```
npx eas-cli build -p android --profile preview
```
