# AUDITORIA DE INDEXAÇÃO, CRAWL E DESCOBERTA ORGÂNICA — FASE 02

Data: 2026-09-25 · Domínio canônico: `https://touristtalk.com.br/`
Escopo: somente SEO técnico. Nenhuma funcionalidade operacional (Conversation, Session, fila de áudios, Azure, CreditWallet, Usage, pagamentos, Efí, Stripe, Jev, auth, RBAC, Presence, Availability, dispatcher, QR) foi alterada.

---

## 1. Diagnóstico — por que o TouristTalk não era encontrado adequadamente

Causa técnica identificada com evidência:

**Os dados estruturados (JSON-LD) de 8 páginas públicas declaravam um domínio inexistente: `turistatalk.com.br` (com "a" extra).**

- `src/lib/niches.ts` — `nicheJsonLd()` usava `origin = "https://turistatalk.com.br"` como padrão, afetando as 7 páginas de segmento (`/hoteis`, `/restaurantes`, `/lojas`, `/quiosques`, `/transporte`, `/eventos`, `/receptivos`).
- `src/routes/solucoes.tsx` — o `ItemList` em JSON-LD montava URLs com o mesmo domínio errado.

Impacto: o grafo de entidade do site apontava para um domínio que não resolve, enfraquecendo a consistência semântica (Organization/WebSite/Service em `touristtalk.com.br` × URLs de itens em `turistatalk.com.br`) — exatamente o tipo de sinal que atrasa o Google de consolidar a entidade "TouristTalk = touristtalk.com.br".

Fatores fora do código (não são bugs):

- **Search Console não está conectado a este projeto** — sem leitura de cobertura/inspeção por aqui.
- **`www.touristtalk.com.br` não resolve (DNS ausente)** — quem digitar "www" cai no vazio; não afeta a indexação do domínio canônico, mas é uma pendência de DNS no provedor do domínio.
- Domínio jovem com poucas páginas e poucos links externos: parte do atraso é temporal/reputacional, não técnica.

## 2. Estado antes

| Item | Estado |
|---|---|
| robots.txt | OK — bloco único `User-agent: *`, `Allow: /`, bloqueios apenas de áreas privadas |
| sitemap.xml | OK — 200, XML válido, 45 URLs canônicas, 96 alternates hreflang, sem rotas privadas |
| canonical | OK em todas as páginas testadas (autorreferente) |
| noindex | OK — privadas com `noindex, nofollow`; públicas sem robots meta |
| renderização | OK — SSR entrega conteúdo essencial sem JS (5.210 chars de texto na home) |
| JSON-LD | **ERRO** — domínio `turistatalk.com.br` em 8 páginas |
| hreflang | OK — presente nas páginas de conteúdo (atributo `hrefLang`) e no sitemap |
| Search Console | Não conectado ao projeto |
| Bing/IndexNow | IndexNow implementado (`/api/public/indexnow` + arquivo de chave na raiz); Bing Webmaster não verificado (sem conexão) |

## 3. Problemas encontrados

| # | Problema | Arquivo | Rota | Causa | Impacto |
|---|---|---|---|---|---|
| 1 | JSON-LD com domínio inexistente `turistatalk.com.br` | `src/lib/niches.ts:435` | 7 páginas de segmento | valor padrão legado pré-renomeação do domínio | entidade inconsistente para crawlers |
| 2 | ItemList JSON-LD com o mesmo domínio errado | `src/routes/solucoes.tsx:31` | `/solucoes` | literal legado | idem |
| 3 | `www` sem DNS | provedor de domínio | `www.touristtalk.com.br` | registro DNS não criado | versão alternativa inacessível (fora do código) |
| 4 | Search Console desconectado | — | — | integração não vinculada | sem evidência de cobertura por esta via |

## 4. Correções aplicadas

- `src/lib/niches.ts`: `nicheJsonLd(niche, origin = SITE_ORIGIN)` — reutiliza o `SITE_ORIGIN` único de `src/lib/content/registry.ts` (regra anti-hidra; sem nova constante de domínio).
- `src/routes/solucoes.tsx`: `url: \`${SITE_ORIGIN}${n.route}\`` no ItemList.
- Nenhuma outra alteração. Nenhuma ocorrência restante de `turistatalk` em `src/` (restantes são registros históricos em `docs/`).

Verificado no preview após a correção: `/solucoes` e `/hoteis` emitem somente `https://touristtalk.com.br/...` no JSON-LD; zero ocorrências de `turistatalk`.

