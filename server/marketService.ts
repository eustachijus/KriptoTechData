import type {
  AnalyzedCoin,
  DeepCoinResponse,
  FearGreedData,
  MarketOverview,
  MarketScanResponse,
  MemeReversalPick,
  MemeTradeAction,
  OrderBookMicrostructure,
} from '../src/types/crypto.ts';
import {
  analyzeMarketCoin,
  buildIndicatorCandles,
  computeBollingerSeries,
  computeMacdSeries,
  computeStochRsiLatest,
  computeWilderRsiSeries,
  type RawMarketCoin,
} from './quantEngine.ts';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const MARKET_CACHE_TTL_MS = 60_000; // 60 seconds
const FNG_CACHE_TTL_MS = 300_000; // 5 minutes
const DEEP_CACHE_TTL_MS = 45_000; // 45 seconds
const MEME_CACHE_TTL_MS = 300_000; // 5 minutes for 30d pool ranking
const MEME_LIVE_TTL_MS = 55_000; // 55 seconds so 1-minute polls always get fresh live ticks

let marketCache: CacheEntry<MarketScanResponse> | null = null;
let fngCache: CacheEntry<FearGreedData | null> | null = null;
let memeCache: CacheEntry<MemeReversalPick[]> | null = null;
let memeLiveCache: CacheEntry<MemeReversalPick[]> | null = null;
const extraMemeCoins = new Map<string, AnalyzedCoin>();
const deepCache = new Map<string, CacheEntry<DeepCoinResponse>>();

async function fetchWithTimeout(url: string, timeoutMs = 12_000, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'KriptoSrautas/1.0',
        ...headers,
      },
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function translateFngClassification(classification: string): string {
  const lower = classification.toLowerCase();
  if (lower.includes('extreme fear')) return 'Ekstremali baimė';
  if (lower.includes('fear')) return 'Baimė';
  if (lower.includes('extreme greed')) return 'Ekstremalus godumas';
  if (lower.includes('greed')) return 'Godumas';
  return 'Neutrali nuotaika';
}

export async function fetchFearAndGreed(): Promise<FearGreedData | null> {
  if (fngCache && Date.now() < fngCache.expiresAt) {
    return fngCache.data;
  }
  try {
    const res = await fetchWithTimeout('https://api.alternative.me/fng/?limit=7', 7000);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { value: string; value_classification: string; timestamp: string }[];
    };
    const items = json.data;
    if (!items || items.length === 0) return null;

    const latest = items[0];
    const result: FearGreedData = {
      value: Number(latest.value) || 50,
      classification: latest.value_classification,
      classificationLt: translateFngClassification(latest.value_classification),
      timestamp: new Date(Number(latest.timestamp) * 1000).toISOString(),
      history7d: items
        .slice(0, 7)
        .reverse()
        .map((it) => ({
          value: Number(it.value) || 50,
          date: new Date(Number(it.timestamp) * 1000).toLocaleDateString('lt-LT', {
            month: 'short',
            day: 'numeric',
          }),
        })),
    };
    fngCache = { data: result, expiresAt: Date.now() + FNG_CACHE_TTL_MS };
    return result;
  } catch {
    return null;
  }
}

async function fetchFromCoinGecko(): Promise<{ raw: RawMarketCoin[]; source: string }> {
  const url =
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=1h,24h,7d';
  const res = await fetchWithTimeout(url, 14_000);
  if (!res.ok) {
    throw new Error(`CoinGecko HTTP ${res.status}`);
  }
  const data = (await res.json()) as RawMarketCoin[];
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('CoinGecko grąžino tuščią sąrašą');
  }
  return { raw: data, source: 'CoinGecko + Binance' };
}

