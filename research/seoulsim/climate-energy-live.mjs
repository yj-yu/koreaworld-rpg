// Live Climate, Urban Heat Island (UHI), Air Quality (PM2.5) & National Power-Grid Engine.
// Advances docs/research/frontiers/topics/climate-environment.md Q1 & Q2 plus Korea's
// summer/winter power-grid reserve margin (전력예비율) and clean-energy transition:
//   - Q1: Seoul 25-gu Urban Heat Island (UHI) spatial anomaly proxy combining building intensity,
//         daytime/nighttime living-population density, and green/Han-river moderation.
//   - Q2: Seasonal + traffic/industrial PM2.5 air-quality index (Korean MOE bands) feeding
//         outdoor-activity moderation and PIANO weather_dust dynamic daily re-planning.
//   - National Power Grid: Peak load (GW), supply capacity (GW), operating reserve (GW & %),
//         KPX 5-stage operating reserve alert tier, operational < 10% warning / < 5.5% alert,
//         renewable & storage share, and grid carbon intensity (gCO2eq/kWh).
//
// Copy-first reuse:
//   - SEOUL_GU_NAMES from ./social-problems-live.mjs
//   - SEOUL_GU_CODES, KOREA_SIDO_NAMES from ./epidemiology-live.mjs
//   - Read-only public datasets already packaged in docker/Dockerfile.rtx5080:
//     public/data/social/seoul-social.json, research/seoulsim/data/living-pop-gu-2025.json,
//     public/data/gov/korea-gov.json, public/data/economy/national.json,
//     research/seoulsim/data/korea-targets.json (with compact built-in fallbacks;
//     never reads non-existent public/data/economy/seoul.json or non-Docker targets.json).
//
// Zero external npm dependencies (pure Node 22 ESM).
// Measured Korean agency baselines (measured: true) and synthetic model parameters
// (measured: false) / live outputs (estimated: true) are strictly separated.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEOUL_GU_NAMES } from './social-problems-live.mjs';
import { SEOUL_GU_CODES, KOREA_SIDO_NAMES } from './epidemiology-live.mjs';
import { loadPlantFleet, summarizePlantFleet } from './plant-fleet.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const CLIMATE_ENERGY_SCHEMA = 'koop-climate-energy-live-v1';
export const CLIMATE_ENERGY_DISCLAIMER =
  'Live Seoul 25-gu Urban Heat Island proxies, PM2.5 air-quality indices, outdoor-activity moderation, and national power-grid peak load, reserve margin, and carbon intensity trajectories are policy- and shock-coupled model estimates anchored to static published Korean MOE, KPX, MOTIE/KEPCO, MCEE/GIR, and KMA baselines, not real-time air-quality sensor readings, KPX grid telemetry, or official forecasts.';

// Verified Korean Ministry of Environment (MOE) / AirKorea PM2.5 forecast bands (measured: true)
export const MOE_PM25_BANDS = Object.freeze({
  goodMax: 15.0,
  moderateMax: 35.0,
  badMax: 75.0,
  annualStandardUgM3: 15.0,
  dailyStandardUgM3: 35.0,
  statutoryAdvisoryUgM3: 75.0,
  statutoryWarningUgM3: 150.0,
  nationalAnnualMean2024UgM3: 15.6,
  sidoRange2024UgM3: Object.freeze([12.3, 18.9]),
  agency: 'Ministry of Environment (MOE) / AirKorea',
  source:
    'MOE / AirKorea PM2.5 forecast grades (<= 15 good, 16-35 moderate, 36-75 bad, >= 76 very bad), ambient standards (15 annual / 35 24h), statutory alerts (75/150 ug/m3 for 2h), and 2024 national annual mean 15.6 ug/m3 (MCEE press release 2025-02-11)',
  measured: true,
});

// Verified Korea Power Exchange (KPX) reserve margin & peak records (measured: true)
export const KPX_GRID_THRESHOLDS = Object.freeze({
  warningMarginPct: 10.0,
  alertMarginPct: 5.5,
  operatingReserveStagesGw: Object.freeze({
    prep: 5.5,
    attention: 4.5,
    caution: 3.5,
    alert: 2.5,
    severe: 1.5,
  }),
  summerPeak2024Gw: 97.1,
  summerReserve2024Pct: 8.2,
  summerPeak2025Gw: 95.951,
  summerSupply2025Gw: 105.011,
  winterPeak2022Gw: 94.509,
  winterSupply2022Gw: 105.628,
  agency: 'Korea Power Exchange (KPX)',
  source:
    'KPX 5-stage power supply emergency thresholds (< 5.5/4.5/3.5/2.5/1.5 GW operating reserve), operational reserve margin bands (< 10% warning, < 5.5% alert), 2024-08-20 summer peak 97.1 GW (8.2% reserve), 2025-08-25 summer peak 95.951 GW (105.011 GW supply), and 2022-12-23 winter peak 94.509 GW (105.628 GW supply)',
  measured: true,
});

// Verified 2024 Korea electricity generation mix (MOTIE / KEPCO, measured: true)
export const MOTIE_POWER_MIX_2024 = Object.freeze({
  nuclearPct: 31.7,
  gasPct: 28.1,
  coalPct: 28.1,
  renewablePct: 10.5,
  year: 2024,
  agency: 'Ministry of Trade, Industry and Energy (MOTIE) / KEPCO',
  source: 'MOTIE 2024 Energy Supply-Demand Trends (2025-05-12) and KEPCO Electric Power Statistics (renewables 10.5%, 63,155 GWh)',
  measured: true,
});

// Verified 2023 Korea official national electricity GHG emission factor (MCEE / GIR, measured: true)
export const MCEE_GRID_EMISSION_FACTOR_2023 = Object.freeze({
  gCo2EqPerKwh: 417.3,
  tCo2EqPerMwh: 0.4173,
  priorThreeYearAvgTCo2EqPerMwh: 0.4541,
  year: 2023,
  agency: 'MCEE / Greenhouse Gas Inventory and Research Center (GIR)',
  source: 'National GHG Statistics Management Committee confirmed 2023 grid emission factor 0.4173 tCO2eq/MWh (417.3 gCO2eq/kWh, 2025-12-18)',
  measured: true,
});

// Verified KMA official temperature advisory thresholds & Seoul cooling shelters (measured: true)
export const KMA_TEMP_THRESHOLDS = Object.freeze({
  heatwaveAdvisoryC: 33.0,
  coldWaveAdvisoryC: -12.0,
  seoulCoolingShelters2025: 3770,
  agency: 'Korea Meteorological Administration (KMA) / Seoul Metropolitan Government',
  source: 'KMA heatwave advisory >= 33 C apparent (2d) and cold wave advisory <= -12 C morning min (2d); Seoul 3,770 cooling shelters (MediaHub Seoul 2025-07-31)',
  measured: true,
});

const SIDO_EN = Object.freeze({
  서울: 'Seoul',
  부산: 'Busan',
  대구: 'Daegu',
  인천: 'Incheon',
  광주: 'Gwangju',
  대전: 'Daejeon',
  울산: 'Ulsan',
  세종: 'Sejong',
  경기: 'Gyeonggi',
  강원: 'Gangwon',
  충북: 'Chungbuk',
  충남: 'Chungnam',
  전북: 'Jeonbuk',
  전남: 'Jeonnam',
  경북: 'Gyeongbuk',
  경남: 'Gyeongnam',
  제주: 'Jeju',
});

const SIDO_EN_TO_SHORT = Object.freeze(
  Object.fromEntries(Object.entries(SIDO_EN).map(([ko, en]) => [en.toLowerCase(), ko])),
);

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

