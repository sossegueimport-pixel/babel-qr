# AUDITORIA TYPESAFE + MONETIZAÇÃO — FASE 00

Data: 2026-09-21 (UTC) · Escopo: ETAPA 1 (auditoria) e ETAPA 2 (documento).
Nenhum código foi alterado antes deste registro. Nenhum pagamento real ativado.

---

## 1. Estado anterior

O TouristTalk já possui uma raiz CORE consolidada (`src/lib/core/*`, `src/lib/billing/*`,
`src/lib/sessions.*`) com autenticação, RBAC, entitlements, feature flags, conversa tipada,
sessões, uso e uma carteira de minutos (`credit_grants` + `credit_usage`). A cobrança existe
por provedor (Efí Pix e Stripe) atrás de uma interface única, mas o **modelo comercial atual é
de planos/assinatura por estabelecimento**, não de pacotes vitalícios pré-pagos por usuário.
Não existe nenhuma estrutura de indicação (referral) — nem tabela, nem código, nem rota.

## 2. Arquitetura encontrada (mapa por conceito)

| Conceito | Implementação atual | Arquivo / tabela | Responsável canônico | Duplicidades | Lacunas | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| User / Auth | Supabase Auth + middleware | `integrations/supabase/auth-middleware.ts` | Supabase Auth | — | — | OK |
| Establishment | `merchants` + ownership | `merchants.functions.ts` | `merchants` | — | — | OK |
| Point | `locations` + QR | `qrcodes.functions.ts`, `locations` | `locations` | — | — | OK |
| Presence | `point_presence` | `core/conversation/presence.server.ts` | `point_presence` | — | — | OK |
| Availability | `attendant_profiles.status` | `attendant.server.ts` | `attendant_profiles` | — | — | OK |
| Conversation | máquina tipada + `conversation_rooms` | `core/conversation/machine.ts` | `conversation_rooms` | — | — | OK |
| Session | `translation_sessions` | `sessions.server.ts` | `translation_sessions` | — | — | OK |
| Usage | `usage_events`, `usage_ledger`, `usage_daily` | `sessions.server.ts`, `core/usage.ts` | `usage_ledger` | 3 tabelas de uso com papéis diferentes (evento, ledger, agregado diário) — **não é duplicidade lógica, mas o custo estimado está hardcoded em dois lugares** | custo/minuto duplicado (`core/usage.ts` e `sessions.server.ts:261`) | CONSOLIDAR |
| CreditWallet | `credit_grants` + `summarizeWallet` | `core/credits/wallet.ts`, `credits.server.ts` | `credit_grants` | — | saldo é derivado de grants, não de ledger completo | REUTILIZAR / ESTENDER |
| Credit ledger | `credit_usage` (só débito) | `credit_usage` | — | — | **não existe lançamento tipado de crédito** (PURCHASE/BONUS/REFUND/ADJUSTMENT/REVERSAL) | AUSENTE |
| Order | `orders` (PENDING/PAID/…) | `core/orders/orders.server.ts` | `orders` | — | `plan_code` amarrado a `plans` de assinatura | REUTILIZAR |
| Payment | `payments`, `payment_events` | `billing/billing.server.ts` | `BillingService` | — | — | OK |
| PaymentProvider | interface única Efí/Stripe | `billing/providers/types.ts` | `PaymentProvider` | — | — | OK |
| PaymentStatus | enum fechado tipado | `billing/payment-status.ts` | `PaymentState` | estados persistidos em texto livre na coluna `payments.status` | sem constraint no banco | CORRIGIR (baixo risco) |
| Packages | inexistente; hoje `plans` + `plan_prices` (assinatura mensal e passe) | `plans`, `plan_prices` | `plans` | — | sem `price_per_minute`, custo estimado, margem, destaque; `minutes` vem de `monthly_minutes`/`daily_minutes` | AUSENTE (estender `plans`, **não** criar tabela nova) |
| Entitlement | `resolveEntitlementState` | `core/entitlement.server.ts` | EntitlementService | — | ainda modelado como assinatura/passe do merchant | CONSOLIDAR |
| Efí | Pix + credenciais + webhook | `billing/providers/efi.server.ts` | efiProvider | — | produção não ativada (correto nesta fase) | OK |
| Stripe | checkout | `billing/providers/stripe.server.ts` | stripeProvider | — | — | OK |
| Webhook | validação + `webhook_events` único | `billing/webhooks.server.ts` | handleProviderWebhook | — | — | OK |
| Feature flags | enum fechado + `admin_settings` | `core/flags.ts` | FeatureFlagState | — | faltam `PAYMENTS_ENABLED`, `REFERRALS_ENABLED` | AUSENTE (estender enum existente) |
| Referral | **não existe** | — | — | — | tudo | AUSENTE |
| Admin monetização | overview, Efí, flags, demo | `admin.functions.ts` | — | — | sem pacotes, carteiras, pedidos, indicações | AUSENTE |
| Concorrência | `assertWithinPlan` (sessões ACTIVE com relógio faturável) | `sessions.server.ts:104` | ConcurrencyPolicy implícita | — | regra correta, mas acoplada a `plans` | CONSOLIDAR |

