// Verified Korean Statistical Calibration Anchor loader, Kalman-gain error-correction
// assimilator, and post-stratification weighter for KO-OP macro simulation.
//
// Zero external npm dependencies (Node.js 22 ESM only).
// Measured public statistics and estimated model outputs are kept strictly separate.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as econ from '../../public/economy/econ-core.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = path.resolve(MODULE_DIR, '..', '..');
export const DEFAULT_ANCHORS_PATH = path.join(MODULE_DIR, 'data', 'kr-calibration-anchors.json');
export const ANCHOR_SCHEMA = 'koop-kr-calibration-anchors/1';
const BANNED_PUNCTUATION_RE = /[\u2013\u2014\u00B7]/;
const FORBIDDEN_OBJECT_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

export const ANCHOR_BOUNDS = Object.freeze({
  schema: ANCHOR_SCHEMA,
  economy: Object.freeze({
    cpiYoYPct: Object.freeze([-5, 25]),
    bokInflationTargetPct: Object.freeze([0, 10]),
    baseRatePct: Object.freeze([0, 20]),
    unemploymentRatePct: Object.freeze([0.5, 25]),
    minWageKrw: Object.freeze([5000, 50000]),
    basicPensionKrw: Object.freeze([100000, 2000000]),
    rateToCpiPassThrough1Pp: Object.freeze([0.01, 2.0]),
    businessClosureRatesPct: Object.freeze({
      keys: Object.freeze(['food', 'trade', 'arts', 'other']),
      range: Object.freeze([0.5, 60]),
    }),
  }),
  demography: Object.freeze({
    nationalTfr: Object.freeze([0.2, 4.0]),
    seoulTfr: Object.freeze([0.15, 4.0]),
    nationalAge65SharePct: Object.freeze([5, 60]),
    seoulCrudeDeathRate: Object.freeze([1, 25]),
    ageGroupAdultShares: Object.freeze({
      keys: Object.freeze(['18_29', '30_39', '40_49', '50_59', '60_plus']),
      range: Object.freeze([0.01, 0.8]),
      sumRange: Object.freeze([0.99, 1.01]),
    }),
  }),
  psycheAndSocial: Object.freeze({
    lonelinessRate: Object.freeze([0.01, 0.9]),
    stressPerceptionRate: Object.freeze([0.01, 0.9]),
    meanLifeSatisfaction10: Object.freeze([1, 10]),
    dailyContactsMean: Object.freeze([0.5, 30]),
    opinionSdFloor: Object.freeze([0.05, 1.5]),
  }),
  mobility: Object.freeze({
    avgDailyTripsModelRef: Object.freeze([0.2, 15]),
    liveObservations: Object.freeze({
      seoulLivingPopTotal: Object.freeze([5000000, 15000000]),
      seoulBusMonthlySampleRidership: Object.freeze([1, 500000000]),
      seoulDistrictStoreCount: Object.freeze([1000, 200000]),
    }),
  }),
  assimilationDefaults: Object.freeze({
    gainK: Object.freeze([0, 1]),
    shockDampenFactor: Object.freeze([0, 1]),
    policyDampenFactor: Object.freeze([0, 1]),
    maxAggNudge: Object.freeze([0.001, 0.1]),
    maxPieNudge: Object.freeze([0.01, 2.5]),
    maxPriceScaleNudge: Object.freeze([0.001, 0.08]),
    maxLedgerEntries: Object.freeze([2, 500]),
  }),
});

export const CALIBRATION_DISCLAIMER =
  'Kalman-gain error-correction adjusts model estimates gently toward static Korean public reference anchors while dampening during active shocks or policy experiments. Outputs remain model estimates, not official statistics or predictions.';

export const FALLBACK_ANCHORS = Object.freeze({
  schema: 'koop-kr-calibration-anchors/1',
  measured: true,
  updatedAt: '2026-12-22',
  economy: {
    cpiYoYPct: 2.7,
    bokInflationTargetPct: 2.0,
    baseRatePct: 3.25,
    unemploymentRatePct: 3.5,
    minWageKrw: 10320,
    basicPensionKrw: 349700,
    rateToCpiPassThrough1Pp: 0.12,
    businessClosureRatesPct: { food: 14.7, trade: 13.0, arts: 13.5, other: 10.5 },
    sources: [
      {
        metric: 'cpiYoYPct',
        agency: 'Statistics Korea',
        period: '2026-11',
        reference: 'Consumer Price Index November 2026 (2.7% YoY)',
        measured: true,
      },
      {
        metric: 'bokInflationTargetPct',
        agency: 'Bank of Korea',
        period: 'medium-term',
        reference: 'Bank of Korea medium-term CPI target (2.0%)',
        measured: true,
      },
      {
        metric: 'unemploymentRatePct',
        agency: 'KO-OP economy baseline',
        period: '2026-baseline',
        reference: 'Steady-state model unemployment anchor (3.5%)',
        measured: false,
      },
    ],
  },
  demography: {
    nationalTfr: 0.75,
    seoulTfr: 0.58,
    nationalAge65SharePct: 20.03,
    seoulCrudeDeathRate: 5.7,
    ageGroupAdultShares: {
      '18_29': 0.1549,
      '30_39': 0.1493,
      '40_49': 0.174,
      '50_59': 0.1962,
      '60_plus': 0.3256,
    },
    sources: [],
  },
  psycheAndSocial: {
    lonelinessRate: 0.211,
    stressPerceptionRate: 0.259,
    meanLifeSatisfaction10: 6.4,
    dailyContactsMean: 4.81,
    opinionSdFloor: 0.30,
    sources: [],
  },
  mobility: {
    seoulLivingPopRefFile: 'research/seoulsim/data/living-pop-gu-2025.json',
    kosisSidoRefFile: 'research/nationsim/data/kosis_calib.json',
    avgDailyTripsModelRef: 2.35,
    sources: [],
  },
  assimilationDefaults: {
    gainK: 0.25,
    shockDampenFactor: 0.25,
    policyDampenFactor: 0.40,
    maxAggNudge: 0.025,
    maxPieNudge: 0.45,
    maxPriceScaleNudge: 0.015,
    maxLedgerEntries: 50,
  },
});

