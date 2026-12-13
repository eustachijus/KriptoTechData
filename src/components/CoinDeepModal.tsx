import { useEffect, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { Lang } from '../i18n/translations';
import type {
  AiCoinForecast,
  AnalyzedCoin,
  DeepCoinResponse,
} from '../types/crypto';
import {
  formatCompactUsd,
  formatSignedPct,
  formatUsd,
  getChangeColorClass,
  getSignalTextClass,
} from '../utils/format';
import { CoinAvatar } from './CoinAvatar';

interface CoinDeepModalProps {
  coin: AnalyzedCoin | null;
  isWatched: boolean;
  onToggleWatchlist: (coinId: string) => void;
  onClose: () => void;
}

type ChartMode = 'price_bb' | 'rsi' | 'macd';

export function CoinDeepModal({
  coin,
  isWatched,
  onToggleWatchlist,
  onClose,
}: CoinDeepModalProps) {
  const { lang, t } = useLanguage();
  const [deepData, setDeepData] = useState<DeepCoinResponse | null>(null);
  const [loadingDeep, setLoadingDeep] = useState(false);
  const [deepError, setDeepError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>('price_bb');

  const [aiForecastByLang, setAiForecastByLang] = useState<
    Record<Lang, AiCoinForecast | null>
  >({ lt: null, en: null });
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const coinId = coin?.id;

  useEffect(() => {
    if (!coinId) return;
    let cancelled = false;
    setDeepData(null);
    setDeepError(null);
    setAiForecastByLang({ lt: null, en: null });
    setAiError(null);
    setChartMode('price_bb');
    setLoadingDeep(true);

    fetch(`/api/coin/${encodeURIComponent(coinId)}/deep`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        return json as DeepCoinResponse;
      })
      .then((data) => {
        if (!cancelled) setDeepData(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setDeepError(err instanceof Error ? err.message : t.modal.loadError);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDeep(false);
      });

    return () => {
      cancelled = true;
    };
  }, [coinId, t.modal.loadError]);

  useEffect(() => {
    if (!coin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [coin, onClose]);

  if (!coin) return null;

  const aiForecast = aiForecastByLang[lang];

  const runDeepAiAnalysis = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await fetch('/api/analyze/coin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coinId: coin.id, lang }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setAiForecastByLang((prev) => ({
        ...prev,
        [lang]: json as AiCoinForecast,
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : t.modal.aiErrorFallback);
    } finally {
      setLoadingAi(false);
    }
  };

  const candles = deepData?.candles ?? [];
  const micro = deepData?.microstructure ?? null;
  const tech = coin.technicals;
  const r = coin.rebound;

  const signalLabel = coin.isStablecoin
    ? t.signals.stablecoin
    : t.signals[r.signalType];
  const styleLabel = coin.isStablecoin
    ? t.styles.stablecoin
    : t.styles[r.tradingStyle];

  const triggers =
    lang === 'en' && r.bullishTriggersEn?.length ? r.bullishTriggersEn : r.bullishTriggers;
  const risks =
    lang === 'en' && r.riskFlagsEn?.length ? r.riskFlagsEn : r.riskFlags;
  const candleSource =
    lang === 'en'
      ? deepData?.candleSourceEn ?? deepData?.candleSource ?? t.modal.loadingCandles
      : deepData?.candleSource ?? t.modal.loadingCandles;

  const pillars = [
    {
      label: t.modal.pillars.oversold,
      score: r.oversoldScore,
      detail: `RSI 1h: ${tech.rsi14Hourly} · StochRSI: ${tech.stochRsi14} · CCI: ${tech.cci20} · BB %B: ${tech.bollingerPercentB}`,
    },
    {
      label: t.modal.pillars.meanRev,
      score: r.meanReversionScore,
      detail: `Z-Score 72h: ${tech.zScore72h}σ · ${t.modal.emaDevPrefix} ${formatSignedPct(
        tech.ema20DeviationPct
      )}`,
    },
    {
      label: t.modal.pillars.liquidity,
      score: r.liquidityScore,
      detail: `Vol/MCap: ${tech.volumeToMcapPct}% · ${t.modal.absorptionPrefix} ${tech.wickRecoveryPct}%`,
    },
    {
      label: t.modal.pillars.inflection,
      score: r.inflectionScore,
      detail: `1h: ${formatSignedPct(coin.priceChange1h)} · ${t.modal.macdSlowing} ${
        tech.macdTurningUp ? t.modal.yes : t.modal.no
      }`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${coin.name} ${t.modal.ariaSuffix}`}
    >
      <div
        className="w-full max-w-4xl h-full bg-white dark:bg-[#0D1420] border-l border-slate-200 dark:border-slate-800 overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-[#0D1420]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <CoinAvatar
              src={coin.image}
              symbol={coin.symbol}
              name={coin.name}
              size="lg"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {coin.name}
                </h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {coin.symbol} · #{coin.marketCapRank}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className={`font-medium ${getSignalTextClass(r.signalType)}`}>
                  {signalLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{styleLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {t.modal.probability} {r.totalScore}%
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWatchlist(coin.id)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isWatched ? 'fill-amber-500 text-amber-500' : ''
                }`}
              />
              <span>{isWatched ? t.modal.watched : t.modal.watch}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.modal.closeAria}
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-8">
          {/* Price & key stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.modal.currentPrice}
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatUsd(coin.currentPrice)}
              </div>
              <div
                className={`text-xs font-mono tabular-nums mt-0.5 ${getChangeColorClass(
                  coin.priceChange24h
                )}`}
              >
                {formatSignedPct(coin.priceChange24h)} {t.modal.h24Suffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.modal.drawdown7d}
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 mt-1">
                {formatSignedPct(tech.drawdownFrom7dHighPct)}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {t.modal.peak7d} {formatUsd(tech.high7d)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.modal.reboundRange}
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                +{r.expectedReboundMinPct}% – +{r.expectedReboundMaxPct}%
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {t.modal.targetPrefix} {formatUsd(r.targetPrimary)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.modal.volume24h}
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatCompactUsd(coin.totalVolume)}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {tech.volumeToMcapPct}% {t.modal.ofMcap}
              </div>
            </div>
          </div>

          {/* Interactive Technical Chart */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.modal.chartTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {candleSource}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                {(
                  [
                    { id: 'price_bb', label: t.modal.chartTabs.price_bb },
                    { id: 'rsi', label: t.modal.chartTabs.rsi },
                    { id: 'macd', label: t.modal.chartTabs.macd },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartMode(tab.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      chartMode === tab.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingDeep ? (
              <div className="h-64 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.modal.loadingDeep}</span>
              </div>
            ) : deepError ? (
              <div className="p-4 border border-rose-200 dark:border-rose-900/60 rounded-lg text-xs text-rose-600 dark:text-rose-400">
                {deepError}
              </div>
            ) : (
              <div className="h-64 w-full border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/40 dark:bg-slate-900/40">
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === 'price_bb' ? (
                    <ComposedChart data={candles} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        minTickGap={36}
                      />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        tickFormatter={(v) => formatUsd(Number(v))}
                        width={68}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontFamily: 'JetBrains Mono',
                        }}
                        labelStyle={{ color: '#94a3b8', marginBottom: 4 }}
                        formatter={(value: unknown, name: unknown) => [
                          formatUsd(Number(value)),
                          String(name),
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="bbUpper"
                        name={t.modal.bbUpper}
                        stroke="rgba(148,163,184,0.35)"
                        strokeDasharray="3 3"
                        fill="rgba(56,189,248,0.06)"
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="bbLower"
                        name={t.modal.bbLower}
                        stroke="#10b981"
                        strokeDasharray="3 3"
                        strokeWidth={1.2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="ema20"
                        name="EMA-20"
                        stroke="#f59e0b"
                        strokeWidth={1.4}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="close"
                        name={t.modal.priceLine}
                        stroke="#38bdf8"
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  ) : chartMode === 'rsi' ? (
                    <ComposedChart data={candles} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        minTickGap={36}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        width={36}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontFamily: 'JetBrains Mono',
                        }}
                      />
                      <ReferenceLine y={70} stroke="#e11d48" strokeDasharray="3 3" />
                      <ReferenceLine y={30} stroke="#16a34a" strokeDasharray="3 3" />
                      <Line
                        type="monotone"
                        dataKey="rsi14"
                        name={t.modal.rsiLine}
                        stroke="#38bdf8"
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  ) : (
                    <ComposedChart data={candles} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        minTickGap={36}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                        width={54}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontFamily: 'JetBrains Mono',
                        }}
                      />
                      <ReferenceLine y={0} stroke="#64748b" />
                      <Bar
                        dataKey="macdHist"
                        name={t.modal.macdHist}
                        fill="#38bdf8"
                      />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Live Orderbook Microstructure (Binance Spot) */}
          {micro && (
            <section className="pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.modal.microTitle} ({micro.pair})
                </h3>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {micro.exchange} · Spread: {micro.spreadPct}%
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.imbalanceLabel}
                  </div>
                  <div
                    className={`text-base font-mono tabular-nums font-semibold mt-1 ${getChangeColorClass(
                      micro.imbalancePct
                    )}`}
                  >
                    {formatSignedPct(micro.imbalancePct, 1)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {micro.imbalancePct >= 5
                      ? t.modal.buyWalls
                      : micro.imbalancePct <= -5
                      ? t.modal.sellPressure
                      : t.modal.balancedBook}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.depthLabel}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {formatCompactUsd(micro.bidVolume2PctUsd)} /{' '}
                    {formatCompactUsd(micro.askVolume2PctUsd)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.modal.bidAskLiq}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.takerBuyLabel}
                  </div>
                  <div
                    className={`text-base font-mono tabular-nums font-semibold mt-1 ${
                      micro.takerBuyRatio24hPct >= 50
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {micro.takerBuyRatio24hPct}%
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.modal.takerBuySub}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.vwapAtrLabel}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {formatUsd(micro.vwap24h)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.modal.hourlyVol} {micro.atr14Pct}%
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4-Pillar Transparent Quantitative Breakdown */}
          <section className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
              {t.modal.quantStructureTitle} ({r.totalScore} / 100)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pillars.map((p) => (
                <div
                  key={p.label}
                  className="p-3.5 border border-slate-200 dark:border-slate-800 rounded-lg"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {p.label}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {p.score} / 25
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden my-2">
                    <div
                      className="h-full bg-sky-500 rounded-full"
                      style={{ width: `${(p.score / 25) * 100}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {p.detail}
                  </div>
                </div>
              ))}
            </div>

            {/* Key Quantitative Targets & Triggers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
              <div>
                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-2">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{t.modal.triggersTitle}</span>
                </h4>
                {triggers.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {triggers.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.noTriggers}
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 mb-2">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{t.modal.risksTitle}</span>
                </h4>
                {risks.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {risks.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modal.noRisks}
                  </p>
                )}
              </div>
            </div>

            {/* Theoretical Price Levels */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/70">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.modal.supportLevel}
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
                  {formatUsd(r.supportLevel)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.modal.target1}
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatUsd(r.targetConservative)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.modal.target2}
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatUsd(r.targetPrimary)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.modal.target3}
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatUsd(r.targetAggressive)}
                </div>
              </div>
            </div>
          </section>

          {/* Gemini AI + Google Search Grounding Forensic Analysis */}
          <section className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.modal.aiTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.modal.aiSub}
                </p>
              </div>
              <button
                type="button"
                onClick={runDeepAiAnalysis}
                disabled={loadingAi}
                className="px-4 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {loadingAi ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.modal.aiRunning}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiForecast ? t.modal.aiRefresh : t.modal.aiRun}</span>
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <div className="p-4 border border-rose-200 dark:border-rose-900/60 rounded-lg text-xs text-rose-600 dark:text-rose-400">
                {aiError}
              </div>
            )}

            {aiForecast && (
              <div className="space-y-4 border border-slate-200 dark:border-slate-800 rounded-lg p-5 bg-slate-50/50 dark:bg-slate-900/40">
                <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        aiForecast.verdict === 'high_rebound_probability'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : aiForecast.verdict === 'falling_knife_avoid'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {aiForecast.verdictLabel}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.modal.projectedPotential}{' '}
                      <span className="font-mono text-slate-900 dark:text-slate-100">
                        {aiForecast.theoreticalUpsideRange}
                      </span>{' '}
                      · {t.modal.horizon} {aiForecast.timeframe}
                    </div>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {t.modal.confidence}{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {aiForecast.confidencePct}%
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {t.modal.dropCause}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {aiForecast.dropCauseSummary}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {t.modal.newsRiskCheck}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {aiForecast.catalystCheck}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {t.modal.reboundScenario}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {aiForecast.reboundThesis}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {t.modal.invalidationRisk}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {aiForecast.invalidationRisk}
                    </p>
                  </div>
                </div>

                {aiForecast.keyLevels && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.modal.entryZone}
                      </div>
                      <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                        {aiForecast.keyLevels.entryZone}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.modal.target1.split(' (')[0]}
                      </div>
                      <div className="font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {aiForecast.keyLevels.target1}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.modal.target2.split(' (')[0]}
                      </div>
                      <div className="font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {aiForecast.keyLevels.target2}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.modal.stopLoss}
                      </div>
                      <div className="font-mono text-rose-600 dark:text-rose-400 mt-0.5">
                        {aiForecast.keyLevels.stopLoss}
                      </div>
                    </div>
                  </div>
                )}

                {(aiForecast.sources.length > 0 || aiForecast.tokenTelemetry) && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    {aiForecast.tokenTelemetry && (
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {aiForecast.tokenTelemetry.engineLabel} · {t.forecast.usagePrefix}{' '}
                        {aiForecast.tokenTelemetry.totalTokens} {t.forecast.tokUnit} (-
                        {aiForecast.tokenTelemetry.compressionSavedPct}% {t.forecast.compression}
                        {aiForecast.tokenTelemetry.cached ? t.forecast.fromCache : ''})
                      </div>
                    )}
                    {aiForecast.sources.length > 0 && (
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                          {t.modal.verifiedSources}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {aiForecast.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline truncate max-w-[260px]"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
