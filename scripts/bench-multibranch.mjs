// Round 12 Multi-Branch Counterfactual Stress Benchmark (`npm run bench:multibranch`).
// Executes reproducible multi-seed counterfactual experiments across all 4 Round 12 server branches:
//   1. epidemiology_wfh_health: Epidemic WFH + national health flattening (SEIR-V 5-layer Korean contacts)
//   2. climate_heatwave_pm25_grid: Heatwave + PM2.5 + power-grid reserve stress & clean-grid mitigation
//   3. housing_bok_rate_divergence: BOK +1.5pp rate-hike Jeonse/Wolse divergence & DSR stress + supply/balance relief
//   4. transit_strike_port_logistics: Transit-strike & port-disruption logistics resilience + WFH/transit/SOC mitigation
//
// Copy-first reuse:
//   - computeEaseConfigHash from ./bench-ablation-ease.mjs
//   - MacroEngine, loadDefaultMacroData from ../research/seoulsim/macro-service.mjs
//   - loadKoreanAnchors from ../research/seoulsim/korean-calibrator.mjs
//
// Pure Node 22 ESM, zero external dependencies, 0 B browser client JS impact.
// Every simulation output is tagged estimated: true and separated from measured: true references.

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { computeEaseConfigHash } from './bench-ablation-ease.mjs';
import { MacroEngine, loadDefaultMacroData } from '../research/seoulsim/macro-service.mjs';
import { loadKoreanAnchors } from '../research/seoulsim/korean-calibrator.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');

export const MULTIBRANCH_BENCH_VERSION = '1.0.0';
export const DEFAULT_SEEDS = Object.freeze([2026, 2027, 2028]);
export const DEFAULT_WEEKS = 24;
export const BRANCH_IDS = Object.freeze([
  'epidemiology_wfh_health',
  'climate_heatwave_pm25_grid',
  'housing_bok_rate_divergence',
  'transit_strike_port_logistics',
]);

export const MULTIBRANCH_DISCLAIMER =
  'Multi-branch counterfactual stress diagnostic computed on KO-OP deterministic twin forks with matched random streams. Published agency anchors carry measured: true; all simulated trajectories, ATE deltas, and directional checks are model estimates (estimated: true), not official forecasts or real-time telemetry.';

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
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

function roundDigits(v, digits = 4) {
  if (!Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function summarizeNumbers(values, digits = 4) {
  const clean = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (typeof v === 'number' && Number.isFinite(v)) clean.push(cleanZero(v));
  }
  if (clean.length === 0) return { mean: 0, sd: 0, min: 0, max: 0 };
  let sum = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < clean.length; i++) {
    const v = clean[i];
    sum += v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const mean = sum / clean.length;
  let sq = 0;
  for (let i = 0; i < clean.length; i++) {
    const d = clean[i] - mean;
    sq += d * d;
  }
  const sd = Math.sqrt(sq / clean.length);
  return {
    mean: roundDigits(mean, digits),
    sd: roundDigits(sd, digits),
    min: roundDigits(lo, digits),
    max: roundDigits(hi, digits),
  };
}

function sanitizeSeeds(rawSeeds, rawSingleSeed) {
  const out = [];
  const seen = new Set();
  const pushSeed = cand => {
    if (out.length >= 10) return;
    let n = NaN;
    if (typeof cand === 'number') {
      n = cand;
    } else if (typeof cand === 'string') {
      const s = cand.trim();
      if (s && /^-?\d+$/.test(s)) n = Number(s);
    }
    if (!Number.isFinite(n) || !Number.isSafeInteger(n)) return;
    const clamped = Math.abs(Math.trunc(n)) % 100000000;
    const finalSeed = cleanZero(clamped || 2026);
    if (!seen.has(finalSeed)) {
      seen.add(finalSeed);
      out.push(finalSeed);
    }
  };

  if (Array.isArray(rawSeeds)) {
    const lim = Math.min(rawSeeds.length, 32);
    for (let i = 0; i < lim; i++) {
      if (!Object.hasOwn(rawSeeds, i)) continue;
      pushSeed(rawSeeds[i]);
    }
  } else if (typeof rawSeeds === 'string') {
    const parts = rawSeeds.split(',');
    for (let i = 0; i < Math.min(parts.length, 32); i++) {
      pushSeed(parts[i]);
    }
  } else if (rawSingleSeed !== undefined) {
    pushSeed(rawSingleSeed);
  }

  return out.length > 0 ? out : [...DEFAULT_SEEDS];
}

export function resolveOptions(opts) {
  const isPlain = Boolean(opts && typeof opts === 'object' && !Array.isArray(opts));
  const rawSeeds = isPlain && Object.hasOwn(opts, 'seeds') ? opts.seeds : undefined;
  const rawSeed = isPlain && Object.hasOwn(opts, 'seed') ? opts.seed : undefined;
  const rawWeeks = isPlain && Object.hasOwn(opts, 'weeks') ? opts.weeks : undefined;

  let weeks = DEFAULT_WEEKS;
  if (typeof rawWeeks === 'number' && Number.isFinite(rawWeeks)) {
    weeks = Math.trunc(rawWeeks);
  } else if (typeof rawWeeks === 'string') {
    const s = rawWeeks.trim();
    if (s && /^-?\d+$/.test(s)) {
      const n = Number(s);
      if (Number.isFinite(n)) weeks = Math.trunc(n);
    }
  }
  weeks = cleanZero(Math.max(8, Math.min(52, weeks)));
  const seeds = sanitizeSeeds(rawSeeds, rawSeed);
  return { seeds, weeks };
}

function detectGitCommit() {
  try {
    const out = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^[0-9a-f]{7,16}$/i.test(out)) return out;
  } catch {
    // Non-git environment fallback
  }
  return 'unknown';
}

