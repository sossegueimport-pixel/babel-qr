# PROJECT_CONTEXT — TouristTalk

Ponto de entrada para qualquer pessoa ou agente que retome o trabalho.
Legenda de confiança: **[V]** verificado no código/testes na data indicada ·
**[NV]** não verificado (declarado em conversa/docs, sem prova técnica) ·
**[P]** plano futuro. Última verificação: 2026-10-26. Página /modo-viagem (QR primordial, offline 7/15 dias, indicação em dias offline — recursos offline/indicação ainda em implantação).

## 1. Identidade
- Plataforma de comunicação/tradução de voz em tempo real para turismo, acessada por QR Code. Domínio: touristtalk.com.br. Contato público: contato@pagcar.com.br. [V]
- Usuários: turista (sem login para entrar por QR) e comerciante/atendente (conta com modos Turista/Comerciante, equipe, pontos de atendimento). Admin da plataforma controla flags, preços e custos. [V]
- Tradução **exclusivamente** Azure Speech (Live Interpreter). Proibido OpenAI/GPT/Azure OpenAI. Credenciais nunca no navegador. [V: SDK `microsoft-cognitiveservices-speech-sdk`, token emitido no servidor]
- Idiomas iniciais: pt-BR, en-US, es-ES. [V]

## 2. Estado atual (resumo)
| Área | Estado |
|---|---|
| Build / tipos | `bunx tsgo --noEmit` limpo [V 2026-10-13] |
| Testes | 251 passando, 0 falhas, 29 arquivos [V 2026-10-13] |
| Site público multilíngue + SEO (66 URLs no sitemap, hub de eventos, páginas de atendimento) | Implementado [V código]; publicação do hub de eventos [NV] |
| Compra de pacotes de minutos (Stripe Checkout, Pix + cartão) | Implementado, flags ligadas, **chaves em modo teste** [NV: valores das flags no banco] |
| Efí Pix | Preservada e **desativada** (`EFI_ROUTING_ENABLED=false`) [V] |
| Conversação bilateral | Máquina de estados e servidor autoritativo implementados [V]; aceite com dois navegadores reais **pendente** [NV] |
| Offline | Arquitetura e licença implementadas [V]; uso real em campo [NV] |
| GTM GTM-P8LK6DLJ | Instalado em `__root.tsx` [V] |
| E-mails | Base Lovable Emails + seis templates de autenticação PT-BR com marca TouristTalk [V 2026-10-24]; domínio notify.touristtalk.com.br em verificação DNS; entrega ainda [NV]; sem gatilhos de e-mails do app |
| Atendimento remoto — segmentos | /airbnb reutiliza NichePageView; Home conectada, respostas diretas PT/EN e sitemap com 91 URLs [V 2026-11-14 local]; publicação pendente |
| Navegação cruzada dos segmentos | Oito páginas existentes conectadas por atalhos e cartões PT/EN; quatro cenários clicáveis e catálogo /solucoes [V Chromium 2026-11-14]; publicação pendente |
| Segurança — quatro alertas selecionados | Convites sem interpolação, Efí rejeita webhook sem segredo, atendente removido não renova credenciais [V 2026-11-14 testes]; publicação pendente |
| Segurança — 14 alertas (dez/2026) | Pedidos de atendimento só mudam pelo servidor; sessões checadas por pedido/local/atendente; convites nunca criam dono; checkout só retorna ao próprio site; IA do assistente só para contas (visitante recebe resposta fixa) [V 2026-12-05 testes]; publicação pendente |
| SEO — metadados | 89 URLs públicas entregam título/descrição únicos, Open Graph, Twitter card e idioma no HTML [V 2026-10-25]; ajustes desta tarefa aguardam publicação |
| Primeira campanha de anúncios | Preparação: cadastros gratuitos de comércios brasileiros em cidades com turistas estrangeiros; pesquisa salva em Files; canal/cidades finais pendentes. Google Ads e Facebook/Instagram sem conexão [V leitura de status 2026-10-27]; nenhum gasto iniciado |

Detalhes de pendências: [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md) · Problemas: seção 11.