function cleanZero(v) {
  return Object.is(v, -0) ? 0 : v;
}

function safeNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? cleanZero(v) : Number.NaN;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return Number.NaN;
    const n = Number(s);
    return Number.isFinite(n) ? cleanZero(n) : Number.NaN;
  }
  return Number.NaN;
}

function clamp(v, a, b) {
  if (!Number.isFinite(v)) return cleanZero(a);
  return cleanZero(v < a ? a : v > b ? b : v);
}

function finiteOr(v, fallback) {
  const n = safeNum(v);
  return Number.isFinite(n) ? n : cleanZero(fallback);
}

function roundScale(v, scale) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const scaled = v * scale;
  if (!Number.isFinite(scaled)) return cleanZero(v);
  return cleanZero(Math.round(scaled) / scale);
}

function r3(v) {
  return roundScale(v, 1000);
}

function r4(v) {
  return roundScale(v, 10000);
}

function r5(v) {
  return roundScale(v, 100000);
}

function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isValidIsoDate(val) {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function validateNumberRange(errors, label, val, range, { integer = false } = {}) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    errors.push(`${label} must be a finite number`);
    return false;
  }
  if (integer && !Number.isInteger(val)) {
    errors.push(`${label} must be an integer`);
    return false;
  }
  const [lo, hi] = range;
  if (val < lo || val > hi) {
    errors.push(`${label} (${val}) out of bounds [${lo}, ${hi}]`);
    return false;
  }
  return true;
}

function validateSourcesArray(errors, sectionName, sources) {
  if (!Array.isArray(sources) || sources.length === 0) {
    errors.push(`${sectionName}.sources must be a non-empty array`);
    return;
  }
  for (let i = 0; i < sources.length; i++) {
    const entry = sources[i];
    const prefix = `${sectionName}.sources[${i}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${prefix} must be an object`);
      continue;
    }
    for (const field of ['metric', 'agency', 'period', 'reference']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        errors.push(`${prefix}.${field} must be a non-empty string`);
      }
    }
    if (typeof entry.measured !== 'boolean') {
      errors.push(`${prefix}.measured must be a boolean`);
    }
  }
}

function checkJump(errors, warnings, label, prevVal, nextVal, maxRelJump, floor) {
  if (typeof prevVal !== 'number' || !Number.isFinite(prevVal)) return;
  if (typeof nextVal !== 'number' || !Number.isFinite(nextVal)) return;
  const denom = Math.max(Math.abs(prevVal), floor);
  const rel = Math.abs(nextVal - prevVal) / denom;
  if (rel > maxRelJump) {
    errors.push(
      `outlier jump for ${label}: previous ${prevVal}, candidate ${nextVal} (relative delta ${(rel * 100).toFixed(1)}% > ${(maxRelJump * 100).toFixed(1)}%)`,
    );
  } else if (rel > maxRelJump * 0.6 && rel > 0) {
    warnings.push(`notable shift for ${label}: ${prevVal} -> ${nextVal}`);
  }
}

