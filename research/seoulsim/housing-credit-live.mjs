// Live Korean Housing Ladder (Jeonse / Wolse Split, Conversion Rate, DSR & Youth RIR) Engine.
// Server-side satellite coupled to MacroEngine without modifying public/economy/econ-core.js.
// Reproduces the structural Korean rate-hike divergence documented in
// docs/research/frontiers/findings/2026-12-20-rent-rate-response.md:
//   - Under a BOK base-rate hike, Jeonse deposit pressure softens while Jeonse-to-Wolse
//     conversion rate, Wolse shift share, Wolse index, variable-rate DSR stress, and
//     youth RIR burden rise.
//   - Under Seoul housing supply + national regional-balance policies, youth RIR burden
//     eases and the Seoul-minus-non-capital RIR gap narrows.
//
// Copy-first reuse:
//   - TENURE_NAT, TENURE_SIDO, PUBLIC_NAT, PUBLIC_SIDO from ../../public/lib/tenure.js
//   - SEOUL_GU_NAMES from ./social-problems-live.mjs
//   - SEOUL_GU_CODES, KOREA_SIDO_NAMES from ./epidemiology-live.mjs
//   - Read-only public datasets already packaged in docker/Dockerfile.rtx5080:
//     public/data/economy/base.json, public/data/economy/national.json,
//     research/seoulsim/data/economy-kr.json, research/seoulsim/data/living-pop-gu-2025.json
//     (with compact built-in fallbacks).
//
// Pure Node 22 ESM, zero external dependencies.
// Measured Korean published statistics (measured: true) and synthetic model parameters
// (measured: false) / live outputs (estimated: true) are strictly separated.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TENURE_NAT, TENURE_SIDO, PUBLIC_NAT, PUBLIC_SIDO } from '../../public/lib/tenure.js';
import { SEOUL_GU_NAMES } from './social-problems-live.mjs';
import { SEOUL_GU_CODES, KOREA_SIDO_NAMES } from './epidemiology-live.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const HOUSING_CREDIT_SCHEMA = 'koop-housing-credit-live-v1';
export const HOUSING_CREDIT_DISCLAIMER =
  'Live Seoul 25-gu and Korea 17-sido Jeonse/Wolse rent indices, conversion rates, Wolse shift shares, household DSR stress ratios, and youth RIR burdens are policy- and rate-coupled model estimates anchored to static published Korean Census, BOK, KOSIS, and Dabang baselines, not real-time transaction prices, KB/KREB indices, or official forecasts.';

// Verified 2025 Population & Housing Census tenure and public-rental anchors (measured: true)
export const KOREA_TENURE_BASELINE_2025 = Object.freeze({
  nationalTenurePct: Object.freeze({
    owner: TENURE_NAT[0],
    jeonse: TENURE_NAT[1],
    wolse: TENURE_NAT[2],
    free: TENURE_NAT[3],
    renterWolseSharePct: Math.round((TENURE_NAT[2] / (TENURE_NAT[1] + TENURE_NAT[2])) * 10000) / 100,
  }),
  seoulTenurePct: Object.freeze({
    owner: TENURE_SIDO.seoul[0],
    jeonse: TENURE_SIDO.seoul[1],
    wolse: TENURE_SIDO.seoul[2],
    free: TENURE_SIDO.seoul[3],
    renterWolseSharePct:
      Math.round((TENURE_SIDO.seoul[2] / (TENURE_SIDO.seoul[1] + TENURE_SIDO.seoul[2])) * 10000) / 100,
  }),
  nationalPublicRentalSharePct: PUBLIC_NAT,
  seoulPublicRentalSharePct: PUBLIC_SIDO.seoul,
  agency: 'Statistics Korea (KOSTAT)',
  source:
    '2025 Population and Housing Census Sample Survey (2026-11-24) Table 44 (tenure by sido) and Table 45 (public rental share by sido), reused via public/lib/tenure.js',
  measured: true,
});

// Verified Seoul/Korea rent, BOK rate, CPI, and household income anchors (measured: true)
export const SEOUL_RENT_ANCHORS_2026 = Object.freeze({
  oneRoomSeoulKrw: 640000,
  baseRatePct: 3.25,
  cpiYoYPct: 2.7,
  onePersonHhIncomeMonthKrw: 3230623,
  allHhIncomeMonthKrw: 5479992,
  meanHouseholdIncomeYearKrw: 75870000,
  meanDisposableIncomeYearKrw: 61520000,
  measuredSeoulGuRentCount: 10,
  estimatedSeoulGuRentCount: 15,
  agency: 'Bank of Korea / Statistics Korea (KOSIS) / Dabang',
  source:
    'BOK base rate 3.25% (2026-11-26), Statistics Korea CPI 2.7% (2026-11), KOSIS DT_1L9U105 2026 Q3 household income, 2026 Survey of Household Finances, and Dabang 2026-06 Seoul one-room mean 640,000 KRW (10 measured gus in base.json)',
  measured: true,
});

// Published 2021-2023 historical rate-hike divergence & statutory reference points (measured: true)
export const HISTORICAL_RATE_DIVERGENCE_REF = Object.freeze({
  bokCycleLowPct: 0.5,
  bokCycleHighPct: 3.5,
  kbSeoulConversionJan2022Pct: 3.13,
  kbSeoulConversionMar2023Pct: 4.08,
  kbSeoulConversionJun2020Pct: 3.97,
  krebSep2022SeoulWolseMoMPct: 0.1,
  krebSep2022SeoulJeonseMoMPct: -0.45,
  fscRegulatoryDsrCapPct: 40.0,
  statutoryConversionSpreadPp: 2.0,
  agency: 'Korea Real Estate Board (KREB) / KB Kookmin Bank / FSC / MOJ',
  source:
    'Published 2021-2023 BOK tightening episode (0.5% to 3.5%), KREB Sep 2022 Seoul Wolse +0.10%/mo vs Jeonse -0.45%/mo, KB Seoul apartment conversion rate 3.13% (2022-01) to 4.08% (2023-03), FSC 40% DSR cap, and Housing Lease Protection Act baseRate + 2.0pp reference (docs/research/frontiers/findings/2026-12-20-rent-rate-response.md)',
  measured: true,
});

