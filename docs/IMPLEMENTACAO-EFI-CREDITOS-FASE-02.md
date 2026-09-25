# FASE 02 — Efí Pix / Créditos — evidências

`PAYMENTS_ENABLED` e `REAL_PAYMENTS_ENABLED`: desligadas. Stripe, tradução, auth, SEO: não alterados.

## 1. Teste de mTLS no runtime (executado)

Método: motor oficial do runtime de produção (workerd via Miniflare 4, `nodejs_compat`), contra `https://client.badssl.com/` — endpoint público que devolve **400 sem certificado cliente e 200 com**. Controle com curl + certificado: **200**.

| Tentativa dentro do runtime | Resultado |
|---|---|
| `fetch()` (não aceita certificado) | 400 |
| `node:https.request({ cert, key })` | 400 — opção ignorada |
| `node:tls.connect({ cert, key })` | 400 — opção ignorada |

Conclusão: o runtime **não apresenta certificado cliente**. A única forma nativa (binding `mtls_certificates`) exige subir o certificado na conta de hospedagem e declará-lo na configuração do deploy, o que este projeto não controla.

- runtime atual → workerd (Workers), nodejs_compat
- suporte a mTLS cliente → **FAIL** (evidência acima)
- SDK oficial `sdk-node-apis-efi` → usa `https.Agent` com certificado → mesma limitação, **incompatível**; não instalado
- armazenamento seguro do certificado → possível (secret/admin_settings), mas inútil sem mTLS
- resultado → direção A (TouristTalk → Efí) exige o menor componente mTLS externo

## 2. Direções separadas

- **A — TouristTalk → API Pix:** proxy mTLS necessário. Proposta mínima: um serviço sem estado que só repassa `/oauth/token` e `/v2/*` para a Efí anexando o certificado, autenticado por `EFI_PIX_PROXY_TOKEN`, sem banco, sem regra de negócio (não é um segundo PaymentService). O cliente HTTP já existe em `efi.server.ts`. **Não criado** — aguarda aprovação.
- **B — Efí → webhook:** a Efí permite cadastrar webhook sem mTLS (`x-skip-mtls-checking: true`) desde que haja HMAC na URL + allowlist de IP, já implementados em `webhooks.server.ts`. **Não precisa de proxy.**

## 3. Credenciais — nomes canônicos (sem duplicar)

Homologação pode ser salva pelo cartão Efí do Admin (já existente, guardada só no servidor). Para o proxy, o certificado fica **no proxy**, não no app.

| Item | Estado |
|---|---|
| Client ID/Secret de homologação | MISSING |
| Certificado de homologação (no proxy) | MISSING |
| Chave Pix de homologação | MISSING (EFI_PIX_KEY atual é de produção/indefinida) |
| EFI_PIX_PROXY_URL / EFI_PIX_PROXY_TOKEN | MISSING |

## 4. Painel Admin (implementado)

`src/components/admin/PricingAdminCard.tsx` + `getPricingAdmin` / `updatePricingConfig` / `savePackageAdmin` em `admin.functions.ts`.
- Custo efetivo/min, margem alvo e mínima em `admin_settings.cost_estimates` (mesma chave, campos antigos preservados). Sem custo informado, a margem aparece "—" (nada inventado).
- Economia calculada no servidor (`src/lib/core/packages/pricing.ts`): preço/min, custo, lucro bruto, margem sobre receita.
- Pacote ativo abaixo da margem mínima: bloqueado, ou override com motivo (≥10 caracteres) registrado em `audit_logs` como `PACKAGE_SAVED_MARGIN_OVERRIDE`.
- Pacotes iniciais editáveis: 100 min R$30 · 300 min R$81 · 500 min R$120 · 1.000 min R$210 (validade 87.600 h ≈ sem expiração comercial).

## 5. Painel do usuário

Mesma carteira nos dois modos; adicionados "Últimas compras" e "Últimos consumos" (somente leitura).

## 6. Resultado

| Item | Resultado |
|---|---|
| Runtime | workerd (Workers) + nodejs_compat |
| SDK Efí | nenhum; oficial incompatível com o runtime |
| mTLS direto | FAIL (evidência) |
| Certificado carregável e usado no runtime | FAIL |
| OAuth / Criar Pix / Consultar / QR | NOT TESTED — dependem do proxy e da homologação |
| Webhook | NOT TESTED (proxy não necessário) |
| Proxy necessário | YES (só para A) |
| CreditWallet preservada | PASS (não alterada; 0 lançamentos antes/depois) |
| Histórico preservado | PASS (5 pagamentos, 25 eventos Efí) |
| Painel Admin | PASS (typecheck + testes de regra); sem teste visual logado |
| Dashboard usuário | PASS (typecheck); sem teste visual logado |
| Regressão tradução / Auth | PASS por testes automáticos (221/221) — código não tocado |
| Regressão SEO | PASS (/, /communicate, robots, sitemap, /pricing = 200; arquivos não tocados) |