// Built-in 25-gu fallback rows matching korea-gov.json, seoul-social.json, living-pop-gu-2025.json
// plus synthetic green/Han-river moderation proxy (measured: false).
// [code, areaKm2, heatCellMean, nightPop(wd3), dayPop(wd14), greenRiverModeration]
const FALLBACK_GU_ROWS = Object.freeze([
  ['11110', 23.91, 0.7977, 194365, 401474, 0.62], // 종로구 (Bukhansan/Inwangsan)
  ['11140', 9.96, 1.1188, 158992, 437600, 0.14],  // 중구 (dense CBD)
  ['11170', 21.87, 0.8711, 233345, 305424, 0.50], // 용산구 (Namsan/Han River)
  ['11200', 16.86, 0.9403, 322920, 365808, 0.34], // 성동구 (Seoul Forest/Han River)
  ['11215', 17.06, 0.9211, 358581, 328326, 0.42], // 광진구 (Achasan/Han River)
  ['11230', 14.21, 1.0362, 348701, 337987, 0.18], // 동대문구 (dense urban)
  ['11260', 18.50, 0.9158, 359211, 281899, 0.36], // 중랑구 (Yongmasan/Jungnangcheon)
  ['11290', 24.58, 0.9035, 442876, 379137, 0.46], // 성북구 (Bukhansan)
  ['11305', 23.60, 0.8011, 280069, 228797, 0.70], // 강북구 (Bukhansan)
  ['11320', 20.67, 0.8366, 275152, 222554, 0.68], // 도봉구 (Dobongsan)
  ['11350', 35.44, 0.8349, 490862, 417305, 0.64], // 노원구 (Suraksan/Buramsan)
  ['11380', 29.70, 0.8317, 460790, 348564, 0.66], // 은평구 (Bukhansan)
  ['11410', 17.61, 0.9029, 343501, 398575, 0.40], // 서대문구 (Ansan)
  ['11440', 23.84, 0.9324, 397249, 468427, 0.38], // 마포구 (World Cup Park/Han River)
  ['11470', 17.41, 1.0036, 382551, 319316, 0.24], // 양천구 (dense residential)
  ['11500', 41.44, 0.8611, 540665, 520341, 0.54], // 강서구 (Han River/wetlands)
  ['11530', 20.12, 0.9827, 383071, 372489, 0.24], // 구로구 (industrial/urban)
  ['11545', 13.02, 0.9927, 201532, 244745, 0.22], // 금천구 (Gasan industrial/urban)
  ['11560', 24.53, 1.0110, 412866, 565072, 0.26], // 영등포구 (Yeouido/dense commercial)
  ['11590', 16.35, 0.9581, 390408, 328619, 0.34], // 동작구 (National Cemetery/Han River)
  ['11620', 29.57, 0.8040, 498445, 385478, 0.66], // 관악구 (Gwanaksan)
  ['11650', 46.98, 0.8370, 472823, 728284, 0.56], // 서초구 (Umyeonsan/Cheonggyesan/Han River)
  ['11680', 39.50, 1.0122, 677096, 1104004, 0.22], // 강남구 (high commercial density)
  ['11710', 33.88, 0.9981, 717974, 730983, 0.32], // 송파구 (Olympic Park/Han River)
  ['11740', 24.59, 0.9624, 564042, 469968, 0.40], // 강동구 (Han River/green belt)
]);

// Built-in 17-sido fallback rows matching korea-targets.json + public/data/economy/national.json
// [short, pop, industrialShare, basePm25Offset]
const FALLBACK_SIDO_ROWS = Object.freeze([
  ['서울', 9331828, 0.0941, 2.2],
  ['부산', 3266598, 0.2270, -0.4],
  ['대구', 2363629, 0.2274, 0.8],
  ['인천', 3021010, 0.2854, 1.6],
  ['광주', 1408422, 0.1881, 0.2],
  ['대전', 1439157, 0.1514, 0.5],
  ['울산', 1098049, 0.3777, 0.9],
  ['세종', 390685, 0.1935, 1.4],
  ['경기', 13694685, 0.2870, 2.1],
  ['강원', 1517766, 0.1628, -2.1],
  ['충북', 1591177, 0.3445, 2.0],
  ['충남', 2136574, 0.3616, 2.3],
  ['전북', 1738690, 0.2516, 1.8],
  ['전남', 1788819, 0.2525, -1.6],
  ['경북', 2531384, 0.3355, 0.4],
  ['경남', 3228380, 0.3413, -0.8],
  ['제주', 670368, 0.1209, -3.2],
]);

// Synthetic dynamic model parameters (explicitly tagged measured: false in measuredBaseline)
const CLIMATE_MODEL_PARAMS = Object.freeze({
  baseSupplyCapacityGw: 106.5,
  baseStorageSharePct: 1.8,
  baseStorageCapacityGwh: 12.0,
  seoulPm25CalibratedMeanUgM3: 17.8,
  emaAlphaUhi: 0.55,
  emaAlphaPm25: 0.60,
  emaAlphaStress: 0.58,
  emaAlphaGridLoad: 0.65,
  emaAlphaTransition: 0.22,
});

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

function r1(v) {
  return cleanZero(Math.round(v * 10) / 10);
}

function r2(v) {
  return cleanZero(Math.round(v * 100) / 100);
}

