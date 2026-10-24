import type { ContentEntity, ContentLocale, LocalizedContent, UsefulPhrase } from "./types";

/**
 * Hub editorial "Tradução em situações do cotidiano" (PT/EN/ES).
 * Camada pública apenas: descreve os dois modos existentes (Intérprete de bolso
 * em um celular e atendimento por QR Code). Nenhuma regra de conversa, crédito
 * ou pagamento aqui. Não citar latência, preços ou parceiros não confirmados.
 */

const LANGUAGES = ["pt-BR", "en", "es", "fr", "de", "it", "ja", "zh", "ko", "ar", "ru", "hi", "th"];
const UPDATED = "2026-10-24";

type Loc = Omit<LocalizedContent, "sections" | "faq"> & {
  sections: [string, string][];
  faq: [string, string][];
};

const MODES: Record<ContentLocale, [string, string][]> = {
  "pt-br": [
    [
      "Intérprete de bolso: um celular, duas pessoas",
      "Abra o intérprete, escolha os dois idiomas e coloque o celular entre vocês. Ele escuta, percebe quando a pessoa terminou de falar, traduz e fala em voz alta no idioma do outro — como uma terceira pessoa que entende as duas línguas. Enquanto a tradução toca, o microfone fica pausado para evitar eco.",
    ],
    [
      "QR Code no balcão: cada um no seu aparelho",
      "Em estabelecimentos que usam o TouristTalk, o visitante escaneia o QR Code, escolhe o idioma e conversa pelo próprio celular, sem instalar aplicativo. Quem atende fala no seu idioma e recebe a tradução.",
    ],
  ],
  en: [
    [
      "Pocket interpreter: one phone, two people",
      "Open the interpreter, pick both languages and place the phone between you. It listens, notices when a person has finished speaking, translates and speaks out loud in the other person's language — like a third person who understands both. While the translation plays, the microphone pauses to avoid echo.",
    ],
    [
      "QR code at the counter: each person on their own phone",
      "At businesses that use TouristTalk, the visitor scans the QR code, chooses a language and talks from their own phone, with no app to install. Staff speak their own language and receive the translation.",
    ],
  ],
  es: [
    [
      "Intérprete de bolsillo: un celular, dos personas",
      "Abre el intérprete, elige los dos idiomas y coloca el celular entre ustedes. Escucha, detecta cuando la persona terminó de hablar, traduce y habla en voz alta en el idioma del otro — como una tercera persona que entiende ambas lenguas. Mientras suena la traducción, el micrófono se pausa para evitar eco.",
    ],
    [
      "Código QR en el mostrador: cada uno en su teléfono",
      "En los comercios que usan TouristTalk, el visitante escanea el código QR, elige su idioma y conversa desde su propio teléfono, sin instalar aplicaciones. Quien atiende habla en su idioma y recibe la traducción.",
    ],
  ],
};

const COMMON_FAQ: Record<ContentLocale, [string, string][]> = {
  "pt-br": [
    ["Preciso instalar algum aplicativo?", "Não. O TouristTalk funciona no navegador do celular. O intérprete de bolso exige uma conta com minutos; o QR Code de um estabelecimento é aberto direto pela câmera."],
    ["Como é cobrado?", "Por minutos pré-pagos: você recarrega um pacote e usa quando quiser. Não há assinatura nem renovação automática. Os preços atuais ficam na página de planos."],
  ],
  en: [
    ["Do I need to install an app?", "No. TouristTalk runs in the phone's browser. The pocket interpreter needs an account with minutes; a business QR code opens straight from the camera."],
    ["How is it charged?", "With prepaid minutes: you top up a pack and use it whenever you want. No subscription and no automatic renewal. Current prices are on the pricing page."],
  ],
  es: [
    ["¿Necesito instalar una aplicación?", "No. TouristTalk funciona en el navegador del teléfono. El intérprete de bolsillo requiere una cuenta con minutos; el código QR de un comercio se abre directo con la cámara."],
    ["¿Cómo se cobra?", "Con minutos prepagados: recargas un paquete y lo usas cuando quieras. Sin suscripción ni renovación automática. Los precios actuales están en la página de planes."],
  ],
};

