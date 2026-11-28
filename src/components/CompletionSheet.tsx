import { useState } from 'react';
import { Check } from 'lucide-react';
import { MOODS } from '../data/catalog';
import { formatReadableDuration } from '../lib/storage';
import type { MoodId, PendingCompletion } from '../types';

interface CompletionSheetProps {
  completion: PendingCompletion;
  onSave: (details: { moodAfter?: MoodId; reflectionNote?: string }) => void;
  onSkip: () => void;
}

export function CompletionSheet({
  completion,
  onSave,
  onSkip,
}: CompletionSheetProps) {
  const [moodAfter, setMoodAfter] = useState<MoodId | undefined>(undefined);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      moodAfter,
      reflectionNote: note.trim() || undefined,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface)] p-6 sm:p-7 pb-safe space-y-6"
      >
        <div className="flex justify-center sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-[var(--md-outline-variant)]" />
        </div>

        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]">
            <Check className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
            Session Complete · {formatReadableDuration(completion.durationSeconds)}
          </p>
          <h2
            id="completion-heading"
            className="font-display text-2xl sm:text-3xl font-normal text-[var(--md-on-surface)]"
          >
            {completion.title}
          </h2>
        </div>

        {/* Post-Session Mood Check-In */}
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[var(--md-on-surface)]">
            How do you feel now?{' '}
            <span className="font-normal text-[var(--md-on-surface-variant)]">
              (Optional)
            </span>
          </p>
          <div
            role="group"
            aria-label="Post-session mood"
            className="flex flex-wrap gap-2"
          >
            {MOODS.map((m) => {
              const selected = moodAfter === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setMoodAfter((prev) => (prev === m.id ? undefined : m.id))
                  }
                  aria-pressed={selected}
                  className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                      : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reflection Note */}
        <div className="space-y-2">
          <label
            htmlFor="completion-note"
            className="block text-sm font-semibold text-[var(--md-on-surface)]"
          >
            Reflection Note{' '}
            <span className="font-normal text-[var(--md-on-surface-variant)]">
              (Optional)
            </span>
          </label>
          <textarea
            id="completion-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Any shift in your breath, body, or thoughts worth noticing..."
            className="w-full rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-3.5 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:border-[var(--md-primary)] focus:outline-none resize-none"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[46px] rounded-full px-5 py-2.5 text-sm font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap"
          >
            Save Without Note
          </button>
          <button
            type="submit"
            className="min-h-[46px] rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)] transition-colors hover:bg-[var(--md-primary-hover)] whitespace-nowrap"
          >
            Save to Journal
          </button>
        </div>
      </form>
    </div>
  );
}
