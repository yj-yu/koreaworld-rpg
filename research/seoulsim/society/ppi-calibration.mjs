// Prediction-Powered Inference (PPI / PPI++) Statistical Calibration & Substitutability Engine
// + Real-Data-Only Baseline Horse-Race (Grand Mean, Age-Sex Shrinkage/Regression, Prior-Wave)
// + Cross-Wave Temporal Drift Warning against measured: true Korean panel benchmark cells.
//
// References:
// - Angelopoulos et al. (2023) Science 382: Prediction-Powered Inference
// - Angelopoulos, Duchi, Zrnic (2024): PPI++ Power-Tuned Prediction-Powered Inference
// - Wang et al. (2026, arXiv:2609.07987): Statistical Substitutability of LLM Digital Twins
// - Kim and Cho (2026, arXiv:2608.28615): Korea Media Panel Survey distributional validity & real-data baselines
import { hashStr } from '../../../public/npc/psyche.js';
import {
  DEFAULT_BENCHMARK_CELLS_PATH,
  loadPanelBenchmarkCells,
  resolveBenchmarkCell,
} from './persona-corpus.mjs';

export const PPI_SCHEMA = 'koop-ppi-calibration/1';
export const MIN_LABELED = 2;
export const MAX_LABELED = 2000;
export const MIN_UNLABELED = 1;
export const MAX_UNLABELED = 5000;
export const DEFAULT_ALPHA = 0.05;
export const MIN_ALPHA = 0.001;
export const MAX_ALPHA = 0.5;
export const MIN_COVERAGE_TRIALS = 50;
export const MAX_COVERAGE_TRIALS = 500;
export const DEFAULT_COVERAGE_TRIALS = 200;
export const MAX_ABS_PPI_VALUE = 1e12;

export const PPI_DISCLAIMER =
  'Prediction-Powered Inference (PPI and PPI++) statistical calibration estimate combining digital twin predictions with paired human anchor observations. Outputs are statistical model estimates with asymptotic confidence intervals, not guarantees under unmeasured distribution shift.';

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

function cleanZero(v) {
  return Object.is(v, -0) || v === 0 ? 0 : v;
}

