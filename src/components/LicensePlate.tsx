/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Plate, PlateCategory } from '../types';
import { Award, Fuel, MapPin, Tag } from 'lucide-react';

interface LicensePlateProps {
  plate: Plate;
  onReserve?: (plate: Plate) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (plate: Plate) => void;
}

export const LicensePlate: React.FC<LicensePlateProps> = ({
  plate,
  onReserve,
  isBookmarked,
  onToggleBookmark
}) => {
  // Get label and color for category
  const getCategoryLabel = (cat: PlateCategory) => {
    switch (cat) {
      case 'iron': return { text: '頂級鐵支', bg: 'bg-red-500 text-white', border: 'border-red-600' };
      case 'triple': return { text: '三連發', bg: 'bg-orange-500 text-white', border: 'border-orange-600' };
      case 'twin-pair': return { text: '步步雙對', bg: 'bg-purple-500 text-white', border: 'border-purple-600' };
      case 'palindrome': return { text: '鏡像對稱', bg: 'bg-blue-500 text-white', border: 'border-blue-600' };
      case 'consecutive': return { text: '步步高升', bg: 'bg-emerald-500 text-white', border: 'border-emerald-600' };
      case 'increasing': return { text: '順利遞增', bg: 'bg-cyan-500 text-white', border: 'border-cyan-600' };
      default: return { text: '一般選號', bg: 'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300', border: 'border-gray-200 dark:border-zinc-700' };
    }
  };

  const catDetails = getCategoryLabel(plate.category);

  return (
    <div className="relative group bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
      {/* Background shadow glow */}
      <div className="absolute inset-0 bg-linear-to-tr from-cyan-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Top row: Badges and Actions */}
      <div className="flex items-center justify-between gap-2 mb-4 z-10">
        <div className="flex flex-wrap gap-1.5">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wider ${catDetails.bg}`}>
            {catDetails.text}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50">
            <Tag size={10} />
            NT$ {plate.price.toLocaleString()} 元
          </span>
        </div>

        {/* Bookmark heart toggle */}
        <button
          onClick={() => onToggleBookmark?.(plate)}
          className={`p-1.5 rounded-full transition-colors ${
            isBookmarked 
              ? 'bg-rose-50 text-rose-500 dark:bg-rose-950/50' 
              : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800'
          }`}
          title={isBookmarked ? "取消收藏" : "加入收藏"}
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>

      {/* Vehicle Plate Illustration Card */}
      <div className="my-2 p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl flex justify-center items-center select-none z-10">
        {/* Authentic TW Plate Canvas Box */}
        <div className="w-full max-w-[280px] bg-white text-zinc-900 rounded-lg border-3 border-zinc-900 dark:border-zinc-950 p-2 relative flex flex-col justify-between shadow-xs aspect-[5/2]">
          {/* Embossed inner border */}
          <div className="absolute inset-0.5 border border-zinc-900/10 rounded-md pointer-events-none" />

          {/* Top Office Title in authentic styling */}
          <div className="text-[9px] font-extrabold tracking-[0.25em] text-zinc-600 text-center uppercase border-b border-zinc-300 pb-0.5 select-none font-sans">
            普通自小客車
          </div>

          {/* Plate Number digits */}
          <div className="flex items-center justify-center grow font-mono text-3xl md:text-3.5xl font-black tracking-wide text-zinc-950 py-1 font-sans">
            <span className="tracking-tight">{plate.prefix}</span>
            <span className="mx-1.5 text-zinc-400 font-normal">-</span>
            <span className="tracking-widest">{plate.digits}</span>
          </div>

          {/* Embossed Screw heads in corner */}
          <div className="absolute top-1.5 left-3 w-1.5 h-1.5 bg-zinc-300 rounded-full border border-zinc-400 flex items-center justify-center">
            <div className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
          </div>
          <div className="absolute top-1.5 right-3 w-1.5 h-1.5 bg-zinc-300 rounded-full border border-zinc-400 flex items-center justify-center">
            <div className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
          </div>
        </div>
      </div>

      {/* Footer Meta Row */}
      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 z-10">
        <div className="flex items-center gap-1">
          <MapPin size={12} className="text-zinc-400 shrink-0" />
          <span className="truncate" title={`${plate.officeName} / ${plate.stationName}`}>
            {plate.officeName} &bull; <span className="font-medium text-zinc-700 dark:text-zinc-300">{plate.stationName}</span>
          </span>
        </div>
        <div className="flex items-center justify-between mt-1 pt-1">
          <span className="text-[10px] text-zinc-400">
            抓取於 1 分鐘前
          </span>
          <button
            onClick={() => onReserve?.(plate)}
            className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 text-[11px] font-semibold rounded-md transition-colors"
          >
            模擬前往預約
          </button>
        </div>
      </div>
    </div>
  );
};
