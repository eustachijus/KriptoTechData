import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AnalyzedCoin, MemeReversalPick, MemeTradeAction } from '../types/crypto';
import {
  formatCompactUsd,
  formatSignedPct,
  formatTimeLt,
  formatUsd,
  getChangeColorClass,
} from '../utils/format';
import { CoinAvatar } from './CoinAvatar';
import { MiniSparkline } from './MiniSparkline';

interface TopMemeReversalsProps {
  picks: MemeReversalPick[];
  isRefreshing?: boolean;
  onManualRefresh?: () => void;
  onSelectCoin: (coin: AnalyzedCoin) => void;
}

const ACTION_CLASSES: Record<
  MemeTradeAction,
  {
    containerClass: string;
    labelClass: string;
  }
> = {
  BUY: {
    containerClass:
      'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
    labelClass: 'text-emerald-600 dark:text-emerald-400',
  },
  SELL: {
    containerClass:
      'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300',
    labelClass: 'text-rose-600 dark:text-rose-400',
  },
  HOLD: {
    containerClass:
      'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-300',
    labelClass: 'text-amber-600 dark:text-amber-400',
  },
};

export function TopMemeReversals({
  picks,
  isRefreshing = false,
  onManualRefresh,
  onSelectCoin,
}: TopMemeReversalsProps) {
  const { lang, t } = useLanguage();
  const [secondsLeft, setSecondsLeft] = useState(60);
  const latestUpdatedAt = picks[0]?.updatedAt ?? picks[0]?.coin.lastUpdated;

  useEffect(() => {
    setSecondsLeft(60);
  }, [latestUpdatedAt]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 60 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!picks || picks.length === 0) return null;

  return (
    <section aria-label={t.memes.ariaLabel}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.memes.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.memes.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <span>
            {latestUpdatedAt ? `${formatTimeLt(latestUpdatedAt, lang)} · ` : ''}
            {t.memes.nextUpdateIn(secondsLeft)}
          </span>
          {onManualRefresh && (
            <button
              type="button"
              onClick={onManualRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-medium border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-[#101826] text-slate-700 dark:text-slate-200 hover:border-sky-500/60 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{t.memes.refreshBtn}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {picks.slice(0, 3).map((pick) => {
          const { coin } = pick;
          const action: MemeTradeAction = pick.recommendation ?? 'HOLD';
          const style = ACTION_CLASSES[action] ?? ACTION_CLASSES.HOLD;
          const actionText = t.memes.actions[action] ?? t.memes.actions.HOLD;
          const reason =
            lang === 'en'
              ? pick.recommendationReasonEn || pick.recommendationReason
              : pick.recommendationReason;

          return (
            <button
              key={coin.id}
              type="button"
              onClick={() => onSelectCoin(coin)}
              className="text-left p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826] hover:border-sky-500/60 dark:hover:border-sky-500/60 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              {/* Header: Avatar, Name/Symbol, Price & 24h % */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CoinAvatar
                    src={coin.image}
                    symbol={coin.symbol}
                    name={coin.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {coin.name}{' '}
                      <span className="font-mono font-normal text-xs text-slate-500 dark:text-slate-400">
                        {coin.symbol}
                      </span>
                    </div>
                    <div className={`text-[11px] font-medium mt-0.5 ${style.labelClass}`}>
                      {actionText.bias}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {formatUsd(coin.currentPrice)}
                  </div>
                  <div className={`text-[11px] ${getChangeColorClass(coin.priceChange24h)}`}>
                    {formatSignedPct(coin.priceChange24h)}
                  </div>
                </div>
              </div>

              {/* Live 1-Min BUY / SELL / HOLD Recommendation Block */}
              <div
                className={`px-3 py-2 rounded-md border flex items-center justify-between gap-2 ${style.containerClass}`}
              >
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-sm font-mono font-bold tracking-wide">
                    {action}
                  </span>
                  <span className="text-xs font-medium truncate">
                    {actionText.label}
                  </span>
                </div>
                <div className="text-right shrink-0 font-mono tabular-nums">
                  <span className="text-xs font-semibold">
                    {pick.recommendationConfidencePct}%
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug -mt-1">
                {reason}
              </div>

              {/* 30d Mini Swing Sparkline + Key Reversal Stat */}
              <div className="flex items-center justify-between gap-3 py-2 border-y border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.memes.reversals30dLabel}
                  </div>
                  <div className="text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {pick.reversals30d}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      {t.memes.timesUnit}
                    </span>
                  </div>
                </div>

                <MiniSparkline
                  data={pick.sparkline30d}
                  isNegative={coin.priceChange24h < 0}
                  width={108}
                  height={32}
                />
              </div>

              {/* Intraday metrics row */}
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-sans block">
                    {t.memes.dailySwing}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    ±{pick.avgDailySwingPct}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 font-sans block">
                    {t.memes.liquidity}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCompactUsd(coin.totalVolume)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 dark:text-slate-400 font-sans block">
                    {t.memes.intradayFit}
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {pick.intradayFitScore}/100
                  </span>
                </div>
              </div>

              {/* Intraday Buy/Sell Corridor */}
              <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
                <span>{t.memes.corridor1d}</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {formatUsd(pick.buyZoneLow)} – {formatUsd(pick.sellZoneHigh)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
