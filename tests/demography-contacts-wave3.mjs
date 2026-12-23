#!/usr/bin/env node
// Unit and integration tests for Round 10 Wave 3:
//   - Son et al. (2025) 5-layer Korean contact tracking and bounded calibration
//   - Live 17-sido / 228-sigungu demography and KEIS extinction-risk loop
//   - GET /demography HTTP route, checkpoint parity, and experiment-runner demography ATE + placebo
//   - Multi-week calibration benchmark (scripts/bench-background-sim.mjs)
//   - Strict zero-banned-punctuation hygiene

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  CONTACT_LAYERS,
  SON_2025_CONTACT_TARGETS,
  classifyContactLayer,
  estimateDailyContacts,
  runSocialRound,
  ingestWorldBrief,
  aggregateSentiment,
} from '../research/seoulsim/society/social-loop.mjs';
import {
  defaultCalibrationState,
  applyCalibrationNudge,
  buildCitizenGrounding,
} from '../research/seoulsim/society/simile-grounding.mjs';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import {
  EXTINCTION_THRESHOLDS,
  classifyExtinctionRisk,
  loadDemographyData,
  initDemographyState,
  stepDemographyWeek,
  summarizeDemography,
  serializeDemographyState,
  restoreDemographyState,
} from '../research/seoulsim/demography-live.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';
import { runBenchmark } from '../scripts/bench-background-sim.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function assertAllFinite(val, p = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `non-finite number at ${p}: ${val}`);
    assert.ok(!Object.is(val, -0), `negative zero at ${p}`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertAllFinite(val[i], `${p}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) assertAllFinite(v, `${p}.${k}`);
  }
}

async function test(name, fn) {
  await fn();
  console.log(`  ok - ${name}`);
}

console.log('Running Wave 3 demography, 5-layer contacts, and benchmark tests...');

await test('5-layer contact classification, daily estimator, and WFH/transit_strike responsiveness', () => {
  assert.deepEqual([...CONTACT_LAYERS], ['household', 'work', 'school', 'community', 'transit']);
  assert.equal(SON_2025_CONTACT_TARGETS.measuredTotalPerDay, 4.81);
  assert.equal(SON_2025_CONTACT_TARGETS.measured, true);
  assert.equal(SON_2025_CONTACT_TARGETS.layerTargetsMeasured, false);

  const a = { id: 'a1', p: { age: 34, job: '회사원', activity: 'work', fz: 3, workH: 45, commH: 1.2 }, ties: {} };
  const b = { id: 'b1', p: { age: 36, job: '회사원', activity: 'work', fz: 2, workH: 44, commH: 1.0 }, ties: {} };
  assert.equal(classifyContactLayer(a, b, 42, 10), 'work');
  assert.equal(classifyContactLayer(
    { id: 's1', p: { age: 19, job: '학생', activity: 'school' } },
    { id: 's2', p: { age: 20, job: '학생', activity: 'school' } },
    42,
    10,
  ), 'school');
  assert.equal(classifyContactLayer(
    { id: 't1', p: { age: 31, activity: 'transit' } },
    { id: 't2', p: { age: 40, activity: 'out' } },
    42,
    10,
  ), 'transit');
  assert.equal(classifyContactLayer(
    { id: 'h1', p: { age: 40, activity: 'home' } },
    { id: 'h2', p: { age: 38, activity: 'home' } },
    42,
    10,
  ), 'household');

  // Cohort estimation & policy/shock responsiveness
  const ms = new MindService();
  for (let i = 0; i < 80; i++) ms.mind(`p_${i}`);
  const round = runSocialRound(ms.hot, { t: 10, maxPairs: 40, seed: 2026 });
  assert.equal(round.estimated, true);
  assert.ok(round.pairs > 0);
  const layerSum = CONTACT_LAYERS.reduce((acc, l) => acc + round.layerCounts[l], 0);
  assert.equal(layerSum, round.pairs);
  assert.ok(round.contacts.totalPerDay > 3.5 && round.contacts.totalPerDay < 6.2, `expected totalPerDay near 4.81, got ${round.contacts.totalPerDay}`);
  assert.ok(round.contacts.tvdVsTargetShares < 0.20, `expected low TVD, got ${round.contacts.tvdVsTargetShares}`);
  assert.equal(round.contacts.measuredTotalRef.measured, true);
  assert.equal(round.contacts.layerTargetsRef.measured, false);
  assert.equal(round.sentiment.contacts.totalPerDay, round.contacts.totalPerDay);

  const baseContacts = estimateDailyContacts(ms.hot, { worldBrief: { activePolicies: { seoul: { wfh: 0.1 } } } });
  const highWfhContacts = estimateDailyContacts(ms.hot, { worldBrief: { activePolicies: { seoul: { wfh: 0.6 } } } });
  assert.ok(highWfhContacts.byLayer.work < baseContacts.byLayer.work, 'higher WFH must lower work contacts');
  assert.ok(highWfhContacts.byLayer.transit < baseContacts.byLayer.transit, 'higher WFH must lower transit contacts');

  const strikeContacts = estimateDailyContacts(ms.hot, {
    worldBrief: { activePolicies: { seoul: { wfh: 0.1 } }, shocks: [{ kind: 'transit_strike', severity: 0.8 }] },
  });
  assert.ok(strikeContacts.byLayer.transit < baseContacts.byLayer.transit, 'transit_strike must lower transit contacts');
  assert.ok(strikeContacts.byLayer.community < baseContacts.byLayer.community, 'transit_strike must lower community contacts');

  const emptySent = aggregateSentiment(new Map());
  assert.equal(emptySent.sampleCount, 0);
  assert.equal(emptySent.contacts.totalPerDay, 0);
});

await test('MindService contact calibration converges toward 4.81/day and rejects hostile {toString:1} payloads safely', () => {
  const def = defaultCalibrationState();
  assert.equal(def.contactScale, 1.0);
  for (const l of CONTACT_LAYERS) assert.equal(def.contactLayerScales[l], 1);

  // Hostile object safety (zero TypeError throws!)
  const hostile = { toString: 1, valueOf: 1 };
  const safeRes = applyCalibrationNudge(def, {
    gainK: hostile,
    contactScaleDelta: hostile,
    contactScale: hostile,
    contactLayerScales: { household: hostile, work: 999, __proto__: { polluted: true } },
    targets: { dailyContactsMean: hostile, contactsByLayer: { school: hostile } },
    observed: { dailyContactsMean: hostile, contactsByLayer: { school: hostile } },
  });
  assert.equal(safeRes.calibration.contactScale, 1.0);
  assert.ok(safeRes.calibration.contactLayerScales.work <= 1.5);
  assert.equal(({}).polluted, undefined);

  // Convergence from drifted contactScale = 1.40 toward 4.81/day
  const ms = new MindService();
  for (let i = 0; i < 60; i++) ms.mind(`cal_${i}`);
  ms.calibration.contactScale = 1.40;
  ms.calibration.contactLayerScales = { household: 1.3, work: 0.75, school: 1.3, community: 0.8, transit: 1.4 };
  ms.socialTick(12, { maxPairs: 30, seed: 7 });
  const before = ms.sentiment().contacts;
  const errBefore = Math.abs(before.totalPerDay - 4.81);
  assert.ok(errBefore > 1.0, `expected initial drifted error > 1.0, got ${errBefore}`);

  for (let k = 0; k < 8; k++) {
    ms.applyCalibration({
      gainK: 0.45,
      targets: {
        dailyContactsMean: 4.81,
        contactsByLayer: SON_2025_CONTACT_TARGETS.layerTargets,
      },
    });
  }
  const after = ms.sentiment().contacts;
  const errAfter = Math.abs(after.totalPerDay - 4.81);
  assert.ok(errAfter < 0.25, `expected calibrated error < 0.25, got ${errAfter} (total=${after.totalPerDay})`);
  assert.ok(after.tvdVsTargetShares < before.tvdVsTargetShares, 'calibrated TVD should decrease');

  const st = ms.stats();
  assert.ok(st.encountersByLayer && typeof st.encountersByLayer === 'object');
  const totalTracked = CONTACT_LAYERS.reduce((acc, l) => acc + st.encountersByLayer[l], 0);
  assert.equal(totalTracked, st.encounters);
});

await test('live 17-sido / 228-sigungu demography baseline, checkpoint round-trip, and balanced-policy improvement', () => {
  assert.equal(classifyExtinctionRisk(0.15), 4);
  assert.equal(classifyExtinctionRisk(0.20), 3);
  assert.equal(classifyExtinctionRisk(0.49), 3);
  assert.equal(classifyExtinctionRisk(0.50), 2);
  assert.equal(classifyExtinctionRisk(1.00), 1);
  assert.equal(classifyExtinctionRisk(1.50), 0);
  assert.equal(EXTINCTION_THRESHOLDS.highRisk, 0.2);

  const data = loadDemographyData(REPO_ROOT);
  const st0 = initDemographyState(data);
  const sum0 = summarizeDemography(st0);
  assertAllFinite(sum0, 'demography_w0');
  assert.equal(sum0.estimated, true);
  assert.equal(sum0.measuredBaseline.nationalTfr2024.measured, true);
  assert.equal(sum0.measuredBaseline.seoulTfr2024.measured, true);
  assert.equal(sum0.measuredBaseline.sigunguExtinctionNov2026.measured, true);
  assert.equal(sum0.nationalTfr, 0.75);
  assert.equal(sum0.seoulTfr, 0.58);
  assert.equal(sum0.age65SharePct, 20.03);
  assert.equal(sum0.sigunguAge65SharePct, 22.37);
  assert.equal(sum0.extinctionRisk.units, 228);
  assert.equal(sum0.extinctionRisk.riskUnits, 152);
  assert.equal(sum0.extinctionRisk.highRiskUnits, 70);
  assert.equal(sum0.bySido.length, 17);
  assert.equal(sum0.extinctionRisk.mostAtRisk.length, 10);

  // Baseline vs Balanced Regional Policy over 24 weeks
  const baseSt = initDemographyState(data);
  const polSt = initDemographyState(data);
  const baseCtx = { nationPolicy: { balance: 0.30, local: 0, share: { soc: 0.04, health: 0.04, welfare: 0.34, industry: 0.12 } } };
  const polCtx = { nationPolicy: { balance: 0.85, local: 0.06, share: { soc: 0.08, health: 0.08, welfare: 0.34, industry: 0.14 } } };
  for (let w = 0; w < 24; w++) {
    stepDemographyWeek(baseSt, baseCtx);
    stepDemographyWeek(polSt, polCtx);
  }
  const baseSum = summarizeDemography(baseSt);
  const polSum = summarizeDemography(polSt);
  assertAllFinite(baseSum, 'demography_base24');
  assertAllFinite(polSum, 'demography_pol24');

  assert.ok(polSum.youthRetentionIndex > baseSum.youthRetentionIndex, 'balanced policy must raise youthRetentionIndex');
  assert.ok(polSum.extinctionRisk.nonCapitalMeanRiskIndex > baseSum.extinctionRisk.nonCapitalMeanRiskIndex, 'balanced policy must raise non-capital mean riskIndex');
  assert.ok(polSum.extinctionRisk.riskUnits <= baseSum.extinctionRisk.riskUnits, 'balanced policy must reduce or slow at-risk sigungu');
  assert.ok(polSum.extinctionRisk.highRiskUnits < baseSum.extinctionRisk.highRiskUnits, 'balanced policy must reduce high-risk sigungu');

  // Checkpoint serialize/restore exact parity
  const serialized = serializeDemographyState(polSt);
  const restored = restoreDemographyState(serialized, data);
  stepDemographyWeek(polSt, polCtx);
  stepDemographyWeek(restored, polCtx);
  assert.deepEqual(summarizeDemography(restored), summarizeDemography(polSt));
});

await test('MacroEngine GET /demography HTTP route and experiment-runner demography ATE + exact +0 placebo', async () => {
  const engine = new MacroEngine({ seed: 2026 });
  engine.stepWeek(4);
  const st = engine.getState();
  assertAllFinite(st, 'macro_state');
  assert.equal(st.demography.extinctionRisk.units, 228);
  assert.equal(st.demography.estimated, true);
  assert.ok(Number.isFinite(st.directives.worldBrief.demography.nationalTfr));

  // Exact +0 placebo
  const placebo = engine.runExperiment({
    name: 'Demography Placebo',
    weeks: 8,
    calibrationMode: 'off',
    control: {},
    treatment: {},
  });
  assert.equal(placebo.ok, true);
  assert.ok(placebo.ate.demography, 'experiment-runner must expose ate.demography');
  for (const [k, v] of Object.entries(placebo.ate.demography)) {
    assert.ok(Object.is(v, 0), `placebo ate.demography.${k} must be exact +0, got ${v}`);
  }

  // Balanced policy counterfactual ATE
  const balExp = engine.runExperiment({
    name: 'Balanced Policy Demography ATE',
    weeks: 24,
    calibrationMode: 'off',
    control: {},
    treatment: {
      policy: {
        nation: { balance: 0.85, local: 0.06, share: { soc: 0.08, health: 0.08, welfare: 0.34, industry: 0.14 } },
      },
    },
  });
  assert.equal(balExp.ok, true);
  assert.ok(balExp.ate.demography.youthRetentionIndex > 0.15);
  assert.ok(balExp.ate.demography.nonCapitalMeanRiskIndex > 0.005);
  assert.ok(balExp.ate.demography.extinctionRiskUnits <= 0);
  assert.ok(balExp.ate.demography.highRiskUnits < 0);

  // HTTP GET /demography route
  const srv = await serveMacro(engine, { host: '127.0.0.1', port: 0 });
  try {
    const port = srv.server.address().port;
    const resp = await fetch(`http://127.0.0.1:${port}/demography`);
    assert.equal(resp.status, 200);
    const body = await resp.json();
    assert.equal(body.estimated, true);
    assert.equal(body.extinctionRisk.units, 228);
    assert.equal(body.bySido.length, 17);
    assert.equal(body.measuredBaseline.sigunguExtinctionNov2026.measured, true);
  } finally {
    await srv.close();
  }
});