// Synthetic dynamic model parameters (explicitly tagged measured: false)
export const HOUSING_MODEL_PARAMS = Object.freeze({
  seoulBaseConversionRatePct: 4.1,
  nonCapitalBaseConversionRatePct: 4.35,
  seoulBaseDsrPct: 34.5,
  nonCapitalBaseDsrPct: 30.8,
  variableRateDebtShare: 0.68,
  youthWageFactor: 0.78,
  jeonseLoanSpreadPp: 0.85,
  emaAlphaJeonse: 0.24,
  emaAlphaWolse: 0.24,
  emaAlphaConv: 0.28,
  emaAlphaWolseShare: 0.2,
  emaAlphaDsr: 0.3,
  emaAlphaRir: 0.26,
  measured: false,
  note: 'Conversion-rate elasticities, Wolse-shift elasticities, variable-rate household debt share, baseline borrower DSR proxies, youth income factor, and EMA smoothing alphas are synthetic model parameters, not fitted official econometrics.',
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

const SIDO_TO_TENURE_KEY = Object.freeze({
  서울: 'seoul',
  부산: 'busan',
  대구: 'daegu',
  인천: 'incheon',
  광주: 'gwangju',
  대전: 'daejeon',
  울산: 'ulsan',
  세종: 'sejong',
  경기: 'gyeonggi',
  강원: 'gangwon',
  충북: 'chungbuk',
  충남: 'chungnam',
  전북: 'jeonbuk',
  전남: 'jeonnam',
  경북: 'gyeongbuk',
  경남: 'gyeongnam',
  제주: 'jeju',
});

const SIDO_EN_TO_SHORT = Object.freeze(
  Object.fromEntries(Object.entries(SIDO_EN).map(([ko, en]) => [en.toLowerCase(), ko])),
);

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
  if (Object.hasOwn(SIDO_EN, token)) return token;
  if (Object.hasOwn(SIDO_FULL_TO_SHORT, token)) return SIDO_FULL_TO_SHORT[token];
  const low = token.toLowerCase();
  if (Object.hasOwn(SIDO_EN_TO_SHORT, low)) return SIDO_EN_TO_SHORT[low];
  const stripped = token.replace(/(?:특별시|광역시|특별자치시|특별자치도|도)$/, '');
  if (stripped && Object.hasOwn(SIDO_EN, stripped)) return stripped;
  return '';
}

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

// Built-in 25-gu fallback rows matching public/data/economy/base.json & living-pop-gu-2025.json
// [code, households, hhIncomeMonth, meanWageMonth, rentRatio, rentMeasured(0/1), youthShare20to34]
const FALLBACK_GU_ROWS = Object.freeze([
  ['11110', 94771, 5520564, 4917311, 0.929, 0, 0.2551],
  ['11140', 77580, 6024735, 5002661, 1.02, 1, 0.2503],
  ['11170', 113398, 5955834, 4954405, 1.3, 1, 0.2395],
  ['11200', 155755, 5596125, 4878573, 1.34, 1, 0.2457],
  ['11215', 170023, 5852982, 4830954, 1.11, 1, 0.2865],
  ['11230', 165614, 5439544, 4839131, 1.16, 1, 0.2894],
  ['11260', 171608, 6253067, 4996794, 1.026, 0, 0.215],
  ['11290', 214560, 5485930, 4888150, 1.01, 1, 0.2389],
  ['11305', 134899, 5857391, 4825736, 0.974, 0, 0.2124],
  ['11320', 131034, 5857117, 4942268, 0.974, 0, 0.1859],
  ['11350', 233038, 6266435, 5015757, 1.028, 0, 0.1969],
  ['11380', 215005, 6857514, 5007508, 1.105, 0, 0.205],
  ['11410', 160907, 5523728, 4843969, 0.929, 0, 0.271],
  ['11440', 194496, 5927317, 5005152, 1.06, 1, 0.2753],
  ['11470', 180079, 6078569, 5043138, 1.02, 1, 0.1666],
  ['11500', 259344, 6008652, 4978977, 0.994, 0, 0.2261],
  ['11530', 185777, 6387849, 5043377, 1.044, 0, 0.2053],
  ['11545', 97545, 6490931, 4964646, 1.057, 0, 0.2618],
  ['11560', 193505, 6322468, 4916748, 1.035, 0, 0.2491],
  ['11590', 186123, 5871697, 4837442, 0.976, 0, 0.2764],
  ['11620', 242897, 6154840, 4826621, 1.013, 0, 0.3612],
  ['11650', 222437, 5691273, 5154690, 1.16, 1, 0.1804],
  ['11680', 323152, 6079453, 5156361, 1.59, 1, 0.1853],
  ['11710', 345148, 6142423, 5058924, 1.011, 0, 0.1972],
  ['11740', 264348, 6844065, 5011651, 1.103, 0, 0.179],
]);

// Built-in 17-sido fallback rows matching public/data/economy/national.json
// [short, households, hhIncomeMonth, meanWageMonth, rentRatio, rentMeasured(0/1)]
const FALLBACK_SIDO_ROWS = Object.freeze([
  ['서울', 4520189, 6023345, 4659217, 1.0, 1],
  ['부산', 1582214, 5176542, 3790399, 0.646, 0],
  ['대구', 1123916, 5249139, 3770668, 0.629, 0],
  ['인천', 1422729, 5444266, 3738710, 0.632, 0],
  ['광주', 662330, 5575595, 3981198, 0.745, 0],
  ['대전', 707282, 5559585, 4110599, 0.798, 0],
  ['울산', 503005, 6330829, 4435845, 0.995, 0],
  ['세종', 166038, 6146862, 3960240, 0.703, 0],
  ['경기', 6199169, 5788311, 3965712, 0.696, 0],
  ['강원', 777184, 4884056, 3695239, 0.631, 0],
  ['충북', 809924, 5014811, 3833855, 0.643, 0],
  ['충남', 1075066, 5037120, 3850656, 0.638, 0],
  ['전북', 874163, 4911182, 3838375, 0.62, 0],
  ['전남', 916947, 4828839, 3815147, 0.623, 0],
  ['경북', 1303800, 4720058, 3750609, 0.597, 0],
  ['경남', 1559409, 5034207, 3710930, 0.589, 0],
  ['제주', 317903, 5037880, 3425699, 0.559, 0],
]);

// Inner CBD & high-commute Seoul gus that experience stronger WFH decompression (synthetic proxy)
const SEOUL_CBD_GUS = new Set(['종로구', '중구', '용산구', '영등포구', '강남구', '서초구', '마포구', '성동구']);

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
    raw.startsWith('서울특별시 ') ||
    lower.startsWith('seoul/') ||
    lower.startsWith('seoul ')
  ) {
    const sub = raw.replace(/^(?:서울(?:특별시)?|seoul)[/\s]+/i, '').trim();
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
  const enMatch = Object.hasOwn(SIDO_EN_TO_SHORT, lower) ? SIDO_EN_TO_SHORT[lower] : '';
  if (enMatch && enMatch === sidoName) return true;
  if (raw.includes('/')) {
    const prefix = raw.split('/')[0].trim();
    const suffix = raw.slice(raw.indexOf('/') + 1).trim();
    if (!prefix || !suffix) return false;
    const prefixShort = resolveSidoShort(prefix);
    if (sidoName === '서울') {
      if (prefixShort === '서울') {
        return SEOUL_GU_SET.has(suffix) || SEOUL_GU_CODE_SET.has(suffix);
      }
      return false;
    }
    return prefixShort === sidoName;
  }
  if (sidoName === '서울') {
    if (raw === '서울특별시' || SEOUL_GU_SET.has(raw) || SEOUL_GU_CODE_SET.has(raw)) {
      return true;
    }
    if (raw.startsWith('서울 ') || raw.startsWith('서울특별시 ') || lower.startsWith('seoul ')) {
      const sub = raw.replace(/^(?:서울(?:특별시)?|seoul)\s+/i, '').trim();
      return Boolean(sub) && (SEOUL_GU_SET.has(sub) || SEOUL_GU_CODE_SET.has(sub));
    }
  }
  if (resolveSidoShort(raw) === sidoName) {
    return true;
  }
  return false;
}

function estimateHighDsrSharePct(dsrStressPct) {
  // Smooth synthetic proxy for share of indebted households exceeding FSC 40% DSR threshold
  return r2(clamp(12.0 + (dsrStressPct - 30.0) * 1.35, 3.0, 68.0));
}

