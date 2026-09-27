/**
 * Conteúdo editorial da página-hub "como me comunicar em viagem".
 * Camada pública: não toca autenticação, QR, Conversation, créditos ou pagamentos.
 */
import {
  Anchor,
  Bus,
  BusFront,
  Camera,
  CarTaxiFront,
  Landmark,
  Luggage,
  PartyPopper,
  Plane,
  ShoppingBag,
  Smartphone,
  Sun,
  UtensilsCrossed,
  BedDouble,
  type LucideIcon,
} from "lucide-react";
import type { ContentLocale } from "./types";

/** Rotas internas permitidas nos cartões (todas já existem). */
export type HubRoute =
  | "/hoteis"
  | "/restaurantes"
  | "/lojas"
  | "/quiosques"
  | "/transporte"
  | "/eventos"
  | "/receptivos"
  | "/for-travelers"
  | "/for-business"
  | "/how-it-works"
  | "/pricing"
  | "/demo";

export interface HubSituation {
  id: string;
  icon: LucideIcon;
  to: HubRoute;
  title: string;
  /** Dor de quem viaja. */
  tourist: string;
  /** Dor de quem atende. */
  business: string;
}

export interface HubCrossLink {
  locale: ContentLocale;
  splat: string;
  label: string;
}

export interface HubContent {
  path: string;
  htmlLang: string;
  hreflang: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  summary: string;
  answerHeading: string;
  answerSteps: string[];
  freeNote: string;
  situationsHeading: string;
  situationsIntro: string;
  touristHeading: string;
  touristPains: string[];
  touristCta: string;
  businessHeading: string;
  businessPains: string[];
  businessCta: string;
  segmentsHeading: string;
  placesHeading: string;
  faqHeading: string;
  faq: { q: string; a: string }[];
  situations: HubSituation[];
  crossLinks: HubCrossLink[];
}

const ICONS: Record<string, LucideIcon> = {
  restaurant: UtensilsCrossed,
  hotel: BedDouble,
  hostel: Luggage,
  bus: Bus,
  station: BusFront,
  taxi: CarTaxiFront,
  rideapp: Smartphone,
  transfer: Plane,
  airport: Plane,
  cruise: Anchor,
  attraction: Camera,
  museum: Landmark,
  shop: ShoppingBag,
  beach: Sun,
  event: PartyPopper,
};

const ROUTES: Record<string, HubRoute> = {
  restaurant: "/restaurantes",
  hotel: "/hoteis",
  hostel: "/hoteis",
  bus: "/transporte",
  station: "/transporte",
  taxi: "/transporte",
  rideapp: "/transporte",
  transfer: "/receptivos",
  airport: "/receptivos",
  cruise: "/receptivos",
  attraction: "/receptivos",
  museum: "/receptivos",
  shop: "/lojas",
  beach: "/quiosques",
  event: "/eventos",
};

type RawSituation = { id: string; title: string; tourist: string; business: string };

function build(list: RawSituation[]): HubSituation[] {
  return list.map((s) => ({
    ...s,
    icon: ICONS[s.id] ?? Camera,
    to: ROUTES[s.id] ?? "/how-it-works",
  }));
}

