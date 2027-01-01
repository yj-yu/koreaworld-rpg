// Live Seoul Peak Transit Crowding & Korea National Port-Freight / KTX-SRT Logistics Engine.
// Reads existing repository datasets read-only without modifying browser client files:
//   - public/data/seoul-metro-hours.json (OA-12252 KOGL type 1 card taps across 305 stations, measured: true)
//   - public/data/port-freight.json (OSM/ODbL 7 Busan terminal footprints totaling 911 ha + 31 ICs, measured: false)
//   - research/nationsim/data/regional_rail.json (21 lines, 8 KTX/SRT corridors, 371 stations, assumed 170 km/h, measured: false)
//
// Honest scientific provenance:
//   - seoul-metro-hours.json provides measured station card tap counts (measured: true), NOT train-car seat capacity.
//   - port-freight.json provides OSM terminal area footprints (ha) and motorway ICs, NOT TEU or cargo tonnage.
//   - regional_rail.json provides operator line sequences and OSM/approx coordinates, NOT ridership or seat capacity.
//   - All crowding %, port throughput/dwell indices, rail reliability/delay, and supply-chain resilience outputs
//     carry estimated: true and synthetic elasticity parameters are explicitly marked measured: false.
//
// Pure Node 22 ESM, zero external dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEOUL_GU_NAMES } from './social-problems-live.mjs';
import { SEOUL_GU_CODES } from './epidemiology-live.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const TRANSIT_LOGISTICS_SCHEMA = 'koop-transit-logistics-live-v1';
export const TRANSIT_LOGISTICS_DISCLAIMER =
  'Live Seoul peak subway/bus crowding %, transit delays, Busan port freight throughput/dwell indices, KTX/SRT reliability, and national supply-chain resilience indices are policy- and shock-coupled model estimates anchored to static OA-12252 station tap counts, OSM Busan terminal footprints, and operator rail topology, not live Seoul Metro train-car sensors, Busan Port Authority TEU telemetry, Korail dispatch logs, or official forecasts.';

export const SEOUL_METRO_DATASET_META = Object.freeze({
  stationCount: 305,
  systemDailyTaps: 11356836,
  ym: '202611',
  agency: 'Seoul Open Data Plaza (OA-12252, KOGL type 1)',
  source: 'public/data/seoul-metro-hours.json (lines 1 to 9 daily mean hourly card taps)',
  measured: true,
  crowdingConversionMeasured: false,
  note: 'Card tap counts are measured; conversion from peak tap volume to train-car crowding % and bus crowding % is a synthetic capacity proxy (measured: false).',
});

export const PORT_FREIGHT_DATASET_META = Object.freeze({
  terminalCount: 7,
  clusterCount: 3,
  totalAreaHa: 911,
  icCount: 31,
  agency: 'OpenStreetMap contributors (ODbL)',
  source: 'public/data/port-freight.json (7 Busan port terminals >= 10 ha + 31 motorway interchange anchors)',
  measured: false,
  note: 'OSM terminal footprints (ha) and motorway ICs only; no measured TEU or cargo tonnage. Port throughput index (base 100) and container dwell days are synthetic logistics proxies.',
});

export const REGIONAL_RAIL_DATASET_META = Object.freeze({
  lineCount: 21,
  ktxCorridorCount: 8,
  regionalLineCount: 13,
  stationCount: 371,
  trackDetourFactor: 1.15,
  assumedKtxSpeedKmh: 170.0,
  agency: 'Korail / SR / Regional Metro Operators + OpenStreetMap (ODbL-1.0)',
  source: 'research/nationsim/data/regional_rail.json (schema nationsim-regional-rail/1)',
  measured: false,
  note: 'Operator station order is factual; coordinates are OSM/approx and speed (170 km/h), ridership weights, reliability %, and delay minutes are synthetic model parameters.',
});

export const TRANSIT_MODEL_PARAMS = Object.freeze({
  baseBusCrowdingPct: 116.0,
  baseSeoulDelayMin: 3.4,
  basePortThroughputIndex: 100.0,
  basePortDwellDays: 3.2,
  baseKtxReliabilityPct: 96.4,
  baseKtxDelayMin: 2.1,
  baseFreightCostIndex: 100.0,
  baseBacklogIndex: 10.0,
  emaAlphaTransit: 0.55,
  emaAlphaLogistics: 0.52,
  measured: false,
  note: 'Crowding % normalization, WFH/transit/SOC policy elasticities, strike/port-disruption/weather sensitivities, and resilience weights are synthetic model parameters.',
});

const SEOUL_GU_SET = new Set(SEOUL_GU_NAMES);
const SEOUL_GU_CODE_SET = new Set(SEOUL_GU_CODES);
const FORBIDDEN_OBJECT_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

// Curated 12 major Seoul transfer hubs verified in public/data/seoul-metro-hours.json
// [stationName, guCode, guName, fallbackDailyTaps, fallbackAmPeak, fallbackPmPeak, fallbackMaxHourTaps, fallbackPeakHour]
const HUB_SPECS = Object.freeze([
  ['서울역', '11140', '중구', 259352, 37080, 47443, 24885, 18],
  ['잠실', '11710', '송파구', 202612, 23378, 38550, 20960, 18],
  ['가산디지털단지', '11545', '금천구', 114432, 27515, 28002, 19517, 8],
  ['홍대입구', '11440', '마포구', 190018, 12705, 34955, 18559, 18],
  ['강남', '11680', '강남구', 152760, 19207, 30047, 16610, 18],
  ['고속터미널', '11650', '서초구', 178823, 14516, 31314, 16060, 17],
  ['여의도', '11560', '영등포구', 116189, 26471, 27610, 14712, 8],
  ['선릉', '11680', '강남구', 128503, 21770, 26737, 15046, 8],
  ['사당', '11590', '동작구', 140162, 17679, 26432, 14751, 18],
  ['시청', '11140', '중구', 109793, 20684, 23359, 15152, 8],
  ['성수', '11200', '성동구', 122643, 12940, 25269, 13832, 18],
  ['구로디지털단지', '11530', '구로구', 109576, 21160, 20588, 13597, 8],
]);

// 3 Busan port clusters from public/data/port-freight.json (port_idx 0, 1, 2)
const PORT_CLUSTER_META = Object.freeze([
  { id: 'busan_new_port', portIdx: 0, nameKo: '부산신항', nameEn: 'Busan New Port', fallbackAreaHa: 710, fallbackTerminalCount: 3 },
  { id: 'busan_north_port', portIdx: 1, nameKo: '부산북항', nameEn: 'Busan North Port', fallbackAreaHa: 70, fallbackTerminalCount: 1 },
  { id: 'busan_gamman_sinseondae', portIdx: 2, nameKo: '감만, 신선대', nameEn: 'Gamman and Sinseondae', fallbackAreaHa: 131, fallbackTerminalCount: 3 },
]);

