import type { Niche } from "@/lib/niches";

type Bilingual = { pt: string; en: string };
type SegmentContext = {
  intro: Bilingual;
  comparison: { alternative: Bilingual; difference: Bilingual }[];
  placements: Bilingual[];
};

export const AIRBNB_NICHE: Niche = {
  slug: "airbnb", route: "/airbnb", icon: "🏡", title: "Airbnb e aluguel de temporada",
  cardTitle: "Seu hóspede no imóvel. Você atende de casa.",
  cardBody: "QR Code no imóvel para dúvidas sobre entrada, Wi-Fi e equipamentos, com atendimento humano à distância.",
  cardCta: "Conheça o atendimento para temporada",
  h1: "Atendimento multilíngue por QR Code para Airbnb e temporada",
  metaTitle: "Atendimento remoto para Airbnb e temporada — TouristTalk",
  metaDescription: "Converse com hóspedes no imóvel pelo próprio celular, mesmo estando em casa. QR Code, 27 idiomas e minutos pré-pagos; gratuito para o visitante.",
  intent: "Como ajudar um hóspede estrangeiro sem estar no imóvel?",
  pain: { heading: "Dúvidas durante a estadia", body: "O hóspede precisa entender a fechadura, conectar o Wi-Fi ou localizar o controle do ar-condicionado. O anfitrião pode estar em outro lugar e não falar o idioma dele." },
  solution: { heading: "Um canal direto para o anfitrião", body: "O QR Code identifica o ponto de atendimento. O anfitrião abre a Central de Atendimento, fica disponível e aceita o chamado no próprio celular.", keywords: ["atendimento remoto para temporada", "QR Code no imóvel", "comunicação multilíngue com hóspedes"] },
  value: { heading: "O atendimento continua humano", body: "Você explica as regras reais do seu imóvel. O TouristTalk traduz a conversa; não substitui sua presença online nem responde sozinho sobre a hospedagem." },
  cta: "Criar minha conta grátis",
  faq: [
    { q: "Posso atender de casa?", a: "Sim, com internet nas duas pontas, a Central de Atendimento aberta e seu status disponível. Você precisa aceitar o chamado." },
    { q: "O hóspede precisa baixar aplicativo ou se cadastrar?", a: "Não. Ele escaneia o QR Code, escolhe o idioma e usa o navegador do próprio celular." },
    { q: "Quem paga pela conversa?", a: "O anfitrião compra minutos pré-pagos. O atendimento pelo QR Code é gratuito para o hóspede, sem mensalidade para o estabelecimento." },
    { q: "Posso separar os chamados de vários imóveis?", a: "Você pode cadastrar pontos de atendimento com seus próprios QR Codes. Chamados são direcionados à equipe disponível; quando ocupada, há uma fila." },
    { q: "O TouristTalk é integrado ao Airbnb?", a: "Não. É um canal independente de atendimento. Não sincroniza reservas nem substitui as mensagens ou regras do Airbnb." },
  ],
  serviceType: "Atendimento multilíngue por QR Code para aluguel de temporada",
  audience: "Anfitriões e gestores de imóveis de temporada",
  en: {
    title: "Airbnb & vacation rentals", h1: "Multilingual QR-code guest service for Airbnb and vacation rentals",
    metaDescription: "Talk to guests at your rental using your own phone, even from home. QR codes, 27 languages and prepaid minutes; free for the guest.",
    intent: "How can you help an international guest without being at the property?",
    pain: { heading: "Questions during the stay", body: "Guests need help with the door lock, Wi-Fi or air-conditioning controls. The host may be elsewhere and may not speak their language." },
    solution: { heading: "A direct channel to the host", body: "The QR code identifies the service point. The host opens the service desk, goes available and accepts the request on their own phone.", keywords: ["remote vacation rental support", "in-property QR code", "multilingual guest communication"] },
    value: { heading: "Service stays human", body: "You explain your property's actual rules. TouristTalk translates the conversation; it does not replace your online availability or answer property questions on its own." },
    cta: "Create my free account",
    faq: [
      { q: "Can I answer from home?", a: "Yes, with internet on both phones, your service desk open and your status available. You must accept the request." },
      { q: "Do guests need an app or an account?", a: "No. They scan the QR code, choose their language and use their own phone browser." },
      { q: "Who pays for the conversation?", a: "The host buys prepaid minutes. QR-code guest service is free for the guest, with no monthly subscription for the business." },
      { q: "Can I identify requests from multiple properties?", a: "You can create service points with their own QR codes. Requests go to available staff; when staff are busy, guests enter a queue." },
      { q: "Is TouristTalk integrated with Airbnb?", a: "No. It is an independent guest-service channel. It does not sync reservations or replace Airbnb messages or policies." },
    ],
  },
};