const EN: HubContent = {
  path: "/communicate",
  htmlLang: "en",
  hreflang: "en",
  metaTitle: "How to communicate abroad when you don't speak the language — TouristTalk",
  metaDescription:
    "Travelling and unable to speak the local language? Scan a QR code, speak in your own language and the staff hears it translated instantly. Free for tourists, no app.",
  h1: "How to communicate abroad when you don't speak the local language",
  summary:
    "You do not need to learn the language, download an app or hand your phone to a stranger. Where you see a TouristTalk QR code, you speak in your language and the person serving you hears it in theirs — in real time, on each person's own phone.",
  answerHeading: "What to do, in three steps",
  answerSteps: [
    "Scan the TouristTalk QR code at the counter, the table, the reception desk or inside the vehicle.",
    "Speak normally in your own language — no typing, no app to install.",
    "The staff hears your words translated and answers back; you hear the reply in your language.",
  ],
  freeNote: "Tourists never pay. The business provides the service.",
  situationsHeading: "Every situation where language becomes a wall",
  situationsIntro:
    "The same moment hurts on both sides of the counter. Here is the traveller's pain and the business owner's pain, side by side.",
  touristHeading: "You are the traveller",
  touristPains: [
    "You cannot ask what is in the dish, and you avoid ordering anything you don't recognise.",
    "You are unsure whether the price agreed with the driver is the price you will pay.",
    "You cannot explain an allergy, a medical need or a lost booking.",
    "You miss the practical details: check-out time, boarding gate, meeting point, last bus.",
    "You end up pointing, guessing and leaving with the wrong thing.",
  ],
  touristCta: "Try a live conversation",
  businessHeading: "You serve travellers",
  businessPains: [
    "Nobody on the shift speaks English, and the guest arrives at 2am anyway.",
    "Orders come out wrong, and the loss is yours.",
    "You lose the sale because the visitor could not ask one simple question.",
    "You cannot hire bilingual staff for every counter, vehicle or stand.",
    "Reviews mention the language barrier, not your service.",
  ],
  businessCta: "See plans for businesses",
  segmentsHeading: "By type of business",
  placesHeading: "By destination and situation",
  faqHeading: "Frequently asked questions",
  faq: [
    {
      q: "Do I need to install an app to use TouristTalk as a tourist?",
      a: "No. You scan the QR code and the conversation opens in your phone's browser.",
    },
    {
      q: "Does the tourist pay anything?",
      a: "No. TouristTalk is free for travellers. The hotel, restaurant, shop or driver pays for the service.",
    },
    {
      q: "Which languages are supported?",
      a: "Real-time voice translation covers the main travel languages, including English, Portuguese and Spanish, with each person speaking their own.",
    },
    {
      q: "Do we have to share one phone?",
      a: "No. Each person uses their own phone, which is safer and far more comfortable than passing a device back and forth.",
    },
    {
      q: "Does it work without internet?",
      a: "A connection is needed for real-time translation. Use the venue's Wi-Fi or your mobile data.",
    },
  ],
  situations: build([
    {
      id: "restaurant",
      title: "Restaurants and bars",
      tourist: "You cannot ask about ingredients, allergies or how a dish is cooked.",
      business: "The waiter loses minutes on gestures during the busiest hour.",
    },
    {
      id: "hotel",
      title: "Hotels",
      tourist: "Check-in, house rules and late arrivals turn into guesswork.",
      business: "Night shifts have no bilingual receptionist on duty.",
    },
    {
      id: "hostel",
      title: "Hostels and guesthouses",
      tourist: "Shared rooms, lockers and curfews are hard to confirm.",
      business: "A small team handles guests from a dozen countries at once.",
    },
    {
      id: "bus",
      title: "City buses",
      tourist: "You don't know where to get off or how to pay the fare.",
      business: "The driver cannot explain the route while driving.",
    },
    {
      id: "station",
      title: "Bus terminals",
      tourist: "Platforms, connections and ticket changes are impossible to sort out.",
      business: "The counter queue stalls on one traveller who cannot be understood.",
    },
    {
      id: "taxi",
      title: "Taxis",
      tourist: "You cannot confirm the destination, stops or the final fare.",
      business: "Misunderstandings about the price end in complaints.",
    },
    {
      id: "rideapp",
      title: "Ride apps",
      tourist: "The pick-up point and luggage space need a real conversation.",
      business: "The driver cancels rather than risk a trip he cannot explain.",
    },
    {
      id: "transfer",
      title: "Airport transfers",
      tourist: "You cannot find your driver or confirm the flight and the timing.",
      business: "One missed pick-up costs the whole booking.",
    },
    {
      id: "airport",
      title: "Airports",
      tourist: "Gates, delays, baggage and customs questions arrive fast and in a foreign language.",
      business: "Ground staff cannot cover every language at every desk.",
    },
    {
      id: "cruise",
      title: "Cruise stops",
      tourist: "You have a few hours ashore and no time for misunderstandings.",
      business: "Hundreds of passengers land at once, all speaking differently.",
    },
    {
      id: "attraction",
      title: "Tourist attractions",
      tourist: "Tickets, rules, schedules and safety instructions get lost in translation.",
      business: "Guides repeat the same explanation in broken English all day.",
    },
    {
      id: "museum",
      title: "Museums and cultural sites",
      tourist: "You want context, not just a photo.",
      business: "Staff cannot answer questions beyond the printed sign.",
    },
    {
      id: "shop",
      title: "Shops and retail",
      tourist: "Size, material, warranty and returns stay unanswered, so you leave.",
      business: "A visit that could be a sale ends in silence.",
    },
    {
      id: "beach",
      title: "Beach kiosks",
      tourist: "You order by pointing and get something you did not want.",
      business: "Noise and rush turn every foreign order into a risk.",
    },
    {
      id: "event",
      title: "Events and fairs",
      tourist: "Badges, schedules and stand information are only in the local language.",
      business: "Temporary staff cannot be bilingual at every point.",
    },
  ]),
  crossLinks: [
    { locale: "en", splat: "countries/brazil", label: "Travelling in Brazil" },
    { locale: "en", splat: "countries/brazil/rio-de-janeiro", label: "Rio de Janeiro" },
    { locale: "en", splat: "countries/brazil/foz-do-iguacu", label: "Foz do Iguaçu" },
    {
      locale: "en",
      splat: "situations/restaurant-with-foreign-customers",
      label: "At a restaurant",
    },
    { locale: "en", splat: "situations/hotel-with-foreign-guests", label: "At a hotel" },
    { locale: "en", splat: "situations/airport-tourist-assistance", label: "At an airport" },
    {
      locale: "en",
      splat: "situations/land-borders-customs-immigration",
      label: "At a land border",
    },
    { locale: "en", splat: "situations/ports-ferries-cruise-terminals", label: "At a port or ferry" },
    { locale: "en", splat: "situations/tourist-police-public-assistance", label: "Tourist police" },
  ],
};

