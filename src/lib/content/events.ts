import type { ContentEntity, UsefulPhrase } from "./types";

/**
 * Hub editorial internacional "Eventos e Festividades no Brasil".
 * Camada pública apenas: nenhuma regra de conversa, crédito ou pagamento aqui.
 *
 * Regra de atualidade: só entra nas páginas o conteúdo evergreen (história,
 * significado cultural, cidade, tradições, vocabulário, situações de
 * comunicação). Data exata da próxima edição, line-up, ingressos e preços
 * NÃO são publicados — cada página remete aos canais oficiais do evento.
 * O TouristTalk não é parceiro, patrocinador nem serviço oficial de nenhum evento.
 */

const LANGUAGES = ["pt-BR", "en", "es", "fr", "de", "it", "ja"];

const NOTE = {
  "pt-br":
    "Datas exatas, programação, ingressos e regras de acesso mudam a cada edição. Consulte os canais oficiais do evento antes de viajar. O TouristTalk não é organizador, patrocinador nem serviço oficial deste evento.",
  en: "Exact dates, programme, tickets and entry rules change every edition. Check the event's official channels before travelling. TouristTalk is not an organiser, sponsor or official service of this event.",
  es: "Las fechas exactas, la programación, las entradas y las reglas de acceso cambian en cada edición. Consulta los canales oficiales del evento antes de viajar. TouristTalk no es organizador, patrocinador ni servicio oficial de este evento.",
};

const COMMON_PHRASES: UsefulPhrase[] = [
  { en: "Where is the entrance?", pt: "Onde fica a entrada?", es: "¿Dónde está la entrada?" },
  { en: "How much does this cost?", pt: "Quanto custa?", es: "¿Cuánto cuesta?" },
  { en: "Can you help me, please?", pt: "Pode me ajudar, por favor?", es: "¿Me puede ayudar, por favor?" },
];

