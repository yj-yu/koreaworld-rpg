// Multi-Scale City (Seoul 25-gu) and National (17-sido / 228-sigungu) Coupled Paper Protocol Engine.
// Encapsulates 4 canonical publication-grade multi-branch counterfactual experiments run strictly read-only
// (liveMutated: false) with deterministic matched Common Random Numbers (matchedRng: true).
//
// Self-contained under research/seoulsim/ (never imports from scripts/) so Docker COPY-tree isolation holds.
// All simulation results are synthetic model estimates (estimated: true), not forecasts or official statistics.

import crypto from 'node:crypto';
import { runCounterfactualExperiment } from './experiment-runner.mjs';

export const PAPER_PROTOCOL_SCHEMA = 'koop-paper-protocol/1';
export const PAPER_PROTOCOL_VERSION = '1.1.0';
export const DEFAULT_PAPER_SEEDS = Object.freeze([2026, 2027, 2028]);
export const MIN_PAPER_SEEDS = 1;
export const MAX_PAPER_SEEDS = 5;
export const DEFAULT_PAPER_WEEKS = 24;
export const MIN_PAPER_WEEKS = 4;
export const MAX_PAPER_WEEKS = 52;

export const PAPER_EXPERIMENT_IDS = Object.freeze([
  'E1_seoul_mobility_climate',
  'E2_rate_hike_housing_shield',
  'E3_national_regional_balance',
  'E4_compound_crisis_resilience',
]);

export const PAPER_BRANCH_IDS = Object.freeze([
  'macro_economy',
  'housing_credit',
  'epidemiology_contacts',
  'climate_energy',
  'transit_logistics',
  'social_problems',
  'demography_sigungu',
  'governance_opinion',
]);

export const PAPER_PROTOCOL_DISCLAIMER =
  'Multi-scale city and national counterfactual protocol outputs from KO-OP macro-meso-micro coupled simulation. All values are synthetic model estimates (estimated: true) under matched common random numbers, not forecasts or official policy evaluations.';

const FORBIDDEN_OBJECT_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f\ufeff]/g;
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const MAX_HASH_DEPTH = 64;

const T_CRIT_95 = Object.freeze({
  1: 12.7062,
  2: 4.3027,
  3: 3.1824,
  4: 2.7764,
});

export const PAPER_EXPERIMENTS_CATALOG = Object.freeze([
  Object.freeze({
    id: 'E1_seoul_mobility_climate',
    scale: 'city_seoul_25gu',
    titleKo: '서울 기후동행카드, 대중교통 투자 및 재택근무 패키지',
    titleEn: 'Seoul Climate-Card Transit and WFH Package',
    summaryKo: '서울 25개 자치구 차원의 대중교통 요금 인하, 교통 예산 확대, 재택근무 확대가 혼잡도, 초미세먼지, 5계층 접촉, 감염병 R_eff, 통근 부담 및 시정 만족도에 미치는 다중 분기 파급효과를 측정합니다.',
    summaryEn: 'Measures coupled Seoul 25-gu spillovers of transit fare reduction, transit budget share expansion, and WFH on subway/bus crowding, PM2.5, 5-layer contacts, SEIR-V R_eff, commute burden, and civic satisfaction.',
    primaryBranches: Object.freeze(['transit_logistics', 'climate_energy', 'epidemiology_contacts', 'social_problems', 'governance_opinion']),
  }),
  Object.freeze({
    id: 'E2_rate_hike_housing_shield',
    scale: 'coupled_city_nation_housing',
    titleKo: '기준금리 +1.5%p 인상 스트레스 대비 청년 전월세 및 주거공급 완충 패키지',
    titleEn: 'BOK +1.5pp Rate-Hike Stress vs Youth Jeonse/Wolse and Housing Supply Shield',
    summaryKo: '기준금리 급등 충격이 서울 전월세 괴리, DSR 스트레스, 청년 RIR과 물가에 미치는 충격(stress)과, 전월세 상한, 공공주택 공급, 지방균형 완충 패키지(shield)의 상쇄 효과를 이중 매칭 CRN으로 평가합니다.',
    summaryEn: 'Evaluates dual matched-CRN counterfactuals comparing BOK +1.5pp rate-hike stress against a youth Jeonse/Wolse cap, housing supply, and regional-balance shield across Jeonse/Wolse divergence, DSR, youth RIR, CPI, and Seoul TFR.',
    primaryBranches: Object.freeze(['housing_credit', 'macro_economy', 'demography_sigungu', 'governance_opinion']),
  }),
  Object.freeze({
    id: 'E3_national_regional_balance',
    scale: 'nation_17sido_228sigungu',
    titleKo: '전국 17개 시도 및 228개 시군구 균형발전, 보건의료 및 SOC 패키지',
    titleEn: 'National 17-Sido and 228-Sigungu Regional Balance, Healthcare, and SOC Package',
    summaryKo: '비수도권 균형투자, SOC 및 지역보건 재정 배분이 전국 및 서울 합계출산율, 청년 정주지수, 228개 시군구 소멸위험지역 수, 비수도권 및 농어촌 형평성, 항만과 철도 물류 회복탄력성에 미치는 영향을 분석합니다. 1.1에서는 복합 정책의 격차와 교통 예산 비중만 바꾼 격차를 구분합니다.',
    summaryEn: 'Assesses national 17-sido and 228-sigungu regional-balance investment, SOC, and health shares on national/Seoul TFR, youth retention, extinction-risk sigungu counts, non-capital and rural equity, and port/rail resilience. Version 1.1 reports the original package gap and tests the transport share separately.',
    primaryBranches: Object.freeze(['demography_sigungu', 'transit_logistics', 'governance_opinion', 'macro_economy']),
  }),
  Object.freeze({
    id: 'E4_compound_crisis_resilience',
    scale: 'compound_city_nation_crisis',
    titleKo: '복합위기(폭염, 인플루엔자 유행, 교통 및 항만 차질, 공급발 물가충격) 회복탄력성 스트레스 테스트',
    titleEn: 'Compound Crisis Stress Test (Heatwave, Influenza Surge, Transit/Port Disruption, Supply CPI Shock)',
    summaryKo: '동시 복합재난 상황에서 무대응 기준선 대비 회복탄력성 정책 패키지가 전력예비율, 독거노인 무더위쉼터 사각지대, 온열질환 및 ILI 유행, 응급실 과밀, 물류 운임 및 소비자물가 압력을 얼마나 완화하는지 평가합니다.',
    summaryEn: 'Stress-tests a multi-sector resilience policy package under simultaneous heatwave, influenza surge, transit strike, port disruption, and supply-side inflation shock across KPX power reserve, cooling shelters, heat/ILI illness, ER surge, freight cost, and CPI.',
    primaryBranches: Object.freeze(['climate_energy', 'epidemiology_contacts', 'social_problems', 'transit_logistics', 'macro_economy']),
  }),
]);

