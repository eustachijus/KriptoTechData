export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return '$0.00';
  const abs = Math.abs(value);
  if (abs === 0) return '$0.00';
  if (abs >= 1000) {
    return `$${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (abs >= 1) {
    return `$${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })}`;
  }
  if (abs >= 0.01) {
    return `$${value.toFixed(4)}`;
  }
  if (abs >= 0.0001) {
    return `$${value.toFixed(6)}`;
  }
  return `$${value.toPrecision(4)}`;
}

export function formatCompactUsd(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '$0';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatSignedPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00%';
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatTimeLt(isoString: string, lang: 'lt' | 'en' = 'lt'): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString(lang === 'en' ? 'en-GB' : 'lt-LT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function getSignalTextClass(
  signalType: 'strong_rebound' | 'moderate_watch' | 'falling_knife' | 'neutral'
): string {
  switch (signalType) {
    case 'strong_rebound':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'moderate_watch':
      return 'text-amber-600 dark:text-amber-400';
    case 'falling_knife':
      return 'text-rose-600 dark:text-rose-400';
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function getChangeColorClass(value: number): string {
  if (value > 0.05) return 'text-emerald-600 dark:text-emerald-400';
  if (value < -0.05) return 'text-rose-600 dark:text-rose-400';
  return 'text-slate-500 dark:text-slate-400';
}
