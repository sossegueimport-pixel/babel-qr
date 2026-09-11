# Conversação confiável e canais por Point

## Objetivo

Transformar a conversa atual em uma experiência bilateral simples — conectar, iniciar, falar, parar, enviar, ouvir e responder — sem substituir a máquina, o tradutor, a sessão, os créditos ou o despacho já existentes.

## Implementação

### 1. Tornar cada fala autoritativa
- Adicionar um registro temporário de falas por Conversation/Session, com `eventId`, remetente, idiomas, texto original/traduzido, estado de entrega e sequência.
- Criar funções na mesma raiz de autorização da conversa para enviar, confirmar recebimento e buscar falas pendentes.
- Manter o canal em tempo real somente como acelerador; reconexão e polling recuperam falas confirmadas pelo servidor sem duplicação.
- Exibir a fala local apenas após confirmação do servidor e a fala remota apenas depois de recebida da fonte autoritativa.
- Não armazenar áudio; eliminar transcrições ao encerrar/expirar a conversa, preservando a promessa de privacidade.

### 2. Corrigir captura, envio e reprodução
- Reutilizar uma única captura de microfone pelo interpretador, removendo a abertura duplicada do microfone.
- Trocar o atraso fixo de 2,5 segundos por finalização explícita do turno: parar captura, aguardar o último resultado final e então enviar.
- Representar claramente `falando → enviando/traduzindo → entregue → aguardando resposta` sem expor nomes técnicos.
- Enfileirar áudio recebido e tratar bloqueio de reprodução com uma única ação localizada: “Ativar som”. Isso não altera o estado da conversa.
- Manter a mesma implementação nos dois lados; caller e callee continuam dinâmicos.

### 3. Tornar os turnos naturais e recuperáveis
- Persistir no estado autoritativo apenas a informação mínima necessária para recuperar de quem é a vez e qual foi a última fala confirmada.
- Usar sinais em tempo real para resposta rápida, mas sempre convergir com o servidor após reconexão.
- Liberar naturalmente a outra ponta após a fala ser processada/entregue, evitando bloqueios por eventos transitórios perdidos.
- Preservar `ACTIVE` mesmo quando microfone, tradução ou reprodução falharem; oferecer retomada sem encerrar a conversa.

### 4. Isolar atendimentos e introduzir Canal genericamente
- Reutilizar `locations` como a base genérica do Canal, sem tabelas ou lógica específicas para hotel, restaurante, aeroporto ou outro segmento.
- Propagar o `location_id` do QR/pedido para a Session e para a eleição do atendente.
- Derivar a sala da Conversation por atendimento, não pelo estabelecimento inteiro, impedindo que turistas simultâneos compartilhem chamada, participantes ou mensagens.
- Manter a demonstração como `1 Point + 1 Canal + 1 atendente + 1 turista`, usando os mesmos contratos canônicos.
- Preservar o dispatcher atual e selecionar somente atendentes presentes, disponíveis, compatíveis com o canal e não ocupados.

### 5. Corrigir medição sem interferir na homologação
- Manter custo zero até `ACTIVE`.
- Fazer limites, heartbeat, encerramento, uso diário, eventos e ledger considerarem `billable_started_at`/`billable_seconds`, não o tempo de espera.
- Manter o débito exclusivamente em `core/usage.ts → credits.server.ts::consumeSeconds`, idempotente por Session.
- Não alterar Efí, Stripe, pacotes ou criar outro sistema de créditos.

## Validação

- Testes unitários para envio idempotente, confirmação, retry, ordenação, reconexão, isolamento entre duas conversas no mesmo Point e consumo zero antes de `ACTIVE`.
- Teste bilateral em dois navegadores: ambos podem chamar; fala só aparece após confirmação; áudio chega; resposta inverte o turno; reconexão recupera estado e falas sem duplicar.
- Testes de falha: microfone negado/em uso, resultado final tardio, canal em tempo real interrompido, reprodução bloqueada e fechamento antes de `ACTIVE`.
- Verificação visual em celular e desktop, com textos naturais em português, inglês e espanhol.

## Limites desta etapa

- Sem novo provedor de tradução, pagamento ou sistema de créditos.
- Sem arquitetura paralela, gravação de áudio ou lógica específica por segmento.
- A interface administrativa de catálogo/preço dos pacotes fica preparada no modelo existente, mas não será criada nesta etapa.
