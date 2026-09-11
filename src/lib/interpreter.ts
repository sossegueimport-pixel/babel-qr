// Motor de tradução em tempo real (executa apenas no navegador).
// Cada aparelho reconhece SOMENTE a voz de quem o segura (myLanguage) e
// entrega o texto já traduzido para o idioma do outro lado (peerLanguage).
// O áudio traduzido é falado no aparelho de quem OUVE, nunca no de quem fala.
// Nenhuma credencial permanente chega aqui: apenas um token temporário.
//
// Regras desta camada:
// - uma única captura de microfone (a mesma stream já autorizada pela tela);
// - uma única sessão Azure por conversa (nunca uma chamada por frase);
// - parar de falar aguarda o resultado final REAL, sem atraso fixo;
// - reprodução bloqueada pelo navegador nunca trava a conversa.
import { getLanguage, shortCode } from "./languages";

export interface InterpreterHandlers {
  onStatus: (status: "connecting" | "connected" | "reconnecting" | "ended" | "error") => void;
  onPartial: (text: string) => void;
  /** Frase reconhecida localmente e já traduzida para o idioma do outro lado. */
  onLine: (line: { fromLanguage: string; toLanguage: string; original: string; translated: string }) => void;
  onError: (friendlyMessage: string) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  /** O navegador impediu a reprodução automática: a tela oferece "Ativar som". */
  onPlaybackBlocked?: (blocked: boolean) => void;
  /** A reprodução de uma fala recebida começou de fato neste aparelho. */
  onPlaybackStarted?: (utteranceId: string) => void;
}

export interface InterpreterOptions extends InterpreterHandlers {
  token: string;
  region: string;
  /** Idioma de quem está usando ESTE aparelho. */
  myLanguage: string;
  /** Idioma da pessoa do outro aparelho. */
  peerLanguage: string;
  /** Microfone já autorizado pela tela — não abrimos outro. */
  stream?: MediaStream | null;
}

export interface InterpreterSession {
  stop: () => Promise<void>;
  /** Fala em voz alta um texto recebido do outro aparelho. */
  speak: (language: string, text: string, utteranceId?: string) => void;
  /** Abre o turno de fala (toque em FALAR). */
  startTurn: () => void;
  /**
   * Fecha o turno e resolve quando o último resultado final chegar (ou quando
   * ficar claro que não virá). Sem atraso fixo: quem manda é o Azure.
   */
  finishTurn: () => Promise<void>;
  /** Chamado a partir de um toque do usuário para liberar o som. */
  unlockAudio: () => Promise<void>;
}

/** Tempo máximo de espera pelo resultado final depois de PARAR. */
const FINAL_RESULT_GRACE_MS = 4000;

