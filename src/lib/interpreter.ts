// Motor de tradução em tempo real (executa apenas no navegador).
// Cada aparelho reconhece SOMENTE a voz de quem o segura (myLanguage) e
// entrega o texto já traduzido para o idioma do outro lado (peerLanguage).
// O áudio traduzido é falado no aparelho de quem OUVE, nunca no de quem fala.
// Nenhuma credencial permanente chega aqui: apenas um token temporário.
import { getLanguage, shortCode } from "./languages";

export interface InterpreterHandlers {
  onStatus: (status: "connecting" | "connected" | "reconnecting" | "ended" | "error") => void;
  onPartial: (text: string) => void;
  /** Frase reconhecida localmente e já traduzida para o idioma do outro lado. */
  onLine: (line: { fromLanguage: string; toLanguage: string; original: string; translated: string }) => void;
  onError: (friendlyMessage: string) => void;
  onSpeakingChange?: (speaking: boolean) => void;
}

export interface InterpreterOptions extends InterpreterHandlers {
  token: string;
  region: string;
  /** Idioma de quem está usando ESTE aparelho. */
  myLanguage: string;
  /** Idioma da pessoa do outro aparelho. */
  peerLanguage: string;
}

export interface InterpreterSession {
  stop: () => Promise<void>;
  /** Fala em voz alta um texto recebido do outro aparelho. */
  speak: (language: string, text: string) => void;
  /**
   * Gate do turno de fala: quando false, resultados do reconhecimento são
   * descartados (a captura continua para retomada instantânea do próximo
   * turno — uma única sessão Azure por conversa, nunca uma chamada por frase).
   */
  setListening: (listening: boolean) => void;
}

export async function startInterpreter(opts: InterpreterOptions): Promise<InterpreterSession> {
  const sdk = await import("microsoft-cognitiveservices-speech-sdk");
  const { token, region, myLanguage, peerLanguage } = opts;

  const config = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
  config.speechRecognitionLanguage = myLanguage;
  config.addTargetLanguage(shortCode(peerLanguage));
  config.setProfanity(sdk.ProfanityOption.Raw);

  const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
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
  let speakChain: Promise<void> = Promise.resolve();
  const speak = (language: string, text: string) => {
    speakChain = speakChain.then(
      () =>
        new Promise<void>((resolve) => {
          opts.onSpeakingChange?.(true);
          getSynth(language).speakTextAsync(
            text,
            () => {
              opts.onSpeakingChange?.(false);
              resolve();
            },
            () => {
              opts.onSpeakingChange?.(false);
              resolve();
            },
          );
        }),
    );
  };

  recognizer.sessionStarted = () => opts.onStatus("connected");
  recognizer.sessionStopped = () => opts.onStatus("ended");

  recognizer.recognizing = (_s, e) => {
    if (!listening) return;
    if (e.result.text) opts.onPartial(e.result.text);
  };

  recognizer.recognized = (_s, e) => {
    if (!listening) return;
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
    setListening: (on: boolean) => {
      listening = on;
      if (!on) opts.onPartial("");
    },
    stop: async () => {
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
