// Unit and live HTTP E2E tests for Korean Statistical Calibration Anchor registry,
// research/seoulsim/korean-calibrator.mjs, and macro-service.mjs calibration integration.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as econ from '../public/economy/econ-core.js';
import {
  DEFAULT_ANCHORS_PATH,
  buildCalibrationSummary,
  calibrateMacroState,
  computeEffectiveGain,
  computePostStratWeights,
  loadKoreanAnchors,
} from '../research/seoulsim/korean-calibrator.mjs';
import { MacroEngine, loadDefaultMacroData, serveMacro } from '../research/seoulsim/macro-service.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

function assertAllFiniteNumbers(obj, prefix = '') {
  if (typeof obj === 'number') {
    assert.ok(Number.isFinite(obj), `expected finite number at ${prefix}, got ${obj}`);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => assertAllFiniteNumbers(v, `${prefix}[${i}]`));
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      assertAllFiniteNumbers(v, prefix ? `${prefix}.${k}` : k);
    }
  }
}

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

console.log('Running korean-calibrator tests...');

// 1. Anchor registry schema, provenance, and consistency with repo datasets
await test('kr-calibration-anchors.json schema, provenance, and verbatim match with repo sources', () => {
  const anchors = loadKoreanAnchors();
  const ecoKr = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/economy-kr.json'), 'utf8'));
  const krTargets = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/korea-targets.json'), 'utf8'));
  const demoTargets = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/demography-targets.json'), 'utf8'),
  );
  const psyche = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/npc/psyche.json'), 'utf8'));

  assert.equal(anchors.schema, 'koop-kr-calibration-anchors/1');
  assert.equal(anchors.measured, true);
  assert.equal(typeof anchors.updatedAt, 'string');
  assert.ok(anchors.updatedAt.length >= 10);

  // Verbatim economy provenance
  assert.equal(anchors.economy.cpiYoYPct, ecoKr.policy.cpiYoY.value);
  assert.equal(anchors.economy.bokInflationTargetPct, 2.0);
  assert.equal(anchors.economy.baseRatePct, ecoKr.policy.baseRate.value);
  assert.equal(anchors.economy.minWageKrw, ecoKr.policy.minWage.value);
  assert.equal(anchors.economy.unemploymentRatePct, Math.round(ecoKr.assumptions.unemploymentRate * 1000) / 10);
  assert.equal(anchors.economy.basicPensionKrw, 349700);
  assert.equal(anchors.economy.rateToCpiPassThrough1Pp, 0.12);
  assert.deepEqual(anchors.economy.businessClosureRatesPct, { food: 14.7, trade: 13.0, arts: 13.5, other: 10.5 });

  // Verbatim demography provenance
  assert.equal(anchors.demography.nationalTfr, krTargets.births2024.nationalTfr);
  assert.equal(anchors.demography.seoulTfr, demoTargets.fertility.seoulTfr);
  assert.equal(anchors.demography.nationalAge65SharePct, krTargets.ageStructure.national65);
  assert.equal(anchors.demography.seoulCrudeDeathRate, demoTargets.mortality.seoulCdr);

  const ageShares = anchors.demography.ageGroupAdultShares;
  const ageSum = Object.values(ageShares).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(ageSum - 1.0) < 0.002, `adult age shares must sum to 1.0, got ${ageSum}`);
  for (const band of ['18_29', '30_39', '40_49', '50_59', '60_plus']) {
    assert.ok(ageShares[band] > 0.05 && ageShares[band] < 0.5, `band ${band} share out of range`);
  }

  // Verbatim psyche and social provenance
  assert.equal(anchors.psycheAndSocial.lonelinessRate, Math.round(psyche.ref.lonely * 10) / 1000);
  assert.equal(anchors.psycheAndSocial.stressPerceptionRate, Math.round(psyche.ref.stress * 10) / 1000);
  assert.equal(anchors.psycheAndSocial.meanLifeSatisfaction10, psyche.ref.ls);
  assert.equal(anchors.psycheAndSocial.dailyContactsMean, 4.81);
  assert.equal(anchors.psycheAndSocial.opinionSdFloor, 0.30);

  // Mobility files exist in repo
  assert.ok(fs.existsSync(path.join(ROOT, anchors.mobility.seoulLivingPopRefFile)));
  assert.ok(fs.existsSync(path.join(ROOT, anchors.mobility.kosisSidoRefFile)));
  assert.equal(anchors.mobility.avgDailyTripsModelRef, 2.35);

  // Non-empty provenance sources across all domains
  for (const block of ['economy', 'demography', 'psycheAndSocial', 'mobility']) {
    assert.ok(Array.isArray(anchors[block].sources) && anchors[block].sources.length > 0, `${block} sources non-empty`);
    for (const src of anchors[block].sources) {
      assert.ok(typeof src.metric === 'string' && src.metric.length > 0);
      assert.ok(typeof src.agency === 'string' && src.agency.length > 0);
      assert.ok(typeof src.period === 'string' && src.period.length > 0);
      assert.equal(typeof src.measured, 'boolean');
    }
  }

  // Graceful fallback when file path does not exist
  const fb = loadKoreanAnchors(path.join(ROOT, 'research/seoulsim/data/does-not-exist.json'));
  assert.equal(fb.schema, 'koop-kr-calibration-anchors/1');
  assert.equal(fb.measured, true);
  assert.equal(fb.economy.cpiYoYPct, 2.7);
});