**A correção chega à URL pública na próxima publicação** — o site ao vivo serve o último build publicado.

## 5. URLs públicas (testadas externamente em 2026-09-25)

| URL | HTTP | Indexável | Canonical | Sitemap |
|---|---|---|---|---|
| `/` | 200 | sim | autorreferente | sim |
| `/how-it-works` `/solucoes` `/for-business` `/for-travelers` `/pricing` `/about` `/contact` `/privacy` `/terms` `/demo` | 200 | sim | autorreferente | sim |
| `/communicate` `/comunicar` `/comunicarse` | 200 | sim | autorreferente + hreflang completo | sim |
| `/hoteis` `/restaurantes` `/lojas` `/quiosques` `/transporte` `/eventos` `/receptivos` | 200 | sim | autorreferente | sim |
| `/pt-br/...` `/en/...` `/es/...` (24 páginas de conteúdo) | 200 | sim | autorreferente + hreflang + x-default | sim |
| `/para-hoteis` `/para-viajantes` (legadas) | 301 → destino em 1 salto | redirect | — | não (correto) |
| `/robots.txt` `/sitemap.xml` `/llms.txt` `/manifest.webmanifest` | 200 | — | — | — |

Redirect `http://` → `https://touristtalk.com.br/` em 1 salto, sem cadeia.

## 6. URLs privadas — proteção confirmada

`/app`, `/admin`, `/painel`, `/inicio`, `/atendimento`, `/auth`, `/q/{code}`, `/t/{slug}`, `/convite`, `/demo/{code}`, `/reset-password`: todas com `<meta name="robots" content="noindex, nofollow">` no HTML, fora do sitemap e bloqueadas no robots.txt. Hosts de preview recebem `X-Robots-Tag: noindex, nofollow` (src/server.ts). QR operacionais fora do sitemap.

## 7. Search Console

Conexão não vinculada a este projeto — impossível ler cobertura, inspeção de URL ou sitemap recebido por aqui. A verificação de propriedade existe (`/googlef9b8e973c2365389.html` publicado). Pendência: conectar a propriedade `touristtalk.com.br` para inspecionar URL por URL e classificar INDEXADA / DESCOBERTA / RASTEADA-NÃO-INDEXADA.

## 8. Testes

| Teste | Resultado |
|---|---|
| HTTP home/robots/sitemap/24+ páginas públicas | PASS |
| Redirects (http→https, /para-* → segmentos) | PASS (1 salto) |
| robots: público permitido, privado bloqueado | PASS |
| noindex nas privadas / ausência nas públicas | PASS |
| canonical autorreferente | PASS |
| Renderização SSR (conteúdo essencial sem JS) | PASS |
| H1 único + hierarquia H2 na home | PASS |
| title/description específicos por página | PASS |
| JSON-LD Organization/WebSite/SoftwareApplication na home | PASS |
| JSON-LD com domínio canônico (após correção) | PASS no preview / PENDENTE na URL ao vivo até publicar |
| Open Graph (og:url domínio de produção; og:image 200, 141 KB, CDN própria) | PASS |
| PWA manifest (nome/ícones/cores TouristTalk) | PASS |
| `bunx tsgo --noEmit` | PASS (0 erros) |
| `bun test` | PASS — 217 testes, 754 expectativas, 0 falhas |

## 9. Pendências

**CORRIGIDO**
- Domínio errado `turistatalk.com.br` no JSON-LD de 8 páginas.

**PENDENTE DE PUBLICAÇÃO**
- A correção do JSON-LD só vale na URL ao vivo após o próximo publish.

**PENDENTE DO GOOGLE**
- Conectar Search Console ao projeto; inspecionar URLs; o ritmo de indexação é do Google.

**PENDENTE DO BING**
- Verificar Bing Webmaster Tools; IndexNow já implementado e funcional.

**PENDENTE DE DNS (provedor do domínio)**
- Criar registro para `www.touristtalk.com.br` (redirect para o canônico).

**PENDENTE DE CONTEÚDO**
- Estratégia editorial internacional (somente após indexação técnica consolidada; sem páginas artificiais).

## 10. Critério final — situação atual

- **SITE TECNICAMENTE INDEXÁVEL: SIM** (após a correção do JSON-LD e a próxima publicação).
- **SITE JÁ INDEXADO: parcialmente** — home indexada conforme auditoria anterior; demais URLs dependem do Google.
- **SITE APARECENDO PARA BUSCAS: não verificável sem Search Console** — e depende de relevância/tempo, não de técnica.
