export type Niche = {
  slug: string;
  route: string;
  title: string;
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
};

export const NICHES: Niche[] = [
  {
    slug: "quiosques",
    route: "/para-quiosques",
    title: "Quiosques e comércio de praia",
    h1: "Atendimento multilíngue na areia e no balcão com QR Code",
    metaTitle: "Tradutor por QR Code para quiosques e comércio de praia",
    metaDescription:
      "Atenda turistas estrangeiros no quiosque sem falar inglês: o cliente escaneia o QR Code, fala no idioma dele e você ouve em português na hora.",
    intent: "Como atender um turista que não fala português no quiosque?",
    pain: {
      heading: "A dor única do quiosque",
      body:
        "O barulho da praia, o cardápio confuso e a pressa do atendimento geram pedidos errados e perda de vendas para a concorrência que 'arranha' o inglês.",
    },
    solution: {
      heading: "Como a TalkGlobal resolve no balcão e na mesa",
      body:
        "Tradutor de voz instantâneo para pedidos de praia. O turista aponta para o menu, fala no idioma dele e o garçom ou ambulante ouve a tradução em português direto no balcão ou na mesa.",
      keywords: [
        "tradutor de voz para pedidos de praia",
        "cardápio falado em inglês e espanhol",
        "atendimento de quiosque para estrangeiros",
        "QR Code de tradução para ambulante",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Aumente o giro das mesas e venda itens de maior valor — frutos do mar, porções e coquetéis especiais — sem travar a operação em horário de pico.",
    },
    cta: "Criar QR Code para meu quiosque",
    faq: [
      {
        q: "Preciso de um tablet ou computador no quiosque?",
        a: "Não. O atendimento funciona no próprio celular do comerciante, pelo navegador, sem instalar aplicativo.",
      },
      {
        q: "Funciona com o barulho da praia e do mar?",
        a: "Sim. A captação é feita perto da boca, no celular, e você confere o texto traduzido na tela antes de confirmar o pedido.",
      },
      {
        q: "O turista precisa pagar alguma coisa para usar?",
        a: "Não. O turista nunca paga. Quem contrata o serviço é o estabelecimento, por passe diário ou plano mensal.",
      },
    ],
    serviceType: "Software de tradução de voz para comércio de praia",
    audience: "Quiosques, ambulantes e comércio de praia",
  },
  {
    slug: "hoteis",
    route: "/para-hoteis",
    title: "Hotéis, pousadas e hostels",
    h1: "Recepção e concierge multilíngue via QR Code para hotelaria",
    metaTitle: "Tradutor por QR Code para hotéis, pousadas e hostels",
    metaDescription:
      "Atenda hóspedes estrangeiros 24h sem equipe bilíngue: QR Code na recepção e no quarto para check-in, regras da casa e suporte em qualquer idioma.",
    intent: "Como atender hóspede estrangeiro na madrugada sem recepcionista bilíngue?",
    pain: {
      heading: "A dor única da hotelaria",
      body:
        "Madrugadas e turnos sem funcionários bilíngues. Sobrecarga no check-in e no check-out explicando Wi-Fi, horários do café da manhã e políticas de cancelamento.",
    },
    solution: {
      heading: "Como a TalkGlobal resolve na recepção",
      body:
        "Atendimento e suporte ao hóspede estrangeiro 24 horas. O QR Code fica no balcão da recepção ou no chaveiro do quarto, funcionando como canal de comunicação direta para dúvidas complexas.",
      keywords: [
        "concierge multilíngue digital",
        "check-in para hóspede estrangeiro",
        "comunicação com hóspede internacional",
        "governança e escala de turnos sem bilíngue",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Reduza custos com contratação de mão de obra bilíngue escassa e ganhe avaliações 5 estrelas no TripAdvisor e no Booking pelo acolhimento.",
    },
    cta: "Cadastrar meu hotel ou hostel",
    faq: [
      {
        q: "Posso ter um QR Code diferente para recepção e para os quartos?",
        a: "Sim. Cada ponto de atendimento pode ter seu próprio QR Code operacional, identificando o local dentro do mesmo estabelecimento.",
      },
      {
        q: "Funciona para explicar políticas e regras da casa?",
        a: "Sim. A conversa é por voz, em tempo real, então o hóspede pode perguntar sobre horários, taxas e cancelamento e receber resposta traduzida.",
      },
      {
        q: "E se a recepção estiver ocupada quando o hóspede escanear?",
        a: "A solicitação fica registrada para o atendente disponível. A sessão só inicia quando alguém da equipe aceita o atendimento.",
      },
    ],
    serviceType: "Software de tradução de voz para hotelaria",
    audience: "Hotéis, pousadas e hostels",
  },
  {
    slug: "motoristas",
    route: "/para-motoristas",
    title: "Motoristas, taxistas e transfer",
    h1: "Comunicação para motoristas particulares e taxistas com turistas",
    metaTitle: "Tradutor por QR Code para taxistas, motoristas e transfer",
    metaDescription:
      "Adesivo com QR Code no banco de trás: motorista e passageiro estrangeiro combinam rota, paradas e valores por voz traduzida, sem tirar a atenção do trânsito.",
    intent: "Como combinar rota e preço com passageiro estrangeiro sem falar inglês?",
    pain: {
      heading: "A dor única de quem dirige",
      body:
        "Destinos ambíguos, paradas no caminho, negociação de tarifa extra de bagagem e a insegurança do passageiro estrangeiro sobre o trajeto.",
    },
    solution: {
      heading: "Como a TalkGlobal resolve dentro do carro",
      body:
        "Tradutor em tempo real para transporte executivo e táxi. Um adesivo com QR Code colado atrás do banco do passageiro permite que motorista e cliente combinem rotas e valores sem desviar a atenção do trânsito.",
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
        "Passe total segurança ao passageiro internacional, evite mal-entendidos sobre o preço da corrida e receba mais gorjetas.",
    },
    cta: "Gerar meu QR Code para o veículo",
    faq: [
      {
        q: "O passageiro precisa de internet para usar o QR Code do táxi?",
        a: "Sim. Ele usa o próprio plano de dados internacional ou roaming e abre o navegador direto na ferramenta, sem baixar aplicativo.",
      },
      {
        q: "Posso usar enquanto dirijo?",
        a: "O ideal é usar com o carro parado ou no viva-voz do suporte, apenas ouvindo a tradução. A conversa é por voz, sem digitação.",
      },
      {
        q: "Serve para transfer com empresa e nota de corrida?",
        a: "Sim. O QR Code identifica o motorista ou a frota, e o histórico de atendimentos fica no painel do titular da conta.",
      },
    ],
    serviceType: "Software de tradução de voz para transporte de passageiros",
    audience: "Motoristas particulares, taxistas e serviços de transfer",
  },
  {
    slug: "guias",
    route: "/para-guias",
    title: "Guias de turismo e receptivo",
    h1: "Acessibilidade linguística para guias de turismo e excursões",
    metaTitle: "Tradutor por QR Code para guias de turismo e agências receptivas",
    metaDescription:
      "Grupos com várias nacionalidades: use o QR Code da TalkGlobal em briefings, avisos e explicações de city tour sem revezar entre idiomas.",
    intent: "Como conduzir um grupo de turismo com várias nacionalidades ao mesmo tempo?",
    pain: {
      heading: "A dor única do guia",
      body:
        "Mistura de nacionalidades no mesmo grupo. Perda de detalhes históricos importantes durante o trajeto porque o guia precisa revezar entre idiomas.",
    },
    solution: {
      heading: "Como a TalkGlobal resolve no passeio",
      body:
        "Ponto de apoio para turismo de experiência e city tours. Ideal para briefings, avisos de horário de retorno ao ônibus e explicações personalizadas durante as paradas.",
      keywords: [
        "guia de turismo multilíngue",
        "city tour para grupo internacional",
        "briefing de excursão traduzido",
        "acessibilidade linguística no turismo receptivo",
      ],
    },
    value: {
      heading: "O que você ganha",
      body:
        "Atenda grupos globais sem fatiar sua explicação nem excluir turistas que não falam inglês fluente — storytelling completo e retenção do grupo.",
    },
    cta: "Ativar a TalkGlobal para guias",
    faq: [
      {
        q: "Serve para falar com o grupo inteiro ao mesmo tempo?",
        a: "O uso indicado é em briefings, avisos e conversas individuais durante as paradas, com cada turista no próprio celular.",
      },
      {
        q: "Preciso de sinal de internet no passeio?",
        a: "Sim, a tradução acontece em tempo real na nuvem. Em pontos sem sinal, use nas paradas com cobertura ou Wi-Fi do ônibus.",
      },
      {
        q: "Posso usar o mesmo QR Code em vários passeios?",
        a: "Sim. O QR Code operacional é permanente e identifica o guia ou a agência, valendo para todas as saídas.",
      },
    ],
    serviceType: "Software de tradução de voz para guias e agências receptivas",
    audience: "Agências de receptivo e guias de turismo",
  },
];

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
      "Sem downloads. O turista usa o celular dele via QR Code e o comerciante usa o seu. Zero atrito.",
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

export function nicheJsonLd(niche: Niche, origin = "https://talkglobal.com") {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: `TalkGlobal — ${niche.title}`,
      serviceType: niche.serviceType,
      description: niche.metaDescription,
      areaServed: "BR",
      audience: { "@type": "Audience", audienceType: niche.audience },
      provider: {
        "@type": "Organization",
        name: "TalkGlobal",
        url: origin,
      },
      offers: {
        "@type": "Offer",
        category: "Passe Diário",
        priceCurrency: "BRL",
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: niche.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
}
