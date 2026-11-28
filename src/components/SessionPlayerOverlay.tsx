import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Headphones,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TIMER_BREATH_PACERS } from '../data/catalog';
import { audioEngine } from '../lib/audioEngine';
import { haptics } from '../lib/haptics';
import { formatDurationClock } from '../lib/storage';
import type {
  ActivePracticeConfig,
  PendingCompletion,
  SoundscapeMix,
} from '../types';
import { SoundscapeMixer } from './SoundscapeMixer';

interface SessionPlayerOverlayProps {
  config: ActivePracticeConfig;
  voiceGuidanceDefault: boolean;
  onVoiceGuidanceChange: (enabled: boolean) => void;
  hapticsDefault: boolean;
  onHapticsChange: (enabled: boolean) => void;
  onComplete: (completion: PendingCompletion) => void;
  onDiscard: () => void;
}

export function SessionPlayerOverlay({
  config,
  voiceGuidanceDefault,
  onVoiceGuidanceChange,
  hapticsDefault,
  onHapticsChange,
  onComplete,
  onDiscard,
}: SessionPlayerOverlayProps) {
  const [warmupRemaining, setWarmupRemaining] = useState<number>(
    config.warmupSeconds
  );
  const [totalSeconds, setTotalSeconds] = useState<number>(
    config.durationSeconds
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(audioEngine.isMuted());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(
    voiceGuidanceDefault
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(hapticsDefault);
  const [pacerElapsedMs, setPacerElapsedMs] = useState<number>(0);
  const [mix, setMix] = useState<SoundscapeMix>(config.initialMix);
  const [mixerOpen, setMixerOpen] = useState<boolean>(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState<boolean>(false);
  const [bowlRippleKey, setBowlRippleKey] = useState<number>(0);

  const startedMainRef = useRef<boolean>(config.warmupSeconds === 0);
  const lastCueIdxRef = useRef<number>(-1);
  const lastIntervalHitRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);
  const pacerLastTickRef = useRef<number | null>(null);
  const lastBreathPulseKeyRef = useRef<string | null>(null);

  const activeTimerPacer = useMemo(() => {
    if (config.mode !== 'timer') return null;
    const pacerId = config.timerBreathPacer ?? 'off';
    const found = TIMER_BREATH_PACERS.find((p) => p.id === pacerId);
    return found && found.phases.length > 0 ? found : null;
  }, [config.mode, config.timerBreathPacer]);

  const triggerBowl = (intensity: 'soft' | 'normal' | 'closing') => {
    audioEngine.strikeBowl(intensity);
    setBowlRippleKey((k) => k + 1);
    if (hapticsEnabled) {
      if (intensity === 'closing') {
        haptics.pulseComplete();
      } else if (intensity === 'normal') {
        haptics.pulseStart();
      } else {
        haptics.pulseInterval();
      }
    }
  };

  useEffect(() => {
    audioEngine.ensureStarted();
    audioEngine.setSoundscapeMix(mix, true);
    if (config.warmupSeconds === 0) {
      triggerBowl('normal');
    }

    return () => {
      audioEngine.stopSoundscape();
      audioEngine.stopSpeech();
      haptics.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioEngine.setSoundscapeMix(mix, !isPaused);
  }, [mix, isPaused]);

  useEffect(() => {
    if (isPaused || confirmExitOpen) return;

    const timer = window.setInterval(() => {
      if (warmupRemaining > 0) {
        setWarmupRemaining((prev) => {
          const next = prev - 1;
          if (next === 0 && !startedMainRef.current) {
            startedMainRef.current = true;
            triggerBowl('normal');
          }
          return next;
        });
      } else {
        setElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPaused, confirmExitOpen, warmupRemaining]);

  // Subtle haptic breath pacer clock for Ambient Timer mode
  useEffect(() => {
    if (
      !activeTimerPacer ||
      !hapticsEnabled ||
      warmupRemaining > 0 ||
      isPaused ||
      confirmExitOpen
    ) {
      pacerLastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (pacerLastTickRef.current === null) {
        pacerLastTickRef.current = now;
      }
      const delta = Math.min(100, now - pacerLastTickRef.current);
      pacerLastTickRef.current = now;
      setPacerElapsedMs((prev) => prev + delta);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeTimerPacer, hapticsEnabled, warmupRemaining, isPaused, confirmExitOpen]);

  const timerBreathState = useMemo(() => {
    if (!activeTimerPacer || !hapticsEnabled || warmupRemaining > 0) {
      return null;
    }
    const cycleSec = activeTimerPacer.phases.reduce(
      (sum, ph) => sum + ph.seconds,
      0
    );
    if (cycleSec <= 0) return null;

    const totalSec = pacerElapsedMs / 1000;
    const cycleIndex = Math.floor(totalSec / cycleSec);
    const inCycle = totalSec % cycleSec;

    let acc = 0;
    let phaseIndex = 0;
    let phaseElapsed = 0;
    for (let i = 0; i < activeTimerPacer.phases.length; i++) {
      const dur = activeTimerPacer.phases[i].seconds;
      if (inCycle < acc + dur || i === activeTimerPacer.phases.length - 1) {
        phaseIndex = i;
        phaseElapsed = Math.max(0, inCycle - acc);
        break;
      }
      acc += dur;
    }

    const phase = activeTimerPacer.phases[phaseIndex];
    const progress = Math.min(1, phaseElapsed / phase.seconds);
    const remaining = Math.max(1, Math.ceil(phase.seconds - phaseElapsed));
    const haloScale =
      phase.label === 'Inhale'
        ? 0.86 + 0.14 * progress
        : phase.label === 'Exhale'
        ? 1.0 - 0.14 * progress
        : 1.0;

    return {
      key: `${cycleIndex}-${phaseIndex}`,
      label: phase.label,
      remaining,
      haloScale,
    };
  }, [activeTimerPacer, hapticsEnabled, warmupRemaining, pacerElapsedMs]);

  // Fire Vibration API pulse at the beginning of each inhalation/exhalation phase in Timer mode
  useEffect(() => {
    if (
      !timerBreathState ||
      !hapticsEnabled ||
      isPaused ||
      confirmExitOpen ||
      warmupRemaining > 0
    ) {
      return;
    }
    if (lastBreathPulseKeyRef.current !== timerBreathState.key) {
      lastBreathPulseKeyRef.current = timerBreathState.key;
      haptics.pulseBreathPhase(timerBreathState.label);
    }
  }, [
    timerBreathState,
    hapticsEnabled,
    isPaused,
    confirmExitOpen,
    warmupRemaining,
  ]);

  const progress =
    totalSeconds > 0 ? Math.min(1, elapsedSeconds / totalSeconds) : 0;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);

  const currentCueIndex = useMemo(() => {
    const cues = config.guidedSession?.cues;
    if (!cues || cues.length === 0 || warmupRemaining > 0) return -1;
    let activeIdx = 0;
    for (let i = 0; i < cues.length; i++) {
      if (progress >= cues[i].atProgress) {
        activeIdx = i;
      }
    }
    return activeIdx;
  }, [config.guidedSession, progress, warmupRemaining]);

  const currentCue =
    currentCueIndex >= 0 && config.guidedSession
      ? config.guidedSession.cues[currentCueIndex]
      : null;

  useEffect(() => {
    if (
      warmupRemaining > 0 ||
      isPaused ||
      currentCueIndex < 0 ||
      !currentCue
    ) {
      return;
    }
    if (lastCueIdxRef.current !== currentCueIndex) {
      const isSubsequent = lastCueIdxRef.current >= 0;
      lastCueIdxRef.current = currentCueIndex;
      if (isSubsequent) {
        triggerBowl('soft');
      }
      if (voiceEnabled) {
        audioEngine.speakCue(
          `${currentCue.heading}. ${currentCue.instruction}`,
          true
        );
      }
    }
  }, [currentCueIndex, currentCue, warmupRemaining, isPaused, voiceEnabled]);

  useEffect(() => {
    if (
      config.mode !== 'timer' ||
      warmupRemaining > 0 ||
      isPaused ||
      elapsedSeconds <= 0 ||
      elapsedSeconds >= totalSeconds
    ) {
      return;
    }

    if (config.intervalBellMinutes === -1) {
      const halfway = Math.floor(totalSeconds / 2);
      if (elapsedSeconds === halfway && lastIntervalHitRef.current !== halfway) {
        lastIntervalHitRef.current = halfway;
        triggerBowl('soft');
      }
    } else if (config.intervalBellMinutes > 0) {
      const intervalSec = config.intervalBellMinutes * 60;
      if (
        elapsedSeconds % intervalSec === 0 &&
        lastIntervalHitRef.current !== elapsedSeconds
      ) {
        lastIntervalHitRef.current = elapsedSeconds;
        triggerBowl('soft');
      }
    }
  }, [
    config.mode,
    config.intervalBellMinutes,
    warmupRemaining,
    isPaused,
    elapsedSeconds,
    totalSeconds,
  ]);

  useEffect(() => {
    if (
      warmupRemaining === 0 &&
      elapsedSeconds >= totalSeconds &&
      !completedRef.current
    ) {
      completedRef.current = true;
      audioEngine.stopSpeech();
      audioEngine.strikeBowl('closing');
      if (hapticsEnabled) {
        haptics.pulseComplete();
      }
      audioEngine.stopSoundscape();
      onComplete({
        type: config.mode,
        title: config.title,
        durationSeconds: totalSeconds,
        moodBefore: config.moodBefore,
      });
    }
  }, [
    warmupRemaining,
    elapsedSeconds,
    totalSeconds,
    hapticsEnabled,
    onComplete,
    config.mode,
    config.title,
    config.moodBefore,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPaused((p) => {
          const next = !p;
          if (next) audioEngine.stopSpeech();
          return next;
        });
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev;
          audioEngine.setMuted(next);
          return next;
        });
      } else if (e.key === 'Escape') {
        if (mixerOpen) {
          setMixerOpen(false);
        } else if (confirmExitOpen) {
          setConfirmExitOpen(false);
        } else {
          handleRequestClose();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mixerOpen, confirmExitOpen, elapsedSeconds]);

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        audioEngine.stopSpeech();
        haptics.cancel();
      } else {
        audioEngine.ensureStarted();
      }
      return next;
    });
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const handleToggleHaptics = () => {
    const next = !hapticsEnabled;
    setHapticsEnabled(next);
    onHapticsChange(next);
    if (next) {
      haptics.pulseInhale();
    } else {
      haptics.cancel();
    }
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    onVoiceGuidanceChange(next);
    if (!next) {
      audioEngine.stopSpeech();
    } else if (currentCue && !isPaused) {
      audioEngine.speakCue(
        `${currentCue.heading}. ${currentCue.instruction}`,
        true
      );
    }
  };

  const handleAddMinute = () => {
    setTotalSeconds((prev) => prev + 60);
  };

  const handleRequestClose = () => {
    if (elapsedSeconds < 25) {
      audioEngine.stopSoundscape();
      audioEngine.stopSpeech();
      haptics.cancel();
      onDiscard();
    } else {
      haptics.cancel();
      setConfirmExitOpen(true);
    }
  };

  const handleSaveAndFinish = () => {
    completedRef.current = true;
    audioEngine.stopSoundscape();
    audioEngine.stopSpeech();
    audioEngine.strikeBowl('soft');
    onComplete({
      type: config.mode,
      title: config.title,
      durationSeconds: Math.max(30, elapsedSeconds),
      moodBefore: config.moodBefore,
    });
  };

  const ringRadius = 124;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progress);

  const cueKey =
    warmupRemaining > 0
      ? 'warmup'
      : currentCue
      ? `cue-${currentCueIndex}`
      : 'open-silence';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${config.title} session player`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--md-surface)] tierra-grain tierra-sunlit-stage text-[var(--md-on-surface)] overflow-y-auto"
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[980px] items-center justify-between gap-4 border-b border-[var(--md-outline-variant)] px-5 py-4 sm:px-8 sm:py-5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
            {config.mode === 'guided' ? 'Guided Practice' : 'Ambient Timer'}
          </p>
          <h1 className="font-display text-lg sm:text-2xl font-normal truncate text-[var(--md-on-surface)]">
            {config.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {config.mode === 'guided' && (
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-pressed={voiceEnabled}
              aria-label={
                voiceEnabled ? 'Disable spoken cues' : 'Enable spoken cues'
              }
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                voiceEnabled
                  ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]'
              }`}
            >
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {voiceEnabled ? 'Voice On' : 'Voice Off'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleHaptics}
            aria-pressed={hapticsEnabled}
            aria-label={
              hapticsEnabled ? 'Disable haptic pulses' : 'Enable haptic pulses'
            }
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              hapticsEnabled
                ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                : 'border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            <Vibrate className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {hapticsEnabled ? 'Haptics On' : 'Haptics Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--md-outline-variant)] text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)]"
          >
            {muted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="End session"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--md-outline-variant)] text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Atmospheric Sanctuary Focal Stage */}
      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col items-center justify-center gap-8 px-5 py-8 text-center">
        {/* Progress Ring & Resonance Ripple */}
        <div className="relative flex h-[284px] w-[284px] items-center justify-center">
          {/* Synchronized subtle breathing halo when Timer Haptic Breath Pacer is active */}
          {timerBreathState && !isPaused && (
            <div
              aria-hidden="true"
              style={{
                transform: `scale(${timerBreathState.haloScale})`,
              }}
              className={`pointer-events-none absolute inset-6 rounded-full transition-colors duration-700 will-change-transform ${
                timerBreathState.label === 'Exhale'
                  ? 'bg-[var(--md-tertiary)]/14'
                  : 'bg-[var(--md-primary)]/14'
              }`}
            />
          )}

          {bowlRippleKey > 0 && (
            <motion.div
              key={bowlRippleKey}
              aria-hidden="true"
              initial={{ scale: 0.72, opacity: 0.55 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-4 rounded-full border border-[var(--md-primary)]"
            />
          )}

          <svg
            aria-hidden="true"
            viewBox="0 0 284 284"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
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
              stroke="var(--md-primary)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center gap-1.5">
            {warmupRemaining > 0 ? (
              <>
                <span className="font-display-italic text-base text-[var(--md-primary)]">
                  Settling in
                </span>
                <span className="font-mono-tabular text-5xl font-normal text-[var(--md-on-surface)]">
                  {warmupRemaining}s
                </span>
              </>
            ) : (
              <>
                <span className="font-mono-tabular text-5xl sm:text-[3.5rem] font-normal tracking-tight text-[var(--md-on-surface)]">
                  {formatDurationClock(remainingSeconds)}
                </span>
                <span className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                  {isPaused
                    ? 'Paused'
                    : timerBreathState
                    ? `${timerBreathState.label} · ${timerBreathState.remaining}s`
                    : 'Remaining'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Cross-Fading Guided Prompt */}
        <div
          aria-live="polite"
          className="min-h-[136px] max-w-[54ch] px-2 flex items-center justify-center"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={cueKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2.5"
            >
              {warmupRemaining > 0 ? (
                <>
                  <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--md-on-surface)]">
                    Find a comfortable seat
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-[var(--md-on-surface-variant)]">
                    Let your shoulders drop and put on headphones for a more
                    immersive soundscape. The opening bowl will sound in a
                    moment.
                  </p>
                </>
              ) : currentCue ? (
                <>
                  <p className="font-mono-tabular text-xs font-medium text-[var(--md-primary)]">
                    Step {String(currentCueIndex + 1).padStart(2, '0')} /{' '}
                    {String(config.guidedSession?.cues.length ?? 1).padStart(
                      2,
                      '0'
                    )}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--md-on-surface)]">
                    {currentCue.heading}
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-[var(--md-on-surface-variant)]">
                    {currentCue.instruction}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--md-on-surface)]">
                    Rest in quiet awareness
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-[var(--md-on-surface-variant)]">
                    Follow the natural rhythm of your breath. A warm closing
                    bowl will mark the end of your session.
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Cue Progress Stepper for Guided Mode */}
        {config.guidedSession && warmupRemaining === 0 && (
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-2"
          >
            {config.guidedSession.cues.map((cue, idx) => (
              <span
                key={cue.heading}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentCueIndex
                    ? 'w-8 bg-[var(--md-primary)]'
                    : idx < currentCueIndex
                    ? 'w-2 bg-[var(--md-tertiary)]'
                    : 'w-2 bg-[var(--md-outline-variant)]'
                }`}
              />
            ))}
          </div>
        )}
      </main>

      {/* Bottom Ergonomic Control Bar */}
      <footer className="mx-auto w-full max-w-[780px] px-5 pb-8 pt-2 pb-safe">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setMixerOpen(true)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-5 py-3 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Soundscapes
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex min-h-[54px] min-w-[148px] items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-7 py-3.5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:bg-[var(--md-primary-hover)] active:scale-[0.98] whitespace-nowrap"
          >
            {isPaused ? (
              <>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleAddMinute}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />1 min
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.ensureStarted();
              triggerBowl('soft');
            }}
            aria-label="Strike singing bowl"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-[var(--md-on-surface-variant)]">
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
            Use headphones for a more immersive experience
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">
            Space to pause · M to mute · Esc to finish
          </span>
        </p>
      </footer>

      {/* Soundscape Mixer Sheet */}
      {mixerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adjust soundscape mix"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setMixerOpen(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface)] p-6 pb-safe space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center sm:hidden pb-1">
              <div className="h-1.5 w-10 rounded-full bg-[var(--md-outline-variant)]" />
            </div>
            <SoundscapeMixer
              mix={mix}
              onChangeMix={setMix}
              muted={muted}
              onToggleMute={handleToggleMute}
              onTestBowl={() => {
                audioEngine.ensureStarted();
                triggerBowl('soft');
              }}
              compact
            />
            <button
              type="button"
              onClick={() => setMixerOpen(false)}
              className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-[var(--md-secondary-container)] px-5 py-2.5 text-sm font-semibold text-[var(--md-on-secondary-container)]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Inline Early Exit Confirmation Dialog */}
      {confirmExitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-session-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface)] p-6 space-y-5">
            <div className="space-y-1.5">
              <h2
                id="exit-session-heading"
                className="font-display text-xl text-[var(--md-on-surface)]"
              >
                Finish practice early?
              </h2>
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                You have practiced for {formatDurationClock(elapsedSeconds)}.
                Save this time to your journal or leave without logging.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSaveAndFinish}
                className="min-h-[46px] w-full rounded-full bg-[var(--md-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
              >
                Save &amp; Finish
              </button>
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="min-h-[46px] w-full rounded-full bg-[var(--md-secondary-container)] px-5 py-2.5 text-sm font-semibold text-[var(--md-on-secondary-container)]"
              >
                Continue Practicing
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.stopSoundscape();
                  audioEngine.stopSpeech();
                  onDiscard();
                }}
                className="min-h-[44px] w-full rounded-full px-5 py-2 text-sm font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
              >
                Discard Session
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
