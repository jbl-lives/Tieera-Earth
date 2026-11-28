import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { MOODS, getMoodMeta } from '../data/catalog';
import { formatReadableDuration, type DayRhythm } from '../lib/storage';
import type {
  MoodEntry,
  MoodId,
  NavDestination,
  SessionRecord,
} from '../types';

interface JournalViewProps {
  sessions: SessionRecord[];
  moods: MoodEntry[];
  weeklyRhythm: DayRhythm[];
  mindfulDaysThisWeek: number;
  gentleStreak: number;
  totalMinutes: number;
  onAddMoodCheckIn: (mood: MoodId, note?: string) => void;
  onUpdateSessionNote: (sessionId: string, note: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onDeleteMood: (moodId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

type TimelineFilter = 'all' | 'guided' | 'breathing' | 'timer' | 'moods';

type TimelineItem =
  | { kind: 'session'; timestamp: number; data: SessionRecord }
  | { kind: 'mood'; timestamp: number; data: MoodEntry };

export function JournalView({
  sessions,
  moods,
  weeklyRhythm,
  mindfulDaysThisWeek,
  gentleStreak,
  totalMinutes,
  onAddMoodCheckIn,
  onUpdateSessionNote,
  onDeleteSession,
  onDeleteMood,
  onNavigate,
}: JournalViewProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [newMood, setNewMood] = useState<MoodId>('grounded');
  const [newMoodNote, setNewMoodNote] = useState('');

  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const timeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];
    if (
      filter === 'all' ||
      filter === 'guided' ||
      filter === 'breathing' ||
      filter === 'timer'
    ) {
      sessions.forEach((s) => {
        if (filter === 'all' || s.type === filter) {
          items.push({
            kind: 'session',
            timestamp: new Date(s.completedAt).getTime(),
            data: s,
          });
        }
      });
    }
    if (filter === 'all' || filter === 'moods') {
      moods.forEach((m) => {
        items.push({
          kind: 'mood',
          timestamp: new Date(m.recordedAt).getTime(),
          data: m,
        });
      });
    }
    return items.sort((a, b) => b.timestamp - a.timestamp);
  }, [sessions, moods, filter]);

  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMoodCheckIn(newMood, newMoodNote.trim() || undefined);
    setNewMoodNote('');
    setCheckInOpen(false);
  };

  const startEditing = (session: SessionRecord) => {
    setEditingSessionId(session.id);
    setEditingNoteText(session.reflectionNote ?? '');
    setPendingDeleteId(null);
  };

  const commitEdit = (sessionId: string) => {
    onUpdateSessionNote(sessionId, editingNoteText.trim());
    setEditingSessionId(null);
    setEditingNoteText('');
  };

  const formatTimestamp = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-8">
      {/* Expressive Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--md-outline-variant)] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(2.1rem,4vw,3.3rem)] font-light leading-[1.06] tracking-[-0.02em] text-[var(--md-on-surface)]">
            Practice{' '}
            <span className="font-display-italic font-normal text-[var(--md-primary)]">
              Journal
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-[var(--md-on-surface-variant)] max-w-[56ch]">
            A private ledger of your sessions, mood shifts, and reflections
            stored locally in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCheckInOpen((v) => !v)}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:bg-[var(--md-primary-hover)] active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Log Check-In
        </button>
      </header>

      {/* Inline Mood & Reflection Composer */}
      {checkInOpen && (
        <form
          onSubmit={handleSaveCheckIn}
          className="rounded-3xl border border-[var(--md-primary)] bg-[var(--md-surface-container-low)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-normal text-[var(--md-on-surface)]">
              New Mood Check-In
            </h2>
            <button
              type="button"
              onClick={() => setCheckInOpen(false)}
              aria-label="Close check-in form"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="group"
            aria-label="Choose mood"
            className="flex flex-wrap gap-2"
          >
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setNewMood(m.id)}
                aria-pressed={newMood === m.id}
                className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm transition-colors whitespace-nowrap ${
                  newMood === m.id
                    ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                    : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] font-medium'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="standalone-mood-note"
              className="block text-xs font-semibold text-[var(--md-on-surface-variant)]"
            >
              Reflection Note (Optional)
            </label>
            <textarea
              id="standalone-mood-note"
              rows={2}
              value={newMoodNote}
              onChange={(e) => setNewMoodNote(e.target.value)}
              placeholder="What is present in your mind or body right now?"
              className="w-full rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface)] p-3.5 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:border-[var(--md-primary)] focus:outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCheckInOpen(false)}
              className="min-h-[42px] rounded-full px-4 py-2 text-sm font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-full bg-[var(--md-primary)] px-5 py-2 text-sm font-semibold text-[var(--md-on-primary)]"
            >
              Save Check-In
            </button>
          </div>
        </form>
      )}

      {/* Open Editorial Stat Band & 7-Day Rhythm */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-[var(--md-outline-variant)] pb-8">
        <div className="lg:col-span-5 grid grid-cols-2 gap-y-6 gap-x-6">
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Gentle Streak
            </p>
            <p className="mt-1 font-display text-4xl font-light tabular-nums text-[var(--md-on-surface)]">
              {String(gentleStreak).padStart(2, '0')}
              <span className="ml-1.5 font-sans text-xs font-medium text-[var(--md-on-surface-variant)]">
                {gentleStreak === 1 ? 'day' : 'days'}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              This Week
            </p>
            <p className="mt-1 font-display text-4xl font-light tabular-nums text-[var(--md-on-surface)]">
              {mindfulDaysThisWeek}
              <span className="font-sans text-sm font-normal text-[var(--md-on-surface-variant)]">
                /7 days
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Total Mindful Time
            </p>
            <p className="mt-1 font-display text-2xl font-normal tabular-nums text-[var(--md-on-surface)]">
              {totalMinutes} min
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Entries Logged
            </p>
            <p className="mt-1 font-display text-2xl font-normal tabular-nums text-[var(--md-on-surface)]">
              {sessions.length + moods.length}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--md-on-surface)]">
              Last 7 Days
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Steady rhythm, never all-or-nothing
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {weeklyRhythm.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-2 text-center"
              >
                <span className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                  {day.weekdayShort}
                </span>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                    day.hasPractice
                      ? 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                      : day.isToday
                      ? 'border-2 border-[var(--md-primary)] text-[var(--md-on-surface)]'
                      : 'bg-[var(--md-surface)] border border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  {day.hasPractice ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    day.dayNumber
                  )}
                </div>
                <span className="font-mono-tabular text-[11px] text-[var(--md-on-surface-variant)]">
                  {day.hasPractice ? `${day.minutes}m` : '·'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div
        role="group"
        aria-label="Filter journal history"
        className="flex flex-wrap items-center gap-2"
      >
        {(
          [
            { id: 'all', label: 'All Entries' },
            { id: 'guided', label: 'Guided' },
            { id: 'breathing', label: 'Breathing' },
            { id: 'timer', label: 'Timer' },
            { id: 'moods', label: 'Mood Check-Ins' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            aria-pressed={filter === tab.id}
            className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] font-medium'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Editorial Reflection Timeline */}
      {timeline.length === 0 ? (
        <div className="rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-12 text-center space-y-3">
          <h2 className="font-display text-2xl font-light text-[var(--md-on-surface)]">
            Your ledger is open
          </h2>
          <p className="mx-auto max-w-[44ch] text-sm text-[var(--md-on-surface-variant)]">
            {filter === 'all'
              ? 'Complete a guided practice, try a quick breathing reset, or record a mood check-in to begin your personal reflection log.'
              : 'No entries match this filter yet.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {filter !== 'all' ? (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="min-h-[44px] rounded-full bg-[var(--md-secondary-container)] px-5 py-2 text-sm font-semibold text-[var(--md-on-secondary-container)]"
              >
                Show All Entries
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('breathe')}
                  className="min-h-[44px] rounded-full bg-[var(--md-primary)] px-5 py-2 text-sm font-semibold text-[var(--md-on-primary)]"
                >
                  Try Breathing Coach
                </button>
                <button
                  type="button"
                  onClick={() => setCheckInOpen(true)}
                  className="min-h-[44px] rounded-full border border-[var(--md-outline-variant)] px-5 py-2 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
                >
                  Log Mood Check-In
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[var(--md-outline-variant)] border-t border-b border-[var(--md-outline-variant)]">
          {timeline.map((item) => {
            if (item.kind === 'session') {
              const s = item.data;
              const afterMeta = getMoodMeta(s.moodAfter);
              const beforeMeta = getMoodMeta(s.moodBefore);
              const isEditing = editingSessionId === s.id;
              const isConfirmDelete = pendingDeleteId === s.id;

              const typeLabel =
                s.type === 'guided'
                  ? 'Guided'
                  : s.type === 'breathing'
                  ? 'Breathing'
                  : 'Ambient Timer';

              return (
                <article key={s.id} className="py-5 sm:py-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                        {typeLabel}
                        <span aria-hidden="true"> · </span>
                        {formatReadableDuration(s.durationSeconds)}
                        <span aria-hidden="true"> · </span>
                        {formatTimestamp(s.completedAt)}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-normal text-[var(--md-on-surface)]">
                        {s.title}
                      </h3>
                      {(beforeMeta || afterMeta) && (
                        <p className="text-xs font-medium text-[var(--md-tertiary)]">
                          {beforeMeta && afterMeta
                            ? `Mood: ${beforeMeta.label} → ${afterMeta.label}`
                            : afterMeta
                            ? `Felt ${afterMeta.label} afterward`
                            : `Arrived ${beforeMeta?.label}`}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(s)}
                        aria-label={`Edit reflection note for ${s.title}`}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDeleteId((prev) =>
                            prev === s.id ? null : s.id
                          )
                        }
                        aria-label={`Delete ${s.title} entry`}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-error-container)] hover:text-[var(--md-on-error-container)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2.5 pt-1">
                      <label htmlFor={`edit-${s.id}`} className="sr-only">
                        Edit reflection note
                      </label>
                      <textarea
                        id={`edit-${s.id}`}
                        rows={3}
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        placeholder="Add a reflection note..."
                        className="w-full rounded-2xl border border-[var(--md-primary)] bg-[var(--md-surface-container-low)] p-3 text-sm text-[var(--md-on-surface)] focus:outline-none resize-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSessionId(null)}
                          className="min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => commitEdit(s.id)}
                          className="min-h-[38px] rounded-full bg-[var(--md-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--md-on-primary)]"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  ) : (
                    s.reflectionNote && (
                      <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)] max-w-[68ch]">
                        {s.reflectionNote}
                      </p>
                    )
                  )}

                  {isConfirmDelete && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs text-[var(--md-on-error-container)]">
                      <span>Remove this session from your journal?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="min-h-[34px] rounded-full px-3 py-1 font-medium hover:underline"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSession(s.id);
                            setPendingDeleteId(null);
                          }}
                          className="min-h-[34px] rounded-full bg-[var(--md-error)] px-3.5 py-1 font-semibold text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            }

            const m = item.data;
            const moodMeta = getMoodMeta(m.mood);
            const isConfirmDelete = pendingDeleteId === m.id;

            return (
              <article key={m.id} className="py-5 sm:py-6 space-y-2.5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                      Mood Check-In
                      <span aria-hidden="true"> · </span>
                      {formatTimestamp(m.recordedAt)}
                    </p>
                    <h3 className="font-display text-xl font-normal text-[var(--md-on-surface)]">
                      Feeling{' '}
                      <span className="font-display-italic text-[var(--md-primary)]">
                        {moodMeta?.label ?? m.mood}
                      </span>
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPendingDeleteId((prev) => (prev === m.id ? null : m.id))
                    }
                    aria-label="Delete mood check-in"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-error-container)] hover:text-[var(--md-on-error-container)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {m.note && (
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)] max-w-[68ch]">
                    {m.note}
                  </p>
                )}

                {isConfirmDelete && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs text-[var(--md-on-error-container)]">
                    <span>Remove this mood check-in?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="min-h-[34px] rounded-full px-3 py-1 font-medium hover:underline"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMood(m.id);
                          setPendingDeleteId(null);
                        }}
                        className="min-h-[34px] rounded-full bg-[var(--md-error)] px-3.5 py-1 font-semibold text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
