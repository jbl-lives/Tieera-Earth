import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTone?: 'terracotta' | 'stone' | 'sage' | 'dusk';
  title?: string;
}

const TONE_CLASSES: Record<
  NonNullable<ResilientImageProps['fallbackTone']>,
  string
> = {
  terracotta:
    'from-[#C87458] via-[#A9563B] to-[#6B3321] text-[#FAF6F2]',
  stone:
    'from-[#D6C7B9] via-[#B8A493] to-[#7D6B5E] text-[#231B17]',
  sage:
    'from-[#9EB093] via-[#6F8266] to-[#46543F] text-[#FAF6F2]',
  dusk:
    'from-[#5C463C] via-[#3B2B24] to-[#1D1512] text-[#F2EAE3]',
};

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTone = 'terracotta',
  title,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${TONE_CLASSES[fallbackTone]} ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 160 120"
          className="h-24 w-32 opacity-25"
          fill="none"
        >
          <circle
            cx="80"
            cy="60"
            r="44"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="80"
            cy="60"
            r="26"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M24 92C48 76 112 76 136 92"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        {title && (
          <span className="sr-only">{title}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
