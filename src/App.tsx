/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MVDIS_PICK_NO_URL,
  TARGET_PLATE_PROFILE,
  TRACKED_MOTOR_VEHICLE_OFFICES,
  analyzePlateNumber 
} from './data';
import { 
  Plate, 
  ScraperLog, 
  ScraperStatus, 
  PlateCategory, 
  SearchFilters 
} from './types';
import { LicensePlate } from './components/LicensePlate';
import { ScraperBlueprint } from './components/ScraperBlueprint';
import { 
  Search, 
  Building, 
  SlidersHorizontal, 
  Terminal as TerminalIcon, 
  BarChart3, 
  BookOpen, 
  ShieldCheck, 
  Play, 
  Pause, 
  RefreshCw, 
  MapPin, 
  Heart, 
  Trash2, 
  Tag,
  Car,
  Clock,
  AlertCircle
} from 'lucide-react';

export default function App() {
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'plates' | 'blueprint' | 'terminal' | 'stats'>('plates');

  // Search & Filter state
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    excludeDigits: '4', // Exclude 4 by default
    categories: [], // empty means all
    officeId: 'all',
    stationId: 'all',
    maxPrice: 3000
  });

  // Prices and custom constraints
  const [maxPrice, setMaxPrice] = useState<number>(3000);

  // Core Data
  const [plates, setPlates] = useState<Plate[]>([]);
  const [filteredCount, setFilteredCount] = useState<number>(0);
  const [stats, setStats] = useState<any>(null);
  const [logs, setLogs] = useState<ScraperLog[]>([]);
  const [status, setStatus] = useState<ScraperStatus & { inMemoryCount?: number }>({
    isRunning: false,
    lastRunTime: null,
    totalScraped: 0,
    captchaSuccessRate: 94.2,
    successCount: 0,
    failCount: 0,
    inMemoryCount: 0
  });

  // UI state
  const [loading, setLoading] = useState<boolean>(true);
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [isTriggeringCrawl, setIsTriggeringCrawl] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warn' } | null>(null);
  
  // Local storage for Bookmarked plates
  const [bookmarked, setBookmarked] = useState<Plate[]>([]);

  // Reservation dialog
  const [reservingPlate, setReservingPlate] = useState<Plate | null>(null);
  const [isReserved, setIsReserved] = useState<boolean>(false);

  // Notification helper
  const triggerNotification = (message: string, type: 'success' | 'info' | 'warn' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Load bookmarks
  useEffect(() => {
    try {
      const stored = localStorage.getItem('plate_bookmarks');
      if (stored) {
        setBookmarked(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load bookmarks", e);
    }
  }, []);

  // Sync bookmarks
  const toggleBookmark = (plate: Plate) => {
    let updated: Plate[] = [];
    if (bookmarked.some(b => b.id === plate.id)) {
      updated = bookmarked.filter(b => b.id !== plate.id);
      triggerNotification(`已取消收藏 ${plate.number}`, 'info');
    } else {
      updated = [...bookmarked, plate];
      triggerNotification(`已成功收藏 ${plate.number}!`);
    }
    setBookmarked(updated);
    localStorage.setItem('plate_bookmarks', JSON.stringify(updated));
  };

  const removeAllBookmarks = () => {
    setBookmarked([]);
    localStorage.removeItem('plate_bookmarks');
    triggerNotification('已清空所有收藏車牌', 'warn');
  };

  // Main HTTP fetching
  const fetchPlatesAndStats = useCallback(async () => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (filters.query) params.append('query', filters.query);
      if (filters.excludeDigits) params.append('excludeDigits', filters.excludeDigits);
      if (filters.categories && filters.categories.length > 0) {
        params.append('category', filters.categories.join(','));
      }
      if (filters.officeId && filters.officeId !== 'all') params.append('officeId', filters.officeId);
      if (filters.stationId && filters.stationId !== 'all') params.append('stationId', filters.stationId);
      params.append('maxPrice', maxPrice.toString());

      const res = await fetch(`/api/plates?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPlates(data.plates);
        setFilteredCount(data.totalCount);
      }

      // Load stats too
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, maxPrice]);

  // Load scraper logs and status
  const fetchScraperLogsAndStatus = useCallback(async () => {
    try {
      const statusRes = await fetch('/api/scraper/status');
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setStatus(statusData);
      }

      const logsRes = await fetch('/api/scraper/logs');
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData);
      }
    } catch (e) {
      console.error("Failed to load metrics", e);
    }
  }, []);

  // Auto poll status & logs
  useEffect(() => {
    fetchPlatesAndStats();
  }, [fetchPlatesAndStats]);

  useEffect(() => {
    fetchScraperLogsAndStatus();
    const interval = setInterval(() => {
      fetchScraperLogsAndStatus();
      // If we are on plates tab, update dynamically to show newly scraped plates
      if (status.isRunning) {
        fetchPlatesAndStats();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [fetchScraperLogsAndStatus, status.isRunning, fetchPlatesAndStats]);

  // Scraper controls
  const toggleScraper = async () => {
    const endpoint = status.isRunning ? '/api/scraper/stop' : '/api/scraper/start';
    try {
      const res = await fetch(endpoint, { method: 'POST' });
      if (res.ok) {
        const updatedStatus = await res.json();
        setStatus(prev => ({ ...prev, ...updatedStatus }));
        triggerNotification(
          updatedStatus.isRunning ? '背景監理網輪詢已成功啟動!' : '已手動暫停背景爬蟲任務',
          updatedStatus.isRunning ? 'success' : 'warn'
        );
        fetchScraperLogsAndStatus();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger targeted crawler query
  const handleManualCrawl = async () => {
    if (filters.officeId === 'all') {
      triggerNotification('請先在大眾選單選擇指定的「監理所」與「分站」以發送單點指令', 'warn');
      return;
    }
    setIsTriggeringCrawl(true);
    try {
      const res = await fetch('/api/plates/trigger-crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officeId: filters.officeId,
          stationId: filters.stationId === 'all' ? undefined : filters.stationId
        })
      });
      if (res.ok) {
        triggerNotification('已向監理網建立雙向連線！成功注入 3 組高潛力全新車牌！');
        fetchPlatesAndStats();
        fetchScraperLogsAndStatus();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsTriggeringCrawl(false);
    }
  };

  // Toggle categories multi-select
  const handleCategoryToggle = (category: PlateCategory) => {
    setFilters(prev => {
      const current = prev.categories || [];
      const updated = current.includes(category)
        ? current.filter(c => c !== category)
        : [...current, category];
      return { ...prev, categories: updated };
    });
  };

  // Reset filters
  const resetFilters = () => {
    setFilters({
      query: '',
      excludeDigits: '4',
      categories: [],
      officeId: 'all',
      stationId: 'all',
      maxPrice: 3000
    });
    setMaxPrice(3000);
    triggerNotification('已重設為北區+中區、非電能自小客車新式車牌監控預設值（不含數字 4）', 'info');
  };

  // Reservation Flow
  const openReservation = (plate: Plate) => {
    setReservingPlate(plate);
    setIsReserved(false);
  };

  const confirmReservation = () => {
    setIsReserved(true);
    setTimeout(() => {
      // Simulate booking success
      setPlates(prev => prev.filter(p => p.id !== reservingPlate?.id));
      triggerNotification(`[模擬成功] 車牌 ${reservingPlate?.number} 註記已被鎖定，請至監理所繳費。`);
      setReservingPlate(null);
    }, 1500);
  };

  // Stations dictionary lookup safely
  const selectedOffice = TRACKED_MOTOR_VEHICLE_OFFICES.find(o => o.id === filters.officeId);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors duration-300">
      
      {/* Dynamic Toast System */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-sm font-semibold max-w-sm ${
              notification.type === 'success' 
                ? 'bg-emerald-600 text-white border-emerald-500' 
                : notification.type === 'warn'
                ? 'bg-amber-600 text-white border-amber-500'
                : 'bg-zinc-900 text-white border-zinc-800 dark:bg-zinc-100 dark:text-zinc-950'
            }`}
          >
            {notification.type === 'success' && <ShieldCheck size={16} />}
            {notification.type === 'warn' && <AlertCircle size={16} />}
            <span>{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Top Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3.5 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo and Status */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-indigo-500 to-purple-600 text-white rounded-xl shadow-md shadow-indigo-500/20">
              <Car size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-zinc-950 dark:text-white">
                  公路監理 ‧ 北中區自小客新式車牌監控
                </h1>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                  v2.9-TARGETED
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium flex items-center gap-1">
                <a href={MVDIS_PICK_NO_URL} target="_blank" rel="noreferrer" className="hover:text-indigo-500">監理服務網選號及轉帳作業</a>
                <span>&bull;</span>
                <span className="text-emerald-500 font-bold">{TARGET_PLATE_PROFILE.queryScope} / {TARGET_PLATE_PROFILE.energyType} / {TARGET_PLATE_PROFILE.plateStyle}</span>
              </p>
            </div>
          </div>

          {/* Scraper Engine Controller Control Panel */}
          <div className="flex flex-wrap items-center gap-3 bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-2xl border border-zinc-200/50 dark:border-zinc-700/50">
            
            {/* Scraper light indicator */}
            <div className="flex items-center gap-2 px-3 py-1">
              <span className={`relative flex h-2 w-2`}>
                {status.isRunning && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${status.isRunning ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
              <div className="text-left select-none">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  背景爬蟲輪詢
                </div>
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {status.isRunning ? '運作中 (1.5s/步)' : '手動暫停'}
                </div>
              </div>
            </div>

            {/* Scraper button trigger */}
            <button
              onClick={toggleScraper}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                status.isRunning
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {status.isRunning ? (
                <>
                  <Pause size={12} />
                  <span>暫停排程</span>
                </>
              ) : (
                <>
                  <Play size={12} className="fill-current" />
                  <span>開啟自動輪詢</span>
                </>
              )}
            </button>
          </div>

        </div>
      </header>

      {/* Stats Bento Row */}
      <section className="bg-zinc-100/60 dark:bg-zinc-900/40 border-b border-zinc-200 dark:border-zinc-800 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/80 p-3.5 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Clock size={16} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">最近更新車牌</span>
              <span className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {status.lastRunTime ? new Date(status.lastRunTime).toLocaleTimeString() : '無記錄'}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/80 p-3.5 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <ShieldCheck size={16} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">OCR 驗證碼正確率</span>
              <span className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {status.captchaSuccessRate}%
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/80 p-3.5 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg">
              <Car size={16} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">已爬取總車牌量</span>
              <span className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {status.totalScraped} 筆
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/80 p-3.5 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-lg">
              <Tag size={16} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">本地資料庫暫存</span>
              <span className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {status.inMemoryCount || plates.length} 筆 active
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* Main Workspace Frame */}
      <main className="grow max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col lg:flex-row gap-6">
        
        {/* Left Form Panel: Multi-dimension Search Filter Engine */}
        <aside className="w-full lg:w-[320px] shrink-0 flex flex-col gap-5">
          
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/70 dark:border-zinc-800 p-5 shadow-xs sticky top-24">
            
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
              <h3 className="font-extrabold text-xs uppercase text-zinc-800 dark:text-zinc-300 flex items-center gap-1.5 tracking-wider">
                <SlidersHorizontal size={13} className="text-indigo-500" />
                多維度模糊比對引擎
              </h3>
              <button
                onClick={resetFilters}
                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 select-none cursor-pointer"
              >
                重設篩選
              </button>
            </div>

            <div className="space-y-4">
              
              {/* Fuzzy Search query */}
              <div>
                <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 block mb-1 text-left">
                  模糊號碼比對 (輸入 88, 168...)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-3 flex items-center text-zinc-400 pointer-events-none">
                    <Search size={14} />
                  </div>
                  <input
                    type="text"
                    value={filters.query}
                    onChange={(e) => setFilters(prev => ({ ...prev, query: e.target.value }))}
                    placeholder="例如：168"
                    className="w-full bg-zinc-100 focus:bg-white dark:bg-zinc-800 text-xs px-3 py-2.5 rounded-lg border border-transparent focus:border-indigo-500 outline-none pl-9 transition-all font-mono font-bold"
                  />
                </div>
                <span className="text-[10px] text-zinc-400 mt-1 block">模糊查找英文前綴、中文或尾號數字。</span>
              </div>

              {/* Exclusion parameter (e.g. Exclude 4) */}
              <div>
                <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 block mb-1 text-left">
                  安全排除不喜數字 (如排除 4、2)
                </label>
                <input
                  type="text"
                  value={filters.excludeDigits}
                  onChange={(e) => setFilters(prev => ({ ...prev, excludeDigits: e.target.value }))}
                  placeholder="如：4 (不含任何四號車牌)"
                  className="w-full bg-zinc-100 dark:bg-zinc-800 text-xs px-3 py-2.5 rounded-lg border border-transparent outline-none focus:border-indigo-500 transition-all font-mono font-bold"
                />
                <div className="flex gap-1.5 mt-1.5">
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, excludeDigits: '4' }))}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${filters.excludeDigits === '4' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
                  >
                    避開 4 (熱門)
                  </button>
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, excludeDigits: '42' }))}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${filters.excludeDigits === '42' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
                  >
                    避開 4, 2 ("死"、"餓")
                  </button>
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, excludeDigits: '' }))}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${filters.excludeDigits === '' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
                  >
                    不排除
                  </button>
                </div>
              </div>

              {/* Motor Vehicle Offices filter selection */}
              <div>
                <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 block mb-1 text-left">
                  第一轄區監理所
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-3 flex items-center text-zinc-400 pointer-events-none">
                    <Building size={14} />
                  </div>
                  <select
                    value={filters.officeId}
                    onChange={(e) => setFilters(prev => ({ ...prev, officeId: e.target.value, stationId: 'all' }))}
                    className="w-full bg-zinc-100 dark:bg-zinc-800 text-xs px-3 py-2.5 rounded-lg border border-transparent outline-none pl-9 focus:border-indigo-500 transition-all font-semibold"
                  >
                    <option value="all">北區 + 中區全部監理所</option>
                    {TRACKED_MOTOR_VEHICLE_OFFICES.map(o => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Station select filters */}
              {selectedOffice && (
                <div className="animate-fade-in">
                  <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 block mb-1 text-left">
                    第二所屬分站過濾
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-3 flex items-center text-zinc-400 pointer-events-none">
                      <MapPin size={14} />
                    </div>
                    <select
                      value={filters.stationId}
                      onChange={(e) => setFilters(prev => ({ ...prev, stationId: e.target.value }))}
                      className="w-full bg-zinc-100 dark:bg-zinc-800 text-xs px-3 py-2.5 rounded-lg border border-transparent outline-none pl-9 focus:border-indigo-500 transition-all font-semibold"
                    >
                      <option value="all">全轄下分站</option>
                      {selectedOffice.stations.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Price range filters limit slider */}
              <div>
                <div className="flex justify-between text-xs font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  <span>選號規費預算上限</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-mono">NT$ {maxPrice.toLocaleString()} 元</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="3000"
                  step="1000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[9px] text-zinc-400 mt-1 font-semibold">
                  <span>1,000 元 (普通)</span>
                  <span>2,000 元 (特選)</span>
                  <span>3,000 元 (頂標/鐵支)</span>
                </div>
              </div>

              {/* Trigger Single-Point instant fetch */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  disabled={isTriggeringCrawl || filters.officeId === 'all'}
                  onClick={handleManualCrawl}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all shadow-xs ${
                    filters.officeId === 'all'
                      ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800/50 dark:text-zinc-600 cursor-not-allowed'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200'
                  }`}
                >
                  <RefreshCw size={12} className={isTriggeringCrawl ? "animate-spin" : ""} />
                  {isTriggeringCrawl ? '同步監理網中...' : '這站給我查一下！'}
                </button>
                <p className="text-[10px] text-zinc-400 text-center mt-1.5">
                  監控範圍限定為臺北區與臺中區；單站觸發會沿用非電能自小客車新式車牌條件。
                </p>
              </div>

            </div>

          </div>

          {/* Bookmarks saved locally panel */}
          {bookmarked.length > 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/70 dark:border-zinc-800 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                <h4 className="text-xs font-extrabold uppercase text-zinc-800 dark:text-zinc-300 flex items-center gap-1.5 tracking-wider">
                  <Heart size={12} className="text-rose-500 fill-current" />
                  我的追蹤車牌 ({bookmarked.length})
                </h4>
                <button 
                  onClick={removeAllBookmarks}
                  className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                  title="全部清空"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                {bookmarked.map(plate => (
                  <div 
                    key={plate.id}
                    onClick={() => setFilters(prev => ({ ...prev, query: plate.number }))}
                    className="flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-1 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-md cursor-pointer border border-zinc-200/30 text-zinc-800 dark:text-zinc-200 group/item"
                    title="點擊精確鎖定"
                  >
                    <span>{plate.number}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(plate);
                      }}
                      className="text-zinc-400 hover:text-rose-500 ml-0.5"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </aside>

        {/* Right Tab Content Container */}
        <section className="grow flex flex-col gap-5">
          
          {/* Navigation Bar Selector */}
          <div className="flex bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 p-1 rounded-xl shadow-xs shrink-0 select-none">
            <button
              onClick={() => setActiveTab('plates')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'plates'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
              }`}
            >
              <Car size={14} />
              <span>現行可選普通選號 ({filteredCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('terminal')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'terminal'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
              }`}
            >
              <TerminalIcon size={14} />
              <span>爬網終端日誌 (Live Logs)</span>
              {status.isRunning && (
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'stats'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
              }`}
            >
              <BarChart3 size={14} />
              <span>車牌統計分析</span>
            </button>
            <button
              onClick={() => setActiveTab('blueprint')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'blueprint'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-300'
              }`}
            >
              <BookOpen size={14} />
              <span>架構技術藍圖</span>
            </button>
          </div>

          {/* Tab 1: Licenses Plate Board View Grid */}
          {activeTab === 'plates' && (
            <div className="space-y-4 animate-fade-in">
              
              {/* Feature Pill Select Multi-filter */}
              <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <span className="font-bold text-zinc-500 dark:text-zinc-400">特定車牌特徵過濾：</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'iron', label: '頂標鐵支 (8888)' },
                    { id: 'triple', label: '三連字 (111x)' },
                    { id: 'twin-pair', label: '對仗對子 (5566)' },
                    { id: 'palindrome', label: '鏡像對稱 (1221)' },
                    { id: 'consecutive', label: '步步高升 (1234)' },
                    { id: 'increasing', label: '順水遞增 (2468)' }
                  ].map(badge => {
                    const isSelected = filters.categories?.includes(badge.id as PlateCategory);
                    return (
                      <button
                        key={badge.id}
                        onClick={() => handleCategoryToggle(badge.id as PlateCategory)}
                        className={`px-3 py-1.5 rounded-full font-bold transition-all ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                        }`}
                      >
                        {badge.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Plate Grid Loop */}
              {loading ? (
                <div className="py-20 flex flex-col justify-center items-center gap-3">
                  <RefreshCw className="animate-spin text-zinc-400" size={32} />
                  <p className="text-sm font-semibold text-zinc-500">正在串接本地 active 資料庫並完成比對過濾...</p>
                </div>
              ) : plates.length === 0 ? (
                <div className="p-16 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/60 dark:border-zinc-800 flex flex-col items-center justify-center gap-2">
                  <AlertCircle size={40} className="text-zinc-300 dark:text-zinc-700" />
                  <h4 className="font-bold text-zinc-800 dark:text-zinc-200">未找到符合條件的普通自選車牌</h4>
                  <p className="text-xs text-zinc-400 max-w-sm">
                    當前篩選排除了包含 "{filters.excludeDigits}" 號，或是預算與臺北區/臺中區監理所不符。請嘗試放寬模糊欄位，或開啟右上方輪詢持續追蹤目標區域新上架車牌。
                  </p>
                </div>
              ) : (
                <motion.div 
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
                >
                  <AnimatePresence>
                    {plates.map(plate => (
                      <motion.div
                        key={plate.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <LicensePlate
                          plate={plate}
                          onToggleBookmark={toggleBookmark}
                          isBookmarked={bookmarked.some(b => b.id === plate.id)}
                          onReserve={openReservation}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}

            </div>
          )}

          {/* Tab 2: Code Scraper Blueprint View */}
          {activeTab === 'blueprint' && (
            <ScraperBlueprint />
          )}

          {/* Tab 3: Dev Log Scraper Terminal Terminal View */}
          {activeTab === 'terminal' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-zinc-900 border border-zinc-950 rounded-2xl shadow-2xl p-5 font-mono text-xs flex flex-col h-[520px]">
                
                {/* Simulated Web Terminal Header bar */}
                <div className="flex items-center justify-between pb-3.5 border-b border-zinc-800 mb-4 text-zinc-400 select-none">
                  <div className="flex items-center gap-2">
                    <span className="flex gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                    </span>
                    <span className="font-bold text-[11px] uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                      <TerminalIcon size={12} />
                      MVDIS Node Scraper Core Terminal Console [live status]
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-zinc-500 font-bold bg-zinc-850 px-2 py-0.5 rounded">
                      SESSION ACTIVE: YES
                    </span>
                    <button
                      onClick={fetchScraperLogsAndStatus}
                      className="hover:text-white cursor-pointer"
                      title="刷新日誌"
                    >
                      <RefreshCw size={13} className={logsLoading ? "animate-spin" : ""} />
                    </button>
                  </div>
                </div>

                {/* Simulated Web Terminal Line loop */}
                <div className="grow overflow-y-auto space-y-2 pr-1 select-text scrollbar-thin scrollbar-thumb-zinc-800">
                  {logs.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-zinc-600">
                      <span>當前無傳輸封包。請啟動右上方背景主動輪詢模組...</span>
                    </div>
                  ) : (
                    logs.map(log => {
                      let color = 'text-zinc-300';
                      let sourceBg = 'bg-zinc-800/80 text-zinc-400';
                      if (log.level === 'error') {
                        color = 'text-rose-400 font-bold';
                        sourceBg = 'bg-rose-950 text-rose-300 border border-rose-900';
                      } else if (log.level === 'success') {
                        color = 'text-emerald-400';
                        sourceBg = 'bg-emerald-950 text-emerald-300 border border-emerald-900';
                      } else if (log.level === 'warn') {
                        color = 'text-amber-400 font-medium';
                        sourceBg = 'bg-amber-950 text-amber-300 border border-amber-900';
                      }

                      return (
                        <div key={log.id} className="leading-relaxed hover:bg-zinc-850/50 p-1 rounded transition-colors flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3">
                          <span className="text-zinc-500 text-[10px] shrink-0 font-light select-none pt-0.5">
                            [{new Date(log.timestamp).toLocaleTimeString()}]
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-bold shrink-0 text-center select-none ${sourceBg}`}>
                            {log.source}
                          </span>
                          <span className={`${color} font-mono break-all`}>
                            {log.message}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Statistical distribution view */}
          {activeTab === 'stats' && stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
              
              {/* Category Statistics Bento Card */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
                <h3 className="font-extrabold text-xs uppercase text-zinc-400 tracking-wider mb-4 flex items-center gap-1.5">
                  <Tag size={13} className="text-indigo-500" />
                  大眾車牌特徵分類比重
                </h3>
                
                <div className="space-y-4">
                  {[
                    { id: 'iron', label: '頂標鐵支 (AAAA)', color: 'bg-red-500' },
                    { id: 'triple', label: '三連發 (AAAB)', color: 'bg-orange-500' },
                    { id: 'twin-pair', label: '步步雙對 (AABB/ABAB)', color: 'bg-purple-500' },
                    { id: 'palindrome', label: '對稱對聯 (ABBA)', color: 'bg-blue-500' },
                    { id: 'consecutive', label: '步步高升連號 (1234)', color: 'bg-emerald-500' },
                    { id: 'increasing', label: '順水推舟遞增 (1357)', color: 'bg-cyan-500' },
                    { id: 'ordinary', label: '普通普通選號', color: 'bg-zinc-400' }
                  ].map(cat => {
                    const count = stats.categories[cat.id] || 0;
                    const pct = status.inMemoryCount ? ((count / status.inMemoryCount) * 100).toFixed(1) : '0';
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          <span>{cat.label}</span>
                          <span className="font-mono">{count} 筆 ({pct}%)</span>
                        </div>
                        <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                          <div className={`h-full ${cat.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Regional Count Statistics Bento Card */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
                <h3 className="font-extrabold text-xs uppercase text-zinc-400 tracking-wider mb-4 flex items-center gap-1.5">
                  <Building size={13} className="text-emerald-500" />
                  各大監理所車牌覆蓋量
                </h3>

                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {Object.entries(stats.offices).map(([name, count]: [any, any]) => {
                    const maxCount = Math.max(...(Object.values(stats.offices) as number[]));
                    const widthPct = maxCount ? ((count / maxCount) * 100).toFixed(0) : '0';
                    return (
                      <div key={name} className="flex items-center gap-3">
                        <span className="w-28 text-xs font-semibold text-zinc-600 dark:text-zinc-400 truncate text-left">
                          {name}
                        </span>
                        <div className="grow bg-zinc-100 dark:bg-zinc-800 h-6 rounded-md overflow-hidden relative flex items-center pl-2">
                          <div 
                            className="absolute top-0 bottom-0 left-0 bg-emerald-500/15 dark:bg-emerald-500/10 border-r-2 border-emerald-500 transition-all duration-500" 
                            style={{ width: `${widthPct}%` }} 
                          />
                          <span className="text-xs font-mono font-bold text-zinc-800 dark:text-emerald-400 relative z-10">
                            {count} 筆
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

        </section>

      </main>

      {/* Reservation Dialog Modal popup */}
      <AnimatePresence>
        {reservingPlate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => !isReserved && setReservingPlate(null)}
              className="absolute inset-0 bg-black"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative overflow-hidden z-10"
            >
              
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

              <h3 className="text-lg font-black text-zinc-950 dark:text-white mb-2 text-left">
                模擬預留與直達車牌比對預訂
              </h3>
              
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-5 leading-relaxed text-left">
                在實際生產系統中，比對到心儀號碼後，系統可以用 Playwright Headless 網頁驅動直接加載，
                帶入您的身分證號、汽車車身號，於第一秒送出選號防止他人搶註。
              </p>

              {/* Plate Illustration Box */}
              <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl p-4 border border-zinc-100 dark:border-zinc-800 flex justify-center mb-5">
                <div className="w-full max-w-[240px] bg-white text-zinc-900 rounded-lg border-2 border-zinc-900 p-2 relative flex flex-col justify-between shadow-xs aspect-[5/2]">
                  <div className="text-[8px] font-extrabold tracking-[0.25em] text-zinc-500 text-center uppercase border-b border-zinc-200 pb-0.5">
                    普通自小客車
                  </div>
                  <div className="text-2.5xl font-mono font-black text-center text-zinc-950 tracking-wider">
                    {reservingPlate.number}
                  </div>
                  <div className="text-[7.5px] text-zinc-400 text-center font-bold font-sans">
                    {reservingPlate.officeName} &bull; {reservingPlate.stationName}
                  </div>
                </div>
              </div>

              {/* Price details */}
              <div className="space-y-2.5 text-xs mb-6 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                <div className="flex justify-between font-semibold">
                  <span className="text-zinc-500">規費用途</span>
                  <span>選號登記規費</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-zinc-500">法定規費</span>
                  <span className="text-zinc-900 dark:text-white font-mono">NT$ {reservingPlate.price.toLocaleString()} 元</span>
                </div>
                <div className="flex justify-between font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                  <span>合計應繳</span>
                  <span className="font-mono">NT$ {reservingPlate.price.toLocaleString()} 元</span>
                </div>
              </div>

              {/* Action Rows */}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={isReserved}
                  onClick={() => setReservingPlate(null)}
                  className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all"
                >
                  取消取消
                </button>
                <button
                  type="button"
                  disabled={isReserved}
                  onClick={confirmReservation}
                  className="flex-1 py-2.5 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 text-white rounded-xl text-xs font-bold transition-all relative flex items-center justify-center gap-1.5"
                >
                  {isReserved ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" />
                      <span>正在預留鎖定...</span>
                    </>
                  ) : (
                    <span>確定模擬預訂</span>
                  )}
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer footer information credit */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6 px-4 bg-white dark:bg-zinc-950 text-center select-none">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-zinc-400">
          <p className="font-semibold">
            台灣公路監理選號自主化分析 ‧ 首選實戰架構平台
          </p>
          <p className="font-mono text-[10px]">
            © {new Date().getFullYear()} Taiwan Plate Query Intelligence Engine
          </p>
        </div>
      </footer>

    </div>
  );
}
