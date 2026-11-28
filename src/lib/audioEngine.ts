import { EMPTY_SOUNDSCAPE_MIX } from '../data/catalog';
import type {
  BreathPhaseLabel,
  SoundscapeChannelId,
  SoundscapeMix,
} from '../types';

/**
 * Self-contained Web Audio API synthesizer for Tierra.
 * Synthesizes 16 blendable sound channels across 5 categories:
 *   1. Calm Noise (White, Pink, Brown, Green)
 *   2. Nature Sounds (Soft Rain, Ocean Waves, Flowing Stream, Canyon Wind)
 *   3. Classical Music (Clair de Lune & Moonlight Sonata felted-piano engines)
 *   4. Binaural Beats (True stereo L/R Alpha 10Hz, Theta 6Hz, Delta 2.5Hz)
 *   5. Ambient Music (Stillness Drift, Horizon Strings, Harmonic Drone)
 * Plus Tibetan Singing Bowls, breathing chimes, and optional speech guidance.
 */

// Debussy Clair de Lune inspired slow D-flat major poetic voicing sequence (Hz)
const CLAIR_DE_LUNE_EVENTS: { notes: number[]; dur: number; vel: number }[] = [
  { notes: [138.59, 277.18, 698.46], dur: 3.4, vel: 0.72 }, // Db3 Db4 F5
  { notes: [554.37], dur: 2.2, vel: 0.58 }, // Db5
  { notes: [220.0 * 0.94387, 349.23, 622.25], dur: 2.8, vel: 0.65 }, // Ab3 F4 Eb5
  { notes: [554.37], dur: 1.9, vel: 0.55 }, // Db5
  { notes: [622.25], dur: 2.2, vel: 0.58 }, // Eb5
  { notes: [185.0, 311.13, 554.37], dur: 3.4, vel: 0.68 }, // Gb3 Eb4 Db5
  { notes: [523.25], dur: 2.2, vel: 0.56 }, // C5
  { notes: [466.16], dur: 2.4, vel: 0.58 }, // Bb4
  { notes: [155.56, 277.18, 523.25], dur: 3.2, vel: 0.66 }, // Eb3 Db4 C5
  { notes: [415.3], dur: 2.6, vel: 0.55 }, // Ab4
  { notes: [138.59, 207.65, 349.23, 466.16], dur: 3.8, vel: 0.64 }, // Db3 Ab3 F4 Bb4
  { notes: [415.3, 554.37], dur: 3.6, vel: 0.6 }, // Ab4 Db5
];

// Beethoven Moonlight Sonata Op. 27 No. 2 inspired slow C# minor triplet cycle (Hz)
const MOONLIGHT_MEASURES: { bass: number[]; arp: [number, number, number] }[] = [
  { bass: [69.3, 138.59], arp: [207.65, 277.18, 329.63] }, // C#m: G#3 C#4 E4
  { bass: [69.3, 138.59], arp: [207.65, 277.18, 329.63] },
  { bass: [61.74, 123.47], arp: [207.65, 277.18, 329.63] }, // C#m/B
  { bass: [61.74, 123.47], arp: [207.65, 277.18, 329.63] },
  { bass: [55.0, 110.0], arp: [220.0, 277.18, 329.63] }, // A major
  { bass: [65.41, 130.81], arp: [220.0, 293.66, 369.99] }, // D/F# (Neapolitan color)
  { bass: [51.91, 103.83], arp: [207.65, 261.63, 329.63] }, // G#7sus / C#m
  { bass: [51.91, 103.83], arp: [207.65, 246.94, 311.13] }, // G#7
];

// Eno-inspired generative ambient chord palette (Db major / Lydian)
const AMBIENT_DRIFT_CHORDS: number[][] = [
  [138.59, 207.65, 277.18, 349.23, 523.25], // Dbmaj7
  [185.0, 277.18, 349.23, 415.3, 554.37], // Gbmaj9
  [207.65, 311.13, 415.3, 523.25, 622.25], // Abadd9
  [116.54, 207.65, 277.18, 349.23, 466.16], // Bbm7
];

class TierraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientMasterGain: GainNode | null = null;

  private channelGains: Partial<Record<SoundscapeChannelId, GainNode>> = {};
  private pianoReverbInput: GainNode | null = null;
  private driftPadInput: GainNode | null = null;

  private soundscapeInitialized = false;
  private muted = false;
  private currentMix: SoundscapeMix = { ...EMPTY_SOUNDSCAPE_MIX };
  private soundscapeActive = false;

  // Lightweight musical timers (only fire audio when respective gain > 0.01)
  private clairTimer: number | null = null;
  private clairStep = 0;

  private moonlightTimer: number | null = null;
  private moonlightBeat = 0;

  private driftTimer: number | null = null;
  private driftStep = 0;

  public ensureStarted(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.92;
      this.masterGain.connect(this.ctx.destination);

      this.ambientMasterGain = this.ctx.createGain();
      this.ambientMasterGain.gain.value = 0;
      this.ambientMasterGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.soundscapeInitialized) {
      this.initAllSoundscapeLayers();
    }

    return true;
  }

  public getSharedContext(): AudioContext | null {
    this.ensureStarted();
    return this.ctx;
  }

  private createNoiseBuffer(
    type: 'white' | 'pink' | 'brown',
    durationSec = 5
  ): AudioBuffer {
    const ctx = this.ctx!;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'white') {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.16;
        }
      } else if (type === 'pink') {
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] =
            (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.1;
        }
      }

      // Smooth seamless loop crossfade
      const fadeSamples = Math.floor(sampleRate * 0.25);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const endIdx = length - fadeSamples + i;
        data[i] = data[i] * t + data[endIdx] * (1 - t);
      }
    }

    return buffer;
  }

  private registerChannelGain(id: SoundscapeChannelId): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = 0;
    g.connect(this.ambientMasterGain!);
    this.channelGains[id] = g;
    return g;
  }

  private createBinauralPair(
    id: SoundscapeChannelId,
    leftHz: number,
    rightHz: number
  ): void {
    const ctx = this.ctx!;
    const outGain = this.registerChannelGain(id);

    const merger = ctx.createChannelMerger(2);
    const leftOsc = ctx.createOscillator();
    leftOsc.type = 'sine';
    leftOsc.frequency.value = leftHz;

    const rightOsc = ctx.createOscillator();
    rightOsc.type = 'sine';
    rightOsc.frequency.value = rightHz;

    const leftAmp = ctx.createGain();
    leftAmp.gain.value = 0.16;
    const rightAmp = ctx.createGain();
    rightAmp.gain.value = 0.16;

    leftOsc.connect(leftAmp);
    rightOsc.connect(rightAmp);
    leftAmp.connect(merger, 0, 0);
    rightAmp.connect(merger, 0, 1);
    merger.connect(outGain);

    leftOsc.start();
    rightOsc.start();
  }

  private initAllSoundscapeLayers(): void {
    if (!this.ctx || !this.ambientMasterGain || this.soundscapeInitialized) return;
    const ctx = this.ctx;

    const whiteBuf = this.createNoiseBuffer('white', 4);
    const pinkBuf = this.createNoiseBuffer('pink', 5);
    const brownBuf = this.createNoiseBuffer('brown', 6);

    // =========================================================================
    // 1. CALM NOISE (White, Pink, Brown, Green)
    // =========================================================================
    // White Noise (warm full-spectrum mask)
    const whiteSrc = ctx.createBufferSource();
    whiteSrc.buffer = whiteBuf;
    whiteSrc.loop = true;
    const whiteLP = ctx.createBiquadFilter();
    whiteLP.type = 'lowpass';
    whiteLP.frequency.value = 8200;
    const whiteGain = this.registerChannelGain('whiteNoise');
    whiteSrc.connect(whiteLP);
    whiteLP.connect(whiteGain);
    whiteSrc.start();

    // Pink Noise (balanced soft spectrum)
    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = pinkBuf;
    pinkSrc.loop = true;
    const pinkLP = ctx.createBiquadFilter();
    pinkLP.type = 'lowpass';
    pinkLP.frequency.value = 3800;
    const pinkGain = this.registerChannelGain('pinkNoise');
    pinkSrc.connect(pinkLP);
    pinkLP.connect(pinkGain);
    pinkSrc.start();

    // Brown Noise (deep grounding rumble)
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = brownBuf;
    brownSrc.loop = true;
    const brownHP = ctx.createBiquadFilter();
    brownHP.type = 'highpass';
    brownHP.frequency.value = 42;
    const brownLP = ctx.createBiquadFilter();
    brownLP.type = 'lowpass';
    brownLP.frequency.value = 360;
    const brownGain = this.registerChannelGain('brownNoise');
    brownSrc.connect(brownHP);
    brownHP.connect(brownLP);
    brownLP.connect(brownGain);
    brownSrc.start();

    // Green Noise (natural mid-frequency canopy/surf wash)
    const greenSrc = ctx.createBufferSource();
    greenSrc.buffer = pinkBuf;
    greenSrc.loop = true;
    const greenBP = ctx.createBiquadFilter();
    greenBP.type = 'bandpass';
    greenBP.frequency.value = 540;
    greenBP.Q.value = 0.7;
    const greenLfo = ctx.createOscillator();
    greenLfo.frequency.value = 0.085;
    const greenLfoGain = ctx.createGain();
    greenLfoGain.gain.value = 120;
    greenLfo.connect(greenLfoGain);
    greenLfoGain.connect(greenBP.frequency);
    greenLfo.start();
    const greenGain = this.registerChannelGain('greenNoise');
    greenSrc.connect(greenBP);
    greenBP.connect(greenGain);
    greenSrc.start();

    // =========================================================================
    // 2. NATURE SOUNDS (Soft Rain, Ocean Waves, Flowing Stream, Canyon Wind)
    // =========================================================================
    // Soft Rain
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuf;
    rainSrc.loop = true;
    const rainBP = ctx.createBiquadFilter();
    rainBP.type = 'bandpass';
    rainBP.frequency.value = 1200;
    rainBP.Q.value = 0.55;
    const rainLP = ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = 2900;
    const rainGain = this.registerChannelGain('rain');
    rainSrc.connect(rainBP);
    rainBP.connect(rainLP);
    rainLP.connect(rainGain);
    rainSrc.start();

    // Ocean Waves (rolling tidal filter + slow amplitude surge)
    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = pinkBuf;
    oceanSrc.loop = true;
    const oceanLP = ctx.createBiquadFilter();
    oceanLP.type = 'lowpass';
    oceanLP.frequency.value = 520;
    oceanLP.Q.value = 0.9;
    const oceanSwellGain = ctx.createGain();
    oceanSwellGain.gain.value = 0.75;

    const oceanLfo = ctx.createOscillator();
    oceanLfo.frequency.value = 0.11; // ~9 sec wave cycle
    const oceanFilterLfoGain = ctx.createGain();
    oceanFilterLfoGain.gain.value = 340;
    oceanLfo.connect(oceanFilterLfoGain);
    oceanFilterLfoGain.connect(oceanLP.frequency);

    const oceanAmpLfoGain = ctx.createGain();
    oceanAmpLfoGain.gain.value = 0.35;
    oceanLfo.connect(oceanAmpLfoGain);
    oceanAmpLfoGain.connect(oceanSwellGain.gain);
    oceanLfo.start();

    const oceanGain = this.registerChannelGain('oceanWaves');
    oceanSrc.connect(oceanLP);
    oceanLP.connect(oceanSwellGain);
    oceanSwellGain.connect(oceanGain);
    oceanSrc.start();

    // Flowing Stream (dual modulated resonant water bands)
    const streamGain = this.registerChannelGain('flowingStream');
    const streamSrc = ctx.createBufferSource();
    streamSrc.buffer = pinkBuf;
    streamSrc.loop = true;

    [
      { freq: 720, q: 1.6, lfoRate: 0.28, lfoDepth: 190, amp: 0.65 },
      { freq: 1650, q: 2.1, lfoRate: 0.41, lfoDepth: 320, amp: 0.42 },
    ].forEach((band) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = band.freq;
      bp.Q.value = band.q;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = band.lfoRate;
      const lg = ctx.createGain();
      lg.gain.value = band.lfoDepth;
      lfo.connect(lg);
      lg.connect(bp.frequency);
      lfo.start();

      const bg = ctx.createGain();
      bg.gain.value = band.amp;
      streamSrc.connect(bp);
      bp.connect(bg);
      bg.connect(streamGain);
    });
    streamSrc.start();

    // Canyon Wind
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = brownBuf;
    windSrc.loop = true;
    const windLP = ctx.createBiquadFilter();
    windLP.type = 'lowpass';
    windLP.frequency.value = 340;
    windLP.Q.value = 1.4;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.1;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 140;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windLP.frequency);
    windLfo.start();
    const windGain = this.registerChannelGain('wind');
    windSrc.connect(windLP);
    windLP.connect(windGain);
    windSrc.start();

    // =========================================================================
    // 3. CLASSICAL MUSIC BUS (Shared warm stereo space + per-piece gains)
    // =========================================================================
    this.registerChannelGain('clairDeLune');
    this.registerChannelGain('moonlightSonata');

    // Warm acoustic delay wash for felted piano
    this.pianoReverbInput = ctx.createGain();
    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.34;
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.value = 0.47;
    const fbL = ctx.createGain();
    fbL.gain.value = 0.24;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.22;
    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.value = 1650;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.32;

    this.pianoReverbInput.connect(delayL);
    this.pianoReverbInput.connect(delayR);
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(wetFilter);
    delayR.connect(wetFilter);
    wetFilter.connect(wetGain);
    wetGain.connect(this.ambientMasterGain);

    // =========================================================================
    // 4. BINAURAL BEATS (True Stereo Left/Right Channel Merger)
    // =========================================================================
    this.createBinauralPair('binauralAlpha', 200, 210); // 10 Hz Alpha
    this.createBinauralPair('binauralTheta', 180, 186); // 6 Hz Theta
    this.createBinauralPair('binauralDelta', 136.1, 138.6); // 2.5 Hz Delta

    // =========================================================================
    // 5. AMBIENT MUSIC (Stillness Drift, Horizon Strings, Harmonic Drone)
    // =========================================================================
    const driftGain = this.registerChannelGain('ambientDrift');
    const driftLP = ctx.createBiquadFilter();
    driftLP.type = 'lowpass';
    driftLP.frequency.value = 1100;
    driftLP.connect(driftGain);
    this.driftPadInput = ctx.createGain();
    this.driftPadInput.connect(driftLP);

    // Horizon Strings (Warm continuous swelling chord ensemble)
    const stringsGain = this.registerChannelGain('ambientStrings');
    const stringsLP = ctx.createBiquadFilter();
    stringsLP.type = 'lowpass';
    stringsLP.frequency.value = 620;
    stringsLP.Q.value = 0.8;
    const stringsLfo = ctx.createOscillator();
    stringsLfo.frequency.value = 0.06;
    const stringsLfoG = ctx.createGain();
    stringsLfoG.gain.value = 260;
    stringsLfo.connect(stringsLfoG);
    stringsLfoG.connect(stringsLP.frequency);
    stringsLfo.start();
    stringsLP.connect(stringsGain);

    // Lush D-flat add9 warm string voicing
    [
      { freq: 138.59, detune: -4, amp: 0.11 },
      { freq: 138.59, detune: 4, amp: 0.11 },
      { freq: 207.65, detune: -3, amp: 0.085 },
      { freq: 277.18, detune: 3, amp: 0.075 },
      { freq: 311.13, detune: -2, amp: 0.055 },
      { freq: 349.23, detune: 2, amp: 0.05 },
    ].forEach(({ freq, detune, amp }, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = detune;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = amp * 0.65;

      const breathLfo = ctx.createOscillator();
      breathLfo.frequency.value = 0.07 + idx * 0.018;
      const breathG = ctx.createGain();
      breathG.gain.value = amp * 0.35;
      breathLfo.connect(breathG);
      breathG.connect(voiceGain.gain);
      breathLfo.start();

      osc.connect(voiceGain);
      voiceGain.connect(stringsLP);
      osc.start();
    });

    // Harmonic Drone (136.1 Hz warm Om fifths)
    const droneGain = this.registerChannelGain('drone');
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 520;
    droneFilter.connect(droneGain);

    [
      { freq: 136.1, amp: 0.14, type: 'sine' as OscillatorType },
      { freq: 204.15, amp: 0.08, type: 'triangle' as OscillatorType },
      { freq: 272.2, amp: 0.04, type: 'sine' as OscillatorType },
    ].forEach(({ freq, amp, type }, idx) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = amp;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08 + idx * 0.03;
      const lfoG = ctx.createGain();
      lfoG.gain.value = amp * 0.28;
      lfo.connect(lfoG);
      lfoG.connect(g.gain);
      lfo.start();

      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
    });

    this.soundscapeInitialized = true;
  }

  /**
   * Warm felted-piano note synthesis for Classical pieces.
   */
  private triggerFeltPianoNote(
    freq: number,
    durationSec: number,
    velocity: number,
    targetChannel: 'clairDeLune' | 'moonlightSonata'
  ): void {
    if (!this.ctx || !this.soundscapeActive || this.muted) return;
    const channelGain = this.channelGains[targetChannel];
    if (!channelGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2200, freq * 3.6), now);
    lp.frequency.exponentialRampToValueAtTime(
      Math.max(380, freq * 1.4),
      now + durationSec
    );

    const env = ctx.createGain();
    const peak = 0.14 * velocity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);

    lp.connect(env);
    env.connect(channelGain);

    // Send a touch into the shared acoustic space scaled by channel level
    if (this.pianoReverbInput) {
      const send = ctx.createGain();
      send.gain.value = (this.currentMix[targetChannel] ?? 0) * 0.45;
      env.connect(send);
      send.connect(this.pianoReverbInput);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.08);
    osc2.stop(now + durationSec + 0.08);
  }

  /**
   * Eno-inspired generative slowly swelling ambient pad chord.
   */
  private triggerAmbientDriftChord(): void {
    if (!this.ctx || !this.driftPadInput || !this.soundscapeActive || this.muted) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const chord = AMBIENT_DRIFT_CHORDS[this.driftStep % AMBIENT_DRIFT_CHORDS.length];
    this.driftStep += 1;

    const dur = 7.4;
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2) * 3, now);

      const env = ctx.createGain();
      const amp = idx === 0 ? 0.08 : 0.048;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 2.4);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(this.driftPadInput!);

      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  private syncGenerativeLoops(): void {
    const shouldClair =
      this.soundscapeActive && this.currentMix.clairDeLune > 0.01;
    const shouldMoonlight =
      this.soundscapeActive && this.currentMix.moonlightSonata > 0.01;
    const shouldDrift =
      this.soundscapeActive && this.currentMix.ambientDrift > 0.01;

    // 1. Clair de Lune scheduler
    if (shouldClair && this.clairTimer === null) {
      const scheduleNext = () => {
        if (!this.soundscapeActive || this.currentMix.clairDeLune <= 0.01) {
          this.clairTimer = null;
          return;
        }
        const ev =
          CLAIR_DE_LUNE_EVENTS[this.clairStep % CLAIR_DE_LUNE_EVENTS.length];
        this.clairStep += 1;
        ev.notes.forEach((n, i) => {
          window.setTimeout(() => {
            this.triggerFeltPianoNote(n, ev.dur + 1.4, ev.vel, 'clairDeLune');
          }, i * 65);
        });
        this.clairTimer = window.setTimeout(
          scheduleNext,
          Math.round(ev.dur * 680)
        );
      };
      scheduleNext();
    } else if (!shouldClair && this.clairTimer !== null) {
      window.clearTimeout(this.clairTimer);
      this.clairTimer = null;
    }

    // 2. Moonlight Sonata slow triplet scheduler
    if (shouldMoonlight && this.moonlightTimer === null) {
      const playTripletStep = () => {
        const measureIdx =
          Math.floor(this.moonlightBeat / 6) % MOONLIGHT_MEASURES.length;
        const posInMeasure = this.moonlightBeat % 6;
        const noteInTriplet = posInMeasure % 3;
        const m = MOONLIGHT_MEASURES[measureIdx];

        if (posInMeasure === 0) {
          m.bass.forEach((b) =>
            this.triggerFeltPianoNote(b, 5.2, 0.72, 'moonlightSonata')
          );
        }
        this.triggerFeltPianoNote(
          m.arp[noteInTriplet],
          2.6,
          noteInTriplet === 0 ? 0.56 : 0.46,
          'moonlightSonata'
        );
        this.moonlightBeat += 1;
      };
      playTripletStep();
      this.moonlightTimer = window.setInterval(playTripletStep, 690);
    } else if (!shouldMoonlight && this.moonlightTimer !== null) {
      window.clearInterval(this.moonlightTimer);
      this.moonlightTimer = null;
    }

    // 3. Ambient Drift scheduler
    if (shouldDrift && this.driftTimer === null) {
      this.triggerAmbientDriftChord();
      this.driftTimer = window.setInterval(() => {
        this.triggerAmbientDriftChord();
      }, 5400);
    } else if (!shouldDrift && this.driftTimer !== null) {
      window.clearInterval(this.driftTimer);
      this.driftTimer = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.92, now, 0.08);
    }
    if (muted) {
      this.stopSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSoundscapeMix(mix: SoundscapeMix, active: boolean): void {
    this.currentMix = { ...EMPTY_SOUNDSCAPE_MIX, ...mix };
    this.soundscapeActive = active;

    if (active) {
      if (!this.ensureStarted()) return;
    }

    if (!this.ctx || !this.ambientMasterGain) return;
    const now = this.ctx.currentTime;

    const gainScale: Record<SoundscapeChannelId, number> = {
      whiteNoise: 0.34,
      pinkNoise: 0.46,
      brownNoise: 0.52,
      greenNoise: 0.52,
      rain: 0.55,
      oceanWaves: 0.52,
      flowingStream: 0.55,
      wind: 0.44,
      clairDeLune: 0.85,
      moonlightSonata: 0.85,
      binauralAlpha: 0.55,
      binauralTheta: 0.55,
      binauralDelta: 0.55,
      ambientDrift: 0.82,
      ambientStrings: 0.52,
      drone: 0.54,
    };

    (Object.keys(gainScale) as SoundscapeChannelId[]).forEach((id) => {
      const node = this.channelGains[id];
      if (node) {
        const val = this.currentMix[id] ?? 0;
        node.gain.setTargetAtTime(val * gainScale[id], now, 0.16);
      }
    });

    this.ambientMasterGain.gain.cancelScheduledValues(now);
    this.ambientMasterGain.gain.setTargetAtTime(active ? 1 : 0, now, 0.24);

    this.syncGenerativeLoops();
  }

  public stopSoundscape(): void {
    this.setSoundscapeMix(this.currentMix, false);
  }

  public strikeBowl(intensity: 'soft' | 'normal' | 'closing' = 'normal'): void {
    if (this.muted) return;
    if (!this.ensureStarted() || !this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const baseFreq =
      intensity === 'closing' ? 216 : intensity === 'soft' ? 288 : 240;
    const decay =
      intensity === 'closing' ? 6.5 : intensity === 'soft' ? 3.2 : 5.0;
    const level = intensity === 'soft' ? 0.16 : 0.26;

    const partials = [
      { ratio: 1.0, amp: 1.0, dur: decay },
      { ratio: 1.004, amp: 0.45, dur: decay * 0.92 },
      { ratio: 2.756, amp: 0.34, dur: decay * 0.55 },
      { ratio: 5.404, amp: 0.12, dur: decay * 0.28 },
    ];

    partials.forEach(({ ratio, amp, dur }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(level * amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  public playBreathCue(phase: BreathPhaseLabel): void {
    if (this.muted) return;
    if (!this.ensureStarted() || !this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freqMap: Record<BreathPhaseLabel, number> = {
      Inhale: 392.0,
      Hold: 440.0,
      Exhale: 293.66,
      Rest: 261.63,
    };

    const freq = freqMap[phase];
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.linearRampToValueAtTime(0.02, now + 0.03);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.masterGain);
    overGain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.45);
    overtone.stop(now + 0.7);
  }

  private activeSpeechUtterance: SpeechSynthesisUtterance | null = null;
  private speechQueueTimer: number | null = null;

  public speakCue(text: string, enabled: boolean): void {
    if (!enabled || this.muted || typeof window === 'undefined') return;
    if (
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return;
    }

    try {
      if (this.speechQueueTimer !== null) {
        window.clearTimeout(this.speechQueueTimer);
        this.speechQueueTimer = null;
      }

      const synth = window.speechSynthesis;
      const needsCancel = synth.speaking || synth.pending;
      if (needsCancel) {
        synth.cancel();
      }

      const run = () => {
        try {
          if (synth.paused) {
            synth.resume();
          }
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'en-US';
          utterance.rate = 0.86;
          utterance.pitch = 0.96;
          utterance.volume = 0.95;

          const voices = synth.getVoices();
          const chosen =
            voices.find(
              (v) =>
                v.localService &&
                v.lang.toLowerCase().startsWith('en') &&
                /samantha|serena|moira|daniel|aria|jenny|natural/i.test(v.name)
            ) ||
            voices.find(
              (v) => v.localService && v.lang.toLowerCase().startsWith('en')
            ) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('en'));

          if (chosen) {
            utterance.voice = chosen;
            if (chosen.lang) utterance.lang = chosen.lang;
          }

          utterance.onend = () => {
            if (this.activeSpeechUtterance === utterance) {
              this.activeSpeechUtterance = null;
            }
          };
          utterance.onerror = () => {
            if (this.activeSpeechUtterance === utterance) {
              this.activeSpeechUtterance = null;
            }
          };

          this.activeSpeechUtterance = utterance;
          synth.speak(utterance);
          if (synth.paused) {
            synth.resume();
          }
        } catch {
          // Gracefully degrade to visual cues
        }
      };

      if (needsCancel) {
        this.speechQueueTimer = window.setTimeout(run, 65);
      } else {
        run();
      }
    } catch {
      // Gracefully degrade to visual cues
    }
  }

  public stopSpeech(): void {
    if (this.speechQueueTimer !== null) {
      window.clearTimeout(this.speechQueueTimer);
      this.speechQueueTimer = null;
    }
    this.activeSpeechUtterance = null;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

export const audioEngine = new TierraAudioEngine();
