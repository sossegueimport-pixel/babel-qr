// Motor de mensagens de voz traduzidas (executa apenas no navegador).
//
// O atendimento NÃO é uma ligação contínua. Cada mensagem de voz é:
//   gravar (local) → revisar (local) → ENVIAR → ACK do servidor →
//   traduzir (Azure Speech, só agora) → entrega → fila → reprodução.
//
// Regras desta camada:
// - gravação e revisão são 100% locais: nenhum byte vai ao Azure;
// - o provedor só é chamado por `translateClip`, depois do ACK;
// - a reprodução termina quando o áudio REALMENTE termina (evento `ended`),
//   nunca quando a síntese termina — é isso que impede sobreposição;
// - o microfone só captura durante a gravação (track desabilitada fora dela).
// Nenhuma credencial permanente chega aqui: apenas token temporário.
import { getLanguage, shortCode } from "./languages";

const TARGET_RATE = 16000;
export const MAX_RECORDING_MS = 60_000;

// ---------------------------------------------------------------------------
// Gravação local
// ---------------------------------------------------------------------------

export interface RecordedClip {
  pcm: Int16Array; // 16 kHz mono
  durationMs: number;
  /** Blob WAV para revisão local ("Ouvir"). */
  wav: Blob;
}

export interface Recorder {
  stop: () => RecordedClip;
  cancel: () => void;
}

function audioCtor(): typeof AudioContext | null {
  return (window as any).AudioContext ?? (window as any).webkitAudioContext ?? null;
}

function downsample(chunks: Float32Array[], fromRate: number): Int16Array {
  const total = chunks.reduce((a, c) => a + c.length, 0);
  const merged = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    merged.set(c, o);
    o += c.length;
  }
  const ratio = fromRate / TARGET_RATE;
  const outLen = Math.floor(total / ratio);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(total, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += merged[j]!;
    const v = Math.max(-1, Math.min(1, sum / Math.max(1, end - start)));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return out;
}

export function pcmToWav(pcm: Int16Array, rate = TARGET_RATE): Blob {
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  new Int16Array(buf, 44).set(pcm);
  return new Blob([buf], { type: "audio/wav" });
}

/** Começa a gravar a partir do microfone já autorizado. Tudo fica no aparelho. */
export function startRecording(stream: MediaStream): Recorder {
  const Ctor = audioCtor();
  if (!Ctor) throw new Error("Este navegador não permite gravar áudio.");
  const ctx = new Ctor();
  stream.getAudioTracks().forEach((t) => (t.enabled = true));
  const source = ctx.createMediaStreamSource(stream);
  const node = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  const startedAt = performance.now();
  node.onaudioprocess = (e) => {
    if (performance.now() - startedAt > MAX_RECORDING_MS) return;
    chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  };
  source.connect(node);
  node.connect(ctx.destination);

  const teardown = () => {
    try {
      source.disconnect();
      node.disconnect();
    } catch {
      /* ignora */
    }
    // Fora da gravação o microfone não captura (proteção contra eco).
    stream.getAudioTracks().forEach((t) => (t.enabled = false));
    void ctx.close().catch(() => undefined);
  };

  return {
    stop: () => {
      const rate = ctx.sampleRate;
      teardown();
      const pcm = downsample(chunks, rate);
      const durationMs = Math.round((pcm.length / TARGET_RATE) * 1000);
      return { pcm, durationMs, wav: pcmToWav(pcm) };
    },
    cancel: teardown,
  };
}

// ---------------------------------------------------------------------------
// Tradução + reprodução
// ---------------------------------------------------------------------------

export interface Credential {
  token: string;
  region: string;
}

export interface VoiceEngine {
  /** Chama o provedor. Só pode ser usado após o ACK do servidor. */
  translateClip: (pcm: Int16Array, from: string, to: string) => Promise<{ original: string; translated: string }>;
  /** Sintetiza e reproduz; resolve quando o áudio TERMINA de tocar. */
  play: (language: string, text: string) => Promise<"played" | "blocked" | "failed">;
  /** Libera o som a partir de um toque do usuário. */
  unlockAudio: () => Promise<void>;
  close: () => void;
}

const TOKEN_TTL_MS = 8 * 60_000;

