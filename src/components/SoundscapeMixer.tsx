import { useMemo, useState } from 'react';
import { Bell, Headphones, Volume2, VolumeX } from 'lucide-react';
import {
  EMPTY_SOUNDSCAPE_MIX,
  SOUNDSCAPE_CATEGORIES,
  SOUNDSCAPE_CHANNELS,
} from '../data/catalog';
import type {
  SoundscapeCategoryId,
  SoundscapeChannelId,
  SoundscapeMix,
} from '../types';

interface SoundscapeMixerProps {
  mix: SoundscapeMix;
  onChangeMix: (next: SoundscapeMix) => void;
  isPreviewing?: boolean;
  onTogglePreview?: () => void;
  onTestBowl?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  compact?: boolean;
}

export function SoundscapeMixer({
  mix,
  onChangeMix,
  isPreviewing,
  onTogglePreview,
  onTestBowl,
  muted = false,
  onToggleMute,
  compact = false,
}: SoundscapeMixerProps) {
  const [activeCategory, setActiveCategory] =
    useState<SoundscapeCategoryId>('calm-noise');

  const categoryMeta = useMemo(
    () =>
      SOUNDSCAPE_CATEGORIES.find((c) => c.id === activeCategory) ??
      SOUNDSCAPE_CATEGORIES[0],
    [activeCategory]
  );

  const visibleChannels = useMemo(
    () => SOUNDSCAPE_CHANNELS.filter((ch) => ch.category === activeCategory),
    [activeCategory]
  );

  const activeChannels = useMemo(
    () => SOUNDSCAPE_CHANNELS.filter((ch) => (mix[ch.id] ?? 0) > 0.01),
    [mix]
  );

  const activeCountByCategory = useMemo(() => {
    const counts: Record<SoundscapeCategoryId, number> = {
      'calm-noise': 0,
      nature: 0,
      classical: 0,
      binaural: 0,
      ambient: 0,
    };
    activeChannels.forEach((ch) => {
      counts[ch.category] += 1;
    });
    return counts;
  }, [activeChannels]);

  const handleChannel = (id: SoundscapeChannelId, value: number) => {
    onChangeMix({
      ...EMPTY_SOUNDSCAPE_MIX,
      ...mix,
      [id]: value,
    });
  };

  const handleToggleChannel = (id: SoundscapeChannelId) => {
    const current = mix[id] ?? 0;
    handleChannel(id, current > 0.01 ? 0 : 0.45);
  };

  const handleSilenceAll = () => {
    onChangeMix({ ...EMPTY_SOUNDSCAPE_MIX });
  };

  const hasAnySound = activeChannels.length > 0;

  return (
    <div className="space-y-5">
      {/* Header & Preview / Audio Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-normal text-[var(--md-on-surface)]">
            Sound Studio
          </h3>
          {!compact && (
            <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)]">
              Blend calm noise, nature, classical piano, binaural beats, and
              ambient layers.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--md-outline-variant)] px-3.5 py-2 text-xs font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] whitespace-nowrap shrink-0"
              aria-pressed={muted}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
              {muted ? 'Muted' : 'Audio On'}
            </button>
          )}

          {onTogglePreview && (
            <button
              type="button"
              onClick={onTogglePreview}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isPreviewing
                  ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                  : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
              }`}
              aria-pressed={isPreviewing}
            >
              {isPreviewing ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              {isPreviewing ? 'Stop Preview' : 'Preview Mix'}
            </button>
          )}
        </div>
      </div>

      {/* Prominent Friendly Headphones Notice */}
      <div
        role="note"
        aria-label="Headphones recommendation"
        className="flex items-start gap-3.5 rounded-2xl border border-[var(--md-primary)]/25 bg-[var(--md-primary-container)] px-4 py-3.5 text-[var(--md-on-primary-container)]"
      >
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]">
          <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div className="space-y-0.5 min-w-0">
          <p className="text-sm font-semibold leading-snug">
            Use headphones for the most immersive experience
          </p>
          <p className="text-xs leading-relaxed opacity-90">
            Putting on headphones deepens every soundscape and is essential for{' '}
            <span className="font-semibold">Binaural Beats</span>, which send
            two slightly different tones separately to each ear.
          </p>
        </div>
      </div>

      {/* 5 Sound Category Selector Tabs */}
      <div
        role="tablist"
        aria-label="Sound categories"
        className="flex flex-wrap gap-1.5"
      >
        {SOUNDSCAPE_CATEGORIES.map((cat) => {
          const selected = cat.id === activeCategory;
          const activeCount = activeCountByCategory[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
                selected
                  ? 'bg-[var(--md-on-surface)] text-[var(--md-surface)] font-semibold'
                  : 'border border-[var(--md-outline-variant)] bg-[var(--md-surface)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)] font-medium'
              }`}
            >
              <span>{cat.shortLabel}</span>
              {activeCount > 0 && (
                <span
                  aria-label={`${activeCount} active`}
                  className={`font-mono-tabular text-[11px] ${
                    selected
                      ? 'text-[var(--md-surface)]/80'
                      : 'text-[var(--md-primary)] font-semibold'
                  }`}
                >
                  · {activeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Category Editorial Overview */}
      <div className="space-y-2 border-b border-[var(--md-outline-variant)] pb-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm font-semibold text-[var(--md-on-surface)]">
            {categoryMeta.label}
          </h4>
          {categoryMeta.headphonesRequired && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-primary)]">
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              Headphones required for left/right stereo tones
            </span>
          )}
        </div>
        <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--md-on-surface-variant)]">
          {categoryMeta.summary}
        </p>
      </div>

      {/* Sound Channels in Active Category */}
      <div role="tabpanel" aria-label={categoryMeta.label} className="space-y-4">
        {visibleChannels.map((channel) => {
          const pct = Math.round((mix[channel.id] ?? 0) * 100);
          const isActive = pct > 0;

          return (
            <div
              key={channel.id}
              className="space-y-2 border-b border-[var(--md-outline-variant)]/60 pb-3.5 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleChannel(channel.id)}
                    aria-pressed={isActive}
                    className={`text-left text-sm font-semibold transition-colors hover:text-[var(--md-primary)] ${
                      isActive
                        ? 'text-[var(--md-primary)]'
                        : 'text-[var(--md-on-surface)]'
                    }`}
                  >
                    {channel.label}
                  </button>
                  {channel.detailLabel && (
                    <span className="text-xs text-[var(--md-on-surface-variant)] truncate">
                      · {channel.detailLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono-tabular text-xs text-[var(--md-on-surface-variant)] w-9 text-right">
                    {pct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleChannel(channel.id)}
                    aria-label={
                      isActive
                        ? `Turn off ${channel.label}`
                        : `Turn on ${channel.label}`
                    }
                    className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                        : 'border border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    {isActive ? 'On' : 'Add'}
                  </button>
                </div>
              </div>

              <input
                id={`mix-${channel.id}`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={pct}
                onChange={(e) =>
                  handleChannel(channel.id, Number(e.target.value) / 100)
                }
                className="m3-slider"
                aria-label={`${channel.label} volume`}
              />

              <p className="text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
                {channel.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Active Mix Summary + Singing Bowl / Silence Controls */}
      <div className="space-y-3 border-t border-[var(--md-outline-variant)] pt-3.5">
        <p className="text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
          {hasAnySound ? (
            <>
              <span className="font-semibold text-[var(--md-on-surface)]">
                Active mix:{' '}
              </span>
              {activeChannels
                .map(
                  (ch) =>
                    `${ch.label} ${Math.round((mix[ch.id] ?? 0) * 100)}%`
                )
                .join(' · ')}
            </>
          ) : (
            'All ambient channels silent — pure singing bowl mode.'
          )}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {onTestBowl ? (
            <button
              type="button"
              onClick={onTestBowl}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--md-secondary-container)] px-4 py-2 text-xs font-semibold text-[var(--md-on-secondary-container)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              Test Singing Bowl
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={handleSilenceAll}
            disabled={!hasAnySound}
            className="min-h-[40px] rounded-full px-3 py-2 text-xs font-medium text-[var(--md-on-surface-variant)] transition-colors hover:text-[var(--md-on-surface)] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Silence All
          </button>
        </div>
      </div>
    </div>
  );
}
