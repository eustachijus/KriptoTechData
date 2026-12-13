export type Lang = 'lt' | 'en';

export interface Translations {
  appName: string;
  breadcrumbSection: string;
  refreshMarket: string;
  refreshing: string;
  retry: string;
  darkTheme: string;
  lightTheme: string;
  openMenu: string;
  closeMenu: string;
  sentiment: string;
  nav: {
    scanner: string;
    forecast: string;
    top100: string;
    watchlist: string;
  };
  kpis: {
    sharpDropsTitle: string;
    falling: string;
    rising: string;
    strongSignalsTitle: string;
    strongSignalsSub: string;
    avgRsiTitle: string;
    avgRsiOversold: string;
    avgRsiOverbought: string;
    avgRsiNeutral: string;
    fearGreedTitle: string;
    dataUnavailable: string;
  };
  memes: {
    ariaLabel: string;
    title: string;
    subtitle: string;
    nextUpdateIn: (sec: number) => string;
    refreshBtn: string;
    reversals30dLabel: string;
    timesUnit: string;
    dailySwing: string;
    liquidity: string;
    intradayFit: string;
    corridor1d: string;
    actions: {
      BUY: { label: string; bias: string };
      SELL: { label: string; bias: string };
      HOLD: { label: string; bias: string };
    };
    sourceBinance: string;
    source7d: string;
  };
  matrix: {
    title: string;
    subtitle: string;
    legendHigh: string;
    legendMedHigh: string;
    legendWatch: string;
    legendRisk: string;
    sortLabel: string;
    sortKeys: {
      probability: string;
      upside: string;
      liquidity: string;
      marketCap: string;
      drop: string;
    };
    capTiers: {
      all: string;
      top25: string;
      mid75: string;
    };
    panel1Title: string;
    panel1Sub: string;
    panel2Title: string;
    panel2Sub: string;
    panel3Title: string;
    panel3Sub: string;
    units: string;
    emptySegment: string;
    xAxisName: string;
    xAxisLabel: string;
    yAxisName: string;
    zAxisName: string;
    tooltip: {
      reboundProb: string;
      theorPotential: string;
      liquidity24h: string;
      marketCap: string;
      drawdown24h7d: string;
      rsiStoch: string;
    };
    cols: {
      coin: string;
      capLiq: string;
      h24: string;
      probPot: string;
      prob: string;
    };
  };
  scannerSection: {
    leadersTitle: string;
    leadersSub: string;
    openAiForecast: string;
    dropsTitle: string;
    dropsSub: string;
    sourcePrefix: string;
  };
  top100Section: {
    title: string;
    subtitle: string;
    updatedAt: string;
  };
  watchlistSection: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDescription: string;
    resetLabel: string;
  };
  table: {
    filters: {
      all: string;
      sharp_drops: string;
      strong_rebound: string;
      falling_knife: string;
    };
    hideStable: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDescription: string;
    resetLabel: string;
    watchAriaHeader: string;
    addWatch: (name: string) => string;
    removeWatch: (name: string) => string;
    cols: {
      coin: string;
      price: string;
      h1: string;
      h24: string;
      d7: string;
      rsi14: string;
      zScore: string;
      bbPctB: string;
      volMcap: string;
      spark7d: string;
      reboundScore: string;
      signal: string;
    };
  };
  forecast: {
    title: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    generating: string;
    refreshBtn: string;
    generateBtn: string;
    errorFallback: string;
    emptyTitle: string;
    emptySub: string;
    regimeTitle: string;
    macroTitle: string;
    topPicksTitle: string;
    probability: string;
    potential: string;
    deepAnalysis: string;
    dropReason: string;
    catalyst: string;
    mainRisk: string;
    avoidTitle: string;
    chartArrow: string;
    usagePrefix: string;
    tokUnit: string;
    compression: string;
    fromCache: string;
    sourcesLabel: string;
    generatedAt: string;
    quantLeadersTitle: string;
    quantLeadersSub: string;
    targetZonePrefix: string;
  };
  modal: {
    ariaSuffix: string;
    probability: string;
    watched: string;
    watch: string;
    closeAria: string;
    currentPrice: string;
    h24Suffix: string;
    drawdown7d: string;
    peak7d: string;
    reboundRange: string;
    targetPrefix: string;
    volume24h: string;
    ofMcap: string;
    chartTitle: string;
    loadingCandles: string;
    chartTabs: {
      price_bb: string;
      rsi: string;
      macd: string;
    };
    loadingDeep: string;
    loadError: string;
    bbUpper: string;
    bbLower: string;
    priceLine: string;
    rsiLine: string;
    macdHist: string;
    microTitle: string;
    imbalanceLabel: string;
    buyWalls: string;
    sellPressure: string;
    balancedBook: string;
    depthLabel: string;
    bidAskLiq: string;
    takerBuyLabel: string;
    takerBuySub: string;
    vwapAtrLabel: string;
    hourlyVol: string;
    quantStructureTitle: string;
    pillars: {
      oversold: string;
      meanRev: string;
      liquidity: string;
      inflection: string;
    };
    yes: string;
    no: string;
    macdSlowing: string;
    absorptionPrefix: string;
    emaDevPrefix: string;
    triggersTitle: string;
    noTriggers: string;
    risksTitle: string;
    noRisks: string;
    supportLevel: string;
    target1: string;
    target2: string;
    target3: string;
    aiTitle: string;
    aiSub: string;
    aiRunning: string;
    aiRefresh: string;
    aiRun: string;
    aiErrorFallback: string;
    projectedPotential: string;
    horizon: string;
    confidence: string;
    dropCause: string;
    newsRiskCheck: string;
    reboundScenario: string;
    invalidationRisk: string;
    entryZone: string;
    stopLoss: string;
    verifiedSources: string;
  };
  signals: {
    strong_rebound: string;
    moderate_watch: string;
    falling_knife: string;
    neutral: string;
    stablecoin: string;
  };
  styles: {
    daytrade: string;
    longterm: string;
    stablecoin: string;
  };
  footerDisclaimer: string;
  connectError: string;
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  lt: {
    appName: 'KriptoSrautas',
    breadcrumbSection: 'Top 100 Analizė',
    refreshMarket: 'Atnaujinti rinką',
    refreshing: 'Atnaujinama...',
    retry: 'Bandyti dar kartą',
    darkTheme: 'Tamsi tema',
    lightTheme: 'Šviesi tema',
    openMenu: 'Atidaryti navigaciją',
    closeMenu: 'Uždaryti meniu',
    sentiment: 'Nuotaika',
    nav: {
      scanner: 'Staigių kritimų skeneris',
      forecast: 'Atšokimo prognozė',
      top100: 'Top 100 rinka',
      watchlist: 'Stebėjimo sąrašas',
    },
    kpis: {
      sharpDropsTitle: 'Staigūs kritimai (Top 100)',
      falling: 'Krenta',
      rising: 'Kyla',
      strongSignalsTitle: 'Stiprūs atšokimo signalai',
      strongSignalsSub: 'Balas ≥ 64 ir patvirtintas lėtėjimas',
      avgRsiTitle: 'Vidutinis Top 100 RSI-14 (1h)',
      avgRsiOversold: 'Rinka stipriai perparduota',
      avgRsiOverbought: 'Rinka perkaitusi',
      avgRsiNeutral: 'Neutrali techninė zona',
      fearGreedTitle: 'Baimės ir godumo indeksas',
      dataUnavailable: 'Duomenys laikinai nepasiekiami',
    },
    memes: {
      ariaLabel: 'Dažniausiai per 30 dienų apsisukantys memecoinai',
      title: 'Top 3 memecoinai vienadieniams pirkimams ir pardavimams (30 d. apsisukimai)',
      subtitle:
        'Atrinkti pagal 30 d. ≥3% apsisukimus ir dienos svyravimą. BUY / SELL / HOLD signalas atnaujinamas kas 1 min. pagal gyvą 15 min. kainą.',
      nextUpdateIn: (sec) => `Atnaujinimas už ${sec}s`,
      refreshBtn: 'Atnaujinti',
      reversals30dLabel: '30 d. apsisukimai (≥3%)',
      timesUnit: 'kartai',
      dailySwing: 'Paros svyrav.',
      liquidity: 'Likvidumas',
      intradayFit: '1 d. tinkam.',
      corridor1d: '1 d. kanalas:',
      actions: {
        BUY: { label: 'Pirkti', bias: 'Pirkimo / atšokimo zona' },
        SELL: { label: 'Parduoti', bias: 'Pardavimo / fiksavimo zona' },
        HOLD: { label: 'Laikyti', bias: 'Aktyvus dienos kanalas' },
      },
      sourceBinance: 'Binance 30d (4 val. žvakės)',
      source7d: '7 d. valandiniai duomenys',
    },
    matrix: {
      title: 'Kritimo gylio ir atšokimo potencialo matricos',
      subtitle:
        'Rutuliuko dydis atitinka 24 val. likvidumą ($), o spalva — atšokimo tikimybę (%). Spustelėkite bet kurią monetą giluminei analizei.',
      legendHigh: '64–100% Aukšta',
      legendMedHigh: '50–63% Vidutinė',
      legendWatch: '36–49% Stebėjimas',
      legendRisk: '<36% Rizika',
      sortLabel: 'Rūšiuoti:',
      sortKeys: {
        probability: 'Atšokimo tikimybė',
        upside: 'Potencialas %',
        liquidity: 'Likvidumas',
        marketCap: 'Kapitalizacija',
        drop: 'Kritimo gylis',
      },
      capTiers: {
        all: 'Visi Top 100',
        top25: 'Top 25 Didieji',
        mid75: '26–100 Vidutiniai',
      },
      panel1Title: '1. Daytrading ir Scalping',
      panel1Sub: 'Didelė apyvarta, trumpalaikis kintamumas, StochRSI / CCI ekstremumai',
      panel2Title: '2. Long-Term ir Kaupimas',
      panel2Sub: 'Didesnė kapitalizacija, gilesnis 7 d. nuosmukis ir Z-Score nuokrypis',
      panel3Title: '3. Didelė rizika / Didelis potencialas (Losers)',
      panel3Sub: 'Labiausiai smukę tokenai su padidinta rizika ir didžiausiu teoriniu atšokimu',
      units: 'vnt.',
      emptySegment: 'Šiame segmente pagal pasirinktus filtrus monetų nėra.',
      xAxisName: '24h pokytis',
      xAxisLabel: '24 val. pokytis (%)',
      yAxisName: 'Atšokimo tikimybė',
      zAxisName: 'Likvidumas',
      tooltip: {
        reboundProb: 'Atšokimo tikimybė',
        theorPotential: 'Teor. potencialas',
        liquidity24h: 'Likvidumas (24h)',
        marketCap: 'Kapitalizacija',
        drawdown24h7d: '24h / 7d nuosmukis',
        rsiStoch: 'RSI / StochRSI',
      },
      cols: {
        coin: 'Moneta',
        capLiq: 'Kapit./Likv.',
        h24: '24h',
        probPot: 'Tikim./Pot.',
        prob: 'Tikimybė',
      },
    },
    scannerSection: {
      leadersTitle: 'Greita atšokimo lyderių suvestinė',
      leadersSub:
        'Aukščiausią kiekybinį atšokimo balą turinčios smukusios kriptovaliutos pagal trading-signals modelį.',
      openAiForecast: 'Atidaryti DI ir naujienų prognozę',
      dropsTitle: 'Didžiausi staigūs kritimai ir techninė būklė',
      dropsSub:
        'Surikiuota pagal didžiausią 24 val. nuosmukį. Spustelėkite bet kurią kriptovaliutą, kad pamatytumėte Bollinger kanalus, užsakymų knygą ir DI naujienų analizę.',
      sourcePrefix: 'Šaltinis:',
    },
    top100Section: {
      title: 'Visos Top 100 kriptovaliutos pagal rinkos kapitalizaciją',
      subtitle:
        'Kiekvienai monetai realiuoju laiku apskaičiuotas valandinis RSI-14, 72 val. Z-Score, Bollinger %B, likvidumo santykis ir atšokimo balas.',
      updatedAt: 'Atnaujinta',
    },
    watchlistSection: {
      title: 'Jūsų stebėjimo sąrašas',
      subtitle:
        'Pažymėkite žvaigždute bet kurią kriptovaliutą lentelėje, kad galėtumėte greitai sekti jos kritimo ir atšokimo rodiklius.',
      emptyTitle: 'Stebėjimo sąrašas tuščias',
      emptyDescription:
        'Spustelėkite žvaigždutės piktogramą prie bet kurios kriptovaliutos skeneryje arba Top 100 sąraše.',
      resetLabel: 'Grįžti į kritimų skenerį',
    },
    table: {
      filters: {
        all: 'Visos',
        sharp_drops: 'Staigūs kritimai',
        strong_rebound: 'Stiprūs atšokimai',
        falling_knife: 'Krintantys peiliai',
      },
      hideStable: 'Slėpti stabilias valiutas',
      searchPlaceholder: 'Ieškoti (pvz. SOL, AVAX)...',
      emptyTitle: 'Nerasta atitinkančių kriptovaliutų',
      emptyDescription: 'Pakeiskite paieškos užklausą arba filtro kriterijus.',
      resetLabel: 'Rodyti visas',
      watchAriaHeader: 'Stebėti',
      addWatch: (name) => `Pridėti ${name} į stebėjimo sąrašą`,
      removeWatch: (name) => `Pašalinti ${name} iš stebėjimo sąrašo`,
      cols: {
        coin: 'Kriptovaliuta',
        price: 'Kaina',
        h1: '1 val.',
        h24: '24 val.',
        d7: '7 d.',
        rsi14: 'RSI-14',
        zScore: 'Z-Score',
        bbPctB: 'BB %B',
        volMcap: 'Vol/MCap',
        spark7d: '7 d. kreivė',
        reboundScore: 'Atšokimo balas',
        signal: 'Signalas',
      },
    },
    forecast: {
      title: 'DI ir kiekybinio variklio atšokimo prognozė',
      subtitlePrefix: 'Sujungia',
      subtitleSuffix:
        'variklį (RSI-14, StochRSI, CCI-20, Bollinger %B, 72 val. Z-Score, MACD) su kompaktiška DI užklausų architektūra (~60% mažiau tokenų ir 5 min. talpykla).',
      generating: 'Skaičiuojama prognozė...',
      refreshBtn: 'Atnaujinti DI prognozę',
      generateBtn: 'Generuoti DI prognozę',
      errorFallback: 'Nepavyko sugeneruoti DI prognozės.',
      emptyTitle:
        'Spustelėkite „Generuoti DI prognozę“, kad gautumėte optimizuotą teorinio atšokimo ir rizikų reitingą.',
      emptySub:
        'Pirmiausia 100 monetų įvertinamos lokaliai per trading-signals, o DI siunčiami tik 12 stipriausių kandidatų kompaktišku lentelės formatu.',
      regimeTitle: 'Dabartinės rinkos fazės vertinimas',
      macroTitle: 'Makroekonominis ir naujienų fonas',
      topPicksTitle: 'Didžiausios teorinio staigaus atšokimo tikimybės kandidatai',
      probability: 'Tikimybė:',
      potential: 'Potencialas:',
      deepAnalysis: 'Giluminė analizė',
      dropReason: 'Kritimo priežastis',
      catalyst: 'Atšokimo katalizatorius',
      mainRisk: 'Pagrindinė rizika',
      avoidTitle: 'Padidintos rizikos zonos („krintantys peiliai“) — rekomenduojama atsarga',
      chartArrow: 'Grafikas →',
      usagePrefix: 'Sąnaudos:',
      tokUnit: 'tok.',
      compression: 'suspaudimas',
      fromCache: ', iš talpyklos',
      sourcesLabel: 'Šaltiniai:',
      generatedAt: 'Sugeneruota',
      quantLeadersTitle: 'Kiekybinio atšokimo modelio lyderiai (gyvi duomenys)',
      quantLeadersSub:
        'Automatiškai surikiuota pagal trading-signals 4 faktorių formulę: RSI-14 / StochRSI / CCI perpardavimas, 72 val. Z-Score, kapituliacinis likvidumas ir MACD lūžis.',
      targetZonePrefix: 'Tikslinė grįžimo zona:',
    },
    modal: {
      ariaSuffix: 'giluminė analizė',
      probability: 'Tikimybė:',
      watched: 'Stebima',
      watch: 'Stebėti',
      closeAria: 'Uždaryti langą',
      currentPrice: 'Dabartinė kaina',
      h24Suffix: '(24 val.)',
      drawdown7d: 'Nuokrypis nuo 7 d. piko',
      peak7d: '7 d. pikas:',
      reboundRange: 'Teorinis atšokimo diapazonas',
      targetPrefix: 'Tikslas:',
      volume24h: '24 val. apyvarta / vertė',
      ofMcap: 'rinkos vertės',
      chartTitle: '7 dienų valandinė techninė analizė',
      loadingCandles: 'Kraunami biržos žvakių duomenys...',
      chartTabs: {
        price_bb: 'Kaina + Bollinger',
        rsi: 'RSI-14',
        macd: 'MACD impulsas',
      },
      loadingDeep: 'Skaičiuojamos žvakės ir užsakymų knygos gylis...',
      loadError: 'Nepavyko užkrauti duomenų.',
      bbUpper: 'Bollinger viršus',
      bbLower: 'Bollinger apačia (2σ)',
      priceLine: 'Kaina',
      rsiLine: 'RSI-14 (1h)',
      macdHist: 'MACD histograma',
      microTitle: 'Gyva užsakymų knygos mikrostruktūra',
      imbalanceLabel: 'Bid/Ask disbalansas (±2%)',
      buyWalls: 'Vyrauja pirkėjų sienos',
      sellPressure: 'Vyrauja pardavėjų spaudimas',
      balancedBook: 'Subalansuota knyga',
      depthLabel: 'Pirkimo / pardavimo gylis (±2%)',
      bidAskLiq: 'Bid vs Ask likvidumas',
      takerBuyLabel: 'Agresyvių pirkėjų dalis (24h)',
      takerBuySub: 'Taker Buy Volume santykis',
      vwapAtrLabel: '24 val. VWAP ir ATR-14',
      hourlyVol: 'Valandinis kintamumas:',
      quantStructureTitle: 'Kiekybinio atšokimo modelio struktūra',
      pillars: {
        oversold: 'Perpardavimas (RSI + StochRSI + CCI + BB)',
        meanRev: 'Grįžimas prie vidurkio (Z-Score + EMA)',
        liquidity: 'Likvidumas ir pirkėjų sugėrimas',
        inflection: 'Impulso lūžis ir stabilizacija',
      },
      yes: 'Taip',
      no: 'Ne',
      macdSlowing: 'MACD lėtėja:',
      absorptionPrefix: 'Sugėrimas nuo dugno:',
      emaDevPrefix: 'EMA-20 nuokrypis:',
      triggersTitle: 'Techniniai atšokimo signalai',
      noTriggers: 'Šiuo metu stiprių perpardavimo signalų nefiksuota.',
      risksTitle: 'Rizikos įspėjimai',
      noRisks: 'Kritinių techninės rizikos perspėjimų nenustatyta.',
      supportLevel: 'Palaikymo riba (24h dugnas)',
      target1: '1 tikslas (EMA-20 / 23.6%)',
      target2: '2 tikslas (Fib 38.2%)',
      target3: '3 tikslas (Fib 50.0%)',
      aiTitle: 'DI ir realaus laiko naujienų patikra',
      aiSub:
        'Patikrina naujausias rinkos naujienas (įsilaužimus, tokenų atrakinimus, biržų pranešimus) ir įvertina tikrąją atšokimo tikimybę.',
      aiRunning: 'Analizuojamos naujienos...',
      aiRefresh: 'Atnaujinti DI analizę',
      aiRun: 'Paleisti DI ir naujienų analizę',
      aiErrorFallback: 'Nepavyko atlikti DI analizės.',
      projectedPotential: 'Prognozuojamas potencialas:',
      horizon: 'Laiko horizontas:',
      confidence: 'Pasitikėjimas:',
      dropCause: 'Nustatyta kritimo priežastis',
      newsRiskCheck: 'Naujienų ir rizikos patikra',
      reboundScenario: 'Teorinis atšokimo scenarijus',
      invalidationRisk: 'Scenarijaus paneigimo rizika',
      entryZone: 'Stebima zona',
      stopLoss: 'Stop-Loss riba',
      verifiedSources: 'Patikrinti naujienų šaltiniai',
    },
    signals: {
      strong_rebound: 'Stiprus atšokimo signalas',
      moderate_watch: 'Stebėjimo kandidatas',
      falling_knife: 'Krintantis peilis — rizika',
      neutral: 'Neutrali būsena',
      stablecoin: 'Stabili valiuta',
    },
    styles: {
      daytrade: 'Daytrading / Scalping',
      longterm: 'Long-Term / Kaupimas',
      stablecoin: 'Stabili valiuta',
    },
    footerDisclaimer:
      'KriptoSrautas pateikia teorinę kiekybinę ir naujienų analizę edukaciniais tikslais. Tai nėra finansinis ar investicinis patarimas.',
    connectError: 'Nepavyko prisijungti prie rinkos duomenų serverio.',
  },
  en: {
    appName: 'KriptoSrautas',
    breadcrumbSection: 'Top 100 Analysis',
    refreshMarket: 'Refresh market',
    refreshing: 'Refreshing...',
    retry: 'Try again',
    darkTheme: 'Dark theme',
    lightTheme: 'Light theme',
    openMenu: 'Open navigation',
    closeMenu: 'Close menu',
    sentiment: 'Sentiment',
    nav: {
      scanner: 'Sharp Drops Scanner',
      forecast: 'Rebound Forecast',
      top100: 'Top 100 Market',
      watchlist: 'Watchlist',
    },
    kpis: {
      sharpDropsTitle: 'Sharp Drops (Top 100)',
      falling: 'Falling',
      rising: 'Rising',
      strongSignalsTitle: 'Strong Rebound Signals',
      strongSignalsSub: 'Score ≥ 64 & momentum slowing',
      avgRsiTitle: 'Avg Top 100 RSI-14 (1h)',
      avgRsiOversold: 'Market heavily oversold',
      avgRsiOverbought: 'Market overheated',
      avgRsiNeutral: 'Neutral technical zone',
      fearGreedTitle: 'Fear & Greed Index',
      dataUnavailable: 'Data temporarily unavailable',
    },
    memes: {
      ariaLabel: 'Top 3 high-reversal memecoins over the past 30 days',
      title: 'Top 3 Memecoins for Intraday Buying & Selling (30d Reversals)',
      subtitle:
        'Selected by 30d ≥3% swing reversals and daily range. BUY / SELL / HOLD signal refreshes every 1 min using live 15m price action.',
      nextUpdateIn: (sec) => `Next update in ${sec}s`,
      refreshBtn: 'Refresh',
      reversals30dLabel: '30d reversals (≥3%)',
      timesUnit: 'times',
      dailySwing: 'Daily range',
      liquidity: 'Liquidity',
      intradayFit: '1d fit score',
      corridor1d: '1d corridor:',
      actions: {
        BUY: { label: 'Buy', bias: 'Buy / rebound zone' },
        SELL: { label: 'Sell', bias: 'Sell / take-profit zone' },
        HOLD: { label: 'Hold', bias: 'Active intraday channel' },
      },
      sourceBinance: 'Binance 30d (4h candles)',
      source7d: '7d hourly data',
    },
    matrix: {
      title: 'Drop Depth & Rebound Potential Matrices',
      subtitle:
        'Bubble size represents 24h liquidity ($), and color encodes rebound probability (%). Click any coin for deep analysis.',
      legendHigh: '64–100% High',
      legendMedHigh: '50–63% Moderate',
      legendWatch: '36–49% Watch',
      legendRisk: '<36% Risk',
      sortLabel: 'Sort by:',
      sortKeys: {
        probability: 'Rebound probability',
        upside: 'Upside %',
        liquidity: 'Liquidity',
        marketCap: 'Market Cap',
        drop: 'Drop depth',
      },
      capTiers: {
        all: 'All Top 100',
        top25: 'Top 25 Large Cap',
        mid75: '26–100 Mid Cap',
      },
      panel1Title: '1. Daytrading & Scalping',
      panel1Sub: 'High turnover, short-term volatility, StochRSI / CCI extremes',
      panel2Title: '2. Long-Term & Accumulation',
      panel2Sub: 'Larger market cap, deeper 7d drawdown & Z-Score deviation',
      panel3Title: '3. High Risk / High Potential (Losers)',
      panel3Sub: 'Steepest losers with elevated risk and highest theoretical rebound upside',
      units: 'coins',
      emptySegment: 'No coins match the active filters in this segment.',
      xAxisName: '24h change',
      xAxisLabel: '24h Change (%)',
      yAxisName: 'Rebound probability',
      zAxisName: 'Liquidity',
      tooltip: {
        reboundProb: 'Rebound probability',
        theorPotential: 'Theor. upside',
        liquidity24h: 'Liquidity (24h)',
        marketCap: 'Market Cap',
        drawdown24h7d: '24h / 7d drop',
        rsiStoch: 'RSI / StochRSI',
      },
      cols: {
        coin: 'Coin',
        capLiq: 'MCap / Liq.',
        h24: '24h',
        probPot: 'Prob. / Up.',
        prob: 'Prob.',
      },
    },
    scannerSection: {
      leadersTitle: 'Quick Rebound Leaders Summary',
      leadersSub:
        'Dropped cryptocurrencies with the highest quantitative rebound score via the trading-signals engine.',
      openAiForecast: 'Open AI & News Forecast',
      dropsTitle: 'Steepest Sharp Drops & Technical State',
      dropsSub:
        'Sorted by steepest 24h drop. Click any coin to inspect Bollinger Bands, live orderbook depth, and AI news forensics.',
      sourcePrefix: 'Source:',
    },
    top100Section: {
      title: 'All Top 100 Cryptocurrencies by Market Cap',
      subtitle:
        'Real-time hourly RSI-14, 72h Z-Score, Bollinger %B, liquidity turnover, and rebound score computed per asset.',
      updatedAt: 'Updated',
    },
    watchlistSection: {
      title: 'Your Watchlist',
      subtitle:
        'Star any cryptocurrency in the scanner or Top 100 table to quickly track its drop and rebound metrics.',
      emptyTitle: 'Watchlist is empty',
      emptyDescription:
        'Click the star icon next to any coin in the sharp drops scanner or Top 100 table.',
      resetLabel: 'Return to drops scanner',
    },
    table: {
      filters: {
        all: 'All',
        sharp_drops: 'Sharp Drops',
        strong_rebound: 'Strong Rebounds',
        falling_knife: 'Falling Knives',
      },
      hideStable: 'Hide stablecoins',
      searchPlaceholder: 'Search (e.g. SOL, AVAX)...',
      emptyTitle: 'No matching cryptocurrencies found',
      emptyDescription: 'Adjust your search query or active filters.',
      resetLabel: 'Show all',
      watchAriaHeader: 'Watch',
      addWatch: (name) => `Add ${name} to watchlist`,
      removeWatch: (name) => `Remove ${name} from watchlist`,
      cols: {
        coin: 'Cryptocurrency',
        price: 'Price',
        h1: '1h',
        h24: '24h',
        d7: '7d',
        rsi14: 'RSI-14',
        zScore: 'Z-Score',
        bbPctB: 'BB %B',
        volMcap: 'Vol/MCap',
        spark7d: '7d Sparkline',
        reboundScore: 'Rebound Score',
        signal: 'Signal',
      },
    },
    forecast: {
      title: 'AI & Quantitative Engine Rebound Forecast',
      subtitlePrefix: 'Combines the',
      subtitleSuffix:
        'engine (RSI-14, StochRSI, CCI-20, Bollinger %B, 72h Z-Score, MACD) with a compact AI prompt pipeline (~60% fewer tokens and 5-min caching).',
      generating: 'Computing forecast...',
      refreshBtn: 'Refresh AI Forecast',
      generateBtn: 'Generate AI Forecast',
      errorFallback: 'Failed to generate AI forecast.',
      emptyTitle:
        'Click "Generate AI Forecast" to receive an optimized theoretical rebound and risk ranking.',
      emptySub:
        'All 100 coins are scored locally first via trading-signals, sending only the top 12 candidates in compact table format to AI.',
      regimeTitle: 'Current Market Regime Assessment',
      macroTitle: 'Macroeconomic & News Context',
      topPicksTitle: 'Highest Theoretical Sharp Rebound Candidates',
      probability: 'Probability:',
      potential: 'Potential:',
      deepAnalysis: 'Deep Analysis',
      dropReason: 'Drop Cause',
      catalyst: 'Rebound Catalyst',
      mainRisk: 'Key Risk',
      avoidTitle: 'Elevated Risk Zones ("Falling Knives") — Caution Advised',
      chartArrow: 'Chart →',
      usagePrefix: 'Usage:',
      tokUnit: 'tok.',
      compression: 'compression',
      fromCache: ', cached',
      sourcesLabel: 'Sources:',
      generatedAt: 'Generated',
      quantLeadersTitle: 'Quantitative Rebound Model Leaders (Live Data)',
      quantLeadersSub:
        'Automatically ranked by the 4-factor trading-signals model: RSI-14 / StochRSI / CCI oversold, 72h Z-Score, capitulation liquidity, and MACD inflection.',
      targetZonePrefix: 'Target reversion zone:',
    },
    modal: {
      ariaSuffix: 'deep analysis',
      probability: 'Probability:',
      watched: 'Watching',
      watch: 'Watch',
      closeAria: 'Close modal',
      currentPrice: 'Current Price',
      h24Suffix: '(24h)',
      drawdown7d: 'Drawdown from 7d High',
      peak7d: '7d high:',
      reboundRange: 'Theoretical Rebound Range',
      targetPrefix: 'Target:',
      volume24h: '24h Volume / Market Cap',
      ofMcap: 'of market cap',
      chartTitle: '7-Day Hourly Technical Analysis',
      loadingCandles: 'Loading exchange candle data...',
      chartTabs: {
        price_bb: 'Price + Bollinger',
        rsi: 'RSI-14',
        macd: 'MACD Impulse',
      },
      loadingDeep: 'Computing candles and orderbook depth...',
      loadError: 'Failed to load deep data.',
      bbUpper: 'Bollinger Upper',
      bbLower: 'Bollinger Lower (2σ)',
      priceLine: 'Price',
      rsiLine: 'RSI-14 (1h)',
      macdHist: 'MACD Histogram',
      microTitle: 'Live Orderbook Microstructure',
      imbalanceLabel: 'Bid/Ask Imbalance (±2%)',
      buyWalls: 'Buy walls dominating',
      sellPressure: 'Sell pressure dominating',
      balancedBook: 'Balanced orderbook',
      depthLabel: 'Bid / Ask Depth (±2%)',
      bidAskLiq: 'Bid vs Ask liquidity',
      takerBuyLabel: 'Aggressive Buyer Share (24h)',
      takerBuySub: 'Taker Buy Volume ratio',
      vwapAtrLabel: '24h VWAP & ATR-14',
      hourlyVol: 'Hourly volatility:',
      quantStructureTitle: 'Quantitative Rebound Model Breakdown',
      pillars: {
        oversold: 'Oversold Exhaustion (RSI + StochRSI + CCI + BB)',
        meanRev: 'Mean Reversion (Z-Score + EMA)',
        liquidity: 'Liquidity & Buyer Absorption',
        inflection: 'Momentum Inflection & Stabilization',
      },
      yes: 'Yes',
      no: 'No',
      macdSlowing: 'MACD slowing:',
      absorptionPrefix: 'Wick recovery:',
      emaDevPrefix: 'EMA-20 dev:',
      triggersTitle: 'Bullish Technical Triggers',
      noTriggers: 'No strong oversold triggers detected currently.',
      risksTitle: 'Risk Warnings',
      noRisks: 'No critical technical risk flags detected.',
      supportLevel: 'Support Level (24h Low)',
      target1: 'Target 1 (EMA-20 / 23.6%)',
      target2: 'Target 2 (Fib 38.2%)',
      target3: 'Target 3 (Fib 50.0%)',
      aiTitle: 'AI & Real-Time News Check',
      aiSub:
        'Checks recent market news (hacks, token unlocks, exchange notices) and evaluates true rebound probability.',
      aiRunning: 'Analyzing news...',
      aiRefresh: 'Refresh AI Analysis',
      aiRun: 'Run AI & News Analysis',
      aiErrorFallback: 'Failed to run AI analysis.',
      projectedPotential: 'Projected upside:',
      horizon: 'Timeframe:',
      confidence: 'Confidence:',
      dropCause: 'Identified Drop Cause',
      newsRiskCheck: 'News & Risk Check',
      reboundScenario: 'Theoretical Rebound Scenario',
      invalidationRisk: 'Scenario Invalidation Risk',
      entryZone: 'Watch Zone',
      stopLoss: 'Stop-Loss Level',
      verifiedSources: 'Verified News Sources',
    },
    signals: {
      strong_rebound: 'Strong Rebound Signal',
      moderate_watch: 'Watch Candidate',
      falling_knife: 'Falling Knife — Risk',
      neutral: 'Neutral State',
      stablecoin: 'Stablecoin',
    },
    styles: {
      daytrade: 'Daytrading / Scalping',
      longterm: 'Long-Term / Accumulation',
      stablecoin: 'Stablecoin',
    },
    footerDisclaimer:
      'KriptoSrautas provides theoretical quantitative and news analysis for educational purposes. This is not financial or investment advice.',
    connectError: 'Failed to connect to the market data server.',
  },
};
