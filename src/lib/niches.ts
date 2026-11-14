import { AIRBNB_NICHE } from "@/lib/seo/segment-context";
import { SITE_ORIGIN } from "@/lib/content/registry";

export type Niche = {
  slug: string;
  route: string;
  icon: string;
  title: string;
  cardTitle: string;
  cardBody: string;
  cardCta: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intent: string;
  pain: { heading: string; body: string };
  solution: { heading: string; body: string; keywords: string[] };
  value: { heading: string; body: string };
  cta: string;
  faq: { q: string; a: string }[];
  serviceType: string;
  audience: string;
  en?: Partial<Niche>;
};

export const NICHES: Niche[] = [
  AIRBNB_NICHE,
  {
    slug: "hoteis",
    route: "/hoteis",
    icon: "🏨",
    title: "Hotéis e pousadas",
    cardTitle: "Atenda hóspedes do mundo inteiro.",
    cardBody:
      "Um único QR Code pode conectar recepção, concierge, restaurante, reservas e outros setores à sua equipe.",
    cardCta: "Conheça o TouristTalk para hotéis",
    h1: "Recepção e concierge multilíngue via QR Code para hotelaria",
    metaTitle: "Tradutor por QR Code para hotéis, pousadas e hostels — TouristTalk",
    metaDescription:
      "Atenda hóspedes estrangeiros 24h sem equipe bilíngue: QR Code na recepção e no quarto para check-in, regras da casa e suporte em qualquer idioma.",
    intent: "Como atender hóspede estrangeiro na madrugada sem recepcionista bilíngue?",
    pain: {
      heading: "A dor única da hotelaria",
      body:
        "Madrugadas e turnos sem funcionários bilíngues. Sobrecarga no check-in e no check-out explicando Wi-Fi, horários do café da manhã e políticas de cancelamento.",
    },
    solution: {
      heading: "Como o TouristTalk resolve na recepção",
      body:
        "Atendimento e suporte ao hóspede estrangeiro 24 horas. O QR Code fica no balcão da recepção ou no chaveiro do quarto, funcionando como canal de comunicação direta para dúvidas complexas.",
      keywords: [
        "concierge multilíngue digital",
        "check-in para hóspede estrangeiro",
        "comunicação com hóspede internacional",
        "escala de turnos sem equipe bilíngue",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Reduza custos com contratação de mão de obra bilíngue escassa e ganhe avaliações melhores pelo acolhimento ao hóspede internacional.",
    },
    cta: "Criar meu QR Code para o hotel",
    faq: [
      {
        q: "Posso ter um QR Code diferente para recepção e para os quartos?",
        a: "Sim. Cada ponto de atendimento pode ter seu próprio QR Code, identificando o local dentro do mesmo estabelecimento.",
      },
      {
        q: "Funciona para explicar políticas e regras da casa?",
        a: "Sim. A conversa é por voz, em tempo real, então o hóspede pergunta sobre horários, taxas e cancelamento e recebe a resposta traduzida.",
      },
      {
        q: "E se a recepção estiver ocupada quando o hóspede escanear?",
        a: "A solicitação entra na fila e o atendimento começa quando alguém da equipe aceita.",
      },
    ],
    serviceType: "Software de tradução de voz para hotelaria",
    audience: "Hotéis, pousadas e hostels",
  },
  {
    slug: "restaurantes",
    route: "/restaurantes",
    icon: "🍽️",
    title: "Restaurantes",
    cardTitle: "Seu cardápio pode falar todos os idiomas. Sua equipe também.",
    cardBody:
      "Coloque um QR Code nas mesas e permita que seus clientes conversem com sua equipe no idioma deles.",
    cardCta: "TouristTalk para restaurantes",
    h1: "Atendimento multilíngue na mesa do restaurante com QR Code",
    metaTitle: "Tradutor por QR Code para restaurantes e bares — TouristTalk",
    metaDescription:
      "QR Code na mesa: o cliente estrangeiro fala no idioma dele e sua equipe entende em português. Tire dúvidas de cardápio, alergias e adicionais por voz.",
    intent: "Como anotar o pedido de um cliente estrangeiro sem falar inglês?",
    pain: {
      heading: "A dor única do restaurante",
      body:
        "Cardápio traduzido não responde perguntas sobre ingredientes, alergias e alterações no prato — e o garçom perde tempo com mímica em plena hora do rush.",
    },
    solution: {
      heading: "Como o TouristTalk resolve na mesa",
      body:
        "Tradução de voz em tempo real entre cliente e garçom. Cada um usa o próprio celular, sem passar aparelho de mão em mão e sem digitar.",
      keywords: [
        "tradutor para restaurante",
        "cardápio multilíngue por QR Code",
        "atender cliente estrangeiro no bar",
        "pedido traduzido em tempo real",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Menos pedidos errados, mais vendas de sugestões da casa e bebidas, e giro de mesa mais rápido no horário de pico.",
    },
    cta: "Criar meu QR Code para o restaurante",
    faq: [
      {
        q: "Preciso de um QR Code por mesa?",
        a: "Você pode usar um QR Code por ponto de atendimento ou um por mesa, identificando de onde veio o chamado.",
      },
      {
        q: "Dá para explicar alergias e ingredientes?",
        a: "Sim. A conversa é por voz e em tempo real, então dá para detalhar preparo, adicionais e restrições alimentares.",
      },
      {
        q: "O cliente precisa instalar algo?",
        a: "Não. Ele abre o navegador do próprio celular ao escanear o QR Code.",
      },
    ],
    serviceType: "Software de tradução de voz para restaurantes",
    audience: "Restaurantes, bares e lanchonetes",
  },
  {
    slug: "quiosques",
    route: "/quiosques",
    icon: "🏖️",
    title: "Quiosques e comércio de praia",
    cardTitle: "Não perca uma venda por causa do idioma.",
    cardBody: "Coloque seu QR Code no balcão e deixe o visitante falar com você no idioma dele.",
    cardCta: "TouristTalk para quiosques",
    h1: "Atendimento multilíngue na areia e no balcão com QR Code",
    metaTitle: "Tradutor por QR Code para quiosques e comércio de praia — TouristTalk",
    metaDescription:
      "Atenda turistas estrangeiros no quiosque sem falar inglês: o cliente escaneia o QR Code, fala no idioma dele e você ouve em português na hora.",
    intent: "Como atender um turista que não fala português no quiosque?",
    pain: {
      heading: "A dor única do quiosque",
      body:
        "O barulho da praia, o cardápio confuso e a pressa do atendimento geram pedidos errados e perda de vendas para a concorrência que arranha o inglês.",
    },
    solution: {
      heading: "Como o TouristTalk resolve no balcão e na areia",
      body:
        "Tradutor de voz instantâneo para pedidos de praia. O turista fala no idioma dele e o atendente ouve a tradução em português direto no balcão ou na mesa.",
      keywords: [
        "tradutor de voz para pedidos de praia",
        "atendimento de quiosque para estrangeiros",
        "QR Code de tradução para ambulante",
        "vender para turista sem falar inglês",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Aumente o giro das mesas e venda itens de maior valor — porções, frutos do mar e coquetéis — sem travar a operação.",
    },
    cta: "Criar meu QR Code para o quiosque",
    faq: [
      {
        q: "Preciso de tablet ou computador no quiosque?",
        a: "Não. O atendimento funciona no próprio celular, pelo navegador, sem instalar aplicativo.",
      },
      {
        q: "Funciona com o barulho da praia?",
        a: "Sim. A captação é feita perto da boca e você confere o texto traduzido na tela antes de confirmar o pedido.",
      },
      {
        q: "O turista precisa pagar alguma coisa?",
        a: "Não. O visitante nunca paga. Quem contrata é o estabelecimento, por passe diário ou plano mensal.",
      },
    ],
    serviceType: "Software de tradução de voz para comércio de praia",
    audience: "Quiosques, ambulantes e comércio de praia",
  },
  {
    slug: "receptivos",
    route: "/receptivos",
    icon: "🚌",
    title: "Turismo e receptivos",
    cardTitle: "Receba turistas do mundo inteiro.",
    cardBody:
      "Ideal para receptivos, transfers, excursões e empresas de turismo que atendem visitantes internacionais.",
    cardCta: "TouristTalk para turismo",
    h1: "Acessibilidade linguística para receptivos, guias e excursões",
    metaTitle: "Tradutor por QR Code para receptivos, guias e excursões — TouristTalk",
    metaDescription:
      "Grupos com várias nacionalidades: use o QR Code do TouristTalk em briefings, avisos e explicações de city tour sem revezar entre idiomas.",
    intent: "Como conduzir um grupo de turismo com várias nacionalidades ao mesmo tempo?",
    pain: {
      heading: "A dor única do receptivo",
      body:
        "Mistura de nacionalidades no mesmo grupo e perda de detalhes importantes porque o guia precisa revezar entre idiomas.",
    },
    solution: {
      heading: "Como o TouristTalk resolve no passeio",
      body:
        "Ponto de apoio para turismo de experiência e city tours: briefings, avisos de horário de retorno e explicações personalizadas nas paradas.",
      keywords: [
        "guia de turismo multilíngue",
        "city tour para grupo internacional",
        "briefing de excursão traduzido",
        "turismo receptivo multilíngue",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Atenda grupos globais sem fatiar sua explicação nem excluir turistas que não falam inglês fluente.",
    },
    cta: "Criar meu QR Code para o receptivo",
    faq: [
      {
        q: "Serve para falar com o grupo inteiro ao mesmo tempo?",
        a: "O uso indicado é em briefings, avisos e conversas individuais nas paradas, com cada turista no próprio celular.",
      },
      {
        q: "Preciso de internet no passeio?",
        a: "Sim, a tradução acontece em tempo real. Em pontos sem sinal, use nas paradas com cobertura ou Wi-Fi do veículo.",
      },
      {
        q: "Posso usar o mesmo QR Code em vários passeios?",
        a: "Sim. O QR Code é permanente e identifica o guia ou a agência.",
      },
    ],
    serviceType: "Software de tradução de voz para turismo receptivo",
    audience: "Agências de receptivo, guias e excursões",
  },
  {
    slug: "transporte",
    route: "/transporte",
    icon: "🚕",
    title: "Transporte e motoristas",
    cardTitle: "Seu passageiro fala. Você entende.",
    cardBody: "QR Code no veículo e comunicação multilíngue entre passageiro e motorista.",
    cardCta: "TouristTalk para transporte",
    h1: "Comunicação para motoristas particulares, taxistas e transfer",
    metaTitle: "Tradutor por QR Code para taxistas, motoristas e transfer — TouristTalk",
    metaDescription:
      "Adesivo com QR Code no banco de trás: motorista e passageiro estrangeiro combinam rota, paradas e valores por voz traduzida em tempo real.",
    intent: "Como combinar rota e preço com passageiro estrangeiro sem falar inglês?",
    pain: {
      heading: "A dor única de quem dirige",
      body:
        "Destinos ambíguos, paradas no caminho, tarifa extra de bagagem e a insegurança do passageiro estrangeiro sobre o trajeto.",
    },
    solution: {
      heading: "Como o TouristTalk resolve dentro do carro",
      body:
        "Um adesivo com QR Code atrás do banco do passageiro permite combinar rotas e valores por voz, sem digitação.",
      keywords: [
        "tradutor para taxista e turista",
        "transfer aeroporto com passageiro estrangeiro",
        "combinar tarifa com turista",
        "QR Code de tradução no veículo",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Passe segurança ao passageiro internacional, evite mal-entendidos sobre o preço da corrida e receba mais gorjetas.",
    },
    cta: "Criar meu QR Code para o veículo",
    faq: [
      {
        q: "O passageiro precisa de internet para usar o QR Code do táxi?",
        a: "Sim. Ele usa o próprio plano de dados ou roaming e abre o navegador direto na ferramenta, sem baixar aplicativo.",
      },
      {
        q: "Posso usar enquanto dirijo?",
        a: "O ideal é usar com o carro parado ou apenas ouvindo no viva-voz. A conversa é por voz, sem digitação.",
      },
      {
        q: "Serve para frota e transfer com empresa?",
        a: "Sim. O QR Code identifica o motorista ou a frota e o histórico fica no painel do titular da conta.",
      },
    ],
    serviceType: "Software de tradução de voz para transporte de passageiros",
    audience: "Motoristas particulares, taxistas e serviços de transfer",
  },
  {
    slug: "lojas",
    route: "/lojas",
    icon: "🛍️",
    title: "Lojas e comércio",
    cardTitle: "Transforme o idioma em oportunidade de venda.",
    cardBody: "Sua equipe pode atender clientes estrangeiros sem precisar falar todos os idiomas.",
    cardCta: "TouristTalk para lojas",
    h1: "Atendimento multilíngue no varejo com QR Code",
    metaTitle: "Tradutor por QR Code para lojas e comércio — TouristTalk",
    metaDescription:
      "QR Code no balcão da loja: o cliente estrangeiro pergunta sobre tamanho, material, troca e garantia no idioma dele e sua equipe responde em português.",
    intent: "Como vender para turista estrangeiro na loja sem equipe bilíngue?",
    pain: {
      heading: "A dor única do varejo",
      body:
        "O cliente entra, olha, não consegue perguntar sobre tamanho, material ou política de troca — e sai sem comprar.",
    },
    solution: {
      heading: "Como o TouristTalk resolve no balcão",
      body:
        "Conversa por voz traduzida entre vendedor e cliente, com cada um no próprio celular, direto no navegador.",
      keywords: [
        "tradutor para loja e varejo",
        "atender cliente estrangeiro na loja",
        "vendas para turistas internacionais",
        "QR Code de tradução no balcão",
      ],
    },
    value: {
      heading: "O que você ganha",
      body: "Converta mais visitas em vendas e explique trocas, garantias e tamanhos sem ruído.",
    },
    cta: "Criar meu QR Code para a loja",
    faq: [
      {
        q: "Serve para explicar política de troca e garantia?",
        a: "Sim. Qualquer conversa por voz pode ser traduzida em tempo real.",
      },
      {
        q: "Preciso de um QR Code por vendedor?",
        a: "Não. O QR Code identifica a loja e o sistema encontra um atendente disponível da equipe.",
      },
      {
        q: "Funciona em shopping com Wi-Fi público?",
        a: "Sim, desde que haja conexão de internet no celular de cada pessoa.",
      },
    ],
    serviceType: "Software de tradução de voz para varejo",
    audience: "Lojas, comércio e varejo de rua",
  },
  {
    slug: "eventos",
    route: "/eventos",
    icon: "🎫",
    title: "Eventos",
    cardTitle: "Um evento. Vários idiomas. Uma experiência.",
    cardBody:
      "Atendimento multilíngue para eventos, feiras, congressos e experiências internacionais.",
    cardCta: "TouristTalk para eventos",
    h1: "Atendimento multilíngue para eventos, feiras e congressos",
    metaTitle: "Tradutor por QR Code para eventos, feiras e congressos — TouristTalk",
    metaDescription:
      "QR Code no credenciamento, nos estandes e nos pontos de apoio: visitantes internacionais conversam com a equipe do evento no idioma deles.",
    intent: "Como atender visitantes internacionais em uma feira ou congresso?",
    pain: {
      heading: "A dor única dos eventos",
      body:
        "Público internacional concentrado em poucos dias, equipe temporária e nenhuma garantia de que haverá alguém bilíngue em cada ponto.",
    },
    solution: {
      heading: "Como o TouristTalk resolve no evento",
      body:
        "QR Codes por ponto de apoio — credenciamento, estande, informações — conectando o visitante a qualquer atendente disponível da equipe.",
      keywords: [
        "atendimento multilíngue em eventos",
        "tradução para feiras e congressos",
        "credenciamento internacional",
        "QR Code tradutor para estande",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Experiência consistente para o visitante estrangeiro sem contratar intérpretes para cada ponto do evento.",
    },
    cta: "Criar meu QR Code para o evento",
    faq: [
      {
        q: "Posso usar por poucos dias?",
        a: "Sim. O passe diário permite ativar o atendimento apenas nos dias do evento.",
      },
      {
        q: "Consigo separar por estande ou ponto de apoio?",
        a: "Sim. Cada ponto pode ter seu próprio QR Code.",
      },
      {
        q: "A equipe temporária consegue usar?",
        a: "Sim. O atendente entra pelo navegador, fica disponível e aceita os chamados que chegam.",
      },
    ],
    serviceType: "Software de tradução de voz para eventos",
    audience: "Eventos, feiras, congressos e experiências",
  },
];

export function nicheBySlug(slug: string): Niche {
  const niche = NICHES.find((n) => n.slug === slug) ?? NICHES[0];
  if (!niche) throw new Error("Missing niche catalog");
  return niche;
}

/** Bilingual navigation labels; operational flows stay in CORE. */
export const SEGMENT_LINK_LABELS: Record<string, { title: string; summary: string; cta: string }> = {
  airbnb: { title: "Airbnb & vacation rentals", summary: "Your guest at the property. You answer from home.", cta: "Explore vacation rental service" },
  hoteis: { title: "Hotels & inns", summary: "Connect rooms, reception and your available team.", cta: "Explore hotel service" },
  restaurantes: { title: "Restaurants", summary: "Answer menu questions and serve guests at their table.", cta: "Explore restaurant service" },
  quiosques: { title: "Beach kiosks & stalls", summary: "Serve beach visitors using a badge or counter QR code.", cta: "Explore beach service" },
  receptivos: { title: "Guides, boats & tours", summary: "Welcome visitors and explain your tour in their language.", cta: "Explore tour service" },
  transporte: { title: "Taxis, transfers & drivers", summary: "Talk about destinations, stops and passenger questions.", cta: "Explore transport service" },
  lojas: { title: "Shops & street vendors", summary: "Help international customers at your shop or mobile stall.", cta: "Explore retail service" },
  eventos: { title: "Events", summary: "Connect visitors to your available event team.", cta: "Explore event service" },
};

export const COMPARISON: { attempt: string; problem: string; solution: string }[] = [
  {
    attempt: "Contratar equipe bilíngue",
    problem: "Custo alto, alta rotatividade e escassez de profissionais no mercado local.",
    solution:
      "Custa uma fração de um salário e transforma toda a sua equipe atual em multilíngue instantaneamente.",
  },
  {
    attempt: "Usar aplicativos de tradução comuns",
    problem: "Exige baixar app, passar o celular de mão em mão e digitação lenta.",
    solution:
      "Sem downloads. O visitante usa o celular dele via QR Code e o comerciante usa o seu. Zero atrito.",
  },
  {
    attempt: "Cardápio impresso traduzido",
    problem: "Tradução engessada, que não tira dúvidas sobre alergias, ingredientes ou alterações no prato.",
    solution: "Conversa fluida por voz sobre preparo, adicionais e bebidas em tempo real.",
  },
  {
    attempt: "Usar mímica ou gestos",
    problem: "Mal-entendidos no valor final da conta, pedidos errados e frustração no atendimento.",
    solution:
      "Precisão na tradução de valores, ingredientes e instruções específicas do atendimento.",
  },
];

/** Comparativo "equipamento dedicado x smartphone" exibido na Home. */
export const DEVICE_COMPARISON: { feature: string; touristtalk: string; device: string }[] = [
  { feature: "Aparelho usado", touristtalk: "📱 Smartphone que já existe", device: "Equipamento dedicado" },
  { feature: "Compra de dispositivo", touristtalk: "Não necessária", device: "Necessária" },
  { feature: "Carregar equipamento", touristtalk: "Não", device: "Sim" },
  { feature: "Compartilhar aparelho", touristtalk: "Não", device: "Normalmente sim" },
  { feature: "Cada pessoa com seu dispositivo", touristtalk: "Sim", device: "Não" },
  { feature: "QR Code no estabelecimento", touristtalk: "Sim", device: "Não" },
  { feature: "Atendimento direcionado à equipe", touristtalk: "Sim", device: "Não" },
  { feature: "Visitante paga", touristtalk: "Não", device: "Depende" },
  { feature: "Tradução em tempo real", touristtalk: "Sim", device: "Sim" },
];

/**
 * Reposicionamento por categoria: respeita os tradutores convencionais de bolso
 * (ótimos para uso pessoal e pontual) e diferencia o TouristTalk como
 * infraestrutura de atendimento do negócio. Bloco genérico, sem segmento.
 */
export const CATEGORY_POSITIONING = {
  heading: "Apps de tradução são ótimos. O TouristTalk é outra coisa.",
  headingEn: "Translation apps are great. TouristTalk is something else.",
  intro:
    "Tradutores convencionais de bolso resolvem muito bem a dúvida rápida, cara a cara. O TouristTalk é a infraestrutura de atendimento do seu negócio — feita para situações em que um app de bolso não foi pensado.",
  introEn:
    "Conventional pocket translators handle the quick, face-to-face question very well. TouristTalk is your business's service infrastructure — built for situations a pocket app was never designed for.",
  pillars: [
    {
      icon: "📍",
      title: "À distância, de qualquer lugar",
      titleEn: "From a distance, anywhere",
      body: "O hóspede escaneia o QR Code do quarto, da mesa ou do estande e fala com a recepção — sem descer, sem esperar, sem ninguém por perto.",
      bodyEn: "The guest scans the QR Code in the room, at the table or at the booth and talks to the front desk — no walking down, no waiting, no one nearby needed.",
    },
    {
      icon: "🤝",
      title: "Privacidade e higiene",
      titleEn: "Privacy and hygiene",
      body: "Cada pessoa fala no próprio celular. Nada de passar o aparelho de mão em mão com um desconhecido.",
      bodyEn: "Each person speaks on their own phone. No passing a device back and forth with a stranger.",
    },
    {
      icon: "🏨",
      title: "Infraestrutura de atendimento",
      titleEn: "Service infrastructure",
      body: "Fila organizada, equipe com disponibilidade e vários pontos de atendimento. É um canal do seu negócio, não um app pessoal.",
      bodyEn: "An organized queue, team availability and multiple service points. It's a channel of your business, not a personal app.",
    },
  ],
  closing:
    "Para uma pergunta rápida na rua, um app de bolso resolve. Para atender bem um cliente — no quarto, na mesa ou numa emergência às 3h da manhã — existe o TouristTalk.",
  closingEn:
    "For a quick question on the street, a pocket app does the job. To serve a customer well — in the room, at the table or in a 3 a.m. emergency — there's TouristTalk.",
};

export function nicheJsonLd(niche: Niche, origin = SITE_ORIGIN) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: `TouristTalk — ${niche.title}`,
        serviceType: niche.serviceType,
        description: niche.metaDescription,
        areaServed: "BR",
        audience: { "@type": "Audience", audienceType: niche.audience },
        provider: {
          "@type": "Organization",
          name: "TouristTalk",
          url: origin,
        },
        offers: {
          "@type": "Offer",
          category: "Recarga de minutos",
          priceCurrency: "BRL",
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: niche.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}
