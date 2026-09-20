# Auditoria de Descoberta, Rastreamento e Indexação — TouristTalk
**Fase SEO/INDEXAÇÃO 01** · Domínio auditado: `https://touristtalk.com.br/` · Data: 2026-09-20

Escopo: rastreamento, indexação, descoberta, sitemap, robots, canonical, hreflang,
renderização pública, metadados, JSON-LD, links internos, Search Console, Bing Webmaster,
IndexNow e mecanismos de IA. Nenhum módulo do aplicativo (autenticação, QR, Point, Canal,
Conversation, Session, dispatcher, presença, tradução/Azure, CreditWallet, Usage, Efí,
Stripe, PWA) foi alterado.

---

## 1. Estado atual (resumo executivo)

| Etapa do funil | Situação |
|---|---|
| Descoberta | OK — sitemap aceito, hreflang e links internos já geraram descoberta cruzada |
| Rastreamento | OK — Google rastreou a home como MOBILE, `pageFetchState: SUCCESSFUL`, 0 erros de sitemap |
| Renderização | OK — título, H1, texto, canonical, hreflang e JSON-LD presentes no HTML inicial (SSR) |
| Indexação | **Parcial** — home indexada; demais páginas em *Discovered – currently not indexed* |
| Ranking / cliques | Nenhum dado reportado no Search Console em 28 dias |
| Bing | Não verificável — nenhuma conta conectada |
| IA | `llms.txt` e entidade publicados; citação por IA ainda não observada |

**Diagnóstico:** não há bloqueio técnico. O gargalo é *seleção de indexação* do Google em um
domínio novo com conteúdo recém-publicado — e, até esta auditoria, marcas antigas convivendo
nos títulos, o que enfraquece a entidade "TouristTalk".

---

## 2. Arquitetura SEO (fontes canônicas, sem duplicação)

| Responsabilidade | Fonte única |
|---|---|
| Origem do site | `SITE_ORIGIN` em `src/lib/content/registry.ts` |
| Idiomas de conteúdo | `CONTENT_LOCALES` / `HREFLANG` / `DEFAULT_CONTENT_LOCALE` em `src/lib/content/types.ts` |
| Entidade (Organization/WebSite/SoftwareApplication) | `src/lib/seo/entity.ts` |
| Inventário de URLs indexáveis | `src/lib/seo/urls.ts` (`STATIC_PATHS`, `NON_INDEXABLE_PREFIXES`) |
| Sitemap | `src/routes/sitemap[.]xml.tsx` (usa `STATIC_PATHS` + `allContentUrls()`) |
| `llms.txt` | `src/lib/seo/llms.ts` (derivado do mesmo registro, complementar) |
| IndexNow | `src/lib/seo/indexnow.ts` + `src/routes/api/public/indexnow.ts` |
| Proteção de ambiente | `applyIndexingHeaders` em `src/server.ts` (noindex em hosts não canônicos) |

Nenuma segunda implementação de SEO foi criada; tudo foi lido e corrigido nas fontes acima.

---

## 3. Problemas encontrados

- **P1** — Títulos e descrições de 11 páginas públicas + painéis usavam marcas antigas
  ("Talk Global", "Talk Global QR Translator", "Falaí").
- **P2** — `<html lang="pt-BR">` fixo em todas as páginas, inclusive nas páginas em inglês
  e espanhol.
- **P3** — Redirecionamentos legados `/para-*` respondiam **307** (temporário).
- **P4** — Rotas privadas e tokenizadas (`/q/*`, `/demo/*`, `/t/*`, `/convite`, `/app`,
  `/painel`, `/inicio`, `/atendimento`, `/admin`) respondiam 200 **sem** `noindex`.
- **P5** — Índice incompleto: 42 URLs enviadas, `indexed: 0` no sitemap; páginas internas
  "Discovered – currently not indexed"; `/communicate` "unknown to Google".
