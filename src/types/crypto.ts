export type ReboundSignalType =
  | 'strong_rebound'
  | 'moderate_watch'
  | 'falling_knife'
  | 'neutral';

export type TradingHorizonStyle = 'daytrade' | 'longterm';

export interface TechnicalMetrics {
  rsi14Hourly: number;
  rsi14FourHour: number;
  rsiSlope3h: number;
  stochRsi14: number;
  cci20: number;
  bollingerUpper: number;
  bollingerMiddle: number;
  bollingerLower: number;
  bollingerPercentB: number;
  bollingerBandwidthPct: number;
  zScore72h: number;
  ema20: number;
  ema50: number;
  ema20DeviationPct: number;
  ema50DeviationPct: number;
  macdLine: number;
  macdSignal: number;
  macdHistogram: number;
  macdTurningUp: boolean;
  volatilityHourlyPct: number;
  dropVelocityRatio: number;
  drawdownFrom7dHighPct: number;
  wickRecoveryPct: number;
  volumeToMcapPct: number;
  high7d: number;
  low7d: number;
}

export interface ReboundBreakdown {
  oversoldScore: number; // 0-25
  meanReversionScore: number; // 0-25
  liquidityScore: number; // 0-25
  inflectionScore: number; // 0-25
  totalScore: number; // 0-100
  tradingStyle: TradingHorizonStyle;
  tradingStyleLabel: string;
  daytradeScore: number; // 0-100
  longtermScore: number; // 0-100
  signalType: ReboundSignalType;
  signalLabel: string;
  targetConservative: number;
  targetPrimary: number;
  targetAggressive: number;
  expectedReboundMinPct: number;
  expectedReboundMaxPct: number;
  supportLevel: number;
  riskFlags: string[];
  riskFlagsEn?: string[];
  bullishTriggers: string[];
  bullishTriggersEn?: string[];
}

export interface AnalyzedCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  marketCapRank: number;
  currentPrice: number;
  marketCap: number;
  totalVolume: number;
  high24h: number;
  low24h: number;
  priceChange1h: number;
  priceChange4h: number;
  priceChange24h: number;
  priceChange7d: number;
  ath: number;
  athChangePct: number;
  isStablecoin: boolean;
  sparkline7d: number[];
  technicals: TechnicalMetrics;
  rebound: ReboundBreakdown;
  isSharpDrop: boolean;
  lastUpdated: string;
}

export interface FearGreedData {
  value: number;
  classification: string;
  classificationLt: string;
  timestamp: string;
  history7d: { value: number; date: string }[];
}

export interface MarketOverview {
  totalTracked: number;
  nonStableCount: number;
  sharpDropsCount: number;
  strongSignalsCount: number;
  avgRsi14: number;
  redCoinsCount: number;
  greenCoinsCount: number;
  btcPrice: number;
  btcChange24h: number;
  ethPrice: number;
  ethChange24h: number;
  fearGreed: FearGreedData | null;
  dataSource: string;
  fetchedAt: string;
}

export type MemeTradeAction = 'BUY' | 'SELL' | 'HOLD';

export interface MemeReversalPick {
  coin: AnalyzedCoin;
  reversals30d: number;
  avgDailySwingPct: number;
  intradayFitScore: number; // 0-100
  intradayBias: string;
  recommendation: MemeTradeAction;
  recommendationReason: string;
  recommendationReasonEn?: string;
  recommendationConfidencePct: number;
  liveRsi15m?: number;
  buyZoneLow: number;
  sellZoneHigh: number;
  sparkline30d: number[];
  dataSource30d: string;
  updatedAt: string;
}

export interface MarketScanResponse {
  overview: MarketOverview;
  coins: AnalyzedCoin[];
  topDrops: AnalyzedCoin[];
  topReboundCandidates: AnalyzedCoin[];
  memeReversals: MemeReversalPick[];
}

export interface OhlcPoint {
  time: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  takerBuyVolume?: number;
  ema20: number;
  bbUpper: number;
  bbLower: number;
  bbMiddle: number;
  rsi14: number;
  macdHist: number;
}

export interface OrderBookMicrostructure {
  exchange: string;
  pair: string;
  bidVolume2PctUsd: number;
  askVolume2PctUsd: number;
  imbalancePct: number; // positive = more bids (buy support), negative = more asks (sell pressure)
  spreadPct: number;
  takerBuyRatio24hPct: number;
  vwap24h: number;
  atr14Pct: number;
}

export interface DeepCoinResponse {
  coin: AnalyzedCoin;
  candles: OhlcPoint[];
  microstructure: OrderBookMicrostructure | null;
  candleSource: string;
  candleSourceEn?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TokenTelemetry {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  compressionSavedPct: number;
  engineLabel: string;
  cached?: boolean;
}

export interface AiCoinForecast {
  coinId: string;
  symbol: string;
  name: string;
  verdict: 'high_rebound_probability' | 'speculative_bounce' | 'falling_knife_avoid' | 'neutral';
  verdictLabel: string;
  confidencePct: number;
  dropCauseSummary: string;
  catalystCheck: string;
  reboundThesis: string;
  invalidationRisk: string;
  theoreticalUpsideRange: string;
  timeframe: string;
  keyLevels: {
    entryZone: string;
    target1: string;
    target2: string;
    stopLoss: string;
  };
  sources: GroundingSource[];
  tokenTelemetry?: TokenTelemetry;
  generatedAt: string;
}

export interface AiBatchCandidate {
  symbol: string;
  name: string;
  coinId: string;
  rank: number;
  verdict: 'high_rebound_probability' | 'speculative_bounce' | 'falling_knife_avoid';
  verdictLabel: string;
  reboundProbabilityPct: number;
  dropReason: string;
  reboundCatalyst: string;
  estimatedMove: string;
  riskWarning: string;
}

export interface AiMarketForecastResponse {
  marketRegimeSummary: string;
  macroContext: string;
  topPicks: AiBatchCandidate[];
  avoidList: AiBatchCandidate[];
  methodologyNote: string;
  sources: GroundingSource[];
  tokenTelemetry?: TokenTelemetry;
  generatedAt: string;
}
