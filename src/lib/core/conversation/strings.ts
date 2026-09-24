/**
 * CORE / Conversation strings — frases operacionais da tela de conversa.
 * Idiomas: pt-BR, en, es (fallback en). Nunca mistura idiomas na mesma frase.
 * Regra de UX: toda tela explica o próximo passo.
 */

export type InterfaceLanguage = "pt" | "en" | "es";

export function toInterfaceLanguage(code: string | null | undefined): InterfaceLanguage {
  const c = (code ?? "").toLowerCase();
  if (c.startsWith("es")) return "es";
  if (c.startsWith("en")) return "en";
  return "pt";
}

export interface ConversationStrings {
  // Ponto de atendimento (presença ≠ chamada)
  youAreConnected: string;
  waitingCounterpart: string;
  waitingAvailable: string;
  counterpartConnected: string;
  attendantAvailable: string;
  searching: string;
  destinationFound: string;
  // Chamada
  startCall: string;
  calling: string;
  callDelivered: string;
  callNotDelivered: string;
  retry: string;
  incomingCall: (peerName: string) => string;
  waitingAccept: (peerName: string) => string;
  accept: string;
  decline: string;
  cancelCall: string;
  // Conversa ativa
  conversationStarted: (peerName: string) => string;
  waitPeer: (peerName: string) => string;
  yourTurn: string;
  tapToSpeak: string;
  recording: string;
  tapToStop: string;
  /** Fala ainda a caminho do servidor. */
  sending: string;
  /** Fala confirmada pelo servidor e disponível para a outra pessoa. */
  sent: string;
  /** O navegador bloqueou o som: um toque resolve, sem parar a conversa. */
  enableSound: string;
  soundBlocked: string;
  translating: string;
  playing: string;
  voice: {
    record: string; stop: string; listen: string; discard: string; send: string;
    recorded: string; translatedOk: string; translationFailed: string; sendFailed: string;
    received: string; queued: string; playingNow: string; played: string; blockedHint: string;
    waitPlayback: string; hint: string; sessionClosed: string; audio: (n: number) => string;
  };
  // Presença / reconexão
  connected: string;
  peerConnected: (peerName: string) => string;
  reconnecting: string;
  connectionLost: string;
  lastActivity: (seconds: number) => string;
  inactivityWarning: (seconds: number) => string;
  continueConversation: string;
  // Encerramento (sempre explícito)
  endConversation: string;
  ending: string;
  endedByMe: string;
  endedByPeer: (peerName: string) => string;
  rejectedByPeer: (peerName: string) => string;
  canceledByMe: string;
  canceledByPeer: (peerName: string) => string;
  timeoutEnded: string;
  connectionEnded: string;
  backToStart: string;
  // Identidade
  you: string;
  tourist: string;
  merchant: string;
  attendantServing: (name: string) => string;
  talkingWith: (peerName: string) => string;
  // Microfone
  micPermissionNeeded: string;
  micDenied: string;
  micUnavailable: string;
  micInUse: string;
  enableMic: string;
  // Botão de voz (um botão, uma ação por estado)
  speakButton: string;
  stopButton: string;
  translatingButton: string;
  playingButton: string;
  waitButton: string;
}