function cleanZero(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function roundN(v, digits = 4) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function r2(v) {
  return roundN(v, 2);
}

function sliceUtf16Safe(str, maxLen) {
  if (str.length <= maxLen) return str;
  let end = maxLen;
  if (end > 0) {
    const code = str.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return str.slice(0, Math.max(0, end));
}

function scrubText(raw, maxLen = 200) {
  let out = String(raw ?? '');
  if (typeof out.toWellFormed === 'function') out = out.toWellFormed();
  out = out.replace(BANNED_PUNCT_RE, ',').replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim();
  return sliceUtf16Safe(out, maxLen).trim();
}

function isPlainObj(v) {
  if (!v || typeof v !== 'object') return false;
  try {
    if (Array.isArray(v)) return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  } catch {
    return false;
  }
}

function cloneAndValidateUntrusted(val, pathStr, depth = 0, counter = { n: 0 }) {
  if (depth > 8) return { ok: false, error: `${pathStr} exceeds maximum nesting depth` };
  counter.n += 1;
  if (counter.n > 2000) return { ok: false, error: `${pathStr} exceeds maximum node budget` };
  if (val === null || val === undefined || typeof val === 'boolean') {
    return { ok: true, value: val };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { ok: false, error: `${pathStr} must be a finite number` };
    return { ok: true, value: cleanZero(val) };
  }
  if (typeof val === 'string') {
    if (LONE_SURROGATE_RE.test(val)) return { ok: false, error: `${pathStr} contains invalid surrogate characters` };
    return { ok: true, value: val };
  }
  let isArr;
  try {
    isArr = Array.isArray(val);
  } catch {
    return { ok: false, error: `${pathStr} threw while inspecting array status` };
  }
  if (isArr) {
    let len;
    try {
      len = val.length;
    } catch {
      return { ok: false, error: `${pathStr}.length threw while reading` };
    }
    if (typeof len !== 'number' || !Number.isInteger(len) || len < 0 || len > 2000 || counter.n + len > 2000) {
      return { ok: false, error: `${pathStr} exceeds maximum node budget` };
    }
    const out = new Array(len);
    for (let i = 0; i < len; i++) {
      let hasIdx;
      try {
        hasIdx = Object.hasOwn(val, i);
      } catch {
        return { ok: false, error: `${pathStr}[${i}] threw while checking index` };
      }
      if (!hasIdx) return { ok: false, error: `${pathStr}[${i}] is a sparse array hole` };
      let elem;
      try {
        elem = val[i];
      } catch {
        return { ok: false, error: `${pathStr}[${i}] threw while reading` };
      }
      const res = cloneAndValidateUntrusted(elem, `${pathStr}[${i}]`, depth + 1, counter);
      if (!res.ok) return res;
      out[i] = res.value;
    }
    return { ok: true, value: out };
  }
  if (typeof val === 'object') {
    if (!isPlainObj(val)) return { ok: false, error: `${pathStr} must be a plain object` };
    let keys;
    try {
      keys = Object.keys(val);
    } catch {
      return { ok: false, error: `${pathStr} threw while enumerating keys` };
    }
    if (counter.n + keys.length > 2000) {
      return { ok: false, error: `${pathStr} exceeds maximum node budget` };
    }
    const out = {};
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_OBJECT_KEYS.has(k)) return { ok: false, error: `forbidden key in payload: ${pathStr}.${k}` };
      if (LONE_SURROGATE_RE.test(k)) return { ok: false, error: `${pathStr} key contains invalid surrogate characters` };
      let propVal;
      try {
        propVal = val[k];
      } catch {
        return { ok: false, error: `${pathStr}.${k} threw while reading` };
      }
      const res = cloneAndValidateUntrusted(propVal, `${pathStr}.${k}`, depth + 1, counter);
      if (!res.ok) return res;
      out[k] = res.value;
    }
    return { ok: true, value: out };
  }
  return { ok: false, error: `${pathStr} has unsupported value type` };
}

function badRequest(detail) {
  return {
    ok: false,
    error: 'bad_request',
    detail: scrubText(detail, 200),
    liveMutated: false,
    matchedRng: true,
    estimated: true,
    disclaimer: PAPER_PROTOCOL_DISCLAIMER,
  };
}

// Byte-for-byte compatible with scripts/bench-ablation-ease.mjs computeEaseConfigHash.
function canonicalizeForHash(value, ancestors = new WeakSet(), depth = 0) {
  if (value === null) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return cleanZero(value);
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (value instanceof Date) {
    let ts = NaN;
    try {
      ts = value.getTime();
    } catch {
      return null;
    }
    return Number.isFinite(ts) ? value.toISOString() : null;
  }
  if (typeof value === 'object') {
    if (ancestors.has(value)) return '[Circular]';
    if (depth > MAX_HASH_DEPTH) return '[MaxDepth]';
    ancestors.add(value);
    try {
      if (Array.isArray(value)) {
        const arrOut = [];
        for (let i = 0; i < value.length; i++) {
          let item;
          try {
            item = value[i];
          } catch {
            item = null;
          }
          arrOut.push(canonicalizeForHash(item, ancestors, depth + 1));
        }
        return arrOut;
      }
      const out = {};
      let keys;
      try {
        keys = Object.keys(value).sort();
      } catch {
        return null;
      }
      for (const k of keys) {
        if (FORBIDDEN_OBJECT_KEYS.has(k)) continue;
        let propVal;
        try {
          propVal = value[k];
        } catch {
          out[k] = null;
          continue;
        }
        if (propVal === undefined) continue;
        out[k] = canonicalizeForHash(propVal, ancestors, depth + 1);
      }
      return out;
    } finally {
      ancestors.delete(value);
    }
  }
  return null;
}

export function computeEaseConfigHash(cfg) {
  const canonical = canonicalizeForHash(cfg && typeof cfg === 'object' ? cfg : {}, new WeakSet(), 0);
  const json = JSON.stringify(canonical);
  return crypto.createHash('sha256').update(json).digest('hex').slice(0, 16);
}

export function summarizeMultiSeed(values, digits = 4) {
  const clean = [];
  if (Array.isArray(values)) {
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (typeof v === 'number' && Number.isFinite(v)) clean.push(cleanZero(v));
    }
  }
  const n = clean.length;
  if (n === 0) {
    return {
      n: 0,
      mean: 0,
      sd: 0,
      se: 0,
      tCrit: 0,
      ci95HalfWidth: 0,
      ci95Low: 0,
      ci95High: 0,
      min: 0,
      max: 0,
      ciMethod: 'empty',
    };
  }
  let sum = 0;
  let mn = clean[0];
  let mx = clean[0];
  for (let i = 0; i < n; i++) {
    sum += clean[i];
    if (clean[i] < mn) mn = clean[i];
    if (clean[i] > mx) mx = clean[i];
  }
  const mean = sum / n;
  if (n === 1) {
    const mR = roundN(mean, digits);
    return {
      n: 1,
      mean: mR,
      sd: 0,
      se: 0,
      tCrit: 0,
      ci95HalfWidth: 0,
      ci95Low: mR,
      ci95High: mR,
      min: mR,
      max: mR,
      ciMethod: 'single_seed',
    };
  }
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = clean[i] - mean;
    ss += d * d;
  }
  const sd = Math.sqrt(ss / (n - 1));
  const se = sd / Math.sqrt(n);
  const df = n - 1;
  const tCrit = T_CRIT_95[df] ?? 1.96;
  const hw = tCrit * se;
  return {
    n,
    mean: roundN(mean, digits),
    sd: roundN(sd, digits),
    se: roundN(se, digits),
    tCrit: roundN(tCrit, 4),
    ci95HalfWidth: roundN(hw, digits),
    ci95Low: roundN(mean - hw, digits),
    ci95High: roundN(mean + hw, digits),
    min: roundN(mn, digits),
    max: roundN(mx, digits),
    ciMethod: df <= 4 ? `student_t_df${df}` : 'normal_z_95',
  };
}

