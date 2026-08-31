# TouristTalk — Homologação (Fase A → C)

## Concluído
- [x] EntitlementService central (`core/capabilities.ts` + `core/entitlement.server.ts`)
- [x] QR operacional exige pagamento confirmado (criar/editar/regenerar)
- [x] Fonte única de direito comercial (offline reutiliza `resolveBillingSource`)
- [x] Auditoria `QR_CREATED` / `QR_DISABLED`
- [x] Testes de capacidade (79 testes verdes)

## Fase A — sanitização (pendente)
- [x] Gate `CAN_CREATE_STAFF` em team.functions (mesma raiz: `assertCapability`)
- [x] Convite de colaborador: link + QR + código curto (TT-XXXXXX), sem depender de e-mail
- [x] Pontos de atendimento (locations) com descrição, idioma principal e capacidade
- [ ] Distribuição do chamado por ponto (disponível → menor carga → round-robin)
- [ ] QR por ponto de atendimento (tenant → ponto), não por pessoa
- [ ] Painel do comerciante em seções (Visão geral / QR / Atendimento / Equipe / Pontos / Uso / Plano / Pagamentos)
- [ ] Compartilhamento: Web Share API + baixar + imprimir + copiar link
- [ ] i18n: remover strings pt-BR hardcoded; arquivos /locales
- [ ] Painel admin da plataforma (dashboard, financeiro, operacional)
- [ ] Separar DEMO/HOMOLOGAÇÃO de PRODUÇÃO explicitamente

## Fase B — homologação E2E
- [ ] Testes 1–19 da instrução (turista sem login, bloqueio sem pagamento, fila, expiração, webhook duplicado, idioma, bluetooth, offline "preparado")
- [ ] Responsividade Android/iPhone/desktop na tela de atendimento

## Fase C — congelamento da raiz
- [ ] Documentar serviços centrais e travar contratos