function r3(v) {
  return cleanZero(Math.round(v * 1000) / 1000);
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

export function classifyMoePm25(pm25UgM3) {
  const v = clamp(finiteOr(pm25UgM3, 18.0), 0, 500);
  if (v <= MOE_PM25_BANDS.goodMax) return { bandKo: '좋음', bandEn: 'good' };
  if (v <= MOE_PM25_BANDS.moderateMax) return { bandKo: '보통', bandEn: 'moderate' };
  if (v <= MOE_PM25_BANDS.badMax) return { bandKo: '나쁨', bandEn: 'bad' };
  return { bandKo: '매우나쁨', bandEn: 'very_bad' };
}

export function classifyKpxReserveStage(reserveGw) {
  const gw = finiteOr(reserveGw, 15.0);
  const st = KPX_GRID_THRESHOLDS.operatingReserveStagesGw;
  if (gw < st.severe) return '심각';
  if (gw < st.alert) return '경계';
  if (gw < st.caution) return '주의';
  if (gw < st.attention) return '관심';
  if (gw < st.prep) return '준비';
  return '정상';
}

export function classifyReserveMarginStatus(reserveMarginPct) {
  const pct = finiteOr(reserveMarginPct, 20.0);
  if (pct < KPX_GRID_THRESHOLDS.alertMarginPct) {
    return { status: 'alert', statusKo: '경보' };
  }
  if (pct < KPX_GRID_THRESHOLDS.warningMarginPct) {
    return { status: 'warning', statusKo: '주의' };
  }
  return { status: 'normal', statusKo: '정상' };
}

function computeOutdoorActivityModifier(pm25UgM3) {
  const v = clamp(finiteOr(pm25UgM3, 18.0), 0, 300);
  if (v <= 15.0) return 1.0;
  if (v <= 35.0) {
    // Mild moderation across moderate band (1.00 -> 0.94)
    return r4(clamp(1.0 - ((v - 15.0) / 20.0) * 0.06, 0.94, 1.0));
  }
  if (v <= 75.0) {
    // Noticeable outdoor reduction in MOE bad band (0.94 -> 0.72)
    return r4(clamp(0.94 - ((v - 35.0) / 40.0) * 0.22, 0.72, 0.94));
  }
  // Strong indoor shift in MOE very_bad band (0.72 -> 0.52)
  return r4(clamp(0.72 - ((v - 75.0) / 85.0) * 0.20, 0.52, 0.72));
}

function shockMatchesGu(shock, guName, guCode) {
  if (!shock || typeof shock !== 'object') return false;
  const raw = typeof shock.region === 'string' ? shock.region.trim() : '';
  const lower = raw.toLowerCase();
  if (!raw || lower === 'all' || raw === '전국' || lower === 'korea' || raw === '대한민국') return true;
  if (lower === 'seoul' || raw === '서울' || raw === '서울특별시') return true;
  if (raw === guName || (guCode && raw === guCode)) return true;
  if (
    raw.startsWith('서울/') ||
    raw.startsWith('서울 ') ||
    raw.startsWith('서울특별시/') ||
    raw.startsWith('서울특별시 ')
  ) {
    const sub = raw.replace(/^서울(?:특별시)?[/\s]+/, '').trim();
    if (!sub) return false;
    return sub === guName || (guCode && sub === guCode);
  }
  return false;
}

function shockMatchesSido(shock, sidoName) {
  if (!shock || typeof shock !== 'object') return false;
  const raw = typeof shock.region === 'string' ? shock.region.trim() : '';
  const lower = raw.toLowerCase();
  if (!raw || lower === 'all' || raw === '전국' || lower === 'korea' || raw === '대한민국') return true;
  if (raw === sidoName) return true;
  const enMatch = SIDO_EN_TO_SHORT[lower];
  if (enMatch && enMatch === sidoName) return true;
  if (raw.includes('/')) {
    const prefix = raw.split('/')[0].trim();
    const suffix = raw.slice(raw.indexOf('/') + 1).trim();
    if (!prefix || !suffix) return false;
    if (sidoName === '서울') {
      if (prefix === '서울' || prefix === '서울특별시' || SIDO_EN_TO_SHORT[prefix.toLowerCase()] === '서울') {
        return SEOUL_GU_SET.has(suffix) || SEOUL_GU_CODE_SET.has(suffix);
      }
      return false;
    }
    if (prefix === sidoName || SIDO_EN_TO_SHORT[prefix.toLowerCase()] === sidoName) return true;
    return false;
  }
  if (sidoName === '서울') {
    if (raw === '서울특별시' || SEOUL_GU_SET.has(raw) || SEOUL_GU_CODE_SET.has(raw)) {
      return true;
    }
    if (raw.startsWith('서울 ') || raw.startsWith('서울특별시 ')) {
      const sub = raw.replace(/^서울(?:특별시)?\s+/, '').trim();
      return Boolean(sub) && (SEOUL_GU_SET.has(sub) || SEOUL_GU_CODE_SET.has(sub));
    }
  }
  if (raw.startsWith(sidoName) && (raw.endsWith('특별시') || raw.endsWith('광역시') || raw.endsWith('특별자치시') || raw.endsWith('도') || raw.endsWith('특별자치도'))) {
    return true;
  }
  return false;
}

// Seasonal waves over 52-week year (week 0 = early Jan, week 30 = late Jul/early Aug, week 48 = late Nov)
function seasonalHeatBase(seasonPhaseWeek) {
  const angle = (2 * Math.PI * (seasonPhaseWeek - 30)) / 52;
  const wave = Math.max(0, Math.cos(angle));
  return 2.0 + 18.0 * Math.pow(wave, 2.2);
}

function seasonalColdBase(seasonPhaseWeek) {
  const angle = (2 * Math.PI * (seasonPhaseWeek - 3)) / 52;
  const wave = Math.max(0, Math.cos(angle));
  return 1.5 + 16.5 * Math.pow(wave, 2.2);
}

function seasonalPm25Offset(seasonPhaseWeek) {
  // Winter/spring peak around week 6 (Feb/Mar), summer monsoon washout around week 31 (Aug)
  const angle = (2 * Math.PI * (seasonPhaseWeek - 6)) / 52;
  return 3.8 * Math.cos(angle);
}

function seasonalGridBaseLoadGw(seasonPhaseWeek) {
  // Bimodal Korea power-demand curve: summer cooling peak (~89 GW at wk 31), winter heating peak (~87 GW at wk 2),
  // spring/autumn shoulder (~73 GW). Anchored below KPX all-time peaks (97.1 summer / 94.5 winter) so shocks push into peak territory.
  const summerWave = Math.max(0, Math.cos((2 * Math.PI * (seasonPhaseWeek - 31)) / 52));
  const winterWave = Math.max(0, Math.cos((2 * Math.PI * (seasonPhaseWeek - 2)) / 52));
  return 73.5 + 15.0 * Math.pow(summerWave, 1.8) + 12.8 * Math.pow(winterWave, 1.8);
}

export function loadClimateEnergyData(root = REPO_ROOT) {
  const seoulSocial = readJsonOptional(path.join(root, 'public', 'data', 'social', 'seoul-social.json'));
  const livingPop = readJsonOptional(path.join(root, 'research', 'seoulsim', 'data', 'living-pop-gu-2025.json'));
  const koreaGov = readJsonOptional(path.join(root, 'public', 'data', 'gov', 'korea-gov.json'));
  const nationalEcon = readJsonOptional(path.join(root, 'public', 'data', 'economy', 'national.json'));
  const koreaTargets = readJsonOptional(path.join(root, 'research', 'seoulsim', 'data', 'korea-targets.json'));

  // Extract 25-gu areaKm2 from korea-gov.json (units where short === '서울')
  const areaByGuName = Object.create(null);
  if (koreaGov && Array.isArray(koreaGov.units)) {
    for (let i = 0; i < koreaGov.units.length; i++) {
      const u = koreaGov.units[i];
      if (!u || typeof u !== 'object') continue;
      if (u.short !== '서울') continue;
      const gName = safeStr(u.name, 24);
      const area = finiteOr(u.area, 0);
      if (gName && SEOUL_GU_SET.has(gName) && area > 0 && area < 200) {
        areaByGuName[gName] = area;
      }
    }
  }

  // Extract 25-gu mean building-intensity heat index from seoul-social.json cells + heat.cell.heat
  const heatSum = new Array(25).fill(0);
  const heatCnt = new Array(25).fill(0);
  if (
    seoulSocial &&
    Array.isArray(seoulSocial.cells) &&
    seoulSocial.heat &&
    seoulSocial.heat.cell &&
    Array.isArray(seoulSocial.heat.cell.heat) &&
    seoulSocial.cells.length === seoulSocial.heat.cell.heat.length
  ) {
    const nCells = seoulSocial.cells.length;
    for (let i = 0; i < nCells; i++) {
      const cell = seoulSocial.cells[i];
      if (!Array.isArray(cell) || cell.length < 3) continue;
      const gi = cell[2];
      const hv = finiteOr(seoulSocial.heat.cell.heat[i], NaN);
      if (Number.isInteger(gi) && gi >= 0 && gi < 25 && Number.isFinite(hv)) {
        heatSum[gi] += hv;
        heatCnt[gi] += 1;
      }
    }
  }

  const gus = [];
  let seoulTotalNightPop = 0;
  let seoulTotalAreaKm2 = 0;

  for (let i = 0; i < 25; i++) {
    const fb = FALLBACK_GU_ROWS[i];
    const name = SEOUL_GU_NAMES[i];
    const code = SEOUL_GU_CODES[i];
    const areaKm2 = Object.hasOwn(areaByGuName, name) ? areaByGuName[name] : fb[1];
    const heatCellMean = heatCnt[i] > 0 ? clamp(heatSum[i] / heatCnt[i], 0.5, 1.5) : fb[2];

    let nightPop = fb[3];
    let dayPop = fb[4];
    if (livingPop && livingPop.tot && Object.hasOwn(livingPop.tot, code)) {
      const row = livingPop.tot[code];
      if (row && Array.isArray(row.wd) && row.wd.length >= 15) {
        nightPop = clamp(finiteOr(row.wd[3], fb[3]), 50000, 2000000);
        dayPop = clamp(finiteOr(row.wd[14], fb[4]), 50000, 3000000);
      }
    }

    const greenRiverModeration = fb[5];
    const dayNightRatio = clamp(dayPop / Math.max(1, nightPop), 0.5, 4.0);
    const dayDensityPerKm2 = clamp(dayPop / Math.max(1, areaKm2), 1000, 80000);

    // Normalized urban density score in [0.15, 1.00] combining building intensity, daytime density, and CBD activity
    const heatNorm = clamp((heatCellMean - 0.78) / 0.36, 0, 1);
    const densNorm = clamp((dayDensityPerKm2 - 8000) / 36000, 0, 1);
    const cbdNorm = clamp((dayNightRatio - 0.75) / 2.0, 0, 1);
    const urbanDensityScore = r4(clamp(0.48 * heatNorm + 0.30 * densNorm + 0.22 * cbdNorm, 0.12, 1.0));

    // Calibrated spatial baseline UHI anomaly (+C over rural/green reference; ~0.8 C to ~2.7 C)
    const baseUhiC = r3(clamp(1.25 + 1.45 * urbanDensityScore - 0.78 * greenRiverModeration, 0.45, 3.2));
    // Calibrated district PM2.5 spatial offset around Seoul baseline (-1.4 to +2.4 ug/m3)
    const basePm25Offset = r3(clamp((urbanDensityScore - 0.48) * 3.4 + (0.40 - greenRiverModeration) * 1.8, -2.0, 3.0));

    seoulTotalNightPop += nightPop;
    seoulTotalAreaKm2 += areaKm2;

    gus.push({
      index: i,
      code,
      name,
      areaKm2: r2(areaKm2),
      nightPop: Math.round(nightPop),
      dayPop: Math.round(dayPop),
      dayNightRatio: r3(dayNightRatio),
      heatCellMean: r4(heatCellMean),
      urbanDensityScore,
      greenRiverModeration: r3(greenRiverModeration),
      baseUhiC,
      basePm25Offset,
    });
  }

  // Extract 17-sido population and industrial share from korea-targets.json + public/data/economy/national.json
  const natSectors = nationalEcon && Array.isArray(nationalEcon.sectors) ? nationalEcon.sectors : null;
  const uIdx = natSectors ? natSectors.indexOf('UTIL') : -1;
  const mIdx = natSectors ? natSectors.indexOf('MFG') : -1;
  const tIdx = natSectors ? natSectors.indexOf('TRANS') : -1;
  const nSec = natSectors ? natSectors.length : 0;

  const sidos = [];
  let nationTotalPop = 0;

  for (let i = 0; i < 17; i++) {
    const fb = FALLBACK_SIDO_ROWS[i];
    const name = KOREA_SIDO_NAMES[i];
    let pop = fb[1];
    if (koreaTargets && Array.isArray(koreaTargets.ageStructure) && koreaTargets.ageStructure[i]) {
      const aRow = koreaTargets.ageStructure[i];
      if (aRow && typeof aRow === 'object') {
        const p = finiteOr(aRow.total, 0);
        if (p > 100000) pop = p;
      }
    } else if (nationalEcon && Array.isArray(nationalEcon.gu) && nationalEcon.gu[i]) {
      const p = finiteOr(nationalEcon.gu[i].residents, 0);
      if (p > 100000) pop = p;
    }

    let industrialShare = fb[2];
    if (
      nationalEcon &&
      Array.isArray(nationalEcon.E0) &&
      nSec > 0 &&
      uIdx >= 0 &&
      mIdx >= 0 &&
      tIdx >= 0 &&
      nationalEcon.E0.length >= (i + 1) * nSec
    ) {
      let tot = 0;
      for (let s = 0; s < nSec; s++) {
        tot += Math.max(0, finiteOr(nationalEcon.E0[i * nSec + s], 0));
      }
      if (tot > 0) {
        const ind =
          Math.max(0, finiteOr(nationalEcon.E0[i * nSec + uIdx], 0)) +
          Math.max(0, finiteOr(nationalEcon.E0[i * nSec + mIdx], 0)) +
          Math.max(0, finiteOr(nationalEcon.E0[i * nSec + tIdx], 0));
        industrialShare = clamp(ind / tot, 0.05, 0.65);
      }
    }

    nationTotalPop += pop;
    sidos.push({
      index: i,
      name,
      nameEn: SIDO_EN[name] || name,
      pop: Math.round(pop),
      industrialShare: r4(industrialShare),
      basePm25Offset: fb[3],
    });
  }

  return {
    gus,
    sidos,
    seoulTotalNightPop: Math.max(1, Math.round(seoulTotalNightPop)),
    seoulTotalAreaKm2: r2(seoulTotalAreaKm2),
    nationTotalPop: Math.max(1, Math.round(nationTotalPop)),
    plantFleet: loadPlantFleet(root), // real plants by province (2021 release), read by summarizeClimateEnergy only
  };
}

function extractPolicyInputs(ctx) {
  const rawSeoulPol = ctx && typeof ctx === 'object' ? ctx.seoulPolicy : null;
  const rawNationPol = ctx && typeof ctx === 'object' ? ctx.nationPolicy : null;
  const seoulPol = rawSeoulPol && typeof rawSeoulPol === 'object' && !Array.isArray(rawSeoulPol) ? rawSeoulPol : null;
  const nationPol = rawNationPol && typeof rawNationPol === 'object' && !Array.isArray(rawNationPol) ? rawNationPol : null;
  const seoulShare = sanitizeCleanKeyMap(seoulPol ? seoulPol.share : null, 12);
  const nationShare = sanitizeCleanKeyMap(nationPol ? nationPol.share : null, 16);

  // Clamp every scalar individually BEFORE arithmetic so 1e308 / -1e308 can never overflow to NaN
  const wfh = clamp(finiteOr(seoulPol ? seoulPol.wfh : 0.12, 0.12), 0, 0.6);
  const fare = clamp(finiteOr(seoulPol ? seoulPol.fare : 0, 0), -0.5, 0.5);
  const equity = clamp(finiteOr(seoulPol ? seoulPol.equity : 0.25, 0.25), 0, 1);

  const transitShare = clamp(finiteOr(seoulShare.transit, 0.26), 0, 1);
  const safetyShare = clamp(finiteOr(seoulShare.safety, 0.22), 0, 1);
  const socShare = clamp(finiteOr(nationShare.soc, 0.04), 0, 1);
  const industryShare = clamp(finiteOr(nationShare.industry, 0.11), 0, 1);
  const nationSafetyShare = clamp(finiteOr(nationShare.safety, 0.03), 0, 1);

  // Signed deltas relative to default baselines (0 at default policy)
  const wfhDelta = clamp(wfh - 0.12, -0.15, 0.48);
  const transitBoost = clamp((transitShare - 0.26) * 2.2 - fare * 0.45, -0.5, 0.8);
  const coolCityBoost = clamp((safetyShare - 0.22) * 1.8 + (equity - 0.25) * 0.55, -0.4, 0.8);
  const gridTransitionBoost = clamp(
    (socShare - 0.04) * 3.5 + (industryShare - 0.11) * 2.2 + (nationSafetyShare - 0.03) * 1.2,
    -0.5,
    1.2,
  );

  return {
    wfh,
    wfhDelta,
    transitBoost,
    coolCityBoost,
    gridTransitionBoost,
  };
}

function buildInitialGuState(gMeta, seasonPhaseWeek) {
  const seasPm = seasonalPm25Offset(seasonPhaseWeek);
  const baseHeat = seasonalHeatBase(seasonPhaseWeek);
  const baseCold = seasonalColdBase(seasonPhaseWeek);

  const uhiAnomalyC = r3(clamp(gMeta.baseUhiC, -0.5, 6.0));
  const pm25UgM3 = r2(clamp(CLIMATE_MODEL_PARAMS.seoulPm25CalibratedMeanUgM3 + seasPm + gMeta.basePm25Offset, 4.0, 32.0));
  const heatStressIndex = r2(clamp(baseHeat * (0.78 + 0.18 * uhiAnomalyC), 0, 100));
  const coldStressIndex = r2(clamp(baseCold * (1.06 - 0.05 * uhiAnomalyC), 0, 100));

  return {
    uhiAnomalyC,
    pm25UgM3,
    heatStressIndex,
    coldStressIndex,
  };
}

function buildInitialSidoState(sdMeta, seasonPhaseWeek) {
  const seasPm = seasonalPm25Offset(seasonPhaseWeek);
  const baseHeat = seasonalHeatBase(seasonPhaseWeek);
  const baseCold = seasonalColdBase(seasonPhaseWeek);

  const pm25UgM3 = r2(clamp(MOE_PM25_BANDS.nationalAnnualMean2024UgM3 + seasPm * 0.92 + sdMeta.basePm25Offset, 4.0, 32.0));
  const heatStressIndex = r2(clamp(baseHeat * (0.95 + 0.12 * sdMeta.industrialShare), 0, 100));
  const coldStressIndex = r2(clamp(baseCold, 0, 100));

  return {
    pm25UgM3,
    heatStressIndex,
    coldStressIndex,
  };
}

function aggregateSeoulFromGu(data, guStates) {
  let uhiSum = 0;
  let uhiMax = -Infinity;
  let uhiMin = Infinity;
  let hottestIdx = 0;
  let coolestIdx = 0;
  let pm25Sum = 0;
  let worstPm25 = -Infinity;
  let worstPm25Idx = 0;
  let heatSum = 0;
  let coldSum = 0;

  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gs = guStates[i];
    const w = gMeta.nightPop / data.seoulTotalNightPop;
    uhiSum += w * gs.uhiAnomalyC;
    pm25Sum += w * gs.pm25UgM3;
    heatSum += w * gs.heatStressIndex;
    coldSum += w * gs.coldStressIndex;
    if (gs.uhiAnomalyC > uhiMax) {
      uhiMax = gs.uhiAnomalyC;
      hottestIdx = i;
    }
    if (gs.uhiAnomalyC < uhiMin) {
      uhiMin = gs.uhiAnomalyC;
      coolestIdx = i;
    }
    if (gs.pm25UgM3 > worstPm25) {
      worstPm25 = gs.pm25UgM3;
      worstPm25Idx = i;
    }
  }

  return {
    uhiMeanAnomalyC: r3(uhiSum),
    uhiMaxAnomalyC: r3(uhiMax),
    uhiMinAnomalyC: r3(uhiMin),
    hottestGu: data.gus[hottestIdx].name,
    coolestGu: data.gus[coolestIdx].name,
    worstPm25Gu: data.gus[worstPm25Idx].name,
    pm25UgM3: r2(pm25Sum),
    heatStressIndex: r2(heatSum),
    coldStressIndex: r2(coldSum),
  };
}

