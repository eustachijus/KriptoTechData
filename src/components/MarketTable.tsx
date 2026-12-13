import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Search, Star } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AnalyzedCoin } from '../types/crypto';
import {
  formatCompactUsd,
  formatSignedPct,
  formatUsd,
  getChangeColorClass,
  getSignalTextClass,
} from '../utils/format';
import { CoinAvatar } from './CoinAvatar';
import { MiniSparkline } from './MiniSparkline';

type SortKey =
  | 'marketCapRank'
  | 'currentPrice'
  | 'priceChange1h'
  | 'priceChange24h'
  | 'priceChange7d'
  | 'rsi14'
  | 'zScore'
  | 'bbPercentB'
  | 'volMcap'
  | 'reboundScore';

type QuickFilter = 'all' | 'sharp_drops' | 'strong_rebound' | 'falling_knife';

interface MarketTableProps {
  coins: AnalyzedCoin[];
  watchlist: string[];
  onToggleWatchlist: (coinId: string) => void;
  onSelectCoin: (coin: AnalyzedCoin) => void;
  defaultSort?: SortKey;
  defaultSortDir?: 'asc' | 'desc';
  defaultFilter?: QuickFilter;
  showFilterBar?: boolean;
  hideStablecoinsByDefault?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onResetEmpty?: () => void;
  resetEmptyLabel?: string;
}