const pt: ConversationStrings = {
  youAreConnected: "Você está conectado.",
  waitingCounterpart: "Aguardando outra pessoa se conectar.",
  waitingAvailable: "Aguardando um atendente disponível.",
  counterpartConnected: "Outra pessoa está conectada.",
  attendantAvailable: "Atendente disponível.",
  searching: "Procurando um atendente disponível…",
  destinationFound: "Atendente encontrado",
  startCall: "Iniciar conversa",
  calling: "Chamando…",
  callDelivered: "A outra pessoa foi avisada",
  callNotDelivered: "Não conseguimos avisar a outra pessoa. Tente novamente.",
  retry: "Tentar novamente",
  incomingCall: (p) => `${p} quer falar com você`,
  waitingAccept: (p) => `Aguardando ${p} atender…`,
  accept: "Atender",
  decline: "Recusar",
  cancelCall: "Cancelar chamada",
  conversationStarted: (p) => `Conversa iniciada com ${p}`,
  waitPeer: (p) => `Aguarde: ${p} está falando`,
  yourTurn: "SUA VEZ DE FALAR",
  tapToSpeak: "Toque para falar",
  recording: "GRAVANDO",
  tapToStop: "Toque para parar",
  sending: "Enviando…",
  sent: "Enviada",
  enableSound: "Ativar som",
  soundBlocked: "O som está desligado neste aparelho.",
  translating: "Traduzindo…",
  playing: "Reproduzindo…",
  voice: {
    record: "Gravar", stop: "Parar", listen: "Ouvir", discard: "Apagar", send: "ENVIAR",
    recorded: "Áudio gravado", translatedOk: "Traduzido ✓", translationFailed: "Falha na tradução",
    sendFailed: "Não enviado", received: "Áudios recebidos", queued: "Aguardando",
    playingNow: "Reproduzindo…", played: "Reproduzido", blockedHint: "Toque em Ativar som para ouvir a fila",
    waitPlayback: "Aguarde o áudio recebido terminar para gravar",
    hint: "Grave, revise e toque em ENVIAR. Você pode enviar vários áudios seguidos.",
    sessionClosed: "Conversa encerrada: não é possível enviar áudio.", audio: (n) => `Áudio ${n}`,
  },
  connected: "Conectado",
  peerConnected: (p) => `${p} está conectado`,
  reconnecting: "Reconectando… sua conversa está sendo recuperada",
  connectionLost: "Sem conexão. Tentando novamente…",
  lastActivity: (s) => `Última atividade: ${s}s atrás`,
  inactivityWarning: (s) => `Sem atividade. A conversa será encerrada em ${s}s.`,
  continueConversation: "Continuar conversa",
  endConversation: "Encerrar conversa",
  ending: "Encerrando…",
  endedByMe: "Você encerrou a conversa",
  endedByPeer: (p) => `${p} encerrou a conversa`,
  rejectedByPeer: (p) => `${p} não pode atender agora`,
  canceledByMe: "Você cancelou a chamada",
  canceledByPeer: (p) => `${p} cancelou a chamada`,
  timeoutEnded: "Conversa encerrada por inatividade",
  connectionEnded: "Conversa encerrada por falta de conexão",
  backToStart: "Voltar ao início",
  you: "Você",
  tourist: "Turista",
  merchant: "Comerciante",
  attendantServing: (n) => `Atendido por ${n}`,
  talkingWith: (p) => `Você está falando com ${p}`,
  micPermissionNeeded: "Permita o microfone para falar",
  micDenied: "Microfone bloqueado. Libere nas configurações do navegador.",
  micUnavailable: "Nenhum microfone encontrado neste aparelho.",
  micInUse: "O microfone está em uso por outro aplicativo.",
  enableMic: "Permitir microfone",
  speakButton: "FALAR",
  stopButton: "PARAR",
  translatingButton: "TRADUZINDO…",
  playingButton: "REPRODUZINDO…",
  waitButton: "AGUARDE",
};

const en: ConversationStrings = {
  youAreConnected: "You are connected.",
  waitingCounterpart: "Waiting for someone else to connect.",
  waitingAvailable: "Waiting for an available attendant.",
  counterpartConnected: "Someone else is connected.",
  attendantAvailable: "Attendant available.",
  searching: "Looking for an available attendant…",
  destinationFound: "Attendant found",
  startCall: "Start conversation",
  calling: "Calling…",
  callDelivered: "The other person has been notified",
  callNotDelivered: "We couldn't reach the other person. Please try again.",
  retry: "Try again",
  incomingCall: (p) => `${p} wants to talk to you`,
  waitingAccept: (p) => `Waiting for ${p} to answer…`,
  accept: "Accept",
  decline: "Decline",
  cancelCall: "Cancel call",
  conversationStarted: (p) => `Conversation started with ${p}`,
  waitPeer: (p) => `Please wait: ${p} is speaking`,
  yourTurn: "YOUR TURN TO SPEAK",
  tapToSpeak: "Tap to speak",
  recording: "RECORDING",
  tapToStop: "Tap to stop",
  sending: "Sending…",
  sent: "Sent",
  enableSound: "Turn on sound",
  soundBlocked: "Sound is off on this device.",
  translating: "Translating…",
  playing: "Playing…",
  voice: {
    record: "Record", stop: "Stop", listen: "Listen", discard: "Delete", send: "SEND",
    recorded: "Recorded audio", translatedOk: "Translated ✓", translationFailed: "Translation failed",
    sendFailed: "Not sent", received: "Received audio", queued: "Waiting",
    playingNow: "Playing…", played: "Played", blockedHint: "Tap Enable sound to hear the queue",
    waitPlayback: "Wait for the received audio to finish before recording",
    hint: "Record, review and tap SEND. You can send several messages in a row.",
    sessionClosed: "Conversation ended: audio can't be sent.", audio: (n) => `Audio ${n}`,
  },
  connected: "Connected",
  peerConnected: (p) => `${p} is connected`,
  reconnecting: "Reconnecting… your conversation is being restored",
  connectionLost: "No connection. Trying again…",
  lastActivity: (s) => `Last activity: ${s}s ago`,
  inactivityWarning: (s) => `No activity. The conversation will end in ${s}s.`,
  continueConversation: "Continue conversation",
  endConversation: "End conversation",
  ending: "Ending…",
  endedByMe: "You ended the conversation",
  endedByPeer: (p) => `${p} ended the conversation`,
  rejectedByPeer: (p) => `${p} can't answer right now`,
  canceledByMe: "You canceled the call",
  canceledByPeer: (p) => `${p} canceled the call`,
  timeoutEnded: "Conversation ended due to inactivity",
  connectionEnded: "Conversation ended due to connection loss",
  backToStart: "Back to start",
  you: "You",
  tourist: "Tourist",
  merchant: "Merchant",
  attendantServing: (n) => `Assisted by ${n}`,
  talkingWith: (p) => `You are talking to ${p}`,
  micPermissionNeeded: "Allow the microphone to speak",
  micDenied: "Microphone blocked. Enable it in your browser settings.",
  micUnavailable: "No microphone found on this device.",
  micInUse: "The microphone is being used by another app.",
  enableMic: "Allow microphone",
  speakButton: "SPEAK",
  stopButton: "STOP",
  translatingButton: "TRANSLATING…",
  playingButton: "PLAYING…",
  waitButton: "PLEASE WAIT",
};