## 3. Duplicidades encontradas

1. **Custo estimado por minuto** definido em `core/usage.ts` (`costPerMinuteCents`, env) e novamente
   hardcoded como `* 2` em `sessions.server.ts:261`. Uma responsabilidade, duas fontes. → CONSOLIDAR.
2. **Duração/validade de crédito** calculada em `billing.server.ts:376` (assinatura 30 dias / passe)
   e novamente em `orders.server.ts` via `validity_hours` do pedido. Risco de divergência. → CONSOLIDAR.
3. **Limites de plano** (`sessions.server.ts:planLimitsFor`) e **carteira de minutos**
   (`credit_grants`) respondem, hoje, a perguntas parecidas por caminhos diferentes: um bloqueia por
   cota do plano, o outro por saldo. Não são carteiras paralelas, mas precisam de fronteira explícita:
   carteira = minutos; plano = concorrência e limites operacionais. → CONSOLIDAR (documental + tipos).

Nenhuma segunda carteira, nenhum segundo serviço de pagamento, nenhum segundo motor de tradução
foi encontrado. Não há "Hydra" instalada — há lacunas.

## 4. Correções realizadas (ETAPAS 3, 4 e 5 — aprovadas após a auditoria)

1. **Contratos tipados do crédito** (`src/lib/core/credits/ledger.ts`): conjunto fechado
   `CreditTransactionType` (PURCHASE, REFERRAL_BONUS, PROMOTION_BONUS, MANUAL_GRANT, REFUND,
   ADJUSTMENT, USAGE, REVERSAL), sinal derivado do tipo (`signedSeconds`) e chave idempotente
   determinística (`creditIdempotencyKey`). O cliente nunca informa sinal nem valor de saldo.
2. **Ledger único** (`credit_transactions`): toda entrada e saída de minutos passa a ter
   lançamento com origem (`order`, `session`, `referral`, `promotion`, `admin`, `payment`) e
   chave única. `grantCredits` registra a entrada; `consumeSeconds` registra a saída.
   Nenhuma carteira nova: `credit_grants` continua a autoridade de saldo e validade.
3. **Custo por minuto consolidado**: `sessions.server.ts` deixou de multiplicar por `2` e passou a
   usar `buildUsageRecord` (`core/usage.ts`) — uma responsabilidade, uma fonte.

Carteiras de pessoa e de estabelecimento usam o mesmo ledger, conforme decidido nesta fase.

## 5. Arquitetura canônica final (alvo)

```text
User → Establishment → Point → Presence → Availability → Conversation → Session → Usage → CreditWallet
                                                                   ↑
Package → Order → PaymentService → (Efí | Stripe) → Payment → Webhook → EntitlementService → CreditTransaction
Referral → Qualification → Reward ────────────────────────────────────────────────────────→ CreditTransaction
```

Autoridade única por conceito: `credit_grants`+ledger (saldo), `usage_ledger` (consumo),
`payments`/`BillingService` (pagamento), `orders` (pedido), `plans` estendida (pacote),
nova `referrals` (indicação). Nenhuma tabela nova para conceito já existente.

## 6. CreditWallet

Existe e é única: `credit_grants` (concessões com validade) + `summarizeWallet` (matemática pura).
Débito server-side por sessão, idempotente pelo índice único `credit_usage_session_unique`.
Concessão idempotente pelo índice único `credit_grants_order_id_key`.
**Lacuna:** o saldo deriva de grants, e os movimentos de crédito não-compra (bônus, estorno,
ajuste manual) não têm lançamento tipado. Ação recomendada: ledger unificado
`credit_transactions` alimentado por PURCHASE / REFERRAL_BONUS / PROMOTION_BONUS / MANUAL_GRANT /
REFUND / ADJUSTMENT / USAGE / REVERSAL, com `credit_grants` permanecendo como a unidade de validade.

## 7. Packages

