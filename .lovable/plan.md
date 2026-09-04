# Fase 03A — Matriz de Conversação e Chamada

A demonstração atual vira a **matriz de comportamento** do produto. Nada de segunda
implementação do tradutor: evoluir `TranslationSession.tsx` + `peer.ts` +
`interpreter.ts`, que já são a raiz única usada por demo, QR do turista e atendimento.

## Auditoria do piloto atual (o que existe hoje)

- `src/lib/peer.ts` — dois canais realtime: `talk:<room>` (broadcast de linhas + presença)
  e `lobby:<room>` (presença com flag `calling`). Só existem duas mensagens: `line` e `end`.
- `src/components/TranslationSession.tsx` — estado local `ConnectionState`
  (`idle | requesting-mic | connecting | connected | reconnecting | ended | error`)
  mais `peerOnline`/`peerCalling`. Não há estado **compartilhado** de conversa.
- `src/lib/interpreter.ts` — reconhecimento contínuo Azure; quem fala envia texto
  traduzido, quem ouve sintetiza. Já é turno-contínuo (não recria chamada por frase).

### Onde a chamada se perde hoje

1. Nenhum lado sabe a fase da conversa do outro — só "presente/ausente". Quem fala não
   sabe se o outro já atendeu; quem atende não vê "chamando".
2. `calling` mora só em presença de lobby: se o Realtime cair, o aviso some sem indicação.
3. Não há som, vibração, modal de chamada, recusa nem expiração.
4. Não há sinal de turno (`falando / traduzindo / reproduzindo / sua vez`).
5. Reconexão não é visível: uma queda parece "não aconteceu nada".
6. Timeout é só o do backend, sem aviso prévio e não configurável.
7. A UI da conversa é fixa em português, mesmo quando o usuário escolheu outro idioma.

## O que será construído

### 1. Máquina de estados única (`src/lib/core/conversation/machine.ts`)

Estados: `IDLE → CALLING → RINGING → ACCEPTED → ACTIVE`, com subestados de turno
`USER_SPEAKING | PROCESSING | TRANSLATING | PLAYING | WAITING_OTHER`, e saídas
`REJECTED | CANCELED | ENDED | TIMEOUT | DISCONNECTED`.
Módulo puro (reducer + transições válidas), testável isoladamente, sem React e sem rede.

### 2. Sinalização entre os dois aparelhos (`src/lib/peer.ts`)

Ampliar `PeerMessage` com: `call` (convite), `ring` (recebi o convite), `accept`,
`reject`, `cancel`, `turn` (quem fala e em que fase), `alive` (batida de estado) e o já
existente `line`/`end`. Cada mensagem carrega `state` + `at`, e o canal reenvia o estado
atual a cada join, para que um lado nunca fique em fase diferente do outro sem indicação.
O `lobby` passa a ser apenas o toque antes de a conversa existir; a conversa em si vive no
canal `talk:`, contínuo enquanto ativa.

### 3. Hook de conversa (`src/lib/core/conversation/useConversation.ts`)

Une máquina de estados + peer + interpreter + heartbeat. Expõe:
`state`, `peerState`, `connection` (`online | reconnecting | offline`), `isMyTurn`,
e ações `call`, `accept`, `reject`, `hangup`, `startSpeaking`, `stopSpeaking`.
Reconexão: `supabase.channel` status `CHANNEL_ERROR/TIMED_OUT` → `reconnecting`, com
re-anúncio de estado ao voltar.

### 4. Interface de chamada e conversa

- `IncomingCallOverlay` — modal grande: 📞 CHAMADA RECEBIDA, quem chama, botões
  **ATENDER** / **RECUSAR**, indicador piscando, persistente até atender/recusar/expirar.
- Toque de chamada gerado via WebAudio (sem asset), `navigator.vibrate` quando existir e
  Notification quando já houver permissão. Se o navegador bloquear som/notificação, a UI
  diz o que está indisponível — nunca finge que notificou.
- `ConversationStage` — painel de turno com textos explícitos:
  🟢 Você está falando / ⏳ Traduzindo / 🔊 Reproduzindo / 👉 Aguarde, e o espelho do
  outro lado (🟢 O turista está falando / 👉 Agora é sua vez).
- Botões gigantes: `🎙️ FALAR` (segurar ou tocar para enviar), `➤ ENVIAR`,
  `🔴 ENCERRAR CONVERSA`, com estado `🔴 GRAVANDO — TOQUE PARA ENVIAR`.
- Faixa de conexão: 🟢 Conectado / 🟡 Reconectando… / 🔴 Sem conexão.

### 5. Localização da interface operacional

Novo dicionário `src/lib/core/conversation/strings.ts` com as frases da conversa em
pt-BR, en, es (fallback en), escolhido pelo `sourceLanguage` do próprio aparelho — cada
lado lê a interface no idioma que escolheu.

### 6. Timeout inteligente e configurável

Chaves novas em `admin_settings` (mesma autoridade da Fase 02D, sem tabela nova):
`INACTIVITY_TIMEOUT_SECONDS` (padrão 180), `WARNING_BEFORE_TIMEOUT_SECONDS` (padrão 30),
`RING_TIMEOUT_SECONDS` (padrão 45). Lidas por server function e entregues à sessão.
Fluxo: `ACTIVE` sem interação → aviso "Conversa inativa. Continuar?" nos dois lados →
sem resposta → `TIMEOUT` → encerramento com mensagem clara.

### 7. Subordinação à autorização já consolidada

Nada muda no gate: token Azure continua passando por `assertTranslationAccess` /
`assertDemoTranslationAccess`, ownership por `assertSessionOwnership`, flags
`TRANSLATION_ENABLED` (soberana) e `DEMO_ENABLED`. A máquina de estados é camada de
apresentação/sinalização; ela nunca libera recurso por conta própria.

## Onde isso aparece

`TranslationSession.tsx` passa a consumir o hook e renderizar os novos componentes, então
demo (`/demo/$code`), QR do turista (`/q/$code`, `/t/$slug`) e atendimento herdam o mesmo
comportamento automaticamente — uma raiz só.

## Testes

`tests/core/conversation-machine.test.ts`: transições válidas/inválidas, recusa,
cancelamento, expiração de toque, timeout com aviso, desconexão, convergência quando os
dois lados anunciam estados diferentes. Mais verificação real com dois dispositivos
(Playwright) na demonstração.

## Fora do escopo

Dispatcher/múltiplos atendentes, push server-side (Web Push), pagamentos, Efí/Stripe,
novas telas de painel.