// 8 KTX/SRT trunk corridors from research/nationsim/data/regional_rail.json
// [id, nameKo, nameEn, fallbackOrigin, fallbackDest, fallbackStops, fallbackLengthKm, trunkWeight, regions]
const KTX_CORRIDOR_META = Object.freeze([
  ['ktx-gyeongbu', 'KTX 경부선', 'KTX Gyeongbu', '서울역', '부산역', 10, 451.9, 0.24, ['서울', '경기', '충남', '충북', '대전', '경북', '대구', '울산', '부산']],
  ['srt-gyeongbu', 'SRT 경부선', 'SRT Gyeongbu', '수서', '부산역', 11, 438.2, 0.16, ['서울', '경기', '충남', '충북', '대전', '경북', '대구', '울산', '부산']],
  ['ktx-honam', 'KTX 호남선', 'KTX Honam', '용산', '목포', 10, 394.7, 0.14, ['서울', '경기', '충남', '충북', '전북', '광주', '전남']],
  ['srt-honam', 'SRT 호남선', 'SRT Honam', '수서', '목포', 11, 384.1, 0.11, ['서울', '경기', '충남', '충북', '전북', '광주', '전남']],
  ['ktx-jeolla', 'KTX 전라선', 'KTX Jeolla', '용산', '여수엑스포', 10, 409.7, 0.10, ['서울', '경기', '충남', '전북', '전남']],
  ['ktx-gyeongjeon', 'KTX 경전선', 'KTX Gyeongjeon', '서울역', '진주', 13, 456.8, 0.10, ['서울', '경기', '대전', '대구', '경남']],
  ['ktx-gangneung', 'KTX 강릉선', 'KTX Gangneung', '서울역', '강릉', 6, 211.6, 0.08, ['서울', '경기', '강원']],
  ['ktx-jungang', 'KTX 중앙선', 'KTX Jungang', '청량리', '안동', 6, 225.5, 0.07, ['서울', '경기', '강원', '충북', '경북']],
]);

const SIDO_EN_TO_SHORT = Object.freeze({
  seoul: '서울',
  busan: '부산',
  daegu: '대구',
  incheon: '인천',
  gwangju: '광주',
  daejeon: '대전',
  ulsan: '울산',
  sejong: '세종',
  gyeonggi: '경기',
  gangwon: '강원',
  chungbuk: '충북',
  chungnam: '충남',
  jeonbuk: '전북',
  jeonnam: '전남',
  gyeongbuk: '경북',
  gyeongnam: '경남',
  jeju: '제주',
});

const SIDO_SHORT_SET = new Set(Object.values(SIDO_EN_TO_SHORT));

const SIDO_FULL_TO_SHORT = Object.freeze({
  서울특별시: '서울',
  부산광역시: '부산',
  대구광역시: '대구',
  인천광역시: '인천',
  광주광역시: '광주',
  대전광역시: '대전',
  울산광역시: '울산',
  세종특별자치시: '세종',
  경기도: '경기',
  강원특별자치도: '강원',
  강원도: '강원',
  충청북도: '충북',
  충청남도: '충남',
  전북특별자치도: '전북',
  전라북도: '전북',
  전라남도: '전남',
  경상북도: '경북',
  경상남도: '경남',
  제주특별자치도: '제주',
  제주도: '제주',
});

function resolveSidoShort(token) {
  if (!token) return '';
  if (SIDO_SHORT_SET.has(token)) return token;
  if (Object.hasOwn(SIDO_FULL_TO_SHORT, token)) return SIDO_FULL_TO_SHORT[token];
  const low = token.toLowerCase();
  if (Object.hasOwn(SIDO_EN_TO_SHORT, low)) return SIDO_EN_TO_SHORT[low];
  const stripped = token.replace(/(?:특별시|광역시|특별자치시|특별자치도|도)$/, '');
  if (stripped && SIDO_SHORT_SET.has(stripped)) return stripped;
  return '';
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return cleanZero(lo);
  return cleanZero(v < lo ? lo : v > hi ? hi : v);
}

function finiteOr(v, fallback) {
  if (typeof v === 'number') return Number.isFinite(v) ? cleanZero(v) : cleanZero(fallback);
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return cleanZero(fallback);
    const n = Number(s);
    return Number.isFinite(n) ? cleanZero(n) : cleanZero(fallback);
  }
  return cleanZero(fallback);
}

function safeStr(v, maxLen = 64) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, maxLen).trim();
}

function r1(v) {
  return cleanZero(Math.round(v * 10) / 10);
}

function r2(v) {
  return cleanZero(Math.round(v * 100) / 100);
}

function r4(v) {
  return cleanZero(Math.round(v * 10000) / 10000);
}

function readJsonOptional(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Graceful fallback when optional JSON file is absent or unreadable.
  }
  return null;
}

function readStrictFiniteNumber(val, lo, hi) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (val < lo || val > hi) return null;
  return cleanZero(val);
}

function sanitizeCleanKeyMap(rawObj, maxKeys = 24) {
  const out = Object.create(null);
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return out;
  const keys = Object.getOwnPropertyNames(rawObj);
  let count = 0;
  for (let i = 0; i < keys.length && count < maxKeys; i++) {
    const rawKey = keys[i];
    const cleanKey = safeStr(rawKey, 32);
    if (!cleanKey || FORBIDDEN_OBJECT_KEYS.has(cleanKey)) continue;
    const rawVal = rawObj[rawKey];
    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
      out[cleanKey] = cleanZero(rawVal);
      count++;
    } else if (typeof rawVal === 'string') {
      const s = rawVal.trim();
      if (s) {
        const n = Number(s);
        if (Number.isFinite(n)) {
          out[cleanKey] = cleanZero(n);
          count++;
        }
      }
    }
  }
  return out;
}

function haversineKm(a, b) {
  if (!a || !b) return 0;
  const lat1 = finiteOr(a.lat, NaN);
  const lon1 = finiteOr(a.lon, NaN);
  const lat2 = finiteOr(b.lat, NaN);
  const lon2 = finiteOr(b.lon, NaN);
  if (!Number.isFinite(lat1) || !Number.isFinite(lon1) || !Number.isFinite(lat2) || !Number.isFinite(lon2)) {
    return 0;
  }
  const R = 6371.0;
  const dLat = ((lat2 - lat1) * Math.PI) / 180.0;
  const dLon = ((lon2 - lon1) * Math.PI) / 180.0;
  const la1 = (lat1 * Math.PI) / 180.0;
  const la2 = (lat2 * Math.PI) / 180.0;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(Math.max(0, h))));
}

export function classifyCrowdingLevel(peakSubwayCrowdingPct) {
  const pct = finiteOr(peakSubwayCrowdingPct, 130.0);
  if (pct >= 170.0) return { level: 'severe', levelKo: '심각' };
  if (pct >= 145.0) return { level: 'high', levelKo: '혼잡' };
  if (pct >= 120.0) return { level: 'elevated', levelKo: '주의' };
  return { level: 'normal', levelKo: '원활' };
}

export function classifyLogisticsAlertLevel(resilienceIndex) {
  const idx = finiteOr(resilienceIndex, 90.0);
  if (idx < 55.0) return { level: 'alert', levelKo: '경보' };
  if (idx < 75.0) return { level: 'warning', levelKo: '주의' };
  return { level: 'normal', levelKo: '정상' };
}