export function initClimateEnergyState(dataInput = null) {
  const data = dataInput && Array.isArray(dataInput.gus) && dataInput.gus.length === 25 ? dataInput : loadClimateEnergyData();
  const seasonPhaseWeek = 48; // Aligns with KO-OP 2026-11-30 start and epidemiology-live.mjs

  const gu = data.gus.map(g => buildInitialGuState(g, seasonPhaseWeek));
  const seoulAgg = aggregateSeoulFromGu(data, gu);

  const sido = data.sidos.map((sd, idx) => {
    if (idx === 0) {
      return {
        pm25UgM3: seoulAgg.pm25UgM3,
        heatStressIndex: seoulAgg.heatStressIndex,
        coldStressIndex: seoulAgg.coldStressIndex,
      };
    }
    return buildInitialSidoState(sd, seasonPhaseWeek);
  });

  const baseLoadGw = r2(seasonalGridBaseLoadGw(seasonPhaseWeek));
  const supplyCapacityGw = r2(CLIMATE_MODEL_PARAMS.baseSupplyCapacityGw);
  const renewableSharePct = r2(MOTIE_POWER_MIX_2024.renewablePct);
  const storageSharePct = r2(CLIMATE_MODEL_PARAMS.baseStorageSharePct);
  const storageCapacityGwh = r2(CLIMATE_MODEL_PARAMS.baseStorageCapacityGwh);
  const carbonIntensityGPerKwh = r1(MCEE_GRID_EMISSION_FACTOR_2023.gCo2EqPerKwh);

  return {
    schema: CLIMATE_ENERGY_SCHEMA,
    week: 0,
    seasonPhaseWeek,
    data,
    gu,
    sido,
    grid: {
      peakLoadGw: baseLoadGw,
      supplyCapacityGw,
      renewableSharePct,
      storageSharePct,
      storageCapacityGwh,
      carbonIntensityGPerKwh,
    },
    airQualityAlertActive: seoulAgg.pm25UgM3 > MOE_PM25_BANDS.moderateMax,
    heatwaveAlertActive: false,
    coldWaveAlertActive: false,
  };
}

