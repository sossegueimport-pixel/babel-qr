# FASE 03 — Efí Pix / Gateway mTLS

Autorização: `AUTORIZAÇÃO_-_FASE_03_EFI_PIX_GATEWAY_mTLS_pasted.txt` (17 itens). Somente homologação. `PAYMENTS_ENABLED` e `REAL_PAYMENTS_ENABLED` permanecem false. Não tocar em Azure/tradução, conversação, auth, RBAC, Jev, PWA, SEO nem Stripe. Os 6 avisos antigos de segurança serão apenas registrados, não corrigidos.

## 1. Segredos fora do painel administrativo

Hoje `Client ID`/`Client Secret`/certificado podem ser gravados em `provider_credentials` pelo cartão Efí do Admin. Isso será removido:

- `src/lib/billing/providers/efi-credentials.server.ts`: Client ID, Client Secret e certificado passam a vir **somente** de variáveis de ambiente/secret store do servidor. O banco deixa de ser fonte para esses campos.
- Cartão Efí do Admin (`src/components/admin/*`): remove os campos de Client ID/Secret/certificado. Mantém somente configuração comercial (chave Pix, ambiente, URL do app, HMAC do webhook, allowlist de IP). O painel passa a exibir apenas status: `EFI_SANDBOX: CONFIGURED/NOT CONFIGURED`, `CERTIFICATE: CONFIGURED/NOT CONFIGURED`, `EFI_PRODUCTION: NOT CONFIGURED` — nunca valores, nem mascarados, dos segredos de infraestrutura.
- Migração de limpeza: remover Client ID/Secret/certificado eventualmente gravados em `provider_credentials.config` (sanitize da coluna, preservando chave Pix e demais configurações comerciais).

## 2. Efí mTLS Gateway (componente novo, separado)

Serviço mínimo e stateless em `gateway/` (pasta própria no repositório, fora do bundle do app), pronto para deploy em container (Node 22 + Hono). Ele NÃO é PaymentService, wallet, ledger nem banco — só termina mTLS e repassa operações fechadas.

- **Superfície fechada** (sem proxy genérico, sem URL arbitrária):
  - `POST /oauth/token` (interno) → token Efí
  - `POST /pix/charges` → `PUT /v2/cob/{txid}` (schema fechado: txid, amountCents, planName)
  - `GET /pix/charges/:txid` → `GET /v2/cob/{txid}`
  - `GET /pix/charges/:txid/qrcode` → `GET /v2/loc/{id}/qrcode`
- **Autenticação TouristTalk → Gateway**: HMAC-SHA256 por requisição (segredo compartilhado `EFI_PIX_PROXY_TOKEN`), com timestamp (janela ±5 min), nonce anti-replay em memória, correlation ID, rate limiting e logs sanitizados (nunca certificado, chave privada, segredos ou payload sensível).
- **Certificado**: somente em secret/environment do gateway (`EFI_CERTIFICATE_HML` em PEM base64), carregado em memória no boot; nunca em arquivo público, banco, log ou resposta.
- **Ambientes**: gateway desta fase fala apenas com `pix-h.api.efipay.com.br` (homologação). Produção bloqueada por configuração explícita ausente.

## 3. App TouristTalk → Gateway

- `src/lib/billing/providers/efi.server.ts`: `pixFetch` passa a assinar cada chamada com HMAC (timestamp + nonce + correlation ID) em vez de apenas enviar o token. Nenhuma regra financeira muda; o app continua determinando txid, valor e minutos.
- Nada no browser fala com o gateway.

## 4. Testes (sem wallet, sem compra real)

- Testes unitários do gateway: autenticação HMAC (aceita assinatura válida, rejeita inválida/expirada/replay), schemas fechados, rate limit, sanitização de log.
- Testes do app: assinatura gerada corretamente, falha fechada quando `EFI_PIX_PROXY_URL` ausente (já coberto), regressão dos 217 testes existentes.
- Checklist de homologação real (OAuth, mTLS, criar/consultar Pix, QR, copia-e-cola) fica documentado como NOT TESTED até o gateway estar implantado e as credenciais de homologação existirem — depende de você.

## 5. Webhook

Não modificar o webhook existente. Apenas documentar no relatório o mecanismo atual (HMAC na URL + allowlist de IP + idempotência) e os pontos a validar contra a documentação Efí antes de produção.

## 6. Entrega

- `docs/IMPLEMENTACAO-EFI-MTLS-GATEWAY-FASE-03.md`: arquitetura, ambiente, armazenamento do certificado, autenticação, endpoints, testes executados com PASS/FAIL, evidências sanitizadas, e o registro (sem correção) dos 6 avisos antigos de segurança com severidade e componentes afetados.
- Validação: `bunx tsgo --noEmit` limpo + `bun test` sem falhas.
- Nada publicado; nenhum pagamento ativado.
