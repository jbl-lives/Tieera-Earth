import {
  DEFAULT_SOUNDSCAPE_MIX,
  EMPTY_SOUNDSCAPE_MIX,
  GUIDED_SESSIONS,
} from '../data/catalog';
import type {
  GuidedSession,
  MoodEntry,
  MoodId,
  SessionRecord,
  UserPreferences,
} from '../types';

const STORAGE_KEY = 'tierra_practice_data_v1';

export interface StoredPracticeState {
  sessions: SessionRecord[];
  moods: MoodEntry[];
  preferences: UserPreferences;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  favoriteSessionIds: ['morning-courtyard-grounding'],
  soundscapeMix: { ...DEFAULT_SOUNDSCAPE_MIX },
  voiceGuidanceEnabled: false,
  hapticsEnabled: true,
  timerBreathPacer: 'coherent-55',
  defaultTimerMinutes: 10,
  warmupSeconds: 5,
  intervalBellMinutes: 5,
};

export function loadPracticeState(): {
  state: StoredPracticeState;
  storageAvailable: boolean;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        state: {
          sessions: [],
          moods: [],
          preferences: { ...DEFAULT_PREFERENCES },
        },
        storageAvailable: true,
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredPracticeState>;
    const prefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(parsed.preferences ?? {}),
      soundscapeMix: {
        ...EMPTY_SOUNDSCAPE_MIX,
        ...(parsed.preferences?.soundscapeMix ?? DEFAULT_SOUNDSCAPE_MIX),
      },
      favoriteSessionIds: Array.isArray(parsed.preferences?.favoriteSessionIds)
        ? parsed.preferences!.favoriteSessionIds
        : DEFAULT_PREFERENCES.favoriteSessionIds,
    };

    return {
      state: {
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        moods: Array.isArray(parsed.moods) ? parsed.moods : [],
        preferences: prefs,
      },
      storageAvailable: true,
    };
  } catch {
    return {
      state: {
        sessions: [],
        moods: [],
        preferences: { ...DEFAULT_PREFERENCES },
      },
      storageAvailable: false,
    };
  }
}

export function savePracticeState(state: StoredPracticeState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DayRhythm {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  minutes: number;
  sessionCount: number;
  hasPractice: boolean;
}

export function computePracticeStats(sessions: SessionRecord[]) {
  const minutesByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();

  let totalSeconds = 0;
  for (const s of sessions) {
    totalSeconds += s.durationSeconds;
    const key = toLocalDateKey(new Date(s.completedAt));
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + s.durationSeconds / 60);
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  // Last 7 days ending today
  const today = new Date();
  const weeklyRhythm: DayRhythm[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = toLocalDateKey(d);
    const mins = Math.round(minutesByDay.get(key) ?? 0);
    const count = countByDay.get(key) ?? 0;
    weeklyRhythm.push({
      dateKey: key,
      weekdayShort: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
      dayNumber: d.getDate(),
      isToday: offset === 0,
      minutes: mins,
      sessionCount: count,
      hasPractice: count > 0,
    });
  }

  // Gentle streak: counts consecutive days ending today or yesterday
  let gentleStreak = 0;
  const checkDate = new Date(today);
  const todayKey = toLocalDateKey(checkDate);
  if (!countByDay.has(todayKey)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  while (countByDay.has(toLocalDateKey(checkDate))) {
    gentleStreak += 1;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  const mindfulDaysThisWeek = weeklyRhythm.filter((d) => d.hasPractice).length;
  const totalMinutes = Math.round(totalSeconds / 60);

  return {
    weeklyRhythm,
    mindfulDaysThisWeek,
    gentleStreak,
    totalMinutes,
    sessionsCount: sessions.length,
  };
}

export function getTimeOfDayGreeting(): {
  greeting: string;
  period: 'morning' | 'afternoon' | 'evening';
} {
  const hour = new Date().getHours();
  if (hour < 12) return { greeting: 'Good morning', period: 'morning' };
  if (hour < 18) return { greeting: 'Good afternoon', period: 'afternoon' };
  return { greeting: 'Good evening', period: 'evening' };
}

export function getRecommendedSession(
  latestMood?: MoodId
): GuidedSession {
  if (latestMood) {
    const matched = GUIDED_SESSIONS.find((s) =>
      s.recommendedMoods.includes(latestMood)
    );
    if (matched) return matched;
  }

  const { period } = getTimeOfDayGreeting();
  if (period === 'morning') return GUIDED_SESSIONS[0];
  if (period === 'afternoon') return GUIDED_SESSIONS[1];
  return GUIDED_SESSIONS[4];
}

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatReadableDuration(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} sec`;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

export function exportPracticeJson(state: StoredPracticeState): void {
  const payload = {
    app: 'Tierra Meditation',
    exportedAt: new Date().toISOString(),
    ...state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tierra-journal-${toLocalDateKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
