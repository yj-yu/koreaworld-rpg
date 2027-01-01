// Live Regional Demography & 228-Sigungu KEIS Extinction-Risk Loop for MacroEngine.
// Reuses measured Korean public statistics from:
//   - research/seoulsim/data/korea-targets.json (Statistics Korea 2024 births/deaths, MOIS 2024-12 age structure)
//   - research/seoulsim/data/demography-targets.json (Statistics Korea 2024 Seoul TFR 0.58, CDR 5.7)
//   - public/data/social/korea-social.json (MOIS 2026-11 228-sigungu age/extinction-risk baseline)
//
// Zero external npm dependencies (pure Node 22 ESM).
// Measured public baselines (measured: true) and live simulated trajectories (estimated: true)
// are strictly separated in all outputs.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEOUL_GU_NAMES } from './social-problems-live.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const EXTINCTION_THRESHOLDS = Object.freeze({
  highRisk: 0.2,
  atRisk: 0.5,
  watch: 1.0,
  normal: 1.5,
});

export const DEMOGRAPHY_DISCLAIMER =
  'Live demographic and 228-sigungu extinction-risk trajectories are policy-coupled model estimates anchored to static measured Korean public statistics, not real-time censuses or official forecasts.';

const CAPITAL_SIDOS = new Set(['서울', '인천', '경기']);

const DEFAULT_PROVINCES = Object.freeze([
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
]);

