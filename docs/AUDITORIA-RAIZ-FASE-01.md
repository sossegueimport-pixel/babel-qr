# INSTRUÇÃO 01 — Auditoria e mapeamento da raiz atual do TouristTalk

Data: 2026-09-01. Escopo: diagnóstico. Nenhum código foi alterado nesta fase.

---

## A. Arquitetura atual

Stack única: **TanStack Start v1 (React 19 + Vite 7)** sobre Cloudflare Workers, com Lovable Cloud (Supabase) como banco/auth. Não há Next.js, não há Edge Functions Supabase (`supabase/functions` = vazio), não há `src/pages` nem segunda raiz de framework.

| Camada | Local | Situação |
|---|---|---|
| Rotas públicas (site + turista) | `src/routes/*.tsx` (index, pricing, nichos, `q.$code`, `t.$slug`, `demo.*`, `convite.*`) | raiz única |
| Rotas autenticadas | `src/routes/_authenticated/{route,admin,painel,atendimento,inicio}.tsx` | gate gerenciado (`ssr:false`) |
| Rotas autenticadas legadas | `src/routes/_authenticated.app.tsx` + `_authenticated.app.index.tsx` (`/app`) | **paralelo ao `/inicio`** |
| HTTP externo | `src/routes/api/public/webhooks/{efi,efi.$,stripe}.ts` | ok |
| RPC | 13 arquivos `src/lib/*.functions.ts` (~68 server fns) | ok |
| CORE | `src/lib/core/*` (rbac, capabilities, entitlement, credits, orders, account/mode, communication, offline, qr, usage, audit, rate-limit, resilience, errors) | raiz correta |
| Billing | `src/lib/billing/*` (billing.server, webhooks.server, provider-resolver, providers/efi|stripe) | raiz correta |
| Legado fora do CORE | `sessions.server.ts`, `demo.server.ts`, `dispatch.server.ts`, `interpreter.ts`, `peer.ts` | **fora da raiz CORE** |
| PWA | `public/sw.js`, `manifest.webmanifest`, `components/pwa/InstallPwa.tsx` | ok |
| Hooks | apenas `use-mobile` | não há camada de hooks de domínio |

**Raiz arquitetural vigente:** `src/lib/core/*` + `src/lib/*.functions.ts` (fronteira HTTP) + RLS no Supabase. É a raiz que deve permanecer.

---

## B. Autenticação e sessão

- **Cadastro/login:** `src/routes/auth.tsx` — `supabase.auth.signUp` / `signInWithPassword` + Google via broker `lovable.auth.signInWithOAuth` (`redirect_uri = window.location.origin`). Mecanismo único de autenticação. ✅
- **Armazenamento:** `localStorage` (client Supabase gerado + `previewAuthStorage`). Refresh automático pelo SDK.
- **Recuperação server-side:** `attachSupabaseAuth` (registrado em `src/start.ts`) anexa o bearer a cada server fn; `requireSupabaseAuth` revalida com `getUser()`.
- **Rotas protegidas:** tudo sob `_authenticated/` + `/app`. Gate único em `_authenticated/route.tsx` (`ssr:false`, redirect `/auth`).
- **Rotas anônimas:** site institucional, `/q/$code`, `/t/$slug`, `/demo`, `/demo/$code`, `/convite/$token`, webhooks.
- **Navegação / F5 / reabrir app:** sessão persiste em `localStorage`; o gate roda só no cliente. Não há segundo mecanismo de sessão.
- **Fluxo LOGIN → DASHBOARD → TURISTA → COMERCIANTE → TURISTA:** a troca de modo é `switchAccountMode` → grava `account_preferences.current_mode` → `invalidateQueries(["my-workspace"])`. **Não** faz logout, **não** recria sessão, **não** troca usuário, **não** cria sessão paralela. ✅
  - Problema observado: `AuthenticatedShell` tem `useEffect` que redireciona `/app` → `/admin` quando o usuário é admin, e há dois destinos de dashboard (`/app` e `/inicio`). Isso produz perda de contexto/redirecionamento inesperado ao alternar modo. 🟠
  - `auth.tsx` redireciona para `/inicio`; `AuthenticatedShell` aponta para `/app` — **dois dashboards concorrentes**. 🟠
