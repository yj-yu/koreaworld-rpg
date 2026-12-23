// Unit and live HTTP E2E tests for research/seoulsim/macro-service.mjs.
// Covers deterministic reproducibility, Seoul 25-gu and Korea 17-sido/228-sigungu numeric sanity,
// policy lever effects, shock injection/directives/expiration, micro telemetry ingestion and
// 7-day week rollover, atomic checkpoint save/restore, live HTTP routes/auth/errors, and punctuation hygiene.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  MACRO_DISCLAIMER,
  MACRO_VERSION,
  MacroEngine,
  SUPPORTED_SHOCK_KINDS,
  serveMacro,
} from '../research/seoulsim/macro-service.mjs';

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

console.log('Running macro-service tests...');

// 1. Fixed seed reproducibility
await test('deterministic fixed-seed reproducibility across ticks, policies, shocks, and micro', () => {
  const runScenario = () => {
    const eng = new MacroEngine({ seed: 4242 });
    eng.stepWeek(2);
    eng.applyPolicy({ seoul: { wfh: 0.2, transitFare: -0.1 }, nation: { tax: 0.02, local: 0.03 }, economy: { interestRate: 3.0 } });
    eng.applyShock({ kind: 'festival', region: '서울', severity: 0.7, durationDays: 14 });
    eng.ingestMicro({
      gameDay: 21,
      hour: 14.5,
      agents: 200000,
      activities: { work: 0.45, leisure: 0.2, home: 0.35 },
      hotTiles: [{ tile: '11680', region: '강남구', count: 5400 }],
      avgCongestion: 0.38,
      sentiment: { meanMood: 0.12, lonelyRate: 0.18, stressRate: 0.24, sampleCount: 300 },
    });
    eng.stepWeek(3);
    return eng.getState();
  };

  const a = runScenario();
  const b = runScenario();
  assert.deepEqual(a, b, 'identical seed and inputs must produce bit-identical state');
  assert.equal(a.week, 6);
  assert.equal(a.gameDay, 42);
});

// 2. Seoul 25-gu and Korea 17-sido / 228-sigungu numeric sanity & honest claims
await test('Seoul 25-gu and Korea 17-sido/228-sigungu numeric sanity and estimated flags', () => {
  const eng = new MacroEngine({ seed: 2026 });
  const state = eng.stepWeek(4);
  assertAllFiniteNumbers(state, 'state');

  assert.equal(state.version, MACRO_VERSION);
  assert.equal(state.estimated, true);
  assert.equal(state.disclaimer, MACRO_DISCLAIMER);

  const city = state.city;
  assert.equal(city.estimated, true);
  assert.equal(city.guCount, 25);
  assert.equal(city.districts.length, 25);
  assert.equal(city.topStressedGu.length, 5);
  assert.ok(city.economy.employment > 1_000_000, 'Seoul employment should be positive');
  assert.ok(city.economy.unemployment > 0 && city.economy.unemployment < 25, 'Seoul unemployment in sane bounds');
  assert.ok(city.economy.cpiYoY > -10 && city.economy.cpiYoY < 20, 'Seoul CPI y/y in sane bounds');
  assert.ok(city.governance.sat >= 0 && city.governance.sat <= 100);
  assert.ok(city.governance.approval >= 0 && city.governance.approval <= 1);
  assert.ok(city.governance.budget.revenue > 0);
  assert.ok(city.topStressedGu[0].sat <= city.topStressedGu[4].sat, 'topStressedGu sorted by lowest satisfaction');

  const nation = state.nation;
  assert.equal(nation.estimated, true);
  assert.equal(nation.sidoCount, 17);
  assert.equal(nation.sigunguCount, 228);
  assert.equal(nation.sido.length, 17);
  assert.ok(nation.economy.employment > 10_000_000, 'National employment should be positive');
  assert.ok(nation.economy.unemployment > 0 && nation.economy.unemployment < 25);
  assert.ok(nation.governance.pop > 40_000_000, 'National population should cover Korea');
  assert.ok(nation.governance.sat >= 0 && nation.governance.sat <= 100);
  assert.ok(nation.governance.approval >= 0 && nation.governance.approval <= 1);
  assert.ok(nation.governance.topComplaints.length > 0);

  // Opinion bounds
  assert.equal(state.opinion.estimated, true);
  for (const topic of ['tax', 'local', 'jobs', 'wfh']) {
    assert.ok(state.opinion.support[topic] >= 0 && state.opinion.support[topic] <= 1);
    assert.ok(state.opinion.mean[topic] >= -1 && state.opinion.mean[topic] <= 1);
  }
});

