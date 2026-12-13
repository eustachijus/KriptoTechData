import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { useLanguage } from '../i18n/LanguageContext';
import type { AnalyzedCoin } from '../types/crypto';
import {
  formatCompactUsd,
  formatSignedPct,
  formatUsd,
  getChangeColorClass,
} from '../utils/format';
import { CoinAvatar } from './CoinAvatar';

interface ReboundMatrixChartProps {
  coins: AnalyzedCoin[];
  losers?: AnalyzedCoin[];
  onSelectCoin: (coin: AnalyzedCoin) => void;
}

type MatrixSortKey = 'probability' | 'upside' | 'liquidity' | 'marketCap' | 'drop';
type CapTierFilter = 'all' | 'top25' | 'mid75';

interface MatrixPoint {
  id: string;
  symbol: string;
  name: string;
  x: number; // 24h change %
  y: number; // rebound probability 0-100
  z: number; // liquidity bubble size metric
  liquidityUsd: number;
  volMcapPct: number;
  marketCap: number;
  change24h: number;
  change7d: number;
  drawdown7d: number;
  minUpsidePct: number;
  maxUpsidePct: number;
  riskCount: number;
  rsi: number;
  stochRsi: number;
  zScore: number;
  price: number;
  coin: AnalyzedCoin;
}

function getProbabilityColor(score: number): string {
  if (score >= 64) return '#16a34a';
  if (score >= 50) return '#0ea5e9';
  if (score >= 36) return '#d97706';
  return '#e11d48';
}

function getProbabilityTextClass(score: number): string {
  if (score >= 64) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 50) return 'text-sky-600 dark:text-sky-400';
  if (score >= 36) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function toMatrixPoint(c: AnalyzedCoin): MatrixPoint {
  const logVol = Math.log10(Math.max(1e6, c.totalVolume));
  const liquidityMetric = Math.max(
    1,
    Math.min(100, (logVol - 6) * 20 + c.technicals.volumeToMcapPct * 0.8)
  );

  return {
    id: c.id,
    symbol: c.symbol,
    name: c.name,
    x: c.priceChange24h,
    y: c.rebound.totalScore,
    z: liquidityMetric,
    liquidityUsd: c.totalVolume,
    volMcapPct: c.technicals.volumeToMcapPct,
    marketCap: c.marketCap,
    change24h: c.priceChange24h,
    change7d: c.priceChange7d,
    drawdown7d: c.technicals.drawdownFrom7dHighPct,
    minUpsidePct: c.rebound.expectedReboundMinPct,
    maxUpsidePct: c.rebound.expectedReboundMaxPct,
    riskCount: c.rebound.riskFlags.length,
    rsi: c.technicals.rsi14Hourly,
    stochRsi: c.technicals.stochRsi14,
    zScore: c.technicals.zScore72h,
    price: c.currentPrice,
    coin: c,
  };
}

function sortCoins(list: AnalyzedCoin[], sortBy: MatrixSortKey, sortDesc: boolean): AnalyzedCoin[] {
  return [...list].sort((a, b) => {
    let va = 0;
    let vb = 0;
    switch (sortBy) {
      case 'probability':
        va = a.rebound.totalScore;
        vb = b.rebound.totalScore;
        break;
      case 'upside':
        va = a.rebound.expectedReboundMaxPct;
        vb = b.rebound.expectedReboundMaxPct;
        break;
      case 'liquidity':
        va = a.totalVolume;
        vb = b.totalVolume;
        break;
      case 'marketCap':
        va = a.marketCap;
        vb = b.marketCap;
        break;
      case 'drop':
        va = a.priceChange24h;
        vb = b.priceChange24h;
        break;
    }
    return sortDesc ? vb - va : va - vb;
  });
}

