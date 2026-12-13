import { useState } from 'react';

interface CoinAvatarProps {
  src?: string;
  symbol: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CoinAvatar({ src, symbol, name, size = 'md' }: CoinAvatarProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 text-xs'
      : 'w-7 h-7 text-[11px]';

  if (!src || failed) {
    return (
      <div
        className={`${dims} rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center font-mono font-semibold text-slate-700 dark:text-slate-200 shrink-0 select-none`}
        aria-label={name}
      >
        {symbol.slice(0, 3).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} (${symbol})`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims} rounded-full object-cover shrink-0 bg-slate-100 dark:bg-slate-800`}
      loading="lazy"
    />
  );
}
