# Página-hub "Como me comunicar em viagem" (EN / PT / ES)

Hoje o site não tem uma página única, em inglês, que responda à busca do turista
("translation", "how to communicate", "language barrier") e, na mesma página,
às dores do comerciante. As páginas existentes são por segmento (hotéis,
restaurantes...) e em português.

## O que será criado

Três páginas irmãs, mesmo conteúdo em idiomas diferentes, ligadas por hreflang:

- `/communicate` — inglês (página principal, alvo do turista internacional)
- `/comunicar` — português
- `/comunicarse` — espanhol

Cada página traz:

1. **Resposta direta no topo** — o que fazer quando você não fala o idioma local:
   escanear o QR Code do lugar, falar no seu idioma, ouvir a resposta traduzida.
   Sem app, gratuito para o turista.
2. **Grade de situações com ícones** (cada cartão com as duas dores lado a lado —
   turista e comerciante — e link interno):
   restaurante, hotel, hostel/pousada, ônibus, rodoviária, táxi, apps de corrida,
   transfer, aeroporto, cruzeiro, atrações turísticas, lojas, quiosque de praia,
   eventos/feiras.
3. **Duas colunas de dores**: "Você é turista" x "Você atende turistas",
   cada uma com CTA própria (`/demo` e `/pricing`).
4. **Links cruzados de navegação** para as páginas de segmento já existentes
   (`/hoteis`, `/restaurantes`, `/transporte`, `/receptivos`, `/lojas`,
   `/quiosques`, `/eventos`) e para os destinos do conteúdo público
   (`/en/...`, `/pt-br/...`) — Brasil, Rio, Cristo Redentor, Foz do Iguaçu,
   e as situações restaurante/hotel/aeroporto.
5. **FAQ** curta com as perguntas reais de busca.

## Detalhes técnicos

- Novos arquivos: `src/routes/communicate.tsx`, `src/routes/comunicar.tsx`,
  `src/routes/comunicarse.tsx` e um módulo de dados compartilhado
  `src/lib/content/communicate.ts` (situações + ícones lucide + rotas de destino,
  um registro por idioma).
- Cada rota define `head()` próprio: title, description, og:*, twitter:card,
  canonical absoluto e `link rel="alternate" hreflang` para as três versões +
  `x-default` apontando para a versão em inglês (público-alvo internacional).
- JSON-LD por página: `WebPage` + `BreadcrumbList` + `FAQPage`, reaproveitando o
  padrão já usado em `src/lib/content/registry.ts` (sem duplicar o gerador de
  entidades — este é um hub editorial, não uma entidade geográfica).
- `src/lib/seo/urls.ts`: adicionar os três caminhos a `STATIC_PATHS`, o que já
  os inclui automaticamente em `/sitemap.xml` e `/llms.txt`.
- Link no rodapé (`SiteShell.tsx`) para a página do idioma ativo, evitando
  página órfã.
- Ícones via `lucide-react`, tokens de cor existentes, sem cores fixas.

## Fora do escopo

Autenticação, QR, Conversation, realtime, tradução, créditos, pagamentos e as
páginas de conteúdo já publicadas não são alterados.