// 2. Kalman-gain assimilation pulls drifted CPI and unemployment smoothly toward anchors
await test('Kalman-gain assimilation pulls drifted CPI and unemployment smoothly without oscillation or NaN', () => {
  const anchors = loadKoreanAnchors();
  const data = loadDefaultMacroData();
  const baseData = data.natEcon;
  const st = econ.initState(baseData);

  // Induce substantial upward CPI drift and upward unemployment drift
  for (let s = 0; s < st.p.length; s++) st.p[s] = 1.075;
  st.cpi = 1.075;
  st.pie = 7.5;
  st.U = baseData.U0 * 2.1; // ~7.1% unemployment vs 3.5% anchor
  st.agg = -0.04;

  const targetCpi = 0.5 * anchors.economy.bokInflationTargetPct + 0.5 * anchors.economy.cpiYoYPct;
  const targetUnemp = anchors.economy.unemploymentRatePct;

  const ind0 = econ.indicators(baseData, st);
  const initialCpiErr = Math.abs(ind0.cpiYoY - targetCpi);
  const initialUnempErr = Math.abs(ind0.unemployment - targetUnemp);
  assert.ok(initialCpiErr > 3.0, `expected initial CPI drift > 3pp, got ${initialCpiErr}`);
  assert.ok(initialUnempErr > 2.5, `expected initial unemployment drift > 2.5pp, got ${initialUnempErr}`);

  const cpiErrs = [initialCpiErr];
  const ledger = [];

  for (let cyc = 1; cyc <= 10; cyc++) {
    const entry = calibrateMacroState('nation', baseData, st, null, anchors, {
      cycle: cyc,
      utcMs: 1766400000000 + cyc * 60000,
      week: st.week,
      gameDay: st.week * 7,
    });
    assertAllFiniteNumbers(entry, `ledger[${cyc}]`);
    assert.equal(entry.estimated, true);
    assert.equal(entry.shockDampened, false);
    assert.equal(entry.policyDampened, false);
    assert.equal(entry.adjustments.length, 3);
    ledger.push(entry);

    // Check econ-core clamp invariants
    assert.ok(st.agg >= -0.15 && st.agg <= 0.15, `agg out of bounds: ${st.agg}`);
    assert.ok(st.pie >= -5 && st.pie <= 15, `pie out of bounds: ${st.pie}`);
    for (let s = 0; s < st.p.length; s++) {
      assert.ok(st.p[s] >= 0.5 && st.p[s] <= 3.0, `p[${s}] out of bounds: ${st.p[s]}`);
    }

    // Step 2 weeks so agg nudge propagates into vacancies/hires/unemployment
    const pol = econ.policyAt(baseData, [], st.week);
    econ.step(baseData, st, pol, 'calib-test');
    econ.step(baseData, st, pol, 'calib-test');

    const post = econ.indicators(baseData, st);
    cpiErrs.push(Math.abs(post.cpiYoY - targetCpi));
  }

  const finalInd = econ.indicators(baseData, st);
  const finalCpiErr = Math.abs(finalInd.cpiYoY - targetCpi);
  const finalUnempErr = Math.abs(finalInd.unemployment - targetUnemp);

  assert.ok(finalCpiErr < initialCpiErr * 0.4, `expected CPI error to shrink strongly (${finalCpiErr} vs ${initialCpiErr})`);
  assert.ok(finalUnempErr < initialUnempErr, `expected unemployment error to shrink (${finalUnempErr} vs ${initialUnempErr})`);
  assert.ok(st.pie < 6.0 && st.pie > 0.5, `pie should converge smoothly without overshoot, got ${st.pie}`);

  const summary = buildCalibrationSummary(ledger);
  assert.equal(summary.totalEntries, 10);
  assert.equal(summary.cycles, 10);
  assert.equal(summary.latestCycle, 10);
  assert.equal(summary.estimated, true);
  assert.ok(summary.meanAbsInnovation.cpiYoY > 0);
  assert.ok(summary.byScope.nation.entries === 10);
});

// 3. Shock and policy dampening preserves counterfactual separation
await test('shock and policy dampening reduces effective gainK and preserves counterfactual separation', () => {
  const anchors = loadKoreanAnchors();

  const gClean = computeEffectiveGain({ anchors, activeShockCount: 0, nonDefaultPolicyCount: 0 });
  const gShock = computeEffectiveGain({ anchors, activeShockCount: 1, nonDefaultPolicyCount: 0 });
  const gPolicy = computeEffectiveGain({ anchors, activeShockCount: 0, nonDefaultPolicyCount: 1 });
  const gBoth = computeEffectiveGain({ anchors, activeShockCount: 2, nonDefaultPolicyCount: 2 });
  const gForced = computeEffectiveGain({ anchors, activeShockCount: 2, nonDefaultPolicyCount: 2, force: true });

  assert.equal(gClean.gainK, 0.25);
  assert.equal(gClean.shockDampened, false);
  assert.equal(gClean.policyDampened, false);

  assert.equal(gShock.shockDampened, true);
  assert.equal(gShock.policyDampened, false);
  assert.equal(gShock.gainK, 0.0625);

  assert.equal(gPolicy.shockDampened, false);
  assert.equal(gPolicy.policyDampened, true);
  assert.equal(gPolicy.gainK, 0.1);

  assert.equal(gBoth.shockDampened, true);
  assert.equal(gBoth.policyDampened, true);
  assert.equal(gBoth.gainK, 0.025);

  assert.equal(gForced.shockDampened, false);
  assert.equal(gForced.policyDampened, false);
  assert.equal(gForced.gainK, 0.25);

  // Live MacroEngine counterfactual separation under inflation_shock
  const baseline = new MacroEngine({ seed: 3141 });
  const shocked = new MacroEngine({ seed: 3141 });
  shocked.applyShock({ kind: 'inflation_shock', region: 'all', severity: 1.0, durationDays: 63 });

  baseline.stepWeek(8);
  shocked.stepWeek(8);

  const shockCal = shocked.getCalibrationState();
  assert.ok(shockCal.cycles >= 2, 'periodic calibration should have run at weeks 4 and 8');
  assert.ok(shockCal.ledger.every(e => e.shockDampened === true), 'all entries during shock must be shockDampened');
  assert.ok(
    shocked.getNationSnapshot().economy.cpiYoY > baseline.getNationSnapshot().economy.cpiYoY + 0.5,
    'inflation_shock counterfactual must remain clearly above unshocked baseline',
  );

  // Live MacroEngine counterfactual separation under custom baseRate policy
  const highRate = new MacroEngine({ seed: 2718 });
  const lowRate = new MacroEngine({ seed: 2718 });
  highRate.applyPolicy({ economy: { baseRate: 5.5 } });
  lowRate.applyPolicy({ economy: { baseRate: 1.25 } });

  highRate.stepWeek(12);
  lowRate.stepWeek(12);

  const polCal = lowRate.getCalibrationState();
  assert.ok(polCal.cycles >= 3);
  assert.ok(polCal.ledger.every(e => e.policyDampened === true), 'custom baseRate must trigger policyDampened');
  assert.ok(
    lowRate.getNationSnapshot().economy.cpiYoY > highRate.getNationSnapshot().economy.cpiYoY,
    'lower interest rate counterfactual must keep higher CPI y/y than higher interest rate',
  );
});