export function loadHousingCreditData(root = REPO_ROOT) {
  const baseEcon = readJsonOptional(path.join(root, 'public', 'data', 'economy', 'base.json'));
  const natEcon = readJsonOptional(path.join(root, 'public', 'data', 'economy', 'national.json'));
  const econKr = readJsonOptional(path.join(root, 'research', 'seoulsim', 'data', 'economy-kr.json'));
  const livingPop = readJsonOptional(path.join(root, 'research', 'seoulsim', 'data', 'living-pop-gu-2025.json'));

  const baseRatePct = clamp(
    finiteOr(econKr?.policy?.baseRate?.value ?? baseEcon?.policy0?.baseRate, SEOUL_RENT_ANCHORS_2026.baseRatePct),
    0.5,
    10.0,
  );
  const baseCpiYoYPct = clamp(
    finiteOr(econKr?.policy?.cpiYoY?.value ?? baseEcon?.cpiYoY0, SEOUL_RENT_ANCHORS_2026.cpiYoYPct),
    -1.0,
    12.0,
  );
  const oneRoom0 = Math.round(
    clamp(finiteOr(econKr?.rent?.oneRoomSeoul?.value ?? baseEcon?.oneRoom0, SEOUL_RENT_ANCHORS_2026.oneRoomSeoulKrw), 250000, 2000000),
  );

  // Seoul 25-gu baseline from base.json + living-pop-gu-2025.json + public/lib/tenure.js
  const seoulTenure = TENURE_SIDO.seoul || [42.0, 21.7, 33.7, 2.5];
  const seoulBaseWolseSharePct = (seoulTenure[2] / Math.max(0.1, seoulTenure[1] + seoulTenure[2])) * 100;
  const seoulPublicSharePct = PUBLIC_SIDO.seoul ?? PUBLIC_NAT;

  const rawGus = [];
  let seoulTotalHouseholds = 0;
  let seoulWageWeighted = 0;
  let seoulRentWeighted = 0;
  let seoulYouthWeighted = 0;

  for (let i = 0; i < 25; i++) {
    const fb = FALLBACK_GU_ROWS[i];
    const code = SEOUL_GU_CODES[i];
    const name = SEOUL_GU_NAMES[i];
    const gObj = baseEcon && Array.isArray(baseEcon.gu) && baseEcon.gu[i] && typeof baseEcon.gu[i] === 'object' ? baseEcon.gu[i] : null;

    const households = Math.round(clamp(finiteOr(gObj ? gObj.households : fb[1], fb[1]), 10000, 1000000));
    const hhIncomeMonth = Math.round(clamp(finiteOr(gObj ? gObj.hhIncomeMonth : fb[2], fb[2]), 2000000, 15000000));
    const meanWageMonth = Math.round(clamp(finiteOr(gObj ? gObj.meanWageMonth : fb[3], fb[3]), 2000000, 15000000));
    const rentRatio = r4(clamp(finiteOr(gObj ? gObj.rentRatio : fb[4], fb[4]), 0.5, 2.5));
    const rentMeasured = gObj && typeof gObj.rentMeasured === 'boolean' ? gObj.rentMeasured : Boolean(fb[5]);

    let youthShare = fb[6];
    if (livingPop && livingPop.ageSex && Object.hasOwn(livingPop.ageSex, code)) {
      const row = livingPop.ageSex[code];
      if (row && Array.isArray(row.wd3) && row.wd3.length >= 20) {
        let tot = 0;
        for (let k = 0; k < row.wd3.length; k++) {
          tot += Math.max(0, finiteOr(row.wd3[k], 0));
        }
        if (tot > 0) {
          const y2034 =
            Math.max(0, finiteOr(row.wd3[3], 0)) +
            Math.max(0, finiteOr(row.wd3[4], 0)) +
            Math.max(0, finiteOr(row.wd3[5], 0)) +
            Math.max(0, finiteOr(row.wd3[17], 0)) +
            Math.max(0, finiteOr(row.wd3[18], 0)) +
            Math.max(0, finiteOr(row.wd3[19], 0));
          youthShare = clamp(y2034 / tot, 0.1, 0.55);
        }
      }
    }

    seoulTotalHouseholds += households;
    seoulWageWeighted += households * meanWageMonth;
    seoulRentWeighted += households * rentRatio;
    seoulYouthWeighted += households * youthShare;

    rawGus.push({
      index: i,
      code,
      name,
      households,
      hhIncomeMonth,
      meanWageMonth,
      rentRatio,
      rentMeasured,
      youthShare: r4(youthShare),
      isCbdCore: SEOUL_CBD_GUS.has(name),
    });
  }

  const seoulMeanRentRatio = seoulRentWeighted / Math.max(1, seoulTotalHouseholds);
  const seoulMeanYouthShare = seoulYouthWeighted / Math.max(1, seoulTotalHouseholds);
  const seoulBaseMeanWageMonth = Math.round(seoulWageWeighted / Math.max(1, seoulTotalHouseholds));

  // Normalize gu baseline wolseShare so household-weighted Seoul average equals measured 2025 Census 60.83%
  let wolseOffsetSum = 0;
  const rawOffsets = rawGus.map(g => {
    const off = (g.youthShare - seoulMeanYouthShare) * 42.0 - (g.rentRatio - seoulMeanRentRatio) * 6.5;
    wolseOffsetSum += (g.households / seoulTotalHouseholds) * off;
    return off;
  });

  const gus = rawGus.map((g, idx) => {
    const baseWolseSharePct = r2(clamp(seoulBaseWolseSharePct + (rawOffsets[idx] - wolseOffsetSum), 40.0, 82.0));
    const baseConversionRatePct = r2(
      clamp(
        HOUSING_MODEL_PARAMS.seoulBaseConversionRatePct +
          (g.youthShare - seoulMeanYouthShare) * 1.4 -
          (g.rentRatio - seoulMeanRentRatio) * 0.45,
        3.2,
        5.8,
      ),
    );
    const baseDsrPct = r2(
      clamp(
        HOUSING_MODEL_PARAMS.seoulBaseDsrPct +
          (g.rentRatio - seoulMeanRentRatio) * 10.5 +
          (SEOUL_RENT_ANCHORS_2026.allHhIncomeMonthKrw / Math.max(1, g.hhIncomeMonth) - 1.0) * 4.5,
        24.0,
        46.0,
      ),
    );
    const jeonseSensitivity = r4(clamp(0.85 + 0.35 * (g.rentRatio / Math.max(0.5, seoulMeanRentRatio)), 0.75, 1.45));
    // Synthetic baseline youth monthly housing burden (Wolse + imputed Jeonse loan interest / youth monthly income)
    const youthMonthlyIncome = Math.max(1800000, g.meanWageMonth * HOUSING_MODEL_PARAMS.youthWageFactor * 0.68);
    const baseWolseMonthly = oneRoom0 * g.rentRatio;
    const baseYouthRirPct = r2(
      clamp(((baseWolseMonthly * 1.08) / youthMonthlyIncome) * 100.0, 14.0, 42.0),
    );

    return {
      ...g,
      publicRentalSharePct: seoulPublicSharePct,
      baseWolseSharePct,
      baseConversionRatePct,
      baseDsrPct,
      baseYouthRirPct,
      jeonseSensitivity,
    };
  });

  // 17-sido baseline from national.json + public/lib/tenure.js
  let nationTotalHouseholds = 0;
  let nationWageWeighted = 0;
  const sidos = [];

  for (let i = 0; i < 17; i++) {
    const fb = FALLBACK_SIDO_ROWS[i];
    const short = KOREA_SIDO_NAMES[i];
    const tKey = SIDO_TO_TENURE_KEY[short] || 'seoul';
    const tenureVec = TENURE_SIDO[tKey] || TENURE_NAT;
    const publicSharePct = PUBLIC_SIDO[tKey] ?? PUBLIC_NAT;
    const sObj = natEcon && Array.isArray(natEcon.gu) && natEcon.gu[i] && typeof natEcon.gu[i] === 'object' ? natEcon.gu[i] : null;

    const households = Math.round(clamp(finiteOr(sObj ? sObj.households : fb[1], fb[1]), 50000, 10000000));
    const hhIncomeMonth = Math.round(clamp(finiteOr(sObj ? sObj.hhIncomeMonth : fb[2], fb[2]), 2000000, 15000000));
    const meanWageMonth = Math.round(clamp(finiteOr(sObj ? sObj.meanWageMonth : fb[3], fb[3]), 2000000, 15000000));
    const rentRatio = r4(clamp(finiteOr(sObj ? sObj.rentRatio : fb[4], fb[4]), 0.4, 2.0));
    const rentMeasured = sObj && typeof sObj.rentMeasured === 'boolean' ? sObj.rentMeasured : Boolean(fb[5]);

    const renterWolseSharePct = r2((tenureVec[2] / Math.max(0.1, tenureVec[1] + tenureVec[2])) * 100.0);
    const isCapital = short === '서울' || short === '인천' || short === '경기';
    const baseConversionRatePct = r2(
      clamp(
        (isCapital ? HOUSING_MODEL_PARAMS.seoulBaseConversionRatePct + 0.1 : HOUSING_MODEL_PARAMS.nonCapitalBaseConversionRatePct) +
          (1.0 - rentRatio) * 0.45,
        3.5,
        6.0,
      ),
    );
    const baseDsrPct = r2(
      clamp(
        (isCapital ? HOUSING_MODEL_PARAMS.seoulBaseDsrPct - 0.8 : HOUSING_MODEL_PARAMS.nonCapitalBaseDsrPct) +
          (rentRatio - 0.68) * 9.0,
        22.0,
        42.0,
      ),
    );
    const youthMonthlyIncome = Math.max(1700000, meanWageMonth * HOUSING_MODEL_PARAMS.youthWageFactor * 0.68);
    const baseYouthRirPct = r2(
      clamp(((oneRoom0 * rentRatio * 1.06) / youthMonthlyIncome) * 100.0, 11.0, 36.0),
    );

    nationTotalHouseholds += households;
    nationWageWeighted += households * meanWageMonth;

    sidos.push({
      index: i,
      short,
      name: short,
      nameEn: SIDO_EN[short] || short,
      isCapital,
      households,
      hhIncomeMonth,
      meanWageMonth,
      rentRatio,
      rentMeasured,
      tenureOwnerPct: tenureVec[0],
      tenureJeonsePct: tenureVec[1],
      tenureWolsePct: tenureVec[2],
      tenureFreePct: tenureVec[3],
      publicRentalSharePct: publicSharePct,
      baseWolseSharePct: renterWolseSharePct,
      baseConversionRatePct,
      baseDsrPct,
      baseYouthRirPct,
      jeonseSensitivity: r4(clamp(isCapital ? 1.02 : 0.86, 0.75, 1.35)),
    });
  }

  const nationBaseMeanWageMonth = Math.round(nationWageWeighted / Math.max(1, nationTotalHouseholds));

  return {
    baseRatePct: r2(baseRatePct),
    baseCpiYoYPct: r2(baseCpiYoYPct),
    oneRoom0,
    seoulBaseMeanWageMonth,
    nationBaseMeanWageMonth,
    seoulTotalHouseholds: Math.max(1, seoulTotalHouseholds),
    nationTotalHouseholds: Math.max(1, nationTotalHouseholds),
    gus,
    sidos,
    dataSources: {
      economyBaseLoaded: Boolean(baseEcon && Array.isArray(baseEcon.gu) && baseEcon.gu.length === 25),
      economyNationalLoaded: Boolean(natEcon && Array.isArray(natEcon.gu) && natEcon.gu.length === 17),
      economyKrLoaded: Boolean(econKr && econKr.policy),
      livingPopLoaded: Boolean(livingPop && livingPop.ageSex),
    },
  };
}

