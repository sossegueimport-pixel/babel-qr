# Testes e validações

## Como reproduzir
- Tipos: `bunx tsgo --noEmit`
- Unitários: `bun test` (suítes em `tests/core/*` e `tests/security/secrets.test.ts`)

## Último resultado real
| Data | Tipos | Testes |
|---|---|---|
| 2026-10-13 | limpo | 251 pass / 0 fail, 840 expects, 29 arquivos |
| 2026-10-25 (SEO) | build automático OK às 19:13:07 UTC | 9 pass / 0 fail (`seo-foundation` + `directory`) |

Verificação HTTP de SEO (2026-10-25): 89 URLs do sitemap no preview retornam 200, título/descrição únicos, og:title, og:description, og:type, twitter:card e html lang presentes. Home publicada já entrega lang pt-BR e OG completo; nenhuma publicação efetuada nesta tarefa.

## Cobertura existente (por arquivo de teste)
autorização, RBAC, capacidades, entitlements, flags/admin, máquina de conversa e de utterances, canal/ponto, dispatch, ledger de créditos, pacotes, pricing, motor econômico, payment-mode, flags de pagamento, gateway Efí, offline e licença, indicações e recompensas, risco Jev, abuso, QR, SEO, segurança e varredura de segredos.

## Validações manuais registradas
- Checkout Stripe em modo teste (pacote 100 min) concluído com crédito via webhook [declarado em sessão anterior; reexecução: NV].

## Não verificado / pendente
- 2026-10-27 — anúncios: páginas públicas home, /hoteis e /auth inspecionadas com Chromium; formulário de cadastro PT-BR abriu, e-mail/senha obrigatórios, sem erros de página observados na última verificação. Nenhuma submissão, confirmação de e-mail ou conversão validada. Google Ads/Meta status retornaram connected=false. Só documentos alterados; testes de aplicação não executados nesta pesquisa.
- 2026-10-24 — auth emails: seis templates renderizados com React Email; preview signup inspecionado no Chromium; preview sem credencial e webhook sem assinatura retornam 401; 3 testes de segredos passaram. Entrega real e confirmação pelo link não verificadas (DNS/publicação pendentes).
- 2026-10-24 — base Lovable Emails: 3 testes de segurança passaram (`bunx vitest run tests/security/secrets.test.ts`); POST de preview sem credencial retorna 401 Unauthorized; build automático OK. Envio real não realizado: domínio em verificação DNS e nenhum template/gatilho solicitado.
- Jornada bilateral completa em dois navegadores/celulares reais.
- Pagamento live de baixo valor.
- Responsividade da tela de atendimento em Android/iPhone.

## 2026-11-14 — Atendimento remoto e descoberta
- `bun test`: 312 pass, 0 fail; `bunx vitest run tests/core/seo-foundation.test.ts`: 5 pass. A tentativa de executar todas as suítes com Vitest não carregou os 14 arquivos legados que importam bun:test; executados com sucesso pelo Bun, sem alteração dos testes.
- Build automático OK (11:57:38 UTC); nenhuma checagem manual de tipos/build.
- Chromium: navegação Home → /airbnb, alternância PT/EN, hotéis/restaurantes/funcionamento com um H1, sem pageerror; celular 390×844 sem overflow horizontal.
- sitemap XML 200, 91 URLs incluindo /airbnb; llms-full.txt 200 com contexto de temporada. Nada publicado; nova indexação e conversação bilateral não testadas nesta tarefa editorial.
