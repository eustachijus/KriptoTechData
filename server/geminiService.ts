import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  AiCoinForecast,
  AiMarketForecastResponse,
  AnalyzedCoin,
  GroundingSource,
  MarketOverview,
  OrderBookMicrostructure,
  TokenTelemetry,
} from '../src/types/crypto.ts';

interface CacheItem<T> {
  data: T;
  expiresAt: number;
}

export type ForecastLang = 'lt' | 'en';

const FORECAST_CACHE_TTL_MS = 5 * 60_000; // 5 min server cache saves API tokens on repeated clicks
const marketForecastCache = new Map<ForecastLang, CacheItem<AiMarketForecastResponse>>();
const coinForecastCache = new Map<string, CacheItem<AiCoinForecast>>();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY nenustatytas serverio aplinkoje. Patikrinkite Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGroundingSources(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: { uri?: string; title?: string };
      }>;
    };
  }>;
}): GroundingSource[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: title || new URL(uri).hostname,
      });
    }
  }
  return sources.slice(0, 8);
}

function extractJsonObject<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Modelis negrąžino validaus JSON atsakymo.');
  }

  const jsonStr = candidate.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonStr) as T;
}

function isQuotaOrRateError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand') ||
    msg.toLowerCase().includes('quota') ||
    msg.toLowerCase().includes('rate limit')
  );
}

function formatGeminiError(err: unknown, lang: ForecastLang = 'lt'): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.toLowerCase().includes('high demand')) {
    const e = new Error(
      lang === 'en'
        ? 'Gemini models are temporarily experiencing high demand (503). Please wait a few seconds and try again.'
        : 'Gemini modeliai šiuo metu patiria laikiną apkrovą (503). Palaukite kelias sekundes ir bandykite dar kartą.'
    );
    (e as Error & { status?: number }).status = 503;
    return e;
  }
  if (isQuotaOrRateError(err)) {
    const e = new Error(
      lang === 'en'
        ? 'Gemini API key quota exceeded (429 RESOURCE_EXHAUSTED). Note: Google AI Pro consumer plan does not cover app API calls — use an API key with active Google Cloud billing in Settings > Secrets.'
        : 'Viršyta Gemini API rakto kvota (429 RESOURCE_EXHAUSTED). Pastaba: Google AI Pro prenumerata skirta pokalbiams naršyklėje ir nepadengia programėlių API užklausų — norėdami didesnio API limito arba Google paieškos įrankio, skiltyje Settings > Secrets pasirinkite API raktą su aktyviu Google Cloud atsiskaitymu (billing).'
    );
    (e as Error & { status?: number }).status = 429;
    return e;
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    const e = new Error(
      lang === 'en'
        ? 'Invalid or inactive Gemini API key. Check your key in Settings > Secrets.'
        : 'Netinkamas arba neaktyvus Gemini API raktas. Patikrinkite raktą skiltyje Settings > Secrets.'
    );
    (e as Error & { status?: number }).status = 403;
    return e;
  }
  return err instanceof Error ? err : new Error(msg);
}

async function generateWithFallback(ai: GoogleGenAI, prompt: string, lang: ForecastLang = 'lt') {
  // 1. Primary: gemini-4-hydrogen + Google Search Grounding
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    return { response: res, usedSearch: true, modelName: 'gemini-4-hydrogen + Search' };
  } catch (err1) {
    if (!isQuotaOrRateError(err1)) throw formatGeminiError(err1, lang);
  }

  // 2. Fallback: gemini-4-hydrogen with strict JSON output (no search tool)
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    return { response: res, usedSearch: false, modelName: 'gemini-4-hydrogen (JSON)' };
  } catch (err2) {
    if (!isQuotaOrRateError(err2)) throw formatGeminiError(err2, lang);
  }

  // 3. Fallback: gemini-3.5-flash-lite with strict JSON output
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });
    return { response: res, usedSearch: false, modelName: 'gemini-3.5-flash-lite' };
  } catch (err3) {
    throw formatGeminiError(err3, lang);
  }
}