// 3. Policy lever effects and clamping
await test('policy levers adjust Seoul, national, and economy metrics and clamp safely', () => {
  const eng = new MacroEngine({ seed: 101 });
  const baseCity = eng.getCitySnapshot();
  const baseNation = eng.getNationSnapshot();

  // Remote work cuts commute time; out-of-range values are clamped
  const res1 = eng.applyPolicy({
    seoul: { wfh: 0.99, transitFare: -0.9, localTax: 0.5, equity: 0.8, housing: 1 },
    nation: { tax: 0.05, local: 0.05, balance: 0.7 },
    economy: { interestRate: 2.25, smallBizSubsidy: 400000 },
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.applied.seoul.wfh, 0.45, 'wfh clamped to 0.45');
  assert.equal(res1.applied.seoul.fare, -0.3, 'fare clamped to -0.3');
  assert.equal(res1.applied.seoul.tax, 0.1, 'local tax clamped to 0.1');
  assert.equal(res1.applied.nation.tax, 0.05);

  const afterCity = eng.getCitySnapshot();
  const afterNation = eng.getNationSnapshot();
  assert.ok(afterCity.governance.commuteMin < baseCity.governance.commuteMin, 'WFH should reduce average commute time');
  assert.ok(afterCity.governance.budget.revenue > baseCity.governance.budget.revenue, 'Higher local tax increases city revenue');
  assert.ok(afterNation.governance.budget.revenue > baseNation.governance.budget.revenue, 'Higher national tax increases central revenue');
  assert.ok(afterNation.governance.budget.localShare > baseNation.governance.budget.localShare, 'Local transfer increase raises localShare');

  // Step 1 week to see baseRate move in economy state
  eng.stepWeek(1);
  assert.equal(eng.getCitySnapshot().economy.rate, 2.25);
  assert.equal(eng.getNationSnapshot().economy.rate, 2.25);

  // Policy news emitted with both Korean and English
  const news = eng.getNews(10);
  const policyItem = news.find(n => n.scope === 'policy');
  assert.ok(policyItem, 'policy update must emit a structured news item');
  assert.ok(policyItem.headlineKo.length > 0 && policyItem.headlineEn.length > 0);
  assert.equal(policyItem.estimated, true);
});

// 4. Shock injection, directives, impact, expiration, and clearing
await test('shocks inject cleanly, populate directives, impact macro metrics, and expire on schedule', () => {
  const eng = new MacroEngine({ seed: 777 });
  const baseSat = eng.getCitySnapshot().governance.sat;

  // Invalid shock kind rejected
  const bad = eng.applyShock({ kind: 'alien_invasion' });
  assert.equal(bad.ok, false);
  assert.ok(Array.isArray(bad.supportedKinds));

  // Add transit_strike + heatwave
  const s1 = eng.applyShock({ id: 'strike-1', kind: 'transit_strike', region: '서울', severity: 0.9, durationDays: 7 });
  assert.equal(s1.ok, true);
  const s2 = eng.applyShock({ id: 'heat-1', kind: 'heatwave', region: 'all', severity: 0.8, durationDays: 14 });
  assert.equal(s2.ok, true);

  const struckSat = eng.getCitySnapshot().governance.sat;
  assert.ok(struckSat < baseSat, `transit strike + heatwave should lower Seoul satisfaction (${struckSat} < ${baseSat})`);

  const dir = eng.getDirectives();
  assert.equal(dir.estimated, true);
  assert.equal(dir.worldBrief.estimated, true);
  assert.equal(dir.worldBrief.weather, 'heatwave');
  assert.equal(dir.scheduleOverrides.length, 2);
  assert.ok(dir.scheduleOverrides.some(o => o.event === 'transit_strike'));
  assert.ok(dir.scheduleOverrides.some(o => o.weather === 'heatwave'));
  assert.ok(typeof dir.worldBrief.topNewsKo === 'string' && dir.worldBrief.topNewsKo.length > 0);
  assert.ok(typeof dir.worldBrief.topNewsEn === 'string' && dir.worldBrief.topNewsEn.length > 0);

  // Advance 1 week (gameDay 7): strike-1 (duration 7) expires, heat-1 (duration 14) remains
  eng.stepWeek(1);
  assert.equal(eng.shocks.length, 1);
  assert.equal(eng.shocks[0].id, 'heat-1');

  // Advance 1 more week (gameDay 14): heat-1 also expires
  eng.stepWeek(1);
  assert.equal(eng.shocks.length, 0);
  assert.equal(eng.getDirectives().worldBrief.weather, 'clear');

  // Test all supported shock kinds and clear / clear_all
  for (const kind of SUPPORTED_SHOCK_KINDS) {
    const r = eng.applyShock({ kind, region: '서울', severity: 0.5, durationDays: 7 });
    assert.equal(r.ok, true, `kind ${kind} should succeed`);
  }
  assert.equal(eng.shocks.length, SUPPORTED_SHOCK_KINDS.length);
  const c1 = eng.applyShock({ action: 'clear', kind: 'festival', region: '서울' });
  assert.equal(c1.ok, true);
  assert.equal(c1.cleared, 1);
  const cAll = eng.applyShock({ action: 'clear_all' });
  assert.equal(cAll.ok, true);
  assert.equal(eng.shocks.length, 0);
});

// 5. Inflation shock raises CPI vs baseline
await test('inflation_shock produces higher CPI y/y than unshocked baseline', () => {
  const base = new MacroEngine({ seed: 9001 });
  const shocked = new MacroEngine({ seed: 9001 });
  shocked.applyShock({ kind: 'inflation_shock', region: 'all', severity: 1.0, durationDays: 28 });

  base.stepWeek(4);
  shocked.stepWeek(4);
  assert.ok(
    shocked.getNationSnapshot().economy.cpiYoY > base.getNationSnapshot().economy.cpiYoY,
    'inflation_shock should raise national CPI y/y above baseline',
  );
});

// 6. Micro telemetry ingestion & 7-day boundary auto week roll
await test('ingestMicro sanitizes telemetry and auto-advances weeks on 7-day boundaries', () => {
  const eng = new MacroEngine({ seed: 303 });
  const r1 = eng.ingestMicro({
    gameDay: 4,
    hour: 9.5,
    agents: 500000,
    activities: { work: 0.52, commute: 0.18, home: 0.30 },
    hotTiles: [{ tile: '11140', region: '중구', count: 12000 }],
    avgCongestion: 0.65,
    sentiment: { meanMood: -0.35, lonelyRate: 0.25, stressRate: 0.55, sampleCount: 1200 },
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.gameDay, 4);
  assert.equal(r1.week, 0);
  assert.equal(r1.weeksAdvanced, 0);
  assert.equal(r1.micro.agents, 500000);
  assert.equal(r1.micro.avgCongestion, 0.65);

  const r2 = eng.ingestMicro({ gameDay: 7, hour: 10 });
  assert.equal(r2.gameDay, 7);
  assert.equal(r2.week, 1);
  assert.equal(r2.weeksAdvanced, 1);

  const r3 = eng.ingestMicro({ gameDay: 21, hour: 18 });
  assert.equal(r3.gameDay, 21);
  assert.equal(r3.week, 3);
  assert.equal(r3.weeksAdvanced, 2);
});

// 7. Atomic checkpoint save/restore & corrupt/missing handling
await test('atomic checkpoint save/restore preserves exact future evolution and ignores corrupt files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'macro-ckpt-'));
  try {
    const ckptPath = path.join(tmpDir, 'macro-state.json');
    const missing = new MacroEngine({ seed: 11 });
    assert.equal(missing.loadCheckpoint(ckptPath), false, 'missing checkpoint returns false');

    // Corrupt JSON
    fs.writeFileSync(ckptPath, '{bad json', 'utf8');
    assert.equal(missing.loadCheckpoint(ckptPath), false, 'corrupt checkpoint returns false without throwing');

    // Real checkpoint roundtrip
    const orig = new MacroEngine({ seed: 555 });
    orig.applyPolicy({ seoul: { wfh: 0.15 }, nation: { tax: 0.03 }, economy: { smallBizSubsidy: 250000 } });
    orig.applyShock({ kind: 'weather', region: '서울', severity: 0.6, durationDays: 21 });
    orig.ingestMicro({
      gameDay: 14,
      hour: 12,
      agents: 100000,
      avgCongestion: 0.4,
      sentiment: { meanMood: 0.1, lonelyRate: 0.1, stressRate: 0.2, sampleCount: 50 },
    });
    orig.stepWeek(2);
    assert.equal(orig.saveCheckpoint(ckptPath), true);

    // Ensure no leftover .tmp files
    const files = fs.readdirSync(tmpDir);
    assert.deepEqual(files, ['macro-state.json']);

    const restored = new MacroEngine({ seed: 999 });
    assert.equal(restored.loadCheckpoint(ckptPath), true);
    assert.deepEqual(restored.getState(), orig.getState(), 'restored state must match saved state');

    // Advance both further and confirm identical evolution
    const nextOrig = orig.stepWeek(3);
    const nextRestored = restored.stepWeek(3);
    assert.deepEqual(nextRestored, nextOrig, 'post-restore ticks must match original engine identically');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 8. Live HTTP Server E2E tests (unauthenticated + stateDir checkpoint + all endpoints)
await test('live HTTP server E2E routes, CORS, checkpoint persistence, and error handling', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'macro-http-'));
  const eng = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, stateDir: tmpDir, checkpointEveryS: 0 });
  const base = `http://127.0.0.1:${srv.port}`;

  try {
    // OPTIONS CORS
    const opt = await httpJson(`${base}/state`, { method: 'OPTIONS' });
    assert.equal(opt.status, 204);
    assert.equal(opt.headers.get('access-control-allow-origin'), '*');

    // GET /healthz
    const hz = await httpJson(`${base}/healthz`);
    assert.equal(hz.status, 200);
    assert.equal(hz.json.ok, true);
    assert.equal(hz.json.service, 'macro-service');
    assert.equal(hz.json.estimated, true);
    assert.equal(hz.json.auth, false);

    // GET /state, /city, /nation, /directives, /news
    const st0 = await httpJson(`${base}/state`);
    assert.equal(st0.status, 200);
    assert.equal(st0.json.week, 0);
    assert.equal(st0.json.estimated, true);

    const city = await httpJson(`${base}/city`);
    assert.equal(city.status, 200);
    assert.equal(city.json.guCount, 25);

    const nation = await httpJson(`${base}/nation`);
    assert.equal(nation.status, 200);
    assert.equal(nation.json.sidoCount, 17);
    assert.equal(nation.json.sigunguCount, 228);

    const dir0 = await httpJson(`${base}/directives`);
    assert.equal(dir0.status, 200);
    assert.equal(dir0.json.worldBrief.estimated, true);

    // POST /policy
    const pol = await httpJson(`${base}/policy`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ seoul: { wfh: 0.25 }, nation: { balance: 0.6 }, autoStep: true }),
    });
    assert.equal(pol.status, 200);
    assert.equal(pol.json.ok, true);
    assert.equal(pol.json.state.week, 1);

    // POST /shock
    const shk = await httpJson(`${base}/shock`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'festival', region: '서울', severity: 0.6, durationDays: 10, label: '한강 빛 축제' }),
    });
    assert.equal(shk.status, 200);
    assert.equal(shk.json.ok, true);
    assert.equal(shk.json.directives.scheduleOverrides.length, 1);

    // POST /micro
    const mic = await httpJson(`${base}/micro`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        gameDay: 14,
        hour: 19,
        agents: 250000,
        avgCongestion: 0.42,
        sentiment: { meanMood: 0.15, lonelyRate: 0.12, stressRate: 0.28, sampleCount: 400 },
      }),
    });
    assert.equal(mic.status, 200);
    assert.equal(mic.json.ok, true);
    assert.equal(mic.json.week, 2);

    // POST /tick
    const tk = await httpJson(`${base}/tick`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ weeks: 2 }),
    });
    assert.equal(tk.status, 200);
    assert.equal(tk.json.ok, true);
    assert.equal(tk.json.state.week, 4);

    // GET /news?limit=5
    const nw = await httpJson(`${base}/news?limit=5`);
    assert.equal(nw.status, 200);
    assert.equal(nw.json.ok, true);
    assert.ok(nw.json.items.length > 0 && nw.json.items.length <= 5);

    // POST /checkpoint
    const ck = await httpJson(`${base}/checkpoint`, { method: 'POST', body: '{}' });
    assert.equal(ck.status, 200);
    assert.equal(ck.json.ok, true);
    assert.equal(ck.json.saved, true);
    assert.ok(fs.existsSync(path.join(tmpDir, 'macro-state.json')));

    // Error handling: bad JSON, array JSON, unsupported shock, 404
    const badJson = await httpJson(`${base}/tick`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not valid json',
    });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.json.ok, false);

    const arrJson = await httpJson(`${base}/policy`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '[1, 2, 3]',
    });
    assert.equal(arrJson.status, 400);

    const badShock = await httpJson(`${base}/shock`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'unknown_kind' }),
    });
    assert.equal(badShock.status, 400);

    const nf = await httpJson(`${base}/does-not-exist`);
    assert.equal(nf.status, 404);
    assert.equal(nf.json.ok, false);
  } finally {
    await srv.close();
  }

  // Verify restart reloads persisted checkpoint
  const eng2 = new MacroEngine({ seed: 1 });
  const srv2 = await serveMacro(eng2, { host: '127.0.0.1', port: 0, stateDir: tmpDir, checkpointEveryS: 0 });
  try {
    const st = await httpJson(`http://127.0.0.1:${srv2.port}/state`);
    assert.equal(st.status, 200);
    assert.equal(st.json.week, 4, 'restarted server must load week 4 from stateDir checkpoint');
    assert.equal(st.json.seed, 2026);
  } finally {
    await srv2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 9. Token auth enforcement (401 without token, 200 with Bearer or query token, /healthz open)
await test('HTTP bearer and query token authentication', async () => {
  const token = 'secret-macro-token-2026';
  const eng = new MacroEngine({ seed: 88 });
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, token });
  const base = `http://127.0.0.1:${srv.port}`;

  try {
    // /healthz always open
    const hz = await httpJson(`${base}/healthz`);
    assert.equal(hz.status, 200);
    assert.equal(hz.json.auth, true);

    // Missing token -> 401
    const unauth1 = await httpJson(`${base}/state`);
    assert.equal(unauth1.status, 401);

    const unauth2 = await httpJson(`${base}/tick`, { method: 'POST', body: '{}' });
    assert.equal(unauth2.status, 401);

    // Wrong token -> 401
    const wrong = await httpJson(`${base}/city`, { headers: { authorization: 'Bearer wrong-token' } });
    assert.equal(wrong.status, 401);

    // Valid Bearer token -> 200
    const okBearer = await httpJson(`${base}/state`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal(okBearer.status, 200);
    assert.equal(okBearer.json.seed, 88);

    // Valid query token -> 200
    const okQuery = await httpJson(`${base}/directives?token=${encodeURIComponent(token)}`);
    assert.equal(okQuery.status, 200);
    assert.equal(okQuery.json.estimated, true);
  } finally {
    await srv.close();
  }
});

