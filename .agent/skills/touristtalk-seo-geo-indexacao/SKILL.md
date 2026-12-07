---
name: touristtalk-seo-geo-indexacao
description: Audita e automatiza SEO global, GEO (ChatGPT, Perplexity, Gemini, Claude), Schema.org, llms.txt e disparo em lote do IndexNow para todas as URLs do TouristTalk (touristtalk.com.br).
---

# Skill: TouristTalk — SEO Global, GEO & Indexação Automática

## Quando usar
- Sempre que novas páginas, idiomas, segmentos ou artigos forem publicados em `touristtalk.com.br`.
- Quando o usuário pedir para melhorar visibilidade no Google, Bing, ChatGPT Search, Perplexity ou Gemini.
- Após qualquer deploy importante para reindexar imediatamente via **IndexNow**.

## Procedimento obrigatório
1. **Auditoria ao vivo de indexabilidade:**
   - Verificar HTTP `200`, ausência de `noindex` indevido e presença de `application/ld+json` + `hreflang` nas rotas públicas principais (`/`, `/communicate`, `/comunicarse`, `/for-travelers`, `/for-business`, `/b2b`, `/airbnb`, `/hoteis`, `/restaurantes`, `/trade-fairs`).
   - Confirmar que `src/routes/__root.tsx` emite `<html lang="en">` em todas as rotas em inglês (`ENGLISH_STATIC_ROUTES` e `/en/*`), `lang="es"` em `/comunicarse` e `/es/*`, e `lang="pt-BR"` nas rotas PT.
2. **Checagem de ativos GEO / IA:**
   - `https://touristtalk.com.br/robots.txt` deve liberar `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, `Googlebot`, `Bingbot` nas páginas públicas e manter `Disallow` em `/auth`, `/app`, `/admin`, `/api/`, `/q/`, `/sos/`.
   - `https://touristtalk.com.br/llms.txt` deve abrir com o resumo em **Inglês (EN)** no topo + PT + ES + link do ecossistema PagCar / ID Guardian.
   - `https://touristtalk.com.br/sitemap.xml` deve listar todas as URLs canônicas `https://touristtalk.com.br/...` sem duplicatas nem sufixos de data.
3. **Disparo automático do IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex — R$ 0):**
   - Confirmar que `https://touristtalk.com.br/5d49242b9e72a573a38759d48fdab1e6.txt` retorna HTTP `200` com a chave `5d49242b9e72a573a38759d48fdab1e6`.
   - Ler todas as `<loc>` de `https://touristtalk.com.br/sitemap.xml` e enviar via `POST` JSON para:
     - `https://api.indexnow.org/indexnow`
     - `https://www.bing.com/indexnow`
     - `https://yandex.com/indexnow`
   - Registrar a quantidade exata de URLs enviadas e o status HTTP (`200`/`202`) de cada endpoint.
4. **Automação contínua:**
   - Manter `docs/seo/auto-indexnow.yml` sincronizado para execução automática no GitHub Actions (a cada push em `main` + semanal).