function roundN(v, digits = 6) {
  if (!Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  const scaled = v * f;
  if (!Number.isFinite(scaled)) return cleanZero(v);
  return cleanZero(Math.round(scaled) / f);
}

function cl(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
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

function scrubText(raw, maxLen = 160) {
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
    estimated: true,
    disclaimer: PPI_DISCLAIMER,
  };
}

// High-accuracy inverse standard normal CDF (Peter Acklam rational approximation)
function normalQuantile(p) {
  const q = cl(p, 1e-12, 1 - 1e-12);
  if (Math.abs(q - 0.975) < 1e-12) return 1.959963984540054;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.383577518672690e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (q < pLow) {
    const r = Math.sqrt(-2 * Math.log(q));
    return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
      ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  }
  if (q <= pHigh) {
    const r = q - 0.5;
    const s = r * r;
    return (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r /
      (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
  }
  const r = Math.sqrt(-2 * Math.log(1 - q));
  return -(((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
    ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
}

function u01(key) {
  return ((hashStr(String(key)) >>> 0) + 0.5) / 4294967296;
}

function randn(key) {
  const u1 = Math.max(1e-9, u01(key + ':a'));
  const u2 = u01(key + ':b');
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function sampleMean(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function sampleVar(arr, meanVal) {
  const n = arr.length;
  if (n < 2) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - meanVal;
    s += d * d;
  }
  return s / (n - 1);
}

function sampleCov(a, meanA, b, meanB) {
  const n = a.length;
  if (n < 2) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    s += (a[i] - meanA) * (b[i] - meanB);
  }
  return s / (n - 1);
}

function extractNumericArray(raw, name, minLen, maxLen) {
  if (!Array.isArray(raw)) return { ok: false, error: `${name} must be an array of finite numbers` };
  if (raw.length < minLen || raw.length > maxLen) {
    return { ok: false, error: `${name} length must be between ${minLen} and ${maxLen}` };
  }
  const out = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) return { ok: false, error: `${name}[${i}] is a sparse array hole` };
    const v = raw[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      return { ok: false, error: `${name}[${i}] must be a finite number` };
    }
    if (Math.abs(v) > MAX_ABS_PPI_VALUE) {
      return { ok: false, error: `${name}[${i}] exceeds maximum magnitude ${MAX_ABS_PPI_VALUE}` };
    }
    out[i] = cleanZero(v);
  }
  return { ok: true, values: out };
}

function extractDemographicsArray(raw, expectedLen, maxLen, name, expectedLabel = 'labeled sample') {
  if (!Array.isArray(raw)) return { ok: false, error: `${name} must be an array` };
  if (raw.length > maxLen) return { ok: false, error: `${name} length exceeds ${maxLen}` };
  if (expectedLen !== null && raw.length !== expectedLen) {
    return { ok: false, error: `${name} length (${raw.length}) must match ${expectedLabel} length (${expectedLen})` };
  }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) return { ok: false, error: `${name}[${i}] is a sparse array hole` };
    const item = raw[i];
    if (!isPlainObj(item)) return { ok: false, error: `${name}[${i}] must be a plain object` };
    const rawAge = Object.hasOwn(item, 'ageBand') ? item.ageBand : undefined;
    const rawSex = Object.hasOwn(item, 'sex') ? item.sex : undefined;
    out.push({
      ageBand: typeof rawAge === 'string' && rawAge.trim() ? scrubText(rawAge, 24) : 'unknown',
      sex: typeof rawSex === 'string' && rawSex.trim() ? scrubText(rawSex, 16) : 'unknown',
    });
  }
  return { ok: true, values: out };
}

function computeCorePpiStats(yLab, yHatLab, yHatUnlab, alpha) {
  const n = yLab.length;
  const N = yHatUnlab.length;
  const z = normalQuantile(1 - alpha / 2);

  const meanY = sampleMean(yLab);
  const meanYHatLab = sampleMean(yHatLab);
  const meanYHatUnlab = sampleMean(yHatUnlab);

  const varY = sampleVar(yLab, meanY);
  const varYHatLab = sampleVar(yHatLab, meanYHatLab);
  const covYYHat = sampleCov(yLab, meanY, yHatLab, meanYHatLab);
  const varYHatUnlab = N >= 2 ? sampleVar(yHatUnlab, meanYHatUnlab) : 0;
  const varYHatUnlabEff = (N >= 2 && varYHatUnlab > 0) ? varYHatUnlab : varYHatLab;

  const evalLambda = lam => {
    const resid = new Array(n);
    for (let i = 0; i < n; i++) resid[i] = yLab[i] - lam * yHatLab[i];
    const meanR = sampleMean(resid);
    const varR = sampleVar(resid, meanR);
    const est = meanY + lam * (meanYHatUnlab - meanYHatLab);
    const v = (lam * lam * varYHatUnlabEff) / N + varR / n;
    const se = Math.sqrt(Math.max(0, v));
    return {
      lambda: roundN(lam, 6),
      estimate: roundN(est, 6),
      variance: roundN(Math.max(0, v), 8),
      se: roundN(se, 6),
      ci95: [roundN(est - z * se, 6), roundN(est + z * se, 6)],
      ciWidth: roundN(2 * z * se, 6),
      rawEstimate: est,
      rawVariance: Math.max(0, v),
      rawSe: se,
    };
  };

  // Scale-invariant optimal lambda* minimizing V(lambda) over [0, 1]
  const denom = varYHatLab + (n / N) * varYHatUnlabEff;
  let lambdaRaw = 0;
  if (varYHatLab > 0 && denom > 0) {
    const ratio = covYYHat / denom;
    if (Number.isFinite(ratio)) lambdaRaw = ratio;
  }
  let lambdaStar = cl(lambdaRaw, 0, 1);

  const denomHom = (1 + n / N) * varYHatLab;
  const homRatio = denomHom > 0 ? covYYHat / denomHom : 0;
  const lambdaHom = Number.isFinite(homRatio) ? cl(homRatio, 0, 1) : 0;

  // 1. Naive Synthetic
  const naiveSe = Math.sqrt(Math.max(0, varYHatUnlab / N));
  const naive = {
    estimate: roundN(meanYHatUnlab, 6),
    variance: roundN(Math.max(0, varYHatUnlab / N), 8),
    se: roundN(naiveSe, 6),
    ci95: [roundN(meanYHatUnlab - z * naiveSe, 6), roundN(meanYHatUnlab + z * naiveSe, 6)],
    ciWidth: roundN(2 * z * naiveSe, 6),
    estimatedBias: roundN(meanYHatLab - meanY, 6),
    rawEstimate: meanYHatUnlab,
    rawSe: naiveSe,
  };

  // 2. Classical Human-Only (lambda = 0)
  const classical = evalLambda(0);
  // 3. Classic PPI (lambda = 1)
  const classicPpi = evalLambda(1);
  // 4. Power-Tuned PPI++ (lambda = lambda*) with strict variance dominance check
  let bestPpiEval = evalLambda(lambdaStar);
  if (classical.rawVariance < bestPpiEval.rawVariance) {
    lambdaStar = 0;
    bestPpiEval = classical;
  }
  if (classicPpi.rawVariance < bestPpiEval.rawVariance) {
    lambdaStar = 1;
    bestPpiEval = classicPpi;
  }
  const ppiPlusPlus = {
    ...bestPpiEval,
    lambdaHat: roundN(lambdaStar, 6),
    lambdaRaw: roundN(lambdaRaw, 6),
    lambdaHomoscedastic: roundN(lambdaHom, 6),
  };

  // Overflow-safe paired correlation r
  let r = 0;
  if (varY > 0 && varYHatLab > 0) {
    const denomR = Math.sqrt(varY) * Math.sqrt(varYHatLab);
    if (denomR > 0) {
      const rRatio = covYYHat / denomR;
      if (Number.isFinite(rRatio)) r = cl(rRatio, -1, 1);
    }
  }

  const varReductionPct = classical.rawVariance > 0 && Number.isFinite(ppiPlusPlus.rawVariance / classical.rawVariance)
    ? cl(100 * Math.max(0, 1 - ppiPlusPlus.rawVariance / classical.rawVariance), 0, 100)
    : 0;
  const theoreticalMaxVarReductionPct = cl((100 * Math.max(0, r) * Math.max(0, r)) / (1 + n / N), 0, 100);

  let effectiveHumanSampleSize = n;
  if (classical.rawVariance > 0 && ppiPlusPlus.rawVariance > 0) {
    const effRatio = classical.rawVariance / ppiPlusPlus.rawVariance;
    if (Number.isFinite(effRatio)) effectiveHumanSampleSize = Math.min(n + N, n * effRatio);
  } else if (classical.rawVariance > 0 && ppiPlusPlus.rawVariance === 0) {
    effectiveHumanSampleSize = n + N;
  }
  const effectiveHumanSamplesSaved = Math.max(0, effectiveHumanSampleSize - n);

  return {
    n,
    N,
    z,
    meanY,
    meanYHatLab,
    meanYHatUnlab,
    varY,
    varYHatLab,
    varYHatUnlab,
    covYYHat,
    r,
    lambdaStar,
    naive,
    classical,
    classicPpi,
    ppiPlusPlus,
    substitutability: {
      pairedCorrelationR: roundN(r, 6),
      lambdaHat: roundN(lambdaStar, 6),
      varianceReductionPct: roundN(varReductionPct, 3),
      theoreticalMaxVarianceReductionPct: roundN(theoreticalMaxVarReductionPct, 3),
      effectiveHumanSampleSize: roundN(effectiveHumanSampleSize, 3),
      effectiveHumanSamplesSaved: roundN(effectiveHumanSamplesSaved, 3),
      humanMeasurementSavingsPct: roundN(varReductionPct, 3),
    },
  };
}

function runCoverageDiagnostics({ n, N, r, twinBias, sigmaY, alpha, trials, seed }) {
  const trueMean = 0.5;
  const sdY = sigmaY > 1e-6 ? sigmaY : 0.25;
  const corr = cl(r, -0.98, 0.98);
  const orth = Math.sqrt(Math.max(0, 1 - corr * corr));

  let hitNaive = 0;
  let hitClassical = 0;
  let hitClassicPpi = 0;
  let hitPpiPP = 0;

  for (let tr = 0; tr < trials; tr++) {
    const yLab = new Array(n);
    const yHatLab = new Array(n);
    for (let i = 0; i < n; i++) {
      const z1 = randn(`cov:${seed}:${tr}:l:${i}`);
      const z2 = randn(`cov:${seed}:${tr}:le:${i}`);
      yLab[i] = trueMean + sdY * z1;
      yHatLab[i] = trueMean + twinBias + sdY * (corr * z1 + orth * z2);
    }
    const yHatUnlab = new Array(N);
    for (let j = 0; j < N; j++) {
      const z1 = randn(`cov:${seed}:${tr}:u:${j}`);
      const z2 = randn(`cov:${seed}:${tr}:ue:${j}`);
      yHatUnlab[j] = trueMean + twinBias + sdY * (corr * z1 + orth * z2);
    }
    const st = computeCorePpiStats(yLab, yHatLab, yHatUnlab, alpha);
    const covers = est => est.ci95[0] <= trueMean && trueMean <= est.ci95[1];
    if (covers(st.naive)) hitNaive += 1;
    if (covers(st.classical)) hitClassical += 1;
    if (covers(st.classicPpi)) hitClassicPpi += 1;
    if (covers(st.ppiPlusPlus)) hitPpiPP += 1;
  }

  return {
    trials,
    nominalCoverage: roundN(1 - alpha, 4),
    alpha: roundN(alpha, 4),
    seed,
    empiricalCoverage: {
      naiveSynthetic: roundN(hitNaive / trials, 4),
      classical: roundN(hitClassical / trials, 4),
      classicPpi: roundN(hitClassicPpi / trials, 4),
      ppiPlusPlus: roundN(hitPpiPP / trials, 4),
    },
    estimated: true,
  };
}

function computeErrorStats(actual, pred) {
  const n = actual.length;
  let absSum = 0;
  let sqSum = 0;
  let biasSum = 0;
  for (let i = 0; i < n; i++) {
    const diff = pred[i] - actual[i];
    absSum += Math.abs(diff);
    sqSum += diff * diff;
    biasSum += diff;
  }
  return {
    mae: roundN(absSum / n, 6),
    rmse: roundN(Math.sqrt(sqSum / n), 6),
    meanBias: roundN(biasSum / n, 6),
  };
}

function computeBaselineHorseRace(yLab, yHatLab, core, demographics, priorWaveMean) {
  const n = yLab.length;
  const sumY = yLab.reduce((a, b) => a + b, 0);
  const sumYHat = yHatLab.reduce((a, b) => a + b, 0);

  // 1. Raw Digital Twin
  const rawTwinStats = computeErrorStats(yLab, yHatLab);

  // 2. PPI++ Calibrated Twin (LOO)
  const ppiLooPred = new Array(n);
  const lam = core.lambdaStar;
  for (let i = 0; i < n; i++) {
    const looMeanY = (sumY - yLab[i]) / (n - 1);
    const looMeanYHat = (sumYHat - yHatLab[i]) / (n - 1);
    ppiLooPred[i] = looMeanY + lam * (yHatLab[i] - looMeanYHat);
  }
  const ppiLooStats = computeErrorStats(yLab, ppiLooPred);

  // 3. Baseline 1: Grand Mean (Real-Data-Only, LOO)
  const gmPred = new Array(n);
  for (let i = 0; i < n; i++) gmPred[i] = (sumY - yLab[i]) / (n - 1);
  const gmStats = computeErrorStats(yLab, gmPred);

  // 4. Baseline 2: Age-Sex Shrinkage Cell Regression (Real-Data-Only, LOO)
  let ageSexBaseline = { available: false, reason: 'demographics_not_provided' };
  if (Array.isArray(demographics) && demographics.length === n) {
    const cellSums = new Map();
    const cellCounts = new Map();
    const keys = new Array(n);
    for (let i = 0; i < n; i++) {
      const k = `${demographics[i].ageBand}|${demographics[i].sex}`;
      keys[i] = k;
      cellSums.set(k, (cellSums.get(k) || 0) + yLab[i]);
      cellCounts.set(k, (cellCounts.get(k) || 0) + 1);
    }
    const asPred = new Array(n);
    const shrinkPrior = 2;
    for (let i = 0; i < n; i++) {
      const k = keys[i];
      const looGm = (sumY - yLab[i]) / (n - 1);
      const cMinus = (cellCounts.get(k) || 1) - 1;
      if (cMinus > 0) {
        const cellMeanMinus = ((cellSums.get(k) || 0) - yLab[i]) / cMinus;
        const w = cMinus / (cMinus + shrinkPrior);
        asPred[i] = w * cellMeanMinus + (1 - w) * looGm;
      } else {
        asPred[i] = looGm;
      }
    }
    const asStats = computeErrorStats(yLab, asPred);
    ageSexBaseline = {
      available: true,
      method: 'loo_age_sex_empirical_bayes_shrinkage',
      cellCount: cellCounts.size,
      ...asStats,
      se: roundN(asStats.rmse / Math.sqrt(n), 6),
    };
  }

  // 5. Baseline 3: Prior-Wave Baseline (Real-Data-Only)
  let priorWaveBaseline = { available: false, reason: 'prior_wave_not_provided' };
  if (Number.isFinite(priorWaveMean)) {
    const pwPred = new Array(n).fill(priorWaveMean);
    const pwStats = computeErrorStats(yLab, pwPred);
    priorWaveBaseline = {
      available: true,
      priorWaveMean: roundN(priorWaveMean, 6),
      absMeanError: roundN(Math.abs(core.meanY - priorWaveMean), 6),
      ...pwStats,
    };
  }

  const candidates = [{ id: 'grand_mean', rmse: gmStats.rmse, mae: gmStats.mae }];
  if (ageSexBaseline.available) candidates.push({ id: 'age_sex_regression', rmse: ageSexBaseline.rmse, mae: ageSexBaseline.mae });
  if (priorWaveBaseline.available) candidates.push({ id: 'prior_wave', rmse: priorWaveBaseline.rmse, mae: priorWaveBaseline.mae });
  candidates.sort((a, b) => a.rmse - b.rmse);
  const bestBaseline = candidates[0];

  const twinsAddPositiveSkill = Boolean(
    core.r > 0.1 &&
    core.substitutability.varianceReductionPct >= 1.0 &&
    core.ppiPlusPlus.rawSe < core.classical.rawSe &&
    ppiLooStats.rmse < gmStats.rmse,
  );
  const rawTwinsBeatBestRealDataBaseline = rawTwinStats.rmse < bestBaseline.rmse;
  const ppiBeatsBestRealDataBaseline = ppiLooStats.rmse < bestBaseline.rmse;

  let verdict = 'real_data_baseline_wins';
  let verdictKo = '실제 데이터 단독 기준선이 더 우수하므로 현재 디지털 트윈 예측은 추가 검증 없이 대체 사용을 권장하지 않습니다.';
  let verdictEn = 'Real-data-only baseline outperforms or matches twins; digital twins do not add verified predictive skill here.';
  if (twinsAddPositiveSkill && rawTwinsBeatBestRealDataBaseline && ppiBeatsBestRealDataBaseline) {
    verdict = 'twins_add_value';
    verdictKo = '디지털 트윈 예측이 실제 데이터 기준선을 능가하며 PPI++ 보정으로 표본 분산을 유의하게 절감합니다.';
    verdictEn = 'Digital twins beat real-data-only baselines and PPI++ reduces estimation variance meaningfully.';
  } else if (twinsAddPositiveSkill && ppiBeatsBestRealDataBaseline) {
    verdict = 'calibration_required_for_value';
    verdictKo = '원시 디지털 트윈은 편향이 있으나 소표본 인간 앵커로 PPI++ 보정을 거치면 실제 데이터 기준선보다 정밀합니다.';
    verdictEn = 'Raw twins exhibit bias, but PPI++ calibration with small human anchor samples beats real-data-only baselines.';
  } else if (twinsAddPositiveSkill) {
    verdict = 'calibration_required_for_value';
    verdictKo = 'PPI++ 보정은 인간 단독 평균 대비 분산을 줄이지만 인구통계 또는 직전 웨이브 기준선과 병행 검증이 필요합니다.';
    verdictEn = 'PPI++ reduces variance relative to the classical grand mean, though demographic or prior-wave baselines remain competitive.';
  }

  return {
    rawTwin: { ...rawTwinStats, se: core.naive.se },
    ppiPlusPlusLoo: { ...ppiLooStats, se: core.ppiPlusPlus.se },
    baselines: {
      grandMean: { available: true, ...gmStats, se: core.classical.se },
      ageSexRegression: ageSexBaseline,
      priorWave: priorWaveBaseline,
    },
    bestRealDataBaseline: bestBaseline,
    skillVerdict: {
      twinsAddPositiveSkill,
      rawTwinsBeatBestRealDataBaseline,
      ppiBeatsBestRealDataBaseline,
      verdict,
      verdictKo,
      verdictEn,
    },
  };
}

function evaluateTemporalDrift({ cell, priorWaveMean, currentWaveMean, scaleType, sigmaY, thresholds }) {
  const resolvedPrior = Number.isFinite(priorWaveMean)
    ? priorWaveMean
    : (Number.isFinite(cell?.priorWaveValue) ? cell.priorWaveValue : (Number.isFinite(cell?.wave2024) ? cell.wave2024 : null));
  const resolvedCurrent = Number.isFinite(currentWaveMean)
    ? currentWaveMean
    : (Number.isFinite(cell?.currentWaveValue) ? cell.currentWaveValue : (Number.isFinite(cell?.wave2025) ? cell.wave2025 : null));

  const resolvedScale = scaleType || cell?.scaleType || 'continuous';
  if (resolvedPrior === null || resolvedCurrent === null) {
    return {
      evaluated: false,
      temporalDriftWarning: false,
      driftSeverity: 'none',
      reason: 'prior_or_current_wave_not_available',
      scaleType: resolvedScale,
    };
  }

  const modPp = Number.isFinite(thresholds?.proportionDriftModeratePp) ? thresholds.proportionDriftModeratePp : 5.0;
  const highPp = Number.isFinite(thresholds?.proportionDriftHighPp) ? thresholds.proportionDriftHighPp : 10.0;
  const modSd = Number.isFinite(thresholds?.continuousDriftModerateSd) ? thresholds.continuousDriftModerateSd : 0.25;
  const highSd = Number.isFinite(thresholds?.continuousDriftHighSd) ? thresholds.continuousDriftHighSd : 0.5;

  const shiftRaw = resolvedCurrent - resolvedPrior;
  let shiftPp = null;
  let shiftSdUnits = null;
  let driftSeverity = 'low';
  let temporalDriftWarning = false;

  if (resolvedScale === 'proportion') {
    shiftPp = roundN(shiftRaw * 100, 3);
    const absPp = Math.abs(shiftPp);
    if (absPp >= highPp) {
      driftSeverity = 'high';
      temporalDriftWarning = true;
    } else if (absPp >= modPp) {
      driftSeverity = 'moderate';
      temporalDriftWarning = true;
    }
  } else if (resolvedScale === 'percent') {
    shiftPp = roundN(shiftRaw, 3);
    const absPp = Math.abs(shiftPp);
    if (absPp >= highPp) {
      driftSeverity = 'high';
      temporalDriftWarning = true;
    } else if (absPp >= modPp) {
      driftSeverity = 'moderate';
      temporalDriftWarning = true;
    }
  } else {
    const denom = Math.max(sigmaY || 0, 1e-6);
    shiftSdUnits = roundN(Math.abs(shiftRaw) / denom, 4);
    if (shiftSdUnits >= highSd) {
      driftSeverity = 'high';
      temporalDriftWarning = true;
    } else if (shiftSdUnits >= modSd) {
      driftSeverity = 'moderate';
      temporalDriftWarning = true;
    }
  }

  return {
    evaluated: true,
    benchmarkCellId: cell?.id || null,
    measuredReference: Boolean(cell?.measured),
    agency: cell?.agency || null,
    period: cell?.period || null,
    scaleType: resolvedScale,
    priorWaveMean: roundN(resolvedPrior, 6),
    currentWaveMean: roundN(resolvedCurrent, 6),
    shiftRaw: roundN(shiftRaw, 6),
    shiftPp,
    shiftSdUnits,
    driftSeverity,
    temporalDriftWarning,
    warningMessageKo: temporalDriftWarning
      ? `직전 웨이브 대비 급격한 시계열 변화(${shiftPp !== null ? `${shiftPp > 0 ? '+' : ''}${shiftPp}%p` : `${shiftSdUnits} SD`})가 감지되어 과거 앵커에 고정된 트윈 외삽 시 주의가 필요합니다.`
      : '직전 웨이브 대비 시계열 드리프트가 허용 범위 내에 있습니다.',
    warningMessageEn: temporalDriftWarning
      ? `Substantial cross-wave shift (${shiftPp !== null ? `${shiftPp > 0 ? '+' : ''}${shiftPp} pp` : `${shiftSdUnits} SD`}) detected; static twin extrapolation from prior-wave anchors risks distribution-shift error.`
      : 'Cross-wave shift is within nominal drift bounds.',
  };
}

function generateBenchmarkSamples({ cell, n, N, correlation, twinBias, seed }) {
  const trueVal = typeof cell?.value === 'number' && Number.isFinite(cell.value)
    ? cell.value
    : (Number.isFinite(cell?.currentWaveValue) ? cell.currentWaveValue : 0.5);
  const scaleType = cell?.scaleType || 'proportion';
  const sigma = scaleType === 'likert10' ? 1.45 : (scaleType === 'continuous' ? 1.8 : Math.sqrt(Math.max(0.04, trueVal * (1 - trueVal))));
  const corr = cl(correlation, -0.98, 0.98);
  const orth = Math.sqrt(Math.max(0, 1 - corr * corr));

  const ageBands = ['18-29', '30-39', '40-49', '50-59', '60-69', '70+'];
  const ageShift = { '18-29': 0.12, '30-39': 0.06, '40-49': 0.01, '50-59': -0.04, '60-69': -0.09, '70+': -0.14 };

  const clampByScale = v => {
    if (scaleType === 'proportion') return cl(v, 0, 1);
    if (scaleType === 'likert10') return cl(v, 0, 10);
    if (scaleType === 'continuous') return Math.max(0, v);
    return v;
  };

  const yLab = new Array(n);
  const yHatLab = new Array(n);
  const demographics = new Array(n);
  for (let i = 0; i < n; i++) {
    const ab = ageBands[hashStr(`bm:${seed}:ab:${i}`) % ageBands.length];
    const sex = (hashStr(`bm:${seed}:sx:${i}`) & 1) ? '여성' : '남성';
    demographics[i] = { ageBand: ab, sex };
    const shift = (ageShift[ab] || 0) * sigma * 0.45;
    const z1 = randn(`bm:${seed}:l:${i}`);
    const z2 = randn(`bm:${seed}:le:${i}`);
    yLab[i] = roundN(clampByScale(trueVal + shift + sigma * 0.65 * z1), 6);
    yHatLab[i] = roundN(clampByScale(trueVal + twinBias + shift + sigma * 0.65 * (corr * z1 + orth * z2)), 6);
  }

  const yHatUnlab = new Array(N);
  const unlabeledDemographics = new Array(N);
  for (let j = 0; j < N; j++) {
    const ab = ageBands[hashStr(`bm:${seed}:uab:${j}`) % ageBands.length];
    const sex = (hashStr(`bm:${seed}:usx:${j}`) & 1) ? '여성' : '남성';
    unlabeledDemographics[j] = { ageBand: ab, sex };
    const shift = (ageShift[ab] || 0) * sigma * 0.45;
    const z1 = randn(`bm:${seed}:u:${j}`);
    const z2 = randn(`bm:${seed}:ue:${j}`);
    yHatUnlab[j] = roundN(clampByScale(trueVal + twinBias + shift + sigma * 0.65 * (corr * z1 + orth * z2)), 6);
  }

  return { yLab, yHatLab, yHatUnlab, demographics, unlabeledDemographics, scaleType, trueVal };
}

export function listBenchmarkCells(filePath = DEFAULT_BENCHMARK_CELLS_PATH) {
  const loaded = loadPanelBenchmarkCells(filePath);
  return Object.values(loaded.cells).map(cell => ({
    id: cell.id,
    aliases: Array.isArray(cell.aliases) ? cell.aliases.slice() : [],
    labelKo: cell.labelKo,
    labelEn: cell.labelEn,
    domain: cell.domain,
    value: cell.value,
    wave2024: cell.wave2024 ?? null,
    wave2025: cell.wave2025 ?? null,
    deltaPp: cell.deltaPp ?? null,
    scaleType: cell.scaleType,
    unit: cell.unit,
    measured: Boolean(cell.measured),
    temporalDriftTest: Boolean(cell.temporalDriftTest),
    agency: cell.agency,
    period: cell.period,
    reference: cell.reference,
  }));
}

export function runPPICalibration(payload = {}, opts = {}) {
  const t0 = Date.now();
  if (!isPlainObj(payload)) return badRequest('PPI calibration payload must be a JSON object');
  // Strict single-pass validation & snapshot cloning (reads every untrusted property/element strictly once)
  const snapRes = cloneAndValidateUntrusted(payload, 'ppi_calibrate', 0);
  if (!snapRes.ok) return badRequest(snapRes.error);
  const snap = snapRes.value;

  const benchmarkPath = opts.benchmarkCellsPath || DEFAULT_BENCHMARK_CELLS_PATH;
  const loadedBench = loadPanelBenchmarkCells(benchmarkPath);

  const hasKey = (obj, k) => Boolean(obj && Object.hasOwn(obj, k));
  const pickAlias = (obj, keys) => {
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (hasKey(obj, k)) return { has: true, key: k, val: obj[k] };
    }
    return { has: false, key: null, val: undefined };
  };

  const pMode = pickAlias(snap, ['mode']);
  const pAlpha = pickAlias(snap, ['alpha']);
  const pSeed = pickAlias(snap, ['seed']);
  const pCellId = pickAlias(snap, ['benchmarkCellId', 'cellId']);
  const pScaleType = pickAlias(snap, ['scaleType']);
  const pPrior = pickAlias(snap, ['priorWaveMean']);
  const pCurrent = pickAlias(snap, ['currentWaveMean']);
  const pIncCov = pickAlias(snap, ['includeCoverageCheck']);
  const pCovTrials = pickAlias(snap, ['coverageTrials']);
  const pN = pickAlias(snap, ['N']);
  const pSmallN = pickAlias(snap, ['n']);
  const pCorr = pickAlias(snap, ['correlation']);
  const pBias = pickAlias(snap, ['twinBias']);

  const pYHatUnlab = pickAlias(snap, ['yHatUnlab', 'unlabeledPredictions', 'twinPredictions']);
  const pYLab = pickAlias(snap, ['yLab', 'humanObserved', 'labeledObserved']);
  const pYHatLab = pickAlias(snap, ['yHatLab', 'labeledPredictions', 'twinLabeledPredictions']);
  const pDemo = pickAlias(snap, ['demographics']);
  const pUnlabDemo = pickAlias(snap, ['unlabeledDemographics']);

  let alpha = DEFAULT_ALPHA;
  if (pAlpha.has && pAlpha.val !== undefined && pAlpha.val !== null) {
    if (typeof pAlpha.val !== 'number' || !Number.isFinite(pAlpha.val) || pAlpha.val < MIN_ALPHA || pAlpha.val > MAX_ALPHA) {
      return badRequest(`alpha must be a finite number in [${MIN_ALPHA}, ${MAX_ALPHA}]`);
    }
    alpha = pAlpha.val;
  }

  let seed = 2026;
  if (pSeed.has && pSeed.val !== undefined && pSeed.val !== null) {
    if (typeof pSeed.val !== 'number' || !Number.isInteger(pSeed.val) || Math.abs(pSeed.val) > Number.MAX_SAFE_INTEGER) {
      return badRequest('seed must be a safe integer');
    }
    seed = cleanZero(pSeed.val);
  }

  let includeCoverageCheck = false;
  if (pIncCov.has && pIncCov.val !== undefined && pIncCov.val !== null) {
    if (typeof pIncCov.val !== 'boolean') return badRequest('includeCoverageCheck must be a boolean');
    includeCoverageCheck = pIncCov.val;
  }

  let coverageTrials = DEFAULT_COVERAGE_TRIALS;
  if (pCovTrials.has && pCovTrials.val !== undefined && pCovTrials.val !== null) {
    if (typeof pCovTrials.val !== 'number' || !Number.isInteger(pCovTrials.val) || pCovTrials.val < MIN_COVERAGE_TRIALS || pCovTrials.val > MAX_COVERAGE_TRIALS) {
      return badRequest(`coverageTrials must be an integer in [${MIN_COVERAGE_TRIALS}, ${MAX_COVERAGE_TRIALS}]`);
    }
    coverageTrials = cleanZero(pCovTrials.val);
  }

  let cell = null;
  if (pCellId.has && pCellId.val !== undefined && pCellId.val !== null) {
    if (typeof pCellId.val !== 'string' || !pCellId.val.trim() || pCellId.val.length > 64) {
      return badRequest('benchmarkCellId must be a non-empty string up to 64 characters');
    }
    cell = resolveBenchmarkCell(pCellId.val, benchmarkPath);
    if (!cell) return badRequest(`unknown benchmarkCellId: ${scrubText(pCellId.val, 48)}`);
  }

  const validScaleTypes = new Set(['proportion', 'percent', 'likert10', 'continuous']);
  let scaleType = null;
  if (pScaleType.has && pScaleType.val !== undefined && pScaleType.val !== null) {
    if (typeof pScaleType.val !== 'string' || !validScaleTypes.has(pScaleType.val)) {
      return badRequest('scaleType must be one of proportion, percent, likert10, continuous');
    }
    scaleType = pScaleType.val;
  }

  let priorWaveMean = null;
  if (pPrior.has && pPrior.val !== undefined && pPrior.val !== null) {
    if (typeof pPrior.val !== 'number' || !Number.isFinite(pPrior.val) || Math.abs(pPrior.val) > MAX_ABS_PPI_VALUE) {
      return badRequest(`priorWaveMean must be a finite number with magnitude <= ${MAX_ABS_PPI_VALUE}`);
    }
    priorWaveMean = cleanZero(pPrior.val);
  }

  let currentWaveMean = null;
  if (pCurrent.has && pCurrent.val !== undefined && pCurrent.val !== null) {
    if (typeof pCurrent.val !== 'number' || !Number.isFinite(pCurrent.val) || Math.abs(pCurrent.val) > MAX_ABS_PPI_VALUE) {
      return badRequest(`currentWaveMean must be a finite number with magnitude <= ${MAX_ABS_PPI_VALUE}`);
    }
    currentWaveMean = cleanZero(pCurrent.val);
  }

  const hasDirectArrays = pYLab.has || pYHatLab.has || pYHatUnlab.has;
  let mode = 'direct';
  if (pMode.has && pMode.val !== undefined && pMode.val !== null) {
    if (pMode.val !== 'direct' && pMode.val !== 'benchmark') {
      return badRequest("mode must be 'direct' or 'benchmark'");
    }
    mode = pMode.val;
  } else if (!hasDirectArrays && cell) {
    mode = 'benchmark';
  }

  let yLab;
  let yHatLab;
  let yHatUnlab;
  let demographics = null;
  let benchmarkGeneratorMeta = null;

  if (mode === 'benchmark' && !hasDirectArrays) {
    const targetCell = cell || resolveBenchmarkCell('kmp_2024_2025_generative_ai_use', benchmarkPath);
    if (!targetCell) return badRequest('benchmark mode requires a valid benchmarkCellId');
    cell = targetCell;

    let n = 60;
    if (pSmallN.has && pSmallN.val !== undefined && pSmallN.val !== null) {
      if (typeof pSmallN.val !== 'number' || !Number.isInteger(pSmallN.val) || pSmallN.val < MIN_LABELED || pSmallN.val > MAX_LABELED) {
        return badRequest(`n must be an integer in [${MIN_LABELED}, ${MAX_LABELED}]`);
      }
      n = cleanZero(pSmallN.val);
    }
    let N = 360;
    if (pN.has && pN.val !== undefined && pN.val !== null) {
      if (typeof pN.val !== 'number' || !Number.isInteger(pN.val) || pN.val < MIN_UNLABELED || pN.val > MAX_UNLABELED) {
        return badRequest(`N must be an integer in [${MIN_UNLABELED}, ${MAX_UNLABELED}]`);
      }
      N = cleanZero(pN.val);
    }
    let correlation = 0.72;
    if (pCorr.has && pCorr.val !== undefined && pCorr.val !== null) {
      if (typeof pCorr.val !== 'number' || !Number.isFinite(pCorr.val) || pCorr.val < -1 || pCorr.val > 1) {
        return badRequest('correlation must be a finite number in [-1, 1]');
      }
      correlation = cleanZero(pCorr.val);
    }
    let twinBias = 0.08;
    if (pBias.has && pBias.val !== undefined && pBias.val !== null) {
      if (typeof pBias.val !== 'number' || !Number.isFinite(pBias.val) || Math.abs(pBias.val) > MAX_ABS_PPI_VALUE) {
        return badRequest(`twinBias must be a finite number with magnitude <= ${MAX_ABS_PPI_VALUE}`);
      }
      twinBias = cleanZero(pBias.val);
    }

    const gen = generateBenchmarkSamples({ cell: targetCell, n, N, correlation, twinBias, seed });
    yLab = gen.yLab;
    yHatLab = gen.yHatLab;
    yHatUnlab = gen.yHatUnlab;
    demographics = gen.demographics;
    if (!scaleType) scaleType = gen.scaleType;
    benchmarkGeneratorMeta = {
      n,
      N,
      correlation: roundN(correlation, 4),
      twinBias: roundN(twinBias, 4),
      seed,
      anchorValue: gen.trueVal,
      anchorMeasured: Boolean(targetCell.measured),
    };
  } else {
    if (!pYLab.has || !pYHatLab.has) {
      return badRequest('at least 2 paired labeled observations (yLab, yHatLab) are required');
    }
    if (!pYHatUnlab.has) {
      return badRequest('at least 1 unlabeled twin prediction (yHatUnlab) is required');
    }
    const extYLab = extractNumericArray(pYLab.val, 'yLab', MIN_LABELED, MAX_LABELED);
    if (!extYLab.ok) return badRequest(extYLab.error);
    const extYHatLab = extractNumericArray(pYHatLab.val, 'yHatLab', MIN_LABELED, MAX_LABELED);
    if (!extYHatLab.ok) return badRequest(extYHatLab.error);
    if (extYLab.values.length !== extYHatLab.values.length) {
      return badRequest(`yLab length (${extYLab.values.length}) must equal yHatLab length (${extYHatLab.values.length})`);
    }
    const extYHatUnlab = extractNumericArray(pYHatUnlab.val, 'yHatUnlab', MIN_UNLABELED, MAX_UNLABELED);
    if (!extYHatUnlab.ok) return badRequest(extYHatUnlab.error);

    yLab = extYLab.values;
    yHatLab = extYHatLab.values;
    yHatUnlab = extYHatUnlab.values;

    if (pDemo.has && pDemo.val !== undefined && pDemo.val !== null) {
      const extDemo = extractDemographicsArray(pDemo.val, yLab.length, MAX_LABELED, 'demographics', 'labeled sample');
      if (!extDemo.ok) return badRequest(extDemo.error);
      demographics = extDemo.values;
    }
    if (pUnlabDemo.has && pUnlabDemo.val !== undefined && pUnlabDemo.val !== null) {
      const extUnlabDemo = extractDemographicsArray(pUnlabDemo.val, yHatUnlab.length, MAX_UNLABELED, 'unlabeledDemographics', 'unlabeled sample');
      if (!extUnlabDemo.ok) return badRequest(extUnlabDemo.error);
    }
  }

  const core = computeCorePpiStats(yLab, yHatLab, yHatUnlab, alpha);
  const effectivePrior = priorWaveMean !== null
    ? priorWaveMean
    : (Number.isFinite(cell?.priorWaveValue) ? cell.priorWaveValue : (Number.isFinite(cell?.wave2024) ? cell.wave2024 : null));
  const effectiveCurrent = currentWaveMean !== null
    ? currentWaveMean
    : (Number.isFinite(cell?.currentWaveValue) ? cell.currentWaveValue : (Number.isFinite(cell?.wave2025) ? cell.wave2025 : core.meanY));

  const horseRace = computeBaselineHorseRace(yLab, yHatLab, core, demographics, effectivePrior);
  const temporalDrift = evaluateTemporalDrift({
    cell,
    priorWaveMean: effectivePrior,
    currentWaveMean: effectiveCurrent,
    scaleType: scaleType || cell?.scaleType || (core.meanY >= 0 && core.meanY <= 1 && core.varY <= 0.26 ? 'proportion' : 'continuous'),
    sigmaY: Math.sqrt(Math.max(0, core.varY)),
    thresholds: loadedBench.evaluationThresholds,
  });

  let coverageDiagnostics = null;
  if (includeCoverageCheck) {
    coverageDiagnostics = runCoverageDiagnostics({
      n: core.n,
      N: core.N,
      r: core.r,
      twinBias: core.naive.estimatedBias,
      sigmaY: Math.sqrt(Math.max(0, core.varY)),
      alpha,
      trials: coverageTrials,
      seed,
    });
  }

  const stripRaw = obj => {
    const out = { ...obj };
    delete out.rawEstimate;
    delete out.rawVariance;
    delete out.rawSe;
    return out;
  };

  return {
    ok: true,
    schema: PPI_SCHEMA,
    mode,
    alpha: roundN(alpha, 4),
    zScore: roundN(core.z, 6),
    sampleSizes: {
      labeledHumanN: core.n,
      unlabeledTwinN: core.N,
      ratioSmallToLarge: roundN(core.n / core.N, 6),
    },
    benchmarkCell: cell
      ? {
          id: cell.id,
          labelKo: cell.labelKo,
          labelEn: cell.labelEn,
          value: cell.value,
          wave2024: cell.wave2024 ?? null,
          wave2025: cell.wave2025 ?? null,
          deltaPp: cell.deltaPp ?? null,
          measured: Boolean(cell.measured),
          agency: cell.agency,
          period: cell.period,
          reference: cell.reference,
        }
      : null,
    benchmarkGenerator: benchmarkGeneratorMeta,
    estimators: {
      naiveSynthetic: stripRaw(core.naive),
      classical: stripRaw(core.classical),
      classicPpi: stripRaw(core.classicPpi),
      ppiPlusPlus: stripRaw(core.ppiPlusPlus),
    },
    substitutability: core.substitutability,
    horseRace,
    temporalDrift,
    coverageDiagnostics,
    runtimeMs: Date.now() - t0,
    estimated: true,
    disclaimer: PPI_DISCLAIMER,
  };
}