// 9b. Regression tests: POST /micro extreme activity clamping (1e308) and exact Seoul 25-gu shock matching
await test('POST /micro clamps 1e308 activities and POST /shock isolates Daegu and non-Seoul gu districts from Seoul', async () => {
  const eng = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, checkpointEveryS: 0 });
  const base = `http://127.0.0.1:${srv.port}`;

  try {
    // 1. POST /micro with 1e308 activity must stay finite and clamped (never Infinity or JSON null)
    const rMicro = await httpJson(`${base}/micro`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ activities: { work: 1e308, rest: 12.34567 } }),
    });
    assert.equal(rMicro.status, 200);
    assert.equal(rMicro.json.ok, true);
    assert.equal(typeof rMicro.json.micro.activities.work, 'number');
    assert.ok(Number.isFinite(rMicro.json.micro.activities.work), 'micro.activities.work must be finite');
    assert.equal(rMicro.json.micro.activities.work, 1e9);
    assert.equal(rMicro.json.micro.activities.rest, 12.3457);
    assert.equal(Number.isFinite(eng.micro.activities.work), true);

    const rState = await httpJson(`${base}/state`);
    assert.equal(rState.status, 200);
    assert.equal(rState.json.micro.activities.work, 1e9);

    // 2. Non-Seoul shocks ending in '구' (대구, 해운대구, 수성구, 부산/중구, 부산/강서구) must NOT match Seoul
    for (const nonSeoul of ['대구', '해운대구', '수성구', '부산/중구', '부산/강서구', '서울/']) {
      const rShock = await httpJson(`${base}/shock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'heatwave', region: nonSeoul, severity: 1.0, durationDays: 14 }),
      });
      assert.equal(rShock.status, 200);
      assert.equal(rShock.json.ok, true);
    }

    const rCity = await httpJson(`${base}/city`);
    assert.equal(rCity.status, 200);
    assert.equal(rCity.json.activeShocks.length, 0, 'Daegu and non-Seoul gu shocks must never appear in city.activeShocks');

    const rCal = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(rCal.status, 200);
    assert.equal(rCal.json.city.shockDampened, false, 'non-Seoul shocks must not dampen Seoul calibration');
    assert.equal(rCal.json.nation.shockDampened, true, 'Daegu shock must still be active at nation scope');

    // Genuine Seoul gu shock (including trimmed 서울/ prefix) must match Seoul
    const rSeoulGu = await httpJson(`${base}/shock`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'heatwave', region: '  서울/ 강남구  ', severity: 0.9, durationDays: 14 }),
    });
    assert.equal(rSeoulGu.status, 200);
    const rCityAfter = await httpJson(`${base}/city`);
    assert.equal(rCityAfter.status, 200);
    assert.equal(rCityAfter.json.activeShocks.length, 1, '서울/강남구 must match Seoul');
    const rCalAfter = await httpJson(`${base}/calibrate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(rCalAfter.status, 200);
    assert.equal(rCalAfter.json.city.shockDampened, true, '서울/강남구 shock must dampen Seoul calibration');
  } finally {
    await srv.close();
  }
});