- Não existe listener `onAuthStateChange` no `__root.tsx` → após sign-out em outra aba ou refresh de token, cache e router não são invalidados. 🟡

---

## C. Roles e modos

**ROLE (quem é):**
- Plataforma: `user_roles.role = 'admin'` (+ `is_platform_admin()` no banco). Em `core/rbac.ts` o tipo é `platform_owner | platform_admin` — **nomes divergentes do banco**. 🟠
- Organização: `merchant_members.role ∈ owner|admin|manager|attendant`, mais `merchants.owner_user_id` (owner implícito).
- Atendente: `attendant_profiles`.
- Turista/visitante: **não é role** — é anônimo ou conta sem vínculo.

**MODE (o que estou fazendo agora):** `core/account/mode.ts` — `tourist | merchant`, persistido em `account_preferences.current_mode`.

Diagnóstico: a separação ROLE × MODE **existe e está correta conceitualmente**. Porém há uma terceira leitura de papéis duplicada: `access.functions.ts::getMyAccess` calcula `admin/merchant/attendant` por conta própria, enquanto `core/entitlement.server.ts::resolveMerchantContext` faz a mesma resolução com regra diferente (`getMyAccess` usa `merchant_members.maybeSingle()` sem escopo de merchant, e não usa `has_merchant_role`). **Duas fontes de verdade de papel.** 🔴

---

## D. Entitlement / Capabilities

Decisão "este usuário pode usar este recurso?" hoje ocorre em **quatro lugares distintos**:

1. `core/capabilities.ts::decideCapability` + `core/entitlement.server.ts::assertCapability` — RBAC + entitlement pago. Usado por QR, team, offline, merchants.
2. `core/entitlements.ts::canStartSession` — entitlement + cotas (mensal/diária/concorrência). **Módulo puro, sem nenhum chamador em produção** (só testes).
3. `sessions.server.ts::planLimitsFor` + `assertWithinPlan` — reimplementa cotas lendo `merchant_subscriptions` + `plans` + `usage_daily`. **É este que roda de verdade** ao abrir sessão.
4. `core/credits/credits.server.ts` (`credit_grants`/`credit_usage`) — carteira de minutos, **não consultada** por `createSession`.

➡️ **DUPLICIDADE DE AUTORIZAÇÃO 🔴**: três modelos de direito coexistem (assinatura/plano, entitlement pago, carteira de créditos) e o caminho realmente executado (item 3) ignora os outros dois. Comprar um pacote Pix credita `credit_grants` mas **não altera** o que `assertWithinPlan` permite.

---

## E. Demo

- Ativação: `/demo` público → `createDemoRoom` (**server fn sem autenticação**) → sala em `demo_rooms` com `code`, `host_token`, `guest_token`, expiração 30 min.
- Quem pode: qualquer visitante anônimo.
- Minutos: `admin_settings.key='demo_limits'` (`demo_max_session_minutes` = 3, `max_sessions_per_device` = 2, `per_ip` = 4, `minutes_per_day` = 15, `concurrent` = 4). Configurável só pelo admin. ✅
- Consumo: `assertDemoAllowed` no servidor + `sessions_used` incrementado; heartbeat corta em `min(MAX_SESSION_MINUTES, demo.maxSessionMinutes)`.
- Limite por IP/dispositivo: **mesmo mecanismo** — `hashClient(ip)`; não há device id real. Limite "por dispositivo" é, na prática, por IP. 🟠
- Frontend consegue liberar sozinho? **Não** — a sala e o papel vêm do token no servidor. ✅
- **Pode gerar consumo Azure sem autorização administrativa? SIM, dentro do orçamento configurado**, e o flag `demo_enabled` é a única trava. Não há kill switch global de tradução. 🔴

