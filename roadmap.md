# TouristTalk — Homologação (Fase A → C)

## Atendimento remoto e descoberta (2026-11-14)
- [x] Completar CTAs dos cenários, atalhos e navegação cruzada entre os oito segmentos existentes; validar PT/EN e celular.
- [x] Conectar os quatro cartões da Home e criar /airbnb com a estrutura compartilhada.
- [x] Ampliar hotéis, restaurantes e funcionamento com conteúdo factual PT/EN.
- [x] Incluir temporada no sitemap/LLMs, verificar navegação e registrar validações.

## Primeira campanha — preparação (2026-10-27)
- [x] Confirmar objetivo: cadastros gratuitos de comércios brasileiros em cidades com turistas estrangeiros.
- [x] Pesquisar amostra de anúncios/páginas e demanda; salvar relatório com limitações.
- [ ] Escolher canal e confirmar cidades — aguarda decisão do usuário.
- [ ] Configurar conta, aprovar criativos e validar cadastro/conversão/consentimento — dependem do canal escolhido e acesso.
- [ ] Validar/corrigir promessas de idiomas, offline e pré-pago no destino — alterações aguardam aceite específico.
- [ ] Confirmar orçamento e obter aprovação de criação/gasto — nenhum valor autorizado.

## Concluído

- [x] EntitlementService central (`core/capabilities.ts` + `core/entitlement.server.ts`)
- [x] QR operacional exige pagamento confirmado (criar/editar/regenerar)
- [x] Fonte única de direito comercial (offline reutiliza `resolveBillingSource`)
- [x] Auditoria `QR_CREATED` / `QR_DISABLED`
- [x] Auditoria de sessão e atendimento (`SESSION_CREATED` / `ASSIGNED` / `ACCEPTED` / `TRANSFERRED` / `COMPLETED`)
- [x] Testes de capacidade (82 testes verdes)
- [x] Checkout por país corrigido (Brasil → Pix Efí; exterior → cartão Stripe)

## Fase A — sanitização (pendente)

- [x] Gate `CAN_CREATE_STAFF` em team.functions (mesma raiz: `assertCapability`)
- [x] Convite de colaborador: link + QR + código curto (TT-XXXXXX), sem depender de e-mail
- [x] Pontos de atendimento (locations) com descrição, idioma principal e capacidade
- [x] Distribuição do chamado por ponto (disponível → menor carga → round-robin)
- [x] QR por ponto de atendimento (tenant → ponto), não por pessoa
- [ ] Painel do comerciante em seções (Visão geral / QR / Atendimento / Equipe / Pontos / Uso / Plano / Pagamentos)
- [x] Compartilhamento: Web Share API + baixar + imprimir + copiar link
- [ ] i18n: remover strings pt-BR hardcoded; arquivos /locales
- [ ] Painel admin da plataforma (dashboard, financeiro, operacional)
- [ ] Separar DEMO/HOMOLOGAÇÃO de PRODUÇÃO explicitamente

## Fase B — homologação E2E

- [ ] Testes 1–19 da instrução (turista sem login, bloqueio sem pagamento, fila, expiração, webhook duplicado, idioma, bluetooth, offline "preparado")
- [x] Verificação pública do QR indisponível sem dados privados
- [ ] Responsividade Android/iPhone/desktop na tela de atendimento

## Fase C — congelamento da raiz

- [ ] Documentar serviços centrais e travar contratos

## Fase 02C — ciclo de vida das sessões (concluída)
- [x] ownership em createSession/heartbeatSession/endSession via raiz de autorização
- [x] user_id derivado do bearer validado no servidor (nunca do cliente)
- [x] redirect artificial /app → /admin removido (uma conta, múltiplos modos)
- [x] Fase 02D — painel administrativo de feature flags (só configuração)

