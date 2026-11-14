# Próximos passos (prioridade)

| # | Tarefa | Bloqueio |
|---|---|---|
| 1 | Adicionar chaves live da Stripe (secret, webhook secret, Payment Method Configuration) e fazer pagamento real de baixo valor | Responsável precisa fornecer as chaves e autorizar |
| 2 | Publicar o site (hub de eventos e páginas novas ainda não publicados) | Autorização explícita para publicar |
| 3 | Google Search Console: enviar sitemap das 66 URLs | Acesso do responsável à conta Google |
| 4 | Homologar conversa bilateral em dois aparelhos reais (TRAVAS 1–6 em `roadmap.md`) | Teste humano com dois dispositivos |
| 5 | Diagnóstico ponta a ponta microfone → tradução → reprodução | — |
| 6 | Painel do comerciante em seções; painel admin financeiro/operacional | — |
| 7 | i18n: remover textos pt-BR fixos | — |
| 8 | Hub de eventos: 12 temas restantes (sem inventar datas/ingressos) | Fontes oficiais por tema |
| 9 | Marketing: contato com pousadas/hotéis, respostas em comunidades (plano em `/mnt/documents/marketing/`) | Ação do responsável |

## Instruções para a próxima sessão
- 2026-11-14: navegação cruzada dos oito segmentos completa e validada localmente (PT/EN, desktop/celular). Publicação aguarda autorização; não há página faltante para os quatro cenários — /quiosques, /transporte, /receptivos e /lojas já existentes foram reutilizadas.
- Anúncios (2026-10-27): objetivo confirmado = cadastros gratuitos de comércios brasileiros em cidades turísticas internacionais; pesquisa em Files `marketing/competitor_research.html`. Próxima decisão: canal. Depois confirmar cidades, configurar conta e validar cadastro/conversão/consentimento; corrigir promessas do destino somente com aceite. Não anunciar >100 idiomas/offline sem prova. Nenhum orçamento ou gasto autorizado.
- SEO (2026-10-27): publicado com 90 URLs 200; textos corrigidos (27 idiomas, pré-pago sem mensalidade). IndexNow respondeu 429 (limite temporário) — reenviar mais tarde. Google: enviar sitemap.xml no Search Console (ação do responsável).
 - E-mails: acompanhar DNS de notify.touristtalk.com.br em More → Emails; após publicação autorizada, validar envio/link dos seis e-mails de autenticação. Para e-mails do app, definir avisos antes de conectar templates/gatilhos.
1. Ler `PROJECT_CONTEXT.md` e `AGENTS.md`.
2. Rodar `bunx tsgo --noEmit` e `bun test` para confirmar a linha de base.
3. Escolher a tarefa de maior prioridade sem bloqueio; ao terminar, seguir o procedimento de manutenção.

- 2026-11-14: melhorias de atendimento remoto e /airbnb verificadas no preview; aguardam autorização de publicação. Após publicar, conferir sitemap de 91 URLs e cobertura de indexação sem prometer posição ou inclusão automática.
- 2026-11-14: quatro correções de segurança selecionadas implementadas e testadas; aguardam publicação autorizada. Demais alertas não alterados. Após publicar, reavaliar por análise profunda; teste live Efí e revogação em aparelhos reais continuam [NV].
