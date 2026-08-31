# TouristTalk — Auditoria Técnica (Fase 1)

Domínio principal: `https://turistatalk.com.br` · Internacional planejado: `https://turistatalk.com`
Data da auditoria: 31/08/2026 · Escopo: inventário, sanitização, consolidação e arquitetura-base.
**Nenhuma funcionalidade da Parte 2 foi implementada nesta fase.**

---

## 1. Inventário e classificação

Legenda: 🟢 ativo · 🟡 necessário/corrigir · 🔵 reutilizável (CORE) · 🟠 duplicado · 🔴 obsoleto · ⚠️ vulnerável · 🧩 dependência

### 1.1 Frontend — rotas públicas

| Rota | Função | Classe |
|---|---|---|
| `/` | Home comercial | 🟢 |
| `/how-it-works`, `/pricing`, `/about`, `/contact`, `/privacy`, `/terms` | Institucional | 🟢 |
| `/for-business`, `/for-travelers` | Segmentação macro | 🟢 |
| `/solucoes` | Hub de nichos | 🟢 |
| `/hoteis`, `/restaurantes`, `/quiosques`, `/lojas`, `/transporte`, `/eventos`, `/receptivos` | Nichos, todos renderizados pelo mesmo `NichePageView` + dados em `niches.ts` | 🔵 (já segue a regra anti-hidra) |
| `/para-hoteis`, `/para-quiosques`, `/para-guias`, `/para-motoristas`, `/para-viajantes` | Somente `redirect` para o slug canônico (legado SEO) | 🟡 manter enquanto houver links externos; remover em 2027 |
| `/q/$code` | Entrada por QR do estabelecimento | 🟢 |
| `/t/$slug` | Entrada por slug do estabelecimento | 🟢 |
| `/demo`, `/demo/$code` | Demonstração host/guest com orçamento limitado | 🟢 |
| `/convite/$token` | Aceite de convite de colaborador | 🟢 |
| `/auth` | Autenticação | 🟢 |

### 1.2 Frontend — rotas autenticadas

`_authenticated/route.tsx` (gate gerenciado, `ssr:false`) 🧩 · `inicio` (hub por papel) 🟢 · `painel` (comerciante) 🟢 · `atendimento` (atendente) 🟢 · `admin` (plataforma) 🟢.

### 1.3 Componentes / bibliotecas

`TranslationSession` 🟢🔵 · `QRCodeDisplay` 🔵 · `TeamPanel` 🟢 · `LanguageSelector` 🔵 · `ConnectionStatus` 🔵 · `site/SiteShell` + `site/NichePage` 🔵 · `pwa/InstallPwa` 🟢 · `ui/*` (shadcn) 🔵 design system único.

Hooks/serviços: `lib/i18n.tsx` 🟡 (cobertura parcial de idiomas) · `lib/interpreter.ts` 🟢 (browser, só token temporário) · `lib/peer.ts` 🟢 (relay realtime) · `lib/languages.ts` 🔵 · `lib/niches.ts` 🔵 · `lib/logging.ts` 🔵 · `lib/analytics.ts` 🟢.

### 1.4 Backend (server functions e rotas)

| Módulo | Papel | Classe |
|---|---|---|
| `access.functions.ts` | Papéis do usuário logado | 🟢 |
| `merchants.functions.ts`, `team.functions.ts`, `attendant.functions.ts` | Organização, membros, atendentes | 🟢 |
| `qrcodes.functions.ts` | QR do estabelecimento | 🟡 → passa a usar `core/qr.ts` |
| `sessions.functions.ts` / `sessions.server.ts` | Criação, heartbeat, encerramento, cotas | 🟢🧩 |
| `support.functions.ts` / `dispatch.server.ts` | Fila e roteamento de atendimento | 🟢 |
| `demo.functions.ts` / `demo.server.ts` | Demonstração com teto de custo | 🟢 |
| `azure.functions.ts` | Fronteira HTTP de fala/tradução | 🟡 → refatorado para `CommunicationService` |
| `billing.functions.ts` / `billing/*` | Planos, checkout, provedores | 🟢🔵 |
| `admin.functions.ts` | Administração de plataforma | 🟢 |
| `api/public/webhooks/stripe.ts`, `.../efi.ts` | Webhooks externos | 🟢 |

### 1.5 Banco

24 tabelas em `public`, todas com RLS habilitada e GRANTs explícitos. Núcleo: `merchants`, `merchant_members`, `member_invites`, `attendant_profiles`, `locations`, `merchant_qrcodes`, `support_requests`, `translation_sessions`, `usage_daily`, `usage_events`, `usage_ledger`, `plans`, `plan_prices`, `merchant_subscriptions`, `payments`, `webhook_events`, `audit_logs`, `user_roles`, `platform_countries`, `admin_settings`, `demo_rooms`.
Funções security-definer: `has_merchant_role`, `is_merchant_member`, `is_platform_admin` (todas com `search_path` fixado). 🟢

### 1.6 Integrações

Azure Speech (SDK `microsoft-cognitiveservices-speech-sdk` 1.51, somente token temporário no navegador) 🟢 · Stripe (internacional, webhook validado, `200 OK` confirmado) 🟢 · Efí/Pix (checkout implementado; aguardando escopo "Cobranças" na aplicação do cliente) 🟡 · Supabase Realtime (relay de áudio/tradução) 🟢 · PWA (manifest + service worker) 🟡.

