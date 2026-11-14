# Decisões técnicas (ADR resumido)

Formato: decisão · porquê · alternativas · consequência. Nunca apagar; marcar "Substituída por ADR-n".

- **Navegação de segmentos pelo catálogo compartilhado** (2026-11-14) · reutilizar as oito páginas existentes e centralizar rótulos PT/EN no catálogo · evita rotas duplicadas e permite links para todos os outros segmentos na página genérica.

1. **Azure Speech como único tradutor** · requisito do produto e privacidade · OpenAI/GPT rejeitados · todo áudio passa por `TranslationService`.
2. **CORE único (anti-hidra)** · evitar serviços duplicados por segmento · módulos por nicho rejeitados · novas capacidades entram parametrizadas por `context`.
3. **Servidor autoritativo para conversa** · consistência entre duas pontas · estado só no cliente/broadcast rejeitado · máquina em `core/conversation/machine.ts`, sequência server-side.
4. **Stripe como provedor do MVP (BR + exterior)** · liberação rápida, Pix + cartão · Efí como principal adiada · Efí preservada desligada.
5. **Somente pré-pago (pacotes de minutos)** · simplicidade e risco · assinatura mensal rejeitada (substitui planos/Passe Diário) · tabelas de planos mantidas como legado.
6. **Stripe Checkout Sessions, não Connect/PaymentIntent direto** · sem contas conectadas, evita PCI e tela própria · blueprint Connect rejeitado em 2026-10.
7. **Gateway Efí em Cloud Run com mTLS + HMAC** · edge runtime não faz mTLS · certificado no app rejeitado.
8. **Preço publicado só com confirmação do admin** · recalcular não pode mudar preço sozinho · `AUTO_MARGIN_ENABLED` desligada.
9. **Jev/IA apenas sinal auxiliar** · IA nunca decide segurança, saldo ou pagamento.
10. **Balão pós-hidratação com `data-nosnippet` em vez de banner de topo** · não poluir snippets de busca.
11. **Documentação viva em `PROJECT_CONTEXT.md` + docs modulares** (2026-10-13) · retomar contexto sem reinvestigar.
12. **Métodos de pagamento da Stripe vêm da conta, nunca bloqueiam a compra** (2026-10-20) · o ID `STRIPE_PAYMENT_METHOD_CONFIGURATION_ID` salvo era da conta antiga de teste e derrubava todo checkout live ("No such payment_method_configuration") · se o ID não existir na conta atual, o checkout é refeito sem ele (BRL: Pix + cartão) · teste em `tests/core/billing.test.ts`.
13. **E-mails gerenciados, sem infraestrutura duplicada** (2026-10-24) · base única de templates e envio servidor pelo Lovable Emails; sem filas, tabelas ou endpoint genérico · domínio notify.touristtalk.com.br em verificação; nenhum gatilho de envio adicionado nesta configuração.
14. **Auth emails pelo scaffold oficial** (2026-10-24) · handler gerenciado preservado para verificação/dispatch dos seis tipos; estilos compartilhados compatíveis com clientes de e-mail · não alterar regras de login/confirmação para personalizar aparência.
15. **SEO por página, não por duplicação na raiz** (2026-10-25) · metadados específicos permanecem no head da página; idioma do documento continua derivado do caminho no shell · HTML entregue é a evidência para distinguir omissões de alertas incorretos da revisão.
16. **Contexto editorial por segmento reutilizável** (2026-11-14) · dados PT/EN em segment-context consumidos pela página compartilhada e LLMs; /airbnb é apenas apresentação, sem integração Airbnb ou operação própria · comparações sem alegações não verificadas sobre concorrentes.
17. **Convites e revogação na raiz de autorização** (2026-11-14) · chaves validadas pelo CORE e filtros de igualdade; atribuição histórica de atendente exige vínculo atual · impede injeção de filtro e renovação de credencial após remoção, sem duplicar fluxos ou alterar a demo.
18. **Efí webhook falha fechado** (2026-11-14) · segredo configurado obrigatório; allowlist é adicional · configuração ausente nunca pode confirmar pagamento. Stripe, roteamento desativado da Efí e carteira preservados.
