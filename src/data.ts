/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Office, Plate, PlateCategory } from './types';

export const MVDIS_PICK_NO_URL = 'https://www.mvdis.gov.tw/m3-emv-plate/webpickno/queryPickNo';

export const TARGET_OFFICE_IDS = ['taipei-area', 'taichung-area'] as const;

export const TARGET_PLATE_PROFILE = {
  vehicleType: '汽車 / 自小客車',
  energyType: '非電能',
  plateStyle: '新式車牌',
  queryScope: '臺北區 + 臺中區監理所',
  plateFormat: 'ABC-1234',
} as const;

export const MOTOR_VEHICLE_OFFICES: Office[] = [
  {
    id: 'taipei-city',
    name: '臺北市區監理所',
    code: 'A',
    stations: [
      { id: 'tp-main', name: '監理所本部(松山)', code: '01' },
      { id: 'tp-shilin', name: '士林監理站', code: '02' },
      { id: 'tp-keelung', name: '基隆監理站', code: '03' },
      { id: 'tp-kinmen', name: '金門監理站', code: '04' }
    ]
  },
  {
    id: 'taipei-area',
    name: '臺北區監理所',
    code: 'B',
    stations: [
      { id: 'tpa-main', name: '監理所本部(樹林)', code: '11' },
      { id: 'tpa-banqiao', name: '板橋監理站', code: '12' },
      { id: 'tpa-luzhou', name: '蘆洲監理站', code: '13' },
      { id: 'tpa-yilan', name: '宜蘭監理站', code: '14' },
      { id: 'tpa-hualien', name: '花蓮監理站', code: '15' }
    ]
  },
  {
    id: 'taichung-area',
    name: '臺中區監理所',
    code: 'D',
    stations: [
      { id: 'tc-main', name: '監理所本部(大肚)', code: '31' },
      { id: 'tc-city', name: '臺中市監理站', code: '32' },
      { id: 'tc-beitun', name: '北屯監理站', code: '33' },
      { id: 'tc-changhua', name: '彰化監理站', code: '34' },
      { id: 'tc-nantou', name: '南投監理站', code: '35' }
    ]
  }
];

export const TRACKED_MOTOR_VEHICLE_OFFICES = MOTOR_VEHICLE_OFFICES.filter(office =>
  (TARGET_OFFICE_IDS as readonly string[]).includes(office.id)
);

export function isTrackedOfficeId(officeId: string): boolean {
  return (TARGET_OFFICE_IDS as readonly string[]).includes(officeId);
}

export function isNewStylePassengerPlateNumber(plateNumber: string): boolean {
  return /^[A-Z]{3}-\d{4}$/.test(plateNumber);
}

// Helper to determine plate category and base cost
export function analyzePlateNumber(digits: string): { category: PlateCategory; price: number } {
  const d0 = digits[0];
  const d1 = digits[1];
  const d2 = digits[2];
  const d3 = digits[3];

  // 1. "Iron" (鐵支) - Cat 1, Bid-only or 3000 base
  if (d0 === d1 && d1 === d2 && d2 === d3) {
    return { category: 'iron', price: 3000 };
  }

  // 2. Triplets (三連) - e.g. 111x (but not 4-digit same), or ending with x888
  if ((d0 === d1 && d1 === d2) || (d1 === d2 && d2 === d3)) {
    return { category: 'triple', price: 2000 };
  }

  // 3. Consecutive (步步高升連號) - e.g. 1234, 5678, 2345
  const n0 = parseInt(d0, 10);
  const n1 = parseInt(d1, 10);
  const n2 = parseInt(d2, 10);
  const n3 = parseInt(d3, 10);
  if (n1 === n0 + 1 && n2 === n1 + 1 && n3 === n2 + 1) {
    return { category: 'consecutive', price: 2000 };
  }

  // 4. Twin-pair (對子) - e.g. 5566, 1122, 5588
  if (d0 === d1 && d2 === d3 && d0 !== d2) {
    return { category: 'twin-pair', price: 2000 };
  }
  if (d0 === d2 && d1 === d3 && d0 !== d1) {
    // ABAB pattern (e.g. 5656, 1212)
    return { category: 'twin-pair', price: 2000 };
  }

  // 5. Palindrome (回文/對稱) - e.g. 1221, 5885, 9669
  if (d0 === d3 && d1 === d2) {
    return { category: 'palindrome', price: 2000 };
  }

  // 6. Increasing Sequence (遞增型) - e.g. 1357, 2468, 1589
  if (n1 > n0 && n2 > n1 && n3 > n2) {
    return { category: 'increasing', price: 1000 };
  }

  return { category: 'ordinary', price: 1000 };
}

