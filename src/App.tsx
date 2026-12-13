import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Menu,
  Moon,
  RefreshCw,
  Sparkles,
  Star,
  Sun,
  TrendingDown,
  X,
} from 'lucide-react';
import type {
  AiMarketForecastResponse,
  AnalyzedCoin,
  MarketScanResponse,
} from './types/crypto';
import { useLanguage } from './i18n/LanguageContext';
import type { Lang } from './i18n/translations';
import {
  formatSignedPct,
  formatTimeLt,
  formatUsd,
  getChangeColorClass,
} from './utils/format';
import { CoinDeepModal } from './components/CoinDeepModal';
import { ForecastView } from './components/ForecastView';
import { MarketTable } from './components/MarketTable';
import { ReboundMatrixChart } from './components/ReboundMatrixChart';
import { TopMemeReversals } from './components/TopMemeReversals';

type NavView = 'scanner' | 'forecast' | 'top100' | 'watchlist';

const WATCHLIST_STORAGE_KEY = 'kriptosrautas_watchlist_v1';
const THEME_STORAGE_KEY = 'kriptosrautas_theme_v1';

export default function App() {
  const { lang, setLang, t } = useLanguage();
  const [activeView, setActiveView] = useState<NavView>('scanner');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [marketData, setMarketData] = useState<MarketScanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [memesRefreshing, setMemesRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCoin, setSelectedCoin] = useState<AnalyzedCoin | null>(null);
  const [aiForecastByLang, setAiForecastByLang] = useState<
    Record<Lang, AiMarketForecastResponse | null>
  >({ lt: null, en: null });

  const navItems: { id: NavView; label: string; icon: typeof TrendingDown }[] = useMemo(
    () => [
      { id: 'scanner', label: t.nav.scanner, icon: TrendingDown },
      { id: 'forecast', label: t.nav.forecast, icon: Sparkles },
      { id: 'top100', label: t.nav.top100, icon: BarChart3 },
      { id: 'watchlist', label: t.nav.watchlist, icon: Star },
    ],
    [t]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [isDark]);

  const toggleWatchlist = useCallback((coinId: string) => {
    setWatchlist((prev) => {
      const next = prev.includes(coinId)
        ? prev.filter((id) => id !== coinId)
        : [...prev, coinId];
      try {
        localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage failure
      }
      return next;
    });
  }, []);

  const fetchMarket = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/market/top100${force ? '?force=true' : ''}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        setMarketData(json as MarketScanResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : t.connectError);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [t.connectError]
  );

  const fetchMemes = useCallback(async (force = true) => {
    setMemesRefreshing(true);
    try {
      const res = await fetch(`/api/market/memes${force ? '?force=true' : ''}`);
      if (!res.ok) return;
      const json = (await res.json()) as {
        memeReversals?: MarketScanResponse['memeReversals'];
      };
      const updatedMemes = json.memeReversals;
      if (updatedMemes && updatedMemes.length > 0) {
        setMarketData((prev) =>
          prev ? { ...prev, memeReversals: updatedMemes } : prev
        );
        setSelectedCoin((prevSelected) => {
          if (!prevSelected) return prevSelected;
          const match = updatedMemes.find((m) => m.coin.id === prevSelected.id);
          return match ? match.coin : prevSelected;
        });
      }
    } catch {
      // keep existing cards intact if transient network glitch occurs
    } finally {
      setMemesRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMarket(false);
  }, [fetchMarket]);

  // Auto-refresh the Top 3 memecoins & BUY/SELL/HOLD recommendations every 1 minute
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      fetchMemes(true);
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, [fetchMemes]);

  const watchedCoins = useMemo(() => {
    if (!marketData) return [];
    const set = new Set(watchlist);
    return marketData.coins.filter((c) => set.has(c.id));
  }, [marketData, watchlist]);

  const activeNavLabel = navItems.find((n) => n.id === activeView)?.label ?? t.nav.scanner;
  const overview = marketData?.overview;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B111A] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1522] sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-slate-200 dark:border-slate-800/90">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label={t.nav.scanner}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'watchlist' && watchlist.length > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {watchlist.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Market context + theme switch */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 space-y-3">
          {overview && (
            <div className="text-xs space-y-1.5 font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">BTC</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {formatUsd(overview.btcPrice)}{' '}
                  <span className={getChangeColorClass(overview.btcChange24h)}>
                    {formatSignedPct(overview.btcChange24h, 1)}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">ETH</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {formatUsd(overview.ethPrice)}{' '}
                  <span className={getChangeColorClass(overview.ethChange24h)}>
                    {formatSignedPct(overview.ethChange24h, 1)}
                  </span>
                </span>
              </div>
              {overview.fearGreed && (
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-500 dark:text-slate-400 font-sans">
                    {t.sentiment}
                  </span>
                  <span className="text-slate-900 dark:text-slate-100">
                    {overview.fearGreed.value}/100
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <span>{isDark ? t.lightTheme : t.darkTheme}</span>
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/60"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-64 h-full bg-white dark:bg-[#0E1522] border-r border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.appName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.closeMenu}
                className="p-1.5 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <span>{isDark ? t.lightTheme : t.darkTheme}</span>
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar: Breadcrumb on left, LT/EN toggle + Refresh button on right */}
        <header className="h-14 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#0B111A]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/90">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.openMenu}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
                {t.breadcrumbSection}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Simple LT / EN Language Switcher */}
            <div
              role="group"
              aria-label="Kalba / Language"
              className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
            >
              {(['lt', 'en'] as const).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-xs font-mono font-semibold uppercase rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => fetchMarket(true)}
              disabled={loading || refreshing}
              className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? t.refreshing : t.refreshMarket}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Error State */}
          {error && (
            <div className="p-4 border border-rose-200 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/20 rounded-lg flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-rose-700 dark:text-rose-300">{error}</div>
              <button
                type="button"
                onClick={() => fetchMarket(true)}
                className="px-3 py-1.5 text-xs font-medium bg-rose-600 text-white rounded-md hover:bg-rose-700 cursor-pointer"
              >
                {t.retry}
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && !marketData ? (
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-lg bg-slate-200/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                  />
                ))}
              </div>
              <div className="h-80 rounded-lg bg-slate-200/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800" />
              <div className="h-96 rounded-lg bg-slate-200/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800" />
            </div>
          ) : marketData && overview ? (
            <>
              {/* Top 3 30-Day High-Reversal Intraday Memecoins */}
              <TopMemeReversals
                picks={marketData.memeReversals ?? []}
                isRefreshing={memesRefreshing}
                onManualRefresh={() => fetchMemes(true)}
                onSelectCoin={setSelectedCoin}
              />

              {/* 4-Column Market KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.kpis.sharpDropsTitle}
                  </div>
                  <div className="text-2xl font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 mt-1">
                    {overview.sharpDropsCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                    {t.kpis.falling}: {overview.redCoinsCount} · {t.kpis.rising}: {overview.greenCoinsCount}
                  </div>
                </div>

                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.kpis.strongSignalsTitle}
                  </div>
                  <div className="text-2xl font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                    {overview.strongSignalsCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {t.kpis.strongSignalsSub}
                  </div>
                </div>

                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.kpis.avgRsiTitle}
                  </div>
                  <div className="text-2xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {overview.avgRsi14.toFixed(1)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {overview.avgRsi14 <= 35
                      ? t.kpis.avgRsiOversold
                      : overview.avgRsi14 >= 65
                      ? t.kpis.avgRsiOverbought
                      : t.kpis.avgRsiNeutral}
                  </div>
                </div>

                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.kpis.fearGreedTitle}
                  </div>
                  <div className="text-2xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {overview.fearGreed ? `${overview.fearGreed.value} / 100` : '—'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {overview.fearGreed
                      ? lang === 'en'
                        ? overview.fearGreed.classification
                        : overview.fearGreed.classificationLt
                      : t.kpis.dataUnavailable}
                  </div>
                </div>
              </div>

              {/* View 1: Sharp Drop Scanner */}
              {activeView === 'scanner' && (
                <div className="space-y-6">
                  {/* Full-width 3-Part Rebound Matrix */}
                  <div className="p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                    <ReboundMatrixChart
                      coins={marketData.coins}
                      losers={marketData.topDrops}
                      onSelectCoin={setSelectedCoin}
                    />
                  </div>

                  {/* Quick Rebound Leaders Strip + AI Forecast CTA */}
                  <div className="p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#101826]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <Activity className="w-4 h-4 text-slate-400" />
                          <span>{t.scannerSection.leadersTitle}</span>
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.scannerSection.leadersSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('forecast')}
                        className="py-2 px-4 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t.scannerSection.openAiForecast}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {marketData.topReboundCandidates.slice(0, 5).map((coin) => {
                        const styleText = coin.isStablecoin
                          ? t.styles.stablecoin
                          : t.styles[coin.rebound.tradingStyle];
                        return (
                          <button
                            key={coin.id}
                            type="button"
                            onClick={() => setSelectedCoin(coin)}
                            className="p-3.5 border border-slate-200 dark:border-slate-800 rounded-lg text-left hover:border-sky-500/60 dark:hover:border-sky-500/60 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {coin.name}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                  {coin.symbol} · {formatUsd(coin.currentPrice)}
                                </div>
                              </div>
                              <div className="text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                {coin.rebound.totalScore}/100
                              </div>
                            </div>

                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {styleText}
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-slate-100 dark:border-slate-800/80">
                              <span className={getChangeColorClass(coin.priceChange24h)}>
                                24h {formatSignedPct(coin.priceChange24h, 1)}
                              </span>
                              <span className="text-slate-600 dark:text-slate-300">
                                RSI {coin.technicals.rsi14Hourly}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Steepest Drops Table */}
                  <section>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {t.scannerSection.dropsTitle}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.scannerSection.dropsSub}
                        </p>
                      </div>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {t.scannerSection.sourcePrefix} {overview.dataSource} ·{' '}
                        {formatTimeLt(overview.fetchedAt, lang)}
                      </span>
                    </div>

                    <MarketTable
                      coins={marketData.topDrops}
                      watchlist={watchlist}
                      onToggleWatchlist={toggleWatchlist}
                      onSelectCoin={setSelectedCoin}
                      defaultSort="priceChange24h"
                      defaultSortDir="asc"
                      defaultFilter="all"
                      showFilterBar={true}
                    />
                  </section>
                </div>
              )}

              {/* View 2: Forecast Engine */}
              {activeView === 'forecast' && (
                <ForecastView
                  topReboundCandidates={marketData.topReboundCandidates}
                  allCoins={marketData.coins}
                  aiForecast={aiForecastByLang[lang]}
                  onForecastGenerated={(forecast) =>
                    setAiForecastByLang((prev) => ({ ...prev, [lang]: forecast }))
                  }
                  onSelectCoin={setSelectedCoin}
                />
              )}

              {/* View 3: Full Top 100 Market Table */}
              {activeView === 'top100' && (
                <section>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {t.top100Section.title}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t.top100Section.subtitle}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {t.top100Section.updatedAt} {formatTimeLt(overview.fetchedAt, lang)}
                    </span>
                  </div>
                  <MarketTable
                    coins={marketData.coins}
                    watchlist={watchlist}
                    onToggleWatchlist={toggleWatchlist}
                    onSelectCoin={setSelectedCoin}
                    defaultSort="marketCapRank"
                    defaultSortDir="asc"
                    defaultFilter="all"
                    hideStablecoinsByDefault={false}
                    showFilterBar={true}
                  />
                </section>
              )}

              {/* View 4: Watchlist */}
              {activeView === 'watchlist' && (
                <section>
                  <div className="mb-3">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {t.watchlistSection.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.watchlistSection.subtitle}
                    </p>
                  </div>
                  <MarketTable
                    coins={watchedCoins}
                    watchlist={watchlist}
                    onToggleWatchlist={toggleWatchlist}
                    onSelectCoin={setSelectedCoin}
                    defaultSort="reboundScore"
                    defaultSortDir="desc"
                    hideStablecoinsByDefault={false}
                    showFilterBar={watchedCoins.length > 0}
                    emptyTitle={t.watchlistSection.emptyTitle}
                    emptyDescription={t.watchlistSection.emptyDescription}
                    onResetEmpty={() => setActiveView('scanner')}
                    resetEmptyLabel={t.watchlistSection.resetLabel}
                  />
                </section>
              )}

              {/* Quiet institutional footer disclaimer */}
              <footer className="pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <p>{t.footerDisclaimer}</p>
                <span className="font-mono shrink-0">
                  {overview.dataSource} · {formatTimeLt(overview.fetchedAt, lang)}
                </span>
              </footer>
            </>
          ) : null}
        </main>
      </div>

      {/* Deep Forensic Inspection Slide-Over */}
      <CoinDeepModal
        coin={selectedCoin}
        isWatched={selectedCoin ? watchlist.includes(selectedCoin.id) : false}
        onToggleWatchlist={toggleWatchlist}
        onClose={() => setSelectedCoin(null)}
      />
    </div>
  );
}
