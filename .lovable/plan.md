# FASE A.1 — Sanitização e consolidação da raiz

Objetivo: uma conta só, sessão que nunca "desloga" na navegação, e uma única
autoridade decidindo acesso — antes de qualquer novo recurso do roadmap.

## 1. Conta única com dois modos

- O usuário não tem conta de turista e conta de comerciante: tem `modo atual`.
- Novo `AccountModeService` no CORE resolve, no servidor, quais modos a conta
  possui (turista sempre; comerciante quando existe vínculo com estabelecimento)
  e qual está ativo.
- Botão "Trocar para Turista / Trocar para Comerciante" no topo da área logada.
  Trocar de modo muda o que aparece, nunca cria conta nem exige novo login.
- Quem ainda não tem estabelecimento continua no modo turista e vê um convite
  para criar o estabelecimento — sem bloquear o resto.

## 2. Área pública x área autenticada

- Público continua em `/`, `/como-funciona`, `/planos`, páginas de segmento.
- Área logada passa a viver sob um prefixo próprio (`/app/...`), com barra
  superior fixa: saudação, modo atual, acesso e atalhos.
- "Início", quando autenticado, leva ao **Meu Dashboard**, nunca à landing.
- Rotas antigas (`/painel`, `/atendimento`, `/inicio`, `/admin`) passam a
  redirecionar para o destino novo, para não quebrar links já enviados.

## 3. Dashboard como centro de comando

Uma tela única, grande e legível:

```text
Olá, Paulo
Modo atual: 🧳 Turista            [ Trocar ]

🟢 PACOTE ATIVO — 245 minutos     ████████░░     expira em 7 dias
[ COMEÇAR CONVERSA ]

Atalhos: Conversar · Meu QR · Meu pacote · Minha conta
(no modo comerciante ainda: Equipe · Pontos · Atendimento · Consumo)
```

Sem pacote, o mesmo bloco mostra "Teste gratuito — 3 minutos" ou
"Ative um pacote para continuar", com o botão de compra.

## 4. Pacote = carteira de minutos

- Passa a existir uma carteira de créditos: minutos comprados, minutos usados,
  data de validade, capacidades liberadas (offline incluído).
- Passe diário, 5 dias e mensal viram pacotes com minutos e validade — preços e
  quantidades editáveis pelo Admin, sem tocar no motor de tradução.
- Demo continua isolada: limite curto, não gera direito comercial, e ao acabar
  mostra "Seu teste terminou. Escolha um pacote para continuar."

## 5. Consumo só no servidor

- O celular apenas exibe o saldo. Quem debita é o servidor, ao fechar cada
  trecho de conversa, gravando no histórico de consumo.
- Sem saldo, a sessão de tradução não abre — a mesma checagem para turista,
  comerciante, atendimento por QR e uso offline.

## 6. Pagamento: pedido → webhook → crédito

- Cada compra cria um **pedido** com identificador único; o mesmo pedido é
  reaproveitado se o usuário clicar de novo, atualizar a página ou voltar
  depois (nunca gera segunda cobrança na Efí).
- Minutos só são creditados quando o webhook confirmado marca o pedido como
  pago — nunca porque a tela disse "sucesso".
- Webhook repetido, pagamento fora do navegador e navegador fechado no meio do
  Pix passam a ter comportamento coberto por teste.

## 7. Uma autoridade só

- `EntitlementService` responde a todas as perguntas: pode traduzir, criar QR,
  criar equipe, criar ponto, atender, usar offline, quantos minutos, até quando.
- Turista sem pacote continua lendo QR de comerciante de graça; criar QR próprio
  exige pacote. Comerciante sem pacote: "Ative um pacote para criar seu QR".
- Offline é capacidade do pacote ativo, com autorização assinada e fila de
  consumo sincronizada depois — não uma segunda economia.

## 8. Limpeza

- Remoção de rotas, componentes e helpers órfãos encontrados na varredura.
- Auditoria das operações críticas (pedido, pagamento, crédito, QR, sessão).
- Conferência de que nenhuma chave Azure/Efí/Stripe aparece no navegador.

## Detalhes técnicos

- Novos módulos no CORE, sem segunda raiz: `core/account/mode.ts` +
  `mode.server.ts`, `core/credits/` (saldo, débito, ledger) e `core/orders/`
  (pedido idempotente) — reaproveitando `billing.server.ts` e
  `entitlement.server.ts` que já existem.
- Banco: tabela de pedidos, tabela de carteira/créditos e movimentos de consumo,
  com RLS por dono e GRANTs; `payments` passa a referenciar o pedido.
- Rotas: `src/routes/_authenticated/app/*` para dashboard, turista, comerciante,
  pagamentos, plano, QR, equipe, atendimento; rotas antigas viram redirecionos.
- `resolveBillingSource` passa a considerar também saldo de minutos; nenhuma
  função nova decide acesso por conta própria.
- Testes: modo de conta, débito de minutos, idempotência de pedido, webhook
  duplicado, expiração, negação de QR sem pacote, jornada E2E turista e
  comerciante.

## Ordem de execução

1. Conta única + rotas autenticadas + dashboard (nada quebra, sem banco novo)
2. Pedidos e carteira de minutos (migração + billing)
3. Consumo no servidor + entitlement unificado
4. Limpeza, auditoria e testes E2E