// 4. Post-stratification weighting normalization and clamping
await test('computePostStratWeights normalizes weighted mean to 1.0 and clamps to [0.25, 4.0]', () => {
  const anchors = loadKoreanAnchors();
  const targets = anchors.demography.ageGroupAdultShares;

  // Strongly skewed observed sample (18_29 hugely oversampled, 60_plus hugely undersampled)
  const observed = {
    '18_29': 650,
    '30_39': 180,
    '40_49': 100,
    '50_59': 50,
    '60_plus': 20,
  };

  const res = computePostStratWeights(observed, targets);
  assertAllFiniteNumbers(res, 'postStrat');
  assert.ok(Math.abs(res.weightedMean - 1.0) < 1e-4, `weightedMean must be 1.0, got ${res.weightedMean}`);
  for (const [g, w] of Object.entries(res.weights)) {
    assert.ok(w >= 0.25 && w <= 4.0, `weight for ${g} out of [0.25, 4.0]: ${w}`);
  }
  assert.ok(res.clampedGroups.includes('60_plus'), 'severely undersampled 60_plus should hit upper clamp 4.0');
  assert.ok(res.weights['60_plus'] > res.weights['18_29'], 'undersampled group must receive larger weight');
  assert.ok(res.effectiveSampleSize > 0 && res.effectiveSampleSize <= 1000);

  // Zero-count group handled safely without NaN
  const withZero = computePostStratWeights({ a: 100, b: 100, c: 0 }, { a: 0.4, b: 0.4, c: 0.2 });
  assert.equal(withZero.weights.c, 0);
  assert.ok(Math.abs(withZero.weightedMean - 1.0) < 1e-4);
});

