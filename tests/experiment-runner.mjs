#!/usr/bin/env node
// Unit and live HTTP tests for the deterministic twin-forking counterfactual A/B policy lab.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';
import {
  validateExperimentSpec,
  runCounterfactualExperiment,
} from '../research/seoulsim/experiment-runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FORBIDDEN_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const t0 = Date.now();

function assertAllFiniteNumbers(obj, pathStr = 'root') {
  if (typeof obj === 'number') {
    assert.ok(Number.isFinite(obj), `Non-finite number at ${pathStr}: ${obj}`);
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) assertAllFiniteNumbers(obj[i], `${pathStr}[${i}]`);
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) assertAllFiniteNumbers(v, `${pathStr}.${k}`);
  }
}

function stripClock(ckpt) {
  const copy = JSON.parse(JSON.stringify(ckpt));
  delete copy.savedUtcMs;
  return copy;
}

const liveEngine = new MacroEngine({ seed: 2026 });
liveEngine.stepWeek(4);

// 1. Zero live mutation guarantee
{
  const beforeCkpt = stripClock(liveEngine.exportCheckpoint());
  const beforeState = liveEngine.getState();

  const res = liveEngine.runExperiment({
    name: 'Seoul WFH + National Balance + Inflation Shock',
    weeks: 12,
    treatment: {
      policy: {
        seoul: { wfh: 0.3, fare: -0.1 },
        nation: { balance: 0.8, local: 0.05 },
        economy: { baseRate: 2.25 },
      },
      shocks: [{ kind: 'inflation_shock', region: 'all', severity: 0.6, durationDays: 28 }],
    },
  });

  assert.equal(res.ok, true);
  assert.equal(res.liveMutated, false);
  assert.equal(res.matchedRng, true);
  assert.equal(res.estimated, true);
  assert.ok(typeof res.disclaimer === 'string' && res.disclaimer.length > 20);
  assert.equal(res.startWeek, 4);
  assert.equal(res.endWeek, 16);
  assert.equal(res.weeks, 12);
  assertAllFiniteNumbers(res);

  const afterCkpt = stripClock(liveEngine.exportCheckpoint());
  const afterState = liveEngine.getState();
  assert.deepEqual(afterCkpt, beforeCkpt, 'liveEngine checkpoint must be 100% untouched');
  assert.deepEqual(afterState, beforeState, 'liveEngine state must be 100% untouched');
}

// 2. Placebo A/A exact zero ATE across every metric, gu, sido, subgroup, sector, and trajectory point
{
  const aa = runCounterfactualExperiment(liveEngine, {
    name: 'Placebo A/A Zero-ATE Sanity Check',
    weeks: 8,
    control: {},
    treatment: {},
  });
  assert.equal(aa.ok, true);
  assert.equal(aa.seoulGuAte.length, 25);
  assert.equal(aa.seoulGuSummary.count, 25);
  assert.equal(aa.sidoAte.length, 17);
  assert.equal(aa.sidoSummary.count, 17);
  assert.equal(aa.subgroups.seoulDemographics.length, 7);
  assert.equal(aa.subgroups.sectors.length, 16);
  assert.equal(aa.trajectory.length, 8);

  for (const [k, v] of Object.entries(aa.ate.seoul)) assert.equal(v, 0, `placebo ate.seoul.${k} must be 0`);
  for (const [k, v] of Object.entries(aa.ate.nation)) assert.equal(v, 0, `placebo ate.nation.${k} must be 0`);
  for (const [k, v] of Object.entries(aa.ate.opinion.mean)) assert.equal(v, 0, `placebo ate.opinion.mean.${k} must be 0`);
  for (const [k, v] of Object.entries(aa.ate.opinion.support)) assert.equal(v, 0, `placebo ate.opinion.support.${k} must be 0`);
  for (const g of aa.seoulGuAte) {
    assert.equal(g.satDelta, 0);
    assert.equal(g.approvalDelta, 0);
    assert.equal(g.oneRoomMonthDelta, 0);
    assert.equal(g.shopRentMonthDelta, 0);
    assert.equal(g.shopsDelta, 0);
    assert.equal(g.maxLoadDelta, 0);
  }
  for (const s of aa.sidoAte) {
    assert.equal(s.satDelta, 0);
    assert.equal(s.approvalDelta, 0);
    assert.equal(s.jobsChangePctDelta, 0);
    assert.equal(s.employmentDelta, 0);
  }
  for (const d of aa.subgroups.seoulDemographics) assert.equal(d.satDelta, 0);
  assert.equal(aa.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta, 0);
  assert.equal(aa.subgroups.urbanRural.gapRuralMinusUrban.satDelta, 0);
  for (const sec of aa.subgroups.sectors) {
    assert.equal(sec.seoulJobsDeltaPct, 0);
    assert.equal(sec.nationJobsDeltaPct, 0);
    assert.equal(sec.seoulWageDeltaPct, 0);
    assert.equal(sec.nationWageDeltaPct, 0);
  }
  for (const pt of aa.trajectory) {
    assert.equal(pt.seoulCpiYoYDelta, 0);
    assert.equal(pt.nationCpiYoYDelta, 0);
    assert.equal(pt.seoulSatDelta, 0);
    assert.equal(pt.nationSatDelta, 0);
  }
}

