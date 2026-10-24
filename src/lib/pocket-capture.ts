// Escuta contínua do intérprete de bolso (somente navegador).
// Detecta início/fim de fala por energia + pausa; o servidor decide se a frase
// terminou de verdade. Durante a reprodução o microfone fica pausado (sem eco).
import { pcmToWav } from "./interpreter";

const RATE = 16000;
const END_SILENCE_MS = 900;
const PREROLL_MS = 300;
const MAX_SEGMENT_MS = 28_000;

export interface Segment {
  pcm: Int16Array;
  durationMs: number;
}

export interface Listener {
  setPaused: (p: boolean) => void;
  stop: () => void;
}

function toInt16(f: Float32Array[], fromRate: number): Int16Array {
  const total = f.reduce((a, c) => a + c.length, 0);
  const ratio = fromRate / RATE;
  const out = new Int16Array(Math.floor(total / ratio));
  const merged = new Float32Array(total);
  let o = 0;
  for (const c of f) {
    merged.set(c, o);
    o += c.length;
  }
  for (let i = 0; i < out.length; i++) {
    const v = Math.max(-1, Math.min(1, merged[Math.floor(i * ratio)]!));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return out;
}

export function concatPcm(a: Int16Array, b: Int16Array): Int16Array {
  const out = new Int16Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

export async function startListening(
  onSegment: (s: Segment) => void,
  onLevel: (speaking: boolean) => void,
): Promise<Listener> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const Ctor = (window as any).AudioContext ?? (window as any).webkitAudioContext;
  const ctx: AudioContext = new Ctor();
  const source = ctx.createMediaStreamSource(stream);
  const node = ctx.createScriptProcessor(2048, 1, 1);
  const chunkMs = (2048 / ctx.sampleRate) * 1000;
  let paused = false;
  let speaking = false;
  let silenceMs = 0;
  let speechMs = 0;
  let noise = 0.01;
  const pre: Float32Array[] = [];
  let seg: Float32Array[] = [];

  const flush = () => {
    if (speechMs > 350) {
      const pcm = toInt16(seg, ctx.sampleRate);
      onSegment({ pcm, durationMs: Math.round((pcm.length / RATE) * 1000) });
    }
    seg = [];
    speaking = false;
    silenceMs = 0;
    speechMs = 0;
    onLevel(false);
  };

  node.onaudioprocess = (e) => {
    if (paused) return;
    const data = new Float32Array(e.inputBuffer.getChannelData(0));
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i]! * data[i]!;
    const rms = Math.sqrt(sum / data.length);
    const threshold = Math.max(0.015, noise * 3);
    const loud = rms > threshold;
    if (!speaking) {
      noise = noise * 0.95 + rms * 0.05;
      pre.push(data);
      while (pre.length * chunkMs > PREROLL_MS) pre.shift();
      if (loud) {
        speaking = true;
        seg = [...pre];
        pre.length = 0;
        onLevel(true);
      }
      return;
    }
    seg.push(data);
    if (loud) {
      silenceMs = 0;
      speechMs += chunkMs;
    } else silenceMs += chunkMs;
    if (silenceMs >= END_SILENCE_MS || seg.length * chunkMs >= MAX_SEGMENT_MS) flush();
  };
  source.connect(node);
  node.connect(ctx.destination);

  return {
    setPaused: (p) => {
      paused = p;
      if (p) {
        seg = [];
        speaking = false;
        pre.length = 0;
        onLevel(false);
      }
    },
    stop: () => {
      try {
        source.disconnect();
        node.disconnect();
      } catch {
        /* ignora */
      }
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => undefined);
    },
  };
}

export async function pcmToBase64Wav(pcm: Int16Array): Promise<string> {
  const buf = new Uint8Array(await pcmToWav(pcm).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function playWavBase64(b64: string): Promise<void> {
  return new Promise((resolve) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    const a = new Audio(url);
    const done = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    a.onended = done;
    a.onerror = done;
    a.play().catch(done);
  });
}