await test('runBenchmark({ weeks: 12, minds: 40, seed: 2026 }) proves drift reduction and balanced-policy demography improvement', () => {
  const res = runBenchmark({ weeks: 12, minds: 40, seed: 2026 });
  assertAllFinite(res, 'benchmark_result');
  assert.equal(res.ok, true);
  assert.equal(res.estimated, true);
  assert.equal(res.measuredReferences.dailyContactsMean.measured, true);
  assert.equal(res.measuredReferences.contactLayerBaseline.measured, false);
  assert.ok(res.macroComparison.calibrated.meanCpiMae < res.macroComparison.uncalibrated.meanCpiMae, 'calibrated CPI MAE must be lower');
  assert.ok(res.macroComparison.calibrated.meanUnempMae < res.macroComparison.uncalibrated.meanUnempMae, 'calibrated unemployment MAE must be lower');
  assert.ok(res.mindAndContactsComparison.calibrated.contactsAbsErr < res.mindAndContactsComparison.uncalibrated.contactsAbsErr, 'calibrated daily contacts error must be lower');
  assert.ok(res.mindAndContactsComparison.calibrated.sdRatioVsRef > res.mindAndContactsComparison.uncalibrated.sdRatioVsRef, 'calibrated sdRatioVsRef must be higher');
  assert.ok(res.demographyCounterfactual.ate.youthRetentionIndex > 0, 'balanced policy must raise youthRetentionIndex');
  assert.ok(res.demographyCounterfactual.ate.nonCapitalMeanRiskIndex > 0, 'balanced policy must raise non-capital mean risk index');
});