export function validatePaperProtocolSpec(rawSpec = {}) {
  if (rawSpec !== undefined && rawSpec !== null && !isPlainObj(rawSpec)) {
    return { ok: false, error: 'paper protocol spec must be a plain JSON object' };
  }
  const snapRes = cloneAndValidateUntrusted(rawSpec ?? {}, 'paper_protocol', 0);
  if (!snapRes.ok) return { ok: false, error: snapRes.error };
  const snap = snapRes.value;

  const allowedTop = new Set(['seeds', 'weeks', 'experiments', 'calibrationMode', 'includePerSeed']);
  for (const k of Object.keys(snap)) {
    if (!allowedTop.has(k)) {
      return { ok: false, error: `unknown parameter: ${k}` };
    }
  }

  let seeds = [...DEFAULT_PAPER_SEEDS];
  if (snap.seeds !== undefined && snap.seeds !== null) {
    if (!Array.isArray(snap.seeds)) {
      return { ok: false, error: 'seeds must be an array of 1 to 5 safe integers' };
    }
    if (snap.seeds.length < MIN_PAPER_SEEDS || snap.seeds.length > MAX_PAPER_SEEDS) {
      return { ok: false, error: `seeds length must be in [${MIN_PAPER_SEEDS}, ${MAX_PAPER_SEEDS}]` };
    }
    const parsedSeeds = [];
    const seen = new Set();
    for (let i = 0; i < snap.seeds.length; i++) {
      const s = snap.seeds[i];
      if (typeof s !== 'number' || !Number.isInteger(s) || Math.abs(s) > Number.MAX_SAFE_INTEGER) {
        return { ok: false, error: `seeds[${i}] must be a safe integer` };
      }
      const cleanS = cleanZero(s);
      if (seen.has(cleanS)) {
        return { ok: false, error: `duplicate seed: ${cleanS}` };
      }
      seen.add(cleanS);
      parsedSeeds.push(cleanS);
    }
    seeds = parsedSeeds;
  }

  let weeks = DEFAULT_PAPER_WEEKS;
  if (snap.weeks !== undefined && snap.weeks !== null) {
    if (
      typeof snap.weeks !== 'number' ||
      !Number.isInteger(snap.weeks) ||
      snap.weeks < MIN_PAPER_WEEKS ||
      snap.weeks > MAX_PAPER_WEEKS
    ) {
      return { ok: false, error: `weeks must be an integer in [${MIN_PAPER_WEEKS}, ${MAX_PAPER_WEEKS}]` };
    }
    weeks = cleanZero(snap.weeks);
  }

  let experiments = [...PAPER_EXPERIMENT_IDS];
  if (snap.experiments !== undefined && snap.experiments !== null) {
    if (!Array.isArray(snap.experiments)) {
      return { ok: false, error: 'experiments must be an array of canonical experiment IDs' };
    }
    if (snap.experiments.length < 1 || snap.experiments.length > PAPER_EXPERIMENT_IDS.length) {
      return { ok: false, error: `experiments must contain 1 to ${PAPER_EXPERIMENT_IDS.length} IDs` };
    }
    const seenExp = new Set();
    const cleanExp = [];
    for (let i = 0; i < snap.experiments.length; i++) {
      const id = snap.experiments[i];
      if (typeof id !== 'string' || !PAPER_EXPERIMENT_IDS.includes(id)) {
        return { ok: false, error: `unknown experiment ID at experiments[${i}]` };
      }
      if (seenExp.has(id)) {
        return { ok: false, error: `duplicate experiment ID: ${id}` };
      }
      seenExp.add(id);
      cleanExp.push(id);
    }
    experiments = cleanExp;
  }

  let calibrationMode = 'off';
  if (snap.calibrationMode !== undefined && snap.calibrationMode !== null) {
    if (snap.calibrationMode !== 'off' && snap.calibrationMode !== 'inherit') {
      return { ok: false, error: "calibrationMode must be 'off' or 'inherit'" };
    }
    calibrationMode = snap.calibrationMode;
  }

  let includePerSeed = true;
  if (snap.includePerSeed !== undefined && snap.includePerSeed !== null) {
    if (typeof snap.includePerSeed !== 'boolean') {
      return { ok: false, error: 'includePerSeed must be a boolean' };
    }
    includePerSeed = snap.includePerSeed;
  }

  return {
    ok: true,
    spec: {
      seeds,
      weeks,
      experiments,
      calibrationMode,
      includePerSeed,
    },
  };
}

function getNested(obj, dotPath, fallback = 0) {
  let cur = obj;
  const parts = dotPath.split('.');
  for (let i = 0; i < parts.length; i++) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return fallback;
    cur = cur[parts[i]];
  }
  return typeof cur === 'number' && Number.isFinite(cur) ? cleanZero(cur) : fallback;
}

function extractEmergenceFromResult(res) {
  const opSup = res?.ate?.opinion?.support || {};
  const opVals = Object.values(opSup).filter(v => typeof v === 'number' && Number.isFinite(v));
  let absSum = 0;
  for (let i = 0; i < opVals.length; i++) absSum += Math.abs(opVals[i]);
  return {
    seoul25GuSatSpread: getNested(res, 'seoulGuSummary.spreadSatDelta', 0),
    sido17SatSpread: getNested(res, 'sidoSummary.spreadSatDelta', 0),
    nonCapitalMinusCapitalSatGap: getNested(res, 'subgroups.regionTier.gapNonCapitalMinusCapital.satDelta', 0),
    ruralMinusUrbanSatGap: getNested(res, 'subgroups.urbanRural.gapRuralMinusUrban.satDelta', 0),
    demographicGroupSatRange: getNested(res, 'subgroups.seoulDemographicsSpread.range', 0),
    opinionSupportShiftAbsMean: opVals.length > 0 ? roundN(absSum / opVals.length, 4) : 0,
  };
}

function buildSpilloverRows(experimentId, metricDefs, aggregatedMetrics) {
  return metricDefs.map(def => {
    const stat = aggregatedMetrics[def.key] || summarizeMultiSeed([], def.digits ?? 4);
    const dir = stat.mean > 1e-9 ? 'positive' : (stat.mean < -1e-9 ? 'negative' : 'neutral');
    return {
      experimentId,
      branch: def.branch,
      metric: def.key,
      labelEn: def.labelEn,
      unit: def.unit,
      mean: stat.mean,
      sd: stat.sd,
      ci95Low: stat.ci95Low,
      ci95High: stat.ci95High,
      direction: dir,
    };
  });
}

function evaluateDirectionalChecks(checkDefs, aggregatedMetrics) {
  const checks = [];
  let passed = 0;
  for (const def of checkDefs) {
    const stat = aggregatedMetrics[def.metric];
    const meanVal = stat ? stat.mean : 0;
    let ok = false;
    if (def.op === '<0') ok = meanVal < 0;
    else if (def.op === '>0') ok = meanVal > 0;
    else if (def.op === '<=0') ok = meanVal <= 0;
    else if (def.op === '>=0') ok = meanVal >= 0;
    if (ok) passed += 1;
    checks.push({
      metric: def.metric,
      expected: def.op,
      mean: meanVal,
      ci95Low: stat ? stat.ci95Low : 0,
      ci95High: stat ? stat.ci95High : 0,
      passed: ok,
    });
  }
  return {
    passed,
    total: checks.length,
    allPassed: passed === checks.length,
    checks,
  };
}

