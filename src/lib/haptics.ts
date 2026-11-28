import type { BreathPhaseLabel } from '../types';

/**
 * Subtle Vibration API controller for tactile, eyes-free breathing and timer cues.
 * Uses distinct, gentle durations so users can feel the difference between
 * inhalation (soft rising double-tap) and exhalation (warm tapering release)
 * without looking at the screen.
 */
class HapticsController {
  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    );
  }

  private trigger(pattern: number | number[]): boolean {
    if (!this.isSupported()) return false;
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }

  public cancel(): void {
    if (!this.isSupported()) return;
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore browser restrictions
    }
  }

  /** Soft rising double-tap marking the beginning of inhalation */
  public pulseInhale(): boolean {
    return this.trigger([35, 65, 55]);
  }

  /** Warm tapering release marking the beginning of exhalation */
  public pulseExhale(): boolean {
    return this.trigger([70, 55, 30]);
  }

  /** Ultra-gentle single stillness tap for breath retention */
  public pulseHold(): boolean {
    return this.trigger(22);
  }

  /** Subtle quiet rest tap at the bottom of the breath */
  public pulseRest(): boolean {
    return this.trigger(18);
  }

  public pulseBreathPhase(phase: BreathPhaseLabel): boolean {
    switch (phase) {
      case 'Inhale':
        return this.pulseInhale();
      case 'Exhale':
        return this.pulseExhale();
      case 'Hold':
        return this.pulseHold();
      case 'Rest':
        return this.pulseRest();
    }
  }

  /** Gentle confirmation cadence for opening bowl / session start */
  public pulseStart(): boolean {
    return this.trigger([40, 80, 40]);
  }

  /** Subtle interval singing bowl reminder */
  public pulseInterval(): boolean {
    return this.trigger([35, 70, 35]);
  }

  /** Warm three-beat closing cadence when a session completes */
  public pulseComplete(): boolean {
    return this.trigger([45, 90, 45, 90, 80]);
  }

  /** Demonstrates inhale pulse followed by exhale pulse */
  public pulsePreview(): boolean {
    return this.trigger([35, 65, 55, 260, 70, 55, 30]);
  }
}

export const haptics = new HapticsController();
