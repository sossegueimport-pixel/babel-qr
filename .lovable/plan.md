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

Dois planos, deliberadamente separados:

- **Estados persistentes da sessão** (gravados no servidor): `IDLE → CALLING →
  ACKNOWLEDGED → RINGING → ACCEPTED → ACTIVE`, com saídas `REJECTED | CANCELED | ENDED |
  TIMEOUT | DISCONNECTED`.
- **Estados transitórios de mídia/turno** (só realtime, nunca persistidos):
  `USER_SPEAKING | PROCESSING | TRANSLATING | PLAYING | WAITING_OTHER`, mais os estados
  de microfone `PERMISSION_REQUIRED | MIC_DENIED | MIC_UNAVAILABLE | MIC_IN_USE`.

Assim cada frase reconhecida não vira escrita no banco. Módulo puro (reducer + tabela de
transições válidas), sem React e sem rede — a mesma tabela é reutilizada pelo servidor.

### 2. Estado autoritativo + convergência (não confiar só no broadcast)

Realtime é **meio de propagação**, nunca prova de que o outro lado recebeu.

- Todo evento crítico (`call`, `ack`, `accept`, `reject`, `cancel`, `end`, `timeout`)
  carrega `sessionId`, `eventId` (uuid), `sequence` (contador monotônico por sessão) e
  `at`. O receptor deduplica por `eventId` e descarta `sequence` menor que o já aplicado.
  Cada turno da timeline também tem `turnId` próprio, para não duplicar após reconexão.
- Persistência autoritativa em `translation_sessions` (novas colunas
  `conversation_state`, `state_sequence`, `state_updated_at`, `last_activity_at`,
  `end_reason`) mais server functions `signalConversation` e `getConversationState`,
  ambas sob `assertSessionOwnership` / `assertDemoSessionOwnership`.
- **O servidor não aceita estado arbitrário do cliente.** `signalConversation` recebe uma
  *ação* (`call | ack | accept | reject | cancel | end | timeout`), não um estado, e só
  persiste se a transição for válida a partir do estado atual gravado **e** se o papel de
  quem envia permitir aquela ação (só quem recebe pode `accept`/`reject`; só quem chamou
  pode `cancel`). `CALLING → ENDED` ou `RINGING → ACTIVE` sem aceite são rejeitados com
  `CONVERSATION_TRANSITION_DENIED` e auditados.
- A UI faz transição **otimista** imediata; ao reconectar, o cliente relê o estado
  autoritativo e converge (o servidor vence **nos estados persistentes**; os transitórios
  simplesmente reiniciam em `WAITING_OTHER`). Enquanto não convergiu, a tela diz
  🔄 Reconectando… sua conversa está sendo recuperada — e, se falhar de novo,
  ⚠️ Conexão perdida. Tentando reconectar… Nunca um estado falsamente confiante: sem
  convergência confirmada, a conversa não é declarada ativa.
- O cenário "turista ACCEPTED / comerciante RINGING" resolve-se na releitura: o lado
  atrasado recebe o `sequence` maior e salta para `ACTIVE`.


### 3. ACK explícito da chamada — confirmação **técnica**, não aceite

`ACK` significa apenas: *o outro dispositivo recebeu e processou o evento de chamada*.
Não significa que o comerciante aceitou. Sequência canônica:
`CALL → ACK → RINGING → ACCEPT → ACTIVE`.

Quem chama vê: 📞 Chamando o comerciante… → 🟡 O comerciante foi avisado. Aguardando
atendimento… → 🟢 Conversa iniciada. Sem `ack` dentro de `ACK_TIMEOUT_SECONDS`:
⚠️ Não conseguimos avisar o outro aparelho. Tentando novamente…
Quem recebe vê 📞 O turista está chamando você — vindo do evento, não de presence.

### 4. Sinalização entre os dois aparelhos (`src/lib/peer.ts`)