const PT: HubContent = {
  path: "/comunicar",
  htmlLang: "pt-BR",
  hreflang: "pt-BR",
  metaTitle: "Como se comunicar em viagem sem falar o idioma local — TouristTalk",
  metaDescription:
    "Viajando e sem falar o idioma? Escaneie um QR Code, fale no seu idioma e o atendente ouve traduzido na hora. Grátis para o turista, sem aplicativo.",
  h1: "Como se comunicar em viagem quando você não fala o idioma local",
  summary:
    "Você não precisa aprender o idioma, baixar aplicativo nem entregar o celular a um desconhecido. Onde existe um QR Code TouristTalk, você fala no seu idioma e quem atende ouve no dele — em tempo real, cada um no próprio celular.",
  answerHeading: "O que fazer, em três passos",
  answerSteps: [
    "Escaneie o QR Code TouristTalk no balcão, na mesa, na recepção ou dentro do veículo.",
    "Fale normalmente no seu idioma — sem digitar e sem instalar nada.",
    "O atendente ouve sua fala traduzida e responde; você ouve a resposta no seu idioma.",
  ],
  freeNote: "O turista nunca paga. Quem contrata é o estabelecimento.",
  situationsHeading: "Todas as situações em que o idioma vira barreira",
  situationsIntro:
    "O mesmo momento dói dos dois lados do balcão. Aqui está a dor de quem viaja e a de quem atende, lado a lado.",
  touristHeading: "Você está viajando",
  touristPains: [
    "Não consegue perguntar o que tem no prato e evita pedir o que não reconhece.",
    "Fica na dúvida se o valor combinado com o motorista é o que vai pagar.",
    "Não consegue explicar uma alergia, uma necessidade médica ou uma reserva perdida.",
    "Perde os detalhes práticos: horário de saída, portão de embarque, ponto de encontro, último ônibus.",
    "Acaba apontando, adivinhando e saindo com a coisa errada.",
  ],
  touristCta: "Testar uma conversa agora",
  businessHeading: "Você atende turistas",
  businessPains: [
    "Ninguém do turno fala inglês, e o hóspede chega às duas da manhã mesmo assim.",
    "Pedidos saem errados e o prejuízo é seu.",
    "Você perde a venda porque o visitante não conseguiu fazer uma pergunta simples.",
    "Não dá para contratar equipe bilíngue para cada balcão, veículo ou estande.",
    "As avaliações falam da barreira de idioma, não do seu serviço.",
  ],
  businessCta: "Ver planos para estabelecimentos",
  segmentsHeading: "Por tipo de operação",
  placesHeading: "Por destino e situação",
  faqHeading: "Perguntas frequentes",
  faq: [
    {
      q: "Preciso instalar um aplicativo para usar como turista?",
      a: "Não. Você escaneia o QR Code e a conversa abre no navegador do próprio celular.",
    },
    {
      q: "O turista paga alguma coisa?",
      a: "Não. O TouristTalk é gratuito para quem viaja. Quem paga é o hotel, restaurante, loja ou motorista.",
    },
    {
      q: "Quais idiomas funcionam?",
      a: "A tradução de voz em tempo real cobre os principais idiomas de viagem, incluindo português, inglês e espanhol, cada pessoa falando o seu.",
    },
    {
      q: "Precisamos compartilhar o mesmo celular?",
      a: "Não. Cada pessoa usa o próprio aparelho, o que é mais seguro e mais confortável do que passar o celular de mão em mão.",
    },
    {
      q: "Funciona sem internet?",
      a: "A tradução em tempo real precisa de conexão. Use o Wi-Fi do local ou os seus dados móveis.",
    },
  ],
  situations: build([
    {
      id: "restaurant",
      title: "Restaurantes e bares",
      tourist: "Você não consegue perguntar sobre ingredientes, alergias ou preparo.",
      business: "O garçom perde minutos com mímica na hora do rush.",
    },
    {
      id: "hotel",
      title: "Hotéis",
      tourist: "Check-in, regras da casa e chegadas tardias viram adivinhação.",
      business: "O turno da madrugada não tem recepcionista bilíngue.",
    },
    {
      id: "hostel",
      title: "Hostels e pousadas",
      tourist: "Quarto compartilhado, armário e horários são difíceis de confirmar.",
      business: "Uma equipe pequena atende hóspedes de dez países ao mesmo tempo.",
    },
    {
      id: "bus",
      title: "Ônibus urbano",
      tourist: "Você não sabe onde descer nem como pagar a passagem.",
      business: "O motorista não consegue explicar a rota enquanto dirige.",
    },
    {
      id: "station",
      title: "Rodoviárias",
      tourist: "Plataforma, conexão e troca de passagem ficam impossíveis de resolver.",
      business: "A fila do guichê trava em um passageiro que ninguém entende.",
    },
    {
      id: "taxi",
      title: "Táxis",
      tourist: "Você não confirma destino, paradas nem o valor final.",
      business: "Mal-entendido no preço termina em reclamação.",
    },
    {
      id: "rideapp",
      title: "Apps de corrida",
      tourist: "Ponto de embarque e espaço para bagagem exigem conversa de verdade.",
      business: "O motorista cancela em vez de arriscar uma viagem que não sabe explicar.",
    },
    {
      id: "transfer",
      title: "Transfers de aeroporto",
      tourist: "Você não acha o motorista nem confirma voo e horário.",
      business: "Um embarque perdido custa a reserva inteira.",
    },
    {
      id: "airport",
      title: "Aeroportos",
      tourist: "Portões, atrasos, bagagem e alfândega chegam rápido e em outro idioma.",
      business: "A equipe de solo não cobre todos os idiomas em todos os balcões.",
    },
    {
      id: "cruise",
      title: "Escalas de cruzeiro",
      tourist: "São poucas horas em terra e nenhum tempo para mal-entendidos.",
      business: "Centenas de passageiros desembarcam juntos, cada um falando diferente.",
    },
    {
      id: "attraction",
      title: "Atrações turísticas",
      tourist: "Ingressos, regras, horários e instruções de segurança se perdem na tradução.",
      business: "O guia repete a mesma explicação em inglês improvisado o dia todo.",
    },
    {
      id: "museum",
      title: "Museus e centros culturais",
      tourist: "Você quer contexto, não só uma foto.",
      business: "A equipe não consegue responder além da placa impressa.",
    },
    {
      id: "shop",
      title: "Lojas e comércio",
      tourist: "Tamanho, material, garantia e troca ficam sem resposta, e você sai.",
      business: "Uma visita que poderia virar venda termina em silêncio.",
    },
    {
      id: "beach",
      title: "Quiosques de praia",
      tourist: "Você pede apontando e recebe algo que não queria.",
      business: "Barulho e pressa transformam cada pedido estrangeiro em risco.",
    },
    {
      id: "event",
      title: "Eventos e feiras",
      tourist: "Credenciamento, programação e informações do estande só no idioma local.",
      business: "A equipe temporária não é bilíngue em todos os pontos.",
    },
  ]),
  crossLinks: [
    { locale: "pt-br", splat: "paises/brasil", label: "Viajar pelo Brasil" },
    { locale: "pt-br", splat: "paises/brasil/rio-de-janeiro", label: "Rio de Janeiro" },
    { locale: "pt-br", splat: "paises/brasil/foz-do-iguacu", label: "Foz do Iguaçu" },
    {
      locale: "pt-br",
      splat: "situacoes/restaurante-com-cliente-estrangeiro",
      label: "No restaurante",
    },
    { locale: "pt-br", splat: "situacoes/hotel-com-hospede-estrangeiro", label: "No hotel" },
    { locale: "pt-br", splat: "situacoes/aeroporto-atendimento-ao-turista", label: "No aeroporto" },
    {
      locale: "pt-br",
      splat: "situacoes/fronteiras-aduanas-imigracao",
      label: "Na fronteira e na aduana",
    },
    {
      locale: "pt-br",
      splat: "situacoes/portos-balsas-cruzeiros",
      label: "No porto, balsa ou cruzeiro",
    },
    {
      locale: "pt-br",
      splat: "situacoes/policia-turistica-atendimento-ao-estrangeiro",
      label: "Polícia turística",
    },
  ],
};