export function stepClimateEnergyWeek(state, ctx = {}) {
  if (
    !state ||
    !state.data ||
    !Array.isArray(state.gu) ||
    state.gu.length !== 25 ||
    !Array.isArray(state.sido) ||
    state.sido.length !== 17 ||
    !state.grid
  ) {
    throw new Error('Invalid climate-energy state');
  }

  const data = state.data;
  const pol = extractPolicyInputs(ctx);

  // Single-read dense TOCTOU-safe capture of ctx.activeShocks (cap 256, Object.hasOwn)
  const rawShocks = ctx && typeof ctx === 'object' ? ctx.activeShocks : null;
  const shocks = [];
  if (Array.isArray(rawShocks)) {
    const maxLen = Math.min(rawShocks.length, 256);
    for (let i = 0; i < maxLen; i++) {
      if (!Object.hasOwn(rawShocks, i)) continue;
      const item = rawShocks[i];
      if (!item || typeof item !== 'object') continue;
      const rawKind = item.kind;
      const kind = typeof rawKind === 'string' ? rawKind.trim() : '';
      const rawRegion = item.region;
      const region = typeof rawRegion === 'string' ? rawRegion : 'all';
      const severity = clamp(finiteOr(item.severity, 0.5), 0, 1);
      shocks.push({ kind, region, severity });
    }
  }

  const curWeek = typeof state.week === 'number' && Number.isFinite(state.week)
    ? clamp(Math.trunc(state.week), 0, 1_000_000)
    : 0;
  const curPhase = typeof state.seasonPhaseWeek === 'number' && Number.isFinite(state.seasonPhaseWeek)
    ? Math.trunc(state.seasonPhaseWeek)
    : 48;
  state.week = cleanZero(Math.min(1_000_000, curWeek + 1));
  state.seasonPhaseWeek = cleanZero(((((curPhase % 52) + 52) % 52) + 1) % 52);

  const seasPm = seasonalPm25Offset(state.seasonPhaseWeek);
  const baseHeat = seasonalHeatBase(state.seasonPhaseWeek);
  const baseCold = seasonalColdBase(state.seasonPhaseWeek);

  // Clean-energy transition moves supply capacity, renewables, storage, and carbon intensity gradually
  const renTarget = clamp(
    MOTIE_POWER_MIX_2024.renewablePct + pol.gridTransitionBoost * 9.5 + pol.transitBoost * 1.2,
    6.0,
    55.0,
  );
  const storageShareTarget = clamp(
    CLIMATE_MODEL_PARAMS.baseStorageSharePct + pol.gridTransitionBoost * 4.2,
    0.5,
    25.0,
  );
  const storageGwhTarget = clamp(
    CLIMATE_MODEL_PARAMS.baseStorageCapacityGwh + pol.gridTransitionBoost * 24.0,
    4.0,
    180.0,
  );
  const supplyTargetGw = clamp(
    CLIMATE_MODEL_PARAMS.baseSupplyCapacityGw + pol.gridTransitionBoost * 8.5 + (storageGwhTarget - 12.0) * 0.12,
    92.0,
    145.0,
  );

  const alphaTrans = CLIMATE_MODEL_PARAMS.emaAlphaTransition;
  state.grid.renewableSharePct = r2(
    clamp(state.grid.renewableSharePct + alphaTrans * (renTarget - state.grid.renewableSharePct), 5.0, 65.0),
  );
  state.grid.storageSharePct = r2(
    clamp(state.grid.storageSharePct + alphaTrans * (storageShareTarget - state.grid.storageSharePct), 0.2, 30.0),
  );
  state.grid.storageCapacityGwh = r2(
    clamp(state.grid.storageCapacityGwh + alphaTrans * (storageGwhTarget - state.grid.storageCapacityGwh), 2.0, 200.0),
  );
  state.grid.supplyCapacityGw = r2(
    clamp(state.grid.supplyCapacityGw + alphaTrans * (supplyTargetGw - state.grid.supplyCapacityGw), 90.0, 150.0),
  );

  // Clean-energy carbon reduction feeds gently back into industrial/coal PM2.5
  const cleanPmReduction = clamp(
    (state.grid.renewableSharePct - MOTIE_POWER_MIX_2024.renewablePct) * 0.35 + pol.gridTransitionBoost * 1.6,
    -3.0,
    10.0,
  );

  // Seoul 25-gu updates: strictly filtered via shockMatchesGu (zero leakage from non-Seoul shocks)
  let seoulMaxHeatSev = 0;
  let seoulMaxColdSev = 0;
  let seoulMaxDustSev = 0;

  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gs = state.gu[i];

    let heatSev = 0;
    let coldSev = 0;
    let dustSev = 0;
    let weatherSev = 0;
    let strikeSev = 0;

    for (let si = 0; si < shocks.length; si++) {
      const s = shocks[si];
      if (!shockMatchesGu(s, gMeta.name, gMeta.code)) continue;
      const sev = s.severity;
      if (s.kind === 'heatwave' && sev > heatSev) heatSev = sev;
      if (s.kind === 'cold_wave' && sev > coldSev) coldSev = sev;
      if (s.kind === 'fine_dust' && sev > dustSev) dustSev = sev;
      if (s.kind === 'weather' && sev > weatherSev) weatherSev = sev;
      if (s.kind === 'transit_strike' && sev > strikeSev) strikeSev = sev;
    }

    if (heatSev > seoulMaxHeatSev) seoulMaxHeatSev = heatSev;
    if (coldSev > seoulMaxColdSev) seoulMaxColdSev = coldSev;
    if (dustSev > seoulMaxDustSev) seoulMaxDustSev = dustSev;

    // 1. UHI anomaly (+C): urban density & waste heat vs green/Han-river moderation + urban cooling policy
    const uhiTarget = clamp(
      gMeta.baseUhiC +
        1.35 * heatSev * (0.75 + 0.45 * gMeta.urbanDensityScore) -
        0.25 * weatherSev -
        0.18 * coldSev -
        0.48 * pol.wfhDelta * (0.6 + 0.8 * gMeta.urbanDensityScore) -
        0.32 * pol.transitBoost -
        0.55 * pol.coolCityBoost,
      -0.3,
      5.8,
    );
    gs.uhiAnomalyC = r3(clamp(gs.uhiAnomalyC + CLIMATE_MODEL_PARAMS.emaAlphaUhi * (uhiTarget - gs.uhiAnomalyC), -0.5, 6.0));

    // 2. PM2.5 (ug/m3): baseline + seasonal wave + traffic/WFH/transit/clean-grid + fine_dust / washout shocks
    const trafficPmDelta = -5.5 * pol.wfhDelta - 4.2 * pol.transitBoost + 4.5 * strikeSev;
    const dustShockPm = 44.0 * dustSev * (0.90 + 0.22 * gMeta.urbanDensityScore);
    const washoutPm = -6.0 * weatherSev;
    // Unshocked target strictly capped below 32 ug/m3 so baseline never triggers dust alerts falsely
    const rawPmTarget =
      CLIMATE_MODEL_PARAMS.seoulPm25CalibratedMeanUgM3 +
      seasPm +
      gMeta.basePm25Offset +
      trafficPmDelta -
      cleanPmReduction +
      dustShockPm +
      washoutPm;
    const pmUpper = dustSev > 0 ? 145.0 : 32.0;
    const pmTarget = clamp(rawPmTarget, 4.0, pmUpper);
    gs.pm25UgM3 = r2(clamp(gs.pm25UgM3 + CLIMATE_MODEL_PARAMS.emaAlphaPm25 * (pmTarget - gs.pm25UgM3), 3.0, 148.0));

    // 3. Heat & Cold stress indices (0..100)
    const heatTarget = clamp(
      (baseHeat + 58.0 * heatSev) * (0.76 + 0.20 * Math.max(0, gs.uhiAnomalyC)) * clamp(1 - 0.16 * pol.coolCityBoost, 0.70, 1.25),
      0,
      100,
    );
    const coldTarget = clamp(
      (baseCold + 58.0 * coldSev + 14.0 * weatherSev) * (1.06 - 0.05 * Math.max(0, gs.uhiAnomalyC)) * clamp(1 - 0.10 * pol.coolCityBoost, 0.78, 1.20),
      0,
      100,
    );
    gs.heatStressIndex = r2(
      clamp(gs.heatStressIndex + CLIMATE_MODEL_PARAMS.emaAlphaStress * (heatTarget - gs.heatStressIndex), 0, 100),
    );
    gs.coldStressIndex = r2(
      clamp(gs.coldStressIndex + CLIMATE_MODEL_PARAMS.emaAlphaStress * (coldTarget - gs.coldStressIndex), 0, 100),
    );
  }

  // Mirror Seoul aggregate onto sido[0]
  const seoulAgg = aggregateSeoulFromGu(data, state.gu);
  state.sido[0].pm25UgM3 = seoulAgg.pm25UgM3;
  state.sido[0].heatStressIndex = seoulAgg.heatStressIndex;
  state.sido[0].coldStressIndex = seoulAgg.coldStressIndex;

  // Update sidos 1..16 strictly from their own matched shocks
  let weightedNatHeatSev = (data.sidos[0].pop / data.nationTotalPop) * seoulMaxHeatSev;
  let weightedNatColdSev = (data.sidos[0].pop / data.nationTotalPop) * seoulMaxColdSev;
  let weightedNatHeatIdx = (data.sidos[0].pop / data.nationTotalPop) * seoulAgg.heatStressIndex;
  let weightedNatColdIdx = (data.sidos[0].pop / data.nationTotalPop) * seoulAgg.coldStressIndex;

  for (let i = 1; i < 17; i++) {
    const sdMeta = data.sidos[i];
    const sdState = state.sido[i];

    let heatSev = 0;
    let coldSev = 0;
    let dustSev = 0;
    let weatherSev = 0;
    let strikeSev = 0;

    for (let si = 0; si < shocks.length; si++) {
      const s = shocks[si];
      if (!shockMatchesSido(s, sdMeta.name)) continue;
      const sev = s.severity;
      if (s.kind === 'heatwave' && sev > heatSev) heatSev = sev;
      if (s.kind === 'cold_wave' && sev > coldSev) coldSev = sev;
      if (s.kind === 'fine_dust' && sev > dustSev) dustSev = sev;
      if (s.kind === 'weather' && sev > weatherSev) weatherSev = sev;
      if (s.kind === 'transit_strike' && sev > strikeSev) strikeSev = sev;
    }

    const rawPmTarget =
      MOE_PM25_BANDS.nationalAnnualMean2024UgM3 +
      seasPm * 0.92 +
      sdMeta.basePm25Offset -
      cleanPmReduction * (0.75 + 1.2 * sdMeta.industrialShare) -
      1.8 * pol.wfhDelta +
      42.0 * dustSev -
      5.5 * weatherSev +
      2.5 * strikeSev;
    const pmUpper = dustSev > 0 ? 145.0 : 32.0;
    const pmTarget = clamp(rawPmTarget, 3.5, pmUpper);
    sdState.pm25UgM3 = r2(
      clamp(sdState.pm25UgM3 + CLIMATE_MODEL_PARAMS.emaAlphaPm25 * (pmTarget - sdState.pm25UgM3), 3.0, 148.0),
    );

    const heatTarget = clamp((baseHeat + 56.0 * heatSev) * (0.95 + 0.14 * sdMeta.industrialShare), 0, 100);
    const coldTarget = clamp(baseCold + 56.0 * coldSev + 12.0 * weatherSev, 0, 100);
    sdState.heatStressIndex = r2(
      clamp(sdState.heatStressIndex + CLIMATE_MODEL_PARAMS.emaAlphaStress * (heatTarget - sdState.heatStressIndex), 0, 100),
    );
    sdState.coldStressIndex = r2(
      clamp(sdState.coldStressIndex + CLIMATE_MODEL_PARAMS.emaAlphaStress * (coldTarget - sdState.coldStressIndex), 0, 100),
    );

    const wPop = sdMeta.pop / data.nationTotalPop;
    weightedNatHeatSev += wPop * heatSev;
    weightedNatColdSev += wPop * coldSev;
    weightedNatHeatIdx += wPop * sdState.heatStressIndex;
    weightedNatColdIdx += wPop * sdState.coldStressIndex;
  }

  // National Power Grid: peak load reacts to seasonal baseline + national heat/cold surge + Seoul UHI + WFH/efficiency
  const baseLoadGw = seasonalGridBaseLoadGw(state.seasonPhaseWeek);
  const seoulUhiLoadGw = clamp(Math.max(0, seoulAgg.uhiMeanAnomalyC - 1.5) * 1.1, 0, 3.5);
  const heatLoadSurgeGw = weightedNatHeatSev * 14.8 + Math.max(0, weightedNatHeatIdx - 30.0) * 0.075;
  const coldLoadSurgeGw = weightedNatColdSev * 13.8 + Math.max(0, weightedNatColdIdx - 26.0) * 0.075;
  const demandModerationGw =
    pol.wfhDelta * 4.5 + pol.coolCityBoost * 2.2 + Math.max(0, state.grid.storageSharePct - 1.8) * 0.35;

  const peakLoadTargetGw = clamp(
    baseLoadGw + seoulUhiLoadGw + heatLoadSurgeGw + coldLoadSurgeGw - demandModerationGw,
    45.0,
    132.0,
  );
  state.grid.peakLoadGw = r2(
    clamp(
      state.grid.peakLoadGw + CLIMATE_MODEL_PARAMS.emaAlphaGridLoad * (peakLoadTargetGw - state.grid.peakLoadGw),
      45.0,
      135.0,
    ),
  );

  // Dispatch carbon intensity falls as renewables + storage replace coal/LNG peakers, and rises slightly under peak peaker dispatch
  const reserveRatio = (state.grid.supplyCapacityGw - state.grid.peakLoadGw) / Math.max(1, state.grid.peakLoadGw);
  const peakerCarbonLift = reserveRatio < 0.12 ? clamp((0.12 - reserveRatio) * 280.0, 0, 45.0) : 0;
  const carbonTarget = clamp(
    MCEE_GRID_EMISSION_FACTOR_2023.gCo2EqPerKwh -
      (state.grid.renewableSharePct - MOTIE_POWER_MIX_2024.renewablePct) * 6.2 -
      (state.grid.storageSharePct - CLIMATE_MODEL_PARAMS.baseStorageSharePct) * 2.4 +
      peakerCarbonLift,
    120.0,
    620.0,
  );
  state.grid.carbonIntensityGPerKwh = r1(
    clamp(
      state.grid.carbonIntensityGPerKwh +
        CLIMATE_MODEL_PARAMS.emaAlphaTransition * (carbonTarget - state.grid.carbonIntensityGPerKwh),
      100.0,
      650.0,
    ),
  );

  state.airQualityAlertActive = seoulMaxDustSev > 0 || seoulAgg.pm25UgM3 > MOE_PM25_BANDS.moderateMax;
  state.heatwaveAlertActive = seoulMaxHeatSev >= 0.35 || seoulAgg.heatStressIndex >= 42.0;
  state.coldWaveAlertActive = seoulMaxColdSev >= 0.35 || seoulAgg.coldStressIndex >= 38.0;

  return state;
}

