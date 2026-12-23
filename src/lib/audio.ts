import type { CountryId, TeacherVoiceId, VoiceTone } from "../types";

function cleanForSpeech(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, "")
    .replace(/[*#_`~>|\[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SpeakOptions {
  voice?: TeacherVoiceId;
  tone?: VoiceTone;
  countryId?: CountryId;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

const audioCache = new Map<string, { data: string; mimeType: string }>();
let sharedAudioCtx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentAudioEl: HTMLAudioElement | null = null;
let currentAbort: AbortController | null = null;
let requestSeq = 0;
let unlocked = false;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks Web Audio on the very first user tap (required by iOS Safari & Android Chrome).
 * Never touches window.speechSynthesis.
 */
export function unlockAudioEngine(): void {
  if (typeof window === "undefined") return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    if (!unlocked) {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      unlocked = true;
    }
  } catch {
    // ignore
  }
}

export function stopSpeaking(): void {
  requestSeq += 1;
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    } catch {
      // ignore
    }
    currentSource = null;
  }
  if (currentAudioEl) {
    try {
      currentAudioEl.onended = null;
      currentAudioEl.onerror = null;
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioEl = null;
  }
}

let activeRingStops: (() => void)[] = [];

export function stopPhoneRing(): void {
  activeRingStops.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
  activeRingStops = [];
}

