# TouristTalk — Atendimento Multilíngue Inteligente

Auditoria feita: a base atual já tem landing + páginas institucionais + nichos, i18n, auth, painel do comerciante, painel admin, billing (Efí/Stripe + Passe Diário), QR público `/q/$code`, demo com dois papéis e limites, sessões com heartbeat/timeout e integração Azure com token temporário no servidor.

O que **não** existe hoje e é o coração desta etapa: **locations, equipe/atendentes, RBAC por tenant, fila (support_request), dispatcher, aceite atômico e sessão host/guest ligada ao QR operacional**. Também não há PWA nem usage_ledger dedicado.

Nada será recriado. As evoluções entram por cima do que existe.

## Fase 1 — Modelo de dados (banco)

Novas tabelas (com GRANT + RLS por tenant):

- `locations` — merchant, nome, tipo (recepção, mesa, piscina…), status
- `merchant_members` — vínculo usuário↔merchant com papel `owner | admin | manager | attendant`
- `member_invites` — convite por e-mail, token, expiração
- `attendant_profiles` — idiomas, departamento, locations atendidos, estado `ONLINE_AVAILABLE | PAUSED | BUSY | OFFLINE`, `available_since`
- `support_requests` — merchant, location, qr, idioma do visitante, status `WAITING → OFFERED → ACCEPTED → IN_SESSION → COMPLETED | CANCELLED | EXPIRED`, atendente atribuído, timestamps
- `usage_ledger` — merchant, sessão, plano, país, provider, duração, custo estimado
- `platform_countries` — país, moeda, idioma padrão, gateway, status (base do Admin → Países)

Ajustes: `merchant_qrcodes` ganha `location_id` e `label`; `merchants` ganha `legal_name`/`trade_name`; `translation_sessions` ganha `support_request_id` e `attendant_user_id`. Novas chaves de `admin_settings` para timeouts (`queue_timeout`, `offer_timeout`, `session_timeout`, `idle_timeout`).

Função SQL `has_merchant_role(user, merchant, roles[])` (security definer) usada por todas as policies — isolamento de tenant validado no banco, não no frontend.

## Fase 2 — Dispatcher e fila (backend)

- `AttendantDispatcher` em módulo server-only, fora do React. Ranking: disponibilidade → location/departamento → idioma → menor carga → disponível há mais tempo.
- Idioma **nunca bloqueia**: sem atendente do idioma, escolhe qualquer disponível e o Azure traduz.
- Oferta com `offer_timeout` configurável; ao expirar, redistribui para o próximo.
- Aceite **atômico** (UPDATE condicional por status) — a segunda tentativa recebe erro.
- Server functions: `requestSupport` (público, sem conta), `pollRequestStatus`, `listOffers`, `acceptOffer`, `declineOffer`, `cancelRequest`, `setAvailability`.
- `requestSupport` só cria fila depois de validar: QR válido/ativo, merchant ativo, plano/passe válido, saldo de minutos, concorrência, rate limit e antiabuso. Sem atendente → fila com posição aproximada, **sem tocar no Azure**.

## Fase 3 — Sessão + Azure

Após o aceite: `support_request → conversation session` reutilizando `translation_sessions` e a integração Azure existente (tokens temporários host/guest, nada de segundo tradutor paralelo). Visitante e atendente entram na mesma sessão com idiomas opostos. Encerramento grava `usage_ledger`. Reconexão: visitante mostra "Reconectando…"; atendente offline devolve o pedido ao dispatcher.

## Fase 4 — Visitante (`/q/$code`)

Fluxo QR → idioma detectado (confirmável) → explicação → "Falar com atendente" → fila → sessão. Microfone só é pedido no momento da chamada. Estados: aguardando com posição, cancelar, atendimento encerrado, estabelecimento indisponível (plano expirado).

## Fase 5 — Painéis

**Comerciante:** navegação Dashboard, Meu estabelecimento, QR Codes, Pontos de atendimento, Equipe, Atendimentos, Uso, Plano e cobrança, Configurações. Dashboard com atendentes online, em atendimento, aguardando, atendimentos e minutos do dia, plano e QR principal (visualizar/baixar/imprimir).

**Atendente:** tela mínima — status disponível/pausado, novos atendimentos com contador de espera e Atender/Recusar, atendimento atual, histórico.

**Admin global:** amplia o painel atual com Comerciantes, Países, Locais, Atendentes, QR Codes, Atendimentos, Planos/Preços (sem preço hardcoded), Consumo/Custos/Margem, Demo, Timeouts, Logs e status mascarado de Azure/Stripe/Efí (`••••ABCD`, nunca a chave completa).

## Fase 6 — Identidade, PWA e domínios

Renomear para **TouristTalk** em textos, metadata e i18n (pt/en/es). PWA: manifest + service worker, instalável, sem download obrigatório. URLs canônicas e metadata dinâmicas por rota/idioma, com `turistatalk.com.br` como principal e `turistatalk.com` já suportado pela mesma aplicação (sem lógica presa ao Brasil).

## Fase 7 — Testes

Testes automatizados: isolamento de tenant (403 entre merchants), RBAC (atendente sem acesso a billing), QR inválido/revogado, token expirado, dispatcher (primeiro disponível, menor carga, idioma, timeout, redistribuição, dupla aceitação), billing (webhook duplicado/fraudulento, passe expirado), limites de uso. Mais o fluxo principal ponta a ponta descrito no item 81, validado funcionalmente com navegador.

## Notas técnicas

Fila e oferta usam polling curto via server functions (sem estado em memória — os workers são stateless). Azure continua acessível só pelo servidor. Cada fase termina com typecheck e verificação funcional antes da seguinte.