- **P6** — Nenhuma consulta/click reportado no Search Console (28 dias).
- **P7** — `www.touristtalk.com.br` não resolve (DNS `awaiting_dns`).
- **P8** — A conta do Search Console não estava vinculada ao projeto (existia só no espaço
  de trabalho), impedindo checagens automáticas.
- **P9** — `og:image` é a captura injetada pela hospedagem, idêntica em todas as páginas.
- **P10** — Sitemap não publica os hreflang das páginas-hub `/communicate`, `/comunicar`,
  `/comunicarse`, embora o HTML delas declare.
- **P11** — Nome do produto no checkout Stripe ainda diz "Talk Global" (fora do escopo SEO;
  registrado para decisão do time de pagamentos).

---

## 4. Evidências coletadas

**HTML ao vivo (anonimizado, `User-Agent` de crawler):** todas as páginas devolvem
título, H1 único, texto, canonical e JSON-LD no HTML inicial (sem depender de JavaScript).

**Sitemap ao vivo:** 45 URLs, todas HTTP 200, 0 duplicatas, nenhuma URL privada ou de outro
domínio; 96 links `xhtml:link` de alternativa, todos 200.

**Redirecionamentos:** `http://` → `https://` 301; `www` não resolve; `/para-hoteis` 307 →
`/hoteis` (antes da correção); `/paises/brasil` sem idioma → 404 correto;
`/en/countries/brazil` → 200.

**Google Search Console (propriedade `https://touristtalk.com.br/`, `permissionLevel: siteOwner`):**
- Home: `verdict: PASS`, `coverageState: "Submitted and indexed"`, `robotsTxtState: ALLOWED`,
  `indexingState: INDEXING_ALLOWED`, `pageFetchState: SUCCESSFUL`,
  `googleCanonical = userCanonical = https://touristtalk.com.br/`, `crawledAs: MOBILE`,
  último rastreamento 2026-09-13T10:45Z.
- Sitemap: `lastSubmitted` 2026-09-13, `lastDownloaded` 2026-09-16, `errors: 0`, `warnings: 0`,
  `submitted: 42`, `indexed: 0`.
- `/hoteis`: `NEUTRAL` — "Discovered - currently not indexed".
- `/pt-br/paises/brasil`: `NEUTRAL` — "Discovered - currently not indexed",
  `referringUrls: ["https://touristtalk.com.br/en/countries/brazil"]`.
- `/communicate`: `NEUTRAL` — "URL is unknown to Google" (página recém-publicada).
- Busca (2026-08-23 → 2026-09-19): resposta sem linhas → nenhum dado de consultas.

**Conteúdo (risco de duplicação):** páginas de segmento com 550–607 palavras e 300+ palavras
únicas; similaridade par a par entre 0,20 e 0,67 (mediana ≈ 0,29) → páginas distintas,
sem comportamento de *doorway*. Versão `en` × `pt-BR` da mesma entidade: 0,29.

**`llms.txt`:** HTTP 200, 7.807 bytes, 74 linhas, referenciado em `robots.txt`.

---

## 5. Correções aplicadas