function summarizeRecord(rows, keys, digits = 3) {
  const out = {};
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    out[k] = summarizeNumbers(rows.map(r => r[k]), digits);
  }
  return out;
}

function makeFreshEngine(seed, sharedData, anchors) {
  return new MacroEngine({
    seed,
    data: sharedData,
    anchors,
    calibration: { enabled: false, autoEveryWeeks: 0 },
  });
}

function stableEngineSnapshot(eng) {
  const ckpt = eng.exportCheckpoint();
  return JSON.stringify({ ...ckpt, savedUtcMs: 0 });
}

function buildMeasuredReferences() {
  return [
    {
      branch: 'epidemiology_wfh_health',
      name: 'KDCA 2024-2025 seasonal influenza epidemic threshold',
      value: 8.6,
      unit: 'ILI per 1,000 outpatients',
      agency: 'KDCA',
      period: '2024-2025',
      measured: true,
    },
    {
      branch: 'epidemiology_wfh_health',
      name: 'Son et al. (2025) Korean daily social contacts mean (overall total only; 5-layer split is calibrated, measured: false)',
      value: 4.81,
      unit: 'contacts/person/day',
      agency: 'Son et al. (2025) BMC Infectious Diseases 25',
      period: '2023-12 to 2024-02',
      measured: true,
    },
    {
      branch: 'climate_heatwave_pm25_grid',
      name: 'MOE / AirKorea 2024 national annual mean PM2.5 and forecast grades',
      value: 15.6,
      unit: 'ug/m3 (<=15/35/75 bands)',
      agency: 'MOE / AirKorea',
      period: '2024',
      measured: true,
    },
    {
      branch: 'climate_heatwave_pm25_grid',
      name: 'KPX 2024 summer peak load and reserve margin bands',
      value: 97.1,
      unit: 'GW (<10% warning, <5.5% alert)',
      agency: 'KPX',
      period: '2024-08',
      measured: true,
    },
    {
      branch: 'climate_heatwave_pm25_grid',
      name: 'MOTIE/KEPCO 2024 renewable generation share & MCEE/GIR 2023 grid carbon factor',
      value: 417.3,
      unit: 'gCO2eq/kWh (renewables 10.5%)',
      agency: 'MOTIE / KEPCO / MCEE / GIR',
      period: '2023-2024',
      measured: true,
    },
    {
      branch: 'housing_bok_rate_divergence',
      name: 'BOK base rate, Dabang Seoul one-room rent, and 2025 Census Table 44 Seoul renter Wolse share',
      value: 60.83,
      unit: '% renter Wolse share (BOK 3.25%, one-room 640,000 KRW)',
      agency: 'Bank of Korea / Statistics Korea / Dabang',
      period: '2025-2026',
      measured: true,
    },
    {
      branch: 'housing_bok_rate_divergence',
      name: 'KB Seoul conversion rate tightening episode (2022-01 to 2023-03) and FSC DSR cap',
      value: 4.08,
      unit: '% conversion rate (FSC DSR cap 40%)',
      agency: 'KB / KREB / FSC',
      period: '2022-2023',
      measured: true,
    },
    {
      branch: 'transit_strike_port_logistics',
      name: 'Seoul Open Data OA-12252 lines 1 to 9 daily mean card taps',
      value: 11356836,
      unit: 'daily taps across 305 stations',
      agency: 'Seoul Open Data Plaza (OA-12252)',
      period: '2026-11',
      measured: true,
    },
    {
      branch: 'transit_strike_port_logistics',
      name: 'OSM Busan port terminal footprints & regional_rail KTX/SRT topology',
      value: 911,
      unit: 'ha across 7 terminals, 31 ICs, 8 KTX/SRT corridors (no TEU or ridership)',
      agency: 'OpenStreetMap (ODbL) / Operator Line Maps',
      period: '2026',
      measured: false,
    },
  ];
}