async function fetchFromCoinPaprikaFallback(): Promise<{ raw: RawMarketCoin[]; source: string }> {
  const res = await fetchWithTimeout('https://api.coinpaprika.com/v1/tickers?limit=100', 14_000);
  if (!res.ok) {
    throw new Error(`CoinPaprika HTTP ${res.status}`);
  }
  const items = (await res.json()) as Array<{
    id: string;
    name: string;
    symbol: string;
    rank: number;
    last_updated: string;
    quotes?: {
      USD?: {
        price: number;
        volume_24h: number;
        market_cap: number;
        percent_change_1h: number;
        percent_change_24h: number;
        percent_change_7d: number;
        ath_price: number;
        percent_from_price_ath: number;
      };
    };
  }>;

  const raw: RawMarketCoin[] = items
    .filter((c) => c.rank > 0 && c.rank <= 100 && c.quotes?.USD?.price)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 100)
    .map((c) => {
      const q = c.quotes!.USD!;
      const price = q.price;
      const ch24 = q.percent_change_24h ?? 0;
      const estHigh = price * (1 + Math.max(0.01, Math.abs(ch24) / 100));
      const estLow = price * (1 - Math.max(0.01, Math.abs(ch24) / 100 * 0.4));
      return {
        id: c.id,
        symbol: c.symbol,
        name: c.name,
        image: '',
        market_cap_rank: c.rank,
        current_price: price,
        market_cap: q.market_cap || 0,
        total_volume: q.volume_24h || 0,
        high_24h: Math.max(price, estHigh),
        low_24h: Math.min(price, estLow),
        price_change_percentage_1h_in_currency: q.percent_change_1h ?? 0,
        price_change_percentage_24h_in_currency: ch24,
        price_change_percentage_7d_in_currency: q.percent_change_7d ?? 0,
        ath: q.ath_price || price,
        ath_change_percentage: q.percent_from_price_ath ?? 0,
        last_updated: c.last_updated,
      };
    });

  return { raw, source: 'CoinPaprika + Binance' };
}

export async function getTop100MarketScan(forceRefresh = false): Promise<MarketScanResponse> {
  if (!forceRefresh && marketCache && Date.now() < marketCache.expiresAt) {
    return marketCache.data;
  }

  const [marketResult, fearGreed] = await Promise.all([
    fetchFromCoinGecko().catch(async (cgErr) => {
      console.warn('CoinGecko fetch failed, trying CoinPaprika fallback:', cgErr);
      try {
        return await fetchFromCoinPaprikaFallback();
      } catch (cpErr) {
        if (marketCache) {
          return {
            raw: [] as RawMarketCoin[],
            source: 'cached',
            err: cpErr,
          };
        }
        throw new Error(
          `Nepavyko gauti gyvų Top 100 rinkos duomenų (CoinGecko: ${String(
            cgErr
          )}, CoinPaprika: ${String(cpErr)})`
        );
      }
    }),
    fetchFearAndGreed(),
  ]);

  if (marketResult.source === 'cached' && marketCache) {
    return marketCache.data;
  }

  const analyzed = marketResult.raw.map(analyzeMarketCoin);
  const nonStable = analyzed.filter((c) => !c.isStablecoin);

  const sharpDrops = nonStable
    .filter((c) => c.isSharpDrop)
    .sort((a, b) => a.priceChange24h - b.priceChange24h);

  // If market is strongly green and few coins dropped <= -3.5%, still rank steepest relative pullbacks
  const topDrops =
    sharpDrops.length >= 12
      ? sharpDrops
      : [...nonStable].sort((a, b) => a.priceChange24h - b.priceChange24h).slice(0, 20);

  // Top rebound candidates: prioritize coins experiencing real pullback/oversold condition with highest rebound score
  const reboundPool = nonStable.filter(
    (c) =>
      c.isSharpDrop ||
      c.priceChange24h < -1.5 ||
      c.technicals.rsi14Hourly < 42 ||
      c.technicals.drawdownFrom7dHighPct < -6
  );

  const topReboundCandidates = (reboundPool.length >= 8 ? reboundPool : nonStable)
    .slice()
    .sort((a, b) => b.rebound.totalScore - a.rebound.totalScore)
    .slice(0, 15);

  const btc = analyzed.find((c) => c.symbol === 'BTC');
  const eth = analyzed.find((c) => c.symbol === 'ETH');

  const avgRsi14 =
    nonStable.length > 0
      ? Math.round(
          (nonStable.reduce((acc, c) => acc + c.technicals.rsi14Hourly, 0) /
            nonStable.length) *
            10
        ) / 10
      : 50;

  const overview: MarketOverview = {
    totalTracked: analyzed.length,
    nonStableCount: nonStable.length,
    sharpDropsCount: sharpDrops.length,
    strongSignalsCount: nonStable.filter((c) => c.rebound.signalType === 'strong_rebound').length,
    avgRsi14,
    redCoinsCount: nonStable.filter((c) => c.priceChange24h < 0).length,
    greenCoinsCount: nonStable.filter((c) => c.priceChange24h >= 0).length,
    btcPrice: btc?.currentPrice ?? 0,
    btcChange24h: btc?.priceChange24h ?? 0,
    ethPrice: eth?.currentPrice ?? 0,
    ethChange24h: eth?.priceChange24h ?? 0,
    fearGreed,
    dataSource: marketResult.source,
    fetchedAt: new Date().toISOString(),
  };

  const memeReversals = await getTop3MemeReversals(nonStable, forceRefresh);

  const response: MarketScanResponse = {
    overview,
    coins: analyzed,
    topDrops,
    topReboundCandidates,
    memeReversals,
  };

  marketCache = {
    data: response,
    expiresAt: Date.now() + MARKET_CACHE_TTL_MS,
  };

  return response;
}