## Fase 03A — matriz de conversação e chamada (em homologação)
- [x] Máquina de estados única da conversa (IDLE→CALLING→RINGING→ACCEPTED→ACTIVE + turnos + saídas)
- [x] Eventos críticos com sessionId, eventId, sequence e timestamp (dedupe, ordenação, convergência)
- [x] Fonte autoritativa no servidor para chamada/aceite/recusa/cancelamento/encerramento/timeout
- [x] ACK explícito da chamada (CALL_SENT → ACKNOWLEDGED → RINGING)
- [x] Identificação permanente "quem está falando com quem"
- [x] "SUA VEZ" como bloco visual dominante; botão FALAR toque-para-iniciar/toque-para-enviar
- [x] Estados de microfone (permissão, negado, indisponível, em uso) visíveis na UI
- [x] Timeout por atividade humana real (não heartbeat), configurável no Admin
- [x] Histórico visual da conversa (linha do tempo turista/comerciante)
- [x] Localização da UI operacional (pt-BR/en/es) pelo idioma do próprio aparelho
- [x] Critério de aceite: nenhuma mudança de estado importante ocorre silenciosamente
- [x] A. signalConversation valida transição permitida server-side (nunca aceita estado arbitrário)
- [x] B. Estados persistentes (chamada/sessão) x transitórios de mídia (turno) separados
- [x] C. interfaceLanguage separado de sourceLanguage/targetLanguage
- [x] D. Encerramento bilateral com causa (ended_by_user/peer, rejected, canceled, timeout, disconnected)
- [x] E. Identidade de participantes vinda de dados autorizados do servidor, nunca texto livre do cliente
- [x] F. ACK = recebimento técnico, não aceite
- [ ] Aceite final só com dois navegadores reais na jornada completa (chamar→ACK→atender→falar→turnos→reconectar→encerrar→timeout)
- [ ] As 4 perguntas visuais sempre respondidas: com quem falo / estado da chamada / de quem é a vez / conexão está fazendo o quê
- [ ] Reconexão com copy explícita: 🔄 Reconectando — sua conversa está sendo recuperada / ⚠️ Conexão perdida
- [ ] TRAVA 1: ACTIVE ≠ promessa de áudio (mic/Azure/translatão/reprodução continuam transitórios; falha de tradução ≠ conversa encerrada)
- [ ] TRAVA 2: "SUA VEZ" inequívoco (aceite obrigatório, não sugestão visual)
- [ ] TRAVA 3: botão principal com uma única ação por estado (FALAR→PARAR→TRADUZINDO→REPRODUZINDO→AGUARDE)
- [ ] TRAVA 4: encerramento nunca ambíguo (texto sempre diz quem/por quê)
- [ ] TRAVA 5: reconnect recupera a conversa (estado, sequência, turno, timeline sem duplicar), não só a conexão
- [ ] TRAVA 6: Dispatcher continua fora até a 03A passar no teste de aceitação com dois navegadores

## Fase 03A — correção do fluxo bilateral real
- [x] Instrumentar CALL → ACK → ACCEPT → ACTIVE com identificadores seguros e evidência por etapa
- [x] Confirmar a mesma sala e assinatura SUBSCRIBED nos dois clientes
- [x] Corrigir propagação + convergência autoritativa em ambos os sentidos sem depender só de broadcast/presence
- [x] Corrigir “Voltar ao início” preservando login, papel e modo atual
- [ ] Validar A → B e B → A em dois navegadores, reconexão, encerramento e timeout
- [ ] Rodar tipos e testes automatizados; só então concluir a Fase 03A

## Fase 04 — consolidação da raiz (instrução-mestra)
- [ ] Etapa 1: getMyAccess delega a resolveMerchantContext; /inicio → /app; painel único no shell
- [x] Etapa 2: presença única (connection + availability) em peer.ts, presença ≠ disponibilidade ≠ chamada
- [x] Etapa 3: SEARCHING / DESTINATION_FOUND na máquina existente + callee_identity + dedupe de event_id
- [x] Etapa 4: billable_started_at, consumeSeconds a partir de ACTIVE, concorrência e crédito separados
- [ ] Etapa 5: validação (tipos, testes, ciclo servidor, dois navegadores)

