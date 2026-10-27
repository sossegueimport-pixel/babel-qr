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
- Anúncios (2026-10-27): objetivo confirmado = cadastros gratuitos de comércios brasileiros em cidades turísticas internacionais; pesquisa em Files `marketing/competitor_research.html`. Próxima decisão: canal. Depois confirmar cidades, configurar conta e validar cadastro/conversão/consentimento; corrigir promessas do destino somente com aceite. Não anunciar >100 idiomas/offline sem prova. Nenhum orçamento ou gasto autorizado.
- SEO (2026-10-25): publicar os ajustes de metadados somente após autorização e executar Rescan na aba SEO & AI search. Idioma e OG da home já existem no HTML publicado; os dois alertas da revisão precisam ser reavaliados, não de duplicação de tags na raiz.
 - E-mails: acompanhar DNS de notify.touristtalk.com.br em More → Emails; após publicação autorizada, validar envio/link dos seis e-mails de autenticação. Para e-mails do app, definir avisos antes de conectar templates/gatilhos.
1. Ler `PROJECT_CONTEXT.md` e `AGENTS.md`.
2. Rodar `bunx tsgo --noEmit` e `bun test` para confirmar a linha de base.
3. Escolher a tarefa de maior prioridade sem bloqueio; ao terminar, seguir o procedimento de manutenção.
