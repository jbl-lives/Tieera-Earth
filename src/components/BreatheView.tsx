import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BREATHING_PATTERNS, COACH_VOICES } from '../data/catalog';
import { audioEngine } from '../lib/audioEngine';
import { haptics } from '../lib/haptics';
import { formatDurationClock } from '../lib/storage';
import { voiceCoach } from '../lib/voiceCoach';
import type {
  BreathingPattern,
  CoachVoiceSelection,
  PendingCompletion,
} from '../types';

interface BreatheViewProps {
  hapticsEnabled: boolean;
  onToggleHaptics: (enabled: boolean) => void;
  onCompleteBreathing: (completion: PendingCompletion) => void;
}

const CYCLE_OPTIONS = [4, 6, 8, 12];
const PREVIEW_LINE = 'Inhale slowly through your nose.';

export function BreatheView({
  hapticsEnabled,
  onToggleHaptics,
  onCompleteBreathing,
}: BreatheViewProps) {
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    BREATHING_PATTERNS[0].id
  );
  const [targetCycles, setTargetCycles] = useState<number>(
    BREATHING_PATTERNS[0].defaultCycles
  );
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [coachVoice, setCoachVoice] = useState<CoachVoiceSelection>(() =>
    voiceCoach.getRecommendedDefaultVoice()
  );
  const [chimesEnabled, setChimesEnabled] = useState(true);

  const [isPreparingVoice, setIsPreparingVoice] = useState(false);
  const [isSamplingVoice, setIsSamplingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceRateLimited, setVoiceRateLimited] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const lastTickRef = useRef<number | null>(null);
  const lastPhaseKeyRef = useRef<string | null>(null);
  const hapticSupported = useMemo(() => haptics.isSupported(), []);

  const pattern: BreathingPattern = useMemo(
    () =>
      BREATHING_PATTERNS.find((p) => p.id === selectedPatternId) ??
      BREATHING_PATTERNS[0],
    [selectedPatternId]
  );

  const cycleDurationSec = useMemo(
    () => pattern.phases.reduce((sum, ph) => sum + ph.seconds, 0),
    [pattern]
  );
  const totalDurationSec = cycleDurationSec * targetCycles;

  // Clean up voice & vibration when unmounting
  useEffect(() => {
    return () => {
      voiceCoach.stop();
      haptics.cancel();
    };
  }, []);

  const breathingState = useMemo(() => {
    const elapsedSec = elapsedMs / 1000;
    const completedCycles = Math.min(
      targetCycles,
      Math.floor(elapsedSec / cycleDurationSec)
    );
    const inCycleSec = elapsedSec % cycleDurationSec;

    let acc = 0;
    let currentPhaseIndex = 0;
    let phaseElapsedSec = 0;

    for (let i = 0; i < pattern.phases.length; i++) {
      const dur = pattern.phases[i].seconds;
      if (inCycleSec < acc + dur || i === pattern.phases.length - 1) {
        currentPhaseIndex = i;
        phaseElapsedSec = Math.max(0, inCycleSec - acc);
        break;
      }
      acc += dur;
    }

    const phase = pattern.phases[currentPhaseIndex];
    const phaseProgress = Math.min(1, phaseElapsedSec / phase.seconds);
    const phaseRemaining = Math.max(
      1,
      Math.ceil(phase.seconds - phaseElapsedSec)
    );
    const currentCycle = Math.min(targetCycles, completedCycles + 1);

    // Cycle 1 always uses the full warm cue; later cycles alternate to the concise cue
    // only when that variation is already cached so a phase never stalls or drops out.
    const primaryCue = phase.spokenCues[0] ?? phase.label;
    const alternateCue = phase.spokenCues[1];
    const useAlternate =
      currentCycle > 1 &&
      currentCycle % 2 === 0 &&
      Boolean(alternateCue) &&
      voiceCoach.hasCached(alternateCue, coachVoice);
    const currentSpokenCue = useAlternate && alternateCue ? alternateCue : primaryCue;

    let visualScale = 0.64;
    if (isRunning) {
      if (phase.label === 'Inhale') {
        visualScale = 0.62 + 0.38 * phaseProgress;
      } else if (phase.label === 'Hold') {
        visualScale = 1.0;
      } else if (phase.label === 'Exhale') {
        visualScale = 1.0 - 0.38 * phaseProgress;
      } else {
        visualScale = 0.62;
      }
    }

    return {
      currentCycle,
      phaseIndex: currentPhaseIndex,
      phase,
      currentSpokenCue,
      phaseProgress,
      phaseRemaining,
      visualScale,
      overallProgress: Math.min(1, elapsedSec / totalDurationSec),
      remainingTotalSec: Math.max(0, totalDurationSec - elapsedSec),
    };
  }, [
    elapsedMs,
    cycleDurationSec,
    pattern,
    targetCycles,
    totalDurationSec,
    isRunning,
    coachVoice,
  ]);

  // Animation clock loop
  useEffect(() => {
    if (!isRunning || isPaused) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = Math.min(100, now - lastTickRef.current);
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= totalDurationSec * 1000) {
          return totalDurationSec * 1000;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, isPaused, totalDurationSec]);

  // Gentle trickle-warming of optional concise variations (at most 1 every 9s)
  // only while running and not rate-limited, so RPM stays minimal.
  useEffect(() => {
    if (!isRunning || isPaused || !voiceEnabled || coachVoice === 'device') {
      return;
    }

    const uncachedAlternates = Array.from(
      new Set(
        pattern.phases
          .map((p) => p.spokenCues[1])
          .filter(
            (cue): cue is string =>
              Boolean(cue) && !voiceCoach.hasCached(cue, coachVoice)
          )
      )
    );

    if (uncachedAlternates.length === 0) return;

    let cancelled = false;
    let index = 0;
    let timerId: number | null = null;

    const warmNext = async () => {
      if (cancelled || index >= uncachedAlternates.length) return;
      const phrase = uncachedAlternates[index++];
      const res = await voiceCoach.preloadPhrases([phrase], coachVoice);
      if (cancelled || res.isRateLimit || !res.ok) return;
      if (index < uncachedAlternates.length) {
        timerId = window.setTimeout(() => void warmNext(), 9000);
      }
    };

    timerId = window.setTimeout(() => void warmNext(), 5000);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isRunning, isPaused, voiceEnabled, coachVoice, pattern]);

  // Fire subtle haptic pulse + spoken cue + optional chime on phase transitions
  useEffect(() => {
    if (!isRunning || isPaused) return;
    const phaseKey = `${breathingState.currentCycle}-${breathingState.phaseIndex}`;
    if (lastPhaseKeyRef.current !== phaseKey) {
      lastPhaseKeyRef.current = phaseKey;

      if (hapticsEnabled) {
        haptics.pulseBreathPhase(breathingState.phase.label);
      }

      if (chimesEnabled) {
        audioEngine.playBreathCue(breathingState.phase.label);
      }

      if (voiceEnabled) {
        void voiceCoach
          .playPhrase(breathingState.currentSpokenCue, coachVoice)
          .then((res) => {
            if (!res.ok && res.error) {
              setVoiceError(res.error);
              setVoiceRateLimited(Boolean(res.isRateLimit));
            }
          });
      }
    }
  }, [
    isRunning,
    isPaused,
    breathingState.currentCycle,
    breathingState.phaseIndex,
    breathingState.phase.label,
    breathingState.currentSpokenCue,
    hapticsEnabled,
    chimesEnabled,
    voiceEnabled,
    coachVoice,
  ]);

  // Handle natural completion
  useEffect(() => {
    if (isRunning && elapsedMs >= totalDurationSec * 1000) {
      setIsRunning(false);
      setIsPaused(false);
      lastPhaseKeyRef.current = null;
      voiceCoach.stop();
      if (hapticsEnabled) {
        haptics.pulseComplete();
      }
      if (chimesEnabled) {
        audioEngine.strikeBowl('closing');
      }
      onCompleteBreathing({
        type: 'breathing',
        title: `${pattern.name} (${targetCycles} cycles)`,
        durationSeconds: totalDurationSec,
      });
    }
  }, [
    isRunning,
    elapsedMs,
    totalDurationSec,
    hapticsEnabled,
    chimesEnabled,
    onCompleteBreathing,
    pattern.name,
    targetCycles,
  ]);

  const handleSelectPattern = (next: BreathingPattern) => {
    voiceCoach.stop();
    haptics.cancel();
    setSelectedPatternId(next.id);
    setTargetCycles(next.defaultCycles);
    setIsRunning(false);
    setIsPaused(false);
    setElapsedMs(0);
    setVoiceError(null);
    setVoiceRateLimited(false);
    lastPhaseKeyRef.current = null;
  };

  const handleStart = async () => {
    // Unlock audio synchronously within the user tap before any async awaits
    audioEngine.ensureStarted();
    const isDeviceVoice = voiceEnabled && coachVoice === 'device';
    voiceCoach.unlock(!isDeviceVoice);
    setVoiceError(null);
    setVoiceRateLimited(false);

    if (voiceEnabled && coachVoice !== 'device') {
      const primaryPhrases = pattern.phases.map((p) => p.spokenCues[0]);
      const needsFetch = primaryPhrases.some(
        (phrase) => !voiceCoach.hasCached(phrase, coachVoice)
      );

      if (needsFetch) {
        setIsPreparingVoice(true);
        const result = await voiceCoach.preloadPhrases(
          primaryPhrases,
          coachVoice
        );
        setIsPreparingVoice(false);

        if (!result.ok && result.error) {
          setVoiceError(result.error);
          setVoiceRateLimited(Boolean(result.isRateLimit));
        }
      }
    }

    setElapsedMs(0);

    // For Web Speech API (Device Voice), fire Cycle 1 Phase 0 synchronously inside
    // the click handler so mobile/desktop autoplay rules never silence speechSynthesis.
    if (isDeviceVoice) {
      const firstPhase = pattern.phases[0];
      lastPhaseKeyRef.current = '1-0';
      if (hapticsEnabled) {
        haptics.pulseBreathPhase(firstPhase.label);
      }
      if (chimesEnabled) {
        audioEngine.playBreathCue(firstPhase.label);
      }
      void voiceCoach
        .playPhrase(firstPhase.spokenCues[0] ?? firstPhase.label, 'device')
        .then((res) => {
          if (!res.ok && res.error) {
            setVoiceError(res.error);
          }
        });
    } else {
      lastPhaseKeyRef.current = null;
    }

    setIsPaused(false);
    setIsRunning(true);
  };

  const handleTogglePause = () => {
    if (!isRunning) {
      void handleStart();
      return;
    }
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        voiceCoach.stop();
        haptics.cancel();
      } else {
        voiceCoach.unlock(coachVoice !== 'device');
        audioEngine.ensureStarted();
      }
      return next;
    });
  };

  const handleReset = () => {
    voiceCoach.stop();
    haptics.cancel();
    setIsRunning(false);
    setIsPaused(false);
    setElapsedMs(0);
    lastPhaseKeyRef.current = null;
  };

  const handleFinishEarly = () => {
    const practicedSec = Math.round(elapsedMs / 1000);
    handleReset();
    if (practicedSec >= 20) {
      if (hapticsEnabled) {
        haptics.pulseComplete();
      }
      if (chimesEnabled) {
        audioEngine.strikeBowl('soft');
      }
      onCompleteBreathing({
        type: 'breathing',
        title: pattern.name,
        durationSeconds: practicedSec,
      });
    }
  };

  const handleSampleVoice = async (voice: CoachVoiceSelection) => {
    voiceCoach.unlock(voice !== 'device');
    setCoachVoice(voice);
    setVoiceError(null);
    setVoiceRateLimited(false);
    if (!voiceEnabled) setVoiceEnabled(true);

    setIsSamplingVoice(true);
    // Sampling plays the exact Inhale primary cue so it warms Cycle 1 for free
    const res = await voiceCoach.playPhrase(PREVIEW_LINE, voice);
    setIsSamplingVoice(false);
    if (!res.ok && res.error) {
      setVoiceError(res.error);
      setVoiceRateLimited(Boolean(res.isRateLimit));
    }
  };

  const handleToggleHaptics = () => {
    const next = !hapticsEnabled;
    onToggleHaptics(next);
    if (next) {
      haptics.pulseInhale();
    } else {
      haptics.cancel();
    }
  };

  const isRestPhase =
    isRunning &&
    (breathingState.phase.label === 'Exhale' ||
      breathingState.phase.label === 'Rest');

  const ringRadius = 124;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeOffset =
    ringCircumference * (1 - breathingState.overallProgress);

  return (
    <div className="space-y-8">
      {/* Expressive Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--md-outline-variant)] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(2.1rem,4vw,3.3rem)] font-light leading-[1.06] tracking-[-0.02em] text-[var(--md-on-surface)]">
            Breathing{' '}
            <span className="font-display-italic font-normal text-[var(--md-primary)]">
              Coach
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-[var(--md-on-surface-variant)] max-w-[58ch]">
            Follow a warm spoken voice, gentle haptic breath pulses, and an
            unhurried visual cadence for eyes-free calm.
          </p>
        </div>

        <p className="font-mono-tabular text-xs font-medium text-[var(--md-on-surface-variant)]">
          {pattern.name} · {pattern.cadenceLabel}
        </p>
      </header>

      {voiceError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--md-error)]/30 bg-[var(--md-error-container)] px-4 py-3 text-xs text-[var(--md-on-error-container)]"
        >
          <span className="max-w-[66ch] leading-relaxed">{voiceError}</span>
          <div className="flex items-center gap-2 shrink-0">
            {(voiceRateLimited || coachVoice !== 'device') && (
              <button
                type="button"
                onClick={() => {
                  voiceCoach.unlock();
                  setCoachVoice('device');
                  setVoiceEnabled(true);
                  setVoiceError(null);
                  setVoiceRateLimited(false);
                }}
                className="min-h-[34px] rounded-full bg-[var(--md-on-error-container)] px-3.5 py-1 font-semibold text-[var(--md-error-container)] transition-opacity hover:opacity-90"
              >
                Use Device Voice
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setVoiceError(null);
                setVoiceRateLimited(false);
              }}
              className="min-h-[34px] rounded-full px-3 py-1 font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Architectural Resonance Chamber */}
        <section
          aria-label="Interactive breathing guide"
          className={`lg:col-span-7 relative overflow-hidden flex flex-col items-center justify-between rounded-[2rem] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-6 sm:p-9 min-h-[520px] transition-colors duration-700 ${
            isRestPhase ? 'tierra-sage-stage' : 'tierra-sunlit-stage'
          }`}
        >
          {/* Top Status & Sensory Controls */}
          <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--md-on-surface-variant)]">
            <span className="font-mono-tabular">
              {isRunning
                ? `Cycle ${String(breathingState.currentCycle).padStart(
                    2,
                    '0'
                  )} / ${String(targetCycles).padStart(2, '0')}`
                : `${targetCycles} cycles · ${formatDurationClock(
                    totalDurationSec
                  )}`}
            </span>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setVoiceEnabled((v) => {
                    const next = !v;
                    if (!next) voiceCoach.stop();
                    return next;
                  });
                }}
                aria-pressed={voiceEnabled}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  voiceEnabled
                    ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                    : 'border-[var(--md-outline-variant)] bg-[var(--md-surface)]/75 text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]'
                }`}
              >
                {voiceEnabled ? (
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {voiceEnabled ? 'Voice On' : 'Voice Off'}
              </button>

              <button
                type="button"
                onClick={handleToggleHaptics}
                aria-pressed={hapticsEnabled}
                title={
                  hapticSupported
                    ? 'Subtle vibration pulse at the start of each inhale and exhale'
                    : 'Haptic vibration activates on supported mobile devices'
                }
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  hapticsEnabled
                    ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] font-semibold'
                    : 'border-[var(--md-outline-variant)] bg-[var(--md-surface)]/75 text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]'
                }`}
              >
                <Vibrate className="h-3.5 w-3.5" aria-hidden="true" />
                {hapticsEnabled ? 'Haptics On' : 'Haptics Off'}
              </button>

              <button
                type="button"
                onClick={() => setChimesEnabled((v) => !v)}
                aria-pressed={chimesEnabled}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface)]/75 px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] whitespace-nowrap"
              >
                {chimesEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {chimesEnabled ? 'Chimes' : 'No Chimes'}
              </button>
            </div>
          </div>

          {/* Center Geometric Meridian & Organic Breath Field */}
          <div className="relative my-6 flex h-[284px] w-[284px] items-center justify-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 284 284"
              className="absolute inset-0 h-full w-full"
            >
              <line
                x1="142"
                y1="6"
                x2="142"
                y2="278"
                stroke="var(--md-outline-variant)"
                strokeWidth="0.75"
                strokeDasharray="2 6"
                opacity="0.55"
              />
              <line
                x1="6"
                y1="142"
                x2="278"
                y2="142"
                stroke="var(--md-outline-variant)"
                strokeWidth="0.75"
                strokeDasharray="2 6"
                opacity="0.55"
              />
              <circle
                cx="142"
                cy="142"
                r={ringRadius}
                fill="none"
                stroke="var(--md-outline-variant)"
                strokeWidth="1.5"
              />
              <circle
                cx="142"
                cy="142"
                r={ringRadius}
                fill="none"
                stroke={
                  isRestPhase ? 'var(--md-tertiary)' : 'var(--md-primary)'
                }
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={strokeOffset}
                transform="rotate(-90 142 142)"
                className="transition-[stroke] duration-500"
              />
            </svg>

            <div
              aria-hidden="true"
              style={{
                transform: `scale(${breathingState.visualScale})`,
                opacity: isRunning ? 0.22 : 0.12,
              }}
              className={`absolute h-[218px] w-[218px] rounded-full transition-colors duration-700 will-change-transform ${
                isRestPhase
                  ? 'bg-[var(--md-tertiary)]'
                  : 'bg-[var(--md-primary)]'
              }`}
            />
            <div
              aria-hidden="true"
              style={{
                transform: `scale(${
                  0.74 + (breathingState.visualScale - 0.62) * 0.52
                })`,
              }}
              className={`absolute h-[176px] w-[176px] rounded-full border transition-colors duration-700 will-change-transform ${
                isRestPhase
                  ? 'bg-[var(--md-tertiary-container)] border-[var(--md-tertiary)]/30'
                  : 'bg-[var(--md-primary-container)] border-[var(--md-primary)]/25'
              }`}
            />

            {/* Accessible Phase Readout */}
            <div
              aria-live="polite"
              className="relative z-10 flex flex-col items-center text-center px-4"
            >
              <span className="font-display-italic text-3xl sm:text-4xl font-normal text-[var(--md-on-surface)]">
                {isRunning
                  ? isPaused
                    ? 'Paused'
                    : breathingState.phase.label
                  : 'Breathe'}
              </span>
              <span className="mt-1.5 font-mono-tabular text-lg font-medium text-[var(--md-on-surface)]">
                {isRunning
                  ? `${breathingState.phaseRemaining}s`
                  : formatDurationClock(totalDurationSec)}
              </span>
            </div>
          </div>

          {/* Spoken Cue Subtitle & Ergonomic Controls */}
          <div className="relative z-10 w-full space-y-5 text-center">
            <div className="space-y-1.5">
              <p className="mx-auto min-h-[2.75rem] max-w-[42ch] text-sm sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)]">
                {isRunning
                  ? breathingState.currentSpokenCue
                  : pattern.description}
              </p>
              {hapticsEnabled && !isRunning && (
                <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                  {hapticSupported
                    ? 'Tactile pulses active: gentle double-tap on inhale, soft wave on exhale.'
                    : 'Tactile inhale & exhale pulses activate automatically on supported mobile devices.'}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isPreparingVoice}
                onClick={handleTogglePause}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-8 py-3 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:bg-[var(--md-primary-hover)] active:scale-[0.98] disabled:opacity-75 whitespace-nowrap shrink-0"
              >
                {isPreparingVoice ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Preparing Voice...
                  </>
                ) : isRunning && !isPaused ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {isRunning ? 'Resume' : 'Begin Breathing'}
                  </>
                )}
              </button>

              {isRunning && (
                <>
                  <button
                    type="button"
                    onClick={handleFinishEarly}
                    className="min-h-[50px] rounded-full bg-[var(--md-secondary-container)] px-5 py-3 text-sm font-semibold text-[var(--md-on-secondary-container)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    Finish
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset breathing session"
                    className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Right: Rhythm Ledger, Natural Voice Selector & Session Length */}
        <aside className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="border-b border-[var(--md-outline-variant)] pb-3">
              <h2 className="font-display text-xl font-normal text-[var(--md-on-surface)]">
                Choose Rhythm
              </h2>
            </div>

            <div className="divide-y divide-[var(--md-outline-variant)] border-b border-[var(--md-outline-variant)]">
              {BREATHING_PATTERNS.map((item, index) => {
                const selected = item.id === pattern.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPattern(item)}
                    aria-pressed={selected}
                    className={`group flex w-full items-start gap-4 py-3.5 px-3 -mx-3 rounded-2xl text-left transition-colors ${
                      selected
                        ? 'bg-[var(--md-surface-container)]'
                        : 'hover:bg-[var(--md-surface-container-low)]'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-medium text-[var(--md-primary)] pt-1">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`font-display text-lg font-normal transition-colors ${
                            selected
                              ? 'text-[var(--md-primary)]'
                              : 'text-[var(--md-on-surface)]'
                          }`}
                        >
                          {item.name}
                        </span>
                        <span className="font-mono-tabular text-xs text-[var(--md-on-surface-variant)] shrink-0">
                          {item.cadenceLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                        {item.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Natural Spoken Voice Coach Settings */}
          <div className="rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[var(--md-on-surface)]">
                  Voice Coach Style
                </h2>
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Tap a voice to preview — cached locally for smooth playback
                </p>
              </div>
              {isSamplingVoice && (
                <Loader2
                  className="h-4 w-4 animate-spin text-[var(--md-primary)] shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>

            <div
              role="group"
              aria-label="Select breathing coach voice"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {COACH_VOICES.map((voice) => {
                const active = coachVoice === voice.id && voiceEnabled;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    disabled={isRunning || isSamplingVoice}
                    onClick={() => void handleSampleVoice(voice.id)}
                    aria-pressed={active}
                    className={`flex flex-col items-center justify-center rounded-2xl border px-2 py-2.5 text-center transition-colors disabled:opacity-50 ${
                      active
                        ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                        : 'border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <span className="text-xs font-semibold">{voice.label}</span>
                    <span className="mt-0.5 text-[11px] opacity-80 leading-tight">
                      {voice.tone}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Session Length */}
          <div className="rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-5 space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--md-on-surface)]">
                Session Length
              </h2>
              <span className="font-mono-tabular text-xs text-[var(--md-primary)]">
                {targetCycles} cycles · {formatDurationClock(totalDurationSec)}
              </span>
            </div>

            <div
              role="group"
              aria-label="Number of breathing cycles"
              className="grid grid-cols-4 gap-2"
            >
              {CYCLE_OPTIONS.map((cycles) => {
                const active = targetCycles === cycles;
                return (
                  <button
                    key={cycles}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setTargetCycles(cycles)}
                    aria-pressed={active}
                    aria-label={`${cycles} cycles`}
                    title={`${cycles} cycles`}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                      active
                        ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)]'
                        : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <span>{cycles}</span>
                    <RefreshCw
                      className="h-3.5 w-3.5 opacity-80 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--md-outline-variant)] pt-3 text-xs text-[var(--md-on-surface-variant)]">
              {pattern.phases.map((ph, idx) => (
                <span key={`${ph.label}-${idx}`} className="tabular-nums">
                  {ph.label} {ph.seconds}s
                  {idx < pattern.phases.length - 1 && (
                    <span aria-hidden="true"> ·</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