const KNOWN_MEME_SYMBOLS = new Set([
  'doge',
  'shib',
  'pepe',
  'wif',
  'bonk',
  'floki',
  'pengu',
  'trump',
  'fartcoin',
  'spx',
  'brett',
  'popcat',
  'mog',
  'meme',
  'turbo',
  'bome',
  'neiro',
  'pnut',
  'pump',
  'toshi',
  'mew',
  'dogs',
  'not',
  'people',
  'babydoge',
  'cheems',
]);

function countZigZagReversals(closes: number[], thresholdPct = 3.0): number {
  if (closes.length < 4) return 0;
  let direction: 'up' | 'down' | null = null;
  let extreme = closes[0];
  let reversals = 0;

  for (let i = 1; i < closes.length; i++) {
    const p = closes[i];
    if (p <= 0 || extreme <= 0) continue;

    if (direction === null) {
      const pct = ((p - extreme) / extreme) * 100;
      if (pct >= thresholdPct) {
        direction = 'up';
        extreme = p;
      } else if (pct <= -thresholdPct) {
        direction = 'down';
        extreme = p;
      }
      continue;
    }

    if (direction === 'up') {
      if (p > extreme) {
        extreme = p;
      } else {
        const dropPct = ((extreme - p) / extreme) * 100;
        if (dropPct >= thresholdPct) {
          reversals += 1;
          direction = 'down';
          extreme = p;
        }
      }
    } else {
      if (p < extreme) {
        extreme = p;
      } else {
        const bouncePct = ((p - extreme) / extreme) * 100;
        if (bouncePct >= thresholdPct) {
          reversals += 1;
          direction = 'up';
          extreme = p;
        }
      }
    }
  }
  return reversals;
}

async function fetchMemeCategoryCoins(): Promise<AnalyzedCoin[]> {
  try {
    const url =
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=meme-token&order=volume_desc&per_page=10&page=1&sparkline=true&price_change_percentage=1h,24h,7d';
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) return [];
    const data = (await res.json()) as RawMarketCoin[];
    if (!Array.isArray(data)) return [];
    return data.map(analyzeMarketCoin);
  } catch {
    return [];
  }
}

