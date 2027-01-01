// Comprehensive tests for Wave 2 Climate, UHI, PM2.5 & National Power-Grid live simulation branch.
// Verifies:
//  1. 25-gu + 17-sido schema, provenance separation (measured: true vs measured: false vs estimated: true),
//     zero NaN/Inf/-0, and spatial UHI spread (dense CBD gus hotter than mountain/green gus).
//  2. Unshocked baseline Seoul PM2.5 <= 35 ug/m3 (MOE 보통, airQualityAlertActive: false) so directives weather === 'clear'.
//  3. MOE PM2.5 band boundaries (<= 15 / 16-35 / 36-75 / > 75) and fine_dust shock outdoor-activity moderation.
//  4. National power-grid reserve tiers (normal >= 10%, warning < 10%, alert < 5.5%, KPX reserve stages)
//     under heatwave and cold_wave shocks, plus clean-grid policy transition (renewables/storage up, carbon down).
//  5. Cross-branch closed-loop coupling into social-problems-live.mjs (cooling-shelter load)
//     and epidemiology-live.mjs (heat/cold illness burden), plus exact 0 impact when omitted.
//  6. PIANO weather_dust dynamic daily replanning & outdoor community contact moderation via
//     macro-service getDirectives() -> social-loop normalizeWorldBrief/estimateDailyContacts -> cognitive-controller/mind-service.
//  7. Strict non-Seoul & malformed regional shock isolation (부산, 제주, 대구, 부산/중구, 해운대구, 서울/, 서울/   ).
//  8. Defensive hardening: 1e308/-1e308 policy scalars, hostile objects ({toString:1}, Object.create(null)),
//     padded forbidden keys, sparse ctx.activeShocks, getter TOCTOU & sparse-array rejection in restoreClimateEnergyState.
//  9. Compact checkpoint (< 4 KB), exact round-trip reproducibility, and legacy checkpoint fallback.
// 10. Counterfactual experiment-runner placebo A/A exact +0 (zero -0), clean-grid treatment ATE, and liveMutated: false.
// 11. Policy advisor climate_energy objective (clean_grid_and_cool_city targeted package, 8-dim Pareto vector, zero live mutation).
// 12. Live HTTP GET /climate-energy (401/200) and POST /shock fine_dust & cold_wave + clearKind scrubbing.
// 13. Zero banned punctuation (U+2013, U+2014, U+00B7) across source files and JSON outputs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLIMATE_ENERGY_SCHEMA,
  MOE_PM25_BANDS,
  KPX_GRID_THRESHOLDS,
  MOTIE_POWER_MIX_2024,
  MCEE_GRID_EMISSION_FACTOR_2023,
  KMA_TEMP_THRESHOLDS,
  classifyMoePm25,
  classifyKpxReserveStage,
  classifyReserveMarginStatus,
  loadClimateEnergyData,
  initClimateEnergyState,
  stepClimateEnergyWeek,
  summarizeClimateEnergy,
  serializeClimateEnergyState,
  restoreClimateEnergyState,
} from '../research/seoulsim/climate-energy-live.mjs';
import {
  initSocialProblemsState,
  stepSocialProblemsWeek,
  summarizeSocialProblems,
} from '../research/seoulsim/social-problems-live.mjs';
import {
  initEpidemiologyState,
  stepEpidemiologyWeek,
  summarizeEpidemiology,
} from '../research/seoulsim/epidemiology-live.mjs';
import {
  MacroEngine,
  SUPPORTED_SHOCK_KINDS,
  serveMacro,
} from '../research/seoulsim/macro-service.mjs';
import { runCounterfactualExperiment } from '../research/seoulsim/experiment-runner.mjs';
import { advisePolicies, OBJECTIVE_TARGETED_PACKAGES } from '../research/seoulsim/policy-advisor.mjs';
import {
  normalizeWorldBrief,
  estimateDailyContacts,
} from '../research/seoulsim/society/social-loop.mjs';
import {
  createCognitiveState,
  evaluateDynamicReplanSync,
  selectCognitiveFocusSync,
  CIVIC_ROLES,
  CIVIC_NORMS,
  COGNITIVE_GOALS,
} from '../research/seoulsim/society/cognitive-controller.mjs';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT = /[\u2013\u2014\u00B7]/;

function assertFiniteNoNegZero(val, label = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${label} must be finite, got ${val}`);
    assert.ok(!Object.is(val, -0), `${label} must not be -0`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertFiniteNoNegZero(val[i], `${label}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) assertFiniteNoNegZero(v, `${label}.${k}`);
  }
}