| # | PROBLEMA | EVIDÊNCIA | CAUSA | CORREÇÃO | ARQUIVO | TESTE | RESULTADO |
|---|---|---|---|---|---|---|---|
| P1 | Marcas antigas em títulos/OG/descrições | `title: "Planos e preços — Talk Global QR Translator"`; 39 ocorrências em 15 arquivos | Renomeação para TouristTalk não aplicada em todas as rotas | Padronizar "— TouristTalk" e o texto institucional | `src/routes/*.tsx`, `src/routes/_authenticated/*.tsx`, `src/lib/i18n.tsx`, `src/routes/__root.tsx` | `rg "Talk Global\|Falaí" src/` + typecheck + testes | Só resta `stripe.server.ts` (escopo de pagamentos) |
| P2 | `lang` fixo `pt-BR` | `/communicate` servia `lang="pt-BR"` | Atributo hardcoded no shell raiz; `HTML_LANG` nunca usado | `documentLang(pathname)` no shell, derivado do caminho | `src/routes/__root.tsx` | `check_local.py` por caminho | `/communicate`→`en`, `/comunicarse`→`es`, `/es/…`→`es`, demais→`pt-BR` |
| P3 | 307 em `/para-*` | `307 → /hoteis` | `redirect()` do router usa 307 por padrão | `redirect({ statusCode: 301, … })` | `src/routes/para-*.tsx` (5 arquivos) | Requisição sem seguir redirecionamento | 301 permanente em `/para-hoteis`, `/para-guias`, `/para-motoristas`, `/para-quiosques`, `/para-viajantes` |
| P4 | Privadas sem `noindex` | `/q/ABC` 200, `robots_meta: -` | `noindex` existia só em `/auth` e `/reset-password` | `robots: noindex, nofollow` nas rotas privadas/tokenizadas | `src/routes/q.$code.tsx`, `demo.$code.tsx`, `t.$slug.tsx`, `convite.*`, `_authenticated.app.tsx`, `_authenticated/{painel,atendimento,inicio,admin}.tsx` | Leitura do `<meta name="robots">` em cada rota | 10 rotas com `noindex, nofollow` confirmado |
| P12 | `robots.txt` declarava grupos próprios por robô | blocos `User-agent: Googlebot`, `Bingbot`, `GPTBot`, `ClaudeBot` e outros continham apenas `Allow: /` | quando o robô tem grupo próprio, a regra geral deixa de valer para ele e os bloqueios privados são neutralizados | colapsar tudo em um único `User-agent: *` com `Allow: /` e os `Disallow:` privados | `public/robots.txt` | `curl` do `robots.txt` publicado + leitura do `meta robots` em cada rota | HTTP 200 com política única; `noindex, nofollow` confirmado em `/q/*`, `/demo/*`, `/convite`, `/auth`, `/reset-password`, `/app`, `/painel` |

Correções **não** aplicadas (exigem decisão ou ação externa): P5 (tempo de indexação +
reenvio), P6 (consequência de P5), P7 (DNS), P8 (vincular a conta), P9/P10 (conteúdo/imagens).

---

## 6. Arquivos alterados nesta fase

`src/routes/__root.tsx`, `src/routes/{about,contact,for-business,for-travelers,how-it-works,
pricing,privacy,terms,demo.index,demo.$code,t.$slug,q.$code,convite.index,convite.$token}.tsx`,
`src/routes/_authenticated.app.tsx`, `src/routes/_authenticated/{painel,atendimento,inicio,admin}.tsx`,
`src/routes/para-{guias,hoteis,motoristas,quiosques,viajantes}.tsx`, `src/lib/i18n.tsx`.
Nenhuma migration, nenhuma tabela, nenhuma mudança em autenticação ou pagamentos.

---

## 7. Testes e validações

- `bunx tsgo --noEmit` → sem erros.
- `bun test` → **154 testes / 531 expectativas / 0 falhas**.
- Varredura de segredos (`tests/security/secrets.test.ts`) → aprovada.
- `check_local.py` (preview) → 301 nas cinco rotas legadas; `lang` correto em 7 caminhos;
  `noindex` em `/q/*`, `/demo/*`, `/t/*`, `/convite`.
- `check_priv2.py` → `/app`, `/painel`, `/inicio`, `/atendimento`, `/admin`, `/auth` com
  `noindex, nofollow`.
- `check_sitemap.py` / `check_alt.py` / `check_live.py` (domínio público) → 45 URLs 200,
  0 duplicatas, 96 alternativas 200, `robots.txt` e `llms.txt` corretos.
- Verificação no domínio canônico **após publicar** → `robots.txt` HTTP 200 com a política
  única; `sitemap.xml` 45 `<loc>` e 96 alternativas; `llms.txt` HTTP 200 (7.909 bytes);
  chave IndexNow HTTP 200; `/para-hoteis` → 301 `/hoteis`; `lang` correto em 7 caminhos
  (`/communicate`→en, `/comunicarse`→es, `/en/*`→en, `/es/*`→es, demais→pt-BR);
  `noindex, nofollow` em `/q/*`, `/demo/*`, `/convite`, `/auth`, `/reset-password`,
  `/app`, `/painel`.