function build(l: Loc, locale: ContentLocale, withModes = true): LocalizedContent {
  const sections = [...l.sections, ...(withModes ? MODES[locale] : [])];
  return {
    ...l,
    sections: sections.map(([heading, body]) => ({ heading, body })),
    faq: [...l.faq, ...COMMON_FAQ[locale]].map(([q, a]) => ({ q, a })),
  };
}

interface Spec {
  id: string;
  phrases: UsefulPhrase[];
  pt: Loc;
  en: Loc;
  es: Loc;
}

function entity(s: Spec): ContentEntity {
  return {
    id: s.id,
    kind: "situation",
    parentId: "cotidiano",
    audience: "both",
    touristType: ["Turista internacional", "Viajante independente"],
    availableLanguage: LANGUAGES,
    updated: UPDATED,
    content: {
      "pt-br": build({ ...s.pt, phrases: s.phrases }, "pt-br"),
      en: build({ ...s.en, phrases: s.phrases }, "en"),
      es: build({ ...s.es, phrases: s.phrases }, "es"),
    },
  };
}

const SPECS: Spec[] = [
  {
    id: "cotidiano-rua-direcoes",
    phrases: [
      { pt: "Onde fica o aeroporto?", en: "Where is the airport?", es: "¿Dónde está el aeropuerto?" },
      { pt: "É longe daqui a pé?", en: "Is it far from here on foot?", es: "¿Está lejos de aquí a pie?" },
      { pt: "Qual ônibus vai para o centro?", en: "Which bus goes downtown?", es: "¿Qué autobús va al centro?" },
    ],
    pt: {
      path: "cotidiano/pedir-informacao-na-rua",
      breadcrumb: "Informação na rua",
      name: "Pedir informação na rua em outro idioma",
      h1: "Como pedir informação na rua quando você não fala o idioma local",
      metaTitle: "Pedir informação na rua em outro idioma — TouristTalk",
      metaDescription: "Pergunte o caminho a um morador em segundos: o intérprete de bolso do TouristTalk traduz e fala em voz alta nos dois idiomas, em um único celular.",
      summary: "Para perguntar o caminho a alguém na rua, abra o intérprete de bolso do TouristTalk, fale a pergunta e mostre o celular: a tradução sai em voz alta no idioma da pessoa, e a resposta dela volta traduzida para você.",
      sections: [["Por que é difícil", "Na rua não há tempo para digitar, trocar de aplicativo ou entregar o celular a um desconhecido. A pessoa costuma responder rápido, com nomes de ruas e gestos, e a conversa precisa fluir em poucos segundos."]],
      faq: [["Funciona com uma pergunta curta como “Onde fica o aeroporto?”", "Sim. O intérprete foi pensado para frases curtas do dia a dia: ao perceber que você terminou de falar, ele traduz e fala a frase no outro idioma."]],
    },
    en: {
      path: "everyday/asking-for-directions",
      breadcrumb: "Asking for directions",
      name: "Asking for directions in another language",
      h1: "How to ask for directions when you don't speak the local language",
      metaTitle: "Asking for directions in another language — TouristTalk",
      metaDescription: "Ask a local the way in seconds: TouristTalk's pocket interpreter translates and speaks out loud in both languages on a single phone.",
      summary: "To ask someone on the street for directions, open the TouristTalk pocket interpreter, say your question and hold up the phone: the translation is spoken in their language, and their answer comes back translated for you.",
      sections: [["Why it's hard", "On the street there is no time to type, switch apps or hand your phone to a stranger. People answer quickly with street names and gestures, so the exchange has to flow within seconds."]],
      faq: [["Does it handle a short question like “Where is the airport?”", "Yes. The interpreter is designed for short everyday sentences: once it notices you've finished speaking, it translates and speaks the sentence in the other language."]],
    },
    es: {
      path: "cotidiano/pedir-indicaciones-en-la-calle",
      breadcrumb: "Indicaciones en la calle",
      name: "Pedir indicaciones en la calle en otro idioma",
      h1: "Cómo pedir indicaciones en la calle cuando no hablas el idioma local",
      metaTitle: "Pedir indicaciones en otro idioma — TouristTalk",
      metaDescription: "Pregunta el camino a un local en segundos: el intérprete de bolsillo de TouristTalk traduce y habla en voz alta en ambos idiomas, en un solo teléfono.",
      summary: "Para preguntar el camino en la calle, abre el intérprete de bolsillo de TouristTalk, di tu pregunta y muestra el teléfono: la traducción suena en el idioma de la otra persona y su respuesta vuelve traducida para ti.",
      sections: [["Por qué es difícil", "En la calle no hay tiempo para escribir, cambiar de aplicación o prestar el teléfono a un desconocido. La gente responde rápido, con nombres de calles y gestos, y la conversación debe fluir en segundos."]],
      faq: [["¿Sirve para una pregunta corta como “¿Dónde está el aeropuerto?”", "Sí. El intérprete está pensado para frases cortas del día a día: al detectar que terminaste de hablar, traduce y dice la frase en el otro idioma."]],
    },
  },
  {
    id: "cotidiano-padaria-lanchonete",
    phrases: [
      { pt: "Quero dois pães de queijo, por favor.", en: "Two cheese breads, please.", es: "Dos panes de queso, por favor." },
      { pt: "Isso tem leite ou glúten?", en: "Does this contain milk or gluten?", es: "¿Esto tiene leche o gluten?" },
      { pt: "A conta, por favor.", en: "The bill, please.", es: "La cuenta, por favor." },
    ],
    pt: {
      path: "cotidiano/padaria-lanchonete-cafe",
      breadcrumb: "Padaria e lanchonete",
      name: "Pedir no balcão da padaria, lanchonete ou café",
      h1: "Como pedir no balcão da padaria ou lanchonete em outro idioma",
      metaTitle: "Pedir na padaria ou lanchonete em outro idioma — TouristTalk",
      metaDescription: "Faça o pedido, pergunte ingredientes e alergias e peça a conta no balcão, com tradução falada nos dois idiomas pelo TouristTalk.",
      summary: "No balcão, use o intérprete de bolso para pedir, perguntar ingredientes e confirmar o valor; se o estabelecimento tiver QR Code do TouristTalk, escaneie e converse pelo seu próprio celular.",
      sections: [["Por que é difícil", "Fila andando, nomes de produtos locais sem tradução e perguntas sobre ingredientes ou alergias que não podem ser mal entendidas."]],
      faq: [["Posso perguntar sobre alergias?", "Sim, e a tradução ajuda a comunicar a pergunta. Para alergias graves, confirme sempre com o atendente e, se possível, pela embalagem ou rótulo do produto."]],
    },
    en: {
      path: "everyday/bakery-snack-bar-cafe",
      breadcrumb: "Bakery and snack bar",
      name: "Ordering at a bakery, snack bar or café counter",
      h1: "How to order at a bakery or snack bar counter in another language",
      metaTitle: "Ordering at a bakery or café in another language — TouristTalk",
      metaDescription: "Order, ask about ingredients and allergies and ask for the bill at the counter, with spoken translation in both languages by TouristTalk.",
      summary: "At the counter, use the pocket interpreter to order, ask about ingredients and confirm the price; if the place has a TouristTalk QR code, scan it and talk from your own phone.",
      sections: [["Why it's hard", "A moving queue, local product names with no translation, and questions about ingredients or allergies that cannot be misunderstood."]],
      faq: [["Can I ask about allergies?", "Yes, and translation helps you get the question across. For serious allergies, always double-check with staff and, where possible, the product packaging or label."]],
    },
    es: {
      path: "cotidiano/panaderia-cafeteria",
      breadcrumb: "Panadería y cafetería",
      name: "Pedir en el mostrador de una panadería o cafetería",
      h1: "Cómo pedir en el mostrador de una panadería en otro idioma",
      metaTitle: "Pedir en una panadería o cafetería en otro idioma — TouristTalk",
      metaDescription: "Haz tu pedido, pregunta ingredientes y alergias y pide la cuenta en el mostrador, con traducción hablada en ambos idiomas por TouristTalk.",
      summary: "En el mostrador, usa el intérprete de bolsillo para pedir, preguntar ingredientes y confirmar el precio; si el local tiene código QR de TouristTalk, escanéalo y conversa desde tu teléfono.",
      sections: [["Por qué es difícil", "Fila en movimiento, nombres de productos locales sin traducción y preguntas sobre ingredientes o alergias que no pueden malinterpretarse."]],
      faq: [["¿Puedo preguntar por alergias?", "Sí, y la traducción ayuda a comunicar la pregunta. En alergias graves, confirma siempre con quien atiende y, si es posible, en el envase o la etiqueta."]],
    },
  },
  {
    id: "cotidiano-taxi-onibus-metro",
    phrases: [
      { pt: "Aceita cartão de crédito?", en: "Do you accept credit cards?", es: "¿Acepta tarjeta de crédito?" },
      { pt: "Quanto fica até a rodoviária?", en: "How much to the bus station?", es: "¿Cuánto cuesta hasta la terminal de autobuses?" },
      { pt: "Este metrô vai para o centro?", en: "Does this metro go downtown?", es: "¿Este metro va al centro?" },
    ],
    pt: {
      path: "cotidiano/taxi-onibus-metro",
      breadcrumb: "Táxi, ônibus e metrô",
      name: "Falar com taxista, motorista de ônibus ou no metrô",
      h1: "Como se comunicar no táxi, no ônibus e no metrô em outro idioma",
      metaTitle: "Táxi, ônibus e metrô em outro idioma — TouristTalk",
      metaDescription: "Combine destino, valor e forma de pagamento com o taxista ou tire dúvidas no ônibus e metrô, com tradução falada pelo TouristTalk.",
      summary: "No táxi, ônibus ou metrô, abra o intérprete de bolso e pergunte destino, valor ou se aceita cartão: a frase é dita em voz alta no idioma do motorista e a resposta volta traduzida.",
      sections: [["Por que é difícil", "Ruído, pouco tempo antes de a porta fechar e a necessidade de combinar destino e pagamento antes de começar a corrida."]],
      faq: [["Motoristas parceiros podem ter QR Code?", "Sim. Motoristas e empresas de transfer podem gerar um QR Code do TouristTalk para o passageiro escanear e conversar pelo próprio celular."]],
    },
    en: {
      path: "everyday/taxi-bus-metro",
      breadcrumb: "Taxi, bus and metro",
      name: "Talking to taxi drivers, bus drivers or on the metro",
      h1: "How to communicate in a taxi, bus or metro in another language",
      metaTitle: "Taxi, bus and metro in another language — TouristTalk",
      metaDescription: "Agree on destination, fare and payment with a taxi driver or ask questions on the bus and metro, with spoken translation by TouristTalk.",
      summary: "In a taxi, bus or metro, open the pocket interpreter and ask about the destination, fare or whether cards are accepted: your sentence is spoken in the driver's language and the reply comes back translated.",
      sections: [["Why it's hard", "Noise, little time before the doors close, and the need to agree on destination and payment before the ride starts."]],
      faq: [["Can drivers have their own QR code?", "Yes. Drivers and transfer companies can create a TouristTalk QR code for passengers to scan and talk from their own phone."]],
    },
    es: {
      path: "cotidiano/taxi-autobus-metro",
      breadcrumb: "Taxi, autobús y metro",
      name: "Hablar con el taxista, en el autobús o en el metro",
      h1: "Cómo comunicarte en taxi, autobús o metro en otro idioma",
      metaTitle: "Taxi, autobús y metro en otro idioma — TouristTalk",
      metaDescription: "Acuerda destino, precio y forma de pago con el taxista o resuelve dudas en el autobús y el metro, con traducción hablada por TouristTalk.",
      summary: "En taxi, autobús o metro, abre el intérprete de bolsillo y pregunta destino, precio o si aceptan tarjeta: la frase suena en el idioma del conductor y la respuesta vuelve traducida.",
      sections: [["Por qué es difícil", "Ruido, poco tiempo antes de que cierren las puertas y la necesidad de acordar destino y pago antes de iniciar el viaje."]],
      faq: [["¿Los conductores pueden tener su propio código QR?", "Sí. Conductores y empresas de traslados pueden crear un código QR de TouristTalk para que el pasajero lo escanee y converse desde su teléfono."]],
    },
  },
  {
    id: "cotidiano-farmacia",
    phrases: [
      { pt: "Estou com dor de cabeça.", en: "I have a headache.", es: "Tengo dolor de cabeza." },
      { pt: "Precisa de receita?", en: "Do I need a prescription?", es: "¿Necesita receta?" },
      { pt: "Onde fica o hospital mais próximo?", en: "Where is the nearest hospital?", es: "¿Dónde está el hospital más cercano?" },
    ],
    pt: {
      path: "cotidiano/farmacia",
      breadcrumb: "Farmácia",
      name: "Explicar sintomas na farmácia em outro idioma",
      h1: "Como explicar o que você sente na farmácia em outro idioma",
      metaTitle: "Farmácia em outro idioma — TouristTalk",
      metaDescription: "Descreva sintomas simples e pergunte sobre medicamentos na farmácia com tradução falada; mantenha também sua ficha de emergência pronta no TouristTalk.",
      summary: "Na farmácia, use o intérprete de bolso para descrever sintomas simples e entender a orientação do atendente. Em emergência, procure atendimento médico; a ficha SOS do TouristTalk pode mostrar seus dados médicos, se você ativá-la.",
      sections: [["Importante", "A tradução ajuda na comunicação, mas não substitui orientação de profissional de saúde. Em emergência, ligue para o serviço local (no Brasil, SAMU 192)."]],
      faq: [["O que é a ficha SOS?", "Um perfil opcional com dados médicos e contatos de emergência, que você liga ou desliga quando quiser e que pode ser aberto por QR Code."]],
    },
    en: {
      path: "everyday/pharmacy",
      breadcrumb: "Pharmacy",
      name: "Explaining symptoms at a pharmacy in another language",
      h1: "How to explain how you feel at a pharmacy in another language",
      metaTitle: "Pharmacy in another language — TouristTalk",
      metaDescription: "Describe simple symptoms and ask about medicines at a pharmacy with spoken translation; keep your TouristTalk emergency profile ready too.",
      summary: "At a pharmacy, use the pocket interpreter to describe simple symptoms and understand the pharmacist's advice. In an emergency, seek medical help; your TouristTalk SOS profile can show your medical details if you switch it on.",
      sections: [["Important", "Translation helps communication but does not replace advice from a health professional. In an emergency, call the local service (in Brazil, SAMU 192)."]],
      faq: [["What is the SOS profile?", "An optional profile with medical details and emergency contacts that you switch on or off whenever you want and that can be opened by QR code."]],
    },
    es: {
      path: "cotidiano/farmacia",
      breadcrumb: "Farmacia",
      name: "Explicar síntomas en la farmacia en otro idioma",
      h1: "Cómo explicar lo que sientes en la farmacia en otro idioma",
      metaTitle: "Farmacia en otro idioma — TouristTalk",
      metaDescription: "Describe síntomas simples y pregunta por medicamentos en la farmacia con traducción hablada; ten también lista tu ficha de emergencia en TouristTalk.",
      summary: "En la farmacia, usa el intérprete de bolsillo para describir síntomas simples y entender la orientación. En una emergencia, busca atención médica; la ficha SOS de TouristTalk puede mostrar tus datos médicos si la activas.",
      sections: [["Importante", "La traducción ayuda a comunicarse, pero no reemplaza la orientación de un profesional de salud. En emergencia, llama al servicio local (en Brasil, SAMU 192)."]],
      faq: [["¿Qué es la ficha SOS?", "Un perfil opcional con datos médicos y contactos de emergencia, que activas o desactivas cuando quieras y que puede abrirse por código QR."]],
    },
  },
  {
    id: "cotidiano-compras-feira",
    phrases: [
      { pt: "Quanto custa isto?", en: "How much is this?", es: "¿Cuánto cuesta esto?" },
      { pt: "Tem em outro tamanho?", en: "Do you have it in another size?", es: "¿Lo tiene en otra talla?" },
      { pt: "Faz um desconto?", en: "Can you give me a discount?", es: "¿Me hace un descuento?" },
    ],
    pt: {
      path: "cotidiano/compras-feiras-mercados",
      breadcrumb: "Compras e feiras",
      name: "Comprar em lojas, feiras e mercados em outro idioma",
      h1: "Como comprar e negociar em lojas, feiras e mercados em outro idioma",
      metaTitle: "Compras e feiras em outro idioma — TouristTalk",
      metaDescription: "Pergunte preço, tamanho e forma de pagamento e negocie com o vendedor usando tradução falada do TouristTalk, sem instalar aplicativo.",
      summary: "Em lojas, feiras e mercados, pergunte preço, tamanho e pagamento pelo intérprete de bolso; lojas com QR Code do TouristTalk permitem conversar direto pelo seu celular.",
      sections: [["Por que é difícil", "Vendedores ocupados, números e valores que precisam ser entendidos com precisão e negociação que depende de ida e volta rápida."]],
      faq: [["Os valores são traduzidos corretamente?", "O intérprete traduz o que foi dito. Para valores, confirme sempre o preço exibido na etiqueta ou na maquininha antes de pagar."]],
    },
    en: {
      path: "everyday/shopping-markets",
      breadcrumb: "Shopping and markets",
      name: "Shopping in stores and markets in another language",
      h1: "How to shop and bargain in stores and markets in another language",
      metaTitle: "Shopping and markets in another language — TouristTalk",
      metaDescription: "Ask about price, size and payment and bargain with the seller using TouristTalk's spoken translation, with no app to install.",
      summary: "In shops and markets, ask about price, size and payment through the pocket interpreter; stores with a TouristTalk QR code let you talk directly from your own phone.",
      sections: [["Why it's hard", "Busy sellers, numbers and amounts that must be understood exactly, and bargaining that depends on quick back-and-forth."]],
      faq: [["Are prices translated correctly?", "The interpreter translates what was said. For amounts, always confirm the price on the tag or card machine before paying."]],
    },
    es: {
      path: "cotidiano/compras-ferias-mercados",
      breadcrumb: "Compras y ferias",
      name: "Comprar en tiendas, ferias y mercados en otro idioma",
      h1: "Cómo comprar y negociar en tiendas, ferias y mercados en otro idioma",
      metaTitle: "Compras y ferias en otro idioma — TouristTalk",
      metaDescription: "Pregunta precio, talla y forma de pago y negocia con el vendedor usando la traducción hablada de TouristTalk, sin instalar aplicaciones.",
      summary: "En tiendas, ferias y mercados, pregunta precio, talla y pago con el intérprete de bolsillo; las tiendas con código QR de TouristTalk permiten conversar desde tu teléfono.",
      sections: [["Por qué es difícil", "Vendedores ocupados, números y montos que deben entenderse con precisión y una negociación que depende de un ida y vuelta rápido."]],
      faq: [["¿Los precios se traducen bien?", "El intérprete traduce lo que se dijo. Para montos, confirma siempre el precio de la etiqueta o del datáfono antes de pagar."]],
    },
  },
  {
    id: "cotidiano-passeio-guiado",
    phrases: [
      { pt: "Que horas abre?", en: "What time does it open?", es: "¿A qué hora abre?" },
      { pt: "Posso tirar foto aqui?", en: "Can I take photos here?", es: "¿Puedo tomar fotos aquí?" },
      { pt: "Qual é a história deste lugar?", en: "What is the history of this place?", es: "¿Cuál es la historia de este lugar?" },
    ],
    pt: {
      path: "cotidiano/passeios-pontos-turisticos",
      breadcrumb: "Passeios e pontos turísticos",
      name: "Conversar em passeios e pontos turísticos",
      h1: "Como conversar com guias e moradores em passeios e pontos turísticos",
      metaTitle: "Passeios e pontos turísticos em outro idioma — TouristTalk",
      metaDescription: "Tire dúvidas com guias, bilheterias e moradores em pontos turísticos com tradução falada do TouristTalk, nos dois sentidos.",
      summary: "Em passeios, use o intérprete de bolso para perguntar horários, regras e curiosidades a guias e moradores; pontos de informação com QR Code do TouristTalk atendem pelo seu próprio celular.",
      sections: [["Por que é difícil", "Guias locais nem sempre falam o seu idioma, e perguntas sobre horários, regras de visita e história surgem na hora."]],
      faq: [["Um guia pode falar para um grupo inteiro?", "O modo de guia para grupos está em planejamento. Hoje, o intérprete de bolso atende conversas entre duas pessoas em um celular."]],
    },
    en: {
      path: "everyday/tours-attractions",
      breadcrumb: "Tours and attractions",
      name: "Talking on tours and at tourist attractions",
      h1: "How to talk with guides and locals on tours and at attractions",
      metaTitle: "Tours and attractions in another language — TouristTalk",
      metaDescription: "Ask guides, ticket desks and locals your questions at tourist attractions with TouristTalk's two-way spoken translation.",
      summary: "On tours, use the pocket interpreter to ask guides and locals about times, rules and stories; information points with a TouristTalk QR code serve you on your own phone.",
      sections: [["Why it's hard", "Local guides don't always speak your language, and questions about opening times, visiting rules and history come up on the spot."]],
      faq: [["Can a guide speak to a whole group?", "A group guide mode is being planned. Today, the pocket interpreter handles conversations between two people on one phone."]],
    },
    es: {
      path: "cotidiano/paseos-atracciones-turisticas",
      breadcrumb: "Paseos y atracciones",
      name: "Conversar en paseos y atracciones turísticas",
      h1: "Cómo conversar con guías y locales en paseos y atracciones turísticas",
      metaTitle: "Paseos y atracciones en otro idioma — TouristTalk",
      metaDescription: "Resuelve dudas con guías, taquillas y locales en atracciones turísticas con la traducción hablada en ambos sentidos de TouristTalk.",
      summary: "En paseos, usa el intérprete de bolsillo para preguntar horarios, reglas y curiosidades a guías y locales; los puntos de información con código QR de TouristTalk te atienden en tu teléfono.",
      sections: [["Por qué es difícil", "Los guías locales no siempre hablan tu idioma y las preguntas sobre horarios, reglas de visita e historia surgen en el momento."]],
      faq: [["¿Un guía puede hablar a todo un grupo?", "El modo de guía para grupos está en planificación. Hoy, el intérprete de bolsillo atiende conversaciones entre dos personas en un teléfono."]],
    },
  },
];