export function summarizeClimateEnergy(state) {
  const st = state && state.data ? state : initClimateEnergyState();
  const data = st.data;

  const seoulAgg = aggregateSeoulFromGu(data, st.gu);
  const seoulBand = classifyMoePm25(seoulAgg.pm25UgM3);
  const seoulOutdoorMod = computeOutdoorActivityModifier(seoulAgg.pm25UgM3);
  const seoulOutdoorModPct = r2((1 - seoulOutdoorMod) * 100);

  // Build 25-gu district summaries
  const districts = [];
  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gs = st.gu[i];
    const band = classifyMoePm25(gs.pm25UgM3);
    const outMod = computeOutdoorActivityModifier(gs.pm25UgM3);
    districts.push({
      code: gMeta.code,
      name: gMeta.name,
      areaKm2: gMeta.areaKm2,
      urbanDensityScore: gMeta.urbanDensityScore,
      greenRiverModeration: gMeta.greenRiverModeration,
      uhiAnomalyC: r3(gs.uhiAnomalyC),
      pm25UgM3: r2(gs.pm25UgM3),
      pm25BandKo: band.bandKo,
      pm25BandEn: band.bandEn,
      outdoorActivityModifier: outMod,
      heatStressIndex: r2(gs.heatStressIndex),
      coldStressIndex: r2(gs.coldStressIndex),
      estimated: true,
    });
  }

  // Build 17-sido summaries + population-weighted national aggregates
  const sido = [];
  let natPm25Sum = 0;
  let natHeatSum = 0;
  let natColdSum = 0;

  for (let i = 0; i < 17; i++) {
    const sdMeta = data.sidos[i];
    const sdState = st.sido[i];
    const band = classifyMoePm25(sdState.pm25UgM3);
    const w = sdMeta.pop / data.nationTotalPop;
    natPm25Sum += w * sdState.pm25UgM3;
    natHeatSum += w * sdState.heatStressIndex;
    natColdSum += w * sdState.coldStressIndex;
    sido.push({
      name: sdMeta.name,
      pm25UgM3: r2(sdState.pm25UgM3),
      pm25BandKo: band.bandKo,
      pm25BandEn: band.bandEn,
      heatStressIndex: r2(sdState.heatStressIndex),
      coldStressIndex: r2(sdState.coldStressIndex),
      estimated: true,
    });
  }

  const natPm25 = r2(natPm25Sum);
  const natBand = classifyMoePm25(natPm25);

  // Power grid summary
  const peakLoadGw = r2(st.grid.peakLoadGw);
  const supplyCapacityGw = r2(st.grid.supplyCapacityGw);
  const reserveGw = r2(supplyCapacityGw - peakLoadGw);
  const reserveMarginPct = r2((reserveGw / Math.max(1, peakLoadGw)) * 100);
  const resStatus = classifyReserveMarginStatus(reserveMarginPct);
  const kpxAlertStage = classifyKpxReserveStage(reserveGw);
  const carbonIntensityGPerKwh = r1(st.grid.carbonIntensityGPerKwh);
  // Normalized 0..100 index (600 gCO2eq/kWh -> 100; 2023 baseline 417.3 -> 69.55)
  const carbonIntensityIndex = r2(clamp((carbonIntensityGPerKwh / 600.0) * 100, 0, 100));

  const topUhiGuList = [...districts]
    .sort((a, b) => b.uhiAnomalyC - a.uhiAnomalyC || a.code.localeCompare(b.code))
    .slice(0, 5)
    .map(d => ({
      code: d.code,
      name: d.name,
      uhiAnomalyC: d.uhiAnomalyC,
      heatStressIndex: d.heatStressIndex,
    }));

  const topPm25GuList = [...districts]
    .sort((a, b) => b.pm25UgM3 - a.pm25UgM3 || a.code.localeCompare(b.code))
    .slice(0, 5)
    .map(d => ({
      code: d.code,
      name: d.name,
      pm25UgM3: d.pm25UgM3,
      pm25BandKo: d.pm25BandKo,
      outdoorActivityModifier: d.outdoorActivityModifier,
    }));

  return {
    ok: true,
    schema: CLIMATE_ENERGY_SCHEMA,
    week: cleanZero(st.week),
    seasonPhaseWeek: cleanZero(st.seasonPhaseWeek),
    guCount: 25,
    sidoCount: 17,
    seoul: {
      uhiMeanAnomalyC: seoulAgg.uhiMeanAnomalyC,
      uhiMaxAnomalyC: seoulAgg.uhiMaxAnomalyC,
      uhiMinAnomalyC: seoulAgg.uhiMinAnomalyC,
      hottestGu: seoulAgg.hottestGu,
      coolestGu: seoulAgg.coolestGu,
      worstPm25Gu: seoulAgg.worstPm25Gu,
      pm25UgM3: seoulAgg.pm25UgM3,
      pm25BandKo: seoulBand.bandKo,
      pm25BandEn: seoulBand.bandEn,
      outdoorActivityModifier: seoulOutdoorMod,
      outdoorModerationPct: seoulOutdoorModPct,
      heatStressIndex: seoulAgg.heatStressIndex,
      coldStressIndex: seoulAgg.coldStressIndex,
      airQualityAlertActive: Boolean(st.airQualityAlertActive || seoulAgg.pm25UgM3 > MOE_PM25_BANDS.moderateMax),
      heatwaveAlertActive: Boolean(st.heatwaveAlertActive),
      coldWaveAlertActive: Boolean(st.coldWaveAlertActive),
      estimated: true,
    },
    grid: {
      peakLoadGw,
      supplyCapacityGw,
      reserveGw,
      reserveMarginPct,
      reserveStatus: resStatus.status,
      reserveStatusKo: resStatus.statusKo,
      kpxAlertStage,
      warningThresholdPct: KPX_GRID_THRESHOLDS.warningMarginPct,
      alertThresholdPct: KPX_GRID_THRESHOLDS.alertMarginPct,
      thresholdsMeasured: true,
      warningActive: reserveMarginPct < KPX_GRID_THRESHOLDS.warningMarginPct,
      alertActive: reserveMarginPct < KPX_GRID_THRESHOLDS.alertMarginPct,
      renewableSharePct: r2(st.grid.renewableSharePct),
      storageSharePct: r2(st.grid.storageSharePct),
      storageCapacityGwh: r2(st.grid.storageCapacityGwh),
      carbonIntensityGPerKwh,
      carbonIntensityIndex,
      estimated: true,
    },
    nation: {
      pm25UgM3: natPm25,
      pm25BandKo: natBand.bandKo,
      pm25BandEn: natBand.bandEn,
      heatStressIndex: r2(natHeatSum),
      coldStressIndex: r2(natColdSum),
      estimated: true,
    },
    districts,
    sido,
    topUhiGuList,
    topPm25GuList,
    plantFleet: summarizePlantFleet(data.plantFleet, { peakLoadGw, renewableSharePct: st.grid.renewableSharePct }),
    measuredBaseline: {
      airKoreaPm25: MOE_PM25_BANDS,
      kpxGrid: KPX_GRID_THRESHOLDS,
      powerMix2024: MOTIE_POWER_MIX_2024,
      gridEmissionFactor2023: MCEE_GRID_EMISSION_FACTOR_2023,
      kmaThresholds: KMA_TEMP_THRESHOLDS,
      seoulLivingPopAndGeometry: {
        guCount: 25,
        sidoCount: 17,
        sources: [
          'Seoul Open Data OA-15439 (living-pop-gu-2025.json)',
          'public/data/gov/korea-gov.json',
          'public/data/social/seoul-social.json',
          'public/data/economy/national.json',
        ],
        measured: true,
      },
      uhiSpatialProxy: {
        measured: false,
        note: 'Seoul 25-gu UHI spatial anomaly proxy combines seoul-social.json heat.cell.heat building intensity, OA-15439 living-population density, and synthetic green/Han-river moderation weights; not live S-DoT or KMA AWS sensor readings.',
      },
      modelParameters: {
        measured: false,
        note: 'Seoul baseline PM2.5 offset, seasonal waves, policy/shock elasticities, cooling/heating GW load sensitivity, carbon dispatch sensitivity, and outdoor-activity moderation elasticity are synthetic model parameters.',
      },
    },
    estimated: true,
    disclaimer: CLIMATE_ENERGY_DISCLAIMER,
  };
}

