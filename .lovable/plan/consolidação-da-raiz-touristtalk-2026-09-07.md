# Consolidação da raiz TouristTalk

## A. Auditoria (concluída — nenhum arquivo alterado)

Mapa responsabilidade → dono canônico → duplicidade encontrada:

| Responsabilidade | Canônico | Duplicidade / lacuna |
| --- | --- | --- |
| Vínculo usuário↔comércio | `core/entitlement.server.ts::resolveMerchantContext` | `access.functions.ts::getMyAccess` refaz a mesma consulta (segunda raiz) |
| Modo Turista/Comerciante | `core/account/mode.ts` + `mode.server.ts` + `account.functions.ts` | OK — não faz logout nem apaga sessão |
| Destino pós-login | ambíguo | duas decisões: `AuthenticatedShell` (getMyWorkspace) e `/inicio` (getMyAccess); `/painel` tem uma terceira |
| Painel autenticado | `/app` (visão geral) + `/painel` (comércio) + `/admin` | `/painel` e `/admin` recriam cabeçalho próprio, fora do shell; `/app` não mostra consumo/sessões |
| Sair da conta | nenhum | só existe dentro de `/painel` |
| Máquina de conversa | `core/conversation/machine.ts` | não existe SEARCHING / DESTINATION_FOUND; CALLING pressupõe destinatário já resolvido |
| Estado autoritativo | `core/conversation/state.server.ts` (`conversation_rooms`) | `eventId` não é deduplicado no servidor |
| Realtime | `peer.ts` (`talk:` + `lobby:`) | duas implementações de presença quase idênticas |
| Disponibilidade | `attendant.functions.ts` (`attendant_profiles.status`) + `dispatch.server.ts` | desconectada da presença realtime e da máquina de conversa |
| Uso / carteira | `core/usage.ts`, `core/credits/*` | **`consumeSeconds` nunca é chamado — nenhum minuto é debitado hoje**; sessão nasce em CALLING, não em ACTIVE |
| Feature flags | `admin_settings.feature_flags` via `core/flags*` | OK, fonte única |

Nada de novo será criado onde já existe dono; as duplicidades acima serão eliminadas por absorção no canônico.

## B. Execução em 5 etapas

### Etapa 1 — Identidade, navegação e painel único
- `getMyAccess` passa a delegar a `resolveMerchantContext` (deixa de ter consulta própria); `getMyWorkspace` continua a única leitura de workspace.
- `/inicio` deixa de decidir destino: passa a redirecionar para o painel canônico único `/app`, calculado por `getMyWorkspace`. `/painel` e `/admin` permanecem como seções, sempre dentro do `AuthenticatedShell` (cabeçalho único, troca de modo, sair da conta).
- "Voltar ao início" passa a resolver o destino pelo contexto: autenticado → painel autenticado; anônimo/QR/demo → início público correspondente. Sem `window.location`, sem tocar em sessão.
- `/app` ganha os blocos exigidos: minutos disponíveis, minutos usados, sessões recentes, sessões ativas, modo atual, estabelecimentos, pontos, equipe, pacotes.

### Etapa 2 — Presença ≠ disponibilidade ≠ chamada
- `peer.ts`: uma única implementação de presença, com dois campos por participante (`connection: ONLINE|RECONNECTING|OFFLINE`, `availability: AVAILABLE|BUSY|AWAY`). `connectLobby` deixa de duplicar o tracking e passa a reutilizar essa base.
- Abrir QR = presença no ponto, nunca chamada. Estado inicial explícito "Você está conectado".
- `availability` do atendente continua vindo de `attendant_profiles.status` (fonte única), agora refletida na presença do ponto.

### Etapa 3 — SEARCHING / DESTINATION_FOUND na máquina existente
- `machine.ts` (mesma máquina, sem segunda): `IDLE → SEARCHING → DESTINATION_FOUND → RINGING → ACKNOWLEDGED → ACCEPTED → ACTIVE → saídas`. `CALLING` é substituído por `SEARCHING` quando ainda não há destinatário.
- Regra: `DESTINATION_FOUND` é estado transitório **server-authoritative**, persistido pelo servidor junto com `callee_identity`. O cliente nunca declara esse estado. `RINGING` só é emitido depois da persistência e validação do destinatário. `ACKNOWLEDGED` é confirmação técnica de recebimento (nunca aceite humano). `ACCEPTED` exige ação explícita e autorizada do destinatário.
- Sem destinatário eleito o estado correto é `SEARCHING` — nunca `CALLING`/`RINGING`. O caso "A chama antes de B entrar" é tratado como violação de modelo, não como texto de tela.
- `state.server.ts` grava destinatário eleito (`callee_identity`) e passa a deduplicar `event_id` (idempotência no servidor).
- A eleição do destinatário reutiliza `dispatch.server.ts` (`rankAttendants`) — sem novo dispatcher: com um único candidato o comportamento é o atual; com vários, já evolui.
- Bilateral: caller/callee são papéis dinâmicos; o mesmo caminho serve turista→comerciante e comerciante→turista.
- Textos humanos em pt-BR/en/es em `conversation/strings.ts` (procurando, aguardando atendente, atendente encontrado, chamando, recebida, aceita, iniciado, sua vez, aguarde, reconectando, encerrado, inatividade).