// 9c. Regression test: _reevaluateGovernance normalizes Seoul shock region variants identically
await test('POST /shock region normalization yields identical district maxLoad and sat in GET /city', async () => {
  async function measureRegion(region) {
    const eng = new MacroEngine({ seed: 2026 });
    const srv = await serveMacro(eng, { host: '127.0.0.1', port: 0, checkpointEveryS: 0 });
    const base = `http://127.0.0.1:${srv.port}`;
    try {
      if (region !== null) {
        const rShock = await httpJson(`${base}/shock`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind: 'heatwave', region, severity: 0.9, durationDays: 14 }),
        });
        assert.equal(rShock.status, 200);
        assert.equal(rShock.json.ok, true);
      }
      const rCity = await httpJson(`${base}/city`);
      assert.equal(rCity.status, 200);
      const gangnam = rCity.json.districts.find(d => d.name === '강남구');
      const jongno = rCity.json.districts.find(d => d.name === '종로구');
      assert.ok(gangnam && jongno);
      return {
        citySat: rCity.json.governance.sat,
        gangnamLoad: gangnam.maxLoad,
        gangnamSat: gangnam.sat,
        jongnoLoad: jongno.maxLoad,
        jongnoSat: jongno.sat,
      };
    } finally {
      await srv.close();
    }
  }

  const ctrl = await measureRegion(null);
  const gnBase = await measureRegion('강남구');
  const gnSlash = await measureRegion('서울/강남구');
  const gnPadded = await measureRegion(' 강남구 ');
  assert.ok(gnBase.gangnamLoad > ctrl.gangnamLoad, '강남구 heatwave must elevate Gangnam maxLoad');
  assert.ok(gnBase.gangnamSat < ctrl.gangnamSat, '강남구 heatwave must reduce Gangnam sat');
  assert.deepEqual(gnSlash, gnBase, '서울/강남구 must match 강남구 exactly');
  assert.deepEqual(gnPadded, gnBase, 'padded 강남구 must match 강남구 exactly');

  const seoulBase = await measureRegion('seoul');
  const seoulCap = await measureRegion('Seoul');
  const seoulPadded = await measureRegion(' 서울 ');
  assert.ok(seoulBase.gangnamLoad > ctrl.gangnamLoad, 'seoul heatwave must elevate Gangnam maxLoad');
  assert.ok(seoulBase.jongnoSat < ctrl.jongnoSat, 'seoul heatwave must reduce Jongno sat');
  assert.ok(seoulBase.citySat < gnBase.citySat, 'citywide seoul heatwave must lower citySat more than single-gu shock');
  assert.deepEqual(seoulCap, seoulBase, 'Seoul must match seoul exactly');
  assert.deepEqual(seoulPadded, seoulBase, 'padded 서울 must match seoul exactly');
});

