/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, Code, Database, Zap, BookOpen, Layers } from 'lucide-react';

export const ScraperBlueprint: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'reverse' | 'anti' | 'db'>('reverse');

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950/40 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/80 p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <BookOpen className="text-indigo-500" size={22} />
            公路監理網「選號車牌」逆向與資料庫架構設計
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            由全棧資深爬蟲工程師撰寫的電子公路監理網 (mvdis.gov.tw) 逆向破譯與百萬級車牌高併發架構
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-zinc-200/60 dark:bg-zinc-800 p-1 rounded-lg shrink-0 select-none">
          <button
            onClick={() => setActiveTab('reverse')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'reverse'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
            }`}
          >
            <Code size={13} />
            監理站 API 逆向
          </button>
          <button
            onClick={() => setActiveTab('anti')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'anti'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
            }`}
          >
            <ShieldCheck size={13} />
            反爬防禦突破
          </button>
          <button
            onClick={() => setActiveTab('db')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'db'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
            }`}
          >
            <Database size={13} />
            高效 DQL 資料庫設計
          </button>
        </div>
      </div>

      {activeTab === 'reverse' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">Target Endpoint</span>
              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 break-all">
                POST /m3-emv-plate/webpickno/queryPickNo
              </span>
              <p className="text-[11px] text-zinc-500 mt-2">監理站查詢的 HTML 自選車牌主要端點，需攜帶驗證碼認證 Session。</p>
            </div>
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">Captcha Endpoint</span>
              <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400 break-all">
                GET /m3-emv-plate/captcha.jpg?t=17175...
              </span>
              <p className="text-[11px] text-zinc-500 mt-2">回傳一個 5 碼高對比混淆線條的數字圖片，SessionCookie 與驗證碼強綁定。</p>
            </div>
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">Query Method</span>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                APPLICATION-X-WWW-FORM-URLENCODED
              </span>
              <p className="text-[11px] text-zinc-500 mt-2">回傳格式為帶有內聯 Table 列的 JSP 動態網頁。需要 cheerio/parser 切割。</p>
            </div>
          </div>

          <div className="bg-zinc-900 text-zinc-100 p-5 rounded-xl font-mono text-xs overflow-x-auto border border-zinc-950 shadow-inner">
            <div className="border-b border-zinc-800 pb-3 mb-3 flex items-center justify-between text-zinc-400 text-[11px]">
              <span>📡 Node.js (Axios + Cheerio) 抓取自小客選號車牌核心邏輯比對範例</span>
              <span className="bg-zinc-800 px-2 py-0.5 rounded text-zinc-300">TypeScript</span>
            </div>
            <pre className="leading-relaxed">
{`import axios from 'axios';
import * as cheerio from 'cheerio';
import { solveCaptchaFromBuffer } from './captchaSolver';