export function playPhoneRing(durationMs = 1200): Promise<void> {
  unlockAudioEngine();
  stopPhoneRing();
  return new Promise((resolve) => {
    const ctx = getSharedAudioContext();
    if (!ctx) {
      window.setTimeout(resolve, durationMs);
      return;
    }
    try {
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sine";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(440, now);
      osc2.frequency.setValueAtTime(480, now);
      const len = Math.max(0.3, durationMs / 1000 - 0.1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
      gain.gain.setValueAtTime(0.11, now + len - 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + len);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + len + 0.02);
      osc2.stop(now + len + 0.02);

      const timer = window.setTimeout(() => {
        stopPhoneRing();
        resolve();
      }, durationMs);

      activeRingStops.push(() => {
        window.clearTimeout(timer);
        try {
          osc1.stop();
          osc2.stop();
          osc1.disconnect();
          osc2.disconnect();
        } catch {
          // ignore
        }
      });
    } catch {
      window.setTimeout(resolve, durationMs);
    }
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return window.btoa(binary);
}

/**
 * Downsamples Float32 PCM from any mobile hardware sample rate (44.1k / 48k / 16k)
 * directly to 16kHz signed 16-bit little-endian PCM required by Gemini Live API.
 */
export function downsampleToPcm16(
  input: Float32Array,
  inputSampleRate: number,
  targetRate = 16000
): Int16Array {
  if (inputSampleRate === targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = inputSampleRate / targetRate;
  const outLength = Math.round(input.length / ratio);
  const out = new Int16Array(outLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outLength) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i += 1) {
      accum += input[i];
      count += 1;
    }
    const sample = count > 0 ? Math.max(-1, Math.min(1, accum / count)) : 0;
    out[offsetResult] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return out;
}

/**
 * Decodes raw 24kHz little-endian 16-bit PCM bytes from Gemini Live API into Float32 samples.
 */
export function decodePcm24ToFloat32(base64Pcm: string): Float32Array {
  const bytes = base64ToUint8Array(base64Pcm);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const samples = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

/**
 * Decodes raw 24kHz little-endian 16-bit PCM bytes from Gemini Live API into an AudioBuffer.
 */
export function decodePcm24ToBuffer(ctx: AudioContext, base64Pcm: string): AudioBuffer {
  const channelData = decodePcm24ToFloat32(base64Pcm);
  const buffer = ctx.createBuffer(1, channelData.length, 24000);
  buffer.getChannelData(0).set(channelData);
  return buffer;
}

/**
 * Ordered, pre-buffered Audio Buffer Queue for seamless 24kHz PCM streaming playback.
 * Accumulates incoming chunks into contiguous AudioBuffers and waits for a small cushion
 * before starting playback so mobile network jitter never causes stuttering or clicks.
 */
export class SmoothAudioQueue {
  private readonly ctx: AudioContext;
  private readonly sampleRate = 24000;
  private readonly prebufferSamples: number;
  private pendingChunks: Float32Array[] = [];
  private pendingSampleCount = 0;
  private activeNodes: AudioBufferSourceNode[] = [];
  private nextStartTime = 0;
  private startedTurn = false;
  private flushTimer: number | null = null;
  private idleTimer: number | null = null;
  private readonly onSpeakingChange?: (speaking: boolean) => void;

  constructor(ctx: AudioContext, onSpeakingChange?: (speaking: boolean) => void, prebufferMs = 240) {
    this.ctx = ctx;
    this.onSpeakingChange = onSpeakingChange;
    this.prebufferSamples = Math.round((this.sampleRate * prebufferMs) / 1000);
    this.nextStartTime = ctx.currentTime;
  }

  enqueueBase64(base64Pcm: string): void {
    if (this.ctx.state === "closed") return;
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    const samples = decodePcm24ToFloat32(base64Pcm);
    if (samples.length === 0) return;

    this.pendingChunks.push(samples);
    this.pendingSampleCount += samples.length;

    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    if (!this.startedTurn) {
      if (this.pendingSampleCount >= this.prebufferSamples) {
        this.scheduleMerged();
      } else if (this.flushTimer === null) {
        this.flushTimer = window.setTimeout(() => {
          this.flushTimer = null;
          this.scheduleMerged();
        }, 180);
      }
    } else if (this.pendingSampleCount >= Math.round(this.sampleRate * 0.08)) {
      this.scheduleMerged();
    } else if (this.flushTimer === null) {
      this.flushTimer = window.setTimeout(() => {
        this.flushTimer = null;
        this.scheduleMerged();
      }, 90);
    }
  }

  flush(): void {
    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.pendingSampleCount > 0) {
      this.scheduleMerged();
    }
  }

  private scheduleMerged(): void {
    if (this.ctx.state === "closed" || this.pendingSampleCount === 0) return;
    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    const total = this.pendingSampleCount;
    const merged = new Float32Array(total);
    let offset = 0;
    for (const chunk of this.pendingChunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    this.pendingChunks = [];
    this.pendingSampleCount = 0;

    // Gentle 3ms fade on buffer edges when resuming from silence to prevent pops
    if (!this.startedTurn && merged.length > 72) {
      for (let i = 0; i < 72; i += 1) {
        merged[i] *= i / 72;
      }
    }

    const buffer = this.ctx.createBuffer(1, merged.length, this.sampleRate);
    buffer.getChannelData(0).set(merged);

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.ctx.destination);

    const now = this.ctx.currentTime;
    const leadCushion = this.startedTurn ? 0.06 : 0.1;
    const startAt = Math.max(now + leadCushion, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;
    this.startedTurn = true;

    this.activeNodes.push(src);
    this.onSpeakingChange?.(true);

    src.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== src);
      if (this.activeNodes.length === 0 && this.pendingSampleCount === 0) {
        if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
        this.idleTimer = window.setTimeout(() => {
          this.idleTimer = null;
          if (this.activeNodes.length === 0 && this.pendingSampleCount === 0) {
            this.startedTurn = false;
            this.onSpeakingChange?.(false);
          }
        }, 280);
      }
    };

    try {
      src.start(startAt);
    } catch {
      this.activeNodes = this.activeNodes.filter((n) => n !== src);
    }
  }

  clear(): void {
    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    this.pendingChunks = [];
    this.pendingSampleCount = 0;
    this.startedTurn = false;
    this.activeNodes.forEach((node) => {
      try {
        node.onended = null;
        node.stop();
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes = [];
    if (this.ctx.state !== "closed") {
      this.nextStartTime = this.ctx.currentTime;
    }
    this.onSpeakingChange?.(false);
  }
}

/**
 * Picks a MediaRecorder MIME type supported reliably across iOS Safari and Android Chrome.
 */
export function pickAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

async function playAudioBase64(
  base64: string,
  mimeType: string,
  mySeq: number,
  opts: SpeakOptions
): Promise<boolean> {
  if (mySeq !== requestSeq) return false;

  // Prefer Web Audio API for reliable mobile playback without autoplay hiccups
  const ctx = getSharedAudioContext();
  if (ctx) {
    try {
      if (ctx.state === "suspended") await ctx.resume();
      const bytes = base64ToUint8Array(base64);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const decoded = await ctx.decodeAudioData(copy.buffer);
      if (mySeq !== requestSeq) return false;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(ctx.destination);
      currentSource = source;
      source.onended = () => {
        if (currentSource === source) currentSource = null;
        opts.onEnd?.();
      };
      opts.onStart?.();
      source.start(0);
      return true;
    } catch {
      // Fall through to HTMLAudioElement below
    }
  }

  return new Promise<boolean>((resolve) => {
    if (mySeq !== requestSeq) {
      resolve(false);
      return;
    }
    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    currentAudioEl = audio;
    audio.onended = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      opts.onEnd?.();
    };
    audio.onerror = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      opts.onEnd?.();
      resolve(false);
    };
    opts.onStart?.();
    audio
      .play()
      .then(() => resolve(true))
      .catch(() => {
        if (currentAudioEl === audio) currentAudioEl = null;
        opts.onEnd?.();
        resolve(false);
      });
  });
}

/**
 * Plays real Gemini male voice audio ONLY (voice: Charon / Puck / Fenrir).
 * Zero window.speechSynthesis usage anywhere so the robotic mobile voice can never trigger.
 */
export async function speakHumanTeacher(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const cleaned = cleanForSpeech(text);
  if (!cleaned) {
    opts.onEnd?.();
    return false;
  }

  unlockAudioEngine();
  stopSpeaking();
  const mySeq = requestSeq;
  const voice: TeacherVoiceId = opts.voice || "Charon";
  const tone: VoiceTone = opts.tone || "hype";
  const cacheKey = `${voice}:${tone}:${opts.countryId || "egypt"}:${opts.lang || ""}:${cleaned.slice(0, 2200)}`;

  const cached = audioCache.get(cacheKey);
  if (cached) {
    return playAudioBase64(cached.data, cached.mimeType, mySeq, opts);
  }

  try {
    const controller = new AbortController();
    currentAbort = controller;
    const timer = window.setTimeout(() => controller.abort(), 14000);

    const res = await fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: cleaned.slice(0, 2200),
        voice,
        tone,
        countryId: opts.countryId,
        lang: opts.lang,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (mySeq !== requestSeq) return false;
    if (!res.ok) {
      opts.onEnd?.();
      return false;
    }

    const data = (await res.json()) as {
      audioBase64?: string | null;
      mimeType?: string;
    };

    if (!data?.audioBase64) {
      opts.onEnd?.();
      return false;
    }

    const mimeType = data.mimeType || "audio/wav";
    if (audioCache.size > 40) {
      const oldest = audioCache.keys().next().value;
      if (oldest) audioCache.delete(oldest);
    }
    audioCache.set(cacheKey, { data: data.audioBase64, mimeType });
    return playAudioBase64(data.audioBase64, mimeType, mySeq, opts);
  } catch {
    if (mySeq !== requestSeq) return false;
    opts.onEnd?.();
    return false;
  }
}

export function playTone(kind: "ok" | "err" | "tap"): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === "ok") {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === "err") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(155, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else {
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // ignore
  }
}

/**
 * Cheerful synthesized clapping & chime celebration for Kindergarten & Literacy activities.
 */
export function playClapCheer(): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;

    // 4 short rhythmic hand-clap noise bursts
    const clapTimes = [0, 0.14, 0.28, 0.42];
    clapTimes.forEach((offset) => {
      const length = Math.round(ctx.sampleRate * 0.07);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1400;
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now + offset);
      noise.stop(now + offset + 0.07);
    });

    // Happy rising triad chime
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + 0.06 * i);
      gain.gain.setValueAtTime(0.07, now + 0.06 * i);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06 * i + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.06 * i);
      osc.stop(now + 0.06 * i + 0.3);
    });
  } catch {
    // ignore
  }
}

