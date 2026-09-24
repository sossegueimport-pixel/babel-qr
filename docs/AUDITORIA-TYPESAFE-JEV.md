# AUDITORIA TYPESAFE — JEV / TYPED DECISION MODELS

Data: 2026-09-24 (UTC). Somente auditoria: **nenhum código, banco, auth, billing, carteira ou tradução alterado.**

## 1. Disponibilidade real (confirmada no ambiente)
Consulta autenticada a `GET https://ai.gateway.lovable.dev/v1/models` com a chave do projeto (`workspace_models: included`):

| Campo | Valor |
| --- | --- |
| ID oficial | `typesafe/jev-latest` ("Jev Latest", dono `typesafe`) |
| Status | disponível, `deprecated: false`, sem data de expiração |
| Entrada / saída | somente texto (JSON textual) → respostas tipadas |
| Contexto | 32.000 tokens; corpo HTTP até 1 MiB |
| Retenção de dados | `zero` (superfície `systemone`) |
| Preço de tabela | entrada 0,000000042 por token (≈ 0,042 por 1 milhão); saída 0. Cobrado nos créditos de IA do workspace |

Não foi feita nenhuma chamada real ao modelo nesta fase (sem custo, sem código).

## 2. Integração encontrada no projeto
Nenhuma. Não há chamada ao AI Gateway, `systemone` ou Jev em `src/`. Existe apenas o **contrato preparado na Etapa 12**:
- `src/lib/core/decisions/decision.ts` — `RiskDecision`, `RewardGate`, `DecisionRecord`, `parseAuxiliaryRisk`, `AuxiliaryRiskProvider` (padrão `noAuxiliaryProvider`), `combineWithAuxiliary` (só escala, nunca libera), `decisionAuditMetadata`.
- `src/lib/core/referrals/abuse.ts` — antiabuso determinístico que já produz `DecisionRecord` (`deterministic-v1`).
- `src/lib/core/referrals/rewards.server.ts` — único ponto de consumo (`rewardReferral` recebe um `AuxiliaryRiskProvider` opcional).

## 3. Como é a chamada
- Endpoint nativo: `POST https://ai.gateway.lovable.dev/v1/systemone`, **somente no servidor**.
- Headers: `Authorization: Bearer <LOVABLE_API_KEY>`, `Content-Type: application/json`, `X-Lovable-AIG-SDK: fetch`.
- Corpo: `{ model: "typesafe/jev-latest", state, questions }`. Não é chat: sem `messages`, `stream` ou `response_format`. Resposta JSON sem streaming.
- SDK: não se usa AI SDK/chat; `fetch` direto. Não existe texto livre para interpretar.

## 4. Saída estruturada suportada
Três primitivas tipadas por pergunta (`answers[id]`):
| Tipo | Retorno |
| --- | --- |
| `choice` | `.choice` (ID de opção fechada, até 255), `.probabilities`, `.confidence` |
| `score` | `.score` (média ponderada 0..n-1 de 2–10 níveis), `.legend`, `.probabilities`, `.confidence` |
| `noul` | `.noul` = probabilidade de "sim" em [0,1] (sem confidence separado) |

Isso é compatível com os contratos existentes: `choice` → `RiskDecision` (LOW/MEDIUM/HIGH), `confidence` → `DecisionRecord.confidence`. O formato sugerido no pedido (ALLOW/BLOCK/THROTTLE) pode ser uma `choice` fechada, mas **BLOCK nunca seria aplicado direto**; a política determinística decide.

## 5. Requisitos
- Segredo `LOVABLE_API_KEY` — **já existe** no projeto.
- Nenhum SDK novo, nenhum pacote, nenhuma tabela nova.
- Ambiente: o mesmo gateway atende preview e produção; teste controlado exigiria uma flag desligada por padrão (reutilizar o sistema de flags existente, ex.: nova chave no mesmo enum).

