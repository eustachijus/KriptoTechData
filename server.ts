import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  generateMarketReboundForecast,
  generateSingleCoinForecast,
} from './server/geminiService.ts';
import {
  getDeepCoinAnalysis,
  getLiveTop3MemeReversals,
  getTop100MarketScan,
} from './server/marketService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Live Top 100 scan + quantitative technical indicators
  app.get('/api/market/top100', async (req, res) => {
    try {
      const force = req.query.force === 'true';
      const data = await getTop100MarketScan(force);
      res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nepavyko nuskaityti Top 100 rinkos.';
      res.status(502).json({ error: message });
    }
  });

  // Dedicated 1-minute live memecoin reversal & BUY/SELL/HOLD refresh endpoint
  app.get('/api/market/memes', async (req, res) => {
    try {
      const force = req.query.force === 'true';
      const memeReversals = await getLiveTop3MemeReversals(force);
      res.json({
        memeReversals,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Nepavyko atnaujinti memecoinų duomenų.';
      res.status(502).json({ error: message });
    }
  });

  // Deep single-coin OHLCV candles + Bollinger/RSI/MACD + Binance Orderbook microstructure
  app.get('/api/coin/:id/deep', async (req, res) => {
    try {
      const coinId = String(req.params.id || '').trim();
      if (!coinId || coinId.length > 80) {
        res.status(400).json({ error: 'Neteisingas kriptovaliutos identifikatorius.' });
        return;
      }
      const deep = await getDeepCoinAnalysis(coinId);
      res.json(deep);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nepavyko atlikti giluminės analizės.';
      res.status(502).json({ error: message });
    }
  });

  // Gemini AI + Google Search Grounded Top Rebound Forecast across steepest drops
  app.post('/api/analyze/forecast', async (req, res) => {
    try {
      const force = req.body?.force === true;
      const lang = req.body?.lang === 'en' ? 'en' : 'lt';
      const scan = await getTop100MarketScan(false);
      // Merge steepest drops and highest rebound quant candidates (deduplicated)
      const seen = new Set<string>();
      const candidatePool = [];
      for (const coin of [...scan.topReboundCandidates.slice(0, 8), ...scan.topDrops.slice(0, 8)]) {
        if (!seen.has(coin.id) && !coin.isStablecoin) {
          seen.add(coin.id);
          candidatePool.push(coin);
        }
      }
      const forecast = await generateMarketReboundForecast(
        scan.overview,
        candidatePool.slice(0, 12),
        force,
        lang
      );
      res.json(forecast);
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message = err instanceof Error ? err.message : 'DI prognozės klaida.';
      res.status(status).json({ error: message });
    }
  });

  // Gemini AI + Google Search Grounded Single Coin Deep Forensic Rebound Forecast
  app.post('/api/analyze/coin', async (req, res) => {
    try {
      const coinId = typeof req.body?.coinId === 'string' ? req.body.coinId.trim() : '';
      const force = req.body?.force === true;
      const lang = req.body?.lang === 'en' ? 'en' : 'lt';
      if (!coinId || coinId.length > 80) {
        res.status(400).json({ error: 'Nenurodytas kriptovaliutos ID.' });
        return;
      }
      const [scan, deep] = await Promise.all([
        getTop100MarketScan(false),
        getDeepCoinAnalysis(coinId),
      ]);
      const forecast = await generateSingleCoinForecast(
        deep.coin,
        deep.microstructure,
        scan.overview,
        force,
        lang
      );
      res.json(forecast);
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message = err instanceof Error ? err.message : 'Nepavyko sugeneruoti DI monetos analizės.';
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KriptoSrautas server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