export const SEGMENT_CONTEXT: Record<string, SegmentContext> = {
  airbnb: {
    intro: { pt: "O TouristTalk conecta o hóspede no imóvel ao anfitrião, mesmo quando ele está em casa. O visitante escaneia um QR Code e escolhe o idioma; cada pessoa usa o próprio celular. Com internet, anfitrião disponível e chamado aceito, a conversa por voz é traduzida em tempo real, sem aplicativo para o hóspede.", en: "TouristTalk connects a guest at a vacation rental with the host, even when the host is at home. Guests scan a QR code and choose their language; everyone uses their own phone. With internet, an available host and an accepted request, voice conversations are translated in real time without a guest app." },
    comparison: [
      { alternative: { pt: "Mensagens de texto", en: "Text messages" }, difference: { pt: "São úteis para informações por escrito. O TouristTalk acrescenta conversa por voz traduzida com o anfitrião disponível, sem exigir a troca de números pessoais.", en: "Useful for written information. TouristTalk adds translated voice conversations with an available host, without requiring an exchange of personal phone numbers." } },
      { alternative: { pt: "Manual de boas-vindas", en: "Welcome guide" }, difference: { pt: "Explica instruções fixas. O QR Code abre um canal humano para as dúvidas que continuam depois da leitura.", en: "Explains fixed instructions. The QR code opens a human service channel for questions that remain after reading." } },
    ],
    placements: [
      { pt: "Na entrada: dúvidas sobre a fechadura e o acesso ao imóvel.", en: "At the entrance: questions about the lock and property access." },
      { pt: "Perto do roteador: ajuda para localizar a rede e a senha informadas pelo anfitrião.", en: "Near the router: help finding the network and password provided by the host." },
      { pt: "No manual de boas-vindas: regras da casa, equipamentos e saída.", en: "In the welcome guide: house rules, equipment and check-out." },
    ],
  },
  hoteis: {
    intro: { pt: "O TouristTalk é um sistema de atendimento multilíngue por QR Code para hotéis. No quarto ou na recepção, o hóspede escolhe seu idioma e fala no próprio celular. Uma equipe online aceita os chamados e responde no dela, mesmo à distância. Vários pontos compartilham uma fila; cada conversa depende de um atendente disponível.", en: "TouristTalk provides multilingual guest communication through an in-room QR code or a front desk QR code. Guests choose their language and speak on their own phone. Available staff accept requests and answer on theirs, even remotely. As a hotel interpreter and front desk translator, it supports human service, not unattended automated replies." },
    comparison: [
      { alternative: { pt: "Ramal tradicional", en: "Traditional room telephone" }, difference: { pt: "Conecta o quarto à recepção, mas o idioma depende de quem atende. O TouristTalk acrescenta tradução de voz pelo navegador dos celulares.", en: "Connects the room to reception, but language support depends on staff. TouristTalk adds voice translation through phone browsers." } },
      { alternative: { pt: "Chat interno da equipe", en: "Internal staff chat" }, difference: { pt: "Organiza mensagens entre funcionários. O TouristTalk conecta o hóspede à equipe por QR Code, com identificação do ponto e fila de chamados.", en: "Organizes staff messages. TouristTalk connects guests to staff via QR code, with service-point identification and a request queue." } },
    ],
    placements: [
      { pt: "No quarto: toalhas, manutenção e dúvidas sobre a estadia.", en: "In the room: towels, maintenance and questions about the stay." },
      { pt: "Na recepção: check-in, regras e orientações com um atendente disponível.", en: "At reception: check-in, rules and directions with an available staff member." },
      { pt: "No concierge: transporte e passeios informados pela equipe.", en: "At the concierge desk: transport and tours explained by staff." },
    ],
  },
  restaurantes: {
    intro: { pt: "O TouristTalk conecta o cliente estrangeiro à equipe do restaurante por QR Code na mesa ou no balcão. Cada pessoa fala no próprio celular, sem compartilhar aparelho perto dos pratos. O cliente escolhe o idioma e um atendente disponível aceita o chamado para explicar o cardápio, ingredientes e pedidos por voz traduzida em tempo real.", en: "TouristTalk connects international diners with restaurant staff through a QR code on the table or counter. Each person speaks on their own phone, without sharing a device near food. Diners choose their language and available staff accept the request to explain menus, ingredients and orders through real-time translated voice conversations." },
    comparison: [
      { alternative: { pt: "Celular compartilhado", en: "Shared phone" }, difference: { pt: "Revezar um aparelho exige entregá-lo a outra pessoa. No TouristTalk, cliente e funcionário permanecem com seus próprios celulares.", en: "Taking turns on one device means handing it over. With TouristTalk, guests and staff keep their own phones." } },
      { alternative: { pt: "Cardápio traduzido", en: "Translated menu" }, difference: { pt: "Mostra descrições fixas. A conversa permite perguntar sobre ingredientes e alterações; alergias e informações críticas precisam ser confirmadas pela equipe.", en: "Shows fixed descriptions. Conversations allow questions about ingredients and changes; staff must confirm allergies and other critical information." } },
    ],
    placements: [
      { pt: "Na mesa: dúvidas de cardápio e pedidos.", en: "On the table: menu questions and orders." },
      { pt: "No balcão ou quiosque: atendimento sem passar o celular de mão em mão.", en: "At the counter or kiosk: service without passing a phone back and forth." },
      { pt: "No display: explicações sobre a conta e formas de pagamento reais do local.", en: "On a display: explanations of the bill and the venue's actual payment methods." },
    ],
  },
};