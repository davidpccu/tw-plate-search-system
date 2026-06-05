/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Station {
  id: string;
  name: string;
  code: string;
}

export interface Office {
  id: string;
  name: string;
  code: string;
  stations: Station[];
}

export type PlateCategory = 'iron' | 'triple' | 'twin-pair' | 'palindrome' | 'consecutive' | 'increasing' | 'ordinary';

export interface Plate {
  id: string;
  number: string;      // e.g. "BMY-8888"
  prefix: string;      // e.g. "BMY"
  digits: string;      // e.g. "8888"
  officeId: string;
  officeName: string;
  stationId: string;
  stationName: string;
  price: number;       // standard pick price, e.g. 3000 (Cat 1/Iron), 2000 (Cat 2), 1000 (Cat 3 / General)
  category: PlateCategory;
  status: 'available' | 'sold';
  foundAt: string;     // ISO Timestamp
}

export interface ScraperLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  source: 'proxy' | 'captcha' | 'http' | 'parser' | 'db';
}

export interface SearchFilters {
  query: string;
  excludeDigits: string; // e.g. "4"
  categories: PlateCategory[];
  officeId: string; // "all" or specific Office ID
  stationId: string; // "all" or specific Station ID
  maxPrice: number; // e.g. 3000
}

export interface ScraperStatus {
  isRunning: boolean;
  lastRunTime: string | null;
  totalScraped: number;
  captchaSuccessRate: number; // e.g. 92.5
  successCount: number;
  failCount: number;
}