function MatrixPanel({
  title,
  subtitle,
  points,
  showUpsideColumn = false,
  onSelectCoin,
}: {
  title: string;
  subtitle: string;
  points: MatrixPoint[];
  showUpsideColumn?: boolean;
  onSelectCoin: (coin: AnalyzedCoin) => void;
}) {
  const { t } = useLanguage();

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/40 dark:bg-[#0D1420] p-4 flex flex-col justify-between min-w-0">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
              {subtitle}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {points.length} {t.matrix.units}
          </span>
        </div>

        {points.length === 0 ? (
          <div className="h-[230px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg px-4 text-center">
            {t.matrix.emptySegment}
          </div>
        ) : (
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, bottom: 18, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={t.matrix.xAxisName}
                  unit="%"
                  tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                  stroke="rgba(148, 163, 184, 0.25)"
                  label={{
                    value: t.matrix.xAxisLabel,
                    position: 'insideBottom',
                    offset: -10,
                    fill: '#64748b',
                    fontSize: 10,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={t.matrix.yAxisName}
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                  stroke="rgba(148, 163, 184, 0.25)"
                  width={36}
                />
                <ZAxis type="number" dataKey="z" range={[40, 320]} name={t.matrix.zAxisName} />
                <ReferenceLine x={-3.5} stroke="rgba(225, 29, 72, 0.3)" strokeDasharray="4 4" />
                <ReferenceLine y={64} stroke="rgba(22, 163, 74, 0.35)" strokeDasharray="4 4" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#64748b' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as MatrixPoint;
                    const styleLabel = pt.coin.isStablecoin
                      ? t.styles.stablecoin
                      : t.styles[pt.coin.rebound.tradingStyle];
                    const signalLabel = pt.coin.isStablecoin
                      ? t.signals.stablecoin
                      : t.signals[pt.coin.rebound.signalType];

                    return (
                      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-lg text-xs z-30">
                        <div className="flex items-center justify-between gap-4 font-semibold text-slate-900 dark:text-slate-100">
                          <span>
                            {pt.name} ({pt.symbol})
                          </span>
                          <span className="font-mono tabular-nums">{formatUsd(pt.price)}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {styleLabel} · {signalLabel}
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.reboundProb}
                          </span>
                          <span className={`text-right font-semibold ${getProbabilityTextClass(pt.y)}`}>
                            {pt.y}%
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.theorPotential}
                          </span>
                          <span className="text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                            +{pt.minUpsidePct}% – +{pt.maxUpsidePct}%
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.liquidity24h}
                          </span>
                          <span className="text-right text-slate-700 dark:text-slate-200">
                            {formatCompactUsd(pt.liquidityUsd)} ({pt.volMcapPct}%)
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.marketCap}
                          </span>
                          <span className="text-right text-slate-700 dark:text-slate-200">
                            {formatCompactUsd(pt.marketCap)}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.drawdown24h7d}
                          </span>
                          <span className="text-right text-rose-500">
                            {formatSignedPct(pt.change24h)} / {formatSignedPct(pt.drawdown7d)}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.matrix.tooltip.rsiStoch}
                          </span>
                          <span className="text-right text-slate-700 dark:text-slate-200">
                            {pt.rsi} / {pt.stochRsi}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter
                  data={points}
                  onClick={(entry) => {
                    const pt = entry as unknown as MatrixPoint;
                    if (pt?.coin) onSelectCoin(pt.coin);
                  }}
                  className="cursor-pointer"
                >
                  {points.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={getProbabilityColor(entry.y)}
                      fillOpacity={0.78}
                      stroke={getProbabilityColor(entry.y)}
                      strokeWidth={1.5}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Sorted Top 5 Ranking List under each Matrix Panel */}
      {points.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div className="grid grid-cols-12 text-[10px] font-medium text-slate-500 dark:text-slate-400 pb-1.5 px-1">
            <div className="col-span-4">{t.matrix.cols.coin}</div>
            <div className="col-span-3 text-right">{t.matrix.cols.capLiq}</div>
            <div className="col-span-2 text-right">{t.matrix.cols.h24}</div>
            <div className="col-span-3 text-right">
              {showUpsideColumn ? t.matrix.cols.probPot : t.matrix.cols.prob}
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {points.slice(0, 5).map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => onSelectCoin(pt.coin)}
                className="w-full grid grid-cols-12 items-center py-2 px-1 text-left hover:bg-white dark:hover:bg-slate-800/40 rounded transition-colors cursor-pointer"
              >
                <div className="col-span-4 flex items-center gap-1.5 min-w-0">
                  <CoinAvatar
                    src={pt.coin.image}
                    symbol={pt.symbol}
                    name={pt.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {pt.symbol}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      #{pt.coin.marketCapRank}
                    </div>
                  </div>
                </div>
                <div className="col-span-3 text-right font-mono tabular-nums text-[10px] leading-tight">
                  <div className="text-slate-700 dark:text-slate-200">
                    {formatCompactUsd(pt.marketCap)}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {formatCompactUsd(pt.liquidityUsd)}
                  </div>
                </div>
                <div
                  className={`col-span-2 text-right font-mono tabular-nums text-[11px] ${getChangeColorClass(
                    pt.change24h
                  )}`}
                >
                  {formatSignedPct(pt.change24h, 1)}
                </div>
                <div className="col-span-3 text-right font-mono tabular-nums text-[11px] leading-tight">
                  <div className={`font-semibold ${getProbabilityTextClass(pt.y)}`}>
                    {pt.y}%
                  </div>
                  {showUpsideColumn && (
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      +{pt.maxUpsidePct}%
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ReboundMatrixChart({
  coins,
  losers,
  onSelectCoin,
}: ReboundMatrixChartProps) {
  const { t } = useLanguage();
  const [sortBy, setSortBy] = useState<MatrixSortKey>('probability');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  const [capFilter, setCapFilter] = useState<CapTierFilter>('all');

  const handleSortClick = (key: MatrixSortKey) => {
    if (sortBy === key) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(key);
      setSortDesc(key !== 'drop');
    }
  };

  const { daytradePoints, longtermPoints, highRiskLoserPoints } = useMemo(() => {
    const applyCapFilter = (c: AnalyzedCoin) => {
      if (capFilter === 'top25') return c.marketCapRank <= 25;
      if (capFilter === 'mid75') return c.marketCapRank > 25;
      return true;
    };

    const eligible = coins
      .filter((c) => !c.isStablecoin && c.priceChange24h <= 3)
      .filter(applyCapFilter);

    const sorted = sortCoins(eligible, sortBy, sortDesc);

    const dt = sorted
      .filter((c) => c.rebound.tradingStyle === 'daytrade')
      .slice(0, 30)
      .map(toMatrixPoint);

    const lt = sorted
      .filter((c) => c.rebound.tradingStyle === 'longterm')
      .slice(0, 30)
      .map(toMatrixPoint);

    const losersSource = (losers && losers.length > 0
      ? losers
      : coins.filter((c) => !c.isStablecoin && (c.isSharpDrop || c.priceChange24h < -1.5))
    ).filter(applyCapFilter);

    const highRiskHighPotential = losersSource.filter((c) => {
      const hasHighRisk =
        c.rebound.riskFlags.length >= 1 ||
        c.rebound.signalType === 'falling_knife' ||
        c.priceChange24h <= -2.5 ||
        c.technicals.drawdownFrom7dHighPct <= -10 ||
        c.technicals.volatilityHourlyPct >= 0.8;
      const hasHighPotential =
        c.rebound.expectedReboundMaxPct >= 5.0 ||
        c.technicals.drawdownFrom7dHighPct <= -8 ||
        c.rebound.totalScore >= 35;
      return hasHighRisk && hasHighPotential;
    });

    const hrPool =
      highRiskHighPotential.length > 0 ? highRiskHighPotential : losersSource;
    const hrSorted = sortCoins(hrPool, sortBy, sortDesc)
      .slice(0, 25)
      .map(toMatrixPoint);

    return {
      daytradePoints: dt,
      longtermPoints: lt,
      highRiskLoserPoints: hrSorted,
    };
  }, [coins, losers, sortBy, sortDesc, capFilter]);

  return (
    <div className="w-full space-y-4">
      {/* Header & Legend */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.matrix.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.matrix.subtitle}
          </p>
        </div>

        {/* Visual Encoding Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
            {t.matrix.legendHigh}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-600 dark:text-sky-400 font-medium">
            {t.matrix.legendMedHigh}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-600 dark:text-amber-400 font-medium">
            {t.matrix.legendWatch}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-rose-600 dark:text-rose-400 font-medium">
            {t.matrix.legendRisk}
          </span>
        </div>
      </div>

      {/* Interactive Sort & Market Cap Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <span className="px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t.matrix.sortLabel}
          </span>
          {(
            [
              { id: 'probability', label: t.matrix.sortKeys.probability },
              { id: 'upside', label: t.matrix.sortKeys.upside },
              { id: 'liquidity', label: t.matrix.sortKeys.liquidity },
              { id: 'marketCap', label: t.matrix.sortKeys.marketCap },
              { id: 'drop', label: t.matrix.sortKeys.drop },
            ] as const
          ).map((item) => {
            const active = sortBy === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSortClick(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span>{item.label}</span>
                {active &&
                  (sortDesc ? (
                    <ArrowDown className="w-3 h-3" />
                  ) : (
                    <ArrowUp className="w-3 h-3" />
                  ))}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: t.matrix.capTiers.all },
              { id: 'top25', label: t.matrix.capTiers.top25 },
              { id: 'mid75', label: t.matrix.capTiers.mid75 },
            ] as const
          ).map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => setCapFilter(tier.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                capFilter === tier.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tier.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Part Matrix Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <MatrixPanel
          title={t.matrix.panel1Title}
          subtitle={t.matrix.panel1Sub}
          points={daytradePoints}
          onSelectCoin={onSelectCoin}
        />
        <MatrixPanel
          title={t.matrix.panel2Title}
          subtitle={t.matrix.panel2Sub}
          points={longtermPoints}
          onSelectCoin={onSelectCoin}
        />
        <MatrixPanel
          title={t.matrix.panel3Title}
          subtitle={t.matrix.panel3Sub}
          points={highRiskLoserPoints}
          showUpsideColumn={true}
          onSelectCoin={onSelectCoin}
        />
      </div>
    </div>
  );
}