// 9d. Regression test: single-read getter TOCTOU protection in sanitizeMicro and sanitizeCalibrationLedgerEntry
await test('importCheckpoint tolerates getter TOCTOU on micro.hot_tiles, micro.clock, and calibration.ledger[0].adjustments', () => {
  const src = new MacroEngine({ seed: 2026 });
  src.stepWeek(2);
  src.calibrateNow({ force: true });
  const ckpt = src.exportCheckpoint();
  assert.ok(Array.isArray(ckpt.calibration.ledger) && ckpt.calibration.ledger.length >= 1);

  const validHotTiles = [{ tile: '0_0', region: '강남구', count: 12 }];
  const validClock = { day: 14, hour: 9 };
  const validAdj = ckpt.calibration.ledger[0].adjustments.slice();

  delete ckpt.micro.hotTiles;
  let hotTilesReads = 0;
  Object.defineProperty(ckpt.micro, 'hot_tiles', {
    configurable: true,
    enumerable: true,
    get() {
      hotTilesReads += 1;
      return hotTilesReads === 1 ? validHotTiles : 42;
    },
  });

  let clockReads = 0;
  Object.defineProperty(ckpt.micro, 'clock', {
    configurable: true,
    enumerable: true,
    get() {
      clockReads += 1;
      return clockReads === 1 ? validClock : 42;
    },
  });

  let adjReads = 0;
  Object.defineProperty(ckpt.calibration.ledger[0], 'adjustments', {
    configurable: true,
    enumerable: true,
    get() {
      adjReads += 1;
      return adjReads === 1 ? validAdj : 42;
    },
  });

  const dst = new MacroEngine({ seed: 1 });
  const ok = dst.importCheckpoint(ckpt);
  assert.equal(ok, true, 'importCheckpoint must succeed without throwing TypeError');
  assert.equal(hotTilesReads, 1, 'micro.hot_tiles must be read exactly once');
  assert.equal(clockReads, 1, 'micro.clock must be read exactly once');
  assert.equal(adjReads, 1, 'calibration.ledger[0].adjustments must be read exactly once');
  assert.equal(dst.micro.hotTiles.length, 1);
  assert.equal(dst.micro.hotTiles[0].tile, '0_0');
  assert.equal(dst.calibration.ledger[0].adjustments.length, validAdj.length);
});

