# FASE 0 — Auditoria da raiz de Billing / Efí / Carteira

Status: auditoria concluída, **nenhum código alterado**.

## 1. Mapa da raiz existente (não duplicar)

```
AUTH        src/integrations/supabase/auth-middleware.ts  (requireSupabaseAuth)
   ↓
ACCOUNT     src/lib/account.functions.ts · src/lib/core/account/mode.ts|mode.server.ts
   ↓
MODE/ROLE   src/lib/core/rbac.ts · resolveMerchantContext (core/entitlement.server.ts)
   ↓
BILLING     src/lib/billing/billing.server.ts  → BillingService (ÚNICO)
            src/lib/billing/provider-resolver.ts (BR→efi/pix, resto→stripe/card)
            src/lib/billing/payment-status.ts   (máquina de estados)
            src/lib/billing.functions.ts        (server fns expostas ao app)
   ↓
ORDER       src/lib/core/orders/orders.server.ts (openOrder/attachPayment/
            findOrder/markOrderPaid/markOrderStatus) — idempotente
   ↓
PAYMENT     tabela payments + providers:
            src/lib/billing/providers/efi.server.ts
            src/lib/billing/providers/stripe.server.ts
            src/lib/billing/providers/efi-credentials.server.ts (cofre único)
            src/lib/billing/providers/efi-errors.ts (normalizador — FASE 26 já existe)
            webhook: src/lib/billing/webhooks.server.ts
                     src/routes/api/public/webhooks/efi.ts e efi.$.ts
                     src/routes/api/public/webhooks/stripe.ts
   ↓
ENTITLEMENT src/lib/core/entitlement.server.ts (resolveBillingSource, assertCapability)
   ↓
WALLET      src/lib/core/credits/wallet.ts + credits.server.ts
            (credit_grants / credit_usage — segundos, não minutos)
   ↓
CAPABILITIES src/lib/core/capabilities.ts (CAN_CREATE_QR, CAN_USE_TRANSLATION, …)
   ↓
QR          src/lib/core/qr.ts · src/lib/qrcodes.functions.ts
TRANSLATION src/lib/core/translation/service.ts · src/lib/sessions.server.ts
OFFLINE     src/lib/core/offline/*
```

Conclusão anti-Hydra: **todos os serviços da instrução já existem**. Nada de
`BillingService2`, `EfiService2`, `CreditService2`. O trabalho é corrigir e
completar, não recriar.

Lacunas reais (a completar, não a duplicar):
- não há página própria de pagamento (`/pagamento/<token>`) — hoje o Pix volta
  no retorno da server fn, sem rota dedicada nem polling de status;
- não há tabela `payment_events` (idempotência do webhook hoje se apoia em
  `webhook_events` + `orders.status`);
- não há tela de "Diagnóstico Efí" no painel Admin (FASE 25);
- a compra é sempre `mode: "merchant"`; falta o caminho de compra do modo
  Turista;
- alertas de saldo (10/5/1 min) não existem na interface.

## 2. Qual API e qual endpoint estamos usando hoje

Estamos na **API de Cobranças**, não na API Pix.

| Item | Valor atual |
|---|---|
| API | Cobranças (`cobrancas.api.efipay.com.br` / `cobrancas-h…`) |
| Auth | `POST /v1/authorize`, Basic client_id:client_secret, sem mTLS |
| Criar cobrança | `POST /v1/charge` (body: `items[]` + `metadata`) |
| Gerar Pix | `POST /v1/charge/{id}/pay` (body: `{ payment: { pix: {} } }`) |
| Consultar | `GET /v1/charge/{id}` |
| Notificação | `GET /v1/notification/{token}` |
| Webhook | `POST /api/public/webhooks/efi(/*)` |

A **API Pix** (`pix.api.efipay.com.br`, `PUT /v2/cob/{txid}`, escopos
`cob.write`/`cob.read`/`webhook.write`) exige **certificado mTLS P12/PEM em
toda requisição, inclusive no OAuth** — confirmado na documentação da Efí.

## 3. Diagnóstico do erro atual

```
API:               Cobranças
Endpoint:          POST /v1/charge/{id}/pay   (candidato primário)
                   POST /v1/charge            (candidato secundário)
Método:            POST
Ambiente:          production
HTTP:              400
Efí code:          3500034
error:             validation_error
error_description: A propriedade [customer] é obrigatória.
Payload enviado:   { "payment": { "pix": {} } }
```

Causa: o schema Pix da **API de Cobranças** exige o objeto `customer`
(pagador). O código atual nunca envia `customer` — confirmado por busca em
`src/lib/billing` (nenhuma ocorrência fora do Stripe). Não é erro de escopo
nem de credencial.

Correções proibidas: `customer: {}`, CPF fictício, e-mail fictício.

## 4. Bloqueio técnico que exige decisão de produto

O runtime de produção é serverless (Cloudflare Workers). `fetch` nesse runtime
**não suporta certificado cliente mTLS**. Portanto:

- **API Pix `/v2/cob` não é executável neste runtime** sem um proxy mTLS
  hospedado fora (VPS/container próprio).
- A API de Cobranças funciona hoje, mas exige dados reais do pagador
  (`customer`: nome + CPF/CNPJ), que o TouristTalk ainda não coleta.

As duas saídas são legítimas; a escolha muda o formulário de checkout e a
infraestrutura. Ver pergunta enviada ao responsável antes de codificar a
FASE 2 em diante.
