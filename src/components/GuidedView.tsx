import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Play, Search, X } from 'lucide-react';
import { GUIDED_SESSIONS, SESSION_CATEGORIES } from '../data/catalog';
import type { GuidedSession, SessionCategory } from '../types';
import { ResilientImage } from './ResilientImage';

interface GuidedViewProps {
  favoriteIds: string[];
  onToggleFavorite: (sessionId: string) => void;
  onStartGuided: (session: GuidedSession) => void;
}

type DurationFilter = 'all' | 'short' | 'long';

export function GuidedView({
  favoriteIds,
  onToggleFavorite,
  onStartGuided,
}: GuidedViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    SessionCategory | 'All'
  >('All');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    GUIDED_SESSIONS[0].id
  );
  const [mobileSheetSession, setMobileSheetSession] =
    useState<GuidedSession | null>(null);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDED_SESSIONS.filter((session) => {
      if (selectedCategory !== 'All' && session.category !== selectedCategory) {
        return false;
      }
      if (durationFilter === 'short' && session.durationMinutes >= 10) {
        return false;
      }
      if (durationFilter === 'long' && session.durationMinutes < 10) {
        return false;
      }
      if (savedOnly && !favoriteIds.includes(session.id)) {
        return false;
      }
      if (q) {
        const haystack =
          `${session.title} ${session.subtitle} ${session.category} ${session.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, durationFilter, savedOnly, favoriteIds, searchQuery]);

  const activePreview =
    filteredSessions.find((s) => s.id === selectedSessionId) ??
    filteredSessions[0] ??
    null;

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    durationFilter !== 'all' ||
    savedOnly ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory('All');
    setDurationFilter('all');
    setSavedOnly(false);
    setSearchQuery('');
  };

  const handleSelectSession = (session: GuidedSession) => {
    setSelectedSessionId(session.id);
    if (window.innerWidth < 1024) {
      setMobileSheetSession(session);
    }
  };

  return (
    <div className="space-y-8">
      {/* Expressive Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--md-outline-variant)] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(2.1rem,4vw,3.3rem)] font-light leading-[1.06] tracking-[-0.02em] text-[var(--md-on-surface)]">
            Guided{' '}
            <span className="font-display-italic font-normal text-[var(--md-primary)]">
              Library
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-[var(--md-on-surface-variant)] max-w-[56ch]">
            Unhurried sessions with timed guidance prompts, singing bowl
            intervals, and blended ambient layers.
          </p>
        </div>

        <p className="font-display text-3xl sm:text-4xl font-light tabular-nums text-[var(--md-on-surface)]">
          {String(filteredSessions.length).padStart(2, '0')}
          <span className="ml-2 font-sans text-xs font-medium text-[var(--md-on-surface-variant)]">
            {filteredSessions.length === 1 ? 'practice' : 'practices'}
          </span>
        </p>
      </header>

      {/* Search & Dependable Filter Controls */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-on-surface-variant)]"
              aria-hidden="true"
            />
            <label htmlFor="guided-search" className="sr-only">
              Search guided sessions
            </label>
            <input
              id="guided-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by mood, intention, or focus..."
              className="min-h-[44px] w-full rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] pl-11 pr-4 py-2 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:border-[var(--md-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <div
              role="group"
              aria-label="Filter by session length"
              className="inline-flex items-center rounded-full border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-1 shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'Any length' },
                  { id: 'short', label: 'Under 10m' },
                  { id: 'long', label: '10m+' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDurationFilter(opt.id)}
                  aria-pressed={durationFilter === opt.id}
                  className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    durationFilter === opt.id
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              aria-pressed={savedOnly}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                savedOnly
                  ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                  : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              Saved
            </button>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-2"
        >
          {(['All', ...SESSION_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                    : 'bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] border border-[var(--md-outline-variant)] hover:bg-[var(--md-surface-container)] font-medium'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Index + Sticky Monolith Preview */}
      {filteredSessions.length === 0 ? (
        <div className="rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] p-12 text-center space-y-3">
          <p className="font-display text-2xl font-light text-[var(--md-on-surface)]">
            No matching practices found
          </p>
          <p className="text-sm text-[var(--md-on-surface-variant)]">
            Try clearing one of your active filters to return to the full
            library.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-full bg-[var(--md-secondary-container)] px-5 py-2 text-sm font-semibold text-[var(--md-on-secondary-container)] transition-opacity hover:opacity-90"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Open Hairline Editorial Index */}
          <div className="lg:col-span-7 divide-y divide-[var(--md-outline-variant)] border-t border-b border-[var(--md-outline-variant)]">
            {filteredSessions.map((session, idx) => {
              const isSelected = activePreview?.id === session.id;
              const isFav = favoriteIds.includes(session.id);

              return (
                <div
                  key={session.id}
                  className={`group flex items-center gap-4 py-4 px-3 -mx-3 rounded-2xl transition-colors ${
                    isSelected
                      ? 'bg-[var(--md-surface-container-low)]'
                      : 'hover:bg-[var(--md-surface-container-low)]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectSession(session)}
                    className="flex flex-1 items-center gap-4 text-left min-w-0"
                  >
                    <span className="hidden sm:inline font-mono-tabular text-xs font-medium text-[var(--md-primary)] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="h-18 w-22 sm:h-20 sm:w-26 shrink-0 overflow-hidden rounded-2xl">
                      <ResilientImage
                        src={session.coverImage}
                        alt={session.coverAlt}
                        fallbackTone={session.fallbackTone}
                        title={session.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                        {session.durationMinutes} min
                        <span aria-hidden="true"> · </span>
                        {session.category}
                      </p>
                      <h2
                        className={`font-display text-lg sm:text-xl font-normal leading-snug truncate transition-colors ${
                          isSelected
                            ? 'text-[var(--md-primary)]'
                            : 'text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)]'
                        }`}
                      >
                        {session.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] line-clamp-1">
                        {session.subtitle}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(session.id)}
                      aria-label={
                        isFav
                          ? `Remove ${session.title} from saved`
                          : `Save ${session.title}`
                      }
                      aria-pressed={isFav}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] hover:text-[var(--md-primary)]"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isFav
                            ? 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                            : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartGuided(session)}
                      aria-label={`Start ${session.title}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] transition-colors hover:bg-[var(--md-primary-hover)] lg:hidden"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Supporting Monolith Preview Pane */}
          {activePreview && (
            <aside
              aria-label="Selected session preview"
              className="hidden lg:block lg:col-span-5 sticky top-8"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePreview.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden rounded-[2rem] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <ResilientImage
                      src={activePreview.coverImage}
                      alt={activePreview.coverAlt}
                      fallbackTone={activePreview.fallbackTone}
                      title={activePreview.title}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#18110D]/80 via-[#18110D]/20 to-transparent"
                    />
                    <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between text-[#FAF6F2]">
                      <span className="text-xs font-medium text-[#FAF6F2]/85">
                        {activePreview.category} · {activePreview.audioLabel}
                      </span>
                      <span className="font-display text-3xl font-light tabular-nums leading-none">
                        {activePreview.durationMinutes}m
                      </span>
                    </div>
                  </div>

                  <div className="p-6 sm:p-7 space-y-5">
                    <div className="space-y-2">
                      <h2 className="font-display text-2xl font-normal leading-tight text-[var(--md-on-surface)]">
                        {activePreview.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                        {activePreview.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 border-t border-[var(--md-outline-variant)] pt-4">
                      <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">
                        Practice Arc ({activePreview.cues.length} steps)
                      </h3>
                      <ol className="space-y-2">
                        {activePreview.cues.map((cue, index) => (
                          <li
                            key={cue.heading}
                            className="flex items-baseline gap-3 text-sm"
                          >
                            <span className="font-mono-tabular text-xs text-[var(--md-primary)]">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[var(--md-on-surface)]">
                              {cue.heading}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onStartGuided(activePreview)}
                        className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-6 py-3 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:bg-[var(--md-primary-hover)] active:scale-[0.98] whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        Start Session
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(activePreview.id)}
                        aria-label={
                          favoriteIds.includes(activePreview.id)
                            ? 'Remove from saved'
                            : 'Save session'
                        }
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--md-outline-variant)] text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container)]"
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            favoriteIds.includes(activePreview.id)
                              ? 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                              : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </aside>
          )}
        </div>
      )}

      {/* Mobile Session Detail Bottom Sheet */}
      {mobileSheetSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-session-title"
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSheetSession(null)}
        >
          <div
            className="w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-[var(--md-surface)] border-t border-[var(--md-outline-variant)] pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1.5 w-10 rounded-full bg-[var(--md-outline-variant)]" />
            </div>

            <div className="p-5 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                    {mobileSheetSession.durationMinutes} min ·{' '}
                    {mobileSheetSession.category} ·{' '}
                    {mobileSheetSession.audioLabel}
                  </p>
                  <h2
                    id="mobile-session-title"
                    className="font-display text-2xl text-[var(--md-on-surface)]"
                  >
                    {mobileSheetSession.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetSession(null)}
                  aria-label="Close preview"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                {mobileSheetSession.description}
              </p>

              <div className="space-y-2 border-t border-[var(--md-outline-variant)] pt-4">
                <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">
                  Practice Arc
                </h3>
                <ol className="space-y-1.5">
                  {mobileSheetSession.cues.map((cue, idx) => (
                    <li
                      key={cue.heading}
                      className="flex items-baseline gap-2.5 text-sm"
                    >
                      <span className="font-mono-tabular text-xs text-[var(--md-primary)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[var(--md-on-surface)]">
                        {cue.heading}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <button
                type="button"
                onClick={() => {
                  const target = mobileSheetSession;
                  setMobileSheetSession(null);
                  onStartGuided(target);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-6 py-3 text-sm font-semibold text-[var(--md-on-primary)]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
