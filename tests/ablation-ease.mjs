#!/usr/bin/env node
// Round 11 Wave 3 Test Suite:
//   1. Deterministic EASE manifest & configHash repeatability, zero -0, strict measured vs estimated separation
//   2. Fast 3-seed Mechanism Ablation Matrix verifying all 5 Li & Tao (2026) negative controls
//   3. Zero-leakage rolling walk-forward out-of-sample calibration skill (horizon=4)
//   4. Hostile option & CLI coercion safety (non-coercible objects, NaN, Infinity, unsafe ints, __proto__)
//   5. Isolated docker/Dockerfile.rtx5080 COPY-tree LIVE 3-service boot test (macro + mind + backbone)
//   6. Zero banned punctuation (U+2013, U+2014, U+00B7) across all Wave 3 files and outputs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  EASE_BENCH_VERSION,
  DEFAULT_SEEDS,
  ABLATION_ARMS,
  EASE_DISCLAIMER,
  computeEaseConfigHash,
  runAblationBenchmark,
  runWalkForwardSkill,
} from '../scripts/bench-ablation-ease.mjs';
import { runBenchmark } from '../scripts/bench-background-sim.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

let passed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    throw err;
  }
}

function assertAllFiniteAndNoNegZero(obj, loc = 'root') {
  if (typeof obj === 'number') {
    assert.ok(Number.isFinite(obj), `non-finite number at ${loc}: ${obj}`);
    assert.ok(!Object.is(obj, -0), `negative zero (-0) at ${loc}`);
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      assertAllFiniteAndNoNegZero(obj[i], `${loc}[${i}]`);
    }
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      assertAllFiniteAndNoNegZero(v, `${loc}.${k}`);
    }
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function reqJson(url, opts = {}, timeoutMs = 15000) {
  const headers = { connection: 'close', ...(opts.headers || {}) };
  const boundedTimeout = Math.max(1000, Math.min(30000, Math.floor(Number.isFinite(timeoutMs) ? timeoutMs : 15000)));
  const res = await fetch(url, {
    ...opts,
    headers,
    signal: AbortSignal.timeout(boundedTimeout),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function waitForHttp(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, {
        headers: { connection: 'close' },
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}: ${lastErr?.message || 'unknown'}`);
}

function stopChildGracefully(child, timeoutMs = 4000) {
  return new Promise(resolve => {
    if (!child || child.exitCode !== null) {
      resolve(child?.exitCode ?? 0);
      return;
    }
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve(-1);
    }, timeoutMs);
    child.once('exit', code => {
      clearTimeout(timer);
      resolve(code ?? 0);
    });
    try {
      if (child.stdin && !child.stdin.destroyed) child.stdin.end();
    } catch {}
    setTimeout(() => {
      if (child.exitCode === null) {
        try { child.kill('SIGTERM'); } catch {}
      }
    }, 600);
  });
}

await test('1. Deterministic EASE manifest, configHash repeatability, zero -0, and measured vs estimated separation', async () => {
  assert.equal(typeof EASE_BENCH_VERSION, 'string');
  assert.deepEqual(DEFAULT_SEEDS, [2026, 2027, 2028]);
  assert.equal(ABLATION_ARMS.length, 6);
  assert.ok(EASE_DISCLAIMER.includes('estimated: true'));

  // Canonical key-order invariance, -0 normalization, cycle/getter/Date safety
  const h1 = computeEaseConfigHash({ z: 1, a: { c: 3, b: -0, u: undefined } });
  const h2 = computeEaseConfigHash({ a: { b: 0, c: 3 }, z: 1 });
  assert.match(h1, /^[0-9a-f]{16}$/);
  assert.equal(h1, h2, 'computeEaseConfigHash must be invariant to key order and -0');

  const circObj = { a: 1 };
  circObj.self = circObj;
  assert.match(computeEaseConfigHash(circObj), /^[0-9a-f]{16}$/);

  const circArr = [1];
  circArr.push(circArr);
  assert.match(computeEaseConfigHash(circArr), /^[0-9a-f]{16}$/);

  const sharedLeaf = { x: 1 };
  assert.equal(
    computeEaseConfigHash({ a: sharedLeaf, b: sharedLeaf }),
    computeEaseConfigHash({ a: { x: 1 }, b: { x: 1 } }),
    'shared non-circular DAG references must hash deterministically',
  );

  const throwingObj = { ok: 1 };
  Object.defineProperty(throwingObj, 'boom', {
    enumerable: true,
    get() { throw new Error('getter boom'); },
  });
  assert.equal(
    computeEaseConfigHash(throwingObj),
    computeEaseConfigHash({ boom: null, ok: 1 }),
    'throwing enumerable getter must degrade to null without throwing',
  );

  let deep = { v: 1 };
  for (let i = 0; i < 80; i++) deep = { next: deep };
  assert.match(computeEaseConfigHash(deep), /^[0-9a-f]{16}$/);

  const d1 = computeEaseConfigHash({ ts: new Date('2026-01-01T00:00:00.000Z') });
  const d2 = computeEaseConfigHash({ ts: new Date('2026-12-31T00:00:00.000Z') });
  const dInvalid = computeEaseConfigHash({ ts: new Date(NaN) });
  assert.notEqual(d1, d2, 'distinct Dates must hash distinctly');
  assert.equal(dInvalid, computeEaseConfigHash({ ts: null }), 'invalid Date must normalize to null');

  const r1 = await runAblationBenchmark({ seeds: [2026, 2027], weeks: 8, minds: 24, horizon: 2 });
  const r2 = await runAblationBenchmark({ seeds: [2026, 2027], weeks: 8, minds: 24, horizon: 2 });

  assertAllFiniteAndNoNegZero(r1, 'ablation_r1');
  assertAllFiniteAndNoNegZero(r2, 'ablation_r2');
  assert.equal(r1.ok, true);
  assert.equal(r1.estimated, true);
  assert.equal(r1.manifest.schema, 'koop-ease-ablation-manifest/1');
  assert.equal(r1.manifest.configHash, r2.manifest.configHash, 'identical configs must yield identical configHash');
  assert.deepEqual(r1.manifest.ease, r2.manifest.ease);
  assert.deepEqual(r1.manifest.seeds, [2026, 2027]);
  assert.ok(r1.manifest.ease.environment && r1.manifest.ease.agents && r1.manifest.ease.simulationEngine && r1.manifest.ease.evaluation);
  assert.equal(r1.manifest.measuredVsEstimated.allSimulationOutputsEstimated, true);
  assert.ok(r1.manifest.measuredVsEstimated.measuredReferenceCount >= 8);

  // Strict measured vs estimated separation
  assert.equal(r1.measuredReferences.cpiYoYPct.measured, true);
  assert.equal(r1.measuredReferences.dailyContactsMean.measured, true);
  assert.equal(r1.measuredReferences.unemploymentAnchorPct.measured, false);
  assert.equal(r1.measuredReferences.contactLayerBaseline.measured, false);
  assert.equal(r1.ablationMatrix.estimated, true);
  assert.equal(r1.walkForward.estimated, true);

  // Repeatability of arm summaries and walk-forward metrics across identical runs
  assert.deepEqual(
    r1.ablationMatrix.arms.map(a => a.summary),
    r2.ablationMatrix.arms.map(a => a.summary),
    'arm summaries must be deterministic across repeated runs',
  );
  assert.deepEqual(r1.walkForward.pooled, r2.walkForward.pooled, 'walk-forward pooled metrics must be deterministic');
});

await test('2. Fast 3-seed Mechanism Ablation Matrix passes all 5 Li & Tao (2026) negative controls', async () => {
  const res = await runAblationBenchmark({ seeds: [2026, 2027, 2028], weeks: 12, minds: 36, horizon: 4 });
  assertAllFiniteAndNoNegZero(res, 'ablation_3seed');

  const { arms, negativeControls, allNegativeControlsPassed } = res.ablationMatrix;
  assert.equal(arms.length, 6);
  assert.equal(negativeControls.length, 5);
  assert.equal(allNegativeControlsPassed, true, `negative controls failed: ${JSON.stringify(negativeControls)}`);

  const byId = Object.fromEntries(arms.map(a => [a.arm, a]));
  for (const armId of ABLATION_ARMS) {
    assert.ok(byId[armId], `missing arm ${armId}`);
    assert.equal(byId[armId].perSeed.length, 3);
    assert.equal(byId[armId].estimated, true);
  }

  // Verify every single negative-control invariant explicitly
  assert.ok(byId.full_stack.summary.macroCpiMae.mean < byId.no_kalman.summary.macroCpiMae.mean);
  assert.ok(byId.full_stack.summary.macroUnempMae.mean < byId.no_kalman.summary.macroUnempMae.mean);

  assert.ok(byId.full_stack.summary.minOpinionSd.mean >= 0.18, 'full_stack must protect minOpinionSd >= 0.18');
  assert.equal(byId.full_stack.summary.modeCollapseHighRate.mean, 0, 'full_stack must resolve high modeCollapseRisk');
  assert.ok(byId.no_variance_floor.summary.minOpinionSd.mean < 0.18, 'no_variance_floor must show mode collapse below 0.18');
  assert.ok(byId.no_variance_floor.summary.modeCollapseHighRate.mean > 0);

  assert.ok(byId.full_stack.summary.contactsAbsErr.mean < byId.no_contact_calib.summary.contactsAbsErr.mean);
  assert.ok(byId.full_stack.summary.contactsTvd.mean < byId.no_contact_calib.summary.contactsTvd.mean);

  assert.ok(byId.full_stack.summary.newsSpreads.mean > 0);
  assert.ok(byId.full_stack.summary.opinionUpdates.mean > 0);
  assert.ok(byId.full_stack.summary.normSpreadCount.mean > 0);
  assert.equal(byId.no_dialogue_or_norms.summary.newsSpreads.mean, 0);
  assert.equal(byId.no_dialogue_or_norms.summary.opinionUpdates.mean, 0);
  assert.equal(byId.no_dialogue_or_norms.summary.normSpreadCount.mean, 0);

  assert.ok(byId.full_stack.summary.reflectionL1Total.mean > 0);
  assert.ok(byId.full_stack.summary.reflectionL2Total.mean > 0);
  assert.equal(byId.no_reflection_tree.summary.reflectionL1Total.mean, 0);
  assert.equal(byId.no_reflection_tree.summary.reflectionL2Total.mean, 0);

  // Shock-driven PIANO replans fire even without reflections, and reflection-driven replans add on top in full_stack
  assert.ok(byId.no_reflection_tree.summary.replanCount.mean > 0, 'shock replans must fire in no_reflection_tree');
  assert.ok(byId.full_stack.summary.replanCount.mean > byId.no_reflection_tree.summary.replanCount.mean, 'full_stack must add reflection-triggered replans');

  // Also verify synchronous bench-background-sim Wave 1 & Wave 2 additions
  const syncBench = runBenchmark({ weeks: 12, minds: 40, seed: 2026 });
  assertAllFiniteAndNoNegZero(syncBench, 'sync_bench');
  assert.ok(syncBench.mindAndContactsComparison.calibrated.minOpinionSd >= 0.18);
  assert.notEqual(syncBench.mindAndContactsComparison.calibrated.modeCollapseRisk, 'high');
  assert.ok(syncBench.cognitionSummary.replanCount > 0);
  assert.ok(syncBench.cognitionSummary.normSpreadCount > 0);
  assert.equal(syncBench.socialProblemsAndAdvisor.policyAdvisor.liveMutated, false);
  assert.ok(syncBench.socialProblemsAndAdvisor.policyAdvisor.paretoFrontierCount >= 1);
  assert.ok(syncBench.socialProblemsAndAdvisor.policyAdvisor.candidatesEvaluated >= 5);
});

await test('3. Rolling walk-forward out-of-sample calibration skill (horizon=4, zero leakage)', () => {
  const wf = runWalkForwardSkill({ seeds: [2026, 2027, 2028], weeks: 24, horizon: 4 });
  assertAllFiniteAndNoNegZero(wf, 'walk_forward');
  assert.equal(wf.ok, true);
  assert.equal(wf.estimated, true);
  assert.equal(wf.forecastTwinCalibrationCycles, 0, 'forecast twins must perform 0 calibration cycles');
  assert.equal(wf.zeroLeakageVerified, true);
  assert.equal(wf.config.originsPerSeed, 5);
  assert.equal(wf.config.totalForecastPoints, 60);
  assert.equal(wf.byHorizon.length, 4);

  assert.ok(wf.pooled.cpi.calMae.mean < wf.pooled.cpi.uncalMae.mean, 'calibrated CPI OOS MAE must beat uncalibrated');
  assert.ok(wf.pooled.cpi.calRmse.mean < wf.pooled.cpi.uncalRmse.mean, 'calibrated CPI OOS RMSE must beat uncalibrated');
  assert.ok(wf.pooled.cpi.maeSkillScore.mean > 0, 'CPI MAE skill score must be positive');
  assert.ok(wf.pooled.cpi.rmseSkillScore.mean > 0, 'CPI RMSE skill score must be positive');

  assert.ok(wf.pooled.unemployment.calMae.mean < wf.pooled.unemployment.uncalMae.mean, 'calibrated Unemp OOS MAE must beat uncalibrated');
  assert.ok(wf.pooled.unemployment.calRmse.mean < wf.pooled.unemployment.uncalRmse.mean, 'calibrated Unemp OOS RMSE must beat uncalibrated');
  assert.ok(wf.pooled.unemployment.maeSkillScore.mean > 0, 'Unemp MAE skill score must be positive');
  assert.ok(wf.pooled.unemployment.rmseSkillScore.mean > 0, 'Unemp RMSE skill score must be positive');
});

await test('4. Hostile option coercion stays finite, clamped, and safe without throwing', async () => {
  const hostileOpts = {
    seeds: [{ toString: 1 }, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 100, '__proto__', '2026', 2026],
    weeks: { toString: 1 },
    minds: NaN,
    horizon: 999,
  };
  const wfHostile = runWalkForwardSkill(hostileOpts);
  assertAllFiniteAndNoNegZero(wfHostile, 'wf_hostile');
  assert.equal(wfHostile.ok, true);
  assert.deepEqual(wfHostile.config.seeds, [2026]);
  assert.equal(wfHostile.config.weeks, 24);
  assert.equal(wfHostile.config.horizon, 12);
  assert.equal(wfHostile.forecastTwinCalibrationCycles, 0);

  const wfEmptySeeds = runWalkForwardSkill({
    seeds: [],
    weeks: 4,
    horizon: 99,
  });
  assertAllFiniteAndNoNegZero(wfEmptySeeds, 'wf_empty_seeds');
  assert.deepEqual(wfEmptySeeds.config.seeds, [2026, 2027, 2028]);
  assert.equal(wfEmptySeeds.config.weeks, 8);
  assert.equal(wfEmptySeeds.config.horizon, 4);

  const abHostile = await runAblationBenchmark({
    seeds: [{ valueOf: 1 }, 'not-a-number', 2029],
    weeks: 1,
    minds: 1,
    horizon: Infinity,
  });
  assertAllFiniteAndNoNegZero(abHostile, 'ab_hostile');
  assert.equal(abHostile.ok, true);
  assert.deepEqual(abHostile.manifest.seeds, [2029]);
  assert.equal(abHostile.manifest.ease.environment.weeks, 8);
  assert.equal(abHostile.manifest.ease.agents.minds, 24);
  assert.equal(abHostile.walkForward.config.horizon, 4);

  // runBenchmark hardening: -0 seed, inherited prototype properties, and array rejection
  const rNegZero = runBenchmark({ weeks: 4, minds: 16, seed: -0 });
  assertAllFiniteAndNoNegZero(rNegZero, 'bench_neg_zero');
  assert.equal(rNegZero.config.seed, 0);
  assert.ok(!Object.is(rNegZero.config.seed, -0), 'seed: -0 must normalize to +0');

  const rNegZeroStr = runBenchmark({ weeks: 4, minds: 16, seed: '-0' });
  assertAllFiniteAndNoNegZero(rNegZeroStr, 'bench_neg_zero_str');
  assert.equal(rNegZeroStr.config.seed, 0);
  assert.ok(!Object.is(rNegZeroStr.config.seed, -0), 'seed: "-0" must normalize to +0');

  const protoOpts = Object.create({ weeks: 6, minds: 20, seed: 9999 });
  protoOpts.weeks = 4;
  protoOpts.minds = 16;
  const rProtoPartial = runBenchmark(protoOpts);
  assert.equal(rProtoPartial.config.weeks, 4);
  assert.equal(rProtoPartial.config.minds, 16);
  assert.equal(rProtoPartial.config.seed, 2026, 'inherited seed property must be ignored');

  const rProtoAll = runBenchmark(Object.create({ weeks: 6, minds: 20, seed: 9999 }));
  assert.equal(rProtoAll.config.weeks, 24, 'inherited weeks property must fall back to default 24');
  assert.equal(rProtoAll.config.minds, 120, 'inherited minds property must fall back to default 120');
  assert.equal(rProtoAll.config.seed, 2026, 'inherited seed property must fall back to default 2026');

  const rArr = runBenchmark([1, 2, 3]);
  assert.equal(rArr.config.weeks, 24, 'array opts must fall back to default weeks');
  assert.equal(rArr.config.minds, 120, 'array opts must fall back to default minds');
  assert.equal(rArr.config.seed, 2026, 'array opts must fall back to default seed');

  // Extreme safe-integer seed completes cleanly without precision collapse
  const abMaxSafe = await runAblationBenchmark({
    seeds: [Number.MAX_SAFE_INTEGER],
    weeks: 8,
    minds: 24,
    horizon: 2,
  });
  assertAllFiniteAndNoNegZero(abMaxSafe, 'ab_max_safe_seed');
  assert.equal(abMaxSafe.ok, true);
  assert.equal(abMaxSafe.ablationMatrix.allNegativeControlsPassed, true);

  // CLI flag parsers must not swallow subsequent --flags (e.g. --weeks --json) while preserving negative numbers
  const cliAblationRaw = execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts/bench-ablation-ease.mjs'), '--seeds', '2026', '--minds', '24', '--weeks', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8', timeout: 30000 },
  );
  const cliAblationJson = JSON.parse(cliAblationRaw);
  assert.equal(cliAblationJson.ok, true);
  assert.equal(cliAblationJson.manifest.ease.environment.weeks, 24);
  assert.equal(cliAblationJson.manifest.ease.agents.minds, 24);
  assert.deepEqual(cliAblationJson.manifest.seeds, [2026]);

  const cliBenchRaw = execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts/bench-background-sim.mjs'), '--minds', '16', '--weeks', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8', timeout: 30000 },
  );
  const cliBenchJson = JSON.parse(cliBenchRaw);
  assert.equal(cliBenchJson.config.weeks, 24);
  assert.equal(cliBenchJson.config.minds, 16);
  assert.equal(cliBenchJson.config.seed, 2026);

  const cliBenchNegRaw = execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts/bench-background-sim.mjs'), '--weeks', '-99', '--minds', '0', '--seed', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8', timeout: 30000 },
  );
  const cliBenchNegJson = JSON.parse(cliBenchNegRaw);
  assert.equal(cliBenchNegJson.config.weeks, 4, 'negative --weeks value must still be parsed and clamped');
  assert.equal(cliBenchNegJson.config.minds, 16);
  assert.equal(cliBenchNegJson.config.seed, 2026);
});

await test('5. Isolated Dockerfile.rtx5080 COPY-tree live 3-service boot test (macro + mind + backbone)', async () => {
  const dockerfilePath = path.join(REPO_ROOT, 'docker/Dockerfile.rtx5080');
  const dfText = fs.readFileSync(dockerfilePath, 'utf8');
  const copyPairs = [];
  for (const line of dfText.split(/\r?\n/)) {
    const m = /^COPY\s+(\S+)\s+(\S+)/.exec(line.trim());
    if (m) copyPairs.push([m[1], m[2]]);
  }
  assert.ok(copyPairs.length >= 46, `expected >= 46 COPY lines in Dockerfile.rtx5080, got ${copyPairs.length}`);
  const copySrcs = new Set(copyPairs.map(([s]) => s));
  for (const reqPath of [
    'research/seoulsim/housing-credit-live.mjs',
    'research/seoulsim/transit-logistics-live.mjs',
    'public/data/seoul-metro-hours.json',
    'public/data/port-freight.json',
  ]) {
    assert.ok(copySrcs.has(reqPath), `Dockerfile.rtx5080 missing required COPY line for ${reqPath}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-r11-docker-live-'));
  fs.chmodSync(tmpDir, 0o700);
  const stateDir = path.join(tmpDir, '.cache', 'state');
  fs.mkdirSync(stateDir, { recursive: true });

  const procs = [];
  const stderrLogs = [];
  const token = 'r11-docker-live-token';

  try {
    for (const [srcRel, dstRel] of copyPairs) {
      const srcAbs = path.join(REPO_ROOT, srcRel);
      const dstAbs = path.join(tmpDir, dstRel);
      assert.ok(fs.existsSync(srcAbs), `Dockerfile COPY source missing: ${srcRel}`);
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fs.cpSync(srcAbs, dstAbs, { recursive: true });
    }

    // Verify scripts/refresh-kr-stats-anchors.mjs --check inside isolated COPY tree
    execFileSync(process.execPath, [path.join(tmpDir, 'scripts/refresh-kr-stats-anchors.mjs'), '--check'], {
      cwd: tmpDir,
      stdio: 'pipe',
      timeout: 10000,
    });

    const macroPort = await getFreePort();
    const mindPort = await getFreePort();
    const backbonePort = await getFreePort();
    const macroUrl = `http://127.0.0.1:${macroPort}`;
    const mindUrl = `http://127.0.0.1:${mindPort}`;
    const backboneUrl = `http://127.0.0.1:${backbonePort}`;
    const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const pyEnv = { ...process.env, PYTHONPATH: path.join(tmpDir, 'research') };

    const spawnInTmp = (label, cmd, args, env = pyEnv) => {
      const p = spawn(cmd, args, {
        cwd: tmpDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        env,
      });
      p.stderr.on('data', d => stderrLogs.push(`[${label}] ${d.toString('utf8').trim()}`));
      procs.push(p);
      return p;
    };

    // 1. Live macro-service.mjs
    spawnInTmp('macro', process.execPath, [
      'research/seoulsim/macro-service.mjs',
      '--host', '127.0.0.1',
      '--port', String(macroPort),
      '--seed', '2026',
      '--token', token,
      '--state-dir', stateDir,
      '--checkpoint-every', '60',
      '--stop-on-stdin-close',
    ]);
    await waitForHttp(`${macroUrl}/healthz`, 10000);

    // 2. Live mind-service.mjs
    spawnInTmp('mind', process.execPath, [
      'research/seoulsim/society/mind-service.mjs',
      '--port', String(mindPort),
      '--brain', 'rule',
      '--state-file', path.join(stateDir, 'minds-cold.jsonl'),
      '--checkpoint-every', '60',
      '--stop-on-stdin-close',
    ]);
    await waitForHttp(`${mindUrl}/healthz`, 10000);

    // Seed 4 promoted minds so /api/cognition & /api/audit have live samples
    const seedTick = await reqJson(`${mindUrl}/tick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        t: 10,
        ids: ['dk0', 'dk1', 'dk2', 'dk3'],
        profiles: {
          dk0: { name: '김민준', age: 32, job: '회사원', region: '서울/강남구', fz: 1 },
          dk1: { name: '이서연', age: 67, job: '은퇴', region: '서울/종로구', fz: 1 },
          dk2: { name: '박도윤', age: 42, job: '자영업', region: '서울/마포구', fz: 3 },
          dk3: { name: '최지우', age: 24, job: '학생', region: '서울/서초구', fz: 2 },
        },
      }),
    });
    assert.equal(seedTick.status, 200);

    // 3. Live backbone.py
    spawnInTmp('backbone', 'python3', [
      'research/nationsim/backbone.py',
      '--profile', 'rtx5080-dev',
      '--backend', 'numpy',
      '--synthetic', '4x4',
      '--agents', '2000',
      '--host', '127.0.0.1',
      '--port', String(backbonePort),
      '--token', token,
      '--minds', mindUrl,
      '--macro', macroUrl,
      '--macro-every', '1',
      '--social-every', '1',
      '--audit-every', '2',
      '--calibrate-every', '2',
      '--panel-every', '2',
      '--state-dir', stateDir,
      '--checkpoint-every', '60',
      '--stop-on-stdin-close',
    ]);
    await waitForHttp(`${backboneUrl}/healthz`, 15000);

    let ready = false;
    for (let i = 0; i < 30; i++) {
      const h = await reqJson(`${backboneUrl}/healthz`);
      if (h.status === 200 && h.data.macro_connected && h.data.audit_status) {
        ready = true;
        break;
      }
      await new Promise(r => setTimeout(r, 150));
    }
    assert.equal(ready, true, `isolated Docker backbone failed to sync: ${stderrLogs.slice(-8).join('\n')}`);

    // Exercise all required live endpoints inside the isolated Docker tree
    const health = await reqJson(`${backboneUrl}/healthz`);
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const cogRes = await reqJson(`${backboneUrl}/api/cognition`, { headers: authHeaders });
    assert.equal(cogRes.status, 200);
    assert.equal(cogRes.data.ok, true);
    assert.equal(cogRes.data.estimated, true);
    assert.ok(cogRes.data.sampleCount >= 4);

    const spRes = await reqJson(`${backboneUrl}/api/social-problems`, { headers: authHeaders });
    assert.equal(spRes.status, 200);
    assert.equal(spRes.data.ok, true);
    assert.equal(spRes.data.guCount, 25);
    assert.equal(spRes.data.estimated, true);

    const epiRes = await reqJson(`${backboneUrl}/api/epidemiology`, { headers: authHeaders });
    assert.equal(epiRes.status, 200);
    assert.equal(epiRes.data.ok, true);
    assert.equal(epiRes.data.guCount, 25);
    assert.equal(epiRes.data.sidoCount, 17);
    assert.equal(epiRes.data.estimated, true);

    const ceRes = await reqJson(`${backboneUrl}/api/climate-energy`, { headers: authHeaders });
    assert.equal(ceRes.status, 200);
    assert.equal(ceRes.data.ok, true);
    assert.equal(ceRes.data.guCount, 25);
    assert.equal(ceRes.data.sidoCount, 17);
    assert.equal(ceRes.data.estimated, true);

    const hcRes = await reqJson(`${backboneUrl}/api/housing-credit`, { headers: authHeaders });
    assert.equal(hcRes.status, 200);
    assert.equal(hcRes.data.ok, true);
    assert.equal(hcRes.data.guCount, 25);
    assert.equal(hcRes.data.sidoCount, 17);
    assert.equal(hcRes.data.estimated, true);

    const tlRes = await reqJson(`${backboneUrl}/api/transit-logistics`, { headers: authHeaders });
    assert.equal(tlRes.status, 200);
    assert.equal(tlRes.data.ok, true);
    assert.equal(tlRes.data.estimated, true);
    assert.equal(tlRes.data.dataSources?.seoulMetroLoaded, true, 'isolated Docker tree must load real seoul-metro-hours.json');
    assert.equal(tlRes.data.dataSources?.portFreightLoaded, true, 'isolated Docker tree must load real port-freight.json');
    assert.equal(tlRes.data.dataSources?.regionalRailLoaded, true, 'isolated Docker tree must load real regional_rail.json');

    const paRes = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ objective: 'balanced', weeks: 4, maxCandidates: 5 }),
    }, 20000);
    assert.equal(paRes.status, 200);
    assert.equal(paRes.data.ok, true);
    assert.equal(paRes.data.liveMutated, false);
    assert.equal(paRes.data.estimated, true);
    assert.ok(Array.isArray(paRes.data.paretoFrontier) && paRes.data.paretoFrontier.length >= 1);

    const paCeRes = await reqJson(`${backboneUrl}/api/policy/advise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ objective: 'climate_energy', weeks: 4, maxCandidates: 5 }),
    }, 20000);
    assert.equal(paCeRes.status, 200);
    assert.equal(paCeRes.data.ok, true);
    assert.equal(paCeRes.data.objective, 'climate_energy');
    assert.equal(paCeRes.data.liveMutated, false);
    assert.equal(paCeRes.data.estimated, true);

    const auditRes = await reqJson(`${backboneUrl}/api/audit?refresh=1`, { headers: authHeaders });
    assert.equal(auditRes.status, 200);
    assert.equal(auditRes.data.ok, true);
    assert.ok(Array.isArray(auditRes.data.checks) && auditRes.data.checks.length >= 16);
    const domains = new Set(auditRes.data.checks.map(c => c.domain));
    for (const d of ['epidemiology', 'climate_energy', 'housing_credit', 'transit_logistics']) {
      assert.ok(domains.has(d), `isolated Docker audit must include domain ${d}`);
    }

    const oracleRes = await reqJson(`${backboneUrl}/api/oracle`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: '서울 사회문제와 정책 대안을 요약해 주세요', scope: 'city' }),
    }, 20000);
    assert.equal(oracleRes.status, 200);
    assert.equal(oracleRes.data.ok, true);
    assert.ok(typeof oracleRes.data.reply === 'string' && oracleRes.data.reply.length > 20);
    assert.ok(!BANNED_PUNCT_RE.test(oracleRes.data.reply), 'oracle reply must contain zero banned punctuation');
  } finally {
    for (const p of procs) {
      await stopChildGracefully(p, 2500);
    }
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
});

await test('6. Zero banned punctuation (U+2013, U+2014, U+00B7) across all Wave 3 files', () => {
  const files = [
    'scripts/bench-ablation-ease.mjs',
    'scripts/bench-background-sim.mjs',
    'tests/ablation-ease.mjs',
    'docs/research/BACKGROUND-SIM-BENCHMARK.md',
    'docs/BACKGROUND-SIM-ARCHITECTURE.md',
    'docs/research/AI-SOCIETY.md',
    'docker/Dockerfile.rtx5080',
    'research/seoulsim/climate-energy-live.mjs',
    'tests/climate-energy-live.mjs',
    'scripts/bench-multibranch.mjs',
    'research/seoulsim/housing-credit-live.mjs',
    'research/seoulsim/transit-logistics-live.mjs',
    'tests/housing-transit-multibranch.mjs',
  ];
  for (const rel of files) {
    const abs = path.join(REPO_ROOT, rel);
    const txt = fs.readFileSync(abs, 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(txt), `banned punctuation detected in ${rel}`);
  }
});

console.log(`ablation-ease tests passed: ${passed}/6`);
