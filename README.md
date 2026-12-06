# SpeakEasy Connect

MVP — Plataforma de Tradução Turística em Tempo Real por QR Code

Implementação com Azure Speech Live Interpreter

1. OBJETIVO

Construir um MVP funcional de uma plataforma de tradução de voz em tempo real voltada inicialmente para turismo.

A proposta é permitir que um estabelecimento brasileiro — restaurante, hotel, quiosque, locadora, guia turístico, loja, posto turístico etc. — disponibilize um QR Code.

O turista escaneia o QR Code pelo celular, escolhe o idioma que deseja ouvir e entra em uma sessão de tradução em tempo real.

O estabelecimento fala português e o turista escuta a tradução no idioma escolhido.

O turista pode responder em seu idioma e o estabelecimento recebe a tradução em português.

IMPORTANTE

Não utilizar OpenAI, GPT-4o, GPT Realtime ou qualquer API da Azure OpenAI neste MVP.

O motor de tradução deve ser exclusivamente:

Azure Speech Live Interpreter

A aplicação deve ser arquitetada para que as credenciais do Azure NUNCA sejam expostas ao navegador.

2. CONCEITO DO PRODUTO

Fluxo principal:

ESTABELECIMENTO
      |
      | possui
      v
   QR CODE
      |
      | turista escaneia
      v
CELULAR DO TURISTA
      |
      | escolhe idioma
      v
SESSÃO DE TRADUÇÃO
      |
      v
AZURE SPEECH LIVE INTERPRETER
      |
      +--------------------+
      |                    |
      v                    v
ÁUDIO TRADUZIDO       TEXTO TRADUZIDO
      |
      v
CELULAR / FONE


O objetivo é que a experiência seja extremamente simples:

Escanear → escolher idioma → falar.

Não exigir instalação de aplicativo.

Não exigir cadastro do turista.

Não exigir senha.

Não exigir conta Microsoft.

3. TECNOLOGIA

Utilizar preferencialmente:

Next.js

TypeScript

React

Tailwind CSS

Supabase para banco/autenticação, se necessário

Azure Speech Live Interpreter

WebSocket/WebRTC conforme a API/SDK oficial do Azure exigir

QR Code dinâmico

PWA/mobile-first

Não implementar modelo próprio de IA.

Não implementar motor próprio de tradução.

Não armazenar áudio das conversas neste MVP.

Não armazenar transcrições por padrão.

4. ARQUITETURA DE SEGURANÇA

CRÍTICO:

A chave do Azure NÃO pode aparecer:

no código frontend;

em JavaScript enviado ao navegador;

no HTML;

no localStorage;

no sessionStorage;

em variáveis NEXT_PUBLIC_*;

em URLs;

em parâmetros de query string.

As credenciais devem permanecer exclusivamente no backend/server-side.

Criar variáveis de ambiente:

AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
AZURE_SPEECH_ENDPOINT=


Caso a implementação do Live Interpreter utilize token temporário, o backend deverá gerar/obter o token e entregá-lo ao navegador com vida curta.

Nunca retornar a chave permanente ao cliente.

A Microsoft documenta o uso de conexões de voz em tempo real e mecanismos seguros de autenticação para clientes de navegador. Priorizar sempre o mecanismo oficial recomendado pela API/SDK utilizado.

5. PRIMEIRA VERSÃO DO MVP

Não tentar criar uma plataforma completa agora.

Criar somente:

Idioma principal

Português brasileiro:

pt-BR


Idiomas de teste

en-US
es-ES


Posteriormente adicionar:

fr-FR
de-DE
it-IT
ja-JP


A lista de idiomas deve ficar configurável no backend/configuração, não hardcoded em dezenas de componentes.

Validar os idiomas efetivamente suportados pelo Azure antes de habilitá-los na interface.

6. TELA INICIAL

Criar uma landing page simples:

🌎 Fale com qualquer pessoa no seu idioma

Subtítulo:

Tradução de voz em tempo real. Escaneie, escolha seu idioma e converse.

Botão:

CRIAR PONTO DE TRADUÇÃO

Outro botão:

TESTAR TRADUÇÃO

O botão "TESTAR TRADUÇÃO" deve permitir testar o sistema sem criar uma conta.

7. MODO DEMONSTRAÇÃO

Criar uma rota:

/demo


Ela deve permitir testar:

Português ↔ Inglês
Português ↔ Espanhol


Interface:

TRADUÇÃO EM TEMPO REAL

Idioma que estou falando:
[ Português ]

Idioma que quero ouvir:
[ English ]

        🎤

