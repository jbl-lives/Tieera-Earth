import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BreatheView } from './components/BreatheView';
import { CompletionSheet } from './components/CompletionSheet';
import { GuidedView } from './components/GuidedView';
import { JournalView } from './components/JournalView';
import { NavigationShell } from './components/NavigationShell';
import { PreferencesDialog } from './components/PreferencesDialog';
import { SessionPlayerOverlay } from './components/SessionPlayerOverlay';
import { TimerView } from './components/TimerView';
import { TodayView } from './components/TodayView';
import { getMoodMeta } from './data/catalog';
import {
  computePracticeStats,
  exportPracticeJson,
  loadPracticeState,
  savePracticeState,
  toLocalDateKey,
  type StoredPracticeState,
} from './lib/storage';
import type {
  ActivePracticeConfig,
  GuidedSession,
  MoodEntry,
  MoodId,
  NavDestination,
  PendingCompletion,
  SessionRecord,
  SoundscapeMix,
  TimerBreathPacerId,
  UserPreferences,
} from './types';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [initialLoad] = useState(() => loadPracticeState());
  const [practiceState, setPracticeState] = useState<StoredPracticeState>(
    initialLoad.state
  );
  const [storageWarning, setStorageWarning] = useState<boolean>(
    !initialLoad.storageAvailable
  );

  const [activeDest, setActiveDest] = useState<NavDestination>('today');
  const [activePractice, setActivePractice] =
    useState<ActivePracticeConfig | null>(null);
  const [pendingCompletion, setPendingCompletion] =
    useState<PendingCompletion | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [moodSavedNotice, setMoodSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (practiceState.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [practiceState.preferences.theme]);

  useEffect(() => {
    const ok = savePracticeState(practiceState);
    if (!ok) {
      setStorageWarning(true);
    }
  }, [practiceState]);

  const stats = useMemo(
    () => computePracticeStats(practiceState.sessions),
    [practiceState.sessions]
  );

  const latestMoodToday = useMemo<MoodId | undefined>(() => {
    const todayKey = toLocalDateKey(new Date());
    const todayEntry = practiceState.moods.find(
      (m) => toLocalDateKey(new Date(m.recordedAt)) === todayKey
    );
    return todayEntry?.mood;
  }, [practiceState.moods]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPracticeState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
      },
    }));
  };

  const handleToggleTheme = () => {
    updatePreferences({
      theme: practiceState.preferences.theme === 'dark' ? 'light' : 'dark',
    });
  };

  const handleToggleFavorite = (sessionId: string) => {
    const current = practiceState.preferences.favoriteSessionIds;
    const next = current.includes(sessionId)
      ? current.filter((id) => id !== sessionId)
      : [...current, sessionId];
    updatePreferences({ favoriteSessionIds: next });
  };

  const handleAddMoodCheckIn = (mood: MoodId, note?: string) => {
    const entry: MoodEntry = {
      id: createId('mood'),
      mood,
      note,
      recordedAt: new Date().toISOString(),
    };
    setPracticeState((prev) => ({
      ...prev,
      moods: [entry, ...prev.moods],
    }));

    const label = getMoodMeta(mood)?.label ?? mood;
    setMoodSavedNotice(`Saved "${label}" check-in`);
    window.setTimeout(() => {
      setMoodSavedNotice((current) =>
        current === `Saved "${label}" check-in` ? null : current
      );
    }, 3200);
  };

  const handleStartGuided = (session: GuidedSession) => {
    setActivePractice({
      mode: 'guided',
      title: session.title,
      subtitle: session.subtitle,
      durationSeconds: session.durationMinutes * 60,
      warmupSeconds: 5,
      intervalBellMinutes: 0,
      guidedSession: session,
      initialMix: { ...session.defaultMix },
      moodBefore: latestMoodToday,
    });
  };

  const handleStartTimer = (cfg: {
    durationMinutes: number;
    warmupSeconds: 0 | 5 | 10;
    intervalBellMinutes: 0 | 5 | 10 | -1;
    timerBreathPacer: TimerBreathPacerId;
    mix: SoundscapeMix;
  }) => {
    setActivePractice({
      mode: 'timer',
      title: `${cfg.durationMinutes}-Minute Ambient Timer`,
      durationSeconds: cfg.durationMinutes * 60,
      warmupSeconds: cfg.warmupSeconds,
      intervalBellMinutes: cfg.intervalBellMinutes,
      timerBreathPacer: cfg.timerBreathPacer,
      initialMix: { ...cfg.mix },
      moodBefore: latestMoodToday,
    });
  };

  const handlePracticeComplete = (completion: PendingCompletion) => {
    setActivePractice(null);
    setPendingCompletion({
      ...completion,
      moodBefore: completion.moodBefore ?? latestMoodToday,
    });
  };

  const commitSessionRecord = (details?: {
    moodAfter?: MoodId;
    reflectionNote?: string;
  }) => {
    if (!pendingCompletion) return;
    const record: SessionRecord = {
      id: createId('session'),
      type: pendingCompletion.type,
      title: pendingCompletion.title,
      durationSeconds: pendingCompletion.durationSeconds,
      completedAt: new Date().toISOString(),
      moodBefore: pendingCompletion.moodBefore,
      moodAfter: details?.moodAfter,
      reflectionNote: details?.reflectionNote,
    };

    setPracticeState((prev) => ({
      ...prev,
      sessions: [record, ...prev.sessions],
    }));
    setPendingCompletion(null);
  };

  const handleUpdateSessionNote = (sessionId: string, note: string) => {
    setPracticeState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, reflectionNote: note || undefined }
          : s
      ),
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setPracticeState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  };

  const handleDeleteMood = (moodId: string) => {
    setPracticeState((prev) => ({
      ...prev,
      moods: prev.moods.filter((m) => m.id !== moodId),
    }));
  };

  const handleClearHistory = () => {
    setPracticeState((prev) => ({
      ...prev,
      sessions: [],
      moods: [],
    }));
  };

  return (
    <MotionConfig reducedMotion="user">
      <NavigationShell
        active={activeDest}
        onSelect={setActiveDest}
        theme={practiceState.preferences.theme}
        onToggleTheme={handleToggleTheme}
        onOpenPreferences={() => setPreferencesOpen(true)}
        mindfulDaysThisWeek={stats.mindfulDaysThisWeek}
      >
        {storageWarning && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container)] px-4 py-3 text-xs text-[var(--md-on-surface-variant)]"
          >
            Browser storage is currently restricted—your sessions will stay
            active during this visit but may not persist after closing the tab.
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDest}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeDest === 'today' && (
              <TodayView
                latestMoodToday={latestMoodToday}
                onLogQuickMood={(mood) => handleAddMoodCheckIn(mood)}
                onStartGuided={handleStartGuided}
                onNavigate={setActiveDest}
                weeklyRhythm={stats.weeklyRhythm}
                mindfulDaysThisWeek={stats.mindfulDaysThisWeek}
                gentleStreak={stats.gentleStreak}
                totalMinutes={stats.totalMinutes}
                sessionsCount={stats.sessionsCount}
                moodSavedNotice={moodSavedNotice}
              />
            )}

            {activeDest === 'guided' && (
              <GuidedView
                favoriteIds={practiceState.preferences.favoriteSessionIds}
                onToggleFavorite={handleToggleFavorite}
                onStartGuided={handleStartGuided}
              />
            )}

            {activeDest === 'breathe' && (
              <BreatheView
                hapticsEnabled={practiceState.preferences.hapticsEnabled}
                onToggleHaptics={(enabled) =>
                  updatePreferences({ hapticsEnabled: enabled })
                }
                onCompleteBreathing={(completion) =>
                  setPendingCompletion({
                    ...completion,
                    moodBefore: latestMoodToday,
                  })
                }
              />
            )}

            {activeDest === 'timer' && (
              <TimerView
                preferences={practiceState.preferences}
                onUpdatePreferences={updatePreferences}
                onStartTimer={handleStartTimer}
              />
            )}

            {activeDest === 'journal' && (
              <JournalView
                sessions={practiceState.sessions}
                moods={practiceState.moods}
                weeklyRhythm={stats.weeklyRhythm}
                mindfulDaysThisWeek={stats.mindfulDaysThisWeek}
                gentleStreak={stats.gentleStreak}
                totalMinutes={stats.totalMinutes}
                onAddMoodCheckIn={handleAddMoodCheckIn}
                onUpdateSessionNote={handleUpdateSessionNote}
                onDeleteSession={handleDeleteSession}
                onDeleteMood={handleDeleteMood}
                onNavigate={setActiveDest}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </NavigationShell>

      <AnimatePresence>
        {activePractice && (
          <SessionPlayerOverlay
            config={activePractice}
            voiceGuidanceDefault={
              practiceState.preferences.voiceGuidanceEnabled
            }
            onVoiceGuidanceChange={(enabled) =>
              updatePreferences({ voiceGuidanceEnabled: enabled })
            }
            hapticsDefault={practiceState.preferences.hapticsEnabled}
            onHapticsChange={(enabled) =>
              updatePreferences({ hapticsEnabled: enabled })
            }
            onComplete={handlePracticeComplete}
            onDiscard={() => setActivePractice(null)}
          />
        )}
      </AnimatePresence>

      {pendingCompletion && (
        <CompletionSheet
          completion={pendingCompletion}
          onSave={(details) => commitSessionRecord(details)}
          onSkip={() => commitSessionRecord()}
        />
      )}

      {preferencesOpen && (
        <PreferencesDialog
          preferences={practiceState.preferences}
          sessionsCount={practiceState.sessions.length}
          moodsCount={practiceState.moods.length}
          onUpdatePreferences={updatePreferences}
          onExportData={() => exportPracticeJson(practiceState)}
          onClearHistory={handleClearHistory}
          onClose={() => setPreferencesOpen(false)}
        />
      )}
    </MotionConfig>
  );
}