## Complemento — regra de ouro dos fluxos de conversa
- [x] Sem duas pontas online e disponíveis não existe ligação (validação no backend, não no texto)
- [x] Uma ponta só = Presence ONLINE + Conversation IDLE + "Você está conectado. Aguardando outra pessoa se conectar."
- [x] Duas pontas conectadas não iniciam chamada automaticamente; qualquer uma pode iniciar
- [x] SEARCHING só existe com solicitação real e ≥2 pontas elegíveis; sem candidatos não há DESTINATION_FOUND nem RINGING
- [x] dispatch.server.ts só elege quem está presente no Point, disponível e elegível
- [x] Após ENDED, Presence permanece e qualquer ponta pode iniciar nova Conversation/Session
- [x] Testes 1–8 do complemento + teste visual de uma ponta só

## Próxima etapa — experiência de conversação e canais
- [ ] Diagnosticar o fluxo real: microfone → captura → envio → servidor → tradução → entrega → reprodução → resposta
- [ ] Corrigir rupturas na raiz, sem remendos de interface nem módulos paralelos
- [ ] Simplificar a experiência para falar → parar → enviar, com confirmação autoritativa de entrega
- [ ] Garantir reprodução automática quando permitida e ação simples “Ativar som” quando bloqueada
- [ ] Validar turnos naturais e comportamento idêntico nos dois sentidos
- [ ] Evoluir Point → Canal → atendentes disponíveis de forma genérica, mantendo a demo mínima
- [ ] Garantir uma Conversation/Session independente por atendimento, inclusive com múltiplos turistas no mesmo Point
- [ ] Preservar consumo exclusivamente a partir de ACTIVE e a raiz única de créditos
- [ ] Homologar a jornada completa em dois celulares/navegadores sem instruções externas

## Condições aprovadas para a etapa de conversação
- [ ] Falas pertencem à Conversation/Session: sem máquina de estados de mensagens independente
- [ ] Fala local aparece como "Enviando…" e vira "Enviada" só após confirmação do servidor
- [x] Cada fala é uma unidade atômica (criada → enviando → confirmada → entregue → ouvida) sem painel técnico na tela
- [x] Falha de reprodução nunca trava a conversa: entregue já libera a outra ponta para responder
- [x] Raiz permanece Establishment → Point → Canal → Disponibilidade → Conversation → Session, mesmo com um atendente
- [ ] SEARCHING obrigatório: sem elegível não existe "chamando"; só após eleição vem "Atendente encontrado" e depois "Chamando"
- [ ] Demonstração autônoma em dois aparelhos reais, sem simulação escondida

## Ajustes aprovados — execução
- [x] Registro de falas sem máquina de estados própria: Conversation continua a única autoridade de estado
- [x] Marcos técnicos: confirmed → delivered → playback_started (nunca "ouvida" como garantia)
- [x] utterance_id próprio e idempotente, distinto do event_id da Conversation
- [x] Ordem atribuída pelo servidor, recuperável após reconexão
- [x] Realtime acelerador; recuperação usa o mesmo caminho de mensagens e nunca duplica na tela
- [x] Canal permanece camada de roteamento entre Point e atendentes, preparado para vários canais/atendentes/idiomas/turistas
- [ ] SEARCHING → Atendente encontrado → Chamando → Chamada recebida → Atendimento iniciado, nos dois sentidos
- [x] Microfone: apertar → falar → parar → enviar, sem passos manuais extras
- [x] Entrega libera resposta mesmo com áudio bloqueado; só aparece "Ativar som"
- [x] Retenção: sem áudio, sem conteúdo em logs, limpeza ao encerrar/expirar pela política existente
- [x] Consumo continua exclusivo do tempo em ACTIVE
- [ ] Homologação A→B e B→A com toda a lista de cenários de falha e reconexão

