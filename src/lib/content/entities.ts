import { EVENT_ENTITIES } from "./events";
import { EVERYDAY_ENTITIES } from "./everyday";
import type { ContentEntity } from "./types";

/**
 * Primeira leva de homologação: Brasil + Rio de Janeiro + Cristo Redentor +
 * Foz do Iguaçu + Cataratas + situações (restaurante, hotel, aeroporto),
 * em pt-BR, en e es. Escalar = acrescentar entradas aqui.
 */
export const CONTENT_ENTITIES: ContentEntity[] = [
  {
    id: "brasil",
    kind: "country",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    sameAs: ["https://www.wikidata.org/wiki/Q155", "https://pt.wikipedia.org/wiki/Brasil"],
    touristType: ["Turista internacional", "Turista de lazer", "Turista de negócios"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "paises/brasil",
        breadcrumb: "Brasil",
        name: "Brasil",
        h1: "Comunicação entre turistas estrangeiros e atendentes no Brasil",
        metaTitle: "Comunicação com turistas estrangeiros no Brasil — TouristTalk",
        metaDescription:
          "Onde a barreira de idioma aparece no Brasil, quais línguas os visitantes mais falam e como um atendimento presencial pode funcionar sem equipe bilíngue.",
        summary:
          "A língua local do Brasil é o português. A maior parte do atendimento de rua, balcão e recepção acontece só em português, e é aí que o visitante estrangeiro trava.",
        sections: [
          {
            heading: "Onde a barreira de idioma realmente aparece",
            body: "Chegada em aeroporto, táxi e aplicativos de transporte, check-in em hotel e pousada, pedido em restaurante e quiosque, bilheteria de atração, farmácia e pequenos comércios. São conversas curtas, presenciais e com pressa — o momento em que tradutor por digitação atrapalha mais do que ajuda.",
          },
          {
            heading: "Quais idiomas circulam",
            body: "Além do português, o visitante costuma chegar falando espanhol (Argentina, Chile, Uruguai, Paraguai), inglês (Estados Unidos e Europa), francês, italiano e alemão. O atendente raramente domina todos, e frequentemente nenhum.",
          },
          {
            heading: "Para o turista",
            body: "Você não precisa aprender português para ser atendido. Onde houver um QR Code TouristTalk, basta escanear com a câmera, escolher seu idioma e falar: o atendente ouve em português e responde no idioma dele, que volta traduzido para você.",
          },
          {
            heading: "Para o estabelecimento",
            body: "O estabelecimento imprime o QR Code do seu ponto de atendimento e coloca no balcão, na mesa ou na recepção. Cada atendimento vira uma conversa própria, então dois visitantes no mesmo local nunca se misturam.",
          },
        ],
        faq: [
          {
            q: "Não falo português. Como peço informação no Brasil?",
            a: "Procure o QR Code TouristTalk no balcão ou na recepção, escaneie, escolha seu idioma e fale normalmente. Não é preciso instalar aplicativo nem se cadastrar.",
          },
          {
            q: "O turista paga alguma coisa?",
            a: "Não. Quem contrata é o estabelecimento; o visitante apenas escaneia e conversa.",
          },
          {
            q: "Funciona no celular do visitante?",
            a: "Sim, direto no navegador do celular, com a câmera. Não há download obrigatório.",
          },
        ],
      },
      en: {
        path: "countries/brazil",
        breadcrumb: "Brazil",
        name: "Brazil",
        h1: "How foreign tourists and local staff communicate in Brazil",
        metaTitle: "Communicating with foreign tourists in Brazil — TouristTalk",
        metaDescription:
          "Where the language barrier shows up in Brazil, which languages visitors speak, and how face-to-face service can work without a bilingual team.",
        summary:
          "Brazil's local language is Portuguese. Most counter, street and reception service happens in Portuguese only — which is exactly where foreign visitors get stuck.",
        sections: [
          {
            heading: "Where the language barrier actually happens",
            body: "Airport arrivals, taxis and ride apps, hotel and guesthouse check-in, ordering at a restaurant or beach kiosk, attraction ticket desks, pharmacies and small shops. These are short, in-person, hurried exchanges — the moment a type-it-out translator gets in the way.",
          },
          {
            heading: "Which languages are in the room",
            body: "Besides Portuguese, visitors commonly arrive speaking Spanish (Argentina, Chile, Uruguay, Paraguay), English (US and Europe), French, Italian and German. Staff rarely speak all of them, and often none.",
          },
          {
            heading: "For the traveller",
            body: "You don't need to learn Portuguese to be served. Where there is a TouristTalk QR code, scan it with your camera, pick your language and speak: the attendant hears Portuguese and answers in Portuguese, which comes back translated to you.",
          },
          {
            heading: "For the business",
            body: "The business prints the QR code for its service point and places it on the counter, the table or the front desk. Each conversation is its own session, so two visitors at the same place never end up in the same call.",
          },
        ],
        faq: [
          {
            q: "I don't speak Portuguese. How do I ask for help in Brazil?",
            a: "Look for the TouristTalk QR code on the counter or reception, scan it, choose your language and just speak. No app install, no sign-up.",
          },
          {
            q: "Does the tourist pay anything?",
            a: "No. The business pays for the service; the visitor only scans and talks.",
          },
          {
            q: "Does it work on the visitor's phone?",
            a: "Yes, straight in the phone browser using the camera. No mandatory download.",
          },
        ],
      },
      es: {
        path: "paises/brasil",
        breadcrumb: "Brasil",
        name: "Brasil",
        h1: "Cómo se comunican los turistas extranjeros y el personal local en Brasil",
        metaTitle: "Comunicación con turistas extranjeros en Brasil — TouristTalk",
        metaDescription:
          "Dónde aparece la barrera del idioma en Brasil, qué lenguas hablan los visitantes y cómo atender en persona sin equipo bilingüe.",
        summary:
          "El idioma local de Brasil es el portugués. Casi toda la atención en mostrador, calle y recepción ocurre solo en portugués, y ahí es donde se traba el visitante extranjero.",
        sections: [
          {
            heading: "Dónde aparece realmente la barrera del idioma",
            body: "Llegada al aeropuerto, taxis y apps de transporte, check-in en hotel o posada, pedido en restaurante y quiosco, boleterías de atracciones, farmacias y comercios pequeños. Son conversaciones cortas, presenciales y con prisa: justo cuando escribir en un traductor estorba.",
          },
          {
            heading: "Qué idiomas circulan",
            body: "Además del portugués, el visitante suele llegar hablando español (Argentina, Chile, Uruguay, Paraguay), inglés (Estados Unidos y Europa), francés, italiano y alemán. El personal rara vez domina todos, y muchas veces ninguno.",
          },
          {
            heading: "Para el turista",
            body: "No necesitas aprender portugués para ser atendido. Donde haya un código QR de TouristTalk, escanéalo con la cámara, elige tu idioma y habla: el personal escucha en portugués y responde en portugués, y su respuesta te llega traducida.",
          },
          {
            heading: "Para el establecimiento",
            body: "El establecimiento imprime el código QR de su punto de atención y lo pone en el mostrador, la mesa o la recepción. Cada atención es una conversación propia, así que dos visitantes del mismo lugar nunca se mezclan.",
          },
        ],
        faq: [
          {
            q: "No hablo portugués. ¿Cómo pido información en Brasil?",
            a: "Busca el código QR de TouristTalk en el mostrador o la recepción, escanéalo, elige tu idioma y habla con normalidad. Sin instalar app ni registrarte.",
          },
          {
            q: "¿El turista paga algo?",
            a: "No. Quien contrata es el establecimiento; el visitante solo escanea y conversa.",
          },
          {
            q: "¿Funciona en el celular del visitante?",
            a: "Sí, directo en el navegador del celular, con la cámara. No hay descarga obligatoria.",
          },
        ],
      },
    },
  },

  {
    id: "rio-de-janeiro",
    kind: "destination",
    parentId: "brasil",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "Rio de Janeiro",
      city: "Rio de Janeiro",
      lat: -22.9068,
      lon: -43.1729,
    },
    sameAs: [
      "https://www.wikidata.org/wiki/Q8678",
      "https://pt.wikipedia.org/wiki/Rio_de_Janeiro",
    ],
    touristType: ["Turista internacional", "Turista de praia", "Turista de cruzeiro"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it"],
    content: {
      "pt-br": {
        path: "paises/brasil/rio-de-janeiro",
        breadcrumb: "Rio de Janeiro",
        name: "Rio de Janeiro",
        h1: "Atendimento a turistas estrangeiros no Rio de Janeiro",
        metaTitle: "Atender turista estrangeiro no Rio de Janeiro — TouristTalk",
        metaDescription:
          "Praia, Cristo Redentor, Pão de Açúcar, cruzeiros e aeroporto: onde a comunicação com o visitante trava no Rio e como resolver na hora.",
        summary:
          "No Rio, o visitante estrangeiro conversa com quem está na rua: quiosque de praia, taxista, bilheteria de atração, recepção de hotel. Quase sempre em português.",
        sections: [
          {
            heading: "Perfil de quem chega",
            body: "Visitantes de cruzeiro com poucas horas em terra, argentinos e chilenos falando espanhol, norte-americanos e europeus falando inglês, francês e italiano — além do público de eventos e Carnaval.",
          },
          {
            heading: "Situações típicas de ruído",
            body: "Combinar preço e trajeto com taxista, pedir no quiosque de Copacabana e Ipanema, entender fila e horário de van no Corcovado, explicar regra de bilhete, orientar sobre segurança e transporte de volta.",
          },
          {
            heading: "Para o turista",
            body: "Se o local tem QR Code TouristTalk, você fala no seu idioma e ouve a resposta traduzida na hora, sem digitar e sem instalar nada.",
          },
          {
            heading: "Para o estabelecimento carioca",
            body: "Quiosques, restaurantes, hotéis, receptivos e transportes podem ter um ponto de atendimento por setor — recepção, bar, passeios — cada um com seu QR Code e sua fila de conversas.",
          },
        ],
        faq: [
          {
            q: "Como peço comida em um quiosque de Copacabana sem falar português?",
            a: "Escaneie o QR Code do quiosque, escolha seu idioma e fale o pedido; o atendente ouve em português e responde.",
          },
          {
            q: "Dá para usar em passeio de van ou receptivo?",
            a: "Sim. O receptivo cria um ponto de atendimento e o visitante escaneia no embarque.",
          },
        ],
      },
      en: {
        path: "countries/brazil/rio-de-janeiro",
        breadcrumb: "Rio de Janeiro",
        name: "Rio de Janeiro",
        h1: "Serving foreign tourists in Rio de Janeiro",
        metaTitle: "Serving foreign tourists in Rio de Janeiro — TouristTalk",
        metaDescription:
          "Beaches, Christ the Redeemer, Sugarloaf, cruise calls and the airport: where communication breaks down in Rio and how to fix it on the spot.",
        summary:
          "In Rio the visitor talks to whoever is right there: the beach kiosk, the taxi driver, the ticket desk, the hotel front desk. Almost always in Portuguese.",
        sections: [
          {
            heading: "Who arrives",
            body: "Cruise passengers with only a few hours ashore, Argentinians and Chileans speaking Spanish, North Americans and Europeans speaking English, French and Italian, plus event and Carnival crowds.",
          },
          {
            heading: "Typical friction points",
            body: "Agreeing a fare and route with a taxi driver, ordering at a Copacabana or Ipanema kiosk, understanding van queues and times at Corcovado, explaining ticket rules, giving directions and safety advice.",
          },
          {
            heading: "For the traveller",
            body: "Where a place has a TouristTalk QR code, you speak your own language and hear the reply translated immediately — no typing, nothing to install.",
          },
          {
            heading: "For businesses in Rio",
            body: "Kiosks, restaurants, hotels, tour operators and transport can run one service point per area — reception, bar, tours — each with its own QR code and its own queue of conversations.",
          },
        ],
        faq: [
          {
            q: "How do I order at a Copacabana kiosk without speaking Portuguese?",
            a: "Scan the kiosk's QR code, pick your language and say your order; the attendant hears it in Portuguese and answers.",
          },
          {
            q: "Can tour operators use it on a van transfer?",
            a: "Yes. The operator creates a service point and the visitor scans it at boarding.",
          },
        ],
      },
      es: {
        path: "paises/brasil/rio-de-janeiro",
        breadcrumb: "Río de Janeiro",
        name: "Río de Janeiro",
        h1: "Atención a turistas extranjeros en Río de Janeiro",
        metaTitle: "Atender turistas extranjeros en Río de Janeiro — TouristTalk",
        metaDescription:
          "Playas, Cristo Redentor, Pan de Azúcar, cruceros y aeropuerto: dónde se traba la comunicación en Río y cómo resolverlo al instante.",
        summary:
          "En Río el visitante habla con quien está ahí: el quiosco de playa, el taxista, la boletería, la recepción del hotel. Casi siempre en portugués.",
        sections: [
          {
            heading: "Quién llega",
            body: "Pasajeros de crucero con pocas horas en tierra, argentinos y chilenos que hablan español, estadounidenses y europeos con inglés, francés e italiano, además del público de eventos y Carnaval.",
          },
          {
            heading: "Situaciones típicas de ruido",
            body: "Acordar precio y recorrido con el taxista, pedir en un quiosco de Copacabana o Ipanema, entender filas y horarios de van en el Corcovado, explicar reglas del boleto, orientar sobre transporte y seguridad.",
          },
          {
            heading: "Para el turista",
            body: "Si el lugar tiene código QR de TouristTalk, hablas en tu idioma y escuchas la respuesta traducida al momento, sin escribir y sin instalar nada.",
          },
          {
            heading: "Para el comercio carioca",
            body: "Quioscos, restaurantes, hoteles, receptivos y transporte pueden tener un punto de atención por sector — recepción, bar, paseos — cada uno con su QR y su fila de conversaciones.",
          },
        ],
        faq: [
          {
            q: "¿Cómo pido comida en un quiosco de Copacabana sin hablar portugués?",
            a: "Escanea el código QR del quiosco, elige tu idioma y di tu pedido; el personal lo escucha en portugués y responde.",
          },
          {
            q: "¿Sirve en un paseo en van o receptivo?",
            a: "Sí. El receptivo crea un punto de atención y el visitante lo escanea al embarcar.",
          },
        ],
      },
    },
  },

  {
    id: "cristo-redentor",
    kind: "attraction",
    parentId: "rio-de-janeiro",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "Rio de Janeiro",
      city: "Rio de Janeiro",
      lat: -22.9519,
      lon: -43.2105,
    },
    sameAs: [
      "https://www.wikidata.org/wiki/Q46817",
      "https://pt.wikipedia.org/wiki/Cristo_Redentor",
    ],
    touristType: ["Turista internacional", "Visitante de atração turística"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it"],
    content: {
      "pt-br": {
        path: "paises/brasil/rio-de-janeiro/cristo-redentor",
        breadcrumb: "Cristo Redentor",
        name: "Cristo Redentor",
        h1: "Visitar o Cristo Redentor sem falar português",
        metaTitle: "Cristo Redentor sem falar português: como se comunicar — TouristTalk",
        metaDescription:
          "Bilheteria, van, trem do Corcovado e mirante: as conversas que o visitante estrangeiro precisa ter no Cristo Redentor e como resolvê-las.",
        summary:
          "A visita ao Cristo Redentor tem horário, transporte e fila. Quase toda orientação prática é dada em português, no lugar e na hora.",
        sections: [
          {
            heading: "Onde a conversa acontece",
            body: "Compra e validação de bilhete com horário marcado, escolha entre trem do Corcovado e van autorizada, ponto e horário de retorno, regras de acesso ao mirante e o que fazer em dia de tempo fechado.",
          },
          {
            heading: "A dificuldade real",
            body: "Não é traduzir uma frase isolada: é entender uma instrução operacional com horário, local e condição. Um mal-entendido custa o horário do bilhete ou o transporte de volta.",
          },
          {
            heading: "Como o atendimento presencial pode funcionar",
            body: "No guichê, no ponto de embarque ou com o receptivo, o visitante escaneia o QR Code do ponto, fala no seu idioma e ouve a resposta do atendente traduzida na hora.",
          },
          {
            heading: "Benefício para os dois lados",
            body: "O visitante entende a regra na primeira vez; o operador reduz retrabalho, remarcação e reclamação por informação mal compreendida.",
          },
        ],
        faq: [
          {
            q: "Como confirmo o horário de retorno da van sem falar português?",
            a: "Pergunte pelo TouristTalk no ponto de embarque: você fala no seu idioma e o atendente responde em português, com a tradução chegando na hora.",
          },
          {
            q: "Preciso de aplicativo para usar no Corcovado?",
            a: "Não. Basta a câmera do celular e o QR Code do ponto de atendimento.",
          },
        ],
      },
      en: {
        path: "countries/brazil/rio-de-janeiro/christ-the-redeemer",
        breadcrumb: "Christ the Redeemer",
        name: "Christ the Redeemer",
        h1: "Visiting Christ the Redeemer without speaking Portuguese",
        metaTitle: "Christ the Redeemer without Portuguese: how to communicate — TouristTalk",
        metaDescription:
          "Ticket desk, van, Corcovado train and viewpoint: the conversations a foreign visitor needs to have at Christ the Redeemer, and how to handle them.",
        summary:
          "A visit to Christ the Redeemer runs on timed tickets, transport and queues. Nearly all practical guidance is given in Portuguese, on the spot.",
        sections: [
          {
            heading: "Where the conversation happens",
            body: "Buying and validating a timed ticket, choosing between the Corcovado train and an authorised van, the pick-up point and return time, access rules at the viewpoint, and what happens when the summit is clouded over.",
          },
          {
            heading: "The real difficulty",
            body: "It isn't translating one sentence: it's understanding an operational instruction with a time, a place and a condition. A misunderstanding costs your ticket slot or your ride down.",
          },
          {
            heading: "How in-person service can work",
            body: "At the ticket window, the boarding point or with the tour operator, the visitor scans the service point's QR code, speaks their own language and hears the attendant's answer translated immediately.",
          },
          {
            heading: "Benefit for both sides",
            body: "The visitor gets the rule right the first time; the operator cuts rebookings, repeat questions and complaints caused by misheard information.",
          },
        ],
        faq: [
          {
            q: "How do I confirm the van return time without speaking Portuguese?",
            a: "Ask through TouristTalk at the boarding point: you speak your language and the attendant answers in Portuguese, translated as you go.",
          },
          {
            q: "Do I need an app at Corcovado?",
            a: "No. Your phone camera and the service point's QR code are enough.",
          },
        ],
      },
      es: {
        path: "paises/brasil/rio-de-janeiro/cristo-redentor",
        breadcrumb: "Cristo Redentor",
        name: "Cristo Redentor",
        h1: "Visitar el Cristo Redentor sin hablar portugués",
        metaTitle: "Cristo Redentor sin portugués: cómo comunicarse — TouristTalk",
        metaDescription:
          "Boletería, van, tren del Corcovado y mirador: las conversaciones que necesita el visitante extranjero en el Cristo Redentor y cómo resolverlas.",
        summary:
          "La visita al Cristo Redentor funciona con horario, transporte y filas. Casi toda la orientación práctica se da en portugués, en el lugar.",
        sections: [
          {
            heading: "Dónde ocurre la conversación",
            body: "Compra y validación del boleto con horario, elección entre el tren del Corcovado y la van autorizada, punto y hora de regreso, reglas de acceso al mirador y qué hacer si la cima está cerrada por nubes.",
          },
          {
            heading: "La dificultad real",
            body: "No se trata de traducir una frase suelta: es entender una instrucción operativa con hora, lugar y condición. Un malentendido cuesta el horario del boleto o el transporte de vuelta.",
          },
          {
            heading: "Cómo puede funcionar la atención presencial",
            body: "En la boletería, en el punto de embarque o con el receptivo, el visitante escanea el código QR del punto, habla en su idioma y escucha la respuesta traducida al instante.",
          },
          {
            heading: "Beneficio para ambos lados",
            body: "El visitante entiende la regla a la primera; el operador reduce reprogramaciones, repeticiones y reclamos por información mal entendida.",
          },
        ],
        faq: [
          {
            q: "¿Cómo confirmo la hora de regreso de la van sin hablar portugués?",
            a: "Pregunta por TouristTalk en el punto de embarque: hablas en tu idioma y el personal responde en portugués, con traducción inmediata.",
          },
          {
            q: "¿Necesito una app en el Corcovado?",
            a: "No. Basta la cámara del celular y el código QR del punto de atención.",
          },
        ],
      },
    },
  },

  {
    id: "foz-do-iguacu",
    kind: "destination",
    parentId: "brasil",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "Paraná",
      city: "Foz do Iguaçu",
      lat: -25.5163,
      lon: -54.5854,
    },
    sameAs: [
      "https://www.wikidata.org/wiki/Q170688",
      "https://pt.wikipedia.org/wiki/Foz_do_Igua%C3%A7u",
    ],
    touristType: ["Turista internacional", "Turista de fronteira", "Turista de natureza"],
    availableLanguage: ["pt-BR", "en", "es"],
    content: {
      "pt-br": {
        path: "paises/brasil/foz-do-iguacu",
        breadcrumb: "Foz do Iguaçu",
        name: "Foz do Iguaçu",
        h1: "Atendimento multilíngue em Foz do Iguaçu",
        metaTitle: "Atender turista estrangeiro em Foz do Iguaçu — TouristTalk",
        metaDescription:
          "Cidade de fronteira com três países: como hotéis, restaurantes, transporte e receptivos se comunicam com visitantes em espanhol, inglês e outros idiomas.",
        summary:
          "Foz do Iguaçu recebe visitante que cruza fronteira no mesmo dia. Português, espanhol e inglês convivem no mesmo balcão.",
        sections: [
          {
            heading: "Um destino trilíngue por natureza",
            body: "A proximidade com Argentina e Paraguai traz um fluxo constante de falantes de espanhol, somado ao turismo internacional das Cataratas, que chega falando inglês, francês, italiano e alemão.",
          },
          {
            heading: "Situações típicas",
            body: "Transfer aeroporto–hotel, explicação sobre documentos e travessia de fronteira, horários de parque e passeios, compra de ingresso, orientação sobre chuva e trilhas, atendimento em restaurante e hotel.",
          },
          {
            heading: "Para o turista",
            body: "Você pergunta no seu idioma e recebe a resposta do atendente traduzida na hora, sem depender de quem por acaso fale espanhol ou inglês naquele turno.",
          },
          {
            heading: "Para hotéis, receptivos e transporte",
            body: "Cada setor pode ter seu próprio ponto de atendimento — recepção, passeios, transfer — mantendo as conversas separadas mesmo em alta temporada.",
          },
        ],
        faq: [
          {
            q: "Falo espanhol. Consigo ser atendido em Foz do Iguaçu?",
            a: "Sim. Onde houver QR Code TouristTalk, você escolhe o espanhol e conversa por voz com o atendente, que fala português.",
          },
          {
            q: "Serve para transfer e passeios?",
            a: "Sim. O receptivo cria o ponto de atendimento e o visitante escaneia no embarque ou na recepção.",
          },
        ],
      },
      en: {
        path: "countries/brazil/foz-do-iguacu",
        breadcrumb: "Foz do Iguaçu",
        name: "Foz do Iguaçu",
        h1: "Multilingual visitor assistance in Foz do Iguaçu",
        metaTitle: "Serving foreign tourists in Foz do Iguaçu — TouristTalk",
        metaDescription:
          "A border city between three countries: how hotels, restaurants, transport and tour operators communicate with visitors in Spanish, English and beyond.",
        summary:
          "Foz do Iguaçu hosts visitors who cross a border the same day. Portuguese, Spanish and English meet at the same counter.",
        sections: [
          {
            heading: "A naturally trilingual destination",
            body: "Argentina and Paraguay are next door, bringing a constant flow of Spanish speakers, on top of Iguaçu Falls' international traffic arriving in English, French, Italian and German.",
          },
          {
            heading: "Typical situations",
            body: "Airport–hotel transfers, questions about documents and border crossing, park hours and tour times, ticket purchases, trail and weather guidance, plus everyday hotel and restaurant service.",
          },
          {
            heading: "For the traveller",
            body: "You ask in your own language and get the attendant's answer translated right away, instead of depending on whoever happens to speak Spanish or English on that shift.",
          },
          {
            heading: "For hotels, operators and transport",
            body: "Each area can run its own service point — reception, tours, transfers — keeping conversations separate even in high season.",
          },
        ],
        faq: [
          {
            q: "I speak Spanish. Can I be served in Foz do Iguaçu?",
            a: "Yes. Where there is a TouristTalk QR code, choose Spanish and talk by voice with the Portuguese-speaking attendant.",
          },
          {
            q: "Does it work for transfers and tours?",
            a: "Yes. The operator creates the service point and the visitor scans it at boarding or at reception.",
          },
        ],
      },
      es: {
        path: "paises/brasil/foz-de-iguazu",
        breadcrumb: "Foz de Iguazú",
        name: "Foz de Iguazú",
        h1: "Atención multilingüe en Foz de Iguazú",
        metaTitle: "Atender turistas extranjeros en Foz de Iguazú — TouristTalk",
        metaDescription:
          "Ciudad de frontera entre tres países: cómo hoteles, restaurantes, transporte y receptivos se comunican con visitantes en español, inglés y más.",
        summary:
          "Foz de Iguazú recibe visitantes que cruzan la frontera el mismo día. Portugués, español e inglés conviven en el mismo mostrador.",
        sections: [
          {
            heading: "Un destino trilingüe por naturaleza",
            body: "Argentina y Paraguay están al lado, con un flujo constante de hispanohablantes, sumado al turismo internacional de las Cataratas que llega en inglés, francés, italiano y alemán.",
          },
          {
            heading: "Situaciones típicas",
            body: "Traslado aeropuerto–hotel, dudas sobre documentos y cruce de frontera, horarios del parque y paseos, compra de entradas, orientación sobre lluvia y senderos, atención en hotel y restaurante.",
          },
          {
            heading: "Para el turista",
            body: "Preguntas en tu idioma y recibes la respuesta traducida al momento, sin depender de quién hable español o inglés en ese turno.",
          },
          {
            heading: "Para hoteles, receptivos y transporte",
            body: "Cada sector puede tener su punto de atención — recepción, paseos, traslados — manteniendo las conversaciones separadas incluso en temporada alta.",
          },
        ],
        faq: [
          {
            q: "Hablo español. ¿Me pueden atender en Foz de Iguazú?",
            a: "Sí. Donde haya un código QR de TouristTalk, eliges español y conversas por voz con el personal que habla portugués.",
          },
          {
            q: "¿Sirve para traslados y paseos?",
            a: "Sí. El receptivo crea el punto de atención y el visitante lo escanea al embarcar o en recepción.",
          },
        ],
      },
    },
  },

  {
    id: "cataratas-do-iguacu",
    kind: "attraction",
    parentId: "foz-do-iguacu",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "Paraná",
      city: "Foz do Iguaçu",
      lat: -25.6953,
      lon: -54.4367,
    },
    sameAs: [
      "https://www.wikidata.org/wiki/Q43473",
      "https://pt.wikipedia.org/wiki/Cataratas_do_Igua%C3%A7u",
    ],
    touristType: ["Turista internacional", "Visitante de parque nacional"],
    availableLanguage: ["pt-BR", "en", "es"],
    content: {
      "pt-br": {
        path: "paises/brasil/foz-do-iguacu/cataratas-do-iguacu",
        breadcrumb: "Cataratas do Iguaçu",
        name: "Cataratas do Iguaçu",
        h1: "Comunicação com visitantes estrangeiros nas Cataratas do Iguaçu",
        metaTitle: "Cataratas do Iguaçu: atendimento a turista estrangeiro — TouristTalk",
        metaDescription:
          "Bilheteria, ônibus interno, trilhas e passeios: como orientar o visitante estrangeiro no Parque Nacional do Iguaçu sem equipe bilíngue em todos os turnos.",
        summary:
          "Nas Cataratas, quase toda orientação é operacional: onde embarcar, quanto tempo dura, o que fazer com chuva. Precisa ser entendida na hora.",
        sections: [
          {
            heading: "Conversas que acontecem no parque",
            body: "Ingresso e horário, ônibus interno e pontos de parada, tempo estimado de trilha, acessibilidade, guarda-volumes, passeios opcionais e reagrupamento do grupo.",
          },
          {
            heading: "Por que é difícil",
            body: "O visitante chega em grupo, com tempo curto e vindo de vários idiomas ao mesmo tempo. Um atendente bilíngue por turno não cobre a demanda.",
          },
          {
            heading: "Como o TouristTalk entra",
            body: "O ponto de atendimento — bilheteria, receptivo ou guia — expõe um QR Code. O visitante escaneia, fala no seu idioma e ouve a resposta traduzida; cada visitante tem sua própria conversa.",
          },
          {
            heading: "Benefício",
            body: "Menos gente perdida no percurso, menos repetição da mesma explicação e um registro mais claro de qual canal atendeu quem.",
          },
        ],
        faq: [
          {
            q: "Como pergunto sobre a trilha se não falo português?",
            a: "Escaneie o QR Code do ponto de atendimento, escolha seu idioma e fale a pergunta; o atendente responde em português e você recebe traduzido.",
          },
          {
            q: "Funciona com pouca internet?",
            a: "A tradução online exige conexão. Onde o sinal é fraco, oriente o visitante a usar o QR Code na área de bilheteria e recepção.",
          },
        ],
      },
      en: {
        path: "countries/brazil/foz-do-iguacu/iguazu-falls",
        breadcrumb: "Iguazu Falls",
        name: "Iguazu Falls",
        h1: "Communicating with foreign visitors at Iguazu Falls",
        metaTitle: "Iguazu Falls: serving foreign visitors — TouristTalk",
        metaDescription:
          "Ticket desk, park shuttle, trails and tours: how to guide foreign visitors at Iguaçu National Park without a bilingual attendant on every shift.",
        summary:
          "At Iguazu Falls almost all guidance is operational: where to board, how long it takes, what to do in the rain. It has to land the first time.",
        sections: [
          {
            heading: "Conversations that happen in the park",
            body: "Tickets and opening times, the internal shuttle and its stops, trail duration, accessibility, lockers, optional boat tours and regrouping.",
          },
          {
            heading: "Why it's hard",
            body: "Visitors arrive in groups, short on time, speaking several languages at once. One bilingual attendant per shift cannot cover the demand.",
          },
          {
            heading: "Where TouristTalk fits",
            body: "The service point — ticket desk, tour operator or guide — displays a QR code. The visitor scans it, speaks their own language and hears the reply translated; each visitor has their own conversation.",
          },
          {
            heading: "Benefit",
            body: "Fewer people lost along the route, less repeating the same explanation, and a clearer record of which channel served whom.",
          },
        ],
        faq: [
          {
            q: "How do I ask about the trail if I don't speak Portuguese?",
            a: "Scan the service point's QR code, pick your language and ask; the attendant answers in Portuguese and you get it translated.",
          },
          {
            q: "Does it work with weak signal?",
            a: "Online translation needs a connection. Where signal is poor, use the QR code around the ticket and reception areas.",
          },
        ],
      },
      es: {
        path: "paises/brasil/foz-de-iguazu/cataratas-del-iguazu",
        breadcrumb: "Cataratas del Iguazú",
        name: "Cataratas del Iguazú",
        h1: "Comunicación con visitantes extranjeros en las Cataratas del Iguazú",
        metaTitle: "Cataratas del Iguazú: atención a turistas extranjeros — TouristTalk",
        metaDescription:
          "Boletería, bus interno, senderos y paseos: cómo orientar al visitante extranjero en el Parque Nacional do Iguaçu sin equipo bilingüe en todos los turnos.",
        summary:
          "En las Cataratas casi toda la orientación es operativa: dónde embarcar, cuánto dura, qué hacer con lluvia. Tiene que entenderse a la primera.",
        sections: [
          {
            heading: "Conversaciones que ocurren en el parque",
            body: "Entradas y horarios, bus interno y sus paradas, duración de senderos, accesibilidad, guardarropas, paseos opcionales y reagrupación del grupo.",
          },
          {
            heading: "Por qué es difícil",
            body: "El visitante llega en grupo, con poco tiempo y en varios idiomas a la vez. Un atendente bilingüe por turno no cubre la demanda.",
          },
          {
            heading: "Dónde entra TouristTalk",
            body: "El punto de atención — boletería, receptivo o guía — muestra un código QR. El visitante lo escanea, habla en su idioma y escucha la respuesta traducida; cada visitante tiene su propia conversación.",
          },
          {
            heading: "Beneficio",
            body: "Menos gente perdida en el recorrido, menos repetición de la misma explicación y un registro más claro de qué canal atendió a quién.",
          },
        ],
        faq: [
          {
            q: "¿Cómo pregunto por el sendero si no hablo portugués?",
            a: "Escanea el código QR del punto de atención, elige tu idioma y pregunta; el personal responde en portugués y lo recibes traducido.",
          },
          {
            q: "¿Funciona con poca señal?",
            a: "La traducción en línea necesita conexión. Donde la señal es débil, usa el código QR en las áreas de boletería y recepción.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-restaurante",
    kind: "situation",
    parentId: "brasil",
    audience: "business",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/restaurante-com-cliente-estrangeiro",
        breadcrumb: "Restaurante com cliente estrangeiro",
        name: "Restaurante com cliente estrangeiro",
        h1: "Como um restaurante atende um cliente que não fala português",
        metaTitle: "Restaurante com cliente estrangeiro: como atender — TouristTalk",
        metaDescription:
          "Pedido, restrição alimentar, tempo de espera e conta: como a equipe de salão resolve o atendimento a turistas sem garçom bilíngue.",
        summary:
          "No salão, o problema não é o cardápio: é a conversa em volta dele — alergia, ponto da carne, tempo de espera, taxa, forma de pagamento.",
        sections: [
          {
            heading: "O que realmente trava",
            body: "Cardápio traduzido resolve o nome do prato, não a pergunta do cliente. Restrições alimentares, substituições, tempo de preparo e divisão de conta continuam sendo conversa falada.",
          },
          {
            heading: "Como funciona na mesa",
            body: "O QR Code fica na mesa ou no balcão. O cliente escaneia, escolhe o idioma e fala; o garçom fala português e cada lado ouve a resposta traduzida em voz.",
          },
          {
            heading: "Risco que se evita",
            body: "Alergia mal compreendida, pedido errado devolvido, cobrança contestada e avaliação negativa por 'ninguém me entendeu'.",
          },
          {
            heading: "Operação",
            body: "O restaurante pode ter mais de um ponto de atendimento — salão, balcão, delivery — e cada conversa é isolada, mesmo com várias mesas usando ao mesmo tempo.",
          },
        ],
        faq: [
          {
            q: "Preciso de garçom bilíngue?",
            a: "Não. O garçom continua falando português e o cliente fala o idioma dele.",
          },
          {
            q: "E se o restaurante estiver cheio?",
            a: "Cada mesa que escaneia abre a própria conversa; elas não se misturam.",
          },
        ],
      },
      en: {
        path: "situations/restaurant-with-foreign-customers",
        breadcrumb: "Restaurant with foreign customers",
        name: "Restaurant with foreign customers",
        h1: "How a restaurant serves a customer who doesn't speak the local language",
        metaTitle: "Restaurant with foreign customers: how to serve them — TouristTalk",
        metaDescription:
          "Orders, allergies, waiting times and the bill: how floor staff handle tourist service without a bilingual waiter.",
        summary:
          "On the floor the problem isn't the menu: it's the conversation around it — allergies, how the steak is cooked, waiting time, service charge, payment.",
        sections: [
          {
            heading: "What actually breaks down",
            body: "A translated menu solves the dish name, not the customer's question. Dietary restrictions, substitutions, prep time and splitting the bill are still spoken conversation.",
          },
          {
            heading: "How it works at the table",
            body: "The QR code sits on the table or the counter. The guest scans it, picks a language and speaks; the waiter speaks the local language and each side hears the reply spoken back translated.",
          },
          {
            heading: "Risk you avoid",
            body: "A misunderstood allergy, a wrong order sent back, a disputed bill, and a review saying nobody understood them.",
          },
          {
            heading: "Operations",
            body: "A restaurant can run more than one service point — floor, counter, takeaway — and every conversation stays isolated even with several tables at once.",
          },
        ],
        faq: [
          {
            q: "Do I need a bilingual waiter?",
            a: "No. The waiter keeps speaking the local language and the guest speaks theirs.",
          },
          {
            q: "What if the restaurant is full?",
            a: "Every table that scans opens its own conversation; they never mix.",
          },
        ],
      },
      es: {
        path: "situaciones/restaurante-con-cliente-extranjero",
        breadcrumb: "Restaurante con cliente extranjero",
        name: "Restaurante con cliente extranjero",
        h1: "Cómo atiende un restaurante a un cliente que no habla el idioma local",
        metaTitle: "Restaurante con cliente extranjero: cómo atender — TouristTalk",
        metaDescription:
          "Pedido, alergias, tiempo de espera y cuenta: cómo resuelve el salón la atención a turistas sin camarero bilingüe.",
        summary:
          "En el salón el problema no es la carta: es la conversación alrededor — alergias, punto de la carne, tiempo de espera, propina, forma de pago.",
        sections: [
          {
            heading: "Qué se traba de verdad",
            body: "Una carta traducida resuelve el nombre del plato, no la pregunta del cliente. Restricciones alimentarias, cambios, tiempos y división de la cuenta siguen siendo conversación hablada.",
          },
          {
            heading: "Cómo funciona en la mesa",
            body: "El código QR está en la mesa o el mostrador. El cliente escanea, elige idioma y habla; el camarero habla el idioma local y cada lado escucha la respuesta traducida.",
          },
          {
            heading: "Riesgo que se evita",
            body: "Alergia mal entendida, pedido equivocado devuelto, cuenta cuestionada y reseñas negativas por 'nadie me entendió'.",
          },
          {
            heading: "Operación",
            body: "El restaurante puede tener más de un punto de atención — salón, mostrador, para llevar — y cada conversación queda aislada aunque varias mesas usen a la vez.",
          },
        ],
        faq: [
          {
            q: "¿Necesito un camarero bilingüe?",
            a: "No. El camarero sigue hablando el idioma local y el cliente habla el suyo.",
          },
          {
            q: "¿Y si el restaurante está lleno?",
            a: "Cada mesa que escanea abre su propia conversación; no se mezclan.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-hotel",
    kind: "situation",
    parentId: "brasil",
    audience: "business",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Hóspede estrangeiro"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/hotel-com-hospede-estrangeiro",
        breadcrumb: "Hotel com hóspede estrangeiro",
        name: "Hotel com hóspede estrangeiro",
        h1: "Como um hotel atende hóspedes estrangeiros sem equipe bilíngue",
        metaTitle: "Hotel com hóspede estrangeiro: como atender — TouristTalk",
        metaDescription:
          "Check-in de madrugada, regras da casa, pedidos no quarto e imprevistos: como a recepção resolve o atendimento multilíngue por QR Code.",
        summary:
          "O hóspede estrangeiro chega quando chega. O turno da madrugada raramente é o turno bilíngue.",
        sections: [
          {
            heading: "Momentos críticos",
            body: "Check-in fora de horário, política de cancelamento, café da manhã, Wi-Fi, pedido de manutenção, transporte para o aeroporto e emergências operacionais.",
          },
          {
            heading: "Como funciona na recepção",
            body: "Um QR Code no balcão e outro no quarto conectam o hóspede ao atendente de plantão: o hóspede fala o idioma dele, o recepcionista fala português, e cada um ouve a tradução.",
          },
          {
            heading: "Vários setores, uma raiz",
            body: "Recepção, concierge, restaurante e reservas podem ser canais diferentes do mesmo hotel, com atendentes distintos e conversas separadas.",
          },
          {
            heading: "Resultado",
            body: "Menos ruído no check-in, menos reclamação por regra não compreendida e uma hospedagem que não depende de escalar funcionário bilíngue em todo turno.",
          },
        ],
        faq: [
          {
            q: "O hóspede precisa instalar algo?",
            a: "Não. Ele escaneia o QR Code com a câmera do celular e conversa pelo navegador.",
          },
          {
            q: "Dá para separar recepção e restaurante?",
            a: "Sim. Cada setor pode ser um canal com seu próprio ponto de atendimento.",
          },
        ],
      },
      en: {
        path: "situations/hotel-with-foreign-guests",
        breadcrumb: "Hotel with foreign guests",
        name: "Hotel with foreign guests",
        h1: "How a hotel serves foreign guests without a bilingual team",
        metaTitle: "Hotel with foreign guests: how to serve them — TouristTalk",
        metaDescription:
          "Late check-in, house rules, in-room requests and unexpected problems: how the front desk handles multilingual service through a QR code.",
        summary:
          "Foreign guests arrive when they arrive. The night shift is rarely the bilingual shift.",
        sections: [
          {
            heading: "Critical moments",
            body: "Out-of-hours check-in, cancellation policy, breakfast, Wi-Fi, maintenance requests, airport transfers and operational emergencies.",
          },
          {
            heading: "How it works at the front desk",
            body: "One QR code at the desk and one in the room connect the guest to the attendant on duty: the guest speaks their language, the receptionist speaks the local one, and each hears the translation.",
          },
          {
            heading: "Several areas, one architecture",
            body: "Reception, concierge, restaurant and bookings can be separate channels of the same hotel, with different attendants and separate conversations.",
          },
          {
            heading: "Outcome",
            body: "Less friction at check-in, fewer complaints about misunderstood rules, and no need to schedule a bilingual employee on every shift.",
          },
        ],
        faq: [
          {
            q: "Does the guest need to install anything?",
            a: "No. They scan the QR code with the phone camera and talk in the browser.",
          },
          {
            q: "Can reception and the restaurant be separated?",
            a: "Yes. Each area can be a channel with its own service point.",
          },
        ],
      },
      es: {
        path: "situaciones/hotel-con-huesped-extranjero",
        breadcrumb: "Hotel con huésped extranjero",
        name: "Hotel con huésped extranjero",
        h1: "Cómo atiende un hotel a huéspedes extranjeros sin equipo bilingüe",
        metaTitle: "Hotel con huésped extranjero: cómo atender — TouristTalk",
        metaDescription:
          "Check-in de madrugada, reglas de la casa, pedidos en la habitación e imprevistos: cómo la recepción resuelve la atención multilingüe por QR.",
        summary:
          "El huésped extranjero llega cuando llega. El turno de madrugada rara vez es el turno bilingüe.",
        sections: [
          {
            heading: "Momentos críticos",
            body: "Check-in fuera de horario, política de cancelación, desayuno, Wi-Fi, pedidos de mantenimiento, traslado al aeropuerto y emergencias operativas.",
          },
          {
            heading: "Cómo funciona en recepción",
            body: "Un código QR en el mostrador y otro en la habitación conectan al huésped con el atendente de turno: el huésped habla su idioma, el recepcionista el local, y cada uno escucha la traducción.",
          },
          {
            heading: "Varios sectores, una sola raíz",
            body: "Recepción, concierge, restaurante y reservas pueden ser canales distintos del mismo hotel, con atendentes y conversaciones separadas.",
          },
          {
            heading: "Resultado",
            body: "Menos ruido en el check-in, menos reclamos por reglas mal entendidas y una operación que no depende de un empleado bilingüe en cada turno.",
          },
        ],
        faq: [
          {
            q: "¿El huésped debe instalar algo?",
            a: "No. Escanea el código QR con la cámara del celular y conversa en el navegador.",
          },
          {
            q: "¿Se pueden separar recepción y restaurante?",
            a: "Sí. Cada sector puede ser un canal con su propio punto de atención.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-aeroporto",
    kind: "situation",
    parentId: "brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Passageiro em conexão"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/aeroporto-atendimento-ao-turista",
        breadcrumb: "Aeroporto",
        name: "Aeroporto",
        h1: "Atendimento ao turista estrangeiro no aeroporto",
        metaTitle: "Aeroporto: atender turista estrangeiro no desembarque — TouristTalk",
        metaDescription:
          "Desembarque, bagagem, transporte e conexão: como balcões e operadores orientam passageiros estrangeiros que não falam português.",
        summary:
          "No desembarque o passageiro chega cansado, com pressa e sem contexto local. Toda orientação precisa ser entendida na primeira vez.",
        sections: [
          {
            heading: "Onde a dúvida aparece",
            body: "Bagagem extraviada, transporte autorizado, câmbio, chip de celular, ponto de encontro do receptivo, hotel de conexão e horário do próximo voo.",
          },
          {
            heading: "Como o balcão pode responder",
            body: "O balcão de informação, o receptivo ou a locadora expõem o QR Code do ponto. O passageiro escaneia, fala no idioma dele e ouve a resposta do atendente traduzida na hora.",
          },
          {
            heading: "Fila e volume",
            body: "Vários passageiros podem estar conectados ao mesmo ponto; cada atendimento é uma conversa separada, direcionada a um atendente disponível.",
          },
          {
            heading: "Benefício",
            body: "Menos tempo por atendimento, menos encaminhamento errado e um desembarque menos estressante para quem acabou de chegar ao país.",
          },
        ],
        faq: [
          {
            q: "Como peço ajuda no aeroporto se não falo português?",
            a: "Procure o QR Code TouristTalk no balcão de atendimento, escaneie e fale no seu idioma.",
          },
          {
            q: "Serve para receptivos e locadoras?",
            a: "Sim. Cada operação pode ter seu próprio ponto de atendimento no mesmo aeroporto.",
          },
        ],
      },
      en: {
        path: "situations/airport-tourist-assistance",
        breadcrumb: "Airport",
        name: "Airport",
        h1: "Helping foreign travellers at the airport",
        metaTitle: "Airport: assisting foreign travellers on arrival — TouristTalk",
        metaDescription:
          "Arrivals, baggage, ground transport and connections: how desks and operators guide passengers who don't speak the local language.",
        summary:
          "On arrival the passenger is tired, rushed and has no local context. Every instruction has to land the first time.",
        sections: [
          {
            heading: "Where the questions come up",
            body: "Lost baggage, authorised transport, currency exchange, SIM cards, the tour operator's meeting point, layover hotels and the next flight's timing.",
          },
          {
            heading: "How the desk can answer",
            body: "The information desk, tour operator or car rental displays the service point's QR code. The passenger scans it, speaks their language and hears the attendant's reply translated immediately.",
          },
          {
            heading: "Queues and volume",
            body: "Several passengers can be connected to the same point; each case is a separate conversation routed to an available attendant.",
          },
          {
            heading: "Benefit",
            body: "Shorter handling time, fewer wrong referrals and a calmer arrival for someone who just landed in the country.",
          },
        ],
        faq: [
          {
            q: "How do I ask for help at the airport if I don't speak the local language?",
            a: "Look for the TouristTalk QR code at the service desk, scan it and speak in your own language.",
          },
          {
            q: "Does it work for tour operators and car rentals?",
            a: "Yes. Each operation can have its own service point in the same airport.",
          },
        ],
      },
      es: {
        path: "situaciones/aeropuerto-atencion-al-turista",
        breadcrumb: "Aeropuerto",
        name: "Aeropuerto",
        h1: "Atención al turista extranjero en el aeropuerto",
        metaTitle: "Aeropuerto: atender al turista extranjero en la llegada — TouristTalk",
        metaDescription:
          "Llegada, equipaje, transporte y conexiones: cómo los mostradores y operadores orientan a pasajeros que no hablan el idioma local.",
        summary:
          "En la llegada el pasajero está cansado, apurado y sin contexto local. Toda orientación debe entenderse a la primera.",
        sections: [
          {
            heading: "Dónde aparecen las dudas",
            body: "Equipaje extraviado, transporte autorizado, cambio de moneda, chip de celular, punto de encuentro del receptivo, hotel de conexión y horario del próximo vuelo.",
          },
          {
            heading: "Cómo puede responder el mostrador",
            body: "El mostrador de información, el receptivo o la rentadora muestran el código QR del punto. El pasajero escanea, habla en su idioma y escucha la respuesta traducida al instante.",
          },
          {
            heading: "Fila y volumen",
            body: "Varios pasajeros pueden estar conectados al mismo punto; cada caso es una conversación separada dirigida a un atendente disponible.",
          },
          {
            heading: "Beneficio",
            body: "Menos tiempo por atención, menos derivaciones equivocadas y una llegada menos estresante para quien acaba de aterrizar.",
          },
        ],
        faq: [
          {
            q: "¿Cómo pido ayuda en el aeropuerto si no hablo el idioma local?",
            a: "Busca el código QR de TouristTalk en el mostrador de atención, escanéalo y habla en tu idioma.",
          },
          {
            q: "¿Sirve para receptivos y rentadoras?",
            a: "Sí. Cada operación puede tener su propio punto de atención en el mismo aeropuerto.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-fronteira",
    kind: "situation",
    parentId: "brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Viajante rodoviário", "Viajante de fronteira"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/fronteiras-aduanas-imigracao",
        breadcrumb: "Fronteiras e aduanas",
        name: "Fronteiras secas, aduanas e imigração",
        h1: "Atendimento a estrangeiros em fronteiras secas, aduanas e imigração",
        metaTitle: "Fronteira seca e aduana: atender turista estrangeiro — TouristTalk",
        metaDescription:
          "Foz do Iguaçu, Uruguaiana, Corumbá, Pacaraima e Ponta Porã: como orientar viajantes estrangeiros na imigração e na aduana sem entregar o celular.",
        summary:
          "Na fronteira, o entendimento precisa ser exato: documento, prazo de permanência, bagagem e bens declarados não admitem improviso de idioma.",
        sections: [
          {
            heading: "Onde a barreira aparece na fronteira",
            body: "Conferência de documento e visto, prazo de permanência, declaração de bens, limite de compras, veículo estrangeiro, seguro obrigatório e orientação sobre o posto seguinte. São conversas curtas, em fila, e com consequência legal quando mal compreendidas.",
          },
          {
            heading: "Por que o celular não pode trocar de mão",
            body: "Em posto de fronteira, o atendente ou agente não entrega o próprio aparelho a um desconhecido, e o viajante também não quer entregar o dele. Com o QR Code, cada um fala no próprio celular: o visitante escaneia, escolhe o idioma e conversa, sem contato físico com o aparelho do outro.",
          },
          {
            heading: "Como funciona no guichê",
            body: "O QR Code fica exposto no guichê, no totem ou no crachá do atendente. Cada viajante atendido gera uma conversa separada, então a fila não se mistura, e o mesmo ponto pode atender vários idiomas ao longo do turno.",
          },
          {
            heading: "Para quem serve",
            body: "Postos de imigração e aduana, despachantes, câmbio, seguradoras, transportadoras rodoviárias internacionais, lojas free shop e pontos de informação turística na faixa de fronteira.",
          },
        ],
        faq: [
          {
            q: "Não falo português. Como me explico na fronteira brasileira?",
            a: "Procure o QR Code TouristTalk no guichê, escaneie com a câmera, escolha seu idioma e fale. O atendente ouve em português e a resposta volta traduzida para você.",
          },
          {
            q: "O viajante precisa instalar aplicativo?",
            a: "Não. Funciona no navegador do próprio celular, sem download e sem cadastro do visitante.",
          },
          {
            q: "Funciona com sinal de internet fraco?",
            a: "O atendimento é feito por áudio pela internet. Em pontos com sinal instável, recomenda-se posicionar o ponto de atendimento onde haja Wi-Fi do próprio estabelecimento.",
          },
        ],
      },
      en: {
        path: "situations/land-borders-customs-immigration",
        breadcrumb: "Borders and customs",
        name: "Land borders, customs and immigration",
        h1: "Serving foreign travellers at land borders, customs and immigration",
        metaTitle: "Land border and customs: serving foreign travellers — TouristTalk",
        metaDescription:
          "Crossings such as Foz do Iguaçu, Uruguaiana and Corumbá: how to guide foreign travellers through immigration and customs without handing over a phone.",
        summary:
          "At a border, understanding has to be exact: documents, length of stay, luggage and declared goods leave no room for language guesswork.",
        sections: [
          {
            heading: "Where the barrier shows up at a border",
            body: "Document and visa checks, length of stay, declaring goods, purchase limits, foreign-plated vehicles, mandatory insurance and directions to the next post. Short, queued exchanges with legal consequences when misunderstood.",
          },
          {
            heading: "Why phones can't change hands",
            body: "At a border post neither the officer nor the traveller wants to hand over their own device. With a QR code each person speaks into their own phone: the visitor scans, picks a language and talks — no physical contact with anyone else's device.",
          },
          {
            heading: "How it works at the counter",
            body: "The QR code sits on the counter, on a stand or on the attendant's badge. Every traveller served opens a separate conversation, so the queue never mixes and one point can cover many languages in a single shift.",
          },
          {
            heading: "Who it is for",
            body: "Immigration and customs posts, brokers, currency exchange, insurers, international coach operators, duty-free shops and tourist information points in the border area.",
          },
        ],
        faq: [
          {
            q: "I don't speak the local language. How do I explain myself at the border?",
            a: "Look for the TouristTalk QR code at the counter, scan it with your camera, choose your language and speak. The attendant hears the local language and the reply comes back translated.",
          },
          {
            q: "Does the traveller need to install an app?",
            a: "No. It runs in the phone browser, with no download and no sign-up for the visitor.",
          },
          {
            q: "Does it work with a weak signal?",
            a: "The service runs on audio over the internet. Where the mobile signal is unstable, place the service point within reach of the site's own Wi-Fi.",
          },
        ],
      },
      es: {
        path: "situaciones/fronteras-terrestres-aduanas-inmigracion",
        breadcrumb: "Fronteras y aduanas",
        name: "Fronteras secas, aduanas e inmigración",
        h1: "Atención a extranjeros en fronteras secas, aduanas e inmigración",
        metaTitle: "Frontera seca y aduana: atender al turista extranjero — TouristTalk",
        metaDescription:
          "Pasos como Foz de Iguazú, Uruguaiana y Corumbá: cómo orientar a viajeros extranjeros en migraciones y aduana sin entregar el celular.",
        summary:
          "En la frontera el entendimiento debe ser exacto: documento, plazo de permanencia, equipaje y bienes declarados no admiten improvisación de idioma.",
        sections: [
          {
            heading: "Dónde aparece la barrera en la frontera",
            body: "Control de documento y visa, plazo de permanencia, declaración de bienes, límite de compras, vehículo extranjero, seguro obligatorio y orientación sobre el próximo puesto. Conversaciones cortas, en fila y con consecuencia legal si se entienden mal.",
          },
          {
            heading: "Por qué el celular no cambia de mano",
            body: "En un puesto fronterizo ni el agente ni el viajero quieren entregar su propio aparato. Con el código QR cada uno habla en su celular: el visitante escanea, elige su idioma y conversa, sin contacto físico con el equipo del otro.",
          },
          {
            heading: "Cómo funciona en la ventanilla",
            body: "El código QR queda expuesto en la ventanilla, en un tótem o en la credencial del atendente. Cada viajero atendido abre una conversación separada, así la fila no se mezcla y el mismo punto cubre varios idiomas por turno.",
          },
          {
            heading: "Para quién sirve",
            body: "Puestos de migraciones y aduana, despachantes, cambio de moneda, aseguradoras, transporte internacional de pasajeros, free shops y puntos de información turística en la zona fronteriza.",
          },
        ],
        faq: [
          {
            q: "No hablo portugués. ¿Cómo me explico en la frontera brasileña?",
            a: "Busca el código QR de TouristTalk en la ventanilla, escanéalo con la cámara, elige tu idioma y habla. El atendente escucha en portugués y la respuesta vuelve traducida.",
          },
          {
            q: "¿El viajero debe instalar una aplicación?",
            a: "No. Funciona en el navegador del propio celular, sin descarga y sin registro del visitante.",
          },
          {
            q: "¿Funciona con señal débil?",
            a: "La atención usa audio por internet. Donde la señal sea inestable, conviene ubicar el punto de atención al alcance del Wi-Fi del propio lugar.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-porto-balsa",
    kind: "situation",
    parentId: "brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Passageiro de cruzeiro", "Passageiro de balsa"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/portos-balsas-cruzeiros",
        breadcrumb: "Portos, balsas e cruzeiros",
        name: "Portos, balsas, ferry boats e terminais de cruzeiro",
        h1: "Atendimento a passageiros estrangeiros em portos, balsas e cruzeiros",
        metaTitle: "Porto, balsa e cruzeiro: atender passageiro estrangeiro — TouristTalk",
        metaDescription:
          "Terminal de cruzeiro, ferry boat e travessia de balsa: como orientar centenas de passageiros estrangeiros em pouco tempo, sem equipe bilíngue.",
        summary:
          "Navio atracado é pico de demanda: milhares de visitantes desembarcam juntos, com poucas horas em terra e muitas perguntas ao mesmo tempo.",
        sections: [
          {
            heading: "O pico do desembarque",
            body: "Horário de retorno ao navio, bilhete da travessia, embarque de veículo, bagagem, transporte autorizado, passeio de meio período e ponto de encontro. Tudo concentrado na mesma janela de tempo.",
          },
          {
            heading: "Como o terminal responde",
            body: "O QR Code fica no guichê de bilheteria, na rampa de embarque, no totem do terminal e no crachá do orientador de fila. O passageiro escaneia, fala no idioma dele e ouve a resposta traduzida na hora.",
          },
          {
            heading: "Volume sem confusão",
            body: "Vários passageiros podem estar conectados ao mesmo ponto ao mesmo tempo; cada atendimento é uma conversa própria, encaminhada a um atendente disponível da equipe.",
          },
          {
            heading: "Para quem serve",
            body: "Terminais de cruzeiro, empresas de ferry boat e travessia de balsa, marinas, receptivos portuários, guias credenciados e comércio da área do cais.",
          },
        ],
        faq: [
          {
            q: "Sou passageiro de cruzeiro e não falo português. Como pergunto o horário de retorno?",
            a: "Escaneie o QR Code TouristTalk no terminal, escolha seu idioma e pergunte falando. A resposta do atendente chega traduzida no seu celular.",
          },
          {
            q: "Dá para usar na fila de embarque da balsa?",
            a: "Sim. O QR Code pode ficar em totem, placa ou crachá, e cada passageiro abre a própria conversa.",
          },
          {
            q: "Vários passageiros ao mesmo tempo atrapalham?",
            a: "Não. Cada atendimento é separado e direcionado a um atendente disponível.",
          },
        ],
      },
      en: {
        path: "situations/ports-ferries-cruise-terminals",
        breadcrumb: "Ports, ferries and cruises",
        name: "Ports, ferries and cruise terminals",
        h1: "Serving foreign passengers at ports, ferries and cruise terminals",
        metaTitle: "Port, ferry and cruise: serving foreign passengers — TouristTalk",
        metaDescription:
          "Cruise terminals, ferry crossings and boarding ramps: how to guide hundreds of foreign passengers in a short window without a bilingual team.",
        summary:
          "A docked ship is a demand spike: thousands of visitors come ashore at once, with a few hours in town and many questions at the same time.",
        sections: [
          {
            heading: "The disembarkation peak",
            body: "All-aboard time, crossing tickets, vehicle boarding, luggage, authorised transport, half-day tours and meeting points — all crammed into the same window.",
          },
          {
            heading: "How the terminal answers",
            body: "The QR code sits at the ticket desk, on the boarding ramp, on the terminal stand and on the queue marshal's badge. The passenger scans, speaks their language and hears the reply translated at once.",
          },
          {
            heading: "Volume without confusion",
            body: "Many passengers can be connected to the same point simultaneously; each case is its own conversation, routed to an available attendant.",
          },
          {
            heading: "Who it is for",
            body: "Cruise terminals, ferry operators, marinas, port-side tour operators, licensed guides and shops around the quay.",
          },
        ],
        faq: [
          {
            q: "I'm a cruise passenger and don't speak the local language. How do I ask about all-aboard time?",
            a: "Scan the TouristTalk QR code in the terminal, pick your language and just ask. The attendant's answer arrives translated on your phone.",
          },
          {
            q: "Can it be used in the ferry boarding queue?",
            a: "Yes. The QR code can live on a stand, a sign or a badge, and each passenger opens their own conversation.",
          },
          {
            q: "Do several passengers at once cause problems?",
            a: "No. Each case is separate and routed to an available attendant.",
          },
        ],
      },
      es: {
        path: "situaciones/puertos-balsas-cruceros",
        breadcrumb: "Puertos, balsas y cruceros",
        name: "Puertos, balsas, ferris y terminales de crucero",
        h1: "Atención a pasajeros extranjeros en puertos, balsas y cruceros",
        metaTitle: "Puerto, balsa y crucero: atender al pasajero extranjero — TouristTalk",
        metaDescription:
          "Terminales de crucero, ferris y travesías en balsa: cómo orientar a cientos de pasajeros extranjeros en poco tiempo y sin equipo bilingüe.",
        summary:
          "Un buque atracado es un pico de demanda: miles de visitantes desembarcan juntos, con pocas horas en tierra y muchas preguntas a la vez.",
        sections: [
          {
            heading: "El pico del desembarque",
            body: "Horario de regreso al buque, boleto de la travesía, embarque de vehículos, equipaje, transporte autorizado, paseo de medio día y punto de encuentro. Todo en la misma franja horaria.",
          },
          {
            heading: "Cómo responde la terminal",
            body: "El código QR está en la boletería, en la rampa de embarque, en el tótem de la terminal y en la credencial del orientador de fila. El pasajero escanea, habla en su idioma y escucha la respuesta traducida al instante.",
          },
          {
            heading: "Volumen sin confusión",
            body: "Varios pasajeros pueden conectarse al mismo punto a la vez; cada atención es una conversación propia dirigida a un atendente disponible.",
          },
          {
            heading: "Para quién sirve",
            body: "Terminales de crucero, empresas de ferry y balsa, marinas, receptivos portuarios, guías habilitados y comercios del área del muelle.",
          },
        ],
        faq: [
          {
            q: "Soy pasajero de crucero y no hablo portugués. ¿Cómo pregunto el horario de regreso?",
            a: "Escanea el código QR de TouristTalk en la terminal, elige tu idioma y pregunta hablando. La respuesta llega traducida a tu celular.",
          },
          {
            q: "¿Se puede usar en la fila de embarque de la balsa?",
            a: "Sí. El código QR puede estar en un tótem, un cartel o una credencial, y cada pasajero abre su propia conversación.",
          },
          {
            q: "¿Molesta que haya varios pasajeros a la vez?",
            a: "No. Cada atención es separada y se dirige a un atendente disponible.",
          },
        ],
      },
    },
  },

  {
    id: "situacao-policia-turistica",
    kind: "situation",
    parentId: "brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Visitante em situação de emergência"],
    availableLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    content: {
      "pt-br": {
        path: "situacoes/policia-turistica-atendimento-ao-estrangeiro",
        breadcrumb: "Polícia turística",
        name: "Polícia turística e atendimento público ao estrangeiro",
        h1: "Polícia turística: atender o visitante estrangeiro em ocorrência e emergência",
        metaTitle: "Polícia turística: atender estrangeiro em ocorrência — TouristTalk",
        metaDescription:
          "Perda de documento, furto, acidente e orientação de segurança: como delegacias, guarda municipal e postos de apoio atendem turistas que não falam português.",
        summary:
          "Em ocorrência com turista estrangeiro, cada minuto de mal-entendido custa. O registro precisa ser fiel ao que a pessoa realmente disse.",
        sections: [
          {
            heading: "Situações mais comuns",
            body: "Perda ou furto de passaporte, roubo de bagagem, extravio de criança em área turística, acidente de trânsito, orientação de segurança na praia e encaminhamento ao consulado.",
          },
          {
            heading: "Atendimento sem trocar de aparelho",
            body: "O agente não entrega o próprio celular ao cidadão, e o visitante em situação de estresse também não quer entregar o dele. Com o QR Code, cada um fala no próprio aparelho e ouve a tradução, mantendo a distância e o procedimento.",
          },
          {
            heading: "Registro fiel da ocorrência",
            body: "Falar é mais rápido e mais preciso do que digitar em um tradutor. O relato é feito por voz no idioma do visitante e chega traduzido ao atendente, reduzindo o risco de registro impreciso.",
          },
          {
            heading: "Para quem serve",
            body: "Delegacias de atendimento ao turista, guarda municipal, postos de apoio em praia e centro histórico, defesa civil, bombeiros e centrais de informação pública.",
          },
        ],
        faq: [
          {
            q: "Perdi meu passaporte e não falo português. Como registro a ocorrência?",
            a: "No posto de atendimento, escaneie o QR Code TouristTalk, escolha seu idioma e relate falando. O agente ouve em português e responde no idioma dele, que volta traduzido.",
          },
          {
            q: "Substitui intérprete oficial?",
            a: "Não. É uma ferramenta de comunicação imediata no atendimento presencial; atos que exijam intérprete juramentado continuam seguindo a norma aplicável.",
          },
          {
            q: "O visitante precisa se cadastrar?",
            a: "Não. Ele escaneia e conversa, sem instalar aplicativo e sem cadastro.",
          },
        ],
      },
      en: {
        path: "situations/tourist-police-public-assistance",
        breadcrumb: "Tourist police",
        name: "Tourist police and public assistance for foreigners",
        h1: "Tourist police: assisting foreign visitors in incidents and emergencies",
        metaTitle: "Tourist police: assisting foreign visitors — TouristTalk",
        metaDescription:
          "Lost documents, theft, accidents and safety guidance: how police stations, city guards and support posts serve tourists who don't speak the local language.",
        summary:
          "In an incident involving a foreign tourist, every minute of misunderstanding costs. The report must reflect what the person actually said.",
        sections: [
          {
            heading: "The most common situations",
            body: "Lost or stolen passports, stolen luggage, a child separated in a tourist area, road accidents, beach safety guidance and referral to a consulate.",
          },
          {
            heading: "Assistance without swapping devices",
            body: "An officer does not hand their phone to a member of the public, and a distressed visitor does not want to hand over theirs. With a QR code each person speaks into their own device and hears the translation, keeping distance and procedure intact.",
          },
          {
            heading: "A faithful record",
            body: "Speaking is faster and more precise than typing into a translator. The account is given by voice in the visitor's language and reaches the officer translated, reducing the risk of an inaccurate record.",
          },
          {
            heading: "Who it is for",
            body: "Tourist police stations, city guards, beach and old-town support posts, civil defence, fire services and public information desks.",
          },
        ],
        faq: [
          {
            q: "I lost my passport and don't speak the local language. How do I file a report?",
            a: "At the support post, scan the TouristTalk QR code, choose your language and describe what happened by speaking. The officer hears it in the local language and replies translated.",
          },
          {
            q: "Does it replace an official interpreter?",
            a: "No. It is a tool for immediate face-to-face communication; acts that legally require a sworn interpreter still follow the applicable rules.",
          },
          {
            q: "Does the visitor need to register?",
            a: "No. They scan and talk, with no app install and no sign-up.",
          },
        ],
      },
      es: {
        path: "situaciones/policia-turistica-atencion-al-extranjero",
        breadcrumb: "Policía turística",
        name: "Policía turística y atención pública al extranjero",
        h1: "Policía turística: atender al visitante extranjero en incidentes y emergencias",
        metaTitle: "Policía turística: atender al extranjero en un incidente — TouristTalk",
        metaDescription:
          "Pérdida de documentos, robo, accidentes y orientación de seguridad: cómo comisarías, guardia municipal y puestos de apoyo atienden a turistas extranjeros.",
        summary:
          "En un incidente con un turista extranjero, cada minuto de malentendido cuesta. El registro debe reflejar lo que la persona realmente dijo.",
        sections: [
          {
            heading: "Situaciones más comunes",
            body: "Pérdida o robo de pasaporte, robo de equipaje, niño extraviado en zona turística, accidente de tránsito, orientación de seguridad en la playa y derivación al consulado.",
          },
          {
            heading: "Atención sin cambiar de aparato",
            body: "El agente no entrega su celular al ciudadano, y el visitante bajo estrés tampoco quiere entregar el suyo. Con el código QR cada uno habla en su equipo y escucha la traducción, manteniendo distancia y procedimiento.",
          },
          {
            heading: "Registro fiel del hecho",
            body: "Hablar es más rápido y más preciso que escribir en un traductor. El relato se hace por voz en el idioma del visitante y llega traducido al atendente, reduciendo el riesgo de un registro impreciso.",
          },
          {
            heading: "Para quién sirve",
            body: "Comisarías de atención al turista, guardia municipal, puestos de apoyo en playas y centro histórico, defensa civil, bomberos y centrales de información pública.",
          },
        ],
        faq: [
          {
            q: "Perdí mi pasaporte y no hablo portugués. ¿Cómo hago la denuncia?",
            a: "En el puesto de atención, escanea el código QR de TouristTalk, elige tu idioma y relata hablando. El agente escucha en portugués y responde traducido.",
          },
          {
            q: "¿Reemplaza a un intérprete oficial?",
            a: "No. Es una herramienta de comunicación inmediata en la atención presencial; los actos que exigen intérprete jurado siguen la norma aplicable.",
          },
          {
            q: "¿El visitante debe registrarse?",
            a: "No. Escanea y conversa, sin instalar aplicación y sin registro.",
          },
        ],
      },
    },
  },

  ...EVENT_ENTITIES,
  ...EVERYDAY_ENTITIES,
];