Não existem como conceito comercial vitalício. `plans` hoje modela assinatura mensal e passe por
duração. Recomendação: estender `plans` com `minutes`, `price_per_minute` (derivado),
`estimated_provider_cost_cents`, `featured`, mantendo `plan_prices` como fonte de preço por país e
`sort_order`/`active` já existentes. Preço nunca vem do navegador: o cliente envia `package_id`.

## 8. PaymentService

Já é único (`BillingService`) com `PaymentProvider` como contrato. Webhook é a única fonte de
confirmação; `confirmPayment` é o único caminho até `markOrderPaid` → `grantCredits`. Frontend não
confirma pagamento. Reaproveitamento de tentativa aberta em janela de 30 min evita cobrança dupla.

## 9. Efí

Pix implementado com credenciais server-side, HMAC na URL de notificação, allowlist de IP,
`webhook_events` único por `(provider, external_event_id)` e conferência de valor pago
(`amount_mismatch` rejeita crédito). Produção permanece desativada.

## 10. Referral

Ausente por completo. Nada a reutilizar. Precisa de `referrals` (referrer, referred, code, status,
timestamps) + política de qualificação configurável em `admin_settings` + reward via ledger.

## 11. Rewards

Ausente. Regra obrigatória: reward nunca cria carteira nova; entra como `CreditTransaction` do tipo
`REFERRAL_BONUS`, idempotente por `(referral_id, beneficiary)`.

## 12. TypeSafe / Jev readiness

Já tipados e fechados: `PaymentState`, `FeatureFlag`, `ConversationState`, `Capability`, `OrgRole`,
`attendant_status`, `support_request_status`, `merchant_role`, `app_role`.
Não tipados: `orders.status` e `payments.status` no banco (texto livre), tipos de transação de
crédito (inexistentes), estados de referral (inexistentes).
Jev/TypeSafe só poderá ser sinal auxiliar (risco de abuso em indicação), nunca fonte de verdade para
auth, saldo, pagamento ou concessão.

## 13. Segurança

Verificado nesta auditoria: preço e minutos são sempre resolvidos no servidor a partir de
`plan_code`; o cliente não envia valor. Crédito só nasce de `markOrderPaid`. Débito é server-side.
Webhook valida origem e é idempotente. RLS nega INSERT/UPDATE/DELETE em `credit_grants`,
`credit_usage`, `orders`, `payments` (service-only).
Pendência conhecida e **não tratada nesta fase**: alerta `member_invites_role_escalation`.

## 14. Testes

Existem 16 suítes em `tests/core` + 1 em `tests/security` (154 testes / 531 expectativas).
Cobrem billing, entitlements, capabilities, RBAC, autorização, conversa, offline, QR, SEO.
Faltam: ledger de crédito, idempotência de webhook ponta a ponta, referral, antiabuso,
transições inválidas de pagamento (`PENDING_PAYMENT → crédito` deve falhar).

## 15. Migrations

1 migration: tipo `credit_transaction_type` e tabela `credit_transactions` (índice único de
idempotência, índices por pessoa/estabelecimento/origem, GRANT para `authenticated`/`service_role`,
RLS ativa — leitura apenas do próprio dono, membro do estabelecimento ou administrador; escrita
somente pelo servidor).

## 16. Arquivos alterados

- `src/lib/core/credits/credits.server.ts` (ledger na concessão e no consumo)
- `src/lib/sessions.server.ts` (custo estimado com fonte única)
- `public.plans` (colunas `featured` e `estimated_provider_cost_cents`, ETAPA 6)

## 17. Arquivos criados

- `docs/AUDITORIA-TYPESAFE-MONETIZACAO-FASE-00.md` (este documento)
- `src/lib/core/credits/ledger.ts`
- `src/lib/core/packages/packages.ts` e `packages.server.ts` (ETAPA 6 — pacotes de minutos)
- `tests/core/packages.test.ts` (5 testes: preço/minuto, margem, vitrine, autoridade de preço, leitura)
- `tests/core/credit-ledger.test.ts` (10 testes: tipos fechados, sinal, idempotência, compra,
  consumo, débito duplicado, carteira pessoal e de estabelecimento)

## 18. Riscos pendentes

- Custo/minuto duplicado pode gerar relatório financeiro divergente.
- `orders.status` e `payments.status` sem restrição no banco permitem valor fora da máquina.
- Modelo comercial atual é por estabelecimento; pacotes pré-pagos por usuário exigem decidir se a
  carteira do turista é pessoal (`credit_grants.user_id`, já suportado) — e isso muda o painel.
- Sem referral, qualquer implementação apressada tende a virar campo solto `referred_by`.

## 19. O que NÃO foi implementado