/**
 * Crisp energetic game SFX (coin drop, victory fanfare, streak chime, gentle miss).
 */
export function playGameSfx(kind: "coin" | "streak" | "win" | "miss"): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    if (kind === "coin") {
      [987.77, 1318.51].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, now + idx * 0.07);
        g.gain.setValueAtTime(0.09, now + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.07);
        o.stop(now + idx * 0.07 + 0.24);
      });
    } else if (kind === "streak") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, now + idx * 0.055);
        g.gain.setValueAtTime(0.09, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.2);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.055);
        o.stop(now + idx * 0.055 + 0.22);
      });
    } else if (kind === "win") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sawtooth";
        const flt = ctx.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.value = 2400;
        o.frequency.setValueAtTime(f, now + idx * 0.09);
        g.gain.setValueAtTime(0.06, now + idx * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.42);
        o.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.09);
        o.stop(now + idx * 0.09 + 0.45);
      });
    } else {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(210, now);
      o.frequency.exponentialRampToValueAtTime(125, now + 0.2);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.24);
    }
  } catch {
    // ignore
  }
}

const WIN_CHEERS = [
  "عاش يا بطل!",
  "الله ينور عليك!",
  "ممتاز يا أسطورة!",
  "ركز قربت تكسب!",
  "برافو عليك، كمل كده!",
  "يا جامد، إجابة عسل!",
];
const MISS_CHEERS = [
  "ولا يهمك يا بطل، ركز في الجاية!",
  "قربت أوي! جرب السؤال اللي بعده!",
  "خد نفسك وركز، إنت قدها!",
];

