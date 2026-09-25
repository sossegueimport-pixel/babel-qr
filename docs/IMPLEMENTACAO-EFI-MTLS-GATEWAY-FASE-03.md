# FASE 03 — Efí mTLS Gateway (homologação)

`PAYMENTS_ENABLED=false`, `REAL_PAYMENTS_ENABLED=false`. Tradução/Azure, Conversation, áudio, Auth, RBAC, Jev, PWA, SEO e Stripe não tocados. 5 pagamentos, 25 eventos Efí, CreditWallet e CreditLedger preservados. CreditWallet **não** conectada ao gateway.

## Arquitetura

```text
Browser → TouristTalk backend (PaymentService, preço/pacote server-side)
        → HMAC anti-replay → Efí mTLS Gateway (OAuth interno + certificado)
        → pix-h.api.efipay.com.br
```

- Gateway: `gateway/server.ts` (Node 22, sem dependências, `node:https` com `pfx`/`cert`). Contêiner: `gateway/Dockerfile`.
- Protocolo único compartilhado: `src/lib/billing/providers/efi-gateway-protocol.ts`.
- Cliente do app: `src/lib/billing/providers/efi.server.ts`.
- Stateless: só cache em memória de token OAuth, nonces e rate limit. Sem banco, sem regra financeira.

## Os quatro ajustes

1. **Sem `/oauth/token` externo.** OAuth e cache do token são internos; o token nunca sai do gateway.
2. **Client ID, Client Secret e certificado só no gateway.** Removidos do app, do painel e do banco (migração limpou `provider_credentials.config`; restam chave Pix, ambiente, URL, HMAC do webhook e allowlist).
3. **Minimização.** A criação envia só `{txid, amountCents, pixKey}`; `planName`/`solicitacaoPagador` removidos. Schema fechado: campo desconhecido → 400. O QR é obtido pelo txid; o gateway resolve a location internamente.
4. **HMAC anti-replay.** `HMAC-SHA256(METHOD\nPATH\nTIMESTAMP\nREQUEST_ID\nSHA256(BODY))`; janela ±5 min; requestId reutilizado → 401; comparação em tempo constante; rate limit 60/min por IP; body ≤ 4 KB; query string recusada; cabeçalho `Origin` ou `OPTIONS` → 403 (nada de navegador); sem URL arbitrária.

## Endpoints (fechados)

| Método | Caminho | Efí |
|---|---|---|
| GET | `/v1/health` | nenhum (status: ambiente, credenciais, certificado) |
| POST | `/v1/pix/charges` | `PUT /v2/cob/{txid}` |
| GET | `/v1/pix/charges/{txid}` | `GET /v2/cob/{txid}` |
| GET | `/v1/pix/charges/{txid}/qrcode` | `GET /v2/cob/{txid}` → `GET /v2/loc/{id}/qrcode` |

Respostas sanitizadas (txid, status, valor, location, criação, expiração; QR). Erros Efí reduzidos a `code`/`message`.

## Segredos e ambientes

| Onde | Nome | Conteúdo |
|---|---|---|
| Gateway | `EFI_ENVIRONMENT` | `homologation` (qualquer outro valor encerra o processo) |
| Gateway | `EFI_CLIENT_ID`, `EFI_CLIENT_SECRET` | credenciais de homologação |
| Gateway | `EFI_CERTIFICATE_P12_BASE64` (ou `_PEM_BASE64`) + `EFI_CERTIFICATE_PASSPHRASE` opcional | certificado de homologação; apagado do ambiente do processo após carregar |
| Gateway | `GATEWAY_HMAC_SECRET` | ≥ 32 caracteres |
| App | `EFI_PIX_PROXY_URL`, `EFI_PIX_PROXY_TOKEN` (= `GATEWAY_HMAC_SECRET`) | endereço e segredo do gateway |
| App (painel) | chave Pix | comercial |

Host da Efí fixo em homologação no código do gateway: impossível usar credencial sandbox contra produção. Painel mostra apenas `GATEWAY / EFI_SANDBOX / CERTIFICATE / EFI_PRODUCTION: CONFIGURED | NOT CONFIGURED`, lidos do health assinado, e alerta se o ambiente do gateway divergir do app.

Logs do gateway: JSON com correlationId, evento, status HTTP ou motivo. Nunca corpo, cabeçalhos, token, chave Pix ou certificado.

## Webhook (não modificado)

`/api/public/webhooks/efi(/pix)`: HMAC na URL (comparação em tempo constante) + allowlist opcional de IPs Efí + idempotência por `endToEndId` + valor conferido com o pedido antes do crédito. Cadastro na Efí sem mTLS (`x-skip-mtls-checking`). A validar antes de produção: cadastro real do webhook em homologação e recebimento de um evento.

## Testes

| Item | Resultado |
|---|---|
| Typecheck | PASS |
| Testes automáticos | PASS — 227/227 (6 novos: assinatura válida, adulteração de body/path/método, segredo errado, janela, replay, schema fechado, app assina e não envia planName nem credenciais) |
| Gateway local sem assinatura | PASS — 401 `unauthorized` |
| Gateway local com `Origin` | PASS — 403 `forbidden` |
| Gateway auth (implantado) | NOT TESTED — gateway não implantado |
| Certificate/mTLS | NOT TESTED — certificado de homologação ausente |
| Efí OAuth | NOT TESTED |
| Create Pix | NOT TESTED |
| Query Pix | NOT TESTED |
| QR/Copia e Cola | NOT TESTED |

**Gate não concluído.** Testes unitários não substituem os PASS reais. Bloqueios: (1) implantar o contêiner num serviço de contêiner com HTTPS; (2) credenciais e certificado de homologação no secret store do gateway; (3) `EFI_PIX_PROXY_URL` e `EFI_PIX_PROXY_TOKEN` no app; (4) chave Pix de homologação no painel.

## Avisos antigos de segurança (apenas registrados)

Anteriores a esta fase, não corrigidos:
- RLS habilitado sem política — INFO, 2 tabelas (acesso só pelo servidor).
- Função SECURITY DEFINER executável por usuários logados — WARN, 4 funções.