async function getTop3MemeReversals(
  top100Coins: AnalyzedCoin[],
  forceRefresh = false
): Promise<MemeReversalPick[]> {
  if (!forceRefresh && memeCache && Date.now() < memeCache.expiresAt) {
    return memeCache.data;
  }

  const memePoolMap = new Map<string, AnalyzedCoin>();
  for (const c of top100Coins) {
    const sym = c.symbol.toLowerCase();
    const lowerName = c.name.toLowerCase();
    if (
      KNOWN_MEME_SYMBOLS.has(sym) ||
      lowerName.includes('inu') ||
      lowerName.includes('doge') ||
      lowerName.includes('pepe') ||
      lowerName.includes('shib')
    ) {
      memePoolMap.set(c.id, c);
    }
  }

  // Always ensure we have at least 6 major liquid memecoins (e.g. DOGE, SHIB, PEPE, BONK, WIF, FLOKI)
  if (memePoolMap.size < 6) {
    const extra = await fetchMemeCategoryCoins();
    for (const c of extra) {
      if (!c.isStablecoin) {
        extraMemeCoins.set(c.id, c);
        if (!memePoolMap.has(c.id)) {
          memePoolMap.set(c.id, c);
        }
      }
    }
  }

  const candidates = Array.from(memePoolMap.values())
    .sort((a, b) => b.totalVolume - a.totalVolume)
    .slice(0, 8);

  const evaluated = await Promise.all(
    candidates.map(async (coin): Promise<MemeReversalPick> => {
      const binanceSymbol = `${coin.symbol.toUpperCase()}USDT`;
      const klines4h = await fetchBinanceJson<
        Array<[number, string, string, string, string, string]>
      >(`/api/v3/klines?symbol=${encodeURIComponent(binanceSymbol)}&interval=4h&limit=180`);

      let closes: number[] = [];
      let avgDailySwingPct = 0;
      let dataSource30d = 'Binance 30d (4 val. žvakės)';

      if (Array.isArray(klines4h) && klines4h.length >= 30) {
        closes = klines4h.map((k) => Number(k[4])).filter((n) => Number.isFinite(n) && n > 0);
        // Group 6 x 4h candles = 24h to compute true 30d average daily range
        const dailyRanges: number[] = [];
        for (let i = 0; i < klines4h.length; i += 6) {
          const dayChunk = klines4h.slice(i, i + 6);
          const dayHigh = Math.max(...dayChunk.map((k) => Number(k[2])));
          const dayLow = Math.min(...dayChunk.map((k) => Number(k[3])));
          if (dayLow > 0) {
            dailyRanges.push(((dayHigh - dayLow) / dayLow) * 100);
          }
        }
        avgDailySwingPct =
          dailyRanges.length > 0
            ? Math.round(
                (dailyRanges.reduce((a, b) => a + b, 0) / dailyRanges.length) * 10
              ) / 10
            : 0;
      } else {
        dataSource30d = '7 d. valandiniai duomenys';
        closes = coin.sparkline7d;
        const chunkLen = 24;
        const dailyRanges: number[] = [];
        for (let i = 0; i < closes.length; i += chunkLen) {
          const slice = closes.slice(i, i + chunkLen);
          if (slice.length >= 4) {
            const hi = Math.max(...slice);
            const lo = Math.min(...slice);
            if (lo > 0) dailyRanges.push(((hi - lo) / lo) * 100);
          }
        }
        avgDailySwingPct =
          dailyRanges.length > 0
            ? Math.round(
                (dailyRanges.reduce((a, b) => a + b, 0) / dailyRanges.length) * 10
              ) / 10
            : Math.abs(coin.priceChange24h) + 3;
      }

      const rawReversals = countZigZagReversals(closes, 3.0);
      // Scale if fallback was 7d instead of 30d
      const reversals30d =
        dataSource30d.startsWith('Binance') ? rawReversals : Math.round(rawReversals * 3.5);

      const t = coin.technicals;
      // Intraday 1-day buy/sell fit score (0-100)
      const reversalScore = Math.min(40, (reversals30d / 18) * 40);
      const swingScore =
        avgDailySwingPct >= 4 && avgDailySwingPct <= 16
          ? 25
          : avgDailySwingPct > 16
          ? 20
          : Math.max(5, (avgDailySwingPct / 4) * 20);
      const liquidityScore = Math.min(
        25,
        (t.volumeToMcapPct / 10) * 15 + (coin.totalVolume >= 100_000_000 ? 10 : 5)
      );
      const zoneBonus =
        t.rsi14Hourly <= 40 || t.rsi14Hourly >= 62 || t.stochRsi14 <= 25 || t.stochRsi14 >= 78
          ? 10
          : 6;

      const intradayFitScore = Math.min(
        99,
        Math.round(reversalScore + swingScore + liquidityScore + zoneBonus)
      );

      let intradayBias = 'Aktyvus dienos kanalas';
      if (t.rsi14Hourly <= 38 || t.stochRsi14 <= 22 || t.bollingerPercentB <= 0.2) {
        intradayBias = 'Pirkimo / atšokimo zona';
      } else if (t.rsi14Hourly >= 64 || t.stochRsi14 >= 80 || t.bollingerPercentB >= 0.85) {
        intradayBias = 'Pardavimo / fiksavimo zona';
      }

      const buyZoneLow = Math.min(coin.low24h, t.bollingerLower);
      const sellZoneHigh = Math.max(coin.high24h, t.bollingerUpper);

      // Downsample 30d closes to ~45 points for crisp mini chart
      const step = Math.max(1, Math.floor(closes.length / 45));
      const sparkline30d: number[] = [];
      for (let i = 0; i < closes.length; i += step) {
        sparkline30d.push(closes[i]);
      }
      if (closes.length > 0 && sparkline30d[sparkline30d.length - 1] !== closes[closes.length - 1]) {
        sparkline30d.push(closes[closes.length - 1]);
      }

      return {
        coin,
        reversals30d,
        avgDailySwingPct,
        intradayFitScore,
        intradayBias,
        recommendation: 'HOLD',
        recommendationReason: `RSI ${t.rsi14Hourly.toFixed(0)} · vertinama`,
        recommendationReasonEn: `RSI ${t.rsi14Hourly.toFixed(0)} · evaluating`,
        recommendationConfidencePct: 60,
        buyZoneLow,
        sellZoneHigh,
        sparkline30d,
        dataSource30d,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  const top3Base = evaluated
    .sort((a, b) => b.intradayFitScore - a.intradayFitScore)
    .slice(0, 3);

  const top3 = await Promise.all(top3Base.map(enrichMemePickLive));

  memeCache = {
    data: top3,
    expiresAt: Date.now() + MEME_CACHE_TTL_MS,
  };
  memeLiveCache = {
    data: top3,
    expiresAt: Date.now() + MEME_LIVE_TTL_MS,
  };

  return top3;
}

function evaluateMemeRecommendation(params: {
  rsiVal: number;
  rsiSlope: number;
  stochVal: number;
  bbVal: number;
  macdHist: number;
  macdTurningUp: boolean;
  pos24h: number;
  timeframeLabel: string;
}): {
  recommendation: MemeTradeAction;
  intradayBias: string;
  recommendationConfidencePct: number;
  recommendationReason: string;
  recommendationReasonEn: string;
} {
  const {
    rsiVal,
    rsiSlope,
    stochVal,
    bbVal,
    macdHist,
    macdTurningUp,
    pos24h,
    timeframeLabel,
  } = params;

  let buyScore = 0;
  let sellScore = 0;
  const buyReasons: string[] = [];
  const buyReasonsEn: string[] = [];
  const sellReasons: string[] = [];
  const sellReasonsEn: string[] = [];

  if (rsiVal <= 35) {
    buyScore += 32;
    buyReasons.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)} perparduota`);
    buyReasonsEn.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)} oversold`);
  } else if (rsiVal <= 43) {
    buyScore += 18;
    buyReasons.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)}`);
    buyReasonsEn.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)}`);
  } else if (rsiVal >= 65) {
    sellScore += 32;
    sellReasons.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)} perpirkta`);
    sellReasonsEn.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)} overbought`);
  } else if (rsiVal >= 57) {
    sellScore += 18;
    sellReasons.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)}`);
    sellReasonsEn.push(`${timeframeLabel} RSI ${rsiVal.toFixed(0)}`);
  }

  if (stochVal <= 22) {
    buyScore += 22;
    buyReasons.push(`StochRSI ${stochVal.toFixed(0)}`);
    buyReasonsEn.push(`StochRSI ${stochVal.toFixed(0)}`);
  } else if (stochVal <= 35) {
    buyScore += 12;
  } else if (stochVal >= 78) {
    sellScore += 22;
    sellReasons.push(`StochRSI ${stochVal.toFixed(0)}`);
    sellReasonsEn.push(`StochRSI ${stochVal.toFixed(0)}`);
  } else if (stochVal >= 66) {
    sellScore += 12;
  }

  if (bbVal <= 0.18) {
    buyScore += 22;
    buyReasons.push('apatinė BB riba');
    buyReasonsEn.push('lower BB band');
  } else if (bbVal <= 0.34) {
    buyScore += 12;
  } else if (bbVal >= 0.82) {
    sellScore += 22;
    sellReasons.push('viršutinė BB riba');
    sellReasonsEn.push('upper BB band');
  } else if (bbVal >= 0.68) {
    sellScore += 12;
  }

  if (pos24h <= 0.25) {
    buyScore += 16;
    buyReasons.push('arti 24h dugno');
    buyReasonsEn.push('near 24h low');
  } else if (pos24h >= 0.78) {
    sellScore += 16;
    sellReasons.push('arti 24h piko');
    sellReasonsEn.push('near 24h high');
  }

  if (macdTurningUp || rsiSlope > 1.2) {
    buyScore += 10;
  }
  if (!macdTurningUp && macdHist < 0 && rsiSlope < -1.2) {
    sellScore += 10;
  }

  if (buyScore >= 38 && buyScore >= sellScore + 12) {
    const rawReason =
      buyReasons.slice(0, 2).join(' · ') || `${timeframeLabel} RSI ${rsiVal.toFixed(0)} · atšokimo zona`;
    const rawReasonEn =
      buyReasonsEn.slice(0, 2).join(' · ') || `${timeframeLabel} RSI ${rsiVal.toFixed(0)} · rebound zone`;
    return {
      recommendation: 'BUY',
      intradayBias: 'Pirkimo / atšokimo zona',
      recommendationConfidencePct: Math.min(
        94,
        Math.max(58, Math.round(52 + (buyScore - sellScore) * 0.6))
      ),
      recommendationReason: rawReason.charAt(0).toUpperCase() + rawReason.slice(1),
      recommendationReasonEn: rawReasonEn.charAt(0).toUpperCase() + rawReasonEn.slice(1),
    };
  }

  if (sellScore >= 38 && sellScore >= buyScore + 12) {
    const rawReason =
      sellReasons.slice(0, 2).join(' · ') || `${timeframeLabel} RSI ${rsiVal.toFixed(0)} · fiksavimo zona`;
    const rawReasonEn =
      sellReasonsEn.slice(0, 2).join(' · ') || `${timeframeLabel} RSI ${rsiVal.toFixed(0)} · profit-taking zone`;
    return {
      recommendation: 'SELL',
      intradayBias: 'Pardavimo / fiksavimo zona',
      recommendationConfidencePct: Math.min(
        94,
        Math.max(58, Math.round(52 + (sellScore - buyScore) * 0.6))
      ),
      recommendationReason: rawReason.charAt(0).toUpperCase() + rawReason.slice(1),
      recommendationReasonEn: rawReasonEn.charAt(0).toUpperCase() + rawReasonEn.slice(1),
    };
  }

  return {
    recommendation: 'HOLD',
    intradayBias: 'Aktyvus dienos kanalas',
    recommendationConfidencePct: Math.min(
      86,
      Math.max(54, Math.round(78 - Math.abs(buyScore - sellScore) * 0.5))
    ),
    recommendationReason: `Kanalo vidurys (${timeframeLabel} RSI ${rsiVal.toFixed(0)}) · laukti ribos`,
    recommendationReasonEn: `Mid-channel (${timeframeLabel} RSI ${rsiVal.toFixed(0)}) · wait for band`,
  };
}

async function enrichMemePickLive(pick: MemeReversalPick): Promise<MemeReversalPick> {
  const binanceSymbol = `${pick.coin.symbol.toUpperCase()}USDT`;
  const [klines15m, ticker24h] = await Promise.all([
    fetchBinanceJson<Array<[number, string, string, string, string, string]>>(
      `/api/v3/klines?symbol=${encodeURIComponent(binanceSymbol)}&interval=15m&limit=64`
    ),
    fetchBinanceJson<{
      lastPrice?: string;
      priceChangePercent?: string;
      highPrice?: string;
      lowPrice?: string;
      quoteVolume?: string;
    }>(`/api/v3/ticker/24hr?symbol=${encodeURIComponent(binanceSymbol)}`),
  ]);

  const updatedCoin: AnalyzedCoin = {
    ...pick.coin,
    technicals: { ...pick.coin.technicals },
  };

  if (ticker24h) {
    const lastPrice = Number(ticker24h.lastPrice);
    const ch24 = Number(ticker24h.priceChangePercent);
    const hi24 = Number(ticker24h.highPrice);
    const lo24 = Number(ticker24h.lowPrice);
    const qVol = Number(ticker24h.quoteVolume);

    if (Number.isFinite(lastPrice) && lastPrice > 0) {
      updatedCoin.currentPrice = lastPrice;
    }
    if (Number.isFinite(ch24)) {
      updatedCoin.priceChange24h = Math.round(ch24 * 100) / 100;
    }
    if (Number.isFinite(hi24) && hi24 > 0) {
      updatedCoin.high24h = Math.max(hi24, updatedCoin.currentPrice);
    }
    if (Number.isFinite(lo24) && lo24 > 0) {
      updatedCoin.low24h = Math.min(lo24, updatedCoin.currentPrice);
    }
    if (Number.isFinite(qVol) && qVol > 0) {
      updatedCoin.totalVolume = qVol;
    }
    updatedCoin.lastUpdated = new Date().toISOString();
  }

  let buyZoneLow = pick.buyZoneLow;
  let sellZoneHigh = pick.sellZoneHigh;
  let liveRsi15m: number | undefined;

  const range24 = updatedCoin.high24h - updatedCoin.low24h;
  const pos24h =
    range24 > 0 ? (updatedCoin.currentPrice - updatedCoin.low24h) / range24 : 0.5;

  let evalInput = {
    rsiVal: updatedCoin.technicals.rsi14Hourly,
    rsiSlope: updatedCoin.technicals.rsiSlope3h,
    stochVal: updatedCoin.technicals.stochRsi14,
    bbVal: updatedCoin.technicals.bollingerPercentB,
    macdHist: updatedCoin.technicals.macdHistogram,
    macdTurningUp: updatedCoin.technicals.macdTurningUp,
    pos24h,
    timeframeLabel: '1h',
  };

  if (Array.isArray(klines15m) && klines15m.length >= 26) {
    const closes = klines15m
      .map((k) => Number(k[4]))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (closes.length >= 26) {
      if (updatedCoin.currentPrice > 0) {
        closes[closes.length - 1] = updatedCoin.currentPrice;
      }
      const rsiSeries = computeWilderRsiSeries(closes, 14);
      const rsiLatest = rsiSeries[rsiSeries.length - 1] ?? 50;
      const rsiPrev = rsiSeries[Math.max(0, rsiSeries.length - 4)] ?? rsiLatest;
      const stochLatest = computeStochRsiLatest(closes, 14);
      const bb = computeBollingerSeries(closes, 20, 2);
      const len = closes.length;
      const bbUpper = bb.upper[len - 1] ?? updatedCoin.currentPrice;
      const bbLower = bb.lower[len - 1] ?? updatedCoin.currentPrice;
      const bbRange = bbUpper - bbLower;
      const bbPctB =
        bbRange > 0 ? (updatedCoin.currentPrice - bbLower) / bbRange : 0.5;
      const macd = computeMacdSeries(closes);
      const histLatest = macd.histogram[len - 1] ?? 0;
      const histPrev = macd.histogram[Math.max(0, len - 2)] ?? histLatest;
      const macdTurningUp = histLatest > histPrev && histLatest < 0;

      liveRsi15m = Math.round(rsiLatest * 10) / 10;
      buyZoneLow = Math.min(updatedCoin.low24h, bbLower);
      sellZoneHigh = Math.max(updatedCoin.high24h, bbUpper);

      evalInput = {
        rsiVal: rsiLatest,
        rsiSlope: rsiLatest - rsiPrev,
        stochVal: stochLatest,
        bbVal: bbPctB,
        macdHist: histLatest,
        macdTurningUp,
        pos24h,
        timeframeLabel: '15m',
      };
    }
  }

  const decision = evaluateMemeRecommendation(evalInput);

  if (extraMemeCoins.has(updatedCoin.id)) {
    extraMemeCoins.set(updatedCoin.id, updatedCoin);
  }

  return {
    ...pick,
    coin: updatedCoin,
    ...decision,
    liveRsi15m,
    buyZoneLow,
    sellZoneHigh,
    updatedAt: new Date().toISOString(),
  };
}

export async function getLiveTop3MemeReversals(
  forceRefresh = false
): Promise<MemeReversalPick[]> {
  if (!forceRefresh && memeLiveCache && Date.now() < memeLiveCache.expiresAt) {
    return memeLiveCache.data;
  }

  if (!memeCache || Date.now() >= memeCache.expiresAt) {
    const scan = await getTop100MarketScan(false);
    const nonStable = scan.coins.filter((c) => !c.isStablecoin);
    const top3 = await getTop3MemeReversals(nonStable, true);
    if (marketCache) {
      marketCache.data = {
        ...marketCache.data,
        memeReversals: top3,
      };
    }
    return top3;
  }

  const refreshed = await Promise.all(memeCache.data.map(enrichMemePickLive));
  memeCache = {
    ...memeCache,
    data: refreshed,
  };
  memeLiveCache = {
    data: refreshed,
    expiresAt: Date.now() + MEME_LIVE_TTL_MS,
  };
  if (marketCache) {
    marketCache.data = {
      ...marketCache.data,
      memeReversals: refreshed,
    };
  }
  return refreshed;
}

const BINANCE_BASES = [
  'https://data-api.binance.vision',
  'https://api.binance.com',
];

async function fetchBinanceJson<T>(path: string): Promise<T | null> {
  for (const base of BINANCE_BASES) {
    try {
      const res = await fetchWithTimeout(`${base}${path}`, 6500);
      if (res.ok) {
        return (await res.json()) as T;
      }
      if (res.status === 400 || res.status === 404) {
        // Pair doesn't exist on Binance
        return null;
      }
    } catch {
      // try next mirror
    }
  }
  return null;
}

export async function getDeepCoinAnalysis(coinId: string): Promise<DeepCoinResponse> {
  const cached = deepCache.get(coinId);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const scan = await getTop100MarketScan(false);
  const lowerId = coinId.toLowerCase();
  const coin: AnalyzedCoin | undefined =
    scan.coins.find(
      (c) => c.id === coinId || c.symbol.toLowerCase() === lowerId
    ) ||
    scan.memeReversals.find(
      (m) => m.coin.id === coinId || m.coin.symbol.toLowerCase() === lowerId
    )?.coin ||
    extraMemeCoins.get(coinId);

  if (!coin) {
    throw new Error(`Kriptovaliuta "${coinId}" nerasta rinkos sąraše.`);
  }

  const binanceSymbol = `${coin.symbol.toUpperCase()}USDT`;

  const [klines, depth] = await Promise.all([
    fetchBinanceJson<
      Array<
        [
          number, // open time
          string, // open
          string, // high
          string, // low
          string, // close
          string, // volume
          number, // close time
          string, // quote asset volume
          number, // number of trades
          string, // taker buy base asset volume
          string, // taker buy quote asset volume
          string
        ]
      >
    >(`/api/v3/klines?symbol=${encodeURIComponent(binanceSymbol)}&interval=1h&limit=168`),
    fetchBinanceJson<{
      bids: [string, string][];
      asks: [string, string][];
    }>(`/api/v3/depth?symbol=${encodeURIComponent(binanceSymbol)}&limit=100`),
  ]);

  let candles = [];
  let microstructure: OrderBookMicrostructure | null = null;
  let candleSource = 'CoinGecko 7d valandiniai duomenys';
  let candleSourceEn = 'CoinGecko 7d hourly data';

  if (Array.isArray(klines) && klines.length >= 24) {
    candleSource = `Binance Spot (${binanceSymbol}, 1 val. žvakės)`;
    candleSourceEn = `Binance Spot (${binanceSymbol}, 1h candles)`;
    const parsed = klines.map((k) => ({
      time: Number(k[0]),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volume: Number(k[7]), // quote USD volume
      takerBuyVolume: Number(k[10]), // taker buy quote USD volume
    }));
    candles = buildIndicatorCandles(parsed);

    // Compute 24h VWAP, Taker Buy Ratio, and ATR-14 (%)
    const last24 = parsed.slice(-24);
    const totalQuoteVol24 = last24.reduce((a, c) => a + c.volume, 0);
    const totalTakerBuy24 = last24.reduce((a, c) => a + (c.takerBuyVolume ?? 0), 0);
    const takerBuyRatio24hPct =
      totalQuoteVol24 > 0 ? Math.round((totalTakerBuy24 / totalQuoteVol24) * 1000) / 10 : 50;

    const vwapNum = last24.reduce(
      (a, c) => a + ((c.high + c.low + c.close) / 3) * c.volume,
      0
    );
    const vwap24h = totalQuoteVol24 > 0 ? vwapNum / totalQuoteVol24 : coin.currentPrice;

    const last15 = parsed.slice(-15);
    let trSum = 0;
    for (let i = 1; i < last15.length; i++) {
      const curr = last15[i];
      const prevClose = last15[i - 1].close;
      const tr = Math.max(
        curr.high - curr.low,
        Math.abs(curr.high - prevClose),
        Math.abs(curr.low - prevClose)
      );
      trSum += tr;
    }
    const atr14 = last15.length > 1 ? trSum / (last15.length - 1) : 0;
    const atr14Pct =
      coin.currentPrice > 0 ? Math.round((atr14 / coin.currentPrice) * 10000) / 100 : 0;

    let bidVolume2PctUsd = 0;
    let askVolume2PctUsd = 0;
    let spreadPct = 0;

    if (depth && depth.bids?.length > 0 && depth.asks?.length > 0) {
      const bestBid = Number(depth.bids[0][0]);
      const bestAsk = Number(depth.asks[0][0]);
      const mid = (bestBid + bestAsk) / 2;
      spreadPct = mid > 0 ? Math.round(((bestAsk - bestBid) / mid) * 100000) / 1000 : 0;

      const lowerBound = mid * 0.98;
      const upperBound = mid * 1.02;

      for (const [priceStr, qtyStr] of depth.bids) {
        const p = Number(priceStr);
        const q = Number(qtyStr);
        if (p >= lowerBound) bidVolume2PctUsd += p * q;
      }
      for (const [priceStr, qtyStr] of depth.asks) {
        const p = Number(priceStr);
        const q = Number(qtyStr);
        if (p <= upperBound) askVolume2PctUsd += p * q;
      }
    }

    const totalDepth = bidVolume2PctUsd + askVolume2PctUsd;
    const imbalancePct =
      totalDepth > 0
        ? Math.round(((bidVolume2PctUsd - askVolume2PctUsd) / totalDepth) * 1000) / 10
        : 0;

    microstructure = {
      exchange: 'Binance Spot',
      pair: binanceSymbol,
      bidVolume2PctUsd: Math.round(bidVolume2PctUsd),
      askVolume2PctUsd: Math.round(askVolume2PctUsd),
      imbalancePct,
      spreadPct,
      takerBuyRatio24hPct,
      vwap24h,
      atr14Pct,
    };
  } else {
    // Fallback to CoinGecko hourly sparkline points
    const now = Date.now();
    const stepMs = 3600 * 1000;
    const sp = coin.sparkline7d;
    const rawFallback = sp.map((price, idx) => {
      const prev = sp[Math.max(0, idx - 1)] ?? price;
      return {
        time: now - (sp.length - 1 - idx) * stepMs,
        open: prev,
        high: Math.max(prev, price),
        low: Math.min(prev, price),
        close: price,
        volume: coin.totalVolume / 24,
      };
    });
    candles = buildIndicatorCandles(rawFallback);
  }

  const deepResponse: DeepCoinResponse = {
    coin,
    candles,
    microstructure,
    candleSource,
    candleSourceEn,
  };

  deepCache.set(coinId, {
    data: deepResponse,
    expiresAt: Date.now() + DEEP_CACHE_TTL_MS,
  });

  return deepResponse;
}