function buildCompactMarketTable(candidates: AnalyzedCoin[]): {
  compactCsv: string;
  compressionSavedPct: number;
} {
  const verboseJson = JSON.stringify(
    candidates.map((c) => ({
      coinId: c.id,
      symbol: c.symbol,
      name: c.name,
      rank: c.marketCapRank,
      priceUsd: c.currentPrice,
      marketCapUsd: Math.round(c.marketCap),
      volume24hUsd: Math.round(c.totalVolume),
      change1hPct: c.priceChange1h,
      change4hPct: c.priceChange4h,
      change24hPct: c.priceChange24h,
      change7dPct: c.priceChange7d,
      drawdown7dHighPct: c.technicals.drawdownFrom7dHighPct,
      rsi14_1h: c.technicals.rsi14Hourly,
      rsi14_4h: c.technicals.rsi14FourHour,
      stochRsi14: c.technicals.stochRsi14,
      cci20: c.technicals.cci20,
      bollingerPercentB: c.technicals.bollingerPercentB,
      zScore72h: c.technicals.zScore72h,
      ema20DevPct: c.technicals.ema20DeviationPct,
      macdTurningUp: c.technicals.macdTurningUp,
      wickRecoveryPct: c.technicals.wickRecoveryPct,
      volToMcapPct: c.technicals.volumeToMcapPct,
      tradingStyle: c.rebound.tradingStyle,
      quantReboundScore: c.rebound.totalScore,
      riskFlags: c.rebound.riskFlags,
    })),
    null,
    2
  );

  // Header-row pipe-delimited table reduces structural JSON token overhead by ~60%
  const header =
    'ID|SYM|NAME|RANK|PRICE|MCAP_M|VOL24_M|1H%|4H%|24H%|7D%|DD7D%|RSI1H|RSI4H|STOCH|CCI|BB_B|Z72|EMA20%|MACD_UP|WICK%|VOL_MCAP%|STYLE|SCORE|RISKS';
  const rows = candidates.map((c) =>
    [
      c.id,
      c.symbol,
      c.name.replace(/\|/g, ''),
      c.marketCapRank,
      c.currentPrice,
      Math.round(c.marketCap / 1e6),
      Math.round(c.totalVolume / 1e6),
      c.priceChange1h,
      c.priceChange4h,
      c.priceChange24h,
      c.priceChange7d,
      c.technicals.drawdownFrom7dHighPct,
      c.technicals.rsi14Hourly,
      c.technicals.rsi14FourHour,
      c.technicals.stochRsi14,
      c.technicals.cci20,
      c.technicals.bollingerPercentB,
      c.technicals.zScore72h,
      c.technicals.ema20DeviationPct,
      c.technicals.macdTurningUp ? 1 : 0,
      c.technicals.wickRecoveryPct,
      c.technicals.volumeToMcapPct,
      c.rebound.tradingStyle,
      c.rebound.totalScore,
      c.rebound.riskFlags.join(';') || '-',
    ].join('|')
  );

  const compactCsv = [header, ...rows].join('\n');
  const saved = Math.max(
    0,
    Math.round(((verboseJson.length - compactCsv.length) / Math.max(1, verboseJson.length)) * 100)
  );
  return { compactCsv, compressionSavedPct: saved };
}

function buildTokenTelemetry(
  response: {
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  },
  compressionSavedPct: number,
  modelName: string,
  cached = false
): TokenTelemetry {
  const promptTokens = response.usageMetadata?.promptTokenCount ?? 0;
  const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0;
  const totalTokens = response.usageMetadata?.totalTokenCount ?? promptTokens + outputTokens;
  return {
    promptTokens,
    outputTokens,
    totalTokens,
    compressionSavedPct,
    engineLabel: `trading-signals + ${modelName}`,
    cached,
  };
}

