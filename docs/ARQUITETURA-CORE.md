# TouristTalk — Arquitetura CORE

Uma única raiz. Um único CORE. Módulos são **configuração**, não plataformas novas.

```
TOURISTTALK
├── CORE
│   ├── Identity/Auth        src/integrations/supabase/*, src/routes/auth.tsx
│   ├── Authorization        src/lib/core/rbac.ts        + RLS no banco
│   ├── Organizations        src/lib/merchants.functions.ts
│   ├── Memberships          src/lib/team.functions.ts
│   ├── Sessions             src/lib/sessions.{functions,server}.ts
│   ├── Entitlements         src/lib/core/entitlements.ts
│   ├── Billing              src/lib/billing/billing.server.ts
│   ├── Usage                src/lib/core/usage.ts + usage_events/usage_ledger
│   ├── Audit                tabela audit_logs
│   ├── Security             src/lib/core/{errors,rate-limit,resilience}.ts
│   ├── Configuration        src/lib/languages.ts, admin_settings, platform_countries
│   ├── Connectivity         src/lib/core/connectivity.ts (online first / local)
│   └── Offline              src/lib/core/offline/{license,device,packages,sync}.ts
├── COMMUNICATION            src/lib/core/communication/* (service + provider)
│   └── LOCAL                src/lib/core/communication/local/* (Wi-Fi, Direct, BT)
├── TRANSLATION              src/lib/core/translation/* (Azure online | provider offline)
├── ACCESS (QR/Links)        src/lib/core/qr.ts, routes /q/$code, /t/$slug
├── ATTENDANCE               src/lib/{support.functions,dispatch.server,attendant.*}.ts
├── BILLING PROVIDERS        src/lib/billing/providers/{stripe,efi}.server.ts
├── LANGUAGE PROVIDERS       src/lib/core/communication/azure.server.ts
└── MODULES (segmentos)      src/lib/niches.ts + components/site/NichePage.tsx
```

Complemento obrigatório: `docs/ARQUITETURA-OFFLINE.md` (Online First + Offline Contingency).


## Fluxos de decisão únicos

```
Requisição → sessão autenticada → Membership → Organization → RBAC → RLS → Recurso
QR (código opaco) → resolveQr (estado/expiração/replay) → contexto → sessão
Pagamento confirmado (webhook validado) → Entitlement → canStartSession → sessão permitida
Aplicação → CommunicationService → CircuitBreaker → AzureProvider
Aplicação → BillingService → resolvePaymentProvider → Stripe | Efí
```

## Regras invioláveis

1. **Anti-hidra**: antes de criar serviço, tabela, endpoint, componente ou fluxo, verificar se o CORE já resolve. Se sim, reutilizar; se não, criar genérico e parametrizado por contexto.
2. Um segmento (hotel, restaurante, aeroporto, táxi, evento, turista individual) é `context = <segmento>`, nunca uma nova implementação.
3. Nenhum módulo duplica autenticação, usuários, sessões, pagamentos, QR, tradução, segurança, autorização ou consumo.
4. Autorização nunca confia em `organization_id`, `user_id`, `role` ou `session_id` vindos do cliente; o servidor resolve o contexto.
5. Segredos existem apenas em variáveis privadas do servidor. Nunca em código, frontend, QR, HTML ou logs.
6. Preços, planos, moedas e idiomas são configuração de backend; nunca hardcode no frontend.
7. Webhooks só produzem efeito após assinatura válida + registro idempotente em `webhook_events`.
8. Erro ao usuário é sempre mensagem amigável (`toSafeMessage`); o detalhe técnico vai só para o log estruturado.
9. Conversa não é armazenada para faturar: a medição usa duração, idiomas e provedor.
10. Toda ação sensível passa pela camada única de rate limit (`RATE_LIMITS`).

## Onde encaixar cada novidade

| Necessidade | Lugar certo | Nunca criar |
|---|---|---|
| Novo segmento | entrada em `niches.ts` + `context` | `HotelTranslationService` |
| Novo tipo de QR | novo `QrType` em `core/qr.ts` | `TaxiQRCode` |
| Novo meio de pagamento | novo provider em `billing/providers` | lógica de pagamento em rota |
| Novo motor de fala | novo provider em `core/communication` | chamada direta ao fornecedor em componente |
| Nova regra de uso | `core/entitlements.ts` / `core/usage.ts` | verificação solta na UI |
| Comunicação sem Internet | novo transport em `communication/local` | `BluetoothTranslationService` |
| Motor offline de tradução | `OfflineTranslationProvider` em `core/translation` | motor chamado direto da tela |
| Direito de uso offline | `OfflineEntitlement` + licença assinada | `if (offline) allow` |

## Testes

`bun run test` — RBAC e isolamento multi-tenant, QR (expiração/replay/dado sensível), entitlements, roteamento de billing, medição de uso, tratamento de erros, rate limiting, resiliência e varredura de segredos.