---

## F. Tradução / Azure

- Pontos que chamam Azure: **um único provider server-only** — `core/communication/azure.server.ts` (STS `issueToken`), atrás de `CommunicationService` (circuit breaker) e exposto por `azure.functions.ts` (`getAzureToken`, `getAzureHealth`). `admin.tsx`/`admin.functions.ts` só leem health. ✅ Nenhuma chave no navegador.
- SDK no browser: `microsoft-cognitiveservices-speech-sdk` via `src/lib/interpreter.ts` + `TranslationSession.tsx`, usando **token temporário (540 s)**. Correto.
- Contabilização: `closeSession` grava `usage_daily`, `usage_events` e `usage_ledger` (`estimated_cost_cents`).
- Como o sistema sabe que há direito: **só na criação da sessão** (`assertWithinPlan` ou demo). 
- 🔴 **`getAzureToken` não tem autenticação nem vínculo de dono**: basta um `sessionId` de sessão `active` para emitir token Azure. Não valida entitlement, não valida se o solicitante é o dono da sessão, não tem rate limit. Um id vazado = tokens Azure ilimitados durante a sessão.
- 🔴 **Não existe trava global `TRANSLATION_ENABLED`.** Desligar tradução hoje exige remover a variável de ambiente.

---

## G. QR Code

- Criação/edição/regeneração/desativação: `qrcodes.functions.ts` (6 fns), todas com `requireSupabaseAuth` + `CAN_CREATE_QR` + audit em `audit_logs`. ✅
- Geração do código: `core/qr.ts`; URL pública `${origin}/q/${public_code}`.
- Leitura do turista: `/q/$code` → `support.functions.ts::requestSupport` (público, valida `merchant_qrcodes.active` e `merchants.active`, rate limit por `client_hash`).
- Conteúdo do QR: **apenas `public_code` opaco** — sem UUID interno, sem user id, sem dados do estabelecimento. ✅
- QR de demo: `/demo/$code` com `code` + token na URL — token de sala fica exposto no link (aceitável para demo, mas é um segundo formato de QR). 🟡

---

## H. Atendimento / Staff

Já existe estrutura completa: `merchants`, `locations` (ponto/mesa), `merchant_members`, `attendant_profiles` (status `ONLINE_AVAILABLE`, `location_ids`), `member_invites` (+ `/convite/$token`, `InviteShare`, `TeamPanel`), `support_requests`, fila e oferta em `dispatch.server.ts` (`offerToNextAttendant`, `queuePosition`, `reapSupportRequests`, timeouts em `admin_settings.dispatch_timeouts`), tela `/atendimento`.

- Realtime: **não existe**. Tudo é polling (`refetchInterval` 4 s em `/atendimento`, `setInterval` em `/q/$code`). Não há canais Supabase Realtime nem WebSocket próprio. `peer.ts` e `core/communication/local/*` são WebRTC/offline, outro assunto.
- Push/notificações: **não existem** (o `sw.js` não trata push).

➡️ Qualquer "novo atendimento" deve estender `support_requests` + `dispatch.server.ts`, nunca criar fila nova.

---

## I. Pagamentos / Efí / Stripe

- Resolução automática: `billing/provider-resolver.ts` + `countries.ts` → BR = Efí Pix, exterior = Stripe. ✅
- Efí: `providers/efi.server.ts` já usa **API Pix** (`/oauth/token`, `PUT /v2/cob/{txid}`, `GET /v2/loc/{id}/qrcode`) via proxy mTLS (`EFI_PIX_PROXY_URL`). `isConfigured` exige o proxy — **sem a variável, Pix fica inativo em produção**. 🔴 (bloqueio conhecido: Workers não faz mTLS)
- `certificatePem` existe em `provider_credentials` mas nunca é enviado ao proxy. 🟠
- Stripe: `providers/stripe.server.ts` (checkout + webhook).
- Webhooks: `/api/public/webhooks/{stripe,efi}` → `webhooks.server.ts` com assinatura/HMAC + allowlist de IP Efí + idempotência por `UNIQUE(provider, external_event_id)` em `webhook_events`, registro em `payment_events` e validação de valor. ✅
- Caminho pagamento → crédito: `handleProviderWebhook` → `BillingService.confirmPayment` → `markOrderPaid` → `grantCredits`. Centralizado. ✅
- 🟠 `confirmPayment` não roda em transação SQL; `consumeSeconds` tem risco de lost-update (read-modify-write).
- 🟠 Os créditos concedidos não alimentam a autorização de sessão (ver seção D).