function runE1(liveEngine, spec) {
  const waveWeeks = Math.min(spec.weeks, 6);
  const treatment = {
    policy: {
      seoul: {
        wfh: 0.35,
        fare: -0.20,
        equity: 0.50,
        share: { transit: 0.34, safety: 0.21, health: 0.20, edu: 0.14, admin: 0.11 },
      },
    },
  };

  const metricDefs = [
    { key: 'seoulPeakSubwayCrowdingPct', branch: 'transit_logistics', labelEn: 'Seoul Peak Subway Crowding', unit: 'pp', digits: 2 },
    { key: 'seoulBusCrowdingPct', branch: 'transit_logistics', labelEn: 'Seoul Bus Crowding', unit: 'pp', digits: 2 },
    { key: 'seoulPm25UgM3', branch: 'climate_energy', labelEn: 'Seoul PM2.5', unit: 'ug/m3', digits: 2 },
    { key: 'seoulActiveContactsPerDay', branch: 'epidemiology_contacts', labelEn: 'Seoul Active Contacts per Day', unit: 'contacts/day', digits: 3 },
    { key: 'waveSeoulReff', branch: 'epidemiology_contacts', labelEn: 'Active-Wave Seoul R_eff', unit: 'R_eff', digits: 3 },
    { key: 'waveSeoulIliPer1000', branch: 'epidemiology_contacts', labelEn: 'Active-Wave Seoul ILI per 1000', unit: 'per_1000', digits: 2 },
    { key: 'commuteMeanMin', branch: 'social_problems', labelEn: 'Mean Commute Time', unit: 'min', digits: 2 },
    { key: 'seoulSat', branch: 'governance_opinion', labelEn: 'Seoul Governance Satisfaction', unit: 'pts', digits: 2 },
    { key: 'seoulCpiYoY', branch: 'macro_economy', labelEn: 'Seoul CPI YoY', unit: 'pp', digits: 2 },
    { key: 'seoulYouthRirPct', branch: 'housing_credit', labelEn: 'Seoul Youth RIR', unit: 'pp', digits: 2 },
    { key: 'seoulTfr', branch: 'demography_sigungu', labelEn: 'Seoul TFR', unit: 'births/woman', digits: 4 },
  ];

  const series = Object.create(null);
  for (const def of metricDefs) series[def.key] = [];
  const emSeries = Object.create(null);
  const perSeed = [];

  for (const seed of spec.seeds) {
    const mainRes = runCounterfactualExperiment(liveEngine, {
      weeks: spec.weeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: {},
      treatment,
    });
    if (!mainRes.ok) return { ok: false, error: mainRes.error || 'E1 main experiment failed' };

    const waveRes = waveWeeks === spec.weeks
      ? mainRes
      : runCounterfactualExperiment(liveEngine, {
          weeks: waveWeeks,
          seed,
          calibrationMode: spec.calibrationMode,
          control: {},
          treatment,
        });
    if (!waveRes.ok) return { ok: false, error: waveRes.error || 'E1 wave experiment failed' };

    const row = {
      seed,
      seoulPeakSubwayCrowdingPct: getNested(mainRes, 'ate.transitLogistics.seoulPeakSubwayCrowdingPct'),
      seoulBusCrowdingPct: getNested(mainRes, 'ate.transitLogistics.seoulBusCrowdingPct'),
      seoulPm25UgM3: getNested(mainRes, 'ate.climateEnergy.seoulPm25UgM3'),
      seoulActiveContactsPerDay: getNested(mainRes, 'ate.epidemiology.seoulActiveContactsPerDay'),
      waveSeoulReff: getNested(waveRes, 'ate.epidemiology.seoulReff'),
      waveSeoulIliPer1000: getNested(waveRes, 'ate.epidemiology.seoulIliPer1000'),
      commuteMeanMin: getNested(mainRes, 'ate.socialProblems.commuteMeanMin'),
      seoulSat: getNested(mainRes, 'ate.seoul.sat'),
      seoulCpiYoY: getNested(mainRes, 'ate.seoul.cpiYoY'),
      seoulYouthRirPct: getNested(mainRes, 'ate.housingCredit.seoulYouthRirPct'),
      seoulTfr: getNested(mainRes, 'ate.demography.seoulTfr'),
    };
    for (const def of metricDefs) series[def.key].push(row[def.key]);

    const em = extractEmergenceFromResult(mainRes);
    for (const ek of Object.keys(em)) {
      if (!emSeries[ek]) emSeries[ek] = [];
      emSeries[ek].push(em[ek]);
    }
    if (spec.includePerSeed) perSeed.push(row);
  }

  const metrics = {};
  for (const def of metricDefs) metrics[def.key] = summarizeMultiSeed(series[def.key], def.digits);

  const directional = evaluateDirectionalChecks([
    { metric: 'seoulPeakSubwayCrowdingPct', op: '<0' },
    { metric: 'seoulBusCrowdingPct', op: '<0' },
    { metric: 'seoulPm25UgM3', op: '<0' },
    { metric: 'seoulActiveContactsPerDay', op: '<0' },
    { metric: 'waveSeoulReff', op: '<0' },
    { metric: 'commuteMeanMin', op: '<0' },
    { metric: 'seoulSat', op: '>0' },
  ], metrics);

  const spilloverRows = buildSpilloverRows('E1_seoul_mobility_climate', [
    metricDefs[8], metricDefs[9], metricDefs[3], metricDefs[2],
    metricDefs[0], metricDefs[6], metricDefs[10], metricDefs[7],
  ], metrics);

  const emergence = {};
  for (const ek of Object.keys(emSeries)) emergence[ek] = summarizeMultiSeed(emSeries[ek], 4).mean;
  emergence.activeBranchesCoupled = spilloverRows.filter(r => Math.abs(r.mean) > 1e-9).length;

  return {
    ok: true,
    id: 'E1_seoul_mobility_climate',
    evalWeeks: spec.weeks,
    waveEvalWeeks: waveWeeks,
    matchedRng: true,
    liveMutated: false,
    metrics,
    directional,
    emergence,
    spilloverRows,
    perSeed: spec.includePerSeed ? perSeed : [],
  };
}

