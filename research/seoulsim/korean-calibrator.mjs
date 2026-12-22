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
export const DEFAULT_ANCHORS_PATH = path.join(MODULE_DIR, 'data', 'kr-calibration-anchors.json');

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

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function finiteOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function r3(v) {
  return Math.round(v * 1000) / 1000;
}

function r4(v) {
  return Math.round(v * 10000) / 10000;
}

function r5(v) {
  return Math.round(v * 100000) / 100000;
}

function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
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
  const defaults = opts.anchors?.assimilationDefaults || FALLBACK_ANCHORS.assimilationDefaults;
  const baseGain = clamp(finiteOr(opts.gainK, finiteOr(defaults.gainK, 0.25)), 0, 1);
  const shockDampenFactor = clamp(finiteOr(opts.shockDampenFactor, finiteOr(defaults.shockDampenFactor, 0.25)), 0, 1);
  const policyDampenFactor = clamp(finiteOr(opts.policyDampenFactor, finiteOr(defaults.policyDampenFactor, 0.40)), 0, 1);
  const activeShockCount = Math.max(0, Math.floor(finiteOr(opts.activeShockCount, 0)));
  const nonDefaultPolicyCount = Math.max(0, Math.floor(finiteOr(opts.nonDefaultPolicyCount, 0)));
  const forced = Boolean(opts.force);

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
  const baseVat = finiteOr(baseData.policy0?.vat, 0.1);
  const vat = Number.isFinite(Number(vatOverride)) ? Number(vatOverride) : baseVat;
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
  const rentW = finiteOr(baseData.cpiRentW, 0);
  return goodsCpi * (1 - rentW) + rentW * rentAvg;
}

