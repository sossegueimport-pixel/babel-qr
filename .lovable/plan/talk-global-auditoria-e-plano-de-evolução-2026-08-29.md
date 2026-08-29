# Talk Global — Auditoria e plano de evolução

## 1. Auditoria do que existe hoje

### Implementado e funcionando
- Landing (`/`), demo sem cadastro (`/demo`), página do turista (`/t/$slug`), autenticação (`/auth`), painel do comerciante (`/_authenticated/painel`), admin (`/_authenticated/admin`).
- Banco: `merchants`, `translation_sessions`, `usage_daily`, `user_roles` (papéis em tabela separada, RLS ativa em todas).
- Sessões com UUID, heartbeat, timeout (10 min), encerramento automático de sessões abandonadas, rate limit por hash irreversível de IP.
- QR Code com download PNG e impressão; URL pública sem dados sensíveis.
- Tradução Azure em camada server-side (`azure.functions.ts` emite token temporário; a chave nunca vai ao navegador). Motor no browser em `interpreter.ts`.
- Logs estruturados sem áudio/transcrição; nenhum segredo hardcoded encontrado no código.

### Parcialmente implementado
- Admin: existe visão geral e health check, mas sem receita, custo, margem, filtros por período ou país.
- Uso: agregado em `usage_daily`, sem eventos por sessão (`usage_events`) nem unidades faturáveis.
- QR: é permanente por slug, mas sem desativar/reativar/regenerar nem personalização (logo/textos/PDF).
- Autorização admin: já é validada no servidor, porém sem trilha de auditoria.

### Ausente
- Billing por completo: planos, preços multi-moeda, assinaturas, pagamentos, checkout.
- `PaymentProviderResolver`, `BillingService`, Efí (Pix) e Stripe (PagCar como cobradora).
- Webhooks com idempotência e proteção contra replay.
- Campos globais do comerciante (país, moeda, locale, fuso) e i18n da interface.
- Presença online/offline, fila de solicitações, aceitar/recusar, Web Push e PWA.
- `audit_logs`, política de retenção, exportação/exclusão de dados.

## 2. Plano de execução (por etapas, sem regressão)

**Etapa A — Dados globais**
Migração: campos `country`, `currency`, `locale`, `timezone`, `billing_status`, `stripe_customer_id` em `merchants`; tabelas `plans`, `plan_prices`, `merchant_subscriptions`, `payments`, `webhook_events`, `usage_events`, `audit_logs`, `merchant_qrcodes` (QR permanente, ativar/regenerar). GRANTs + RLS com isolamento por comerciante.

**Etapa B — Camada de billing**
`BillingService` e `PaymentProviderResolver` (país → provedor/moeda/preço), com interfaces `EfiProvider` e `StripeProvider`. Nenhuma regra de provedor no frontend.

**Etapa C — Webhooks**
`/api/public/webhooks/stripe` e `/api/public/webhooks/efi`: validação de assinatura, idempotência por `event_id`, `correlation_id`, registro e atualização transacional. Nunca confiar em `success_url`.

**Etapa D — QR permanente + sessões temporárias**
QR aponta para identificador público curto; cada scan cria sessão temporária imprevisível. Painel ganha desativar/reativar/regenerar e personalização.

**Etapa E — Atendimento**
Presença online/offline do comerciante, solicitações com atender/recusar, mensagem clara quando offline, PWA + Web Push com conteúdo mínimo.

**Etapa F — Medição e admin**
`usage_events` por sessão, limites por plano (minutos/dia, mês, duração, simultâneas), dashboard admin com receita, custo estimado configurável e margem, filtros por período e país, alertas de uso anômalo.

**Etapa G — Segurança, i18n e testes**
i18n (`pt-BR`, `en-US`, `es-ES`, `fr-FR`), timestamps em UTC, auditoria, retenção configurável, testes de isolamento entre comerciantes, rate limit, webhooks duplicados/inválidos e cenários BR/US/FR.

## 3. Credenciais necessárias (configuradas em secrets, nunca no chat)
- Azure: `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `AZURE_SPEECH_ENDPOINT` (ainda pendentes).
- Efí: client id, client secret, certificado, chave Pix, secret do webhook.
- Stripe: será usada a integração de pagamentos gerenciada da plataforma (sem colar chaves manualmente).

## 4. Decisão necessária antes de começar
As Etapas A–D dependem de Stripe e Efí. Stripe pode ser habilitado pela integração de pagamentos da plataforma; a Efí exige credenciais próprias da PagCar em secrets. Enquanto não houver credenciais, implemento a arquitetura completa (resolver, billing, webhooks, tabelas) em modo simulado, deixando apenas a chamada final ao provedor pendente.