### 1.7 Secrets

Server-only: `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `AZURE_SPEECH_ENDPOINT`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `EFI_CLIENT_ID`, `EFI_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.
Públicos: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
Varredura automatizada (`tests/security/secrets.test.ts`) confirma: **nenhum segredo literal no código e nenhuma variável privada em módulo alcançável pelo navegador.**

---

## 2. Problemas encontrados

1. **Acoplamento direto ao Azure** — `azure.functions.ts` chamava o endpoint do Azure diretamente, sem abstração, timeout, retry ou circuit breaker.
2. **Ausência de camada de entitlements** — a permissão de uso derivava direto de assinatura/plano, misturando "pagamento" com "pode usar".
3. **Rate limiting disperso** — só existia contagem ad hoc em criação de sessão e suporte; login, QR, checkout e admin não tinham limite declarado.
4. **RBAC implícito** — os papéis eram verificados caso a caso, sem matriz única de permissões testável.
5. **QR sem contrato único** — regras de expiração/replay ficavam espalhadas por demo, QR de comerciante e convites.
6. **Erros sem sanitização garantida** — mensagens de provedores podiam chegar ao usuário.
7. **Zero testes automatizados** no repositório.
8. **i18n parcial** — a interface tem pt-BR/en/es; fr/de/it/zh ainda não existem.
9. **Rotas `para-*` duplicadas** — hoje apenas redirects, mas sem prazo de remoção documentado.

## 3. Correções aplicadas nesta fase

| Problema | Correção | Arquivo |
|---|---|---|
| 1 | `CommunicationService` + provider Azure isolado, com timeout, retry e circuit breaker | `src/lib/core/communication/*`, `src/lib/azure.functions.ts` (refatorado, API preservada) |
| 2 | Entitlements como conceito próprio (`trial`/`pass`/`subscription`) e decisão única `canStartSession` | `src/lib/core/entitlements.ts` |
| 3 | Camada central de rate limit com regras nomeadas por ação e janela deslizante | `src/lib/core/rate-limit.ts` |
| 4 | Matriz RBAC única + `canAccessOrganization` para isolamento multi-tenant | `src/lib/core/rbac.ts` |
| 5 | `QRCodeService`: identificador opaco, rejeição de payload sensível, expiração e anti-replay | `src/lib/core/qr.ts` |
| 6 | `AppError` + `toSafeMessage` com filtro de SQL/stack/credencial | `src/lib/core/errors.ts` |
| 7 | 43 testes automatizados (RBAC, isolamento, QR, entitlements, billing, usage, segurança, segredos) | `tests/**` |

**Nenhum código foi removido nesta fase.** Todas as remoções candidatas (rotas `para-*`) permanecem, com dependência documentada.

## 4. Arquitetura consolidada

Ver `docs/ARQUITETURA-CORE.md`.

## 5. Mapa de permissões

| Papel | Permissões |
|---|---|
| `platform_owner` | leitura de organizações, planos, preços, auditoria |
| `platform_admin` | leitura de organizações, planos, auditoria |
| `owner` / `admin` (org) | organização, billing, membros, QR, estações, sessões, consumo, atendimento |
| `manager` | membros, QR, estações, sessões, consumo, atendimento (sem billing) |
| `attendant` | atendimento e disponibilidade |
| `user`/turista | nenhuma permissão administrativa |

Verificação em três camadas: matriz RBAC (servidor) → server function autenticada → RLS no banco. O frontend só esconde botões.

## 6. Pendências (entram na Parte 2 ou em manutenção)

- Efí/Pix: habilitar escopo "Cobranças" na aplicação do cliente e validar ponta a ponta.
- i18n: adicionar fr, de, it, zh à camada de interface.
- Testes E2E autenticados (Playwright) para os painéis e para o isolamento A↔B com dados reais.
- Persistir rate limit em banco para valer entre instâncias (hoje: janela em memória + contagem persistida em sessões).
- Retenção configurável por organização para logs de sessão.
- Migrar `qrcodes.functions.ts` e `demo.server.ts` para consumir `core/qr.ts` na Parte 2 (contrato já pronto, sem mudança de comportamento agora).

## 7. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Custo Azure inesperado | Alto | cotas por plano, teto de demo, breaker, medição em `usage_ledger`, alerta em 80% |
| Efí sem escopo correto | Médio | Brasil segue sem Pix até liberação; Stripe já cobre internacional |
| Rate limit em memória por instância | Médio | limite persistido em banco para sessões; consolidar na Parte 2 |
| Vazamento entre tenants | Crítico | RLS + RBAC + testes de isolamento automatizados |

## 8. Critério de finalização

Arquitetura ✅ CORE consolidado, módulos separados, dependências documentadas.
Segurança ✅ segredos protegidos e varridos, autorização revisada, isolamento testado, rate limiting central, webhooks com assinatura + idempotência, logs sanitizados.
Billing ✅ Stripe e Efí isolados atrás de `BillingService`, `UsageService`, entitlements, idempotência por `webhook_events`.
Azure ✅ isolado em `CommunicationService`, credenciais protegidas, timeout/retry/breaker, controle de consumo.
Frontend ✅ design system único, PWA, tratamento de erros · 🟡 i18n parcial (pendência declarada).
Testes ✅ 43 testes verdes (`bun run test`).