export async function startInterpreter(opts: InterpreterOptions): Promise<InterpreterSession> {
  const sdk = await import("microsoft-cognitiveservices-speech-sdk");
  const { token, region, myLanguage, peerLanguage } = opts;

  const config = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
  config.speechRecognitionLanguage = myLanguage;
  config.addTargetLanguage(shortCode(peerLanguage));
  config.setProfanity(sdk.ProfanityOption.Raw);

  // Reaproveita o microfone já autorizado; só abre o padrão se não houver.
  const audioConfig = opts.stream
    ? sdk.AudioConfig.fromStreamInput(opts.stream)
    : sdk.AudioConfig.fromDefaultMicrophoneInput();
  const recognizer = new sdk.TranslationRecognizer(config, audioConfig);

  // Sintetizadores por idioma de saída (voz neural do próprio Azure Speech).
  const synths = new Map<string, InstanceType<typeof sdk.SpeechSynthesizer>>();
  const getSynth = (language: string) => {
    let synth = synths.get(language);
    if (!synth) {
      const sc = sdk.SpeechConfig.fromAuthorizationToken(token, region);
      sc.speechSynthesisVoiceName = getLanguage(language).voice;
      synth = new sdk.SpeechSynthesizer(sc);
      synths.set(language, synth);
    }
    return synth;
  };

  let listening = false;
  let awaitingFinal: (() => void) | null = null;
  let awaitingTimer: ReturnType<typeof setTimeout> | null = null;

  const resolveAwaiting = () => {
    if (awaitingTimer) {
      clearTimeout(awaitingTimer);
      awaitingTimer = null;
    }
    const resolve = awaitingFinal;
    awaitingFinal = null;
    listening = false;
    opts.onPartial("");
    resolve?.();
  };

  // ---- Reprodução (nunca bloqueia a conversa) ----
  let blocked = false;
  const pending: Array<{ language: string; text: string; utteranceId: string | undefined }> = [];

  const audioReady = async (): Promise<boolean> => {
    const Ctor =
      (window as any).AudioContext ?? (window as any).webkitAudioContext ?? null;
    if (!Ctor) return true;
    const ctx: AudioContext = ((window as any).__ttAudioCtx ??= new Ctor());
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        /* precisa de um toque do usuário */
      }
    }
    return ctx.state !== "suspended";
  };

  let speakChain: Promise<void> = Promise.resolve();

  const doSpeak = (language: string, text: string, utteranceId?: string) => {
    speakChain = speakChain.then(
      () =>
        new Promise<void>((resolve) => {
          opts.onSpeakingChange?.(true);
          if (utteranceId) opts.onPlaybackStarted?.(utteranceId);
          getSynth(language).speakTextAsync(
            text,
            () => {
              opts.onSpeakingChange?.(false);
              resolve();
            },
            () => {
              // Falha de reprodução não encerra nem trava a conversa.
              opts.onSpeakingChange?.(false);
              blocked = true;
              opts.onPlaybackBlocked?.(true);
              resolve();
            },
          );
        }),
    );
  };

  const speak = (language: string, text: string, utteranceId?: string) => {
    void audioReady().then((ok) => {
      if (!ok) {
        blocked = true;
        opts.onPlaybackBlocked?.(true);
        pending.push({ language, text, utteranceId });
        return;
      }
      if (blocked) {
        blocked = false;
        opts.onPlaybackBlocked?.(false);
      }
      doSpeak(language, text, utteranceId);
    });
  };

  const unlockAudio = async () => {
    const ok = await audioReady();
    if (!ok) return;
    blocked = false;
    opts.onPlaybackBlocked?.(false);
    const queued = pending.splice(0, pending.length);
    for (const item of queued) doSpeak(item.language, item.text, item.utteranceId);
  };

  recognizer.sessionStarted = () => opts.onStatus("connected");
  recognizer.sessionStopped = () => opts.onStatus("ended");

  recognizer.recognizing = (_s, e) => {
    if (!listening) return;
    if (e.result.text) opts.onPartial(e.result.text);
  };

  recognizer.recognized = (_s, e) => {
    // Continua valendo durante a espera pelo resultado final do turno.
    if (!listening && !awaitingFinal) return;
    if (e.result.reason !== sdk.ResultReason.TranslatedSpeech) return;
    const original = e.result.text?.trim();
    if (!original) return;

    const translated = e.result.translations.get(shortCode(peerLanguage));
    if (!translated) return;

    opts.onPartial("");
    opts.onLine({
      fromLanguage: myLanguage,
      toLanguage: peerLanguage,
      original,
      translated,
    });

    if (awaitingFinal) resolveAwaiting();
  };

  recognizer.canceled = (_s, e) => {
    if (e.reason === sdk.CancellationReason.Error) {
      // Erro técnico permanece apenas no console, sanitizado.
      console.warn("[interpreter] canceled", e.errorCode);
      opts.onStatus("error");
      opts.onError("Não foi possível manter a tradução. Tente novamente.");
    } else {
      opts.onStatus("ended");
    }
    if (awaitingFinal) resolveAwaiting();
  };

  opts.onStatus("connecting");

  await new Promise<void>((resolve, reject) => {
    recognizer.startContinuousRecognitionAsync(
      () => resolve(),
      (err) => {
        console.warn("[interpreter] start failed", String(err).slice(0, 120));
        reject(new Error("Não foi possível iniciar a tradução neste momento. Tente novamente."));
      },
    );
  });

  return {
    speak,
    unlockAudio,
    startTurn: () => {
      // Um novo turno cancela qualquer espera pendente do turno anterior.
      if (awaitingFinal) resolveAwaiting();
      listening = true;
    },
    finishTurn: () =>
      new Promise<void>((resolve) => {
        if (!listening) {
          resolve();
          return;
        }
        awaitingFinal = resolve;
        awaitingTimer = setTimeout(() => resolveAwaiting(), FINAL_RESULT_GRACE_MS);
      }),
    stop: async () => {
      if (awaitingFinal) resolveAwaiting();
      await new Promise<void>((resolve) => {
        recognizer.stopContinuousRecognitionAsync(
          () => resolve(),
          () => resolve(),
        );
      });
      recognizer.close();
      for (const s of synths.values()) s.close();
      synths.clear();
      opts.onStatus("ended");
    },
  };
}