const DEFAULT_PROVINCES_EN = Object.freeze({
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

const SEOUL_GU_SET = new Set(SEOUL_GU_NAMES);
const SIDO_EN_TO_SHORT = Object.freeze(
  Object.fromEntries(Object.entries(DEFAULT_PROVINCES_EN).map(([ko, en]) => [en.toLowerCase(), ko])),
);

function normalizeShockRegion(region) {
  const raw = typeof region === 'string' ? region.trim() : '';
  return (raw || 'all').toLowerCase();
}

function isValidSeoulGuRegion(normRegion) {
  if (!normRegion) return false;
  const gu = normRegion.startsWith('서울/') ? normRegion.slice(3).trim() : normRegion;
  return Boolean(gu) && SEOUL_GU_SET.has(gu);
}

function heatwaveMatchesSido(region, sidoShort) {
  const r = normalizeShockRegion(region);
  if (r === 'all' || r === '전국') return true;
  const s = typeof sidoShort === 'string' ? sidoShort.trim().toLowerCase() : '';
  if (!s) return false;
  if (s === '서울') {
    return r === '서울' || r === 'seoul' || isValidSeoulGuRegion(r);
  }
  const enShort = SIDO_EN_TO_SHORT[r];
  if (enShort && enShort === s) return true;
  return r === s;
}

// Fallback 2024 measured Statistics Korea 17-sido TFRs (used only if korea-targets.json is absent).
const FALLBACK_SIDO_TFR = Object.freeze([
  0.58, 0.68, 0.75, 0.76, 0.70, 0.79, 0.86, 1.03,
  0.79, 0.89, 0.88, 0.88, 0.81, 1.03, 0.90, 0.82, 0.83,
]);

const FALLBACK_SIDO_CDR_100K = Object.freeze([
  569.5, 811.8, 718.5, 622.6, 636.3, 639.0, 567.7, 391.4,
  557.7, 922.6, 845.2, 839.2, 976.7, 1085.4, 1018.8, 838.6, 728.0,
]);

const FALLBACK_SIDO_POP = Object.freeze([
  9331828, 3266598, 2363629, 3021010, 1408422, 1439157, 1098049, 390685,
  13694685, 1517766, 1591177, 2136574, 1738690, 1788819, 2531384, 3228380, 670368,
]);

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function finiteOr(v, fallback) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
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

/**
 * KEIS local extinction risk classification (지방소멸위험지수 = women 20-39 / age 65+).
 *   4: highRisk (< 0.2)
 *   3: atRisk   (< 0.5)
 *   2: watch    (< 1.0)
 *   1: normal   (< 1.5)
 *   0: low      (>= 1.5)
 */
export function classifyExtinctionRisk(idx) {
  const v = finiteOr(idx, 0);
  if (v < EXTINCTION_THRESHOLDS.highRisk) return 4;
  if (v < EXTINCTION_THRESHOLDS.atRisk) return 3;
  if (v < EXTINCTION_THRESHOLDS.watch) return 2;
  if (v < EXTINCTION_THRESHOLDS.normal) return 1;
  return 0;
}

function canonicalSido(sidoRaw, unitName = '') {
  const s = typeof sidoRaw === 'string' ? sidoRaw.trim() : '';
  if (s === '전남광주') {
    return typeof unitName === 'string' && unitName.endsWith('구') ? '광주' : '전남';
  }
  return s || '경기';
}

function readJsonOptional(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Fall back gracefully when optional data files are absent or unreadable.
  }
  return null;
}

function recoverExactWomen20_39(riskIndex, age65p, origClass) {
  const a65 = Math.max(1, Math.round(finiteOr(age65p, 1)));
  let w = Math.max(0, Math.round(Math.max(0, finiteOr(riskIndex, 0.5)) * a65));
  if (Number.isInteger(origClass) && origClass >= 0 && origClass <= 4) {
    const cls = classifyExtinctionRisk(w / a65);
    if (cls !== origClass) {
      if (origClass === 4) {
        w = Math.max(0, Math.min(w, Math.ceil(EXTINCTION_THRESHOLDS.highRisk * a65) - 1));
      } else if (origClass === 3) {
        const lo = Math.ceil(EXTINCTION_THRESHOLDS.highRisk * a65);
        const hi = Math.ceil(EXTINCTION_THRESHOLDS.atRisk * a65) - 1;
        w = clamp(w, lo, Math.max(lo, hi));
      } else if (origClass === 2) {
        const lo = Math.ceil(EXTINCTION_THRESHOLDS.atRisk * a65);
        const hi = Math.ceil(EXTINCTION_THRESHOLDS.watch * a65) - 1;
        w = clamp(w, lo, Math.max(lo, hi));
      } else if (origClass === 1) {
        const lo = Math.ceil(EXTINCTION_THRESHOLDS.watch * a65);
        const hi = Math.ceil(EXTINCTION_THRESHOLDS.normal * a65) - 1;
        w = clamp(w, lo, Math.max(lo, hi));
      } else if (origClass === 0) {
        w = Math.max(w, Math.ceil(EXTINCTION_THRESHOLDS.normal * a65));
      }
    }
  }
  return w;
}

let cachedDemographyData = null;

export function loadDemographyData(root = REPO_ROOT) {
  const resolvedRoot = path.resolve(String(root || REPO_ROOT));
  if (resolvedRoot === REPO_ROOT && cachedDemographyData) return cachedDemographyData;

  const demoTargets = readJsonOptional(path.join(resolvedRoot, 'research/seoulsim/data/demography-targets.json'));
  const koreaTargets = readJsonOptional(path.join(resolvedRoot, 'research/seoulsim/data/korea-targets.json'));
  const koreaSocial = readJsonOptional(path.join(resolvedRoot, 'public/data/social/korea-social.json'));

  const provinces = Array.isArray(koreaTargets?.provinces) && koreaTargets.provinces.length === 17
    ? koreaTargets.provinces.slice()
    : DEFAULT_PROVINCES.slice();
  const provincesEnArr = Array.isArray(koreaTargets?.provincesEn) && koreaTargets.provincesEn.length === 17
    ? koreaTargets.provincesEn.slice()
    : provinces.map(p => DEFAULT_PROVINCES_EN[p] || p);

  const sidoTfr = Array.isArray(koreaTargets?.births2024?.tfr) && koreaTargets.births2024.tfr.length === 17
    ? koreaTargets.births2024.tfr.map((v, i) => finiteOr(v, FALLBACK_SIDO_TFR[i]))
    : FALLBACK_SIDO_TFR.slice();

  const sidoCdr = Array.isArray(koreaTargets?.deaths2024?.crudePer100k) && koreaTargets.deaths2024.crudePer100k.length === 17
    ? koreaTargets.deaths2024.crudePer100k.map((v, i) => finiteOr(v, FALLBACK_SIDO_CDR_100K[i]))
    : FALLBACK_SIDO_CDR_100K.slice();

  const seoulTfrRef = finiteOr(demoTargets?.fertility?.seoulTfr, sidoTfr[0] ?? 0.58);
  const nationalTfrRef = finiteOr(koreaTargets?.births2024?.nationalTfr, 0.75);
  const age65Share2024Ref = finiteOr(koreaTargets?.ageStructure?.national65, 20.03);
  const seoulCdrRef = finiteOr(demoTargets?.mortality?.seoulCdr, 5.7);

  // Extract 17-sido population from registration2024 when available.
  const sidoPop2024 = FALLBACK_SIDO_POP.slice();
  const reg2024 = koreaTargets?.ageStructure?.registration2024;
  if (reg2024 && typeof reg2024 === 'object') {
    for (let i = 0; i < provinces.length; i++) {
      const rec = reg2024[provinces[i]];
      if (rec && Array.isArray(rec.male) && Array.isArray(rec.female)) {
        const tot = rec.male.reduce((a, b) => a + finiteOr(b, 0), 0) + rec.female.reduce((a, b) => a + finiteOr(b, 0), 0);
        if (tot > 0) sidoPop2024[i] = Math.round(tot);
      }
    }
  }

  // Extract 228 sigungu records from public/data/social/korea-social.json (or synthetic 17-sido fallback if missing).
  const units = [];
  let hasMeasuredSigungu = false;
  if (Array.isArray(koreaSocial?.units) && koreaSocial.units.length > 0) {
    for (let i = 0; i < koreaSocial.units.length; i++) {
      const row = koreaSocial.units[i];
      if (!Array.isArray(row) || row.length < 9) continue;
      const name = String(row[0] || `unit-${i}`);
      const sidoRaw = String(row[1] || '경기');
      const sido = canonicalSido(sidoRaw, name);
      const pop = Math.max(100, Math.round(finiteOr(row[4], 50000)));
      const age65p = Math.max(1, Math.round(finiteOr(row[6], pop * 0.22)));
      const riskIdxRaw = finiteOr(row[7], 0.5);
      const origClass = Number.isInteger(row[8]) ? row[8] : classifyExtinctionRisk(riskIdxRaw);
      const women20_39 = recoverExactWomen20_39(riskIdxRaw, age65p, origClass);
      const hospitals = Math.max(0, Math.round(finiteOr(row[10], 1)));
      const hospitalMin = finiteOr(row[11], 10);
      units.push(Object.freeze({
        index: i,
        name,
        sido,
        sidoRaw,
        isCapital: CAPITAL_SIDOS.has(sido),
        isRural: name.endsWith('군') || pop < 100000,
        pop,
        age65p,
        women20_39,
        riskIndex: r4(women20_39 / Math.max(1, age65p)),
        riskClass: classifyExtinctionRisk(women20_39 / Math.max(1, age65p)),
        hospitals,
        hospitalMin,
      }));
    }
    if (units.length > 0) hasMeasuredSigungu = true;
  }
  if (!hasMeasuredSigungu) {
    // Graceful built-in fallback (17 provincial summary units) if korea-social.json is absent or corrupt.
    for (let i = 0; i < provinces.length; i++) {
      const sido = provinces[i];
      const pop = sidoPop2024[i];
      const age65p = Math.round(pop * (CAPITAL_SIDOS.has(sido) ? 0.19 : 0.25));
      const riskIdx = CAPITAL_SIDOS.has(sido) ? 0.72 : 0.36;
      const women20_39 = Math.round(riskIdx * age65p);
      units.push(Object.freeze({
        index: i,
        name: sido,
        sido,
        sidoRaw: sido,
        isCapital: CAPITAL_SIDOS.has(sido),
        isRural: !CAPITAL_SIDOS.has(sido),
        pop,
        age65p,
        women20_39,
        riskIndex: r4(women20_39 / Math.max(1, age65p)),
        riskClass: classifyExtinctionRisk(women20_39 / Math.max(1, age65p)),
        hospitals: 10,
        hospitalMin: 8,
      }));
    }
  }

  const baseSigunguPop = units.reduce((a, u) => a + u.pop, 0);
  const baseSigunguO65 = units.reduce((a, u) => a + u.age65p, 0);
  const baseSigunguRisk = units.filter(u => u.riskClass >= 3).length;
  const baseSigunguHigh = units.filter(u => u.riskClass === 4).length;

  const data = Object.freeze({
    provinces: Object.freeze(provinces),
    provincesEn: Object.freeze(provincesEnArr),
    sidoTfr: Object.freeze(sidoTfr),
    sidoCdr: Object.freeze(sidoCdr),
    sidoPop2024: Object.freeze(sidoPop2024),
    units: Object.freeze(units),
    measuredBaseline: Object.freeze({
      nationalTfr2024: Object.freeze({
        value: nationalTfrRef,
        period: '2024-final',
        agency: 'Statistics Korea',
        source: 'research/seoulsim/data/korea-targets.json',
        measured: true,
      }),
      seoulTfr2024: Object.freeze({
        value: seoulTfrRef,
        period: '2024-final',
        agency: 'Statistics Korea',
        source: 'research/seoulsim/data/demography-targets.json',
        measured: true,
      }),
      seoulCdr2024: Object.freeze({
        value: seoulCdrRef,
        period: '2024-provisional',
        agency: 'Statistics Korea',
        source: 'research/seoulsim/data/demography-targets.json',
        measured: true,
      }),
      age65SharePct2024: Object.freeze({
        value: age65Share2024Ref,
        period: '2024-12',
        agency: 'Ministry of the Interior and Safety',
        source: 'research/seoulsim/data/korea-targets.json',
        measured: true,
      }),
      sigunguExtinctionNov2026: Object.freeze({
        units: units.length,
        pop: finiteOr(koreaSocial?.base?.pop, baseSigunguPop),
        age65p: finiteOr(koreaSocial?.base?.o65, baseSigunguO65),
        age65SharePct: r2((finiteOr(koreaSocial?.base?.o65, baseSigunguO65) / Math.max(1, finiteOr(koreaSocial?.base?.pop, baseSigunguPop))) * 100),
        riskUnits: finiteOr(koreaSocial?.base?.risk, baseSigunguRisk),
        highRiskUnits: finiteOr(koreaSocial?.base?.high, baseSigunguHigh),
        period: '2026-11',
        agency: 'Ministry of the Interior and Safety and KEIS',
        source: 'public/data/social/korea-social.json',
        measured: hasMeasuredSigungu,
      }),
    }),
  });

  if (resolvedRoot === REPO_ROOT) cachedDemographyData = data;
  return data;
}

export function initDemographyState(dataInput) {
  const data = dataInput && typeof dataInput === 'object' && Array.isArray(dataInput.units)
    ? dataInput
    : loadDemographyData();

  const sido = data.provinces.map((short, i) => ({
    short,
    nameEn: data.provincesEn[i] || DEFAULT_PROVINCES_EN[short] || short,
    tfr: data.sidoTfr[i] ?? 0.75,
    baseTfr: data.sidoTfr[i] ?? 0.75,
    crudeDeathPer100k: data.sidoCdr[i] ?? 702.6,
    basePop2024: data.sidoPop2024[i] ?? 1000000,
  }));

  const units = data.units.map(u => ({
    name: u.name,
    sido: u.sido,
    isCapital: Boolean(u.isCapital),
    isRural: Boolean(u.isRural),
    pop: u.pop,
    age65p: u.age65p,
    women20_39: u.women20_39,
    basePop: u.pop,
    baseAge65p: u.age65p,
    baseWomen20_39: u.women20_39,
    hospitals: u.hospitals,
    hospitalMin: u.hospitalMin,
    riskIndex: u.women20_39 / Math.max(1, u.age65p),
    riskClass: classifyExtinctionRisk(u.women20_39 / Math.max(1, u.age65p)),
  }));

  const baseTotalPop = units.reduce((a, u) => a + u.pop, 0);
  const baseTotalO65 = units.reduce((a, u) => a + u.age65p, 0);
  const baseSigunguAge65Pct = baseTotalPop > 0 ? (baseTotalO65 / baseTotalPop) * 100 : 22.37;

  return {
    week: 0,
    youthRetentionIndex: 1.0,
    cohortAge65SharePct: data.measuredBaseline.age65SharePct2024.value,
    baseCohortAge65SharePct: data.measuredBaseline.age65SharePct2024.value,
    baseSigunguAge65Pct,
    sido,
    units,
    measuredBaseline: data.measuredBaseline,
  };
}

function jobsChangeForSido(sidoJobsChangePct, sidoIndex, sidoShort) {
  if (Array.isArray(sidoJobsChangePct)) {
    return clamp(finiteOr(sidoJobsChangePct[sidoIndex], 0), -20, 20);
  }
  if (sidoJobsChangePct && typeof sidoJobsChangePct === 'object' && Object.hasOwn(sidoJobsChangePct, sidoShort)) {
    return clamp(finiteOr(sidoJobsChangePct[sidoShort], 0), -20, 20);
  }
  return 0;
}

export function stepDemographyWeek(state, ctx = {}) {
  if (!state || !Array.isArray(state.units) || !Array.isArray(state.sido)) {
    throw new Error('valid demography state required');
  }
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const natPol = c.nationPolicy && typeof c.nationPolicy === 'object' ? c.nationPolicy : {};
  const natShare = natPol.share && typeof natPol.share === 'object' ? natPol.share : {};
  const seoulPol = c.seoulPolicy && typeof c.seoulPolicy === 'object' ? c.seoulPolicy : {};
  const macro = c.macro && typeof c.macro === 'object' ? c.macro : {};
  const shocks = Array.isArray(c.activeShocks) ? c.activeShocks : [];

  const balance = clamp(finiteOr(natPol.balance, 0.30), 0, 1);
  const local = clamp(finiteOr(natPol.local, 0), -0.15, 0.15);
  const welfare = clamp(finiteOr(natShare.welfare, 0.34), 0, 1);
  const soc = clamp(finiteOr(natShare.soc, 0.04), 0, 1);
  const health = clamp(finiteOr(natShare.health, 0.04), 0, 1);
  const industry = clamp(finiteOr(natShare.industry, 0.12), 0, 1);

  const housingSupply = seoulPol.housing ? 1 : 0;
  const wfh = clamp(finiteOr(seoulPol.wfh, 0.10), 0, 0.9);

  const cpiYoY = clamp(finiteOr(macro.cpiYoY, 2.7), -5, 25);
  const unemployment = clamp(finiteOr(macro.unemployment, 3.5), 0.2, 25);
  const rentIdx = clamp(finiteOr(macro.rentIdx, 1.0), 0.5, 3.0);
  const seoulRentIdx = clamp(finiteOr(macro.seoulRentIdx, rentIdx), 0.5, 3.0);

  let macroShockStress = 0;
  let globalHeatStress = 0;
  let stimulusLift = 0;
  const heatwaveShocks = [];
  for (const s of shocks) {
    if (!s || typeof s !== 'object') continue;
    const sev = clamp(finiteOr(s.severity, 0.5), 0.05, 1.0);
    if (s.kind === 'inflation_shock') macroShockStress += 0.04 * sev;
    else if (s.kind === 'heatwave') {
      heatwaveShocks.push({ region: s.region, sev });
      const r = normalizeShockRegion(s.region);
      if (r === 'all' || r === '전국') globalHeatStress += 0.02 * sev;
    } else if (s.kind === 'fiscal_stimulus') stimulusLift += 0.03 * sev;
  }

  const balanceDelta = balance - 0.30;
  const localDelta = local;
  const socDelta = soc - 0.04;
  const healthDelta = health - 0.04;
  const welfareDelta = welfare - 0.34;
  const industryDelta = industry - 0.12;
  const wfhDelta = wfh - 0.10;

  // Regional balance support composite (0 at default policy, positive under stronger balanced regional policy).
  const baseRegionalSupport =
    0.70 * balanceDelta + 1.85 * localDelta + 2.4 * (socDelta + healthDelta) + 0.85 * industryDelta + stimulusLift;
  const regionalSupport = clamp(baseRegionalSupport - (macroShockStress + globalHeatStress), -0.6, 1.1);

  // Youth retention index (1.0 baseline, >1.0 when non-capital regions retain/attract young adults).
  const targetRetention = clamp(
    1.0 + 0.42 * regionalSupport + 0.08 * welfareDelta - 0.015 * Math.max(0, unemployment - 3.5),
    0.70,
    1.50,
  );
  state.youthRetentionIndex = clamp(
    state.youthRetentionIndex + 0.09 * (targetRetention - state.youthRetentionIndex),
    0.70,
    1.50,
  );

  // Macro affordability pressure on fertility
  const cpiStress = clamp((cpiYoY - 2.5) * 0.008, -0.02, 0.06);
  const unempStress = clamp((unemployment - 3.5) * 0.014, -0.02, 0.08);
  const rentStress = clamp((rentIdx - 1.0) * 0.12, -0.04, 0.10);
  const seoulRentStress = clamp((seoulRentIdx - 1.0) * 0.16, -0.04, 0.12);

  // 1. Update 17-sido live TFR
  const sidoIndexByShort = new Map();
  const sidoJobsMap = new Map();
  for (let i = 0; i < state.sido.length; i++) {
    const s = state.sido[i];
    sidoIndexByShort.set(s.short, i);
    const jobsChg = jobsChangeForSido(macro.sidoJobsChangePct, i, s.short);
    sidoJobsMap.set(s.short, jobsChg);
    const isCap = CAPITAL_SIDOS.has(s.short);

    let sidoHeatStress = 0;
    for (const hs of heatwaveShocks) {
      if (heatwaveMatchesSido(hs.region, s.short)) {
        sidoHeatStress += 0.02 * hs.sev;
      }
    }
    const sidoShockStress = macroShockStress + sidoHeatStress;
    const sidoRegionalSupport = clamp(baseRegionalSupport - sidoShockStress, -0.6, 1.1);

    let policyLift = 0;
    if (isCap) {
      policyLift =
        0.045 * housingSupply +
        0.09 * wfhDelta +
        0.12 * welfareDelta +
        0.006 * jobsChg +
        stimulusLift -
        (s.short === '서울' ? seoulRentStress : rentStress);
    } else {
      policyLift =
        0.18 * sidoRegionalSupport +
        0.14 * welfareDelta +
        0.007 * jobsChg +
        stimulusLift -
        rentStress * 0.7;
    }

    const targetTfr = clamp(
      s.baseTfr * (1 + policyLift - cpiStress - unempStress - sidoShockStress * 0.5),
      0.35,
      2.10,
    );
    s.tfr = clamp(s.tfr + 0.055 * (targetTfr - s.tfr), 0.35, 2.10);
  }

  // 2. Update 228-sigungu live population, women 20-39 retention/migration, age 65+ cohort aging, and KEIS risk index
  let totalPop = 0;
  let totalO65 = 0;

  for (let i = 0; i < state.units.length; i++) {
    const u = state.units[i];
    const sidoJobs = sidoJobsMap.get(u.sido) ?? 0;

    // Weekly cohort aging of 65+ population (approx +2.3% to +2.7%/yr baseline, slightly moderated by regional balance & health)
    const baseAgingRate = u.isCapital ? 0.00042 : (u.isRural ? 0.00050 : 0.00046);
    const agingRate = clamp(baseAgingRate + 0.00004 * Math.max(0, healthDelta), 0.0002, 0.0010);

    // Weekly women 20-39 rate: baseline rural outflow vs policy-driven youth retention/return
    let wRate = 0;
    if (u.isCapital) {
      wRate =
        -0.00018 -
        0.00045 * regionalSupport +
        0.00022 * housingSupply +
        0.00032 * wfhDelta +
        0.00008 * sidoJobs;
    } else {
      const baseOutflow = u.isRural ? -0.00080 : -0.00052;
      const hospitalAccessBonus = (u.hospitals === 0 || u.hospitalMin > 20) ? 0.0032 * Math.max(0, healthDelta) : 0;
      const regionalFlowGain =
        0.0028 * regionalSupport +
        0.00045 * welfareDelta +
        0.00014 * sidoJobs +
        hospitalAccessBonus;
      wRate = baseOutflow + regionalFlowGain - 0.00015 * Math.max(0, unemployment - 3.5);
    }
    wRate = clamp(wRate, -0.0045, 0.0045);

    const nextAge65p = Math.max(1, u.age65p * (1 + agingRate));
    const nextWomen = Math.max(1, u.women20_39 * (1 + wRate));

    // Total population evolves with natural balance (TFR vs CDR) + youth migration flow
    const sIdx = sidoIndexByShort.get(u.sido);
    const sObj = sIdx !== undefined ? state.sido[sIdx] : null;
    const tfr = sObj ? sObj.tfr : 0.75;
    const cdrPer1k = sObj ? sObj.crudeDeathPer100k / 100 : 7.0;
    const cbrPer1k = tfr * 6.2; // approx crude birth rate scaling for Korea
    const natRateWeek = ((cbrPer1k - cdrPer1k) / 1000) / 52;
    const youthDelta = nextWomen - u.women20_39;
    const nextPop = Math.max(nextAge65p + nextWomen + 10, u.pop * (1 + natRateWeek) + 1.8 * youthDelta);

    u.age65p = nextAge65p;
    u.women20_39 = nextWomen;
    u.pop = nextPop;
    u.riskIndex = nextWomen / Math.max(1, nextAge65p);
    u.riskClass = classifyExtinctionRisk(u.riskIndex);

    totalPop += nextPop;
    totalO65 += nextAge65p;
  }

  // Update MOIS-2024 anchored cohort 65+ share proportionally to the live 228-sigungu aging shift
  const liveSigunguAge65Pct = totalPop > 0 ? (totalO65 / totalPop) * 100 : state.baseSigunguAge65Pct;
  const ageRatio = state.baseSigunguAge65Pct > 0 ? (liveSigunguAge65Pct / state.baseSigunguAge65Pct) : 1;
  state.cohortAge65SharePct = clamp(state.baseCohortAge65SharePct * ageRatio, 10.0, 50.0);

  state.week += 1;
  return state;
}

export function summarizeDemography(state) {
  if (!state || !Array.isArray(state.units) || !Array.isArray(state.sido)) {
    throw new Error('valid demography state required');
  }

  let totalPop = 0;
  let totalO65 = 0;
  let totalWomen = 0;
  let riskUnits = 0;
  let highRiskUnits = 0;
  let watchUnits = 0;
  let normalUnits = 0;
  let riskIdxSum = 0;
  let nonCapIdxSum = 0;
  let nonCapCount = 0;
  let capIdxSum = 0;
  let capCount = 0;
  const byClass = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  const sidoAgg = new Map();

  for (const s of state.sido) {
    sidoAgg.set(s.short, {
      short: s.short,
      nameEn: s.nameEn,
      tfr: r3(s.tfr),
      pop: 0,
      age65p: 0,
      women20_39: 0,
      units: 0,
      riskUnits: 0,
      highRiskUnits: 0,
      riskIdxSum: 0,
    });
  }

  for (const u of state.units) {
    const idx = u.women20_39 / Math.max(1, u.age65p);
    const cls = classifyExtinctionRisk(idx);
    totalPop += u.pop;
    totalO65 += u.age65p;
    totalWomen += u.women20_39;
    riskIdxSum += idx;
    byClass[cls] = (byClass[cls] || 0) + 1;
    if (cls >= 3) riskUnits += 1;
    if (cls === 4) highRiskUnits += 1;
    if (cls === 2) watchUnits += 1;
    if (cls <= 1) normalUnits += 1;

    if (u.isCapital) {
      capIdxSum += idx;
      capCount += 1;
    } else {
      nonCapIdxSum += idx;
      nonCapCount += 1;
    }

    const sa = sidoAgg.get(u.sido);
    if (sa) {
      sa.pop += u.pop;
      sa.age65p += u.age65p;
      sa.women20_39 += u.women20_39;
      sa.units += 1;
      sa.riskIdxSum += idx;
      if (cls >= 3) sa.riskUnits += 1;
      if (cls === 4) sa.highRiskUnits += 1;
    }
  }

  let tfrWeightedSum = 0;
  let baseTfrWeightedSum = 0;
  let tfrWeightTotal = 0;
  let seoulTfr = state.measuredBaseline.seoulTfr2024.value;
  const bySido = [];

  for (const s of state.sido) {
    const sa = sidoAgg.get(s.short);
    const wWeight = sa && sa.women20_39 > 0 ? sa.women20_39 : (sa && sa.pop > 0 ? sa.pop : s.basePop2024);
    tfrWeightedSum += s.tfr * wWeight;
    baseTfrWeightedSum += s.baseTfr * wWeight;
    tfrWeightTotal += wWeight;
    if (s.short === '서울') seoulTfr = s.tfr;
    bySido.push({
      short: s.short,
      nameEn: s.nameEn,
      tfr: r3(s.tfr),
      pop: Math.round(sa ? sa.pop : s.basePop2024),
      age65SharePct: sa && sa.pop > 0 ? r2((sa.age65p / sa.pop) * 100) : 0,
      units: sa ? sa.units : 0,
      riskUnits: sa ? sa.riskUnits : 0,
      highRiskUnits: sa ? sa.highRiskUnits : 0,
      meanRiskIndex: sa && sa.units > 0 ? r4(sa.riskIdxSum / sa.units) : 0,
    });
  }

  const rawNatTfr = tfrWeightTotal > 0 ? (tfrWeightedSum / tfrWeightTotal) : state.measuredBaseline.nationalTfr2024.value;
  const rawBaseNatTfr = tfrWeightTotal > 0 ? (baseTfrWeightedSum / tfrWeightTotal) : state.measuredBaseline.nationalTfr2024.value;
  const tfrAnchorScale = rawBaseNatTfr > 0 ? (state.measuredBaseline.nationalTfr2024.value / rawBaseNatTfr) : 1;
  const nationalTfr = r3(clamp(rawNatTfr * tfrAnchorScale, 0.35, 2.10));
  const sigunguAge65SharePct = totalPop > 0 ? r2((totalO65 / totalPop) * 100) : state.measuredBaseline.sigunguExtinctionNov2026.age65SharePct;
  const cohortAge65SharePct = r2(state.cohortAge65SharePct);

  const mostAtRisk = state.units
    .slice()
    .sort((a, b) => (a.riskIndex - b.riskIndex) || a.name.localeCompare(b.name))
    .slice(0, 10)
    .map(u => ({
      name: u.name,
      sido: u.sido,
      pop: Math.round(u.pop),
      age65p: Math.round(u.age65p),
      women20_39: Math.round(u.women20_39),
      riskIndex: r4(u.riskIndex),
      riskClass: u.riskClass,
    }));

  const nUnits = state.units.length;
  return {
    week: state.week,
    tfr: nationalTfr,
    nationalTfr,
    seoulTfr: r3(seoulTfr),
    age65SharePct: cohortAge65SharePct,
    age65ShareRefPeriod: '2024-12-anchored',
    sigunguAge65SharePct,
    sigunguAge65RefPeriod: '2026-11-anchored',
    totalPop: Math.round(totalPop),
    totalAge65p: Math.round(totalO65),
    totalWomen20_39: Math.round(totalWomen),
    youthRetentionIndex: r4(state.youthRetentionIndex),
    extinctionRisk: {
      units: nUnits,
      riskUnits,
      highRiskUnits,
      watchUnits,
      normalUnits,
      meanRiskIndex: nUnits > 0 ? r4(riskIdxSum / nUnits) : 0,
      nonCapitalMeanRiskIndex: nonCapCount > 0 ? r4(nonCapIdxSum / nonCapCount) : 0,
      capitalMeanRiskIndex: capCount > 0 ? r4(capIdxSum / capCount) : 0,
      byClass,
      mostAtRisk,
    },
    bySido,
    measuredBaseline: state.measuredBaseline,
    estimated: true,
    disclaimer: DEMOGRAPHY_DISCLAIMER,
  };
}

export function serializeDemographyState(state) {
  if (!state || !Array.isArray(state.units) || !Array.isArray(state.sido)) return null;
  return {
    schema: 'koop-demography-live-v1',
    week: Math.max(0, Math.floor(finiteOr(state.week, 0))),
    youthRetentionIndex: clamp(finiteOr(state.youthRetentionIndex, 1.0), 0.7, 1.5),
    cohortAge65SharePct: clamp(finiteOr(state.cohortAge65SharePct, 20.03), 10, 50),
    sidoTfr: state.sido.map(s => clamp(finiteOr(s.tfr, s.baseTfr), 0.35, 2.1)),
    units: state.units.map(u => [
      Math.max(10, finiteOr(u.pop, u.basePop)),
      Math.max(1, finiteOr(u.age65p, u.baseAge65p)),
      Math.max(1, finiteOr(u.women20_39, u.baseWomen20_39)),
    ]),
  };
}

export function restoreDemographyState(raw, fallbackData) {
  const base = initDemographyState(fallbackData);
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const rawSchema = raw.schema;
  if (rawSchema !== 'koop-demography-live-v1') {
    return base;
  }
  const rawWeek = raw.week;
  const rawYouthRetention = raw.youthRetentionIndex;
  const rawCohortAge65 = raw.cohortAge65SharePct;
  const rawSidoTfr = raw.sidoTfr;
  const rawUnits = raw.units;

  const week = Math.min(1_000_000, Math.max(0, Math.floor(finiteOr(rawWeek, 0))));
  base.week = week;
  base.youthRetentionIndex = clamp(finiteOr(rawYouthRetention, 1.0), 0.7, 1.5);
  base.cohortAge65SharePct = clamp(finiteOr(rawCohortAge65, base.baseCohortAge65SharePct), 10, 50);

  if (Array.isArray(rawSidoTfr) && rawSidoTfr.length === base.sido.length) {
    for (let i = 0; i < base.sido.length; i++) {
      if (!Object.hasOwn(rawSidoTfr, i)) continue;
      const rawVal = rawSidoTfr[i];
      const v = finiteOr(rawVal, NaN);
      if (Number.isFinite(v)) base.sido[i].tfr = clamp(v, 0.35, 2.1);
    }
  }

  if (Array.isArray(rawUnits) && rawUnits.length === base.units.length) {
    for (let i = 0; i < base.units.length; i++) {
      if (!Object.hasOwn(rawUnits, i)) continue;
      const row = rawUnits[i];
      if (!Array.isArray(row) || row.length < 3) continue;
      if (!Object.hasOwn(row, 0) || !Object.hasOwn(row, 1) || !Object.hasOwn(row, 2)) continue;
      const rawPop = row[0];
      const rawA65 = row[1];
      const rawW20 = row[2];
      const pop = finiteOr(rawPop, NaN);
      const a65 = finiteOr(rawA65, NaN);
      const w20 = finiteOr(rawW20, NaN);
      if (
        Number.isFinite(pop) &&
        Number.isFinite(a65) &&
        Number.isFinite(w20) &&
        pop >= 10 &&
        pop <= 5e7 &&
        a65 > 0 &&
        w20 > 0 &&
        a65 < pop &&
        w20 < pop &&
        (a65 + w20) <= pop
      ) {
        base.units[i].pop = pop;
        base.units[i].age65p = a65;
        base.units[i].women20_39 = w20;
        base.units[i].riskIndex = w20 / Math.max(1, a65);
        base.units[i].riskClass = classifyExtinctionRisk(base.units[i].riskIndex);
      }
    }
  }

  return base;
}