export function serializeClimateEnergyState(state) {
  if (!state || !Array.isArray(state.gu) || state.gu.length !== 25 || !Array.isArray(state.sido) || state.sido.length !== 17 || !state.grid) {
    return null;
  }
  return {
    schema: CLIMATE_ENERGY_SCHEMA,
    week: cleanZero(state.week),
    seasonPhaseWeek: cleanZero(state.seasonPhaseWeek),
    airQualityAlertActive: Boolean(state.airQualityAlertActive),
    heatwaveAlertActive: Boolean(state.heatwaveAlertActive),
    coldWaveAlertActive: Boolean(state.coldWaveAlertActive),
    grid: [
      r2(state.grid.peakLoadGw),
      r2(state.grid.supplyCapacityGw),
      r2(state.grid.renewableSharePct),
      r2(state.grid.storageSharePct),
      r2(state.grid.storageCapacityGwh),
      r1(state.grid.carbonIntensityGPerKwh),
    ],
    gu: state.gu.map(g => [
      r3(g.uhiAnomalyC),
      r2(g.pm25UgM3),
      r2(g.heatStressIndex),
      r2(g.coldStressIndex),
    ]),
    sido: state.sido.map(sd => [
      r2(sd.pm25UgM3),
      r2(sd.heatStressIndex),
      r2(sd.coldStressIndex),
    ]),
  };
}

