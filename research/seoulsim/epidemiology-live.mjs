// Live Public Health & Epidemiology Metapopulation Engine (Seoul 25-gu + Korea 17-sido).
// Advances docs/research/frontiers/topics/public-health.md Q1 & Q2:
//   - Q1: 5-layer Korean contact-network SEIR-V respiratory / seasonal influenza wave
//         with commuter-hub vs outer-residential district lead/lag dynamics.
//   - Q2: Heatwave and cold-weather illness burden coupled to age, solo-senior vulnerability,
//         cooling-shelter gaps, health budget capacity, and PIANO civic precaution norms.
//
// Copy-first reuse:
//   - SEOUL_GU_NAMES from ./social-problems-live.mjs
//   - CONTACT_LAYERS, SON_2025_CONTACT_TARGETS from ./society/social-loop.mjs
//   - Read-only public datasets already packaged in docker/Dockerfile.rtx5080:
//     living-pop-gu-2025.json, seoul-social.json, korea-targets.json
//     (with compact built-in fallbacks; never reads targets.json).
//
// Zero external npm dependencies (pure Node 22 ESM).
// Measured Korean sentinel baselines (measured: true) and calibrated model parameters
// (measured: false) / live outputs (estimated: true) are strictly separated.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEOUL_GU_NAMES } from './social-problems-live.mjs';
import { CONTACT_LAYERS, SON_2025_CONTACT_TARGETS } from './society/social-loop.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const EPIDEMIOLOGY_SCHEMA = 'koop-epidemiology-live-v1';
export const EPIDEMIOLOGY_DISCLAIMER =
  'Live 5-layer SEIR-V respiratory, influenza, ER surge, absenteeism, and heat or cold illness trajectories are policy- and shock-coupled model estimates anchored to static measured Korean sentinel baselines, not clinical surveillance counts or forecasts.';

export const KDCA_ILI_BASELINE_REF = Object.freeze({
  epidemicThresholdPer1000: 8.6,
  peakIliPer1000: 99.8,
  hospitalizedCases: 8640,
  sentinelHospitals: 220,
  sentinelClinics: 300,
  sentinelNotCensus: true,
  season: '2024-2025',
  agency: 'Korea Disease Control and Prevention Agency (KDCA)',
  source:
    'KDCA 2024-2025 Seasonal Influenza Sentinel Surveillance (8.6 ILI per 1,000 outpatients threshold across 300 sentinel clinics, week 1 peak 99.8, 8,640 hospitalized across 220 sentinel hospitals; PHWR 2026;19(9):1)',
  measured: true,
});

export const SEOUL_GU_CODES = Object.freeze([
  '11110', '11140', '11170', '11200', '11215',
  '11230', '11260', '11290', '11305', '11320',
  '11350', '11380', '11410', '11440', '11470',
  '11500', '11530', '11545', '11560', '11590',
  '11620', '11650', '11680', '11710', '11740',
]);

export const KOREA_SIDO_NAMES = Object.freeze([
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
]);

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

// Built-in 25-gu fallback rows matching living-pop-gu-2025.json + seoul-social.json
// [code, nightPop(wd3), dayPop(wd14), senior65Share, youthShare, heatVuln, heatUnc]
const FALLBACK_GU_ROWS = Object.freeze([
  ['11110', 194365, 401474, 0.155, 0.1257, 8719, 1759],
  ['11140', 158992, 437600, 0.1481, 0.0973, 6911, 297],
  ['11170', 233345, 305424, 0.1369, 0.1285, 8248, 1040],
  ['11200', 322920, 365808, 0.1353, 0.1435, 11320, 372],
  ['11215', 358581, 328326, 0.1299, 0.1471, 13029, 1239],
  ['11230', 348701, 337987, 0.1489, 0.1379, 14714, 124],
  ['11260', 359211, 281899, 0.1738, 0.1378, 17835, 495],
  ['11290', 442876, 379137, 0.1517, 0.1742, 17958, 669],
  ['11305', 280069, 228797, 0.1959, 0.1354, 14317, 297],
  ['11320', 275152, 222554, 0.2022, 0.1496, 14961, 149],
  ['11350', 490862, 417305, 0.1703, 0.1796, 21798, 619],
  ['11380', 460790, 348564, 0.1649, 0.1587, 20535, 817],
  ['11410', 343501, 398575, 0.1421, 0.1452, 14292, 718],
  ['11440', 397249, 468427, 0.1191, 0.1444, 14391, 297],
  ['11470', 382551, 319316, 0.1531, 0.2131, 16175, 322],
  ['11500', 540665, 520341, 0.1527, 0.1617, 22615, 2105],
  ['11530', 383071, 372489, 0.1556, 0.1564, 17290, 446],
  ['11545', 201532, 244745, 0.1461, 0.1149, 8248, 669],
  ['11560', 412866, 565072, 0.1351, 0.1266, 15630, 421],
  ['11590', 390408, 328619, 0.1452, 0.1456, 15580, 99],
  ['11620', 498445, 385478, 0.129, 0.1023, 17785, 372],
  ['11650', 472823, 728284, 0.1293, 0.2057, 16695, 2205],
  ['11680', 677096, 1104004, 0.1217, 0.2055, 23284, 1139],
  ['11710', 717974, 730983, 0.1432, 0.1809, 29526, 3072],
  ['11740', 564042, 469968, 0.1634, 0.1826, 25959, 1858],
]);

// Built-in 17-sido fallback rows matching korea-targets.json MOIS 2024-12 registration
// [short, pop, senior65Share, youthShare]
const FALLBACK_SIDO_ROWS = Object.freeze([
  ['서울', 9331828, 0.1944, 0.1291],
  ['부산', 3266598, 0.239, 0.1361],
  ['대구', 2363629, 0.2087, 0.1501],
  ['인천', 3021010, 0.1766, 0.1548],
  ['광주', 1408422, 0.1754, 0.1692],
  ['대전', 1439157, 0.1801, 0.1578],
  ['울산', 1098049, 0.1719, 0.1662],
  ['세종', 390685, 0.116, 0.2403],
  ['경기', 13694685, 0.1657, 0.1649],
  ['강원', 1517766, 0.2536, 0.1399],
  ['충북', 1591177, 0.2195, 0.1514],
  ['충남', 2136574, 0.2226, 0.1578],
  ['전북', 1738690, 0.2526, 0.1475],
  ['전남', 1788819, 0.272, 0.1441],
  ['경북', 2531384, 0.2604, 0.1406],
  ['경남', 3228380, 0.2182, 0.1577],
  ['제주', 670368, 0.1894, 0.176],
]);

// Calibrated 5-layer contact baseline from Son et al. (2025) total 4.81/day + SeoulSim layer split
const LAYER_BASE = SON_2025_CONTACT_TARGETS.layerTargets;
const LAYER_SUM = CONTACT_LAYERS.reduce((acc, k) => acc + LAYER_BASE[k], 0);
const CONTACT_OVERLAP_RATIO = SON_2025_CONTACT_TARGETS.measuredTotalPerDay / LAYER_SUM;

