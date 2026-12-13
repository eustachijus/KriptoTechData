import {
  BollingerBands,
  CCI,
  EMA,
  MACD,
  RSI,
  StochasticRSI,
  ZScore,
} from 'trading-signals';
import type {
  AnalyzedCoin,
  OhlcPoint,
  ReboundBreakdown,
  ReboundSignalType,
  TechnicalMetrics,
  TradingHorizonStyle,
} from '../src/types/crypto.ts';

export interface RawMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap_rank: number;
  current_price: number;
  market_cap: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_24h?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  ath?: number | null;
  ath_change_percentage?: number | null;
  sparkline_in_7d?: { price?: number[] } | null;
  last_updated?: string;
}

const STABLECOIN_SYMBOLS = new Set([
  'usdt',
  'usdc',
  'dai',
  'busd',
  'tusd',
  'usdp',
  'usdd',
  'fdusd',
  'pyusd',
  'usde',
  'usds',
  'susde',
  'susds',
  'frax',
  'lusd',
  'gusd',
  'eurc',
  'eurcv',
  'rlusd',
  'usd0',
  'usd1',
  'usdtb',
  'usdy',
  'crvusd',
  'gho',
  'usdf',
  'bfusd',
  'usdg',
  'xaut',
  'paxg',
]);