// Prefix series list
const LETTER_SERIES = [
  'CAA', 'CAB', 'CAC', 'CAD', 'CAE', 'CAF', 'CAG', 'CAH', 'CAJ', 'CAK',
  'CAL', 'CAM', 'CAN', 'CAP', 'CAQ', 'CAR', 'CAS', 'CAT', 'CAU', 'CAV',
  'CAW', 'CAX', 'CAY', 'CAZ', 'CBA', 'CBB', 'CBC', 'CBD', 'CBE', 'CBF',
  'CBG', 'CBH', 'CBJ', 'CBK', 'CBL', 'CBM', 'CBN', 'CBP', 'CBQ', 'CBR'
];

// Generate dynamic plate
export function generateRandomPlate(officeId?: string, stationId?: string): Plate {
  const officePool = TRACKED_MOTOR_VEHICLE_OFFICES;
  const office = officeId
    ? officePool.find(o => o.id === officeId)
    : officePool[Math.floor(Math.random() * officePool.length)];

  const realOffice = office || officePool[0];
  const station = stationId
    ? realOffice.stations.find(s => s.id === stationId)
    : realOffice.stations[Math.floor(Math.random() * realOffice.stations.length)];
  
  const realStation = station || realOffice.stations[0];

  const prefix = LETTER_SERIES[Math.floor(Math.random() * LETTER_SERIES.length)];
  
  // Decide what pattern to generate to keep data interesting
  const r = Math.random();
  let digits = '';
  if (r < 0.03) {
    // Iron (铁支)
    const d = Math.floor(Math.random() * 9) + 1; // 1-9
    digits = `${d}${d}${d}${d}`;
  } else if (r < 0.1) {
    // Twin Pair
    const d1 = Math.floor(Math.random() * 9) + 1;
    let d2 = Math.floor(Math.random() * 10);
    while (d1 === d2) d2 = Math.floor(Math.random() * 10);
    digits = Math.random() > 0.5 ? `${d1}${d1}${d2}${d2}` : `${d1}${d2}${d1}${d2}`;
  } else if (r < 0.18) {
    // Palindrome
    const d1 = Math.floor(Math.random() * 9) + 1;
    const d2 = Math.floor(Math.random() * 10);
    digits = `${d1}${d2}${d2}${d1}`;
  } else if (r < 0.23) {
    // Consecutive
    const s = Math.floor(Math.random() * 6) + 1; // starts at 1-6
    digits = `${s}${s+1}${s+2}${s+3}`;
  } else if (r < 0.35) {
    // General numeric without specific rare features but ends nicely
    const end = [6, 8, 9, 7][Math.floor(Math.random() * 4)];
    const d = () => Math.floor(Math.random() * 10);
    digits = `${d()}${d()}${d()}${end}`;
  } else {
    // Pure random
    const d = () => Math.floor(Math.random() * 10);
    digits = `${d()}${d()}${d()}${d()}`;
  }

  // Ensure compliance with general selection (no 4-digits with total '4' etc if custom, but raw list can have some 4s to allow testing the 'exclude 4' filter)
  const analysis = analyzePlateNumber(digits);

  return {
    id: `${prefix}-${digits}`,
    number: `${prefix}-${digits}`,
    prefix,
    digits,
    officeId: realOffice.id,
    officeName: realOffice.name,
    stationId: realStation.id,
    stationName: realStation.name,
    price: analysis.price,
    category: analysis.category,
    status: 'available',
    foundAt: new Date(Date.now() - Math.random() * 86400000 * 3).toISOString() // found in last 3 days
  };
}

// Generate base set of plates
export function generateInitialPlates(count: number = 250): Plate[] {
  const plates: Plate[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < count; i++) {
    const p = generateRandomPlate();
    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      plates.push(p);
    }
  }
  return plates;
}
