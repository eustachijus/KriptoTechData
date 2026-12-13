import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  AiMarketForecastResponse,
  AnalyzedCoin,
} from '../types/crypto';
import {
  formatSignedPct,
  formatTimeLt,
  formatUsd,
  getChangeColorClass,
  getSignalTextClass,
} from '../utils/format';
import { CoinAvatar } from './CoinAvatar';

interface ForecastViewProps {
  topReboundCandidates: AnalyzedCoin[];
  allCoins: AnalyzedCoin[];
  aiForecast: AiMarketForecastResponse | null;
  onForecastGenerated: (forecast: AiMarketForecastResponse) => void;
  onSelectCoin: (coin: AnalyzedCoin) => void;
}

export function ForecastView({
  topReboundCandidates,
  allCoins,
  aiForecast,
  onForecastGenerated,
  onSelectCoin,
}: ForecastViewProps) {
  const { lang, t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateForecast = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force, lang }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      onForecastGenerated(json as AiMarketForecastResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.forecast.errorFallback);
    } finally {
      setLoading(false);
    }
  };

  const findCoin = (coinId: string, symbol: string): AnalyzedCoin | undefined => {
    return (
      allCoins.find((c) => c.id === coinId) ||
      allCoins.find((c) => c.symbol.toLowerCase() === symbol.toLowerCase())
    );
  };

  return (
    <div className="space-y-8">
      {/* AI + Google Search Grounded Forecast Section */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.forecast.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.forecast.subtitlePrefix}{' '}
              <span className="font-mono text-xs">trading-signals</span>{' '}
              {t.forecast.subtitleSuffix}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleGenerateForecast(Boolean(aiForecast))}
            disabled={loading}
            className="px-4 py-2.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.forecast.generating}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{aiForecast ? t.forecast.refreshBtn : t.forecast.generateBtn}</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-4 p-4 border border-rose-200 dark:border-rose-900/60 rounded-lg text-xs text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        {!aiForecast && !loading && !error && (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.forecast.emptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.forecast.emptySub}
            </p>
          </div>
        )}

        {aiForecast && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-5 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.forecast.regimeTitle}
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {aiForecast.marketRegimeSummary}
                </p>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.forecast.macroTitle}
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {aiForecast.macroContext}
                </p>
              </div>
            </div>

            {/* Top Rebound Picks */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mb-3">
                {t.forecast.topPicksTitle}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg">
                {aiForecast.topPicks.map((pick, idx) => {
                  const matched = findCoin(pick.coinId, pick.symbol);
                  return (
                    <div
                      key={`${pick.symbol}-${idx}`}
                      className="p-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-slate-400 w-5">
                            0{idx + 1}.
                          </span>
                          <CoinAvatar
                            src={matched?.image}
                            symbol={pick.symbol}
                            name={pick.name}
                            size="md"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {pick.name} ({pick.symbol})
                              </span>
                              {matched && (
                                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                  {formatUsd(matched.currentPrice)} ·{' '}
                                  <span className={getChangeColorClass(matched.priceChange24h)}>
                                    {formatSignedPct(matched.priceChange24h)} (24h)
                                  </span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                              {pick.verdictLabel} · {t.forecast.probability}{' '}
                              <span className="font-mono tabular-nums">
                                {pick.reboundProbabilityPct}%
                              </span>{' '}
                              · {t.forecast.potential}{' '}
                              <span className="font-mono">{pick.estimatedMove}</span>
                            </div>
                          </div>
                        </div>
                        {matched && (
                          <button
                            type="button"
                            onClick={() => onSelectCoin(matched)}
                            className="px-3 py-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>{t.forecast.deepAnalysis}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pl-8 text-xs leading-relaxed">
                        <div>
                          <span className="font-medium text-slate-900 dark:text-slate-200 block mb-0.5">
                            {t.forecast.dropReason}
                          </span>
                          <span className="text-slate-600 dark:text-slate-400">
                            {pick.dropReason}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-slate-900 dark:text-slate-200 block mb-0.5">
                            {t.forecast.catalyst}
                          </span>
                          <span className="text-slate-600 dark:text-slate-400">
                            {pick.reboundCatalyst}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-rose-600 dark:text-rose-400 block mb-0.5">
                            {t.forecast.mainRisk}
                          </span>
                          <span className="text-slate-600 dark:text-slate-400">
                            {pick.riskWarning}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Falling Knives / Avoid List */}
            {aiForecast.avoidList.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 mb-3">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{t.forecast.avoidTitle}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {aiForecast.avoidList.map((item, idx) => {
                    const matched = findCoin(item.coinId, item.symbol);
                    return (
                      <div
                        key={`${item.symbol}-${idx}`}
                        className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <CoinAvatar
                              src={matched?.image}
                              symbol={item.symbol}
                              name={item.name}
                              size="sm"
                            />
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.name} ({item.symbol})
                            </span>
                          </div>
                          {matched && (
                            <button
                              type="button"
                              onClick={() => onSelectCoin(matched)}
                              className="text-xs text-slate-500 hover:text-sky-500 cursor-pointer"
                            >
                              {t.forecast.chartArrow}
                            </button>
                          )}
                        </div>
                        <div className="text-xs font-medium text-rose-600 dark:text-rose-400 mb-1.5">
                          {item.verdictLabel} · {item.estimatedMove}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.dropReason}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          {item.riskWarning}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Grounding Sources, Token Optimization Telemetry & Timestamp */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {aiForecast.tokenTelemetry && (
                  <span className="font-mono">
                    {aiForecast.tokenTelemetry.engineLabel} · {t.forecast.usagePrefix}{' '}
                    {aiForecast.tokenTelemetry.totalTokens} {t.forecast.tokUnit} (-
                    {aiForecast.tokenTelemetry.compressionSavedPct}% {t.forecast.compression}
                    {aiForecast.tokenTelemetry.cached ? t.forecast.fromCache : ''})
                  </span>
                )}
                {aiForecast.sources.length > 0 && (
                  <>
                    <span className="font-medium">{t.forecast.sourcesLabel}</span>
                    {aiForecast.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline max-w-[220px]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </>
                )}
              </div>
              <span className="font-mono shrink-0">
                {t.forecast.generatedAt} {formatTimeLt(aiForecast.generatedAt, lang)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Transparent Quantitative Top Rebound Leaders */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.forecast.quantLeadersTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.forecast.quantLeadersSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {topReboundCandidates.slice(0, 9).map((coin, idx) => {
            const styleText = coin.isStablecoin
              ? t.styles.stablecoin
              : t.styles[coin.rebound.tradingStyle];
            const triggers =
              lang === 'en' && coin.rebound.bullishTriggersEn?.length
                ? coin.rebound.bullishTriggersEn
                : coin.rebound.bullishTriggers;

            return (
              <button
                key={coin.id}
                type="button"
                onClick={() => onSelectCoin(coin)}
                className="text-left p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826] hover:border-sky-500/60 dark:hover:border-sky-500/60 transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div>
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
                          {idx + 1}. {coin.name}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {coin.symbol} · #{coin.marketCapRank} · {formatUsd(coin.currentPrice)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {coin.rebound.totalScore}
                        <span className="text-xs font-normal text-slate-400">%</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <span className={`font-medium ${getSignalTextClass(coin.rebound.signalType)}`}>
                      {styleText}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                      +{coin.rebound.expectedReboundMinPct}% – +{coin.rebound.expectedReboundMaxPct}%
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-3 text-[11px] font-mono tabular-nums">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">24h</span>
                      <span className={getChangeColorClass(coin.priceChange24h)}>
                        {formatSignedPct(coin.priceChange24h, 1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">RSI-14</span>
                      <span className="text-slate-900 dark:text-slate-100">
                        {coin.technicals.rsi14Hourly}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">StochRSI</span>
                      <span className="text-slate-900 dark:text-slate-100">
                        {coin.technicals.stochRsi14}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">CCI-20</span>
                      <span className="text-slate-900 dark:text-slate-100">
                        {coin.technicals.cci20}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800/80 line-clamp-2">
                  {triggers[0] || `${t.forecast.targetZonePrefix} ${formatUsd(coin.rebound.targetPrimary)}`}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