export function MarketTable({
  coins,
  watchlist,
  onToggleWatchlist,
  onSelectCoin,
  defaultSort = 'priceChange24h',
  defaultSortDir = 'asc',
  defaultFilter = 'all',
  showFilterBar = true,
  hideStablecoinsByDefault = true,
  emptyTitle,
  emptyDescription,
  onResetEmpty,
  resetEmptyLabel,
}: MarketTableProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<QuickFilter>(defaultFilter);
  const [hideStable, setHideStable] = useState(hideStablecoinsByDefault);
  const [sortKey, setSortKey] = useState<SortKey>(defaultSort);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);

  const watchSet = useMemo(() => new Set(watchlist), [watchlist]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      if (
        key === 'priceChange24h' ||
        key === 'priceChange1h' ||
        key === 'rsi14' ||
        key === 'zScore' ||
        key === 'bbPercentB' ||
        key === 'marketCapRank'
      ) {
        setSortDir('asc');
      } else {
        setSortDir('desc');
      }
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coins
      .filter((c) => {
        if (hideStable && c.isStablecoin) return false;
        if (filter === 'sharp_drops' && !c.isSharpDrop) return false;
        if (filter === 'strong_rebound' && c.rebound.signalType !== 'strong_rebound') return false;
        if (filter === 'falling_knife' && c.rebound.signalType !== 'falling_knife') return false;
        if (q) {
          return (
            c.name.toLowerCase().includes(q) ||
            c.symbol.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        let va = 0;
        let vb = 0;
        switch (sortKey) {
          case 'marketCapRank':
            va = a.marketCapRank;
            vb = b.marketCapRank;
            break;
          case 'currentPrice':
            va = a.currentPrice;
            vb = b.currentPrice;
            break;
          case 'priceChange1h':
            va = a.priceChange1h;
            vb = b.priceChange1h;
            break;
          case 'priceChange24h':
            va = a.priceChange24h;
            vb = b.priceChange24h;
            break;
          case 'priceChange7d':
            va = a.priceChange7d;
            vb = b.priceChange7d;
            break;
          case 'rsi14':
            va = a.technicals.rsi14Hourly;
            vb = b.technicals.rsi14Hourly;
            break;
          case 'zScore':
            va = a.technicals.zScore72h;
            vb = b.technicals.zScore72h;
            break;
          case 'bbPercentB':
            va = a.technicals.bollingerPercentB;
            vb = b.technicals.bollingerPercentB;
            break;
          case 'volMcap':
            va = a.technicals.volumeToMcapPct;
            vb = b.technicals.volumeToMcapPct;
            break;
          case 'reboundScore':
            va = a.rebound.totalScore;
            vb = b.rebound.totalScore;
            break;
        }
        return sortDir === 'asc' ? va - vb : vb - va;
      });
  }, [coins, search, filter, hideStable, sortKey, sortDir]);

  const SortHeader = ({
    label,
    column,
    align = 'right',
  }: {
    label: string;
    column: SortKey;
    align?: 'left' | 'right';
  }) => {
    const active = sortKey === column;
    return (
      <th
        className={`py-2.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400 select-none whitespace-nowrap ${
          align === 'right' ? 'text-right' : 'text-left'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSort(column)}
          className={`inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer ${
            active ? 'text-slate-900 dark:text-slate-100 font-semibold' : ''
          }`}
        >
          <span>{label}</span>
          {active ? (
            sortDir === 'asc' ? (
              <ArrowUp className="w-3 h-3" />
            ) : (
              <ArrowDown className="w-3 h-3" />
            )
          ) : (
            <ArrowUpDown className="w-3 h-3 opacity-40" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="w-full">
      {showFilterBar && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(
              [
                { id: 'all', label: t.table.filters.all },
                { id: 'sharp_drops', label: t.table.filters.sharp_drops },
                { id: 'strong_rebound', label: t.table.filters.strong_rebound },
                { id: 'falling_knife', label: t.table.filters.falling_knife },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={hideStable}
                onChange={(e) => setHideStable(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 accent-sky-600"
              />
              <span>{t.table.hideStable}</span>
            </label>

            <div className="relative flex-1 sm:w-60 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.table.searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-16 px-6 text-center border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {emptyTitle ?? t.table.emptyTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {emptyDescription ?? t.table.emptyDescription}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFilter('all');
              setHideStable(false);
              onResetEmpty?.();
            }}
            className="mt-4 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
          >
            {resetEmptyLabel ?? t.table.resetLabel}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                <th className="py-2.5 pl-3 pr-1 w-8" aria-label={t.table.watchAriaHeader} />
                <SortHeader label="#" column="marketCapRank" align="left" />
                <th className="py-2.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {t.table.cols.coin}
                </th>
                <SortHeader label={t.table.cols.price} column="currentPrice" />
                <SortHeader label={t.table.cols.h1} column="priceChange1h" />
                <SortHeader label={t.table.cols.h24} column="priceChange24h" />
                <SortHeader label={t.table.cols.d7} column="priceChange7d" />
                <SortHeader label={t.table.cols.rsi14} column="rsi14" />
                <SortHeader label={t.table.cols.zScore} column="zScore" />
                <SortHeader label={t.table.cols.bbPctB} column="bbPercentB" />
                <SortHeader label={t.table.cols.volMcap} column="volMcap" />
                <th className="py-2.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {t.table.cols.spark7d}
                </th>
                <SortHeader label={t.table.cols.reboundScore} column="reboundScore" />
                <th className="py-2.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {t.table.cols.signal}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((coin) => {
                const isWatched = watchSet.has(coin.id);
                const signalLabel = coin.isStablecoin
                  ? t.signals.stablecoin
                  : t.signals[coin.rebound.signalType];
                return (
                  <tr
                    key={coin.id}
                    onClick={() => onSelectCoin(coin)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/45 transition-colors cursor-pointer group"
                  >
                    <td
                      className="py-2.5 pl-3 pr-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWatchlist(coin.id);
                      }}
                    >
                      <button
                        type="button"
                        aria-label={
                          isWatched
                            ? t.table.removeWatch(coin.name)
                            : t.table.addWatch(coin.name)
                        }
                        className="p-1 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            isWatched ? 'fill-amber-500 text-amber-500' : ''
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {coin.marketCapRank}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <CoinAvatar
                          src={coin.image}
                          symbol={coin.symbol}
                          name={coin.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors truncate max-w-[140px]">
                            {coin.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {coin.symbol} · {formatCompactUsd(coin.marketCap)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-xs font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatUsd(coin.currentPrice)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums whitespace-nowrap ${getChangeColorClass(
                        coin.priceChange1h
                      )}`}
                    >
                      {formatSignedPct(coin.priceChange1h)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums font-semibold whitespace-nowrap ${getChangeColorClass(
                        coin.priceChange24h
                      )}`}
                    >
                      {formatSignedPct(coin.priceChange24h)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums whitespace-nowrap ${getChangeColorClass(
                        coin.priceChange7d
                      )}`}
                    >
                      {formatSignedPct(coin.priceChange7d)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums whitespace-nowrap ${
                        coin.technicals.rsi14Hourly <= 30
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : coin.technicals.rsi14Hourly >= 70
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {coin.technicals.rsi14Hourly.toFixed(1)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums whitespace-nowrap ${
                        coin.technicals.zScore72h <= -1.8
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {coin.technicals.zScore72h > 0 ? '+' : ''}
                      {coin.technicals.zScore72h.toFixed(2)}σ
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right text-xs font-mono tabular-nums whitespace-nowrap ${
                        coin.technicals.bollingerPercentB <= 0.05
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {coin.technicals.bollingerPercentB.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {coin.technicals.volumeToMcapPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3">
                      <MiniSparkline
                        data={coin.sparkline7d}
                        isNegative={coin.priceChange7d < 0}
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              coin.rebound.totalScore >= 64
                                ? 'bg-emerald-500'
                                : coin.rebound.totalScore >= 48
                                ? 'bg-amber-500'
                                : 'bg-slate-400 dark:bg-slate-600'
                            }`}
                            style={{ width: `${coin.rebound.totalScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 w-7 text-right">
                          {coin.rebound.totalScore}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${getSignalTextClass(
                          coin.rebound.signalType
                        )}`}
                      >
                        {signalLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