let lastCheerAt = 0;

/**
 * Triggers real Egyptian male teacher encouragement voice inside games with smart throttling
 * so rapid answering feels lively and natural without overlapping spam.
 */
export function playTeacherCheer(
  kind: "win" | "miss" | "streak" | "bigwin",
  opts: { voice?: TeacherVoiceId; countryId?: CountryId; lang?: string; enabled?: boolean; force?: boolean } = {}
): void {
  if (opts.enabled === false) return;
  const now = Date.now();
  const minGap = opts.force ? 400 : kind === "bigwin" || kind === "streak" ? 1800 : 3200;
  if (now - lastCheerAt < minGap) return;
  lastCheerAt = now;

  const phrase =
    kind === "bigwin"
      ? "مليون مبروك يا بطل! كسبت التحدي ورفعت راسنا!"
      : kind === "streak"
        ? "الله ينور! سلسلة إجابات صح، ركز قربت تكسب!"
        : kind === "miss"
          ? MISS_CHEERS[Math.floor(Math.random() * MISS_CHEERS.length)]
          : WIN_CHEERS[Math.floor(Math.random() * WIN_CHEERS.length)];

  void speakHumanTeacher(phrase, {
    voice: opts.voice || "Charon",
    tone: "hype",
    countryId: opts.countryId || "egypt",
    lang: opts.lang || "ar-EG",
  });
}

export type RapBeatStyle = "oriental" | "trap" | "boombap";

/**
 * Real-time synthesized Hip-Hop & Egyptian Oriental Rap Beat Sequencer (Web Audio API).
 * Runs smoothly alongside the teacher's sung vocal track so Study Rap sounds like a REAL song!
 */
export class RapBeatEngine {
  private timer: number | null = null;
  private step = 0;
  private isPlaying = false;
  private bpm = 94;
  private style: RapBeatStyle = "oriental";
  private volume = 0.34;
  private masterGain: GainNode | null = null;
  private onStep?: (step: number) => void;

  setStyle(style: RapBeatStyle): void {
    this.style = style;
  }