---

## J. Banco de dados

26 tabelas em uso: `merchants`, `merchant_members`, `merchant_qrcodes`, `merchant_subscriptions`, `locations`, `attendant_profiles`, `member_invites`, `support_requests`, `translation_sessions`, `usage_daily`, `usage_events`, `usage_ledger`, `plans`, `plan_prices`, `platform_countries`, `orders`, `payments`, `payment_events`, `webhook_events`, `credit_grants`, `credit_usage`, `account_preferences`, `provider_credentials`, `admin_settings`, `audit_logs`, `demo_rooms`, `user_roles`.

Sobreposições de modelo:
- **Uso**: `usage_daily` (agregado) + `usage_events` + `usage_ledger` → três representações do mesmo consumo. 🟠
- **Direito**: `merchant_subscriptions`+`plans` vs `credit_grants`/`credit_usage` vs `payments` como fonte de passe (`resolveBillingSource` deriva passe lendo `payments`+`plans`). 🔴
- **Evento de pagamento**: `webhook_events` + `payment_events`. 🟡 (papéis distintos, mas próximos)
- Funções SECURITY DEFINER existentes: `has_merchant_role`, `is_merchant_member`, `is_platform_admin` — **subutilizadas no código TS**, que refaz a lógica em JS.

---

## K. Feature flags

Não existe sistema de flags. Há apenas chaves em `admin_settings`: `demo_limits` (inclui `demo_enabled`), `dispatch_timeouts`, `cost_estimates`. Faltam `TRANSLATION_ENABLED`, `PAYMENTS_ENABLED`, `OFFLINE_ENABLED`. 🟠

---

## L. Segurança (registro, sem correção)

| # | Achado | Grau |
|---|---|---|
| 1 | `getAzureToken` sem auth, sem ownership, sem entitlement, sem rate limit | 🔴 |
| 2 | Ausência de kill switch `TRANSLATION_ENABLED` | 🔴 |
| 3 | `createSession` (público) usa `supabaseAdmin` e ignora entitlement/carteira; só `assertWithinPlan` | 🔴 |
| 4 | Duas fontes de papel (`getMyAccess` vs `resolveMerchantContext`) podem divergir | 🔴 |
| 5 | `heartbeatSession` / `endSession` aceitam qualquer `sessionId` — sem ownership | 🟠 |
| 6 | `EFI_PIX_PROXY_URL` ausente ⇒ Pix silenciosamente indisponível em produção | 🔴 |
| 7 | Créditos pagos não liberam nada (pagamento sem efeito prático) | 🔴 |
| 8 | Sem transação em `confirmPayment`; lost-update em `consumeSeconds` | 🟠 |
| 9 | Rate limit existe só em `createSession`, `createDemoRoom`, `requestSupport`; ausente nas fns autenticadas | 🟠 |
| 10 | Limite "por dispositivo" do demo é na verdade por IP | 🟠 |
| 11 | Segredos: nenhum literal no código; `VITE_*` só com chaves públicas; testes em `tests/security/secrets.test.ts` garantem | ✅ |
| 12 | Erros: `core/errors.ts::toSafeMessage` normaliza; risco de `[object Object]` mitigado, mas `String(error)` cru é gravado em `webhook_events.error_message` | 🟡 |
| 13 | IDs: `public_code` opaco, tokens de demo aleatórios (`crypto.getRandomValues`/`randomUUID`) | ✅ |
| 14 | Webhooks: assinatura + idempotência + validação de valor | ✅ |