const es: ConversationStrings = {
  youAreConnected: "Estás conectado.",
  waitingCounterpart: "Esperando que otra persona se conecte.",
  waitingAvailable: "Esperando a un agente disponible.",
  counterpartConnected: "Otra persona está conectada.",
  attendantAvailable: "Agente disponible.",
  searching: "Buscando un agente disponible…",
  destinationFound: "Agente encontrado",
  startCall: "Iniciar conversación",
  calling: "Llamando…",
  callDelivered: "La otra persona fue avisada",
  callNotDelivered: "No pudimos avisar a la otra persona. Inténtalo de nuevo.",
  retry: "Intentar de nuevo",
  incomingCall: (p) => `${p} quiere hablar contigo`,
  waitingAccept: (p) => `Esperando que ${p} conteste…`,
  accept: "Contestar",
  decline: "Rechazar",
  cancelCall: "Cancelar llamada",
  conversationStarted: (p) => `Conversación iniciada con ${p}`,
  waitPeer: (p) => `Espera: ${p} está hablando`,
  yourTurn: "TU TURNO DE HABLAR",
  tapToSpeak: "Toca para hablar",
  recording: "GRABANDO",
  tapToStop: "Toca para parar",
  sending: "Enviando…",
  sent: "Enviada",
  enableSound: "Activar sonido",
  soundBlocked: "El sonido está apagado en este dispositivo.",
  translating: "Traduciendo…",
  playing: "Reproduciendo…",
  voice: {
    record: "Grabar", stop: "Parar", listen: "Escuchar", discard: "Borrar", send: "ENVIAR",
    recorded: "Audio grabado", translatedOk: "Traducido ✓", translationFailed: "Error de traducción",
    sendFailed: "No enviado", received: "Audios recibidos", queued: "En espera",
    playingNow: "Reproduciendo…", played: "Reproducido", blockedHint: "Toca Activar sonido para oír la cola",
    waitPlayback: "Espera a que termine el audio recibido para grabar",
    hint: "Graba, revisa y toca ENVIAR. Puedes enviar varios audios seguidos.",
    sessionClosed: "Conversación finalizada: no se puede enviar audio.", audio: (n) => `Audio ${n}`,
  },
  connected: "Conectado",
  peerConnected: (p) => `${p} está conectado`,
  reconnecting: "Reconectando… tu conversación se está recuperando",
  connectionLost: "Sin conexión. Intentando de nuevo…",
  lastActivity: (s) => `Última actividad: hace ${s}s`,
  inactivityWarning: (s) => `Sin actividad. La conversación terminará en ${s}s.`,
  continueConversation: "Continuar conversación",
  endConversation: "Terminar conversación",
  ending: "Terminando…",
  endedByMe: "Terminaste la conversación",
  endedByPeer: (p) => `${p} terminó la conversación`,
  rejectedByPeer: (p) => `${p} no puede contestar ahora`,
  canceledByMe: "Cancelaste la llamada",
  canceledByPeer: (p) => `${p} canceló la llamada`,
  timeoutEnded: "Conversación terminada por inactividad",
  connectionEnded: "Conversación terminada por falta de conexión",
  backToStart: "Volver al inicio",
  you: "Tú",
  tourist: "Turista",
  merchant: "Comerciante",
  attendantServing: (n) => `Atendido por ${n}`,
  talkingWith: (p) => `Estás hablando con ${p}`,
  micPermissionNeeded: "Permite el micrófono para hablar",
  micDenied: "Micrófono bloqueado. Actívalo en la configuración del navegador.",
  micUnavailable: "No se encontró ningún micrófono en este dispositivo.",
  micInUse: "El micrófono está siendo usado por otra aplicación.",
  enableMic: "Permitir micrófono",
  speakButton: "HABLAR",
  stopButton: "PARAR",
  translatingButton: "TRADUCIENDO…",
  playingButton: "REPRODUCIENDO…",
  waitButton: "ESPERA",
};

export function getStrings(lang: InterfaceLanguage): ConversationStrings {
  if (lang === "es") return es;
  if (lang === "en") return en;
  return pt;
}