  setBpm(bpm: number): void {
    this.bpm = Math.max(76, Math.min(120, bpm));
    if (this.isPlaying) {
      this.stopTimerOnly();
      this.startTimer();
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(0.85, vol));
    if (this.masterGain) {
      const ctx = getSharedAudioContext();
      if (ctx) this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.04);
    }
  }

  start(opts?: { style?: RapBeatStyle; bpm?: number; volume?: number; onStep?: (step: number) => void }): void {
    unlockAudioEngine();
    if (opts?.style) this.style = opts.style;
    if (opts?.bpm) this.bpm = opts.bpm;
    if (typeof opts?.volume === "number") this.volume = opts.volume;
    if (opts?.onStep) this.onStep = opts.onStep;

    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    if (!this.masterGain || this.masterGain.context !== ctx) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(ctx.destination);
    } else {
      this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.04);
    }

    this.stopTimerOnly();
    this.step = 0;
    this.isPlaying = true;
    this.triggerStep();
    this.startTimer();
  }

  private startTimer(): void {
    const sixteenthMs = (60 / this.bpm / 4) * 1000;
    this.timer = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.triggerStep();
    }, sixteenthMs);
  }

  private stopTimerOnly(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  stop(): void {
    this.isPlaying = false;
    this.stopTimerOnly();
    this.step = 0;
  }

  private triggerStep(): void {
    const ctx = getSharedAudioContext();
    if (!ctx || !this.masterGain) return;
    const s = this.step % 16;
    const now = ctx.currentTime;
    this.onStep?.(s);

    // Kick patterns per style
    const kicks =
      this.style === "oriental"
        ? [0, 3, 6, 8, 10, 14]
        : this.style === "trap"
          ? [0, 6, 10, 11]
          : [0, 7, 8, 10];
    if (kicks.includes(s)) this.playKick(ctx, now, s === 0 ? 0.95 : 0.72);

    // Snare / Clap
    const snares = this.style === "oriental" ? [4, 12] : [4, 12];
    if (snares.includes(s)) this.playSnare(ctx, now);

    // Hi-hat groove
    const hats =
      this.style === "trap"
        ? [0, 2, 4, 5, 6, 8, 10, 12, 13, 14, 15]
        : [0, 2, 4, 6, 8, 10, 12, 14];
    if (hats.includes(s)) this.playHat(ctx, now, s % 4 === 2 ? 0.25 : 0.14);

    // Bass & melodic hook (Hijaz / Arabic minor vibe for oriental!)
    const bassNotes: Record<number, number> =
      this.style === "oriental"
        ? { 0: 73.42, 3: 73.42, 6: 77.78, 8: 92.5, 10: 82.41, 14: 73.42 }
        : this.style === "trap"
          ? { 0: 55, 6: 55, 10: 65.41, 14: 49 }
          : { 0: 65.41, 6: 73.42, 8: 65.41, 12: 58.27 };
    const bassFreq = bassNotes[s];
    if (bassFreq) this.playBass(ctx, now, bassFreq);

    if (this.style === "oriental") {
      // Catchy Maqam Hijaz synth pluck riff (D, Eb, F#, G, A)
      const riff: Record<number, number> = {
        0: 293.66,
        2: 311.13,
        4: 369.99,
        6: 392.0,
        8: 440.0,
        10: 392.0,
        12: 369.99,
        14: 311.13,
      };
      if (riff[s]) this.playPluck(ctx, now, riff[s]);
    } else if (this.style === "trap" && (s === 0 || s === 4 || s === 8 || s === 12)) {
      const notes = [220, 261.63, 246.94, 196];
      this.playPluck(ctx, now, notes[s / 4]);
    }

    this.step = (this.step + 1) % 16;
  }

  private playKick(ctx: AudioContext, t: number, amp: number): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g);
    g.connect(this.masterGain!);
    o.start(t);
    o.stop(t + 0.26);
  }

  private playSnare(ctx: AudioContext, t: number): void {
    const len = Math.round(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "highpass";
    flt.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain!);
    src.start(t);
    src.stop(t + 0.13);
  }

  private playHat(ctx: AudioContext, t: number, amp: number): void {
    const len = Math.round(ctx.sampleRate * 0.04);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "highpass";
    flt.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain!);
    src.start(t);
    src.stop(t + 0.05);
  }

  private playBass(ctx: AudioContext, t: number, freq: number): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g);
    g.connect(this.masterGain!);
    o.start(t);
    o.stop(t + 0.27);
  }

  private playPluck(ctx: AudioContext, t: number, freq: number): void {
    const o = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(freq, t);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1900, t);
    flt.frequency.exponentialRampToValueAtTime(420, t + 0.18);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain!);
    o.start(t);
    o.stop(t + 0.22);
  }
}