await test('isolated Dockerfile.rtx5080 COPY-tree boots macro-service, mind-service, anchors check, and nationsim Python stack', async () => {
  const dockerfilePath = path.join(REPO_ROOT, 'docker/Dockerfile.rtx5080');
  const dfText = fs.readFileSync(dockerfilePath, 'utf8');
  const copyPairs = [];
  for (const line of dfText.split(/\r?\n/)) {
    const m = /^COPY\s+(\S+)\s+(\S+)/.exec(line.trim());
    if (m) copyPairs.push([m[1], m[2]]);
  }
  assert.ok(copyPairs.length >= 25, `expected >= 25 COPY lines in Dockerfile.rtx5080, got ${copyPairs.length}`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-docker-copy-'));
  fs.chmodSync(tmpDir, 0o700);
  try {
    for (const [srcRel, dstRel] of copyPairs) {
      const srcAbs = path.join(REPO_ROOT, srcRel);
      const dstAbs = path.join(tmpDir, dstRel);
      assert.ok(fs.existsSync(srcAbs), `Dockerfile COPY source missing: ${srcRel}`);
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fs.cpSync(srcAbs, dstAbs, { recursive: true });
    }

    // (a) macro-service.mjs live boot inside isolated COPY tree
    const macroMod = await import(pathToFileURL(path.join(tmpDir, 'research/seoulsim/macro-service.mjs')).href);
    const engine = new macroMod.MacroEngine({ repoRoot: tmpDir, seed: 2026 });
    engine.stepWeek(1);
    const demoSnap = engine.getDemographySnapshot();
    assert.equal(demoSnap.extinctionRisk.units, 228);
    assert.equal(demoSnap.measuredBaseline.sigunguExtinctionNov2026.measured, true);

    // (b) mind-service.mjs live boot inside isolated COPY tree (exercises public/npc/psyche.js -> public/lib/*.js)
    const mindMod = await import(pathToFileURL(path.join(tmpDir, 'research/seoulsim/society/mind-service.mjs')).href);
    const ms = new mindMod.MindService({ hot: 32 });
    ms.observe('iso_1', { text: '출근길 지하철이 붐빈다', region: '서울 강남구', job: '직장인', age: 33 });
    ms.observe('iso_2', { text: '점심 식사를 동료와 함께했다', region: '서울 강남구', job: '개발자', age: 29 });
    ms.socialTick(1, { gameDay: 1, weather: 'clear' });
    const sent = ms.sentiment();
    assert.ok(sent.contacts.totalPerDay > 0, `expected positive daily contacts, got ${sent.contacts.totalPerDay}`);
    const g = ms.getGrounding('iso_1');
    assert.ok(g && g.estimated === true);
    const refl = await ms.reflectMind('iso_1', { now: 24, force: true });
    assert.equal(refl.ok, true);
    const calRes = ms.applyCalibration({ contactScaleDelta: -0.02 });
    assert.equal(calRes.ok, true);

    // (c) scripts/refresh-kr-stats-anchors.mjs --check inside isolated COPY tree
    execFileSync(process.execPath, [path.join(tmpDir, 'scripts/refresh-kr-stats-anchors.mjs'), '--check'], {
      cwd: tmpDir,
      stdio: 'pipe',
    });

    // (d) Python backbone.py, RealityAuditor, KoreanStatsCalibrator, names inside isolated COPY tree
    const pyCheck = [
      'import sys',
      'from nationsim import backbone, names',
      'from nationsim.sim_audit import RealityAuditor',
      'from nationsim.kr_calibrator import KoreanStatsCalibrator',
      'aud = RealityAuditor(repo_root=sys.argv[1])',
      'assert len(aud.sources) >= 8, f"expected >= 8 auditor sources, got {len(aud.sources)}"',
      'cal = KoreanStatsCalibrator(repo_root=sys.argv[1])',
      'assert len(cal.sources) >= 4, f"expected >= 4 calibrator sources, got {len(cal.sources)}"',
      'dn = names.display_name(0)',
      'assert isinstance(dn, str) and len(dn.strip()) > 0, f"bad display_name: {dn!r}"',
    ].join('\n');
    execFileSync('python3', ['-c', pyCheck, tmpDir], {
      cwd: tmpDir,
      env: { ...process.env, PYTHONPATH: path.join(tmpDir, 'research') },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

await test('adversarial demographic clamping, negative-zero, prototype safety, and transit_strike alias', () => {
  // 1. Extreme demographic values and 1e308 layer counts stay finite and bounded
  const extremeMinds = [
    {
      id: 'ext_1',
      mood: -1e-7,
      p: { age: 9999, fz: 1e308, workH: 1e308, commH: 1e308, inc: 1e308, region: '서울\u00b7강남' },
      contactsByLayer: { household: 1e308, work: 1e308, school: 1e308, community: 1e308, transit: 1e308 },
    },
    {
      id: 'ext_2',
      mood: -0,
      p: { age: 28, fz: 2, workH: 40, commH: 1.0, inc: 420, region: '__proto__' },
    },
  ];
  const est = estimateDailyContacts(extremeMinds, {
    layerCounts: { household: 1e308, work: 1e308, school: 1e308, community: 1e308, transit: 1e308 },
  });
  assertAllFinite(est, 'extreme_contacts');
  assert.ok(est.totalPerDay > 0 && est.totalPerDay < 200, `unbounded totalPerDay: ${est.totalPerDay}`);

  const grounding = buildCitizenGrounding('ext_1', extremeMinds[0].p);
  assertAllFinite(grounding, 'extreme_grounding');
  assert.equal(grounding.estimated, true);
  assert.ok(!/Infinity|NaN|e\+308/i.test(grounding.doc), `unbounded numeric value leaked into grounding doc: ${grounding.doc}`);
  assert.ok(grounding.doc.includes('50인'), 'grounding doc must reflect clamped household size <= 50');

  // 2. Negative-zero guard in applyCalibrationNudge, aggregateSentiment, and MindService.snapshot
  const nudgeState = defaultCalibrationState();
  applyCalibrationNudge(nudgeState, { lifeSatDelta: -1e-7, lonelyDelta: -1e-7, stressDelta: -1e-7 });
  assertAllFinite(nudgeState, 'nudge_neg_zero');

  const agg = aggregateSentiment(extremeMinds);
  assertAllFinite(agg, 'agg_extreme');
  assert.equal(Object.prototype.hasOwnProperty.call(agg.byRegion, '__proto__'), false);
  assert.equal(Object.getPrototypeOf(agg.byRegion), Object.prototype);
  assert.ok(Object.hasOwn(agg.byRegion, 'unknown'), '__proto__ region must fall back to unknown');
  for (const rk of Object.keys(agg.byRegion)) {
    assert.ok(!BANNED_PUNCT_RE.test(rk), `banned punctuation leaked into region key: ${rk}`);
  }

  // 3. Hostile non-coercible region in ingestWorldBrief does not throw
  const hostileMind = { id: 'hostile_reg', p: { age: 30, region: { toString: 1, valueOf: 1 } }, mood: 0 };
  const briefRes = ingestWorldBrief([hostileMind], {
    gameDay: 2,
    news: [{ id: 'n_hostile', text: '서울 교통 안내', region: '서울', salience: 4 }],
  });
  assert.equal(briefRes.estimated, true);

  // 4. MindService sanitizeProfile clamping + snapshot DANGEROUS_KEYS & -0 guard
  const ms = new MindService({ hot: 16 });
  const mSafe = ms.mind('m_safe', { age: 500, fz: 1e308, workH: 9999, commH: 999, inc: 1e308, ties: 999999 });
  assert.equal(mSafe.p.age, 90);
  assert.equal(mSafe.p.fz, 50);
  assert.equal(mSafe.p.workH, 168);
  assert.equal(mSafe.p.commH, 24);
  assert.equal(mSafe.p.inc, 1e8);
  assert.equal(mSafe.p.ties, 1000);
  mSafe.mood = -0.001;
  ms.hot.set('__proto__', mSafe);
  const snap = ms.snapshot(['__proto__', 'constructor', 'm_safe']);
  assert.equal(Object.getPrototypeOf(snap), Object.prototype);
  assert.equal(Object.prototype.hasOwnProperty.call(snap, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(snap, 'constructor'), false);
  assert.ok(Object.hasOwn(snap, 'm_safe'));
  assert.ok(!Object.is(snap.m_safe.mood, -0), 'snapshot mood must not be -0');

  // 5. transit_strike snake_case alias matches transitStrike camelCase
  const normalMinds = [
    { id: 'ts_1', p: { age: 32, job: '직장인', fz: 2, workH: 45, commH: 1.4 } },
    { id: 'ts_2', p: { age: 40, job: '개발자', fz: 3, workH: 48, commH: 1.6 } },
  ];
  const cBase = estimateDailyContacts(normalMinds, { worldBrief: {} });
  const cCamel = estimateDailyContacts(normalMinds, { worldBrief: { transitStrike: true } });
  const cSnake = estimateDailyContacts(normalMinds, { worldBrief: { transit_strike: true } });
  assert.equal(cSnake.byLayer.transit, cCamel.byLayer.transit);
  assert.ok(cSnake.byLayer.transit < cBase.byLayer.transit, 'transit_strike alias must reduce transit contacts');
});

await test('demography-live fallback measured flag, corrupt restore bounds, and bench-background-sim hostile opts', () => {
  // 1. Missing korea-social.json marks measured=false and produces 17 fallback units
  const fallbackData = loadDemographyData('/nonexistent/koop-missing-root');
  assert.equal(fallbackData.units.length, 17);
  assert.equal(fallbackData.measuredBaseline.sigunguExtinctionNov2026.measured, false);

  // 2. Corrupt restoreDemographyState tuples and week overflow are safely bounded/rejected
  const realData = loadDemographyData();
  const baseState = initDemographyState(realData);
  const ser = serializeDemographyState(baseState);
  ser.week = 1e20;
  ser.units[0] = [10, 1000000, 500];
  ser.units[1] = [1e308, 1e308, 1e308];
  ser.units[2] = [1e308, 1, 1e308];
  const restored = restoreDemographyState(ser, realData);
  assert.equal(restored.week, 1_000_000);
  assert.equal(restored.units[0].pop, baseState.units[0].pop);
  assert.equal(restored.units[1].pop, baseState.units[1].pop);
  assert.equal(restored.units[2].pop, baseState.units[2].pop);
  assertAllFinite(summarizeDemography(restored), 'restored_corrupt_demography');

  // 3. runBenchmark primitive-safe option coercion and consistent clamping
  const bZero = runBenchmark({ weeks: 0, minds: 0, seed: { valueOf: 1 } });
  assert.equal(bZero.ok, true);
  assert.equal(bZero.config.weeks, 4);
  assert.equal(bZero.config.minds, 16);
  assert.equal(bZero.config.seed, 2026);
  assertAllFinite(bZero, 'bench_zero_hostile');

  const bHostile = runBenchmark({ weeks: { toString: 1 }, minds: 0, seed: { toString: 1 } });
  assert.equal(bHostile.ok, true);
  assert.equal(bHostile.config.weeks, 24);
  assert.equal(bHostile.config.minds, 16);
  assert.equal(bHostile.config.seed, 2026);
  assertAllFinite(bHostile, 'bench_hostile_opts');
});

await test('stepDemographyWeek scopes heatwave shocks by region and restoreDemographyState guards getter TOCTOU', () => {
  const realData = loadDemographyData();

  const runWithShock = shock => {
    const st = initDemographyState(realData);
    for (let w = 0; w < 4; w++) {
      stepDemographyWeek(st, { activeShocks: shock ? [shock] : [] });
    }
    return summarizeDemography(st);
  };

  const ctrl = runWithShock(null);
  const daegu = runWithShock({ kind: 'heatwave', region: '대구', severity: 0.9 });
  const haeundae = runWithShock({ kind: 'heatwave', region: '해운대구', severity: 0.9 });
  const busanJung = runWithShock({ kind: 'heatwave', region: '부산/중구', severity: 0.9 });
  const badSeoul = runWithShock({ kind: 'heatwave', region: '서울/', severity: 0.9 });

  assert.equal(daegu.seoulTfr, ctrl.seoulTfr, 'Daegu heatwave must not shift seoulTfr');
  assert.equal(haeundae.seoulTfr, ctrl.seoulTfr, 'Haeundae heatwave must not shift seoulTfr');
  assert.equal(busanJung.seoulTfr, ctrl.seoulTfr, 'Busan Jung-gu heatwave must not shift seoulTfr');
  assert.equal(badSeoul.seoulTfr, ctrl.seoulTfr, 'invalid 서울/ heatwave must not shift seoulTfr');
  assert.deepEqual(badSeoul, ctrl, 'invalid 서울/ heatwave must not shift any sido');

  const daeguSidoCtrl = ctrl.bySido.find(s => s.short === '대구');
  const daeguSidoHit = daegu.bySido.find(s => s.short === '대구');
  assert.ok(daeguSidoHit.tfr < daeguSidoCtrl.tfr, 'Daegu heatwave must lower Daegu sido TFR');

  const seoulKo = runWithShock({ kind: 'heatwave', region: '서울', severity: 0.9 });
  const seoulEn = runWithShock({ kind: 'heatwave', region: 'Seoul', severity: 0.9 });
  const seoulGu = runWithShock({ kind: 'heatwave', region: '강남구', severity: 0.9 });
  const seoulSlashGu = runWithShock({ kind: 'heatwave', region: '서울/강남구', severity: 0.9 });
  assert.ok(seoulKo.seoulTfr < ctrl.seoulTfr, 'Seoul heatwave must lower seoulTfr');
  assert.deepEqual(seoulEn, seoulKo, 'Seoul alias must match 서울 in demography');
  assert.deepEqual(seoulGu, seoulKo, '강남구 must match 서울 in demography');
  assert.deepEqual(seoulSlashGu, seoulKo, '서울/강남구 must match 서울 in demography');

  // Getter TOCTOU single-read + sparse array safety in restoreDemographyState
  const srcState = initDemographyState(realData);
  stepDemographyWeek(srcState, { nationPolicy: { balance: 0.7 } });
  const ser = serializeDemographyState(srcState);
  const origSidoTfr = ser.sidoTfr;
  const origUnits = ser.units;
  let sidoReads = 0;
  let unitsReads = 0;
  let weekReads = 0;
  const rawObj = {
    schema: ser.schema,
    youthRetentionIndex: ser.youthRetentionIndex,
    cohortAge65SharePct: ser.cohortAge65SharePct,
  };
  Object.defineProperty(rawObj, 'week', {
    configurable: true,
    enumerable: true,
    get() {
      weekReads += 1;
      return weekReads === 1 ? ser.week : null;
    },
  });
  Object.defineProperty(rawObj, 'sidoTfr', {
    configurable: true,
    enumerable: true,
    get() {
      sidoReads += 1;
      return sidoReads === 1 ? origSidoTfr : null;
    },
  });
  Object.defineProperty(rawObj, 'units', {
    configurable: true,
    enumerable: true,
    get() {
      unitsReads += 1;
      return unitsReads === 1 ? origUnits : null;
    },
  });
  const restored = restoreDemographyState(rawObj, realData);
  assert.equal(weekReads, 1, 'restoreDemographyState must read week once');
  assert.equal(sidoReads, 1, 'restoreDemographyState must read sidoTfr once');
  assert.equal(unitsReads, 1, 'restoreDemographyState must read units once');
  assert.deepEqual(summarizeDemography(restored), summarizeDemography(srcState));
});

await test('zero banned punctuation (U+2013, U+2014, U+00B7) across all Wave 3 files', () => {
  const files = [
    'docker/Dockerfile.rtx5080',
    'research/seoulsim/demography-live.mjs',
    'research/seoulsim/society/social-loop.mjs',
    'research/seoulsim/society/simile-grounding.mjs',
    'research/seoulsim/society/mind-service.mjs',
    'research/seoulsim/data/kr-calibration-anchors.json',
    'scripts/bench-background-sim.mjs',
    'docs/research/BACKGROUND-SIM-BENCHMARK.md',
    'tests/demography-contacts-wave3.mjs',
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(txt), `banned punctuation detected in ${rel}`);
  }
});

console.log('demography-contacts-wave3 tests passed: 10/10');