// 3. Deterministic reproducibility (identical experiment run twice produces identical output excluding durationMs)
{
  const spec = {
    name: 'Reproducibility Check',
    weeks: 6,
    policy: { seoul: { wfh: 0.25 }, economy: { baseRate: 2.5 } },
  };
  const r1 = runCounterfactualExperiment(liveEngine, spec);
  const r2 = runCounterfactualExperiment(liveEngine, spec);
  assert.equal(r1.experimentId, r2.experimentId);
  const c1 = { ...r1, durationMs: 0 };
  const c2 = { ...r2, durationMs: 0 };
  assert.deepEqual(c1, c2, 'identical counterfactual experiments must be bit-reproducible');
}

// 4. Causal direction checks
{
  // 4a. Seoul WFH reduces commuteMin, lifts Seoul sat, and lifts workers more than retirees/children
  const wfhRes = runCounterfactualExperiment(liveEngine, {
    weeks: 6,
    treatment: { policy: { seoul: { wfh: 0.35 } } },
  });
  assert.equal(wfhRes.ok, true);
  assert.ok(wfhRes.ate.seoul.commuteMin < 0, `expected WFH to cut commuteMin, got ${wfhRes.ate.seoul.commuteMin}`);
  assert.ok(wfhRes.ate.seoul.sat > 0, `expected WFH to raise Seoul sat, got ${wfhRes.ate.seoul.sat}`);
  const byDemo = new Map(wfhRes.subgroups.seoulDemographics.map(d => [d.id, d.satDelta]));
  assert.ok(byDemo.get('worker') > byDemo.get('retiree'), 'worker should benefit more from WFH than retiree');
  assert.ok(byDemo.get('worker') > byDemo.get('child'), 'worker should benefit more from WFH than child');
  assert.ok(wfhRes.subgroups.seoulDemographicsSpread.range > 0);

  // 4b. Combined policy and the marginal effect of transport investment
  const balRes = runCounterfactualExperiment(liveEngine, {
    weeks: 6,
    treatment: { policy: { nation: { balance: 0.9, share: { soc: 0.14 } } } },
  });
  assert.equal(balRes.ok, true);
  assert.equal(balRes.sidoAte.length, 17);
  assert.ok(balRes.ate.nation.sat > 0, `expected national balance + SOC to lift nation sat, got ${balRes.ate.nation.sat}`);
  // Balance allocates capacity by service pressure. That pressure can
  // move across the capital boundary when district inventories change.
  // Recompute both population-weighted effects directly from the 17 rows.
  const capital = new Set(['서울', '인천', '경기']);
  const weighted = inCapital => {
    const rows = balRes.sidoAte.filter(row => capital.has(row.short) === inCapital);
    assert.equal(rows.length, inCapital ? 3 : 14);
    const pop = rows.reduce((sum, row) => sum + row.pop, 0);
    const change = rows.reduce((sum, row) =>
      sum + row.pop * (row.treatmentSat - row.controlSat), 0);
    return Number((change / pop).toFixed(3));
  };
  const tier = balRes.subgroups.regionTier;
  assert.equal(tier.capital.satDelta, weighted(true));
  assert.equal(tier.nonCapital.satDelta, weighted(false));
  assert.equal(tier.gapNonCapitalMinusCapital.satDelta, Number((weighted(false) - weighted(true)).toFixed(3)));
  assert.ok(tier.nonCapital.satDelta > 0 && tier.capital.satDelta > 0);

  // Hold the balancing policy fixed in both arms to isolate transport.
  const transport = runCounterfactualExperiment(liveEngine, {
    weeks: 6,
    control: { policy: { nation: { balance: 0.9 } } },
    treatment: { policy: { nation: { balance: 0.9, share: { soc: 0.14 } } } },
  });
  assert.equal(transport.ok, true);
  assert.deepEqual(transport.sidoAte.map(s => s.treatmentSat), balRes.sidoAte.map(s => s.treatmentSat));
  assert.ok(transport.ate.nation.sat > 0);
  assert.ok(transport.subgroups.urbanRural.gapRuralMinusUrban.satDelta > 0);
  assert.ok(
    transport.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta > 0,
    `expected non-capital to gain relative to capital from transport, got ${transport.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta}`,
  );
  assert.ok(
    balRes.subgroups.urbanRural.gapRuralMinusUrban.satDelta > 0,
    `expected rural sigungu to gain relative to urban, got ${balRes.subgroups.urbanRural.gapRuralMinusUrban.satDelta}`,
  );
  assert.ok(
    balRes.subgroups.urbanRural.urban.count + balRes.subgroups.urbanRural.rural.count === 228,
    'urban + rural sigungu counts must sum to 228',
  );

  // 4c. Inflation shock raises CPI YoY; transit_strike lowers Seoul satisfaction
  const infRes = runCounterfactualExperiment(liveEngine, {
    weeks: 6,
    treatment: {
      shocks: [{ kind: 'inflation_shock', region: 'all', severity: 1.0, durationDays: 42 }],
    },
  });
  assert.equal(infRes.ok, true);
  assert.ok(infRes.ate.nation.cpiYoY > 0, `expected inflation_shock to raise nation CPI YoY, got ${infRes.ate.nation.cpiYoY}`);
  assert.ok(infRes.ate.seoul.cpiYoY > 0, `expected inflation_shock to raise seoul CPI YoY, got ${infRes.ate.seoul.cpiYoY}`);

  const strikeRes = runCounterfactualExperiment(liveEngine, {
    weeks: 4,
    treatment: {
      shocks: [{ kind: 'transit_strike', region: '서울', severity: 0.9, durationDays: 35 }],
    },
  });
  assert.equal(strikeRes.ok, true);
  assert.ok(strikeRes.ate.seoul.sat < 0, `expected transit_strike to lower Seoul sat, got ${strikeRes.ate.seoul.sat}`);
  assert.ok(strikeRes.ate.seoul.commuteMin > 0, `expected transit_strike to raise commuteMin, got ${strikeRes.ate.seoul.commuteMin}`);

  // 4d. Base rate cut lowers interest rate and raises CPI over 26 weeks
  const rateRes = runCounterfactualExperiment(liveEngine, {
    weeks: 26,
    includeTrajectory: false,
    includeSectors: false,
    treatment: { policy: { economy: { baseRate: 1.75 } } },
  });
  assert.equal(rateRes.ok, true);
  assert.ok(rateRes.ate.nation.rate < 0, `expected rate cut to lower nation rate, got ${rateRes.ate.nation.rate}`);
  assert.ok(rateRes.ate.nation.cpiYoY > 0, `expected rate cut to raise nation CPI YoY, got ${rateRes.ate.nation.cpiYoY}`);
  assert.equal(rateRes.trajectory, undefined, 'includeTrajectory: false omits trajectory');
  assert.equal(rateRes.subgroups.sectors, undefined, 'includeSectors: false omits sectors');
}

