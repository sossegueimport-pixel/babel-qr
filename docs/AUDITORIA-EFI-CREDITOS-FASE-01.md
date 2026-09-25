# AUDITORIA — EFÍ + CRÉDITOS — FASE 01 (somente leitura)

Status: auditoria concluída. **Nenhum código, tabela, flag ou segredo alterado.**
`PAYMENTS_ENABLED` e `REAL_PAYMENTS_ENABLED` permanecem desligadas.

## 1. Raiz financeira existente (reutilizar, não duplicar)

| Camada | Local | Estado |
|---|---|---|
| BillingService (único) | `src/lib/billing/billing.server.ts` | REUTILIZÁVEL |
| Server fns | `src/lib/billing.functions.ts` | REUTILIZÁVEL |
| Resolver BR→Efí/Pix, exterior→Stripe | `src/lib/billing/provider-resolver.ts` | REUTILIZÁVEL |
| Máquina de estados do pagamento | `src/lib/billing/payment-status.ts` | REUTILIZÁVEL |
| Modo controlado (sandbox/produção) | `src/lib/billing/payment-mode.ts` | REUTILIZÁVEL |
| Provider Efí | `src/lib/billing/providers/efi.server.ts` | REUTILIZÁVEL (já API Pix) |
| Cofre de credenciais Efí | `providers/efi-credentials.server.ts` | REUTILIZÁVEL |
| Normalizador de erros Efí | `providers/efi-errors.ts` | REUTILIZÁVEL |
| Webhook central (HMAC + IP + idempotência + conferência de valor) | `webhooks.server.ts`, rotas `api/public/webhooks/efi(.$).ts` | REUTILIZÁVEL |
| Pedido idempotente PENDING→PAID | `src/lib/core/orders/orders.server.ts` | REUTILIZÁVEL |
| CreditWallet + Ledger tipado | `core/credits/*`, `credit_grants`, `credit_transactions` | REUTILIZÁVEL |
| Pacotes (plans kind=pass + plan_prices) | `core/packages/*` | PARCIAL (faltam campos de custo/margem) |
| Custo por minuto | `src/lib/core/usage.ts` (`USAGE_COST_PER_MINUTE_CENTS`, padrão 2¢) | LEGACY — valor fixo não comprovado |

Não há SDK Gerencianet/`gn-api-sdk-node`/SDK Efí instalado, nem arquivos `.p12/.pem` no repositório.

## 2. Origem do erro 3500034 "[customer] é obrigatória"

Produzido pela **API de Cobranças** (`POST /v1/charge/{id}/pay` com `{payment:{pix:{}}}`), usada pela implementação anterior (ver `docs/AUDITORIA-BILLING-EFI.md`). Esse esquema exige `customer`.

O código atual **não usa mais** a API de Cobranças: `efi.server.ts` implementa só a **API Pix** (`POST /oauth/token → PUT /v2/cob/{txid} → GET /v2/loc/{id}/qrcode`), onde o devedor é opcional. Nenhuma ocorrência de `/v1/charge` em `src/`. Não há mistura das duas APIs. Correção por "customer" cego: **não necessária**.

## 3. `EFI_PIX_PROXY_URL` — ainda é necessário?

**Sim, por necessidade técnica comprovada.** A API Pix exige certificado mTLS em toda requisição (inclusive OAuth). O runtime de produção (Workers serverless) não permite `fetch` com certificado cliente. O SDK oficial Efí para Node depende de `https.Agent` com certificado, o que também não funciona nesse runtime. Logo:

- runtime atual → Workers edge, sem mTLS de saída
- SDK Efí Node → exige Node real com agente TLS → **incompatível**
- decisão → manter cliente HTTP atual + **proxy mTLS dedicado** (container/VPS) que guarda o certificado.

Não há proxy legado a remover: o proxy ainda não existe.

## 4. Credenciais (apenas estado)

| Item | Estado |
|---|---|
| EFI_CLIENT_ID | CONFIGURED (ambiente não confirmado) |
| EFI_CLIENT_SECRET | CONFIGURED |
| EFI_PIX_KEY | CONFIGURED |
| EFI_WEBHOOK_SECRET (HMAC) | CONFIGURED |
| Certificado produção / homologação | MISSING |
| Credenciais separadas de homologação | MISSING |
| EFI_PIX_PROXY_URL / EFI_PIX_PROXY_TOKEN | MISSING |
| EFI_ENVIRONMENT | MISSING (padrão = production no código) |
| Config Efí no banco (`admin_settings`) | MISSING (usa só variáveis) |

Consequência: hoje nenhum Pix pode ser gerado — a etapa "OAuth" falharia com `pix_proxy_not_configured`.

## 5. Dados existentes (preservar)

- Pacotes ativos (`plans` kind=pass): 1 · preços BR: 4
- Pedidos: 1 · pagamentos históricos: 5 (época Cobranças) · `payment_events`: 0 · `webhook_events`: 25
- Créditos concedidos: 0 · lançamentos no ledger: 0

Nenhum desses registros deve ser apagado.

## 6. Flags

`PAYMENTS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REFERRALS_ENABLED`: desligadas (padrão).
Observação: `TRANSLATION_ENABLED` está **ligada** no banco (fora do domínio financeiro; não alterado).

## 7. Classificação

**B — PARCIALMENTE REUTILIZÁVEL.** Toda a raiz (Billing, Order, Wallet, Ledger, webhook) fica. A integração Efí já está no contrato correto; faltam infraestrutura e configuração, não reescrita.

## 8. Lacunas para as próximas etapas (sem executar)

1. Proxy mTLS + certificado de homologação, e depois de produção.
2. Diagnóstico Efí isolado no Admin: credentials → certificate → OAuth → cob → loc → QR → copia-e-cola → consulta txid (PASS/FAIL, sem segredos).
3. Configuração de custo editável pelo admin (`provider_cost_per_audio_minute`, texto, áudio de saída, custo efetivo, margem alvo/mínima, moeda), substituindo o valor fixo de `usage.ts`.
4. Pacotes com preço/min, custo, lucro e margem calculados no servidor; trava de margem mínima com override auditado.
5. Escada inicial como **dados editáveis**: 100 min R$30 · 300 min R$81 · 500 min R$120 · 1.000 min R$210.
6. Página de pagamento Pix com consulta de status; conciliação por consulta de txid.
7. Painel do usuário (saldo/histórico) e Admin financeiro.

## 9. Sequência de liberação acordada

auditoria (esta) → validação pelo responsável → sandbox Efí → Pix real de baixo valor → só então `PAYMENTS_ENABLED` para usuários.