function runE2(liveEngine, spec) {
  const baseRate = r2(typeof liveEngine?.econPolicy?.baseRate === 'number' && Number.isFinite(liveEngine.econPolicy.baseRate)
    ? liveEngine.econPolicy.baseRate
    : 3.25);
  const hikedRate = r2(Math.min(12, baseRate + 1.5));

  const metricDefs = [
    { key: 'stressSeoulJeonseIdx', branch: 'housing_credit', labelEn: 'Rate-Hike Stress: Seoul Jeonse Index', unit: 'index', digits: 4 },
    { key: 'stressSeoulWolseIdx', branch: 'housing_credit', labelEn: 'Rate-Hike Stress: Seoul Wolse Index', unit: 'index', digits: 4 },
    { key: 'stressSeoulDivergencePp', branch: 'housing_credit', labelEn: 'Rate-Hike Stress: Jeonse-Wolse Divergence', unit: 'pp', digits: 2 },
    { key: 'stressSeoulDsrStressPct', branch: 'housing_credit', labelEn: 'Rate-Hike Stress: Seoul DSR Stress', unit: 'pp', digits: 2 },
    { key: 'stressSeoulYouthRirPct', branch: 'housing_credit', labelEn: 'Rate-Hike Stress: Seoul Youth RIR', unit: 'pp', digits: 2 },
    { key: 'stressSeoulCpiYoY', branch: 'macro_economy', labelEn: 'Rate-Hike Stress: Seoul CPI YoY', unit: 'pp', digits: 2 },
    { key: 'shieldSeoulWolseIdx', branch: 'housing_credit', labelEn: 'Housing Shield: Seoul Wolse Index', unit: 'index', digits: 4 },
    { key: 'shieldSeoulDivergencePp', branch: 'housing_credit', labelEn: 'Housing Shield: Jeonse-Wolse Divergence', unit: 'pp', digits: 2 },
    { key: 'shieldSeoulDsrStressPct', branch: 'housing_credit', labelEn: 'Housing Shield: Seoul DSR Stress', unit: 'pp', digits: 2 },
    { key: 'shieldSeoulYouthRirPct', branch: 'housing_credit', labelEn: 'Housing Shield: Seoul Youth RIR', unit: 'pp', digits: 2 },
    { key: 'shieldSeoulNonCapitalRirGapPp', branch: 'housing_credit', labelEn: 'Housing Shield: Seoul vs Non-Capital RIR Gap', unit: 'pp', digits: 2 },
    { key: 'shieldSeoulTfr', branch: 'demography_sigungu', labelEn: 'Housing Shield: Seoul TFR', unit: 'births/woman', digits: 4 },
    { key: 'shieldSeoulSat', branch: 'governance_opinion', labelEn: 'Housing Shield: Seoul Satisfaction', unit: 'pts', digits: 2 },
    { key: 'shieldSeoulPm25UgM3', branch: 'climate_energy', labelEn: 'Housing Shield: Seoul PM2.5', unit: 'ug/m3', digits: 2 },
    { key: 'shieldSubwayCrowdingPct', branch: 'transit_logistics', labelEn: 'Housing Shield: Subway Crowding', unit: 'pp', digits: 2 },
    { key: 'shieldVulnerabilityIndex', branch: 'social_problems', labelEn: 'Housing Shield: Social Vulnerability', unit: 'pts', digits: 2 },
    { key: 'shieldActiveContactsPerDay', branch: 'epidemiology_contacts', labelEn: 'Housing Shield: Active Contacts', unit: 'contacts/day', digits: 3 },
  ];

  const series = Object.create(null);
  for (const def of metricDefs) series[def.key] = [];
  const emSeries = Object.create(null);
  const perSeed = [];

  for (const seed of spec.seeds) {
    const stressRes = runCounterfactualExperiment(liveEngine, {
      weeks: spec.weeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: { policy: { economy: { autoRate: false, baseRate } } },
      treatment: { policy: { economy: { autoRate: false, baseRate: hikedRate } } },
    });
    if (!stressRes.ok) return { ok: false, error: stressRes.error || 'E2 stress experiment failed' };

    const shieldRes = runCounterfactualExperiment(liveEngine, {
      weeks: spec.weeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: { policy: { economy: { autoRate: false, baseRate: hikedRate } } },
      treatment: {
        policy: {
          economy: { autoRate: false, baseRate: hikedRate, rentCapPct: 2.5 },
          seoul: { housing: 1, wfh: 0.20, equity: 0.60 },
          nation: { balance: 0.80, local: 0.06, share: { welfare: 0.38, soc: 0.08 } },
        },
      },
    });
    if (!shieldRes.ok) return { ok: false, error: shieldRes.error || 'E2 shield experiment failed' };

    const row = {
      seed,
      stressSeoulJeonseIdx: getNested(stressRes, 'ate.housingCredit.seoulJeonseIdx'),
      stressSeoulWolseIdx: getNested(stressRes, 'ate.housingCredit.seoulWolseIdx'),
      stressSeoulDivergencePp: getNested(stressRes, 'ate.housingCredit.seoulDivergencePp'),
      stressSeoulDsrStressPct: getNested(stressRes, 'ate.housingCredit.seoulDsrStressPct'),
      stressSeoulYouthRirPct: getNested(stressRes, 'ate.housingCredit.seoulYouthRirPct'),
      stressSeoulCpiYoY: getNested(stressRes, 'ate.seoul.cpiYoY'),
      shieldSeoulWolseIdx: getNested(shieldRes, 'ate.housingCredit.seoulWolseIdx'),
      shieldSeoulDivergencePp: getNested(shieldRes, 'ate.housingCredit.seoulDivergencePp'),
      shieldSeoulDsrStressPct: getNested(shieldRes, 'ate.housingCredit.seoulDsrStressPct'),
      shieldSeoulYouthRirPct: getNested(shieldRes, 'ate.housingCredit.seoulYouthRirPct'),
      shieldSeoulNonCapitalRirGapPp: getNested(shieldRes, 'ate.housingCredit.seoulNonCapitalRirGapPp'),
      shieldSeoulTfr: getNested(shieldRes, 'ate.demography.seoulTfr'),
      shieldSeoulSat: getNested(shieldRes, 'ate.seoul.sat'),
      shieldSeoulPm25UgM3: getNested(shieldRes, 'ate.climateEnergy.seoulPm25UgM3'),
      shieldSubwayCrowdingPct: getNested(shieldRes, 'ate.transitLogistics.seoulPeakSubwayCrowdingPct'),
      shieldVulnerabilityIndex: getNested(shieldRes, 'ate.socialProblems.vulnerabilityIndex'),
      shieldActiveContactsPerDay: getNested(shieldRes, 'ate.epidemiology.seoulActiveContactsPerDay'),
    };
    for (const def of metricDefs) series[def.key].push(row[def.key]);

    const em = extractEmergenceFromResult(shieldRes);
    for (const ek of Object.keys(em)) {
      if (!emSeries[ek]) emSeries[ek] = [];
      emSeries[ek].push(em[ek]);
    }
    if (spec.includePerSeed) perSeed.push(row);
  }

  const metrics = {};
  for (const def of metricDefs) metrics[def.key] = summarizeMultiSeed(series[def.key], def.digits);

  const directional = evaluateDirectionalChecks([
    { metric: 'stressSeoulJeonseIdx', op: '<0' },
    { metric: 'stressSeoulWolseIdx', op: '>0' },
    { metric: 'stressSeoulDivergencePp', op: '>0' },
    { metric: 'stressSeoulDsrStressPct', op: '>0' },
    { metric: 'stressSeoulYouthRirPct', op: '>0' },
    { metric: 'stressSeoulCpiYoY', op: '<0' },
    { metric: 'shieldSeoulWolseIdx', op: '<0' },
    { metric: 'shieldSeoulDivergencePp', op: '<0' },
    { metric: 'shieldSeoulDsrStressPct', op: '<0' },
    { metric: 'shieldSeoulYouthRirPct', op: '<0' },
    { metric: 'shieldSeoulNonCapitalRirGapPp', op: '<0' },
    { metric: 'shieldSeoulTfr', op: '>0' },
  ], metrics);

  const spilloverRows = buildSpilloverRows('E2_rate_hike_housing_shield', [
    metricDefs[5], metricDefs[9], metricDefs[16], metricDefs[13],
    metricDefs[14], metricDefs[15], metricDefs[11], metricDefs[12],
  ], metrics);

  const emergence = {};
  for (const ek of Object.keys(emSeries)) emergence[ek] = summarizeMultiSeed(emSeries[ek], 4).mean;
  emergence.activeBranchesCoupled = spilloverRows.filter(r => Math.abs(r.mean) > 1e-9).length;

  return {
    ok: true,
    id: 'E2_rate_hike_housing_shield',
    evalWeeks: spec.weeks,
    baseRate,
    hikedRate,
    matchedRng: true,
    liveMutated: false,
    metrics,
    directional,
    emergence,
    spilloverRows,
    perSeed: spec.includePerSeed ? perSeed : [],
  };
}