async function fetchTaiwanPlates(deptCode: string, stationCode: string) {
  const session = axios.create({
    baseURL: 'https://www.mvdis.gov.tw',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36...',
      'Referer': 'https://www.mvdis.gov.tw/m3-emv-plate/webpickno/queryPickNo'
    },
    withCredentials: true // 必須保持 CookieSession 狀態
  });

  // 1. 初始化進入頁面，獲取預設 Session Cookie 元數據
  const initRes = await session.get('/m3-emv-plate/webpickno/queryPickNo');
  
  // 2. 下載驗證碼並使用 CNN 模組/ddddocr 即時解出
  const captchaBuf = await session.get(\`/m3-emv-plate/captcha.jpg?t=\${Date.now()}\`, {
    responseType: 'arraybuffer'
  });
  const captchaCode = await solveCaptchaFromBuffer(Buffer.from(captchaBuf.data)); // "68729"

  // 3. 組裝監理站對接 Form 載荷
  const payload = new URLSearchParams({
    'method': 'queryPickNo',
    'searchType': '1',             // 1: 普通自小客選號車牌
    'deptCode': deptCode,         // e.g. "A" 台北市監理區
    'stationCode': stationCode,   // e.g. "01" 松山本所
    'captcha': captchaCode,
    'queryPlateNo': '',           // 為空代表查全部可選
    'plateType': '2'              // 2: 小汽(機)車
  });

  // 4. 發送請求，取得監理站回傳的 JSP 原始表格
  const response = await session.post('/m3-emv-plate/webpickno/queryPickNo', payload);
  const $ = cheerio.load(response.data);
  const crawledPlates: string[] = [];

  // 5. 抓取具體 class or table 特徵並過濾
  $('table.table-list tr').each((_, element) => {
    const plateNo = $(element).find('td.plate-number-column').text().trim();
    if (plateNo && /^\\w{3}-\\d{4}$/.test(plateNo)) {
      crawledPlates.push(plateNo);
    }
  });

  return crawledPlates;
}`}
            </pre>
          </div>
        </div>
      )}

      {activeTab === 'anti' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-400">
            <h4 className="font-bold flex items-center gap-1.5 mb-1 text-sm">
              <Zap size={14} />爬蟲注意：監理站的三大防禦盾牌 (Anti-Bot Safeguards)
            </h4>
            <ul className="list-disc pl-5 space-y-1 mt-1">
              <li><strong>Session 一次性鎖定：</strong> 查詢 POST 時，會將 Cookie 和驗證碼進行校驗。驗證碼一旦不正確，整組 Session 即刻失效，需重新進行 HTTP GET 刷新 Session 狀態機。</li>
              <li><strong>Cloudflare / WAF 頻率防火牆：</strong> 連續併發超過一定 threshold (通常為每分鐘單一 IP 超過 40 次) 將觸發 Cloudflare JS 質詢或 403 Forbidden。</li>
              <li><strong>動態 IP 封鎖與黑名單：</strong> 電子公路網會對大眾機房 IP (如 AWS, Google Cloud, Azure) 進行網段阻隔，必須穿透家用代理 (住宅代理 IP Pool)。</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Layers className="text-indigo-500" size={16} />
              業界突破反爬蟲的最佳實踐 (Advanced Defeating Tactics)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800/80 rounded-xl relative">
                <div className="absolute top-3 right-3 text-emerald-500 bg-emerald-50 rounded-full p-1 dark:bg-emerald-950/50">
                  <ShieldCheck size={14} />
                </div>
                <h4 className="font-bold text-zinc-800 dark:text-zinc-200">1. CAPTCHA 輕量級 OCR 解密方案</h4>
                <p className="text-zinc-500 mt-1 leading-relaxed">
                  監理站的驗證碼並未加載動態噪點或人機圖形，僅為純扭曲數字。
                  免去付費打碼 API (如 2Captcha)，使用 Python 開源 <strong>ddddocr</strong> 或 Node.js 的 <strong>Tesseract.js</strong>，在本地加載已經訓練完成的 TensorFlow 卷積神經網路 (CNN) 模型，其辨識率在 95% 以上，解碼時間在 150ms 內，完全實現零成本且高效率運作。
                </p>
              </div>

              <div className="p-4 bg-white dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800/80 rounded-xl relative">
                <div className="absolute top-3 right-3 text-indigo-500 bg-indigo-50 rounded-full p-1 dark:bg-indigo-950/50">
                  <Zap size={14} />
                </div>
                <h4 className="font-bold text-zinc-800 dark:text-zinc-200">2. TLS 指紋與高級瀏覽器特徵模擬</h4>
                <p className="text-zinc-500 mt-1 leading-relaxed">
                  WAF 可能會校驗請求的 TLS / JA3 指紋。若使用預設的 HTTP 客戶端 (Node.js Axios / Python Request) 會與典型瀏覽器指紋不符。
                  必須調用 <strong>Playwright / Puppeteer Extra Stealth</strong> 同步渲染，或在 Axios 中使用 <code>tls-client</code> or <code>curl-impersonate</code>，偽造 Chrome 的 HTTP/2 握手包，避免被 5 毫秒內檢測並阻斷。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'db' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-zinc-900 text-zinc-100 p-5 rounded-xl font-mono text-xs overflow-x-auto border border-zinc-950 shadow-inner">
            <div className="border-b border-zinc-800 pb-3 mb-3 flex items-center justify-between text-zinc-400 text-[11px]">
              <span>🗄️ PostgreSQL 百萬級模糊車牌 DDL 與 GIN Trigram 索引優化（解決 LIKE '%88%' 效能問題）</span>
              <span className="bg-zinc-800 px-2 py-0.5 rounded text-zinc-300">PostgreSQL</span>
            </div>
            <pre className="leading-relaxed">
{`-- 一、安裝 pg_trgm 模組。這是實現高速車牌模糊串比對 (e.g., "*88*", "*566*") 的關鍵！
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 二、建立監理站車牌主表
CREATE TABLE plates (
    id VARCHAR(10) PRIMARY KEY,      -- BMY-8888 (格式為大寫 3 碼英文 + '-' + 4 碼數字)
    prefix VARCHAR(3) NOT NULL,      -- BMY (前綴)
    digits VARCHAR(4) NOT NULL,      -- 8888 (尾部數字)
    office_id VARCHAR(30) NOT NULL,  -- taipei-city
    station_id VARCHAR(30) NOT NULL, -- tp-main
    price INTEGER DEFAULT 1000,      -- 標準選牌費用 (如 3000, 2000, 1000)
    category VARCHAR(20) DEFAULT 'ordinary', -- 鐵支, 對仗, 連號...
    is_exclude_4 BOOLEAN GENERATED ALWAYS AS (POSITION('4' IN digits) = 0) STORED, -- 虛擬生成欄位，O(1) 完美剔除4
    found_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 三、建立 GIN Trigram 索引：傳統 B-Tree 對於 '%88%' 進行全表掃描；GIN 則能提供微秒級定位。
CREATE INDEX idx_plates_digits_trgm ON plates USING gin (digits gin_trgm_ops);

-- 四、對數字和地區建立複合常規索引，加速下拉篩選
CREATE INDEX idx_plates_exclusion_office ON plates (is_exclude_4, office_id);
CREATE INDEX idx_plates_category ON plates (category);

-- 五、查詢範例：輸入 "88" 且不包含數字 4，台北區的可選號牌
SELECT id, price, category, found_at
FROM plates
WHERE digits LIKE '%88%' 
  AND is_exclude_4 = TRUE
  AND office_id = 'taipei-area'
ORDER BY found_at DESC
LIMIT 50;`}
            </pre>
          </div>
          
          <div className="p-4 bg-zinc-50 border border-zinc-200 dark:bg-zinc-900/40 dark:border-zinc-800 rounded-xl text-xs space-y-2">
            <h4 className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
              <Zap className="text-indigo-500" size={14} /> 資料庫架構重點解讀：
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-zinc-500 leading-relaxed">
              <div>
                <p><strong>Trigram GIN Index:</strong> 車牌號碼仅有 4 位數字。全台灣每天可能有上萬張可選車牌在監理網流通。若用戶搜尋多個數字，傳統 `digits LIKE '%88%'` 因首部有萬用字元，會造成 Table Scan 。引入 Gin Trigram 能將數字分成 `88`, `81`, `12` 等 trigram token 索引，讓搜尋速度百倍提昇。</p>
              </div>
              <div>
                <p><strong>Generated Always Column:</strong> 監理站選號最大的剛需是「避開數字 4（不吉利）」。我們建立一個 <code>is_exclude_4</code> 虛擬計算列，在資料庫寫入車牌時自動通過過濾。在做 O(1) 過濾時，免去 runtime 的字串比對，直接進行索引範圍掃描 (Index Scan)，進一步減輕 CPU 負擔。</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
