/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { generateInitialPlates, generateRandomPlate, MOTOR_VEHICLE_OFFICES } from './src/data';
import { Plate, ScraperLog, ScraperStatus, PlateCategory } from './src/types';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// In-Memory Database
let plates: Plate[] = generateInitialPlates(300);
let logs: ScraperLog[] = [
  {
    id: 'init-1',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    level: 'info',
    message: '監理站選號自動化系統 - 爬蟲模組啟動成功。',
    source: 'db'
  },
  {
    id: 'init-2',
    timestamp: new Date(Date.now() - 3500000).toISOString(),
    level: 'info',
    message: '全域代理 IP 池 (Proxy Pool) 初始化，可用節點共 45 個。',
    source: 'proxy'
  },
  {
    id: 'init-3',
    timestamp: new Date(Date.now() - 3400000).toISOString(),
    level: 'success',
    message: '本機 SQL 輕量暫存區就緒，已載入 300 筆最新車牌。',
    source: 'db'
  }
];

let scraperStatus: ScraperStatus = {
  isRunning: false,
  lastRunTime: new Date().toISOString(),
  totalScraped: 300,
  captchaSuccessRate: 94.2,
  successCount: 42,
  failCount: 3
};

// Background simulated scraping interval
let scraperInterval: NodeJS.Timeout | null = null;

function addScraperLog(level: 'info' | 'warn' | 'error' | 'success', source: 'proxy' | 'captcha' | 'http' | 'parser' | 'db', message: string) {
  const newLog: ScraperLog = {
    id: `log-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    level,
    source,
    message
  };
  logs.unshift(newLog);
  if (logs.length > 200) {
    logs.pop();
  }
}

// Simulated automated scraper engine
function runSimulatedCrawlerStep() {
  if (!scraperStatus.isRunning) return;

  const step = Math.floor(Math.random() * 5);
  const selectedOffice = MOTOR_VEHICLE_OFFICES[Math.floor(Math.random() * MOTOR_VEHICLE_OFFICES.length)];
  const selectedStation = selectedOffice.stations[Math.floor(Math.random() * selectedOffice.stations.length)];

  switch (step) {
    case 0: { // Connect & Rotation
      const proxies = ['114.34.12.8:8080', '61.220.100.9:3128', '210.242.155.10:8123', '59.120.21.1:80'];
      const chosenProxy = proxies[Math.floor(Math.random() * proxies.length)];
      addScraperLog('info', 'proxy', `切換輸出節點 -> ${chosenProxy}，更換 User-Agent 中`);
      break;
    }
    case 1: { // Hit index URL & fetch CAPTCHA
      addScraperLog('info', 'http', `觸發選號查詢頁: https://www.mvdis.gov.tw/.../queryPickNo`);
      addScraperLog('info', 'captcha', `下載驗證碼圖片 [CAPTCHA] -> /captcha.jpg?t=${Date.now()}`);
      break;
    }
    case 2: { // Solving CAPTCHA
      const solveTime = (Math.random() * 300 + 100).toFixed(0);
      const isSuccess = Math.random() < scraperStatus.captchaSuccessRate / 100;
      if (isSuccess) {
        scraperStatus.successCount++;
        addScraperLog('success', 'captcha', `[AI ddddocr] 驗證碼識別成功，耗時 ${solveTime}ms (辨識率: ${scraperStatus.captchaSuccessRate}%)`);
      } else {
        scraperStatus.failCount++;
        addScraperLog('error', 'captcha', `[AI ddddocr] 驗證碼辨識錯誤，重新取得 Session Token 中...`);
      }
      // Recalculate success rate
      scraperStatus.captchaSuccessRate = parseFloat(((scraperStatus.successCount / (scraperStatus.successCount + scraperStatus.failCount)) * 100).toFixed(1));
      break;
    }
    case 3: { // HTTP POST payload and HTML Parse
      addScraperLog('info', 'http', `發送 POST 查詢載荷: officeCode=${selectedOffice.code}, stationCode=${selectedStation.code}, type=ordinary-car`);
      addScraperLog('info', 'parser', `監理站 HTML 回傳，格式解析中...`);

      // Generate 1-3 new plates and add them to global in-memory DB
      const numPlates = Math.floor(Math.random() * 3) + 1;
      const newFound: string[] = [];
      for (let i = 0; i < numPlates; i++) {
        const p = generateRandomPlate(selectedOffice.id, selectedStation.id);
        // Ensure no duplicates
        if (!plates.some(exist => exist.id === p.id)) {
          plates.unshift(p);
          newFound.push(p.number);
          scraperStatus.totalScraped++;
        }
      }

      if (newFound.length > 0) {
        addScraperLog('success', 'db', `發現 [${selectedOffice.name}-${selectedStation.name}] 可選普通自小客車牌: ${newFound.join(', ')}`);
      } else {
        addScraperLog('info', 'parser', `[${selectedOffice.name}-${selectedStation.name}] 當前讀取完成，暫無新品更新`);
      }
      break;
    }
    case 4: { // Clean up old plates (sold) 
      // Mark some random plates as sold
      if (plates.length > 100) {
        const soldCount = Math.floor(Math.random() * 2) + 1;
        for (let i = 0; i < soldCount; i++) {
          const idx = Math.floor(Math.random() * plates.length);
          if (plates[idx] && plates[idx].status === 'available') {
            const temp = plates[idx];
            // Remove or mark sold
            plates.splice(idx, 1);
            addScraperLog('info', 'db', `車牌 ${temp.number} 被公眾選走，已從本地資料庫剔除`);
          }
        }
      }
      break;
    }
  }
}