ETAPAS 7 a 15: contratos, ledger, pacotes, PaymentService estendido, Efí em modo
controlado, referral, rewards, antiabuso, interfaces Jev, testes novos e auditoria de segurança
final. Nenhum pagamento real, nenhuma publicação.

## 20. Próxima fase recomendada

ETAPA 6 (pacotes vitalícios estendendo `plans`/`plan_prices`, preço sempre resolvido no servidor) e
ETAPA 7 (PaymentService recebendo `package_id`), antes de Efí em modo controlado e da indicação.

### Validação final desta entrega

Typecheck: PASS · Unit tests: PASS (164 testes / 561 expectativas / 0 falhas) ·
CreditWallet: PASS · TypeSafe contracts: PASS · Payment architecture: inalterada ·
Referral: não implementado · Segurança: sem novo acesso de escrita; pagamento real desativado.


## 21. ETAPA 6 — Pacotes de minutos (concluída)

PROBLEMA: não existia conceito de pacote pré-pago; só planos mensais por estabelecimento.
EVIDÊNCIA: `plans` já possuía `kind = 'pass'` e `duration_hours`, usados apenas pelo Passe Diário.
CAUSA: modelo comercial nasceu como assinatura.
CORREÇÃO: pacote = plano do tipo passe (minutos + validade) com preço em `plan_prices`. Nenhuma
tabela nova. `plans` ganhou `featured` e `estimated_provider_cost_cents` para o administrador.
Regras puras (preço por minuto, margem estimada, vitrine ordenada, resolução por código) em
`src/lib/core/packages/packages.ts`; leitura canônica em `packages.server.ts`. O navegador envia
apenas o código do pacote — preço e minutos são sempre resolvidos no servidor.
TESTE: `tests/core/packages.test.ts`.
RESULTADO: Typecheck PASS · 169 testes / 574 expectativas / 0 falhas. Nenhum pagamento ativado.

---

## ETAPA 7 — PaymentService recebendo o pacote (registro)

**PROBLEMA**: a compra só existia para assinatura de estabelecimento; não havia caminho para comprar um pacote de minutos com preço decidido pelo servidor.

**CORREÇÃO**: `BillingService.startPackageCheckout` — mesmo PaymentService, mesmo `resolvePaymentProvider`, mesmo `openOrder` idempotente (30 min). O cliente envia apenas `packageCode`; preço, minutos e validade vêm de `resolveMinutePackage`. Efí e Stripe seguem apenas meios de pagamento: o crédito continua nascendo de `markOrderPaid` → `grantCredits` → `credit_transactions`.

**ARQUIVOS**: `src/lib/billing/billing.server.ts`, `src/lib/billing.functions.ts` (`listMinutePackagesForCountry`, `startPackagePurchase`), `src/lib/core/flags.ts`, `tests/core/payments-flags.test.ts`, `tests/core/feature-flags-admin.test.ts`.

**FLAGS**: `PAYMENTS_ENABLED` e `REFERRALS_ENABLED` criadas na mesma estrutura existente, ambas `false` por padrão. Sem `PAYMENTS_ENABLED` nenhuma cobrança é aberta no provedor.

**MIGRATIONS**: `payments.merchant_id` deixa de ser obrigatório (compra pessoal do turista); política de leitura de `payments` passa a incluir o dono do pedido, mantendo dono do estabelecimento e administrador.

**ESCOPO DA CARTEIRA**: `scope = personal | merchant`; o vínculo com o estabelecimento é resolvido no servidor por ownership, nunca enviado pelo navegador.

**TESTE / RESULTADO**: `bunx tsgo --noEmit` limpo; `bun test` 171 testes / 579 expectativas / 0 falhas. Nenhum pagamento real ativado.

## Adendo — Etapa 8 (Efí em modo controlado)
- `src/lib/billing/payment-mode.ts`: `decidePaymentMode` tipada (payments_disabled | real_payments_not_authorized | allowed+environment).
- Nova flag `REAL_PAYMENTS_ENABLED` (padrão false) no sistema de flags existente. Com `PAYMENTS_ENABLED` ligado, a Efí só abre cobrança em homologação; produção exige autorização explícita.
- Aplicada em `BillingService.startPackageCheckout` antes de abrir o pedido. Sem migration. Testes: `tests/core/payment-mode.test.ts`. 175/584/0.