function runE3(liveEngine, spec) {
  const treatment = {
    policy: {
      nation: { balance: 0.95, share: { soc: 0.16, health: 0.06 } },
      seoul: { housing: 1, wfh: 0.15 },
    },
  };

  const metricDefs = [
    { key: 'nationalTfr', branch: 'demography_sigungu', labelEn: 'National TFR', unit: 'births/woman', digits: 4 },
    { key: 'seoulTfr', branch: 'demography_sigungu', labelEn: 'Seoul TFR', unit: 'births/woman', digits: 4 },
    { key: 'youthRetentionIndex', branch: 'demography_sigungu', labelEn: 'Youth Retention Index', unit: 'index', digits: 4 },
    { key: 'extinctionRiskUnits', branch: 'demography_sigungu', labelEn: 'Extinction-Risk Sigungu Units', unit: 'units', digits: 2 },
    { key: 'highRiskUnits', branch: 'demography_sigungu', labelEn: 'High-Risk Sigungu Units', unit: 'units', digits: 2 },
    { key: 'nonCapitalMeanRiskIndex', branch: 'demography_sigungu', labelEn: 'Non-Capital Mean Risk Index', unit: 'index', digits: 4 },
    { key: 'nonCapitalMinusCapitalSatGap', branch: 'governance_opinion', labelEn: 'Non-Capital minus Capital Sat Gap', unit: 'pts', digits: 3 },
    { key: 'ruralMinusUrbanSatGap', branch: 'governance_opinion', labelEn: 'Rural minus Urban Sat Gap', unit: 'pts', digits: 3 },
    { key: 'supplyChainResilienceIndex', branch: 'transit_logistics', labelEn: 'Supply-Chain Resilience Index', unit: 'pts', digits: 2 },
    { key: 'portThroughputIndex', branch: 'transit_logistics', labelEn: 'Port Throughput Index', unit: 'index', digits: 2 },
    { key: 'ktxReliabilityPct', branch: 'transit_logistics', labelEn: 'KTX Reliability', unit: 'pp', digits: 2 },
    { key: 'nationCpiYoY', branch: 'macro_economy', labelEn: 'National CPI YoY', unit: 'pp', digits: 2 },
    { key: 'seoulNonCapitalRirGapPp', branch: 'housing_credit', labelEn: 'Seoul vs Non-Capital RIR Gap', unit: 'pp', digits: 2 },
    { key: 'seoulActiveContactsPerDay', branch: 'epidemiology_contacts', labelEn: 'Seoul Active Contacts', unit: 'contacts/day', digits: 3 },
    { key: 'seoulPm25UgM3', branch: 'climate_energy', labelEn: 'Seoul PM2.5', unit: 'ug/m3', digits: 2 },
    { key: 'vulnerabilityIndex', branch: 'social_problems', labelEn: 'Social Vulnerability Index', unit: 'pts', digits: 2 },
    { key: 'capitalSatDelta', branch: 'governance_opinion', labelEn: 'Capital satisfaction', unit: 'pts', digits: 3 },
    { key: 'nonCapitalSatDelta', branch: 'governance_opinion', labelEn: 'Non-capital satisfaction', unit: 'pts', digits: 3 },
    { key: 'transportSatGap', branch: 'governance_opinion', labelEn: 'Transport share effect on the non-capital minus capital gap', unit: 'pts', digits: 3 },
  ];

  const series = Object.create(null);
  for (const def of metricDefs) series[def.key] = [];
  const emSeries = Object.create(null);
  const perSeed = [];

  for (const seed of spec.seeds) {
    const res = runCounterfactualExperiment(liveEngine, {
      weeks: spec.weeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: {},
      treatment,
    });
    if (!res.ok) return { ok: false, error: res.error || 'E3 experiment failed' };

    // The balance policy targets service pressure, which need not be
    // higher outside the capital. Keep the full package contrast intact.
    // Repeat with the same seed, holding all other policy levers fixed.
    const transport = runCounterfactualExperiment(liveEngine, {
      weeks: spec.weeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: { policy: {
        nation: { balance: treatment.policy.nation.balance, share: { health: treatment.policy.nation.share.health } },
        seoul: treatment.policy.seoul,
      } },
      treatment,
    });
    if (!transport.ok) return { ok: false, error: transport.error || 'E3 transport comparison failed' };

    const row = {
      capitalSatDelta: res.subgroups.regionTier.capital.satDelta,
      nonCapitalSatDelta: res.subgroups.regionTier.nonCapital.satDelta,
      transportSatGap: transport.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta,
      seed,
      nationalTfr: getNested(res, 'ate.demography.nationalTfr'),
      seoulTfr: getNested(res, 'ate.demography.seoulTfr'),
      youthRetentionIndex: getNested(res, 'ate.demography.youthRetentionIndex'),
      extinctionRiskUnits: getNested(res, 'ate.demography.extinctionRiskUnits'),
      highRiskUnits: getNested(res, 'ate.demography.highRiskUnits'),
      nonCapitalMeanRiskIndex: getNested(res, 'ate.demography.nonCapitalMeanRiskIndex'),
      nonCapitalMinusCapitalSatGap: getNested(res, 'subgroups.regionTier.gapNonCapitalMinusCapital.satDelta'),
      ruralMinusUrbanSatGap: getNested(res, 'subgroups.urbanRural.gapRuralMinusUrban.satDelta'),
      supplyChainResilienceIndex: getNested(res, 'ate.transitLogistics.supplyChainResilienceIndex'),
      portThroughputIndex: getNested(res, 'ate.transitLogistics.portThroughputIndex'),
      ktxReliabilityPct: getNested(res, 'ate.transitLogistics.ktxReliabilityPct'),
      nationCpiYoY: getNested(res, 'ate.nation.cpiYoY'),
      seoulNonCapitalRirGapPp: getNested(res, 'ate.housingCredit.seoulNonCapitalRirGapPp'),
      seoulActiveContactsPerDay: getNested(res, 'ate.epidemiology.seoulActiveContactsPerDay'),
      seoulPm25UgM3: getNested(res, 'ate.climateEnergy.seoulPm25UgM3'),
      vulnerabilityIndex: getNested(res, 'ate.socialProblems.vulnerabilityIndex'),
    };
    for (const def of metricDefs) series[def.key].push(row[def.key]);

    const em = extractEmergenceFromResult(res);
    for (const ek of Object.keys(em)) {
      if (!emSeries[ek]) emSeries[ek] = [];
      emSeries[ek].push(em[ek]);
    }
    if (spec.includePerSeed) perSeed.push(row);
  }

  const metrics = {};
  for (const def of metricDefs) metrics[def.key] = summarizeMultiSeed(series[def.key], def.digits);

  const directional = evaluateDirectionalChecks([
    { metric: 'nationalTfr', op: '>0' },
    { metric: 'seoulTfr', op: '>0' },
    { metric: 'youthRetentionIndex', op: '>0' },
    { metric: 'extinctionRiskUnits', op: '<=0' },
    { metric: 'highRiskUnits', op: '<=0' },
    { metric: 'nonCapitalMeanRiskIndex', op: '>0' },
    { metric: 'capitalSatDelta', op: '>0' },
    { metric: 'nonCapitalSatDelta', op: '>0' },
    { metric: 'transportSatGap', op: '>0' },
    { metric: 'ruralMinusUrbanSatGap', op: '>0' },
    { metric: 'supplyChainResilienceIndex', op: '>0' },
    { metric: 'portThroughputIndex', op: '>0' },
    { metric: 'ktxReliabilityPct', op: '>0' },
  ], metrics);

  const spilloverRows = buildSpilloverRows('E3_national_regional_balance', [
    metricDefs[11], metricDefs[12], metricDefs[13], metricDefs[14],
    metricDefs[8], metricDefs[15], metricDefs[0], metricDefs[6],
  ], metrics);

  const emergence = {};
  for (const ek of Object.keys(emSeries)) emergence[ek] = summarizeMultiSeed(emSeries[ek], 4).mean;
  emergence.activeBranchesCoupled = spilloverRows.filter(r => Math.abs(r.mean) > 1e-9).length;

  return {
    ok: true,
    id: 'E3_national_regional_balance',
    evalWeeks: spec.weeks,
    matchedRng: true,
    liveMutated: false,
    metrics,
    directional,
    // Preserve the original hypothesis and its result for readers
    // comparing this protocol with the 1.0 inventory.
    packageGapCheck: evaluateDirectionalChecks([
      { metric: 'nonCapitalMinusCapitalSatGap', op: '>0' },
    ], metrics).checks[0],
    emergence,
    spilloverRows,
    perSeed: spec.includePerSeed ? perSeed : [],
  };
}