/**
 * Plays a sung rap vocal WAV base64 from /api/ai/rap-audio via Web Audio.
 */
export async function playRapVocalBase64(
  base64: string,
  mimeType: string,
  opts: { onStart?: () => void; onEnd?: () => void } = {}
): Promise<boolean> {
  unlockAudioEngine();
  stopSpeaking();
  const mySeq = requestSeq;
  return playAudioBase64(base64, mimeType, mySeq, opts);
}

/**
 * Detects restricted in-app browsers (Facebook, Instagram, TikTok, Messenger, Snapchat, etc.)
 * or browsers that do not expose getUserMedia directly.
 */
export function isInAppOrRestrictedBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  if (!navigator.mediaDevices?.getUserMedia) return true;
  const ua = navigator.userAgent || "";
  return /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|Bytedance|Snapchat|Twitter/i.test(ua);
}

/**
 * Builds a safe external Chrome URL (Android intent link or regular HTTPS URL on iOS/desktop).
 */
export function buildOpenInChromeUrl(): string {
  if (typeof window === "undefined") return "https://www.google.com";
  const href = window.location.href;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/Android/i.test(ua)) {
    const clean = href.replace(/^https?:\/\//i, "");
    return `intent://${clean}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
  }
  return href;
}

/**
 * Maps browser microphone/getUserMedia failures to gentle, encouraging Egyptian Arabic hints.
 */
export function describeMicrophoneError(err: unknown): string {
  const name =
    err instanceof DOMException
      ? err.name
      : err && typeof err === "object" && "name" in err
        ? String((err as { name?: unknown }).name || "")
        : "";

  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "اضغط «سماح / Allow» لما يظهرلك طلب المايك عشان تتكلم بصوتك، أو اكتب سؤالك براحتك هنا.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "مش لاقيين مايك شغّال حالياً على جهازك — تقدر تكتب سؤالك وهيرد عليك المستر فوراً.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "المايك مشغول في تطبيق تاني دلوقتي — اقفله وجرّب تاني أو اكتب سؤالك.";
  }
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return "افتح التطبيق في متصفح Chrome لتشغيل الصوت والمايك، أو اكتب سؤالك مباشرة.";
  }
  return "جرّب الضغط على المايك مرة تانية أو اكتب سؤالك والمستر هيرد عليك فوراً.";
}

/**
 * Plays a realistic soft phone ringtone (~1.1s) before the teacher picks up the call.
 */
export function playPhoneRingtone(): Promise<void> {
  return new Promise((resolve) => {
    unlockAudioEngine();
    const ctx = getSharedAudioContext();
    if (!ctx) {
      window.setTimeout(resolve, 900);
      return;
    }
    try {
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;
      const bursts = [
        { start: 0, dur: 0.42 },
        { start: 0.56, dur: 0.42 },
      ];
      bursts.forEach(({ start, dur }) => {
        [440, 480].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + start);
          gain.gain.setValueAtTime(0.001, now + start);
          gain.gain.linearRampToValueAtTime(0.065, now + start + 0.03);
          gain.gain.setValueAtTime(0.065, now + start + dur - 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + start);
          osc.stop(now + start + dur + 0.02);
        });
      });
      window.setTimeout(resolve, 1100);
    } catch {
      window.setTimeout(resolve, 900);
    }
  });
}