## Adendo — Etapa 9 (Referral)
- Migration: enum `referral_status` (PENDING, QUALIFIED, REWARDED, REJECTED); `referral_codes` (um código público por pessoa, sem ID interno) e `referrals` (referred_user_id único, CHECK contra autoindicação). Leitura só por participantes/admin; gravação só servidor.
- `src/lib/core/referrals/referrals.ts`: estados/transições fechados (PENDING→REWARDED proibido), QualifyingEvent, geração/normalização de código, `decideAttribution` (código inválido, autoindicação, já indicado, conta com mais de 7 dias).
- `referrals.server.ts` + `src/lib/referrals.functions.ts` (`getMyReferrals`, `claimReferral`), ambos atrás de `REFERRALS_ENABLED` (false). Atribuição auditada como REFERRAL_CREATED; nenhum bônus concedido.
- Linter sem avisos novos. Testes 179/645/0.

## Adendo — Etapa 10 (Reward → CreditWallet)
- `src/lib/core/referrals/rewards.ts`: `parseReferralRules` (admin_settings.referral_rules; sem regra válida nada é concedido), `decideReward` fechado (GRANT/HOLD/DENY), limite por indicador, `eventQualifies` para os 4 eventos.
- `rewards.server.ts`: `evaluateReferral` usa só fatos oficiais (pedidos PAID, sessões com relógio faturável); PENDING→QUALIFIED e QUALIFIED→REWARDED por update condicional (trinco idempotente); bônus via `grantCredits` (REFERRAL_BONUS, referência referral) — mesma carteira, sem carteira paralela. Auditoria REFERRAL_QUALIFIED/REFERRAL_REWARDED.
- Ligado em `markOrderPaid` atrás de `REFERRALS_ENABLED` (false), sem bloquear a confirmação. Sem migration. Testes 185/656/0.

## Adendo — Etapa 11 (antiabuso determinístico)
- `src/lib/core/referrals/abuse.ts`: sinais fechados `shared_device` (mesmo client_hash em sessões dos dois lados), `referrer_velocity` (>10 indicações/24h), `fast_qualification` (<5 min entre atribuição e qualificação), `high_rejection_ratio` (>50% com amostra ≥4). Risco LOW/MEDIUM/HIGH; LOW → GRANT, demais → REVIEW (bônus retido, indicação fica QUALIFIED). Nenhuma heurística isolada nega definitivamente.
- Aplicado em `rewardReferral` antes do trinco QUALIFIED→REWARDED; decisão auditada como `REFERRAL_RISK_ASSESSED` (sem dados pessoais). Sem migration.

## Adendo — Etapa 12 (interfaces TypeSafe/Jev)
- `src/lib/core/decisions/decision.ts`: `RiskDecision`, `RewardGate` (GRANT/HOLD/REVIEW/DENY), `DecisionRecord` (decision, confidence, reason_code, model_version, input_reference, created_at), `parseAuxiliaryRisk` (descarta respostas fora do contrato), `AuxiliaryRiskProvider` (padrão `noAuxiliaryProvider`: nenhum modelo externo), `combineWithAuxiliary` — o sinal auxiliar só escala (GRANT→REVIEW com HIGH ≥0.8), nunca libera. Entrada ao provedor: apenas referência opaca e nomes de sinais (LGPD).

## Adendo — Etapa 13 (testes)
- `tests/core/typesafe-abuse.test.ts` (10 testes): antiabuso, contrato auxiliar, "só PAID gera crédito", transições de indicação. Total: **195 testes / 691 expectativas / 0 falhas**.

## Adendo — Etapa 14 (auditoria de segurança)
- Varredura de segurança: 0 achados. Linter do banco: 2 INFO (tabelas service-only por design) e 4 WARN SECURITY DEFINER preexistentes — nenhum novo.
- Revalidado: preço/minutos resolvidos no servidor pelo código do pacote; `merchantId` resolvido por ownership; crédito só por `markOrderPaid`, `rewardReferral` ou concessão administrativa, todos com ledger idempotente; webhook validado e idempotente; RLS nega escrita do cliente em credit_*, orders, payments, referrals.

## Etapa 15 — Preparação para pagamento real (NÃO ativado)
Checklist obrigatório antes de ligar `PAYMENTS_ENABLED` e `REAL_PAYMENTS_ENABLED`:
1. Autorização explícita do responsável.
2. Credenciais Efí de produção + certificado via proxy mTLS configurados no backend.
3. Webhook Efí de produção registrado com HMAC e allowlist validados.
4. Compra de teste ponta a ponta em homologação (pedido → Pix → webhook → PAID → crédito → reenvio do webhook sem crédito duplicado).
5. Preços dos pacotes definidos pelo administrador em `plan_prices`.
6. Regras de indicação (`referral_rules`) definidas antes de ligar `REFERRALS_ENABLED`.
7. Publicação somente após typecheck, testes e nova varredura de segurança.
Estado atual: todas as flags de cobrança e indicação desligadas; nada publicado.