// 5. Live HTTP GET /calibration, POST /calibrate, and checkpoint round-trip persistence
await test('live macro-service HTTP /calibration, /calibrate, and checkpoint round-trip persistence', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kr-calib-http-'));
  const eng = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, stateDir: tmpDir, checkpointEveryS: 0 });
  const base = `http://127.0.0.1:${srv.port}`;

  try {
    // Initial GET /calibration
    const cal0 = await httpJson(`${base}/calibration`);
    assert.equal(cal0.status, 200);
    assert.equal(cal0.json.ok, true);
    assert.equal(cal0.json.enabled, true);
    assert.equal(cal0.json.cycles, 0);
    assert.equal(cal0.json.autoEveryWeeks, 4);
    assert.equal(cal0.json.anchors.measured, true);
    assert.equal(cal0.json.estimated, true);

    // Compact summary in GET /state
    const st0 = await httpJson(`${base}/state`);
    assert.equal(st0.status, 200);
    assert.deepEqual(st0.json.calibration, { enabled: true, cycles: 0, lastUtcMs: null });

    // POST /calibrate with explicit options
    const calRun = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ gainK: 0.3, force: true, autoEveryWeeks: 6 }),
    });
    assert.equal(calRun.status, 200);
    assert.equal(calRun.json.ok, true);
    assert.equal(calRun.json.cycle, 1);
    assert.equal(calRun.json.autoEveryWeeks, 6);
    assert.equal(calRun.json.anchorsUsed.measured, true);
    assert.equal(calRun.json.city.scope, 'city');
    assert.equal(calRun.json.nation.scope, 'nation');
    assert.equal(calRun.json.city.gainK, 0.3);
    assert.equal(calRun.json.city.forced, true);
    assert.equal(calRun.json.estimated, true);
    assertAllFiniteNumbers(calRun.json, 'calRun');

    // Toggle disabled via POST /calibrate { enabled: false }
    const dis = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    });
    assert.equal(dis.status, 200);
    assert.equal(dis.json.ok, true);
    assert.equal(dis.json.skipped, true);
    assert.equal(dis.json.enabled, false);

    // Re-enable and run one more cycle
    const reEnable = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ enabled: true, autoEveryWeeks: 4 }),
    });
    assert.equal(reEnable.status, 200);
    assert.equal(reEnable.json.cycle, 2);

    // Save checkpoint via HTTP
    const ck = await httpJson(`${base}/checkpoint`, { method: 'POST', body: '{}' });
    assert.equal(ck.status, 200);
    assert.equal(ck.json.saved, true);
  } finally {
    await srv.close();
  }

  // Restart server from checkpoint and verify calibration ledger & cycle count persisted
  const eng2 = new MacroEngine({ seed: 999 });
  const srv2 = await serveMacro(eng2, { host: '127.0.0.1', port: 0, stateDir: tmpDir, checkpointEveryS: 0 });
  try {
    const calRestored = await httpJson(`http://127.0.0.1:${srv2.port}/calibration`);
    assert.equal(calRestored.status, 200);
    assert.equal(calRestored.json.cycles, 2);
    assert.equal(calRestored.json.autoEveryWeeks, 4);
    assert.equal(calRestored.json.ledger.length, 4);
    assert.ok(Number.isFinite(calRestored.json.lastUtcMs));

    // Verify backward compatibility with legacy checkpoint omitting calibration
    const legacy = eng2.exportCheckpoint();
    delete legacy.calibration;
    const engLegacy = new MacroEngine({ seed: 1 });
    assert.equal(engLegacy.importCheckpoint(legacy), true);
    assert.equal(engLegacy.getCalibrationState().cycles, 0);
    assert.equal(engLegacy.getCalibrationState().enabled, true);
  } finally {
    await srv2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 5b. Live POST /anchors/reload hot-reload, path-traversal safety, auth check, and corrupt-file preservation
await test('MacroEngine HTTP POST /anchors/reload updates live anchors and preserves prior state on corrupt file', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-macro-reload-'));
  const tmpAnchors = path.join(tmpDir, 'kr-calibration-anchors.json');
  fs.copyFileSync(DEFAULT_ANCHORS_PATH, tmpAnchors);
  const token = 'macro-reload-test-token';

  const eng = new MacroEngine({ seed: 123, anchorsPath: tmpAnchors });
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, token, checkpointEveryS: 0 });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const authHeaders = { 'content-type': 'application/json', authorization: `Bearer ${token}` };

    // Auth guard returns 401 without token
    const unauth = await httpJson(`${base}/anchors/reload`, { method: 'POST', body: '{}' });
    assert.equal(unauth.status, 401);

    // Update temp anchors file atomically with valid new values and new CPI source period
    const nextAnchors = JSON.parse(fs.readFileSync(tmpAnchors, 'utf8'));
    nextAnchors.updatedAt = '2026-12-23';
    nextAnchors.economy.cpiYoYPct = 2.9;
    const cpiSrc = nextAnchors.economy.sources.find(s => s.metric === 'cpiYoYPct');
    if (cpiSrc) cpiSrc.period = '2026-12';
    nextAnchors.psycheAndSocial.lonelinessRate = 0.222;
    fs.writeFileSync(tmpAnchors, JSON.stringify(nextAnchors, null, 2));

    // Path-traversal field in request body must be completely ignored
    const relOk = await httpJson(`${base}/anchors/reload`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ path: '/etc/passwd', anchorsPath: '../../../etc/hosts' }),
    });
    assert.equal(relOk.status, 200);
    assert.equal(relOk.json.ok, true);
    assert.equal(relOk.json.reloaded, true);
    assert.equal(relOk.json.reloadCount, 1);
    assert.equal(relOk.json.updatedAt, '2026-12-23');
    assert.equal(relOk.json.anchorsSummary.cpiYoYPct, 2.9);
    assert.ok(relOk.json.changedFields.includes('economy.cpiYoYPct'));

    // GET /calibration and calibration ledger source text reflect reloaded anchors
    const calRun = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ gainK: 0.25 }),
    });
    assert.equal(calRun.status, 200);
    assert.equal(calRun.json.anchorsUsed.cpiYoYPct, 2.9);
    const cpiAdj = calRun.json.city.adjustments.find(a => a.metric === 'cpiYoY');
    assert.ok(cpiAdj.source.includes('2026-12'), `expected dynamic CPI period 2026-12 in: ${cpiAdj.source}`);

    const calState = await httpJson(`${base}/calibration`, { headers: authHeaders });
    assert.equal(calState.status, 200);
    assert.equal(calState.json.anchorsReloadCount, 1);
    assert.equal(calState.json.anchors.economy.cpiYoYPct, 2.9);
    assert.equal(calState.json.anchors.psycheAndSocial.lonelinessRate, 0.222);

    // Corrupt file on disk -> reload returns 400 and preserves previous valid in-memory anchors
    fs.writeFileSync(tmpAnchors, '{corrupt json');
    const relBad = await httpJson(`${base}/anchors/reload`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}',
    });
    assert.equal(relBad.status, 400);
    assert.equal(relBad.json.ok, false);
    assert.equal(relBad.json.reloaded, false);

    const calAfterBad = await httpJson(`${base}/calibration`, { headers: authHeaders });
    assert.equal(calAfterBad.status, 200);
    assert.equal(calAfterBad.json.anchors.economy.cpiYoYPct, 2.9);
    assert.equal(calAfterBad.json.anchors.updatedAt, '2026-12-23');

    // Prototype key in mobility.liveObservations -> returns HTTP 400 (never HTTP 500) and preserves prior anchors
    const protoAnchors = JSON.parse(JSON.stringify(nextAnchors));
    protoAnchors.mobility.liveObservations = {
      toString: {
        value: 100,
        agency: 'Test',
        period: '2026-12',
        reference: 'Test ref',
        measured: true,
      },
    };
    fs.writeFileSync(tmpAnchors, JSON.stringify(protoAnchors, null, 2));
    const relProto = await httpJson(`${base}/anchors/reload`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}',
    });
    assert.equal(relProto.status, 400);
    assert.equal(relProto.json.ok, false);
    assert.equal(relProto.json.reloaded, false);

    // measured: false on disk must be preserved truthfully on /anchors/reload, /calibration, and /calibrate
    const unmeasuredAnchors = JSON.parse(JSON.stringify(nextAnchors));
    unmeasuredAnchors.measured = false;
    unmeasuredAnchors.updatedAt = '2026-12-24';
    fs.writeFileSync(tmpAnchors, JSON.stringify(unmeasuredAnchors, null, 2));
    const relUnmeasured = await httpJson(`${base}/anchors/reload`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}',
    });
    assert.equal(relUnmeasured.status, 200);
    assert.equal(relUnmeasured.json.ok, true);
    assert.equal(relUnmeasured.json.measured, false);

    const calUnmeasured = await httpJson(`${base}/calibration`, { headers: authHeaders });
    assert.equal(calUnmeasured.status, 200);
    assert.equal(calUnmeasured.json.anchors.measured, false);

    const runUnmeasured = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ gainK: 0.25 }),
    });
    assert.equal(runUnmeasured.status, 200);
    assert.equal(runUnmeasured.json.anchorsUsed.measured, false);
  } finally {
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 5c. Hostile non-primitive objects, null/empty/bool coercion safety, and -0 normalization
await test('calibrateMacroState, calibrateNow, and HTTP POST /calibrate reject hostile objects and null-to-zero coercion without 500 or -0', async () => {
  const anchors = loadKoreanAnchors();
  const data = loadDefaultMacroData();
  const expectedCpi = Math.round((0.5 * anchors.economy.bokInflationTargetPct + 0.5 * anchors.economy.cpiYoYPct) * 1000) / 1000;
  const expectedUnemp = Math.round(anchors.economy.unemploymentRatePct * 1000) / 1000;

  const assertNoNegZero = (val, pfx = 'root') => {
    if (typeof val === 'number') {
      assert.equal(Object.is(val, -0), false, `unexpected -0 at ${pfx}`);
      assert.ok(Number.isFinite(val), `expected finite at ${pfx}, got ${val}`);
      return;
    }
    if (Array.isArray(val)) {
      val.forEach((v, i) => assertNoNegZero(v, `${pfx}[${i}]`));
      return;
    }
    if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) assertNoNegZero(v, `${pfx}.${k}`);
    }
  };

  const hostileToPrimitive = { [Symbol.toPrimitive]: 1 };
  const nullProto = Object.create(null);

  // Direct computeEffectiveGain with hostile / null / empty / boolean values falls back to anchor gainK
  for (const badGain of [{ toString: 1 }, hostileToPrimitive, nullProto, null, '', false, Number.NaN, Number.POSITIVE_INFINITY]) {
    const g = computeEffectiveGain({ anchors, gainK: badGain });
    assert.equal(g.gainK, anchors.assimilationDefaults.gainK);
    assertNoNegZero(g, 'computeEffectiveGain');
  }

  // Direct calibrateMacroState with hostile objects, null/empty/bool, and zero unemployment innovation (-0 check)
  for (const opts of [
    { gainK: { toString: 1 }, targetCpiYoY: { toString: 1 }, targetUnemploymentPct: { toString: 1 }, vat: { toString: 1 }, utcMs: { toString: 1 } },
    { gainK: hostileToPrimitive, targetCpiYoY: hostileToPrimitive, targetUnemploymentPct: hostileToPrimitive },
    { gainK: nullProto, targetCpiYoY: nullProto, targetUnemploymentPct: nullProto },
    { gainK: null, targetCpiYoY: null, targetUnemploymentPct: null, vat: null, utcMs: null },
    { gainK: '', targetCpiYoY: '', targetUnemploymentPct: false, vat: '' },
  ]) {
    const st = econ.initState(data.natEcon);
    const ind = econ.indicators(data.natEcon, st);
    const entry = calibrateMacroState('nation', data.natEcon, st, { ...ind, unemployment: expectedUnemp }, anchors, opts);
    assertNoNegZero(entry, 'calibrateMacroState');
    assert.equal(Object.is(st.agg, -0), false, 'econState.agg must never be -0');
    assert.equal(entry.gainK, anchors.assimilationDefaults.gainK);
    const cpiAdj = entry.adjustments.find(a => a.metric === 'cpiYoY');
    const unempAdj = entry.adjustments.find(a => a.metric === 'unemployment');
    assert.equal(cpiAdj.measured, expectedCpi, 'CPI target must preserve Korean anchor rather than coercing to 0%');
    assert.equal(unempAdj.measured, expectedUnemp, 'unemployment target must preserve Korean anchor rather than coercing to 0%');
    assert.ok(cpiAdj.source.includes('Blended anchor'), 'fallback CPI target must keep blended anchor provenance');
  }

  // Direct MacroEngine.calibrateNow and live HTTP POST /calibrate
  const eng = new MacroEngine({ seed: 2026 });
  for (const directOpts of [
    { gainK: { toString: 1 } },
    { targetCpiYoY: { toString: 1 } },
    { targetUnemploymentPct: { toString: 1 } },
    { gainK: nullProto },
    { gainK: hostileToPrimitive, targetCpiYoY: hostileToPrimitive, targetUnemploymentPct: hostileToPrimitive },
    { targetCpiYoY: null, targetUnemploymentPct: null },
  ]) {
    const res = eng.calibrateNow(directOpts);
    assert.equal(res.ok, true);
    assertNoNegZero(res, 'calibrateNow');
    assert.equal(res.city.gainK, anchors.assimilationDefaults.gainK);
    assert.equal(res.city.adjustments[0].measured, expectedCpi);
    assert.equal(res.city.adjustments[1].measured, expectedUnemp);
    assert.equal(res.nation.adjustments[0].measured, expectedCpi);
    assert.equal(res.nation.adjustments[1].measured, expectedUnemp);
  }

  const token = 'cal-hostile-tok';
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, token, checkpointEveryS: 0 });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
    for (const payload of [
      { gainK: { toString: 1 } },
      { targetCpiYoY: { toString: 1 } },
      { targetUnemploymentPct: { toString: 1 } },
      { targetCpiYoY: null, targetUnemploymentPct: null },
      { gainK: null, targetCpiYoY: '', targetUnemploymentPct: false },
    ]) {
      const r = await httpJson(`${base}/calibrate`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      assert.equal(r.status, 200, `POST /calibrate must return 200 (never 500) for ${JSON.stringify(payload)}`);
      assert.equal(r.json.ok, true);
      assert.equal(r.json.city.gainK, anchors.assimilationDefaults.gainK);
      assert.equal(r.json.city.adjustments[0].measured, expectedCpi);
      assert.equal(r.json.city.adjustments[1].measured, expectedUnemp);
      assert.equal(r.json.nation.adjustments[0].measured, expectedCpi);
      assert.equal(r.json.nation.adjustments[1].measured, expectedUnemp);
    }
  } finally {
    await srv.close();
  }

  // Direct importCheckpoint with hostile {toString:1} inside seoulEconState/natEconState must return false without throwing
  const ckptBadAgg = eng.exportCheckpoint();
  ckptBadAgg.seoulEconState.agg = { toString: 1 };
  assert.equal(eng.importCheckpoint(ckptBadAgg), false);

  const ckptBadArr = eng.exportCheckpoint();
  ckptBadArr.natEconState.E[0] = nullProto;
  assert.equal(eng.importCheckpoint(ckptBadArr), false);
});

