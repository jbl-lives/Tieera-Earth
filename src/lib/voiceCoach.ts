import type { CoachVoiceName, CoachVoiceSelection } from '../types';
import { audioEngine } from './audioEngine';

const BROWSER_CACHE_NAME = 'tierra-voice-coach-v1';
const API_BASE_URL =
  ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '')
    .trim()
    .replace(/\/$/, '');

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (
    window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean };
    }
  ).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export interface VoicePlaybackResult {
  ok: boolean;
  error?: string;
  isRateLimit?: boolean;
}

export interface VoicePreloadResult {
  ok: boolean;
  loadedCount: number;
  totalCount: number;
  error?: string;
  isRateLimit?: boolean;
}

interface CachedClip {
  buffer: AudioBuffer;
  blobUrl: string;
}

class VoiceApiError extends Error {
  public readonly isRateLimit: boolean;
  constructor(message: string, isRateLimit = false) {
    super(message);
    this.isRateLimit = isRateLimit;
  }
}

/**
 * Reliable breathing voice coach supporting both:
 * 1. Natural AI voices powered by server-side Gemini 3.8 TTS (/api/tts) with
 *    shared AudioContext + HTMLAudioElement fallback and persistent Cache API storage.
 * 2. Web Speech API (SpeechSynthesisUtterance) Device Voice with asynchronous
 *    voiceschanged loading, user-gesture priming, Chromium cancel/GC race protection,
 *    and automatic default-voice fallback if a chosen voice fails to start.
 */
class VoiceCoachService {
  private clipCache = new Map<string, CachedClip>();
  private inflight = new Map<string, Promise<CachedClip>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;

  // Web Speech API state
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private activeUtterances = new Set<SpeechSynthesisUtterance>();
  private deviceSpeakTimer: number | null = null;
  private speechWatchdogTimer: number | null = null;
  private speechPrimed = false;
  private voicesListenerAttached = false;

  private playToken = 0;

  constructor() {
    this.initSpeechVoices();
  }