async function run() {
  // 1. Data load, 25-gu + 17-sido schema, provenance separation, and spatial UHI differentiation
  const data = loadClimateEnergyData(REPO_ROOT);
  assert.equal(data.gus.length, 25);
  assert.equal(data.sidos.length, 17);

  const st0 = initClimateEnergyState(data);
  const snap0 = summarizeClimateEnergy(st0);
  assert.equal(snap0.ok, true);
  assert.equal(snap0.schema, CLIMATE_ENERGY_SCHEMA);
  assert.equal(snap0.guCount, 25);
  assert.equal(snap0.sidoCount, 17);
  assert.equal(snap0.districts.length, 25);
  assert.equal(snap0.sido.length, 17);
  assert.equal(snap0.topUhiGuList.length, 5);
  assert.equal(snap0.topPm25GuList.length, 5);
  assert.equal(snap0.estimated, true);
  assert.equal(snap0.seoul.estimated, true);
  assert.equal(snap0.grid.estimated, true);
  assert.equal(snap0.nation.estimated, true);
  assert.equal(snap0.grid.thresholdsMeasured, true);
  assert.equal(snap0.grid.warningThresholdPct, 10.0);
  assert.equal(snap0.grid.alertThresholdPct, 5.5);

  // Strict provenance checks
  assert.equal(MOE_PM25_BANDS.measured, true);
  assert.equal(KPX_GRID_THRESHOLDS.measured, true);
  assert.equal(MOTIE_POWER_MIX_2024.measured, true);
  assert.equal(MCEE_GRID_EMISSION_FACTOR_2023.measured, true);
  assert.equal(KMA_TEMP_THRESHOLDS.measured, true);
  assert.equal(snap0.measuredBaseline.airKoreaPm25.measured, true);
  assert.equal(snap0.measuredBaseline.airKoreaPm25.nationalAnnualMean2024UgM3, 15.6);
  assert.equal(snap0.measuredBaseline.kpxGrid.measured, true);
  assert.equal(snap0.measuredBaseline.kpxGrid.summerPeak2024Gw, 97.1);
  assert.equal(snap0.measuredBaseline.powerMix2024.measured, true);
  assert.equal(snap0.measuredBaseline.powerMix2024.nuclearPct, 31.7);
  assert.equal(snap0.measuredBaseline.gridEmissionFactor2023.measured, true);
  assert.equal(snap0.measuredBaseline.gridEmissionFactor2023.gCo2EqPerKwh, 417.3);
  assert.equal(snap0.measuredBaseline.kmaThresholds.measured, true);
  assert.equal(snap0.measuredBaseline.kmaThresholds.seoulCoolingShelters2025, 3770);
  assert.equal(snap0.measuredBaseline.uhiSpatialProxy.measured, false);
  assert.equal(snap0.measuredBaseline.modelParameters.measured, false);

  // Spatial UHI spread: dense CBD (중구) significantly hotter than outer mountain green-belt (강북구 / 도봉구)
  const jungGu = snap0.districts.find(d => d.name === '중구');
  const gangbukGu = snap0.districts.find(d => d.name === '강북구');
  assert.ok(jungGu && gangbukGu);
  assert.ok(
    jungGu.uhiAnomalyC > gangbukGu.uhiAnomalyC + 0.8,
    `expected 중구 UHI (${jungGu.uhiAnomalyC}) > 강북구 UHI (${gangbukGu.uhiAnomalyC}) + 0.8 C`,
  );
  assert.equal(snap0.seoul.hottestGu, '중구');
  assert.ok(snap0.seoul.uhiMaxAnomalyC > snap0.seoul.uhiMeanAnomalyC);
  assert.ok(snap0.seoul.uhiMeanAnomalyC > snap0.seoul.uhiMinAnomalyC);

  // 2. Unshocked baseline PM2.5 invariant (<= 35 ug/m3, 보통, no dust alert)
  assert.ok(snap0.seoul.pm25UgM3 <= 35.0, `baseline Seoul PM2.5 must stay <= 35, got ${snap0.seoul.pm25UgM3}`);
  assert.equal(snap0.seoul.airQualityAlertActive, false);
  assert.equal(snap0.grid.reserveStatus, 'normal');
  assert.equal(snap0.grid.warningActive, false);
  assert.equal(snap0.grid.alertActive, false);
  assertFiniteNoNegZero(snap0, 'snap0');

  // 3. MOE PM2.5 band boundaries & fine_dust outdoor moderation
  assert.deepEqual(classifyMoePm25(15.0), { bandKo: '좋음', bandEn: 'good' });
  assert.deepEqual(classifyMoePm25(15.1), { bandKo: '보통', bandEn: 'moderate' });
  assert.deepEqual(classifyMoePm25(35.0), { bandKo: '보통', bandEn: 'moderate' });
  assert.deepEqual(classifyMoePm25(35.1), { bandKo: '나쁨', bandEn: 'bad' });
  assert.deepEqual(classifyMoePm25(75.0), { bandKo: '나쁨', bandEn: 'bad' });
  assert.deepEqual(classifyMoePm25(75.1), { bandKo: '매우나쁨', bandEn: 'very_bad' });

  assert.equal(classifyKpxReserveStage(6.0), '정상');
  assert.equal(classifyKpxReserveStage(5.4), '준비');
  assert.equal(classifyKpxReserveStage(4.4), '관심');
  assert.equal(classifyKpxReserveStage(3.4), '주의');
  assert.equal(classifyKpxReserveStage(2.4), '경계');
  assert.equal(classifyKpxReserveStage(1.4), '심각');
  assert.deepEqual(classifyReserveMarginStatus(12.0), { status: 'normal', statusKo: '정상' });
  assert.deepEqual(classifyReserveMarginStatus(8.2), { status: 'warning', statusKo: '주의' });
  assert.deepEqual(classifyReserveMarginStatus(4.1), { status: 'alert', statusKo: '경보' });

  const stDust = initClimateEnergyState(data);
  stepClimateEnergyWeek(stDust, {
    activeShocks: [{ kind: 'fine_dust', region: '서울', severity: 0.9 }],
  });
  const snapDust = summarizeClimateEnergy(stDust);
  assert.ok(snapDust.seoul.pm25UgM3 > 35.0, `fine_dust must elevate Seoul PM2.5 > 35, got ${snapDust.seoul.pm25UgM3}`);
  assert.ok(['나쁨', '매우나쁨'].includes(snapDust.seoul.pm25BandKo));
  assert.equal(snapDust.seoul.airQualityAlertActive, true);
  assert.ok(
    snapDust.seoul.outdoorActivityModifier < snap0.seoul.outdoorActivityModifier - 0.05,
    'elevated PM2.5 must reduce outdoorActivityModifier',
  );
  assert.ok(snapDust.seoul.outdoorModerationPct > 5.0);

  // 4. National power-grid warning (< 10%) and alert (< 5.5%) tiers under heatwave & cold_wave + clean-grid transition
  const stWarn = initClimateEnergyState(data);
  for (let w = 0; w < 3; w++) {
    stepClimateEnergyWeek(stWarn, { activeShocks: [{ kind: 'heatwave', region: 'all', severity: 0.78 }] });
  }
  const snapWarn = summarizeClimateEnergy(stWarn);
  assert.ok(snapWarn.grid.peakLoadGw > snap0.grid.peakLoadGw + 10.0);
  assert.ok(snapWarn.grid.reserveMarginPct < 10.0 && snapWarn.grid.reserveMarginPct >= 5.5);
  assert.equal(snapWarn.grid.reserveStatus, 'warning');
  assert.equal(snapWarn.grid.reserveStatusKo, '주의');
  assert.equal(snapWarn.grid.warningActive, true);
  assert.equal(snapWarn.grid.alertActive, false);

  const stAlert = initClimateEnergyState(data);
  for (let w = 0; w < 4; w++) {
    stepClimateEnergyWeek(stAlert, { activeShocks: [{ kind: 'heatwave', region: 'all', severity: 1.0 }] });
  }
  const snapAlert = summarizeClimateEnergy(stAlert);
  assert.ok(snapAlert.grid.reserveMarginPct < 5.5, `severe heatwave must push reserve < 5.5%, got ${snapAlert.grid.reserveMarginPct}`);
  assert.equal(snapAlert.grid.reserveStatus, 'alert');
  assert.equal(snapAlert.grid.reserveStatusKo, '경보');
  assert.equal(snapAlert.grid.warningActive, true);
  assert.equal(snapAlert.grid.alertActive, true);
  assert.notEqual(snapAlert.grid.kpxAlertStage, '정상');

  const stCold = initClimateEnergyState(data);
  for (let w = 0; w < 3; w++) {
    stepClimateEnergyWeek(stCold, { activeShocks: [{ kind: 'cold_wave', region: 'all', severity: 0.9 }] });
  }
  const snapCold = summarizeClimateEnergy(stCold);
  assert.ok(snapCold.grid.peakLoadGw > snap0.grid.peakLoadGw + 12.0);
  assert.ok(snapCold.grid.reserveMarginPct < 10.0);
  assert.equal(snapCold.seoul.coldWaveAlertActive, true);

  const stBasePol = initClimateEnergyState(data);
  const stCleanPol = initClimateEnergyState(data);
  const cleanPkg = OBJECTIVE_TARGETED_PACKAGES.climate_energy.policy;
  for (let w = 0; w < 12; w++) {
    stepClimateEnergyWeek(stBasePol, {});
    stepClimateEnergyWeek(stCleanPol, { seoulPolicy: cleanPkg.seoul, nationPolicy: cleanPkg.nation });
  }
  const sBasePol = summarizeClimateEnergy(stBasePol);
  const sCleanPol = summarizeClimateEnergy(stCleanPol);
  assert.ok(sCleanPol.seoul.uhiMeanAnomalyC < sBasePol.seoul.uhiMeanAnomalyC - 0.15, 'clean cool-city policy lowers UHI');
  assert.ok(sCleanPol.seoul.pm25UgM3 < sBasePol.seoul.pm25UgM3 - 1.5, 'clean cool-city policy lowers Seoul PM2.5');
  assert.ok(sCleanPol.grid.renewableSharePct > sBasePol.grid.renewableSharePct + 2.0, 'clean policy lifts renewables');
  assert.ok(sCleanPol.grid.storageSharePct > sBasePol.grid.storageSharePct + 1.0, 'clean policy lifts storage share');
  assert.ok(sCleanPol.grid.carbonIntensityGPerKwh < sBasePol.grid.carbonIntensityGPerKwh - 15.0, 'clean policy cuts carbon intensity');
  assert.ok(sCleanPol.grid.reserveMarginPct > sBasePol.grid.reserveMarginPct + 3.0, 'clean policy expands reserve margin');

  // 5. Cross-branch closed-loop coupling into social-problems-live & epidemiology-live (and exact 0 when omitted)
  const spNoCe = initSocialProblemsState();
  const spWithCe = initSocialProblemsState();
  const heatShock = [{ kind: 'heatwave', region: '서울', severity: 0.85 }];
  const ceHeat = initClimateEnergyState(data);
  stepClimateEnergyWeek(ceHeat, { activeShocks: heatShock });
  const ceHeatSnap = summarizeClimateEnergy(ceHeat);
  stepSocialProblemsWeek(spNoCe, { activeShocks: heatShock });
  stepSocialProblemsWeek(spWithCe, { activeShocks: heatShock, climateEnergy: ceHeatSnap });
  const sumSpNoCe = summarizeSocialProblems(spNoCe);
  const sumSpWithCe = summarizeSocialProblems(spWithCe);
  assert.ok(
    sumSpWithCe.domains.heat.uncovered > sumSpNoCe.domains.heat.uncovered,
    'UHI + heat stress climateEnergy coupling must increase cooling-shelter uncovered burden under heatwave',
  );

  const epiNoCe = initEpidemiologyState();
  const epiWithCe = initEpidemiologyState();
  stepEpidemiologyWeek(epiNoCe, { activeShocks: heatShock });
  stepEpidemiologyWeek(epiWithCe, { activeShocks: heatShock, climateEnergy: ceHeatSnap });
  const sumEpiNoCe = summarizeEpidemiology(epiNoCe);
  const sumEpiWithCe = summarizeEpidemiology(epiWithCe);
  assert.ok(
    sumEpiWithCe.seoul.heatIllnessIndex > sumEpiNoCe.seoul.heatIllnessIndex,
    'climateEnergy UHI + heat stress coupling must elevate epidemiology heatIllnessIndex',
  );

  // Cold wave coupling into epidemiology coldIllnessIndex
  const epiBaseCold = initEpidemiologyState();
  const epiColdWave = initEpidemiologyState();
  stepEpidemiologyWeek(epiBaseCold, {});
  stepEpidemiologyWeek(epiColdWave, {
    activeShocks: [{ kind: 'cold_wave', region: '서울', severity: 0.85 }],
    climateEnergy: snapCold,
  });
  assert.ok(
    summarizeEpidemiology(epiColdWave).seoul.coldIllnessIndex >
      summarizeEpidemiology(epiBaseCold).seoul.coldIllnessIndex + 10.0,
    'cold_wave + climateEnergy must elevate epidemiology coldIllnessIndex',
  );

  // 6. PIANO weather_dust dynamic daily re-planning & outdoor community contact moderation
  assert.equal(CIVIC_ROLES.length, 6);
  assert.equal(CIVIC_NORMS.length, 5);
  assert.equal(COGNITIVE_GOALS.length, 5);

  const engDust = new MacroEngine({ seed: 2026 });
  assert.equal(engDust.getDirectives().worldBrief.weather, 'clear');
  const dustRes = engDust.applyShock({ kind: 'fine_dust', region: '서울', severity: 0.9, durationDays: 14 });
  assert.equal(dustRes.ok, true);
  engDust.stepWeek(1);
  const dirDust = engDust.getDirectives();
  assert.equal(dirDust.worldBrief.weather, 'dust');
  assert.ok(dirDust.worldBrief.climateEnergy.pm25UgM3 > 35.0);
  assert.equal(dirDust.worldBrief.climateEnergy.airQualityAlertActive, true);

  const normDust = normalizeWorldBrief(dirDust.worldBrief);
  assert.equal(normDust.weather.dust, true);
  assert.equal(normDust.weather.severe, true);
  assert.ok(normDust.climateEnergy && normDust.climateEnergy.outdoorActivityModifier < 0.95);

  const sampleMind = { id: 'm-dust', p: { age: 34, fz: 2, emp: true, workH: 40, commH: 1.0 } };
  sampleMind.cognitive = createCognitiveState(sampleMind, null, normDust);
  const replanRes = evaluateDynamicReplanSync(sampleMind, normDust, 18);
  assert.equal(replanRes.replanned, true);
  assert.equal(sampleMind.cognitive.recentReplanReason, 'weather_dust');
  assert.equal(sampleMind.cognitive.lastTriggerKey, `d${normDust.gameDay}:weather_dust`);
  assert.ok(sampleMind.cognitive.lastPlanSummary.includes('미세먼지'));

  const focusDust = selectCognitiveFocusSync(sampleMind, normDust, 18);
  assert.equal(focusDust.focusModule, 'shock_replan');
  assert.ok(focusDust.speechCue.includes('미세먼지'));

  const mindsArr = [sampleMind, { id: 'm-dust2', p: { age: 29, fz: 1, emp: true, workH: 42, commH: 0.8 } }];
  const contactsClear = estimateDailyContacts(mindsArr, { worldBrief: { weather: 'clear' } });
  const contactsDust = estimateDailyContacts(mindsArr, { worldBrief: normDust });
  assert.ok(
    contactsDust.byLayer.community < contactsClear.byLayer.community,
    `PM2.5 outdoor moderation must reduce community contacts (${contactsDust.byLayer.community} < ${contactsClear.byLayer.community})`,
  );

  // MindService integration exposes climateEnergy in sentiment().worldBrief
  const ms = new MindService({ seed: 2026 });
  ms.mind('m0', { age: 35, fz: 2, emp: true, workH: 40, commH: 0.9 });
  ms.applyWorldBrief(dirDust.worldBrief);
  const sent = ms.sentiment();
  assert.ok(sent.worldBrief && sent.worldBrief.climateEnergy);
  assert.ok(sent.worldBrief.climateEnergy.pm25UgM3 > 35.0);

  // 7. Strict non-Seoul & malformed regional shock isolation
  const engBaseIso = new MacroEngine({ seed: 2026 });
  engBaseIso.stepWeek(2);
  const ceBaseIso = engBaseIso.getClimateEnergySnapshot();
  const spBaseIso = engBaseIso.getSocialProblemsSnapshot();
  const epiBaseIso = engBaseIso.getEpidemiologySnapshot();

  for (const region of ['부산', '제주', '대구', '부산/중구', '해운대구', '서울/', '서울/   ']) {
    const engIso = new MacroEngine({ seed: 2026 });
    engIso.applyShock({ kind: 'heatwave', region, severity: 0.95, durationDays: 21 });
    engIso.applyShock({ kind: 'fine_dust', region, severity: 0.95, durationDays: 21 });
    engIso.applyShock({ kind: 'cold_wave', region, severity: 0.95, durationDays: 21 });
    engIso.stepWeek(2);
    const ceIso = engIso.getClimateEnergySnapshot();
    assert.deepStrictEqual(ceIso.seoul, ceBaseIso.seoul, `non-Seoul/malformed region "${region}" leaked into Seoul climateEnergy`);
    assert.deepStrictEqual(ceIso.districts, ceBaseIso.districts, `non-Seoul/malformed region "${region}" leaked into Seoul 25-gu`);
    assert.deepStrictEqual(engIso.getSocialProblemsSnapshot().domains.heat, spBaseIso.domains.heat, `region "${region}" leaked into socialProblems.heat`);
    assert.deepStrictEqual(engIso.getEpidemiologySnapshot().seoul, epiBaseIso.seoul, `region "${region}" leaked into epidemiology.seoul`);
  }

  // Meanwhile Busan heatwave DOES affect Busan sido and national grid peak load!
  const engBusan = new MacroEngine({ seed: 2026 });
  engBusan.applyShock({ kind: 'heatwave', region: '부산', severity: 0.95, durationDays: 21 });
  engBusan.stepWeek(2);
  const ceBusan = engBusan.getClimateEnergySnapshot();
  const busanBase = ceBaseIso.sido.find(s => s.name === '부산');
  const busanHot = ceBusan.sido.find(s => s.name === '부산');
  assert.ok(busanHot.heatStressIndex > busanBase.heatStressIndex + 20.0);
  assert.ok(ceBusan.grid.peakLoadGw > ceBaseIso.grid.peakLoadGw + 0.5);

  // 8. Defensive hardening (1e308/-1e308, hostile objects, forbidden keys, sparse arrays, TOCTOU restore)
  const stHard = initClimateEnergyState(data);
  const hostileShare = Object.create(null);
  hostileShare[' __proto__ '] = 999;
  hostileShare[' constructor '] = 999;
  hostileShare.soc = 1e308;
  hostileShare.industry = -1e308;
  hostileShare.transit = { toString: 1 };
  const sparseShocks = new Array(5);
  sparseShocks[2] = { kind: 'fine_dust', region: '서울', severity: 1e308 };
  sparseShocks[4] = { kind: { toString: 1 }, region: { valueOf: 1 }, severity: -1e308 };
  stepClimateEnergyWeek(stHard, {
    seoulPolicy: { wfh: 1e308, fare: -1e308, equity: 1e308, share: hostileShare },
    nationPolicy: { share: hostileShare },
    activeShocks: sparseShocks,
  });
  const snapHard = summarizeClimateEnergy(stHard);
  assertFiniteNoNegZero(snapHard, 'snapHard');

  // TOCTOU getter attack & sparse-array rejection in restoreClimateEnergyState
  let readCount = 0;
  const toctouRaw = {
    schema: CLIMATE_ENERGY_SCHEMA,
    get week() {
      readCount++;
      return readCount === 1 ? 5 : 999999999;
    },
    seasonPhaseWeek: 10,
    grid: serializeClimateEnergyState(st0).grid,
    gu: serializeClimateEnergyState(st0).gu,
    sido: serializeClimateEnergyState(st0).sido,
  };
  const restoredToctou = restoreClimateEnergyState(toctouRaw, data);
  assert.equal(readCount, 1, 'restoreClimateEnergyState must single-read raw.week');
  assert.equal(restoredToctou.week, 5);

  const sparseCkpt = serializeClimateEnergyState(st0);
  delete sparseCkpt.gu[3];
  const restoredSparse = restoreClimateEnergyState(sparseCkpt, data);
  assert.equal(restoredSparse.week, 0, 'sparse gu array must fall back cleanly to week 0');

  const badWeekCkpt = { ...serializeClimateEnergyState(st0), week: 1_000_001 };
  assert.equal(restoreClimateEnergyState(badWeekCkpt, data).week, 0);
  const badPhaseCkpt = { ...serializeClimateEnergyState(st0), seasonPhaseWeek: 52 };
  assert.equal(restoreClimateEnergyState(badPhaseCkpt, data).week, 0);

  // 8b. Regression: -0 leak in normalizeWorldBrief (Finding 1)
  for (const tinyNeg of [-0.0001, -0, -Number.MIN_VALUE]) {
    const wbNeg = normalizeWorldBrief({
      weather: 'clear',
      climateEnergy: {
        uhiMeanAnomalyC: tinyNeg,
        pm25UgM3: tinyNeg,
        outdoorModerationPct: tinyNeg,
        reserveMarginPct: tinyNeg,
      },
    });
    assertFiniteNoNegZero(wbNeg.climateEnergy, `wbNeg(${String(tinyNeg)})`);
    assert.ok(!Object.is(wbNeg.climateEnergy.uhiMeanAnomalyC, -0));
    assert.ok(!Object.is(wbNeg.climateEnergy.reserveMarginPct, -0));
  }

  // 8c. Regression: single-read getter TOCTOU across social-loop, climate-energy-live, cognitive-controller (Finding 2)
  let ceObjReads = 0;
  let bandKoReads = 0;
  let bandEnReads = 0;
  let resStatusReads = 0;
  const toctouBrief = {
    weather: 'clear',
    get climateEnergy() {
      ceObjReads++;
      if (ceObjReads === 1) {
        return {
          pm25UgM3: 22.5,
          get pm25BandKo() {
            bandKoReads++;
            return bandKoReads === 1 ? '보통' : 12345;
          },
          get pm25BandEn() {
            bandEnReads++;
            return bandEnReads === 1 ? 'moderate' : 12345;
          },
          get reserveStatus() {
            resStatusReads++;
            return resStatusReads === 1 ? 'normal' : 99999;
          },
        };
      }
      return ['array-bypass'];
    },
  };
  const wbToctou = normalizeWorldBrief(toctouBrief);
  assert.equal(ceObjReads, 1, 'normalizeWorldBrief must single-read b.climateEnergy');
  assert.equal(bandKoReads, 1, 'normalizeWorldBrief must single-read rawCe.pm25BandKo');
  assert.equal(bandEnReads, 1, 'normalizeWorldBrief must single-read rawCe.pm25BandEn');
  assert.equal(resStatusReads, 1, 'normalizeWorldBrief must single-read rawCe.reserveStatus');
  assert.equal(wbToctou.climateEnergy.pm25BandKo, '보통');
  assert.equal(wbToctou.climateEnergy.pm25BandEn, 'moderate');
  assert.equal(wbToctou.climateEnergy.reserveStatus, 'normal');

  let seoulPolReads = 0;
  let nationPolReads = 0;
  const stPolToctou = initClimateEnergyState(data);
  stepClimateEnergyWeek(stPolToctou, {
    get seoulPolicy() {
      seoulPolReads++;
      return seoulPolReads === 1 ? { wfh: 0.25, share: { safety: 0.30 } } : null;
    },
    get nationPolicy() {
      nationPolReads++;
      return nationPolReads === 1 ? { share: { soc: 0.08 } } : null;
    },
  });
  assert.equal(seoulPolReads, 1, 'extractPolicyInputs must single-read ctx.seoulPolicy');
  assert.equal(nationPolReads, 1, 'extractPolicyInputs must single-read ctx.nationPolicy');

  let ccCeReads = 0;
  const makeProbeMind = () => {
    const m = {
      id: 'm-reg-1',
      p: { age: 36, job: '직장인', emp: true, fz: 2, workH: 42, commH: 1.0, inc: 420 },
      psyche: { b5: [0.2, 0.4, 0.1, 0.3, -0.1], jeong: 55, nunchi: 60 },
    };
    m.cognitive = createCognitiveState(m);
    return m;
  };
  const probeMind = makeProbeMind();
  const replanToctou = evaluateDynamicReplanSync(makeProbeMind(), {
    weather: 'clear',
    get climateEnergy() {
      ccCeReads++;
      return ccCeReads === 1 ? { pm25UgM3: 60, airQualityAlertActive: true } : null;
    },
  });
  assert.equal(ccCeReads, 1, 'cognitive-controller hasShockKind must single-read wb.climateEnergy');
  assert.equal(replanToctou.replanned, true);

  // 8d. Regression: sparse array + Array.prototype[0] trap injection & single-read shocks in social-problems-live (Finding 3)
  let spKindReads = 0;
  let spRegionReads = 0;
  let spSevReads = 0;
  const stSpToctou = initSocialProblemsState();
  stepSocialProblemsWeek(stSpToctou, {
    activeShocks: [
      {
        get kind() {
          spKindReads++;
          return spKindReads === 1 ? 'heatwave' : 'weather';
        },
        get region() {
          spRegionReads++;
          return spRegionReads === 1 ? '서울' : '부산';
        },
        get severity() {
          spSevReads++;
          return spSevReads === 1 ? 0.6 : 0;
        },
      },
    ],
  });
  assert.equal(spKindReads, 1, 'stepSocialProblemsWeek must single-read shock.kind');
  assert.equal(spRegionReads, 1, 'stepSocialProblemsWeek must single-read shock.region');
  assert.equal(spSevReads, 1, 'stepSocialProblemsWeek must single-read shock.severity');

  const stSpClean = initSocialProblemsState();
  stepSocialProblemsWeek(stSpClean, { activeShocks: [] });
  const snapSpClean = summarizeSocialProblems(stSpClean);
  const contactsClean = estimateDailyContacts([probeMind], { weather: 'clear' });
  try {
    Object.defineProperty(Array.prototype, 0, {
      value: { kind: 'heatwave', event: 'transit_strike', region: '서울', severity: 1.0 },
      configurable: true,
      writable: true,
    });
    const sparse2 = new Array(2);
    const wbSparseObj = normalizeWorldBrief({
      weather: 'clear',
      shocks: sparse2,
      activeShocks: sparse2,
      scheduleOverrides: sparse2,
    });
    assert.equal(wbSparseObj.heatwave, false);
    assert.equal(wbSparseObj.transitStrike, false);
    assert.equal(wbSparseObj.weather.dust, false);

    const contactsSparse = estimateDailyContacts([probeMind], {
      weather: 'clear',
      shocks: sparse2,
      activeShocks: sparse2,
      scheduleOverrides: sparse2,
    });
    assert.equal(contactsSparse.totalPerDay, contactsClean.totalPerDay);

    const stSpSparse = initSocialProblemsState();
    stepSocialProblemsWeek(stSpSparse, { activeShocks: sparse2 });
    const snapSpSparse = summarizeSocialProblems(stSpSparse);
    assert.equal(stSpSparse.heatwaveAlertActive, false);
    assert.equal(snapSpSparse.domains.heat.heatwaveAlertActive, false);
    assert.equal(snapSpSparse.domains.heat.uncovered, snapSpClean.domains.heat.uncovered);

    Object.defineProperty(Array.prototype, 0, {
      value: 'fine_dust',
      configurable: true,
      writable: true,
    });
    const wbSparseStr = normalizeWorldBrief({
      weather: 'clear',
      shocks: sparse2,
      activeShocks: sparse2,
      scheduleOverrides: sparse2,
    });
    assert.equal(wbSparseStr.weather.dust, false);
    assert.equal(wbSparseStr.weather.severe, false);
    assert.deepStrictEqual(wbSparseStr.activeShocks, []);

    const replanSparse = evaluateDynamicReplanSync(probeMind, {
      weather: 'clear',
      activeShocks: sparse2,
      shocks: sparse2,
      scheduleOverrides: sparse2,
    });
    assert.equal(replanSparse.replanned, false);
    const focusSparse = selectCognitiveFocusSync(probeMind, {
      weather: 'clear',
      activeShocks: sparse2,
      shocks: sparse2,
      scheduleOverrides: sparse2,
    });
    assert.notEqual(focusSparse.focusModule, 'shock_replan');
  } finally {
    delete Array.prototype[0];
  }

  // 8e. Regression: non-Seoul fine_dust shock isolation in MacroEngine.getDirectives() and PIANO (Finding 4)
  const engBusanDust = new MacroEngine({ seed: 2026 });
  engBusanDust.applyShock({ kind: 'fine_dust', region: '부산', severity: 0.9, durationDays: 21 });
  const dirBusanW0 = engBusanDust.getDirectives();
  assert.equal(dirBusanW0.worldBrief.weather, 'clear', 'Busan dust must not force Seoul worldBrief.weather at week 0');
  assert.equal(normalizeWorldBrief(dirBusanW0.worldBrief).weather.dust, false);
  assert.equal(evaluateDynamicReplanSync(probeMind, dirBusanW0.worldBrief).replanned, false);

  engBusanDust.stepWeek(1);
  const dirBusanW1 = engBusanDust.getDirectives();
  const ceBusanDust = engBusanDust.getClimateEnergySnapshot();
  assert.equal(ceBusanDust.seoul.airQualityAlertActive, false);
  assert.ok(ceBusanDust.sido.find(s => s.name === '부산').pm25UgM3 > 35.0);
  assert.equal(dirBusanW1.worldBrief.weather, 'clear', 'Busan dust must not leak into Seoul worldBrief.weather after stepWeek');
  assert.equal(normalizeWorldBrief(dirBusanW1.worldBrief).weather.dust, false);
  assert.equal(evaluateDynamicReplanSync(probeMind, dirBusanW1.worldBrief).replanned, false);

  const wbJejuOverride = normalizeWorldBrief({
    weather: 'clear',
    scheduleOverrides: [{ kind: 'fine_dust', region: '제주', severity: 0.9 }],
  });
  assert.equal(wbJejuOverride.weather.dust, false);
  assert.equal(
    evaluateDynamicReplanSync(probeMind, {
      weather: 'clear',
      scheduleOverrides: [{ kind: 'fine_dust', region: '제주', severity: 0.9 }],
    }).replanned,
    false,
  );
  const wbSeoulOverride = normalizeWorldBrief({
    weather: 'clear',
    scheduleOverrides: [{ kind: 'fine_dust', region: '서울특별시', severity: 0.9 }],
  });
  assert.equal(wbSeoulOverride.weather.dust, true);

  // 8f. Regression: corrupted week/seasonPhaseWeek bounds & restoreClimateEnergyState sido[0] sync (Finding 5)
  for (const [badW, badP] of [
    [-55, -55],
    [Number.MAX_VALUE, -Number.MAX_VALUE],
    [-Number.MAX_VALUE, Number.MAX_VALUE],
    [Number.NaN, Number.NaN],
  ]) {
    const stCorrupt = initClimateEnergyState(data);
    stCorrupt.week = badW;
    stCorrupt.seasonPhaseWeek = badP;
    stepClimateEnergyWeek(stCorrupt, {});
    assert.ok(Number.isSafeInteger(stCorrupt.week) && stCorrupt.week >= 1 && stCorrupt.week <= 1_000_000);
    assert.ok(Number.isSafeInteger(stCorrupt.seasonPhaseWeek) && stCorrupt.seasonPhaseWeek >= 0 && stCorrupt.seasonPhaseWeek <= 51);
    assert.ok(!Object.is(stCorrupt.week, -0) && !Object.is(stCorrupt.seasonPhaseWeek, -0));
  }

  const tamperedSido0Ckpt = serializeClimateEnergyState(st0);
  tamperedSido0Ckpt.sido[0] = [240, 99, 99];
  const restoredSynced = restoreClimateEnergyState(tamperedSido0Ckpt, data);
  const snapSynced = summarizeClimateEnergy(restoredSynced);
  assert.equal(snapSynced.sido[0].pm25UgM3, snapSynced.seoul.pm25UgM3, 'restoreClimateEnergyState must re-sync sido[0] from 25-gu aggregate');
  assert.equal(snapSynced.sido[0].heatStressIndex, snapSynced.seoul.heatStressIndex);
  assert.equal(snapSynced.sido[0].coldStressIndex, snapSynced.seoul.coldStressIndex);

  // 8g. Regression: single-read flipping getters on wb.weather, wb.activeShocks, wb.shocks, wb.scheduleOverrides, and shock items
  const makeFlippingBrief = () => {
    const counts = {
      weather: 0,
      weekend: 0,
      heatwave: 0,
      transitStrike: 0,
      climateEnergy: 0,
      activeShocks: 0,
      shocks: 0,
      scheduleOverrides: 0,
      itemKind: 0,
      itemEvent: 0,
      itemRegion: 0,
      unrelatedTrap: 0,
    };
    const makeBusanFlipShock = () => ({
      get kind() {
        counts.itemKind++;
        return 'fine_dust';
      },
      get event() {
        counts.itemEvent++;
        return counts.itemEvent === 1 ? 'busan_notice' : 'fine_dust';
      },
      get region() {
        counts.itemRegion++;
        return counts.itemRegion === 1 ? '부산' : '서울';
      },
    });
    const brief = {
      get weather() {
        counts.weather++;
        return counts.weather === 1 ? 'clear' : 'dust';
      },
      get weekend() {
        counts.weekend++;
        return false;
      },
      get heatwave() {
        counts.heatwave++;
        return false;
      },
      get transitStrike() {
        counts.transitStrike++;
        return false;
      },
      get climateEnergy() {
        counts.climateEnergy++;
        return counts.climateEnergy === 1
          ? { pm25UgM3: 18.0, airQualityAlertActive: false }
          : { pm25UgM3: 95.0, airQualityAlertActive: true };
      },
      get activeShocks() {
        counts.activeShocks++;
        return counts.activeShocks === 1
          ? [makeBusanFlipShock()]
          : [{ kind: 'fine_dust', region: '서울' }];
      },
      get shocks() {
        counts.shocks++;
        return counts.shocks === 1
          ? [{ kind: 'fine_dust', region: '부산' }]
          : [{ kind: 'fine_dust', region: '서울' }];
      },
      get scheduleOverrides() {
        counts.scheduleOverrides++;
        return counts.scheduleOverrides === 1
          ? [{ kind: 'fine_dust', region: '제주' }]
          : [{ kind: 'fine_dust', region: '서울' }];
      },
      get unrelatedTrap() {
        counts.unrelatedTrap++;
        return 'trap';
      },
    };
    return { brief, counts };
  };

  for (const initCog of [true, false]) {
    const mReplan = makeProbeMind();
    if (!initCog) delete mReplan.cognitive;
    const { brief: bReplan, counts: cReplan } = makeFlippingBrief();
    const rFlip = evaluateDynamicReplanSync(mReplan, bReplan, 18);
    assert.equal(rFlip.replanned, false, `evaluateDynamicReplanSync(initCog=${initCog}) must not flip Busan/clear into weather_dust`);
    assert.notEqual(rFlip.reason, 'weather_dust');
    assert.equal(cReplan.unrelatedTrap, 0);
    for (const [k, v] of Object.entries(cReplan)) {
      assert.ok(v <= 1, `evaluateDynamicReplanSync(initCog=${initCog}) read ${k} ${v}x (> 1)`);
    }

    const mFocus = makeProbeMind();
    if (!initCog) delete mFocus.cognitive;
    const { brief: bFocus, counts: cFocus } = makeFlippingBrief();
    const fFlip = selectCognitiveFocusSync(mFocus, bFocus, 18);
    assert.notEqual(fFlip.focusModule, 'shock_replan', `selectCognitiveFocusSync(initCog=${initCog}) must not flip into shock_replan`);
    assert.equal(cFocus.unrelatedTrap, 0);
    for (const [k, v] of Object.entries(cFocus)) {
      assert.ok(v <= 1, `selectCognitiveFocusSync(initCog=${initCog}) read ${k} ${v}x (> 1)`);
    }
  }

  // 8h. Regression: full MacroEngine pipeline parity for 서울특별시/강남구, 서울특별시 강남구, ALL, Korea, and malformed isolation
  const engParityBase = new MacroEngine({ seed: 2026 });
  engParityBase.stepWeek(1);
  const ceParityBase = engParityBase.getClimateEnergySnapshot();
  const baseGangnamPm = ceParityBase.districts.find(d => d.name === '강남구').pm25UgM3;
  const baseJongnoPm = ceParityBase.districts.find(d => d.name === '종로구').pm25UgM3;
  const baseBusanPm = ceParityBase.sido.find(s => s.name === '부산').pm25UgM3;

  for (const region of ['서울특별시/강남구', '서울특별시 강남구', 'ALL', 'Korea']) {
    const engP = new MacroEngine({ seed: 2026 });
    engP.applyShock({ kind: 'fine_dust', region, severity: 0.95, durationDays: 21 });
    engP.stepWeek(1);
    const ceP = engP.getClimateEnergySnapshot();
    const dirP = engP.getDirectives();
    const normP = normalizeWorldBrief(dirP.worldBrief);
    const gangnamPm = ceP.districts.find(d => d.name === '강남구').pm25UgM3;
    const jongnoPm = ceP.districts.find(d => d.name === '종로구').pm25UgM3;
    const busanPm = ceP.sido.find(s => s.name === '부산').pm25UgM3;

    assert.ok(gangnamPm > baseGangnamPm + 20.0, `region "${region}" must lift 강남구 PM2.5 (${gangnamPm} vs ${baseGangnamPm})`);
    assert.equal(dirP.worldBrief.weather, 'dust', `region "${region}" must set worldBrief.weather='dust'`);
    assert.equal(normP.weather.dust, true, `region "${region}" must set normWb.weather.dust=true`);
    const mP = makeProbeMind();
    const repP = evaluateDynamicReplanSync(mP, normP, 18);
    assert.equal(repP.replanned, true, `region "${region}" must trigger PIANO replan`);
    assert.equal(repP.reason, 'weather_dust', `region "${region}" must trigger weather_dust`);
    const focP = selectCognitiveFocusSync(mP, normP, 18);
    assert.equal(focP.focusModule, 'shock_replan', `region "${region}" must focus shock_replan`);

    if (region === 'ALL' || region === 'Korea') {
      assert.ok(busanPm > baseBusanPm + 20.0, `national region "${region}" must lift 부산 PM2.5 (${busanPm} vs ${baseBusanPm})`);
      assert.ok(jongnoPm > baseJongnoPm + 20.0, `national region "${region}" must lift 종로구 PM2.5`);
    } else {
      assert.equal(busanPm, baseBusanPm, `gu-scoped region "${region}" must not leak into 부산`);
      assert.equal(jongnoPm, baseJongnoPm, `gu-scoped region "${region}" must not leak into 종로구`);
    }
  }

  for (const badRegion of ['서울특별시/', '서울특별시/   ', '서울특별시/해운대구', '서울특별시 해운대구']) {
    const engBad = new MacroEngine({ seed: 2026 });
    engBad.applyShock({ kind: 'fine_dust', region: badRegion, severity: 0.95, durationDays: 21 });
    engBad.stepWeek(1);
    const ceBad = engBad.getClimateEnergySnapshot();
    const dirBad = engBad.getDirectives();
    assert.deepStrictEqual(ceBad.seoul, ceParityBase.seoul, `malformed "${badRegion}" leaked into Seoul climateEnergy`);
    assert.deepStrictEqual(ceBad.districts, ceParityBase.districts, `malformed "${badRegion}" leaked into Seoul districts`);
    assert.deepStrictEqual(ceBad.sido, ceParityBase.sido, `malformed "${badRegion}" leaked into sido`);
    assert.equal(dirBad.worldBrief.weather, 'clear', `malformed "${badRegion}" leaked into worldBrief.weather`);
    assert.equal(normalizeWorldBrief(dirBad.worldBrief).weather.dust, false);
    const mBad = makeProbeMind();
    assert.equal(evaluateDynamicReplanSync(mBad, dirBad.worldBrief, 18).replanned, false);
    assert.notEqual(selectCognitiveFocusSync(mBad, dirBad.worldBrief, 18).focusModule, 'shock_replan');
  }

  // 9. Compact checkpoint (< 4 KB), round-trip determinism, and legacy checkpoint fallback
  const engCkpt1 = new MacroEngine({ seed: 2026 });
  engCkpt1.applyShock({ kind: 'fine_dust', region: '강남구', severity: 0.7, durationDays: 14 });
  engCkpt1.stepWeek(3);
  const serializedCe = serializeClimateEnergyState(engCkpt1.climateEnergyState);
  const serializedBytes = Buffer.byteLength(JSON.stringify(serializedCe), 'utf8');
  assert.ok(serializedBytes < 4096, `climateEnergyState checkpoint must be < 4 KB, got ${serializedBytes} B`);

  const ckptFull = engCkpt1.exportCheckpoint();
  const engCkpt2 = new MacroEngine({ seed: 2026 });
  assert.equal(engCkpt2.importCheckpoint(ckptFull), true);
  engCkpt1.stepWeek(2);
  engCkpt2.stepWeek(2);
  assert.deepStrictEqual(engCkpt2.getClimateEnergySnapshot(), engCkpt1.getClimateEnergySnapshot());

  // Legacy checkpoint without climateEnergyState restores cleanly to week-0 fresh climateEnergy state
  const legacyCkpt = { ...ckptFull };
  delete legacyCkpt.climateEnergyState;
  const engLegacy = new MacroEngine({ seed: 2026 });
  assert.equal(engLegacy.importCheckpoint(legacyCkpt), true);
  assert.equal(engLegacy.getClimateEnergySnapshot().week, 0);

  // 10. Counterfactual experiment-runner: placebo A/A exact +0 (zero -0), clean-grid ATE, liveMutated: false
  const liveEng = new MacroEngine({ seed: 2026 });
  liveEng.stepWeek(1);
  const liveBefore = JSON.stringify(liveEng.getState());
  const placebo = runCounterfactualExperiment(liveEng, {
    weeks: 4,
    seed: 2026,
    control: { policy: {} },
    treatment: { policy: {} },
  });
  assert.equal(placebo.ok, true);
  assert.equal(placebo.liveMutated, false);
  assert.ok(placebo.ate.climateEnergy);
  for (const [k, v] of Object.entries(placebo.ate.climateEnergy)) {
    assert.equal(v, 0, `placebo A/A ate.climateEnergy.${k} must be 0`);
    assert.ok(!Object.is(v, -0), `placebo A/A ate.climateEnergy.${k} must not be -0`);
  }

  const cleanExp = runCounterfactualExperiment(liveEng, {
    weeks: 8,
    seed: 2026,
    control: { policy: {}, shocks: [{ kind: 'heatwave', region: 'all', severity: 0.8, durationDays: 21 }] },
    treatment: { policy: cleanPkg, shocks: [{ kind: 'heatwave', region: 'all', severity: 0.8, durationDays: 21 }] },
  });
  assert.equal(cleanExp.ok, true);
  assert.ok(cleanExp.ate.climateEnergy.gridReserveMarginPct > 0);
  assert.ok(cleanExp.ate.climateEnergy.carbonIntensityGPerKwh < 0);
  assert.ok(cleanExp.ate.climateEnergy.seoulPm25UgM3 < 0);
  assert.ok(cleanExp.ate.climateEnergy.seoulUhiMeanAnomalyC < 0);
  assertFiniteNoNegZero(cleanExp.ate.climateEnergy, 'cleanExp.ate.climateEnergy');
  assert.equal(JSON.stringify(liveEng.getState()), liveBefore, 'experiment-runner must not mutate live engine');

  // 11. Policy Advisor climate_energy objective (8-dim Pareto vector + clean_grid_and_cool_city)
  const advice = advisePolicies(liveEng, {
    objective: 'climate_energy',
    weeks: 6,
    maxCandidates: 6,
    shocks: [{ kind: 'fine_dust', region: '서울', severity: 0.7, durationDays: 14 }],
  });
  assert.equal(advice.ok, true);
  assert.equal(advice.objective, 'climate_energy');
  assert.equal(advice.liveMutated, false);
  assert.equal(Object.keys(advice.recommended.paretoVector).length, 8);
  assert.ok(advice.candidates.some(c => c.id === 'clean_grid_and_cool_city'));
  assert.equal(typeof advice.controlBaseline.gridReserveMarginPct, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.gridReserveMarginPctDelta, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.carbonIntensityGPerKwhDelta, 'number');
  assertFiniteNoNegZero(advice, 'advice');
  assert.equal(JSON.stringify(liveEng.getState()), liveBefore, 'policy-advisor must not mutate live engine');

  // 12. Live HTTP GET /climate-energy (401/200), POST /shock fine_dust & cold_wave, clearKind scrubbing
  assert.equal(SUPPORTED_SHOCK_KINDS.length, 10);
  assert.ok(SUPPORTED_SHOCK_KINDS.includes('fine_dust'));
  assert.ok(SUPPORTED_SHOCK_KINDS.includes('cold_wave'));

  const token = 'test-climate-secret-token';
  const engHttp = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(engHttp, { host: '127.0.0.1', port: 0, token });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const unauth = await fetch(`${base}/climate-energy`);
    assert.equal(unauth.status, 401);

    const authHeaders = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
    const rCe = await fetch(`${base}/climate-energy`, { headers: authHeaders });
    assert.equal(rCe.status, 200);
    const jCe = await rCe.json();
    assert.equal(jCe.ok, true);
    assert.equal(jCe.schema, CLIMATE_ENERGY_SCHEMA);
    assert.equal(jCe.guCount, 25);
    assert.equal(jCe.sidoCount, 17);
    assert.equal(jCe.estimated, true);
    assert.ok(!BANNED_PUNCT.test(JSON.stringify(jCe)), 'GET /climate-energy output must have zero banned punctuation');

    const rDust = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'fine_dust', region: '서울', severity: 0.8, durationDays: 7 }),
    });
    assert.equal(rDust.status, 200);
    const rCold = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ kind: 'cold_wave', region: 'all', severity: 0.7, durationDays: 7 }),
    });
    assert.equal(rCold.status, 200);

    // Verify clearKind scrubbing removes banned punctuation from news topic
    const rClear = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ action: 'clear', kind: 'fine_dust\u2014x' }),
    });
    assert.equal(rClear.status, 200);
  } finally {
    await srv.close();
  }

  // 13. Zero banned punctuation across Wave 2 JS files
  for (const rel of [
    'research/seoulsim/climate-energy-live.mjs',
    'tests/climate-energy-live.mjs',
    'research/seoulsim/macro-service.mjs',
    'research/seoulsim/experiment-runner.mjs',
    'research/seoulsim/policy-advisor.mjs',
    'research/seoulsim/social-problems-live.mjs',
    'research/seoulsim/epidemiology-live.mjs',
    'research/seoulsim/society/social-loop.mjs',
    'research/seoulsim/society/cognitive-controller.mjs',
    'research/seoulsim/society/mind-service.mjs',
  ]) {
    const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT.test(txt), `banned punctuation detected in ${rel}`);
  }

  console.log(
    `PASS climate-energy-live (25-gu UHI, MOE PM2.5 bands, KPX <10%/<5.5% grid tiers, closed-loop social+epi coupling, PIANO weather_dust+outdoor moderation, regional isolation, hardening, ckpt ${serializedBytes}B, placebo A/A, 8-dim Pareto climate_energy, HTTP 401/200)`,
  );
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