// 5d. Regression tests for prototype/Object.entries safety, extreme target/VAT clamping, sparse arrays, hostile seed, and -0 normalization
await test('calibration summary, HTTP /calibration, extreme targets/VAT, sparse arrays, hostile seed, and -0 week/gameDay are fully hardened', async () => {
  const anchors = loadKoreanAnchors();
  const data = loadDefaultMacroData();
  const assertNoNegZero = (val, pfx = 'root') => {
    if (typeof val === 'number') {
      assert.equal(Object.is(val, -0), false, `unexpected -0 at ${pfx}`);
      assert.ok(Number.isFinite(val), `expected finite at ${pfx}, got ${val}`);
      return;
    }
    if (Array.isArray(val)) {
      val.forEach((v, i) => assertNoNegZero(v, `${pfx}[${i}]`));
      return;
    }
    if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) assertNoNegZero(v, `${pfx}.${k}`);
    }
  };

  // Defect 1A: Direct buildCalibrationSummary with forbidden scopes/metrics, null adjustments, and -0 fields
  const origEntries = Object.entries;
  const hostileLedger = [
    { scope: 'constructor', cycle: 1, week: -0, gainK: -0, adjustments: [{ metric: 'cpiYoY', innovation: 0.5 }] },
    { scope: 'toString', cycle: 2, week: 1, gainK: 0.25, adjustments: [null, 42, { metric: 'constructor', innovation: 1.0 }] },
    { scope: '__proto__', cycle: 3, week: 2, gainK: 0.25, adjustments: [{ metric: '__proto__', innovation: 0.2 }] },
    { scope: '  constructor  ', cycle: 4, week: 3, gainK: 0.25, adjustments: [{ metric: 'cpiYoY', innovation: 0.3 }] },
    {
      scope: 'city',
      cycle: 5,
      week: -0,
      gainK: -0,
      adjustments: [
        null,
        { metric: 'constructor', innovation: 9.9 },
        { metric: 'cpiYoY', measured: -0, priorEstimated: -0, posteriorEstimated: -0, innovation: -0, appliedNudge: -0, unit: '%' },
      ],
    },
  ];
  const summary = buildCalibrationSummary(hostileLedger);
  assert.equal(Object.entries, origEntries, 'Object.entries must remain intact');
  assert.equal(typeof Object.entries, 'function');
  assert.equal(Object.prototype.toString.entries, undefined, 'Object.prototype.toString must not be mutated');
  assert.equal(Object.getPrototypeOf(summary.byScope), Object.prototype);
  assert.equal(Object.getPrototypeOf(summary.meanAbsInnovation), Object.prototype);
  for (const fk of ['constructor', 'toString', '__proto__', 'prototype', 'valueOf', 'hasOwnProperty']) {
    assert.equal(Object.hasOwn(summary.byScope, fk), false, `byScope must not contain ${fk}`);
    assert.equal(Object.hasOwn(summary.meanAbsInnovation, fk), false, `meanAbsInnovation must not contain ${fk}`);
  }
  assert.equal(summary.totalEntries, 1);
  assert.equal(summary.byScope.city.entries, 1);
  assert.equal(summary.byScope.city.latestAdjustments.length, 1);
  assertNoNegZero(summary, 'buildCalibrationSummary');

  // Defect 1B: Live HTTP GET /calibration and GET /state after importing checkpoint with scope: 'constructor'
  const engProto = new MacroEngine({ seed: 2026 });
  const ckProto = engProto.exportCheckpoint();
  ckProto.calibration.ledger = [
    { scope: 'constructor', cycle: 1, week: 1, gainK: 0.25, adjustments: [{ metric: 'cpiYoY', innovation: 0.5 }] },
    {
      scope: 'city',
      cycle: 2,
      week: -0,
      gainK: 0.25,
      adjustments: [null, { metric: 'constructor', innovation: 1.0 }, { metric: 'cpiYoY', measured: 2.35, innovation: -0 }],
    },
  ];
  assert.equal(engProto.importCheckpoint(ckProto), true);
  assert.equal(engProto.getCalibrationState().ledger.length, 1);
  assert.equal(engProto.getCalibrationState().ledger[0].scope, 'city');
  assert.equal(engProto.getCalibrationState().ledger[0].adjustments.length, 1);

  const srvProto = await serveMacro(engProto, { host: '127.0.0.1', port: 0, token: 'proto-tok', checkpointEveryS: 0 });
  try {
    const base = `http://127.0.0.1:${srvProto.port}`;
    const hdrs = { authorization: 'Bearer proto-tok', 'content-type': 'application/json' };
    const rCal = await httpJson(`${base}/calibration`, { headers: hdrs });
    assert.equal(rCal.status, 200);
    assert.equal(rCal.json.ok, true);
    assert.equal(Object.entries, origEntries, 'Object.entries must remain intact after GET /calibration');
    const rState = await httpJson(`${base}/state`, { headers: hdrs });
    assert.equal(rState.status, 200);
    assert.equal(typeof rState.json.week, 'number');
    assert.ok(rState.json.calibration && typeof rState.json.calibration.cycles === 'number');

    // Defect 2: Extreme finite targets over live HTTP POST /calibrate (never Infinity/null or negative priceLevel)
    for (const body of [
      { targetCpiYoY: 1e308, force: true },
      { targetCpiYoY: -1e308, force: true },
      { targetCpiYoY: -500, force: true },
      { targetUnemploymentPct: 1e308, force: true },
      { targetUnemploymentPct: -1e308, force: true },
    ]) {
      const rExt = await httpJson(`${base}/calibrate`, {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify(body),
      });
      assert.equal(rExt.status, 200, `POST /calibrate must return 200 for ${JSON.stringify(body)}`);
      assert.equal(rExt.json.ok, true);
      for (const scopeKey of ['city', 'nation']) {
        const entry = rExt.json[scopeKey];
        for (const adj of entry.adjustments) {
          assert.equal(typeof adj.measured, 'number', `${scopeKey}.${adj.metric}.measured must be numeric, not null`);
          assert.equal(typeof adj.innovation, 'number', `${scopeKey}.${adj.metric}.innovation must be numeric, not null`);
          assert.ok(Number.isFinite(adj.measured), `${scopeKey}.${adj.metric}.measured must be finite`);
          assert.ok(Number.isFinite(adj.innovation), `${scopeKey}.${adj.metric}.innovation must be finite`);
        }
        const cpiAdj = entry.adjustments.find(a => a.metric === 'cpiYoY');
        const unempAdj = entry.adjustments.find(a => a.metric === 'unemployment');
        const priceAdj = entry.adjustments.find(a => a.metric === 'priceLevel');
        assert.ok(cpiAdj.measured >= -50 && cpiAdj.measured <= 100, `cpiYoY target out of clamp: ${cpiAdj.measured}`);
        assert.ok(unempAdj.measured >= 0 && unempAdj.measured <= 50, `unemployment target out of clamp: ${unempAdj.measured}`);
        assert.ok(priceAdj.measured > 0, `priceLevel target must stay positive, got ${priceAdj.measured}`);
      }
    }
  } finally {
    await srvProto.close();
  }

  // Defect 2B: Direct calibrateMacroState with extreme VAT override (1e308 / -5) keeps econState.cpi positive and finite
  for (const badVat of [1e308, -5, -1e308]) {
    const stVat = econ.initState(data.natEcon);
    const entryVat = calibrateMacroState('nation', data.natEcon, stVat, null, anchors, {
      targetCpiYoY: 1e308,
      targetUnemploymentPct: 1e308,
      vat: badVat,
      force: true,
    });
    assertNoNegZero(entryVat, `calibrateMacroState vat=${badVat}`);
    assert.ok(Number.isFinite(stVat.cpi) && stVat.cpi > 0.2 && stVat.cpi < 10, `econState.cpi corrupted: ${stVat.cpi}`);
  }

  // Defect 3: Sparse arrays in restoreEconState / opinionX, hostile seed, and -0 week/gameDay
  const engCk = new MacroEngine({ seed: 2026 });
  engCk.stepWeek(1);

  // Sparse array in seoulEconState.E must be rejected cleanly with zero NaN
  const ckSparseSeoul = engCk.exportCheckpoint();
  ckSparseSeoul.seoulEconState.E = new Array(ckSparseSeoul.seoulEconState.E.length);
  assert.equal(engCk.importCheckpoint(ckSparseSeoul), false, 'sparse seoulEconState.E must be rejected');
  assert.equal(Number.isNaN(engCk.seoulEconState.E[0]), false);

  // Sparse array in natEconState.hist must be rejected cleanly
  const ckSparseHist = engCk.exportCheckpoint();
  ckSparseHist.natEconState.hist = new Array(52);
  assert.equal(engCk.importCheckpoint(ckSparseHist), false, 'sparse natEconState.hist must be rejected');

  // Sparse array in opinionX must be ignored without NaN
  const ckSparseOp = engCk.exportCheckpoint();
  ckSparseOp.opinionX.tax = new Array(ckSparseOp.opinionX.tax.length);
  assert.equal(engCk.importCheckpoint(ckSparseOp), true);
  assert.ok(engCk.opinionCohort.x.tax.every(v => Number.isFinite(v)), 'opinionX must remain finite after sparse import');

  // Hostile seed ({ toString: 1 } and Object.create(null)) must not throw TypeError
  for (const hostileSeed of [{ toString: 1 }, Object.create(null), '   ', Number.NaN, Number.POSITIVE_INFINITY]) {
    const ckHostileSeed = engCk.exportCheckpoint();
    ckHostileSeed.seed = hostileSeed;
    assert.equal(engCk.importCheckpoint(ckHostileSeed), true);
    assert.equal(engCk.seed, 2026, 'hostile seed must fall back cleanly to existing valid seed');
  }

  // -0 week / gameDay / econ week must be normalized to +0
  const ckNegZero = engCk.exportCheckpoint();
  ckNegZero.week = -0;
  ckNegZero.gameDay = -0;
  ckNegZero.seoulEconState.week = -0;
  ckNegZero.natEconState.week = -0;
  assert.equal(engCk.importCheckpoint(ckNegZero), true);
  const stAfterNegZero = engCk.getState();
  assert.equal(Object.is(stAfterNegZero.week, 0), true, 'getState().week must not leak -0');
  assert.equal(Object.is(stAfterNegZero.gameDay, 0), true, 'getState().gameDay must not leak -0');
  assert.equal(Object.is(stAfterNegZero.city.economy.week, 0), true, 'city.economy.week must not leak -0');
  assert.equal(Object.is(stAfterNegZero.nation.economy.week, 0), true, 'nation.economy.week must not leak -0');

  // Iter 6 Fix 1: Getter TOCTOU traps in restoreEconState and importCheckpoint must read each property/element ONCE
  const engToctou = new MacroEngine({ seed: 2026 });
  engToctou.stepWeek(2);
  const ckElemTrap = engToctou.exportCheckpoint();
  let elemReads = 0;
  Object.defineProperty(ckElemTrap.seoulEconState.E, 0, {
    configurable: true,
    enumerable: true,
    get() {
      elemReads += 1;
      return elemReads === 1 ? 100 : Number.NaN;
    },
  });
  assert.equal(engToctou.importCheckpoint(ckElemTrap), true);
  assert.equal(elemReads, 1, 'restoreEconState must read E[0] exactly once');
  assert.equal(engToctou.seoulEconState.E[0], 100);
  assert.ok(Number.isFinite(engToctou.getState().city.economy.employment));

  const ckPropTrap = engToctou.exportCheckpoint();
  const validE = ckPropTrap.seoulEconState.E.slice();
  const nanE = new Array(validE.length).fill(Number.NaN);
  let propReads = 0;
  Object.defineProperty(ckPropTrap.seoulEconState, 'E', {
    configurable: true,
    enumerable: true,
    get() {
      propReads += 1;
      return propReads === 1 ? validE : nanE;
    },
  });
  let seoulWeekReads = 0;
  Object.defineProperty(ckPropTrap.seoulEconState, 'week', {
    configurable: true,
    enumerable: true,
    get() {
      seoulWeekReads += 1;
      return seoulWeekReads === 1 ? 2 : Number.NaN;
    },
  });
  let topWeekReads = 0;
  Object.defineProperty(ckPropTrap, 'week', {
    configurable: true,
    enumerable: true,
    get() {
      topWeekReads += 1;
      return topWeekReads === 1 ? 2 : -99;
    },
  });
  let topDayReads = 0;
  Object.defineProperty(ckPropTrap, 'gameDay', {
    configurable: true,
    enumerable: true,
    get() {
      topDayReads += 1;
      return topDayReads === 1 ? 14 : -99;
    },
  });
  assert.equal(engToctou.importCheckpoint(ckPropTrap), true);
  assert.equal(propReads, 1, 'restoreEconState must read raw.E exactly once');
  assert.equal(seoulWeekReads, 1, 'restoreEconState must read raw.week exactly once');
  assert.equal(topWeekReads, 1, 'importCheckpoint must read data.week exactly once');
  assert.equal(topDayReads, 1, 'importCheckpoint must read data.gameDay exactly once');
  assert.equal(engToctou.week, 2);
  assert.equal(engToctou.gameDay, 14);
  assert.equal(engToctou.seoulEconState.week, 2);
  assert.ok(Number.isFinite(engToctou.seoulEconState.E[0]));

  // Iter 6 Fix 6: computePostStratWeights must filter forbidden prototype keys and use null-proto accumulators
  const hostileObs = JSON.parse('{"__proto__": 10, "constructor": 0, "toString": 5, "a": 5}');
  const hostileTgt = JSON.parse('{"__proto__": 0.5, "constructor": 0.5, "a": 1}');
  const psRes = computePostStratWeights(hostileObs, hostileTgt);
  assert.equal(psRes.weightedMean, 1);
  assert.equal(psRes.weights.a, 1);
  for (const fk of ['__proto__', 'constructor', 'toString', 'prototype', 'valueOf', 'hasOwnProperty']) {
    assert.equal(Object.hasOwn(psRes.weights, fk), false, `weights must not contain ${fk}`);
    assert.equal(Object.hasOwn(psRes.observedShares, fk), false, `observedShares must not contain ${fk}`);
    assert.equal(Object.hasOwn(psRes.targetShares, fk), false, `targetShares must not contain ${fk}`);
  }
});

// 6. Punctuation hygiene check across all 4 owned files and live JSON outputs
await test('zero banned punctuation (U+2013, U+2014, U+00B7) across all 4 files and outputs', () => {
  const banned = [0x2013, 0x2014, 0x00b7].map(c => String.fromCharCode(c));
  const files = [
    DEFAULT_ANCHORS_PATH,
    path.join(ROOT, 'research/seoulsim/korean-calibrator.mjs'),
    path.join(ROOT, 'research/seoulsim/macro-service.mjs'),
    path.join(ROOT, 'tests/korean-calibrator.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    for (const ch of banned) {
      assert.ok(!content.includes(ch), `banned char U+${ch.charCodeAt(0).toString(16)} found in ${path.basename(f)}`);
    }
  }

  const eng = new MacroEngine({ seed: 77 });
  const calRes = eng.calibrateNow({ gainK: 0.25 });
  const calState = eng.getCalibrationState();
  const payload = JSON.stringify({ calRes, calState });
  for (const ch of banned) {
    assert.ok(!payload.includes(ch), `banned char U+${ch.charCodeAt(0).toString(16)} found in calibration JSON output`);
  }
});

console.log(`korean-calibrator tests passed: ${passed}/${passed}`);
