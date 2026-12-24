// Unit, counterfactual, hardening, and HTTP tests for research/seoulsim/epidemiology-live.mjs
// and its wiring in macro-service.mjs, experiment-runner.mjs, and policy-advisor.mjs.
// Pure Node 22 ESM, zero external dependencies.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  EPIDEMIOLOGY_SCHEMA,
  KDCA_ILI_BASELINE_REF,
  SEOUL_GU_CODES,
  KOREA_SIDO_NAMES,
  loadEpidemiologyData,
  initEpidemiologyState,
  stepEpidemiologyWeek,
  summarizeEpidemiology,
  serializeEpidemiologyState,
  restoreEpidemiologyState,
} from '../research/seoulsim/epidemiology-live.mjs';
import { MacroEngine, serveMacro, SUPPORTED_SHOCK_KINDS } from '../research/seoulsim/macro-service.mjs';
import { runCounterfactualExperiment } from '../research/seoulsim/experiment-runner.mjs';
import { advisePolicies } from '../research/seoulsim/policy-advisor.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function assertNoNegZero(val, where = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `expected finite number at ${where}, got ${val}`);
    assert.ok(!Object.is(val, -0), `unexpected -0 at ${where}`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertNoNegZero(val[i], `${where}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      assertNoNegZero(v, `${where}.${k}`);
    }
  }
}

function assertSimplex(comp, label) {
  assert.ok(comp && typeof comp === 'object', `${label}: compartments missing`);
  const keys = ['S', 'E', 'I', 'R', 'V'];
  let sum = 0;
  for (const k of keys) {
    assert.equal(typeof comp[k], 'number', `${label}.${k} must be number`);
    assert.ok(Number.isFinite(comp[k]) && comp[k] >= 0 && comp[k] <= 1, `${label}.${k}=${comp[k]} out of [0,1]`);
    sum += comp[k];
  }
  assert.ok(Math.abs(sum - 1) <= 1e-5, `${label}: simplex sum ${sum} != 1`);
}

async function runTests() {
  // 1. Week-0 baseline parity, simplex conservation, zero -0, zero banned punctuation
  const data = loadEpidemiologyData();
  assert.equal(data.gus.length, 25);
  assert.equal(data.sidos.length, 17);
  assert.equal(SEOUL_GU_CODES.length, 25);
  assert.equal(KOREA_SIDO_NAMES.length, 17);
  assert.ok(SUPPORTED_SHOCK_KINDS.includes('influenza_surge'), 'SUPPORTED_SHOCK_KINDS must include influenza_surge');

  const st0 = initEpidemiologyState(data);
  const s0 = summarizeEpidemiology(st0);
  assert.equal(s0.ok, true);
  assert.equal(s0.schema, EPIDEMIOLOGY_SCHEMA);
  assert.equal(s0.week, 0);
  assert.equal(s0.guCount, 25);
  assert.equal(s0.sidoCount, 17);
  assert.equal(s0.estimated, true);
  assert.equal(s0.seoul.estimated, true);
  assert.equal(s0.nation.estimated, true);
  assert.equal(s0.seoul.epidemicThresholdPer1000, 8.6);
  assert.equal(s0.seoul.epidemicThresholdMeasured, true);
  assert.equal(s0.nation.epidemicThresholdPer1000, 8.6);
  assert.equal(s0.nation.epidemicThresholdMeasured, true);
  assert.ok(Math.abs(s0.seoul.activeContactsPerDay - 4.81) <= 0.05, `baseline contacts ${s0.seoul.activeContactsPerDay} should anchor near 4.81`);
  assertSimplex(s0.seoul.compartments, 'seoul.w0');
  assertSimplex(s0.nation.compartments, 'nation.w0');
  for (const d of s0.districts) {
    assertSimplex(d.compartments, `gu:${d.name}`);
    assert.equal(d.estimated, true);
  }
  for (const sd of s0.sido) {
    assertSimplex(sd.compartments, `sido:${sd.name}`);
    assert.equal(sd.estimated, true);
  }
  assert.equal(s0.topBurdenGu.length, 5);
  assert.equal(s0.topBurdenSido.length, 5);
  assertNoNegZero(s0, 'w0');
  assert.ok(!BANNED_PUNCT.test(JSON.stringify(s0)), 'JSON output must not contain banned punctuation');

  // 2. Strict measured: true vs measured: false provenance + missing-JSON fallback
  const mb = s0.measuredBaseline;
  assert.equal(mb.contactSurvey2025.dailyContactsMean, 4.81);
  assert.equal(mb.contactSurvey2025.measured, true);
  assert.equal(mb.contactSurvey2025.layerTargetsMeasured, false);
  assert.equal(mb.kdcaIli2024_2025.epidemicThresholdPer1000, KDCA_ILI_BASELINE_REF.epidemicThresholdPer1000);
  assert.equal(mb.kdcaIli2024_2025.peakIliPer1000, 99.8);
  assert.equal(mb.kdcaIli2024_2025.hospitalizedCases, 8640);
  assert.equal(mb.kdcaIli2024_2025.sentinelHospitals, 220);
  assert.equal(mb.kdcaIli2024_2025.measured, true);
  assert.equal(mb.kdcaIli2024_2025.sentinelNotCensus, true);
  assert.equal(mb.kdcaNipVaccination2024_2025.senior65PlusCoveragePct, 81.6);
  assert.equal(mb.kdcaNipVaccination2024_2025.children6mTo13yCoveragePct, 70.0);
  assert.equal(mb.kdcaNipVaccination2024_2025.measured, true);
  assert.equal(mb.kdcaNipVaccination2024_2025.allAgeCoverageMeasured, false);
  assert.equal(mb.kdcaTemperatureIllnessEr.heat2024Cases, 3704);
  assert.equal(mb.kdcaTemperatureIllnessEr.heat2024EstDeaths, 34);
  assert.equal(mb.kdcaTemperatureIllnessEr.cold2024_2025Cases, 334);
  assert.equal(mb.kdcaTemperatureIllnessEr.cold2024_2025EstDeaths, 8);
  assert.equal(mb.kdcaTemperatureIllnessEr.kmaHeatwaveThresholdC, 33);
  assert.equal(mb.kdcaTemperatureIllnessEr.kmaColdWaveThresholdC, -12);
  assert.equal(mb.kdcaTemperatureIllnessEr.measured, true);
  assert.equal(mb.kdcaTemperatureIllnessEr.sentinelNotCensus, true);
  assert.equal(mb.oecdHospitalBeds2024.bedsPer1000, 12.8);
  assert.equal(mb.oecdHospitalBeds2024.measured, true);
  assert.equal(mb.overtureErPoi.mappedSitesSeoul, 38);
  assert.equal(mb.overtureErPoi.measured, false);
  assert.equal(mb.overtureErPoi.incompleteOpenMapData, true);
  assert.equal(mb.modelParameters.measured, false);

  const missingData = loadEpidemiologyData('/nonexistent-epidemiology-fallback-path');
  assert.equal(missingData.gus.length, 25);
  assert.equal(missingData.sidos.length, 17);
  const stMissing = initEpidemiologyState(missingData);
  stepEpidemiologyWeek(stMissing, {});
  const sMissing = summarizeEpidemiology(stMissing);
  assert.equal(sMissing.week, 1);
  assertSimplex(sMissing.seoul.compartments, 'missingFallback.seoul');

  // 3. Commuter hub vs outer residential district wave lead/lag (Q1)
  const stWave = initEpidemiologyState(data);
  for (let w = 1; w <= 16; w++) {
    stepEpidemiologyWeek(stWave, {
      activeShocks: w <= 4 ? [{ kind: 'influenza_surge', region: '서울', severity: 0.7 }] : [],
    });
  }
  const sWave = summarizeEpidemiology(stWave);
  const jungGu = sWave.districts.find(d => d.name === '중구');
  const eunpyeongGu = sWave.districts.find(d => d.name === '은평구');
  const dobongGu = sWave.districts.find(d => d.name === '도봉구');
  assert.ok(sWave.seoul.hubLeadLagWeeks > 0, `expected positive hubLeadLagWeeks, got ${sWave.seoul.hubLeadLagWeeks}`);
  assert.ok(jungGu.peakWeek < eunpyeongGu.peakWeek, `중구 peakWeek ${jungGu.peakWeek} should lead 은평구 ${eunpyeongGu.peakWeek}`);
  assert.ok(jungGu.peakWeek < dobongGu.peakWeek, `중구 peakWeek ${jungGu.peakWeek} should lead 도봉구 ${dobongGu.peakWeek}`);
  assert.ok(jungGu.waveLeadLagWeeks < eunpyeongGu.waveLeadLagWeeks, 'hub waveLeadLagWeeks should be less than outer residential');

  // 4. Causal responses to policy levers (seoul.wfh, nation.share.health, seoul.share.health)
  const runWeeks = (weeks, ctx) => {
    const st = initEpidemiologyState(data);
    for (let w = 0; w < weeks; w++) stepEpidemiologyWeek(st, ctx);
    return summarizeEpidemiology(st);
  };
  const base6 = runWeeks(6, {});
  const wfh6 = runWeeks(6, { seoulPolicy: { wfh: 0.35 } });
  assert.ok(wfh6.seoul.contactsByLayer.work < base6.seoul.contactsByLayer.work, 'WFH must reduce work contacts');
  assert.ok(wfh6.seoul.contactsByLayer.transit < base6.seoul.contactsByLayer.transit, 'WFH must reduce transit contacts');
  assert.ok(wfh6.seoul.rEff < base6.seoul.rEff, 'WFH must reduce R_eff');
  assert.ok(wfh6.seoul.iliPer1000 < base6.seoul.iliPer1000, 'WFH must reduce ILI');
  assert.ok(wfh6.seoul.absenteeismSharePct < base6.seoul.absenteeismSharePct, 'WFH must reduce absenteeism');

  const health6 = runWeeks(6, { nationPolicy: { share: { health: 0.14 } }, seoulPolicy: { share: { health: 0.32 } } });
  assert.ok(health6.seoul.vaccinatedSharePct > base6.seoul.vaccinatedSharePct, 'health share must raise vaccination coverage');
  assert.ok(health6.seoul.rEff < base6.seoul.rEff, 'health share must lower R_eff');
  assert.ok(health6.seoul.iliPer1000 < base6.seoul.iliPer1000, 'health share must lower ILI');
  assert.ok(health6.seoul.erSurgeUtilizationPct < base6.seoul.erSurgeUtilizationPct, 'health share must reduce ER surge');

  // 5. Causal responses to shocks (influenza_surge, heatwave, weather)
  const base2 = runWeeks(2, {});
  const flu2 = runWeeks(2, { activeShocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.75 }] });
  assert.ok(flu2.seoul.rEff > base2.seoul.rEff, 'influenza_surge must raise R_eff');
  assert.ok(flu2.seoul.iliPer1000 > base2.seoul.iliPer1000, 'influenza_surge must raise ILI');
  assert.ok(flu2.seoul.erSurgeUtilizationPct > base2.seoul.erSurgeUtilizationPct, 'influenza_surge must raise ER surge');
  assert.equal(flu2.seoul.influenzaAlertActive, true);

  const heat4 = runWeeks(4, { activeShocks: [{ kind: 'heatwave', region: '서울', severity: 0.85 }] });
  const base4 = runWeeks(4, {});
  assert.ok(heat4.seoul.heatIllnessIndex > base4.seoul.heatIllnessIndex + 20, 'heatwave must raise heatIllnessIndex');
  assert.ok(heat4.seoul.erSurgeUtilizationPct > base4.seoul.erSurgeUtilizationPct, 'heatwave must raise ER surge');
  assert.equal(heat4.seoul.heatIllnessAlertActive, true);

  const weather4 = runWeeks(4, { activeShocks: [{ kind: 'weather', region: '서울', severity: 0.85 }] });
  assert.ok(weather4.seoul.coldIllnessIndex > base4.seoul.coldIllnessIndex + 5, 'weather shock must raise coldIllnessIndex');
  assert.ok(weather4.seoul.temperatureIllnessIndex > base4.seoul.temperatureIllnessIndex, 'weather shock must raise temperatureIllnessIndex');
  assert.equal(weather4.seoul.coldIllnessAlertActive, true);

  // 6. PIANO micro.cognition coupling (including fallback to micro.sentiment.cognition + forbidden-key defense)
  const pianoCog = {
    sampleCount: 120,
    roleShares: { neighbor_helper: 0.30, senior_care_ally: 0.30, __proto__: 999, constructor: 999 },
    civicNorms: { mutualAid: 0.85, seniorCare: 0.85 },
    norms: { heat_safety: 0.85, transit_etiquette: 0.85 },
  };
  const piano6 = runWeeks(6, { micro: { cognition: pianoCog } });
  const pianoFallback6 = runWeeks(6, { micro: { sentiment: { cognition: pianoCog } } });
  assert.ok(piano6.civicPrecautionIndex > 0.25, `expected positive civicPrecautionIndex, got ${piano6.civicPrecautionIndex}`);
  assert.equal(piano6.civicPrecautionIndex, pianoFallback6.civicPrecautionIndex);
  assert.ok(piano6.seoul.rEff < base6.seoul.rEff, 'PIANO precaution must lower R_eff');
  assert.ok(piano6.seoul.iliPer1000 < base6.seoul.iliPer1000, 'PIANO precaution must lower ILI');
  assert.ok(piano6.seoul.heatIllnessIndex < base6.seoul.heatIllnessIndex, 'PIANO heat_safety must lower heat illness');
  assert.ok(piano6.seoul.coldIllnessIndex < base6.seoul.coldIllnessIndex, 'PIANO care norms must lower cold illness');
  assert.equal(({}).polluted, undefined);

  // 7. Strict non-Seoul & malformed shock isolation (부산, 대구, 제주, 부산/중구, 해운대구, 서울/, 서울/   )
  const isolatedRegions = ['부산', '대구', '제주', '부산/중구', '해운대구', '서울/', '서울/   '];
  for (const kind of ['influenza_surge', 'heatwave', 'weather']) {
    for (const region of isolatedRegions) {
      const isoRun = runWeeks(3, { activeShocks: [{ kind, region, severity: 0.9 }] });
      const base3 = runWeeks(3, {});
      assert.deepStrictEqual(isoRun.seoul, base3.seoul, `${kind} in "${region}" leaked into seoul summary`);
      assert.deepStrictEqual(isoRun.districts, base3.districts, `${kind} in "${region}" leaked into Seoul 25-gu`);
      if (region === '부산' || region === '부산/중구' || region === '해운대구') {
        const busanIso = isoRun.sido.find(s => s.name === '부산');
        const busanBase = base3.sido.find(s => s.name === '부산');
        if (kind === 'influenza_surge') {
          assert.ok(busanIso.iliPer1000 > busanBase.iliPer1000, `${kind} in ${region} must affect Busan`);
        } else if (kind === 'heatwave') {
          assert.ok(busanIso.heatIllnessIndex > busanBase.heatIllnessIndex, `${kind} in ${region} must affect Busan`);
        } else {
          assert.ok(busanIso.coldIllnessIndex > busanBase.coldIllnessIndex, `${kind} in ${region} must affect Busan`);
        }
      }
      if (region === '서울/' || region === '서울/   ') {
        assert.deepStrictEqual(isoRun.sido, base3.sido, `malformed region "${region}" must not match any sido`);
      }
    }
  }

  // 8. Compact checkpoint serialization (< 6 KB), exact round-trip parity, legacy & corrupt fallback
  const stCkpt = initEpidemiologyState(data);
  for (let w = 0; w < 5; w++) {
    stepEpidemiologyWeek(stCkpt, {
      seoulPolicy: { wfh: 0.15 },
      activeShocks: w === 1 ? [{ kind: 'influenza_surge', region: '강남구', severity: 0.6 }] : [],
    });
  }
  const serialized = serializeEpidemiologyState(stCkpt);
  const serBytes = Buffer.byteLength(JSON.stringify(serialized), 'utf8');
  assert.ok(serBytes < 6144, `serialized epidemiologyState must be < 6 KB, got ${serBytes} B`);
  assertNoNegZero(serialized, 'serialized');

  const restored = restoreEpidemiologyState(serialized, data);
  assert.deepStrictEqual(summarizeEpidemiology(restored), summarizeEpidemiology(stCkpt), 'restored summary must match saved summary');
  // Post-restore step parity
  stepEpidemiologyWeek(stCkpt, { seoulPolicy: { wfh: 0.2 } });
  stepEpidemiologyWeek(restored, { seoulPolicy: { wfh: 0.2 } });
  assert.deepStrictEqual(summarizeEpidemiology(restored), summarizeEpidemiology(stCkpt), 'post-restore tick must match identically');

  // Corrupt restore inputs must fall back cleanly to week-0 fresh state
  const corruptCases = [
    null,
    {},
    { ...serialized, schema: 'wrong-schema' },
    { ...serialized, week: -1 },
    { ...serialized, week: '5' },
    { ...serialized, seasonPhaseWeek: 99 },
    { ...serialized, civicPrecautionIndex: NaN },
    { ...serialized, contactsByLayer: [1, 2, 3] },
    { ...serialized, gu: serialized.gu.slice(0, 24) },
    { ...serialized, gu: serialized.gu.map((row, idx) => (idx === 0 ? [-0.1, 0.2, 0.3, 0.3, 0.3, ...row.slice(5)] : row)) },
    { ...serialized, gu: serialized.gu.map((row, idx) => (idx === 0 ? [0, 0, 0, 0, 0, ...row.slice(5)] : row)) },
    { ...serialized, gu: serialized.gu.map((row, idx) => (idx === 0 ? ['0.5', ...row.slice(1)] : row)) },
    { ...serialized, sido: serialized.sido.map((row, idx) => (idx === 1 ? [NaN, ...row.slice(1)] : row)) },
  ];
  for (let i = 0; i < corruptCases.length; i++) {
    const fb = restoreEpidemiologyState(corruptCases[i], data);
    assert.equal(fb.week, 0, `corrupt case ${i} should fall back to week 0`);
    assertSimplex(summarizeEpidemiology(fb).seoul.compartments, `corruptFallback[${i}]`);
  }

  // Legacy MacroEngine checkpoint without epidemiologyState must import cleanly
  const engA = new MacroEngine({ seed: 2026 });
  engA.stepWeek(2);
  const legacyCkpt = engA.exportCheckpoint();
  delete legacyCkpt.epidemiologyState;
  const engB = new MacroEngine({ seed: 2026 });
  assert.equal(engB.importCheckpoint(legacyCkpt), true);
  assert.equal(engB.getEpidemiologySnapshot().week, 0);

  // 9. Single-read getter TOCTOU capture & sparse-array rejection
  let weekReads = 0;
  let guCellReads = 0;
  let sidoCellReads = 0;
  const toctouObj = { ...serialized };
  Object.defineProperty(toctouObj, 'week', {
    enumerable: true,
    get() {
      weekReads += 1;
      return weekReads === 1 ? 5 : -999;
    },
  });
  const guClone = serialized.gu.map(r => r.slice());
  const origCell = guClone[0][5];
  Object.defineProperty(guClone[0], '5', {
    enumerable: true,
    get() {
      guCellReads += 1;
      return guCellReads === 1 ? origCell : NaN;
    },
  });
  toctouObj.gu = guClone;
  const sidoClone = serialized.sido.map(r => r.slice());
  const origSidoCell = sidoClone[0][5];
  Object.defineProperty(sidoClone[0], '5', {
    enumerable: true,
    get() {
      sidoCellReads += 1;
      return sidoCellReads === 1 ? origSidoCell : Infinity;
    },
  });
  toctouObj.sido = sidoClone;
  const toctouRestored = restoreEpidemiologyState(toctouObj, data);
  assert.equal(weekReads, 1, 'restoreEpidemiologyState must read raw.week exactly once');
  assert.equal(guCellReads, 1, 'restoreEpidemiologyState must read each gu cell exactly once');
  assert.equal(sidoCellReads, 1, 'restoreEpidemiologyState must read each sido cell exactly once');
  assert.equal(toctouRestored.week, 5);

  const sparseGu = serialized.gu.map(r => r.slice());
  delete sparseGu[3];
  assert.equal(restoreEpidemiologyState({ ...serialized, gu: sparseGu }, data).week, 0, 'sparse gu array must fall back');
  const sparseRow = serialized.gu.map(r => r.slice());
  delete sparseRow[2][4];
  assert.equal(restoreEpidemiologyState({ ...serialized, gu: sparseRow }, data).week, 0, 'sparse gu row must fall back');

  // 10. Hostile {toString:1}, Object.create(null), and >32-char whitespace-padded forbidden keys
  const nullProto = Object.create(null);
  nullProto.neighbor_helper = 0.25;
  nullProto['constructor' + ' '.repeat(25) + 'x'] = 0.99;
  nullProto['__proto__' + ' '.repeat(25) + 'z'] = 0.99;
  const hostileToStr = { toString: 1 };
  const stHostile = initEpidemiologyState(data);
  stepEpidemiologyWeek(stHostile, {
    seoulPolicy: { wfh: hostileToStr, equity: Object.create(null), share: { health: hostileToStr } },
    nationPolicy: { share: { health: Object.create(null) } },
    activeShocks: [{ kind: 'influenza_surge', region: hostileToStr, severity: hostileToStr }],
    micro: {
      cognition: {
        sampleCount: 10,
        roleShares: nullProto,
        civicNorms: { ['prototype' + ' '.repeat(26) + 'y']: 0.9, mutualAid: hostileToStr },
        norms: { ['valueOf' + ' '.repeat(27) + 'w']: 0.8, heat_safety: Object.create(null) },
      },
    },
  });
  const sHostile = summarizeEpidemiology(stHostile);
  assertSimplex(sHostile.seoul.compartments, 'hostile.seoul');
  assertNoNegZero(sHostile, 'hostile');

  // 11. Extreme numeric 1e308 / -1e308 opposing policy shares & shock severities
  const stExt = initEpidemiologyState(data);
  stepEpidemiologyWeek(stExt, {
    seoulPolicy: { wfh: 1e308, equity: -1e308, share: { health: 1e308, safety: -1e308 } },
    nationPolicy: { share: { health: -1e308, welfare: 1e308, safety: 1e308 } },
    activeShocks: [
      { kind: 'influenza_surge', region: '서울', severity: 1e308 },
      { kind: 'heatwave', region: '서울', severity: -1e308 },
    ],
  });
  const sExt = summarizeEpidemiology(stExt);
  assertSimplex(sExt.seoul.compartments, 'extreme.seoul');
  assertSimplex(sExt.nation.compartments, 'extreme.nation');
  assertNoNegZero(sExt, 'extreme');

  // 12. Counterfactual experiment-runner: placebo A/A exact 0 (zero -0) + directional treatment ATE
  const liveEng = new MacroEngine({ seed: 2026 });
  liveEng.stepWeek(1);
  const liveSnapBefore = JSON.stringify(liveEng.getState());
  const placebo = runCounterfactualExperiment(liveEng, {
    weeks: 4,
    seed: 2026,
    control: { policy: {}, shocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.6, durationDays: 21 }] },
    treatment: { policy: {}, shocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.6, durationDays: 21 }] },
  });
  assert.equal(placebo.ok, true);
  assert.equal(placebo.liveMutated, false);
  assert.ok(placebo.ate.epidemiology, 'ate.epidemiology must be present');
  for (const [k, v] of Object.entries(placebo.ate.epidemiology)) {
    assert.equal(v, 0, `placebo ate.epidemiology.${k} must be exact 0, got ${v}`);
    assert.ok(!Object.is(v, -0), `placebo ate.epidemiology.${k} must not be -0`);
  }
  assertNoNegZero(placebo.ate.epidemiology, 'placebo.ate.epidemiology');

  const treatExp = runCounterfactualExperiment(liveEng, {
    weeks: 6,
    seed: 2026,
    control: { policy: {}, shocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.7, durationDays: 28 }] },
    treatment: {
      policy: {
        seoul: { wfh: 0.30, share: { health: 0.30 } },
        nation: { share: { health: 0.12 } },
      },
      shocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.7, durationDays: 28 }],
    },
  });
  assert.equal(treatExp.ok, true);
  assert.equal(treatExp.liveMutated, false);
  assert.ok(treatExp.ate.epidemiology.seoulIliPer1000 < 0, 'WFH+health treatment must reduce Seoul ILI ATE');
  assert.ok(treatExp.ate.epidemiology.seoulErSurgeUtilizationPct < 0, 'WFH+health treatment must reduce ER surge ATE');
  assert.ok(treatExp.ate.epidemiology.seoulVaccinatedSharePct > 0, 'health treatment must raise vaccinated share ATE');
  assert.equal(JSON.stringify(liveEng.getState()), liveSnapBefore, 'live engine must remain completely unmutated');

  // 13. Policy Advisor: influenza_surge shock + liveMutated: false + locked 7-key Pareto contract
  const advice = advisePolicies(liveEng, {
    objective: 'social_resilience',
    weeks: 4,
    maxCandidates: 5,
    shocks: [{ kind: 'influenza_surge', region: '서울', severity: 0.65, durationDays: 21 }],
  });
  assert.equal(advice.ok, true);
  assert.equal(advice.liveMutated, false);
  assert.equal(Object.keys(advice.recommended.paretoVector).length, 7);
  assert.equal(typeof advice.controlBaseline.seoulIliPer1000, 'number');
  assert.equal(typeof advice.controlBaseline.seoulReff, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.seoulIliPer1000Delta, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.seoulErSurgeUtilizationPctDelta, 'number');
  assert.equal(JSON.stringify(liveEng.getState()), liveSnapBefore, 'policy advisor must not mutate live engine');

  // 14. Live HTTP GET /epidemiology (401/200) and POST /shock influenza_surge
  const token = 'test-epi-secret-token';
  const engHttp = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(engHttp, { host: '127.0.0.1', port: 0, token });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const unauth = await fetch(`${base}/epidemiology`);
    assert.equal(unauth.status, 401, 'GET /epidemiology without token must return 401');

    const authRes = await fetch(`${base}/epidemiology`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(authRes.status, 200);
    const epiJson = await authRes.json();
    assert.equal(epiJson.ok, true);
    assert.equal(epiJson.schema, EPIDEMIOLOGY_SCHEMA);
    assert.equal(epiJson.guCount, 25);
    assert.equal(epiJson.sidoCount, 17);
    assertNoNegZero(epiJson, 'http.epidemiology');

    const shockRes = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'influenza_surge', region: '서울', severity: 0.7, durationDays: 14 }),
    });
    assert.equal(shockRes.status, 200);
    const shockJson = await shockRes.json();
    assert.equal(shockJson.ok, true);
    assert.ok(
      shockJson.directives.scheduleOverrides.some(o => o.kind === 'influenza_surge' && o.event === 'influenza_surge'),
      'influenza_surge must populate directives.scheduleOverrides',
    );
  } finally {
    await srv.close();
  }

  // 15. Iteration 2 regression tests: safe-integer bounds, sparse/single-read shocks, applyShock parity & scrubbing, experiment finite guard
  {
    // 15a. restoreEpidemiologyState & MacroEngine.importCheckpoint safe-integer & upper-bound week/gameDay guards
    const stBase = initEpidemiologyState(data);
    stepEpidemiologyWeek(stBase);
    const serBase = serializeEpidemiologyState(stBase);
    for (const badWeek of [Number.MAX_VALUE, 1e308, Number.MAX_SAFE_INTEGER + 1, 1_000_001]) {
      const rBad = restoreEpidemiologyState({ ...serBase, week: badWeek }, data);
      assert.equal(rBad.week, 0, `restoreEpidemiologyState must reject week=${badWeek}`);
    }
    const badPeakGu = serBase.gu.map((row, idx) => (idx === 0 ? [...row.slice(0, 10), Number.MAX_VALUE, row[11], row[12]] : row));
    assert.equal(restoreEpidemiologyState({ ...serBase, gu: badPeakGu }, data).week, 0, 'huge peakWeek must fall back to week 0');

    const ckEng = new MacroEngine({ seed: 2026 });
    ckEng.stepWeek(1);
    const ckBase = ckEng.exportCheckpoint();
    assert.equal(ckEng.importCheckpoint({ ...ckBase, week: Number.MAX_VALUE, gameDay: Number.MAX_VALUE }), false);
    assert.equal(ckEng.importCheckpoint({ ...ckBase, week: 1_000_001, gameDay: 7 }), false);
    assert.equal(ckEng.importCheckpoint({ ...ckBase, week: 1, gameDay: 7_000_001 }), false);

    // 15b. Single-read shock getter count === 1 & no split-brain across stepEpidemiologyWeek
    const stGetter = initEpidemiologyState(data);
    const stBusanClean = initEpidemiologyState(data);
    const reads = { kind: 0, region: 0, severity: 0 };
    const statefulShock = {};
    Object.defineProperty(statefulShock, 'kind', {
      enumerable: true,
      get() {
        reads.kind += 1;
        return reads.kind === 1 ? 'influenza_surge' : 'heatwave';
      },
    });
    Object.defineProperty(statefulShock, 'region', {
      enumerable: true,
      get() {
        reads.region += 1;
        return reads.region === 1 ? '부산' : '서울';
      },
    });
    Object.defineProperty(statefulShock, 'severity', {
      enumerable: true,
      get() {
        reads.severity += 1;
        return reads.severity === 1 ? 0.5 : 1.0;
      },
    });
    stepEpidemiologyWeek(stGetter, { activeShocks: [statefulShock] });
    stepEpidemiologyWeek(stBusanClean, { activeShocks: [{ kind: 'influenza_surge', region: '부산', severity: 0.5 }] });
    assert.deepEqual(reads, { kind: 1, region: 1, severity: 1 }, 'each shock field must be read at most once');
    assert.deepEqual(summarizeEpidemiology(stGetter), summarizeEpidemiology(stBusanClean), 'single-read snapshot must match first-read Busan shock');

    // 15c. Sparse activeShocks / shocks arrays with live Array.prototype[0] trap -> 0 trap hits
    let trapHits = 0;
    Object.defineProperty(Array.prototype, 0, {
      configurable: true,
      get() {
        trapHits += 1;
        return { kind: 'influenza_surge', region: '서울', severity: 1.0, durationDays: 28 };
      },
      set(v) {
        Object.defineProperty(this, 0, { value: v, writable: true, enumerable: true, configurable: true });
      },
    });
    try {
      const stSparse = initEpidemiologyState(data);
      const stEmpty = initEpidemiologyState(data);
      stepEpidemiologyWeek(stSparse, { activeShocks: new Array(3) });
      stepEpidemiologyWeek(stEmpty, { activeShocks: [] });
      assert.equal(trapHits, 0, 'stepEpidemiologyWeek must not trigger Array.prototype[0] on sparse activeShocks');
      assert.deepEqual(summarizeEpidemiology(stSparse), summarizeEpidemiology(stEmpty));

      const ckSparseEng = new MacroEngine({ seed: 2026 });
      const ckSnap = ckSparseEng.exportCheckpoint();
      assert.equal(ckSparseEng.importCheckpoint({ ...ckSnap, shocks: new Array(2) }), true);
      assert.equal(trapHits, 0, 'importCheckpoint must skip sparse rawShocks holes');
      assert.equal(ckSparseEng.shocks.length, 0);

      const holey = new Array(2);
      holey[1] = { kind: 'heatwave', region: '부산', severity: 0.5, durationDays: 14 };
      const expSparse = runCounterfactualExperiment(liveEng, { weeks: 2, treatment: { shocks: holey } });
      assert.equal(expSparse.ok, false);
      assert.equal(expSparse.error, 'bad_request');
      assert.equal(trapHits, 0, 'runCounterfactualExperiment must reject sparse shocks without touching prototype');

      const advSparse = advisePolicies(liveEng, { weeks: 2, maxCandidates: 2, shocks: holey });
      assert.equal(advSparse.ok, false);
      assert.equal(advSparse.error, 'bad_request');
      assert.equal(trapHits, 0, 'advisePolicies must reject sparse shocks without touching prototype');
    } finally {
      delete Array.prototype[0];
    }

    // 15d. Strict JS/Python applyShock parity & banned-punctuation scrubbing
    const shockEng = new MacroEngine({ seed: 2026 });
    assert.equal(shockEng.applyShock({ kind: ' '.repeat(25) + 'influenza_surge', severity: 0.6 }).ok, true);
    assert.equal(shockEng.applyShock({ action: ' '.repeat(30) + 'clear_all' }).ok, true);
    assert.equal(shockEng.applyShock({ action: ' clear_all ' }).ok, true);

    let deepNest = { x: 1 };
    for (let d = 0; d < 10; d++) deepNest = { child: deepNest };
    for (const badSpec of [
      {},
      null,
      [],
      { action: null, kind: 'influenza_surge' },
      { action: '', kind: 'influenza_surge' },
      { action: '   ', kind: 'influenza_surge' },
      { action: true, kind: 'influenza_surge' },
      { action: 'delete', kind: 'influenza_surge' },
      { kind: 'influenza_surge', severity: true },
      { kind: 'influenza_surge', durationDays: false },
      { kind: 'influenza_surge', severity: '0.8' },
      { kind: 'influenza_surge', severity: Number.NaN },
      { kind: 'influenza_surge', extra: Number.POSITIVE_INFINITY },
      { action: 'clear', kind: '   ' },
      { action: 'clear', kind: 123 },
      { action: 'clear', id: 123 },
      { action: 'clear', region: ['seoul'] },
      { action: 'clear_all', kind: '' },
      JSON.parse('{"kind":"influenza_surge","__proto__":{"polluted":1}}'),
      { kind: 'influenza_surge', constructor: { x: 1 } },
      { kind: 'influenza_surge', extra: deepNest },
    ]) {
      const rBad = shockEng.applyShock(badSpec);
      assert.equal(rBad.ok, false, `applyShock must reject ${JSON.stringify(badSpec)}`);
      assert.ok(!BANNED_PUNCT.test(String(rBad.error || '')), 'applyShock error must never contain banned punctuation');
    }

    const rBadPunct = shockEng.applyShock({ kind: 'bad\u2014kind\u00b7x' });
    assert.equal(rBadPunct.ok, false);
    assert.ok(!BANNED_PUNCT.test(rBadPunct.error), 'applyShock error must scrub U+2014/U+2013/U+00B7');

    const rScrub = shockEng.applyShock({
      kind: 'influenza_surge',
      id: 'id\u00b71',
      label: '독감\u2014경보',
      region: '서울\u2013강남',
    });
    assert.equal(rScrub.ok, true);
    assert.ok(!BANNED_PUNCT.test(JSON.stringify(rScrub)), 'applyShock 200 payload must never store or return U+2014/U+2013/U+00B7');

    // 15e. experiment-runner finite-number tree guard parity
    const expInf = runCounterfactualExperiment(liveEng, { weeks: 4, extra: Number.POSITIVE_INFINITY });
    assert.equal(expInf.ok, false);
    assert.equal(expInf.error, 'bad_request');
    const expNestedNan = runCounterfactualExperiment(liveEng, {
      weeks: 4,
      treatment: { policy: { seoul: { wfh: 0.2 }, bogus: { x: Number.NaN } } },
    });
    assert.equal(expNestedNan.ok, false);
    assert.equal(expNestedNan.error, 'bad_request');
  }

  // 16. Zero banned punctuation in source files
  for (const rel of ['research/seoulsim/epidemiology-live.mjs', 'tests/epidemiology-live.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT.test(src), `${rel} contains banned punctuation (U+2013/U+2014/U+00B7)`);
  }

  console.log('PASS epidemiology-live (5-layer SEIR-V, 25-gu + 17-sido, KDCA 8.6 & Son 2025 4.81 provenance, hub lead/lag, shocks/policies/PIANO, regional isolation, TOCTOU/sparse/hostile hardening, placebo A/A, policy-advisor, HTTP 401/200)');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