`PeerMessage` ampliado com `call`, `ack`, `accept`, `reject`, `cancel`, `turn`, `mic`,
`activity`, `state` (snapshot completo) além de `line`/`end`. Todo envio inclui o
envelope de identificação/ordenação do item 2, e um `state` completo é reemitido a cada
join e a cada reconexão. `reject` e `cancel` são semanticamente distintos: **recusar** é
de quem recebe ("não quero atender"); **cancelar** é de quem chamou ("não quero mais
esperar"). O servidor valida quem pode enviar cada um.

### 5. Hook de conversa (`src/lib/core/conversation/useConversation.ts`)

Une máquina + peer + servidor autoritativo + interpreter + heartbeat. Expõe `state`,
`peerState`, `connection` (`online | reconnecting | offline`), `mic`, `isMyTurn`,
`participants`, `timeline`, `lastActivityAt`, `endReason`, e ações `call`, `accept`,
`reject`, `cancel`, `hangup`, `startSpeaking`, `stopSpeaking`, `keepAlive`.

### 6. Interface de chamada e conversa

- `IncomingCallOverlay` — modal grande: 📞 CHAMADA RECEBIDA, quem chama, **ATENDER** /
  **RECUSAR**, indicador piscando, persistente até atender/recusar/expirar. Toque via
  WebAudio, `navigator.vibrate` e Notification quando permitido; se o navegador bloquear,
  a UI declara o que está indisponível em vez de fingir que notificou.
- `ParticipantsBar` — faixa permanente de identidade: 🏪 Você está falando com:
  Restaurante / Mesa 12 · 👤 Você está atendendo: Turista — Mesa 12 · 👨‍💼 João está
  atendendo você. **Esses dados vêm exclusivamente do servidor** (sessão → QR → ponto →
  atendente autorizado), nunca de texto livre enviado pelo cliente — ninguém pode se
  anunciar como o que não é.
- `TurnPanel` — "SUA VEZ" como bloco dominante da tela (card grande, cor de destaque,
  não um texto pequeno), com o botão 🎙️ FALAR dentro dele; do outro lado, ⏳ Aguarde.
  O turista está falando.
- Botão de voz com **um** paradigma: toque para iniciar → 🔴 GRAVANDO — toque para
  terminar → ⏳ TRADUZINDO… → 🔊 REPRODUZINDO… → 👉 AGUARDE A OUTRA PESSOA. Nada de
  pressionar-e-segurar. `➤ ENVIAR` fica reservado a um futuro modo texto.
- `ConversationTimeline` — linha visual da conversa: original + tradução por turno, com
  `turnId` próprio e estado, autor (👤 Turista / 🏪 Comerciante) e a linha viva do estado
  atual. Sem duplicação após reconexão.
- Microfone: cada falha vira tela explícita (🎙️ Permissão do microfone necessária,
  ⚠️ Microfone em uso por outro aplicativo…) com instrução simples e botão de repetir.
- Faixa de conexão: 🟢 Conectado / 🟡 Reconectando… / 🔴 Conexão perdida.
- Indicação discreta de "Última atividade há 25 s" quando o silêncio se prolonga.

### 7. Encerramento bilateral com causa explícita

`end_reason` persistido: `ended_by_user | ended_by_peer | rejected | canceled | timeout |
disconnected`. Cada lado lê a causa e a frase muda de acordo: ✅ Conversa encerrada pelo
comerciante · ✅ Conversa encerrada pelo turista · ❌ O comerciante recusou a chamada ·
🚫 O turista cancelou a chamada · ⏱️ A conversa foi encerrada por inatividade ·
🔴 A conexão foi perdida. Tentaremos reconectar. Nunca um genérico "Conversa encerrada".

### 8. Idioma da interface separado do idioma da fala

Três conceitos distintos desde já: `interfaceLanguage` (escolhido pelo usuário, fallback
para o idioma do dispositivo), `sourceLanguage` (o que eu falo) e `targetLanguage` (o que
o outro fala). `src/lib/core/conversation/strings.ts` traduz a UI operacional por
`interfaceLanguage` em pt-BR, en e es (fallback en): 🎙️ FALAR / SPEAK / HABLAR,
🔴 ENCERRAR CONVERSA / END CONVERSATION / FINALIZAR CONVERSACIÓN etc.

### 9. Timeout por atividade humana real

Chaves em `admin_settings` (mesma autoridade da Fase 02D): `INACTIVITY_TIMEOUT_SECONDS`
(180), `WARNING_BEFORE_TIMEOUT_SECONDS` (30), `RING_TIMEOUT_SECONDS` (45),
`ACK_TIMEOUT_SECONDS` (8). O relógio é renovado por **atividade humana** (falar,
traduzir, reproduzir, atender, tocar em continuar) — heartbeat técnico nunca renova, para
que um celular esquecido aberto não simule conversa viva. Fluxo: aviso "Conversa inativa.
Continuar?" nos dois lados → sem resposta → `TIMEOUT` → ⏱️ Encerrada por inatividade.


### 10. Princípios obrigatórios de UX (critério de aceite)

A qualquer instante os dois lados devem enxergar: com quem falam, se a chamada foi
enviada, se o outro recebeu, se atendeu, quem está falando, quem deve falar, se está
processando/traduzindo/reproduzindo, se a conexão está normal/reconectando/perdida, e se
a conversa terminou e por quê. Tabela de estados obrigatória (📞 Chamando… · 🔔 Chamada
recebida · ⏳ Aguardando atendimento · 🟢 Conversa iniciada · 👂 Aguarde · 🎙️ Sua vez de
falar · 🔴 Gravando · ⏳ Traduzindo · 🔊 Reproduzindo · 🟡 Reconectando · 🔴 Conexão
perdida · 🔴 Encerrando · ✅ Conversa encerrada · ⏱️ Encerrada por inatividade).
**Nenhuma mudança de estado importante pode ocorrer silenciosamente.**
Regra de aceite final: a qualquer instante, os dois lados respondem visualmente às
quatro perguntas — 1. **Com quem estou falando?** · 2. **Qual é o estado da chamada?** ·
3. **De quem é a vez de falar?** · 4. **O sistema está conectado e fazendo o quê?** Se
qualquer resposta depender de interpretação do usuário, a jornada não está pronta.

### 11. Subordinação à autorização já consolidada

Nada muda no gate: token Azure continua passando por `assertTranslationAccess` /
`assertDemoTranslationAccess`, ownership por `assertSessionOwnership`, flags
`TRANSLATION_ENABLED` (soberana) e `DEMO_ENABLED`. A máquina de estados é camada de
apresentação/sinalização; ela nunca libera recurso por conta própria.

## Onde isso aparece

`TranslationSession.tsx` passa a consumir o hook e renderizar os novos componentes, então
demo (`/demo/$code`), QR do turista (`/q/$code`, `/t/$slug`) e atendimento herdam o mesmo
comportamento automaticamente — uma raiz só. Nenhum `DemoTranslator` /
`MerchantTranslator` paralelo: uma matriz, duas perspectivas.

## Testes e critério de conclusão

`tests/core/conversation-machine.test.ts`: transições válidas/inválidas, ACK ausente,
recusa vs cancelamento, expiração de toque, timeout com aviso, desconexão, dedupe por
`eventId`/`turnId`, descarte de `sequence` antiga, convergência após reconexão e cada
estado de microfone. Testes server-side de `signalConversation`: transição proibida
(`CALLING → ENDED`, `RINGING → ACTIVE` sem aceite) e ação fora do papel (quem chamou
tentando `accept`) → negadas.

**A Fase 03A NÃO estará concluída só porque os testes unitários passaram.** O aceite
exige validação com dois navegadores reais simultâneos percorrendo a jornada completa:
chamar → receber → ACK → atender → falar → traduzir → reproduzir → trocar turno →
reconectar → continuar → encerrar → e um ciclo de timeout — comprovando que nenhum dos
dois lados fica sem saber o que está acontecendo.



## Travas de execução (obrigatórias)

1. **ACTIVE não é promessa de áudio.** `ACTIVE` significa conversa aceita. Microfone,
   Azure, tradução e reprodução continuam transitórios; se o Azure falhar, a tela mostra
   🟢 Conversa ativa + 🔴 Tradução temporariamente indisponível — nunca "encerrada".
2. **"SUA VEZ" é inequívoco** — critério de aceite, não sugestão visual: 🎙️ SUA VEZ DE
   FALAR — Toque para falar / 👂 AGUARDE — O atendente está falando.
3. **Um botão, uma ação por estado**: 🎙️ FALAR → ⏹️ PARAR → ⏳ TRADUZINDO → 🔊
   REPRODUZINDO → 👉 AGUARDE. Nunca cinco botões para o mesmo fluxo.
4. **Encerramento nunca ambíguo**: o texto sempre diz quem encerrou ou por quê.
5. **Reconnect recupera a conversa**, não só a conexão: estado, sequência, participante,
   turno e timeline sem duplicação; 🟢 Conectado só aparece quando o contexto foi
   recuperado.
6. **Dispatcher continua fora** até a 03A passar no teste de aceitação bilateral.

## Fora do escopo

Dispatcher/múltiplos atendentes, push server-side (Web Push), pagamentos, Efí/Stripe,
novas telas de painel.