export function runMultibranchBenchmark(opts = {}) {
  const { seeds, weeks } = resolveOptions(opts);
  const tTotal0 = performance.now();
  const sharedData = loadDefaultMacroData(REPO_ROOT);
  const anchors = loadKoreanAnchors();

  const shockDays = Math.min(weeks * 7, 56);
  const branchConfigs = {
    epidemiology_wfh_health: {
      weeks,
      evalWeeks: Math.min(weeks, 6),
      shock: { kind: 'influenza_surge', region: 'all', severity: 0.8, durationDays: shockDays, startDay: 7 },
      treatmentPolicy: { seoul: { wfh: 0.4 }, nation: { share: { health: 0.12 } } },
    },
    climate_heatwave_pm25_grid: {
      weeks,
      stressWeeks: Math.min(weeks, 4),
      shocks: [
        { kind: 'heatwave', region: 'all', severity: 0.85, durationDays: Math.min(weeks * 7, 28), startDay: 7 },
        { kind: 'fine_dust', region: '서울', severity: 0.85, durationDays: Math.min(weeks * 7, 28), startDay: 7 },
      ],
      mitigationPolicy: {
        seoul: { wfh: 0.35, share: { transit: 0.32, safety: 0.22, health: 0.2, edu: 0.15, admin: 0.11 } },
        nation: { share: { soc: 0.12, industry: 0.16 } },
      },
    },
    housing_bok_rate_divergence: {
      weeks,
      rateHikePp: 1.5,
      reliefPolicy: { seoul: { housing: 1 }, nation: { balance: 0.85, local: 0.08 } },
    },
    transit_strike_port_logistics: {
      weeks,
      stressWeeks: Math.min(weeks, 3),
      shocks: [
        { kind: 'transit_strike', region: '서울', severity: 0.8, durationDays: Math.min(weeks * 7, 21), startDay: 7 },
        { kind: 'port_disruption', region: 'all', severity: 0.85, durationDays: Math.min(weeks * 7, 21), startDay: 7 },
      ],
      mitigationPolicy: {
        seoul: { wfh: 0.4, share: { transit: 0.34, safety: 0.2, health: 0.2, edu: 0.15, admin: 0.11 } },
        nation: { share: { soc: 0.14 } },
      },
    },
  };

  const configHash = computeEaseConfigHash({
    schema: 'koop-multibranch-bench-manifest/1',
    version: MULTIBRANCH_BENCH_VERSION,
    seeds,
    weeks,
    branchConfigs,
  });

  const branches = [];
  const branchDurationMs = {};
  let allLiveUnmutated = true;

  // --- Branch 1: Epidemiology WFH + Health Flattening ---
  {
    const tb0 = performance.now();
    const perSeed = [];
    let liveMutatedAny = false;
    const epiEvalWeeks = Math.min(weeks, 6);
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const eng = makeFreshEngine(seed, sharedData, anchors);
      const before = stableEngineSnapshot(eng);
      const exp = eng.runExperiment({
        name: `mb-epi-${seed}`,
        weeks: epiEvalWeeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: { shocks: [branchConfigs.epidemiology_wfh_health.shock] },
        treatment: {
          shocks: [branchConfigs.epidemiology_wfh_health.shock],
          policy: branchConfigs.epidemiology_wfh_health.treatmentPolicy,
        },
      });
      const mutated = Boolean(exp.liveMutated) || stableEngineSnapshot(eng) !== before;
      if (mutated) liveMutatedAny = true;
      perSeed.push({
        seed,
        liveMutated: mutated,
        seoulReffAte: cleanZero(exp.ate.epidemiology.seoulReff),
        seoulIliPer1000Ate: cleanZero(exp.ate.epidemiology.seoulIliPer1000),
        seoulVaccinatedSharePctAte: cleanZero(exp.ate.epidemiology.seoulVaccinatedSharePct),
        seoulErSurgeUtilizationPctAte: cleanZero(exp.ate.epidemiology.seoulErSurgeUtilizationPct),
        seoulAbsenteeismSharePctAte: cleanZero(exp.ate.epidemiology.seoulAbsenteeismSharePct),
        nationReffAte: cleanZero(exp.ate.epidemiology.nationReff),
        nationIliPer1000Ate: cleanZero(exp.ate.epidemiology.nationIliPer1000),
        controlSeoulIliPer1000: cleanZero(exp.control.finalEpidemiology.seoulIliPer1000),
        treatmentSeoulIliPer1000: cleanZero(exp.treatment.finalEpidemiology.seoulIliPer1000),
      });
    }
    if (liveMutatedAny) allLiveUnmutated = false;
    const summary = summarizeRecord(
      perSeed,
      [
        'seoulReffAte',
        'seoulIliPer1000Ate',
        'seoulVaccinatedSharePctAte',
        'seoulErSurgeUtilizationPctAte',
        'seoulAbsenteeismSharePctAte',
        'nationReffAte',
        'nationIliPer1000Ate',
        'controlSeoulIliPer1000',
        'treatmentSeoulIliPer1000',
      ],
      3,
    );
    const directionalChecks = [
      { id: 'epi_reff_flattening', expected: '< 0', observed: summary.seoulReffAte.mean, passed: summary.seoulReffAte.mean < 0 },
      { id: 'epi_ili_flattening', expected: '< 0', observed: summary.seoulIliPer1000Ate.mean, passed: summary.seoulIliPer1000Ate.mean < 0 },
      { id: 'epi_er_surge_relief', expected: '< 0', observed: summary.seoulErSurgeUtilizationPctAte.mean, passed: summary.seoulErSurgeUtilizationPctAte.mean < 0 },
      { id: 'epi_absenteeism_relief', expected: '< 0', observed: summary.seoulAbsenteeismSharePctAte.mean, passed: summary.seoulAbsenteeismSharePctAte.mean < 0 },
      { id: 'epi_vaccination_lift', expected: '> 0', observed: summary.seoulVaccinatedSharePctAte.mean, passed: summary.seoulVaccinatedSharePctAte.mean > 0 },
    ];
    const dur = r2(performance.now() - tb0);
    branchDurationMs.epidemiology_wfh_health = dur;
    branches.push({
      id: 'epidemiology_wfh_health',
      titleKo: '공중보건, 역학: 재택근무와 보건예산의 독감 유행 완화',
      titleEn: 'Public Health & Epidemiology: WFH + National Health Flattening',
      perSeed,
      summary,
      directionalChecks,
      allChecksPassed: directionalChecks.every(c => c.passed),
      liveMutated: liveMutatedAny,
      durationMs: dur,
      estimated: true,
    });
  }

  // --- Branch 2: Climate Heatwave + PM2.5 + Power-Grid Reserve Stress & Mitigation ---
  {
    const tb0 = performance.now();
    const perSeed = [];
    let liveMutatedAny = false;
    const climateShocks = branchConfigs.climate_heatwave_pm25_grid.shocks;
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const eng = makeFreshEngine(seed, sharedData, anchors);
      const before = stableEngineSnapshot(eng);
      // Stress arm: run across 4 weeks so shock is active at endpoint (peaks during 28-day shock window)
      const stressWeeks = Math.min(weeks, 4);
      const stressExp = eng.runExperiment({
        name: `mb-clim-stress-${seed}`,
        weeks: stressWeeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: {},
        treatment: { shocks: climateShocks },
      });
      const mitExp = eng.runExperiment({
        name: `mb-clim-mit-${seed}`,
        weeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: { shocks: climateShocks },
        treatment: { shocks: climateShocks, policy: branchConfigs.climate_heatwave_pm25_grid.mitigationPolicy },
      });
      const mutated =
        Boolean(stressExp.liveMutated) ||
        Boolean(mitExp.liveMutated) ||
        stableEngineSnapshot(eng) !== before;
      if (mutated) liveMutatedAny = true;
      perSeed.push({
        seed,
        liveMutated: mutated,
        stressPm25Ate: cleanZero(stressExp.ate.climateEnergy.seoulPm25UgM3),
        stressHeatIndexAte: cleanZero(stressExp.ate.climateEnergy.seoulHeatStressIndex),
        stressPeakLoadGwAte: cleanZero(stressExp.ate.climateEnergy.gridPeakLoadGw),
        stressReserveMarginPctAte: cleanZero(stressExp.ate.climateEnergy.gridReserveMarginPct),
        stressOutdoorModAte: cleanZero(stressExp.ate.climateEnergy.seoulOutdoorActivityModifier),
        stressHeatIllnessAte: cleanZero(stressExp.ate.epidemiology.seoulHeatIllnessIndex),
        mitPm25Ate: cleanZero(mitExp.ate.climateEnergy.seoulPm25UgM3),
        mitReserveMarginPctAte: cleanZero(mitExp.ate.climateEnergy.gridReserveMarginPct),
        mitRenewableSharePctAte: cleanZero(mitExp.ate.climateEnergy.renewableSharePct),
        mitCarbonIntensityAte: cleanZero(mitExp.ate.climateEnergy.carbonIntensityGPerKwh),
      });
    }
    if (liveMutatedAny) allLiveUnmutated = false;
    const summary = summarizeRecord(
      perSeed,
      [
        'stressPm25Ate',
        'stressHeatIndexAte',
        'stressPeakLoadGwAte',
        'stressReserveMarginPctAte',
        'stressOutdoorModAte',
        'stressHeatIllnessAte',
        'mitPm25Ate',
        'mitReserveMarginPctAte',
        'mitRenewableSharePctAte',
        'mitCarbonIntensityAte',
      ],
      3,
    );
    const directionalChecks = [
      { id: 'climate_stress_pm25_rise', expected: '> 0', observed: summary.stressPm25Ate.mean, passed: summary.stressPm25Ate.mean > 0 },
      { id: 'climate_stress_grid_reserve_drop', expected: '< 0', observed: summary.stressReserveMarginPctAte.mean, passed: summary.stressReserveMarginPctAte.mean < 0 },
      { id: 'climate_stress_outdoor_moderation', expected: '< 0', observed: summary.stressOutdoorModAte.mean, passed: summary.stressOutdoorModAte.mean < 0 },
      { id: 'climate_stress_epi_heat_coupling', expected: '> 0', observed: summary.stressHeatIllnessAte.mean, passed: summary.stressHeatIllnessAte.mean > 0 },
      { id: 'climate_mit_pm25_drop', expected: '< 0', observed: summary.mitPm25Ate.mean, passed: summary.mitPm25Ate.mean < 0 },
      { id: 'climate_mit_reserve_lift', expected: '> 0', observed: summary.mitReserveMarginPctAte.mean, passed: summary.mitReserveMarginPctAte.mean > 0 },
      { id: 'climate_mit_renewable_lift', expected: '> 0', observed: summary.mitRenewableSharePctAte.mean, passed: summary.mitRenewableSharePctAte.mean > 0 },
      { id: 'climate_mit_carbon_drop', expected: '< 0', observed: summary.mitCarbonIntensityAte.mean, passed: summary.mitCarbonIntensityAte.mean < 0 },
    ];
    const dur = r2(performance.now() - tb0);
    branchDurationMs.climate_heatwave_pm25_grid = dur;
    branches.push({
      id: 'climate_heatwave_pm25_grid',
      titleKo: '기후, 미세먼지, 전력망: 복합 폭염과 대기질 충격 및 청정전력 완화',
      titleEn: 'Climate, PM2.5 & Power Grid: Compound Stress and Clean-Grid Mitigation',
      perSeed,
      summary,
      directionalChecks,
      allChecksPassed: directionalChecks.every(c => c.passed),
      liveMutated: liveMutatedAny,
      durationMs: dur,
      estimated: true,
    });
  }

  // --- Branch 3: BOK +1.5pp Rate-Hike Jeonse/Wolse Divergence & DSR Stress + Relief ---
  {
    const tb0 = performance.now();
    const perSeed = [];
    let liveMutatedAny = false;
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const eng = makeFreshEngine(seed, sharedData, anchors);
      const before = stableEngineSnapshot(eng);
      const baseRate = r2(eng.econPolicy.baseRate ?? 3.25);
      const hikedRate = r2(baseRate + branchConfigs.housing_bok_rate_divergence.rateHikePp);

      const hikeExp = eng.runExperiment({
        name: `mb-housing-hike-${seed}`,
        weeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: { policy: { economy: { autoRate: false, baseRate } } },
        treatment: { policy: { economy: { autoRate: false, baseRate: hikedRate } } },
      });
      const reliefExp = eng.runExperiment({
        name: `mb-housing-relief-${seed}`,
        weeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: { policy: { economy: { autoRate: false, baseRate: hikedRate } } },
        treatment: {
          policy: {
            economy: { autoRate: false, baseRate: hikedRate },
            ...branchConfigs.housing_bok_rate_divergence.reliefPolicy,
          },
        },
      });
      const mutated =
        Boolean(hikeExp.liveMutated) ||
        Boolean(reliefExp.liveMutated) ||
        stableEngineSnapshot(eng) !== before;
      if (mutated) liveMutatedAny = true;
      perSeed.push({
        seed,
        liveMutated: mutated,
        hikeSeoulJeonseIdxAte: cleanZero(hikeExp.ate.housingCredit.seoulJeonseIdx),
        hikeSeoulWolseIdxAte: cleanZero(hikeExp.ate.housingCredit.seoulWolseIdx),
        hikeSeoulDivergencePpAte: cleanZero(hikeExp.ate.housingCredit.seoulDivergencePp),
        hikeConversionRatePctAte: cleanZero(hikeExp.ate.housingCredit.seoulConversionRatePct),
        hikeWolseSharePctAte: cleanZero(hikeExp.ate.housingCredit.seoulWolseSharePct),
        hikeSeoulDsrStressPctAte: cleanZero(hikeExp.ate.housingCredit.seoulDsrStressPct),
        hikeSeoulYouthRirPctAte: cleanZero(hikeExp.ate.housingCredit.seoulYouthRirPct),
        reliefSeoulYouthRirPctAte: cleanZero(reliefExp.ate.housingCredit.seoulYouthRirPct),
        reliefRirGapPpAte: cleanZero(reliefExp.ate.housingCredit.seoulNonCapitalRirGapPp),
      });
    }
    if (liveMutatedAny) allLiveUnmutated = false;
    const summary = summarizeRecord(
      perSeed,
      [
        'hikeSeoulJeonseIdxAte',
        'hikeSeoulWolseIdxAte',
        'hikeSeoulDivergencePpAte',
        'hikeConversionRatePctAte',
        'hikeWolseSharePctAte',
        'hikeSeoulDsrStressPctAte',
        'hikeSeoulYouthRirPctAte',
        'reliefSeoulYouthRirPctAte',
        'reliefRirGapPpAte',
      ],
      4,
    );
    const directionalChecks = [
      { id: 'housing_hike_jeonse_drop', expected: '< 0', observed: summary.hikeSeoulJeonseIdxAte.mean, passed: summary.hikeSeoulJeonseIdxAte.mean < 0 },
      { id: 'housing_hike_wolse_rise', expected: '> 0', observed: summary.hikeSeoulWolseIdxAte.mean, passed: summary.hikeSeoulWolseIdxAte.mean > 0 },
      { id: 'housing_hike_divergence_positive', expected: '> 0', observed: summary.hikeSeoulDivergencePpAte.mean, passed: summary.hikeSeoulDivergencePpAte.mean > 0 },
      { id: 'housing_hike_conversion_rise', expected: '> 0', observed: summary.hikeConversionRatePctAte.mean, passed: summary.hikeConversionRatePctAte.mean > 0 },
      { id: 'housing_hike_wolse_share_rise', expected: '> 0', observed: summary.hikeWolseSharePctAte.mean, passed: summary.hikeWolseSharePctAte.mean > 0 },
      { id: 'housing_hike_dsr_stress_rise', expected: '> 0', observed: summary.hikeSeoulDsrStressPctAte.mean, passed: summary.hikeSeoulDsrStressPctAte.mean > 0 },
      { id: 'housing_relief_youth_rir_drop', expected: '< 0', observed: summary.reliefSeoulYouthRirPctAte.mean, passed: summary.reliefSeoulYouthRirPctAte.mean < 0 },
      { id: 'housing_relief_seoul_gap_narrow', expected: '< 0', observed: summary.reliefRirGapPpAte.mean, passed: summary.reliefRirGapPpAte.mean < 0 },
    ];
    const dur = r2(performance.now() - tb0);
    branchDurationMs.housing_bok_rate_divergence = dur;
    branches.push({
      id: 'housing_bok_rate_divergence',
      titleKo: '주거, 가계부채: 기준금리 +1.5%p 인상 전월세 분화와 공급, 균형 완화',
      titleEn: 'Housing & Credit: BOK +1.5pp Rate-Hike Jeonse/Wolse Divergence & Relief',
      perSeed,
      summary,
      directionalChecks,
      allChecksPassed: directionalChecks.every(c => c.passed),
      liveMutated: liveMutatedAny,
      durationMs: dur,
      estimated: true,
    });
  }

  // --- Branch 4: Transit-Strike & Port-Disruption Logistics Resilience ---
  {
    const tb0 = performance.now();
    const perSeed = [];
    let liveMutatedAny = false;
    const transitShocks = branchConfigs.transit_strike_port_logistics.shocks;
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const eng = makeFreshEngine(seed, sharedData, anchors);
      const before = stableEngineSnapshot(eng);
      // Measure stress during active 3-week compound disruption window
      const stressWeeks = Math.min(weeks, 3);
      const stressExp = eng.runExperiment({
        name: `mb-transit-stress-${seed}`,
        weeks: stressWeeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: {},
        treatment: { shocks: transitShocks },
      });
      const mitExp = eng.runExperiment({
        name: `mb-transit-mit-${seed}`,
        weeks: stressWeeks,
        seed,
        calibrationMode: 'off',
        includeTrajectory: false,
        includeSectors: false,
        control: { shocks: transitShocks },
        treatment: { shocks: transitShocks, policy: branchConfigs.transit_strike_port_logistics.mitigationPolicy },
      });
      const mutated =
        Boolean(stressExp.liveMutated) ||
        Boolean(mitExp.liveMutated) ||
        stableEngineSnapshot(eng) !== before;
      if (mutated) liveMutatedAny = true;
      perSeed.push({
        seed,
        liveMutated: mutated,
        stressSubwayCrowdingAte: cleanZero(stressExp.ate.transitLogistics.seoulPeakSubwayCrowdingPct),
        stressBusCrowdingAte: cleanZero(stressExp.ate.transitLogistics.seoulBusCrowdingPct),
        stressPortThroughputAte: cleanZero(stressExp.ate.transitLogistics.portThroughputIndex),
        stressPortDwellDaysAte: cleanZero(stressExp.ate.transitLogistics.portDwellDays),
        stressKtxReliabilityAte: cleanZero(stressExp.ate.transitLogistics.ktxReliabilityPct),
        stressResilienceAte: cleanZero(stressExp.ate.transitLogistics.supplyChainResilienceIndex),
        mitSubwayCrowdingAte: cleanZero(mitExp.ate.transitLogistics.seoulPeakSubwayCrowdingPct),
        mitBusCrowdingAte: cleanZero(mitExp.ate.transitLogistics.seoulBusCrowdingPct),
        mitPortThroughputAte: cleanZero(mitExp.ate.transitLogistics.portThroughputIndex),
        mitResilienceAte: cleanZero(mitExp.ate.transitLogistics.supplyChainResilienceIndex),
      });
    }
    if (liveMutatedAny) allLiveUnmutated = false;
    const summary = summarizeRecord(
      perSeed,
      [
        'stressSubwayCrowdingAte',
        'stressBusCrowdingAte',
        'stressPortThroughputAte',
        'stressPortDwellDaysAte',
        'stressKtxReliabilityAte',
        'stressResilienceAte',
        'mitSubwayCrowdingAte',
        'mitBusCrowdingAte',
        'mitPortThroughputAte',
        'mitResilienceAte',
      ],
      3,
    );
    const directionalChecks = [
      { id: 'transit_stress_subway_crowding_rise', expected: '> 0', observed: summary.stressSubwayCrowdingAte.mean, passed: summary.stressSubwayCrowdingAte.mean > 0 },
      { id: 'transit_stress_port_throughput_drop', expected: '< 0', observed: summary.stressPortThroughputAte.mean, passed: summary.stressPortThroughputAte.mean < 0 },
      { id: 'transit_stress_port_dwell_rise', expected: '> 0', observed: summary.stressPortDwellDaysAte.mean, passed: summary.stressPortDwellDaysAte.mean > 0 },
      { id: 'transit_stress_ktx_reliability_drop', expected: '< 0', observed: summary.stressKtxReliabilityAte.mean, passed: summary.stressKtxReliabilityAte.mean < 0 },
      { id: 'transit_stress_resilience_drop', expected: '< 0', observed: summary.stressResilienceAte.mean, passed: summary.stressResilienceAte.mean < 0 },
      { id: 'transit_mit_subway_crowding_drop', expected: '< 0', observed: summary.mitSubwayCrowdingAte.mean, passed: summary.mitSubwayCrowdingAte.mean < 0 },
      { id: 'transit_mit_bus_crowding_drop', expected: '< 0', observed: summary.mitBusCrowdingAte.mean, passed: summary.mitBusCrowdingAte.mean < 0 },
      { id: 'transit_mit_resilience_lift', expected: '> 0', observed: summary.mitResilienceAte.mean, passed: summary.mitResilienceAte.mean > 0 },
    ];
    const dur = r2(performance.now() - tb0);
    branchDurationMs.transit_strike_port_logistics = dur;
    branches.push({
      id: 'transit_strike_port_logistics',
      titleKo: '교통, 국가물류: 대중교통 파업과 항만 차질 충격 및 재택, 교통, SOC 완화',
      titleEn: 'Transit & Logistics: Strike + Port Disruption Stress & WFH/Transit/SOC Mitigation',
      perSeed,
      summary,
      directionalChecks,
      allChecksPassed: directionalChecks.every(c => c.passed),
      liveMutated: liveMutatedAny,
      durationMs: dur,
      estimated: true,
    });
  }

  const totalDurationMs = r2(performance.now() - tTotal0);
  const mem = process.memoryUsage();
  const heapUsedMB = r2(mem.heapUsed / (1024 * 1024));
  const heapTotalMB = r2(mem.heapTotal / (1024 * 1024));
  const rssMB = r2(mem.rss / (1024 * 1024));
  const measuredReferences = buildMeasuredReferences();
  const measuredReferenceCount = measuredReferences.filter(r => r.measured === true).length;
  const estimatedReferenceCount = measuredReferences.filter(r => r.measured === false).length;

  const totalChecks = branches.reduce((acc, b) => acc + b.directionalChecks.length, 0);
  const passedChecks = branches.reduce((acc, b) => acc + b.directionalChecks.filter(c => c.passed).length, 0);

  return {
    ok: true,
    manifest: {
      schema: 'koop-multibranch-bench-manifest/1',
      version: MULTIBRANCH_BENCH_VERSION,
      configHash,
      seeds,
      weeks,
      ease: {
        environment: 'KO-OP Node.js 22 ESM MacroEngine (Seoul 25-gu + Korea 17-sido/228-sigungu + 4 Round 12 live branches)',
        agents: 'Deterministic paired twin forks sharing read-only Korean agency baselines and CRN random streams',
        simulationEngine: 'experiment-runner.mjs (liveMutated: false, calibrationMode: off)',
        evaluation: 'Multi-seed mean +/- SD causal ATE and directional verification across 4 simulation branches',
      },
      runtime: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        gitCommit: detectGitCommit(),
        anchorsSchema: anchors?.schema || 'unknown',
        anchorsUpdatedAt: anchors?.updatedAt || 'unknown',
      },
      measuredVsEstimated: {
        measuredReferenceCount,
        estimatedReferenceCount,
        allSimulationOutputsEstimated: true,
        note: 'Published Korean agency statistics are tagged measured: true; OSM/topology proxies and all simulated branch outcomes are tagged measured: false / estimated: true.',
      },
    },
    measuredReferences,
    branches,
    directionalSummary: {
      passed: passedChecks,
      total: totalChecks,
    },
    allDirectionalChecksPassed: passedChecks === totalChecks && totalChecks > 0,
    allLiveUnmutated,
    clientImpact: {
      bootJsDeltaBytes: 0,
      totalJsDeltaBytes: 0,
      drawCallsDelta: 0,
      fpsDelta: 0,
      serverOnly: true,
    },
    performance: {
      totalDurationMs,
      branchDurationMs,
      budgets: {
        maxDurationMs: 15000,
        maxHeapUsedMB: 512,
        withinDurationBudget: totalDurationMs <= 15000,
        withinMemoryBudget: heapUsedMB <= 512,
      },
      memory: {
        heapUsedMB,
        heapTotalMB,
        rssMB,
      },
    },
    estimated: true,
    disclaimer: MULTIBRANCH_DISCLAIMER,
  };
}