### Homologação pendente (precisa de dois aparelhos reais com voz)
- [ ] A→B e B→A falando de verdade (o navegador de teste não produz fala real)
- [ ] Cenários de AWAY/BUSY, perda de foco, recuperação de fala não entregue pelo tempo real

## SEO/GEO — FASE A (fundamento técnico, sem produção massiva de conteúdo)

- [x] Arquitetura de URLs multilíngue (`/pt-br|/en|/es` + rotas estáticas)
- [x] Canonical em todas as páginas públicas (estáticas + conteúdo localizado)
- [x] hreflang + x-default nas páginas de conteúdo
- [x] Sitemap XML com `lastmod` (`src/lib/seo/urls.ts` como inventário único)
- [x] robots.txt: política única `User-agent: *` (grupos por robô foram removidos porque
  `Allow: /` isolado anulava os bloqueios); conteúdo público liberado, privado bloqueado
- [x] Entidade TouristTalk (`src/lib/seo/entity.ts`): Organization + WebSite + SoftwareApplication com `@id` estável
- [x] Breadcrumbs + WebPage + FAQPage nas páginas de conteúdo
- [x] Open Graph / Twitter card em todas as rotas públicas
- [x] IndexNow: chave pública `/5d49242b9e72a573a38759d48fdab1e6.txt` + `POST /api/public/indexnow`
- [x] Preview/hosts não canônicos marcados `X-Robots-Tag: noindex` (src/server.ts)
- [x] 301 preservado nas rotas legadas `/para-*`, fora do sitemap
- [x] Verificação Google Search Console (arquivo HTML na raiz)
- [ ] Bing Webmaster Tools: verificar domínio e acompanhar AI Performance
- [ ] Imagens próprias por destino/situação + og:image absoluto
- [ ] Core Web Vitals medidos em produção
- [ ] FASE B — biblioteca "How to communicate…" (turista e comerciante), só com conteúdo próprio por página

## SEO/GEO — FASE 01 (auditoria de indexação: Google, Bing, IA)

Regra: auditar antes de alterar; evoluir o que existe, sem segunda implementação de SEO.

- [x] Arquitetura existente mapeada (SSR/SSG, rotas públicas, sitemap, robots, canonical, hreflang, JSON-LD, metatags, domínio)
- [x] DNS/HTTPS/redirects: http→https (301), home 200 direta, sem loops — `www` ainda sem DNS
- [x] robots.txt + sitemap.xml + llms.txt validados no domínio ao vivo (45 URLs, 0 privadas, 0 duplicatas)
- [x] Google Search Console: sitemap processado (0 erros) + URL Inspection da home e de páginas-chave
- [ ] Bing Webmaster Tools: verificação + sitemap + IndexNow — **bloqueio: nenhuma conta conectada** (IndexNow já ativo)
- [x] noindex/meta robots, canonical, title/description, H1/headings, links internos auditados
- [x] HTML público vs. DOM pós-JS: conteúdo essencial disponível ao crawler (SSR confirmado)
- [x] Identidade semântica do TouristTalk (Organization/WebSite/SoftwareApplication) sem schema artificial
- [ ] Core Web Vitals medidos, sem refatorar o aplicativo
- [x] Testes automatizados (robots/sitemap/metadata/rotas) + auditoria anônima por crawler no domínio
- [ ] Teste manual mobile/anônimo na versão publicada (após republicar as correções)
- [x] Relatório `docs/AUDITORIA-INDEXACAO-SEO-FASE-01.md` (20 seções, problema→evidência→causa→correção→teste)

Resultado: home "Submitted and indexed"; sitemap aceito (42 enviadas, 0 erros); nenhuma
consulta reportada em 28 dias; demais páginas "discovered, not indexed". Corrigido: marca
"TouristTalk" em 15 arquivos, `lang` do documento por idioma, `/para-*` agora 301,
`noindex` em 10 rotas privadas/tokenizadas, `robots.txt` colapsado em um único
`User-agent: *` (grupos por robô neutralizavam os bloqueios privados). Typecheck limpo,
154 testes / 531 expectativas.