---

## M. URLs e webhooks

| Uso | URL |
|---|---|
| Produção | `https://touristtalk.com.br` (custom domain ativo), `https://babel-qr.lovable.app` |
| DNS pendente | `www.touristtalk.com.br` |
| **URL antiga/incorreta no código** | `https://turistatalk.com.br` — aparece 5× em `src/routes/index.tsx` (canonical + JSON-LD) e outros. 🔴 SEO/canonical apontando para domínio errado |
| Fallback de app URL | `NEXT_PUBLIC_APP_URL` → default `https://touristtalk.com.br` (`efi-credentials.server.ts`) |
| Efí | `https://pix.api.efipay.com.br` / `https://pix-h.api.efipay.com.br` (homologação) |
| Stripe | `https://api.stripe.com/v1/` |
| Webhooks recebidos | `/api/public/webhooks/efi`, `/api/public/webhooks/efi/$`, `/api/public/webhooks/stripe` |
| QR turista | `${origin}/q/{public_code}` |
| Convite | `${origin}/convite/{token}` |
| Auth callback | `window.location.origin` (OAuth), `${origin}/inicio` (e-mail) |

---

## N. Duplicidades encontradas

| Item | Onde | Grau |
|---|---|---|
| Dois dashboards autenticados | `/app` (`_authenticated.app*.tsx`) vs `/inicio` | 🟠 |
| Duas resoluções de papel | `access.functions.ts` vs `core/entitlement.server.ts` | 🔴 |
| Três modelos de direito de uso | plano/assinatura, entitlement pago, carteira de créditos | 🔴 |
| Duas implementações de cota | `core/entitlements.ts` (morta) vs `sessions.server.ts` (viva) | 🔴 |
| Três tabelas de uso | `usage_daily`, `usage_events`, `usage_ledger` | 🟠 |
| Dois formatos de QR | `merchant_qrcodes.public_code` vs `demo_rooms.code`+token | 🟡 |
| Duas tabelas de evento de webhook | `webhook_events`, `payment_events` | 🟡 |
| Duas rotas de webhook Efí | `efi.ts` e `efi.$.ts` | 🟡 |
| Regras de papel em SQL e em TS | `has_merchant_role()` vs lógica JS | 🟠 |
| Nomes de papel divergentes | `user_roles.role='admin'` vs `platform_admin`/`platform_owner` no RBAC | 🟠 |

Nenhuma duplicidade de **autenticação**, de **provedor Azure** ou de **camada de pagamento** foi encontrada — essas três estão com raiz única.

---

## O. Problemas críticos 🔴

1. `getAzureToken` público e sem ownership/entitlement/rate limit.
2. Sem trava global de tradução.
3. Autorização de sessão de tradução desconectada do entitlement e da carteira de créditos.
4. Pagamento confirmado não libera uso real (créditos ilhados).
5. Duas fontes de verdade de papel do usuário.
6. Pix Efí depende de `EFI_PIX_PROXY_URL` inexistente ⇒ pagamento BR inativo.
7. Domínio errado (`turistatalk.com.br`) em canonical/JSON-LD.

## P. Problemas importantes 🟠

Dois dashboards; `useEffect` de redirect em `AuthenticatedShell`; nomes de papel divergentes; três tabelas de uso; ausência de transação em `confirmPayment` e lost-update em `consumeSeconds`; ausência de rate limit nas fns autenticadas; limite de demo por IP disfarçado de dispositivo; `certificatePem` não utilizado; ausência de feature flags; `heartbeatSession`/`endSession` sem ownership.

## Q. Componentes que devem ser PRESERVADOS

