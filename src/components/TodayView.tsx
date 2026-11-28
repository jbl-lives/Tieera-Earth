import { ArrowRight, Check, Headphones, Play, Timer, Wind } from 'lucide-react';
import { MOODS, getMoodMeta } from '../data/catalog';
import {
  getRecommendedSession,
  getTimeOfDayGreeting,
  type DayRhythm,
} from '../lib/storage';
import type { GuidedSession, MoodId, NavDestination } from '../types';
import { ResilientImage } from './ResilientImage';

interface TodayViewProps {
  latestMoodToday?: MoodId;
  onLogQuickMood: (mood: MoodId) => void;
  onStartGuided: (session: GuidedSession) => void;
  onNavigate: (dest: NavDestination) => void;
  weeklyRhythm: DayRhythm[];
  mindfulDaysThisWeek: number;
  gentleStreak: number;
  totalMinutes: number;
  sessionsCount: number;
  moodSavedNotice: string | null;
}

export function TodayView({
  latestMoodToday,
  onLogQuickMood,
  onStartGuided,
  onNavigate,
  weeklyRhythm,
  mindfulDaysThisWeek,
  gentleStreak,
  totalMinutes,
  sessionsCount,
  moodSavedNotice,
}: TodayViewProps) {
  const { greeting, period } = getTimeOfDayGreeting();
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const featuredSession = getRecommendedSession(latestMoodToday);
  const currentMoodMeta = getMoodMeta(latestMoodToday);

  const poeticInvitation =
    period === 'morning'
      ? 'quiet clarity'
      : period === 'afternoon'
      ? 'unhurried ground'
      : 'evening stillness';

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Asymmetric Editorial Opening */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end border-b border-[var(--md-outline-variant)] pb-7">
        <div className="lg:col-span-8 space-y-2">
          <p className="text-xs sm:text-sm font-medium text-[var(--md-on-surface-variant)]">
            {todayLabel}
          </p>
          <h1 className="font-display text-[clamp(2.35rem,5vw,4rem)] font-light leading-[1.04] tracking-[-0.025em] text-[var(--md-on-surface)]">
            {greeting},{' '}
            <span className="font-display-italic font-normal text-[var(--md-primary)]">
              {poeticInvitation}.
            </span>
          </h1>
        </div>

        {/* Expressive Architectural Stat Summary (Open, Unboxed) */}
        <div className="lg:col-span-4 flex items-baseline lg:justify-end gap-8">
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Gentle Streak
            </p>
            <p className="font-display text-3xl sm:text-4xl font-light tabular-nums text-[var(--md-on-surface)]">
              {String(gentleStreak).padStart(2, '0')}
              <span className="ml-1.5 font-sans text-xs font-medium text-[var(--md-on-surface-variant)]">
                {gentleStreak === 1 ? 'day' : 'days'}
              </span>
            </p>
          </div>
          <div className="h-9 w-px bg-[var(--md-outline-variant)]" aria-hidden="true" />
          <div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Total Stillness
            </p>
            <p className="font-display text-3xl sm:text-4xl font-light tabular-nums text-[var(--md-on-surface)]">
              {totalMinutes}
              <span className="ml-1.5 font-sans text-xs font-medium text-[var(--md-on-surface-variant)]">
                min
              </span>
            </p>
          </div>
        </div>
      </header>

      {/* Mood Arrival Horizon */}
      <section aria-labelledby="mood-checkin-heading" className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="mood-checkin-heading"
            className="text-sm font-semibold text-[var(--md-on-surface)]"
          >
            How are you arriving right now?
          </h2>
          {moodSavedNotice ? (
            <p
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--md-tertiary)]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {moodSavedNotice}
            </p>
          ) : currentMoodMeta ? (
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Present as {currentMoodMeta.label} · {currentMoodMeta.description}
            </p>
          ) : (
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Tap to log a check-in and tune today&rsquo;s recommended session
            </p>
          )}
        </div>

        <div
          role="group"
          aria-label="Current mood check-in"
          className="flex flex-wrap gap-2"
        >
          {MOODS.map((mood) => {
            const isSelected = latestMoodToday === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => onLogQuickMood(mood.id)}
                aria-pressed={isSelected}
                className={`min-h-[44px] rounded-full px-5 py-2 text-sm transition-all duration-200 whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                    : 'bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] border border-[var(--md-outline-variant)] hover:border-[var(--md-primary)] hover:bg-[var(--md-surface-container)] font-medium'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Focal Anchor: Layered Architectural Sanctuary Hero */}
      <section aria-labelledby="featured-practice-heading">
        <div className="relative overflow-hidden rounded-[2rem] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Editorial Photography Frame */}
            <div className="relative aspect-[16/10] lg:aspect-auto lg:col-span-7 min-h-[260px] lg:min-h-[410px] overflow-hidden group">
              <ResilientImage
                src={featuredSession.coverImage}
                alt={featuredSession.coverAlt}
                fallbackTone={featuredSession.fallbackTone}
                title={featuredSession.title}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#18110D]/80 via-[#18110D]/20 to-transparent"
              />
              {/* Oversized Typographic Duration Marker over Measured Scrim */}
              <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 text-[#FAF6F2]">
                <div>
                  <p className="text-xs font-medium text-[#FAF6F2]/80">
                    {currentMoodMeta
                      ? `Tuned for feeling ${currentMoodMeta.label.toLowerCase()}`
                      : 'Suggested for this hour'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#FAF6F2]/85">
                    {featuredSession.category} · {featuredSession.audioLabel}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-display text-4xl sm:text-5xl font-light leading-none tabular-nums">
                    {String(featuredSession.durationMinutes).padStart(2, '0')}
                  </span>
                  <span className="ml-1 text-xs font-medium text-[#FAF6F2]/85">
                    min
                  </span>
                </div>
              </div>
            </div>

            {/* Layered Tonal Text Plane */}
            <div className="flex flex-col justify-between gap-8 p-6 sm:p-9 lg:col-span-5 bg-[var(--md-surface-container-low)]">
              <div className="space-y-4">
                <p className="font-mono-tabular text-xs font-medium text-[var(--md-primary)]">
                  Featured Practice · {featuredSession.cues.length} guided steps
                </p>

                <h2
                  id="featured-practice-heading"
                  className="font-display text-[clamp(1.75rem,2.7vw,2.45rem)] font-normal leading-[1.12] tracking-[-0.015em] text-[var(--md-on-surface)]"
                >
                  {featuredSession.title}
                </h2>

                <p className="text-sm sm:text-[15px] leading-[1.68] text-[var(--md-on-surface-variant)] max-w-[44ch]">
                  {featuredSession.description}
                </p>
              </div>

              <div className="space-y-4 pt-2 border-t border-[var(--md-outline-variant)]">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStartGuided(featuredSession)}
                    className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full bg-[var(--md-primary)] px-7 py-3 text-sm font-semibold text-[var(--md-on-primary)] transition-all duration-200 hover:bg-[var(--md-primary-hover)] active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Start Session
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('guided')}
                    className="inline-flex min-h-[50px] items-center gap-1.5 rounded-full px-4 py-3 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap shrink-0"
                  >
                    All Guided
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="inline-flex items-center gap-2 text-xs text-[var(--md-on-surface-variant)]">
                  <Headphones
                    className="h-3.5 w-3.5 shrink-0 text-[var(--md-primary)]"
                    aria-hidden="true"
                  />
                  Use headphones for a more immersive soundscape experience.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Open Architectural Ledger: Weekly Rhythm & Direct Practice Modes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-2">
        {/* Weekly Rhythm Ledger (Unboxed, Hairline Anchored) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--md-outline-variant)] pb-3.5">
            <div>
              <h2 className="font-display text-2xl font-normal text-[var(--md-on-surface)]">
                Weekly Rhythm
              </h2>
              <p className="mt-0.5 text-sm text-[var(--md-on-surface-variant)]">
                {mindfulDaysThisWeek === 0
                  ? 'Begin with three quiet minutes—no pressure, no penalty.'
                  : `${mindfulDaysThisWeek} of 7 mindful days completed across ${sessionsCount} ${
                      sessionsCount === 1 ? 'session' : 'sessions'
                    }.`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="min-h-[40px] rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--md-primary)] transition-colors hover:bg-[var(--md-surface-container)] whitespace-nowrap shrink-0"
            >
              Open Journal
            </button>
          </div>

          <div
            aria-label="Last seven days practice summary"
            className="grid grid-cols-7 gap-2 sm:gap-3"
          >
            {weeklyRhythm.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-2.5 text-center"
              >
                <span className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                  {day.weekdayShort}
                </span>
                <div
                  title={
                    day.hasPractice
                      ? `${day.minutes} min practiced`
                      : 'No practice logged'
                  }
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-transform duration-200 ${
                    day.hasPractice
                      ? 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                      : day.isToday
                      ? 'border-2 border-[var(--md-primary)] text-[var(--md-on-surface)]'
                      : 'bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)]'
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

        {/* Direct Practice Pathways (Clean Hairline Rows, No Nested Boxes) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="border-b border-[var(--md-outline-variant)] pb-3.5">
            <h2 className="font-display text-2xl font-normal text-[var(--md-on-surface)]">
              Direct Practice
            </h2>
            <p className="mt-0.5 text-sm text-[var(--md-on-surface-variant)]">
              Enter breathwork or open silence in one tap.
            </p>
          </div>

          <div className="divide-y divide-[var(--md-outline-variant)]">
            <button
              type="button"
              onClick={() => onNavigate('breathe')}
              className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] transition-transform duration-200 group-hover:scale-105">
                  <Wind className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-lg font-normal text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
                    Paced Breathing Coach
                  </p>
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    Box 4-4-4-4 · 4-7-8 Calm · Coherent 5-5
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[var(--md-primary)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('timer')}
              className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] transition-transform duration-200 group-hover:scale-105">
                  <Timer className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-lg font-normal text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
                    Open Ambient Timer
                  </p>
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    Singing bowls · 4-layer live soundscape
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[var(--md-primary)]"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