function readStrictFiniteNumber(val, lo, hi) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (val < lo || val > hi) return null;
  return cleanZero(val);
}

export function restoreClimateEnergyState(raw, fallbackData = null) {
  const fresh = initClimateEnergyState(fallbackData);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh;

  // Single-read getter TOCTOU capture of all fields
  const rawSchema = raw.schema;
  const rawWeek = raw.week;
  const rawPhase = raw.seasonPhaseWeek;
  const rawAirAlert = raw.airQualityAlertActive;
  const rawHeatAlert = raw.heatwaveAlertActive;
  const rawColdAlert = raw.coldWaveAlertActive;
  const rawGrid = raw.grid;
  const rawGu = raw.gu;
  const rawSido = raw.sido;

  if (rawSchema !== CLIMATE_ENERGY_SCHEMA) return fresh;
  if (typeof rawWeek !== 'number' || !Number.isSafeInteger(rawWeek) || rawWeek < 0 || rawWeek > 1_000_000) {
    return fresh;
  }
  if (typeof rawPhase !== 'number' || !Number.isSafeInteger(rawPhase) || rawPhase < 0 || rawPhase > 51) {
    return fresh;
  }
  if (!Array.isArray(rawGrid) || rawGrid.length !== 6) return fresh;
  if (!Array.isArray(rawGu) || rawGu.length !== 25) return fresh;
  if (!Array.isArray(rawSido) || rawSido.length !== 17) return fresh;

  // Validate dense grid tuple via Object.hasOwn
  for (let i = 0; i < 6; i++) {
    if (!Object.hasOwn(rawGrid, i)) return fresh;
  }
  const peakLoadGw = readStrictFiniteNumber(rawGrid[0], 15.0, 160.0);
  const supplyCapacityGw = readStrictFiniteNumber(rawGrid[1], 40.0, 220.0);
  const renewableSharePct = readStrictFiniteNumber(rawGrid[2], 0.0, 100.0);
  const storageSharePct = readStrictFiniteNumber(rawGrid[3], 0.0, 100.0);
  const storageCapacityGwh = readStrictFiniteNumber(rawGrid[4], 0.0, 1000.0);
  const carbonIntensityGPerKwh = readStrictFiniteNumber(rawGrid[5], 0.0, 950.0);
  if (
    peakLoadGw === null ||
    supplyCapacityGw === null ||
    renewableSharePct === null ||
    storageSharePct === null ||
    storageCapacityGwh === null ||
    carbonIntensityGPerKwh === null
  ) {
    return fresh;
  }

  // Validate dense 25-gu array via Object.hasOwn
  const restoredGu = [];
  for (let i = 0; i < 25; i++) {
    if (!Object.hasOwn(rawGu, i)) return fresh;
    const row = rawGu[i];
    if (!Array.isArray(row) || row.length !== 4) return fresh;
    for (let j = 0; j < 4; j++) {
      if (!Object.hasOwn(row, j)) return fresh;
    }
    const uhiAnomalyC = readStrictFiniteNumber(row[0], -2.0, 9.0);
    const pm25UgM3 = readStrictFiniteNumber(row[1], 0.0, 250.0);
    const heatStressIndex = readStrictFiniteNumber(row[2], 0.0, 100.0);
    const coldStressIndex = readStrictFiniteNumber(row[3], 0.0, 100.0);
    if (uhiAnomalyC === null || pm25UgM3 === null || heatStressIndex === null || coldStressIndex === null) {
      return fresh;
    }
    restoredGu.push({
      uhiAnomalyC: r3(uhiAnomalyC),
      pm25UgM3: r2(pm25UgM3),
      heatStressIndex: r2(heatStressIndex),
      coldStressIndex: r2(coldStressIndex),
    });
  }

  // Validate dense 17-sido array via Object.hasOwn
  const restoredSido = [];
  for (let i = 0; i < 17; i++) {
    if (!Object.hasOwn(rawSido, i)) return fresh;
    const row = rawSido[i];
    if (!Array.isArray(row) || row.length !== 3) return fresh;
    for (let j = 0; j < 3; j++) {
      if (!Object.hasOwn(row, j)) return fresh;
    }
    const pm25UgM3 = readStrictFiniteNumber(row[0], 0.0, 250.0);
    const heatStressIndex = readStrictFiniteNumber(row[1], 0.0, 100.0);
    const coldStressIndex = readStrictFiniteNumber(row[2], 0.0, 100.0);
    if (pm25UgM3 === null || heatStressIndex === null || coldStressIndex === null) {
      return fresh;
    }
    restoredSido.push({
      pm25UgM3: r2(pm25UgM3),
      heatStressIndex: r2(heatStressIndex),
      coldStressIndex: r2(coldStressIndex),
    });
  }

  // Re-sync Seoul sido[0] from restored 25-gu aggregate so tampered checkpoints cannot desync Seoul vs sido[0]
  const seoulAgg = aggregateSeoulFromGu(fresh.data, restoredGu);
  restoredSido[0] = {
    pm25UgM3: seoulAgg.pm25UgM3,
    heatStressIndex: seoulAgg.heatStressIndex,
    coldStressIndex: seoulAgg.coldStressIndex,
  };

  return {
    schema: CLIMATE_ENERGY_SCHEMA,
    week: cleanZero(rawWeek),
    seasonPhaseWeek: cleanZero(rawPhase),
    data: fresh.data,
    gu: restoredGu,
    sido: restoredSido,
    grid: {
      peakLoadGw: r2(peakLoadGw),
      supplyCapacityGw: r2(supplyCapacityGw),
      renewableSharePct: r2(renewableSharePct),
      storageSharePct: r2(storageSharePct),
      storageCapacityGwh: r2(storageCapacityGwh),
      carbonIntensityGPerKwh: r1(carbonIntensityGPerKwh),
    },
    airQualityAlertActive: Boolean(rawAirAlert),
    heatwaveAlertActive: Boolean(rawHeatAlert),
    coldWaveAlertActive: Boolean(rawColdAlert),
  };
}