### Etapa 4 — Sessão, minuto, consumo e concorrência
- `translation_sessions`: a conversa **pode existir antes de ACTIVE**; a sessão registra a existência da interação. O período faturável começa exclusivamente em `billable_started_at`, gravado na entrada em ACTIVE. Existência de sessão nunca é sinônimo de consumo.
- Medidor único: ACTIVE → `core/usage.ts` → `credits.server.ts::consumeSeconds` (carteira única, débito só no servidor, idempotente por sessão). Nenhum débito por tentativa, QR aberto, recusa ou cancelamento.
- Reconexão/remontagem reaproveita a mesma sessão e o mesmo relógio — nunca abre nova cobrança.
- Concorrência (sessões simultâneas) validada no backend, separada de saldo de minutos. Saldo insuficiente **bloqueia a transição para ACTIVE** no backend: a transição é rejeitada antes de iniciar o período faturável. Essa rejeição **não altera Presence, Availability nem a conexão ao Point**. O usuário permanece conectado ao ponto e a chamada pode ser encerrada com motivo apropriado — 0 minutos consumidos.
- Fluxo inequívoco: QR → Presence → SEARCHING → destinatário → RINGING → ACCEPTED → verificar autorização/crédito/concorrência → ACTIVE → Usage → CreditWallet. Em caso de saldo insuficiente: SEARCHING/RINGING → bloqueio de ACTIVE → encerramento com motivo apropriado → 0 minutos consumidos.
- Admin: pacotes pré-pagos configuráveis (nome, minutos, preço, preço/minuto, ativo, destaque, ordem) e custo/preço/margem por minuto configuráveis — sem valores fixos no código.

### Etapa 5 — Validação
- Nível 1: `bunx tsgo --noEmit` + `bun test` (novos testes: SEARCHING sem destinatário, eleição, bilateralidade, ownership/IDOR, consumo zero antes de ACTIVE, débito só do tempo ACTIVE, reconexão sem nova sessão, troca de modo sem logout).
- Nível 2: exercício servidor do ciclo completo com evidência por etapa.
- Nível 3: Playwright com dois contextos reais — A→B, B→A, SEARCHING antes de B entrar, B ocupado, B offline, ACK, aceitar, ACTIVE, encerrar, reconectar, perder foco, login persistente, troca de modo, consumo.
- Relatório final com PASS/FAIL por item, arquivos alterados, migrações e checagens de segurança.

## C. Fora de escopo (preparado, não implementado)
Pagamento real Efí/Stripe em produção, Web Push server-side, dispatcher multi-atendente completo, modo offline real, nova engine de tradução, app nativo, nova autenticação.

## D. Migrações previstas
- `conversation_rooms`: `callee_identity`, `event_id` processado (idempotência), índices.
- `translation_sessions`: `billable_started_at`, `billable_seconds`.
- `credit_packages` só se ainda não existir tabela equivalente de pacotes (a checar antes; se existir, reutilizar).
- Nenhuma tabela nova de flags, carteira, sessão ou uso.

## E. Modelo de domínio canônico — regra obrigatória

Cadeia conceitual única a preservar:

```text
User → Establishment → Point → Presence → Availability → Conversation → Session → Usage → CreditWallet
```

Dono de cada conceito:
- **User** — identidade e autenticação.
- **Establishment** — comércio/organização à qual o usuário tem vínculo.
- **Point** — local lógico identificado pelo QR Code.
- **Presence** — conexão atual do dispositivo com o ponto/realtime.
- **Availability** — capacidade operacional de receber atendimento.
- **Conversation** — máquina de estados da interação entre participantes.
- **Session** — instância persistente daquela conversa/atendimento.
- **Usage** — medição efetiva do tempo em ACTIVE.
- **CreditWallet** — saldo pré-pago de minutos.

É proibido representar dois ou mais desses conceitos pela mesma entidade, tabela, estado ou mecanismo por conveniência, salvo quando a implementação existente já o faz de forma comprovadamente segura e a responsabilidade permanece semanticamente separada.

Regras obrigatórias:
- QR identifica Point, não usuário, dispositivo ou chamada.
- Presence ≠ Availability. Availability ≠ Conversation. Conversation ≠ Usage. Session ≠ cobrança.
- CreditWallet não controla presença nem descoberta de atendente.
- Abrir QR e conectar ao ponto gera Presence — não chamada e não consumo.
- SEARCHING = existe solicitação de atendimento, ainda sem destinatário eleito.
- DESTINATION_FOUND só ocorre depois que o servidor determina e persiste o destinatário.
- RINGING só ocorre depois de DESTINATION_FOUND.
- ACCEPTED só por ação humana autorizada do destinatário.
- ACTIVE só após aceitação e todas as validações de autorização, disponibilidade e crédito. Saldo insuficiente rejeita a transição para ACTIVE no backend, sem alterar Presence, Availability ou conexão ao Point.
- O relógio faturável começa exclusivamente em ACTIVE.
- Reconexão, refresh, mudança de foco, remontagem ou reentrada não criam nova Session nem novo Usage.
- Nenhuma funcionalidade nova pode criar uma segunda fonte de verdade para qualquer item dessa cadeia.
- `translation_sessions` não controla presença; `peer.ts` não é dono da disponibilidade; saldo não determina conexão ao ponto.