// 9e. Regression test: non-Seoul and malformed shocks isolate Seoul governance, Daegu sido, demography, and socialProblems
await test('non-Seoul and malformed shocks cause zero shift in Seoul approval, Daegu under invalid region, seoulTfr, and socialProblems', () => {
  const ctrl = new MacroEngine({ seed: 2026 });
  const ctrlCity0 = ctrl.getCitySnapshot();
  const ctrlNation0 = ctrl.getNationSnapshot();
  ctrl.stepWeek(1);
  const ctrlCity1 = ctrl.getCitySnapshot();
  const ctrlDemo1 = ctrl.getDemographySnapshot();
  const ctrlSp1 = ctrl.getSocialProblemsSnapshot();

  const daeguCtrl0 = ctrlNation0.sido.find(s => s.name.includes('대구'));
  assert.ok(daeguCtrl0, 'Daegu sido entry must exist');

  for (const region of ['대구', '해운대구', '부산/중구', '서울/']) {
    const eng = new MacroEngine({ seed: 2026 });
    eng.applyShock({ kind: 'heatwave', region, severity: 0.9, durationDays: 14 });
    const c0 = eng.getCitySnapshot();
    assert.equal(c0.governance.sat, ctrlCity0.governance.sat, `${region} must not shift Seoul city sat`);
    assert.equal(c0.governance.approval, ctrlCity0.governance.approval, `${region} must not shift Seoul city approval`);
    assert.deepEqual(c0.districts, ctrlCity0.districts, `${region} must not shift any of 25 Seoul districts`);

    if (region === '서울/') {
      const n0 = eng.getNationSnapshot();
      const daeguTest0 = n0.sido.find(s => s.name.includes('대구'));
      assert.deepEqual(daeguTest0, daeguCtrl0, 'invalid 서울/ region must not shift Daegu sido approval');
      assert.deepEqual(n0.governance, ctrlNation0.governance, 'invalid 서울/ region must not shift nation governance');
    }

    eng.stepWeek(1);
    const c1 = eng.getCitySnapshot();
    const d1 = eng.getDemographySnapshot();
    const sp1 = eng.getSocialProblemsSnapshot();
    assert.equal(c1.governance.approval, ctrlCity1.governance.approval, `${region} post-tick Seoul approval must match control`);
    assert.deepEqual(c1.districts, ctrlCity1.districts, `${region} post-tick Seoul 25-gu must match control`);
    assert.equal(d1.seoulTfr, ctrlDemo1.seoulTfr, `${region} post-tick seoulTfr must match control`);
    assert.equal(sp1.vulnerabilityIndex, ctrlSp1.vulnerabilityIndex, `${region} post-tick socialProblems vulnerabilityIndex must match control`);
    assert.deepEqual(sp1.districts, ctrlSp1.districts, `${region} post-tick socialProblems districts must match control`);
  }
});