export async function generateMarketReboundForecast(
  overview: MarketOverview,
  candidates: AnalyzedCoin[],
  forceRefresh = false,
  lang: ForecastLang = 'lt'
): Promise<AiMarketForecastResponse> {
  const existingCache = marketForecastCache.get(lang);
  if (!forceRefresh && existingCache && Date.now() < existingCache.expiresAt) {
    const cached = existingCache.data;
    return {
      ...cached,
      tokenTelemetry: cached.tokenTelemetry
        ? { ...cached.tokenTelemetry, cached: true }
        : undefined,
    };
  }

  const ai = getGeminiClient();
  const topCandidates = candidates.slice(0, 12);
  const { compactCsv, compressionSavedPct } = buildCompactMarketTable(topCandidates);

  const dateStr = new Date().toISOString().slice(0, 10);
  const prompt =
    lang === 'en'
      ? `You are a quantitative crypto market strategist. Date: ${dateStr}.

Market overview: BTC $${overview.btcPrice.toLocaleString('en-US')} (${
          overview.btcChange24h >= 0 ? '+' : ''
        }${overview.btcChange24h}%), ETH $${overview.ethPrice.toLocaleString('en-US')} (${
          overview.ethChange24h >= 0 ? '+' : ''
        }${overview.ethChange24h}%), AvgRSI1h=${overview.avgRsi14}, SharpDrops=${
          overview.sharpDropsCount
        }, FearGreed=${overview.fearGreed ? overview.fearGreed.value : 'NA'}.

Candidate table (pipe-delimited, top picks pre-filtered by trading-signals; MCAP_M & VOL24_M in $M):
${compactCsv}

Task (in English, concise and precise):
1. If Google Search is available, verify recent catalysts/news (hacks, unlocks, delistings, macro). Otherwise rely strictly on the technical & liquidity data in the table.
2. Select 3–5 coins with the highest theoretical sharp rebound probability (specify Daytrading/Scalping vs Long-Term) and 1–3 "falling knives" to avoid.
3. Return ONLY valid JSON:
{
  "marketRegimeSummary": "2 sentences on Top 100 regime.",
  "macroContext": "1-2 sentences on macro / sentiment.",
  "topPicks": [
    {
      "symbol": "SYM",
      "name": "Name",
      "coinId": "id",
      "rank": 1,
      "verdict": "high_rebound_probability",
      "verdictLabel": "High rebound probability (Daytrading / Long-Term)",
      "reboundProbabilityPct": 72,
      "dropReason": "Drop cause.",
      "reboundCatalyst": "Technical and liquidity basis.",
      "estimatedMove": "+5% – +10% within 24–72h",
      "riskWarning": "Key risk."
    }
  ],
  "avoidList": [
    {
      "symbol": "SYM",
      "name": "Name",
      "coinId": "id",
      "rank": 1,
      "verdict": "falling_knife_avoid",
      "verdictLabel": "Falling knife — avoid",
      "reboundProbabilityPct": 24,
      "dropReason": "Why risky.",
      "reboundCatalyst": "What is missing for a bounce.",
      "estimatedMove": "Downside risk -5% – -15%",
      "riskWarning": "Specific risk."
    }
  ],
  "methodologyNote": "Theoretical quantitative analysis for educational purposes, not financial advice."
}`
      : `Tu esi kiekybinės kriptovaliutų rinkos analizės strategas. Data: ${dateStr}.

Rinkos suvestinė: BTC $${overview.btcPrice.toLocaleString('en-US')} (${
          overview.btcChange24h >= 0 ? '+' : ''
        }${overview.btcChange24h}%), ETH $${overview.ethPrice.toLocaleString('en-US')} (${
          overview.ethChange24h >= 0 ? '+' : ''
        }${overview.ethChange24h}%), AvgRSI1h=${overview.avgRsi14}, StaigūsKritimai=${
          overview.sharpDropsCount
        }, FearGreed=${overview.fearGreed ? overview.fearGreed.value : 'NA'}.

Kandidatų lentelė (pipe-delimited, tik Top atrinkti per trading-signals variklį; MCAP_M ir VOL24_M mln. USD):
${compactCsv}

Užduotis (lietuvių kalba, trumpai ir tiksliai):
1. Jei pasiekiama Google Search, patikrink šių monetų naujienas (hack, unlock, delisting ar makro priežastis). Kitu atveju remkis tik lentelės techniniais ir likvidumo duomenimis.
2. Atrink 3–5 monetas su didžiausia staigaus atšokimo tikimybe (nurodyk ar tinka Daytrading/Scalping, ar Long-Term) ir 1–3 „krintančius peilius“, kurių vengti.
3. Grąžink TIK validų JSON:
{
  "marketRegimeSummary": "2 sakiniai apie Top 100 būklę.",
  "macroContext": "1-2 sakiniai apie makro / nuotaikas.",
  "topPicks": [
    {
      "symbol": "SYM",
      "name": "Name",
      "coinId": "id",
      "rank": 1,
      "verdict": "high_rebound_probability",
      "verdictLabel": "Aukšta atšokimo tikimybė (Daytrading / Long-Term)",
      "reboundProbabilityPct": 72,
      "dropReason": "Kritimo priežastis.",
      "reboundCatalyst": "Techninis ir likvidumo pagrindas.",
      "estimatedMove": "+5% – +10% per 24–72 val.",
      "riskWarning": "Pagrindinė rizika."
    }
  ],
  "avoidList": [
    {
      "symbol": "SYM",
      "name": "Name",
      "coinId": "id",
      "rank": 1,
      "verdict": "falling_knife_avoid",
      "verdictLabel": "Krintantis peilis — vengti",
      "reboundProbabilityPct": 24,
      "dropReason": "Kodėl pavojinga.",
      "reboundCatalyst": "Ko trūksta atšokimui.",
      "estimatedMove": "Galimas kritimas -5% – -15%",
      "riskWarning": "Konkreti rizika."
    }
  ],
  "methodologyNote": "Tai teorinė techninė analizė, o ne finansinis patarimas."
}`;

  const { response, usedSearch, modelName } = await generateWithFallback(ai, prompt, lang);
  const text = response.text;
  if (!text) {
    throw new Error(
      lang === 'en'
        ? 'Gemini API returned an empty text response.'
        : 'Gemini API negrąžino teksto atsakymo.'
    );
  }

  const parsed = extractJsonObject<
    Omit<AiMarketForecastResponse, 'sources' | 'generatedAt' | 'tokenTelemetry'>
  >(text);
  const sources = usedSearch ? extractGroundingSources(response) : [];
  const tokenTelemetry = buildTokenTelemetry(
    response,
    compressionSavedPct,
    modelName,
    false
  );

  const fallbackNote =
    lang === 'en'
      ? '(Compact quantitative analysis without Google Search tool due to API key quota.)'
      : '(Kompaktiška kiekybinė analizė be Google Search įrankio dėl API rakto kvotos.)';

  const result: AiMarketForecastResponse = {
    ...parsed,
    macroContext: usedSearch ? parsed.macroContext : `${parsed.macroContext} ${fallbackNote}`,
    topPicks: Array.isArray(parsed.topPicks) ? parsed.topPicks : [],
    avoidList: Array.isArray(parsed.avoidList) ? parsed.avoidList : [],
    sources,
    tokenTelemetry,
    generatedAt: new Date().toISOString(),
  };

  marketForecastCache.set(lang, {
    data: result,
    expiresAt: Date.now() + FORECAST_CACHE_TTL_MS,
  });

  return result;
}