// Synthetic SEIR-V model constants (explicitly tagged measured: false in measuredBaseline)
const SEIRV_PARAMS = Object.freeze({
  substepsPerWeek: 7,
  baseBetaPerWeek: 2.02,
  sigmaPerWeek: 7 / 2.0,     // 2.0-day latent period
  gammaPerWeek: 7 / 4.5,     // 4.5-day infectious period
  vaccineEfficacy: 0.52,     // infection-blocking efficacy (48% residual susceptibility)
  naturalWaningPerWeek: 1 / 60,
  vaccineWaningPerWeek: 1 / 52,
  seasonalAmplitude: 0.16,
  baseVaccinationRatePerWeek: 0.009,
  iliBackgroundPer1000: 1.5,
  iliScalePerInfected: 2600,
  baseErOccupancyPct: 62.5,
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

function safeDictLookup(obj, key) {
  if (!obj || typeof obj !== 'object') return undefined;
  const k = safeStr(key, 32);
  if (!k || FORBIDDEN_OBJECT_KEYS.has(k)) return undefined;
  if (!Object.hasOwn(obj, k)) return undefined;
  return obj[k];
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

function r6(v) {
  return cleanZero(Math.round(v * 1000000) / 1000000);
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

function normalizeSimplex(S, E, I, R, V) {
  let s = Number.isFinite(S) && S > 0 ? S : 0;
  let e = Number.isFinite(E) && E > 0 ? E : 0;
  let inf = Number.isFinite(I) && I > 0 ? I : 0;
  let r = Number.isFinite(R) && R > 0 ? R : 0;
  let v = Number.isFinite(V) && V > 0 ? V : 0;
  const sum = s + e + inf + r + v;
  if (!(sum > 0) || !Number.isFinite(sum)) {
    return { S: 0.52, E: 0.0012, I: 0.0014, R: 0.14, V: 0.3374 };
  }
  s = cleanZero(s / sum);
  e = cleanZero(e / sum);
  inf = cleanZero(inf / sum);
  r = cleanZero(r / sum);
  v = cleanZero(v / sum);
  // Adjust largest compartment so IEEE-754 sum is exact 1
  const residual = 1 - (s + e + inf + r + v);
  if (s >= v && s >= r) s = cleanZero(clamp(s + residual, 0, 1));
  else if (v >= r) v = cleanZero(clamp(v + residual, 0, 1));
  else r = cleanZero(clamp(r + residual, 0, 1));
  return { S: s, E: e, I: inf, R: r, V: v };
}

function quantizeSimplex6(S, E, I, R, V) {
  const n = normalizeSimplex(S, E, I, R, V);
  const e = r6(n.E);
  const inf = r6(n.I);
  const r = r6(n.R);
  const v = r6(n.V);
  const s = r6(clamp(1 - e - inf - r - v, 0, 1));
  return { S: s, E: e, I: inf, R: r, V: v };
}

function normalizeShockRegion(region) {
  const raw = typeof region === 'string' ? region.trim() : '';
  return (raw || 'all').toLowerCase();
}

function isValidSeoulGuRegion(normRegion) {
  if (!normRegion) return false;
  if (normRegion.startsWith('서울/')) {
    const suffix = normRegion.slice(3).trim();
    return Boolean(suffix) && (SEOUL_GU_SET.has(suffix) || SEOUL_GU_CODE_SET.has(suffix));
  }
  return SEOUL_GU_SET.has(normRegion) || SEOUL_GU_CODE_SET.has(normRegion);
}

function shockMatchesGu(shock, guName, guCode = '') {
  if (!shock || typeof shock !== 'object') return false;
  const rawRegion = typeof shock.region === 'string' ? shock.region : 'all';
  let r = rawRegion.trim().toLowerCase();
  if (!r || r === 'all' || r === '전국' || r === '서울' || r === 'seoul') return true;
  if (r.startsWith('서울/')) {
    r = r.slice(3).trim();
    if (!r) return false;
  }
  const targetName = typeof guName === 'string' ? guName.trim().toLowerCase() : '';
  const targetCode = typeof guCode === 'string' ? guCode.trim().toLowerCase() : '';
  return Boolean(r) && (r === targetName || (Boolean(targetCode) && r === targetCode));
}

function shockMatchesSido(shock, sidoShort) {
  if (!shock || typeof shock !== 'object') return false;
  const r = normalizeShockRegion(shock.region);
  if (r === 'all' || r === '전국') return true;
  const s = typeof sidoShort === 'string' ? sidoShort.trim().toLowerCase() : '';
  if (!s) return false;
  if (s === '서울') {
    return r === '서울' || r === 'seoul' || isValidSeoulGuRegion(r);
  }
  // Handle prefixed regional forms like '부산/중구' or '부산/해운대구' cleanly without leaking to Seoul
  const slashIdx = r.indexOf('/');
  const head = slashIdx >= 0 ? r.slice(0, slashIdx).trim() : r;
  const tail = slashIdx >= 0 ? r.slice(slashIdx + 1).trim() : '';
  if (slashIdx >= 0 && !tail) return false;
  const enShort = SIDO_EN_TO_SHORT[head];
  if (enShort && enShort === s) return true;
  if (head === s) return true;
  // Common regional district aliases (e.g. 해운대구 -> 부산)
  if (s === '부산' && r === '해운대구') return true;
  return false;
}

function buildMeasuredBaseline(erMappedCount, totalNatPop) {
  return Object.freeze({
    contactSurvey2025: Object.freeze({
      dailyContactsMean: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
      measured: true,
      period: SON_2025_CONTACT_TARGETS.period,
      source: SON_2025_CONTACT_TARGETS.source,
      layerTargets: SON_2025_CONTACT_TARGETS.layerTargets,
      layerTargetsMeasured: false,
      layerTargetsSource: SON_2025_CONTACT_TARGETS.layerTargetsSource,
    }),
    kdcaIli2024_2025: KDCA_ILI_BASELINE_REF,
    kdcaNipVaccination2024_2025: Object.freeze({
      senior65PlusCoveragePct: 81.6,
      children6mTo13yCoveragePct: 70.0,
      allAgeCoverageMeasured: false,
      season: '2024-2025',
      agency: 'KDCA and NHIS',
      source:
        'KDCA-NHIS 2024-2025 National Influenza Immunization Program Annual Report (age 65+ 81.6%, children 6m to 13y 70.0%; working-age 19 to 64 out-of-pocket coverage is unmeasured)',
      measured: true,
    }),
    kdcaTemperatureIllnessEr: Object.freeze({
      heat2024Cases: 3704,
      heat2024EstDeaths: 34,
      cold2024_2025Cases: 334,
      cold2024_2025EstDeaths: 8,
      kmaHeatwaveThresholdC: 33,
      kmaColdWaveThresholdC: -12,
      sentinelNotCensus: true,
      agency: 'KDCA and KMA',
      source:
        'KDCA ER Surveillance (2024 summer heat illness 3,704 cases, 34 est. deaths; 2024-2025 winter cold illness 334 cases, 8 est. deaths; sentinel ER system, not full mortality census) and KMA advisory thresholds (33 C, -12 C)',
      measured: true,
    }),
    oecdHospitalBeds2024: Object.freeze({
      bedsPer1000: 12.8,
      publicBedsPer1000: 1.2,
      agency: 'OECD Health Statistics 2024',
      source: 'OECD Health Statistics 2024 (Korea 12.8 total beds and 1.2 public beds per 1,000 population)',
      measured: true,
    }),
    overtureErPoi: Object.freeze({
      mappedSitesSeoul: erMappedCount,
      incompleteOpenMapData: true,
      agency: 'Overture Maps open community POI extract',
      source:
        'Overture Maps open POI extract in public/data/social/seoul-social.json (38 mapped sites; incomplete open-map data, not NEMC official ER registry)',
      measured: false,
    }),
    livingPopulation2025: Object.freeze({
      source: 'Seoul Open Data OA-15439 LOCAL_PEOPLE_GU_2025',
      period: '2025',
      guCount: 25,
      measured: true,
    }),
    nationalDemographics2024: Object.freeze({
      source: 'MOIS 2024-12 Resident Registration (KOSIS DT_1B04005N)',
      sidoCount: 17,
      totalPop: totalNatPop,
      measured: true,
    }),
    modelParameters: Object.freeze({
      measured: false,
      note:
        'SEIR-V transmission beta, latent and infectious durations, seasonal forcing, vaccine efficacy, waning rates, WFH and PIANO contact elasticities, ER surge thresholds, and heat or cold illness weights are synthetic calibrated model parameters.',
    }),
  });
}

let cachedData = null;

export function loadEpidemiologyData(root = REPO_ROOT) {
  const resolvedRoot = path.resolve(typeof root === 'string' && root ? root : REPO_ROOT);
  if (resolvedRoot === REPO_ROOT && cachedData) return cachedData;

  const livingPop = readJsonOptional(path.join(resolvedRoot, 'research/seoulsim/data/living-pop-gu-2025.json'));
  const seoulSocial = readJsonOptional(path.join(resolvedRoot, 'public/data/social/seoul-social.json'));
  const koreaTargets = readJsonOptional(path.join(resolvedRoot, 'research/seoulsim/data/korea-targets.json'));

  const hasLivingPop = Boolean(
    livingPop &&
    Array.isArray(livingPop.gus) &&
    livingPop.gus.length === 25 &&
    livingPop.tot &&
    livingPop.ageSex,
  );
  const hasSeoulSocial = Boolean(
    seoulSocial &&
    Array.isArray(seoulSocial.gus) &&
    seoulSocial.gus.length === 25 &&
    Array.isArray(seoulSocial.heat?.gu) &&
    seoulSocial.heat.gu.length === 25,
  );
  const erMappedCount = Array.isArray(seoulSocial?.ems?.er) ? seoulSocial.ems.er.length : 38;

  const gus = [];
  for (let i = 0; i < 25; i++) {
    const fb = FALLBACK_GU_ROWS[i];
    const code = hasLivingPop ? safeStr(livingPop.gus[i], 16) || fb[0] : fb[0];
    const name = SEOUL_GU_NAMES[i];
    let nightPop = fb[1];
    let dayPop = fb[2];
    let senior65Share = fb[3];
    let youthShare = fb[4];

    if (hasLivingPop) {
      const totEntry = safeDictLookup(livingPop.tot, code);
      const wd = Array.isArray(totEntry?.wd) ? totEntry.wd : null;
      if (wd && wd.length >= 15) {
        nightPop = Math.max(1000, Math.round(finiteOr(wd[3], fb[1])));
        dayPop = Math.max(1000, Math.round(finiteOr(wd[14], fb[2])));
      }
      const ageEntry = safeDictLookup(livingPop.ageSex, code);
      const wd3 = Array.isArray(ageEntry?.wd3) ? ageEntry.wd3 : null;
      if (wd3 && wd3.length >= 28) {
        let tot = 0;
        for (let k = 0; k < 28; k++) tot += Math.max(0, finiteOr(wd3[k], 0));
        if (tot > 0) {
          const s65 =
            Math.max(0, finiteOr(wd3[12], 0)) +
            Math.max(0, finiteOr(wd3[13], 0)) +
            Math.max(0, finiteOr(wd3[26], 0)) +
            Math.max(0, finiteOr(wd3[27], 0));
          const y019 =
            Math.max(0, finiteOr(wd3[0], 0)) +
            Math.max(0, finiteOr(wd3[1], 0)) +
            Math.max(0, finiteOr(wd3[2], 0)) +
            Math.max(0, finiteOr(wd3[14], 0)) +
            Math.max(0, finiteOr(wd3[15], 0)) +
            Math.max(0, finiteOr(wd3[16], 0));
          senior65Share = r4(clamp(s65 / tot, 0.05, 0.45));
          youthShare = r4(clamp(y019 / tot, 0.05, 0.35));
        }
      }
    }

    const heatGu = hasSeoulSocial ? seoulSocial.heat.gu[i] : null;
    const soloSeniors = Math.max(100, Math.round(finiteOr(heatGu?.vuln, fb[5])));
    const heatUncoveredBase = Math.max(0, Math.round(finiteOr(heatGu?.unc, fb[6])));
    const commuterInflowRatio = r3(clamp(dayPop / Math.max(1, nightPop), 0.5, 4.0));
    const hubScore = r4(clamp((commuterInflowRatio - 0.75) / 2.0, 0, 1));
    const heatUncoveredShare = r4(clamp(heatUncoveredBase / Math.max(1, soloSeniors), 0, 0.5));

    gus.push(Object.freeze({
      index: i,
      code,
      name,
      nightPop,
      dayPop,
      commuterInflowRatio,
      hubScore,
      senior65Share,
      youthShare,
      soloSeniors,
      heatUncoveredBase,
      heatUncoveredShare,
    }));
  }

  // Build normalized 25x25 commuter inflow/outflow coupling weights within Seoul
  const hubInflowMass = gus.map(g => Math.max(0, g.dayPop - g.nightPop) + g.dayPop * 0.08);
  const totalInflowMass = hubInflowMass.reduce((a, b) => a + b, 0) || 1;
  const hubWeights = hubInflowMass.map(m => m / totalInflowMass);

  // Identify canonical commuter hubs (top 5 inflow ratio) & outer residential gus (bottom 5 inflow ratio)
  const sortedByInflowDesc = gus.slice().sort((a, b) => b.commuterInflowRatio - a.commuterInflowRatio || a.index - b.index);
  const hubGuIndices = Object.freeze(sortedByInflowDesc.slice(0, 5).map(g => g.index));
  const residentialGuIndices = Object.freeze(sortedByInflowDesc.slice(-5).map(g => g.index));

  // Build 17-sido baseline rows from korea-targets.json (with exact built-in fallback)
  const reg2024 = koreaTargets?.ageStructure?.registration2024;
  const hasReg = Boolean(
    reg2024 &&
    Array.isArray(koreaTargets?.provinces) &&
    koreaTargets.provinces.length === 17 &&
    reg2024.male &&
    reg2024.female,
  );
  const sidos = [];
  let totalNatPop = 0;
  for (let i = 0; i < 17; i++) {
    const fb = FALLBACK_SIDO_ROWS[i];
    const name = KOREA_SIDO_NAMES[i];
    let pop = fb[1];
    let senior65Share = fb[2];
    let youthShare = fb[3];
    if (hasReg) {
      const mArr = Array.isArray(reg2024.male) ? reg2024.male[i] : safeDictLookup(reg2024.male, name);
      const fArr = Array.isArray(reg2024.female) ? reg2024.female[i] : safeDictLookup(reg2024.female, name);
      if (Array.isArray(mArr) && Array.isArray(fArr) && mArr.length >= 21 && fArr.length >= 21) {
        let tot = 0;
        let s65 = 0;
        let y019 = 0;
        for (let b = 0; b < 21; b++) {
          const v = Math.max(0, finiteOr(mArr[b], 0)) + Math.max(0, finiteOr(fArr[b], 0));
          tot += v;
          if (b >= 13) s65 += v;
          if (b <= 3) y019 += v;
        }
        if (tot > 0) {
          pop = Math.round(tot);
          senior65Share = r4(clamp(s65 / tot, 0.05, 0.45));
          youthShare = r4(clamp(y019 / tot, 0.05, 0.35));
        }
      }
    }
    totalNatPop += pop;
    sidos.push(Object.freeze({
      index: i,
      name,
      nameEn: SIDO_EN[name] || name,
      pop,
      senior65Share,
      youthShare,
    }));
  }

  const seoulTotalNightPop = gus.reduce((acc, g) => acc + g.nightPop, 0);
  const meanHubScore = gus.reduce((acc, g) => acc + (g.nightPop / seoulTotalNightPop) * g.hubScore, 0);
  const meanYouthShare = gus.reduce((acc, g) => acc + (g.nightPop / seoulTotalNightPop) * g.youthShare, 0);
  const measuredBaseline = buildMeasuredBaseline(erMappedCount, totalNatPop);

  const data = Object.freeze({
    hasLivingPop,
    hasSeoulSocial,
    hasKoreaTargets: hasReg,
    seoulTotalNightPop,
    meanHubScore,
    meanYouthShare,
    totalNatPop,
    gus: Object.freeze(gus),
    sidos: Object.freeze(sidos),
    hubWeights: Object.freeze(hubWeights),
    hubGuIndices,
    residentialGuIndices,
    measuredBaseline,
  });

  if (resolvedRoot === REPO_ROOT) cachedData = data;
  return data;
}

function computeContactsForRegion({
  wfh,
  precautionPos,
  transitEtiquettePos,
  youthShare,
  meanYouthShare = 0.155,
  hubScore,
  meanHubScore = 0.22,
  heatSev,
  weatherSev,
  strikeSev,
}) {
  const hubOffset = hubScore - meanHubScore;
  const youthOffset = youthShare - meanYouthShare;
  const hh = LAYER_BASE.household * CONTACT_OVERLAP_RATIO * (1 + 0.06 * wfh);
  const workHubScale = clamp(1 + 0.62 * hubOffset, 0.72, 1.65);
  const transitHubScale = clamp(1 + 0.75 * hubOffset, 0.70, 1.75);
  const schoolScale = clamp(1 + 2.0 * youthOffset, 0.75, 1.35);
  const wk = LAYER_BASE.work * CONTACT_OVERLAP_RATIO * (1 - 0.65 * wfh) * (1 - 0.12 * precautionPos) * workHubScale;
  const sc = LAYER_BASE.school * CONTACT_OVERLAP_RATIO * schoolScale * (1 - 0.08 * precautionPos);
  const cm = LAYER_BASE.community * CONTACT_OVERLAP_RATIO * (1 - 0.30 * precautionPos) * (1 - 0.08 * heatSev - 0.05 * weatherSev);
  const tr =
    LAYER_BASE.transit *
    CONTACT_OVERLAP_RATIO *
    (1 - 0.58 * wfh) *
    (1 - 0.25 * transitEtiquettePos) *
    (1 - 0.12 * precautionPos) *
    (1 + 0.18 * strikeSev) *
    transitHubScale;
  const total = hh + wk + sc + cm + tr;
  // Transmission-weighted contact index normalized to baseline (4.81/day)
  const weighted = 1.12 * hh + 1.08 * wk + 1.18 * sc + 0.90 * cm + 1.15 * tr;
  const refWeighted = (1.12 * 1.72 + 1.08 * 1.50 + 1.18 * 0.71 + 0.90 * 1.08 + 1.15 * 0.15) * CONTACT_OVERLAP_RATIO;
  const contactFactor = clamp(weighted / refWeighted, 0.30, 2.20);
  return {
    household: cleanZero(hh),
    work: cleanZero(wk),
    school: cleanZero(sc),
    community: cleanZero(cm),
    transit: cleanZero(tr),
    total: cleanZero(total),
    contactFactor,
  };
}

function initialVaccinatedShare(senior65Share, youthShare) {
  // Anchored to KDCA-NHIS 2024-2025 NIP measured 65+ (81.6%) and children 6m-13y (70.0%),
  // with calibrated working-age 19-64 out-of-pocket share (0.21, measured: false).
  const nipChildShare = youthShare * 0.65;
  const workingShare = Math.max(0, 1 - senior65Share - nipChildShare);
  return clamp(senior65Share * 0.816 + nipChildShare * 0.70 + workingShare * 0.21, 0.20, 0.60);
}

function seasonMultiplier(seasonPhaseWeek) {
  // Peaks in early January (week 2), troughs in July (week 28)
  const phase = ((seasonPhaseWeek % 52) + 52) % 52;
  return 1 + SEIRV_PARAMS.seasonalAmplitude * Math.cos((2 * Math.PI * (phase - 2)) / 52);
}

function seasonalHeatBase(seasonPhaseWeek) {
  const phase = ((seasonPhaseWeek % 52) + 52) % 52;
  // Peaks in late July (week 30)
  const summerWave = Math.max(0, Math.cos((2 * Math.PI * (phase - 30)) / 52));
  return 1.8 + 10.0 * summerWave * summerWave;
}

function seasonalColdBase(seasonPhaseWeek) {
  const phase = ((seasonPhaseWeek % 52) + 52) % 52;
  // Peaks in mid-January (week 2)
  const winterWave = Math.max(0, Math.cos((2 * Math.PI * (phase - 2)) / 52));
  return 1.5 + 8.5 * winterWave * winterWave;
}

function computeDerivedRegionMetrics({ S, E, I, V, betaEff, senior65Share, youthShare, wfh, healthCapDelta, heatIdx, coldIdx }) {
  const ve = SEIRV_PARAMS.vaccineEfficacy;
  const effSusc = S + (1 - ve) * V;
  const rEff = clamp((betaEff / SEIRV_PARAMS.gammaPerWeek) * effSusc, 0.15, 3.80);
  const iliPer1000 = clamp(SEIRV_PARAMS.iliBackgroundPer1000 + I * SEIRV_PARAMS.iliScalePerInfected, 0.5, 180.0);
  const tempIdx = clamp(0.7 * Math.max(heatIdx, coldIdx) + 0.3 * (heatIdx + coldIdx), 0, 100);
  const seniorLoadMult = 1 + 1.45 * (senior65Share - 0.15);
  const iliErLoad = Math.max(0, iliPer1000 - 5.0) * 0.42 * seniorLoadMult;
  const tempErLoad = heatIdx * 0.22 + coldIdx * 0.14;
  const erUtil = clamp(SEIRV_PARAMS.baseErOccupancyPct + iliErLoad + tempErLoad - healthCapDelta * 18.0, 25.0, 125.0);
  const workAbs = clamp(0.85 + I * 265 * (1 - 0.32 * wfh) + E * 35 + tempIdx * 0.015, 0.2, 22.0);
  const schoolAbs = clamp(1.15 + I * 340 * (0.85 + 1.2 * youthShare) + E * 45 + tempIdx * 0.018, 0.3, 28.0);
  return { rEff, iliPer1000, erUtil, workAbs, schoolAbs, tempIdx };
}

export function initEpidemiologyState(dataInput) {
  const data = dataInput && Array.isArray(dataInput.gus) && dataInput.gus.length === 25
    ? dataInput
    : loadEpidemiologyData();

  // Start at late-November pre-epidemic week 48 (matches KO-OP 2026-11-30 anchor)
  const seasonPhaseWeek = 48;
  const seasMult = seasonMultiplier(seasonPhaseWeek);
  const baseHeat = seasonalHeatBase(seasonPhaseWeek);
  const baseCold = seasonalColdBase(seasonPhaseWeek);

  const gu = data.gus.map(g => {
    const V0 = initialVaccinatedShare(g.senior65Share, g.youthShare);
    const R0 = 0.14;
    // Slight commuter-hub endemic seeding reflects daytime transit/work inflows
    const E0 = 0.00095 + 0.00055 * g.hubScore;
    const I0 = 0.00125 + 0.00045 * g.hubScore;
    const simp = normalizeSimplex(1 - E0 - I0 - R0 - V0, E0, I0, R0, V0);
    const contacts = computeContactsForRegion({
      wfh: 0,
      precautionPos: 0,
      transitEtiquettePos: 0,
      youthShare: g.youthShare,
      meanYouthShare: data.meanYouthShare,
      hubScore: g.hubScore,
      meanHubScore: data.meanHubScore,
      heatSev: 0,
      weatherSev: 0,
      strikeSev: 0,
    });
    const betaEff = SEIRV_PARAMS.baseBetaPerWeek * seasMult * contacts.contactFactor;
    const heatIdx = clamp(baseHeat * (0.85 + 1.2 * g.senior65Share + 0.9 * g.heatUncoveredShare), 0, 100);
    const coldIdx = clamp(baseCold * (0.85 + 1.3 * g.senior65Share), 0, 100);
    const m = computeDerivedRegionMetrics({
      S: simp.S,
      E: simp.E,
      I: simp.I,
      V: simp.V,
      betaEff,
      senior65Share: g.senior65Share,
      youthShare: g.youthShare,
      wfh: 0,
      healthCapDelta: 0,
      heatIdx,
      coldIdx,
    });
    const qGu = quantizeSimplex6(simp.S, simp.E, simp.I, simp.R, simp.V);
    return {
      S: qGu.S,
      E: qGu.E,
      I: qGu.I,
      R: qGu.R,
      V: qGu.V,
      rEff: r4(m.rEff),
      erUtil: r4(m.erUtil),
      workAbs: r4(m.workAbs),
      schoolAbs: r4(m.schoolAbs),
      peakIli: r4(m.iliPer1000),
      peakWeek: 0,
      heatIdx: r4(heatIdx),
      coldIdx: r4(coldIdx),
    };
  });

  // Population-weighted baseline contacts for Seoul
  let cHh = 0;
  let cWk = 0;
  let cSc = 0;
  let cCm = 0;
  let cTr = 0;
  for (let i = 0; i < 25; i++) {
    const g = data.gus[i];
    const w = g.nightPop / data.seoulTotalNightPop;
    const c = computeContactsForRegion({
      wfh: 0,
      precautionPos: 0,
      transitEtiquettePos: 0,
      youthShare: g.youthShare,
      meanYouthShare: data.meanYouthShare,
      hubScore: g.hubScore,
      meanHubScore: data.meanHubScore,
      heatSev: 0,
      weatherSev: 0,
      strikeSev: 0,
    });
    cHh += w * c.household;
    cWk += w * c.work;
    cSc += w * c.school;
    cCm += w * c.community;
    cTr += w * c.transit;
  }

  // Compute Seoul aggregate for sido[0]
  const seoulAgg = aggregateSeoulFromGu(data, gu);

  const sido = data.sidos.map((sd, idx) => {
    if (idx === 0) {
      const qS0 = quantizeSimplex6(seoulAgg.S, seoulAgg.E, seoulAgg.I, seoulAgg.R, seoulAgg.V);
      return {
        S: qS0.S,
        E: qS0.E,
        I: qS0.I,
        R: qS0.R,
        V: qS0.V,
        rEff: r4(seoulAgg.rEff),
        erUtil: r4(seoulAgg.erUtil),
        workAbs: r4(seoulAgg.workAbs),
        schoolAbs: r4(seoulAgg.schoolAbs),
        heatIdx: r4(seoulAgg.heatIdx),
        coldIdx: r4(seoulAgg.coldIdx),
      };
    }
    const V0 = initialVaccinatedShare(sd.senior65Share, sd.youthShare);
    const R0 = 0.14;
    const urbanHub = sd.name === '경기' || sd.name === '부산' || sd.name === '인천' ? 0.35 : 0.22;
    const E0 = 0.00105;
    const I0 = 0.00135;
    const simp = normalizeSimplex(1 - E0 - I0 - R0 - V0, E0, I0, R0, V0);
    const contacts = computeContactsForRegion({
      wfh: 0,
      precautionPos: 0,
      transitEtiquettePos: 0,
      youthShare: sd.youthShare,
      hubScore: urbanHub,
      heatSev: 0,
      weatherSev: 0,
      strikeSev: 0,
    });
    const betaEff = SEIRV_PARAMS.baseBetaPerWeek * seasMult * contacts.contactFactor;
    const heatIdx = clamp(baseHeat * (0.85 + 1.2 * sd.senior65Share), 0, 100);
    const coldIdx = clamp(baseCold * (0.85 + 1.3 * sd.senior65Share), 0, 100);
    const m = computeDerivedRegionMetrics({
      S: simp.S,
      E: simp.E,
      I: simp.I,
      V: simp.V,
      betaEff,
      senior65Share: sd.senior65Share,
      youthShare: sd.youthShare,
      wfh: 0,
      healthCapDelta: 0,
      heatIdx,
      coldIdx,
    });
    const qSd = quantizeSimplex6(simp.S, simp.E, simp.I, simp.R, simp.V);
    return {
      S: qSd.S,
      E: qSd.E,
      I: qSd.I,
      R: qSd.R,
      V: qSd.V,
      rEff: r4(m.rEff),
      erUtil: r4(m.erUtil),
      workAbs: r4(m.workAbs),
      schoolAbs: r4(m.schoolAbs),
      heatIdx: r4(heatIdx),
      coldIdx: r4(coldIdx),
    };
  });

  return {
    schema: EPIDEMIOLOGY_SCHEMA,
    week: 0,
    seasonPhaseWeek,
    data,
    civicPrecautionIndex: 0,
    influenzaAlertActive: false,
    heatIllnessAlertActive: false,
    coldIllnessAlertActive: false,
    contactsByLayer: {
      household: r4(cHh),
      work: r4(cWk),
      school: r4(cSc),
      community: r4(cCm),
      transit: r4(cTr),
    },
    gu,
    sido,
  };
}

function aggregateSeoulFromGu(data, guRows) {
  let S = 0;
  let E = 0;
  let I = 0;
  let R = 0;
  let V = 0;
  let rEff = 0;
  let erUtil = 0;
  let workAbs = 0;
  let schoolAbs = 0;
  let heatIdx = 0;
  let coldIdx = 0;
  const totalPop = data.seoulTotalNightPop || 1;
  for (let i = 0; i < 25; i++) {
    const w = data.gus[i].nightPop / totalPop;
    const g = guRows[i];
    S += w * g.S;
    E += w * g.E;
    I += w * g.I;
    R += w * g.R;
    V += w * g.V;
    rEff += w * g.rEff;
    erUtil += w * g.erUtil;
    workAbs += w * g.workAbs;
    schoolAbs += w * g.schoolAbs;
    heatIdx += w * g.heatIdx;
    coldIdx += w * g.coldIdx;
  }
  const simp = normalizeSimplex(S, E, I, R, V);
  return {
    S: simp.S,
    E: simp.E,
    I: simp.I,
    R: simp.R,
    V: simp.V,
    rEff: cleanZero(rEff),
    erUtil: cleanZero(erUtil),
    workAbs: cleanZero(workAbs),
    schoolAbs: cleanZero(schoolAbs),
    heatIdx: cleanZero(heatIdx),
    coldIdx: cleanZero(coldIdx),
  };
}

function extractPolicyInputs(ctx) {
  const sp = ctx?.seoulPolicy && typeof ctx.seoulPolicy === 'object' ? ctx.seoulPolicy : {};
  const np = ctx?.nationPolicy && typeof ctx.nationPolicy === 'object' ? ctx.nationPolicy : {};
  const sShare = sp.share && typeof sp.share === 'object' ? sp.share : {};
  const nShare = np.share && typeof np.share === 'object' ? np.share : {};

  // Clamp every scalar individually BEFORE arithmetic so opposing 1e308 / -1e308 cannot overflow to NaN
  const wfh = clamp(finiteOr(sp.wfh, 0), 0, 0.45);
  const equity = clamp(finiteOr(sp.equity, 0), 0, 1);
  const sHealth = clamp(finiteOr(sShare.health, 0.20), 0, 1);
  const sSafety = clamp(finiteOr(sShare.safety, 0.22), 0, 1);
  const nHealth = clamp(finiteOr(nShare.health, 0.04), 0, 1);
  const nWelfare = clamp(finiteOr(nShare.welfare, 0.34), 0, 1);
  const nSafety = clamp(finiteOr(nShare.safety, 0.04), 0, 1);

  const seoulHealthCapDelta = clamp(
    (sHealth - 0.20) * 1.4 + (nHealth - 0.04) * 3.8 + (sSafety - 0.22) * 0.4 + equity * 0.14,
    -0.65,
    1.25,
  );
  const nationHealthCapDelta = clamp(
    (nHealth - 0.04) * 4.2 + (nSafety - 0.04) * 0.5 + (nWelfare - 0.34) * 0.4,
    -0.65,
    1.25,
  );
  const seoulVaccBoost = clamp(
    (nHealth - 0.04) * 0.50 + (sHealth - 0.20) * 0.16 + equity * 0.012,
    -0.006,
    0.065,
  );
  const nationVaccBoost = clamp(
    (nHealth - 0.04) * 0.55 + (nWelfare - 0.34) * 0.04,
    -0.006,
    0.065,
  );

  return {
    wfh,
    equity,
    seoulHealthCapDelta,
    nationHealthCapDelta,
    seoulVaccBoost,
    nationVaccBoost,
    welfareThermalHelp: clamp((nWelfare - 0.34) * 0.65 + (sHealth - 0.20) * 0.35 + equity * 0.18, -0.30, 0.60),
  };
}

function extractMicroPrecaution(ctx) {
  const micro = ctx?.micro && typeof ctx.micro === 'object' ? ctx.micro : {};
  const sent = micro.sentiment && typeof micro.sentiment === 'object' ? micro.sentiment : {};

  const rawCog =
    micro.cognition && typeof micro.cognition === 'object' && finiteOr(micro.cognition.sampleCount, 0) > 0
      ? micro.cognition
      : sent.cognition && typeof sent.cognition === 'object' && finiteOr(sent.cognition.sampleCount, 0) > 0
        ? sent.cognition
        : null;

  const cogSample = rawCog ? Math.max(0, Math.floor(finiteOr(rawCog.sampleCount, 0))) : 0;
  if (cogSample <= 0) {
    return { cogSample: 0, civicPrecautionIndex: 0, heatSafetyPos: 0, transitEtiquettePos: 0 };
  }

  const roleShares = sanitizeCleanKeyMap(rawCog.roleShares, 16);
  const civicNorms = sanitizeCleanKeyMap(rawCog.civicNorms, 16);
  const norms = sanitizeCleanKeyMap(rawCog.norms, 16);

  const helperShare = clamp(finiteOr(roleShares.neighbor_helper, 0), 0, 1);
  const careAllyShare = clamp(finiteOr(roleShares.senior_care_ally, 0), 0, 1);
  const mutualAidRaw = clamp(
    civicNorms.mutualAid !== undefined ? finiteOr(civicNorms.mutualAid, 0.5) : finiteOr(norms.mutual_aid, 0.5),
    0,
    1,
  );
  const seniorCareRaw = clamp(
    civicNorms.seniorCare !== undefined ? finiteOr(civicNorms.seniorCare, 0.5) : finiteOr(norms.senior_check_in, 0.5),
    0,
    1,
  );
  const heatSafetyRaw = clamp(finiteOr(norms.heat_safety, seniorCareRaw), 0, 1);
  const transitEtiquetteRaw = clamp(finiteOr(norms.transit_etiquette, mutualAidRaw), 0, 1);

  const mutualAidDelta = clamp(mutualAidRaw - 0.5, -0.5, 0.5);
  const seniorCareDelta = clamp(seniorCareRaw - 0.5, -0.5, 0.5);
  const heatSafetyDelta = clamp(heatSafetyRaw - 0.5, -0.5, 0.5);
  const transitEtiquetteDelta = clamp(transitEtiquetteRaw - 0.5, -0.5, 0.5);

  const civicPrecautionIndex = clamp(
    helperShare * 0.45 +
    careAllyShare * 0.65 +
    mutualAidDelta * 0.30 +
    seniorCareDelta * 0.35 +
    heatSafetyDelta * 0.20 +
    transitEtiquetteDelta * 0.25,
    -0.25,
    0.65,
  );

  return {
    cogSample,
    civicPrecautionIndex,
    heatSafetyPos: clamp(heatSafetyDelta + careAllyShare * 0.45 + seniorCareDelta * 0.35, -0.25, 0.70),
    transitEtiquettePos: clamp(transitEtiquetteDelta + helperShare * 0.25, -0.25, 0.60),
  };
}

function stepSeirvRegionSubstepped({ S, E, I, R, V, betaEff, externalI, importRate, vaccRate }) {
  const steps = SEIRV_PARAMS.substepsPerWeek;
  const dt = 1 / steps;
  const sigma = SEIRV_PARAMS.sigmaPerWeek;
  const gamma = SEIRV_PARAMS.gammaPerWeek;
  const ve = SEIRV_PARAMS.vaccineEfficacy;
  const wR = SEIRV_PARAMS.naturalWaningPerWeek;
  const wV = SEIRV_PARAMS.vaccineWaningPerWeek;
  const bgEndemic = 0.00055; // small baseline endemic respiratory renewal

  let cur = normalizeSimplex(S, E, I, R, V);
  for (let s = 0; s < steps; s++) {
    const effectiveI = clamp(cur.I + externalI, 0, 1);
    const lambda = clamp(betaEff * effectiveI + importRate + bgEndemic, 0, 6.0);

    // Exact exponential hazard fractions keep each outflow strictly within its source compartment
    const pInfS = 1 - Math.exp(-lambda * dt);
    const pVaccS = 1 - Math.exp(-vaccRate * dt);
    const pLeaveS = clamp(pInfS + pVaccS, 0, 0.99);
    const infShareS = pInfS + pVaccS > 0 ? pInfS / (pInfS + pVaccS) : 0;
    const sToE = cur.S * pLeaveS * infShareS;
    const sToV = cur.S * pLeaveS * (1 - infShareS);

    const pInfV = 1 - Math.exp(-lambda * (1 - ve) * dt);
    const pWaneV = 1 - Math.exp(-wV * dt);
    const pLeaveV = clamp(pInfV + pWaneV, 0, 0.99);
    const infShareV = pInfV + pWaneV > 0 ? pInfV / (pInfV + pWaneV) : 0;
    const vToE = cur.V * pLeaveV * infShareV;
    const vToS = cur.V * pLeaveV * (1 - infShareV);

    const eToI = cur.E * (1 - Math.exp(-sigma * dt));
    const iToR = cur.I * (1 - Math.exp(-gamma * dt));
    const rToS = cur.R * (1 - Math.exp(-wR * dt));

    cur = normalizeSimplex(
      cur.S - sToE - sToV + vToS + rToS,
      cur.E + sToE + vToE - eToI,
      cur.I + eToI - iToR,
      cur.R + iToR - rToS,
      cur.V + sToV - vToE - vToS,
    );
  }
  return cur;
}

function extractClimateSignals(ctx) {
  const rawCe = ctx && typeof ctx === 'object' ? ctx.climateEnergy : null;
  if (!rawCe || typeof rawCe !== 'object' || Array.isArray(rawCe)) return null;

  const guUhiC = new Array(25).fill(0);
  const guHeatStress = new Array(25).fill(0);
  const guColdStress = new Array(25).fill(0);
  const rawDistricts = rawCe.districts;
  if (Array.isArray(rawDistricts) && rawDistricts.length === 25) {
    for (let i = 0; i < 25; i++) {
      if (!Object.hasOwn(rawDistricts, i)) continue;
      const d = rawDistricts[i];
      if (!d || typeof d !== 'object') continue;
      guUhiC[i] = clamp(finiteOr(d.uhiAnomalyC, 0), -2.0, 9.0);
      guHeatStress[i] = clamp(finiteOr(d.heatStressIndex, 0), 0, 100);
      guColdStress[i] = clamp(finiteOr(d.coldStressIndex, 0), 0, 100);
    }
  }

  const sidoHeatStress = new Array(17).fill(0);
  const sidoColdStress = new Array(17).fill(0);
  const rawSido = rawCe.sido;
  if (Array.isArray(rawSido) && rawSido.length === 17) {
    for (let i = 0; i < 17; i++) {
      if (!Object.hasOwn(rawSido, i)) continue;
      const sd = rawSido[i];
      if (!sd || typeof sd !== 'object') continue;
      sidoHeatStress[i] = clamp(finiteOr(sd.heatStressIndex, 0), 0, 100);
      sidoColdStress[i] = clamp(finiteOr(sd.coldStressIndex, 0), 0, 100);
    }
  }

  return { guUhiC, guHeatStress, guColdStress, sidoHeatStress, sidoColdStress };
}

export function stepEpidemiologyWeek(state, ctx = {}) {
  if (!state || !state.data || !Array.isArray(state.gu) || state.gu.length !== 25 || !Array.isArray(state.sido) || state.sido.length !== 17) {
    throw new Error('Invalid epidemiology state');
  }

  const data = state.data;
  const pol = extractPolicyInputs(ctx);
  const mic = extractMicroPrecaution(ctx);
  const ceSig = extractClimateSignals(ctx);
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

  state.week = cleanZero(state.week + 1);
  state.seasonPhaseWeek = cleanZero((state.seasonPhaseWeek + 1) % 52);
  state.civicPrecautionIndex = cleanZero(mic.civicPrecautionIndex);

  const seasMult = seasonMultiplier(state.seasonPhaseWeek);
  const baseHeat = seasonalHeatBase(state.seasonPhaseWeek);
  const baseCold = seasonalColdBase(state.seasonPhaseWeek);
  const precautionPos = clamp(mic.civicPrecautionIndex, -0.25, 0.65);

  // Pull optional socialProblems heat uncovered ratio (strictly finite-clamped)
  const spHeat = ctx?.socialProblems?.domains?.heat;
  const spHeatUncRatio =
    spHeat && typeof spHeat === 'object' && finiteOr(spHeat.vulnerable, 0) > 0
      ? clamp(finiteOr(spHeat.uncovered, 21600) / Math.max(1, finiteOr(spHeat.vulnerable, 407817)), 0, 0.5)
      : null;

  // Citywide Seoul alert flags ONLY from shocks matching at least one Seoul gu
  let seoulMaxFluSev = 0;
  let seoulMaxHeatSev = 0;
  let seoulMaxWeatherSev = 0;
  let seoulMaxColdSev = 0;
  for (let si = 0; si < shocks.length; si++) {
    const s = shocks[si];
    if (!data.gus.some(g => shockMatchesGu(s, g.name, g.code))) continue;
    const sev = s.severity;
    if (s.kind === 'influenza_surge' && sev > seoulMaxFluSev) seoulMaxFluSev = sev;
    if (s.kind === 'heatwave' && sev > seoulMaxHeatSev) seoulMaxHeatSev = sev;
    if (s.kind === 'weather' && sev > seoulMaxWeatherSev) seoulMaxWeatherSev = sev;
    if (s.kind === 'cold_wave' && sev > seoulMaxColdSev) seoulMaxColdSev = sev;
  }

  // Snapshot previous Seoul infectious fractions for commuter-hub -> residential coupling
  const prevGuI = state.gu.map(g => g.I);
  let weightedHubI = 0;
  for (let i = 0; i < 25; i++) {
    weightedHubI += data.hubWeights[i] * prevGuI[i];
  }

  let cHh = 0;
  let cWk = 0;
  let cSc = 0;
  let cCm = 0;
  let cTr = 0;

  const seoulVaccRate = clamp(SEIRV_PARAMS.baseVaccinationRatePerWeek + pol.seoulVaccBoost, 0.001, 0.075);

  for (let i = 0; i < 25; i++) {
    const gMeta = data.gus[i];
    const gState = state.gu[i];

    let fluSev = 0;
    let heatSev = 0;
    let weatherSev = 0;
    let coldSev = 0;
    let strikeSev = 0;
    for (let si = 0; si < shocks.length; si++) {
      const s = shocks[si];
      if (!shockMatchesGu(s, gMeta.name, gMeta.code)) continue;
      const sev = s.severity;
      if (s.kind === 'influenza_surge' && sev > fluSev) fluSev = sev;
      if (s.kind === 'heatwave' && sev > heatSev) heatSev = sev;
      if (s.kind === 'weather' && sev > weatherSev) weatherSev = sev;
      if (s.kind === 'cold_wave' && sev > coldSev) coldSev = sev;
      if (s.kind === 'transit_strike' && sev > strikeSev) strikeSev = sev;
    }

    const contacts = computeContactsForRegion({
      wfh: pol.wfh,
      precautionPos,
      transitEtiquettePos: mic.transitEtiquettePos,
      youthShare: gMeta.youthShare,
      meanYouthShare: data.meanYouthShare,
      hubScore: gMeta.hubScore,
      meanHubScore: data.meanHubScore,
      heatSev,
      weatherSev,
      strikeSev,
    });
    const wPop = gMeta.nightPop / data.seoulTotalNightPop;
    cHh += wPop * contacts.household;
    cWk += wPop * contacts.work;
    cSc += wPop * contacts.school;
    cCm += wPop * contacts.community;
    cTr += wPop * contacts.transit;

    // Commuter hubs seed earlier via high daytime work/transit mixing; outer residential gus receive
    // lagged commuter return spillover from hub prevalence (modulated downward by WFH).
    const commuteCouplingWeight = clamp((0.08 + 0.14 * (1 - gMeta.hubScore)) * (1 - 0.55 * pol.wfh), 0.02, 0.25);
    const externalI = commuteCouplingWeight * Math.max(0, weightedHubI - prevGuI[i] * 0.45);

    const fluBetaBoost = 1 + 0.36 * fluSev * (0.78 + 0.55 * gMeta.hubScore);
    const weatherRespBoost = 1 + 0.05 * weatherSev;
    const betaEff = SEIRV_PARAMS.baseBetaPerWeek * seasMult * contacts.contactFactor * fluBetaBoost * weatherRespBoost;
    // Commuter hubs experience earlier external respiratory importation during a surge
    const importRate = fluSev > 0 ? 0.0024 * fluSev * (0.30 + 1.20 * gMeta.hubScore) : 0;

    const next = stepSeirvRegionSubstepped({
      S: gState.S,
      E: gState.E,
      I: gState.I,
      R: gState.R,
      V: gState.V,
      betaEff,
      externalI,
      importRate,
      vaccRate: seoulVaccRate,
    });

    const localUncShare = spHeatUncRatio !== null
      ? clamp(0.5 * gMeta.heatUncoveredShare + 0.5 * spHeatUncRatio, 0, 0.5)
      : gMeta.heatUncoveredShare;
    const thermalProtection = clamp(
      1 - 0.28 * mic.heatSafetyPos - 0.22 * pol.welfareThermalHelp - 0.16 * Math.max(0, pol.seoulHealthCapDelta),
      0.45,
      1.35,
    );
    let ceHeatAdd = 0;
    let ceColdAdd = 0;
    if (ceSig) {
      const hEx = Math.max(0, ceSig.guHeatStress[i] - 20.0);
      if (hEx > 0) {
        ceHeatAdd = clamp(hEx * 0.22 + Math.max(0, ceSig.guUhiC[i] - 1.2) * 2.2, 0, 22.0);
      }
      ceColdAdd = clamp(Math.max(0, ceSig.guColdStress[i] - 20.0) * 0.22, 0, 20.0);
    }
    const heatTarget = clamp(
      (baseHeat + 54.0 * heatSev + ceHeatAdd) * (0.82 + 1.35 * gMeta.senior65Share + 1.10 * localUncShare) * thermalProtection,
      0,
      100,
    );
    const coldTarget = clamp(
      (baseCold + 24.0 * weatherSev + 44.0 * coldSev + ceColdAdd) * (0.82 + 1.45 * gMeta.senior65Share) * thermalProtection,
      0,
      100,
    );
    const nextHeatIdx = clamp(gState.heatIdx + 0.55 * (heatTarget - gState.heatIdx), 0, 100);
    const nextColdIdx = clamp(gState.coldIdx + 0.50 * (coldTarget - gState.coldIdx), 0, 100);

    const m = computeDerivedRegionMetrics({
      S: next.S,
      E: next.E,
      I: next.I,
      V: next.V,
      betaEff,
      senior65Share: gMeta.senior65Share,
      youthShare: gMeta.youthShare,
      wfh: pol.wfh,
      healthCapDelta: pol.seoulHealthCapDelta,
      heatIdx: nextHeatIdx,
      coldIdx: nextColdIdx,
    });

    const simpGu = quantizeSimplex6(next.S, next.E, next.I, next.R, next.V);
    gState.S = simpGu.S;
    gState.E = simpGu.E;
    gState.I = simpGu.I;
    gState.R = simpGu.R;
    gState.V = simpGu.V;
    gState.rEff = r4(m.rEff);
    gState.erUtil = r4(m.erUtil);
    gState.workAbs = r4(m.workAbs);
    gState.schoolAbs = r4(m.schoolAbs);
    gState.heatIdx = r4(nextHeatIdx);
    gState.coldIdx = r4(nextColdIdx);
    const curIli = r4(m.iliPer1000);
    if (curIli > gState.peakIli + 1e-9) {
      gState.peakIli = curIli;
      gState.peakWeek = state.week;
    }
  }

  state.contactsByLayer = {
    household: r4(cHh),
    work: r4(cWk),
    school: r4(cSc),
    community: r4(cCm),
    transit: r4(cTr),
  };

  // Update 17 sidos: sido[0] (서울) mirrors exact 25-gu Seoul aggregate;
  // sidos 1..16 evolve strictly from their own matched shocks (preventing non-Seoul leakage into Seoul).
  const seoulAgg = aggregateSeoulFromGu(data, state.gu);
  const s0 = state.sido[0];
  const simpS0 = quantizeSimplex6(seoulAgg.S, seoulAgg.E, seoulAgg.I, seoulAgg.R, seoulAgg.V);
  s0.S = simpS0.S;
  s0.E = simpS0.E;
  s0.I = simpS0.I;
  s0.R = simpS0.R;
  s0.V = simpS0.V;
  s0.rEff = r4(seoulAgg.rEff);
  s0.erUtil = r4(seoulAgg.erUtil);
  s0.workAbs = r4(seoulAgg.workAbs);
  s0.schoolAbs = r4(seoulAgg.schoolAbs);
  s0.heatIdx = r4(seoulAgg.heatIdx);
  s0.coldIdx = r4(seoulAgg.coldIdx);

  const nationVaccRate = clamp(SEIRV_PARAMS.baseVaccinationRatePerWeek + pol.nationVaccBoost, 0.001, 0.075);

  for (let i = 1; i < 17; i++) {
    const sdMeta = data.sidos[i];
    const sdState = state.sido[i];

    let fluSev = 0;
    let heatSev = 0;
    let weatherSev = 0;
    let coldSev = 0;
    let strikeSev = 0;
    for (let si = 0; si < shocks.length; si++) {
      const s = shocks[si];
      if (!shockMatchesSido(s, sdMeta.name)) continue;
      const sev = s.severity;
      if (s.kind === 'influenza_surge' && sev > fluSev) fluSev = sev;
      if (s.kind === 'heatwave' && sev > heatSev) heatSev = sev;
      if (s.kind === 'weather' && sev > weatherSev) weatherSev = sev;
      if (s.kind === 'cold_wave' && sev > coldSev) coldSev = sev;
      if (s.kind === 'transit_strike' && sev > strikeSev) strikeSev = sev;
    }

    const urbanHub = sdMeta.name === '경기' || sdMeta.name === '부산' || sdMeta.name === '인천' ? 0.35 : 0.22;
    const contacts = computeContactsForRegion({
      wfh: pol.wfh * 0.35, // Seoul WFH spills modestly to national work patterns
      precautionPos: precautionPos * 0.65,
      transitEtiquettePos: mic.transitEtiquettePos * 0.65,
      youthShare: sdMeta.youthShare,
      hubScore: urbanHub,
      heatSev,
      weatherSev,
      strikeSev,
    });
    const betaEff =
      SEIRV_PARAMS.baseBetaPerWeek *
      seasMult *
      contacts.contactFactor *
      (1 + 0.38 * fluSev) *
      (1 + 0.05 * weatherSev);
    const importRate = fluSev > 0 ? 0.0022 * fluSev : 0;

    const next = stepSeirvRegionSubstepped({
      S: sdState.S,
      E: sdState.E,
      I: sdState.I,
      R: sdState.R,
      V: sdState.V,
      betaEff,
      externalI: 0,
      importRate,
      vaccRate: nationVaccRate,
    });

    const thermalProtection = clamp(
      1 - 0.18 * mic.heatSafetyPos - 0.16 * Math.max(0, pol.nationHealthCapDelta),
      0.50,
      1.35,
    );
    const ceSdHeatAdd = ceSig ? clamp(Math.max(0, ceSig.sidoHeatStress[i] - 20.0) * 0.22, 0, 20.0) : 0;
    const ceSdColdAdd = ceSig ? clamp(Math.max(0, ceSig.sidoColdStress[i] - 20.0) * 0.22, 0, 20.0) : 0;
    const heatTarget = clamp(
      (baseHeat + 54.0 * heatSev + ceSdHeatAdd) * (0.82 + 1.35 * sdMeta.senior65Share) * thermalProtection,
      0,
      100,
    );
    const coldTarget = clamp(
      (baseCold + 24.0 * weatherSev + 44.0 * coldSev + ceSdColdAdd) * (0.82 + 1.45 * sdMeta.senior65Share) * thermalProtection,
      0,
      100,
    );
    const nextHeatIdx = clamp(sdState.heatIdx + 0.55 * (heatTarget - sdState.heatIdx), 0, 100);
    const nextColdIdx = clamp(sdState.coldIdx + 0.50 * (coldTarget - sdState.coldIdx), 0, 100);

    const m = computeDerivedRegionMetrics({
      S: next.S,
      E: next.E,
      I: next.I,
      V: next.V,
      betaEff,
      senior65Share: sdMeta.senior65Share,
      youthShare: sdMeta.youthShare,
      wfh: pol.wfh * 0.35,
      healthCapDelta: pol.nationHealthCapDelta,
      heatIdx: nextHeatIdx,
      coldIdx: nextColdIdx,
    });

    const simpSd = quantizeSimplex6(next.S, next.E, next.I, next.R, next.V);
    sdState.S = simpSd.S;
    sdState.E = simpSd.E;
    sdState.I = simpSd.I;
    sdState.R = simpSd.R;
    sdState.V = simpSd.V;
    sdState.rEff = r4(m.rEff);
    sdState.erUtil = r4(m.erUtil);
    sdState.workAbs = r4(m.workAbs);
    sdState.schoolAbs = r4(m.schoolAbs);
    sdState.heatIdx = r4(nextHeatIdx);
    sdState.coldIdx = r4(nextColdIdx);
  }

  const seoulIli = clamp(
    SEIRV_PARAMS.iliBackgroundPer1000 + seoulAgg.I * SEIRV_PARAMS.iliScalePerInfected,
    0.5,
    180.0,
  );
  state.influenzaAlertActive = seoulMaxFluSev > 0 || seoulIli >= KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000;
  state.heatIllnessAlertActive = seoulMaxHeatSev > 0 || seoulAgg.heatIdx >= 35.0;
  state.coldIllnessAlertActive = seoulMaxWeatherSev > 0 || seoulMaxColdSev > 0 || seoulAgg.coldIdx >= 22.0;

  return state;
}

export function summarizeEpidemiology(state) {
  const st = state && state.data ? state : initEpidemiologyState();
  const data = st.data;

  // Compute hub vs outer residential mean peak week for Q1 wave lead/lag tracking
  let hubPeakSum = 0;
  let topHubIdx = data.hubGuIndices[0];
  let bestHubPeak = Infinity;
  let bestHubIli = -1;
  for (const idx of data.hubGuIndices) {
    const g = st.gu[idx];
    hubPeakSum += g.peakWeek;
    if (g.peakIli > bestHubIli || (g.peakIli === bestHubIli && g.peakWeek < bestHubPeak)) {
      bestHubIli = g.peakIli;
      bestHubPeak = g.peakWeek;
      topHubIdx = idx;
    }
  }
  const hubMeanPeakWeek = hubPeakSum / data.hubGuIndices.length;

  let resPeakSum = 0;
  let topLagIdx = data.residentialGuIndices[0];
  let maxLagWeek = -Infinity;
  for (const idx of data.residentialGuIndices) {
    const g = st.gu[idx];
    resPeakSum += g.peakWeek;
    if (g.peakWeek > maxLagWeek) {
      maxLagWeek = g.peakWeek;
      topLagIdx = idx;
    }
  }
  const resMeanPeakWeek = resPeakSum / data.residentialGuIndices.length;
  const hubLeadLagWeeks = r2(resMeanPeakWeek - hubMeanPeakWeek);

  const districts = data.gus.map((gMeta, i) => {
    const g = st.gu[i];
    const simp = normalizeSimplex(g.S, g.E, g.I, g.R, g.V);
    const iliPer1000 = r2(clamp(SEIRV_PARAMS.iliBackgroundPer1000 + simp.I * SEIRV_PARAMS.iliScalePerInfected, 0.5, 180.0));
    const absShare = r2(clamp(0.75 * g.workAbs + 0.25 * g.schoolAbs, 0.2, 25.0));
    return {
      code: gMeta.code,
      name: gMeta.name,
      nightPop: gMeta.nightPop,
      dayPop: gMeta.dayPop,
      commuterInflowRatio: gMeta.commuterInflowRatio,
      senior65Share: gMeta.senior65Share,
      youthShare: gMeta.youthShare,
      compartments: {
        S: r6(simp.S),
        E: r6(simp.E),
        I: r6(simp.I),
        R: r6(simp.R),
        V: r6(simp.V),
      },
      rEff: r3(g.rEff),
      iliPer1000,
      erSurgeUtilizationPct: r2(g.erUtil),
      absenteeismSharePct: absShare,
      heatIllnessIndex: r2(g.heatIdx),
      coldIllnessIndex: r2(g.coldIdx),
      peakIli: r2(g.peakIli),
      peakWeek: cleanZero(g.peakWeek),
      waveLeadLagWeeks: r2(g.peakWeek - hubMeanPeakWeek),
      estimated: true,
    };
  });

  const seoulAgg = aggregateSeoulFromGu(data, st.gu);
  const seoulIli = r2(clamp(SEIRV_PARAMS.iliBackgroundPer1000 + seoulAgg.I * SEIRV_PARAMS.iliScalePerInfected, 0.5, 180.0));
  const seoulTempIdx = r2(clamp(0.7 * Math.max(seoulAgg.heatIdx, seoulAgg.coldIdx) + 0.3 * (seoulAgg.heatIdx + seoulAgg.coldIdx), 0, 100));
  const seoulAbsShare = r2(clamp(0.75 * seoulAgg.workAbs + 0.25 * seoulAgg.schoolAbs, 0.2, 25.0));
  const cLayers = {
    household: r3(st.contactsByLayer.household),
    work: r3(st.contactsByLayer.work),
    school: r3(st.contactsByLayer.school),
    community: r3(st.contactsByLayer.community),
    transit: r3(st.contactsByLayer.transit),
  };
  const activeContactsPerDay = r3(
    cLayers.household + cLayers.work + cLayers.school + cLayers.community + cLayers.transit,
  );

  // National population-weighted aggregation over all 17 sidos
  let nS = 0;
  let nE = 0;
  let nI = 0;
  let nR = 0;
  let nV = 0;
  let nReff = 0;
  let nEr = 0;
  let nWorkAbs = 0;
  let nSchoolAbs = 0;
  let nHeat = 0;
  let nCold = 0;
  const totalNatPop = data.totalNatPop || 1;

  const sido = data.sidos.map((sdMeta, i) => {
    const sd = st.sido[i];
    const simp = normalizeSimplex(sd.S, sd.E, sd.I, sd.R, sd.V);
    const w = sdMeta.pop / totalNatPop;
    nS += w * simp.S;
    nE += w * simp.E;
    nI += w * simp.I;
    nR += w * simp.R;
    nV += w * simp.V;
    nReff += w * sd.rEff;
    nEr += w * sd.erUtil;
    nWorkAbs += w * sd.workAbs;
    nSchoolAbs += w * sd.schoolAbs;
    nHeat += w * sd.heatIdx;
    nCold += w * sd.coldIdx;

    const iliPer1000 = r2(clamp(SEIRV_PARAMS.iliBackgroundPer1000 + simp.I * SEIRV_PARAMS.iliScalePerInfected, 0.5, 180.0));
    const absShare = r2(clamp(0.75 * sd.workAbs + 0.25 * sd.schoolAbs, 0.2, 25.0));
    return {
      name: sdMeta.name,
      nameEn: sdMeta.nameEn,
      pop: sdMeta.pop,
      senior65Share: sdMeta.senior65Share,
      youthShare: sdMeta.youthShare,
      compartments: {
        S: r6(simp.S),
        E: r6(simp.E),
        I: r6(simp.I),
        R: r6(simp.R),
        V: r6(simp.V),
      },
      rEff: r3(sd.rEff),
      iliPer1000,
      erSurgeUtilizationPct: r2(sd.erUtil),
      absenteeismSharePct: absShare,
      heatIllnessIndex: r2(sd.heatIdx),
      coldIllnessIndex: r2(sd.coldIdx),
      estimated: true,
    };
  });

  const natSimp = normalizeSimplex(nS, nE, nI, nR, nV);
  const natIli = r2(clamp(SEIRV_PARAMS.iliBackgroundPer1000 + natSimp.I * SEIRV_PARAMS.iliScalePerInfected, 0.5, 180.0));
  const natTempIdx = r2(clamp(0.7 * Math.max(nHeat, nCold) + 0.3 * (nHeat + nCold), 0, 100));
  const natAbsShare = r2(clamp(0.75 * nWorkAbs + 0.25 * nSchoolAbs, 0.2, 25.0));

  const topBurdenGu = districts
    .slice()
    .sort((a, b) => (b.iliPer1000 + b.heatIllnessIndex * 0.25) - (a.iliPer1000 + a.heatIllnessIndex * 0.25) || a.code.localeCompare(b.code))
    .slice(0, 5)
    .map(g => ({
      code: g.code,
      name: g.name,
      iliPer1000: g.iliPer1000,
      rEff: g.rEff,
      erSurgeUtilizationPct: g.erSurgeUtilizationPct,
      heatIllnessIndex: g.heatIllnessIndex,
      coldIllnessIndex: g.coldIllnessIndex,
    }));

  const topBurdenSido = sido
    .slice()
    .sort((a, b) => (b.iliPer1000 + b.heatIllnessIndex * 0.25) - (a.iliPer1000 + a.heatIllnessIndex * 0.25) || a.name.localeCompare(b.name))
    .slice(0, 5)
    .map(s => ({
      name: s.name,
      nameEn: s.nameEn,
      iliPer1000: s.iliPer1000,
      rEff: s.rEff,
      erSurgeUtilizationPct: s.erSurgeUtilizationPct,
      heatIllnessIndex: s.heatIllnessIndex,
      coldIllnessIndex: s.coldIllnessIndex,
    }));

  // Adjust displayed compartment S by residual so displayed r6 compartments sum cleanly to 1.000000
  const roundSimplex6 = comp => {
    const E = r6(comp.E);
    const I = r6(comp.I);
    const R = r6(comp.R);
    const V = r6(comp.V);
    const S = r6(clamp(1 - E - I - R - V, 0, 1));
    return { S, E, I, R, V };
  };

  const seoulComp = roundSimplex6(seoulAgg);
  const nationComp = roundSimplex6(natSimp);
  for (const d of districts) {
    d.compartments = roundSimplex6(d.compartments);
  }
  for (const s of sido) {
    s.compartments = roundSimplex6(s.compartments);
  }

  return {
    ok: true,
    schema: EPIDEMIOLOGY_SCHEMA,
    week: cleanZero(st.week),
    guCount: 25,
    sidoCount: 17,
    seoul: {
      rEff: r3(seoulAgg.rEff),
      iliPer1000: seoulIli,
      aboveEpidemicThreshold: seoulIli >= KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000,
      epidemicThresholdPer1000: KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000,
      epidemicThresholdMeasured: true,
      compartments: seoulComp,
      infectedSharePct: r3(seoulAgg.I * 100),
      vaccinatedSharePct: r2(seoulAgg.V * 100),
      erSurgeUtilizationPct: r2(seoulAgg.erUtil),
      absenteeismSharePct: seoulAbsShare,
      workAbsenteeismPct: r2(seoulAgg.workAbs),
      schoolAbsenteeismPct: r2(seoulAgg.schoolAbs),
      heatIllnessIndex: r2(seoulAgg.heatIdx),
      coldIllnessIndex: r2(seoulAgg.coldIdx),
      temperatureIllnessIndex: seoulTempIdx,
      heatIllnessEstPer100k: r3(seoulAgg.heatIdx * 0.045),
      coldIllnessEstPer100k: r3(seoulAgg.coldIdx * 0.012),
      activeContactsPerDay,
      contactsByLayer: cLayers,
      hubLeadLagWeeks,
      topHubGu: data.gus[topHubIdx].name,
      topResidentialLagGu: data.gus[topLagIdx].name,
      influenzaAlertActive: Boolean(st.influenzaAlertActive),
      heatIllnessAlertActive: Boolean(st.heatIllnessAlertActive),
      coldIllnessAlertActive: Boolean(st.coldIllnessAlertActive),
      estimated: true,
    },
    nation: {
      rEff: r3(nReff),
      iliPer1000: natIli,
      aboveEpidemicThreshold: natIli >= KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000,
      epidemicThresholdPer1000: KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000,
      epidemicThresholdMeasured: true,
      compartments: nationComp,
      infectedSharePct: r3(natSimp.I * 100),
      vaccinatedSharePct: r2(natSimp.V * 100),
      erSurgeUtilizationPct: r2(nEr),
      absenteeismSharePct: natAbsShare,
      heatIllnessIndex: r2(nHeat),
      coldIllnessIndex: r2(nCold),
      temperatureIllnessIndex: natTempIdx,
      estimated: true,
    },
    civicPrecautionIndex: r4(st.civicPrecautionIndex),
    districts,
    sido,
    topBurdenGu,
    topBurdenSido,
    measuredBaseline: data.measuredBaseline,
    estimated: true,
    disclaimer: EPIDEMIOLOGY_DISCLAIMER,
  };
}

export function serializeEpidemiologyState(state) {
  const st = state && state.data ? state : initEpidemiologyState();
  return {
    schema: EPIDEMIOLOGY_SCHEMA,
    week: cleanZero(st.week),
    seasonPhaseWeek: cleanZero(st.seasonPhaseWeek),
    civicPrecautionIndex: r4(st.civicPrecautionIndex),
    influenzaAlertActive: Boolean(st.influenzaAlertActive),
    heatIllnessAlertActive: Boolean(st.heatIllnessAlertActive),
    coldIllnessAlertActive: Boolean(st.coldIllnessAlertActive),
    contactsByLayer: [
      r4(st.contactsByLayer.household),
      r4(st.contactsByLayer.work),
      r4(st.contactsByLayer.school),
      r4(st.contactsByLayer.community),
      r4(st.contactsByLayer.transit),
    ],
    gu: st.gu.map(g => [
      r6(g.S),
      r6(g.E),
      r6(g.I),
      r6(g.R),
      r6(g.V),
      r4(g.rEff),
      r4(g.erUtil),
      r4(g.workAbs),
      r4(g.schoolAbs),
      r4(g.peakIli),
      cleanZero(g.peakWeek),
      r4(g.heatIdx),
      r4(g.coldIdx),
    ]),
    sido: st.sido.map(s => [
      r6(s.S),
      r6(s.E),
      r6(s.I),
      r6(s.R),
      r6(s.V),
      r4(s.rEff),
      r4(s.erUtil),
      r4(s.workAbs),
      r4(s.schoolAbs),
      r4(s.heatIdx),
      r4(s.coldIdx),
    ]),
  };
}

export function restoreEpidemiologyState(raw, fallbackData) {
  const data = fallbackData && Array.isArray(fallbackData.gus) && fallbackData.gus.length === 25
    ? fallbackData
    : loadEpidemiologyData();
  const fresh = initEpidemiologyState(data);

  if (!raw || typeof raw !== 'object') return fresh;

  // Single-read TOCTOU-safe capture of every top-level field
  const rawSchema = raw.schema;
  if (rawSchema !== EPIDEMIOLOGY_SCHEMA) return fresh;

  const rawWeek = raw.week;
  if (!Number.isSafeInteger(rawWeek) || rawWeek < 0 || rawWeek > 1_000_000) return fresh;

  const rawSeasonPhaseWeek = raw.seasonPhaseWeek;
  if (!Number.isSafeInteger(rawSeasonPhaseWeek) || rawSeasonPhaseWeek < 0 || rawSeasonPhaseWeek >= 52) return fresh;

  const isFiniteNum = v => typeof v === 'number' && Number.isFinite(v);

  const rawCivicPrecaution = raw.civicPrecautionIndex;
  if (!isFiniteNum(rawCivicPrecaution)) return fresh;

  const rawContacts = raw.contactsByLayer;
  if (!Array.isArray(rawContacts) || rawContacts.length < 5) return fresh;
  const cVals = new Array(5);
  for (let k = 0; k < 5; k++) {
    if (!Object.hasOwn(rawContacts, k)) return fresh;
    const cell = rawContacts[k];
    if (!isFiniteNum(cell) || cell < 0 || cell > 20) return fresh;
    cVals[k] = cleanZero(cell);
  }

  const rawGu = raw.gu;
  if (!Array.isArray(rawGu) || rawGu.length !== 25) return fresh;
  const guOut = new Array(25);
  for (let i = 0; i < 25; i++) {
    if (!Object.hasOwn(rawGu, i)) return fresh;
    const row = rawGu[i];
    if (!Array.isArray(row) || row.length < 13) return fresh;
    const nums = new Array(13);
    for (let c = 0; c < 13; c++) {
      if (!Object.hasOwn(row, c)) return fresh;
      const cell = row[c];
      if (!isFiniteNum(cell)) return fresh;
      nums[c] = cleanZero(cell);
    }
    if (nums[0] < 0 || nums[1] < 0 || nums[2] < 0 || nums[3] < 0 || nums[4] < 0) return fresh;
    const compSum = nums[0] + nums[1] + nums[2] + nums[3] + nums[4];
    if (compSum < 0.5 || compSum > 1.5) return fresh;
    if (!Number.isSafeInteger(nums[10]) || nums[10] < 0 || nums[10] > 1_000_000) return fresh;
    const simp = quantizeSimplex6(nums[0], nums[1], nums[2], nums[3], nums[4]);
    guOut[i] = {
      S: simp.S,
      E: simp.E,
      I: simp.I,
      R: simp.R,
      V: simp.V,
      rEff: clamp(nums[5], 0.1, 5.0),
      erUtil: clamp(nums[6], 10.0, 150.0),
      workAbs: clamp(nums[7], 0.0, 35.0),
      schoolAbs: clamp(nums[8], 0.0, 40.0),
      peakIli: clamp(nums[9], 0.0, 250.0),
      peakWeek: cleanZero(Math.min(rawWeek, nums[10])),
      heatIdx: clamp(nums[11], 0.0, 100.0),
      coldIdx: clamp(nums[12], 0.0, 100.0),
    };
  }

  const rawSido = raw.sido;
  if (!Array.isArray(rawSido) || rawSido.length !== 17) return fresh;
  const sidoOut = new Array(17);
  for (let i = 0; i < 17; i++) {
    if (!Object.hasOwn(rawSido, i)) return fresh;
    const row = rawSido[i];
    if (!Array.isArray(row) || row.length < 11) return fresh;
    const nums = new Array(11);
    for (let c = 0; c < 11; c++) {
      if (!Object.hasOwn(row, c)) return fresh;
      const cell = row[c];
      if (!isFiniteNum(cell)) return fresh;
      nums[c] = cleanZero(cell);
    }
    if (nums[0] < 0 || nums[1] < 0 || nums[2] < 0 || nums[3] < 0 || nums[4] < 0) return fresh;
    const compSum = nums[0] + nums[1] + nums[2] + nums[3] + nums[4];
    if (compSum < 0.5 || compSum > 1.5) return fresh;
    const simp = quantizeSimplex6(nums[0], nums[1], nums[2], nums[3], nums[4]);
    sidoOut[i] = {
      S: simp.S,
      E: simp.E,
      I: simp.I,
      R: simp.R,
      V: simp.V,
      rEff: clamp(nums[5], 0.1, 5.0),
      erUtil: clamp(nums[6], 10.0, 150.0),
      workAbs: clamp(nums[7], 0.0, 35.0),
      schoolAbs: clamp(nums[8], 0.0, 40.0),
      heatIdx: clamp(nums[9], 0.0, 100.0),
      coldIdx: clamp(nums[10], 0.0, 100.0),
    };
  }

  const influenzaAlertActive = Boolean(raw.influenzaAlertActive);
  const heatIllnessAlertActive = Boolean(raw.heatIllnessAlertActive);
  const coldIllnessAlertActive = Boolean(raw.coldIllnessAlertActive);

  return {
    schema: EPIDEMIOLOGY_SCHEMA,
    week: cleanZero(rawWeek),
    seasonPhaseWeek: cleanZero(rawSeasonPhaseWeek),
    data,
    civicPrecautionIndex: clamp(cleanZero(rawCivicPrecaution), -0.5, 1.0),
    influenzaAlertActive,
    heatIllnessAlertActive,
    coldIllnessAlertActive,
    contactsByLayer: {
      household: cVals[0],
      work: cVals[1],
      school: cVals[2],
      community: cVals[3],
      transit: cVals[4],
    },
    gu: guOut,
    sido: sidoOut,
  };
}