export function isStablecoinAsset(
  symbol: string,
  name: string,
  currentPrice: number,
  priceChange7d: number
): boolean {
  const sym = symbol.toLowerCase();
  const lowerName = name.toLowerCase();
  if (STABLECOIN_SYMBOLS.has(sym)) return true;
  if (
    lowerName.includes('usd') &&
    Math.abs(currentPrice - 1) < 0.03 &&
    Math.abs(priceChange7d) < 1.2
  ) {
    return true;
  }
  return false;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function computeWilderRsiSeries(prices: number[], period = 14): number[] {
  if (prices.length < 2) return prices.map(() => 50);
  const effectivePeriod = Math.min(period, Math.max(2, prices.length - 1));
  const rsiIndicator = new RSI(effectivePeriod);
  const series: number[] = [];
  let firstValid: number | null = null;

  for (const price of prices) {
    const res = rsiIndicator.update(price, false);
    if (res !== null && Number.isFinite(res)) {
      if (firstValid === null) firstValid = res;
      series.push(res);
    } else {
      series.push(NaN);
    }
  }

  const fillVal = firstValid ?? 50;
  return series.map((v) => (Number.isFinite(v) ? v : fillVal));
}

export function computeStochRsiLatest(prices: number[], period = 14): number {
  if (prices.length < period * 2) return 50;
  const stochRsi = new StochasticRSI(period);
  let latest = 50;
  for (const price of prices) {
    const res = stochRsi.update(price, false);
    if (res !== null && Number.isFinite(res)) {
      // trading-signals StochasticRSI returns 0..1
      latest = res <= 1.01 ? res * 100 : res;
    }
  }
  return clamp(latest, 0, 100);
}

export function computeCciLatest(prices: number[], period = 20): number {
  if (prices.length < period + 2) return 0;
  const cci = new CCI(period);
  let latest = 0;
  for (let i = 0; i < prices.length; i++) {
    const close = prices[i];
    const prev = prices[Math.max(0, i - 1)];
    const high = Math.max(close, prev);
    const low = Math.min(close, prev);
    const res = cci.update({ high, low, close }, false);
    if (res !== null && Number.isFinite(res)) {
      latest = res;
    }
  }
  return latest;
}

export function computeEmaSeries(prices: number[], period: number): number[] {
  if (prices.length === 0) return [];
  const ema = new EMA(Math.min(period, Math.max(2, prices.length)));
  return prices.map((price) => {
    const res = ema.update(price, false);
    return Number.isFinite(res) ? res : price;
  });
}

export function computeBollingerSeries(prices: number[], period = 20, stdMult = 2) {
  const effectivePeriod = Math.min(period, Math.max(2, prices.length));
  const bb = new BollingerBands(effectivePeriod, stdMult);
  const upper: number[] = [];
  const middle: number[] = [];
  const lower: number[] = [];

  for (const price of prices) {
    const res = bb.update(price, false);
    if (res) {
      upper.push(res.upper);
      middle.push(res.middle);
      lower.push(res.lower);
    } else {
      upper.push(price);
      middle.push(price);
      lower.push(price);
    }
  }

  return { upper, middle, lower };
}

export function computeMacdSeries(prices: number[]) {
  const macd = new MACD(new EMA(12), new EMA(26), new EMA(9));
  const macdLine: number[] = [];
  const signalLine: number[] = [];
  const histogram: number[] = [];

  for (const price of prices) {
    const res = macd.update(price, false);
    if (res) {
      macdLine.push(res.macd);
      signalLine.push(res.signal);
      histogram.push(res.histogram);
    } else {
      macdLine.push(0);
      signalLine.push(0);
      histogram.push(0);
    }
  }

  return { macdLine, signalLine, histogram };
}

function computeZScoreLatest(prices: number[], period = 72): number {
  const effectivePeriod = Math.min(period, Math.max(5, prices.length));
  const z = new ZScore(effectivePeriod);
  let latest = 0;
  for (const price of prices) {
    const res = z.update(price, false);
    if (res !== null && Number.isFinite(res)) {
      latest = res;
    }
  }
  return latest;
}

function buildFallbackSeries(currentPrice: number, change24h: number, change7d: number): number[] {
  const startPrice = currentPrice / (1 + (change7d || 0) / 100);
  const dayAgoPrice = currentPrice / (1 + (change24h || 0) / 100);
  const points: number[] = [];
  for (let i = 0; i < 144; i++) {
    const t = i / 144;
    points.push(startPrice + (dayAgoPrice - startPrice) * t);
  }
  for (let i = 0; i < 24; i++) {
    const t = (i + 1) / 24;
    points.push(dayAgoPrice + (currentPrice - dayAgoPrice) * t);
  }
  return points;
}

export function analyzeMarketCoin(raw: RawMarketCoin): AnalyzedCoin {
  const currentPrice = raw.current_price || 0;
  const priceChange24h =
    raw.price_change_percentage_24h_in_currency ??
    raw.price_change_percentage_24h ??
    0;
  const priceChange7d = raw.price_change_percentage_7d_in_currency ?? 0;

  let sparkline = (raw.sparkline_in_7d?.price ?? []).filter(
    (p) => typeof p === 'number' && Number.isFinite(p) && p > 0
  );

  if (sparkline.length < 24 && currentPrice > 0) {
    sparkline = buildFallbackSeries(currentPrice, priceChange24h, priceChange7d);
  } else if (sparkline.length > 0 && currentPrice > 0) {
    const lastSpark = sparkline[sparkline.length - 1];
    if (Math.abs(lastSpark - currentPrice) / currentPrice > 0.002) {
      sparkline = [...sparkline, currentPrice];
    }
  }

  const len = sparkline.length;
  const latest = sparkline[len - 1] ?? currentPrice;
  const price1hAgo = sparkline[Math.max(0, len - 2)] ?? latest;
  const price4hAgo = sparkline[Math.max(0, len - 5)] ?? latest;

  const priceChange1h =
    raw.price_change_percentage_1h_in_currency ??
    (price1hAgo > 0 ? ((latest - price1hAgo) / price1hAgo) * 100 : 0);
  const priceChange4h =
    price4hAgo > 0 ? ((latest - price4hAgo) / price4hAgo) * 100 : 0;

  // RSI-14 hourly & 24h trough RSI via trading-signals
  const rsiSeries = computeWilderRsiSeries(sparkline, 14);
  const rsi14Hourly = rsiSeries[rsiSeries.length - 1] ?? 50;
  const rsi3hAgo = rsiSeries[Math.max(0, rsiSeries.length - 4)] ?? rsi14Hourly;
  const rsiSlope3h = rsi14Hourly - rsi3hAgo;
  const minRsi24h = Math.min(...rsiSeries.slice(Math.max(0, rsiSeries.length - 24)));

  // Stochastic RSI (14) & CCI (20) via trading-signals
  const stochRsi14 = computeStochRsiLatest(sparkline, 14);
  const cci20 = computeCciLatest(sparkline, 20);

  // RSI-14 4-hour resampled
  const fourHourPrices: number[] = [];
  for (let i = (len - 1) % 4; i < len; i += 4) {
    fourHourPrices.push(sparkline[i]);
  }
  if (fourHourPrices[fourHourPrices.length - 1] !== latest) {
    fourHourPrices.push(latest);
  }
  const rsi4hSeries = computeWilderRsiSeries(fourHourPrices, 14);
  const rsi14FourHour = rsi4hSeries[rsi4hSeries.length - 1] ?? rsi14Hourly;

  // Bollinger Bands (20, 2) via trading-signals
  const bb = computeBollingerSeries(sparkline, 20, 2);
  const bollingerUpper = bb.upper[len - 1] ?? latest;
  const bollingerMiddle = bb.middle[len - 1] ?? latest;
  const bollingerLower = bb.lower[len - 1] ?? latest;
  const bandRange = bollingerUpper - bollingerLower;
  const bollingerPercentB =
    bandRange > 0 ? (latest - bollingerLower) / bandRange : 0.5;
  const bollingerBandwidthPct =
    bollingerMiddle > 0 ? (bandRange / bollingerMiddle) * 100 : 0;

  let minPercentB24h = bollingerPercentB;
  for (let i = Math.max(0, len - 24); i < len; i++) {
    const r = bb.upper[i] - bb.lower[i];
    if (r > 0) {
      const pb = (sparkline[i] - bb.lower[i]) / r;
      if (pb < minPercentB24h) minPercentB24h = pb;
    }
  }

  // Z-Score over 72h via trading-signals
  const zScore72h = computeZScoreLatest(sparkline, 72);

  // EMA-20 and EMA-50 via trading-signals
  const ema20Series = computeEmaSeries(sparkline, 20);
  const ema50Series = computeEmaSeries(sparkline, 50);
  const ema20 = ema20Series[len - 1] ?? latest;
  const ema50 = ema50Series[len - 1] ?? latest;
  const ema20DeviationPct = ema20 > 0 ? ((latest - ema20) / ema20) * 100 : 0;
  const ema50DeviationPct = ema50 > 0 ? ((latest - ema50) / ema50) * 100 : 0;

  // MACD (12, 26, 9) via trading-signals
  const macd = computeMacdSeries(sparkline);
  const macdLine = macd.macdLine[len - 1] ?? 0;
  const macdSignal = macd.signalLine[len - 1] ?? 0;
  const macdHistogram = macd.histogram[len - 1] ?? 0;
  const prevHist1 = macd.histogram[Math.max(0, len - 2)] ?? macdHistogram;
  const prevHist2 = macd.histogram[Math.max(0, len - 3)] ?? prevHist1;
  const macdTurningUp =
    macdHistogram < 0 && macdHistogram > prevHist1 && prevHist1 >= prevHist2 * 1.05
      ? true
      : macdHistogram > prevHist1 && macdHistogram < 0;

  // Hourly realized volatility (%)
  const returns: number[] = [];
  for (let i = 1; i < len; i++) {
    if (sparkline[i - 1] > 0) {
      returns.push(((sparkline[i] - sparkline[i - 1]) / sparkline[i - 1]) * 100);
    }
  }
  const avgRet =
    returns.reduce((acc, r) => acc + r, 0) / Math.max(1, returns.length);
  const volatilityHourlyPct = Math.sqrt(
    returns.reduce((acc, r) => acc + Math.pow(r - avgRet, 2), 0) /
      Math.max(1, returns.length)
  );

  // Drop velocity: compares 24h drop against typical sqrt(24) * hourly volatility
  const expected24hMove = Math.max(1.2, volatilityHourlyPct * Math.sqrt(24));
  const dropVelocityRatio =
    priceChange24h < 0 ? Math.abs(priceChange24h) / expected24hMove : 0;

  // 7-day high/low and drawdown
  const high7d = Math.max(...sparkline, raw.high_24h || latest);
  const low7d = Math.min(...sparkline, raw.low_24h || latest);
  const drawdownFrom7dHighPct =
    high7d > 0 ? ((latest - high7d) / high7d) * 100 : 0;

  // Buyer absorption off 24h low
  const high24h = Math.max(raw.high_24h || latest, latest);
  const low24h = Math.min(raw.low_24h || latest, latest);
  const range24h = high24h - low24h;
  const wickRecoveryPct =
    range24h > 0 ? ((latest - low24h) / range24h) * 100 : 50;

  // Volume to market cap liquidity / capitulation ratio
  const volumeToMcapPct =
    raw.market_cap > 0 ? (raw.total_volume / raw.market_cap) * 100 : 0;

  const technicals: TechnicalMetrics = {
    rsi14Hourly: round(rsi14Hourly, 1),
    rsi14FourHour: round(rsi14FourHour, 1),
    rsiSlope3h: round(rsiSlope3h, 1),
    stochRsi14: round(stochRsi14, 1),
    cci20: round(cci20, 0),
    bollingerUpper,
    bollingerMiddle,
    bollingerLower,
    bollingerPercentB: round(bollingerPercentB, 2),
    bollingerBandwidthPct: round(bollingerBandwidthPct, 2),
    zScore72h: round(zScore72h, 2),
    ema20,
    ema50,
    ema20DeviationPct: round(ema20DeviationPct, 2),
    ema50DeviationPct: round(ema50DeviationPct, 2),
    macdLine,
    macdSignal,
    macdHistogram,
    macdTurningUp,
    volatilityHourlyPct: round(volatilityHourlyPct, 2),
    dropVelocityRatio: round(dropVelocityRatio, 2),
    drawdownFrom7dHighPct: round(drawdownFrom7dHighPct, 2),
    wickRecoveryPct: round(wickRecoveryPct, 1),
    volumeToMcapPct: round(volumeToMcapPct, 2),
    high7d,
    low7d,
  };

  const stable = isStablecoinAsset(
    raw.symbol,
    raw.name,
    currentPrice,
    priceChange7d
  );

  const isSharpDrop =
    !stable &&
    (priceChange24h <= -3.5 ||
      priceChange4h <= -2.5 ||
      drawdownFrom7dHighPct <= -10 ||
      zScore72h <= -1.6);

  const rebound = computeReboundScore({
    currentPrice,
    high24h,
    low24h,
    marketCap: raw.market_cap || 0,
    totalVolume: raw.total_volume || 0,
    marketCapRank: raw.market_cap_rank || 100,
    priceChange1h,
    priceChange4h,
    priceChange24h,
    priceChange7d,
    athChangePct: raw.ath_change_percentage ?? 0,
    technicals,
    minRsi24h,
    minPercentB24h,
    isStablecoin: stable,
    isSharpDrop,
  });

  return {
    id: raw.id,
    symbol: raw.symbol.toUpperCase(),
    name: raw.name,
    image: raw.image,
    marketCapRank: raw.market_cap_rank || 100,
    currentPrice,
    marketCap: raw.market_cap || 0,
    totalVolume: raw.total_volume || 0,
    high24h,
    low24h,
    priceChange1h: round(priceChange1h, 2),
    priceChange4h: round(priceChange4h, 2),
    priceChange24h: round(priceChange24h, 2),
    priceChange7d: round(priceChange7d, 2),
    ath: raw.ath ?? high7d,
    athChangePct: round(raw.ath_change_percentage ?? 0, 1),
    isStablecoin: stable,
    sparkline7d: sparkline,
    technicals,
    rebound,
    isSharpDrop,
    lastUpdated: raw.last_updated || new Date().toISOString(),
  };
}

function computeReboundScore(params: {
  currentPrice: number;
  high24h: number;
  low24h: number;
  marketCap: number;
  totalVolume: number;
  marketCapRank: number;
  priceChange1h: number;
  priceChange4h: number;
  priceChange24h: number;
  priceChange7d: number;
  athChangePct: number;
  technicals: TechnicalMetrics;
  minRsi24h: number;
  minPercentB24h: number;
  isStablecoin: boolean;
  isSharpDrop: boolean;
}): ReboundBreakdown {
  const {
    currentPrice,
    low24h,
    marketCap,
    totalVolume,
    marketCapRank,
    priceChange1h,
    priceChange4h,
    priceChange24h,
    priceChange7d,
    athChangePct,
    technicals,
    minRsi24h,
    minPercentB24h,
    isStablecoin,
    isSharpDrop,
  } = params;

  if (isStablecoin || currentPrice <= 0) {
    return {
      oversoldScore: 0,
      meanReversionScore: 0,
      liquidityScore: 0,
      inflectionScore: 0,
      totalScore: 0,
      tradingStyle: 'longterm',
      tradingStyleLabel: 'Stabili valiuta',
      daytradeScore: 0,
      longtermScore: 0,
      signalType: 'neutral',
      signalLabel: 'Stabili valiuta',
      targetConservative: currentPrice,
      targetPrimary: currentPrice,
      targetAggressive: currentPrice,
      expectedReboundMinPct: 0,
      expectedReboundMaxPct: 0,
      supportLevel: low24h,
      riskFlags: ['Pririšta prie fiat kurso'],
      riskFlagsEn: ['Pegged to fiat currency'],
      bullishTriggers: [],
      bullishTriggersEn: [],
    };
  }

  // 1. Oversold exhaustion (0-25): RSI 1h/4h + StochRSI + CCI + Bollinger %B
  let oversoldScore = 0;
  const effectiveRsi1h = technicals.rsi14Hourly * 0.55 + minRsi24h * 0.45;
  if (effectiveRsi1h < 50) {
    oversoldScore += clamp(((50 - effectiveRsi1h) / 26) * 9, 0, 9);
  }
  if (technicals.rsi14FourHour < 50) {
    oversoldScore += clamp(((50 - technicals.rsi14FourHour) / 25) * 6, 0, 6);
  }
  const effectivePercentB = technicals.bollingerPercentB * 0.6 + minPercentB24h * 0.4;
  if (effectivePercentB < 0.45) {
    oversoldScore += clamp(((0.45 - effectivePercentB) / 0.55) * 5, 0, 5);
  }
  if (technicals.stochRsi14 <= 25) {
    oversoldScore += clamp(((25 - technicals.stochRsi14) / 25) * 3, 0, 3);
  }
  if (technicals.cci20 <= -100) {
    oversoldScore += clamp(((Math.abs(technicals.cci20) - 100) / 120) * 2, 0, 2);
  }
  oversoldScore = round(clamp(oversoldScore, 0, 25), 1);

  // 2. Mean Reversion & Elastic Stretch (0-25): Z-Score + EMA20 stretch + 7d drawdown + Drop velocity
  let meanReversionScore = 0;
  if (technicals.zScore72h < -0.25) {
    meanReversionScore += clamp(((Math.abs(technicals.zScore72h) - 0.25) / 2.0) * 9, 0, 9);
  }
  if (technicals.ema20DeviationPct < -0.5) {
    meanReversionScore += clamp((Math.abs(technicals.ema20DeviationPct) / 6.5) * 6, 0, 6);
  }
  if (technicals.drawdownFrom7dHighPct < -4) {
    meanReversionScore += clamp(((Math.abs(technicals.drawdownFrom7dHighPct) - 4) / 14) * 6, 0, 6);
  }
  if (technicals.dropVelocityRatio > 0.6) {
    meanReversionScore += clamp(((technicals.dropVelocityRatio - 0.6) / 1.6) * 4, 0, 4);
  }
  meanReversionScore = round(clamp(meanReversionScore, 0, 25), 1);

  // 3. Liquidity, Capitulation & Support Absorption (0-25)
  let liquidityScore = 0;
  liquidityScore += clamp((technicals.volumeToMcapPct / 14) * 10, 1, 10);
  const rankResilience = marketCapRank <= 20 ? 7 : marketCapRank <= 50 ? 5.5 : 4;
  liquidityScore += rankResilience;
  if (technicals.wickRecoveryPct >= 10 && technicals.wickRecoveryPct <= 50) {
    liquidityScore += 8;
  } else if (technicals.wickRecoveryPct > 50 && technicals.wickRecoveryPct <= 70) {
    liquidityScore += 4.5;
  } else if (technicals.wickRecoveryPct >= 4) {
    liquidityScore += 3;
  } else {
    liquidityScore += 1;
  }
  liquidityScore = round(clamp(liquidityScore, 0, 25), 1);

  // 4. Momentum Inflection & Stabilization (0-25)
  let inflectionScore = 0;
  if (technicals.macdTurningUp) {
    inflectionScore += 9;
  } else if (technicals.macdHistogram > 0) {
    inflectionScore += 5;
  }
  if (priceChange1h >= 0.25) {
    inflectionScore += 9;
  } else if (priceChange1h >= -0.3) {
    inflectionScore += 6;
  } else if (priceChange1h >= -1.0) {
    inflectionScore += 2.5;
  }
  if (technicals.rsiSlope3h > 2) {
    inflectionScore += 7;
  } else if (technicals.rsiSlope3h > 0) {
    inflectionScore += 4;
  }
  inflectionScore = round(clamp(inflectionScore, 0, 25), 1);

  let totalScore =
    oversoldScore + meanReversionScore + liquidityScore + inflectionScore;
  if (priceChange24h > 2 && technicals.drawdownFrom7dHighPct > -5) {
    totalScore = totalScore * 0.45;
  } else if (priceChange24h > 0 && technicals.zScore72h > -0.5) {
    totalScore = totalScore * 0.65;
  }
  totalScore = Math.round(clamp(totalScore, 0, 100));

  // Classify Daytrading/Scalping vs Long-Term / Swing suitability
  const intradayTurnoverFit = clamp((technicals.volumeToMcapPct / 10) * 32, 0, 32);
  const absVolFit = totalVolume >= 100_000_000 ? 18 : totalVolume >= 25_000_000 ? 12 : 4;
  const volatilityFit = clamp((technicals.volatilityHourlyPct / 1.5) * 22, 0, 22);
  const shortShockFit =
    (Math.abs(priceChange4h) >= 1.8 || Math.abs(priceChange24h) >= 3.0 ? 14 : 6) +
    (technicals.stochRsi14 <= 25 || technicals.cci20 <= -100 ? 14 : 4);
  const daytradeScore = Math.round(
    clamp(intradayTurnoverFit + absVolFit + volatilityFit + shortShockFit, 0, 100)
  );

  const capResilienceFit =
    marketCap >= 5_000_000_000
      ? 32
      : marketCap >= 1_500_000_000
      ? 24
      : marketCap >= 500_000_000
      ? 16
      : 8;
  const macroDiscountFit =
    clamp((Math.abs(Math.min(0, priceChange7d)) / 15) * 26, 0, 26) +
    clamp((Math.abs(Math.min(0, technicals.drawdownFrom7dHighPct)) / 20) * 20, 0, 20);
  const structuralStretchFit =
    (technicals.ema50DeviationPct < -2 ? 12 : 4) +
    (technicals.rsi14FourHour < 42 ? 10 : 3);
  const longtermScore = Math.round(
    clamp(capResilienceFit + macroDiscountFit + structuralStretchFit, 0, 100)
  );

  const tradingStyle: TradingHorizonStyle =
    daytradeScore >= longtermScore ? 'daytrade' : 'longterm';
  const tradingStyleLabel =
    tradingStyle === 'daytrade' ? 'Daytrading / Scalping' : 'Long-Term / Kaupimas';

  // Triggers & risk flags
  const bullishTriggers: string[] = [];
  const bullishTriggersEn: string[] = [];
  const riskFlags: string[] = [];
  const riskFlagsEn: string[] = [];

  if (technicals.rsi14Hourly <= 30) {
    bullishTriggers.push(`Ekstremaliai perparduotas RSI-14 (${technicals.rsi14Hourly})`);
    bullishTriggersEn.push(`Extremely oversold RSI-14 (${technicals.rsi14Hourly})`);
  } else if (technicals.rsi14Hourly <= 38) {
    bullishTriggers.push(`Žemas RSI-14 (${technicals.rsi14Hourly}) ties perpardavimo zona`);
    bullishTriggersEn.push(`Low RSI-14 (${technicals.rsi14Hourly}) near oversold zone`);
  }
  if (technicals.stochRsi14 <= 20) {
    bullishTriggers.push(`StochRSI-14 (${technicals.stochRsi14}) rodo trumpalaikį išsekimą`);
    bullishTriggersEn.push(`StochRSI-14 (${technicals.stochRsi14}) signals short-term exhaustion`);
  }
  if (technicals.cci20 <= -120) {
    bullishTriggers.push(`CCI-20 (${technicals.cci20}) pasiekė kapituliacijos zoną`);
    bullishTriggersEn.push(`CCI-20 (${technicals.cci20}) reached capitulation territory`);
  }
  if (technicals.bollingerPercentB <= 0.05) {
    bullishTriggers.push(`Kaina pramušė apatinę Bollinger 2σ ribą (%B: ${technicals.bollingerPercentB})`);
    bullishTriggersEn.push(`Price pierced lower Bollinger 2σ band (%B: ${technicals.bollingerPercentB})`);
  }
  if (technicals.zScore72h <= -1.8) {
    bullishTriggers.push(`Statistinis nuokrypis Z-Score ${technicals.zScore72h}σ nuo 72 val. vidurkio`);
    bullishTriggersEn.push(`Statistical Z-Score deviation ${technicals.zScore72h}σ from 72h mean`);
  }
  if (technicals.macdTurningUp) {
    bullishTriggers.push('MACD histograma lėtėja — formuojasi impulso lūžis');
    bullishTriggersEn.push('MACD histogram slowing — bullish momentum inflection forming');
  }
  if (technicals.wickRecoveryPct >= 12 && technicals.wickRecoveryPct <= 48 && priceChange24h < -2) {
    bullishTriggers.push(`Pirkėjų sugėrimas nuo 24 val. dugno (+${technicals.wickRecoveryPct}% intervalo)`);
    bullishTriggersEn.push(`Buyer absorption off 24h low (+${technicals.wickRecoveryPct}% of range)`);
  }
  if (technicals.volumeToMcapPct >= 10 && priceChange24h < -3) {
    bullishTriggers.push(`Aukšta kapituliacinė apyvarta (${technicals.volumeToMcapPct}% rinkos vertės)`);
    bullishTriggersEn.push(`High capitulation turnover (${technicals.volumeToMcapPct}% of market cap)`);
  }
  if (priceChange1h >= 0.2 && priceChange24h < -3) {
    bullishTriggers.push(`Paskutinės 1 val. stabilizacija (+${priceChange1h}%)`);
    bullishTriggersEn.push(`Last 1h stabilization (+${priceChange1h}%)`);
  }

  if (priceChange1h <= -1.8) {
    riskFlags.push(`Kritimas vis dar greitėja paskutinę valandą (${priceChange1h}%)`);
    riskFlagsEn.push(`Drop still accelerating in the past hour (${priceChange1h}%)`);
  }
  if (technicals.wickRecoveryPct < 6 && priceChange24h <= -4) {
    riskFlags.push('Kaina spaudžiama prie pat 24 val. dugno — palaikymas nepatvirtintas');
    riskFlagsEn.push('Price pinned near 24h low — support unconfirmed');
  }
  if (technicals.volumeToMcapPct < 2.2) {
    riskFlags.push(`Žemas likvidumo santykis (${technicals.volumeToMcapPct}% Vol/MCap)`);
    riskFlagsEn.push(`Low liquidity ratio (${technicals.volumeToMcapPct}% Vol/MCap)`);
  }
  if (!technicals.macdTurningUp && priceChange24h <= -5) {
    riskFlags.push('Meškų MACD impulsas dar nepradėjo silpnėti');
    riskFlagsEn.push('Bearish MACD momentum has not started slowing yet');
  }
  if (athChangePct <= -88) {
    riskFlags.push(`Struktūrinis silpnumas (${athChangePct}% žemiau istorinio piko)`);
    riskFlagsEn.push(`Structural weakness (${athChangePct}% below all-time high)`);
  }

  let signalType: ReboundSignalType = 'neutral';
  let signalLabel = 'Neutrali būsena';

  const isFreefalling =
    priceChange1h <= -1.6 && technicals.wickRecoveryPct < 10 && !technicals.macdTurningUp;

  if (isSharpDrop && isFreefalling) {
    signalType = 'falling_knife';
    signalLabel = 'Krintantis peilis — rizika';
  } else if (totalScore >= 64 && (isSharpDrop || technicals.rsi14Hourly <= 36 || technicals.zScore72h <= -1.3)) {
    signalType = 'strong_rebound';
    signalLabel = 'Stiprus atšokimo signalas';
  } else if (totalScore >= 48 && (isSharpDrop || priceChange24h <= -2 || technicals.drawdownFrom7dHighPct <= -7)) {
    signalType = 'moderate_watch';
    signalLabel = 'Stebėjimo kandidatas';
  } else if (isSharpDrop) {
    signalType = 'falling_knife';
    signalLabel = 'Silpnas palaikymas';
  }

  const dropSpan = Math.max(0, technicals.high7d - low24h);
  const fib236 = low24h + dropSpan * 0.236;
  const fib382 = low24h + dropSpan * 0.382;
  const fib500 = low24h + dropSpan * 0.5;

  const targetConservative = Math.max(
    currentPrice * 1.025,
    Math.min(technicals.ema20, fib236) > currentPrice
      ? Math.min(technicals.ema20, fib236)
      : Math.max(technicals.ema20, currentPrice * 1.03)
  );
  const targetPrimary = Math.max(
    targetConservative * 1.02,
    Math.max(technicals.bollingerMiddle, fib382)
  );
  const targetAggressive = Math.max(targetPrimary * 1.03, fib500);

  const expectedReboundMinPct = round(
    clamp(((targetConservative - currentPrice) / currentPrice) * 100, 1.5, 25),
    1
  );
  const expectedReboundMaxPct = round(
    clamp(((targetPrimary - currentPrice) / currentPrice) * 100, expectedReboundMinPct + 1.5, 45),
    1
  );

  return {
    oversoldScore,
    meanReversionScore,
    liquidityScore,
    inflectionScore,
    totalScore,
    tradingStyle,
    tradingStyleLabel,
    daytradeScore,
    longtermScore,
    signalType,
    signalLabel,
    targetConservative,
    targetPrimary,
    targetAggressive,
    expectedReboundMinPct,
    expectedReboundMaxPct,
    supportLevel: low24h,
    riskFlags,
    riskFlagsEn,
    bullishTriggers,
    bullishTriggersEn,
  };
}

export function buildIndicatorCandles(
  rawCandles: {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    takerBuyVolume?: number;
  }[]
): OhlcPoint[] {
  const closes = rawCandles.map((c) => c.close);
  const ema20 = computeEmaSeries(closes, 20);
  const bb = computeBollingerSeries(closes, 20, 2);
  const rsi = computeWilderRsiSeries(closes, 14);
  const macd = computeMacdSeries(closes);

  return rawCandles.map((c, i) => {
    const dt = new Date(c.time);
    const label = `${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:00`;
    return {
      ...c,
      label,
      ema20: ema20[i] ?? c.close,
      bbUpper: bb.upper[i] ?? c.close,
      bbLower: bb.lower[i] ?? c.close,
      bbMiddle: bb.middle[i] ?? c.close,
      rsi14: round(rsi[i] ?? 50, 1),
      macdHist: macd.histogram[i] ?? 0,
    };
  });
}