// Start Scraper Loop
function startScraper() {
  if (scraperStatus.isRunning) return;
  scraperStatus.isRunning = true;
  scraperStatus.lastRunTime = new Date().toISOString();
  addScraperLog('success', 'db', '背景主動輪詢模組開啟 (每 1.5 秒執行一個爬網階段)');
  scraperInterval = setInterval(runSimulatedCrawlerStep, 1500);
}

// Stop Scraper Loop
function stopScraper() {
  if (!scraperStatus.isRunning) return;
  scraperStatus.isRunning = false;
  if (scraperInterval) {
    clearInterval(scraperInterval);
    scraperInterval = null;
  }
  addScraperLog('warn', 'db', '背景輪詢模組已由使用者手動暫停');
}

// API Routes

// GET /api/plates - Get list of plates with query parameters
app.get('/api/plates', (req, res) => {
  const { query, excludeDigits, category, officeId, stationId, maxPrice } = req.query;

  let filtered = [...plates];

  // 1. Fuzzy query (supports parts of numbers or characters)
  if (query && typeof query === 'string' && query.trim() !== '') {
    const q = query.trim().toUpperCase();
    filtered = filtered.filter(p => p.number.toUpperCase().includes(q));
  }

  // 2. Exclude specific digits (like "4")
  if (excludeDigits && typeof excludeDigits === 'string' && excludeDigits.trim() !== '') {
    const charsToExclude = excludeDigits.trim().split('');
    filtered = filtered.filter(p => {
      return !charsToExclude.some(char => p.digits.includes(char));
    });
  }

  // 3. Category filters
  if (category && typeof category === 'string' && category !== 'all') {
    const cats = category.split(',') as PlateCategory[];
    filtered = filtered.filter(p => cats.includes(p.category));
  }

  // 4. Office ID filter
  if (officeId && typeof officeId === 'string' && officeId !== 'all') {
    filtered = filtered.filter(p => p.officeId === officeId);
  }

  // 5. Station ID filter
  if (stationId && typeof stationId === 'string' && stationId !== 'all') {
    filtered = filtered.filter(p => p.stationId === stationId);
  }

  // 6. Max price filter
  if (maxPrice && !isNaN(Number(maxPrice))) {
    filtered = filtered.filter(p => p.price <= Number(maxPrice));
  }

  // Sort by date found (newest first)
  filtered.sort((a, b) => new Date(b.foundAt).getTime() - new Date(a.foundAt).getTime());

  res.json({
    plates: filtered.slice(0, 500), // restrict limit for response size sanity
    totalCount: filtered.length
  });
});

// GET /api/stats - Calculate real-time stats
app.get('/api/stats', (req, res) => {
  const categoryCounts: Record<PlateCategory, number> = {
    iron: 0,
    triple: 0,
    'twin-pair': 0,
    palindrome: 0,
    consecutive: 0,
    increasing: 0,
    ordinary: 0
  };

  const officeCounts: Record<string, number> = {};

  plates.forEach(p => {
    categoryCounts[p.category]++;
    officeCounts[p.officeName] = (officeCounts[p.officeName] || 0) + 1;
  });

  const total = plates.length;

  res.json({
    total,
    categories: categoryCounts,
    offices: officeCounts
  });
});

// POST /api/scraper/start - Toggle running
app.post('/api/scraper/start', (req, res) => {
  startScraper();
  res.json(scraperStatus);
});

// POST /api/scraper/stop - Stop running
app.post('/api/scraper/stop', (req, res) => {
  stopScraper();
  res.json(scraperStatus);
});

// GET /api/scraper/logs - Fetch latest logs
app.get('/api/scraper/logs', (req, res) => {
  res.json(logs);
});

// GET /api/scraper/status - Fetch current state
app.get('/api/scraper/status', (req, res) => {
  res.json({
    ...scraperStatus,
    inMemoryCount: plates.length
  });
});

// POST /api/plates/trigger-crawl - Manual trigger that adds random plate from a specific region immediately
app.post('/api/plates/trigger-crawl', (req, res) => {
  const { officeId, stationId } = req.body;
  const office = MOTOR_VEHICLE_OFFICES.find(o => o.id === officeId) || MOTOR_VEHICLE_OFFICES[0];
  const station = office.stations.find(s => s.id === stationId) || office.stations[0];

  addScraperLog('info', 'http', `[手動觸發] 發送單點網頁排程: 監理站 ID=${office.code}, Station=${station.code}`);
  addScraperLog('info', 'captcha', `加載驗證碼並即時解密中...`);

  // Force-add 3 plates to this station
  const added: Plate[] = [];
  for (let i = 0; i < 3; i++) {
    const p = generateRandomPlate(office.id, station.id);
    if (!plates.some(exist => exist.id === p.id)) {
      plates.unshift(p);
      added.push(p);
      scraperStatus.totalScraped++;
    }
  }

  addScraperLog('success', 'db', `手動觸發成功! 正確解析 [${office.name}] 網頁並注入 ${added.length} 組新車牌: ${added.map(a => a.number).join(', ')}`);
  res.json({ success: true, added });
});

// Initial boot scraping
startScraper();

// Static asset handler + Vite setup
async function startServer() {
  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite loading in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static production build from /dist...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[License Plate Broker Engine] Server is listening at http://localhost:${PORT}`);
  });
}

startServer();
