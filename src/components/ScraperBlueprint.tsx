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
            公路監理網「選號車牌」合規監控與資料庫架構設計
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            針對 mvdis.gov.tw 選號頁的低頻查詢、人工驗證、資料庫快取與告警設計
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
            查詢流程盤點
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
            合規限制與節流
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
              <p className="text-[11px] text-zinc-500 mt-2">監理站查詢的 HTML 自選車牌主要端點，需攜帶合法 Session 與人工輸入驗證碼。</p>
            </div>
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">Captcha Endpoint</span>
              <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400 break-all">
                GET /m3-emv-plate/captcha.jpg?t=17175...
              </span>
              <p className="text-[11px] text-zinc-500 mt-2">驗證碼與 Session Cookie 綁定；系統應保留人工輸入/授權流程，不自動破解。</p>
            </div>
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">Query Method</span>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                APPLICATION-X-WWW-FORM-URLENCODED
              </span>
              <p className="text-[11px] text-zinc-500 mt-2">回傳格式為帶有內聯 Table 列的 JSP 動態網頁。可由 parser 擷取表格資料後快取，並以低頻率重新查詢。</p>
            </div>
          </div>

          <div className="bg-zinc-900 text-zinc-100 p-5 rounded-xl font-mono text-xs overflow-x-auto border border-zinc-950 shadow-inner">
            <div className="border-b border-zinc-800 pb-3 mb-3 flex items-center justify-between text-zinc-400 text-[11px]">
              <span>📡 Node.js 合規查詢與快取自小客選號車牌邏輯範例</span>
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
  
  // 2. 由人工/授權流程輸入驗證碼；不要自動破解或繞過驗證機制
  const captchaCode = await promptOperatorForCaptcha(initRes.data);

  // 3. 組裝監理站對接 Form 載荷
  const payload = new URLSearchParams({
    'method': 'queryPickNo',
    'searchType': '1',             // 普通自小客選號車牌
    'deptCode': deptCode,         // 限定臺北區或臺中區
    'stationCode': stationCode,   // 轄下分站
    'captcha': captchaCode,
    'queryPlateNo': '',           // 為空代表查全部可選
    'plateStyle': 'new',          // 新式車牌
    'energyType': 'nonElectric'    // 非電能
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
              <Zap size={14} />合規注意：監理站查詢頁的三項限制
            </h4>
            <ul className="list-disc pl-5 space-y-1 mt-1">
              <li><strong>Session 與驗證碼綁定：</strong> 查詢 POST 會校驗 Cookie 與驗證碼；驗證失敗時應回到人工驗證流程並降低查詢頻率。</li>
              <li><strong>頻率限制與服務穩定性：</strong> 監控系統應低頻輪詢、快取結果並避免造成官方服務負擔。</li>
              <li><strong>官方條款與身分驗證：</strong> 選號與轉帳涉及自然人憑證與繳費；本系統僅做候選號碼監控與提醒，不代替正式申辦。</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Layers className="text-indigo-500" size={16} />
              合規監控最佳實踐
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800/80 rounded-xl relative">
                <div className="absolute top-3 right-3 text-emerald-500 bg-emerald-50 rounded-full p-1 dark:bg-emerald-950/50">
                  <ShieldCheck size={14} />
                </div>
                <h4 className="font-bold text-zinc-800 dark:text-zinc-200">1. 保留人工驗證與審計紀錄</h4>
                <p className="text-zinc-500 mt-1 leading-relaxed">
                  驗證碼是官方的人機驗證控制點；建議採用人工輸入、明確授權與查詢審計紀錄，避免自動破解或繞過。
                </p>
              </div>

              <div className="p-4 bg-white dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800/80 rounded-xl relative">
                <div className="absolute top-3 right-3 text-indigo-500 bg-indigo-50 rounded-full p-1 dark:bg-indigo-950/50">
                  <Zap size={14} />
                </div>
                <h4 className="font-bold text-zinc-800 dark:text-zinc-200">2. 固定低頻輪詢與結果快取</h4>
                <p className="text-zinc-500 mt-1 leading-relaxed">
                  以分鐘級排程、去重快取與告警差異比對取代高併發掃描；只有在使用者明確觸發或排程到期時才查詢官方頁面。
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
