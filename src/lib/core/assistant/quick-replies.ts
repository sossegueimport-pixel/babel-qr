/**
 * CORE / Respostas rápidas determinísticas do assistente (custo zero de tokens).
 * Saudações, agradecimentos e dúvidas frequentes são respondidas por padrão,
 * antes de qualquer chamada à IA. Somente fatos fixos do produto.
 */

export type QuickLang = "pt" | "en" | "es";

export function detectLang(text: string): QuickLang {
  if (/[ñ¿¡]|\b(hola|gracias|cuánto|cuanto|cómo|precio|quiero|tengo)\b/i.test(text)) return "es";
  if (/[ãõçáéêíóú]|\b(oi|olá|ola|obrigad|quanto|como|preço|preco|você|voce|não|quero|testar|paga|alguma|coisa|tenho|meu|minha|tem)\b/i.test(text)) return "pt";
  return "en";
}

type Entry = { test: RegExp; reply: Record<QuickLang, string> };

const ENTRIES: Entry[] = [
  {
    test: /^(oi+|ol[áa]|hola|hi|hello|hey|bom dia|boa tarde|boa noite|buenos d[ií]as|buenas( tardes| noches)?|good (morning|afternoon|evening))[\s!.,]*$/i,
    reply: {
      pt: "Olá! Sou o assistente do TouristTalk. Você é turista ou tem um negócio que atende estrangeiros? Teste grátis em /demo.",
      en: "Hi! I'm the TouristTalk assistant. Are you a traveler or a business serving foreign visitors? Try it free at /demo.",
      es: "¡Hola! Soy el asistente de TouristTalk. ¿Eres turista o tienes un negocio que atiende extranjeros? Prueba gratis en /demo.",
    },
  },
  {
    test: /^(obrigad[oa]|valeu|vlw|brigad[oa]|gracias|thanks?( you)?|thx)[\s!.,]*$/i,
    reply: {
      pt: "Por nada! Quando quiser, crie seu QR Code grátis em /auth.",
      en: "You're welcome! Whenever you want, create your free QR Code at /auth.",
      es: "¡De nada! Cuando quieras, crea tu código QR gratis en /auth.",
    },
  },
  {
    test: /(turista|viajante|traveler|traveller|tourist|visitante).{0,40}(paga|pagar|pay|cobra|custa|cost|gr[áa]tis|free)|(paga|pay|pagar).{0,30}(turista|tourist|visitante)/i,
    reply: {
      pt: "Para o turista, o atendimento pelo QR Code do estabelecimento é 100% gratuito: sem cadastro e sem baixar aplicativo. Quem usa minutos é o estabelecimento. Veja /how-it-works.",
      en: "For travelers, service through a venue's QR Code is 100% free: no sign-up and no app. The business uses the minutes. See /how-it-works.",
      es: "Para el turista, la atención por el código QR del establecimiento es 100% gratis: sin registro y sin app. El negocio usa los minutos. Mira /how-it-works.",
    },
  },
  {
    test: /(quanto custa|pre[çc]o|valor|planos?|pacotes?|how much|price|pricing|cost|cu[áa]nto cuesta|precio)/i,
    reply: {
      pt: "O cadastro é grátis e não há mensalidade: você recarrega minutos só quando precisar (pré-pago, sem renovação automática). Pacotes atuais em /pricing.",
      en: "Sign-up is free and there's no monthly fee: top up minutes only when needed (prepaid, no auto-renewal). Current packages at /pricing.",
      es: "El registro es gratis y no hay mensualidad: recargas minutos solo cuando lo necesites (prepago, sin renovación automática). Paquetes en /pricing.",
    },
  },
  {
    test: /(quantos idiomas|quais idiomas|idiomas|languages|idiomas disponibles|which languages)/i,
    reply: {
      pt: "São 27 idiomas com minutos comprados; o turista sempre escolhe o idioma dele. O teste grátis (/demo) usa inglês e espanhol por até 2 minutos.",
      en: "27 languages with purchased minutes; the traveler always picks their own language. The free test (/demo) uses English and Spanish for up to 2 minutes.",
      es: "27 idiomas con minutos comprados; el turista siempre elige su idioma. La prueba gratis (/demo) usa inglés y español hasta 2 minutos.",
    },
  },
  {
    test: /(demo|testar|teste|experimentar|try it|free trial|probar|prueba)/i,
    reply: {
      pt: "Teste agora em /demo, sem cadastro: abra em dois celulares e converse em inglês ou espanhol por até 2 minutos.",
      en: "Test it now at /demo with no sign-up: open it on two phones and talk in English or Spanish for up to 2 minutes.",
      es: "Pruébalo ahora en /demo sin registro: ábrelo en dos celulares y conversa en inglés o español hasta 2 minutos.",
    },
  },
  {
    test: /(google tradutor|google translate|traductor de google|j[áa] uso (um )?tradutor|already use a translator)/i,
    reply: {
      pt: "Com tradutor comum, você empresta o próprio celular e trava a fila. No TouristTalk o QR fica no balcão, mesa ou quarto: o turista fala no celular dele e sua equipe atende no dela. Teste em /demo.",
      en: "With a regular translator you hand over your phone and hold up the line. With TouristTalk the QR sits on the counter, table or room: the guest talks on their phone and your team answers on theirs. Try /demo.",
      es: "Con un traductor común prestas tu celular y frenas la fila. Con TouristTalk el QR está en el mostrador, mesa o habitación: el turista habla en su celular y tu equipo responde en el suyo. Prueba /demo.",
    },
  },
  {
    test: /(como funciona|how (does it|it) works?|c[óo]mo funciona)/i,
    reply: {
      pt: "1) Crie seu QR Code grátis em /auth; 2) imprima ou mostre no ponto de atendimento; 3) o turista escaneia e escolhe o idioma; 4) você atende pela Central de Atendimento. Detalhes em /how-it-works.",
      en: "1) Create your free QR Code at /auth; 2) print or display it; 3) the traveler scans and picks a language; 4) you answer from the Service Desk. Details at /how-it-works.",
      es: "1) Crea tu QR gratis en /auth; 2) imprímelo o muéstralo; 3) el turista lo escanea y elige idioma; 4) atiendes desde la Central de Atención. Detalles en /how-it-works.",
    },
  },
];

/** Retorna resposta fixa ou null (quando deve seguir para a IA). */
export function quickReply(raw: string): string | null {
  const text = raw.trim();
  if (!text || text.length > 160) return null;
  const hit = ENTRIES.find((e) => e.test.test(text));
  return hit ? hit.reply[detectLang(text)] : null;
}
