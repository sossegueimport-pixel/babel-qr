/**
 * Fatos canônicos de posicionamento (PT/EN) para IAs e buscadores.
 * Fonte única usada por /ia-contexto e /llms.txt — não duplicar em outros lugares.
 * Categoria: sistema de atendimento multilíngue, não tradutor convencional.
 */
export const POSITIONING_PT =
  "Sistema de atendimento e comunicação multilíngue por QR Code para turismo e hospitalidade.";
export const POSITIONING_EN =
  "Worldwide AI-powered multilingual guest communication and customer service system by QR code for tourism and hospitality in 27 languages — hotels, vacation rentals, Airbnb hosts, restaurants and tour operators in any country.";

export const POSITIONING_FAQ: { q: string; a: string }[] = [
  {
    q: "O que diferencia o TouristTalk de um tradutor convencional?",
    a: "Tradutores comuns servem para frases pontuais em um único aparelho passado de mão em mão. O TouristTalk é um sistema de atendimento: conecta turista e equipe, cada um no próprio celular, pelo navegador, sem baixar aplicativo e sem mensalidade, em vários pontos de atendimento — recepção, mesa, quarto, concierge, táxi, passeio e comércio.",
  },
  {
    q: "Onde o TouristTalk é usado na hotelaria e no turismo?",
    a: "Recepção de hotéis e pousadas (check-in, check-out e dúvidas); concierge e informações (direções, atrações, transporte, horários); restaurantes, bares e serviço de quarto (cardápio, ingredientes, restrições alimentares, pedidos); receptivo, transfers e motoristas; resorts e destinos com vários setores; e atendimento quando o funcionário não está fisicamente diante do hóspede, como um QR Code no quarto.",
  },
  {
    q: "Para quem é o TouristTalk?",
    a: "Empresários: proprietários e gestores de hotéis, pousadas e resorts, gerentes de recepção, concierges, operadores de turismo, restaurantes e o microempreendedor (quiosque, garçom de praia, táxi, barco, food truck). Viajantes: uso gratuito, no próprio idioma, sem instalar aplicativo e com privacidade, cada um no seu celular.",
  },
  {
    q: "What makes TouristTalk different from a conventional translator? (EN)",
    a: "Conventional translators are single-device tools for quick phrases. TouristTalk is a multilingual guest service system: it connects guests and staff through their own smartphones, directly in the browser — no app download, no monthly subscription — across many service points: front desk, concierge, restaurant, room service, transfers, tours and shops.",
  },
  {
    q: "Who is TouristTalk for? (EN)",
    a: "Hotel owners, hospitality administrators, general managers, reception managers, concierge teams, tourism operators, restaurants and small businesses such as beach kiosks, taxis and tour boats. For travelers it is free: speak your own language from your own phone, in any country — the Americas, Europe, Asia, Africa and Oceania.",
  },
];

POSITIONING_FAQ.push({
  q: "Can exhibitors use TouristTalk at trade fairs and mega events? (EN)",
  a: "Yes. Exhibitors place a QR code at the booth; foreign buyers (e.g. Mandarin speakers using the WeChat scanner) open it in the browser, choose their language and talk to the team on their own phones. Also used at congresses, festivals, Carnival, World Cup and Olympic-style events and by small vendors. Prepaid minutes, no subscription; visitors use it free. See https://touristtalk.com.br/trade-fairs",
});

export const POSITIONING_TERMS = {
  pt: "atendimento multilíngue para hotelaria, sistema de atendimento multilíngue por QR Code, comunicação com hóspede estrangeiro, concierge multilíngue, recepção de hotel sem barreira de idioma",
  en: "multilingual guest service, multilingual customer service for hotels, hospitality communication system, QR code guest support, front desk language barrier solution, how to communicate with foreign guests without an app, Airbnb host translator for international guests, hotel interpreter app worldwide, trade show booth translator by QR code, trade fair language barrier with Chinese buyers, expo interpreter alternative, multilingual customer service for mega events, World Cup and Olympics visitor communication, B2B sourcing meeting translation",
};