export async function createVoiceEngine(getCredential: () => Promise<Credential>): Promise<VoiceEngine> {
  const sdk = await import("microsoft-cognitiveservices-speech-sdk");
  let cached: { cred: Credential; at: number } | null = null;
  const cred = async () => {
    if (!cached || Date.now() - cached.at > TOKEN_TTL_MS) {
      cached = { cred: await getCredential(), at: Date.now() };
    }
    return cached.cred;
  };

  const translateClip = async (pcm: Int16Array, from: string, to: string) => {
    const { token, region } = await cred();
    const config = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
    config.speechRecognitionLanguage = from;
    config.addTargetLanguage(shortCode(to));
    config.setProfanity(sdk.ProfanityOption.Raw);
    const format = sdk.AudioStreamFormat.getWaveFormatPCM(TARGET_RATE, 16, 1);
    const push = sdk.AudioInputStream.createPushStream(format);
    push.write(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) as ArrayBuffer);
    push.close();
    const recognizer = new sdk.TranslationRecognizer(config, sdk.AudioConfig.fromStreamInput(push));
    const originals: string[] = [];
    const translations: string[] = [];
    try {
      await new Promise<void>((resolve, reject) => {
        let failed = false;
        recognizer.recognized = (_s, e) => {
          if (e.result.reason !== sdk.ResultReason.TranslatedSpeech) return;
          const o = e.result.text?.trim();
          const t = e.result.translations.get(shortCode(to))?.trim();
          if (o && t) {
            originals.push(o);
            translations.push(t);
          }
        };
        recognizer.canceled = (_s, e) => {
          if (e.reason === sdk.CancellationReason.Error) {
            failed = true;
            console.warn("[voice] translate canceled", e.errorCode);
            reject(new Error("translation_failed"));
          }
        };
        recognizer.sessionStopped = () => {
          if (!failed) resolve();
        };
        recognizer.startContinuousRecognitionAsync(
          () => undefined,
          (err) => reject(new Error(String(err).slice(0, 120))),
        );
      });
    } finally {
      await new Promise<void>((r) => recognizer.stopContinuousRecognitionAsync(() => r(), () => r()));
      recognizer.close();
    }
    return { original: originals.join(" "), translated: translations.join(" ") };
  };

  const unlockAudio = async () => {
    const Ctor = audioCtor();
    if (!Ctor) return;
    const ctx: AudioContext = ((window as any).__ttAudioCtx ??= new Ctor());
    if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
  };

  // Um único elemento de áudio por aparelho: fisicamente impossível tocar dois.
  const audioEl = new Audio();
  audioEl.preload = "auto";

  const play = async (language: string, text: string) => {
    let data: ArrayBuffer;
    try {
      const { token, region } = await cred();
      const sc = sdk.SpeechConfig.fromAuthorizationToken(token, region);
      sc.speechSynthesisVoiceName = getLanguage(language).voice;
      sc.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
      const synth = new sdk.SpeechSynthesizer(sc, null as unknown as undefined);
      data = await new Promise<ArrayBuffer>((resolve, reject) =>
        synth.speakTextAsync(
          text,
          (r) => {
            synth.close();
            if (r.reason === sdk.ResultReason.SynthesizingAudioCompleted) resolve(r.audioData);
            else reject(new Error("synth_failed"));
          },
          (err) => {
            synth.close();
            reject(new Error(String(err).slice(0, 120)));
          },
        ),
      );
    } catch {
      return "failed" as const;
    }
    const url = URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
    try {
      audioEl.src = url;
      await audioEl.play();
    } catch (e) {
      URL.revokeObjectURL(url);
      return e instanceof DOMException && e.name === "NotAllowedError" ? ("blocked" as const) : ("failed" as const);
    }
    return new Promise<"played" | "failed">((resolve) => {
      const done = (r: "played" | "failed") => {
        audioEl.onended = null;
        audioEl.onerror = null;
        URL.revokeObjectURL(url);
        resolve(r);
      };
      audioEl.onended = () => done("played");
      audioEl.onerror = () => done("failed");
    });
  };

  return {
    translateClip,
    play,
    unlockAudio,
    close: () => {
      audioEl.pause();
      audioEl.src = "";
    },
  };
}