---

## 8. Google Search Console

- Conta verificada como **dona** da propriedade `https://touristtalk.com.br/`.
- Home indexada e canônica (inspeção acima). Sitemap sem erros.
- A conta ainda **não está vinculada a este projeto** (P8): recomendo vincular para que as
  próximas fases leiam status reais sem pedir aprovação a cada consulta.
- Nenhuma ação automatizada em massa foi feita: nenhuma submissão repetida de sitemap,
  nenhuma solicitação de indexação em série.

## 9. Bing Webmaster Tools

Nenhuma conta conectada ao espaço de trabalho (`mcp`/connector ausente), portanto a
verificação do domínio, o status do sitemap e a cobertura no Bing **não puderam ser
confirmados**. Caminho disponível: conectar uma conta do Bing Webmaster Tools
(verificação por arquivo, meta tag ou DNS) e então submeter o sitemap.
Enquanto isso, o **IndexNow** já está ativo e é o atalho oficial para Bing, Yandex, Seznam
e Naver: chave `5d49242b9e72a573a38759d48fdab1e6` servida em
`/5d49242b9e72a573a38759d48fdab1e6.txt` (HTTP 200) e endpoint `POST /api/public/indexnow`
protegido pela mesma chave, aceitando apenas URLs do domínio canônico.

## 10. Sitemap.xml

`https://touristtalk.com.br/sitemap.xml` — 45 URLs (22 estáticas + 23 de conteúdo),
todas 200, sem privadas, sem tokens, sem URLs artificiais. `lastmod` por página
(estáticos em `CONTENT_LASTMOD`; conteúdo em `entity.updated`). Alternativas hreflang
apenas para os três idiomas reais. Pendência P10: incluir as páginas-hub nas alternativas.

## 11. robots.txt

`Sitemap:` aponta para o sitemap canônico. A política é um **único bloco** `User-agent: *`
com `Allow: /` seguido dos `Disallow:` das áreas privadas (`/auth`, `/app`, `/admin`,
`/painel`, `/inicio`, `/atendimento`, `/convite`, `/q/`, `/demo/`, `/api/`). Nenhum
`Disallow: /` acidental.

Os grupos por robô (`User-agent: Googlebot`, `Bingbot`, `DuckDuckBot`, `YandexBot`,
`GPTBot`, `ClaudeBot`, `Applebot`, `Amazonbot`, `CCBot`, `meta-externalagent`,
`MistralAI-User` e outros, cada um apenas com `Allow: /`) foram **removidos de propósito**:
quando um robô tem grupo próprio, a regra geral deixa de se aplicar a ele e os bloqueios
privados são neutralizados exatamente para esse robô. Com um único bloco, a mesma política
vale para todos, inclusive os bots de IA, que continuam permitidos no conteúdo público.

Permitir o rastreamento no `robots.txt` **não** garante indexação nem citação por IA: isso
depende de acesso HTTP real, HTML público, canonical, sitemap, qualidade e relevância do
conteúdo, links internos/externos, Search Console/Bing Webmaster e das políticas de cada
sistema — o robots.txt apenas retira o bloqueio.

## 12. Canonical

Absoluto, HTTPS, mesmo domínio, uma ocorrência por página, autorreferente em todas as
rotas públicas verificadas; na home coincide com o canônico escolhido pelo Google
(`googleCanonical == userCanonical`). Nenhum canônico apontando para a home.

## 13. Hreflang / idiomas

Três idiomas reais (`pt-BR`, `en`, `es`) com URLs próprias e localizado, canonical próprio,
ciclo de retorno completo no sitemap (96 alternativas, todas 200) e `x-default`.
Nenhum idioma declarado sem página correspondente.

## 14. Structured data (JSON-LD)

`Organization` + `WebSite` + `SoftwareApplication` (home) e `WebPage`/`TouristAttraction` +
`BreadcrumbList` + `FAQPage` por página, referenciando a mesma entidade por `@id`. Nenhum
schema artificial: páginas de situação não são marcadas como atração turística; nenhuma
avaliação, evento ou produto inventado.