export const EVENT_ENTITIES: ContentEntity[] = [
  /* ------------------------------------------------------------------ HUB */
  {
    id: "eventos-brasil",
    kind: "hub",
    parentId: "brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    touristType: ["Turista internacional", "Turista de lazer", "Turista cultural"],
    availableLanguage: LANGUAGES,
    updated: "2026-09-27",
    content: {
      "pt-br": {
        path: "eventos",
        breadcrumb: "Eventos e festividades",
        name: "Eventos e festividades no Brasil",
        h1: "Eventos e festividades no Brasil: guia para quem recebe visitantes estrangeiros",
        metaTitle: "Eventos e festividades no Brasil — guia TouristTalk",
        metaDescription:
          "Carnaval, Parintins, Lollapalooza e outras grandes experiências brasileiras: contexto cultural, situações reais de atendimento e comunicação com o visitante estrangeiro.",
        summary:
          "Descubra o Brasil. Quando o idioma virar uma barreira, fale com o TouristTalk. Reunimos aqui as grandes festas e experiências brasileiras com o que realmente importa na hora de se comunicar.",
        sections: [
          {
            heading: "Por que reunimos eventos e comunicação na mesma página",
            body: "Grandes festas brasileiras concentram, em poucos dias, visitantes de dezenas de países em hotéis, táxis, bares, quiosques, bilheterias e pontos de informação. É exatamente nesse pico que a barreira de idioma aparece — e quase nunca há equipe bilíngue suficiente para atender todo mundo.",
          },
          {
            heading: "O que você encontra em cada página",
            body: "Contexto cultural do evento, onde ele acontece, o que esperar, vocabulário brasileiro explicado, situações reais em que o idioma trava a conversa e frases úteis em português, inglês e espanhol.",
          },
          {
            heading: "Para o visitante estrangeiro",
            body: "Você não precisa decorar frases nem instalar aplicativo. Ao encontrar um QR Code do TouristTalk, basta escanear, escolher seu idioma e falar: sua fala chega traduzida para quem atende, e a resposta volta traduzida para você.",
          },
          {
            heading: "Para hotéis, restaurantes, motoristas e receptivos",
            body: "Um único QR Code transforma qualquer ponto de atendimento em canal multilíngue durante a alta temporada do evento, sem contratar equipe bilíngue e sem entregar o celular para o visitante.",
          },
        ],
        faq: [
          {
            q: "Estas páginas informam datas e ingressos dos eventos?",
            a: "Não. Datas, programação e ingressos mudam a cada edição e devem ser confirmados nos canais oficiais de cada evento. Aqui você encontra o conteúdo que não muda: cultura, contexto e comunicação.",
          },
          {
            q: "O TouristTalk é parceiro desses eventos?",
            a: "Não. O TouristTalk é uma ferramenta de comunicação usada por pessoas e estabelecimentos. Não temos vínculo oficial com nenhum dos eventos citados.",
          },
        ],
        officialNote: NOTE["pt-br"],
      },
      en: {
        path: "events",
        breadcrumb: "Events and festivals",
        name: "Events and festivals in Brazil",
        h1: "Events and festivals in Brazil: a guide for international visitors",
        metaTitle: "Events and festivals in Brazil — TouristTalk guide",
        metaDescription:
          "Carnival, Parintins, Lollapalooza and other great Brazilian experiences: cultural context, real-life situations and how to communicate while you are here.",
        summary:
          "Experience Brazil. Don't let language get in the way. Here are Brazil's biggest celebrations, with the cultural context and the practical communication you actually need on the ground.",
        sections: [
          {
            heading: "Why culture and communication sit on the same page",
            body: "Brazil's biggest celebrations pack visitors from dozens of countries into hotels, taxis, bars, kiosks, ticket gates and information points within a handful of days. That peak is exactly when the language barrier shows up — and there is rarely enough bilingual staff to go around.",
          },
          {
            heading: "What each page gives you",
            body: "Cultural background, where the celebration happens, what to expect, Brazilian words explained, the real situations where language stalls a conversation, and useful phrases in English, Portuguese and Spanish.",
          },
          {
            heading: "For international visitors",
            body: "No phrasebook, no app to install. When you find a TouristTalk QR code, scan it, pick your language and speak: your words reach the other person translated, and their reply comes back in your language.",
          },
          {
            heading: "For hotels, restaurants, drivers and tour operators",
            body: "One QR code turns any service point into a multilingual channel during the event's high season — without hiring bilingual staff and without handing your phone to a stranger.",
          },
        ],
        faq: [
          {
            q: "Do these pages list event dates and tickets?",
            a: "No. Dates, line-ups and tickets change every edition and must be confirmed on each event's official channels. What you find here is what does not change: culture, context and communication.",
          },
          {
            q: "Is TouristTalk a partner of these events?",
            a: "No. TouristTalk is a communication tool used by people and businesses. We have no official link with any of the events described.",
          },
        ],
        officialNote: NOTE.en,
      },
      es: {
        path: "eventos",
        breadcrumb: "Eventos y festividades",
        name: "Eventos y festividades de Brasil",
        h1: "Eventos y festividades de Brasil: guía para visitantes extranjeros",
        metaTitle: "Eventos y festividades de Brasil — guía TouristTalk",
        metaDescription:
          "Carnaval, Parintins, Lollapalooza y otras grandes experiencias brasileñas: contexto cultural, situaciones reales y cómo comunicarte durante tu viaje.",
        summary:
          "Vive Brasil. Que el idioma no sea una barrera. Reunimos las grandes fiestas brasileñas con el contexto cultural y la comunicación práctica que de verdad necesitas allí.",
        sections: [
          {
            heading: "Por qué unimos cultura y comunicación",
            body: "Las grandes fiestas brasileñas concentran en pocos días a visitantes de decenas de países en hoteles, taxis, bares, quioscos, boleterías y puntos de información. Justo en ese pico aparece la barrera del idioma, y casi nunca hay suficiente personal bilingüe.",
          },
          {
            heading: "Qué encontrarás en cada página",
            body: "Contexto cultural, dónde ocurre la celebración, qué esperar, vocabulario brasileño explicado, situaciones reales donde el idioma traba la conversación y frases útiles en español, portugués e inglés.",
          },
          {
            heading: "Para el visitante extranjero",
            body: "No necesitas memorizar frases ni instalar una aplicación. Cuando encuentres un código QR de TouristTalk, escanéalo, elige tu idioma y habla: tu mensaje llega traducido y la respuesta vuelve en tu idioma.",
          },
          {
            heading: "Para hoteles, restaurantes, conductores y receptivos",
            body: "Un solo código QR convierte cualquier punto de atención en un canal multilingüe durante la temporada alta del evento, sin contratar personal bilingüe y sin entregar el celular.",
          },
        ],
        faq: [
          {
            q: "¿Estas páginas informan fechas y entradas?",
            a: "No. Las fechas, la programación y las entradas cambian en cada edición y deben confirmarse en los canales oficiales del evento. Aquí encontrarás lo que no cambia: cultura, contexto y comunicación.",
          },
          {
            q: "¿TouristTalk es socio de estos eventos?",
            a: "No. TouristTalk es una herramienta de comunicación usada por personas y comercios. No tenemos vínculo oficial con ninguno de los eventos mencionados.",
          },
        ],
        officialNote: NOTE.es,
      },
    },
  },

  /* ------------------------------------------------------------- CARNAVAL */
  {
    id: "evento-carnaval",
    kind: "event",
    parentId: "eventos-brasil",
    audience: "both",
    geo: { countryCode: "BR", countryName: "Brasil" },
    sameAs: ["https://pt.wikipedia.org/wiki/Carnaval_no_Brasil"],
    touristType: ["Turista internacional", "Turista cultural", "Turista de eventos"],
    availableLanguage: LANGUAGES,
    updated: "2026-09-27",
    content: {
      "pt-br": {
        path: "eventos/carnaval",
        breadcrumb: "Carnaval",
        name: "Carnaval no Brasil",
        h1: "Carnaval no Brasil: guia cultural e de comunicação para visitantes estrangeiros",
        metaTitle: "Carnaval no Brasil: guia para o visitante estrangeiro — TouristTalk",
        metaDescription:
          "Rio, São Paulo, Salvador, Recife e Olinda: escolas de samba, blocos, trios elétricos e frevo — e como se comunicar com o visitante estrangeiro durante a festa.",
        summary:
          "O Carnaval brasileiro é muitas festas ao mesmo tempo: desfile de escola de samba no sambódromo, bloco de rua, trio elétrico e frevo. Cada formato tem regras próprias — e é aí que o idioma costuma travar.",
        sections: [
          {
            heading: "O que é o Carnaval brasileiro",
            body: "Mais do que uma data no calendário, o Carnaval é a maior celebração popular do país, com raízes africanas, indígenas e europeias. Acontece entre fevereiro e março, conforme o calendário móvel, e se espalha por cidades inteiras durante vários dias.",
          },
          {
            heading: "Onde acontece e como cada cidade celebra",
            body: "No Rio de Janeiro e em São Paulo, os desfiles das escolas de samba ocorrem no sambódromo, com setores, camarotes e horários definidos. Em Salvador, os trios elétricos puxam multidões ao som do axé, com blocos, cordas e camarotes. Em Recife e Olinda, o frevo e o maracatu dominam as ladeiras, com bonecos gigantes e blocos que saem pela manhã. Em Belo Horizonte e em muitas outras cidades, o carnaval de rua cresceu e tem programação própria.",
          },
          {
            heading: "Vocabulário que o visitante vai ouvir",
            body: "Bloco é um desfile de rua aberto. Trio elétrico é o caminhão-palco com banda ao vivo. Sambódromo é a avenida de desfiles com arquibancadas. Camarote é o espaço pago com estrutura. Abadá é a camiseta que dá acesso a um bloco com corda. Fantasia é a roupa de festa. Frevo, maracatu, axé e samba são ritmos distintos, de regiões distintas.",
          },
          {
            heading: "Onde o idioma costuma travar",
            body: "Perguntar onde e a que horas um bloco começa, entender qual portão dá acesso ao seu setor, combinar ponto de encontro com o motorista em rua fechada, pedir comida e bebida em barraca de rua, confirmar preço antes de pagar e comunicar um problema em meio à multidão.",
          },
        ],
        helpSituations: [
          { icon: "🏨", text: "Recepção do hotel: horário de saída do bloco, guarda-volumes e retorno de madrugada." },
          { icon: "🚕", text: "Motorista e transfer: combinar ponto de encontro quando a rua do hotel está fechada." },
          { icon: "🍽", text: "Barraca de rua, bar e restaurante: pedir, entender o que é o prato e conferir o preço." },
          { icon: "🎟", text: "Bilheteria e acesso: descobrir qual entrada corresponde ao setor do seu ingresso." },
          { icon: "🗺", text: "Orientação: encontrar o trajeto do bloco, banheiro público ou posto de apoio." },
          { icon: "🚑", text: "Pedir ajuda: avisar que alguém passou mal ou que você se separou do grupo." },
        ],
        phrases: [
          { en: "What time does the bloco start?", pt: "Que horas o bloco começa?", es: "¿A qué hora empieza el bloco?" },
          { en: "Which gate is my sector?", pt: "Qual portão é do meu setor?", es: "¿Cuál es la puerta de mi sector?" },
          { en: "Is this street closed for the parade?", pt: "Esta rua está fechada por causa do desfile?", es: "¿Esta calle está cerrada por el desfile?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "Quando acontece o Carnaval no Brasil?",
            a: "O Carnaval é uma festa móvel, geralmente entre fevereiro e março. As datas exatas de cada edição e da programação oficial devem ser confirmadas nos canais oficiais de cada cidade.",
          },
          {
            q: "Preciso falar português para aproveitar o Carnaval?",
            a: "Não, mas ajuda muito ser entendido em situações práticas. Com o QR Code do TouristTalk, você fala no seu idioma e o atendente ouve em português, sem trocar de celular.",
          },
          {
            q: "Meu estabelecimento atende turista no Carnaval. Como me preparo?",
            a: "Coloque um QR Code do TouristTalk no balcão, na entrada ou no crachá da equipe. Cada visitante atendido abre uma conversa própria, no idioma dele, sem instalar nada.",
          },
        ],
        officialNote: NOTE["pt-br"],
      },
      en: {
        path: "events/carnival",
        breadcrumb: "Carnival",
        name: "Carnival in Brazil",
        h1: "Carnival in Brazil: a culture and communication guide for international visitors",
        metaTitle: "Carnival in Brazil: a guide for international visitors — TouristTalk",
        metaDescription:
          "Rio, São Paulo, Salvador, Recife and Olinda: samba schools, street blocos, trios elétricos and frevo — plus how to communicate once you are there.",
        summary:
          "Coming to Brazil for Carnival? It is several festivals at once — samba-school parades, street blocos, trios elétricos and frevo — and each one has its own rules, which is exactly where language gets in the way.",
        sections: [
          {
            heading: "What Brazilian Carnival actually is",
            body: "Far more than a date on the calendar, Carnival is Brazil's largest popular celebration, with African, Indigenous and European roots. It falls between February and March depending on the movable calendar and takes over entire cities for several days.",
          },
          {
            heading: "Where it happens and how each city celebrates",
            body: "In Rio de Janeiro and São Paulo, samba-school parades run inside the sambódromo, with numbered sectors, boxes and fixed times. In Salvador, trios elétricos — truck-mounted stages with live bands — pull huge crowds to axé music. In Recife and Olinda, frevo and maracatu fill the hillside streets alongside giant puppets and morning blocos. Belo Horizonte and many other cities now run large street carnivals of their own.",
          },
          {
            heading: "Words you will hear",
            body: "A bloco is an open street parade. A trio elétrico is the truck-stage with a live band. The sambódromo is the purpose-built parade avenue with grandstands. A camarote is a paid hospitality area. An abadá is the shirt that grants access to a roped-off bloco. Fantasia means costume. Frevo, maracatu, axé and samba are distinct rhythms from distinct regions.",
          },
          {
            heading: "Where the language barrier shows up",
            body: "Asking where and when a bloco starts, working out which gate matches your sector, agreeing a pick-up point with a driver when the street is closed, ordering food and drink from a street stall, confirming a price before paying, and reporting a problem in the middle of a crowd.",
          },
        ],
        helpSituations: [
          { icon: "🏨", text: "Hotel reception: bloco times, luggage storage and getting back late at night." },
          { icon: "🚕", text: "Drivers and transfers: agreeing a pick-up point when your street is closed." },
          { icon: "🍽", text: "Street stalls, bars and restaurants: ordering, understanding the dish, checking the price." },
          { icon: "🎟", text: "Ticket gates: finding which entrance matches the sector on your ticket." },
          { icon: "🗺", text: "Directions: following the bloco route, finding toilets or a support post." },
          { icon: "🚑", text: "Asking for help: reporting that someone feels unwell or that you lost your group." },
        ],
        phrases: [
          { en: "What time does the bloco start?", pt: "Que horas o bloco começa?", es: "¿A qué hora empieza el bloco?" },
          { en: "Which gate is my sector?", pt: "Qual portão é do meu setor?", es: "¿Cuál es la puerta de mi sector?" },
          { en: "Is this street closed for the parade?", pt: "Esta rua está fechada por causa do desfile?", es: "¿Esta calle está cerrada por el desfile?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "When is Carnival in Brazil?",
            a: "Carnival is a movable feast, usually falling between February and March. Confirm the exact dates and official programme for each edition on the official channels of the city you are visiting.",
          },
          {
            q: "Do I need to speak Portuguese to enjoy Carnival?",
            a: "No, but being understood in practical moments makes a real difference. With a TouristTalk QR code you speak your own language and the other person hears Portuguese — no swapping phones.",
          },
          {
            q: "Is Carnival only in Rio de Janeiro?",
            a: "No. Salvador, Recife, Olinda, São Paulo, Belo Horizonte and many smaller cities hold major celebrations, each with its own music and street culture.",
          },
        ],
        officialNote: NOTE.en,
      },
      es: {
        path: "eventos/carnaval",
        breadcrumb: "Carnaval",
        name: "Carnaval de Brasil",
        h1: "Carnaval de Brasil: guía cultural y de comunicación para visitantes extranjeros",
        metaTitle: "Carnaval de Brasil: guía para extranjeros — TouristTalk",
        metaDescription:
          "Río, São Paulo, Salvador, Recife y Olinda: escuelas de samba, blocos, trios elétricos y frevo, y cómo comunicarte durante la fiesta.",
        summary:
          "El Carnaval brasileño son varias fiestas a la vez: desfiles en el sambódromo, blocos de calle, trios elétricos y frevo. Cada formato tiene sus reglas, y ahí es donde el idioma suele trabar.",
        sections: [
          {
            heading: "Qué es el Carnaval brasileño",
            body: "Más que una fecha, es la mayor celebración popular del país, con raíces africanas, indígenas y europeas. Ocurre entre febrero y marzo según el calendario móvil y toma ciudades enteras durante varios días.",
          },
          {
            heading: "Dónde ocurre y cómo celebra cada ciudad",
            body: "En Río de Janeiro y São Paulo los desfiles de las escuelas de samba se realizan en el sambódromo, con sectores, palcos y horarios definidos. En Salvador, los trios elétricos —camiones-escenario con banda en vivo— arrastran multitudes al ritmo del axé. En Recife y Olinda dominan el frevo y el maracatu, con muñecos gigantes y blocos que salen por la mañana. Belo Horizonte y muchas otras ciudades tienen hoy un carnaval callejero propio.",
          },
          {
            heading: "Vocabulario que vas a escuchar",
            body: "Bloco es un desfile callejero abierto. Trio elétrico es el camión-escenario con banda en vivo. Sambódromo es la avenida de desfiles con gradas. Camarote es el espacio pago con estructura. Abadá es la camiseta que da acceso a un bloco con cuerda. Fantasia significa disfraz. Frevo, maracatu, axé y samba son ritmos distintos de regiones distintas.",
          },
          {
            heading: "Dónde aparece la barrera del idioma",
            body: "Preguntar dónde y a qué hora sale un bloco, identificar qué puerta corresponde a tu sector, acordar un punto de encuentro con el conductor cuando la calle está cerrada, pedir comida y bebida en un puesto, confirmar el precio antes de pagar y avisar de un problema en medio de la multitud.",
          },
        ],
        helpSituations: [
          { icon: "🏨", text: "Recepción del hotel: horarios del bloco, guarda de equipaje y regreso de madrugada." },
          { icon: "🚕", text: "Conductor y traslado: acordar el punto de encuentro con la calle cerrada." },
          { icon: "🍽", text: "Puesto callejero, bar y restaurante: pedir, entender el plato y confirmar el precio." },
          { icon: "🎟", text: "Boletería y acceso: saber qué entrada corresponde al sector de tu entrada." },
          { icon: "🗺", text: "Orientación: seguir el recorrido del bloco, baños o puesto de apoyo." },
          { icon: "🚑", text: "Pedir ayuda: avisar que alguien se siente mal o que te separaste del grupo." },
        ],
        phrases: [
          { en: "What time does the bloco start?", pt: "Que horas o bloco começa?", es: "¿A qué hora empieza el bloco?" },
          { en: "Which gate is my sector?", pt: "Qual portão é do meu setor?", es: "¿Cuál es la puerta de mi sector?" },
          { en: "Is this street closed for the parade?", pt: "Esta rua está fechada por causa do desfile?", es: "¿Esta calle está cerrada por el desfile?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "¿Cuándo es el Carnaval en Brasil?",
            a: "Es una fiesta móvil, normalmente entre febrero y marzo. Confirma las fechas exactas y la programación oficial de cada edición en los canales oficiales de la ciudad que visitarás.",
          },
          {
            q: "¿Necesito hablar portugués para disfrutar el Carnaval?",
            a: "No, pero hacerte entender en los momentos prácticos cambia todo. Con el código QR de TouristTalk hablas en tu idioma y la otra persona escucha en portugués, sin intercambiar celulares.",
          },
          {
            q: "¿El Carnaval es solo en Río de Janeiro?",
            a: "No. Salvador, Recife, Olinda, São Paulo, Belo Horizonte y muchas ciudades menores tienen celebraciones enormes, cada una con su música y su cultura callejera.",
          },
        ],
        officialNote: NOTE.es,
      },
    },
  },

  /* ------------------------------------------------------------ PARINTINS */
  {
    id: "evento-parintins",
    kind: "event",
    parentId: "eventos-brasil",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "Amazonas",
      city: "Parintins",
    },
    sameAs: ["https://pt.wikipedia.org/wiki/Festival_de_Parintins"],
    touristType: ["Turista internacional", "Turista cultural", "Turista de natureza"],
    availableLanguage: LANGUAGES,
    updated: "2026-09-27",
    content: {
      "pt-br": {
        path: "eventos/festival-de-parintins",
        breadcrumb: "Festival de Parintins",
        name: "Festival de Parintins",
        h1: "Festival de Parintins: guia cultural e de comunicação para visitantes estrangeiros",
        metaTitle: "Festival de Parintins: guia para o visitante estrangeiro — TouristTalk",
        metaDescription:
          "Boi-bumbá, Garantido e Caprichoso na Ilha de Tupinambarana, Amazonas: cultura amazônica, logística fluvial e comunicação com o visitante estrangeiro.",
        summary:
          "Em Parintins, no Amazonas, a cidade inteira se divide entre dois bois — Garantido e Caprichoso — em uma disputa que mistura música, dança, elementos indígenas e narrativa amazônica.",
        sections: [
          {
            heading: "O que é o Festival de Parintins",
            body: "É uma competição anual entre duas agremiações de boi-bumbá, Garantido (vermelho) e Caprichoso (azul), que apresentam espetáculos com alegorias monumentais, dança, música e narrativas da cultura amazônica e indígena. Tradicionalmente acontece no último fim de semana de junho.",
          },
          {
            heading: "Onde acontece",
            body: "Na cidade de Parintins, na Ilha de Tupinambarana, no estado do Amazonas, às margens do rio Amazonas. O acesso é feito principalmente por barco ou avião a partir de Manaus, o que torna transporte e hospedagem parte essencial do planejamento.",
          },
          {
            heading: "O que esperar",
            body: "Uma cidade tomada por duas torcidas, com bares, comércio e até fachadas pintadas de vermelho ou azul. A apresentação ocorre em arena própria, com público organizado por torcida. Fora da arena, a cultura amazônica aparece na gastronomia, no artesanato e na vida ribeirinha.",
          },
          {
            heading: "Onde o idioma costuma travar",
            body: "Comprar passagem de barco, entender horário de embarque, confirmar hospedagem em casa de família ou flutuante, pedir comida regional desconhecida, contratar passeio com condutor local e combinar horário de retorno.",
          },
        ],
        helpSituations: [
          { icon: "🛥", text: "Embarque e transporte fluvial: horários, bagagem e ponto de saída do barco." },
          { icon: "🏨", text: "Hospedagem: confirmar reserva em pousada, casa de família ou embarcação." },
          { icon: "🍽", text: "Gastronomia amazônica: entender tucupi, jambu, tambaqui e pirarucu antes de pedir." },
          { icon: "🎟", text: "Arena e acesso: descobrir setor, horário e regras da apresentação." },
          { icon: "🗺", text: "Orientação na ilha: distâncias, mototáxi e pontos de apoio." },
          { icon: "🛍", text: "Artesanato local: perguntar material, origem da peça e preço." },
        ],
        phrases: [
          { en: "What time does the boat leave?", pt: "Que horas o barco sai?", es: "¿A qué hora sale el barco?" },
          { en: "What is in this dish?", pt: "O que tem neste prato?", es: "¿Qué lleva este plato?" },
          { en: "Where do I board?", pt: "Onde eu embarco?", es: "¿Dónde embarco?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "Quando acontece o Festival de Parintins?",
            a: "Tradicionalmente no último fim de semana de junho. A data e a programação de cada edição devem ser confirmadas nos canais oficiais do festival.",
          },
          {
            q: "Como se chega a Parintins?",
            a: "Parintins fica na Ilha de Tupinambarana, no Amazonas. O acesso é feito por via fluvial ou aérea, geralmente a partir de Manaus.",
          },
          {
            q: "Sou receptivo local. Como atendo turista estrangeiro?",
            a: "Com um QR Code do TouristTalk no seu ponto de atendimento, o visitante escaneia, fala no idioma dele e você responde em português. Nenhum aparelho troca de mão.",
          },
        ],
        officialNote: NOTE["pt-br"],
      },
      en: {
        path: "events/parintins-festival",
        breadcrumb: "Parintins Festival",
        name: "Parintins Festival",
        h1: "Parintins Festival: a culture and communication guide for international visitors",
        metaTitle: "Parintins Festival: a guide for international visitors — TouristTalk",
        metaDescription:
          "Boi-bumbá, Garantido and Caprichoso on Tupinambarana Island, Amazonas: Amazon culture, river logistics and how to communicate while you are there.",
        summary:
          "In Parintins, deep in the Brazilian Amazon, an entire town splits between two bulls — Garantido and Caprichoso — in a contest of music, dance, Indigenous elements and Amazon storytelling.",
        sections: [
          {
            heading: "What the Parintins Festival is",
            body: "An annual contest between two boi-bumbá associations, Garantido (red) and Caprichoso (blue), staging vast allegorical spectacles built on dance, music and narratives drawn from Amazonian and Indigenous culture. It traditionally takes place on the last weekend of June.",
          },
          {
            heading: "Where it happens",
            body: "In the town of Parintins, on Tupinambarana Island in the state of Amazonas, on the banks of the Amazon River. Access is mainly by boat or plane from Manaus, which makes transport and accommodation a core part of planning.",
          },
          {
            heading: "What to expect",
            body: "A town claimed by two rival crowds, with bars, shops and even house fronts painted red or blue. The performance takes place in a dedicated arena where the audience is organised by allegiance. Outside the arena, Amazon culture shows up in the food, the crafts and river life.",
          },
          {
            heading: "Where the language barrier shows up",
            body: "Buying a boat ticket, understanding boarding times, confirming a stay in a guesthouse or floating lodge, ordering unfamiliar regional food, arranging a tour with a local operator and agreeing a time to head back.",
          },
        ],
        helpSituations: [
          { icon: "🛥", text: "Boarding and river transport: times, luggage and the right departure point." },
          { icon: "🏨", text: "Accommodation: confirming a booking in a guesthouse, family home or boat." },
          { icon: "🍽", text: "Amazon food: understanding tucupi, jambu, tambaqui and pirarucu before ordering." },
          { icon: "🎟", text: "Arena access: sector, timing and rules of the performance." },
          { icon: "🗺", text: "Getting around the island: distances, moto-taxis and support points." },
          { icon: "🛍", text: "Local crafts: asking about materials, origin and price." },
        ],
        phrases: [
          { en: "What time does the boat leave?", pt: "Que horas o barco sai?", es: "¿A qué hora sale el barco?" },
          { en: "What is in this dish?", pt: "O que tem neste prato?", es: "¿Qué lleva este plato?" },
          { en: "Where do I board?", pt: "Onde eu embarco?", es: "¿Dónde embarco?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "When does the Parintins Festival take place?",
            a: "Traditionally on the last weekend of June. Confirm the exact dates and programme of each edition on the festival's official channels.",
          },
          {
            q: "How do you get to Parintins?",
            a: "Parintins sits on Tupinambarana Island in Amazonas state. You reach it by river or by air, usually from Manaus.",
          },
          {
            q: "Is English widely spoken there?",
            a: "Not widely. That is exactly why a QR-code conversation helps: you speak English, the local host hears Portuguese, and the answer comes back in English.",
          },
        ],
        officialNote: NOTE.en,
      },
      es: {
        path: "eventos/festival-de-parintins",
        breadcrumb: "Festival de Parintins",
        name: "Festival de Parintins",
        h1: "Festival de Parintins: guía cultural y de comunicación para visitantes extranjeros",
        metaTitle: "Festival de Parintins: guía para extranjeros — TouristTalk",
        metaDescription:
          "Boi-bumbá, Garantido y Caprichoso en la Isla de Tupinambarana, Amazonas: cultura amazónica, logística fluvial y comunicación durante el viaje.",
        summary:
          "En Parintins, en plena Amazonia brasileña, toda la ciudad se divide entre dos bueyes —Garantido y Caprichoso— en una disputa de música, danza, elementos indígenas y narrativa amazónica.",
        sections: [
          {
            heading: "Qué es el Festival de Parintins",
            body: "Una competencia anual entre dos agrupaciones de boi-bumbá, Garantido (rojo) y Caprichoso (azul), que presentan espectáculos con alegorías monumentales, danza, música y relatos de la cultura amazónica e indígena. Tradicionalmente se realiza el último fin de semana de junio.",
          },
          {
            heading: "Dónde ocurre",
            body: "En la ciudad de Parintins, en la Isla de Tupinambarana, estado de Amazonas, a orillas del río Amazonas. El acceso es principalmente por barco o avión desde Manaos, por lo que transporte y alojamiento son parte esencial de la planificación.",
          },
          {
            heading: "Qué esperar",
            body: "Una ciudad tomada por dos hinchadas, con bares, comercios y hasta fachadas pintadas de rojo o azul. La presentación ocurre en una arena propia, con el público organizado por bando. Fuera de la arena, la cultura amazónica aparece en la gastronomía, la artesanía y la vida ribereña.",
          },
          {
            heading: "Dónde aparece la barrera del idioma",
            body: "Comprar pasaje de barco, entender el horario de embarque, confirmar alojamiento en posada o embarcación, pedir comida regional desconocida, contratar un paseo con operador local y acordar el horario de regreso.",
          },
        ],
        helpSituations: [
          { icon: "🛥", text: "Embarque y transporte fluvial: horarios, equipaje y punto de salida." },
          { icon: "🏨", text: "Alojamiento: confirmar la reserva en posada, casa de familia o embarcación." },
          { icon: "🍽", text: "Gastronomía amazónica: entender tucupi, jambu, tambaqui y pirarucu antes de pedir." },
          { icon: "🎟", text: "Acceso a la arena: sector, horario y reglas de la presentación." },
          { icon: "🗺", text: "Moverse en la isla: distancias, mototaxis y puntos de apoyo." },
          { icon: "🛍", text: "Artesanía local: preguntar material, origen de la pieza y precio." },
        ],
        phrases: [
          { en: "What time does the boat leave?", pt: "Que horas o barco sai?", es: "¿A qué hora sale el barco?" },
          { en: "What is in this dish?", pt: "O que tem neste prato?", es: "¿Qué lleva este plato?" },
          { en: "Where do I board?", pt: "Onde eu embarco?", es: "¿Dónde embarco?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "¿Cuándo se realiza el Festival de Parintins?",
            a: "Tradicionalmente el último fin de semana de junio. Confirma fechas y programación de cada edición en los canales oficiales del festival.",
          },
          {
            q: "¿Cómo se llega a Parintins?",
            a: "Parintins está en la Isla de Tupinambarana, en Amazonas. Se llega por vía fluvial o aérea, generalmente desde Manaos.",
          },
          {
            q: "¿Se habla español allí?",
            a: "Poco. Por eso ayuda una conversación por código QR: hablas en español, el anfitrión escucha en portugués y la respuesta vuelve en español.",
          },
        ],
        officialNote: NOTE.es,
      },
    },
  },

  /* --------------------------------------------------------- LOLLAPALOOZA */
  {
    id: "evento-lollapalooza",
    kind: "event",
    parentId: "eventos-brasil",
    audience: "both",
    geo: {
      countryCode: "BR",
      countryName: "Brasil",
      region: "São Paulo",
      city: "São Paulo",
    },
    sameAs: ["https://pt.wikipedia.org/wiki/Lollapalooza_Brasil"],
    touristType: ["Turista internacional", "Turista de eventos", "Turista urbano"],
    availableLanguage: LANGUAGES,
    updated: "2026-09-27",
    content: {
      "pt-br": {
        path: "eventos/lollapalooza-brasil",
        breadcrumb: "Lollapalooza Brasil",
        name: "Lollapalooza Brasil",
        h1: "Lollapalooza Brasil: guia de cidade e comunicação para visitantes estrangeiros",
        metaTitle: "Lollapalooza Brasil: guia para o visitante estrangeiro — TouristTalk",
        metaDescription:
          "Festival multigênero no Autódromo de Interlagos, em São Paulo: deslocamento, alimentação, hospedagem e comunicação com o visitante estrangeiro.",
        summary:
          "O Lollapalooza Brasil é realizado no Autódromo de Interlagos, na zona sul de São Paulo. O desafio do visitante estrangeiro raramente é o palco: é chegar, comer, voltar e se virar na cidade.",
        sections: [
          {
            heading: "O que é o Lollapalooza Brasil",
            body: "Edição brasileira de um festival internacional multigênero, que reúne música de vários estilos, arte e gastronomia ao longo de alguns dias, normalmente no primeiro semestre do ano.",
          },
          {
            heading: "Onde acontece",
            body: "No Autódromo de Interlagos, em São Paulo. A região recebe um volume enorme de público em poucas horas, com esquema especial de transporte, acessos definidos e grande circulação de aplicativos de transporte.",
          },
          {
            heading: "O que esperar na cidade",
            body: "São Paulo é uma metrópole de várias regiões e o deslocamento entre hotel e autódromo pode levar bastante tempo. Metrô, trem e transporte por aplicativo são as opções mais usadas, e a volta após o último show costuma ser o momento mais crítico do dia.",
          },
          {
            heading: "Onde o idioma costuma travar",
            body: "Comprar bilhete de transporte, confirmar estação de desembarque, encontrar o motorista no ponto correto, pedir comida nos estandes, comunicar restrição alimentar, perguntar sobre objetos perdidos e combinar o retorno ao hotel de madrugada.",
          },
        ],
        helpSituations: [
          { icon: "🚇", text: "Metrô e trem: comprar bilhete, confirmar estação e sentido correto." },
          { icon: "🚕", text: "Motorista de aplicativo: confirmar ponto de encontro em área de grande movimento." },
          { icon: "🍽", text: "Estandes de comida: pedir, perguntar ingredientes e conferir a forma de pagamento." },
          { icon: "🏨", text: "Hotel: guardar bagagem, horário de retorno e pedido de táxi." },
          { icon: "ℹ️", text: "Informação no local: encontrar portão, ponto de apoio ou achados e perdidos." },
          { icon: "🛍", text: "Comércio da cidade: compras, trocas e dúvidas de preço." },
        ],
        phrases: [
          { en: "Which station should I get off at?", pt: "Em qual estação eu desço?", es: "¿En qué estación me bajo?" },
          { en: "Where is the pick-up point?", pt: "Onde fica o ponto de encontro?", es: "¿Dónde está el punto de encuentro?" },
          { en: "Does this contain meat?", pt: "Isto tem carne?", es: "¿Esto lleva carne?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "Quando acontece o Lollapalooza Brasil?",
            a: "Normalmente no primeiro semestre do ano, no Autódromo de Interlagos. Datas, line-up e ingressos de cada edição devem ser confirmados nos canais oficiais do festival.",
          },
          {
            q: "Como o TouristTalk ajuda em um festival?",
            a: "Ele ajuda você a conversar com outra pessoa — motorista, hotel, vendedor, ponto de informação — no seu idioma. Não é um serviço oficial do festival.",
          },
          {
            q: "Tenho um negócio perto de Interlagos. Vale usar?",
            a: "Sim. Durante o festival, bares, hotéis e lojas da região recebem público estrangeiro concentrado em poucos dias. Um QR Code no balcão já resolve o atendimento em vários idiomas.",
          },
        ],
        officialNote: NOTE["pt-br"],
      },
      en: {
        path: "events/lollapalooza-brazil",
        breadcrumb: "Lollapalooza Brazil",
        name: "Lollapalooza Brazil",
        h1: "Lollapalooza Brazil: a city and communication guide for international visitors",
        metaTitle: "Lollapalooza Brazil: a guide for international visitors — TouristTalk",
        metaDescription:
          "Multi-genre festival at the Interlagos circuit in São Paulo: getting there, eating, getting back and communicating across the language barrier.",
        summary:
          "Lollapalooza Brazil takes place at the Interlagos racing circuit in southern São Paulo. For an international visitor the hard part is rarely the stage — it is arriving, eating, getting back and handling the city.",
        sections: [
          {
            heading: "What Lollapalooza Brazil is",
            body: "The Brazilian edition of an international multi-genre festival, combining music across many styles with art and food over several days, usually in the first half of the year.",
          },
          {
            heading: "Where it happens",
            body: "At the Autódromo de Interlagos in São Paulo. The area absorbs an enormous crowd within a few hours, with special transport arrangements, defined access gates and heavy ride-hailing traffic.",
          },
          {
            heading: "What to expect in the city",
            body: "São Paulo is a sprawling metropolis and the trip between your hotel and the circuit can take a long time. Metro, train and ride-hailing are the usual options, and the journey back after the final set is normally the most difficult moment of the day.",
          },
          {
            heading: "Where the language barrier shows up",
            body: "Buying a transport ticket, confirming the right station, meeting your driver at the correct point, ordering at food stands, explaining a dietary restriction, asking about lost property and arranging the late-night trip back to the hotel.",
          },
        ],
        helpSituations: [
          { icon: "🚇", text: "Metro and train: buying a ticket, confirming the station and the direction." },
          { icon: "🚕", text: "Ride-hailing: confirming the pick-up point in a heavily crowded area." },
          { icon: "🍽", text: "Food stands: ordering, asking about ingredients and checking payment methods." },
          { icon: "🏨", text: "Hotel: luggage storage, late return and arranging a taxi." },
          { icon: "ℹ️", text: "On-site information: finding your gate, a support point or lost property." },
          { icon: "🛍", text: "Shops in the city: purchases, exchanges and price questions." },
        ],
        phrases: [
          { en: "Which station should I get off at?", pt: "Em qual estação eu desço?", es: "¿En qué estación me bajo?" },
          { en: "Where is the pick-up point?", pt: "Onde fica o ponto de encontro?", es: "¿Dónde está el punto de encuentro?" },
          { en: "Does this contain meat?", pt: "Isto tem carne?", es: "¿Esto lleva carne?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "When is Lollapalooza Brazil held?",
            a: "Usually in the first half of the year, at the Interlagos circuit. Confirm dates, line-up and tickets for each edition on the festival's official channels.",
          },
          {
            q: "How does TouristTalk help at a festival?",
            a: "It helps you talk to another person — a driver, a hotel, a vendor, an information desk — in your own language. It is not an official festival service.",
          },
          {
            q: "Is São Paulo easy to get around without Portuguese?",
            a: "Signage helps, but conversations do not. Most practical moments — tickets, directions, food, late-night rides — still happen in Portuguese.",
          },
        ],
        officialNote: NOTE.en,
      },
      es: {
        path: "eventos/lollapalooza-brasil",
        breadcrumb: "Lollapalooza Brasil",
        name: "Lollapalooza Brasil",
        h1: "Lollapalooza Brasil: guía de ciudad y comunicación para visitantes extranjeros",
        metaTitle: "Lollapalooza Brasil: guía para extranjeros — TouristTalk",
        metaDescription:
          "Festival multigénero en el Autódromo de Interlagos, São Paulo: cómo llegar, comer, volver y comunicarte pese a la barrera del idioma.",
        summary:
          "El Lollapalooza Brasil se realiza en el Autódromo de Interlagos, en el sur de São Paulo. Para el visitante extranjero lo difícil casi nunca es el escenario: es llegar, comer, volver y moverse por la ciudad.",
        sections: [
          {
            heading: "Qué es el Lollapalooza Brasil",
            body: "La edición brasileña de un festival internacional multigénero que reúne música de varios estilos, arte y gastronomía durante algunos días, normalmente en el primer semestre del año.",
          },
          {
            heading: "Dónde ocurre",
            body: "En el Autódromo de Interlagos, São Paulo. La zona recibe un volumen enorme de público en pocas horas, con esquema especial de transporte, accesos definidos y mucha circulación de aplicaciones de viaje.",
          },
          {
            heading: "Qué esperar en la ciudad",
            body: "São Paulo es una metrópoli inmensa y el trayecto entre el hotel y el autódromo puede llevar bastante tiempo. Metro, tren y aplicaciones de transporte son lo más usado, y la vuelta tras el último show suele ser el momento más complicado del día.",
          },
          {
            heading: "Dónde aparece la barrera del idioma",
            body: "Comprar el boleto de transporte, confirmar la estación correcta, encontrar al conductor en el punto indicado, pedir en los puestos de comida, explicar una restricción alimentaria, preguntar por objetos perdidos y organizar el regreso de madrugada.",
          },
        ],
        helpSituations: [
          { icon: "🚇", text: "Metro y tren: comprar boleto, confirmar estación y sentido." },
          { icon: "🚕", text: "Aplicación de transporte: confirmar el punto de encuentro con mucha gente alrededor." },
          { icon: "🍽", text: "Puestos de comida: pedir, preguntar ingredientes y confirmar el pago." },
          { icon: "🏨", text: "Hotel: guardar equipaje, regreso tardío y pedir taxi." },
          { icon: "ℹ️", text: "Información en el lugar: encontrar la puerta, un puesto de apoyo u objetos perdidos." },
          { icon: "🛍", text: "Comercio de la ciudad: compras, cambios y dudas de precio." },
        ],
        phrases: [
          { en: "Which station should I get off at?", pt: "Em qual estação eu desço?", es: "¿En qué estación me bajo?" },
          { en: "Where is the pick-up point?", pt: "Onde fica o ponto de encontro?", es: "¿Dónde está el punto de encuentro?" },
          { en: "Does this contain meat?", pt: "Isto tem carne?", es: "¿Esto lleva carne?" },
          ...COMMON_PHRASES,
        ],
        faq: [
          {
            q: "¿Cuándo se realiza el Lollapalooza Brasil?",
            a: "Normalmente en el primer semestre del año, en el Autódromo de Interlagos. Confirma fechas, line-up y entradas de cada edición en los canales oficiales del festival.",
          },
          {
            q: "¿Cómo ayuda TouristTalk en un festival?",
            a: "Te ayuda a conversar con otra persona —conductor, hotel, vendedor, punto de información— en tu idioma. No es un servicio oficial del festival.",
          },
          {
            q: "¿Se puede andar por São Paulo sin portugués?",
            a: "La señalización ayuda, pero las conversaciones no. Los momentos prácticos —boletos, indicaciones, comida, viajes nocturnos— siguen ocurriendo en portugués.",
          },
        ],
        officialNote: NOTE.es,
      },
    },
  },
];