- [x] **Republicar** — feito em `https://touristtalk.com.br/`, verificado no domínio
  canônico: robots 200 com política única, sitemap 45 URLs / 96 alternativas, `llms.txt`
  200, chave IndexNow 200, `/para-hoteis` 301, `lang` correto em 7 caminhos, `noindex`
  em `/q/*`, `/demo/*`, `/convite`, `/auth`, `/reset-password`, `/app`, `/painel`
- [x] `robots.txt` real de produção conferido ao vivo após publicar
- [ ] Vincular a conta do Search Console a este projeto (existe verificada como dona, só não vinculada)

## FASE 00 — Monetização
- [x] Etapas 1–14 (auditoria, ledger, pacotes, PaymentService, Efí controlada, indicação, bônus, antiabuso, contratos Jev, testes, segurança)
- [ ] Etapa 15 — ativar pagamento real (aguarda autorização explícita, credenciais de produção Efí e teste em homologação)

## FASE 02 — Auditoria definitiva de indexação/SEO (em andamento)
- [x] Auditar robots/sitemap/canonical/noindex/metadata/JSON-LD/hreflang/PWA existentes
- [x] Mapear URLs públicas × privadas (tabela)
- [x] Testar HTTP externo: home, robots, sitemap, páginas públicas, redirects http/www
- [x] Verificar Search Console (não conectado ao projeto — pendência registrada)
- [x] Causa raiz: JSON-LD com domínio turistatalk.com.br em 8 páginas — corrigido via SITE_ORIGIN
- [x] Regressão: tsgo limpo, 217 testes passando
- [x] Relatório docs/AUDITORIA-INDEXACAO-SEO-FASE-02.md
- [ ] Publicar para a correção valer na URL ao vivo (aguarda pedido explícito)
- [ ] Conectar Search Console; DNS de www; Bing Webmaster (pendências externas)

## Fase 03 — Efí mTLS Gateway (homologação)
- [x] Segredos Efí (Client ID/Secret/certificado) fora do painel e do app; só no gateway
- [x] Gateway stateless com 3 operações fechadas, OAuth interno, HMAC anti-replay
- [x] App assina chamadas ao gateway; cobrança minimizada (txid + valor + chave)
- [ ] Gate real em homologação (bloqueado: gateway implantado + credenciais de homologação)
- [ ] Fase seguinte: saneamento dos 6 avisos antigos de segurança

## Fase Stripe MVP (recarga de minutos)
- [x] Roteamento: Stripe para Brasil (Pix + cartao) e exterior; Efi preservada e desativada
- [x] Checkout BRL pontual com Pix + cartao e metadados canonicos (user_id, order_id, plan_code, correlation_id)
- [x] Webhook: credita so com payment_status=paid ou async_payment_succeeded
- [x] Vitrine publica e painel migrados de assinatura para recarga de minutos
- [ ] Gate Stripe Test Mode: relatorio PASS/FAIL de 12 itens antes de LIVE
- [ ] PAYMENTS_ENABLED / REAL_PAYMENTS_ENABLED permanecem false ate o gate
- [ ] Planejar vitrine orgânica segmentada (país/região/cidade/bairro/tipo de comércio) com avaliações e suspensão automática revisável pelo admin — aguarda planejamento com o usuário.
- [x] Vitrine fase 1 (/vitrine: destinos, GPS, busca, segmentos)
- [x] Vitrine fase 2: ficha do comerciante (aba VITRINE) + perfis reais em /vitrine
- [ ] Vitrine fase 3: avaliações pós-conversa + moderação admin
- [x] SEO: completar metadados por página e validar 89 URLs públicas; idioma e OG da home já presentes, dois alertas incorretos não marcados como corrigidos.
- [ ] SEO: publicar ajustes e reavaliar os alertas de idioma/OG da home — bloqueio: autorização explícita de publicação; Rescan pelo usuário.