function runE4(liveEngine, spec) {
  const evalWeeks = Math.min(spec.weeks, 6);
  const durationDays = evalWeeks * 7;

  // Deliberately omit startDay so shocks anchor dynamically to liveEngine.gameDay!
  const sharedShocks = [
    { kind: 'heatwave', region: 'all', severity: 0.85, durationDays },
    { kind: 'influenza_surge', region: 'all', severity: 0.80, durationDays },
    { kind: 'transit_strike', region: '서울', severity: 0.75, durationDays },
    { kind: 'port_disruption', region: 'all', severity: 0.85, durationDays },
    { kind: 'inflation_shock', region: 'all', severity: 0.65, durationDays },
  ];

  const resiliencePolicy = {
    seoul: {
      wfh: 0.35,
      fare: -0.10,
      equity: 0.85,
      share: { safety: 0.25, health: 0.25, transit: 0.26, edu: 0.13, admin: 0.11 },
    },
    nation: {
      balance: 0.65,
      share: { soc: 0.12, health: 0.11, safety: 0.06, industry: 0.15, welfare: 0.36 },
    },
    economy: {
      vat: 0.08,
      rentCapPct: 3.0,
    },
  };

  const metricDefs = [
    { key: 'gridReserveMarginPct', branch: 'climate_energy', labelEn: 'KPX Power-Grid Reserve Margin', unit: 'pp', digits: 2 },
    { key: 'heatUncovered', branch: 'social_problems', labelEn: 'Cooling-Shelter Uncovered Seniors', unit: 'persons', digits: 0 },
    { key: 'seoulHeatIllnessIndex', branch: 'epidemiology_contacts', labelEn: 'Seoul Heat-Illness Index', unit: 'index', digits: 2 },
    { key: 'seoulIliPer1000', branch: 'epidemiology_contacts', labelEn: 'Seoul ILI per 1000', unit: 'per_1000', digits: 2 },
    { key: 'seoulReff', branch: 'epidemiology_contacts', labelEn: 'Seoul SEIR-V R_eff', unit: 'R_eff', digits: 3 },
    { key: 'seoulErSurgeUtilizationPct', branch: 'epidemiology_contacts', labelEn: 'Seoul ER Surge Utilization', unit: 'pp', digits: 2 },
    { key: 'supplyChainResilienceIndex', branch: 'transit_logistics', labelEn: 'Supply-Chain Resilience Index', unit: 'pts', digits: 2 },
    { key: 'freightCostIndex', branch: 'transit_logistics', labelEn: 'Freight Cost Index', unit: 'index', digits: 2 },
    { key: 'nationCpiYoY', branch: 'macro_economy', labelEn: 'National CPI YoY', unit: 'pp', digits: 2 },
    { key: 'vulnerabilityIndex', branch: 'social_problems', labelEn: 'Social Vulnerability Index', unit: 'pts', digits: 2 },
    { key: 'seoulYouthRirPct', branch: 'housing_credit', labelEn: 'Seoul Youth RIR', unit: 'pp', digits: 2 },
    { key: 'nationalTfr', branch: 'demography_sigungu', labelEn: 'National TFR', unit: 'births/woman', digits: 4 },
    { key: 'seoulSat', branch: 'governance_opinion', labelEn: 'Seoul Governance Satisfaction', unit: 'pts', digits: 2 },
  ];

  const series = Object.create(null);
  for (const def of metricDefs) series[def.key] = [];
  const emSeries = Object.create(null);
  const perSeed = [];

  for (const seed of spec.seeds) {
    const res = runCounterfactualExperiment(liveEngine, {
      weeks: evalWeeks,
      seed,
      calibrationMode: spec.calibrationMode,
      control: { shocks: sharedShocks },
      treatment: { shocks: sharedShocks, policy: resiliencePolicy },
    });
    if (!res.ok) return { ok: false, error: res.error || 'E4 experiment failed' };

    const row = {
      seed,
      gridReserveMarginPct: getNested(res, 'ate.climateEnergy.gridReserveMarginPct'),
      heatUncovered: getNested(res, 'ate.socialProblems.heatUncovered'),
      seoulHeatIllnessIndex: getNested(res, 'ate.epidemiology.seoulHeatIllnessIndex'),
      seoulIliPer1000: getNested(res, 'ate.epidemiology.seoulIliPer1000'),
      seoulReff: getNested(res, 'ate.epidemiology.seoulReff'),
      seoulErSurgeUtilizationPct: getNested(res, 'ate.epidemiology.seoulErSurgeUtilizationPct'),
      supplyChainResilienceIndex: getNested(res, 'ate.transitLogistics.supplyChainResilienceIndex'),
      freightCostIndex: getNested(res, 'ate.transitLogistics.freightCostIndex'),
      nationCpiYoY: getNested(res, 'ate.nation.cpiYoY'),
      vulnerabilityIndex: getNested(res, 'ate.socialProblems.vulnerabilityIndex'),
      seoulYouthRirPct: getNested(res, 'ate.housingCredit.seoulYouthRirPct'),
      nationalTfr: getNested(res, 'ate.demography.nationalTfr'),
      seoulSat: getNested(res, 'ate.seoul.sat'),
    };
    for (const def of metricDefs) series[def.key].push(row[def.key]);

    const em = extractEmergenceFromResult(res);
    for (const ek of Object.keys(em)) {
      if (!emSeries[ek]) emSeries[ek] = [];
      emSeries[ek].push(em[ek]);
    }
    if (spec.includePerSeed) perSeed.push(row);
  }

  const metrics = {};
  for (const def of metricDefs) metrics[def.key] = summarizeMultiSeed(series[def.key], def.digits);

  const directional = evaluateDirectionalChecks([
    { metric: 'gridReserveMarginPct', op: '>0' },
    { metric: 'heatUncovered', op: '<0' },
    { metric: 'seoulHeatIllnessIndex', op: '<0' },
    { metric: 'seoulIliPer1000', op: '<0' },
    { metric: 'seoulReff', op: '<0' },
    { metric: 'seoulErSurgeUtilizationPct', op: '<0' },
    { metric: 'supplyChainResilienceIndex', op: '>0' },
    { metric: 'freightCostIndex', op: '<0' },
    { metric: 'nationCpiYoY', op: '<0' },
    { metric: 'vulnerabilityIndex', op: '<0' },
  ], metrics);

  const spilloverRows = buildSpilloverRows('E4_compound_crisis_resilience', [
    metricDefs[8], metricDefs[10], metricDefs[3], metricDefs[0],
    metricDefs[6], metricDefs[9], metricDefs[11], metricDefs[12],
  ], metrics);

  const emergence = {};
  for (const ek of Object.keys(emSeries)) emergence[ek] = summarizeMultiSeed(emSeries[ek], 4).mean;
  emergence.activeBranchesCoupled = spilloverRows.filter(r => Math.abs(r.mean) > 1e-9).length;

  return {
    ok: true,
    id: 'E4_compound_crisis_resilience',
    evalWeeks,
    durationDays,
    matchedRng: true,
    liveMutated: false,
    metrics,
    directional,
    emergence,
    spilloverRows,
    perSeed: spec.includePerSeed ? perSeed : [],
  };
}