function aggregateSeoulFromGu(data, guStates) {
  let jeonseSum = 0;
  let wolseSum = 0;
  let convSum = 0;
  let wolseShareSum = 0;
  let dsrSum = 0;
  let rirSum = 0;
  let oneRoomSum = 0;
  let maxStressScore = -Infinity;
  let maxStressIdx = 0;

  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gs = guStates[i];
    const w = gMeta.households / data.seoulTotalHouseholds;
    jeonseSum += w * gs.jeonseIdx;
    wolseSum += w * gs.wolseIdx;
    convSum += w * gs.conversionRatePct;
    wolseShareSum += w * gs.wolseSharePct;
    dsrSum += w * gs.dsrStressPct;
    rirSum += w * gs.youthRirPct;
    oneRoomSum += w * (data.oneRoom0 * gMeta.rentRatio * gs.wolseIdx);
    const stressScore = gs.dsrStressPct * 0.55 + gs.youthRirPct * 0.45;
    if (stressScore > maxStressScore) {
      maxStressScore = stressScore;
      maxStressIdx = i;
    }
  }

  const jeonseIdx = r4(jeonseSum);
  const wolseIdx = r4(wolseSum);
  const divergencePp = r2((wolseIdx - jeonseIdx) * 100.0);
  const dsrStressPct = r2(dsrSum);

  return {
    jeonseIdx,
    wolseIdx,
    divergencePp,
    conversionRatePct: r2(convSum),
    wolseSharePct: r2(wolseShareSum),
    dsrStressPct,
    highDsrSharePct: estimateHighDsrSharePct(dsrStressPct),
    youthRirPct: r2(rirSum),
    oneRoomWolseKrw: cleanZero(Math.round(oneRoomSum)),
    highestStressGu: data.gus[maxStressIdx].name,
  };
}

export function initHousingCreditState(dataInput = null) {
  const data =
    dataInput && Array.isArray(dataInput.gus) && dataInput.gus.length === 25 && Array.isArray(dataInput.sidos) && dataInput.sidos.length === 17
      ? dataInput
      : loadHousingCreditData();

  const gu = data.gus.map(g => ({
    jeonseIdx: 1.0,
    wolseIdx: 1.0,
    conversionRatePct: r2(g.baseConversionRatePct),
    wolseSharePct: r2(g.baseWolseSharePct),
    dsrStressPct: r2(g.baseDsrPct),
    youthRirPct: r2(g.baseYouthRirPct),
  }));

  const seoulAgg = aggregateSeoulFromGu(data, gu);

  const sido = data.sidos.map((sd, idx) => {
    if (idx === 0) {
      return {
        jeonseIdx: seoulAgg.jeonseIdx,
        wolseIdx: seoulAgg.wolseIdx,
        conversionRatePct: seoulAgg.conversionRatePct,
        wolseSharePct: seoulAgg.wolseSharePct,
        dsrStressPct: seoulAgg.dsrStressPct,
        youthRirPct: seoulAgg.youthRirPct,
      };
    }
    return {
      jeonseIdx: 1.0,
      wolseIdx: 1.0,
      conversionRatePct: r2(sd.baseConversionRatePct),
      wolseSharePct: r2(sd.baseWolseSharePct),
      dsrStressPct: r2(sd.baseDsrPct),
      youthRirPct: r2(sd.baseYouthRirPct),
    };
  });

  return {
    schema: HOUSING_CREDIT_SCHEMA,
    week: 0,
    data,
    macro: {
      baseRatePct: r2(data.baseRatePct),
      cpiYoYPct: r2(data.baseCpiYoYPct),
      seoulRealWageIdx: 1.0,
      nationRealWageIdx: 1.0,
      seoulRentIdx: 1.0,
      nationRentIdx: 1.0,
    },
    gu,
    sido,
  };
}

