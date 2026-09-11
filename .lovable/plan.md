# Conversação confiável, canais e homologação bilateral

## Objetivo

Fazer duas pessoas conversarem sem explicação: conectar → encontrar a outra ponta → iniciar → falar → parar → enviar → receber → ouvir → responder. Tudo como evolução da raiz atual, sem segunda arquitetura.

## Condições aceitas (viram regra da implementação)

1. As falas não são nova fonte de verdade: pertencem à Conversation/Session e existem apenas para entrega, ordem, reconexão e reprodução. Nenhuma máquina de estados de mensagens independente.
2. A fala aparece localmente como "Enviando…" e vira "Enviada" só quando o servidor confirma. A outra ponta nunca exibe algo não confirmado.
3. Cada fala é uma unidade atômica: criada → enviando → confirmada → entregue → ouvida. Na tela isso vira apenas relógio, tique e nada mais — sem painel técnico.
4. Reprodução com problema nunca trava a conversa: entregue já libera a outra ponta para responder.
5. A raiz permanece Establishment → Point → Canal → Disponibilidade → Conversation → Session, mesmo com um único atendente na demonstração.
6. `SEARCHING` continua obrigatório: sem elegível, "Procurando um atendente disponível…"; só após eleição, "Atendente encontrado"; só depois, "Chamando".
7. A demonstração funciona sozinha em dois aparelhos reais, sem simulação escondida.

## 1. Falas com entrega garantida

- Nova tabela de falas ligada à Conversation/Session, com identificador do evento, remetente, idiomas, texto original e traduzido, ordem e marcos de confirmação/entrega/reprodução. Acesso apenas pelo servidor, com a mesma autorização já usada na conversa.
- Três operações na fronteira já existente da conversa: registrar fala, listar falas novas, marcar entregue/ouvida. Nada de endpoint público novo.
- Reenvio do mesmo identificador não cria duplicata; a ordem é do servidor, não do horário do aparelho.
- O canal em tempo real continua acelerando; reconexão e leitura periódica recuperam o que faltou, sem repetir linhas já exibidas.
- Sem áudio armazenado. As falas são apagadas ao encerrar a conversa e por limpeza automática das conversas antigas.

## 2. Microfone, envio e reprodução

- Uma única captura de microfone, reaproveitada pelo tradutor — acaba a abertura duplicada.
- Fim do atraso fixo de 2,5 s: ao parar, esperamos o resultado final real e enviamos; se o resultado chegar tarde, ele ainda entra na mesma fala.
- Tocar em falar logo após parar não corta mais a fala nova.
- Áudio recebido entra numa fila e toca em ordem. Se o navegador bloquear, aparece só "Ativar som"; a conversa continua normalmente.
- Se este aparelho não conseguir reproduzir, o texto traduzido continua visível e a conversa segue.
- Mesma implementação dos dois lados: quem chama e quem atende são dinâmicos.

## 3. Turnos naturais e reconexão

- De quem é a vez passa a ser recuperável do servidor, junto com a última fala confirmada.
- Sinal perdido não trava mais ninguém: existe retomada automática do turno quando nada acontece.
- Entrega libera a resposta; reprodução é consequência, não condição.
- `ACTIVE` sobrevive a falha de microfone, tradução ou som, com opção de tentar de novo sem encerrar.
- Ao reconectar, a pessoa volta para a mesma conversa, com o mesmo turno e o mesmo histórico, sem linhas repetidas.

## 4. Canal, Point e múltiplos atendentes

- Canal usa os pontos de atendimento que já existem no cadastro — genérico, sem nada específico de hotel, restaurante ou aeroporto.
- O ponto de atendimento vem do QR e é gravado na sessão, passando para a escolha do atendente.
- A sala da conversa passa a ser por atendimento, não pelo estabelecimento inteiro: dois turistas no mesmo local nunca compartilham chamada, participantes ou falas.
- A eleição só considera quem está presente, disponível, compatível com o canal e livre; a fila e o ranking atuais continuam sendo os mesmos.
- A demonstração usa um Point, um canal padrão, um atendente e um turista — pelos mesmos contratos definitivos.

## 5. Créditos e consumo

- Abrir QR, presença, procura, atendente encontrado, chamada e aceite continuam custando zero.
- O relógio começa só em `ACTIVE`, uma vez por conversa, e o débito segue centralizado no caminho único de consumo, idempotente por sessão.
- Correção: histórico diário, eventos e livro-razão passam a registrar o tempo faturável, não o tempo de tela.
- Correção: o limite de atendimentos simultâneos passa a contar conversas realmente ativas, para não bloquear a validação antes de `ACTIVE`.
- Pacotes de minutos pré-pagos vitalícios permanecem como estão; Efí e Stripe não são tocados.

## 6. Segurança

- Nenhuma credencial nova no navegador; a sala, o papel e o destinatário continuam derivados no servidor.
- Enviar e ler falas exige a mesma prova de participação já usada hoje (dono da sessão ou par código+token da demonstração).
- Limite de tamanho e de frequência das falas, para evitar abuso do canal e de custo.
- Nada de identificador de outra pessoa vindo do aparelho; o servidor decide quem é quem.

## 7. Encerramento

- Encerrar continua explícito e nomeado: quem encerrou e por quê.
- Ao encerrar, falas são apagadas, o tempo faturável é fechado e as duas pontas continuam presentes no Point para uma nova conversa.
- Inatividade, queda de conexão e limite de duração continuam encerrando pelo mesmo caminho, sem estado preso.

## 8. Testes

- Automáticos: envio idempotente, ordem, reenvio, recuperação após queda, retomada de turno, isolamento entre dois turistas no mesmo Point, eleição com vários atendentes, consumo zero antes de `ACTIVE`, tempo faturável nos registros.
- Dois navegadores reais: ambos podem iniciar; nunca "chamando" sem destinatário; fala confirmada; áudio ouvido; resposta invertendo o turno; recarregar no meio; encerrar.
- Falhas provocadas: microfone negado, som bloqueado, canal em tempo real interrompido, resultado final atrasado, fechar a aba antes de `ACTIVE`.
- Conferência visual em celular e computador, em português, inglês e espanhol.

## 9. O que muda no código

- Banco: tabela de falas da conversa; ponto de atendimento na sessão; ajustes de índice.
- Servidor da conversa: registrar/listar/confirmar falas, turno recuperável, sala por atendimento com canal, eleição recebendo o canal.
- Sessão e consumo: gravação do ponto de atendimento, tempo faturável nos registros históricos e contagem de simultâneos corrigida.
- Cliente: tradutor com captura única e finalização real do turno; canal em tempo real com reenvio; hook da conversa com falas confirmadas, fila de áudio e retomada de turno.
- Tela da conversa: estados naturais, "Enviando…"/"Enviada", "Ativar som", recuperação de microfone e nenhum termo técnico.
- Testes novos nos mesmos diretórios de teste atuais.

## Fora desta etapa

- Nenhum novo tradutor, meio de pagamento ou sistema de créditos.
- Nenhuma gravação de áudio, arquitetura paralela ou lógica por segmento.
- Tela administrativa de pacotes/preços fica preparada no modelo, mas não será criada agora.
