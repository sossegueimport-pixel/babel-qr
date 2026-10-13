# Decisões técnicas (ADR resumido)

Formato: decisão · porquê · alternativas · consequência. Nunca apagar; marcar "Substituída por ADR-n".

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