export function getPaperProtocolMetadata(opts = {}) {
  let lastSummary = null;
  try {
    if (opts && typeof opts === 'object' && isPlainObj(opts.lastSummary)) {
      lastSummary = opts.lastSummary;
    }
  } catch {
    lastSummary = null;
  }
  const defaultConfigHash = computeEaseConfigHash({
    schema: PAPER_PROTOCOL_SCHEMA,
    version: PAPER_PROTOCOL_VERSION,
    seeds: [...DEFAULT_PAPER_SEEDS],
    weeks: DEFAULT_PAPER_WEEKS,
    calibrationMode: 'off',
    experiments: [...PAPER_EXPERIMENT_IDS],
  });
  return {
    ok: true,
    schema: PAPER_PROTOCOL_SCHEMA,
    version: PAPER_PROTOCOL_VERSION,
    defaultConfigHash,
    defaultSeeds: [...DEFAULT_PAPER_SEEDS],
    seedBounds: [MIN_PAPER_SEEDS, MAX_PAPER_SEEDS],
    defaultWeeks: DEFAULT_PAPER_WEEKS,
    weekBounds: [MIN_PAPER_WEEKS, MAX_PAPER_WEEKS],
    branches: [...PAPER_BRANCH_IDS],
    experiments: PAPER_EXPERIMENTS_CATALOG.map(e => ({
      ...e,
      primaryBranches: [...e.primaryBranches],
    })),
    liveMutated: false,
    matchedRng: true,
    lastRunSummary: lastSummary,
    estimated: true,
    disclaimer: PAPER_PROTOCOL_DISCLAIMER,
  };
}

export function runPaperProtocol(liveEngine, rawSpec = {}) {
  const t0 = Date.now();
  if (!liveEngine || typeof liveEngine.exportCheckpoint !== 'function') {
    return badRequest('valid MacroEngine instance is required');
  }
  const val = validatePaperProtocolSpec(rawSpec);
  if (!val.ok) return badRequest(val.error);
  const spec = val.spec;

  const configHash = computeEaseConfigHash({
    schema: PAPER_PROTOCOL_SCHEMA,
    version: PAPER_PROTOCOL_VERSION,
    seeds: spec.seeds,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    experiments: spec.experiments,
  });

  const runners = {
    E1_seoul_mobility_climate: runE1,
    E2_rate_hike_housing_shield: runE2,
    E3_national_regional_balance: runE3,
    E4_compound_crisis_resilience: runE4,
  };

  const experimentsOut = {};
  const spilloverMatrix = [];
  const emergenceByExperiment = {};
  let totalDirPassed = 0;
  let totalDirChecks = 0;

  for (const expId of spec.experiments) {
    const out = runners[expId](liveEngine, spec);
    if (!out.ok) return badRequest(out.error || `${expId} failed`);
    experimentsOut[expId] = {
      id: out.id,
      evalWeeks: out.evalWeeks,
      ...(out.waveEvalWeeks !== undefined ? { waveEvalWeeks: out.waveEvalWeeks } : {}),
      ...(out.baseRate !== undefined ? { baseRate: out.baseRate, hikedRate: out.hikedRate } : {}),
      ...(out.durationDays !== undefined ? { durationDays: out.durationDays } : {}),
      matchedRng: true,
      liveMutated: false,
      metrics: out.metrics,
      directional: out.directional,
      ...(out.packageGapCheck && { packageGapCheck: out.packageGapCheck }),
      emergence: out.emergence,
      perSeed: out.perSeed,
    };
    for (const row of out.spilloverRows) spilloverMatrix.push(row);
    emergenceByExperiment[expId] = out.emergence;
    totalDirPassed += out.directional.passed;
    totalDirChecks += out.directional.total;
  }

  const expList = Object.values(emergenceByExperiment);
  const meanActiveBranches = expList.length > 0
    ? roundN(expList.reduce((acc, e) => acc + (e.activeBranchesCoupled || 0), 0) / expList.length, 2)
    : 0;
  const maxSeoulSpread = expList.length > 0
    ? roundN(Math.max(...expList.map(e => Math.abs(e.seoul25GuSatSpread || 0))), 4)
    : 0;
  const maxSidoSpread = expList.length > 0
    ? roundN(Math.max(...expList.map(e => Math.abs(e.sido17SatSpread || 0))), 4)
    : 0;

  return {
    ok: true,
    schema: PAPER_PROTOCOL_SCHEMA,
    version: PAPER_PROTOCOL_VERSION,
    configHash,
    seeds: spec.seeds,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    experimentIds: spec.experiments,
    liveMutated: false,
    matchedRng: true,
    allDirectionalChecksPassed: totalDirPassed === totalDirChecks,
    directionalSummary: {
      passed: totalDirPassed,
      total: totalDirChecks,
      passRate: totalDirChecks > 0 ? roundN(totalDirPassed / totalDirChecks, 4) : 1,
    },
    experiments: experimentsOut,
    spilloverMatrix,
    emergenceMetrics: {
      byExperiment: emergenceByExperiment,
      summary: {
        experimentCount: expList.length,
        totalBranchesTracked: PAPER_BRANCH_IDS.length,
        meanActiveBranchesCoupled: meanActiveBranches,
        maxAbsSeoul25GuSatSpread: maxSeoulSpread,
        maxAbsSido17SatSpread: maxSidoSpread,
      },
    },
    durationMs: Date.now() - t0,
    estimated: true,
    disclaimer: PAPER_PROTOCOL_DISCLAIMER,
  };
}