export async function generateSingleCoinForecast(
  coin: AnalyzedCoin,
  microstructure: OrderBookMicrostructure | null,
  overview: MarketOverview,
  forceRefresh = false,
  lang: ForecastLang = 'lt'
): Promise<AiCoinForecast> {
  const cacheKey = `${coin.id}:${lang}`;
  const cachedEntry = coinForecastCache.get(cacheKey);
  if (!forceRefresh && cachedEntry && Date.now() < cachedEntry.expiresAt) {
    return {
      ...cachedEntry.data,
      tokenTelemetry: cachedEntry.data.tokenTelemetry
        ? { ...cachedEntry.data.tokenTelemetry, cached: true }
        : undefined,
    };
  }

  const ai = getGeminiClient();

  const compactMetrics = [
    `COIN=${coin.name}(${coin.symbol})|#${coin.marketCapRank}|PRICE=$${coin.currentPrice}|MCAP=$${Math.round(
      coin.marketCap / 1e6
    )}M|VOL24=$${Math.round(coin.totalVolume / 1e6)}M`,
    `CHG:1h=${coin.priceChange1h}%,4h=${coin.priceChange4h}%,24h=${coin.priceChange24h}%,7d=${coin.priceChange7d}%,DD7d=${coin.technicals.drawdownFrom7dHighPct}%`,
    `TECH:RSI1h=${coin.technicals.rsi14Hourly},RSI4h=${coin.technicals.rsi14FourHour},StochRSI=${coin.technicals.stochRsi14},CCI=${coin.technicals.cci20},BB%B=${coin.technicals.bollingerPercentB},Z72=${coin.technicals.zScore72h},EMA20dev=${coin.technicals.ema20DeviationPct}%,MACD_UP=${coin.technicals.macdTurningUp},WickRec=${coin.technicals.wickRecoveryPct}%,VolMCap=${coin.technicals.volumeToMcapPct}%`,
    `STYLE=${coin.rebound.tradingStyleLabel}|SCORE=${coin.rebound.totalScore}/100|DT=${coin.rebound.daytradeScore}|LT=${coin.rebound.longtermScore}|BTC24=${overview.btcChange24h}%|FNG=${overview.fearGreed?.value ?? 'NA'}`,
    microstructure
      ? `BOOK(${microstructure.pair}):Imb=${microstructure.imbalancePct}%,TakerBuy=${microstructure.takerBuyRatio24hPct}%,VWAP=$${microstructure.vwap24h},ATR14=${microstructure.atr14Pct}%,Spread=${microstructure.spreadPct}%`
      : 'BOOK:NA',
  ].join('\n');

  const dateStr = new Date().toISOString().slice(0, 10);
  const prompt =
    lang === 'en'
      ? `You are a crypto technical, microstructure, and news forensics expert. Date: ${dateStr}.

Compact coin metrics:
${compactMetrics}

Task (in English):
1. If Google Search is available, check recent news this week about ${coin.name} (${coin.symbol}). Otherwise rely on technical and orderbook data.
2. Return ONLY valid JSON:
{
  "coinId": "${coin.id}",
  "symbol": "${coin.symbol}",
  "name": "${coin.name}",
  "verdict": "high_rebound_probability | speculative_bounce | falling_knife_avoid | neutral",
  "verdictLabel": "Short English verdict",
  "confidencePct": 72,
  "dropCauseSummary": "2 sentences on the drop cause.",
  "catalystCheck": "2 sentences on news / risk / liquidity check.",
  "reboundThesis": "2-3 sentences on the theoretical rebound setup and best horizon (Daytrading vs Long-Term).",
  "invalidationRisk": "1-2 sentences on invalidation risk.",
  "theoreticalUpsideRange": "+5.5% – +11.0%",
  "timeframe": "24–72h",
  "keyLevels": {
    "entryZone": "$X.XX – $X.XX",
    "target1": "$X.XX",
    "target2": "$X.XX",
    "stopLoss": "$X.XX"
  }
}`
      : `Tu esi kriptovaliutų techninės, mikrostruktūros ir naujienų analizės ekspertas. Data: ${dateStr}.

Kompaktiški monetos duomenys:
${compactMetrics}

Užduotis (lietuvių kalba):
1. Jei pasiekiama Google Search, patikrink šios savaitės naujienas apie ${coin.name} (${coin.symbol}). Kitu atveju remkis techniniais ir užsakymų knygos duomenimis.
2. Grąžink TIK validų JSON:
{
  "coinId": "${coin.id}",
  "symbol": "${coin.symbol}",
  "name": "${coin.name}",
  "verdict": "high_rebound_probability | speculative_bounce | falling_knife_avoid | neutral",
  "verdictLabel": "Trumpas lietuviškas įvertinimas",
  "confidencePct": 72,
  "dropCauseSummary": "2 sakiniai apie kritimo priežastį.",
  "catalystCheck": "2 sakiniai apie naujienų / rizikų / likvidumo patikrą.",
  "reboundThesis": "2-3 sakiniai apie teorinį atšokimą ir tinkamą horizontą (Daytrading vs Long-Term).",
  "invalidationRisk": "1-2 sakiniai apie riziką.",
  "theoreticalUpsideRange": "+5.5% – +11.0%",
  "timeframe": "24–72 val.",
  "keyLevels": {
    "entryZone": "$X.XX – $X.XX",
    "target1": "$X.XX",
    "target2": "$X.XX",
    "stopLoss": "$X.XX"
  }
}`;

  const { response, usedSearch, modelName } = await generateWithFallback(ai, prompt, lang);
  const text = response.text;
  if (!text) {
    throw new Error(
      lang === 'en'
        ? 'Gemini API returned an empty text response.'
        : 'Gemini API negrąžino teksto atsakymo.'
    );
  }

  const parsed = extractJsonObject<
    Omit<AiCoinForecast, 'sources' | 'generatedAt' | 'tokenTelemetry'>
  >(text);
  const sources = usedSearch ? extractGroundingSources(response) : [];
  const tokenTelemetry = buildTokenTelemetry(response, 58, modelName, false);

  const result: AiCoinForecast = {
    ...parsed,
    coinId: coin.id,
    symbol: coin.symbol,
    name: coin.name,
    sources,
    tokenTelemetry,
    generatedAt: new Date().toISOString(),
  };

  coinForecastCache.set(cacheKey, {
    data: result,
    expiresAt: Date.now() + FORECAST_CACHE_TTL_MS,
  });

  return result;
}