// 5. autoStep stripped + calibrationMode 'off' vs 'inherit'
{
  const stripped = runCounterfactualExperiment(liveEngine, {
    weeks: 4,
    treatment: {
      policy: {
        seoul: { wfh: 0.2 },
        autoStep: 6,
      },
    },
  });
  assert.equal(stripped.ok, true);
  assert.equal(stripped.endWeek, stripped.startWeek + 4, 'autoStep inside treatment.policy must be stripped so twins stay week-locked');

  const offRes = runCounterfactualExperiment(liveEngine, {
    weeks: 12,
    calibrationMode: 'off',
    treatment: { shocks: [{ kind: 'inflation_shock', severity: 0.8, durationDays: 84 }] },
  });
  const inhRes = runCounterfactualExperiment(liveEngine, {
    weeks: 12,
    calibrationMode: 'inherit',
    treatment: { shocks: [{ kind: 'inflation_shock', severity: 0.8, durationDays: 84 }] },
  });
  assert.equal(offRes.ok, true);
  assert.equal(inhRes.ok, true);
  assert.equal(offRes.calibrationMode, 'off');
  assert.equal(inhRes.calibrationMode, 'inherit');
  // With calibrationMode='inherit', periodic Kalman assimilation runs every 4 weeks and modifies final trajectories vs 'off'
  assert.notEqual(
    offRes.control.finalNation.cpiYoY,
    inhRes.control.finalNation.cpiYoY,
    'calibrationMode inherit vs off should produce distinct calibration behavior',
  );
}