// 9f. Regression test: cross-alias applyShock({ action: 'clear' }) without clearing distinct non-Seoul regions
await test('applyShock clear matches cross-alias Seoul regions while preserving distinct non-Seoul regions', () => {
  const eng = new MacroEngine({ seed: 2026 });

  eng.applyShock({ kind: 'heatwave', region: '서울/강남구', severity: 0.9, durationDays: 14 });
  const r1 = eng.applyShock({ action: 'clear', kind: 'heatwave', region: '강남구' });
  assert.equal(r1.cleared, 1, 'clearing 강남구 must clear 서울/강남구');
  assert.equal(eng.shocks.length, 0);

  eng.applyShock({ kind: 'heatwave', region: '강남구', severity: 0.9, durationDays: 14 });
  const r2 = eng.applyShock({ action: 'clear', kind: 'heatwave', region: '서울/강남구' });
  assert.equal(r2.cleared, 1, 'clearing 서울/강남구 must clear 강남구');
  assert.equal(eng.shocks.length, 0);

  eng.applyShock({ kind: 'heatwave', region: 'Seoul', severity: 0.9, durationDays: 14 });
  const r3 = eng.applyShock({ action: 'clear', kind: 'heatwave', region: '서울' });
  assert.equal(r3.cleared, 1, 'clearing 서울 must clear Seoul');
  assert.equal(eng.shocks.length, 0);

  eng.applyShock({ kind: 'heatwave', region: '서울', severity: 0.9, durationDays: 14 });
  const r4 = eng.applyShock({ action: 'clear', kind: 'heatwave', region: 'Seoul' });
  assert.equal(r4.cleared, 1, 'clearing Seoul must clear 서울');
  assert.equal(eng.shocks.length, 0);

  eng.applyShock({ kind: 'heatwave', region: '부산/중구', severity: 0.9, durationDays: 14 });
  const r5 = eng.applyShock({ action: 'clear', kind: 'heatwave', region: '중구' });
  assert.equal(r5.cleared, 0, 'clearing Seoul 중구 must not clear 부산/중구');
  assert.equal(eng.shocks.length, 1);
  assert.equal(eng.shocks[0].region, '부산/중구');
});

