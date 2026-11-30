import React, { useState } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F5F5F3] text-[#242424] select-none ${className}`}
        aria-label={alt}
      >
        <span className="font-display text-lg font-bold tracking-[0.2em] uppercase text-[#111111]">
          DOUBLE ONE
        </span>
        <span className="mt-1 text-[11px] text-neutral-500 max-w-[80%] truncate">
          {alt}
        </span>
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
      loading="lazy"
    />
  );
}