## 15. Renderização e HTML público

SSR entrega o conteúdo completo no HTML inicial (título, H1, parágrafos, links, CTA).
Nenhuma reescrita de frontend foi necessária. Páginas autenticadas não são SSR
(`ssr: false`) e agora estão ocultas do índice.

## 16. Indexabilidade

`noindex` somente em áreas privadas/tokenizadas; conteúdo público liberado. Redirecionamentos
legados agora permanentes (301). Hosts de pré-visualização recebem `X-Robots-Tag: noindex,
nofollow` via `src/server.ts`, evitando conteúdo duplicado fora do domínio oficial.

## 17. Resultados de buscas externas (`site:`)

Nenhuma consulta `site:touristtalk.com.br` foi executada a partir deste ambiente (sem acesso
a SERP ao vivo), e a ausência de resultado não seria prova absoluta de não indexação. A
evidência oficial usada aqui foi a inspeção de URL do Search Console, que confirma a home
indexada e o restante descoberto. Recomendo ao time rodar `site:touristtalk.com.br` no
navegador e anotar a contagem como linha de base da Fase 02.

## 18. Riscos e o que não foi alterado

- Nenhum módulo de aplicativo, rota autenticada, política de segurança, tabela ou migration
  foi modificado; a única mudança estrutural é o `lang` do shell e o `statusCode` dos
  redirecionamentos legados.
- `noindex` em rotas privadas não remove páginas já indexadas (nenhuma está); se aparecer
  alguma, basta a reindexação.
- O aviso do scanner sobre a política de atendentes é estático (subquery auto-referencial
  interpretada como tautologia); os testes ao vivo provam o bloqueio cross-tenant — mantido
  como defesa em profundidade, sem relação com SEO.
- Risco real de SEO: publicar conteúdo novo em grande volume sem diferenciação. A medição
  atual (similaridade ≈0,29) mostra páginas distintas; manter esse controle na Fase B.

## 19. Recomendações (ordem sugerida)

1. ~~**Republicar**~~ — **feito**: P1–P4 e P12 publicados em `https://touristtalk.com.br/`
   e verificados no domínio canônico (evidências na seção 7).
2. **Vincular a conta do Search Console ao projeto** (P8) e reenviar o sitemap uma única
   vez; depois usar IndexNow para páginas novas/alteradas.
3. **Conectar o Bing Webmaster Tools** e verificar o domínio (P9 da fase anterior).
4. **Imagens próprias + `og:image` dedicado** por página (1200×630) — hoje é a captura do
   hosting, idêntica em todo o site.
5. **Core Web Vitals**: medir antes de otimizar; nenhuma correção foi feita às cegas.
6. **FASE B** — biblioteca "How to communicate…" com conteúdo próprio por página, mantendo
   o controle de similaridade.
7. **`llms.txt`** continua complementar: atualizado junto com o registro, sem substituir HTML.

## 20. Métricas do funil (linha de base)

| Métrica | Valor atual (fonte) |
|---|---|
| Descoberta | 45 URLs no sitemap aceito (Search Console) |
| Rastreamento | Home rastreada 2026-09-13 (MOBILE, SUCCESSFUL) |
| Renderização | Conteúdo completo no HTML inicial (verificado) |
| Indexação | 1 página indexada (home); demais "discovered, not indexed" |
| Ranking | Sem dados (Search Console, 28 dias) |
| Cliques | Sem dados (Search Console, 28 dias) |
| Conversão | Não medido — sem instrumento de análise pública |
| Citação por IA | Não observada; `llms.txt` e entidade publicados |

**Critério de aceite desta fase:** relatório entregue, correções técnicas aplicadas e
validadas (typecheck, testes, inspeção das rotas), sem tocar em módulos do aplicativo.
A reindexação das demais páginas depende do Google e deve ser re-medida na Fase 02 —
build verde não é prova de SEO; a prova é a inspeção de URL.