function readPolicyAndMacroInputs(ctx, data) {
  const hasCtx = Boolean(ctx && typeof ctx === 'object' && !Array.isArray(ctx));
  // Single-read TOCTOU-safe capture of ctx properties
  const rawSeoulPol = hasCtx ? ctx.seoulPolicy : null;
  const rawNationPol = hasCtx ? ctx.nationPolicy : null;
  const rawEconPol = hasCtx ? ctx.econPolicy : null;
  const rawNatEconPol = hasCtx ? ctx.natEconPolicy : null;
  const rawSeoulInd = hasCtx ? ctx.seoulInd : null;
  const rawNatInd = hasCtx ? ctx.natInd : null;
  const rawSeoulRres = hasCtx ? ctx.seoulRres : null;
  const rawNatRres = hasCtx ? ctx.natRres : null;
  const rawShocks = hasCtx ? ctx.activeShocks : null;

  const seoulPol = rawSeoulPol && typeof rawSeoulPol === 'object' && !Array.isArray(rawSeoulPol) ? rawSeoulPol : null;
  const nationPol = rawNationPol && typeof rawNationPol === 'object' && !Array.isArray(rawNationPol) ? rawNationPol : null;
  const econPol = rawEconPol && typeof rawEconPol === 'object' && !Array.isArray(rawEconPol) ? rawEconPol : null;
  const natEconPol = rawNatEconPol && typeof rawNatEconPol === 'object' && !Array.isArray(rawNatEconPol) ? rawNatEconPol : null;
  const seoulInd = rawSeoulInd && typeof rawSeoulInd === 'object' && !Array.isArray(rawSeoulInd) ? rawSeoulInd : null;
  const natInd = rawNatInd && typeof rawNatInd === 'object' && !Array.isArray(rawNatInd) ? rawNatInd : null;

  const seoulShare = sanitizeCleanKeyMap(seoulPol ? seoulPol.share : null, 12);
  const nationShare = sanitizeCleanKeyMap(nationPol ? nationPol.share : null, 16);

  // Clamp every scalar individually BEFORE arithmetic so extreme values never overflow
  const housingSupply = seoulPol && seoulPol.housing ? 1 : 0;
  const wfh = clamp(finiteOr(seoulPol ? seoulPol.wfh : 0.12, 0.12), 0, 0.6);
  const wfhDelta = clamp(wfh - 0.12, -0.15, 0.48);
  const equity = clamp(finiteOr(seoulPol ? seoulPol.equity : 0.25, 0.25), 0, 1);
  const welfareShare = clamp(finiteOr(seoulShare.welfare, 0.15), 0, 1);

  const balance = clamp(finiteOr(nationPol ? nationPol.balance : 0.5, 0.5), 0, 1);
  const balancePull = clamp(balance - 0.5, -0.5, 0.5);
  const localTransfer = clamp(finiteOr(nationPol ? nationPol.local : 0, 0), -0.2, 0.2);
  const socShare = clamp(finiteOr(nationShare.soc, 0.04), 0, 1);

  const rawRate = seoulInd?.rate ?? natInd?.rate ?? econPol?.baseRate ?? natEconPol?.baseRate ?? data.baseRatePct;
  const baseRatePct = clamp(finiteOr(rawRate, data.baseRatePct), 0.25, 12.0);
  const rawSeoulCpiYoY = seoulInd?.cpiYoY;
  const rawNatCpiYoY = natInd?.cpiYoY;
  const seoulCpiYoYPct = clamp(finiteOr(rawSeoulCpiYoY ?? rawNatCpiYoY, data.baseCpiYoYPct), -3.0, 20.0);
  const natCpiYoYPct = clamp(finiteOr(rawNatCpiYoY ?? rawSeoulCpiYoY, data.baseCpiYoYPct), -3.0, 20.0);
  const cpiYoYPct = natCpiYoYPct;
  const seoulCpi = clamp(finiteOr(seoulInd?.cpi, 1.0), 0.5, 2.5);
  const natCpi = clamp(finiteOr(natInd?.cpi, 1.0), 0.5, 2.5);

  const seoulMeanWage = clamp(finiteOr(seoulInd?.meanWageMonth, data.seoulBaseMeanWageMonth), 1500000, 15000000);
  const natMeanWage = clamp(finiteOr(natInd?.meanWageMonth, data.nationBaseMeanWageMonth), 1500000, 15000000);
  const seoulRealWageIdx = clamp(seoulMeanWage / Math.max(1, data.seoulBaseMeanWageMonth) / seoulCpi, 0.65, 1.6);
  const nationRealWageIdx = clamp(natMeanWage / Math.max(1, data.nationBaseMeanWageMonth) / natCpi, 0.65, 1.6);

  const seoulRentIdx = clamp(finiteOr(seoulInd?.rentIdx, 1.0), 0.6, 2.2);
  const nationRentIdx = clamp(finiteOr(natInd?.rentIdx, 1.0), 0.6, 2.2);
  const seoulUnemp = clamp(finiteOr(seoulInd?.unemployment, 3.3), 0.5, 25.0);
  const natUnemp = clamp(finiteOr(natInd?.unemployment, 3.1), 0.5, 25.0);

  const rawRentCap = econPol?.rentCapPct;
  const rentCapPct = rawRentCap === null || rawRentCap === undefined ? null : clamp(finiteOr(rawRentCap, 5.0), 0.0, 20.0);
  const rentCapDampener = rentCapPct !== null ? clamp(0.985 + (rentCapPct / 100.0) * 0.2, 0.96, 1.0) : 1.0;

  // Dense, bounded single-read copy of seoulRres / natRres
  const seoulRres = new Array(25);
  for (let i = 0; i < 25; i++) {
    const v = Array.isArray(rawSeoulRres) && Object.hasOwn(rawSeoulRres, i) ? rawSeoulRres[i] : seoulRentIdx;
    seoulRres[i] = clamp(finiteOr(v, seoulRentIdx), 0.6, 2.2);
  }
  const natRres = new Array(17);
  for (let i = 0; i < 17; i++) {
    const v = Array.isArray(rawNatRres) && Object.hasOwn(rawNatRres, i) ? rawNatRres[i] : nationRentIdx;
    natRres[i] = clamp(finiteOr(v, nationRentIdx), 0.6, 2.2);
  }

  // Dense, bounded single-read TOCTOU-safe capture of ctx.activeShocks (cap 256)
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
    housingSupply,
    wfhDelta,
    equity,
    welfareBoost: clamp((welfareShare - 0.15) * 1.5, -0.3, 0.5),
    balancePull,
    localTransfer,
    socBoost: clamp((socShare - 0.04) * 2.0, -0.2, 0.5),
    baseRatePct,
    cpiYoYPct,
    seoulCpiYoYPct,
    natCpiYoYPct,
    seoulRealWageIdx,
    nationRealWageIdx,
    seoulRentIdx,
    nationRentIdx,
    seoulUnemp,
    natUnemp,
    rentCapDampener,
    seoulRres,
    natRres,
    shocks,
  };
}

