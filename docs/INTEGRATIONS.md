# Integrações (somente nomes de variáveis — nunca valores)

| Integração | Uso | Onde | Variáveis (nomes) | Estado |
|---|---|---|---|---|
| Azure Speech | Tradução de voz (único provedor) | `src/lib/core/communication/azure.server.ts`, `src/lib/azure.functions.ts` | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `AZURE_SPEECH_ENDPOINT` | Ativo [V código] |
| Stripe | Checkout de pacotes de minutos, Pix + cartão, BR e exterior | `src/lib/billing/providers/stripe*.server.ts`, webhook `src/routes/api/public/webhooks/stripe.ts` | `STRIPE_LIVE_API_KEY` (live, prioridade) → `STRIPE_SECRET_KEY` → `STRIPE_TEST_API_KEY` → chave antiga; `STRIPE_WEBHOOK_SECRET`; `STRIPE_PAYMENT_METHOD_CONFIGURATION_ID` | Chave live e webhook de produção configurados; pagamento real pendente [NV] |
| Efí Pix | Preservada, desativada | `src/lib/billing/providers/efi*.ts`, `gateway/`, webhooks `efi*.ts` | `EFI_*`, `GATEWAY_URL`, `GATEWAY_HMAC_SECRET` (credenciais só no gateway) | Desligada (`EFI_ROUTING_ENABLED=false`) |
| Lovable Cloud Auth | Login de comerciantes/admin | `src/integrations/supabase/*`, `src/start.ts` | geradas automaticamente | Ativo |
| IndexNow | Notificação de URLs a buscadores | `src/lib/seo/indexnow.ts`, `api/public/indexnow.ts` | `INDEXNOW_KEY`, `INDEXNOW_ENDPOINT`, `INDEXNOW_KEY_LOCATION` | [NV em produção] |
| Cron interno | Tarefas agendadas | `src/integrations/supabase/cron-auth.ts` | `LOVABLE_CRON_SECRET(_PREVIOUS)` | [NV] |
| Google Tag Manager | Tags de marketing | `src/routes/__root.tsx` | ID público GTM-P8LK6DLJ | Instalado [V] |
| Google Search Console | Verificação de domínio | `public/googlef9b8e973c2365389.html` | — | Configuração completa [NV] |
| Lovable Emails | Base compartilhada para e-mails do app; nenhum envio automático conectado | `src/lib/email-templates/`, `/lovable/email/transactional/preview` | `LOVABLE_API_KEY` (gerenciada), `LOVABLE_SEND_URL` | Preparada; `notify.touristtalk.com.br` aguardando verificação DNS [V 2026-10-24]; entrega pendente [NV] |
| Lovable Emails Auth | Seis e-mails de autenticação com marca TouristTalk e textos PT-BR | `src/routes/lovable/email/auth/{webhook,preview}.ts`, templates e `auth-styles.ts` | `LOVABLE_API_KEY` (gerenciada), `LOVABLE_SEND_URL` | Templates renderizados [V 2026-10-24]; publicação, DNS e entrega pendentes [NV] |

Regras: provedor de pagamento decidido apenas em `provider-resolver.ts`; webhooks em `/api/public/*` validam assinatura no handler; Stripe Connect **não** se aplica (sem contas conectadas).

### Segurança verificada em 2026-11-14
- Efí: `webhookHmacSecret` obrigatório no handler compartilhado, inclusive sufixos `/pix`; ausência ou prova incorreta retorna 401 antes de processar pagamentos. Allowlist permanece opcional como defesa adicional. Efí continua desativada.
- Azure: atendente atribuído à sessão precisa manter vínculo atual no mesmo estabelecimento para receber novas credenciais; remoção bloqueia novas emissões e operações pela autorização compartilhada. Token já emitido continua válido até expirar (540 segundos); não foi implementada revogação no provedor.