[ INICIAR TRADUÇÃO ]

Status:
● Aguardando microfone


Depois:

● CONECTADO

Fale normalmente.


O áudio traduzido deve sair pelo próprio celular.

Se houver fone Bluetooth conectado, deve utilizar o dispositivo de saída escolhido pelo sistema operacional.

8. FLUXO DO TURISTA

Criar rota:

/t/[publicSlug]


Exemplo:

/t/restaurante-brasil


Quando o turista escanear:

🌎 BEM-VINDO

Você está conectado a:

Restaurante Brasil

Como você deseja ouvir?

🇺🇸 English

🇪🇸 Español

🇫🇷 Français

🇩🇪 Deutsch

🇮🇹 Italiano

🇯🇵 日本語

[ CONTINUAR ]


Para o primeiro teste, habilitar somente:

English

Español

9. INFORMAÇÃO DO IDIOMA NATIVO

O estabelecimento terá:

idioma_nativo = pt-BR


O turista escolhe:

idioma_destino = en-US


A sessão deve conhecer os dois idiomas.

Importante:

O funcionário não deve precisar escolher manualmente o idioma do turista a cada frase.

O sistema deve trabalhar com identificação contínua do idioma sempre que o Live Interpreter utilizado permitir esse comportamento.

A documentação do Azure descreve o Live Interpreter como capaz de identificar continuamente o idioma falado e realizar tradução speech-to-speech.

10. SESSÃO

Cada sessão deve possuir:

session_id
public_room_id
merchant_id
source_language
target_language
started_at
ended_at
status


Exemplo:

{
  "session_id": "sess_8f2a...",
  "merchant_id": "merchant_001",
  "source_language": "pt-BR",
  "target_language": "en-US",
  "status": "active"
}


Não utilizar IDs sequenciais.

Utilizar UUID/IDs aleatórios.

11. QR CODE

Cada estabelecimento deverá possuir um QR Code permanente.

Exemplo:

https://DOMINIO/t/restaurante-brasil


O QR Code não deve conter nenhuma chave ou informação sensível.

O QR apenas aponta para uma rota pública.

Ao acessar a rota:

identificar o estabelecimento;

carregar configurações públicas;

apresentar idiomas disponíveis;

criar sessão temporária;

solicitar microfone;

iniciar Live Interpreter.

12. PAINEL DO ESTABELECIMENTO

Criar painel simples.

Dashboard

Mostrar:

Estabelecimento:
Restaurante Brasil

QR Code:
[ VISUALIZAR ]
[ BAIXAR ]

Idioma principal:
Português

Idiomas disponíveis:
✓ Inglês
✓ Espanhol

Sessões hoje:
12

Minutos utilizados hoje:
38

Minutos utilizados no mês:
127


Não precisa de gráficos sofisticados no MVP.

13. GERADOR DE QR CODE

Criar botão:

GERAR QR CODE

O QR deve ser baseado no slug público do estabelecimento.

Permitir:

visualizar;

baixar PNG;

imprimir.

Criar também uma versão de impressão:

--------------------------------

🌎 FALE CONOSCO NO SEU IDIOMA

Escaneie o QR Code

[ QR CODE ]

Choose your language
Escolha seu idioma

--------------------------------


14. CONTROLE DE USO

Desde o primeiro MVP registrar:

session_id
merchant_id
started_at
ended_at
duration_seconds
target_language
status


Calcular:

duration_minutes


Não armazenar áudio.

Não armazenar conteúdo da conversa.

Não armazenar transcrição, salvo se for estritamente necessário para depuração e somente mediante configuração explícita de desenvolvimento.

O padrão deve ser:

audio_storage = false
transcript_storage = false


15. LIMITADOR DE SEGURANÇA

Criar limite máximo de sessão no MVP:

MAX_SESSION_MINUTES=10


Quando atingir o limite:

Esta sessão de teste terminou.

Obrigado por testar a tradução.


O administrador poderá alterar o limite através de variável/configuração.

Isso é obrigatório para evitar consumo acidental da API.

16. RATE LIMIT

Criar proteção contra abuso.

Por exemplo:

limite de sessões por IP;

limite de criação de sessões;

limite de duração;

expiração automática de sessão;

encerramento quando o usuário fecha a página;

heartbeat para detectar sessões abandonadas.

Não confiar somente no frontend para encerrar sessões.

O backend deve possuir timeout de segurança.

17. STATUS DA CONEXÃO

Mostrar claramente:

○ Conectando...
● Conectado
🎤 Microfone ativo
🔊 Áudio ativo
⚠ Reconectando...
■ Encerrado