## 3. Arquitetura
- TanStack Start v1 (React 19, SSR, Vite 7) em edge worker; Tailwind v4 via `src/styles.css`; shadcn/Radix; TanStack Query; Zod. [V]
- Backend: Lovable Cloud (Postgres + Auth + Realtime). Lógica interna via `createServerFn`; webhooks em `src/routes/api/public/*`. [V]
- Gateway Efí mTLS separado em `gateway/` (Cloud Run, HMAC anti-replay). [V código; deploy NV]
- Cadeia de autorização: AUTHENTICATED → ROLE/MODE → ACCOUNT/CONTEXT → ENTITLEMENT → CAPABILITY → FEATURE FLAG → RESOURCE. Servidor é a fonte de verdade.
- Documentos de arquitetura completos (não duplicar aqui): [docs/ARQUITETURA-CORE.md](docs/ARQUITETURA-CORE.md), [docs/ARQUITETURA-OFFLINE.md](docs/ARQUITETURA-OFFLINE.md).

## 4. Mapa do código
| Caminho | Papel |
|---|---|
| `src/lib/core/` | CORE único: authorization, rbac, capabilities, entitlement, flags, credits (wallet/ledger), packages/pricing, trial/policy, conversation (machine, state, utterances, presence), communication (Azure + local), translation, offline, referrals, decisions/jev, audit |
| `src/lib/billing/` | provider-resolver (único ponto de decisão), providers stripe/efi, webhooks, payment-mode/status |
| `src/lib/*.functions.ts` | Server functions expostas ao cliente (sessions, billing, admin, team, qrcodes, conversation, azure, offline…) |
| `src/lib/content/` | Conteúdo público i18n (registry, communicate, events, entities) |
| `src/lib/seo/` | URLs canônicas, IndexNow, llms.txt |
| `src/routes/` | Público (`index`, `pricing`, nichos, `$locale.$`, `q.$code`, `t.$slug`, `demo.*`, `convite.*`), autenticado (`_authenticated/`: inicio, painel, atendimento, admin, `app`), API (`api/public/webhooks/{stripe,efi}`, `indexnow`), `sitemap.xml`, `llms.txt` |
| `src/components/` | TranslationSession, QR, equipe, admin/PricingAdminCard, site/* |
| `gateway/` | Proxy Efí mTLS (Dockerfile, cloudbuild) |
| `tests/` | Vitest/bun test (core + security) |
| `supabase/migrations/` | 36 migrações (somente adicionar, nunca reescrever) |

## 5. Banco de dados → [docs/DATABASE.md](docs/DATABASE.md)
## 6. Integrações → [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md)

## 7. Regras de negócio inegociáveis
1. Anti-hidra: reutilizar/estender o CORE; nada específico de segmento se puder ser genérico (ver `AGENTS.md`).
2. Venda só pré-paga (recarga de minutos): sem assinatura, renovação ou reset mensal.
3. Somente pagamento confirmado (PAID, via webhook) gera crédito; idempotente. Cliente nunca define preço, paid, saldo, crédito, reward, role, owner ou merchant.
4. Consumo de minutos só a partir de ACTIVE, server-side, idempotente.
5. Saldo não é permissão; CreditWallet/credit_grants é a única fonte de saldo.
6. Preço: escada R$0,30→0,27→0,24→0,21/min, editável pelo admin; recomendação calculada só em `pricing.ts`; publicar exige confirmação do admin. Pacotes BR atuais [NV no banco]: 100 min R$30, 300 R$81, 500 R$120, 1000 R$210.
7. 2 minutos grátis decididos só em `trial/policy.ts`; Jev/IA nunca é autoridade (no máximo envia para revisão).
8. Sem duas pontas online e disponíveis não existe ligação.
9. Proibida API de Cobranças Efí `/v1/charge`.
10. Não publicar, não ativar produção de pagamentos sem autorização explícita do responsável.

## 8. Decisões técnicas → [docs/DECISIONS.md](docs/DECISIONS.md)
## 9. Pendências e prioridades → [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md) (fila detalhada histórica em `roadmap.md`)
## 10. Testes → [docs/TESTING.md](docs/TESTING.md)

## 11. Riscos conhecidos
- **Pagamentos**: flags de pagamento ligadas com chaves de teste; ao trocar para live, validar webhook secret e Payment Method Configuration live antes de vender. [NV estado das flags]
- **Fallback de chave Stripe**: `STRIPE_SECRET_KEY ?? STRIPE_TEST_API_KEY ?? chave antiga` — risco de operar em modo errado sem perceber; conferir status no admin. [V código]
- **Conversação**: jornada bilateral completa ainda não aceita em dois aparelhos reais; reconexão/TRAVAS 1–6 em aberto (`roadmap.md`).
- **Offline**: depende de licença assinada; sem validação de campo.
- **SEO**: tráfego orgânico praticamente zero; Search Console não configurado [NV].
- **Regressão**: `src/routeTree.gen.ts` e `src/integrations/supabase/*` são gerados — nunca editar.

## 12. Histórico de alterações (sucinto)
- 2026-11-14: completada navegação cruzada dos oito segmentos sem duplicar páginas: cenários em CategoryPositioning, atalhos e sete destinos relacionados em NichePageView, cartões inteiros clicáveis em /solucoes; rótulos PT/EN compartilhados no catálogo. 319 testes passando; Chromium validou os oito destinos, cliques e celular sem overflow; build automático OK. Sem publicação ou alterações no CORE.
- 2026-11-14: corrigidos somente quatro alertas selecionados: parser CORE de convites + filtros eq em team.functions, segredo obrigatório no webhook Efí, vínculo atual em authorization.server. 319 testes Bun e 62 Vitest passaram; verificação básica sem alertas (não cobre análise profunda). Quatro registros marcados corrigidos; demais intactos. Sem publicação, migração ou ativação de pagamentos.
- 2026-10-28: bloco de reposicionamento por categoria (`CATEGORY_POSITIONING` em `niches.ts` + `CategoryPositioning.tsx`) na Home e nas páginas de segmento — respeita tradutores convencionais e diferencia o TouristTalk como infraestrutura de atendimento (distância, privacidade, fila/equipe). 301 testes passando.
- 2026-10-27: pesquisa da primeira campanha (Files marketing/competitor_research.html): amostra Google Vasco, páginas Vasco/KUDO, Semrush BR e cadastro publicado inspecionados. Identificadas promessas >100 idiomas/offline sem comprovação e mensalidade em /hoteis divergente do pré-pago; sem alterar site. Cadastro não submetido e medição ainda NV; próximo passo é escolher canal, depois validar promessas, conta e conversão antes de gastar.
- 2026-10-25: revisão SEO — completados og:type/twitter:card em 13 páginas; descrições de /terms e /painel alinhadas ao pré-pago. Verificadas 89 URLs públicas sem metadados faltantes ou duplicados, 9 testes passaram. Alertas atuais de idioma ausente e OG da home contradizem o HTML do preview e domínio publicado; mantidos sem marcar como corrigidos até nova revisão. Sem publicação ou alteração operacional.
- 2026-10-24: seis e-mails de autenticação gerados pelo scaffold oficial (signup, invite, magiclink, recovery, email_change, reauthentication), identidade TouristTalk e estilos compartilhados; preview e webhook rejeitam chamadas não autorizadas (401). Todos os templates renderizados; confirmação inspecionada visualmente. Publicação/DNS/entrega pendentes; regras de login inalteradas.
- 2026-10-24: configurada base de e-mails gerenciados (registry, send-email, preview autenticado); nome TouristTalk; compatibilidade de renderização e passagem /lovable no middleware. Sem tabelas, filas, alteração de tradução/billing ou publicação. DNS e entrega pendentes.
- 2026-10-24: hub "situações do cotidiano" (1 hub + 6 páginas × PT/EN/ES) em `src/lib/content/everyday.ts`, integrado ao registry, sitemap e llms.txt; 263 testes.
- 2026-10-13: criada esta referência e docs modulares (sem alteração de código).
- 2026-10-12: pesquisa de marketing em `/mnt/documents/marketing/`; correção de tipo do ErrorComponent.
- 2026-10: GTM instalado; hub de eventos (12 páginas) e páginas de atendimento turístico (9); Stripe MVP + motor econômico + trial.
- 2026-09: consolidação da raiz, fases de conversação 03A/04, Efí gateway mTLS (planos em `.lovable/plan/`).

---

## Procedimento de manutenção (obrigatório a cada tarefa)
**Antes:** ler este arquivo + doc do módulo afetado; conferir o código real antes de confiar na doc; definir escopo e critério de aceite.
**Durante:** registrar decisões em `docs/DECISIONS.md`; se a doc divergir do código, o código vence — corrigir a doc com evidência.
**Depois:** (1) atualizar seção 2 e docs afetados; (2) acrescentar linha no Histórico (data, o quê, por quê, arquivos); (3) atualizar `docs/NEXT_STEPS.md`; (4) registrar testes rodados e resultados reais em `docs/TESTING.md`; (5) marcar o que ficou [NV].
**Qualidade:** nunca marcar [V] sem evidência; nunca apagar decisão antiga (marcar "substituída por"); nunca registrar segredos, tokens, senhas ou dados pessoais — apenas **nomes** de variáveis.
- 2026-10-19: Stripe passa a ler STRIPE_LIVE_API_KEY com prioridade (produção). Testes 251/251.

- 2026-10-22: AEO — robots.txt declara bots de IA (mesmas áreas privadas bloqueadas), <head> aponta /llms.txt e /ia-contexto, nova página /ia-contexto (FAQ PT/EN/ES) no sitemap/llms.txt; IndexNow enviado (66 URLs, 200). Pendente: publicar, Search Console, páginas de nicho EN/ES.

- 2026-10-24: catálogo ampliado para 27 idiomas Azure (targetCode p/ zh-Hans etc.), busca no seletor /q; demo travada em en-US/es-ES no servidor (DEMO_GUEST_LANGUAGES).
- 2026-10-24: Etapa 1 SOS — tabela emergency_profiles (RLS só dono; leitura pública só por token aleatório e com ficha ligada; sem consumo de minutos), rotas /app/emergencia e /sos/$token (noindex, bloqueada no robots). Comutador Turista/Comerciante já existia no CORE (account/mode) e foi reutilizado.
- 2026-10-24: Etapa 2 — Intérprete de bolso (/app/interprete), bloco separado do QR: Google Gemini via Lovable AI (entende pausa/fim de frase, traduz) + voz Gemini TTS; débito por fala em consumeSeconds (mesma carteira, idempotente). Exceção autorizada pelo usuário à regra 'só Azure' APENAS neste modo; atendimento por QR segue 100% Azure. Testado: fala real em inglês → tradução PT correta (~2,4 s). Custo por minuto do Gemini ainda não medido no motor de preços.

## Assistente de vendas multilíngue (2026-10-25)
- Botão flutuante "Fale comigo no seu idioma" em todas as páginas públicas (SiteShell).
- Regras puras em src/lib/core/assistant/sales.ts (anti-injection, sanitização, escopo turismo, links só internos); servidor em src/lib/assistant.functions.ts (público, limite 30 msgs/h por visitante, só lê pacotes públicos + llms.txt). Testes: tests/core/sales-assistant.test.ts.
- 2026-10-25: assistente de vendas blindado — ErrorBoundary genérico (src/components/ErrorBoundary.tsx) isola o chat (falha mostra "Reabrir assistente", página continua); servidor nunca lança erro ao chat; links só de páginas públicas permitidas; prompt com qualificação de intenção (turista x negócio) e próximo passo. Testado celular/desktop + falha de rede simulada; 7 testes.

## Vitrine (fase 1)
Rota pública /vitrine, dados em src/lib/directory/destinations.ts (somente destinos reais, sem comércios fictícios), GPS nativo + Haversine, no sitemap e llms.txt.
Fase 2: tabela merchant_listings (RLS: público lê só publicado+moderation ok; dono/gestor edita; moderation_status só admin altera via trigger). Geolocalização do endereço via Nominatim/OSM no salvar.

## Vitrine — regra de saldo (out/2026)
- Só aparecem na /vitrine comércios com saldo > 10 min (regra única em src/lib/directory/visibility.ts, aplicada no servidor em listPublicListings). Alerta de recarga com ≤ 50 min; pausa automática com ≤ 10 min; volta sozinho após recarga.
- Publicar exige aceite dos termos (merchant_listings.terms_accepted_at); cláusula em /terms. Mensagens no idioma nativo do comerciante (pt/en/es). Assistente de vendas conhece a regra.

## Administrador geral
- Único admin da plataforma: lnbduplo@hotmail.com (travado no banco: índice de admin único + trigger que recusa qualquer outro usuário). Mantém acessos de comerciante e turista.

## Monitoramento de uso (2026-10-26)
- Tabela única `activity_events` (só país ISO, idiomas, tipo, ação). Gravação best-effort em `src/lib/core/metrics/activity.server.ts` nos pontos: criação de demo, início de atendimento QR, fala do intérprete de bolso e cliques de contato na vitrine. Painel: cartão "Monitoramento de uso" no /admin (`getActivityMetrics`). Dados começam a contar a partir desta versão publicada.

- /hoteis: imagem oficial da campanha hoteleira (public/touristtalk-hotel-multilingual-communication-*.jpg), OG/Twitter exclusivos, JSON-LD WebPage+ImageObject, 4 ambientes e resumo EN/ES/IT/FR/DE/RU/ZH.

## Cobertura offline por dias (Etapa 2 — 2026-10-26)
- Regra única em `src/lib/core/offline/coverage.ts`: pacote pago ≤100 min → 7 dias, >100 min → 15 dias; indicação qualificada (antiabuso GRANT) → +10 dias a quem indicou e +3 ao convidado; saldo máximo 45 dias.
- Concessões em `offline_coverage_grants` (referência única = idempotente; só o servidor grava). Ganchos: `markOrderPaid` e `evaluateReferral`. Leitura: `getOfflineCoverage`.
- Minutos online e carteira não são tocados. Painel com contagem regressiva = Etapa 3.
- Etapa 3: `OfflineCoverageCard` no painel do turista (dias restantes, aviso com ≤3 dias, link de indicação + WhatsApp). Rota `/r/$code` guarda o código e manda para login; o cartão registra a indicação uma vez via `claimReferral`.
- Bônus de indicação escalonado (CORE src/lib/core/referrals/rewards.ts): 1ª recarga de 100 min → 10 min para indicador e convidado; acima de 100 min → 20 min; validade 12 meses; regra base em admin_settings.referral_rules (FIRST_PURCHASE).
- Alerta de risco de margem no /admin (assessPackageRisk em pricing.ts): pior caso com bônus de indicação + taxa de pagamento; dólar do dia informativo.

## Diárias offline por uso (2026-10-26)
- Regra em `src/lib/core/offline/coverage.ts` (`computeUsageDays`): concessões valem 12 meses; desconta 1 diária só no dia em que o usuário INICIA uma conversa sem internet (tabela `offline_usage_days`, único por dia). Queda de sinal não desconta.
- Fila local `tt.offline.pending-days` sincroniza via `syncOfflineUsageDays` ao reconectar.

- 2026-10-26: site público bilíngue via `tx(pt, en)` em useI18n (menu, rodapé, home, cadastro, demo, segmentos-topo, assistente). Pendentes em PT: vitrine, modo-viagem, páginas de cada segmento, painéis logados.
- llms-full.txt, feed.xml (Atom) e contagem de robôs de IA no admin (activity_events kind ai_bot, só nome do robô).

- 2026-11-02: Posicionamento "sistema de atendimento multilíngue" (PT/EN) para IAs centralizado em `src/lib/seo/positioning-facts.ts`, consumido por /ia-contexto, /llms.txt e /llms-full.txt.

- 2026-11-05: sitemap com `<loc>`/`<lastmod>` em linhas separadas (leitores colavam a data na URL, gerando 404 como `/how-it-works2026-09-27`); `src/server.ts` redireciona 301 URLs terminadas em data para a versão limpa; entidade com `areaServed` Brasil + Worldwide.

## 2026-11-09 — Checklist SEO/GEO
- Sitemap com changefreq weekly e priority (home 1.0, institucionais 0.8, conteúdo 0.7).
- Entidade como SoftwareApplication+WebApplication gratuita (isAccessibleForFree).
- FAQPage não adicionado: rich result do Google foi descontinuado para a maioria dos sites; FAQ segue em /ia-contexto e llms.
- 2026-11-09: assistente com respostas rápidas (quick-replies.ts) e base factual de 4000 caracteres; bloco TouristFreeDemo na Home/Preços; guia de boas-vindas e ativação direta no painel.

- 2026-11-14: Home com quatro links de contexto; /airbnb no catálogo, sitemap e LLMs; dados editoriais PT/EN compartilhados em segment-context para temporada, hotéis e restaurantes; /how-it-works#atendimento-remoto explica disponibilidade e fila sem prometer simultaneidade ilimitada. CORE, pagamentos e tradução inalterados. 312 testes bun passando; 5 testes SEO Vitest passando; build automático OK; Chromium sem erros, celular sem overflow. Não publicado; indexação externa não verificada.

- 2026-11-14: Assistente Opção B (2 turnos, 1200 chars, max_tokens 180); meta GEO no root e hreflang na Home.

- Alcance mundial (SEO/IA): sem meta tags geo de país; Schema.org areaServed Worldwide, ofertas USD/EUR/GBP/BRL; posicionamento EN global em positioning-facts.ts.

- 2026-11-21: criada /trade-fairs (EN + 中文) para feiras, expos e megaeventos; termos B2B em llms/positioning-facts; cartaz de QR do painel com legenda EN/中文/ES.
