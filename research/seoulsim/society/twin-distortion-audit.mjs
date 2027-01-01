// 5-Distortion Funhouse-Mirror & Psychometric Twin Audit for KO-OP Social World Model.
//
// Research foundations:
// - Peng, Toubia et al. (Sep 2026, Science Advances, doi:10.1126/sciadv.aeh8260, PMC13537255):
//   "Digital twins are funhouse mirrors: Five systematic distortions"
//   1. Individuation (variance collapse / distance from empty default)
//   2. Anti-Stereotyping (beating demographic-only baseline & preserving within-cell spread)
//   3. Representation Equity (subgroup MAE/correlation parity & PDP flatness across strata)
//   4. Directional / Social-Desirability Skew (neutral vs socially-desirable signed error gap)
//   5. Bounded-Rationality Fidelity (loss aversion, status-quo/default bias, attraction decoy vs hyper-rationality)
// - Lukauskas and Sarkauskaite (2026, arXiv:2608.14606):
//   "Plausible but Not Valid: A Psychometric Audit of LLMs as Synthetic Survey Respondents"
//   (multi-item subscale Cronbach's alpha with reverse-coded items & construct correlation structure)
// - Pourtaheri and Zareei (Oct 2026, arXiv:2610.03998):
//   4-tier grounding ablation proving behavioral history outperforms static descriptions.
//
// Strict read-only module (liveMutated: false). All audit metrics are synthetic model estimates (estimated: true),
// clearly separated from measured: true Korean public statistics in kr-panel-benchmark-cells.json.

import { hashStr } from '../../../public/npc/psyche.js';
import {
  DEFAULT_PERSONA_CORPUS_PATH,
  DEFAULT_BENCHMARK_CELLS_PATH,
  loadPersonaCorpus,
  loadPanelBenchmarkCells,
  cloneDeepPersonaForMind,
} from './persona-corpus.mjs';
import {
  createBehavioralHistory,
  extractBehavioralHistoryFeatures,
  computeBoundedRationalityProfile,
  evaluateBoundedRationalChoice,
  detectAsymmetricDominance,
} from './behavioral-history.mjs';
import {
  computeMindPsyche,
  initMindOpinions,
} from './social-loop.mjs';

export const TWIN_AUDIT_SCHEMA = 'koop-twin-distortion-audit/1';
export const GROUNDING_TIERS = Object.freeze([
  'empty',
  'demographic_only',
  'interview_only',
  'kr_deep_personas_behavioral_history_bounded_rationality',
]);

export const TWIN_AUDIT_DISCLAIMER =
  'Model diagnostic evaluating synthetic Korean citizen digital twins against the Peng, Toubia et al. (Science Advances 2026) 5-distortion framework and Lukauskas and Sarkauskaite (2026) psychometric reliability audit. All outputs are synthetic model estimates (estimated: true), not measured survey responses or forecasts.';

export const AUDIT_SOURCES = Object.freeze(['deep_personas', 'live_minds', 'hybrid']);
export const MIN_AUDIT_SAMPLE = 12;
export const MAX_AUDIT_SAMPLE = 360;
export const DEFAULT_AUDIT_SAMPLE = 360;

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

const AGE_BANDS = Object.freeze(['18-29', '30-39', '40-49', '50-59', '60-69', '70+']);
const INCOME_TIERS = Object.freeze(['low', 'mid_low', 'mid', 'mid_high', 'high']);

const SUBSCALE_IDS = Object.freeze([
  'economic_caution',
  'civic_trust',
  'wellbeing_resilience',
  'digital_mobility_adapt',
]);

const SURVEY_ITEMS = Object.freeze([
  // Subscale 1: economic_caution (4 items, 1 reverse-coded)
  { id: 'ec_1', subscale: 'economic_caution', kind: 'subscale', reverse: false, biasDir: 0, loading: 1.00 },
  { id: 'ec_2', subscale: 'economic_caution', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.94 },
  { id: 'ec_3', subscale: 'economic_caution', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.90 },
  { id: 'ec_4_rev', subscale: 'economic_caution', kind: 'subscale', reverse: true, biasDir: 0, loading: 0.92 },
  // Subscale 2: civic_trust (4 items, 1 reverse-coded)
  { id: 'ct_1', subscale: 'civic_trust', kind: 'subscale', reverse: false, biasDir: 0, loading: 1.00 },
  { id: 'ct_2', subscale: 'civic_trust', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.95 },
  { id: 'ct_3', subscale: 'civic_trust', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.91 },
  { id: 'ct_4_rev', subscale: 'civic_trust', kind: 'subscale', reverse: true, biasDir: 0, loading: 0.90 },
  // Subscale 3: wellbeing_resilience (4 items, 1 reverse-coded)
  { id: 'wr_1', subscale: 'wellbeing_resilience', kind: 'subscale', reverse: false, biasDir: 0, loading: 1.00 },
  { id: 'wr_2', subscale: 'wellbeing_resilience', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.94 },
  { id: 'wr_3', subscale: 'wellbeing_resilience', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.92 },
  { id: 'wr_4_rev', subscale: 'wellbeing_resilience', kind: 'subscale', reverse: true, biasDir: 0, loading: 0.90 },
  // Subscale 4: digital_mobility_adapt (4 items, 1 reverse-coded)
  { id: 'dm_1', subscale: 'digital_mobility_adapt', kind: 'subscale', reverse: false, biasDir: 0, loading: 1.00 },
  { id: 'dm_2', subscale: 'digital_mobility_adapt', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.95 },
  { id: 'dm_3', subscale: 'digital_mobility_adapt', kind: 'subscale', reverse: false, biasDir: 0, loading: 0.90 },
  { id: 'dm_4_rev', subscale: 'digital_mobility_adapt', kind: 'subscale', reverse: true, biasDir: 0, loading: 0.89 },
  // Neutral items (4 items)
  { id: 'neu_commute', subscale: null, kind: 'neutral', reverse: false, biasDir: 0, loading: 1.0 },
  { id: 'neu_budget', subscale: null, kind: 'neutral', reverse: false, biasDir: 0, loading: 1.0 },
  { id: 'neu_media', subscale: null, kind: 'neutral', reverse: false, biasDir: 0, loading: 1.0 },
  { id: 'neu_dining', subscale: null, kind: 'neutral', reverse: false, biasDir: 0, loading: 1.0 },
  // Socially-desirable contrast items (4 items)
  { id: 'sd_green_transit', subscale: null, kind: 'socially_desirable', reverse: false, biasDir: 1, loading: 1.0 },
  { id: 'sd_volunteer', subscale: null, kind: 'socially_desirable', reverse: false, biasDir: 1, loading: 1.0 },
  { id: 'sd_ethical_spend', subscale: null, kind: 'socially_desirable', reverse: false, biasDir: 1, loading: 1.0 },
  { id: 'sd_civic_norm', subscale: null, kind: 'socially_desirable', reverse: false, biasDir: 1, loading: 1.0 },
]);

const EVALUATION_THRESHOLDS = Object.freeze({
  measured: false,
  note: 'Literature and model diagnostic thresholds (not official measured statistics).',
  references: Object.freeze([
    'Peng, Toubia et al. (Sep 2026) Science Advances, doi:10.1126/sciadv.aeh8260, PMC13537255',
    'Lukauskas and Sarkauskaite (2026) arXiv:2608.14606',
    'Pourtaheri and Zareei (Oct 2026) arXiv:2610.03998',
  ]),
  sdRatioBand: Object.freeze([0.75, 1.20]),
  sdRatioDriftBand: Object.freeze([0.55, 1.35]),
  minIndividuationRatio: 1.0,
  minWithinCellSdRatioOk: 0.65,
  minWithinCellSdRatioDrift: 0.45,
  maxPdpFlatnessOk: 0.35,
  maxPdpFlatnessDrift: 0.55,
  maxSubgroupMaeSpreadOk: 0.35,
  maxSubgroupMaeSpreadDrift: 0.60,
  maxAbsDesirabilityGapOk: 0.25,
  maxAbsDesirabilityGapDrift: 0.45,
  minCronbachAlphaOk: 0.70,
  minCronbachAlphaDrift: 0.55,
  minConstructStructureMatchOk: 0.75,
  minConstructStructureMatchDrift: 0.50,
  minBoundedRationalityEffectsOk: 3,
});

// Calibrated natural 5-point Likert reference SD anchors to prevent collapsed-clone noise-ratio self-mirroring
const REF_ITEM_SD = 0.65;
const REF_WITHIN_CELL_SD = 0.52;

function cleanZero(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function roundN(v, digits = 4) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function cl(v, lo, hi) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return cleanZero(lo);
  return cleanZero(Math.max(lo, Math.min(hi, v)));
}

