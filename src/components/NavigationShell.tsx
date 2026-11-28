import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Compass,
  Moon,
  SlidersHorizontal,
  Sun,
  SunMedium,
  Timer,
  Wind,
} from 'lucide-react';
import type { NavDestination } from '../types';

interface NavigationShellProps {
  active: NavDestination;
  onSelect: (dest: NavDestination) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenPreferences: () => void;
  mindfulDaysThisWeek: number;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: NavDestination;
  label: string;
  index: string;
  icon: typeof SunMedium;
}[] = [
  { id: 'today', label: 'Today', index: '01', icon: SunMedium },
  { id: 'guided', label: 'Guided', index: '02', icon: Compass },
  { id: 'breathe', label: 'Breathe', index: '03', icon: Wind },
  { id: 'timer', label: 'Timer', index: '04', icon: Timer },
  { id: 'journal', label: 'Journal', index: '05', icon: BookOpen },
];

export function NavigationShell({
  active,
  onSelect,
  theme,
  onToggleTheme,
  onOpenPreferences,
  mindfulDaysThisWeek,
  children,
}: NavigationShellProps) {
  return (
    <div className="min-h-dvh bg-[var(--md-surface)] tierra-grain text-[var(--md-on-surface)] md:flex">
      {/* Medium (Navigation Rail) & Expanded (Architectural Drawer) */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-[88px] xl:w-[248px] md:shrink-0 md:flex-col md:justify-between border-r border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)]/85 backdrop-blur-sm sticky top-0 h-dvh py-7 px-3 xl:px-5"
      >
        <div className="space-y-10">
          {/* Expressive Architectural Brand Lockup */}
          <button
            type="button"
            onClick={() => onSelect('today')}
            className="group flex items-center justify-center xl:justify-start gap-3 px-2 py-1 rounded-2xl text-left w-full min-h-[48px]"
            aria-label="Tierra Home"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="h-8 w-8 shrink-0 text-[var(--md-primary)] transition-transform duration-300 group-hover:scale-105"
              fill="none"
            >
              <circle
                cx="16"
                cy="16"
                r="13.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M7.5 20.5C11.2 16 20.8 16 24.5 20.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="16" cy="11.2" r="2.6" fill="currentColor" />
            </svg>
            <span className="hidden xl:inline font-display text-2xl font-normal tracking-tight text-[var(--md-on-surface)] whitespace-nowrap shrink-0">
              Tierra
            </span>
          </button>

          {/* Navigation Items with Shared Motion Active Plane */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ id, label, index, icon: Icon }) => {
              const isSelected = active === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`relative group flex w-full flex-col xl:flex-row items-center justify-center xl:justify-between gap-1 xl:gap-3 rounded-2xl xl:rounded-full px-2 xl:px-4 py-2 xl:py-3 min-h-[48px] transition-colors ${
                    isSelected
                      ? 'text-[var(--md-on-primary-container)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] font-medium'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="desktop-nav-indicator"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 36,
                      }}
                      aria-hidden="true"
                      className="hidden xl:block absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
                    />
                  )}

                  <span className="relative z-10 flex flex-col xl:flex-row items-center gap-1 xl:gap-3.5">
                    <span
                      className={`relative flex h-8 w-14 xl:h-auto xl:w-auto items-center justify-center rounded-full transition-colors ${
                        isSelected
                          ? 'bg-[var(--md-primary-container)] xl:bg-transparent text-[var(--md-on-primary-container)]'
                          : 'group-hover:bg-[var(--md-surface-container)] xl:group-hover:bg-transparent'
                      }`}
                    >
                      <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] xl:text-sm whitespace-nowrap shrink-0">
                      {label}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`hidden xl:inline relative z-10 font-mono-tabular text-[11px] transition-opacity ${
                      isSelected
                        ? 'opacity-80 text-[var(--md-on-primary-container)]'
                        : 'opacity-45 group-hover:opacity-80'
                    }`}
                  >
                    {index}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Rhythm Ledger & Controls */}
        <div className="space-y-4">
          <div className="hidden xl:block border-t border-[var(--md-outline-variant)] pt-4 px-2 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[var(--md-on-surface-variant)]">
                Weekly Rhythm
              </span>
              <span className="font-mono-tabular text-xs font-medium text-[var(--md-primary)]">
                {mindfulDaysThisWeek}/7
              </span>
            </div>
            <div
              aria-hidden="true"
              className="grid grid-cols-7 gap-1"
            >
              {Array.from({ length: 7 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors ${
                    idx < mindfulDaysThisWeek
                      ? 'bg-[var(--md-tertiary)]'
                      : 'bg-[var(--md-surface-container-high)]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col xl:flex-row items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="flex min-h-[44px] w-full items-center justify-center xl:justify-start gap-2.5 rounded-full px-3 py-2 text-xs font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">
                {theme === 'dark' ? 'Daylight Stone' : 'Evening Basalt'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPreferences}
              aria-label="Open preferences"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col tierra-sunlit-stage">
        {/* Compact Mobile Top App Bar (52px) */}
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[var(--md-outline-variant)] bg-[var(--tierra-scrim-surface)] px-4 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => onSelect('today')}
            className="flex items-center gap-2 min-h-[44px]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="h-6 w-6 shrink-0 text-[var(--md-primary)]"
              fill="none"
            >
              <circle
                cx="16"
                cy="16"
                r="13.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M7.5 20.5C11.2 16 20.8 16 24.5 20.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="16" cy="11.2" r="2.5" fill="currentColor" />
            </svg>
            <span className="font-display text-xl font-normal tracking-tight whitespace-nowrap shrink-0">
              Tierra
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenPreferences}
              aria-label="Open preferences"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container)]"
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 pt-6 pb-24 sm:px-7 md:px-10 md:py-10 md:pb-14">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isSelected = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={isSelected ? 'page' : undefined}
                className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 py-1"
              >
                <span className="relative flex h-7 w-12 items-center justify-center rounded-full">
                  {isSelected && (
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-[19px] w-[19px] transition-colors ${
                      isSelected
                        ? 'text-[var(--md-on-primary-container)]'
                        : 'text-[var(--md-on-surface-variant)]'
                    }`}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={`text-[11px] leading-tight whitespace-nowrap ${
                    isSelected
                      ? 'font-semibold text-[var(--md-on-surface)]'
                      : 'font-medium text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