function isNationalRegion(raw) {
  const lower = raw.toLowerCase();
  return !raw || lower === 'all' || raw === '전국' || lower === 'korea' || raw === '대한민국';
}

function shockMatchesSeoulOrHub(shock, guName = null, guCode = null) {
  if (!shock || typeof shock !== 'object') return false;
  const raw = typeof shock.region === 'string' ? shock.region.trim() : '';
  const lower = raw.toLowerCase();
  if (isNationalRegion(raw)) return true;
  if (lower === 'seoul' || raw === '서울' || raw === '서울특별시') return true;
  if (guName && raw === guName) return true;
  if (guCode && raw === guCode) return true;
  if (
    raw.startsWith('서울/') ||
    raw.startsWith('서울 ') ||
    raw.startsWith('서울특별시/') ||
    raw.startsWith('서울특별시 ') ||
    lower.startsWith('seoul/') ||
    lower.startsWith('seoul ')
  ) {
    const sub = raw.replace(/^(?:서울(?:특별시)?|seoul)[/\s]+/i, '').trim();
    if (!sub) return false;
    if (guName || guCode) {
      return (Boolean(guName) && sub === guName) || (Boolean(guCode) && sub === guCode);
    }
    return SEOUL_GU_SET.has(sub) || SEOUL_GU_CODE_SET.has(sub);
  }
  if (!guName && !guCode && (SEOUL_GU_SET.has(raw) || SEOUL_GU_CODE_SET.has(raw))) {
    return true;
  }
  return false;
}

function shockMatchesBusanPort(shock) {
  if (!shock || typeof shock !== 'object') return false;
  const raw = typeof shock.region === 'string' ? shock.region.trim() : '';
  if (isNationalRegion(raw)) return true;
  if (raw === '부산신항' || raw === '부산항' || raw === '부울경') return true;
  const directShort = resolveSidoShort(raw);
  if (directShort === '부산' || directShort === '경남') return true;
  const sepIdx = raw.search(/[/\s]/);
  if (sepIdx > 0) {
    const prefix = raw.slice(0, sepIdx).trim();
    const prefixShort = resolveSidoShort(prefix);
    if (prefixShort === '부산' || prefixShort === '경남') return true;
    if (prefix === '부산신항' || prefix === '부산항' || prefix === '부울경') return true;
  }
  return false;
}

function shockMatchesCorridor(shock, corridorRegions) {
  if (!shock || typeof shock !== 'object') return false;
  const raw = typeof shock.region === 'string' ? shock.region.trim() : '';
  if (isNationalRegion(raw)) return true;
  if (shockMatchesSeoulOrHub(shock)) return corridorRegions.includes('서울');
  const directShort = resolveSidoShort(raw);
  if (directShort && corridorRegions.includes(directShort)) return true;
  const sepIdx = raw.search(/[/\s]/);
  if (sepIdx > 0) {
    const prefix = raw.slice(0, sepIdx).trim();
    const prefixShort = resolveSidoShort(prefix);
    if (prefixShort && corridorRegions.includes(prefixShort)) return true;
  }
  return false;
}

