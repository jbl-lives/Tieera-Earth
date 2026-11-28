import { useState } from 'react';
import { Download, Moon, Sun, Trash2, X } from 'lucide-react';
import type { UserPreferences } from '../types';

interface PreferencesDialogProps {
  preferences: UserPreferences;
  sessionsCount: number;
  moodsCount: number;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onExportData: () => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export function PreferencesDialog({
  preferences,
  sessionsCount,
  moodsCount,
  onUpdatePreferences,
  onExportData,
  onClearHistory,
  onClose,
}: PreferencesDialogProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preferences-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--md-outline-variant)] bg-[var(--md-surface)] p-6 pb-safe space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="preferences-heading"
            className="font-display text-2xl font-normal text-[var(--md-on-surface)]"
          >
            Preferences
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Appearance */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
            Appearance
          </p>
          <div
            role="group"
            aria-label="Color theme"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'light' })}
              aria-pressed={preferences.theme === 'light'}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border text-sm font-medium transition-colors ${
                preferences.theme === 'light'
                  ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                  : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)]'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              Daylight Stone
            </button>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'dark' })}
              aria-pressed={preferences.theme === 'dark'}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border text-sm font-medium transition-colors ${
                preferences.theme === 'dark'
                  ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                  : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              Evening Basalt
            </button>
          </div>
        </div>

        {/* Voice Guidance Default */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--md-outline-variant)] pt-4">
          <div>
            <p className="text-sm font-semibold text-[var(--md-on-surface)]">
              Spoken Guided Prompts
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Read timed meditation cues aloud via browser speech synthesis
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.voiceGuidanceEnabled}
            onClick={() =>
              onUpdatePreferences({
                voiceGuidanceEnabled: !preferences.voiceGuidanceEnabled,
              })
            }
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              preferences.voiceGuidanceEnabled
                ? 'bg-[var(--md-primary)]'
                : 'bg-[var(--md-surface-container-high)] border border-[var(--md-outline)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full transition-transform ${
                preferences.voiceGuidanceEnabled
                  ? 'translate-x-7 bg-[var(--md-on-primary)]'
                  : 'translate-x-1.5 bg-[var(--md-outline)]'
              }`}
            />
          </button>
        </div>

        {/* Haptic Breath Pulses */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--md-outline-variant)] pt-4">
          <div>
            <p className="text-sm font-semibold text-[var(--md-on-surface)]">
              Haptic Breath Pulses
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Subtle vibration cues at each inhale and exhale on supported
              devices
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.hapticsEnabled}
            onClick={() =>
              onUpdatePreferences({
                hapticsEnabled: !preferences.hapticsEnabled,
              })
            }
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              preferences.hapticsEnabled
                ? 'bg-[var(--md-tertiary)]'
                : 'bg-[var(--md-surface-container-high)] border border-[var(--md-outline)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full transition-transform ${
                preferences.hapticsEnabled
                  ? 'translate-x-7 bg-[var(--md-on-tertiary)]'
                  : 'translate-x-1.5 bg-[var(--md-outline)]'
              }`}
            />
          </button>
        </div>

        {/* Local Data Management */}
        <div className="space-y-3 border-t border-[var(--md-outline-variant)] pt-4">
          <div>
            <p className="text-sm font-semibold text-[var(--md-on-surface)]">
              Local Storage
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] tabular-nums">
              {sessionsCount} {sessionsCount === 1 ? 'session' : 'sessions'} ·{' '}
              {moodsCount} mood {moodsCount === 1 ? 'check-in' : 'check-ins'}{' '}
              saved privately in this browser.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportData}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--md-secondary-container)] px-4 py-2 text-xs font-semibold text-[var(--md-on-secondary-container)] hover:opacity-90 whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export JSON
            </button>

            {!confirmClear ? (
              <button
                type="button"
                disabled={sessionsCount === 0 && moodsCount === 0}
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--md-outline-variant)] px-4 py-2 text-xs font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-error-container)] hover:text-[var(--md-on-error-container)] disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear History
              </button>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs text-[var(--md-on-error-container)]">
                <span>Erase all saved sessions and notes?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[34px] px-2 font-medium hover:underline"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="min-h-[34px] rounded-full bg-[var(--md-error)] px-3.5 py-1 font-semibold text-white"
                  >
                    Erase
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
