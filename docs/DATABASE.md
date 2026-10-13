# Banco de dados (Lovable Cloud / Postgres)

Verificado em 2026-10-13 a partir de `supabase/migrations/` (36 arquivos). Esquema tipado gerado em `src/integrations/supabase/types.ts` (não editar).

## Tabelas (schema `public`)
| Domínio | Tabelas |
|---|---|
| Identidade/papéis | `user_roles`, `account_preferences`, `attendant_profiles` |
| Comerciante | `merchants`, `merchant_members`, `member_invites`, `locations`, `merchant_qrcodes`, `point_presence` |
| Conversação | `conversation_rooms`, `conversation_utterances` (sequência server-side, idempotência), `translation_sessions`, `demo_rooms` |
| Créditos (fonte de saldo) | `credit_grants` (autoridade de saldo), `credit_transactions`, `credit_usage`, `usage_ledger`, `usage_events`, `usage_daily` |
| Pagamentos | `orders`, `payments`, `payment_events`, `webhook_events` (dedupe), `provider_credentials`, `platform_countries` |
| Legado preservado | `plans`, `plan_prices`, `merchant_subscriptions` (modelo mensal substituído por pacotes; não reativar) |
| Indicações | `referral_codes`, `referrals` |
| Plataforma | `admin_settings` (feature flags e preços), `audit_logs`, `support_requests` |

## Políticas
- RLS habilitada; tabelas sensíveis (conversação, créditos, pagamentos, webhooks) são **service-only** — escrita apenas via server functions. [V nas migrações; revisão completa de cada política: NV]
- Papéis ficam em `user_roles`, nunca em metadados editáveis.

## Regras
- Migrações apenas aditivas; nada destrutivo sem autorização.
- Feature flags em `admin_settings`: `PAYMENTS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `TRANSLATION_ENABLED`, `DEMO_ENABLED`, `OFFLINE_ENABLED`, `REFERRALS_ENABLED`, `JEV_REFERRAL_RISK_ENABLED`, `AUTO_MARGIN_ENABLED` (definidas em `src/lib/core/flags.ts`).