export function stepHousingCreditWeek(state, ctx = {}) {
  if (
    !state ||
    !state.data ||
    !Array.isArray(state.gu) ||
    state.gu.length !== 25 ||
    !Array.isArray(state.sido) ||
    state.sido.length !== 17
  ) {
    throw new Error('Invalid housing-credit state');
  }

  const data = state.data;
  const p = readPolicyAndMacroInputs(ctx, data);
  const dr = p.baseRatePct - data.baseRatePct;
  const rateScale = (p.baseRatePct + HOUSING_MODEL_PARAMS.jeonseLoanSpreadPp) / (data.baseRatePct + HOUSING_MODEL_PARAMS.jeonseLoanSpreadPp);

  // Seoul concentration relief from national regional balance + local transfers + SOC
  const seoulConcEase = clamp(p.balancePull * 1.45 + p.localTransfer * 1.2 + p.socBoost * 0.25, -0.6, 0.95);
  // Non-capital modest demand lift when balanced regional policy shifts households outward
  const nonCapBalanceLift = clamp(p.balancePull * 0.35 + p.localTransfer * 0.3, -0.25, 0.35);

  state.week = cleanZero(state.week + 1);
  state.macro = {
    baseRatePct: r2(p.baseRatePct),
    cpiYoYPct: r2(p.cpiYoYPct),
    seoulRealWageIdx: r4(p.seoulRealWageIdx),
    nationRealWageIdx: r4(p.nationRealWageIdx),
    seoulRentIdx: r4(p.seoulRentIdx),
    nationRentIdx: r4(p.nationRentIdx),
  };

  // 1. Update Seoul 25-gu
  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gs = state.gu[i];

    let inflShockSev = 0;
    let fiscalStimSev = 0;
    for (let k = 0; k < p.shocks.length; k++) {
      const sh = p.shocks[k];
      if (!shockMatchesGu(sh, gMeta.name, gMeta.code)) continue;
      if (sh.kind === 'inflation_shock') inflShockSev = Math.max(inflShockSev, sh.severity);
      if (sh.kind === 'fiscal_stimulus') fiscalStimSev = Math.max(fiscalStimSev, sh.severity);
    }

    const baseRentG = p.seoulRres[i];
    const housingSupplyEff = p.housingSupply * (0.85 + 0.3 * gMeta.rentRatio);
    const wfhCbdEase = gMeta.isCbdCore ? p.wfhDelta * 0.045 : -p.wfhDelta * 0.008;
    const shockJeonseTerm = -0.012 * inflShockSev + 0.014 * fiscalStimSev;
    const shockWolseTerm = 0.022 * inflShockSev + 0.008 * fiscalStimSev;

    // Jeonse softens under rate hikes and housing supply / regional balance relief
    const jeonseTarget = clamp(
      baseRentG * Math.exp(-0.032 * dr * gMeta.jeonseSensitivity - 0.024 * housingSupplyEff - 0.018 * seoulConcEase - wfhCbdEase + shockJeonseTerm),
      0.7,
      1.8,
    );
    const nextJeonse = r4(
      clamp(gs.jeonseIdx + HOUSING_MODEL_PARAMS.emaAlphaJeonse * (jeonseTarget - gs.jeonseIdx), 0.7, 1.8),
    );

    // Conversion rate rises with base rate & falls when Jeonse surges (reflecting 2026-12-20 finding nuance)
    const convTarget = clamp(
      gMeta.baseConversionRatePct +
        0.42 * dr -
        0.85 * (nextJeonse - 1.0) -
        0.12 * housingSupplyEff -
        0.08 * seoulConcEase +
        0.15 * inflShockSev,
      2.0,
      Math.min(9.5, p.baseRatePct + 2.5),
    );
    const nextConv = r2(
      clamp(gs.conversionRatePct + HOUSING_MODEL_PARAMS.emaAlphaConv * (convTarget - gs.conversionRatePct), 2.0, 9.5),
    );

    // Wolse shift share among renters rises when rates & conversion rates rise
    const wolseShareTarget = clamp(
      gMeta.baseWolseSharePct +
        2.15 * dr +
        0.9 * Math.max(0, nextConv - gMeta.baseConversionRatePct) -
        1.1 * housingSupplyEff -
        0.75 * seoulConcEase +
        0.8 * inflShockSev,
      25.0,
      92.0,
    );
    const nextWolseShare = r2(
      clamp(gs.wolseSharePct + HOUSING_MODEL_PARAMS.emaAlphaWolseShare * (wolseShareTarget - gs.wolseSharePct), 25.0, 92.0),
    );

    // Wolse index rises under rate-hike conversion demand, eases under supply / regional balance / rent cap
    const wolseTarget = clamp(
      baseRentG *
        Math.exp(
          0.018 * dr +
            0.022 * ((nextConv - gMeta.baseConversionRatePct) / Math.max(2.0, gMeta.baseConversionRatePct)) +
            0.0045 * (nextWolseShare - gMeta.baseWolseSharePct) -
            0.032 * housingSupplyEff -
            0.024 * seoulConcEase -
            wfhCbdEase +
            shockWolseTerm,
        ) *
        p.rentCapDampener,
      0.72,
      1.95,
    );
    const nextWolse = r4(
      clamp(gs.wolseIdx + HOUSING_MODEL_PARAMS.emaAlphaWolse * (wolseTarget - gs.wolseIdx), 0.72, 1.95),
    );

    // Household DSR stress rises with variable-rate exposure, unemployment, and inflation shock
    const dsrTarget = clamp(
      gMeta.baseDsrPct *
        (1.0 / p.seoulRealWageIdx) *
        (1.0 +
          HOUSING_MODEL_PARAMS.variableRateDebtShare * 0.068 * dr +
          0.014 * Math.max(0, p.seoulUnemp - 3.3) +
          0.018 * inflShockSev -
          0.018 * housingSupplyEff -
          0.014 * seoulConcEase -
          0.012 * fiscalStimSev),
      12.0,
      75.0,
    );
    const nextDsr = r2(
      clamp(gs.dsrStressPct + HOUSING_MODEL_PARAMS.emaAlphaDsr * (dsrTarget - gs.dsrStressPct), 12.0, 75.0),
    );

    // Youth / tenant RIR combines Wolse rent + Jeonse loan interest burden
    const wsFrac = nextWolseShare / 100.0;
    const housingCostFactor = wsFrac * nextWolse + (1.0 - wsFrac) * nextJeonse * rateScale;
    const realIncomeDenom = Math.max(0.65, p.seoulRealWageIdx * (1.0 + 0.008 * Math.max(0, p.seoulCpiYoYPct - data.baseCpiYoYPct)));
    const rirTarget = clamp(
      gMeta.baseYouthRirPct *
        (housingCostFactor / realIncomeDenom) *
        (1.0 - 0.048 * housingSupplyEff - 0.038 * seoulConcEase - 0.015 * p.welfareBoost),
      8.0,
      65.0,
    );
    const nextRir = r2(
      clamp(gs.youthRirPct + HOUSING_MODEL_PARAMS.emaAlphaRir * (rirTarget - gs.youthRirPct), 8.0, 65.0),
    );

    gs.jeonseIdx = nextJeonse;
    gs.wolseIdx = nextWolse;
    gs.conversionRatePct = nextConv;
    gs.wolseSharePct = nextWolseShare;
    gs.dsrStressPct = nextDsr;
    gs.youthRirPct = nextRir;
  }

  // Re-sync sido[0] (Seoul) strictly from 25-gu aggregate
  const seoulAgg = aggregateSeoulFromGu(data, state.gu);
  state.sido[0] = {
    jeonseIdx: seoulAgg.jeonseIdx,
    wolseIdx: seoulAgg.wolseIdx,
    conversionRatePct: seoulAgg.conversionRatePct,
    wolseSharePct: seoulAgg.wolseSharePct,
    dsrStressPct: seoulAgg.dsrStressPct,
    youthRirPct: seoulAgg.youthRirPct,
  };

  // 2. Update non-Seoul 16 sidos
  for (let i = 1; i < 17; i++) {
    const sdMeta = data.sidos[i];
    const sd = state.sido[i];

    let inflShockSev = 0;
    let fiscalStimSev = 0;
    for (let k = 0; k < p.shocks.length; k++) {
      const sh = p.shocks[k];
      if (!shockMatchesSido(sh, sdMeta.short)) continue;
      if (sh.kind === 'inflation_shock') inflShockSev = Math.max(inflShockSev, sh.severity);
      if (sh.kind === 'fiscal_stimulus') fiscalStimSev = Math.max(fiscalStimSev, sh.severity);
    }

    const baseRentS = p.natRres[i];
    const regionalEase = sdMeta.isCapital ? seoulConcEase * 0.45 : -nonCapBalanceLift * 0.35;
    const shockJeonseTerm = -0.01 * inflShockSev + 0.012 * fiscalStimSev;
    const shockWolseTerm = 0.018 * inflShockSev + 0.006 * fiscalStimSev;

    const jeonseTarget = clamp(
      baseRentS * Math.exp(-0.028 * dr * sdMeta.jeonseSensitivity - 0.012 * regionalEase + shockJeonseTerm),
      0.7,
      1.8,
    );
    const nextJeonse = r4(
      clamp(sd.jeonseIdx + HOUSING_MODEL_PARAMS.emaAlphaJeonse * (jeonseTarget - sd.jeonseIdx), 0.7, 1.8),
    );

    const convTarget = clamp(
      sdMeta.baseConversionRatePct + 0.38 * dr - 0.75 * (nextJeonse - 1.0) + 0.14 * inflShockSev,
      2.0,
      Math.min(9.5, p.baseRatePct + 2.5),
    );
    const nextConv = r2(
      clamp(sd.conversionRatePct + HOUSING_MODEL_PARAMS.emaAlphaConv * (convTarget - sd.conversionRatePct), 2.0, 9.5),
    );

    const wolseShareTarget = clamp(
      sdMeta.baseWolseSharePct +
        1.85 * dr +
        0.8 * Math.max(0, nextConv - sdMeta.baseConversionRatePct) +
        0.7 * inflShockSev,
      25.0,
      92.0,
    );
    const nextWolseShare = r2(
      clamp(sd.wolseSharePct + HOUSING_MODEL_PARAMS.emaAlphaWolseShare * (wolseShareTarget - sd.wolseSharePct), 25.0, 92.0),
    );

    const wolseTarget = clamp(
      baseRentS *
        Math.exp(
          0.016 * dr +
            0.02 * ((nextConv - sdMeta.baseConversionRatePct) / Math.max(2.0, sdMeta.baseConversionRatePct)) +
            0.004 * (nextWolseShare - sdMeta.baseWolseSharePct) -
            0.014 * regionalEase +
            shockWolseTerm,
        ) *
        p.rentCapDampener,
      0.72,
      1.95,
    );
    const nextWolse = r4(
      clamp(sd.wolseIdx + HOUSING_MODEL_PARAMS.emaAlphaWolse * (wolseTarget - sd.wolseIdx), 0.72, 1.95),
    );

    const dsrTarget = clamp(
      sdMeta.baseDsrPct *
        (1.0 / p.nationRealWageIdx) *
        (1.0 +
          HOUSING_MODEL_PARAMS.variableRateDebtShare * 0.064 * dr +
          0.013 * Math.max(0, p.natUnemp - 3.1) +
          0.016 * inflShockSev -
          0.012 * fiscalStimSev),
      12.0,
      75.0,
    );
    const nextDsr = r2(
      clamp(sd.dsrStressPct + HOUSING_MODEL_PARAMS.emaAlphaDsr * (dsrTarget - sd.dsrStressPct), 12.0, 75.0),
    );

    const wsFrac = nextWolseShare / 100.0;
    const housingCostFactor = wsFrac * nextWolse + (1.0 - wsFrac) * nextJeonse * rateScale;
    const realIncomeDenom = Math.max(0.65, p.nationRealWageIdx * (1.0 + 0.008 * Math.max(0, p.natCpiYoYPct - data.baseCpiYoYPct)));
    const nonCapRelief = sdMeta.isCapital ? 1.0 - 0.012 * seoulConcEase : 1.0 - 0.008 * Math.max(0, nonCapBalanceLift);
    const rirTarget = clamp(sdMeta.baseYouthRirPct * (housingCostFactor / realIncomeDenom) * nonCapRelief, 8.0, 65.0);
    const nextRir = r2(
      clamp(sd.youthRirPct + HOUSING_MODEL_PARAMS.emaAlphaRir * (rirTarget - sd.youthRirPct), 8.0, 65.0),
    );

    sd.jeonseIdx = nextJeonse;
    sd.wolseIdx = nextWolse;
    sd.conversionRatePct = nextConv;
    sd.wolseSharePct = nextWolseShare;
    sd.dsrStressPct = nextDsr;
    sd.youthRirPct = nextRir;
  }

  return state;
}