// 6. Strict 400 validation guardrails
{
  const invalidCases = [
    null,
    [],
    { weeks: 0 },
    { weeks: -5 },
    { weeks: 105 },
    { weeks: 1.5 },
    { weeks: NaN },
    { weeks: true },
    { weeks: '12' },
    { calibrationMode: 'always' },
    { seed: 1.2 },
    { seed: false },
    { control: 'bad' },
    { treatment: [] },
    { treatment: { policy: 'bad' } },
    { treatment: { policy: { seoul: 'bad' } } },
    { treatment: { shocks: [{ kind: 'alien_invasion' }] } },
    { treatment: { shocks: Array.from({ length: 17 }, () => ({ kind: 'weather' })) } },
    { includeTrajectory: 'yes' },
    { includeSectors: 1 },
  ];
  for (const bad of invalidCases) {
    const v = validateExperimentSpec(bad);
    assert.equal(v.ok, false, `expected invalid spec to fail: ${JSON.stringify(bad)}`);
    assert.equal(v.error, 'bad_request');
    assert.equal(v.estimated, true);
  }
}

// 7. Live HTTP POST /experiment on serveMacro (auth + CORS + 200 + 400 + zero live mutation)
{
  const token = 'exp-test-secret-token';
  const srvEngine = new MacroEngine({ seed: 2026 });
  srvEngine.stepWeek(2);
  const beforeCkpt = stripClock(srvEngine.exportCheckpoint());

  const srv = await serveMacro(srvEngine, { port: 0, token });
  const base = `http://127.0.0.1:${srv.port}`;
  try {
    // 401 without token
    const unauth = await fetch(`${base}/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ weeks: 4 }),
    });
    assert.equal(unauth.status, 401);

    // 400 on invalid weeks
    const badRes = await fetch(`${base}/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ weeks: 105 }),
    });
    assert.equal(badRes.status, 400);
    const badJson = await badRes.json();
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error, 'bad_request');

    // 200 on valid experiment + CORS header
    const okRes = await fetch(`${base}/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: 'HTTP WFH Experiment',
        weeks: 6,
        treatment: { policy: { seoul: { wfh: 0.3 } } },
      }),
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('access-control-allow-origin'), '*');
    const okJson = await okRes.json();
    assert.equal(okJson.ok, true);
    assert.equal(okJson.seoulGuAte.length, 25);
    assert.equal(okJson.sidoAte.length, 17);
    assert.equal(okJson.liveMutated, false);
    assert.equal(okJson.estimated, true);
    assert.ok(!FORBIDDEN_RE.test(JSON.stringify(okJson)), 'HTTP experiment output must not contain banned punctuation');

    // Verify server's live engine was never mutated
    assert.deepEqual(stripClock(srvEngine.exportCheckpoint()), beforeCkpt);
  } finally {
    await srv.close();
  }
}

// 8. Punctuation hygiene scan on Part B JS files
{
  const files = [
    path.join(ROOT, 'research/seoulsim/experiment-runner.mjs'),
    path.join(ROOT, 'research/seoulsim/macro-service.mjs'),
    path.join(ROOT, 'tests/experiment-runner.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!FORBIDDEN_RE.test(content), `Forbidden punctuation found in ${path.relative(ROOT, f)}`);
  }
}

// 9. Regression (Finding 7): Exact 0 opinion ATE on no-op placebo, empty patch, and unactivated future shock
{
  const opinionPlacebos = [
    ['zero-change wfh=0 placebo', { weeks: 4, control: {}, treatment: { policy: { seoul: { wfh: 0 } } } }],
    ['empty seoul patch', { weeks: 4, control: {}, treatment: { policy: { seoul: {} } } }],
    ['future-only unactivated shock', {
      weeks: 4,
      control: {},
      treatment: { shocks: [{ kind: 'weather', startDay: liveEngine.gameDay + 999, durationDays: 7, severity: 0.5 }] },
    }],
  ];
  for (const [label, spec] of opinionPlacebos) {
    const r = runCounterfactualExperiment(liveEngine, spec);
    assert.equal(r.ok, true, `${label} must succeed`);
    for (const [t, v] of Object.entries(r.ate.opinion.mean)) {
      assert.ok(Object.is(v, 0), `${label}: ate.opinion.mean.${t} must be exact 0, got ${v}`);
    }
    for (const [t, v] of Object.entries(r.ate.opinion.support)) {
      assert.ok(Object.is(v, 0), `${label}: ate.opinion.support.${t} must be exact 0, got ${v}`);
    }
    for (const [role, entry] of Object.entries(r.subgroups.opinionByRole)) {
      for (const [t, v] of Object.entries(entry.meanDelta)) {
        assert.ok(Object.is(v, 0), `${label}: subgroups.opinionByRole.${role}.meanDelta.${t} must be exact 0, got ${v}`);
      }
    }
  }
}

// 10. Regression (Finding 8 & 9): All 10 hostile {toString:1} payloads, __proto__/unknown share keys, and top-level parity -> 400 (0 HTTP 500s)
{
  const hostileJsonPayloads = [
    '{"weeks":2,"name":{"toString":1}}',
    '{"weeks":2,"shocks":[{"kind":"weather","region":{"toString":1}}]}',
    '{"weeks":2,"shocks":[{"kind":"weather","label":{"toString":1}}]}',
    '{"weeks":2,"shocks":[{"kind":"weather","id":{"toString":1}}]}',
    '{"weeks":2,"treatment":{"policy":{"seoul":{"wfh":{"toString":1}}}}}',
    '{"weeks":2,"treatment":{"policy":{"nation":{"tax":{"toString":1}}}}}',
    '{"weeks":2,"treatment":{"policy":{"economy":{"baseRate":{"toString":1}}}}}',
    '{"weeks":2,"treatment":{"policy":{"seoul":{"share":{"transit":{"toString":1}}}}}}',
    '{"weeks":2,"treatment":{"policy":{"seoul":{"share":{"extra":{"toString":1}}}}}}',
    '{"weeks":2,"treatment":{"policy":{"nation":{"share":{"extra":{"toString":1}}}}}}',
    '{"weeks":2,"treatment":{"policy":{"seoul":{"share":{"__proto__":{"polluted":true},"constructor":1,"toString":1}}}}}',
    '{"weeks":2,"treatment":{"policy":{"nation":{"share":{"__proto__":{"polluted":true},"constructor":1,"toString":1}}}}}',
    '{"weeks":2,"treatment":{"policy":{"seoul":{"share":{"evilKey":"not-a-number"}}}}}',
    '{"weeks":2,"treatment":{"policy":{"nation":{"share":{"evilKey":"not-a-number"}}}}}',
    '{"weeks":2,"treatment":{},"policy":"bad"}',
    '{"weeks":2,"treatment":{},"shocks":[{"kind":"invalid"}]}',
    '{"weeks":null}',
    '{"calibrationMode":null}',
    '{"includeTrajectory":null}',
    '{"includeSectors":null}',
    '{"name":null}',
  ];

  const srvEngine = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(srvEngine, { port: 0 });
  const base = `http://127.0.0.1:${srv.port}`;
  try {
    for (const raw of hostileJsonPayloads) {
      const resp = await fetch(`${base}/experiment`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: raw,
      });
      assert.notEqual(resp.status, 500, `POST /experiment with ${raw} must never return HTTP 500`);
      assert.equal(resp.status, 400, `POST /experiment with ${raw} must return HTTP 400, got ${resp.status}`);
      const json = await resp.json();
      assert.equal(json.ok, false);
      assert.equal(json.error, 'bad_request');
    }
    assert.equal(({}).polluted, undefined, 'Object.prototype must not be polluted');

    // Valid experiment response exposes strictly canonical allowlisted sector shares (all finite)
    const okResp = await fetch(`${base}/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        weeks: 2,
        treatment: {
          policy: {
            seoul: { share: { transit: 0.35 } },
            nation: { share: { soc: 0.12 } },
          },
        },
      }),
    });
    assert.equal(okResp.status, 200);
    const okData = await okResp.json();
    const seoulKeys = Object.getOwnPropertyNames(okData.treatment.policy.seoul.share).sort();
    const nationKeys = Object.getOwnPropertyNames(okData.treatment.policy.nation.share).sort();
    assert.deepEqual(seoulKeys, ['admin', 'edu', 'health', 'safety', 'transit']);
    assert.deepEqual(nationKeys, ['admin', 'defense', 'edu', 'health', 'industry', 'safety', 'soc', 'welfare']);
    assertAllFiniteNumbers(okData);

    // Extreme finite floats (1e308) in seoul.share and nation.share must normalize cleanly to sum ~1.0 (never collapse to 0)
    const extremeResp = await fetch(`${base}/experiment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        weeks: 2,
        treatment: {
          policy: {
            seoul: { share: { safety: 1e308, health: 1e308 } },
            nation: { share: { welfare: 1e308, health: 1e308 } },
          },
        },
      }),
    });
    assert.equal(extremeResp.status, 200);
    const extremeData = await extremeResp.json();
    const seoulSum = Object.values(extremeData.treatment.policy.seoul.share).reduce((a, b) => a + b, 0);
    const nationSum = Object.values(extremeData.treatment.policy.nation.share).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(seoulSum - 1.0) < 0.02, `seoul.share must sum to ~1.0 on 1e308 inputs, got ${seoulSum}`);
    assert.ok(Math.abs(nationSum - 1.0) < 0.02, `nation.share must sum to ~1.0 on 1e308 inputs, got ${nationSum}`);
    assertAllFiniteNumbers(extremeData);
  } finally {
    await srv.close();
  }

  // Direct JS seed: -0 normalizes to +0, and unsafe integer seed (> MAX_SAFE_INTEGER) is rejected
  const negZeroRes = runCounterfactualExperiment(srvEngine, { weeks: 2, seed: -0 });
  assert.equal(negZeroRes.ok, true);
  assert.equal(Object.is(negZeroRes.seed, 0), true, 'seed: -0 must normalize to 0 (not -0)');
  const unsafeSeedRes = validateExperimentSpec({ weeks: 2, seed: 9007199254740992 });
  assert.equal(unsafeSeedRes.ok, false);
  assert.equal(unsafeSeedRes.error, 'bad_request');
}

console.log(`experiment-runner ok (${Date.now() - t0} ms)`);