const HUB: ContentEntity = {
  id: "cotidiano",
  kind: "hub",
  audience: "both",
  touristType: ["Turista internacional", "Viajante independente"],
  availableLanguage: LANGUAGES,
  updated: UPDATED,
  content: {
    "pt-br": build(
      {
        path: "cotidiano",
        breadcrumb: "Situações do cotidiano",
        name: "Tradução por voz em situações do cotidiano",
        h1: "Tradução por voz em tempo real para situações do cotidiano em viagem",
        metaTitle: "Tradução por voz no dia a dia da viagem — TouristTalk",
        metaDescription: "Rua, padaria, táxi, metrô, farmácia, feira e passeios: como o TouristTalk traduz conversas faladas em um celular ou por QR Code, sem instalar aplicativo.",
        summary: "O TouristTalk traduz conversas faladas do dia a dia de quem viaja: com o intérprete de bolso, um único celular escuta, traduz e fala nos dois idiomas; no comércio, um QR Code permite que cada pessoa use o próprio aparelho.",
        sections: [],
        faq: [],
      },
      "pt-br",
    ),
    en: build(
      {
        path: "everyday",
        breadcrumb: "Everyday situations",
        name: "Voice translation for everyday situations",
        h1: "Real-time voice translation for everyday travel situations",
        metaTitle: "Voice translation for everyday travel — TouristTalk",
        metaDescription: "Streets, bakeries, taxis, metro, pharmacies, markets and tours: how TouristTalk translates spoken conversations on one phone or by QR code, no app needed.",
        summary: "TouristTalk translates the spoken conversations of everyday travel: with the pocket interpreter, one phone listens, translates and speaks in both languages; at businesses, a QR code lets each person use their own phone.",
        sections: [],
        faq: [],
      },
      "en",
    ),
    es: build(
      {
        path: "cotidiano",
        breadcrumb: "Situaciones cotidianas",
        name: "Traducción por voz en situaciones cotidianas",
        h1: "Traducción por voz en tiempo real para situaciones cotidianas de viaje",
        metaTitle: "Traducción por voz en el día a día del viaje — TouristTalk",
        metaDescription: "Calle, panadería, taxi, metro, farmacia, mercado y paseos: cómo TouristTalk traduce conversaciones habladas en un teléfono o por código QR, sin instalar apps.",
        summary: "TouristTalk traduce las conversaciones habladas del día a día de quien viaja: con el intérprete de bolsillo, un solo teléfono escucha, traduce y habla en ambos idiomas; en comercios, un código QR permite que cada persona use su propio teléfono.",
        sections: [],
        faq: [],
      },
      "es",
    ),
  },
};

export const EVERYDAY_ENTITIES: ContentEntity[] = [HUB, ...SPECS.map(entity)];