export function summarizeHousingCredit(state) {
  const st = state && state.data && Array.isArray(state.gu) && state.gu.length === 25 ? state : initHousingCreditState();
  const data = st.data;

  const seoulAgg = aggregateSeoulFromGu(data, st.gu);

  let natJeonse = 0;
  let natWolse = 0;
  let natConv = 0;
  let natWolseShare = 0;
  let natDsr = 0;
  let natRir = 0;
  let nonCapHouseholds = 0;
  let nonCapRirWeighted = 0;

  const sido = [];
  for (let i = 0; i < 17; i++) {
    const sdMeta = data.sidos[i];
    const sd = i === 0 ? seoulAgg : st.sido[i];
    const w = sdMeta.households / data.nationTotalHouseholds;
    natJeonse += w * sd.jeonseIdx;
    natWolse += w * sd.wolseIdx;
    natConv += w * sd.conversionRatePct;
    natWolseShare += w * sd.wolseSharePct;
    natDsr += w * sd.dsrStressPct;
    natRir += w * sd.youthRirPct;
    if (!sdMeta.isCapital) {
      nonCapHouseholds += sdMeta.households;
      nonCapRirWeighted += sdMeta.households * sd.youthRirPct;
    }
    const sdDiv = r2((sd.wolseIdx - sd.jeonseIdx) * 100.0);
    sido.push({
      short: sdMeta.short,
      name: sdMeta.name,
      nameEn: sdMeta.nameEn,
      households: sdMeta.households,
      rentMeasured: sdMeta.rentMeasured,
      publicRentalSharePct: sdMeta.publicRentalSharePct,
      jeonseIdx: r4(sd.jeonseIdx),
      wolseIdx: r4(sd.wolseIdx),
      divergencePp: sdDiv,
      conversionRatePct: r2(sd.conversionRatePct),
      wolseSharePct: r2(sd.wolseSharePct),
      dsrStressPct: r2(sd.dsrStressPct),
      highDsrSharePct: estimateHighDsrSharePct(sd.dsrStressPct),
      youthRirPct: r2(sd.youthRirPct),
    });
  }

  const natJeonseIdx = r4(natJeonse);
  const natWolseIdx = r4(natWolse);
  const natDivergencePp = r2((natWolseIdx - natJeonseIdx) * 100.0);
  const natDsrPct = r2(natDsr);
  const nonCapRirPct = nonCapHouseholds > 0 ? nonCapRirWeighted / nonCapHouseholds : natRir;
  const seoulNonCapitalRirGapPp = r2(seoulAgg.youthRirPct - nonCapRirPct);

  const gu = st.gu.map((gs, i) => {
    const gMeta = data.gus[i];
    return {
      code: gMeta.code,
      name: gMeta.name,
      households: gMeta.households,
      rentMeasured: gMeta.rentMeasured,
      jeonseIdx: r4(gs.jeonseIdx),
      wolseIdx: r4(gs.wolseIdx),
      divergencePp: r2((gs.wolseIdx - gs.jeonseIdx) * 100.0),
      conversionRatePct: r2(gs.conversionRatePct),
      wolseSharePct: r2(gs.wolseSharePct),
      dsrStressPct: r2(gs.dsrStressPct),
      highDsrSharePct: estimateHighDsrSharePct(gs.dsrStressPct),
      youthRirPct: r2(gs.youthRirPct),
      oneRoomWolseKrw: cleanZero(Math.round(data.oneRoom0 * gMeta.rentRatio * gs.wolseIdx)),
    };
  });

  const rateHikeStressSeoul = Boolean(st.macro.baseRatePct >= data.baseRatePct + 0.5 || seoulAgg.dsrStressPct >= 38.0);
  const rateHikeStressNation = Boolean(st.macro.baseRatePct >= data.baseRatePct + 0.5 || natDsrPct >= 36.0);

  return {
    schema: HOUSING_CREDIT_SCHEMA,
    week: cleanZero(st.week),
    guCount: 25,
    sidoCount: 17,
    dataSources: { ...data.dataSources },
    macro: {
      baseRatePct: r2(st.macro.baseRatePct),
      cpiYoYPct: r2(st.macro.cpiYoYPct),
      seoulRealWageIdx: r4(st.macro.seoulRealWageIdx),
      nationRealWageIdx: r4(st.macro.nationRealWageIdx),
      seoulRentIdx: r4(st.macro.seoulRentIdx),
      nationRentIdx: r4(st.macro.nationRentIdx),
    },
    seoul: {
      jeonseIdx: seoulAgg.jeonseIdx,
      wolseIdx: seoulAgg.wolseIdx,
      divergencePp: seoulAgg.divergencePp,
      conversionRatePct: seoulAgg.conversionRatePct,
      wolseSharePct: seoulAgg.wolseSharePct,
      dsrStressPct: seoulAgg.dsrStressPct,
      highDsrSharePct: seoulAgg.highDsrSharePct,
      youthRirPct: seoulAgg.youthRirPct,
      oneRoomWolseKrw: seoulAgg.oneRoomWolseKrw,
      highestStressGu: seoulAgg.highestStressGu,
      rateHikeStressActive: rateHikeStressSeoul,
      estimated: true,
    },
    nation: {
      jeonseIdx: natJeonseIdx,
      wolseIdx: natWolseIdx,
      divergencePp: natDivergencePp,
      conversionRatePct: r2(natConv),
      wolseSharePct: r2(natWolseShare),
      dsrStressPct: natDsrPct,
      highDsrSharePct: estimateHighDsrSharePct(natDsrPct),
      youthRirPct: r2(natRir),
      seoulNonCapitalRirGapPp,
      rateHikeStressActive: rateHikeStressNation,
      estimated: true,
    },
    gu,
    sido,
    measuredBaseline: {
      tenure2025: KOREA_TENURE_BASELINE_2025,
      seoulRentAndMacro2026: SEOUL_RENT_ANCHORS_2026,
      historicalRateDivergence: HISTORICAL_RATE_DIVERGENCE_REF,
      seoulLivingPopYouthShares: {
        guCount: 25,
        source: 'Seoul Open Data OA-15439 LOCAL_PEOPLE_GU_2025 (living-pop-gu-2025.json)',
        measured: true,
      },
      nonMeasuredRegionalRentRatios: {
        estimatedSeoulGuCount: 15,
        estimatedNonSeoulSidoCount: 16,
        measured: false,
        note: '15 Seoul gus in base.json and 16 non-Seoul sidos in national.json have rentMeasured: false (income-ratio estimated).',
      },
      modelParameters: HOUSING_MODEL_PARAMS,
    },
    estimated: true,
    disclaimer: HOUSING_CREDIT_DISCLAIMER,
  };
}

