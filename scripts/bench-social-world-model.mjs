#!/usr/bin/env node
// Reproducible Multi-Seed Social World Model (SWM) Benchmark for KO-OP (EASE Manifest).
// Evaluates 4 pillars across deterministic seeds [2026, 2027, 2028]:
//   Pillar A: 4-tier persona grounding progression on Peng et al. (Science Advances 2026) 5 distortions + Lukauskas (2026) Cronbach alpha
//   Pillar B: O(N) modal collapse vs raw Verbalized Sampling overshoot vs calibrated Distribution-First allocation (Ozkan 2026)
//   Pillar C: PPI++ vs Naive Synthetic vs Real-Data-Only baselines across 5%, 10%, 20% validation fractions + 2024->2025 Korea Media Panel temporal drift
//   Pillar D: Dynamic Decision Studio multi-arm RCT (Wave 1 static vs Wave 8 social diffusion equilibrium, liveMutated: false)
//
// Usage:
//   node scripts/bench-social-world-model.mjs [--seeds 2026,2027,2028] [--sample 360] [--waves 8] [--json]

import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  GROUNDING_TIERS,
  runTwinDistortionAudit,
} from '../research/seoulsim/society/twin-distortion-audit.mjs';
import {
  loadPersonaCorpus,
  cloneDeepPersonaForMind,
} from '../research/seoulsim/society/persona-corpus.mjs';
import {
  createBehavioralHistory,
  allocateDistributionFirst,
} from '../research/seoulsim/society/behavioral-history.mjs';
import { runPPICalibration } from '../research/seoulsim/society/ppi-calibration.mjs';
import { runDecisionStudio } from '../research/seoulsim/society/decision-studio.mjs';

export const SWM_BENCH_VERSION = '1.0.0';
export const DEFAULT_SEEDS = Object.freeze([2026, 2027, 2028]);
export const SWM_DISCLAIMER =
  'Reproducible multi-seed Social World Model benchmark over synthetic Korean deep personas and published Korean agency reference cells. Simulation, audit, and benchmark outputs are synthetic model estimates (estimated: true), strictly separated from measured: true official statistics.';