// 9g. Regression test: getter TOCTOU single-read safety in restoreDemographyState during importCheckpoint
await test('importCheckpoint tolerates getter TOCTOU on demographyState.sidoTfr and demographyState.units', () => {
  const src = new MacroEngine({ seed: 2026 });
  src.stepWeek(2);
  const ckpt = src.exportCheckpoint();
  const origSidoTfr = ckpt.demographyState.sidoTfr;
  const origUnits = ckpt.demographyState.units;

  let sidoReads = 0;
  Object.defineProperty(ckpt.demographyState, 'sidoTfr', {
    configurable: true,
    enumerable: true,
    get() {
      sidoReads += 1;
      return sidoReads === 1 ? origSidoTfr : null;
    },
  });

  let unitsReads = 0;
  Object.defineProperty(ckpt.demographyState, 'units', {
    configurable: true,
    enumerable: true,
    get() {
      unitsReads += 1;
      return unitsReads === 1 ? origUnits : null;
    },
  });

  const dst = new MacroEngine({ seed: 9999 });
  const ok = dst.importCheckpoint(ckpt);
  assert.equal(ok, true, 'importCheckpoint must succeed when demographyState getters flip to null on read 2');
  assert.equal(sidoReads, 1, 'demographyState.sidoTfr must be read exactly once');
  assert.equal(unitsReads, 1, 'demographyState.units must be read exactly once');
  assert.deepEqual(dst.getDemographySnapshot(), src.getDemographySnapshot());
});

// 10. Punctuation hygiene check (zero U+2014, U+2013, U+00B7 in both files and live JSON outputs)
await test('zero banned punctuation (U+2014, U+2013, U+00B7) in files and outputs', () => {
  const banned = [0x2014, 0x2013, 0x00b7].map(c => String.fromCharCode(c));
  const files = [
    path.join(ROOT, 'research/seoulsim/macro-service.mjs'),
    path.join(ROOT, 'tests/macro-service.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    for (const ch of banned) {
      assert.ok(!content.includes(ch), `banned char U+${ch.charCodeAt(0).toString(16)} found in ${path.basename(f)}`);
    }
  }

  const eng = new MacroEngine({ seed: 123 });
  eng.applyPolicy({ seoul: { wfh: 0.2 }, nation: { tax: 0.02 } });
  eng.applyShock({ kind: 'weather', region: '서울', severity: 0.5, durationDays: 7 });
  const serialized = JSON.stringify(eng.stepWeek(2));
  for (const ch of banned) {
    assert.ok(!serialized.includes(ch), `banned char U+${ch.charCodeAt(0).toString(16)} found in serialized state`);
  }
});

console.log(`macro-service tests passed: ${passed}/${passed}`);
