# Testes e validações

## Como reproduzir
- Tipos: `bunx tsgo --noEmit`
- Unitários: `bun test` (suítes em `tests/core/*` e `tests/security/secrets.test.ts`)

## Último resultado real
| Data | Tipos | Testes |
|---|---|---|
| 2026-10-13 | limpo | 251 pass / 0 fail, 840 expects, 29 arquivos |

## Cobertura existente (por arquivo de teste)
autorização, RBAC, capacidades, entitlements, flags/admin, máquina de conversa e de utterances, canal/ponto, dispatch, ledger de créditos, pacotes, pricing, motor econômico, payment-mode, flags de pagamento, gateway Efí, offline e licença, indicações e recompensas, risco Jev, abuso, QR, SEO, segurança e varredura de segredos.

## Validações manuais registradas
- Checkout Stripe em modo teste (pacote 100 min) concluído com crédito via webhook [declarado em sessão anterior; reexecução: NV].

## Não verificado / pendente
- Jornada bilateral completa em dois navegadores/celulares reais.
- Pagamento live de baixo valor.
- Responsividade da tela de atendimento em Android/iPhone.