const FORBIDDEN_KEYS = new Set([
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

function cleanZero(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function roundN(v, digits = 4) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function canonicalize(value, seen = new WeakSet(), depth = 0) {
  if (value === null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? cleanZero(value) : null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'object') {
    if (seen.has(value)) return '[Circular]';
    if (depth > 64) return '[MaxDepth]';
    seen.add(value);
    try {
      if (Array.isArray(value)) {
        return value.map(x => canonicalize(x, seen, depth + 1));
      }
      const out = {};
      for (const k of Object.keys(value).sort()) {
        if (FORBIDDEN_KEYS.has(k)) continue;
        if (value[k] === undefined) continue;
        out[k] = canonicalize(value[k], seen, depth + 1);
      }
      return out;
    } finally {
      seen.delete(value);
    }
  }
  return null;
}

export function computeSwmConfigHash(cfg) {
  const canonical = canonicalize(cfg && typeof cfg === 'object' ? cfg : {});
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex').slice(0, 16);
}

function agg(vals, digits = 4) {
  const arr = vals.filter(v => typeof v === 'number' && Number.isFinite(v)).map(cleanZero);
  const n = arr.length;
  if (n === 0) return { mean: 0, sd: 0, min: 0, max: 0 };
  let sum = 0;
  let mn = arr[0];
  let mx = arr[0];
  for (let i = 0; i < n; i++) {
    sum += arr[i];
    if (arr[i] < mn) mn = arr[i];
    if (arr[i] > mx) mx = arr[i];
  }
  const mean = sum / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (arr[i] - mean) ** 2;
  const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;
  return {
    mean: roundN(mean, digits),
    sd: roundN(sd, digits),
    min: roundN(mn, digits),
    max: roundN(mx, digits),
  };
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const out = {
    seeds: [...DEFAULT_SEEDS],
    sample: 360,
    waves: 8,
    json: false,
  };
  const takeValue = (flag, idx) => {
    if (idx + 1 >= argv.length) throw new Error(`Missing value for ${flag}`);
    const val = argv[idx + 1];
    if (typeof val !== 'string' || val.startsWith('--') || !val.trim()) {
      throw new Error(`Invalid value '${val}' for ${flag}`);
    }
    return val.trim();
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      out.json = true;
    } else if (arg === '--seeds') {
      const raw = takeValue('--seeds', i);
      i += 1;
      const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
      if (parts.length < 1 || parts.length > 5) {
        throw new Error('--seeds must specify 1 to 5 comma-separated integers');
      }
      const parsed = [];
      for (const p of parts) {
        if (!/^-?\d+$/.test(p)) throw new Error(`Invalid integer seed: ${p}`);
        const n = Number(p);
        if (!Number.isSafeInteger(n)) throw new Error(`Seed out of safe range: ${p}`);
        parsed.push(cleanZero(n));
      }
      out.seeds = parsed;
    } else if (arg === '--sample' || arg === '--minds') {
      const raw = takeValue(arg, i);
      i += 1;
      if (!/^\d+$/.test(raw)) throw new Error(`${arg} must be an integer in [12, 360]`);
      const n = Number(raw);
      if (n < 12 || n > 360) throw new Error(`${arg} must be in [12, 360]`);
      out.sample = n;
    } else if (arg === '--waves' || arg === '--weeks') {
      const raw = takeValue(arg, i);
      i += 1;
      if (!/^\d+$/.test(raw)) throw new Error(`${arg} must be an integer in [2, 12]`);
      const n = Number(raw);
      if (n < 2 || n > 12) throw new Error(`${arg} must be in [2, 12]`);
      out.waves = n;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return out;
}

function buildMindMapFromCorpus(sampleCount) {
  const corpus = loadPersonaCorpus();
  const map = new Map();
  const cap = Math.min(sampleCount, corpus.personas.length);
  for (let i = 0; i < cap; i++) {
    const p = corpus.personas[i];
    const cloned = cloneDeepPersonaForMind(p);
    const b5Obj = cloned.psyche?.b5 || {};
    const m = {
      id: cloned.id,
      p: cloned.profile,
      psyche: {
        b5: [b5Obj.O ?? 0, b5Obj.C ?? 0, b5Obj.E ?? 0, b5Obj.A ?? 0, b5Obj.N ?? 0],
        jeong: cloned.psyche?.jeong ?? 55,
        nunchi: cloned.psyche?.nunchi ?? 55,
        ls: cloned.psyche?.lifeSat ?? 6.4,
        lonely: Boolean(cloned.psyche?.lonely),
        stress: Boolean(cloned.psyche?.stress),
        src: cloned.psyche?.stressSource || 'none',
      },
      grounding: {
        biasProfile: {
          lossAversion: cloned.boundedRationality ? (cloned.boundedRationality.lossAversionLambda - 1.4) / 1.8 : 0.55,
          statusQuoBias: cloned.boundedRationality?.statusQuoBias ?? 0.50,
          trustPrior: cloned.psyche?.trust ? 0.68 : 0.42,
        },
      },
    };
    const bhSeed = cloned.behavioralHistory?.length
      ? { v: 1, n: cloned.behavioralHistory.length, q: cloned.behavioralHistory.length, e: cloned.behavioralHistory }
      : null;
    m.behavioralHistory = createBehavioralHistory(m, bhSeed, null);
    map.set(m.id, m);
  }
  return map;
}

export function runSocialWorldModelBenchmark(opts = {}) {
  const t0 = Date.now();
  const seeds = Array.isArray(opts.seeds) && opts.seeds.length > 0 ? opts.seeds.map(s => cleanZero(Number(s))) : [...DEFAULT_SEEDS];
  const sample = Math.max(12, Math.min(360, Math.floor(Number(opts.sample ?? 360))));
  const waves = Math.max(2, Math.min(12, Math.floor(Number(opts.waves ?? 8))));

  const ease = {
    environment: {
      corpus: 'research/seoulsim/data/kr-deep-personas.json',
      benchmarkCells: 'research/seoulsim/data/kr-panel-benchmark-cells.json',
      sampleSize: sample,
      waves,
      clientImpactBytes: 0,
    },
    agents: {
      tiers: [...GROUNDING_TIERS],
      boundedRationality: true,
      behavioralHistoryRingMax: 24,
      distributionFirstSdRatioBounds: [0.85, 1.10],
    },
    simulationEngine: {
      benchmarkVersion: SWM_BENCH_VERSION,
      matchedRng: true,
      liveMutated: false,
      ppiValidationFractions: [0.05, 0.10, 0.20],
      decisionStudioTemplates: ['seoul_transit_climate_card', 'retail_dining_price_promo'],
    },
    evaluation: {
      distortionsFramework: 'Peng, Toubia et al. (Sep 2026) Science Advances doi:10.1126/sciadv.aeh8260',
      psychometricAudit: 'Lukauskas and Sarkauskaite (2026) arXiv:2608.14606',
      ppiReference: 'Wang et al. (Sep 2026) arXiv:2609.07987; Angelopoulos et al. (2023) Science',
      koreanPanelReference: 'Kim and Cho (2026) arXiv:2608.28615',
      distributionFirstReference: 'Ozkan (Jul 2026) arXiv:2607.18310',
    },
  };
  const configHash = computeSwmConfigHash({ ease, seeds });

  // Pillar A: 4-tier persona grounding progression on 5 distortions + Cronbach's alpha
  const tierAccum = Object.create(null);
  for (const tier of GROUNDING_TIERS) {
    tierAccum[tier] = {
      mae: [],
      distortionScore: [],
      sdRatio: [],
      individuationRatio: [],
      withinCellSdRatio: [],
      pdpFlatnessScore: [],
      maxSubgroupMaeSpread: [],
      absDesirabilityGap: [],
      verifiedBoundedEffects: [],
      boundedRationalityScore: [],
      meanCronbachAlpha: [],
      minCronbachAlpha: [],
      constructStructureMatchRate: [],
      constructCorrMae: [],
    };
  }
  let pillarAMonotonicAllSeeds = true;
  let fullDecoyLiftList = [];
  let fullLambdaList = [];
  let fullLossRejectList = [];
  let fullDefaultRetainList = [];

  for (const seed of seeds) {
    const audit = runTwinDistortionAudit(null, { source: 'deep_personas', seed, maxSample: sample });
    if (!audit.ok) throw new Error(`Twin audit failed on seed ${seed}: ${audit.detail || audit.error}`);
    if (!audit.monotonicLiftChecks.allPassed) pillarAMonotonicAllSeeds = false;
    fullDecoyLiftList.push(audit.boundedRationality.decoyLiftPp);
    fullLambdaList.push(audit.boundedRationality.meanLambda);
    fullLossRejectList.push(audit.boundedRationality.lossAversionRejectionRate);
    fullDefaultRetainList.push(audit.boundedRationality.defaultRetentionRate);
    for (const row of audit.tierProgression) {
      const acc = tierAccum[row.tier];
      for (const k of Object.keys(acc)) acc[k].push(row[k]);
    }
  }

  const pillarATiers = GROUNDING_TIERS.map(tier => {
    const acc = tierAccum[tier];
    return {
      tier,
      mae: agg(acc.mae, 4),
      distortionScore: agg(acc.distortionScore, 4),
      sdRatio: agg(acc.sdRatio, 4),
      individuationRatio: agg(acc.individuationRatio, 4),
      withinCellSdRatio: agg(acc.withinCellSdRatio, 4),
      pdpFlatnessScore: agg(acc.pdpFlatnessScore, 4),
      maxSubgroupMaeSpread: agg(acc.maxSubgroupMaeSpread, 4),
      absDesirabilityGap: agg(acc.absDesirabilityGap, 4),
      verifiedBoundedEffects: agg(acc.verifiedBoundedEffects, 2),
      boundedRationalityScore: agg(acc.boundedRationalityScore, 4),
      meanCronbachAlpha: agg(acc.meanCronbachAlpha, 4),
      minCronbachAlpha: agg(acc.minCronbachAlpha, 4),
      constructStructureMatchRate: agg(acc.constructStructureMatchRate, 4),
      constructCorrMae: agg(acc.constructCorrMae, 4),
    };
  });

  const pillarA = {
    tiers: pillarATiers,
    fullTierBoundedEconomics: {
      meanLambda: agg(fullLambdaList, 4),
      lossAversionRejectionRate: agg(fullLossRejectList, 4),
      defaultRetentionRate: agg(fullDefaultRetainList, 4),
      decoyLiftPp: agg(fullDecoyLiftList, 2),
    },
    gatePassed: Boolean(
      pillarAMonotonicAllSeeds &&
      pillarATiers[3].sdRatio.mean >= 0.75 &&
      pillarATiers[3].sdRatio.mean <= 1.20 &&
      pillarATiers[3].meanCronbachAlpha.mean >= 0.70 &&
      pillarATiers[3].verifiedBoundedEffects.mean === 3,
    ),
  };

  // Pillar B: O(N) modal collapse vs raw Verbalized Sampling overshoot vs calibrated Distribution-First (Ozkan 2026)
  const mindsMap = buildMindMapFromCorpus(sample);
  const likertOpts = [
    { id: 'opt_1', value: 1, label: 'Strongly Disagree' },
    { id: 'opt_2', value: 2, label: 'Disagree' },
    { id: 'opt_3', value: 3, label: 'Neutral' },
    { id: 'opt_4', value: 4, label: 'Agree' },
    { id: 'opt_5', value: 5, label: 'Strongly Agree' },
  ];
  const modalCollapsedTarget = [0.03, 0.07, 0.80, 0.07, 0.03];
  const rawVsOvershootTarget = [0.34, 0.11, 0.10, 0.11, 0.34];

  const colRawSd = [];
  const colCalSd = [];
  const colEmpSd = [];
  const colTvdCal = [];
  const colTvdRaw = [];
  const vsRawSd = [];
  const vsCalSd = [];
  const vsEmpSd = [];
  const vsTvdCal = [];
  const vsTvdRaw = [];
  let colDamp = '';
  let vsDamp = '';

  for (const seed of seeds) {
    const rCol = allocateDistributionFirst(mindsMap, {
      domain: 'spending',
      options: likertOpts,
      targetDistribution: modalCollapsedTarget,
      sdRatioBounds: [0.85, 1.10],
      seed,
    });
    const rVs = allocateDistributionFirst(mindsMap, {
      domain: 'spending',
      options: likertOpts,
      targetDistribution: rawVsOvershootTarget,
      sdRatioBounds: [0.85, 1.10],
      seed,
    });
    colRawSd.push(rCol.rawSdRatio);
    colCalSd.push(rCol.calibratedSdRatio);
    colEmpSd.push(rCol.empiricalSdRatio);
    colTvdCal.push(rCol.tvdVsCalibrated);
    colTvdRaw.push(rCol.tvdVsRawTarget);
    colDamp = rCol.dampingApplied;

    vsRawSd.push(rVs.rawSdRatio);
    vsCalSd.push(rVs.calibratedSdRatio);
    vsEmpSd.push(rVs.empiricalSdRatio);
    vsTvdCal.push(rVs.tvdVsCalibrated);
    vsTvdRaw.push(rVs.tvdVsRawTarget);
    vsDamp = rVs.dampingApplied;
  }

  const pillarB = {
    sampleCount: mindsMap.size,
    targetSdRatioBounds: [0.85, 1.10],
    modalCollapseCorrection: {
      dampingApplied: colDamp,
      rawSdRatio: agg(colRawSd, 4),
      calibratedSdRatio: agg(colCalSd, 4),
      empiricalSdRatio: agg(colEmpSd, 4),
      tvdVsRawTarget: agg(colTvdRaw, 4),
      tvdVsCalibrated: agg(colTvdCal, 4),
    },
    vsOvershootCorrection: {
      dampingApplied: vsDamp,
      rawSdRatio: agg(vsRawSd, 4),
      calibratedSdRatio: agg(vsCalSd, 4),
      empiricalSdRatio: agg(vsEmpSd, 4),
      tvdVsRawTarget: agg(vsTvdRaw, 4),
      tvdVsCalibrated: agg(vsTvdCal, 4),
    },
    gatePassed: Boolean(
      agg(colRawSd).mean < 0.65 &&
      agg(vsRawSd).mean > 1.25 &&
      agg(colEmpSd).mean >= 0.85 && agg(colEmpSd).mean <= 1.10 &&
      agg(vsEmpSd).mean >= 0.85 && agg(vsEmpSd).mean <= 1.10 &&
      agg(colTvdCal).mean <= 0.02 && agg(vsTvdCal).mean <= 0.02,
    ),
  };

  // Pillar C: PPI++ vs Naive Synthetic vs Real-Data-Only across 5%, 10%, 20% + 2024->2025 Korea Media Panel Temporal Drift
  const fractions = [0.05, 0.10, 0.20];
  const fractionResults = [];
  let ppiAllOk = true;

  for (const frac of fractions) {
    const nVal = Math.max(12, Math.round(sample * frac));
    const naiveErrs = [];
    const classErrs = [];
    const ppiPpErrs = [];
    const lambdas = [];
    const corrRs = [];
    const varReds = [];
    const savingsPcts = [];
    const ppiCovs = [];
    const naiveCovs = [];
    let ppiBeatsClassicalCount = 0;

    for (const seed of seeds) {
      const ppi = runPPICalibration({
        mode: 'benchmark',
        benchmarkCellId: 'kostat_2024_life_satisfaction',
        n: nVal,
        N: sample,
        correlation: 0.78,
        twinBias: 0.45,
        seed,
        includeCoverageCheck: true,
        coverageTrials: 120,
      });
      if (!ppi.ok) throw new Error(`PPI calibration failed on seed ${seed}: ${ppi.detail || ppi.error}`);
      const anchor = ppi.benchmarkGenerator.anchorValue;
      naiveErrs.push(Math.abs(ppi.estimators.naiveSynthetic.estimate - anchor));
      classErrs.push(Math.abs(ppi.estimators.classical.estimate - anchor));
      ppiPpErrs.push(Math.abs(ppi.estimators.ppiPlusPlus.estimate - anchor));
      lambdas.push(ppi.estimators.ppiPlusPlus.lambdaHat);
      corrRs.push(ppi.substitutability.pairedCorrelationR);
      varReds.push(ppi.substitutability.varianceReductionPct);
      savingsPcts.push(ppi.substitutability.humanMeasurementSavingsPct);
      ppiCovs.push(ppi.coverageDiagnostics.empiricalCoverage.ppiPlusPlus);
      naiveCovs.push(ppi.coverageDiagnostics.empiricalCoverage.naiveSynthetic);
      if (ppi.estimators.ppiPlusPlus.se <= ppi.estimators.classical.se + 1e-9) {
        ppiBeatsClassicalCount += 1;
      }
    }

    const row = {
      validationFraction: frac,
      labeledHumanN: nVal,
      unlabeledTwinN: sample,
      naiveAbsError: agg(naiveErrs, 4),
      classicalAbsError: agg(classErrs, 4),
      ppiPlusPlusAbsError: agg(ppiPpErrs, 4),
      lambdaHat: agg(lambdas, 4),
      pairedCorrelationR: agg(corrRs, 4),
      varianceReductionPct: agg(varReds, 2),
      humanMeasurementSavingsPct: agg(savingsPcts, 2),
      ppiPlusPlusCoverage95: agg(ppiCovs, 4),
      naiveCoverage95: agg(naiveCovs, 4),
      ppiBeatsClassicalSeRate: roundN(ppiBeatsClassicalCount / seeds.length, 4),
    };
    if (row.ppiPlusPlusAbsError.mean >= row.naiveAbsError.mean || row.ppiPlusPlusCoverage95.mean < 0.85) {
      ppiAllOk = false;
    }
    fractionResults.push(row);
  }

  const driftCells = [
    'kmp_2024_2025_generative_ai_use',
    'kmp_2024_2025_short_form_video_use',
  ];
  const temporalDriftTests = [];
  let driftAllDetected = true;
  for (const cellId of driftCells) {
    const res = runPPICalibration({
      mode: 'benchmark',
      benchmarkCellId: cellId,
      n: Math.min(60, sample),
      N: sample,
      correlation: 0.72,
      twinBias: 0.08,
      seed: seeds[0],
    });
    if (!res.ok) throw new Error(`Temporal drift test failed for ${cellId}`);
    const td = res.temporalDrift;
    if (!td.temporalDriftWarning || td.driftSeverity !== 'high') driftAllDetected = false;
    temporalDriftTests.push({
      cellId: res.benchmarkCell.id,
      agency: res.benchmarkCell.agency,
      period: res.benchmarkCell.period,
      measured: res.benchmarkCell.measured,
      wave2024: res.benchmarkCell.wave2024,
      wave2025: res.benchmarkCell.wave2025,
      shiftPp: td.shiftPp,
      driftSeverity: td.driftSeverity,
      temporalDriftWarning: td.temporalDriftWarning,
      priorWaveBaselineMae: res.horseRace.baselines.priorWave?.mae ?? null,
      ppiPlusPlusEstimate: res.estimators.ppiPlusPlus.estimate,
      ppiPlusPlusCi95: res.estimators.ppiPlusPlus.ci95,
    });
  }

  const pillarC = {
    anchorCellId: 'kostat_2024_life_satisfaction',
    anchorValueMeasured: 6.4,
    anchorMeasured: true,
    validationFractions: fractionResults,
    temporalDrift2024to2025: temporalDriftTests,
    gatePassed: Boolean(ppiAllOk && driftAllDetected),
  };

  // Pillar D: Dynamic Decision Studio Wave 1 Static vs Wave K Multi-Arm RCT (liveMutated: false)
  const dsConfigs = [
    {
      id: 'seoul_transit_climate_card',
      payload: { templateId: 'seoul_transit_climate_card', cohort: { sido: '서울' }, waves, seeds, maxCitizens: sample },
    },
    {
      id: 'retail_dining_price_promo',
      payload: { templateId: 'retail_dining_price_promo', waves, seeds, maxCitizens: sample },
    },
  ];
  const dsResults = [];
  let dsAllOk = true;
  for (const cfg of dsConfigs) {
    const r = runDecisionStudio(cfg.payload);
    if (!r.ok || r.liveMutated !== false || r.matchedRng !== true) {
      dsAllOk = false;
      throw new Error(`Decision Studio failed for ${cfg.id}: ${r.detail || r.error}`);
    }
    const armKeys = Object.keys(r.arms || {});
    const primaryComp = Array.isArray(r.comparisons) && r.comparisons.length > 0 ? r.comparisons[0] : null;
    const treatArm = primaryComp && r.arms ? r.arms[primaryComp.treatmentArmId] : null;
    const amp = primaryComp?.socialAmplification || {};
    const ageVals = Object.values(primaryComp?.subgroupCATE?.ageBand || {})
      .map(x => x?.ateWaveK)
      .filter(v => typeof v === 'number' && Number.isFinite(v));
    const incVals = Object.values(primaryComp?.subgroupCATE?.incomeTier || {})
      .map(x => x?.ateWaveK)
      .filter(v => typeof v === 'number' && Number.isFinite(v));
    const ageSpreadPp = ageVals.length >= 2 ? roundN((Math.max(...ageVals) - Math.min(...ageVals)) * 100, 2) : 0;
    const incSpreadPp = incVals.length >= 2 ? roundN((Math.max(...incVals) - Math.min(...incVals)) * 100, 2) : 0;
    const w1AtePp = roundN((primaryComp?.wave1Static?.ate ?? 0) * 100, 2);
    const wkAtePp = roundN((primaryComp?.waveKDynamic?.ate ?? 0) * 100, 2);
    const wkTreatMeanPct = roundN((primaryComp?.waveKDynamic?.treatmentMean ?? treatArm?.waveK?.targetRate?.mean ?? 0) * 100, 2);
    const wkCi = Array.isArray(primaryComp?.waveKDynamic?.ci95)
      ? [roundN(primaryComp.waveKDynamic.ci95[0] * 100, 2), roundN(primaryComp.waveKDynamic.ci95[1] * 100, 2)]
      : [0, 0];
    dsResults.push({
      templateId: r.templateId,
      cohortMatched: r.cohort.matchedCount,
      waves: r.waves,
      liveMutated: r.liveMutated,
      matchedRng: r.matchedRng,
      targetOptionId: r.targetOptionId,
      primaryTreatmentArmId: primaryComp?.treatmentArmId || null,
      wave1AtePp: w1AtePp,
      finalWaveAtePp: wkAtePp,
      finalWaveAteCi95Pp: wkCi,
      socialAmplificationDeltaPp: roundN(amp.deltaPp ?? (wkAtePp - w1AtePp), 2),
      socialAmplificationDirection: amp.direction ?? 'neutral',
      finalAdoptionMeanPct: wkTreatMeanPct,
      armCount: armKeys.length,
      ageSubgroupCateSpreadPp: ageSpreadPp,
      incomeSubgroupCateSpreadPp: incSpreadPp,
      topSubgroupSpreadPp: roundN(Math.max(ageSpreadPp, incSpreadPp), 2),
      behavioralHistoryDriverSharePct: roundN(primaryComp?.mechanisms?.behavioralHistorySharePct ?? 0, 2),
    });
  }

  const pillarD = {
    waves,
    scenarios: dsResults,
    gatePassed: Boolean(dsAllOk && dsResults.every(s => s.liveMutated === false && s.matchedRng === true)),
  };

  const allGatesPassed = Boolean(pillarA.gatePassed && pillarB.gatePassed && pillarC.gatePassed && pillarD.gatePassed);
  const runtimeMs = Date.now() - t0;

  return {
    ok: true,
    manifest: {
      schema: 'koop-swm-benchmark-manifest/1',
      version: SWM_BENCH_VERSION,
      configHash,
      seeds,
      ease,
      runtime: {
        nodeVersion: process.version,
        platform: process.platform,
        runtimeMs,
        heapUsedMb: roundN(process.memoryUsage().heapUsed / (1024 * 1024), 2),
      },
      measuredVsEstimated: {
        measuredReferences: [
          'research/seoulsim/data/kr-panel-benchmark-cells.json (measured: true)',
          'research/seoulsim/data/korea-targets.json (measured: true)',
        ],
        estimatedOutputs: 'All 4 benchmark pillars, synthetic 360-citizen personas, and counterfactual distributions carry estimated: true.',
      },
    },
    allGatesPassed,
    pillars: {
      pillarA_personaGrounding4Tier: pillarA,
      pillarB_distributionFirst: pillarB,
      pillarC_ppiAndTemporalDrift: pillarC,
      pillarD_decisionStudioDynamicRct: pillarD,
    },
    liveMutated: false,
    matchedRng: true,
    runtimeMs,
    estimated: true,
    disclaimer: SWM_DISCLAIMER,
  };
}

function formatHumanSummary(res) {
  const lines = [];
  lines.push(`KO-OP Social World Model Benchmark v${SWM_BENCH_VERSION}`);
  lines.push(`configHash=${res.manifest.configHash}  seeds=${res.manifest.seeds.join(',')}  runtimeMs=${res.runtimeMs}  allGatesPassed=${res.allGatesPassed}`);
  lines.push('');
  lines.push('Pillar A: 4-Tier Persona Grounding Progression (mean across seeds)');
  for (const t of res.pillars.pillarA_personaGrounding4Tier.tiers) {
    lines.push(
      `  ${t.tier.padEnd(56)} MAE=${t.mae.mean.toFixed(4)}  SDratio=${t.sdRatio.mean.toFixed(4)}  withinSD=${t.withinCellSdRatio.mean.toFixed(4)}  PDPflat=${t.pdpFlatnessScore.mean.toFixed(4)}  SDskew=${t.absDesirabilityGap.mean.toFixed(4)}  BR=${t.verifiedBoundedEffects.mean.toFixed(0)}/3  alpha=${t.meanCronbachAlpha.mean.toFixed(4)}`,
    );
  }
  lines.push('');
  const pb = res.pillars.pillarB_distributionFirst;
  lines.push(`Pillar B: Distribution-First Calibration (N=${pb.sampleCount}, gate=${pb.gatePassed})`);
  lines.push(`  Modal collapse: rawSD=${pb.modalCollapseCorrection.rawSdRatio.mean} -> empSD=${pb.modalCollapseCorrection.empiricalSdRatio.mean} (TVD=${pb.modalCollapseCorrection.tvdVsCalibrated.mean}, ${pb.modalCollapseCorrection.dampingApplied})`);
  lines.push(`  VS overshoot:   rawSD=${pb.vsOvershootCorrection.rawSdRatio.mean} -> empSD=${pb.vsOvershootCorrection.empiricalSdRatio.mean} (TVD=${pb.vsOvershootCorrection.tvdVsCalibrated.mean}, ${pb.vsOvershootCorrection.dampingApplied})`);
  lines.push('');
  const pc = res.pillars.pillarC_ppiAndTemporalDrift;
  lines.push(`Pillar C: PPI++ vs Naive vs Classical (anchor=${pc.anchorCellId} = ${pc.anchorValueMeasured}, measured=true, gate=${pc.gatePassed})`);
  for (const f of pc.validationFractions) {
    lines.push(`  frac=${Math.round(f.validationFraction * 100)}% (n=${f.labeledHumanN}, N=${f.unlabeledTwinN}): naiveErr=${f.naiveAbsError.mean}  classErr=${f.classicalAbsError.mean}  ppi++Err=${f.ppiPlusPlusAbsError.mean}  r=${f.pairedCorrelationR.mean}  savings=${f.humanMeasurementSavingsPct.mean}%  cov95=${f.ppiPlusPlusCoverage95.mean}`);
  }
  for (const td of pc.temporalDrift2024to2025) {
    lines.push(`  drift ${td.cellId}: ${td.wave2024} -> ${td.wave2025} (+${td.shiftPp} pp) warning=${td.temporalDriftWarning} severity=${td.driftSeverity}`);
  }
  lines.push('');
  const pd = res.pillars.pillarD_decisionStudioDynamicRct;
  lines.push(`Pillar D: Decision Studio Wave 1 vs Wave ${pd.waves} Dynamic RCT (gate=${pd.gatePassed})`);
  for (const s of pd.scenarios) {
    lines.push(`  ${s.templateId} (n=${s.cohortMatched}): W1=${s.wave1AtePp}pp -> W${s.waves}=${s.finalWaveAtePp}pp (amp=${s.socialAmplificationDeltaPp}pp, ${s.socialAmplificationDirection}, liveMutated=${s.liveMutated})`);
  }
  return lines.join('\n');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    const cfg = parseCliArgs(process.argv.slice(2));
    const res = runSocialWorldModelBenchmark(cfg);
    if (cfg.json) {
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
    } else {
      process.stdout.write(formatHumanSummary(res) + '\n');
    }
    if (!res.allGatesPassed) {
      process.exitCode = 1;
    }
  } catch (err) {
    process.stderr.write(`bench-social-world-model error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  }
}