`src/lib/core/*` inteiro (rbac, capabilities, entitlement.server, credits, orders, account/mode, communication, offline, qr, resilience, errors, audit); `src/lib/billing/*` (resolver + providers + webhooks); `integrations/supabase/*` (auth-middleware, auth-attacher, clients); gate `_authenticated/route.tsx`; `auth.tsx`; `qrcodes.functions.ts`; `team.functions.ts` / `attendant.functions.ts` / `dispatch.server.ts`; `support_requests` e todo o modelo de estabelecimento/ponto/equipe; `interpreter.ts` + `TranslationSession.tsx`; site institucional e nichos; testes em `tests/`.

## R. Componentes a CONSOLIDAR ou REMOVER

| Componente | Ação recomendada |
|---|---|
| `_authenticated.app.tsx` + `.index.tsx` (`/app`) | consolidar em `/inicio`, remover `/app` |
| `access.functions.ts::getMyAccess` | absorver em `account.functions.ts::getMyWorkspace` (fonte única) |
| `core/entitlements.ts` (código morto) | tornar a **única** lógica de cota e apagar `planLimitsFor`/`assertWithinPlan` de `sessions.server.ts` |
| `sessions.server.ts` | mover para `core/sessions/*`, delegando direito ao EntitlementService |
| `demo.server.ts` | mover para `core/demo/*`, virar mais um emissor de entitlement temporário |
| `usage_daily` / `usage_events` | derivar de `usage_ledger` (fonte única) |
| `webhook_events` + `payment_events` | manter ambos, com papéis explícitos (transporte × domínio) |
| `efi.$.ts` | manter só se houver caminho com sufixo; senão remover |
| `platform_owner`/`platform_admin` no RBAC | alinhar a `app_role` do banco |
| `turistatalk.com.br` | substituir por `touristtalk.com.br` |

## S. Arquitetura raiz recomendada (alvo, não implementado)

```text
USUÁRIO → LOGIN (Supabase, sessão única em localStorage)
        → getMyWorkspace()  [fonte única: identidade + role + mode + entitlement + wallet]
        → MODO (tourist | merchant)  = só apresentação, nunca sessão
        → SOLICITA RECURSO
        → AuthorizationService  (core/rbac)          "que papel eu tenho aqui?"
        → EntitlementService    (core/entitlement)   "tenho direito vigente?"
        → CapabilityService     (core/capabilities)  "esta ação está liberada?"
        → RECURSO (QR / atendimento / tradução / offline)
```

```text
PAGAMENTO CONFIRMADO (webhook assinado, único gatilho)
        → PaymentService     (billing/webhooks + billing.server)
        → EntitlementService (grava direito, transacional)
        → CreditWallet       (core/credits)
        → Capability         (core/capabilities)
        → Recurso liberado
```

Invariantes da raiz alvo:
1. Uma conta, uma sessão, N modos — modo nunca toca autenticação.
2. Um único ponto decide "pode usar?": `assertCapability`. `createSession` e `getAzureToken` passam a chamá-lo.
3. Toda chamada Azure passa por `CommunicationService`, protegida por `TRANSLATION_ENABLED` + entitlement + ownership da sessão.
4. Crédito só nasce de webhook validado; frontend nunca credita nem decide.
5. `usage_ledger` como fonte única de consumo; o resto é projeção.

---

## Resposta ao critério de conclusão

**A única raiz arquitetural do TouristTalk é `src/lib/core/*` (CORE), exposta por `src/lib/*.functions.ts` e protegida por RLS.** Autenticação, provedor Azure e camada de pagamento já são únicos. As duplicidades reais estão em **autorização de uso** (três modelos de direito, dois resolvedores de papel, duas implementações de cota) e em **superfície de entrada** (dois dashboards, dois formatos de QR, três tabelas de uso). Devem ser preservados CORE, billing, gate de auth e todo o modelo de estabelecimento/equipe; devem ser consolidados `/app`, `getMyAccess`, `sessions.server`, `demo.server` e as tabelas de uso.

Aguardando aprovação antes de qualquer implementação.