export function loadTransitLogisticsData(root = REPO_ROOT) {
  const metroJson = readJsonOptional(path.join(root, 'public', 'data', 'seoul-metro-hours.json'));
  const portJson = readJsonOptional(path.join(root, 'public', 'data', 'port-freight.json'));
  const railJson = readJsonOptional(path.join(root, 'research', 'nationsim', 'data', 'regional_rail.json'));

  // 1. Parse public/data/seoul-metro-hours.json (OA-12252, measured: true)
  const seoulMetroLoaded = Boolean(metroJson && metroJson.st && typeof metroJson.st === 'object' && Object.keys(metroJson.st).length >= 100);
  let metroStationCount = SEOUL_METRO_DATASET_META.stationCount;
  let systemDailyTaps = SEOUL_METRO_DATASET_META.systemDailyTaps;
  if (seoulMetroLoaded) {
    const stEntries = Object.keys(metroJson.st);
    metroStationCount = stEntries.length;
    let totalTaps = 0;
    for (let i = 0; i < stEntries.length; i++) {
      const pair = metroJson.st[stEntries[i]];
      if (!Array.isArray(pair) || pair.length < 2 || !Array.isArray(pair[0]) || !Array.isArray(pair[1])) continue;
      for (let h = 0; h < 24; h++) {
        totalTaps += Math.max(0, finiteOr(pair[0][h], 0)) + Math.max(0, finiteOr(pair[1][h], 0));
      }
    }
    if (totalTaps > 0) systemDailyTaps = Math.round(totalTaps);
  }

  let hubMaxHourRef = 0;
  let hubTapTotal = 0;
  const rawHubs = HUB_SPECS.map(([station, guCode, guName, fbDay, fbAm, fbPm, fbMx, fbPeakHr]) => {
    let dailyTaps = fbDay;
    let amPeakTaps = fbAm;
    let pmPeakTaps = fbPm;
    let maxHourTaps = fbMx;
    let peakHour = fbPeakHr;

    if (seoulMetroLoaded && Object.hasOwn(metroJson.st, station)) {
      const pair = metroJson.st[station];
      if (Array.isArray(pair) && pair.length >= 2 && Array.isArray(pair[0]) && Array.isArray(pair[1]) && pair[0].length >= 24 && pair[1].length >= 24) {
        let day = 0;
        let mx = 0;
        let mh = 8;
        for (let h = 0; h < 24; h++) {
          const t = Math.max(0, finiteOr(pair[0][h], 0)) + Math.max(0, finiteOr(pair[1][h], 0));
          day += t;
          if (t > mx) {
            mx = t;
            mh = h;
          }
        }
        const am =
          Math.max(0, finiteOr(pair[0][7], 0)) +
          Math.max(0, finiteOr(pair[1][7], 0)) +
          Math.max(0, finiteOr(pair[0][8], 0)) +
          Math.max(0, finiteOr(pair[1][8], 0));
        const pm =
          Math.max(0, finiteOr(pair[0][17], 0)) +
          Math.max(0, finiteOr(pair[1][17], 0)) +
          Math.max(0, finiteOr(pair[0][18], 0)) +
          Math.max(0, finiteOr(pair[1][18], 0));
        if (day > 0) {
          dailyTaps = Math.round(day);
          amPeakTaps = Math.round(am);
          pmPeakTaps = Math.round(pm);
          maxHourTaps = Math.round(mx);
          peakHour = mh;
        }
      }
    }
    if (maxHourTaps > hubMaxHourRef) hubMaxHourRef = maxHourTaps;
    hubTapTotal += dailyTaps;
    return { station, guCode, guName, dailyTaps, amPeakTaps, pmPeakTaps, maxHourTaps, peakHour };
  });

  const hubs = rawHubs.map(h => {
    // Normalize baseline peak crowding proxy (~124% to ~154%) from OA-12252 peak-hour throughput
    const peakRatio = hubMaxHourRef > 0 ? h.maxHourTaps / hubMaxHourRef : 0.7;
    const baseCrowdingPct = r2(clamp(108.0 + peakRatio * 46.0, 118.0, 156.0));
    const baseDelayMin = r2(clamp(2.2 + peakRatio * 2.4, 2.0, 5.5));
    const weight = r4(h.dailyTaps / Math.max(1, hubTapTotal));
    return {
      ...h,
      weight,
      baseCrowdingPct,
      baseDelayMin,
    };
  });

  // 2. Parse public/data/port-freight.json (OSM/ODbL footprints, measured: false)
  const portFreightLoaded = Boolean(portJson && Array.isArray(portJson.terminals) && portJson.terminals.length > 0 && Array.isArray(portJson.ics));
  const areaByCluster = [0, 0, 0];
  const countByCluster = [0, 0, 0];
  let portTerminalCount = PORT_FREIGHT_DATASET_META.terminalCount;
  let portIcCount = PORT_FREIGHT_DATASET_META.icCount;

  if (portFreightLoaded) {
    portTerminalCount = portJson.terminals.length;
    portIcCount = portJson.ics.length;
    for (let i = 0; i < portJson.terminals.length; i++) {
      const row = portJson.terminals[i];
      if (!Array.isArray(row) || row.length < 4) continue;
      const areaHa = Math.max(0, finiteOr(row[2], 0));
      const pIdx = Math.floor(finiteOr(row[3], -1));
      if (pIdx >= 0 && pIdx < 3) {
        areaByCluster[pIdx] += areaHa;
        countByCluster[pIdx] += 1;
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      areaByCluster[i] = PORT_CLUSTER_META[i].fallbackAreaHa;
      countByCluster[i] = PORT_CLUSTER_META[i].fallbackTerminalCount;
    }
  }

  const totalPortAreaHa = r1(areaByCluster[0] + areaByCluster[1] + areaByCluster[2]);
  const ports = PORT_CLUSTER_META.map((meta, idx) => {
    const areaHa = r1(areaByCluster[idx] > 0 ? areaByCluster[idx] : meta.fallbackAreaHa);
    const terminalCount = countByCluster[idx] > 0 ? countByCluster[idx] : meta.fallbackTerminalCount;
    const areaShare = r4(areaHa / Math.max(1, totalPortAreaHa));
    return {
      id: meta.id,
      portIdx: meta.portIdx,
      nameKo: meta.nameKo,
      nameEn: meta.nameEn,
      areaHa,
      terminalCount,
      areaShare,
      baseThroughputIndex: TRANSIT_MODEL_PARAMS.basePortThroughputIndex,
      baseDwellDays: r2(TRANSIT_MODEL_PARAMS.basePortDwellDays + (idx === 0 ? -0.1 : idx === 1 ? 0.2 : 0.1)),
    };
  });

  // 3. Parse research/nationsim/data/regional_rail.json (measured: false)
  const regionalRailLoaded = Boolean(railJson && Array.isArray(railJson.lines) && railJson.stations && typeof railJson.stations === 'object');
  const regionalRailLineCount = regionalRailLoaded ? railJson.lines.length : REGIONAL_RAIL_DATASET_META.lineCount;
  const railStationCount = regionalRailLoaded ? Object.keys(railJson.stations).length : REGIONAL_RAIL_DATASET_META.stationCount;
  const trackDetour = regionalRailLoaded ? clamp(finiteOr(railJson.params?.track_detour, 1.15), 1.0, 1.5) : 1.15;
  const ktxSpeedKmh = regionalRailLoaded ? clamp(finiteOr(railJson.params?.kinds?.ktx?.speed_kmh, 170.0), 100.0, 320.0) : 170.0;
  const ktxDwellSec = regionalRailLoaded ? clamp(finiteOr(railJson.params?.kinds?.ktx?.dwell_s, 120.0), 30.0, 600.0) : 120.0;

  const lineById = Object.create(null);
  if (regionalRailLoaded) {
    for (let i = 0; i < railJson.lines.length; i++) {
      const ln = railJson.lines[i];
      if (ln && typeof ln.id === 'string' && !FORBIDDEN_OBJECT_KEYS.has(ln.id)) {
        lineById[ln.id] = ln;
      }
    }
  }

  const corridors = KTX_CORRIDOR_META.map(([id, nameKo, nameEn, fbOrig, fbDest, fbStops, fbKm, trunkWeight, regions]) => {
    let origin = fbOrig;
    let destination = fbDest;
    let stopCount = fbStops;
    let lengthKm = fbKm;

    if (regionalRailLoaded && Object.hasOwn(lineById, id)) {
      const ln = lineById[id];
      if (Array.isArray(ln.stations) && ln.stations.length >= 2) {
        stopCount = ln.stations.length;
        const firstSt = railJson.stations[String(ln.stations[0])];
        const lastSt = railJson.stations[String(ln.stations[ln.stations.length - 1])];
        if (firstSt && typeof firstSt.name === 'string') origin = firstSt.name;
        if (lastSt && typeof lastSt.name === 'string') destination = lastSt.name;
        let km = 0;
        for (let k = 1; k < ln.stations.length; k++) {
          const prevSt = railJson.stations[String(ln.stations[k - 1])];
          const curSt = railJson.stations[String(ln.stations[k])];
          km += haversineKm(prevSt, curSt);
        }
        if (km > 20) lengthKm = r1(km * trackDetour);
      }
    }

    const nominalMinutes = r1((lengthKm / ktxSpeedKmh) * 60.0 + Math.max(0, stopCount - 2) * (ktxDwellSec / 60.0));
    return {
      id,
      nameKo,
      nameEn,
      origin,
      destination,
      stopCount,
      lengthKm,
      nominalMinutes,
      trunkWeight,
      regions,
      baseReliabilityPct: r2(TRANSIT_MODEL_PARAMS.baseKtxReliabilityPct + (lengthKm < 260 ? 0.5 : 0.0)),
      baseDelayMin: r2(TRANSIT_MODEL_PARAMS.baseKtxDelayMin + (lengthKm > 420 ? 0.3 : 0.0)),
    };
  });

  return {
    metroStationCount,
    systemDailyTaps,
    portTerminalCount,
    portIcCount,
    totalPortAreaHa,
    regionalRailLineCount,
    railStationCount,
    trackDetour,
    ktxSpeedKmh,
    hubs,
    ports,
    corridors,
    dataSources: {
      seoulMetroLoaded,
      portFreightLoaded,
      regionalRailLoaded,
    },
  };
}

function aggregateHubs(data, hubStates) {
  let crowdSum = 0;
  let delaySum = 0;
  let maxCrowd = -Infinity;
  let maxIdx = 0;
  for (let i = 0; i < 12; i++) {
    const hMeta = data.hubs[i];
    const hs = hubStates[i];
    crowdSum += hMeta.weight * hs.crowdingPct;
    delaySum += hMeta.weight * hs.delayMin;
    if (hs.crowdingPct > maxCrowd) {
      maxCrowd = hs.crowdingPct;
      maxIdx = i;
    }
  }
  const peakSubwayCrowdingPct = r2(crowdSum);
  return {
    peakSubwayCrowdingPct,
    hubDelayMin: r2(delaySum),
    mostCrowdedHub: data.hubs[maxIdx].station,
  };
}

function aggregatePorts(data, portStates) {
  let throughputSum = 0;
  let dwellSum = 0;
  let weightSum = 0;
  for (let i = 0; i < 3; i++) {
    const pMeta = data.ports[i];
    const ps = portStates[i];
    const w = pMeta.areaShare;
    throughputSum += w * ps.throughputIndex;
    dwellSum += w * ps.dwellDays;
    weightSum += w;
  }
  const denom = weightSum > 0 ? weightSum : 1;
  return {
    throughputIndex: r2(throughputSum / denom),
    dwellDays: r2(dwellSum / denom),
  };
}

function aggregateRail(data, railStates) {
  let relSum = 0;
  let delaySum = 0;
  let weightSum = 0;
  for (let i = 0; i < 8; i++) {
    const cMeta = data.corridors[i];
    const rs = railStates[i];
    const w = cMeta.trunkWeight;
    relSum += w * rs.reliabilityPct;
    delaySum += w * rs.delayMin;
    weightSum += w;
  }
  const denom = weightSum > 0 ? weightSum : 1;
  return {
    ktxReliabilityPct: r2(relSum / denom),
    ktxDelayMin: r2(delaySum / denom),
  };
}

function deriveResilienceIndex(portAgg, railAgg, freightCostIndex, backlogIndex) {
  const portScore = clamp(portAgg.throughputIndex - Math.max(0, portAgg.dwellDays - 3.2) * 5.2, 5.0, 105.0);
  const railScore = clamp(railAgg.ktxReliabilityPct - Math.max(0, railAgg.ktxDelayMin - 2.2) * 1.1, 10.0, 100.0);
  const costPenalty = Math.max(0, freightCostIndex - 100.0) * 0.42;
  const backlogPenalty = Math.max(0, backlogIndex - 10.0) * 0.45;
  return r2(clamp(0.46 * portScore + 0.44 * railScore + 10.0 - costPenalty - backlogPenalty, 5.0, 100.0));
}

export function initTransitLogisticsState(dataInput = null) {
  const data =
    dataInput &&
    Array.isArray(dataInput.hubs) &&
    dataInput.hubs.length === 12 &&
    Array.isArray(dataInput.ports) &&
    dataInput.ports.length === 3 &&
    Array.isArray(dataInput.corridors) &&
    dataInput.corridors.length === 8
      ? dataInput
      : loadTransitLogisticsData();

  const hubs = data.hubs.map(h => ({
    crowdingPct: r2(h.baseCrowdingPct),
    delayMin: r2(h.baseDelayMin),
  }));
  const ports = data.ports.map(p => ({
    throughputIndex: r2(p.baseThroughputIndex),
    dwellDays: r2(p.baseDwellDays),
  }));
  const rail = data.corridors.map(c => ({
    reliabilityPct: r2(c.baseReliabilityPct),
    delayMin: r2(c.baseDelayMin),
  }));

  const portAgg = aggregatePorts(data, ports);
  const railAgg = aggregateRail(data, rail);
  const freightCostIndex = r2(TRANSIT_MODEL_PARAMS.baseFreightCostIndex);
  const backlogIndex = r2(TRANSIT_MODEL_PARAMS.baseBacklogIndex);
  const resilienceIndex = deriveResilienceIndex(portAgg, railAgg, freightCostIndex, backlogIndex);

  return {
    schema: TRANSIT_LOGISTICS_SCHEMA,
    week: 0,
    data,
    seoul: {
      busCrowdingPct: r2(TRANSIT_MODEL_PARAMS.baseBusCrowdingPct),
      transitDelayMin: r2(TRANSIT_MODEL_PARAMS.baseSeoulDelayMin),
    },
    hubs,
    ports,
    rail,
    chain: {
      resilienceIndex,
      freightCostIndex,
      backlogIndex,
    },
    portDisruptionActive: false,
    transitStrikeActive: false,
  };
}

function readTransitInputs(ctx) {
  const hasCtx = Boolean(ctx && typeof ctx === 'object' && !Array.isArray(ctx));
  // Single-read getter TOCTOU capture
  const rawSeoulPol = hasCtx ? ctx.seoulPolicy : null;
  const rawNationPol = hasCtx ? ctx.nationPolicy : null;
  const rawShocks = hasCtx ? ctx.activeShocks : null;

  const seoulPol = rawSeoulPol && typeof rawSeoulPol === 'object' && !Array.isArray(rawSeoulPol) ? rawSeoulPol : null;
  const nationPol = rawNationPol && typeof rawNationPol === 'object' && !Array.isArray(rawNationPol) ? rawNationPol : null;
  const seoulShare = sanitizeCleanKeyMap(seoulPol ? seoulPol.share : null, 12);
  const nationShare = sanitizeCleanKeyMap(nationPol ? nationPol.share : null, 16);

  // Individually clamped BEFORE arithmetic so extreme numbers never overflow
  const wfh = clamp(finiteOr(seoulPol ? seoulPol.wfh : 0.12, 0.12), 0.0, 0.6);
  const wfhDelta = clamp(wfh - 0.12, -0.15, 0.48);
  const fare = clamp(finiteOr(seoulPol ? seoulPol.fare : 0.0, 0.0), -0.5, 0.5);
  const transitShare = clamp(finiteOr(seoulShare.transit, 0.26), 0.0, 1.0);
  const transitDelta = clamp(transitShare - 0.26, -0.26, 0.55);

  const socShare = clamp(finiteOr(nationShare.soc, 0.04), 0.0, 1.0);
  const socDelta = clamp(socShare - 0.04, -0.04, 0.4);
  const balance = clamp(finiteOr(nationPol ? nationPol.balance : 0.5, 0.5), 0.0, 1.0);
  const balanceDelta = clamp(balance - 0.5, -0.5, 0.5);

  // Bounded dense TOCTOU-safe capture of ctx.activeShocks (cap 256)
  const shocks = [];
  if (Array.isArray(rawShocks)) {
    const maxLen = Math.min(rawShocks.length, 256);
    for (let i = 0; i < maxLen; i++) {
      if (!Object.hasOwn(rawShocks, i)) continue;
      const item = rawShocks[i];
      if (!item || typeof item !== 'object') continue;
      const kind = safeStr(item.kind, 32);
      const region = safeStr(item.region, 64) || 'all';
      const severity = clamp(finiteOr(item.severity, 0.5), 0.05, 1.0);
      if (kind) shocks.push({ kind, region, severity });
    }
  }

  return {
    wfhDelta,
    fare,
    transitDelta,
    socDelta,
    balanceDelta,
    shocks,
  };
}

export function stepTransitLogisticsWeek(state, ctx = {}) {
  if (
    !state ||
    !state.data ||
    !state.seoul ||
    !state.chain ||
    !Array.isArray(state.hubs) ||
    state.hubs.length !== 12 ||
    !Array.isArray(state.ports) ||
    state.ports.length !== 3 ||
    !Array.isArray(state.rail) ||
    state.rail.length !== 8
  ) {
    throw new Error('Invalid transit-logistics state');
  }

  const data = state.data;
  const p = readTransitInputs(ctx);
  state.week = cleanZero(state.week + 1);

  // 1. Update Seoul 12 transfer hubs (strictly isolated from non-Seoul shocks!)
  let anySeoulStrikeSev = 0;
  let anySeoulWeatherSev = 0;
  for (let i = 0; i < 12; i++) {
    const hMeta = data.hubs[i];
    const hs = state.hubs[i];

    let strikeSev = 0;
    let weatherSev = 0;
    for (let k = 0; k < p.shocks.length; k++) {
      const sh = p.shocks[k];
      if (!shockMatchesSeoulOrHub(sh, hMeta.guName, hMeta.guCode)) continue;
      if (sh.kind === 'transit_strike') strikeSev = Math.max(strikeSev, sh.severity);
      if (sh.kind === 'weather') weatherSev = Math.max(weatherSev, sh.severity);
    }
    anySeoulStrikeSev = Math.max(anySeoulStrikeSev, strikeSev);
    anySeoulWeatherSev = Math.max(anySeoulWeatherSev, weatherSev);

    // WFH reduces peak trips; transit budget increases train headway capacity; lower fare adds mild ridership
    const crowdTarget = clamp(
      hMeta.baseCrowdingPct -
        42.0 * p.wfhDelta -
        78.0 * p.transitDelta -
        6.0 * p.fare +
        46.0 * strikeSev +
        19.0 * weatherSev,
      35.0,
      240.0,
    );
    const delayTarget = clamp(
      hMeta.baseDelayMin - 3.2 * p.wfhDelta - 8.5 * p.transitDelta + 21.0 * strikeSev + 8.5 * weatherSev,
      0.5,
      60.0,
    );

    hs.crowdingPct = r2(
      clamp(hs.crowdingPct + TRANSIT_MODEL_PARAMS.emaAlphaTransit * (crowdTarget - hs.crowdingPct), 35.0, 240.0),
    );
    hs.delayMin = r2(
      clamp(hs.delayMin + TRANSIT_MODEL_PARAMS.emaAlphaTransit * (delayTarget - hs.delayMin), 0.5, 60.0),
    );
  }

  // Seoul-wide bus crowding & transit delay (strictly isolated from non-Seoul shocks)
  let seoulWideStrikeSev = 0;
  let seoulWideWeatherSev = 0;
  for (let k = 0; k < p.shocks.length; k++) {
    const sh = p.shocks[k];
    if (!shockMatchesSeoulOrHub(sh)) continue;
    if (sh.kind === 'transit_strike') seoulWideStrikeSev = Math.max(seoulWideStrikeSev, sh.severity);
    if (sh.kind === 'weather') seoulWideWeatherSev = Math.max(seoulWideWeatherSev, sh.severity);
  }
  const effSeoulStrike = Math.max(seoulWideStrikeSev, anySeoulStrikeSev * 0.5);
  const effSeoulWeather = Math.max(seoulWideWeatherSev, anySeoulWeatherSev * 0.5);

  const busTarget = clamp(
    TRANSIT_MODEL_PARAMS.baseBusCrowdingPct -
      34.0 * p.wfhDelta -
      62.0 * p.transitDelta -
      5.0 * p.fare +
      38.0 * effSeoulStrike +
      22.0 * effSeoulWeather,
    25.0,
    200.0,
  );
  const hubAgg = aggregateHubs(data, state.hubs);
  const delayOverallTarget = clamp(
    0.65 * hubAgg.hubDelayMin + 0.35 * (TRANSIT_MODEL_PARAMS.baseSeoulDelayMin + 18.0 * effSeoulStrike + 10.0 * effSeoulWeather - 6.0 * p.transitDelta),
    0.5,
    60.0,
  );
  state.seoul.busCrowdingPct = r2(
    clamp(state.seoul.busCrowdingPct + TRANSIT_MODEL_PARAMS.emaAlphaTransit * (busTarget - state.seoul.busCrowdingPct), 25.0, 200.0),
  );
  state.seoul.transitDelayMin = r2(
    clamp(state.seoul.transitDelayMin + TRANSIT_MODEL_PARAMS.emaAlphaTransit * (delayOverallTarget - state.seoul.transitDelayMin), 0.5, 60.0),
  );

  // 2. Update Busan 3 port clusters
  let portDisruptionSev = 0;
  let portStrikeSev = 0;
  let portWeatherSev = 0;
  let natInflationSev = 0;
  for (let k = 0; k < p.shocks.length; k++) {
    const sh = p.shocks[k];
    if (sh.kind === 'inflation_shock') natInflationSev = Math.max(natInflationSev, sh.severity);
    if (!shockMatchesBusanPort(sh)) continue;
    if (sh.kind === 'port_disruption') portDisruptionSev = Math.max(portDisruptionSev, sh.severity);
    if (sh.kind === 'transit_strike') portStrikeSev = Math.max(portStrikeSev, sh.severity);
    if (sh.kind === 'weather') portWeatherSev = Math.max(portWeatherSev, sh.severity);
  }

  const socBuffer = clamp(p.socDelta * 1.0 + Math.max(0, p.balanceDelta) * 0.08, -0.05, 0.45);
  for (let i = 0; i < 3; i++) {
    const pMeta = data.ports[i];
    const ps = state.ports[i];
    // New Port carries bulk container volume; SOC investment builds crane/yard buffer resilience
    const clusterExposure = i === 0 ? 1.04 : i === 1 ? 0.92 : 0.98;
    const throughputTarget = clamp(
      pMeta.baseThroughputIndex +
        24.0 * socBuffer -
        (38.0 * clusterExposure - 22.0 * socBuffer) * portDisruptionSev -
        9.5 * portStrikeSev -
        7.5 * portWeatherSev,
      20.0,
      145.0,
    );
    const dwellTarget = clamp(
      pMeta.baseDwellDays -
        2.2 * socBuffer +
        (6.8 * clusterExposure - 4.2 * socBuffer) * portDisruptionSev +
        1.6 * portStrikeSev +
        1.1 * portWeatherSev,
      0.8,
      25.0,
    );
    ps.throughputIndex = r2(
      clamp(ps.throughputIndex + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (throughputTarget - ps.throughputIndex), 20.0, 145.0),
    );
    ps.dwellDays = r2(
      clamp(ps.dwellDays + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (dwellTarget - ps.dwellDays), 0.8, 25.0),
    );
  }

  // 3. Update 8 KTX/SRT intercity rail corridors
  let anyRailStrikeSev = 0;
  for (let i = 0; i < 8; i++) {
    const cMeta = data.corridors[i];
    const rs = state.rail[i];
    let strikeSev = 0;
    let weatherSev = 0;
    let portSev = 0;
    for (let k = 0; k < p.shocks.length; k++) {
      const sh = p.shocks[k];
      if (!shockMatchesCorridor(sh, cMeta.regions)) continue;
      if (sh.kind === 'transit_strike') strikeSev = Math.max(strikeSev, sh.severity);
      if (sh.kind === 'weather') weatherSev = Math.max(weatherSev, sh.severity);
      if (sh.kind === 'port_disruption' && cMeta.regions.includes('부산')) {
        portSev = Math.max(portSev, sh.severity);
      }
    }
    anyRailStrikeSev = Math.max(anyRailStrikeSev, strikeSev);

    const relTarget = clamp(
      cMeta.baseReliabilityPct +
        8.0 * socBuffer -
        (22.0 - 12.0 * socBuffer) * strikeSev -
        4.5 * weatherSev -
        3.5 * portSev,
      35.0,
      99.8,
    );
    const delayTarget = clamp(
      cMeta.baseDelayMin -
        2.4 * socBuffer +
        (19.5 - 9.0 * socBuffer) * strikeSev +
        4.2 * weatherSev +
        2.6 * portSev,
      0.5,
      60.0,
    );
    rs.reliabilityPct = r2(
      clamp(rs.reliabilityPct + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (relTarget - rs.reliabilityPct), 35.0, 99.8),
    );
    rs.delayMin = r2(
      clamp(rs.delayMin + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (delayTarget - rs.delayMin), 0.5, 60.0),
    );
  }

  // 4. Update national supply-chain cost, backlog, and resilience index
  const costTarget = clamp(
    TRANSIT_MODEL_PARAMS.baseFreightCostIndex -
      18.0 * socBuffer +
      (25.0 - 14.0 * socBuffer) * portDisruptionSev +
      10.0 * Math.max(anyRailStrikeSev, portStrikeSev) +
      18.0 * natInflationSev +
      4.5 * portWeatherSev,
    70.0,
    220.0,
  );
  const backlogTarget = clamp(
    TRANSIT_MODEL_PARAMS.baseBacklogIndex -
      12.0 * socBuffer +
      (42.0 - 20.0 * socBuffer) * portDisruptionSev +
      18.0 * Math.max(anyRailStrikeSev, portStrikeSev) +
      8.0 * natInflationSev +
      6.0 * portWeatherSev,
    0.0,
    100.0,
  );
  state.chain.freightCostIndex = r2(
    clamp(state.chain.freightCostIndex + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (costTarget - state.chain.freightCostIndex), 70.0, 220.0),
  );
  state.chain.backlogIndex = r2(
    clamp(state.chain.backlogIndex + TRANSIT_MODEL_PARAMS.emaAlphaLogistics * (backlogTarget - state.chain.backlogIndex), 0.0, 100.0),
  );

  const portAgg = aggregatePorts(data, state.ports);
  const railAgg = aggregateRail(data, state.rail);
  state.chain.resilienceIndex = deriveResilienceIndex(
    portAgg,
    railAgg,
    state.chain.freightCostIndex,
    state.chain.backlogIndex,
  );
  state.portDisruptionActive = Boolean(portDisruptionSev > 0);
  state.transitStrikeActive = Boolean(effSeoulStrike > 0 || anyRailStrikeSev > 0 || portStrikeSev > 0);

  return state;
}

export function summarizeTransitLogistics(state) {
  const st =
    state && state.data && Array.isArray(state.hubs) && state.hubs.length === 12
      ? state
      : initTransitLogisticsState();
  const data = st.data;

  const hubAgg = aggregateHubs(data, st.hubs);
  const portAgg = aggregatePorts(data, st.ports);
  const railAgg = aggregateRail(data, st.rail);
  const resilienceIndex = deriveResilienceIndex(
    portAgg,
    railAgg,
    st.chain.freightCostIndex,
    st.chain.backlogIndex,
  );
  const crowdClass = classifyCrowdingLevel(hubAgg.peakSubwayCrowdingPct);
  const alertClass = classifyLogisticsAlertLevel(resilienceIndex);

  const hubs = st.hubs.map((hs, i) => {
    const hMeta = data.hubs[i];
    return {
      station: hMeta.station,
      guCode: hMeta.guCode,
      guName: hMeta.guName,
      dailyTaps: hMeta.dailyTaps,
      amPeakTaps: hMeta.amPeakTaps,
      pmPeakTaps: hMeta.pmPeakTaps,
      peakHour: hMeta.peakHour,
      crowdingPct: r2(hs.crowdingPct),
      delayMin: r2(hs.delayMin),
    };
  });

  const clusters = st.ports.map((ps, i) => {
    const pMeta = data.ports[i];
    return {
      id: pMeta.id,
      nameKo: pMeta.nameKo,
      nameEn: pMeta.nameEn,
      areaHa: pMeta.areaHa,
      areaShare: pMeta.areaShare,
      terminalCount: pMeta.terminalCount,
      throughputIndex: r2(ps.throughputIndex),
      dwellDays: r2(ps.dwellDays),
    };
  });

  const corridors = st.rail.map((rs, i) => {
    const cMeta = data.corridors[i];
    return {
      id: cMeta.id,
      nameKo: cMeta.nameKo,
      nameEn: cMeta.nameEn,
      origin: cMeta.origin,
      destination: cMeta.destination,
      stopCount: cMeta.stopCount,
      lengthKm: cMeta.lengthKm,
      nominalMinutes: cMeta.nominalMinutes,
      reliabilityPct: r2(rs.reliabilityPct),
      delayMin: r2(rs.delayMin),
    };
  });

  return {
    schema: TRANSIT_LOGISTICS_SCHEMA,
    week: cleanZero(st.week),
    hubCount: 12,
    metroStationCount: data.metroStationCount,
    portClusterCount: 3,
    portTerminalCount: data.portTerminalCount,
    portIcCount: data.portIcCount,
    ktxCorridorCount: 8,
    regionalRailLineCount: data.regionalRailLineCount,
    dataSources: { ...data.dataSources },
    seoul: {
      peakSubwayCrowdingPct: hubAgg.peakSubwayCrowdingPct,
      busCrowdingPct: r2(st.seoul.busCrowdingPct),
      transitDelayMin: r2(st.seoul.transitDelayMin),
      crowdingLevel: crowdClass.level,
      crowdingLevelKo: crowdClass.levelKo,
      mostCrowdedHub: hubAgg.mostCrowdedHub,
      systemDailyTaps: data.systemDailyTaps,
      estimated: true,
    },
    ports: {
      throughputIndex: portAgg.throughputIndex,
      dwellDays: portAgg.dwellDays,
      totalAreaHa: data.totalPortAreaHa,
      terminalCount: data.portTerminalCount,
      icCount: data.portIcCount,
      clusters,
      estimated: true,
    },
    rail: {
      ktxReliabilityPct: railAgg.ktxReliabilityPct,
      ktxDelayMin: railAgg.ktxDelayMin,
      corridorCount: 8,
      regionalLineCount: data.regionalRailLineCount,
      corridors,
      estimated: true,
    },
    supplyChain: {
      resilienceIndex,
      freightCostIndex: r2(st.chain.freightCostIndex),
      backlogIndex: r2(st.chain.backlogIndex),
      logisticsAlertLevel: alertClass.level,
      logisticsAlertLevelKo: alertClass.levelKo,
      portDisruptionActive: Boolean(st.portDisruptionActive),
      transitStrikeActive: Boolean(st.transitStrikeActive),
      estimated: true,
    },
    hubs,
    measuredBaseline: {
      seoulMetroTaps: SEOUL_METRO_DATASET_META,
      busanPortFootprints: PORT_FREIGHT_DATASET_META,
      regionalRailTopology: REGIONAL_RAIL_DATASET_META,
      modelParameters: TRANSIT_MODEL_PARAMS,
    },
    estimated: true,
    disclaimer: TRANSIT_LOGISTICS_DISCLAIMER,
  };
}

export function serializeTransitLogisticsState(state) {
  if (
    !state ||
    !state.seoul ||
    !state.chain ||
    !Array.isArray(state.hubs) ||
    state.hubs.length !== 12 ||
    !Array.isArray(state.ports) ||
    state.ports.length !== 3 ||
    !Array.isArray(state.rail) ||
    state.rail.length !== 8
  ) {
    return null;
  }
  return {
    schema: TRANSIT_LOGISTICS_SCHEMA,
    week: cleanZero(state.week),
    seoul: [r2(state.seoul.busCrowdingPct), r2(state.seoul.transitDelayMin)],
    hubs: state.hubs.map(h => [r2(h.crowdingPct), r2(h.delayMin)]),
    ports: state.ports.map(p => [r2(p.throughputIndex), r2(p.dwellDays)]),
    rail: state.rail.map(l => [r2(l.reliabilityPct), r2(l.delayMin)]),
    chain: [r2(state.chain.resilienceIndex), r2(state.chain.freightCostIndex), r2(state.chain.backlogIndex)],
    flags: [state.portDisruptionActive ? 1 : 0, state.transitStrikeActive ? 1 : 0],
  };
}

export function restoreTransitLogisticsState(raw, fallbackData = null) {
  const fresh = initTransitLogisticsState(fallbackData);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh;

  // Single-read getter TOCTOU capture of all fields
  const rawSchema = raw.schema;
  const rawWeek = raw.week;
  const rawSeoul = raw.seoul;
  const rawHubs = raw.hubs;
  const rawPorts = raw.ports;
  const rawRail = raw.rail;
  const rawChain = raw.chain;
  const rawFlags = raw.flags;

  if (rawSchema !== TRANSIT_LOGISTICS_SCHEMA) return fresh;
  if (typeof rawWeek !== 'number' || !Number.isSafeInteger(rawWeek) || rawWeek < 0 || rawWeek > 1_000_000) {
    return fresh;
  }
  if (!Array.isArray(rawSeoul) || rawSeoul.length !== 2) return fresh;
  if (!Array.isArray(rawHubs) || rawHubs.length !== 12) return fresh;
  if (!Array.isArray(rawPorts) || rawPorts.length !== 3) return fresh;
  if (!Array.isArray(rawRail) || rawRail.length !== 8) return fresh;
  if (!Array.isArray(rawChain) || rawChain.length !== 3) return fresh;
  if (!Array.isArray(rawFlags) || rawFlags.length !== 2) return fresh;

  for (let i = 0; i < 2; i++) {
    if (!Object.hasOwn(rawSeoul, i)) return fresh;
    if (!Object.hasOwn(rawFlags, i)) return fresh;
  }
  for (let i = 0; i < 3; i++) {
    if (!Object.hasOwn(rawChain, i)) return fresh;
  }

  const busCrowdingPct = readStrictFiniteNumber(rawSeoul[0], 25.0, 200.0);
  const transitDelayMin = readStrictFiniteNumber(rawSeoul[1], 0.5, 60.0);
  const storedResilience = readStrictFiniteNumber(rawChain[0], 0.0, 100.0);
  const freightCostIndex = readStrictFiniteNumber(rawChain[1], 40.0, 300.0);
  const backlogIndex = readStrictFiniteNumber(rawChain[2], 0.0, 100.0);
  const fPort = readStrictFiniteNumber(rawFlags[0], 0, 1);
  const fStrike = readStrictFiniteNumber(rawFlags[1], 0, 1);
  if (
    busCrowdingPct === null ||
    transitDelayMin === null ||
    storedResilience === null ||
    freightCostIndex === null ||
    backlogIndex === null ||
    fPort === null ||
    fStrike === null ||
    !Number.isInteger(fPort) ||
    !Number.isInteger(fStrike)
  ) {
    return fresh;
  }

  const restoredHubs = [];
  for (let i = 0; i < 12; i++) {
    if (!Object.hasOwn(rawHubs, i)) return fresh;
    const row = rawHubs[i];
    if (!Array.isArray(row) || row.length !== 2) return fresh;
    if (!Object.hasOwn(row, 0) || !Object.hasOwn(row, 1)) return fresh;
    const crowdingPct = readStrictFiniteNumber(row[0], 15.0, 280.0);
    const delayMin = readStrictFiniteNumber(row[1], 0.0, 120.0);
    if (crowdingPct === null || delayMin === null) return fresh;
    restoredHubs.push({ crowdingPct: r2(crowdingPct), delayMin: r2(delayMin) });
  }

  const restoredPorts = [];
  for (let i = 0; i < 3; i++) {
    if (!Object.hasOwn(rawPorts, i)) return fresh;
    const row = rawPorts[i];
    if (!Array.isArray(row) || row.length !== 2) return fresh;
    if (!Object.hasOwn(row, 0) || !Object.hasOwn(row, 1)) return fresh;
    const throughputIndex = readStrictFiniteNumber(row[0], 5.0, 200.0);
    const dwellDays = readStrictFiniteNumber(row[1], 0.2, 40.0);
    if (throughputIndex === null || dwellDays === null) return fresh;
    restoredPorts.push({ throughputIndex: r2(throughputIndex), dwellDays: r2(dwellDays) });
  }

  const restoredRail = [];
  for (let i = 0; i < 8; i++) {
    if (!Object.hasOwn(rawRail, i)) return fresh;
    const row = rawRail[i];
    if (!Array.isArray(row) || row.length !== 2) return fresh;
    if (!Object.hasOwn(row, 0) || !Object.hasOwn(row, 1)) return fresh;
    const reliabilityPct = readStrictFiniteNumber(row[0], 10.0, 100.0);
    const delayMin = readStrictFiniteNumber(row[1], 0.0, 120.0);
    if (reliabilityPct === null || delayMin === null) return fresh;
    restoredRail.push({ reliabilityPct: r2(reliabilityPct), delayMin: r2(delayMin) });
  }

  // Re-derive supply-chain resilience strictly from restored port/rail/cost/backlog components
  // so tampered checkpoints cannot desync resilienceIndex vs components.
  const portAgg = aggregatePorts(fresh.data, restoredPorts);
  const railAgg = aggregateRail(fresh.data, restoredRail);
  const derivedResilience = deriveResilienceIndex(portAgg, railAgg, r2(freightCostIndex), r2(backlogIndex));

  return {
    schema: TRANSIT_LOGISTICS_SCHEMA,
    week: cleanZero(rawWeek),
    data: fresh.data,
    seoul: {
      busCrowdingPct: r2(busCrowdingPct),
      transitDelayMin: r2(transitDelayMin),
    },
    hubs: restoredHubs,
    ports: restoredPorts,
    rail: restoredRail,
    chain: {
      resilienceIndex: derivedResilience,
      freightCostIndex: r2(freightCostIndex),
      backlogIndex: r2(backlogIndex),
    },
    portDisruptionActive: fPort === 1,
    transitStrikeActive: fStrike === 1,
  };
}