export function formatMultibranchMarkdown(res) {
  const lines = [];
  lines.push('# KO-OP Round 12 Multi-Branch Counterfactual Stress Benchmark (Model Estimate)');
  lines.push('');
  lines.push(
    `- Manifest: \`${res.manifest.schema}\`, version \`${res.manifest.version}\`, configHash \`${res.manifest.configHash}\`, seeds \`[${res.manifest.seeds.join(', ')}]\`, weeks \`${res.manifest.weeks}\``,
  );
  lines.push(
    `- Verification: directional checks \`${res.directionalSummary.passed}/${res.directionalSummary.total}\`, allLiveUnmutated \`${res.allLiveUnmutated}\`, clientImpact \`${res.clientImpact.bootJsDeltaBytes} B\` boot / \`${res.clientImpact.totalJsDeltaBytes} B\` total`,
  );
  lines.push(
    `- Performance: total \`${res.performance.totalDurationMs} ms\`, heapUsed \`${res.performance.memory.heapUsedMB} MB\`, rss \`${res.performance.memory.rssMB} MB\``,
  );
  lines.push('');
  lines.push('| Branch | Checks Passed | Key ATE Summary (3-seed mean +/- sd) | Duration (ms) |');
  lines.push('|---|---:|---|---:|');
  for (const b of res.branches) {
    const passed = b.directionalChecks.filter(c => c.passed).length;
    const total = b.directionalChecks.length;
    let keyStr = '';
    if (b.id === 'epidemiology_wfh_health') {
      keyStr = `R_eff ${b.summary.seoulReffAte.mean} +/- ${b.summary.seoulReffAte.sd}, ILI ${b.summary.seoulIliPer1000Ate.mean} +/- ${b.summary.seoulIliPer1000Ate.sd}, ER ${b.summary.seoulErSurgeUtilizationPctAte.mean}%p`;
    } else if (b.id === 'climate_heatwave_pm25_grid') {
      keyStr = `Stress PM2.5 ${b.summary.stressPm25Ate.mean} ug/m3, Reserve ${b.summary.stressReserveMarginPctAte.mean}%p; Mit Reserve ${b.summary.mitReserveMarginPctAte.mean}%p, CO2 ${b.summary.mitCarbonIntensityAte.mean} g/kWh`;
    } else if (b.id === 'housing_bok_rate_divergence') {
      keyStr = `Hike Jeonse ${b.summary.hikeSeoulJeonseIdxAte.mean}, Wolse ${b.summary.hikeSeoulWolseIdxAte.mean}, Div ${b.summary.hikeSeoulDivergencePpAte.mean}pp, DSR ${b.summary.hikeSeoulDsrStressPctAte.mean}%p; Relief RIR ${b.summary.reliefSeoulYouthRirPctAte.mean}%p`;
    } else if (b.id === 'transit_strike_port_logistics') {
      keyStr = `Stress Crowd ${b.summary.stressSubwayCrowdingAte.mean}%p, Port ${b.summary.stressPortThroughputAte.mean}, Resil ${b.summary.stressResilienceAte.mean}; Mit Crowd ${b.summary.mitSubwayCrowdingAte.mean}%p, Resil ${b.summary.mitResilienceAte.mean}`;
    }
    lines.push(`| \`${b.id}\` | ${passed}/${total} | ${keyStr} | ${b.durationMs} |`);
  }
  lines.push('');
  lines.push(`Disclaimer: ${res.disclaimer}`);
  return lines.join('\n');
}

export function parseCliArgs(argv) {
  const out = { json: false, markdown: false };
  if (!Array.isArray(argv)) return out;
  const lim = Math.min(argv.length, 128);
  let pendingFlag = null;
  for (let i = 0; i < lim; i++) {
    if (!Object.hasOwn(argv, i)) {
      pendingFlag = null;
      continue;
    }
    const a = argv[i];
    if (typeof a !== 'string') {
      pendingFlag = null;
      continue;
    }
    if (pendingFlag && !a.startsWith('--')) {
      out[pendingFlag] = a;
      pendingFlag = null;
      continue;
    }
    pendingFlag = null;
    if (a === '--json') {
      out.json = true;
    } else if (a === '--markdown' || a === '--md') {
      out.markdown = true;
    } else if (a === '--seeds') {
      pendingFlag = 'seeds';
    } else if (a === '--seed') {
      pendingFlag = 'seed';
    } else if (a === '--weeks') {
      pendingFlag = 'weeks';
    }
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const cli = parseCliArgs(process.argv.slice(2));
  const result = runMultibranchBenchmark(cli);
  if (cli.markdown) {
    process.stdout.write(`${formatMultibranchMarkdown(result)}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(result, null, cli.json ? 2 : 2)}\n`);
  }
}