Se o navegador não permitir microfone:

Precisamos acessar seu microfone
para realizar a tradução.

[ PERMITIR MICROFONE ]


18. EXPERIÊNCIA MOBILE

O sistema deve ser pensado primeiro para:

Android Chrome

iPhone Safari

Chrome desktop

Edge desktop

O layout deve ser mobile-first.

Botões grandes.

Pouco texto.

Alto contraste.

Não utilizar interface complexa.

O turista precisa conseguir iniciar a tradução em menos de 20 segundos após escanear o QR Code.

19. ÁUDIO

Prioridade máxima:

baixa latência

estabilidade

qualidade

não criar eco

Implementar tratamento adequado para:

microfone;

saída de áudio;

fone Bluetooth;

alto-falante.

Criar orientação na tela:

Para melhor qualidade, recomendamos usar fone de ouvido.

Se dois aparelhos estiverem próximos utilizando alto-falantes, pode ocorrer realimentação acústica.

O sistema deve apresentar uma recomendação para uso com fones quando apropriado.

20. NÃO IMPLEMENTAR AGORA

Não implementar neste MVP:

pagamento;

assinatura;

Stripe;

Pix;

aplicativo nativo;

WhatsApp;

Google Meet;

Zoom;

painel financeiro;

múltiplos estabelecimentos por usuário;

anúncios;

IA própria;

GPT;

armazenamento de áudio;

tradução de documentos;

reconhecimento facial;

ID Guardian;

integração com reservas;

Bluetooth proprietário.

Tudo isso será fase posterior.

21. ESTRUTURA DE DADOS

Criar inicialmente:

merchants

id
name
slug
category
native_language
active
created_at


translation_sessions

id
merchant_id
source_language
target_language
started_at
ended_at
duration_seconds
status


usage_daily

id
merchant_id
date
session_count
duration_seconds


Não guardar dados pessoais do turista.

22. ADMIN

Criar uma área administrativa protegida:

/admin


Com:

número de estabelecimentos;

sessões;

minutos;

erros;

sessões ativas;

consumo estimado.

Criar também um botão:

ENCERRAR TODAS AS SESSÕES

para emergência.

23. CONFIGURAÇÃO DO AZURE

Criar uma tela administrativa para verificar:

Azure Speech

Status:
✓ Configurado

Region:
*****

Endpoint:
*****

API:
Live Interpreter

Connection:
✓ OK


NUNCA mostrar a API Key.

Somente:

Configured: YES


ou:

Configured: NO


Criar endpoint interno de health check que valide a configuração sem expor credenciais.

24. LOGS

Implementar logs estruturados.

Exemplo:

SESSION_CREATED
AZURE_CONNECTION_STARTED
AZURE_CONNECTION_ESTABLISHED
MICROPHONE_STARTED
TRANSLATION_STARTED
TRANSLATION_STOPPED
SESSION_ENDED
AZURE_ERROR
SESSION_TIMEOUT


Nunca registrar:

API keys;

tokens;

áudio;

conteúdo privado da conversa;

dados sensíveis.

25. TRATAMENTO DE ERROS

Se Azure estiver indisponível:

Não foi possível iniciar a tradução neste momento.

Tente novamente.


Não mostrar:

stack trace;

URL interna;

endpoint;

chave;

erro bruto do Azure.

No console/server log pode existir o erro técnico sanitizado.

26. ARQUITETURA DE PASTAS SUGERIDA

src/
  app/
    page.tsx
    demo/
      page.tsx
    t/
      [slug]/
        page.tsx
    admin/
      page.tsx

  components/
    LanguageSelector.tsx
    TranslationSession.tsx
    QRCodeDisplay.tsx
    ConnectionStatus.tsx
    MicrophonePermission.tsx
    UsageCounter.tsx

  lib/
    azure/
      liveInterpreter.ts
      azureAuth.ts
    sessions/
      createSession.ts
      endSession.ts
    qr/
      generateQRCode.ts

  server/
    azure/
      token.ts
      health.ts
    sessions/
      sessionService.ts

  types/
    translation.ts
    merchant.ts
    session.ts


A estrutura pode ser adaptada à arquitetura já existente do projeto, mas manter clara a separação entre frontend e backend.

27. VARIÁVEIS DE AMBIENTE

Criar:

AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
AZURE_SPEECH_ENDPOINT=

NEXT_PUBLIC_APP_URL=


Somente NEXT_PUBLIC_APP_URL pode ser pública.

Nunca utilizar:

NEXT_PUBLIC_AZURE_SPEECH_KEY=


Nunca.

28. CRITÉRIOS DE ACEITE

O MVP somente será considerado funcional quando:

Teste 1

Usuário abre /demo.

Escolhe:

Português → Inglês.

Permite microfone.

Fala português.

Recebe áudio em inglês.

Teste 2

Usuário fala inglês.

O outro participante recebe português.

Teste 3

Dois celulares diferentes entram na mesma sessão.

Teste 4

Um celular usa alto-falante.

Outro usa fone Bluetooth.

Teste 5

QR Code físico é escaneado pela câmera do celular.

Teste 6

Nenhuma chave Azure aparece no frontend.

Teste 7

Sessão expira automaticamente após o limite configurado.

Teste 8

O fechamento da aba encerra ou invalida a sessão após timeout.

Teste 9

O painel contabiliza corretamente os segundos/minutos utilizados.

Teste 10

Se Azure falhar, o usuário recebe mensagem amigável e a aplicação não quebra.

29. TESTE DE CUSTO

Implementar obrigatoriamente um contador interno:

Sessão:
00:00
00:30
01:00
...


Ao finalizar:

Tempo utilizado:
03:42


O backend deve registrar o tempo real.

Isso será utilizado posteriormente para calcular o custo do Azure.

A tabela pública atual do Azure indica, para Live Interpreter, cobrança separada para:

áudio de entrada;

texto de saída;

áudio de saída.

Portanto, não assumir que "minutos de sessão" são exatamente iguais ao custo final. O objetivo do MVP é coletar os dados necessários para calcular o custo real por sessão.

30. NÃO OTIMIZAR PREMATURAMENTE

Primeiro fazer funcionar.

Depois medir:

latência;

qualidade;

consumo;

estabilidade;

custo;

compatibilidade mobile.

Somente depois otimizar.

31. FUTURA EVOLUÇÃO

A arquitetura deve permitir posteriormente:

Fase 2

mais idiomas;

QR Codes por mesa;

QR Codes por funcionário;

planos;

franquias de minutos;

cobrança por uso.

Fase 3

restaurante;

hotel;

locadora;

guia turístico;

excursão;

ônibus;

eventos.

Fase 4

múltiplos participantes;

cada participante escolhe seu idioma;

tradução individual;

salas de eventos.

Fase 5

cardápio multilíngue;

tradução de placas;

conteúdo turístico;

integração com hotéis;

integração com locadoras;

API para terceiros.

32. PRINCÍPIO FUNDAMENTAL DO PROJETO

Não construir uma "IA tradutora".

Construir uma:

CAMADA DE COMUNICAÇÃO MULTILÍNGUE POR QR CODE

O Azure é o motor.

A nossa plataforma é:

QR CODE
+
IDENTIFICAÇÃO DO ESTABELECIMENTO
+
SESSÃO
+
IDIOMAS
+
INTERFACE
+
CONTROLE DE USO
+
CONTROLE DE CUSTO


O fornecedor da IA poderá ser substituído futuramente sem mudar a experiência do usuário.

33. PRIMEIRO OBJETIVO

Antes de qualquer funcionalidade comercial, entregar:

DEMO FUNCIONAL

QR CODE
   ↓
ESCANEAR
   ↓
ESCOLHER IDIOMA
   ↓
PERMITIR MICROFONE
   ↓
FALAR
   ↓
TRADUZIR EM TEMPO REAL
   ↓
OUVIR


Somente depois que isso estiver funcionando perfeitamente devemos começar a construir os módulos comerciais.

34. IMPORTANTE PARA A IMPLEMENTAÇÃO

Antes de escolher a biblioteca ou endpoint definitivo, consultar a documentação oficial atual do Azure para o Live Interpreter e utilizar a implementação oficialmente suportada para navegador/JavaScript.

Não inventar endpoints.

Não assumir que uma API de Speech Translation tradicional é equivalente ao Live Interpreter.

Não utilizar o antigo fluxo de Speech-to-Text → Translator → Text-to-Speech se o objetivo do teste for validar o Live Interpreter.

O objetivo deste MVP é testar especificamente o Azure Live Interpreter.

Documentação oficial de referência:

Azure Speech / Live Interpreter

Azure Voice Live / WebRTC quando aplicável

Azure Speech SDK

Azure Speech language support

Azure Speech pricing

A implementação deve permanecer compatível com a documentação atual da Microsoft no momento do desenvolvimento.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://babel-qr.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cc115f84-0854-4611-8343-7bfdbe093d72).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
