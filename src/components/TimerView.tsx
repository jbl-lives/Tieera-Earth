import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Minus, Play, Plus, Vibrate } from 'lucide-react';
import { TIMER_BREATH_PACERS } from '../data/catalog';
import { audioEngine } from '../lib/audioEngine';
import { haptics } from '../lib/haptics';
import type {
  SoundscapeMix,
  TimerBreathPacerId,
  UserPreferences,
} from '../types';
import { SoundscapeMixer } from './SoundscapeMixer';

interface TimerViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onStartTimer: (config: {
    durationMinutes: number;
    warmupSeconds: 0 | 5 | 10;
    intervalBellMinutes: 0 | 5 | 10 | -1;
    timerBreathPacer: TimerBreathPacerId;
    mix: SoundscapeMix;
  }) => void;
}

const DURATION_PRESETS = [5, 10, 15, 20, 30, 45];

export function TimerView({
  preferences,
  onUpdatePreferences,
  onStartTimer,
}: TimerViewProps) {
  const [minutes, setMinutes] = useState(preferences.defaultTimerMinutes);
  const [warmup, setWarmup] = useState<0 | 5 | 10>(preferences.warmupSeconds);
  const [intervalBell, setIntervalBell] = useState<0 | 5 | 10 | -1>(
    preferences.intervalBellMinutes
  );
  const [breathPacer, setBreathPacer] = useState<TimerBreathPacerId>(
    preferences.timerBreathPacer
  );
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [bowlPulseKey, setBowlPulseKey] = useState(0);
  const [hapticPreviewKey, setHapticPreviewKey] = useState(0);
  const hapticSupported = useMemo(() => haptics.isSupported(), []);

  useEffect(() => {
    return () => {
      audioEngine.stopSoundscape();
      haptics.cancel();
    };
  }, []);

  const handleMixChange = (nextMix: SoundscapeMix) => {
    onUpdatePreferences({ soundscapeMix: nextMix });
    if (isPreviewing) {
      audioEngine.setSoundscapeMix(nextMix, true);
    }
  };

  const handleTogglePreview = () => {
    const next = !isPreviewing;
    setIsPreviewing(next);
    if (next) {
      audioEngine.ensureStarted();
      audioEngine.setSoundscapeMix(preferences.soundscapeMix, true);
    } else {
      audioEngine.stopSoundscape();
    }
  };

  const handleTestBowl = () => {
    audioEngine.ensureStarted();
    audioEngine.strikeBowl('normal');
    if (preferences.hapticsEnabled) {
      haptics.pulseStart();
    }
    setBowlPulseKey((k) => k + 1);
  };

  const handleSelectBreathPacer = (next: TimerBreathPacerId) => {
    setBreathPacer(next);
    onUpdatePreferences({
      timerBreathPacer: next,
      ...(next !== 'off' ? { hapticsEnabled: true } : {}),
    });
    if (next !== 'off') {
      haptics.pulseInhale();
    } else {
      haptics.cancel();
    }
  };

  const handleTestHapticPulse = () => {
    if (!preferences.hapticsEnabled) {
      onUpdatePreferences({ hapticsEnabled: true });
    }
    haptics.pulsePreview();
    setHapticPreviewKey((k) => k + 1);
  };

  const adjustMinutes = (delta: number) => {
    setMinutes((prev) => Math.max(1, Math.min(90, prev + delta)));
  };

  const handleBegin = () => {
    setIsPreviewing(false);
    onUpdatePreferences({
      defaultTimerMinutes: minutes,
      warmupSeconds: warmup,
      intervalBellMinutes: intervalBell,
      timerBreathPacer: breathPacer,
    });
    onStartTimer({
      durationMinutes: minutes,
      warmupSeconds: warmup,
      intervalBellMinutes: intervalBell,
      timerBreathPacer: breathPacer,
      mix: preferences.soundscapeMix,
    });
  };

  const activePacerMeta =
    TIMER_BREATH_PACERS.find((p) => p.id === breathPacer) ??
    TIMER_BREATH_PACERS[0];

  return (
    <div className="space-y-8">
      {/* Expressive Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--md-outline-variant)] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(2.1rem,4vw,3.3rem)] font-light leading-[1.06] tracking-[-0.02em] text-[var(--md-on-surface)]">
            Ambient{' '}
            <span className="font-display-italic font-normal text-[var(--md-primary)]">
              Timer
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-[var(--md-on-surface-variant)] max-w-[56ch]">
            Shape your own open silence with Tibetan singing bowls, tactile
            inhale &amp; exhale pulses, and real-time synthesized soundscapes.
          </p>
        </div>

        <p className="font-mono-tabular text-xs font-medium text-[var(--md-on-surface-variant)]">
          {warmup === 0 ? 'Immediate start' : `${warmup}s warm-up`} ·{' '}
          {intervalBell === 0
            ? 'Closing bowl only'
            : intervalBell === -1
            ? 'Halfway bowl'
            : `Bell every ${intervalBell}m`}
          {breathPacer !== 'off' && preferences.hapticsEnabled
            ? ` · Haptic ${activePacerMeta.label}`
            : ''}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Monumental Architectural Duration Stage */}
        <section className="lg:col-span-6 relative overflow-hidden flex flex-col justify-between rounded-[2rem] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] tierra-sunlit-stage p-6 sm:p-9 space-y-8">
          {/* Subtle Singing Bowl Resonance Ripple when tested */}
          {bowlPulseKey > 0 && (
            <motion.div
              key={bowlPulseKey}
              aria-hidden="true"
              initial={{ scale: 0.35, opacity: 0.45 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute left-1/2 top-1/3 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--md-primary)]"
            />
          )}

          {/* Monumental Duration Readout */}
          <div className="relative z-10 flex flex-col items-center space-y-6 py-4">
            <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
              Duration in minutes
            </p>

            <div className="flex items-center gap-6 sm:gap-10">
              <button
                type="button"
                onClick={() => adjustMinutes(-1)}
                disabled={minutes <= 1}
                aria-label="Decrease duration by 1 minute"
                className="flex h-13 w-13 items-center justify-center rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] transition-colors hover:border-[var(--md-primary)] hover:bg-[var(--md-surface-container)] disabled:opacity-40"
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="text-center min-w-[164px]">
                <span className="font-display text-[clamp(4.25rem,8vw,5.75rem)] font-light leading-none tracking-[-0.04em] tabular-nums text-[var(--md-on-surface)]">
                  {String(minutes).padStart(2, '0')}
                </span>
                <span className="ml-2 font-display-italic text-xl text-[var(--md-primary)]">
                  min
                </span>
              </div>

              <button
                type="button"
                onClick={() => adjustMinutes(1)}
                disabled={minutes >= 90}
                aria-label="Increase duration by 1 minute"
                className="flex h-13 w-13 items-center justify-center rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] transition-colors hover:border-[var(--md-primary)] hover:bg-[var(--md-surface-container)] disabled:opacity-40"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Presets */}
            <div
              role="group"
              aria-label="Duration presets"
              className="flex flex-wrap justify-center gap-2"
            >
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMinutes(preset)}
                  aria-pressed={minutes === preset}
                  className={`min-h-[42px] rounded-full px-4 py-1.5 text-sm tabular-nums transition-colors whitespace-nowrap ${
                    minutes === preset
                      ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                      : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] font-medium'
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>

          {/* Warm-up & Interval Bell Options */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[var(--md-outline-variant)] pt-6">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--md-on-surface)]">
                Warm-Up Countdown
              </p>
              <div
                role="group"
                aria-label="Warm-up countdown"
                className="flex flex-wrap gap-2"
              >
                {([0, 5, 10] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setWarmup(sec)}
                    aria-pressed={warmup === sec}
                    className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                      warmup === sec
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                        : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    {sec === 0 ? 'None' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--md-on-surface)]">
                Interval Singing Bowl
              </p>
              <div
                role="group"
                aria-label="Interval bell frequency"
                className="flex flex-wrap gap-2"
              >
                {(
                  [
                    { val: 0, label: 'Off' },
                    { val: -1, label: 'Halfway' },
                    { val: 5, label: 'Every 5m' },
                    { val: 10, label: 'Every 10m' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setIntervalBell(opt.val)}
                    aria-pressed={intervalBell === opt.val}
                    className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      intervalBell === opt.val
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                        : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Eyes-Free Haptic Breath Pulses */}
          <div className="relative z-10 space-y-3 border-t border-[var(--md-outline-variant)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface)]">
                  <Vibrate
                    className="h-3.5 w-3.5 text-[var(--md-tertiary)]"
                    aria-hidden="true"
                  />
                  Haptic Breath Pulses
                </p>
                <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                  {hapticSupported
                    ? 'Subtle vibration at each inhale & exhale for eyes-free meditation.'
                    : 'Activates tactile inhale & exhale pulses on supported mobile devices.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleTestHapticPulse}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface)] px-3 py-1 text-xs font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap"
              >
                <motion.span
                  key={hapticPreviewKey}
                  initial={hapticPreviewKey > 0 ? { scale: 1.25 } : false}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.35 }}
                  className="inline-flex"
                >
                  <Vibrate className="h-3.5 w-3.5 text-[var(--md-tertiary)]" aria-hidden="true" />
                </motion.span>
                Test Pulse
              </button>
            </div>

            <div
              role="group"
              aria-label="Haptic breath pacer cadence"
              className="flex flex-wrap gap-2"
            >
              {TIMER_BREATH_PACERS.map((pacer) => {
                const active =
                  breathPacer === pacer.id &&
                  (pacer.id === 'off' || preferences.hapticsEnabled);
                return (
                  <button
                    key={pacer.id}
                    type="button"
                    onClick={() => handleSelectBreathPacer(pacer.id)}
                    aria-pressed={active}
                    className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] font-semibold'
                        : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    {pacer.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleBegin}
            className="relative z-10 flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--md-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:bg-[var(--md-primary-hover)] active:scale-[0.99]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Start {minutes}-Minute Timer
          </button>
        </section>

        {/* Right: Soundscape Studio Panel */}
        <aside className="lg:col-span-6 rounded-[2rem] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-6 sm:p-8 flex flex-col justify-between">
          <SoundscapeMixer
            mix={preferences.soundscapeMix}
            onChangeMix={handleMixChange}
            isPreviewing={isPreviewing}
            onTogglePreview={handleTogglePreview}
            onTestBowl={handleTestBowl}
          />
        </aside>
      </div>
    </div>
  );
}