## 6. Custos
Por decisão, a entrada típica (sinais de uma indicação + 1 pergunta) fica em centenas de tokens → fração irrisória de crédito. Saída gratuita. Custo real deve ser medido nos registros do AI Gateway após o primeiro teste.

## 7. Limitações
- Só texto; sem imagens/áudio.
- Resultado é probabilístico e precisa de calibração com dados reais do TouristTalk — hoje **não há volume** de indicações para calibrar limiares.
- Sem memória entre chamadas: todo o contexto vai em `state`.
- Falhas do gateway (402/403/429/5xx) devem degradar para "sem sinal auxiliar" (a decisão determinística continua valendo).

## 8. Segurança
- Chamada só no servidor; chave nunca no navegador.
- Enviar apenas o mínimo: nomes de sinais (`shared_device`, `referrer_velocity`…), contagens e intervalos. **Nunca** e-mail, nome, CPF, tokens, client_hash bruto, UUIDs, valores financeiros, áudio ou conteúdo de conversa.
- Retenção zero confirmada na superfície usada.
- Resposta validada por `parseAuxiliaryRisk`; qualquer coisa fora do contrato é descartada.

## 9. Possíveis usos no TouristTalk (só avaliação)
| Uso | Adequação |
| --- | --- |
| Risco de abuso em indicação | Boa — já existe o gancho; sinal auxiliar que só escala para REVIEW |
| Comportamento anômalo de sessão/uso | Boa, futura, como sinal para revisão |
| Roteamento de atendimento / prioridade de fila | Possível; hoje o dispatcher é determinístico e suficiente |
| Classificação de intenção de solicitação de suporte | Possível, sem autoridade sobre estado da conversa |
| Idioma/contexto ambíguo | Só se o Azure não resolver; nunca substituindo o Azure |
| Decisões auxiliares de UX | Baixa prioridade |

## 10. Usos proibidos
CreditWallet, ledger, pagamento, entitlement, Usage, autenticação, autorização, RLS, identidade, ownership, segurança, transições de Conversation/Session. O fluxo financeiro continua 100% determinístico: Provider Usage → Usage → CreditTransaction → CreditWallet. Jev não calcula, autoriza nem altera créditos. Onde uma regra determinística basta, não se usa IA.

## 11. Recomendação técnica de integração (para aprovação)
1. Um único adaptador `jevRiskProvider` implementando o `AuxiliaryRiskProvider` já existente, em módulo server-only (ex.: `src/lib/core/decisions/jev.server.ts`). Nada de JevService2/NewDecisionEngine/NewGateway.
2. Uma pergunta `choice` (LOW/MEDIUM/HIGH) sobre os sinais estruturados; mapear `.choice` + `.confidence` para o contrato e passar por `parseAuxiliaryRisk`.
3. `combineWithAuxiliary` mantém a regra: só GRANT → REVIEW com HIGH ≥ 0,8; nunca libera, nunca nega.
4. Ligar atrás de uma flag nova no sistema existente, desligada por padrão; auditoria já registrada em `REFERRAL_RISK_ASSESSED` com `model_version`.
5. Falha, timeout de rede ou resposta inválida → sem sinal auxiliar.
6. Testes: contrato válido/inválido, falha do gateway, e garantia de que o modelo nunca muda GRANT/DENY de forma permissiva.

Fluxo: INPUT → VALIDATION → sinais determinísticos → (Jev, opcional) → parseAuxiliaryRisk → política determinística → ação → auditoria.

## 12. Arquivos reutilizáveis
`src/lib/core/decisions/decision.ts`, `src/lib/core/referrals/abuse.ts`, `src/lib/core/referrals/rewards.server.ts`, `src/lib/core/flags.ts` / `flags.server.ts`, `audit_logs`, `tests/core/typesafe-abuse.test.ts`.

## 13. Conclusão
Jev está disponível de verdade neste projeto (`typesafe/jev-latest`, retenção zero, chave já configurada). O projeto já tem o encaixe tipado certo. **Nenhum código foi alterado**; a integração só deve ser implementada após aprovação desta arquitetura.