const ES: HubContent = {
  path: "/comunicarse",
  htmlLang: "es",
  hreflang: "es",
  metaTitle: "Cómo comunicarse de viaje sin hablar el idioma local — TouristTalk",
  metaDescription:
    "¿De viaje y sin hablar el idioma? Escanea un código QR, habla en tu idioma y el personal te escucha traducido al instante. Gratis para el turista, sin aplicación.",
  h1: "Cómo comunicarse de viaje cuando no hablas el idioma local",
  summary:
    "No necesitas aprender el idioma, descargar una aplicación ni entregarle el móvil a un desconocido. Donde hay un código QR de TouristTalk, tú hablas en tu idioma y quien te atiende escucha en el suyo, en tiempo real y cada uno en su propio móvil.",
  answerHeading: "Qué hacer, en tres pasos",
  answerSteps: [
    "Escanea el código QR de TouristTalk en el mostrador, la mesa, la recepción o dentro del vehículo.",
    "Habla con naturalidad en tu idioma: sin escribir y sin instalar nada.",
    "El personal escucha tu mensaje traducido y responde; tú escuchas la respuesta en tu idioma.",
  ],
  freeNote: "El turista nunca paga. Quien contrata es el establecimiento.",
  situationsHeading: "Todas las situaciones en las que el idioma se vuelve un muro",
  situationsIntro:
    "El mismo momento duele en los dos lados del mostrador. Aquí está el problema del viajero y el del negocio, uno al lado del otro.",
  touristHeading: "Eres el viajero",
  touristPains: [
    "No puedes preguntar qué lleva el plato y evitas pedir lo que no reconoces.",
    "No sabes si el precio acordado con el conductor es el que vas a pagar.",
    "No logras explicar una alergia, una necesidad médica o una reserva perdida.",
    "Se te escapan los detalles prácticos: hora de salida, puerta de embarque, punto de encuentro, último autobús.",
    "Terminas señalando, adivinando y llevándote lo que no querías.",
  ],
  touristCta: "Probar una conversación",
  businessHeading: "Atiendes a turistas",
  businessPains: [
    "Nadie del turno habla inglés y el huésped llega a las dos de la mañana igual.",
    "Los pedidos salen mal y la pérdida es tuya.",
    "Pierdes la venta porque el visitante no pudo hacer una pregunta simple.",
    "No puedes contratar personal bilingüe para cada mostrador, vehículo o stand.",
    "Las reseñas hablan de la barrera idiomática, no de tu servicio.",
  ],
  businessCta: "Ver planes para negocios",
  segmentsHeading: "Por tipo de negocio",
  placesHeading: "Por destino y situación",
  faqHeading: "Preguntas frecuentes",
  faq: [
    {
      q: "¿Necesito instalar una aplicación como turista?",
      a: "No. Escaneas el código QR y la conversación se abre en el navegador de tu móvil.",
    },
    {
      q: "¿El turista paga algo?",
      a: "No. TouristTalk es gratuito para quien viaja. Paga el hotel, el restaurante, la tienda o el conductor.",
    },
    {
      q: "¿Qué idiomas funcionan?",
      a: "La traducción de voz en tiempo real cubre los principales idiomas de viaje, incluidos español, portugués e inglés, cada persona hablando el suyo.",
    },
    {
      q: "¿Hay que compartir el mismo móvil?",
      a: "No. Cada persona usa su propio dispositivo, más seguro y más cómodo que pasarse el móvil.",
    },
    {
      q: "¿Funciona sin internet?",
      a: "La traducción en tiempo real necesita conexión. Usa el wifi del lugar o tus datos móviles.",
    },
  ],
  situations: build([
    {
      id: "restaurant",
      title: "Restaurantes y bares",
      tourist: "No puedes preguntar por ingredientes, alergias ni preparación.",
      business: "El camarero pierde minutos con gestos en plena hora punta.",
    },
    {
      id: "hotel",
      title: "Hoteles",
      tourist: "El check-in, las normas y las llegadas tardías se vuelven adivinanza.",
      business: "El turno de madrugada no tiene recepción bilingüe.",
    },
    {
      id: "hostel",
      title: "Hostales y pensiones",
      tourist: "Habitación compartida, taquillas y horarios son difíciles de confirmar.",
      business: "Un equipo pequeño atiende a huéspedes de diez países a la vez.",
    },
    {
      id: "bus",
      title: "Autobús urbano",
      tourist: "No sabes dónde bajar ni cómo pagar el billete.",
      business: "El conductor no puede explicar la ruta mientras conduce.",
    },
    {
      id: "station",
      title: "Estaciones de autobús",
      tourist: "Andén, conexión y cambio de billete resultan imposibles de resolver.",
      business: "La cola del mostrador se bloquea con un pasajero al que nadie entiende.",
    },
    {
      id: "taxi",
      title: "Taxis",
      tourist: "No confirmas destino, paradas ni el importe final.",
      business: "Un malentendido con el precio termina en queja.",
    },
    {
      id: "rideapp",
      title: "Apps de transporte",
      tourist: "El punto de recogida y el espacio para maletas requieren hablar de verdad.",
      business: "El conductor cancela antes que arriesgar un viaje que no sabe explicar.",
    },
    {
      id: "transfer",
      title: "Traslados al aeropuerto",
      tourist: "No encuentras al conductor ni confirmas vuelo y horario.",
      business: "Una recogida fallida cuesta la reserva entera.",
    },
    {
      id: "airport",
      title: "Aeropuertos",
      tourist: "Puertas, retrasos, equipaje y aduana llegan rápido y en otro idioma.",
      business: "El personal de tierra no cubre todos los idiomas en todos los mostradores.",
    },
    {
      id: "cruise",
      title: "Escalas de crucero",
      tourist: "Son pocas horas en tierra y ningún margen para malentendidos.",
      business: "Cientos de pasajeros desembarcan juntos, cada uno con su idioma.",
    },
    {
      id: "attraction",
      title: "Atracciones turísticas",
      tourist: "Entradas, normas, horarios e instrucciones de seguridad se pierden.",
      business: "El guía repite la misma explicación en inglés improvisado todo el día.",
    },
    {
      id: "museum",
      title: "Museos y centros culturales",
      tourist: "Quieres contexto, no solo una foto.",
      business: "El personal no puede responder más allá del cartel impreso.",
    },
    {
      id: "shop",
      title: "Tiendas y comercio",
      tourist: "Talla, material, garantía y cambios quedan sin respuesta y te vas.",
      business: "Una visita que podía ser venta termina en silencio.",
    },
    {
      id: "beach",
      title: "Quioscos de playa",
      tourist: "Pides señalando y recibes algo que no querías.",
      business: "Ruido y prisa convierten cada pedido extranjero en un riesgo.",
    },
    {
      id: "event",
      title: "Eventos y ferias",
      tourist: "Acreditación, programa e información del stand solo en el idioma local.",
      business: "El personal temporal no es bilingüe en todos los puntos.",
    },
  ]),
  crossLinks: [
    { locale: "es", splat: "paises/brasil", label: "Viajar por Brasil" },
    { locale: "es", splat: "paises/brasil/rio-de-janeiro", label: "Río de Janeiro" },
    { locale: "es", splat: "paises/brasil/foz-do-iguacu", label: "Foz de Iguazú" },
    {
      locale: "es",
      splat: "situaciones/restaurante-con-cliente-extranjero",
      label: "En el restaurante",
    },
    { locale: "es", splat: "situaciones/hotel-con-huesped-extranjero", label: "En el hotel" },
    { locale: "es", splat: "situaciones/aeropuerto-atencion-al-turista", label: "En el aeropuerto" },
    {
      locale: "es",
      splat: "situaciones/fronteras-terrestres-aduanas-inmigracion",
      label: "En la frontera y la aduana",
    },
    {
      locale: "es",
      splat: "situaciones/puertos-balsas-cruceros",
      label: "En el puerto, balsa o crucero",
    },
    {
      locale: "es",
      splat: "situaciones/policia-turistica-atencion-al-extranjero",
      label: "Policía turística",
    },
  ],
};

export const HUB_CONTENT: Record<ContentLocale, HubContent> = {
  en: EN,
  "pt-br": PT,
  es: ES,
};

export const HUB_PATHS = {
  en: EN.path,
  "pt-br": PT.path,
  es: ES.path,
} as const;
