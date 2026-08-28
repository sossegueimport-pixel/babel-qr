// Motor de tradução em tempo real (executa apenas no navegador).
// Usa o Azure Speech com identificação contínua de idioma e tradução
// speech-to-speech. Nenhuma credencial permanente chega aqui: apenas um
// token temporário emitido pelo servidor.
import { getLanguage, shortCode } from "./languages";

export interface InterpreterHandlers {
  onStatus: (status: "connecting" | "connected" | "reconnecting" | "ended" | "error") => void;
  onPartial: (text: string) => void;
  onLine: (line: { fromLanguage: string; toLanguage: string; original: string; translated: string }) => void;
  onError: (friendlyMessage: string) => void;
  onSpeakingChange?: (speaking: boolean) => void;
}

export interface InterpreterOptions extends InterpreterHandlers {
  token: string;
  region: string;
  languageA: string;
  languageB: string;
}

export interface InterpreterSession {
  stop: () => Promise<void>;
}

export async function startInterpreter(opts: InterpreterOptions): Promise<InterpreterSession> {
  const sdk = await import("microsoft-cognitiveservices-speech-sdk");
  const { token, region, languageA, languageB } = opts;

  const config = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
  config.addTargetLanguage(shortCode(languageA));
  config.addTargetLanguage(shortCode(languageB));
  config.setProperty(sdk.PropertyId.SpeechServiceConnection_LanguageIdMode, "Continuous");
  config.setProfanity(sdk.ProfanityOption.Raw);

  const autoDetect = sdk.AutoDetectSourceLanguageConfig.fromLanguages([languageA, languageB]);
  const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
  const recognizer = sdk.TranslationRecognizer.FromConfig(config, autoDetect, audioConfig);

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
    if (e.result.text) opts.onPartial(e.result.text);
  };

  recognizer.recognized = (_s, e) => {
    if (e.result.reason !== sdk.ResultReason.TranslatedSpeech) return;
    const original = e.result.text?.trim();
    if (!original) return;

    const detectedRaw =
      e.result.properties?.getProperty(sdk.PropertyId.SpeechServiceConnection_AutoDetectSourceLanguageResult) ??
      languageA;
    const detected = detectedRaw.toLowerCase().startsWith(shortCode(languageB).toLowerCase())
      ? languageB
      : languageA;
    const target = detected === languageA ? languageB : languageA;

    const translated = e.result.translations.get(shortCode(target));
    if (!translated) return;

    opts.onPartial("");
    opts.onLine({ fromLanguage: detected, toLanguage: target, original, translated });
    speak(target, translated);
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