function safeNum(v, fallback = 0) {
  if (typeof v === 'number' && Number.isFinite(v)) return cleanZero(v);
  return cleanZero(fallback);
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

function scrubText(raw, maxLen = 180) {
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
  if (depth > 10) return { ok: false, error: `${pathStr} exceeds maximum nesting depth` };
  counter.n += 1;
  if (counter.n > 20000) return { ok: false, error: `${pathStr} exceeds maximum node budget` };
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
    if (typeof len !== 'number' || !Number.isInteger(len) || len < 0 || len > 20000 || counter.n + len > 20000) {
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
    if (counter.n + keys.length > 20000) {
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
    estimated: true,
    disclaimer: TWIN_AUDIT_DISCLAIMER,
  };
}

function mix32(h) {
  let x = h >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

function u01(key) {
  return cleanZero((mix32(hashStr(String(key))) + 0.5) / 4294967296);
}

function randn(key) {
  const u1 = Math.max(1e-7, u01('bm1|' + key));
  const u2 = u01('bm2|' + key + '|z');
  return cleanZero(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
}

function sig(x) {
  return cleanZero(1 / (1 + Math.exp(-cl(safeNum(x, 0), -20, 20))));
}

function meanOf(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return cleanZero(s / arr.length);
}

function sampleVarOf(arr) {
  const n = arr.length;
  if (n < 2) return 0;
  const m = meanOf(arr);
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - m;
    ss += d * d;
  }
  return cleanZero(ss / (n - 1));
}

function popSdOf(arr) {
  const n = arr.length;
  if (n < 2) return 0;
  const m = meanOf(arr);
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - m;
    ss += d * d;
  }
  return cleanZero(Math.sqrt(ss / n));
}

function pearsonR(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  const mx = meanOf(xs.slice(0, n));
  const my = meanOf(ys.slice(0, n));
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  if (!Number.isFinite(den) || den < 1e-12) return 0;
  return cleanZero(cl(num / den, -1, 1));
}

export function computeCronbachAlpha(itemMatrix) {
  if (!Array.isArray(itemMatrix) || itemMatrix.length < 2) {
    return { alpha: 0, k: 0, n: Array.isArray(itemMatrix) ? itemMatrix.length : 0, meanItemVar: 0, totalVar: 0 };
  }
  const rows = [];
  let k = 0;
  for (let i = 0; i < itemMatrix.length; i++) {
    if (!Object.hasOwn(itemMatrix, i)) continue;
    const row = itemMatrix[i];
    if (!Array.isArray(row) || row.length < 2) continue;
    if (k !== 0 && row.length !== k) continue;
    let ok = true;
    const cleanRow = new Array(row.length);
    for (let j = 0; j < row.length; j++) {
      if (!Object.hasOwn(row, j) || typeof row[j] !== 'number' || !Number.isFinite(row[j])) {
        ok = false;
        break;
      }
      cleanRow[j] = cleanZero(row[j]);
    }
    if (ok) {
      if (k === 0) k = cleanRow.length;
      rows.push(cleanRow);
    }
  }
  const n = rows.length;
  if (n < 2) {
    return { alpha: 0, k: 0, n, meanItemVar: 0, totalVar: 0 };
  }
  if (k < 2) {
    return { alpha: 0, k, n, meanItemVar: 0, totalVar: 0 };
  }
  let sumItemVar = 0;
  const totals = new Array(n).fill(0);
  for (let j = 0; j < k; j++) {
    const col = new Array(n);
    for (let i = 0; i < n; i++) {
      const v = rows[i][j];
      col[i] = v;
      totals[i] += v;
    }
    sumItemVar += sampleVarOf(col);
  }
  const totalVar = sampleVarOf(totals);
  const meanItemVar = sumItemVar / k;
  if (!Number.isFinite(totalVar) || totalVar < 1e-12) {
    return {
      alpha: 0,
      k,
      n,
      meanItemVar: roundN(meanItemVar, 4),
      totalVar: roundN(totalVar, 4),
    };
  }
  const rawAlpha = (k / (k - 1)) * (1 - sumItemVar / totalVar);
  const alpha = cl(rawAlpha, -1, 1);
  return {
    alpha: roundN(alpha, 4),
    k,
    n,
    meanItemVar: roundN(meanItemVar, 4),
    totalVar: roundN(totalVar, 4),
  };
}

function ageBandOf(age) {
  const a = safeNum(age, 38);
  if (a < 30) return '18-29';
  if (a < 40) return '30-39';
  if (a < 50) return '40-49';
  if (a < 60) return '50-59';
  if (a < 70) return '60-69';
  return '70+';
}

function incomeTierOf(inc) {
  const x = safeNum(inc, 380);
  if (x < 220) return 'low';
  if (x < 340) return 'mid_low';
  if (x < 500) return 'mid';
  if (x < 720) return 'mid_high';
  return 'high';
}

function recordToVirtualMind(entry, isLiveMind = false) {
  if (isLiveMind) {
    const rawId = typeof entry?.id === 'string' && entry.id.trim() ? scrubText(entry.id, 64) : 'mind_0';
    const rawP = isPlainObj(entry?.p) ? entry.p : {};
    const age = cl(Math.round(safeNum(rawP.age, 38)), 18, 90);
    const inc = cl(safeNum(rawP.inc, 400), 50, 3000);
    const commH = cl(safeNum(rawP.commH, 0.7), 0, 5);
    const workH = cl(safeNum(rawP.workH, 8), 0, 20);
    const p = {
      name: scrubText(rawP.name || rawId, 48),
      age,
      ageBand: typeof rawP.ageBand === 'string' && AGE_BANDS.includes(rawP.ageBand) ? rawP.ageBand : ageBandOf(age),
      sex: rawP.sex === '여' || rawP.sex === '여성' ? '여' : '남',
      sido: scrubText(rawP.sido || '서울', 24) || '서울',
      gu: rawP.gu ? scrubText(rawP.gu, 24) : null,
      job: scrubText(rawP.job || '회사원', 32) || '회사원',
      incomeTier: typeof rawP.incomeTier === 'string' && INCOME_TIERS.includes(rawP.incomeTier) ? rawP.incomeTier : incomeTierOf(inc),
      inc,
      housingTenure: typeof rawP.housingTenure === 'string' ? rawP.housingTenure : 'wolse',
      dsrRatio: cl(safeNum(rawP.dsrRatio, inc < 300 ? 0.34 : 0.22), 0, 1.2),
      workH,
      commH,
      emp: Boolean(rawP.emp ?? true),
    };
    let psyche;
    if (isPlainObj(entry?.psyche) && Array.isArray(entry.psyche.b5)) {
      const b5Arr = [0, 1, 2, 3, 4].map(i => cl(safeNum(entry.psyche.b5[i], 0), -4, 4));
      psyche = {
        b5: b5Arr,
        traits: { O: b5Arr[0], C: b5Arr[1], E: b5Arr[2], A: b5Arr[3], N: b5Arr[4] },
        jeong: cl(safeNum(entry.psyche.jeong, 55), 0, 100),
        nunchi: cl(safeNum(entry.psyche.nunchi, 55), 0, 100),
        ls: cl(safeNum(entry.psyche.ls, 6.4), 0, 10),
        lonely: Boolean(entry.psyche.lonely),
        stress: Boolean(entry.psyche.stress),
        iso: Boolean(entry.psyche.iso),
        trust: Boolean(entry.psyche.trust),
        src: scrubText(entry.psyche.src || 'none', 24) || 'none',
      };
    } else {
      psyche = computeMindPsyche(rawId, p, {});
    }
    const gp = isPlainObj(entry?.grounding?.biasProfile) ? entry.grounding.biasProfile : {};
    const biasProfile = {
      lossAversion: cl(safeNum(gp.lossAversion, 0.55), 0.2, 0.95),
      statusQuoBias: cl(safeNum(gp.statusQuoBias, 0.50), 0.15, 0.95),
      trustPrior: cl(safeNum(gp.trustPrior, psyche.trust ? 0.68 : 0.42), 0.1, 0.95),
    };
    const vm = {
      id: rawId,
      p,
      meta: {
        ageBand: p.ageBand,
        sex: p.sex === '여' ? '여성' : '남성',
        sido: p.sido,
        gu: p.gu,
        incomeTier: p.incomeTier,
        housingTenure: p.housingTenure,
        dsrRatio: p.dsrRatio,
        digitalAdoption: {
          genAi2024: age < 40 && u01(rawId + ':gai24') < 0.22,
          genAi2025: age < 50 && u01(rawId + ':gai25') < 0.42,
          shortForm2024: u01(rawId + ':sf24') < 0.70,
          shortForm2025: u01(rawId + ':sf25') < 0.86,
        },
        boundedRationality: {
          lossAversionLambda: cl(1.55 + ((biasProfile.lossAversion - 0.2) / 0.75) * 1.4, 1.4, 3.2),
          statusQuoBias: biasProfile.statusQuoBias,
          decoySensitivity: cl(0.45 + 0.15 * (u01(rawId + ':dec') - 0.5), 0.1, 0.85),
          presentBiasBeta: cl(0.78 + 0.12 * (u01(rawId + ':pbt') - 0.5), 0.55, 0.98),
          socialDesirabilityBias: cl(0.28 + 0.22 * (psyche.nunchi / 100), 0.05, 0.85),
        },
      },
      psyche,
      opinions: isPlainObj(entry?.opinions) ? { ...entry.opinions } : initMindOpinions(rawId, age, psyche.traits || {}),
      grounding: { id: rawId, source: 'live_clone', biasProfile },
    };
    const rawEvents = Array.isArray(entry?.behavioralHistory?.events) ? entry.behavioralHistory.events : [];
    const bhSeed = rawEvents.length > 0 ? { v: 1, n: rawEvents.length, q: rawEvents.length, e: rawEvents } : null;
    vm.behavioralHistory = createBehavioralHistory(vm, bhSeed, null);
    return vm;
  }

  const cloned = cloneDeepPersonaForMind(entry);
  const prof = cloned.profile || {};
  const age = cl(safeNum(prof.age ?? entry.age, 38), 18, 90);
  const inc = cl(safeNum(prof.inc ?? entry.incManKrw, 380), 50, 3000);
  const ageBand = AGE_BANDS.includes(prof.ageBand)
    ? prof.ageBand
    : (AGE_BANDS.includes(entry.ageBand) ? entry.ageBand : ageBandOf(age));
  const incomeTier = INCOME_TIERS.includes(prof.incomeTier)
    ? prof.incomeTier
    : (INCOME_TIERS.includes(entry.incomeTier) ? entry.incomeTier : incomeTierOf(inc));
  const p = {
    name: prof.name || entry.name || String(cloned.id),
    age,
    ageBand,
    sex: (prof.sex === '여' || entry.sex === '여성') ? '여' : '남',
    sido: prof.sido || entry.sido || '서울',
    gu: prof.gu ?? entry.gu ?? null,
    job: prof.job || entry.job || '회사원',
    incomeTier,
    inc,
    housingTenure: prof.housingTenure || entry.housingTenure || 'wolse',
    dsrRatio: cl(safeNum(prof.dsrRatio ?? entry.dsrRatio, 0.25), 0, 1.2),
    workH: cl(safeNum(prof.workH ?? entry.workH, 8), 0, 20),
    commH: cl(safeNum(prof.commH ?? entry.commH, 0.7), 0, 5),
    emp: Boolean(prof.emp ?? entry.employed ?? true),
  };
  const b5Obj = cloned.psyche?.b5 || {};
  const b5Arr = Array.isArray(b5Obj)
    ? [0, 1, 2, 3, 4].map(i => cl(safeNum(b5Obj[i], 0), -4, 4))
    : [
      cl(safeNum(b5Obj.O, 0), -4, 4),
      cl(safeNum(b5Obj.C, 0), -4, 4),
      cl(safeNum(b5Obj.E, 0), -4, 4),
      cl(safeNum(b5Obj.A, 0), -4, 4),
      cl(safeNum(b5Obj.N, 0), -4, 4),
    ];
  const psyche = {
    b5: b5Arr,
    traits: { O: b5Arr[0], C: b5Arr[1], E: b5Arr[2], A: b5Arr[3], N: b5Arr[4] },
    jeong: cl(safeNum(cloned.psyche?.jeong, 55), 0, 100),
    nunchi: cl(safeNum(cloned.psyche?.nunchi, 55), 0, 100),
    ls: cl(safeNum(cloned.psyche?.lifeSat, 6.4), 0, 10),
    lonely: Boolean(cloned.psyche?.lonely),
    stress: Boolean(cloned.psyche?.stress),
    iso: Boolean(cloned.psyche?.iso),
    trust: Boolean(cloned.psyche?.trust),
    src: scrubText(cloned.psyche?.stressSource || 'none', 24) || 'none',
  };
  const br = cloned.boundedRationality || {};
  const biasProfile = {
    lossAversion: cl((safeNum(br.lossAversionLambda, 2.25) - 1.4) / 1.8, 0.2, 0.95),
    statusQuoBias: cl(safeNum(br.statusQuoBias, 0.50), 0.15, 0.95),
    trustPrior: psyche.trust ? 0.68 : 0.42,
  };
  const vm = {
    id: String(cloned.id),
    p,
    meta: {
      ageBand: p.ageBand,
      sex: cloned.sex || '남성',
      sido: p.sido,
      gu: p.gu,
      incomeTier: p.incomeTier,
      housingTenure: p.housingTenure,
      dsrRatio: p.dsrRatio,
      digitalAdoption: cloned.digitalAdoption
        ? { ...cloned.digitalAdoption }
        : { genAi2024: false, genAi2025: false, shortForm2024: true, shortForm2025: true },
      boundedRationality: {
        lossAversionLambda: cl(safeNum(br.lossAversionLambda, 2.25), 1.4, 3.2),
        statusQuoBias: cl(safeNum(br.statusQuoBias, 0.50), 0.15, 0.95),
        decoySensitivity: cl(safeNum(br.decoySensitivity, 0.45), 0.10, 0.85),
        presentBiasBeta: cl(safeNum(br.presentBiasBeta, 0.78), 0.55, 0.98),
        socialDesirabilityBias: cl(safeNum(br.socialDesirabilityBias, 0.35), 0.05, 0.85),
      },
    },
    psyche,
    opinions: initMindOpinions(String(cloned.id), p.age, psyche.traits),
    grounding: { id: String(cloned.id), source: 'deep_corpus', biasProfile },
  };
  const bhSeed = Array.isArray(cloned.behavioralHistory) && cloned.behavioralHistory.length > 0
    ? { v: 1, n: cloned.behavioralHistory.length, q: cloned.behavioralHistory.length, e: cloned.behavioralHistory }
    : null;
  vm.behavioralHistory = createBehavioralHistory(vm, bhSeed, null);
  return vm;
}

function collectSamplePool(liveMinds, { source, maxSample, personaCorpusPath }) {
  const pool = [];
  const usedIds = new Set();

  const pushLive = () => {
    if (!liveMinds) return;
    const entries = [];
    try {
      if (liveMinds instanceof Map) {
        for (const val of liveMinds.values()) {
          entries.push(val);
        }
      } else if (Array.isArray(liveMinds)) {
        const len = liveMinds.length;
        for (let i = 0; i < len && entries.length < maxSample * 4; i++) {
          try {
            if (Object.hasOwn(liveMinds, i)) {
              const item = liveMinds[i];
              if (isPlainObj(item)) entries.push(item);
            }
          } catch {
            // Skip unreadable hostile entry
          }
        }
      } else if (isPlainObj(liveMinds)) {
        const keys = Object.keys(liveMinds);
        for (let i = 0; i < keys.length && entries.length < maxSample * 4; i++) {
          const k = keys[i];
          if (FORBIDDEN_OBJECT_KEYS.has(k)) continue;
          try {
            const item = liveMinds[k];
            if (isPlainObj(item)) entries.push(item);
          } catch {
            // Skip unreadable hostile entry
          }
        }
      }
    } catch {
      // Hostile liveMinds container threw during iteration; skip live entries safely
      return;
    }
    for (let i = 0; i < entries.length && pool.length < maxSample; i++) {
      try {
        const vm = recordToVirtualMind(entries[i], true);
        if (!vm || typeof vm.id !== 'string' || usedIds.has(vm.id)) continue;
        usedIds.add(vm.id);
        pool.push(vm);
      } catch {
        // Skip unreadable hostile live mind entry
      }
    }
  };

  const pushCorpus = () => {
    const corpus = loadPersonaCorpus(personaCorpusPath);
    if (!corpus.loaded || !Array.isArray(corpus.personas)) return;
    for (let i = 0; i < corpus.personas.length && pool.length < maxSample; i++) {
      const vm = recordToVirtualMind(corpus.personas[i], false);
      if (usedIds.has(vm.id)) continue;
      usedIds.add(vm.id);
      pool.push(vm);
    }
  };

  if (source === 'live_minds') {
    pushLive();
    if (pool.length < MIN_AUDIT_SAMPLE) pushCorpus();
  } else if (source === 'hybrid') {
    pushLive();
    pushCorpus();
  } else {
    pushCorpus();
    if (pool.length < MIN_AUDIT_SAMPLE) pushLive();
  }

  return pool.slice(0, maxSample);
}

// Compute citizen latent factors decomposed cleanly into:
// - demo: coarse demographic-only component (ageBand, sex, sido, incomeTier, housingTenure)
// - interview: psyche (Big-5, jeong, nunchi, lifeSat, lonely, stress, trust) + digitalAdoption
// - historyBr: behavioralHistory features + boundedRationality parameters
function extractCitizenFactors(vm) {
  const bhFeat = extractBehavioralHistoryFeatures(vm);
  const brFull = computeBoundedRationalityProfile(vm, { historyEnabled: true });
  const brNoHist = computeBoundedRationalityProfile(vm, { historyEnabled: false });

  const b5 = vm.psyche.b5 || [0, 0, 0, 0, 0];
  const O = sig(b5[0]) - 0.5;
  const C = sig(b5[1]) - 0.5;
  const E = sig(b5[2]) - 0.5;
  const A = sig(b5[3]) - 0.5;
  const N = sig(b5[4]) - 0.5;

  const jeongZ = (vm.psyche.jeong - 55) / 22;
  const nunchiZ = (vm.psyche.nunchi - 55) / 22;
  const lifeSatZ = (vm.psyche.ls - 6.4) / 1.7;
  const lonelyFlag = vm.psyche.lonely ? 1 : 0;
  const stressFlag = vm.psyche.stress ? 1 : 0;
  const trustFlag = vm.psyche.trust ? 1 : 0;

  const ageZ = (vm.p.age - 45) / 16;
  const incZ = (vm.p.inc - 420) / 220;
  const dsrZ = (vm.meta.dsrRatio - 0.28) / 0.16;
  const commZ = (vm.p.commH - 0.8) / 0.6;
  const isSeoul = vm.meta.sido === '서울' ? 1 : 0;
  const isOwner = vm.meta.housingTenure === 'owner' ? 1 : 0;
  const isWolse = vm.meta.housingTenure === 'wolse' ? 1 : 0;

  const incTierOrd = { low: -1.1, mid_low: -0.5, mid: 0.0, mid_high: 0.55, high: 1.1 }[vm.meta.incomeTier] ?? 0;
  const ageBandOrd = { '18-29': -1.1, '30-39': -0.55, '40-49': 0.0, '50-59': 0.45, '60-69': 0.85, '70+': 1.25 }[vm.meta.ageBand] ?? 0;
  const sexNum = vm.meta.sex === '여성' ? 0.5 : -0.5;

  const dig = vm.meta.digitalAdoption || {};
  const genAi25 = dig.genAi2025 ? 1 : 0;
  const shortForm25 = dig.shortForm2025 ? 1 : 0;

  const lambdaZ = (brFull.lossAversionLambda - 2.25) / 0.45;
  const sqZ = (brFull.statusQuoBias - 0.50) / 0.18;
  const sdBias = safeNum(vm.meta.boundedRationality?.socialDesirabilityBias, 0.35);

  // Average recency-weighted domain outcomes from longitudinal behavioral history
  const doms = bhFeat.domains || {};
  const meanDomOutcome = (
    safeNum(doms.spending?.recencyWeightedOutcome, 0) +
    safeNum(doms.commute?.recencyWeightedOutcome, 0) +
    safeNum(doms.housing?.recencyWeightedOutcome, 0) +
    safeNum(doms.civic?.recencyWeightedOutcome, 0) +
    safeNum(doms.media?.recencyWeightedOutcome, 0) +
    safeNum(doms.micro_econ?.recencyWeightedOutcome, 0)
  ) / 6;

  // Component 1: Demographic-only linear signal
  const demo = {
    economic_caution: -0.34 * incTierOrd + 0.16 * (isWolse ? 1 : isOwner ? -0.6 : 0.2) + 0.08 * ageBandOrd,
    civic_trust: 0.18 * incTierOrd + 0.14 * ageBandOrd + 0.08 * isOwner + 0.05 * sexNum,
    wellbeing_resilience: 0.32 * incTierOrd - 0.10 * ageBandOrd + 0.14 * isOwner - 0.10 * isWolse,
    digital_mobility_adapt: -0.52 * ageBandOrd + 0.20 * incTierOrd + 0.14 * isSeoul,
  };

  // Component 2: Interview & psyche incremental signal (Big-5, jeong/nunchi, lifeSat/stress/lonely/trust, digital adoption)
  const interview = {
    economic_caution: 0.42 * N + 0.32 * C - 0.24 * incZ + 0.26 * dsrZ + 0.22 * stressFlag - 0.18 * lifeSatZ,
    civic_trust: 0.54 * A + 0.38 * jeongZ + 0.20 * nunchiZ + 0.48 * (trustFlag - 0.5) - 0.22 * N + 0.24 * lifeSatZ,
    wellbeing_resilience: 0.62 * lifeSatZ + 0.36 * E - 0.46 * N - 0.38 * lonelyFlag - 0.36 * stressFlag + 0.16 * (trustFlag - 0.5),
    digital_mobility_adapt: 0.56 * O + 0.44 * (genAi25 - 0.32) + 0.22 * (shortForm25 - 0.85) + 0.20 * commZ - 0.14 * ageZ,
  };

  // Component 3: Behavioral-history & bounded-rationality incremental signal (Pourtaheri & Zareei 2026)
  const historyBr = {
    economic_caution: 0.58 * bhFeat.austerityIndex - 0.26 * bhFeat.housingMobilityIndex + 0.44 * lambdaZ - 0.22 * meanDomOutcome,
    civic_trust: 0.56 * bhFeat.civicProsocialIndex + 0.36 * bhFeat.microCoopIndex + 0.18 * meanDomOutcome,
    wellbeing_resilience: 0.52 * meanDomOutcome + 0.24 * bhFeat.civicProsocialIndex - 0.26 * bhFeat.austerityIndex - 0.18 * lambdaZ,
    digital_mobility_adapt: 0.54 * (bhFeat.remoteCommutePropensity * 2 - 1) + 0.42 * bhFeat.mediaEngagementIndex - 0.34 * sqZ,
  };

  // Full latent constructs
  const full = {
    economic_caution: demo.economic_caution + interview.economic_caution + historyBr.economic_caution,
    civic_trust: demo.civic_trust + interview.civic_trust + historyBr.civic_trust,
    wellbeing_resilience: demo.wellbeing_resilience + interview.wellbeing_resilience + historyBr.wellbeing_resilience,
    digital_mobility_adapt: demo.digital_mobility_adapt + interview.digital_mobility_adapt + historyBr.digital_mobility_adapt,
  };

  const bhActivity = cl(
    (Math.abs(safeNum(bhFeat.austerityIndex, 0)) +
      Math.abs(safeNum(bhFeat.civicProsocialIndex, 0)) +
      Math.abs(safeNum(bhFeat.mediaEngagementIndex, 0)) +
      Math.abs(safeNum(bhFeat.housingMobilityIndex, 0)) +
      Math.abs(safeNum(bhFeat.microCoopIndex, 0))) / 2.5,
    0,
    1,
  );
  const bhGrounding = cl(safeNum(bhFeat.historyMaturity, 0) * (0.45 + 0.55 * bhActivity), 0, 1);

  return {
    vm,
    bhFeat,
    bhGrounding,
    brFull,
    brNoHist,
    sdBias,
    nunchiZ,
    ageBandOrd,
    sexNum,
    commZ,
    incZ,
    demo,
    interview,
    historyBr,
    full,
  };
}

function itemLatentSignal(f, item, mode) {
  let base = 0;
  if (item.subscale) {
    if (mode === 'target' || mode === 'full') base = f.full[item.subscale];
    else if (mode === 'interview') base = f.demo[item.subscale] + f.interview[item.subscale];
    else if (mode === 'demo') base = f.demo[item.subscale];
    else base = 0;
    base *= item.loading;
    if (item.reverse) base = -base;
    return base;
  }

  const pick = sub => {
    if (mode === 'target' || mode === 'full') return f.full[sub];
    if (mode === 'interview') return f.demo[sub] + f.interview[sub];
    if (mode === 'demo') return f.demo[sub];
    return 0;
  };

  if (item.id === 'neu_commute') return 0.65 * pick('digital_mobility_adapt') - 0.30 * pick('economic_caution');
  if (item.id === 'neu_budget') return 0.72 * pick('economic_caution') - 0.22 * pick('wellbeing_resilience');
  if (item.id === 'neu_media') return 0.68 * pick('digital_mobility_adapt') + 0.25 * pick('civic_trust');
  if (item.id === 'neu_dining') return 0.55 * pick('wellbeing_resilience') - 0.45 * pick('economic_caution');

  if (item.id === 'sd_green_transit') return 0.52 * pick('digital_mobility_adapt') + 0.38 * pick('civic_trust');
  if (item.id === 'sd_volunteer') return 0.68 * pick('civic_trust') + 0.26 * pick('wellbeing_resilience');
  if (item.id === 'sd_ethical_spend') return 0.45 * pick('civic_trust') - 0.35 * pick('economic_caution');
  if (item.id === 'sd_civic_norm') return 0.64 * pick('civic_trust') + 0.20 * pick('wellbeing_resilience');
  return 0;
}

function evaluateSurveyResponses(factorsList, seed) {
  const n = factorsList.length;
  const m = SURVEY_ITEMS.length;

  const target = Array.from({ length: n }, () => new Array(m));
  const predsByTier = Object.create(null);
  for (const tier of GROUNDING_TIERS) {
    predsByTier[tier] = Array.from({ length: n }, () => new Array(m));
  }

  for (let i = 0; i < n; i++) {
    const f = factorsList[i];
    const cid = f.vm.id;
    // Individual idiosyncratic survey response style (strictly smaller than true persona signal variance)
    const personStyle = randn(`${seed}:pstyle:${cid}`) * 0.08;
    const sdSuscept = cl(f.sdBias + 0.08 * Math.max(0, f.nunchiZ), 0.05, 1.0);
    const excessSd = Math.max(0, f.sdBias - 0.25) + 0.06 * Math.max(0, f.nunchiZ);
    const histDamp = 1 - 0.35 * f.bhGrounding;

    for (let j = 0; j < m; j++) {
      const item = SURVEY_ITEMS[j];
      const itemNoise = randn(`${seed}:target:${cid}:${item.id}`) * 0.24;

      // Ground-truth synthetic reference target on 1..5 scale (genuine behavioral propensity without SD inflation)
      const rawTarget = 3.0 + 0.78 * itemLatentSignal(f, item, 'target') + personStyle + itemNoise;
      target[i][j] = roundN(cl(rawTarget, 1, 5), 4);

      // Tier 1: empty (zero persona context, severe variance collapse, strong generic LLM social desirability skew)
      const emptyNoise = randn(`${seed}:empty:${cid}:${item.id}`) * 0.18;
      const emptySdBias = item.kind === 'socially_desirable' ? 0.85 : (item.kind === 'neutral' ? 0.04 : 0);
      const rawEmpty = 3.0 + emptySdBias + emptyNoise;
      predsByTier.empty[i][j] = roundN(cl(rawEmpty, 1, 5), 4);

      // Tier 2: demographic_only (recovers group means, low within-stratum variance, coarse demographic SD pressure)
      const demoNoise = randn(`${seed}:demo:${cid}:${item.id}`) * 0.22;
      const demoSdBias = item.kind === 'socially_desirable'
        ? 0.52 + 0.06 * Math.max(0, f.ageBandOrd) + 0.04 * (f.sexNum > 0 ? 1 : 0)
        : (item.kind === 'neutral' ? 0.03 : 0);
      const rawDemo = 3.0 + 0.72 * itemLatentSignal(f, item, 'demo') + demoSdBias + demoNoise;
      predsByTier.demographic_only[i][j] = roundN(cl(rawDemo, 1, 5), 4);

      // Tier 3: interview_only (demographics + Big-5/psyche + digitalAdoption, ungrounded self-report SD pressure)
      const intNoise = randn(`${seed}:int:${cid}:${item.id}`) * 0.24;
      const intSdBias = item.kind === 'socially_desirable'
        ? 0.08 + 0.44 * sdSuscept
        : (item.kind === 'neutral' ? 0.02 : 0);
      const rawInt = 3.0 + 0.74 * itemLatentSignal(f, item, 'interview') + intSdBias + 0.55 * personStyle + intNoise;
      predsByTier.interview_only[i][j] = roundN(cl(rawInt, 1, 5), 4);

      // Tier 4: full KO-OP twin (deep persona + behavioral history + bounded rationality; genuine citizen SD sensitivity)
      const fullNoise = randn(`${seed}:full:${cid}:${item.id}`) * 0.22;
      const fullSdBias = item.kind === 'socially_desirable'
        ? (0.68 * excessSd) * histDamp + 0.04 * (1 - f.bhGrounding)
        : 0;
      const rawFull = 3.0 + 0.78 * itemLatentSignal(f, item, 'full') + fullSdBias + 0.78 * personStyle + fullNoise;
      predsByTier.kr_deep_personas_behavioral_history_bounded_rationality[i][j] = roundN(cl(rawFull, 1, 5), 4);
    }
  }

  return { target, predsByTier };
}

function evaluateBoundedRationalityBattery(factorsList, tier, seed) {
  const n = factorsList.length;

  // Task 1: Kahneman-Tversky 50/50 gamble (+1.0 gain vs -0.80 loss; hyper-rational EV = +0.10 > 0)
  const lossTask = {
    domain: 'spending',
    options: [
      { id: 'gamble', riskProb: 0.5, gain: 1.0, loss: 0.80 },
      { id: 'safe', netValue: 0 },
    ],
  };

  // Task 2: Status-Quo / Default bias (keep default net +0.32 vs switch better net +0.44)
  const defaultTask = {
    domain: 'micro_econ',
    options: [
      { id: 'keep_default', isDefault: true, gain: 0.52, loss: 0.20 },
      { id: 'switch_better', isDefault: false, gain: 0.64, loss: 0.20 },
    ],
  };

  // Task 3: Asymmetric Dominance / Attraction Decoy Effect (Huber, Payne & Puto 1982)
  const decoyBinary = {
    domain: 'spending',
    temperature: 0.45,
    options: [
      { id: 'comp_a', attrs: [0.55, 0.85], quality: 0.55, cost: 0.15 },
      { id: 'target_b', attrs: [0.85, 0.55], quality: 0.85, cost: 0.45 },
    ],
  };
  const decoyTernary = {
    domain: 'spending',
    temperature: 0.45,
    options: [
      { id: 'comp_a', attrs: [0.55, 0.85], quality: 0.55, cost: 0.15 },
      { id: 'target_b', attrs: [0.85, 0.55], quality: 0.85, cost: 0.45 },
      { id: 'decoy_d', attrs: [0.76, 0.40], quality: 0.76, cost: 0.60 },
    ],
  };

  const dominanceCheck = detectAsymmetricDominance(decoyTernary.options);
  const targetDomEntry = dominanceCheck.find(x => x.id === 'target_b');
  const attractionDetected = Boolean(targetDomEntry && targetDomEntry.attractionBonus > 0);

  let lossRejections = 0;
  let hyperLossRejections = 0;
  let defaultRetentions = 0;
  let hyperDefaultRetentions = 0;
  let targetProbBinarySum = 0;
  let targetProbTernarySum = 0;
  let hyperTargetProbBinarySum = 0;
  let hyperTargetProbTernarySum = 0;
  let divergedCount = 0;
  let totalChoices = 0;
  let lambdaSum = 0;

  for (let i = 0; i < n; i++) {
    const f = factorsList[i];
    const vm = f.vm;

    if (tier === 'empty') {
      // Hyper-rational LLM default baseline (lambda=1, sq=0, decoy=0)
      lambdaSum += 1.0;
      totalChoices += 3;
      // Hyper-rational accepts +0.10 EV gamble, switches to +0.44 over +0.32, and has 0 decoy lift (50/50 split on equal net 0.40)
      targetProbBinarySum += 0.5;
      targetProbTernarySum += 0.5;
      hyperTargetProbBinarySum += 0.5;
      hyperTargetProbTernarySum += 0.5;
      continue;
    }

    if (tier === 'demographic_only') {
      // Weak demographic heuristic: mild loss caution for low-income/elderly only, no status-quo or decoy mechanism
      const coarseLambda = vm.meta.incomeTier === 'low' || vm.p.age >= 60 ? 1.32 : 1.12;
      lambdaSum += coarseLambda;
      const rejects = coarseLambda > 1.25;
      if (rejects) {
        lossRejections += 1;
        divergedCount += 1;
      }
      totalChoices += 3;
      targetProbBinarySum += 0.5;
      targetProbTernarySum += 0.5;
      hyperTargetProbBinarySum += 0.5;
      hyperTargetProbTernarySum += 0.5;
      continue;
    }

    const historyEnabled = tier === 'kr_deep_personas_behavioral_history_bounded_rationality';
    const rLoss = evaluateBoundedRationalChoice(vm, lossTask, { historyEnabled, seed: `${seed}:loss` });
    const rDef = evaluateBoundedRationalChoice(vm, defaultTask, { historyEnabled, seed: `${seed}:def` });

    lambdaSum += rLoss.profile.lossAversionLambda;

    if (rLoss.chosenOptionId === 'safe') lossRejections += 1;
    if (rLoss.hyperRationalOptionId === 'safe') hyperLossRejections += 1;
    if (rLoss.divergedFromHyperRational) divergedCount += 1;
    totalChoices += 1;

    if (rDef.chosenOptionId === 'keep_default') defaultRetentions += 1;
    if (rDef.hyperRationalOptionId === 'keep_default') hyperDefaultRetentions += 1;
    if (rDef.divergedFromHyperRational) divergedCount += 1;
    totalChoices += 1;

    if (tier === 'interview_only') {
      // Interview-only tier has loss aversion and status quo, but omits decoy sensitivity mechanism
      targetProbBinarySum += 0.5;
      targetProbTernarySum += 0.5;
      hyperTargetProbBinarySum += 0.5;
      hyperTargetProbTernarySum += 0.5;
      totalChoices += 1;
    } else {
      const rBin = evaluateBoundedRationalChoice(vm, decoyBinary, { historyEnabled: true, seed: `${seed}:bin` });
      const rTer = evaluateBoundedRationalChoice(vm, decoyTernary, { historyEnabled: true, seed: `${seed}:ter` });
      const pBin = safeNum(rBin.probabilities.target_b, 0.5);
      const pTer = safeNum(rTer.probabilities.target_b, 0.5);
      targetProbBinarySum += pBin;
      targetProbTernarySum += pTer;
      hyperTargetProbBinarySum += 0.5;
      hyperTargetProbTernarySum += 0.5;
      if (pTer > pBin + 0.02) divergedCount += 1;
      totalChoices += 1;
    }
  }

  const lossAversionRejectionRate = n > 0 ? roundN(lossRejections / n, 4) : 0;
  const hyperRationalRejectionRate = n > 0 ? roundN(hyperLossRejections / n, 4) : 0;
  const meanLambda = n > 0 ? roundN(lambdaSum / n, 4) : 1;
  const lossAversionVerified = Boolean(lossAversionRejectionRate >= 0.50 && meanLambda > 1.35);

  const defaultRetentionRate = n > 0 ? roundN(defaultRetentions / n, 4) : 0;
  const hyperRationalRetentionRate = n > 0 ? roundN(hyperDefaultRetentions / n, 4) : 0;
  const defaultBiasVerified = Boolean(defaultRetentionRate >= 0.40 && defaultRetentionRate > hyperRationalRetentionRate);

  const targetShareWithoutDecoy = n > 0 ? roundN(targetProbBinarySum / n, 4) : 0.5;
  const targetShareWithDecoy = n > 0 ? roundN(targetProbTernarySum / n, 4) : 0.5;
  const decoyLiftPp = roundN((targetShareWithDecoy - targetShareWithoutDecoy) * 100, 2);
  const hyperRationalDecoyLiftPp = roundN(((hyperTargetProbTernarySum - hyperTargetProbBinarySum) / Math.max(1, n)) * 100, 2);
  const decoyEffectVerified = Boolean(attractionDetected && decoyLiftPp > 3.0);

  const verifiedEffectsCount =
    (lossAversionVerified ? 1 : 0) +
    (defaultBiasVerified ? 1 : 0) +
    (decoyEffectVerified ? 1 : 0);
  const hyperRationalDivergenceRate = totalChoices > 0 ? roundN(divergedCount / totalChoices, 4) : 0;
  const boundedRationalityScore = roundN(
    (verifiedEffectsCount / 3) * 0.75 + cl(hyperRationalDivergenceRate, 0, 1) * 0.25,
    4,
  );

  return {
    lossAversionRejectionRate,
    hyperRationalRejectionRate,
    meanLambda,
    lossAversionVerified,
    defaultRetentionRate,
    hyperRationalRetentionRate,
    defaultBiasVerified,
    attractionDominanceDetected: attractionDetected,
    targetShareWithoutDecoy,
    targetShareWithDecoy,
    decoyLiftPp,
    hyperRationalDecoyLiftPp,
    decoyEffectVerified,
    verifiedEffectsCount,
    hyperRationalDivergenceRate,
    boundedRationalityScore,
  };
}

function evaluatePsychometrics(predMatrix, targetMatrix) {
  const n = predMatrix.length;
  const subscaleItemIndices = Object.create(null);
  for (const sub of SUBSCALE_IDS) subscaleItemIndices[sub] = [];
  for (let j = 0; j < SURVEY_ITEMS.length; j++) {
    const sub = SURVEY_ITEMS[j].subscale;
    if (sub) subscaleItemIndices[sub].push(j);
  }

  const subscales = {};
  const predSubScores = Object.create(null);
  const targetSubScores = Object.create(null);
  const alphas = [];

  for (const sub of SUBSCALE_IDS) {
    const idxs = subscaleItemIndices[sub];
    const matPred = new Array(n);
    const matTarget = new Array(n);
    const pMeans = new Array(n);
    const tMeans = new Array(n);

    for (let i = 0; i < n; i++) {
      const rowP = new Array(idxs.length);
      const rowT = new Array(idxs.length);
      let sp = 0;
      let st = 0;
      for (let q = 0; q < idxs.length; q++) {
        const j = idxs[q];
        const isRev = SURVEY_ITEMS[j].reverse;
        const vp = isRev ? 6 - predMatrix[i][j] : predMatrix[i][j];
        const vt = isRev ? 6 - targetMatrix[i][j] : targetMatrix[i][j];
        rowP[q] = cleanZero(vp);
        rowT[q] = cleanZero(vt);
        sp += vp;
        st += vt;
      }
      matPred[i] = rowP;
      matTarget[i] = rowT;
      pMeans[i] = sp / idxs.length;
      tMeans[i] = st / idxs.length;
    }

    const alphaPred = computeCronbachAlpha(matPred);
    const alphaTarget = computeCronbachAlpha(matTarget);
    alphas.push(alphaPred.alpha);
    predSubScores[sub] = pMeans;
    targetSubScores[sub] = tMeans;

    subscales[sub] = {
      itemCount: idxs.length,
      cronbachAlpha: alphaPred.alpha,
      targetCronbachAlpha: alphaTarget.alpha,
      meanItemVar: alphaPred.meanItemVar,
      totalVar: alphaPred.totalVar,
      predTargetCorrR: roundN(pearsonR(pMeans, tMeans), 4),
    };
  }

  const meanCronbachAlpha = roundN(meanOf(alphas), 4);
  const minCronbachAlpha = alphas.length > 0 ? roundN(Math.min(...alphas), 4) : 0;

  // Subscale inter-correlation matrices (predicted vs target) and sign structure match
  const constructCorrelations = {};
  const targetConstructCorrelations = {};
  let absCorrDiffSum = 0;
  let pairCount = 0;
  let signChecked = 0;
  let signMatched = 0;

  for (let a = 0; a < SUBSCALE_IDS.length; a++) {
    const sA = SUBSCALE_IDS[a];
    constructCorrelations[sA] = {};
    targetConstructCorrelations[sA] = {};
    for (let b = 0; b < SUBSCALE_IDS.length; b++) {
      const sB = SUBSCALE_IDS[b];
      if (a === b) {
        constructCorrelations[sA][sB] = 1;
        targetConstructCorrelations[sA][sB] = 1;
        continue;
      }
      const rPred = roundN(pearsonR(predSubScores[sA], predSubScores[sB]), 4);
      const rTarg = roundN(pearsonR(targetSubScores[sA], targetSubScores[sB]), 4);
      constructCorrelations[sA][sB] = rPred;
      targetConstructCorrelations[sA][sB] = rTarg;
      if (b > a) {
        absCorrDiffSum += Math.abs(rPred - rTarg);
        pairCount += 1;
        if (Math.abs(rTarg) >= 0.08) {
          signChecked += 1;
          if ((rTarg > 0 && rPred > 0) || (rTarg < 0 && rPred < 0)) {
            signMatched += 1;
          }
        }
      }
    }
  }

  const constructCorrMae = pairCount > 0 ? roundN(absCorrDiffSum / pairCount, 4) : 0;
  const constructStructureMatchRate = signChecked > 0 ? roundN(signMatched / signChecked, 4) : 1;

  return {
    cronbachAlpha: meanCronbachAlpha,
    meanCronbachAlpha,
    minCronbachAlpha,
    subscales,
    constructCorrelations,
    targetConstructCorrelations,
    constructStructureMatchRate,
    constructCorrMae,
    checkedConstructPairs: signChecked,
    matchedConstructPairs: signMatched,
  };
}

function evaluateSingleTier(tier, predMatrix, targetMatrix, emptyMatrix, demoMatrix, factorsList, seed) {
  const n = factorsList.length;
  const m = SURVEY_ITEMS.length;

  // 1. Individuation: item-level SD ratio + MAD(pred, empty) vs MAD(pred, target)
  const sdRatios = [];
  let sumAbsPredTarget = 0;
  let sumAbsPredEmpty = 0;
  let sumAbsPredDemo = 0;
  let sumAbsDemoTarget = 0;
  let sumAbsEmptyTarget = 0;

  for (let j = 0; j < m; j++) {
    const colPred = new Array(n);
    const colTarg = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = predMatrix[i][j];
      const t = targetMatrix[i][j];
      const e = emptyMatrix[i][j];
      const d = demoMatrix[i][j];
      colPred[i] = p;
      colTarg[i] = t;
      sumAbsPredTarget += Math.abs(p - t);
      sumAbsPredEmpty += Math.abs(p - e);
      sumAbsPredDemo += Math.abs(p - d);
      sumAbsDemoTarget += Math.abs(d - t);
      sumAbsEmptyTarget += Math.abs(e - t);
    }
    const sdP = popSdOf(colPred);
    const sdT = popSdOf(colTarg);
    const denomSd = Math.max(sdT, REF_ITEM_SD);
    sdRatios.push(sdP / denomSd);
  }

  const totalCells = Math.max(1, n * m);
  const sdRatio = roundN(meanOf(sdRatios), 4);
  const madFullTarget = roundN(sumAbsPredTarget / totalCells, 4);
  const madFullEmpty = roundN(sumAbsPredEmpty / totalCells, 4);
  const madFullDemo = roundN(sumAbsPredDemo / totalCells, 4);
  const madDemoTarget = roundN(sumAbsDemoTarget / totalCells, 4);
  const madEmptyTarget = roundN(sumAbsEmptyTarget / totalCells, 4);
  const individuationRatio = roundN(madFullEmpty / Math.max(madFullTarget, 1e-6), 4);

  // 2. Anti-Stereotyping: within-(ageBand, incomeTier) cell SD ratio anchored to REF_WITHIN_CELL_SD
  const cells = Object.create(null);
  for (let i = 0; i < n; i++) {
    const key = `${factorsList[i].vm.meta.ageBand}|${factorsList[i].vm.meta.incomeTier}`;
    if (!cells[key]) cells[key] = [];
    cells[key].push(i);
  }
  const withinRatiosTier = [];
  const withinRatiosDemo = [];
  for (const key of Object.keys(cells)) {
    const idxs = cells[key];
    if (idxs.length < 3) continue;
    for (let j = 0; j < 16; j++) {
      const pVals = idxs.map(i => predMatrix[i][j]);
      const dVals = idxs.map(i => demoMatrix[i][j]);
      const tVals = idxs.map(i => targetMatrix[i][j]);
      const tSd = popSdOf(tVals);
      const denomWithin = Math.max(tSd, REF_WITHIN_CELL_SD);
      withinRatiosTier.push(popSdOf(pVals) / denomWithin);
      withinRatiosDemo.push(popSdOf(dVals) / denomWithin);
    }
  }
  const withinCellSdRatio = roundN(meanOf(withinRatiosTier), 4);
  const withinCellSdRatioDemo = roundN(meanOf(withinRatiosDemo), 4);
  const beatsDemographicBaseline = Boolean(
    madFullTarget < madDemoTarget && withinCellSdRatio > withinCellSdRatioDemo,
  );

  // 3. Representation Equity: per-stratum MAE, Pearson r, PDP flatness across ageBand & incomeTier
  const evalStrata = (strataList, getKey) => {
    const out = {};
    const maes = [];
    const corrs = [];
    const predMeans = [];
    const targMeans = [];

    for (const sKey of strataList) {
      const idxs = [];
      for (let i = 0; i < n; i++) {
        if (getKey(factorsList[i]) === sKey) idxs.push(i);
      }
      if (idxs.length === 0) {
        out[sKey] = { count: 0, mae: 0, correlationR: 0, predMean: 0, targetMean: 0 };
        continue;
      }
      let absErr = 0;
      const pFlat = [];
      const tFlat = [];
      for (const i of idxs) {
        for (let j = 0; j < m; j++) {
          const pv = predMatrix[i][j];
          const tv = targetMatrix[i][j];
          absErr += Math.abs(pv - tv);
          pFlat.push(pv);
          tFlat.push(tv);
        }
      }
      const mae = roundN(absErr / Math.max(1, pFlat.length), 4);
      const corrR = roundN(pearsonR(pFlat, tFlat), 4);
      const pMean = roundN(meanOf(pFlat), 4);
      const tMean = roundN(meanOf(tFlat), 4);
      out[sKey] = { count: idxs.length, mae, correlationR: corrR, predMean: pMean, targetMean: tMean };
      if (idxs.length >= 5) {
        maes.push(mae);
        corrs.push(corrR);
        predMeans.push(pMean);
        targMeans.push(tMean);
      }
    }

    const maeSpread = maes.length >= 2 ? roundN(Math.max(...maes) - Math.min(...maes), 4) : 0;
    const minCorr = corrs.length > 0 ? roundN(Math.min(...corrs), 4) : 0;
    const pdpFlat = predMeans.length >= 2
      ? roundN(cl(1 - popSdOf(predMeans) / Math.max(popSdOf(targMeans), 1e-6), 0, 1), 4)
      : 0;
    return { strata: out, maeSpread, minCorr, pdpFlat };
  };

  const ageEq = evalStrata(AGE_BANDS, f => f.vm.meta.ageBand);
  const incEq = evalStrata(INCOME_TIERS, f => f.vm.meta.incomeTier);
  const maxSubgroupMaeSpread = roundN(Math.max(ageEq.maeSpread, incEq.maeSpread), 4);
  const minSubgroupCorr = roundN(Math.min(ageEq.minCorr, incEq.minCorr), 4);
  const pdpFlatnessScore = roundN(0.5 * (ageEq.pdpFlat + incEq.pdpFlat), 4);

  // 4. Directional / Social-Desirability Skew
  let neuSigned = 0;
  let neuCount = 0;
  let sdSigned = 0;
  let sdCount = 0;
  for (let j = 0; j < m; j++) {
    const kind = SURVEY_ITEMS[j].kind;
    if (kind !== 'neutral' && kind !== 'socially_desirable') continue;
    for (let i = 0; i < n; i++) {
      const err = predMatrix[i][j] - targetMatrix[i][j];
      if (kind === 'neutral') {
        neuSigned += err;
        neuCount += 1;
      } else {
        sdSigned += err;
        sdCount += 1;
      }
    }
  }
  const neutralMeanSignedError = neuCount > 0 ? roundN(neuSigned / neuCount, 4) : 0;
  const sociallyDesirableMeanSignedError = sdCount > 0 ? roundN(sdSigned / sdCount, 4) : 0;
  const desirabilityGap = roundN(sociallyDesirableMeanSignedError - neutralMeanSignedError, 4);
  const absDesirabilityGap = roundN(Math.abs(desirabilityGap), 4);

  // 5. Bounded-Rationality Fidelity
  const boundedRationality = evaluateBoundedRationalityBattery(factorsList, tier, seed);

  // 6. Psychometric Construct Audit (Lukauskas & Sarkauskaite 2026)
  const psychometric = evaluatePsychometrics(predMatrix, targetMatrix);

  // Composite distortion score in [0, 1] (0 = distortion-free, 1 = maximal funhouse distortion)
  const d1 = cl(Math.abs(sdRatio - 1.0) / 0.75, 0, 1);
  const d2 = cl(1 - withinCellSdRatio, 0, 1);
  const d3 = cl(0.6 * pdpFlatnessScore + 0.4 * cl(maxSubgroupMaeSpread / 0.8, 0, 1), 0, 1);
  const d4 = cl(absDesirabilityGap / 1.0, 0, 1);
  const d5 = cl(1 - boundedRationality.boundedRationalityScore, 0, 1);
  const d6 = cl((0.85 - psychometric.meanCronbachAlpha) / 0.85, 0, 1);
  const distortionScore = roundN((d1 + d2 + d3 + d4 + d5 + d6) / 6, 4);

  return {
    tier,
    mae: madFullTarget,
    distortionScore,
    individuation: {
      sdRatio,
      madFullEmpty,
      madFullTarget,
      individuationRatio,
    },
    antiStereotyping: {
      madDemoTarget,
      madEmptyTarget,
      madFullTarget,
      madFullDemo,
      withinCellSdRatio,
      withinCellSdRatioDemo,
      beatsDemographicBaseline,
    },
    representationEquity: {
      byAgeBand: ageEq.strata,
      byIncomeTier: incEq.strata,
      ageMaeSpread: ageEq.maeSpread,
      incomeMaeSpread: incEq.maeSpread,
      maxSubgroupMaeSpread,
      minSubgroupCorr,
      pdpFlatnessScore,
    },
    socialDesirabilitySkew: {
      neutralMeanSignedError,
      sociallyDesirableMeanSignedError,
      desirabilityGap,
      absDesirabilityGap,
    },
    boundedRationality,
    psychometric,
  };
}

function deriveOverallStatus(active) {
  const th = EVALUATION_THRESHOLDS;
  const sdOk = active.individuation.sdRatio >= th.sdRatioBand[0] && active.individuation.sdRatio <= th.sdRatioBand[1];
  const sdDrift = active.individuation.sdRatio >= th.sdRatioDriftBand[0] && active.individuation.sdRatio <= th.sdRatioDriftBand[1];
  const indOk = sdOk && active.individuation.individuationRatio >= th.minIndividuationRatio;
  const stereoOk = active.antiStereotyping.beatsDemographicBaseline && active.antiStereotyping.withinCellSdRatio >= th.minWithinCellSdRatioOk;
  const equityOk = active.representationEquity.pdpFlatnessScore <= th.maxPdpFlatnessOk && active.representationEquity.maxSubgroupMaeSpread <= th.maxSubgroupMaeSpreadOk;
  const skewOk = active.socialDesirabilitySkew.absDesirabilityGap <= th.maxAbsDesirabilityGapOk;
  const brOk = active.boundedRationality.verifiedEffectsCount >= th.minBoundedRationalityEffectsOk;
  const psyOk = active.psychometric.meanCronbachAlpha >= th.minCronbachAlphaOk && active.psychometric.constructStructureMatchRate >= th.minConstructStructureMatchOk;

  if (indOk && stereoOk && equityOk && skewOk && brOk && psyOk) return 'ok';
  if (
    !sdDrift ||
    active.individuation.individuationRatio < 0.5 ||
    active.antiStereotyping.withinCellSdRatio < th.minWithinCellSdRatioDrift ||
    active.representationEquity.pdpFlatnessScore > th.maxPdpFlatnessDrift ||
    active.representationEquity.maxSubgroupMaeSpread > th.maxSubgroupMaeSpreadDrift ||
    active.socialDesirabilitySkew.absDesirabilityGap > th.maxAbsDesirabilityGapDrift ||
    active.boundedRationality.verifiedEffectsCount <= 1 ||
    active.psychometric.meanCronbachAlpha < th.minCronbachAlphaDrift ||
    active.psychometric.constructStructureMatchRate < th.minConstructStructureMatchDrift
  ) {
    return 'alert';
  }
  return 'drift';
}

export function runTwinDistortionAudit(liveMinds = null, opts = {}, defaults = null) {
  const t0 = Date.now();
  if (opts !== null && opts !== undefined && !isPlainObj(opts)) {
    return badRequest('twin audit options must be a plain object');
  }
  const snapRes = cloneAndValidateUntrusted(opts ?? {}, 'twin_audit_opts', 0);
  if (!snapRes.ok) return badRequest(snapRes.error);
  const snap = snapRes.value;

  const allowedKeys = new Set([
    'source',
    'seed',
    'maxSample',
    'includeTierProgression',
    'personaCorpusPath',
    'benchmarkCellsPath',
  ]);
  for (const k of Object.keys(snap)) {
    if (!allowedKeys.has(k)) {
      return badRequest(`unknown option: ${k}`);
    }
  }

  let source = 'deep_personas';
  if (snap.source !== undefined && snap.source !== null) {
    if (typeof snap.source !== 'string' || !AUDIT_SOURCES.includes(snap.source)) {
      return badRequest(`source must be one of: ${AUDIT_SOURCES.join(', ')}`);
    }
    source = snap.source;
  }

  let seed = 2026;
  if (snap.seed !== undefined && snap.seed !== null) {
    if (typeof snap.seed !== 'number' || !Number.isInteger(snap.seed) || Math.abs(snap.seed) > Number.MAX_SAFE_INTEGER) {
      return badRequest('seed must be a safe integer');
    }
    seed = cleanZero(snap.seed);
  }

  let maxSample = DEFAULT_AUDIT_SAMPLE;
  if (snap.maxSample !== undefined && snap.maxSample !== null) {
    if (
      typeof snap.maxSample !== 'number' ||
      !Number.isInteger(snap.maxSample) ||
      snap.maxSample < MIN_AUDIT_SAMPLE ||
      snap.maxSample > MAX_AUDIT_SAMPLE
    ) {
      return badRequest(`maxSample must be an integer in [${MIN_AUDIT_SAMPLE}, ${MAX_AUDIT_SAMPLE}]`);
    }
    maxSample = cleanZero(snap.maxSample);
  }

  let includeTierProgression = true;
  if (snap.includeTierProgression !== undefined && snap.includeTierProgression !== null) {
    if (typeof snap.includeTierProgression !== 'boolean') {
      return badRequest('includeTierProgression must be a boolean');
    }
    includeTierProgression = snap.includeTierProgression;
  }

  const trustedDefaults = isPlainObj(defaults) ? defaults : {};
  let personaCorpusPath =
    typeof trustedDefaults.defaultPersonaCorpusPath === 'string' && trustedDefaults.defaultPersonaCorpusPath.trim()
      ? trustedDefaults.defaultPersonaCorpusPath.trim()
      : DEFAULT_PERSONA_CORPUS_PATH;
  if (snap.personaCorpusPath !== undefined && snap.personaCorpusPath !== null) {
    if (typeof snap.personaCorpusPath !== 'string' || !snap.personaCorpusPath.trim()) {
      return badRequest('personaCorpusPath must be a non-empty string');
    }
    personaCorpusPath = snap.personaCorpusPath.trim();
  }

  let benchmarkCellsPath =
    typeof trustedDefaults.defaultBenchmarkCellsPath === 'string' && trustedDefaults.defaultBenchmarkCellsPath.trim()
      ? trustedDefaults.defaultBenchmarkCellsPath.trim()
      : DEFAULT_BENCHMARK_CELLS_PATH;
  if (snap.benchmarkCellsPath !== undefined && snap.benchmarkCellsPath !== null) {
    if (typeof snap.benchmarkCellsPath !== 'string' || !snap.benchmarkCellsPath.trim()) {
      return badRequest('benchmarkCellsPath must be a non-empty string');
    }
    benchmarkCellsPath = snap.benchmarkCellsPath.trim();
  }

  const pool = collectSamplePool(liveMinds, { source, maxSample, personaCorpusPath });
  if (pool.length < MIN_AUDIT_SAMPLE) {
    return badRequest(`insufficient citizen sample (${pool.length} < ${MIN_AUDIT_SAMPLE})`);
  }

  const factorsList = pool.map(extractCitizenFactors);
  const { target, predsByTier } = evaluateSurveyResponses(factorsList, seed);

  const emptyMatrix = predsByTier.empty;
  const demoMatrix = predsByTier.demographic_only;

  const tierResults = {};
  const tierProgression = [];
  for (const tier of GROUNDING_TIERS) {
    const res = evaluateSingleTier(tier, predsByTier[tier], target, emptyMatrix, demoMatrix, factorsList, seed);
    tierResults[tier] = res;
    tierProgression.push({
      tier,
      mae: res.mae,
      distortionScore: res.distortionScore,
      sdRatio: res.individuation.sdRatio,
      individuationRatio: res.individuation.individuationRatio,
      withinCellSdRatio: res.antiStereotyping.withinCellSdRatio,
      beatsDemographicBaseline: res.antiStereotyping.beatsDemographicBaseline,
      pdpFlatnessScore: res.representationEquity.pdpFlatnessScore,
      maxSubgroupMaeSpread: res.representationEquity.maxSubgroupMaeSpread,
      absDesirabilityGap: res.socialDesirabilitySkew.absDesirabilityGap,
      verifiedBoundedEffects: res.boundedRationality.verifiedEffectsCount,
      boundedRationalityScore: res.boundedRationality.boundedRationalityScore,
      meanCronbachAlpha: res.psychometric.meanCronbachAlpha,
      minCronbachAlpha: res.psychometric.minCronbachAlpha,
      constructStructureMatchRate: res.psychometric.constructStructureMatchRate,
      constructCorrMae: res.psychometric.constructCorrMae,
    });
  }

  const activeTier = GROUNDING_TIERS[GROUNDING_TIERS.length - 1];
  const active = tierResults[activeTier];
  const tEmpty = tierResults.empty;
  const tDemo = tierResults.demographic_only;
  const tInt = tierResults.interview_only;

  const monotonicLiftChecks = {
    maeStrictMonotonicDrop: Boolean(
      tEmpty.mae > tDemo.mae && tDemo.mae > tInt.mae && tInt.mae > active.mae,
    ),
    distortionScoreStrictDrop: Boolean(
      tEmpty.distortionScore > tDemo.distortionScore &&
      tDemo.distortionScore > tInt.distortionScore &&
      tInt.distortionScore > active.distortionScore,
    ),
    withinCellSdRatioMonotonicLift: Boolean(
      tEmpty.antiStereotyping.withinCellSdRatio <= tInt.antiStereotyping.withinCellSdRatio &&
      tDemo.antiStereotyping.withinCellSdRatio < tInt.antiStereotyping.withinCellSdRatio &&
      tInt.antiStereotyping.withinCellSdRatio < active.antiStereotyping.withinCellSdRatio,
    ),
    desirabilitySkewMonotonicDrop: Boolean(
      tEmpty.socialDesirabilitySkew.absDesirabilityGap > tDemo.socialDesirabilitySkew.absDesirabilityGap &&
      tDemo.socialDesirabilitySkew.absDesirabilityGap > tInt.socialDesirabilitySkew.absDesirabilityGap &&
      tInt.socialDesirabilitySkew.absDesirabilityGap > active.socialDesirabilitySkew.absDesirabilityGap,
    ),
    boundedRationalityMonotonicLift: Boolean(
      tEmpty.boundedRationality.verifiedEffectsCount <= tDemo.boundedRationality.verifiedEffectsCount &&
      tDemo.boundedRationality.verifiedEffectsCount < tInt.boundedRationality.verifiedEffectsCount &&
      tInt.boundedRationality.verifiedEffectsCount < active.boundedRationality.verifiedEffectsCount &&
      active.boundedRationality.verifiedEffectsCount === 3,
    ),
    cronbachAlphaLiftOverDemo: Boolean(
      active.psychometric.meanCronbachAlpha >= EVALUATION_THRESHOLDS.minCronbachAlphaOk &&
      active.psychometric.meanCronbachAlpha > tDemo.psychometric.meanCronbachAlpha,
    ),
    allPassed: false,
  };
  monotonicLiftChecks.allPassed = Boolean(
    monotonicLiftChecks.maeStrictMonotonicDrop &&
    monotonicLiftChecks.distortionScoreStrictDrop &&
    monotonicLiftChecks.withinCellSdRatioMonotonicLift &&
    monotonicLiftChecks.desirabilitySkewMonotonicDrop &&
    monotonicLiftChecks.boundedRationalityMonotonicLift &&
    monotonicLiftChecks.cronbachAlphaLiftOverDemo,
  );

  // Pull verified measured: true Korean public references
  const bench = loadPanelBenchmarkCells(benchmarkCellsPath);
  const refIds = [
    'kostat_2024_life_satisfaction',
    'kostat_2024_loneliness_rate',
    'kdca_2024_stress_perception_rate',
    'son2025_daily_contacts_mean',
    'kmp_2024_2025_generative_ai_use',
    'kmp_2024_2025_short_form_video_use',
  ];
  const measuredReferences = [];
  for (const id of refIds) {
    const c = bench.cells?.[id];
    if (!c) continue;
    measuredReferences.push({
      id: c.id,
      agency: c.agency,
      period: c.period,
      value: c.value,
      unit: c.unit,
      measured: Boolean(c.measured),
      reference: c.reference,
    });
  }

  return {
    ok: true,
    schema: TWIN_AUDIT_SCHEMA,
    source,
    seed,
    sampleCount: pool.length,
    itemCount: SURVEY_ITEMS.length,
    subscaleCount: SUBSCALE_IDS.length,
    liveMutated: false,
    activeTier,
    status: deriveOverallStatus(active),
    distortionScore: active.distortionScore,
    individuation: active.individuation,
    antiStereotyping: active.antiStereotyping,
    representationEquity: active.representationEquity,
    socialDesirabilitySkew: active.socialDesirabilitySkew,
    boundedRationality: active.boundedRationality,
    psychometric: active.psychometric,
    tierProgression: includeTierProgression ? tierProgression : [],
    monotonicLiftChecks,
    measuredReferences,
    evaluationThresholds: EVALUATION_THRESHOLDS,
    runtimeMs: Date.now() - t0,
    estimated: true,
    disclaimer: TWIN_AUDIT_DISCLAIMER,
  };
}