  private initSpeechVoices(): void {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      this.voicesListenerAttached
    ) {
      return;
    }

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      } catch {
        // Ignore browser voice enumeration errors
      }
    };

    loadVoices();

    try {
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
      this.voicesListenerAttached = true;
    } catch {
      // Ignore listener attachment issues
    }
  }

  private getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return [];
    }
    try {
      const live = window.speechSynthesis.getVoices();
      if (live && live.length > 0) {
        this.cachedVoices = live;
        return live;
      }
    } catch {
      // Fall back to cached list
    }
    return this.cachedVoices;
  }

  /**
   * Selects a warm, reliable local English voice first (localService voices avoid
   * silent hangs that remote network TTS voices can hit in sandboxed iframes).
   */
  private pickBestDeviceVoice(): SpeechSynthesisVoice | null {
    const voices = this.getAvailableVoices();
    if (voices.length === 0) return null;

    const isEnglish = (v: SpeechSynthesisVoice) =>
      v.lang.toLowerCase().startsWith('en');

    const preferredName =
      /samantha|serena|karen|moira|tessa|ava|allison|nicky|daniel|arthur|aria|jenny|guy|natural|enhanced/i;

    return (
      voices.find((v) => v.localService && isEnglish(v) && preferredName.test(v.name)) ||
      voices.find((v) => v.localService && isEnglish(v) && v.default) ||
      voices.find((v) => v.localService && isEnglish(v)) ||
      voices.find((v) => isEnglish(v) && v.default) ||
      voices.find((v) => isEnglish(v)) ||
      voices.find((v) => v.default) ||
      null
    );
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const ctx = audioEngine.getSharedContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * Call synchronously inside a click/tap gesture before any async awaits
   * so iOS Safari, Android Chrome, and desktop browsers permit Web Audio and
   * Web Speech API playback. Pass primeSpeech=false when you are about to speak
   * a real SpeechSynthesisUtterance synchronously in the exact same click handler.
   */
  public unlock(primeSpeech = true): void {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore unlock restrictions
      }
    }

    this.initSpeechVoices();

    if (
      primeSpeech &&
      !this.speechPrimed &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      try {
        const synth = window.speechSynthesis;
        this.getAvailableVoices();
        if (!synth.speaking && !synth.pending) {
          const primer = new SpeechSynthesisUtterance('');
          primer.lang = 'en-US';
          primer.volume = 0;
          primer.rate = 10;
          this.activeUtterances.add(primer);
          const cleanup = () => this.activeUtterances.delete(primer);
          primer.onend = cleanup;
          primer.onerror = cleanup;
          if (synth.paused) synth.resume();
          synth.speak(primer);
        }
        this.speechPrimed = true;
      } catch {
        // Ignore priming restrictions
      }
    }
  }

  private getKey(text: string, voiceName: CoachVoiceName): string {
    return `${voiceName}::${text}`;
  }

  private getCacheRequestUrl(key: string): string {
    return `${window.location.origin}/__tierra_tts_cache__/${encodeURIComponent(
      key
    )}`;
  }

  public hasCached(text: string, voice: CoachVoiceSelection): boolean {
    if (voice === 'device') return true;
    return this.clipCache.has(this.getKey(text, voice));
  }

  /**
   * Defaults to offline Device Voice inside a standalone Capacitor Android APK
   * when no remote VITE_API_BASE_URL backend is configured.
   */
  public getRecommendedDefaultVoice(): CoachVoiceSelection {
    if (isCapacitorNative() && !API_BASE_URL) {
      return 'device';
    }
    return 'Kore';
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Trims dead leading silence (> 35ms) so spoken cues land right on beat
   * with the visual breath expansion and subtle haptic pulse.
   */
  private trimLeadingSilence(
    ctx: AudioContext,
    buffer: AudioBuffer
  ): AudioBuffer {
    const channelData = buffer.getChannelData(0);
    const threshold = 0.0055; // ~ -45 dB
    let firstActiveSample = 0;

    for (let i = 0; i < channelData.length; i++) {
      if (Math.abs(channelData[i]) > threshold) {
        firstActiveSample = i;
        break;
      }
    }

    const padSamples = Math.floor(buffer.sampleRate * 0.015);
    const trimStart = Math.max(0, firstActiveSample - padSamples);

    if (trimStart < Math.floor(buffer.sampleRate * 0.035)) {
      return buffer;
    }

    const newLength = buffer.length - trimStart;
    if (newLength <= Math.floor(buffer.sampleRate * 0.1)) {
      return buffer;
    }

    const trimmed = ctx.createBuffer(
      buffer.numberOfChannels,
      newLength,
      buffer.sampleRate
    );
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const src = buffer.getChannelData(ch);
      trimmed.getChannelData(ch).set(src.subarray(trimStart));
    }
    return trimmed;
  }

  private async readFromBrowserCache(key: string): Promise<ArrayBuffer | null> {
    if (typeof window === 'undefined' || !('caches' in window)) return null;
    try {
      const cache = await window.caches.open(BROWSER_CACHE_NAME);
      const match = await cache.match(this.getCacheRequestUrl(key));
      if (!match) return null;
      return await match.arrayBuffer();
    } catch {
      return null;
    }
  }

  private async writeToBrowserCache(
    key: string,
    arrayBuffer: ArrayBuffer
  ): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      const cache = await window.caches.open(BROWSER_CACHE_NAME);
      const response = new Response(arrayBuffer.slice(0), {
        headers: { 'Content-Type': 'audio/wav' },
      });
      await cache.put(this.getCacheRequestUrl(key), response);
    } catch {
      // Ignore Cache API quota/privacy restrictions
    }
  }

  public async fetchAndDecode(
    text: string,
    voiceName: CoachVoiceName
  ): Promise<CachedClip> {
    const key = this.getKey(text, voiceName);
    const cached = this.clipCache.get(key);
    if (cached) return cached;

    const existing = this.inflight.get(key);
    if (existing) return existing;

    const task = (async () => {
      const ctx = this.ensureContext();
      if (!ctx) {
        throw new Error('Audio playback is not supported in this browser.');
      }

      let wavBuffer = await this.readFromBrowserCache(key);

      if (!wavBuffer) {
        if (isCapacitorNative() && !API_BASE_URL) {
          throw new VoiceApiError(
            'AI voices need a hosted backend URL (VITE_API_BASE_URL) in standalone Android builds. Switch to Device Voice for offline coaching.',
            false
          );
        }

        const response = await fetch(`${API_BASE_URL}/api/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voiceName }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          audioBase64?: string;
          error?: string;
          code?: string;
        };

        if (!response.ok || !payload.audioBase64) {
          const isRateLimit =
            response.status === 429 || payload.code === 'RATE_LIMIT';
          throw new VoiceApiError(
            payload.error || 'Unable to load natural voice coaching audio.',
            isRateLimit
          );
        }

        wavBuffer = this.base64ToArrayBuffer(payload.audioBase64);
        void this.writeToBrowserCache(key, wavBuffer);
      }

      const decoded = await ctx.decodeAudioData(wavBuffer.slice(0));
      const cleanBuffer = this.trimLeadingSilence(ctx, decoded);
      const blobUrl = URL.createObjectURL(
        new Blob([wavBuffer.slice(0)], { type: 'audio/wav' })
      );
      const clip: CachedClip = { buffer: cleanBuffer, blobUrl };
      this.clipCache.set(key, clip);
      return clip;
    })();

    this.inflight.set(key, task);
    try {
      return await task;
    } finally {
      this.inflight.delete(key);
    }
  }

  /**
   * Pre-warms a short list of cues sequentially so we never fire a parallel burst
   * against Gemini TTS rate limits.
   */
  public async preloadPhrases(
    phrases: string[],
    voice: CoachVoiceSelection
  ): Promise<VoicePreloadResult> {
    const unique = Array.from(new Set(phrases.filter(Boolean)));
    if (voice === 'device') {
      this.initSpeechVoices();
      return { ok: true, loadedCount: unique.length, totalCount: unique.length };
    }

    this.ensureContext();
    let loadedCount = 0;
    let lastError: string | undefined;
    let isRateLimit = false;

    for (const phrase of unique) {
      try {
        await this.fetchAndDecode(phrase, voice);
        loadedCount += 1;
      } catch (err) {
        lastError =
          err instanceof Error
            ? err.message
            : 'Unable to prepare natural voice coaching right now.';
        if (err instanceof VoiceApiError && err.isRateLimit) {
          isRateLimit = true;
          break;
        }
      }
    }

    return {
      ok: loadedCount === unique.length,
      loadedCount,
      totalCount: unique.length,
      error: loadedCount === unique.length ? undefined : lastError,
      isRateLimit,
    };
  }

  private clearSpeechTimers(): void {
    if (this.deviceSpeakTimer !== null) {
      window.clearTimeout(this.deviceSpeakTimer);
      this.deviceSpeakTimer = null;
    }
    if (this.speechWatchdogTimer !== null) {
      window.clearTimeout(this.speechWatchdogTimer);
      this.speechWatchdogTimer = null;
    }
  }

  private stopWebAudio(): void {
    const ctx = audioEngine.getSharedContext();
    if (this.activeSource) {
      try {
        if (ctx && this.activeGain) {
          const now = ctx.currentTime;
          this.activeGain.gain.cancelScheduledValues(now);
          this.activeGain.gain.setTargetAtTime(0.0001, now, 0.03);
        }
        this.activeSource.stop(ctx ? ctx.currentTime + 0.06 : 0);
      } catch {
        // Ignore already-stopped nodes
      }
      this.activeSource = null;
      this.activeGain = null;
    }

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeHtmlAudio = null;
    }
  }

  public stop(): void {
    this.playToken += 1;
    this.stopWebAudio();
    this.clearSpeechTimers();
    this.activeUtterances.clear();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
  }

  /**
   * Initializes and triggers a SpeechSynthesisUtterance reliably across Chrome,
   * Safari, Android, and iOS. Handles asynchronous voice loading, Chromium's
   * cancel()+speak() race condition, V8 utterance garbage collection, and silent
   * broken-voice fallback.
   */
  private speakWithDeviceVoice(
    text: string,
    token: number,
    useSelectedVoice = true
  ): VoicePlaybackResult {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return {
        ok: false,
        error: 'Device speech is not supported in this browser.',
      };
    }

    this.initSpeechVoices();

    try {
      const synth = window.speechSynthesis;
      const needsCancel = synth.speaking || synth.pending;

      if (needsCancel) {
        synth.cancel();
      }

      const dispatchUtterance = () => {
        if (token !== this.playToken) return;

        try {
          if (synth.paused) {
            synth.resume();
          }

          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'en-US';
          utterance.rate = 0.88;
          utterance.pitch = 0.96;
          utterance.volume = 1.0;

          const chosenVoice = useSelectedVoice
            ? this.pickBestDeviceVoice()
            : null;
          if (chosenVoice) {
            utterance.voice = chosenVoice;
            if (chosenVoice.lang) {
              utterance.lang = chosenVoice.lang;
            }
          }

          let started = false;

          utterance.onstart = () => {
            started = true;
            this.speechPrimed = true;
            if (this.speechWatchdogTimer !== null) {
              window.clearTimeout(this.speechWatchdogTimer);
              this.speechWatchdogTimer = null;
            }
          };

          utterance.onend = () => {
            this.activeUtterances.delete(utterance);
            if (this.speechWatchdogTimer !== null) {
              window.clearTimeout(this.speechWatchdogTimer);
              this.speechWatchdogTimer = null;
            }
          };

          utterance.onerror = (event) => {
            this.activeUtterances.delete(utterance);
            if (this.speechWatchdogTimer !== null) {
              window.clearTimeout(this.speechWatchdogTimer);
              this.speechWatchdogTimer = null;
            }
            const errCode = event?.error;
            if (errCode === 'canceled' || errCode === 'interrupted') {
              return;
            }
            // Retry once using the OS default voice if a specific voice failed
            if (useSelectedVoice && chosenVoice && token === this.playToken) {
              this.speakWithDeviceVoice(text, token, false);
            }
          };

          // Hold strong reference until onend/onerror so Chromium does not GC mid-speech
          this.activeUtterances.add(utterance);
          synth.speak(utterance);

          // Ensure Chrome doesn't stay stuck paused after speak()
          if (synth.paused) {
            synth.resume();
          }

          // Watchdog: if a picked voice stalls silently without starting, retry with OS default voice
          if (useSelectedVoice && chosenVoice) {
            this.speechWatchdogTimer = window.setTimeout(() => {
              if (!started && token === this.playToken) {
                try {
                  synth.cancel();
                } catch {
                  // Ignore
                }
                this.activeUtterances.delete(utterance);
                this.speakWithDeviceVoice(text, token, false);
              }
            }, 950);
          }
        } catch {
          // Ignore browser speech exceptions
        }
      };

      // Chrome drops synchronous speak() immediately following cancel(); wait briefly only when cancelling
      if (needsCancel) {
        this.deviceSpeakTimer = window.setTimeout(dispatchUtterance, 65);
      } else {
        dispatchUtterance();
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Unable to start device voice in this browser.',
      };
    }
  }

  public async playPhrase(
    text: string,
    voice: CoachVoiceSelection
  ): Promise<VoicePlaybackResult> {
    this.playToken += 1;
    const myToken = this.playToken;

    this.clearSpeechTimers();
    this.stopWebAudio();

    if (voice === 'device') {
      return this.speakWithDeviceVoice(text, myToken, true);
    }

    // Stop any lingering device speech before playing AI WAV audio
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return { ok: false, error: 'Audio context unavailable.' };

    try {
      const clip = await this.fetchAndDecode(text, voice);

      if (myToken !== this.playToken) {
        return { ok: true };
      }

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Fall through to HTMLAudioElement fallback
        }
      }

      if (myToken !== this.playToken) {
        return { ok: true };
      }

      if (ctx.state === 'running') {
        const source = ctx.createBufferSource();
        source.buffer = clip.buffer;

        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.98, now + 0.02);

        source.connect(gain);
        gain.connect(ctx.destination);
        source.onended = () => {
          if (this.activeSource === source) {
            this.activeSource = null;
            this.activeGain = null;
          }
        };

        this.activeSource = source;
        this.activeGain = gain;
        source.start(now);
        return { ok: true };
      }

      const audio = new Audio(clip.blobUrl);
      audio.volume = 0.96;
      this.activeHtmlAudio = audio;
      audio.onended = () => {
        if (this.activeHtmlAudio === audio) {
          this.activeHtmlAudio = null;
        }
      };
      await audio.play();
      return { ok: true };
    } catch (err) {
      if (myToken !== this.playToken) {
        return { ok: true };
      }
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to play natural voice cue.',
        isRateLimit: err instanceof VoiceApiError ? err.isRateLimit : false,
      };
    }
  }

  /**
   * Speaks a phrase and resolves once the audio actually finishes playing (or is stopped),
   * ideal for paced call-and-response rituals like "Repeat after me".
   */
  public async playPhraseAndWait(
    text: string,
    voice: CoachVoiceSelection
  ): Promise<VoicePlaybackResult & { aborted?: boolean }> {
    this.playToken += 1;
    const myToken = this.playToken;

    this.clearSpeechTimers();
    this.stopWebAudio();

    if (voice === 'device') {
      return new Promise((resolve) => {
        if (
          typeof window === 'undefined' ||
          !('speechSynthesis' in window) ||
          typeof SpeechSynthesisUtterance === 'undefined'
        ) {
          resolve({
            ok: false,
            error: 'Device speech is not supported in this browser.',
          });
          return;
        }

        this.initSpeechVoices();
        const synth = window.speechSynthesis;
        const needsCancel = synth.speaking || synth.pending;
        if (needsCancel) {
          try {
            synth.cancel();
          } catch {
            // Ignore
          }
        }

        const speakAttempt = (useSelectedVoice: boolean) => {
          if (myToken !== this.playToken) {
            resolve({ ok: true, aborted: true });
            return;
          }

          try {
            if (synth.paused) synth.resume();

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            utterance.rate = 0.86;
            utterance.pitch = 0.96;
            utterance.volume = 1.0;

            const chosen = useSelectedVoice ? this.pickBestDeviceVoice() : null;
            if (chosen) {
              utterance.voice = chosen;
              if (chosen.lang) utterance.lang = chosen.lang;
            }

            let started = false;
            let settled = false;

            const finish = (res: VoicePlaybackResult & { aborted?: boolean }) => {
              if (settled) return;
              settled = true;
              this.activeUtterances.delete(utterance);
              if (this.speechWatchdogTimer !== null) {
                window.clearTimeout(this.speechWatchdogTimer);
                this.speechWatchdogTimer = null;
              }
              resolve(res);
            };

            utterance.onstart = () => {
              started = true;
              this.speechPrimed = true;
              if (this.speechWatchdogTimer !== null) {
                window.clearTimeout(this.speechWatchdogTimer);
                this.speechWatchdogTimer = null;
              }
            };

            utterance.onend = () => {
              finish({ ok: true, aborted: myToken !== this.playToken });
            };

            utterance.onerror = (event) => {
              const errCode = event?.error;
              if (errCode === 'canceled' || errCode === 'interrupted') {
                finish({ ok: true, aborted: true });
                return;
              }
              if (useSelectedVoice && chosen && myToken === this.playToken) {
                this.activeUtterances.delete(utterance);
                if (this.speechWatchdogTimer !== null) {
                  window.clearTimeout(this.speechWatchdogTimer);
                  this.speechWatchdogTimer = null;
                }
                settled = true;
                speakAttempt(false);
                return;
              }
              finish({
                ok: false,
                error: 'Unable to speak affirmation on this device.',
              });
            };

            this.activeUtterances.add(utterance);
            synth.speak(utterance);
            if (synth.paused) synth.resume();

            if (useSelectedVoice && chosen) {
              this.speechWatchdogTimer = window.setTimeout(() => {
                if (!started && !settled && myToken === this.playToken) {
                  try {
                    synth.cancel();
                  } catch {
                    // Ignore
                  }
                  this.activeUtterances.delete(utterance);
                  settled = true;
                  speakAttempt(false);
                }
              }, 950);
            }
          } catch {
            resolve({
              ok: false,
              error: 'Unable to speak affirmation on this device.',
            });
          }
        };

        if (needsCancel) {
          this.deviceSpeakTimer = window.setTimeout(() => speakAttempt(true), 65);
        } else {
          speakAttempt(true);
        }
      });
    }

    // Stop any lingering device speech before playing AI WAV audio
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return { ok: false, error: 'Audio context unavailable.' };

    try {
      const clip = await this.fetchAndDecode(text, voice);
      if (myToken !== this.playToken) {
        return { ok: true, aborted: true };
      }

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Fall through to HTMLAudioElement fallback
        }
      }

      if (myToken !== this.playToken) {
        return { ok: true, aborted: true };
      }

      if (ctx.state === 'running') {
        return await new Promise((resolve) => {
          const source = ctx.createBufferSource();
          source.buffer = clip.buffer;

          const gain = ctx.createGain();
          const now = ctx.currentTime;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.98, now + 0.02);

          source.connect(gain);
          gain.connect(ctx.destination);

          source.onended = () => {
            if (this.activeSource === source) {
              this.activeSource = null;
              this.activeGain = null;
            }
            resolve({ ok: true, aborted: myToken !== this.playToken });
          };

          this.activeSource = source;
          this.activeGain = gain;
          source.start(now);
        });
      }

      return await new Promise((resolve) => {
        const audio = new Audio(clip.blobUrl);
        audio.volume = 0.96;
        this.activeHtmlAudio = audio;
        audio.onended = () => {
          if (this.activeHtmlAudio === audio) {
            this.activeHtmlAudio = null;
          }
          resolve({ ok: true, aborted: myToken !== this.playToken });
        };
        audio.onerror = () => {
          if (this.activeHtmlAudio === audio) {
            this.activeHtmlAudio = null;
          }
          resolve({ ok: false, error: 'Unable to play natural voice audio.' });
        };
        audio.play().catch(() => {
          resolve({ ok: false, error: 'Unable to play natural voice audio.' });
        });
      });
    } catch (err) {
      if (myToken !== this.playToken) {
        return { ok: true, aborted: true };
      }
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to play natural voice cue.',
        isRateLimit: err instanceof VoiceApiError ? err.isRateLimit : false,
      };
    }
  }
}

export const voiceCoach = new VoiceCoachService();
