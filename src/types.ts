export type NavDestination = 'today' | 'guided' | 'breathe' | 'timer' | 'journal';

export type MoodId = 'grounded' | 'calm' | 'grateful' | 'restless' | 'tired' | 'tense';

export interface MoodMeta {
  id: MoodId;
  label: string;
  description: string;
  recommendedCategory: SessionCategory;
}

export type SessionCategory = 'Morning' | 'Calm' | 'Focus' | 'Body' | 'Sleep';

export type SoundscapeCategoryId =
  | 'calm-noise'
  | 'nature'
  | 'classical'
  | 'binaural'
  | 'ambient';

export interface SoundscapeMix {
  // 1. Calm Noise
  whiteNoise: number;
  pinkNoise: number;
  brownNoise: number;
  greenNoise: number;
  // 2. Nature Sounds
  rain: number;
  oceanWaves: number;
  flowingStream: number;
  wind: number;
  // 3. Classical Music
  clairDeLune: number;
  moonlightSonata: number;
  // 4. Binaural Beats (Stereo L/R)
  binauralAlpha: number;
  binauralTheta: number;
  binauralDelta: number;
  // 5. Ambient Music
  ambientDrift: number;
  ambientStrings: number;
  drone: number;
}

export type SoundscapeChannelId = keyof SoundscapeMix;

export interface SoundscapeCategoryMeta {
  id: SoundscapeCategoryId;
  label: string;
  shortLabel: string;
  summary: string;
  headphonesRequired?: boolean;
}

export interface SoundscapeChannelMeta {
  id: SoundscapeChannelId;
  category: SoundscapeCategoryId;
  label: string;
  detailLabel?: string;
  description: string;
  headphonesRequired?: boolean;
}

export interface GuidedCue {
  /** Fraction of session elapsed (0 to 1) when this cue becomes active */
  atProgress: number;
  heading: string;
  instruction: string;
}

export interface GuidedSession {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: SessionCategory;
  durationMinutes: number;
  coverImage: string;
  coverAlt: string;
  fallbackTone: 'terracotta' | 'stone' | 'sage' | 'dusk';
  recommendedMoods: MoodId[];
  audioLabel: string;
  defaultMix: SoundscapeMix;
  cues: GuidedCue[];
}

export type BreathPhaseLabel = 'Inhale' | 'Hold' | 'Exhale' | 'Rest';

export type CoachVoiceName = 'Kore' | 'Zephyr' | 'Charon';

export type CoachVoiceSelection = CoachVoiceName | 'device';

export interface CoachVoiceOption {
  id: CoachVoiceSelection;
  label: string;
  tone: string;
  isOffline?: boolean;
}

export type TimerBreathPacerId = 'off' | 'calm-46' | 'coherent-55' | 'deep-446';

export interface TimerBreathPacerOption {
  id: TimerBreathPacerId;
  label: string;
  cadenceLabel: string;
  phases: { label: BreathPhaseLabel; seconds: number }[];
}

export interface BreathingPhase {
  label: BreathPhaseLabel;
  seconds: number;
  guidance: string;
  /** Natural, varied spoken phrases for human-like breathing coaching */
  spokenCues: string[];
}

export interface BreathingPattern {
  id: string;
  name: string;
  cadenceLabel: string;
  tagline: string;
  description: string;
  phases: BreathingPhase[];
  defaultCycles: number;
}

export type PracticeType = 'guided' | 'breathing' | 'timer';

export interface SessionRecord {
  id: string;
  type: PracticeType;
  title: string;
  durationSeconds: number;
  completedAt: string; // ISO string
  moodBefore?: MoodId;
  moodAfter?: MoodId;
  reflectionNote?: string;
}

export interface MoodEntry {
  id: string;
  mood: MoodId;
  note?: string;
  recordedAt: string; // ISO string
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  favoriteSessionIds: string[];
  soundscapeMix: SoundscapeMix;
  voiceGuidanceEnabled: boolean;
  hapticsEnabled: boolean;
  timerBreathPacer: TimerBreathPacerId;
  defaultTimerMinutes: number;
  warmupSeconds: 0 | 5 | 10;
  intervalBellMinutes: 0 | 5 | 10 | -1; // -1 represents halfway
}

export interface ActivePracticeConfig {
  mode: 'guided' | 'timer';
  title: string;
  subtitle?: string;
  durationSeconds: number;
  warmupSeconds: number;
  intervalBellMinutes: 0 | 5 | 10 | -1;
  timerBreathPacer?: TimerBreathPacerId;
  guidedSession?: GuidedSession;
  initialMix: SoundscapeMix;
  moodBefore?: MoodId;
}

export interface PendingCompletion {
  type: PracticeType;
  title: string;
  durationSeconds: number;
  moodBefore?: MoodId;
}
