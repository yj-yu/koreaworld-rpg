#!/usr/bin/env node
// Unit, Pareto invariant, hostile-input, and HTTP verification suite for
// research/seoulsim/policy-advisor.mjs and MacroEngine.advisePolicy / POST /policy-advise.

import assert from 'node:assert/strict';

import {
  POLICY_ADVISOR_SCHEMA,
  SUPPORTED_OBJECTIVES,
  CURATED_POLICY_PACKAGES,
  OBJECTIVE_TARGETED_PACKAGES,
  validatePolicyAdviseSpec,
  advisePolicies,
  advisePolicy,
} from '../research/seoulsim/policy-advisor.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';

const BANNED_PUNCT = /[\u2013\u2014\u00B7]/;
const PARETO_KEYS = [
  'cpiStability',
  'employmentHealth',
  'fiscalDiscipline',
  'fertilityLift',
  'extinctionDefense',
  'socialResilience',
  'governanceSat',
  'climateEnergy',
];

function assertNoNegZero(val, label = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${label} must be finite, got ${val}`);
    assert.ok(!Object.is(val, -0), `${label} must not be -0`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertNoNegZero(val[i], `${label}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) assertNoNegZero(v, `${label}.${k}`);
  }
}

function dominates(vecA, vecB) {
  let better = false;
  for (const k of PARETO_KEYS) {
    if (vecA[k] < vecB[k] - 1e-9) return false;
    if (vecA[k] > vecB[k] + 1e-9) better = true;
  }
  return better;
}

function assertParetoInvariant(res, label) {
  assert.ok(Array.isArray(res.candidates) && res.candidates.length >= 1, `${label}: candidates non-empty`);
  assert.ok(Array.isArray(res.paretoFrontier) && res.paretoFrontier.length >= 1, `${label}: paretoFrontier non-empty`);
  assert.equal(res.paretoCount, res.paretoFrontier.length);
  assert.equal(res.recommended.id, res.paretoFrontier[0].id, `${label}: recommended must be paretoFrontier[0]`);

  const frontierIds = new Set(res.paretoFrontier.map(c => c.id));
  for (const f of res.paretoFrontier) {
    assert.equal(f.isParetoOptimal, true, `${label}: frontier item ${f.id} must be isParetoOptimal`);
    assert.equal(f.dominatedBy.length, 0, `${label}: frontier item ${f.id} must have empty dominatedBy`);
    for (const other of res.candidates) {
      if (other.id === f.id) continue;
      assert.equal(
        dominates(other.paretoVector, f.paretoVector),
        false,
        `${label}: frontier candidate ${f.id} must NOT be dominated by ${other.id}`,
      );
    }
  }

  for (const c of res.candidates) {
    if (frontierIds.has(c.id)) continue;
    assert.equal(c.isParetoOptimal, false, `${label}: non-frontier item ${c.id} must have isParetoOptimal=false`);
    assert.ok(c.dominatedBy.length >= 1, `${label}: non-frontier item ${c.id} must list dominators`);
    const domByFrontier = res.paretoFrontier.some(f => dominates(f.paretoVector, c.paretoVector));
    assert.equal(
      domByFrontier,
      true,
      `${label}: non-frontier item ${c.id} must be dominated by at least one candidate in paretoFrontier`,
    );
  }
}