export function calibrateMacroState(scope, baseData, econState, econIndicators, anchors, opts = {}) {
  const ref = anchors && typeof anchors === 'object' ? anchors : FALLBACK_ANCHORS;
  const defaults = ref.assimilationDefaults || FALLBACK_ANCHORS.assimilationDefaults;
  const priorInd = econIndicators || econ.indicators(baseData, econState);

  const gain = computeEffectiveGain({
    anchors: ref,
    gainK: opts.gainK,
    shockDampenFactor: opts.shockDampenFactor,
    policyDampenFactor: opts.policyDampenFactor,
    activeShockCount: opts.activeShockCount,
    nonDefaultPolicyCount: opts.nonDefaultPolicyCount,
    force: opts.force,
  });

  const bokTarget = finiteOr(ref.economy?.bokInflationTargetPct, 2.0);
  const latestCpi = finiteOr(ref.economy?.cpiYoYPct, 2.7);
  const targetCpiYoY = Number.isFinite(Number(opts.targetCpiYoY))
    ? Number(opts.targetCpiYoY)
    : r4(0.5 * bokTarget + 0.5 * latestCpi);

  const targetUnemployment = Number.isFinite(Number(opts.targetUnemploymentPct))
    ? Number(opts.targetUnemploymentPct)
    : finiteOr(ref.economy?.unemploymentRatePct, 3.5);

  const histLen = econState.hist?.length || 52;
  const histIdx = ((econState.week % histLen) + histLen) % histLen;
  const histCpi = finiteOr(econState.hist?.[histIdx], 1);
  const targetCpiLevel = histCpi * (1 + targetCpiYoY / 100);

  const priorCpiYoY = finiteOr(priorInd.cpiYoY, 0);
  const priorUnemployment = finiteOr(priorInd.unemployment, targetUnemployment);
  const priorCpi = finiteOr(econState.cpi, 1);
  const priorPie = finiteOr(econState.pie, targetCpiYoY);
  const priorAgg = finiteOr(econState.agg, 0);

  const maxPieNudge = clamp(finiteOr(opts.maxPieNudge, finiteOr(defaults.maxPieNudge, 0.45)), 0.01, 2.0);
  const maxAggNudge = clamp(finiteOr(opts.maxAggNudge, finiteOr(defaults.maxAggNudge, 0.025)), 0.001, 0.08);
  const maxPriceScaleNudge = clamp(
    finiteOr(opts.maxPriceScaleNudge, finiteOr(defaults.maxPriceScaleNudge, 0.015)),
    0.001,
    0.05,
  );

  // 1. CPI YoY innovation -> inflation expectation (econState.pie) nudge
  const cpiInnovation = targetCpiYoY - priorCpiYoY;
  const pieNudge = clamp(gain.gainK * cpiInnovation, -maxPieNudge, maxPieNudge);
  const nextPie = clamp(priorPie + pieNudge, -5, 15);
  const appliedPieNudge = nextPie - priorPie;
  econState.pie = nextPie;

  // 2. Unemployment innovation -> aggregate demand gap (econState.agg) nudge
  // Higher unemployment than target (innovation < 0) boosts aggregate demand (+agg) to raise vacancies/hires.
  const unempInnovation = targetUnemployment - priorUnemployment;
  const aggNudge = clamp(-gain.gainK * unempInnovation * 0.02, -maxAggNudge, maxAggNudge);
  const nextAgg = clamp(priorAgg + aggNudge, -0.15, 0.15);
  const appliedAggNudge = nextAgg - priorAgg;
  econState.agg = nextAgg;

  // 3. Price-level drift innovation -> gentle sector price index stabilization (econState.p)
  const priceLevelInnovation = targetCpiLevel - priorCpi;
  const priceDriftRatio = priorCpi > 0.05 ? targetCpiLevel / priorCpi - 1 : 0;
  const priceScaleDelta = clamp(gain.gainK * priceDriftRatio, -maxPriceScaleNudge, maxPriceScaleNudge);
  if (Math.abs(priceScaleDelta) > 1e-9) {
    const scale = 1 + priceScaleDelta;
    for (let s = 0; s < econState.p.length; s++) {
      econState.p[s] = clamp(econState.p[s] * scale, 0.5, 3.0);
    }
    econState.cpi = recomputeCpiFromState(baseData, econState, opts.vat);
  }

  const posteriorInd = econ.indicators(baseData, econState);

  const cpiSourceText = Number.isFinite(Number(opts.targetCpiYoY))
    ? 'Configured CPI YoY calibration target'
    : `Blended anchor: 50% Bank of Korea target (${bokTarget.toFixed(1)}%) + 50% Statistics Korea CPI YoY (${latestCpi.toFixed(1)}%, 2026-11)`;

  return {
    cycle: Math.max(0, Math.floor(finiteOr(opts.cycle, 0))),
    utcMs: Number.isFinite(Number(opts.utcMs)) ? Number(opts.utcMs) : Date.now(),
    scope: String(scope || 'nation'),
    week: Math.max(0, Math.floor(finiteOr(opts.week, econState.week))),
    gameDay: Math.max(0, Math.floor(finiteOr(opts.gameDay, econState.week * 7))),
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
  let latestCycle = 0;
  let latestUtcMs = null;
  let shockDampenedCount = 0;
  let policyDampenedCount = 0;
  const byScope = {};
  const innovAcc = {};

  for (const entry of ledger) {
    if (!entry || typeof entry !== 'object') continue;
    const cyc = Math.floor(finiteOr(entry.cycle, 0));
    if (cyc > 0) {
      cycleSet.add(cyc);
      if (cyc > latestCycle) latestCycle = cyc;
    }
    if (Number.isFinite(Number(entry.utcMs))) {
      latestUtcMs = latestUtcMs === null ? Number(entry.utcMs) : Math.max(latestUtcMs, Number(entry.utcMs));
    }
    if (entry.shockDampened) shockDampenedCount += 1;
    if (entry.policyDampened) policyDampenedCount += 1;

    const sc = String(entry.scope || 'unknown');
    if (!byScope[sc]) {
      byScope[sc] = {
        entries: 0,
        latestWeek: null,
        latestGainK: null,
        latestAdjustments: [],
      };
    }
    byScope[sc].entries += 1;
    byScope[sc].latestWeek = entry.week ?? byScope[sc].latestWeek;
    byScope[sc].latestGainK = entry.gainK ?? byScope[sc].latestGainK;
    if (Array.isArray(entry.adjustments)) {
      byScope[sc].latestAdjustments = entry.adjustments.map(a => ({
        metric: a.metric,
        measured: a.measured,
        priorEstimated: a.priorEstimated,
        posteriorEstimated: a.posteriorEstimated,
        innovation: a.innovation,
        appliedNudge: a.appliedNudge,
        unit: a.unit,
      }));
      for (const a of entry.adjustments) {
        if (!a || typeof a.metric !== 'string' || !Number.isFinite(Number(a.innovation))) continue;
        if (!innovAcc[a.metric]) innovAcc[a.metric] = { sum: 0, count: 0 };
        innovAcc[a.metric].sum += Math.abs(Number(a.innovation));
        innovAcc[a.metric].count += 1;
      }
    }
  }

  const meanAbsInnovation = {};
  for (const [metric, acc] of Object.entries(innovAcc)) {
    meanAbsInnovation[metric] = acc.count > 0 ? r4(acc.sum / acc.count) : 0;
  }

  return {
    totalEntries: ledger.length,
    cycles: cycleSet.size,
    latestCycle: latestCycle > 0 ? latestCycle : null,
    latestUtcMs,
    shockDampenedCount,
    policyDampenedCount,
    byScope,
    meanAbsInnovation,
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

  const allKeys = Array.from(new Set([...Object.keys(obsObj), ...Object.keys(tgtObj)]));
  const activeKeys = [];
  let totalObs = 0;

  for (const k of allKeys) {
    const n = finiteOr(obsObj[k], 0);
    if (n > 0) {
      activeKeys.push(k);
      totalObs += n;
    }
  }

  if (activeKeys.length === 0 || totalObs <= 0) {
    return {
      weights: Object.fromEntries(allKeys.map(k => [k, 0])),
      observedShares: Object.fromEntries(allKeys.map(k => [k, 0])),
      targetShares: Object.fromEntries(allKeys.map(k => [k, 0])),
      weightedMean: 0,
      minWeight: 0,
      maxWeight: 0,
      clampedGroups: [],
      effectiveSampleSize: 0,
    };
  }

  const obsShares = {};
  let rawTgtSum = 0;
  for (const k of activeKeys) {
    obsShares[k] = finiteOr(obsObj[k], 0) / totalObs;
    rawTgtSum += Math.max(0, finiteOr(tgtObj[k], 0));
  }

  const tgtShares = {};
  for (const k of activeKeys) {
    tgtShares[k] = rawTgtSum > 0 ? Math.max(0, finiteOr(tgtObj[k], 0)) / rawTgtSum : obsShares[k];
  }

  const w = {};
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

  const weights = {};
  const observedSharesOut = {};
  const targetSharesOut = {};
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

  const ess = sumW2 > 0 ? (sumW * sumW) / sumW2 : 0;

  return {
    weights,
    observedShares: observedSharesOut,
    targetShares: targetSharesOut,
    weightedMean: r5(weightedMean),
    minWeight: Number.isFinite(actualMin) ? r5(actualMin) : 0,
    maxWeight: Number.isFinite(actualMax) ? r5(actualMax) : 0,
    clampedGroups,
    effectiveSampleSize: r3(ess),
  };
}
