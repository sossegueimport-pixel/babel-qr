<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Ler `PROJECT_CONTEXT.md` antes de qualquer tarefa e atualizá-lo (e docs ligados) ao concluir, seguindo o procedimento no fim do arquivo. Why: referência viva evita reconstruir contexto e decisões erradas.

## Regra anti-hidra (TouristTalk — obrigatória)

Antes de criar qualquer serviço, componente, tabela, endpoint, função ou fluxo,
verificar se já existe capacidade equivalente no CORE (`src/lib/core/*`,
`src/lib/billing/*`, `src/lib/sessions.*`). Se existir, reutilizar. Se não
existir, criar de forma genérica e parametrizada por `context`.

Nunca criar implementação específica de segmento (hotel, restaurante,
aeroporto, táxi, evento) quando a capacidade puder pertencer ao CORE.
Arquitetura e regras completas: `docs/ARQUITETURA-CORE.md`.
Auditoria da Fase 1: `docs/AUDITORIA-FASE-1.md`.

Online First + Offline Contingency: `docs/ARQUITETURA-OFFLINE.md`. Comunicação local
sempre via `LocalCommunicationService` (nunca Bluetooth direto) e tradução sempre via
`TranslationService` (Azure online | provider offline). Uso offline exige licença assinada.
- Efí Pix: Client ID/Secret/certificado vivem só no gateway `gateway/` (HMAC anti-replay, protocolo em `efi-gateway-protocol.ts`); o app nunca os lê. Why: runtime do app não faz mTLS e segredos não pertencem ao painel.
- Roteamento de provedor de pagamento é decidido só em `src/lib/billing/provider-resolver.ts` (MVP: Stripe para BR e exterior; `EFI_ROUTING_ENABLED=false` mantém Efí preservada). Why: um único ponto de decisão evita billing duplicado.
- Custo, margem, preço mínimo seguro e preço recomendado são calculados só em `src/lib/core/packages/pricing.ts`; publicar preço exige confirmação do admin (`decidePriceApplication`). Why: recalcular não pode alterar preço público sozinho.
- Elegibilidade dos minutos gratuitos é decidida só em `src/lib/core/trial/policy.ts`, por sinais objetivos; risco auxiliar (Jev) no máximo manda para revisão. Why: IA nunca é autoridade e saldo comprado é imune.
- Intérprete de bolso usa Gemini via Lovable AI Gateway somente em src/lib/core/communication/pocket*.ts; o atendimento por QR continua só Azure. Why: exceção autorizada pelo usuário, isolada para não contaminar o fluxo existente.
- App emails use only the shared scaffolded sendTemplateEmail helper from feature-specific server handlers; never create email queues, tables or generic send endpoints. Why: managed delivery owns retries, suppression and unsubscribe, avoiding duplicated infrastructure.
- Authentication emails retain the official managed auth handler and all six action types, with email-safe styling shared in auth-styles.ts. Why: branding must not duplicate verification or affect account access.
- Partes opcionais da tela (widgets, chat) ficam dentro de `ErrorBoundary` (`src/components/ErrorBoundary.tsx`). Why: falha de um widget nunca pode deixar a página em branco.
- Vitrine pública vive em src/lib/directory/* e merchant_listings; moderação (moderation_status) só por admin. Why: módulo isolado do fluxo de tradução e cobrança.
- Keep page-specific SEO metadata in leaf head() declarations and document language in the root shell's pathname mapping. Why: this avoids duplicate canonical/share tags and preserves localized crawler output.
- Model segment-specific editorial context as bilingual data consumed by the existing NichePageView and LLM summaries; keep operational capabilities in CORE. Why: new marketing segments must not duplicate service or payment flows.
- Derive cross-segment navigation from NICHES with shared bilingual labels. Why: every segment links to existing canonical pages without duplicate routes or catalogs.
- Validate invite keys through CORE and use equality filters, never interpolated query syntax. Why: invite capabilities must not select unrelated records.
- Require a current merchant membership for assigned attendants in the shared session authorization gate. Why: removing a team member must revoke future session credentials and operations.
- Reject Efí webhooks without a configured authentication secret in the shared handler. Why: optional network checks cannot authorize payment changes.
- Use *.vitest.ts for suites requiring Vitest-specific module mocks. Why: the legacy Bun test runner must not execute incompatible mocking APIs.