export function validateKoreanAnchors(raw, opts = {}) {
  const errors = [];
  const warnings = [];
  const prevAnchors = isPlainObject(opts.prevAnchors) ? opts.prevAnchors : null;
  const allowLargeJump = Boolean(opts.allowLargeJump);
  const maxRelativeJump = clamp(finiteOr(opts.maxRelativeJump, 0.5), 0.05, 5.0);
  const checkRefFiles = Boolean(opts.checkRefFiles);
  const repoRoot = opts.repoRoot ? path.resolve(String(opts.repoRoot)) : DEFAULT_REPO_ROOT;

  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['anchors root must be a JSON object'], warnings, normalized: null };
  }

  let serialized = '';
  try {
    serialized = JSON.stringify(raw);
  } catch {
    return { ok: false, errors: ['anchors object is not JSON serializable'], warnings, normalized: null };
  }
  if (BANNED_PUNCTUATION_RE.test(serialized)) {
    errors.push('anchors JSON must not contain banned punctuation (U+2013, U+2014, U+00B7)');
  }

  if (raw.schema !== ANCHOR_SCHEMA) {
    errors.push(`schema must equal "${ANCHOR_SCHEMA}"`);
  }
  if (typeof raw.measured !== 'boolean') {
    errors.push('measured must be a boolean');
  }
  if (!isValidIsoDate(raw.updatedAt)) {
    errors.push('updatedAt must be a valid YYYY-MM-DD date');
  }

  for (const sec of ['economy', 'demography', 'psycheAndSocial', 'mobility', 'assimilationDefaults']) {
    if (!isPlainObject(raw[sec])) {
      errors.push(`missing required section "${sec}"`);
    }
  }
  if (errors.length > 0 && (!isPlainObject(raw.economy) || !isPlainObject(raw.demography) || !isPlainObject(raw.psycheAndSocial) || !isPlainObject(raw.mobility) || !isPlainObject(raw.assimilationDefaults))) {
    return { ok: false, errors, warnings, normalized: null };
  }

  // Economy section
  const eco = raw.economy;
  const ecoB = ANCHOR_BOUNDS.economy;
  for (const key of ['cpiYoYPct', 'bokInflationTargetPct', 'baseRatePct', 'unemploymentRatePct', 'minWageKrw', 'basicPensionKrw', 'rateToCpiPassThrough1Pp']) {
    validateNumberRange(errors, `economy.${key}`, eco[key], ecoB[key]);
  }
  if (!isPlainObject(eco.businessClosureRatesPct)) {
    errors.push('economy.businessClosureRatesPct must be an object');
  } else {
    for (const k of ecoB.businessClosureRatesPct.keys) {
      validateNumberRange(errors, `economy.businessClosureRatesPct.${k}`, eco.businessClosureRatesPct[k], ecoB.businessClosureRatesPct.range);
    }
  }
  validateSourcesArray(errors, 'economy', eco.sources);

  // Demography section
  const demo = raw.demography;
  const demoB = ANCHOR_BOUNDS.demography;
  for (const key of ['nationalTfr', 'seoulTfr', 'nationalAge65SharePct', 'seoulCrudeDeathRate']) {
    validateNumberRange(errors, `demography.${key}`, demo[key], demoB[key]);
  }
  if (!isPlainObject(demo.ageGroupAdultShares)) {
    errors.push('demography.ageGroupAdultShares must be an object');
  } else {
    let shareSum = 0;
    let allValid = true;
    for (const k of demoB.ageGroupAdultShares.keys) {
      const ok = validateNumberRange(errors, `demography.ageGroupAdultShares.${k}`, demo.ageGroupAdultShares[k], demoB.ageGroupAdultShares.range);
      if (ok) shareSum += demo.ageGroupAdultShares[k];
      else allValid = false;
    }
    if (allValid) {
      const [sLo, sHi] = demoB.ageGroupAdultShares.sumRange;
      if (shareSum < sLo || shareSum > sHi) {
        errors.push(`demography.ageGroupAdultShares sum (${r4(shareSum)}) must be within [${sLo}, ${sHi}]`);
      }
    }
  }
  validateSourcesArray(errors, 'demography', demo.sources);

  // Psyche and social section
  const psy = raw.psycheAndSocial;
  const psyB = ANCHOR_BOUNDS.psycheAndSocial;
  for (const key of ['lonelinessRate', 'stressPerceptionRate', 'meanLifeSatisfaction10', 'dailyContactsMean', 'opinionSdFloor']) {
    validateNumberRange(errors, `psycheAndSocial.${key}`, psy[key], psyB[key]);
  }
  validateSourcesArray(errors, 'psycheAndSocial', psy.sources);

  // Mobility section
  const mob = raw.mobility;
  const mobB = ANCHOR_BOUNDS.mobility;
  validateNumberRange(errors, 'mobility.avgDailyTripsModelRef', mob.avgDailyTripsModelRef, mobB.avgDailyTripsModelRef);
  for (const refKey of ['seoulLivingPopRefFile', 'kosisSidoRefFile']) {
    const val = mob[refKey];
    if (typeof val !== 'string' || !val.trim() || val.includes('..') || path.isAbsolute(val)) {
      errors.push(`mobility.${refKey} must be a safe relative repo path`);
    } else if (checkRefFiles) {
      const fullPath = path.resolve(repoRoot, val);
      const relCheck = path.relative(repoRoot, fullPath);
      if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
        errors.push(`mobility.${refKey} resolves outside repo root`);
      } else if (!fs.existsSync(fullPath)) {
        errors.push(`mobility.${refKey} does not exist: ${val}`);
      } else {
        try {
          const parsedRef = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
          if (!isPlainObject(parsedRef)) errors.push(`mobility.${refKey} must contain a JSON object`);
        } catch {
          errors.push(`mobility.${refKey} is not valid JSON: ${val}`);
        }
      }
    }
  }
  if (mob.liveObservations !== undefined) {
    if (!isPlainObject(mob.liveObservations)) {
      errors.push('mobility.liveObservations must be an object when present');
    } else {
      for (const [obsKey, obsRec] of Object.entries(mob.liveObservations)) {
        if (FORBIDDEN_OBJECT_KEYS.has(obsKey)) {
          errors.push(`mobility.liveObservations.${obsKey} is not an allowed key`);
          continue;
        }
        if (!isPlainObject(obsRec)) {
          errors.push(`mobility.liveObservations.${obsKey} must be an object`);
          continue;
        }
        const range =
          Object.hasOwn(mobB.liveObservations, obsKey) && Array.isArray(mobB.liveObservations[obsKey])
            ? mobB.liveObservations[obsKey]
            : null;
        if (range) {
          validateNumberRange(errors, `mobility.liveObservations.${obsKey}.value`, obsRec.value, range);
        } else if (typeof obsRec.value !== 'number' || !Number.isFinite(obsRec.value)) {
          errors.push(`mobility.liveObservations.${obsKey}.value must be a finite number`);
        }
        if (obsRec.measured !== true) {
          errors.push(`mobility.liveObservations.${obsKey}.measured must be true`);
        }
        for (const f of ['agency', 'period', 'reference']) {
          if (typeof obsRec[f] !== 'string' || !obsRec[f].trim()) {
            errors.push(`mobility.liveObservations.${obsKey}.${f} must be a non-empty string`);
          }
        }
      }
    }
  }
  validateSourcesArray(errors, 'mobility', mob.sources);

  // Assimilation defaults
  const asim = raw.assimilationDefaults;
  const asimB = ANCHOR_BOUNDS.assimilationDefaults;
  for (const key of ['gainK', 'shockDampenFactor', 'policyDampenFactor', 'maxAggNudge', 'maxPieNudge', 'maxPriceScaleNudge']) {
    validateNumberRange(errors, `assimilationDefaults.${key}`, asim[key], asimB[key]);
  }
  validateNumberRange(errors, 'assimilationDefaults.maxLedgerEntries', asim.maxLedgerEntries, asimB.maxLedgerEntries, { integer: true });

  // Outlier jump guard against previous anchors
  if (prevAnchors && !allowLargeJump && errors.length === 0) {
    const jumpSpecs = [
      ['economy.cpiYoYPct', prevAnchors.economy?.cpiYoYPct, eco.cpiYoYPct, 0.5],
      ['economy.bokInflationTargetPct', prevAnchors.economy?.bokInflationTargetPct, eco.bokInflationTargetPct, 0.5],
      ['economy.baseRatePct', prevAnchors.economy?.baseRatePct, eco.baseRatePct, 0.5],
      ['economy.unemploymentRatePct', prevAnchors.economy?.unemploymentRatePct, eco.unemploymentRatePct, 0.5],
      ['economy.minWageKrw', prevAnchors.economy?.minWageKrw, eco.minWageKrw, 500],
      ['economy.basicPensionKrw', prevAnchors.economy?.basicPensionKrw, eco.basicPensionKrw, 10000],
      ['demography.nationalTfr', prevAnchors.demography?.nationalTfr, demo.nationalTfr, 0.1],
      ['demography.seoulTfr', prevAnchors.demography?.seoulTfr, demo.seoulTfr, 0.1],
      ['demography.nationalAge65SharePct', prevAnchors.demography?.nationalAge65SharePct, demo.nationalAge65SharePct, 1.0],
      ['demography.seoulCrudeDeathRate', prevAnchors.demography?.seoulCrudeDeathRate, demo.seoulCrudeDeathRate, 0.5],
      ['psycheAndSocial.lonelinessRate', prevAnchors.psycheAndSocial?.lonelinessRate, psy.lonelinessRate, 0.05],
      ['psycheAndSocial.stressPerceptionRate', prevAnchors.psycheAndSocial?.stressPerceptionRate, psy.stressPerceptionRate, 0.05],
      ['psycheAndSocial.meanLifeSatisfaction10', prevAnchors.psycheAndSocial?.meanLifeSatisfaction10, psy.meanLifeSatisfaction10, 0.5],
      ['psycheAndSocial.dailyContactsMean', prevAnchors.psycheAndSocial?.dailyContactsMean, psy.dailyContactsMean, 0.5],
      ['mobility.avgDailyTripsModelRef', prevAnchors.mobility?.avgDailyTripsModelRef, mob.avgDailyTripsModelRef, 0.2],
    ];
    for (const [label, prevVal, nextVal, floor] of jumpSpecs) {
      checkJump(errors, warnings, label, prevVal, nextVal, maxRelativeJump, floor);
    }
    if (isPlainObject(prevAnchors.mobility?.liveObservations) && isPlainObject(mob.liveObservations)) {
      for (const [obsKey, obsRec] of Object.entries(mob.liveObservations)) {
        if (FORBIDDEN_OBJECT_KEYS.has(obsKey)) continue;
        const prevObs = Object.hasOwn(prevAnchors.mobility.liveObservations, obsKey)
          ? prevAnchors.mobility.liveObservations[obsKey]
          : null;
        if (isPlainObject(prevObs)) {
          checkJump(errors, warnings, `mobility.liveObservations.${obsKey}`, prevObs.value, obsRec.value, maxRelativeJump, 100);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    normalized: errors.length === 0 ? cloneJson(raw) : null,
  };
}

export function loadKoreanAnchorsStrict(filePath = DEFAULT_ANCHORS_PATH, opts = {}) {
  if (!filePath || typeof filePath !== 'string') {
    return { ok: false, anchors: null, error: 'anchors file path is required', errors: ['anchors file path is required'], warnings: [] };
  }
  if (!fs.existsSync(filePath)) {
    const msg = 'anchors file not found';
    return { ok: false, anchors: null, error: msg, errors: [msg], warnings: [] };
  }
  let rawText;
  try {
    rawText = fs.readFileSync(filePath, 'utf8');
  } catch {
    const msg = 'failed to read anchors file';
    return { ok: false, anchors: null, error: msg, errors: [msg], warnings: [] };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const msg = 'anchors file contains invalid JSON';
    return { ok: false, anchors: null, error: msg, errors: [msg], warnings: [] };
  }
  const checked = validateKoreanAnchors(parsed, opts);
  if (!checked.ok) {
    return {
      ok: false,
      anchors: null,
      error: checked.errors[0] || 'anchors validation failed',
      errors: checked.errors,
      warnings: checked.warnings,
    };
  }
  return {
    ok: true,
    anchors: checked.normalized,
    error: null,
    errors: [],
    warnings: checked.warnings,
  };
}

export function loadKoreanAnchors(filePath = DEFAULT_ANCHORS_PATH) {
  const fallback = cloneJson(FALLBACK_ANCHORS);
  if (!filePath || !fs.existsSync(filePath)) {
    return fallback;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      ...fallback,
      ...raw,
      schema: typeof raw.schema === 'string' ? raw.schema : fallback.schema,
      measured: raw.measured !== undefined ? Boolean(raw.measured) : true,
      economy: {
        ...fallback.economy,
        ...(raw.economy && typeof raw.economy === 'object' ? raw.economy : {}),
        businessClosureRatesPct: {
          ...fallback.economy.businessClosureRatesPct,
          ...(raw.economy?.businessClosureRatesPct || {}),
        },
        sources: Array.isArray(raw.economy?.sources) ? raw.economy.sources.slice() : fallback.economy.sources,
      },
      demography: {
        ...fallback.demography,
        ...(raw.demography && typeof raw.demography === 'object' ? raw.demography : {}),
        ageGroupAdultShares: {
          ...fallback.demography.ageGroupAdultShares,
          ...(raw.demography?.ageGroupAdultShares || {}),
        },
        sources: Array.isArray(raw.demography?.sources) ? raw.demography.sources.slice() : fallback.demography.sources,
      },
      psycheAndSocial: {
        ...fallback.psycheAndSocial,
        ...(raw.psycheAndSocial && typeof raw.psycheAndSocial === 'object' ? raw.psycheAndSocial : {}),
        sources: Array.isArray(raw.psycheAndSocial?.sources)
          ? raw.psycheAndSocial.sources.slice()
          : fallback.psycheAndSocial.sources,
      },
      mobility: {
        ...fallback.mobility,
        ...(raw.mobility && typeof raw.mobility === 'object' ? raw.mobility : {}),
        sources: Array.isArray(raw.mobility?.sources) ? raw.mobility.sources.slice() : fallback.mobility.sources,
      },
      assimilationDefaults: {
        ...fallback.assimilationDefaults,
        ...(raw.assimilationDefaults && typeof raw.assimilationDefaults === 'object' ? raw.assimilationDefaults : {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function computeEffectiveGain(opts = {}) {
  const cleanOpts = opts && typeof opts === 'object' ? opts : {};
  const defaults = cleanOpts.anchors?.assimilationDefaults || FALLBACK_ANCHORS.assimilationDefaults;
  const baseGain = clamp(finiteOr(cleanOpts.gainK, finiteOr(defaults.gainK, 0.25)), 0, 1);
  const shockDampenFactor = clamp(finiteOr(cleanOpts.shockDampenFactor, finiteOr(defaults.shockDampenFactor, 0.25)), 0, 1);
  const policyDampenFactor = clamp(finiteOr(cleanOpts.policyDampenFactor, finiteOr(defaults.policyDampenFactor, 0.40)), 0, 1);
  const activeShockCount = Math.max(0, Math.floor(finiteOr(cleanOpts.activeShockCount, 0)));
  const nonDefaultPolicyCount = Math.max(0, Math.floor(finiteOr(cleanOpts.nonDefaultPolicyCount, 0)));
  const forced = Boolean(cleanOpts.force);

  const shockDampened = !forced && activeShockCount > 0;
  const policyDampened = !forced && nonDefaultPolicyCount > 0;

  let effective = baseGain;
  if (shockDampened) effective *= shockDampenFactor;
  if (policyDampened) effective *= policyDampenFactor;

  return {
    baseGain: r4(baseGain),
    gainK: r4(clamp(effective, 0, 1)),
    shockDampened,
    policyDampened,
    activeShockCount,
    nonDefaultPolicyCount,
    forced,
  };
}

function recomputeCpiFromState(baseData, econState, vatOverride) {
  const S = baseData.sectors.length;
  const baseVat = clamp(finiteOr(baseData.policy0?.vat, 0.1), 0, 0.5);
  const rawVat = safeNum(vatOverride);
  const vat = Number.isFinite(rawVat) ? clamp(rawVat, 0, 0.5) : baseVat;
  const vatF = (1 + vat) / (1 + baseVat);

  let goodsCpi = 0;
  for (let s = 0; s < S; s++) {
    goodsCpi += baseData.cpiW[s] * econState.p[s] * (baseData.shopSector[s] ? vatF : 1);
  }
  let rentSum = 0;
  for (let g = 0; g < econState.Rres.length; g++) {
    rentSum += econState.Rres[g];
  }
  const rentAvg = rentSum / Math.max(1, econState.Rres.length);
  const rentW = clamp(finiteOr(baseData.cpiRentW, 0), 0, 1);
  const nextCpi = goodsCpi * (1 - rentW) + rentW * rentAvg;
  return Number.isFinite(nextCpi) ? cleanZero(nextCpi) : finiteOr(econState.cpi, 1);
}

export function calibrateMacroState(scope, baseData, econState, econIndicators, anchors, opts = {}) {
  const cleanOpts = opts && typeof opts === 'object' ? opts : {};
  const ref = anchors && typeof anchors === 'object' ? anchors : FALLBACK_ANCHORS;
  const defaults = ref.assimilationDefaults || FALLBACK_ANCHORS.assimilationDefaults;
  const priorInd = econIndicators || econ.indicators(baseData, econState);

  const gain = computeEffectiveGain({
    anchors: ref,
    gainK: cleanOpts.gainK,
    shockDampenFactor: cleanOpts.shockDampenFactor,
    policyDampenFactor: cleanOpts.policyDampenFactor,
    activeShockCount: cleanOpts.activeShockCount,
    nonDefaultPolicyCount: cleanOpts.nonDefaultPolicyCount,
    force: cleanOpts.force,
  });

  const bokTarget = clamp(finiteOr(ref.economy?.bokInflationTargetPct, 2.0), -20, 50);
  const latestCpi = clamp(finiteOr(ref.economy?.cpiYoYPct, 2.7), -20, 50);
  const rawTargetCpiYoY = safeNum(cleanOpts.targetCpiYoY);
  const hasTargetCpiYoY = Number.isFinite(rawTargetCpiYoY);
  const targetCpiYoY = clamp(
    hasTargetCpiYoY ? rawTargetCpiYoY : r4(0.5 * bokTarget + 0.5 * latestCpi),
    -50,
    100,
  );

  const rawTargetUnemployment = safeNum(cleanOpts.targetUnemploymentPct);
  const targetUnemployment = clamp(
    Number.isFinite(rawTargetUnemployment)
      ? rawTargetUnemployment
      : finiteOr(ref.economy?.unemploymentRatePct, 3.5),
    0,
    50,
  );

  const histLen = econState.hist?.length || 52;
  const histIdx = ((econState.week % histLen) + histLen) % histLen;
  const histCpi = clamp(finiteOr(econState.hist?.[histIdx], 1), 0.1, 10);
  const targetCpiLevel = cleanZero(histCpi * (1 + targetCpiYoY / 100));

  const priorCpiYoY = finiteOr(priorInd.cpiYoY, 0);
  const priorUnemployment = finiteOr(priorInd.unemployment, targetUnemployment);
  const priorCpi = finiteOr(econState.cpi, 1);
  const priorPie = finiteOr(econState.pie, targetCpiYoY);
  const priorAgg = finiteOr(econState.agg, 0);

  const maxPieNudge = clamp(finiteOr(cleanOpts.maxPieNudge, finiteOr(defaults.maxPieNudge, 0.45)), 0.01, 2.0);
  const maxAggNudge = clamp(finiteOr(cleanOpts.maxAggNudge, finiteOr(defaults.maxAggNudge, 0.025)), 0.001, 0.08);
  const maxPriceScaleNudge = clamp(
    finiteOr(cleanOpts.maxPriceScaleNudge, finiteOr(defaults.maxPriceScaleNudge, 0.015)),
    0.001,
    0.05,
  );

  // 1. CPI YoY innovation -> inflation expectation (econState.pie) nudge
  const cpiInnovation = cleanZero(targetCpiYoY - priorCpiYoY);
  const pieNudge = clamp(gain.gainK * cpiInnovation, -maxPieNudge, maxPieNudge);
  const nextPie = clamp(priorPie + pieNudge, -5, 15);
  const appliedPieNudge = cleanZero(nextPie - priorPie);
  econState.pie = nextPie;

  // 2. Unemployment innovation -> aggregate demand gap (econState.agg) nudge
  // Higher unemployment than target (innovation < 0) boosts aggregate demand (+agg) to raise vacancies/hires.
  const unempInnovation = cleanZero(targetUnemployment - priorUnemployment);
  const aggNudge = cleanZero(clamp(-gain.gainK * unempInnovation * 0.02, -maxAggNudge, maxAggNudge));
  const nextAgg = clamp(priorAgg + aggNudge, -0.15, 0.15);
  const appliedAggNudge = cleanZero(nextAgg - priorAgg);
  econState.agg = nextAgg;

  // 3. Price-level drift innovation -> gentle sector price index stabilization (econState.p)
  const priceLevelInnovation = cleanZero(targetCpiLevel - priorCpi);
  const priceDriftRatio = priorCpi > 0.05 ? cleanZero(targetCpiLevel / priorCpi - 1) : 0;
  const priceScaleDelta = clamp(gain.gainK * priceDriftRatio, -maxPriceScaleNudge, maxPriceScaleNudge);
  if (Math.abs(priceScaleDelta) > 1e-9) {
    const scale = 1 + priceScaleDelta;
    for (let s = 0; s < econState.p.length; s++) {
      econState.p[s] = clamp(econState.p[s] * scale, 0.5, 3.0);
    }
    econState.cpi = recomputeCpiFromState(baseData, econState, cleanOpts.vat);
  }

  const posteriorInd = econ.indicators(baseData, econState);

  const cpiSourceEntry = Array.isArray(ref.economy?.sources)
    ? ref.economy.sources.find(s => s && typeof s === 'object' && s.metric === 'cpiYoYPct' && typeof s.period === 'string' && s.period.trim())
    : null;
  const cpiPeriod = cpiSourceEntry?.period?.trim() || (typeof ref.updatedAt === 'string' && ref.updatedAt.trim() ? ref.updatedAt.trim() : '2026-11');
  const cpiSourceText = hasTargetCpiYoY
    ? 'Configured CPI YoY calibration target'
    : `Blended anchor: 50% Bank of Korea target (${bokTarget.toFixed(1)}%) + 50% Statistics Korea CPI YoY (${latestCpi.toFixed(1)}%, ${cpiPeriod})`;
  const rawUtcMs = safeNum(cleanOpts.utcMs);

  const rawScope = typeof scope === 'string' ? scope.trim().slice(0, 32).trim() : '';
  const cleanScope = rawScope && !FORBIDDEN_OBJECT_KEYS.has(rawScope) ? rawScope : 'nation';

  return {
    cycle: cleanZero(Math.max(0, Math.floor(finiteOr(cleanOpts.cycle, 0)))),
    utcMs: Number.isFinite(rawUtcMs) ? cleanZero(rawUtcMs) : Date.now(),
    scope: cleanScope,
    week: cleanZero(Math.max(0, Math.floor(finiteOr(cleanOpts.week, econState.week)))),
    gameDay: cleanZero(Math.max(0, Math.floor(finiteOr(cleanOpts.gameDay, econState.week * 7)))),
    gainK: gain.gainK,
    baseGainK: gain.baseGain,
    shockDampened: gain.shockDampened,
    policyDampened: gain.policyDampened,
    forced: gain.forced,
    priorEstimated: {
      cpiYoY: r3(priorCpiYoY),
      unemployment: r3(priorUnemployment),
      cpi: r4(priorCpi),
      pie: r3(priorPie),
      agg: r4(priorAgg),
    },
    posteriorEstimated: {
      cpiYoY: r3(posteriorInd.cpiYoY),
      unemployment: r3(posteriorInd.unemployment),
      cpi: r4(posteriorInd.cpi),
      pie: r3(econState.pie),
      agg: r4(econState.agg),
    },
    adjustments: [
      {
        metric: 'cpiYoY',
        targetField: 'pie',
        measured: r3(targetCpiYoY),
        priorEstimated: r3(priorCpiYoY),
        posteriorEstimated: r3(posteriorInd.cpiYoY),
        innovation: r3(cpiInnovation),
        appliedNudge: r4(appliedPieNudge),
        unit: '%',
        source: cpiSourceText,
      },
      {
        metric: 'unemployment',
        targetField: 'agg',
        measured: r3(targetUnemployment),
        priorEstimated: r3(priorUnemployment),
        posteriorEstimated: r3(posteriorInd.unemployment),
        innovation: r3(unempInnovation),
        appliedNudge: r5(appliedAggNudge),
        unit: '%',
        source: 'KO-OP steady-state unemployment anchor (economy-kr.json assumptions.unemploymentRate)',
      },
      {
        metric: 'priceLevel',
        targetField: 'p',
        measured: r4(targetCpiLevel),
        priorEstimated: r4(priorCpi),
        posteriorEstimated: r4(posteriorInd.cpi),
        innovation: r4(priceLevelInnovation),
        appliedNudge: r5(priceScaleDelta),
        unit: 'index',
        source: 'Implied CPI level from blended BoK target and Statistics Korea CPI YoY',
      },
    ],
    estimated: true,
  };
}

export function buildCalibrationSummary(ledger) {
  if (!Array.isArray(ledger) || ledger.length === 0) {
    return {
      totalEntries: 0,
      cycles: 0,
      latestCycle: null,
      latestUtcMs: null,
      shockDampenedCount: 0,
      policyDampenedCount: 0,
      byScope: {},
      meanAbsInnovation: {},
      estimated: true,
    };
  }

  const cycleSet = new Set();
  let totalEntries = 0;
  let latestCycle = 0;
  let latestUtcMs = null;
  let shockDampenedCount = 0;
  let policyDampenedCount = 0;
  const byScope = Object.create(null);
  const innovAcc = Object.create(null);

  for (const entry of ledger) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const sc = typeof entry.scope === 'string' ? entry.scope.trim().slice(0, 32).trim() : '';
    if (!sc || FORBIDDEN_OBJECT_KEYS.has(sc)) continue;
    totalEntries += 1;

    const cyc = cleanZero(Math.floor(finiteOr(entry.cycle, 0)));
    if (cyc > 0) {
      cycleSet.add(cyc);
      if (cyc > latestCycle) latestCycle = cyc;
    }
    const entryUtcMs = safeNum(entry.utcMs);
    if (Number.isFinite(entryUtcMs)) {
      latestUtcMs = latestUtcMs === null ? cleanZero(entryUtcMs) : cleanZero(Math.max(latestUtcMs, entryUtcMs));
    }
    if (entry.shockDampened) shockDampenedCount += 1;
    if (entry.policyDampened) policyDampenedCount += 1;

    if (!byScope[sc]) {
      byScope[sc] = {
        entries: 0,
        latestWeek: null,
        latestGainK: null,
        latestAdjustments: [],
      };
    }
    byScope[sc].entries += 1;
    const entryWeek = safeNum(entry.week);
    if (Number.isFinite(entryWeek)) {
      byScope[sc].latestWeek = cleanZero(entryWeek);
    }
    const entryGainK = safeNum(entry.gainK);
    if (Number.isFinite(entryGainK)) {
      byScope[sc].latestGainK = cleanZero(entryGainK);
    }
    if (Array.isArray(entry.adjustments)) {
      const cleanAdjustments = [];
      for (const a of entry.adjustments) {
        if (!a || typeof a !== 'object' || Array.isArray(a)) continue;
        const metric = typeof a.metric === 'string' ? a.metric.trim().slice(0, 64).trim() : '';
        if (!metric || FORBIDDEN_OBJECT_KEYS.has(metric)) continue;
        const measured = safeNum(a.measured);
        const priorEstimated = safeNum(a.priorEstimated);
        const posteriorEstimated = safeNum(a.posteriorEstimated);
        const innovation = safeNum(a.innovation);
        const appliedNudge = safeNum(a.appliedNudge);
        cleanAdjustments.push({
          metric,
          measured: Number.isFinite(measured) ? cleanZero(measured) : null,
          priorEstimated: Number.isFinite(priorEstimated) ? cleanZero(priorEstimated) : null,
          posteriorEstimated: Number.isFinite(posteriorEstimated) ? cleanZero(posteriorEstimated) : null,
          innovation: Number.isFinite(innovation) ? cleanZero(innovation) : null,
          appliedNudge: Number.isFinite(appliedNudge) ? cleanZero(appliedNudge) : null,
          unit: typeof a.unit === 'string' ? a.unit : undefined,
        });
        if (Number.isFinite(innovation)) {
          if (!innovAcc[metric]) innovAcc[metric] = { mean: 0, count: 0 };
          innovAcc[metric].count += 1;
          innovAcc[metric].mean += (Math.abs(innovation) - innovAcc[metric].mean) / innovAcc[metric].count;
        }
      }
      byScope[sc].latestAdjustments = cleanAdjustments;
    }
  }

  const meanAbsInnovation = Object.create(null);
  for (const metric of Object.keys(innovAcc)) {
    if (FORBIDDEN_OBJECT_KEYS.has(metric)) continue;
    const acc = innovAcc[metric];
    meanAbsInnovation[metric] = acc.count > 0 ? r4(acc.mean) : 0;
  }

  return {
    totalEntries,
    cycles: cycleSet.size,
    latestCycle: latestCycle > 0 ? latestCycle : null,
    latestUtcMs,
    shockDampenedCount,
    policyDampenedCount,
    byScope: Object.assign({}, byScope),
    meanAbsInnovation: Object.assign({}, meanAbsInnovation),
    estimated: true,
  };
}

export function computePostStratWeights(observedCountsByGroup, targetSharesByGroup, opts = {}) {
  const minWeight = clamp(finiteOr(opts.minWeight, 0.25), 0.01, 1.0);
  const maxWeight = clamp(finiteOr(opts.maxWeight, 4.0), 1.0, 20.0);
  const maxIter = Math.max(1, Math.floor(finiteOr(opts.maxIter, 30)));
  const tol = Math.max(1e-12, finiteOr(opts.tol, 1e-9));

  const obsObj = observedCountsByGroup && typeof observedCountsByGroup === 'object' ? observedCountsByGroup : {};
  const tgtObj = targetSharesByGroup && typeof targetSharesByGroup === 'object' ? targetSharesByGroup : {};

  const allKeys = Array.from(new Set([...Object.keys(obsObj), ...Object.keys(tgtObj)]))
    .filter(k => typeof k === 'string' && !FORBIDDEN_OBJECT_KEYS.has(k));
  const activeKeys = [];
  let totalObs = 0;

  for (const k of allKeys) {
    const n = finiteOr(obsObj[k], 0);
    if (n > 0) {
      activeKeys.push(k);
      totalObs += n;
    }
  }

  if (activeKeys.length === 0 || totalObs <= 0 || !Number.isFinite(totalObs)) {
    const emptyMap = Object.create(null);
    for (const k of allKeys) emptyMap[k] = 0;
    return {
      weights: Object.assign({}, emptyMap),
      observedShares: Object.assign({}, emptyMap),
      targetShares: Object.assign({}, emptyMap),
      weightedMean: 0,
      minWeight: 0,
      maxWeight: 0,
      clampedGroups: [],
      effectiveSampleSize: 0,
    };
  }

  const obsShares = Object.create(null);
  let rawTgtSum = 0;
  for (const k of activeKeys) {
    obsShares[k] = finiteOr(obsObj[k], 0) / totalObs;
    rawTgtSum += Math.max(0, finiteOr(tgtObj[k], 0));
  }

  const tgtShares = Object.create(null);
  const validTgtSum = rawTgtSum > 0 && Number.isFinite(rawTgtSum);
  for (const k of activeKeys) {
    tgtShares[k] = validTgtSum ? Math.max(0, finiteOr(tgtObj[k], 0)) / rawTgtSum : obsShares[k];
  }

  const w = Object.create(null);
  for (const k of activeKeys) {
    const ratio = obsShares[k] > 0 ? tgtShares[k] / obsShares[k] : 1;
    w[k] = clamp(ratio, minWeight, maxWeight);
  }

  // Iterative clipped renormalization onto bounded simplex: sum(obsShares[k] * w[k]) = 1
  for (let iter = 0; iter < maxIter; iter++) {
    let mean = 0;
    for (const k of activeKeys) mean += obsShares[k] * w[k];
    if (Math.abs(mean - 1) <= tol) break;

    let fixedSum = 0;
    let freeSum = 0;
    const freeKeys = [];
    for (const k of activeKeys) {
      const canMove = mean < 1 ? w[k] < maxWeight - 1e-12 : w[k] > minWeight + 1e-12;
      if (canMove) {
        freeKeys.push(k);
        freeSum += obsShares[k] * w[k];
      } else {
        fixedSum += obsShares[k] * w[k];
      }
    }
    if (freeKeys.length === 0 || freeSum <= 1e-15) break;

    const targetFreeSum = 1 - fixedSum;
    if (targetFreeSum <= 0) break;
    const scale = targetFreeSum / freeSum;
    for (const k of freeKeys) {
      w[k] = clamp(w[k] * scale, minWeight, maxWeight);
    }
  }

  const weights = Object.create(null);
  const observedSharesOut = Object.create(null);
  const targetSharesOut = Object.create(null);
  const clampedGroups = [];
  let weightedMean = 0;
  let sumW = 0;
  let sumW2 = 0;
  let actualMin = Infinity;
  let actualMax = -Infinity;

  for (const k of allKeys) {
    if (obsShares[k] === undefined) {
      weights[k] = 0;
      observedSharesOut[k] = 0;
      targetSharesOut[k] = 0;
      continue;
    }
    const wk = clamp(w[k], minWeight, maxWeight);
    const nk = finiteOr(obsObj[k], 0);
    weights[k] = r5(wk);
    observedSharesOut[k] = r5(obsShares[k]);
    targetSharesOut[k] = r5(tgtShares[k]);
    weightedMean += obsShares[k] * wk;
    sumW += nk * wk;
    sumW2 += nk * wk * wk;
    if (wk < actualMin) actualMin = wk;
    if (wk > actualMax) actualMax = wk;
    if (wk <= minWeight + 1e-6 || wk >= maxWeight - 1e-6) {
      clampedGroups.push(k);
    }
  }

  const ess = sumW2 > 0 && Number.isFinite(sumW2) ? (sumW * sumW) / sumW2 : 0;

  return {
    weights: Object.assign({}, weights),
    observedShares: Object.assign({}, observedSharesOut),
    targetShares: Object.assign({}, targetSharesOut),
    weightedMean: r5(weightedMean),
    minWeight: Number.isFinite(actualMin) ? r5(actualMin) : 0,
    maxWeight: Number.isFinite(actualMax) ? r5(actualMax) : 0,
    clampedGroups,
    effectiveSampleSize: r3(ess),
  };
}