export function serializeHousingCreditState(state) {
  if (
    !state ||
    !state.macro ||
    !Array.isArray(state.gu) ||
    state.gu.length !== 25 ||
    !Array.isArray(state.sido) ||
    state.sido.length !== 17
  ) {
    return null;
  }
  return {
    schema: HOUSING_CREDIT_SCHEMA,
    week: cleanZero(state.week),
    macro: [
      r2(state.macro.baseRatePct),
      r2(state.macro.cpiYoYPct),
      r4(state.macro.seoulRealWageIdx),
      r4(state.macro.nationRealWageIdx),
      r4(state.macro.seoulRentIdx),
      r4(state.macro.nationRentIdx),
    ],
    gu: state.gu.map(g => [
      r4(g.jeonseIdx),
      r4(g.wolseIdx),
      r2(g.conversionRatePct),
      r2(g.wolseSharePct),
      r2(g.dsrStressPct),
      r2(g.youthRirPct),
    ]),
    sido: state.sido.map(sd => [
      r4(sd.jeonseIdx),
      r4(sd.wolseIdx),
      r2(sd.conversionRatePct),
      r2(sd.wolseSharePct),
      r2(sd.dsrStressPct),
      r2(sd.youthRirPct),
    ]),
  };
}

export function restoreHousingCreditState(raw, fallbackData = null) {
  const fresh = initHousingCreditState(fallbackData);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh;

  // Single-read getter TOCTOU capture of all fields
  const rawSchema = raw.schema;
  const rawWeek = raw.week;
  const rawMacro = raw.macro;
  const rawGu = raw.gu;
  const rawSido = raw.sido;

  if (rawSchema !== HOUSING_CREDIT_SCHEMA) return fresh;
  if (typeof rawWeek !== 'number' || !Number.isSafeInteger(rawWeek) || rawWeek < 0 || rawWeek > 1_000_000) {
    return fresh;
  }
  if (!Array.isArray(rawMacro) || rawMacro.length !== 6) return fresh;
  if (!Array.isArray(rawGu) || rawGu.length !== 25) return fresh;
  if (!Array.isArray(rawSido) || rawSido.length !== 17) return fresh;

  for (let i = 0; i < 6; i++) {
    if (!Object.hasOwn(rawMacro, i)) return fresh;
  }
  const baseRatePct = readStrictFiniteNumber(rawMacro[0], 0.0, 20.0);
  const cpiYoYPct = readStrictFiniteNumber(rawMacro[1], -10.0, 40.0);
  const seoulRealWageIdx = readStrictFiniteNumber(rawMacro[2], 0.3, 3.0);
  const nationRealWageIdx = readStrictFiniteNumber(rawMacro[3], 0.3, 3.0);
  const seoulRentIdx = readStrictFiniteNumber(rawMacro[4], 0.3, 4.0);
  const nationRentIdx = readStrictFiniteNumber(rawMacro[5], 0.3, 4.0);
  if (
    baseRatePct === null ||
    cpiYoYPct === null ||
    seoulRealWageIdx === null ||
    nationRealWageIdx === null ||
    seoulRentIdx === null ||
    nationRentIdx === null
  ) {
    return fresh;
  }

  const restoredGu = [];
  for (let i = 0; i < 25; i++) {
    if (!Object.hasOwn(rawGu, i)) return fresh;
    const row = rawGu[i];
    if (!Array.isArray(row) || row.length !== 6) return fresh;
    for (let j = 0; j < 6; j++) {
      if (!Object.hasOwn(row, j)) return fresh;
    }
    const jeonseIdx = readStrictFiniteNumber(row[0], 0.4, 3.0);
    const wolseIdx = readStrictFiniteNumber(row[1], 0.4, 3.0);
    const conversionRatePct = readStrictFiniteNumber(row[2], 0.5, 15.0);
    const wolseSharePct = readStrictFiniteNumber(row[3], 0.0, 100.0);
    const dsrStressPct = readStrictFiniteNumber(row[4], 0.0, 95.0);
    const youthRirPct = readStrictFiniteNumber(row[5], 0.0, 90.0);
    if (
      jeonseIdx === null ||
      wolseIdx === null ||
      conversionRatePct === null ||
      wolseSharePct === null ||
      dsrStressPct === null ||
      youthRirPct === null
    ) {
      return fresh;
    }
    restoredGu.push({
      jeonseIdx: r4(jeonseIdx),
      wolseIdx: r4(wolseIdx),
      conversionRatePct: r2(conversionRatePct),
      wolseSharePct: r2(wolseSharePct),
      dsrStressPct: r2(dsrStressPct),
      youthRirPct: r2(youthRirPct),
    });
  }

  const restoredSido = [];
  for (let i = 0; i < 17; i++) {
    if (!Object.hasOwn(rawSido, i)) return fresh;
    const row = rawSido[i];
    if (!Array.isArray(row) || row.length !== 6) return fresh;
    for (let j = 0; j < 6; j++) {
      if (!Object.hasOwn(row, j)) return fresh;
    }
    const jeonseIdx = readStrictFiniteNumber(row[0], 0.4, 3.0);
    const wolseIdx = readStrictFiniteNumber(row[1], 0.4, 3.0);
    const conversionRatePct = readStrictFiniteNumber(row[2], 0.5, 15.0);
    const wolseSharePct = readStrictFiniteNumber(row[3], 0.0, 100.0);
    const dsrStressPct = readStrictFiniteNumber(row[4], 0.0, 95.0);
    const youthRirPct = readStrictFiniteNumber(row[5], 0.0, 90.0);
    if (
      jeonseIdx === null ||
      wolseIdx === null ||
      conversionRatePct === null ||
      wolseSharePct === null ||
      dsrStressPct === null ||
      youthRirPct === null
    ) {
      return fresh;
    }
    restoredSido.push({
      jeonseIdx: r4(jeonseIdx),
      wolseIdx: r4(wolseIdx),
      conversionRatePct: r2(conversionRatePct),
      wolseSharePct: r2(wolseSharePct),
      dsrStressPct: r2(dsrStressPct),
      youthRirPct: r2(youthRirPct),
    });
  }

  // Re-sync sido[0] strictly from restored 25-gu aggregate so tampered checkpoints cannot desync Seoul vs sido[0]
  const seoulAgg = aggregateSeoulFromGu(fresh.data, restoredGu);
  restoredSido[0] = {
    jeonseIdx: seoulAgg.jeonseIdx,
    wolseIdx: seoulAgg.wolseIdx,
    conversionRatePct: seoulAgg.conversionRatePct,
    wolseSharePct: seoulAgg.wolseSharePct,
    dsrStressPct: seoulAgg.dsrStressPct,
    youthRirPct: seoulAgg.youthRirPct,
  };

  return {
    schema: HOUSING_CREDIT_SCHEMA,
    week: cleanZero(rawWeek),
    data: fresh.data,
    macro: {
      baseRatePct: r2(baseRatePct),
      cpiYoYPct: r2(cpiYoYPct),
      seoulRealWageIdx: r4(seoulRealWageIdx),
      nationRealWageIdx: r4(nationRealWageIdx),
      seoulRentIdx: r4(seoulRentIdx),
      nationRentIdx: r4(nationRentIdx),
    },
    gu: restoredGu,
    sido: restoredSido,
  };
}