async function run() {
  // 1. Verify all curated & targeted packages strictly pass schema validation (NO seoul.share.welfare!)
  assert.equal(CURATED_POLICY_PACKAGES.length, 5);
  assert.equal(Object.keys(OBJECTIVE_TARGETED_PACKAGES).length, 6);
  for (const pkg of [...CURATED_POLICY_PACKAGES, ...Object.values(OBJECTIVE_TARGETED_PACKAGES)]) {
    assert.equal(pkg.policy?.seoul?.share?.welfare, undefined, `${pkg.id} must not use invalid seoul.share.welfare`);
    const v = validatePolicyAdviseSpec({
      weeks: 8,
      customCandidates: [{ id: pkg.id, nameKo: pkg.nameKo, nameEn: pkg.nameEn, policy: pkg.policy }],
    });
    assert.equal(v.ok, true, `package ${pkg.id} must validate cleanly: ${v.detail || ''}`);
  }

  // 2. Zero live mutation + deterministic repeatability across identical seeds
  const engine = new MacroEngine({ seed: 2026 });
  engine.stepWeek(2);
  const ckptBefore = engine.exportCheckpoint();
  delete ckptBefore.savedUtcMs;

  const r1 = engine.advisePolicy({ objective: 'balanced', weeks: 8, seed: 2026 });
  const r2 = engine.advisePolicies({ objective: 'balanced', weeks: 8, seed: 2026 });
  const r3 = advisePolicy(engine, { objective: 'balanced', weeks: 8, seed: 2026 });

  const ckptAfter = engine.exportCheckpoint();
  delete ckptAfter.savedUtcMs;
  assert.deepEqual(ckptAfter, ckptBefore, 'advisePolicy must NOT mutate live MacroEngine state');

  assert.equal(r1.ok, true);
  assert.equal(r1.schema, POLICY_ADVISOR_SCHEMA);
  assert.equal(r1.liveMutated, false);
  assert.equal(r1.matchedRng, true);
  assert.equal(r1.estimated, true);
  assert.ok(typeof r1.disclaimer === 'string' && r1.disclaimer.length > 20);
  assert.ok(typeof r1.summaryKo === 'string' && r1.summaryKo.includes('[모형 추정]'));
  assert.ok(typeof r1.summaryEn === 'string' && r1.summaryEn.includes('[Model estimate]'));
  assert.ok(!BANNED_PUNCT.test(JSON.stringify(r1)), 'policy advisor output must contain zero banned punctuation');
  assertNoNegZero(r1, 'balanced');
  assertParetoInvariant(r1, 'balanced');

  // Bit-identical deterministic repeatability (ignoring durationMs)
  const stripTime = obj => ({ ...obj, durationMs: 0 });
  assert.deepEqual(stripTime(r1), stripTime(r2), 'advisePolicy and advisePolicies alias must be bit-identical');
  assert.deepEqual(stripTime(r1), stripTime(r3), 'repeated calls with identical seed must be bit-identical');

  // 3. All 6 objectives: Pareto invariant, finite metrics, distinct targeting
  for (const obj of SUPPORTED_OBJECTIVES) {
    const out = advisePolicies(engine, { objective: obj, weeks: 6, maxCandidates: 6, seed: 2026 });
    assert.equal(out.ok, true, `objective ${obj} must succeed`);
    assert.equal(out.objective, obj);
    assert.equal(out.liveMutated, false);
    assert.equal(out.estimated, true);
    assertNoNegZero(out, `objective:${obj}`);
    assert.ok(!BANNED_PUNCT.test(JSON.stringify(out)), `objective ${obj} must contain zero banned punctuation`);
    assertParetoInvariant(out, `objective:${obj}`);
    if (obj !== 'balanced') {
      assert.equal(out.candidateCount, 6, `objective ${obj} should include 5 curated + 1 targeted package`);
    } else {
      assert.equal(out.candidateCount, 5, 'balanced objective should include 5 curated packages');
    }
  }

  // 4. Shock-conditioned counterfactual advice + packageIds + customCandidates
  const shockAdv = engine.advisePolicy({
    objective: 'social_resilience',
    weeks: 6,
    maxCandidates: 4,
    shocks: [{ kind: 'heatwave', region: '서울', severity: 0.85, durationDays: 28 }],
    packageIds: ['care_and_resilience', 'fiscal_stability', 'urban_safety_resilience'],
    customCandidates: [
      {
        id: 'custom_wfh_equity',
        nameKo: '사용자 정의 재택과 형평',
        nameEn: 'Custom WFH and Equity',
        policy: { seoul: { wfh: 0.4, equity: 0.9, housing: 1 } },
      },
    ],
  });
  assert.equal(shockAdv.ok, true);
  assert.equal(shockAdv.candidateCount, 4);
  assert.equal(shockAdv.shocksApplied.length, 1);
  assert.ok(shockAdv.candidates.some(c => c.id === 'custom_wfh_equity'));
  assertParetoInvariant(shockAdv, 'shock_custom');

  // 5. Hostile & invalid input rejection
  const invalidPayloads = [
    { label: 'weeks > 26', body: { weeks: 999 } },
    { label: 'weeks <= 0', body: { weeks: 0 } },
    { label: 'weeks float', body: { weeks: 2.5 } },
    { label: 'maxCandidates > 8', body: { maxCandidates: 50 } },
    { label: 'maxCandidates <= 0', body: { maxCandidates: 0 } },
    { label: 'invalid objective', body: { objective: 'not_a_real_objective' } },
    { label: 'invalid calibrationMode', body: { calibrationMode: 'magic' } },
    { label: 'too many shocks', body: { shocks: Array.from({ length: 5 }, () => ({ kind: 'heatwave' })) } },
    { label: 'unknown packageId', body: { packageIds: ['does_not_exist'] } },
    { label: 'empty packageIds', body: { packageIds: [] } },
    { label: 'NaN seed', body: { seed: Number.NaN } },
    { label: 'Infinity weeks', body: { weeks: Number.POSITIVE_INFINITY } },
    { label: '__proto__ key', body: JSON.parse('{"__proto__":{"polluted":1},"weeks":4}') },
    {
      label: 'invalid seoul.share.welfare',
      body: {
        customCandidates: [
          { id: 'bad_welfare', policy: { seoul: { share: { welfare: 0.3 } } } },
        ],
      },
    },
    {
      label: 'unsupported policy key',
      body: {
        customCandidates: [
          { id: 'bad_key', policy: { seoul: { nonexistentLever: 1 } } },
        ],
      },
    },
    {
      label: 'duplicate custom id',
      body: {
        customCandidates: [
          { id: 'dup', policy: { seoul: { wfh: 0.2 } } },
          { id: 'dup', policy: { seoul: { wfh: 0.3 } } },
        ],
      },
    },
  ];
  for (const tc of invalidPayloads) {
    const res = engine.advisePolicy(tc.body);
    assert.equal(res.ok, false, `hostile case "${tc.label}" must be rejected`);
    assert.equal(res.error, 'bad_request', `hostile case "${tc.label}" must return bad_request`);
    assert.equal(res.liveMutated, false);
  }
  assert.equal(({}).polluted, undefined, 'prototype must remain clean');

  // 6. Live HTTP POST /policy-advise (401, 400, 200)
  const token = 'pa-test-token';
  const srv = await serveMacro(engine, { host: '127.0.0.1', port: 0, token });
  try {
    const baseUrl = `http://127.0.0.1:${srv.port}`;
    const r401 = await fetch(`${baseUrl}/policy-advise`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ objective: 'balanced', weeks: 4 }),
    });
    assert.equal(r401.status, 401);

    const r400 = await fetch(`${baseUrl}/policy-advise`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        weeks: 4,
        customCandidates: [{ id: 'bad', policy: { seoul: { share: { welfare: 0.3 } } } }],
      }),
    });
    assert.equal(r400.status, 400);
    const b400 = await r400.json();
    assert.equal(b400.ok, false);
    assert.equal(b400.error, 'bad_request');

    const r200 = await fetch(`${baseUrl}/policy-advise`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ objective: 'fertility', weeks: 4, maxCandidates: 4 }),
    });
    assert.equal(r200.status, 200);
    const b200 = await r200.json();
    assert.equal(b200.ok, true);
    assert.equal(b200.liveMutated, false);
    assert.equal(b200.estimated, true);
    assertParetoInvariant(b200, 'http_200');
  } finally {
    await srv.close();
  }

  // 7. Direct JS -0 input normalization (seed, shocks, custom candidate policy and shares)
  const negZeroInput = {
    weeks: 2,
    maxCandidates: 2,
    seed: -0,
    shocks: [{ kind: 'heatwave', region: '서울', severity: -0, durationDays: -0, startDay: -0 }],
    packageIds: [],
    customCandidates: [
      {
        id: 'neg_zero_custom',
        nameKo: '영 입력 정규화',
        nameEn: 'Neg Zero Normalization',
        policy: {
          seoul: { wfh: -0, fare: -0, tax: -0, housing: -0, equity: -0, share: { safety: -0, health: 0.25 } },
          nation: { tax: -0, local: -0, balance: -0, share: { welfare: -0, health: 0.05 } },
          economy: { smallBizSubsidy: -0, rentCapPct: -0, wfh: -0 },
        },
      },
    ],
  };
  const valNegZero = validatePolicyAdviseSpec(negZeroInput);
  assert.equal(valNegZero.ok, true);
  assertNoNegZero(valNegZero.spec, 'valNegZero.spec');
  const advNegZero = advisePolicies(engine, negZeroInput);
  assert.equal(advNegZero.ok, true);
  assertNoNegZero(advNegZero, 'advNegZero');

  console.log('PASS policy-advisor (5 curated + 6 targeted, 7 objectives, strict 8-dim Pareto invariant, zero live mutation, -0 clean, hostile 400 guards, HTTP 200/400/401)');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
