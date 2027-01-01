// Round 12 Wave 3 unit & integration test suite:
//   1. housing-credit-live.mjs (25-gu + 17-sido Jeonse/Wolse divergence, DSR, youth RIR, provenance, hardening, checkpoint)
//   2. transit-logistics-live.mjs (OA-12252 metro taps, OSM port-freight, regional_rail KTX/SRT, shocks/policies, isolation, hardening, checkpoint)
//   3. MacroEngine + HTTP serveMacro (/housing-credit, /transit-logistics, port_disruption shock, placebo A/A, policy-advisor)
//   4. scripts/bench-multibranch.mjs (repeatability, EASE configHash, directional checks, CLI/hostile coercion, --markdown)
//   5. Zero banned punctuation (U+2013, U+2014, U+00B7) across all Wave 3 files and outputs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HOUSING_CREDIT_SCHEMA,
  loadHousingCreditData,
  initHousingCreditState,
  stepHousingCreditWeek,
  summarizeHousingCredit,
  serializeHousingCreditState,
  restoreHousingCreditState,
} from '../research/seoulsim/housing-credit-live.mjs';
import {
  TRANSIT_LOGISTICS_SCHEMA,
  loadTransitLogisticsData,
  initTransitLogisticsState,
  stepTransitLogisticsWeek,
  summarizeTransitLogistics,
  serializeTransitLogisticsState,
  restoreTransitLogisticsState,
} from '../research/seoulsim/transit-logistics-live.mjs';
import {
  MacroEngine,
  SUPPORTED_SHOCK_KINDS,
  serveMacro,
} from '../research/seoulsim/macro-service.mjs';
import { advisePolicies } from '../research/seoulsim/policy-advisor.mjs';
import {
  BRANCH_IDS,
  runMultibranchBenchmark,
  formatMultibranchMarkdown,
  resolveOptions,
  parseCliArgs,
} from '../scripts/bench-multibranch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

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

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

console.log('Running housing-transit-multibranch tests...');

// --- 1. housing-credit-live.mjs ---
await test('1. housing-credit-live: week-0 schema, real data load, measured vs estimated provenance, zero -0', () => {
  const data = loadHousingCreditData(REPO_ROOT);
  assert.equal(data.dataSources.economyBaseLoaded, true);
  assert.equal(data.dataSources.economyNationalLoaded, true);
  assert.equal(data.dataSources.economyKrLoaded, true);
  assert.equal(data.dataSources.livingPopLoaded, true);

  const st = initHousingCreditState(data);
  const snap = summarizeHousingCredit(st);
  assert.equal(snap.schema, HOUSING_CREDIT_SCHEMA);
  assert.equal(snap.guCount, 25);
  assert.equal(snap.sidoCount, 17);
  assert.equal(snap.gu.length, 25);
  assert.equal(snap.sido.length, 17);
  assert.equal(snap.estimated, true);
  assert.equal(snap.seoul.estimated, true);
  assert.equal(snap.nation.estimated, true);
  assert.equal(snap.seoul.jeonseIdx, 1);
  assert.equal(snap.seoul.wolseIdx, 1);
  assert.equal(snap.seoul.divergencePp, 0);
  // Exact 2025 Census Table 44 Seoul renter Wolse share: 33.7 / (21.7 + 33.7) = 60.83%
  assert.ok(Math.abs(snap.seoul.wolseSharePct - 60.83) < 0.05, `expected ~60.83%, got ${snap.seoul.wolseSharePct}`);
  assert.equal(snap.measuredBaseline.tenure2025.measured, true);
  assert.equal(snap.measuredBaseline.seoulRentAndMacro2026.measured, true);
  assert.equal(snap.measuredBaseline.historicalRateDivergence.measured, true);
  assert.equal(snap.measuredBaseline.seoulLivingPopYouthShares.measured, true);
  assert.equal(snap.measuredBaseline.nonMeasuredRegionalRentRatios.measured, false);
  assert.equal(snap.measuredBaseline.modelParameters.measured, false);
  assertFiniteNoNegZero(snap, 'housingWeek0');
  assert.ok(!BANNED_PUNCT_RE.test(JSON.stringify(snap)), 'housing snapshot must contain zero banned punctuation');

  // Missing-file fallback parity
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-hc-fb-'));
  try {
    const fbData = loadHousingCreditData(emptyDir);
    assert.equal(fbData.dataSources.economyBaseLoaded, false);
    const fbSnap = summarizeHousingCredit(initHousingCreditState(fbData));
    assert.equal(fbSnap.guCount, 25);
    assert.equal(fbSnap.sidoCount, 17);
    assertFiniteNoNegZero(fbSnap, 'housingFallback');
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

await test('2. housing-credit-live: BOK +1.5pp rate-hike Jeonse/Wolse divergence & supply/balance relief + non-Seoul isolation', () => {
  const data = loadHousingCreditData(REPO_ROOT);
  const sBase = initHousingCreditState(data);
  const sHike = initHousingCreditState(data);
  const sRelief = initHousingCreditState(data);
  const sBusanShock = initHousingCreditState(data);

  for (let w = 0; w < 12; w++) {
    const baseIndS = { rate: 3.25, cpi: 1.0, cpiYoY: 2.7, meanWageMonth: data.seoulBaseMeanWageMonth, rentIdx: 1.0, unemployment: 3.3 };
    const baseIndN = { rate: 3.25, cpi: 1.0, cpiYoY: 2.7, meanWageMonth: data.nationBaseMeanWageMonth, rentIdx: 1.0, unemployment: 3.1 };
    const hikeIndS = { rate: 4.75, cpi: 1.0, cpiYoY: 2.6, meanWageMonth: data.seoulBaseMeanWageMonth, rentIdx: 0.997, unemployment: 3.5 };
    const hikeIndN = { rate: 4.75, cpi: 1.0, cpiYoY: 2.6, meanWageMonth: data.nationBaseMeanWageMonth, rentIdx: 0.997, unemployment: 3.3 };

    stepHousingCreditWeek(sBase, { econPolicy: { baseRate: 3.25 }, seoulInd: baseIndS, natInd: baseIndN });
    stepHousingCreditWeek(sHike, { econPolicy: { baseRate: 4.75 }, seoulInd: hikeIndS, natInd: hikeIndN });
    stepHousingCreditWeek(sRelief, {
      seoulPolicy: { housing: 1 },
      nationPolicy: { balance: 0.85, local: 0.08 },
      econPolicy: { baseRate: 4.75 },
      seoulInd: hikeIndS,
      natInd: hikeIndN,
    });
    stepHousingCreditWeek(sBusanShock, {
      econPolicy: { baseRate: 3.25 },
      seoulInd: baseIndS,
      natInd: baseIndN,
      activeShocks: [{ kind: 'inflation_shock', region: '부산', severity: 0.9 }],
    });
  }

  const baseSum = summarizeHousingCredit(sBase);
  const hikeSum = summarizeHousingCredit(sHike);
  const reliefSum = summarizeHousingCredit(sRelief);
  const busanSum = summarizeHousingCredit(sBusanShock);

  assert.ok(hikeSum.seoul.jeonseIdx < baseSum.seoul.jeonseIdx, 'rate hike must soften Jeonse');
  assert.ok(hikeSum.seoul.wolseIdx > baseSum.seoul.wolseIdx, 'rate hike must lift Wolse');
  assert.ok(hikeSum.seoul.divergencePp > baseSum.seoul.divergencePp, 'rate hike must widen Wolse-Jeonse divergence');
  assert.ok(hikeSum.seoul.conversionRatePct > baseSum.seoul.conversionRatePct, 'rate hike must lift conversion rate');
  assert.ok(hikeSum.seoul.wolseSharePct > baseSum.seoul.wolseSharePct, 'rate hike must lift Wolse shift share');
  assert.ok(hikeSum.seoul.dsrStressPct > baseSum.seoul.dsrStressPct, 'rate hike must lift household DSR stress');
  assert.ok(hikeSum.seoul.highDsrSharePct > baseSum.seoul.highDsrSharePct, 'rate hike must lift high-DSR share');
  assert.ok(hikeSum.seoul.youthRirPct > baseSum.seoul.youthRirPct, 'rate hike must lift youth RIR');

  assert.ok(reliefSum.seoul.youthRirPct < hikeSum.seoul.youthRirPct, 'housing supply + balance must lower youth RIR');
  assert.ok(
    reliefSum.nation.seoulNonCapitalRirGapPp < hikeSum.nation.seoulNonCapitalRirGapPp,
    'housing supply + balance must narrow Seoul-non-capital RIR gap',
  );

  // Strict non-Seoul shock isolation: Busan inflation_shock causes ZERO change to Seoul housing
  assert.deepEqual(busanSum.seoul, baseSum.seoul, 'Busan shock must not alter Seoul housing metrics');
  assert.ok(busanSum.sido[1].wolseIdx > baseSum.sido[1].wolseIdx, 'Busan shock must affect Busan sido[1]');
});

await test('3. housing-credit-live: compact <4KB checkpoint round-trip, sido[0] tamper sync, TOCTOU & sparse-array hardening', () => {
  const data = loadHousingCreditData(REPO_ROOT);
  const st = initHousingCreditState(data);
  for (let w = 0; w < 4; w++) {
    stepHousingCreditWeek(st, { econPolicy: { baseRate: 4.5 }, seoulPolicy: { housing: 1 } });
  }
  const ckpt = serializeHousingCreditState(st);
  const ckptBytes = JSON.stringify(ckpt).length;
  assert.ok(ckptBytes < 4096, `housing checkpoint must be < 4 KB, got ${ckptBytes} B`);

  const restored = restoreHousingCreditState(ckpt, data);
  assert.deepEqual(summarizeHousingCredit(restored), summarizeHousingCredit(st));

  // Tampered sido[0] must be overwritten by 25-gu aggregate on restore
  const tampered = JSON.parse(JSON.stringify(ckpt));
  tampered.sido[0] = [1.75, 0.75, 8.5, 90.0, 70.0, 60.0];
  const synced = restoreHousingCreditState(tampered, data);
  assert.deepEqual(synced.sido[0], restored.sido[0], 'restore must re-sync sido[0] from restored 25 gus');

  // Hostile TOCTOU getter flipping on second read
  let reads = 0;
  const toctouRaw = {
    schema: HOUSING_CREDIT_SCHEMA,
    get week() {
      reads += 1;
      return reads === 1 ? 5 : -999;
    },
    macro: ckpt.macro,
    gu: ckpt.gu,
    sido: ckpt.sido,
  };
  const rToctou = restoreHousingCreditState(toctouRaw, data);
  assert.equal(rToctou.week, 5, 'single-read TOCTOU must read week once');

  // Sparse array with prototype pollution fallback
  const sparseGu = new Array(25);
  const rSparse = restoreHousingCreditState({ ...ckpt, gu: sparseGu }, data);
  assert.equal(rSparse.week, 0, 'sparse gu array must fall back cleanly to fresh state');

  // Hostile step inputs (1e308, prototype keys, null-proto)
  const hostile = initHousingCreditState(data);
  stepHousingCreditWeek(hostile, {
    seoulPolicy: { wfh: 1e308, housing: 1, share: { __proto__: 99, constructor: 99, welfare: 1e308 } },
    nationPolicy: { balance: -1e308, local: 1e308, share: { toString: 1, soc: 1e308 } },
    econPolicy: { baseRate: 1e308, rentCapPct: -1e308 },
    seoulInd: { rate: 1e308, cpi: 1e308, meanWageMonth: 1e308, rentIdx: 1e308, unemployment: 1e308 },
    activeShocks: [{ kind: 'inflation_shock', region: 'all', severity: 1e308 }],
  });
  assertFiniteNoNegZero(summarizeHousingCredit(hostile), 'housingHostile');
});

// --- 2. transit-logistics-live.mjs ---
await test('4. transit-logistics-live: real 3-dataset load, measured vs estimated provenance, fallback parity', () => {
  const data = loadTransitLogisticsData(REPO_ROOT);
  assert.equal(data.dataSources.seoulMetroLoaded, true);
  assert.equal(data.dataSources.portFreightLoaded, true);
  assert.equal(data.dataSources.regionalRailLoaded, true);
  assert.equal(data.metroStationCount, 305);
  assert.equal(data.systemDailyTaps, 11356836);
  assert.equal(data.portTerminalCount, 7);
  assert.equal(data.portIcCount, 31);
  assert.equal(data.totalPortAreaHa, 911);
  assert.equal(data.regionalRailLineCount, 21);

  const st = initTransitLogisticsState(data);
  const snap = summarizeTransitLogistics(st);
  assert.equal(snap.schema, TRANSIT_LOGISTICS_SCHEMA);
  assert.equal(snap.hubCount, 12);
  assert.equal(snap.portClusterCount, 3);
  assert.equal(snap.ktxCorridorCount, 8);
  assert.equal(snap.estimated, true);
  assert.equal(snap.measuredBaseline.seoulMetroTaps.measured, true);
  assert.equal(snap.measuredBaseline.seoulMetroTaps.crowdingConversionMeasured, false);
  assert.equal(snap.measuredBaseline.busanPortFootprints.measured, false);
  assert.equal(snap.measuredBaseline.regionalRailTopology.measured, false);
  assert.equal(snap.measuredBaseline.modelParameters.measured, false);
  assertFiniteNoNegZero(snap, 'transitWeek0');
  assert.ok(!BANNED_PUNCT_RE.test(JSON.stringify(snap)), 'transit snapshot must contain zero banned punctuation');

  // Missing-file fallback parity
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-tl-fb-'));
  try {
    const fbData = loadTransitLogisticsData(emptyDir);
    assert.equal(fbData.dataSources.seoulMetroLoaded, false);
    assert.equal(fbData.dataSources.portFreightLoaded, false);
    assert.equal(fbData.dataSources.regionalRailLoaded, false);
    const fbSnap = summarizeTransitLogistics(initTransitLogisticsState(fbData));
    assert.equal(fbSnap.hubCount, 12);
    assert.equal(fbSnap.portTerminalCount, 7);
    assert.equal(fbSnap.ktxCorridorCount, 8);
    assertFiniteNoNegZero(fbSnap, 'transitFallback');
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

await test('5. transit-logistics-live: policy & shock causality, strict non-Seoul isolation, <4KB checkpoint & tamper re-derivation', () => {
  const data = loadTransitLogisticsData(REPO_ROOT);
  const sBase = initTransitLogisticsState(data);
  const sBusanPort = initTransitLogisticsState(data);
  const sCompound = initTransitLogisticsState(data);
  const sMit = initTransitLogisticsState(data);

  for (let w = 0; w < 4; w++) {
    stepTransitLogisticsWeek(sBase, {});
    stepTransitLogisticsWeek(sBusanPort, {
      activeShocks: [{ kind: 'port_disruption', region: '부산', severity: 0.9 }],
    });
    const compoundShocks = [
      { kind: 'transit_strike', region: '서울', severity: 0.8 },
      { kind: 'port_disruption', region: 'all', severity: 0.85 },
      { kind: 'inflation_shock', region: 'all', severity: 0.6 },
    ];
    stepTransitLogisticsWeek(sCompound, { activeShocks: compoundShocks });
    stepTransitLogisticsWeek(sMit, {
      seoulPolicy: { wfh: 0.4, share: { transit: 0.36 } },
      nationPolicy: { share: { soc: 0.14 }, balance: 0.8 },
      activeShocks: compoundShocks,
    });
  }

  const baseSum = summarizeTransitLogistics(sBase);
  const busanSum = summarizeTransitLogistics(sBusanPort);
  const compSum = summarizeTransitLogistics(sCompound);
  const mitSum = summarizeTransitLogistics(sMit);

  // Strict non-Seoul isolation: Busan port_disruption = EXACT 0 delta on Seoul subway/bus crowding and hubs
  assert.deepEqual(busanSum.seoul, baseSum.seoul, 'Busan port_disruption must cause exact 0 delta on Seoul crowding');
  assert.deepEqual(busanSum.hubs, baseSum.hubs, 'Busan port_disruption must cause exact 0 delta on Seoul hubs');
  assert.ok(busanSum.ports.throughputIndex < baseSum.ports.throughputIndex, 'Busan port_disruption must drop port throughput');
  assert.ok(busanSum.ports.dwellDays > baseSum.ports.dwellDays, 'Busan port_disruption must raise port dwell days');
  assert.ok(busanSum.supplyChain.resilienceIndex < baseSum.supplyChain.resilienceIndex, 'Busan port_disruption must drop supply-chain resilience');

  // Compound shock vs WFH + transit + SOC mitigation
  assert.ok(compSum.seoul.peakSubwayCrowdingPct > baseSum.seoul.peakSubwayCrowdingPct);
  assert.equal(compSum.seoul.crowdingLevel, 'severe');
  assert.equal(compSum.supplyChain.logisticsAlertLevel, 'alert');
  assert.ok(mitSum.seoul.peakSubwayCrowdingPct < compSum.seoul.peakSubwayCrowdingPct);
  assert.ok(mitSum.seoul.busCrowdingPct < compSum.seoul.busCrowdingPct);
  assert.ok(mitSum.supplyChain.resilienceIndex > compSum.supplyChain.resilienceIndex);

  // Compact checkpoint + exact round-trip + tamper re-derivation
  const ckpt = serializeTransitLogisticsState(sCompound);
  const ckptBytes = JSON.stringify(ckpt).length;
  assert.ok(ckptBytes < 4096, `transit checkpoint must be < 4 KB, got ${ckptBytes} B`);
  const restored = restoreTransitLogisticsState(ckpt, data);
  assert.deepEqual(summarizeTransitLogistics(restored), compSum);

  const tampered = JSON.parse(JSON.stringify(ckpt));
  tampered.chain[0] = 99.9; // tampered resilience must be overwritten by derived value from ports/rail/cost/backlog
  const synced = restoreTransitLogisticsState(tampered, data);
  assert.equal(synced.chain.resilienceIndex, restored.chain.resilienceIndex, 'restore must re-derive resilienceIndex');

  // Sparse & hostile checks
  const rSparse = restoreTransitLogisticsState({ ...ckpt, hubs: new Array(12) }, data);
  assert.equal(rSparse.week, 0, 'sparse hubs must fall back to fresh state');
});

// --- 3. MacroEngine, placebo A/A, policy-advisor, and live HTTP serveMacro ---
await test('6. MacroEngine + experiment-runner placebo A/A + policy-advisor + live HTTP (/housing-credit, /transit-logistics, port_disruption)', async () => {
  assert.equal(SUPPORTED_SHOCK_KINDS.length, 10);
  assert.ok(SUPPORTED_SHOCK_KINDS.includes('port_disruption'));

  const eng = new MacroEngine({ seed: 2026, calibration: { enabled: false, autoEveryWeeks: 0 } });
  const before = JSON.stringify(eng.getState());

  // Placebo A/A exact +0 (zero -0) & liveMutated: false
  const aa = eng.runExperiment({ weeks: 6, seed: 2026, calibrationMode: 'off', control: {}, treatment: {} });
  assert.equal(aa.ok, true);
  assert.equal(aa.liveMutated, false);
  for (const [k, v] of Object.entries(aa.ate.housingCredit)) {
    assert.ok(Object.is(v, 0), `placebo ate.housingCredit.${k} must be exact +0, got ${v}`);
  }
  for (const [k, v] of Object.entries(aa.ate.transitLogistics)) {
    assert.ok(Object.is(v, 0), `placebo ate.transitLogistics.${k} must be exact +0, got ${v}`);
  }
  assert.equal(JSON.stringify(eng.getState()), before, 'experiment must not mutate live engine');

  // Policy advisor enrichment preserves 8-dim Pareto & zero live mutation
  const advice = advisePolicies(eng, { objective: 'balanced', weeks: 4, maxCandidates: 5 });
  assert.equal(advice.ok, true);
  assert.equal(advice.liveMutated, false);
  assert.equal(Object.keys(advice.recommended.paretoVector).length, 8);
  assert.equal(typeof advice.controlBaseline.seoulJeonseIdx, 'number');
  assert.equal(typeof advice.controlBaseline.supplyChainResilienceIndex, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.seoulYouthRirPctDelta, 'number');
  assert.equal(typeof advice.recommended.tradeOffs.supplyChainResilienceIndexDelta, 'number');
  assertFiniteNoNegZero(advice, 'policyAdviceWave3');
  assert.equal(JSON.stringify(eng.getState()), before, 'policy-advisor must not mutate live engine');

  // Live HTTP serveMacro 401/200/400
  const token = 'wave3-http-test-token';
  const httpEng = new MacroEngine({ seed: 2026, calibration: { enabled: false, autoEveryWeeks: 0 } });
  const srv = await serveMacro(httpEng, { host: '127.0.0.1', port: 0, token });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    assert.equal((await fetch(`${base}/housing-credit`)).status, 401);
    assert.equal((await fetch(`${base}/transit-logistics`)).status, 401);

    const hcRes = await fetch(`${base}/housing-credit`, { headers: auth });
    assert.equal(hcRes.status, 200);
    const hcJson = await hcRes.json();
    assert.equal(hcJson.schema, HOUSING_CREDIT_SCHEMA);
    assert.equal(hcJson.guCount, 25);
    assert.equal(hcJson.sidoCount, 17);

    const tlRes = await fetch(`${base}/transit-logistics`, { headers: auth });
    assert.equal(tlRes.status, 200);
    const tlJson = await tlRes.json();
    assert.equal(tlJson.schema, TRANSIT_LOGISTICS_SCHEMA);
    assert.equal(tlJson.dataSources.seoulMetroLoaded, true);
    assert.equal(tlJson.dataSources.portFreightLoaded, true);
    assert.equal(tlJson.dataSources.regionalRailLoaded, true);

    const shOk = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ kind: 'port_disruption', region: '부산', severity: 0.85, durationDays: 14 }),
    });
    assert.equal(shOk.status, 200);

    const shBad = await fetch(`${base}/shock`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ kind: 'bogus_wave3_shock', region: 'all', severity: 0.5 }),
    });
    assert.equal(shBad.status, 400);
  } finally {
    await srv.close();
  }
});

// --- 4. scripts/bench-multibranch.mjs ---
await test('7. bench-multibranch: deterministic 2-seed repeatability, 29/29 directional checks, hostile option & CLI coercion', () => {
  const r1 = runMultibranchBenchmark({ seeds: [2026, 2027], weeks: 8 });
  const r2 = runMultibranchBenchmark({ seeds: [2026, 2027], weeks: 8 });
  assert.equal(r1.ok, true);
  assert.equal(r1.manifest.configHash, r2.manifest.configHash);
  assert.equal(r1.branches.length, BRANCH_IDS.length);
  assert.equal(r1.allDirectionalChecksPassed, true);
  assert.equal(r1.allLiveUnmutated, true);
  assert.equal(r1.clientImpact.bootJsDeltaBytes, 0);
  assert.equal(r1.clientImpact.totalJsDeltaBytes, 0);
  assert.equal(r1.estimated, true);
  for (let i = 0; i < r1.branches.length; i++) {
    assert.deepEqual(r1.branches[i].summary, r2.branches[i].summary, `branch ${r1.branches[i].id} must be deterministic`);
  }
  assertFiniteNoNegZero(r1, 'multibranchResult');

  const md = formatMultibranchMarkdown(r1);
  assert.ok(md.includes(r1.manifest.configHash));
  assert.ok(!BANNED_PUNCT_RE.test(md), 'markdown output must have zero banned punctuation');
  assert.ok(!BANNED_PUNCT_RE.test(JSON.stringify(r1)), 'json output must have zero banned punctuation');

  // Hostile options & CLI flag-swallow guard
  const inherited = Object.create({ weeks: 99, seeds: [1] });
  assert.deepEqual(resolveOptions(inherited), { seeds: [2026, 2027, 2028], weeks: 24 });
  assert.deepEqual(resolveOptions([1, 2, 3]), { seeds: [2026, 2027, 2028], weeks: 24 });
  assert.deepEqual(resolveOptions({ weeks: NaN, seeds: [Infinity, -0, 'bad'] }), { seeds: [2026], weeks: 24 });

  const cliGuard = parseCliArgs(['--weeks', '--json', '--md', '--seed', '2029']);
  assert.equal(cliGuard.json, true, '--weeks --json must not swallow --json');
  assert.equal(cliGuard.markdown, true);
  assert.equal(cliGuard.seed, '2029');
  assert.equal(cliGuard.weeks, undefined);
});

// --- 5. Zero banned punctuation across all Wave 3 files ---
await test('8. Zero banned punctuation (U+2013, U+2014, U+00B7) across Wave 3 source & config files', () => {
  const files = [
    'research/seoulsim/housing-credit-live.mjs',
    'research/seoulsim/transit-logistics-live.mjs',
    'research/seoulsim/macro-service.mjs',
    'research/seoulsim/experiment-runner.mjs',
    'research/seoulsim/policy-advisor.mjs',
    'scripts/bench-multibranch.mjs',
    'tests/housing-transit-multibranch.mjs',
    'docker/Dockerfile.rtx5080',
    'docs/BACKGROUND-SIM-ARCHITECTURE.md',
    'docs/research/BACKGROUND-SIM-BENCHMARK.md',
    'docs/research/frontiers/README.md',
    'docs/research/frontiers/topics/public-health.md',
    'docs/research/frontiers/topics/climate-environment.md',
    'docs/research/frontiers/topics/economics.md',
    'docs/research/frontiers/findings/2026-12-24-multibranch-counterfactual-stress.md',
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(txt), `banned punctuation detected in ${rel}`);
  }
});

// ---------------------------------------------------------------------------
// 9. Wave 3 Iteration 2 remediation regressions (isolation, parity, sparse, CLI, provenance)
// ---------------------------------------------------------------------------
await test('9. Wave 3 Iteration 2 regressions: MacroEngine isolation, region parity, sparse checkpoint, CLI TOCTOU, Son et al. provenance', () => {
  // 9a. MacroEngine non-Seoul inflation_shock (Busan, Daegu, Jeju) yields EXACT 0 delta on housingCredit.seoul & all 25 Seoul gus
  const baseEng = new MacroEngine({ seed: 2026, calibration: { enabled: false, autoEveryWeeks: 0 } });
  baseEng.stepWeek(4);
  const baseHc = baseEng.getHousingCreditSnapshot();
  for (const nonSeoul of ['부산', '대구', '제주']) {
    const shEng = new MacroEngine({ seed: 2026, calibration: { enabled: false, autoEveryWeeks: 0 } });
    shEng.applyShock({ kind: 'inflation_shock', region: nonSeoul, severity: 1.0, durationDays: 28, startDay: 0 });
    shEng.stepWeek(4);
    const shHc = shEng.getHousingCreditSnapshot();
    assert.deepStrictEqual(shHc.seoul, baseHc.seoul, `${nonSeoul} inflation_shock must not leak into housingCredit.seoul`);
    assert.deepStrictEqual(shHc.gu, baseHc.gu, `${nonSeoul} inflation_shock must not leak into any of the 25 Seoul gus`);
    const baseSido = baseHc.sido.find(s => s.name === nonSeoul);
    const shSido = shHc.sido.find(s => s.name === nonSeoul);
    assert.ok(shSido.wolseIdx > baseSido.wolseIdx, `${nonSeoul} itself must still respond to inflation_shock`);
  }

  // 9b. Region-format parity: Seoul/강남구, SEOUL/11680, 부산광역시/해운대구, 충청북도/청주시
  const hcData = loadHousingCreditData(REPO_ROOT);
  const hcBase = stepHousingCreditWeek(initHousingCreditState(hcData), {});
  for (const region of ['Seoul/강남구', 'SEOUL/11680']) {
    const hcHit = stepHousingCreditWeek(initHousingCreditState(hcData), {
      activeShocks: [{ kind: 'inflation_shock', region, severity: 0.8 }],
    });
    const gnBase = summarizeHousingCredit(hcBase).gu.find(g => g.code === '11680');
    const gnHit = summarizeHousingCredit(hcHit).gu.find(g => g.code === '11680');
    const jgBase = summarizeHousingCredit(hcBase).gu.find(g => g.code === '11110');
    const jgHit = summarizeHousingCredit(hcHit).gu.find(g => g.code === '11110');
    assert.ok(gnHit.wolseIdx > gnBase.wolseIdx, `${region} must target Gangnam (11680) in housing-credit-live`);
    assert.equal(jgHit.wolseIdx, jgBase.wolseIdx, `${region} must not spill into Jongno (11110)`);
  }

  const hcBusanFull = stepHousingCreditWeek(initHousingCreditState(hcData), {
    activeShocks: [{ kind: 'inflation_shock', region: '부산광역시/해운대구', severity: 0.8 }],
  });
  const sumBaseHc = summarizeHousingCredit(hcBase);
  const sumBusanFull = summarizeHousingCredit(hcBusanFull);
  assert.ok(
    sumBusanFull.sido.find(s => s.name === '부산').wolseIdx > sumBaseHc.sido.find(s => s.name === '부산').wolseIdx,
    '부산광역시/해운대구 must match Busan sido',
  );
  assert.deepStrictEqual(sumBusanFull.seoul, sumBaseHc.seoul, '부산광역시/해운대구 must not leak to Seoul');

  const hcCbFull = stepHousingCreditWeek(initHousingCreditState(hcData), {
    activeShocks: [{ kind: 'inflation_shock', region: '충청북도/청주시', severity: 0.8 }],
  });
  const sumCbFull = summarizeHousingCredit(hcCbFull);
  assert.ok(
    sumCbFull.sido.find(s => s.name === '충북').wolseIdx > sumBaseHc.sido.find(s => s.name === '충북').wolseIdx,
    '충청북도/청주시 must match Chungbuk sido',
  );
  assert.deepStrictEqual(sumCbFull.seoul, sumBaseHc.seoul, '충청북도/청주시 must not leak to Seoul');

  const tlData = loadTransitLogisticsData(REPO_ROOT);
  const tlBase = summarizeTransitLogistics(stepTransitLogisticsWeek(initTransitLogisticsState(tlData), {}));
  for (const region of ['Seoul/강남구', 'SEOUL/11680']) {
    const tlHit = summarizeTransitLogistics(
      stepTransitLogisticsWeek(initTransitLogisticsState(tlData), {
        activeShocks: [{ kind: 'transit_strike', region, severity: 0.9 }],
      }),
    );
    const gnBase = tlBase.hubs.find(h => h.guCode === '11680');
    const gnHit = tlHit.hubs.find(h => h.guCode === '11680');
    assert.ok(gnHit.crowdingPct > gnBase.crowdingPct, `${region} must target Gangnam hub in transit-logistics-live`);
  }

  // Full/English sido + slash parity in transit-logistics-live.mjs (ports & KTX/SRT corridors)
  const stepTlShock = (kind, region) =>
    summarizeTransitLogistics(
      stepTransitLogisticsWeek(initTransitLogisticsState(tlData), {
        activeShocks: [{ kind, region, severity: 0.8 }],
      }),
    );
  const changedCorridors = sum =>
    sum.rail.corridors
      .filter((c, i) => c.reliabilityPct < tlBase.rail.corridors[i].reliabilityPct)
      .map(c => c.id);
  const changedPorts = sum =>
    sum.ports.clusters
      .filter((p, i) => p.throughputIndex < tlBase.ports.clusters[i].throughputIndex)
      .map(p => p.id);

  const tlBusanRef = stepTlShock('transit_strike', '부산/해운대구');
  const tlBusanFull = stepTlShock('transit_strike', '부산광역시/해운대구');
  const tlBusanEn = stepTlShock('transit_strike', 'Busan/해운대구');
  assert.deepStrictEqual(tlBusanFull, tlBusanRef, '부산광역시/해운대구 must match 부산/해운대구 across ports and corridors');
  assert.deepStrictEqual(tlBusanEn, tlBusanRef, 'Busan/해운대구 must match 부산/해운대구 across ports and corridors');
  assert.equal(changedPorts(tlBusanFull).length, 3, '부산광역시/해운대구 must match all 3 Busan port clusters');
  assert.deepStrictEqual(changedCorridors(tlBusanFull), ['ktx-gyeongbu', 'srt-gyeongbu']);

  const tlCbRef = stepTlShock('transit_strike', '충북/청주시');
  const tlCbFullSlash = stepTlShock('transit_strike', '충청북도/청주시');
  const tlCbFullPlain = stepTlShock('transit_strike', '충청북도');
  assert.deepStrictEqual(tlCbFullSlash, tlCbRef, '충청북도/청주시 must match 충북/청주시 across all 5 Chungbuk corridors');
  assert.deepStrictEqual(tlCbFullPlain, tlCbRef, '충청북도 must match 충북/청주시 across all 5 Chungbuk corridors');
  assert.deepStrictEqual(changedCorridors(tlCbFullSlash), [
    'ktx-gyeongbu',
    'srt-gyeongbu',
    'ktx-honam',
    'srt-honam',
    'ktx-jungang',
  ]);

  const tlGwRef = stepTlShock('transit_strike', '강원/강릉시');
  const tlGwFull = stepTlShock('transit_strike', '강원특별자치도/강릉시');
  assert.deepStrictEqual(tlGwFull, tlGwRef, '강원특별자치도/강릉시 must match 강원/강릉시');
  assert.deepStrictEqual(changedCorridors(tlGwFull), ['ktx-gangneung', 'ktx-jungang']);

  const tlBusanPortRef = stepTlShock('port_disruption', '부산/해운대구');
  const tlBusanPortFull = stepTlShock('port_disruption', '부산광역시/해운대구');
  assert.deepStrictEqual(tlBusanPortFull, tlBusanPortRef, '부산광역시/해운대구 must match 부산/해운대구 on port_disruption');
  assert.equal(changedPorts(tlBusanPortFull).length, 3, '부산광역시/해운대구 port_disruption must match all 3 Busan port clusters');
  assert.deepStrictEqual(changedCorridors(tlBusanPortFull), ['ktx-gyeongbu', 'srt-gyeongbu']);

  const tlGnPortRef = stepTlShock('port_disruption', '경남/창원시');
  const tlGnPortFull = stepTlShock('port_disruption', '경상남도/창원시');
  assert.deepStrictEqual(tlGnPortFull, tlGnPortRef, '경상남도/창원시 must match 경남/창원시 on port_disruption');
  assert.equal(changedPorts(tlGnPortFull).length, 3, '경상남도/창원시 must match all 3 Busan port clusters');

  const tlGnStrikeRef = stepTlShock('transit_strike', '경남/창원시');
  const tlGnStrikeFull = stepTlShock('transit_strike', '경상남도/창원시');
  assert.deepStrictEqual(tlGnStrikeFull, tlGnStrikeRef, '경상남도/창원시 must match 경남/창원시 on transit_strike');
  assert.deepStrictEqual(changedCorridors(tlGnStrikeFull), ['ktx-gyeongjeon']);

  // Prototype-safe region key must not match any corridor or port
  const tlProto = stepTlShock('transit_strike', 'toString');
  assert.deepStrictEqual(changedCorridors(tlProto), []);
  assert.deepStrictEqual(changedPorts(tlProto), []);

  // MacroEngine parity: 서울/강남구 vs Seoul/강남구, SEOUL/11680, seoul 강남구
  const runMacroRegion = (kind, region) => {
    const e = new MacroEngine({ seed: 2026, calibration: { enabled: false, autoEveryWeeks: 0 } });
    e.applyShock({ kind, region, severity: 0.8, durationDays: 28, startDay: 0 });
    e.stepWeek(4);
    return { hc: e.getHousingCreditSnapshot(), tl: e.getTransitLogisticsSnapshot() };
  };
  for (const kind of ['inflation_shock', 'transit_strike']) {
    const refOut = runMacroRegion(kind, '서울/강남구');
    for (const alias of ['Seoul/강남구', 'SEOUL/11680', 'seoul 강남구']) {
      const aliasOut = runMacroRegion(kind, alias);
      assert.deepStrictEqual(aliasOut.hc, refOut.hc, `MacroEngine ${kind} housingCredit must match for ${alias}`);
      assert.deepStrictEqual(aliasOut.tl, refOut.tl, `MacroEngine ${kind} transitLogistics must match for ${alias}`);
    }
  }

  // Tightened restoreTransitLogisticsState bounds ([25.0, 200.0] busCrowdingPct, [0.5, 60.0] transitDelayMin)
  const tlStepped = stepTransitLogisticsWeek(initTransitLogisticsState(tlData), {});
  const tlSerBadBus = serializeTransitLogisticsState(tlStepped);
  tlSerBadBus.seoul[0] = 15.0; // below 25.0 step clamp
  assert.equal(restoreTransitLogisticsState(tlSerBadBus, tlData).week, 0, 'busCrowdingPct=15.0 must reject to fresh');
  const tlSerBadDelay = serializeTransitLogisticsState(tlStepped);
  tlSerBadDelay.seoul[1] = 0.2; // below 0.5 step clamp
  assert.equal(restoreTransitLogisticsState(tlSerBadDelay, tlData).week, 0, 'transitDelayMin=0.2 must reject to fresh');

  // 9c. Sparse news, calibration.ledger, & ledger[i].adjustments in MacroEngine.importCheckpoint + sparse argv: 0 Array.prototype[0] trap hits
  let protoHits = 0;
  Object.defineProperty(Array.prototype, 0, {
    configurable: true,
    get() {
      protoHits += 1;
      return undefined;
    },
    set(v) {
      Object.defineProperty(this, 0, { value: v, writable: true, enumerable: true, configurable: true });
    },
  });
  try {
    const ckpt = baseEng.exportCheckpoint();
    const sparseNews = new Array(3);
    sparseNews[2] = { id: 'n1', headlineKo: '테스트 뉴스', estimated: true };
    const sparseAdj = new Array(80);
    sparseAdj[1] = { metric: 'cpiYoY', measured: 2.1, priorEstimated: 2.0, posteriorEstimated: 2.05 };
    sparseAdj[70] = { metric: 'shouldBeCapped', measured: 1.0, priorEstimated: 1.0, posteriorEstimated: 1.0 };
    const sparseLedger = new Array(2);
    sparseLedger[1] = { scope: 'seoul', cycle: 1, week: 1, adjustments: sparseAdj };
    ckpt.news = sparseNews;
    ckpt.calibration = { ...ckpt.calibration, ledger: sparseLedger };
    const restEng = new MacroEngine({ seed: 2026 });
    restEng.importCheckpoint(ckpt);
    assert.equal(protoHits, 0, 'MacroEngine.importCheckpoint must not hit Array.prototype[0] on sparse news/ledger/adjustments');
    const restCkpt = restEng.exportCheckpoint();
    assert.equal(restCkpt.calibration.ledger.length, 1);
    assert.equal(restCkpt.calibration.ledger[0].adjustments.length, 1, 'sparse holes skipped and adjustments capped at <= 64');
    assert.equal(restCkpt.calibration.ledger[0].adjustments[0].metric, 'cpiYoY');

    const sparseArgv = new Array(3);
    sparseArgv[1] = '--json';
    const parsedSparse = parseCliArgs(sparseArgv);
    assert.equal(parsedSparse.json, true);
    assert.equal(protoHits, 0, 'parseCliArgs must not hit Array.prototype[0] on sparse argv');
  } finally {
    delete Array.prototype[0];
  }

  // 9d. parseCliArgs single-read Proxy TOCTOU & non-coercible object hardening
  for (const rawList of [
    ['--weeks', '8', '--seeds', '2026', '--json'],
    ['--weeks', '--json'],
  ]) {
    const counts = Object.create(null);
    const proxyArgv = new Proxy(rawList, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) {
          counts[prop] = (counts[prop] || 0) + 1;
          assert.ok(counts[prop] <= 1, `parseCliArgs read argv[${prop}] ${counts[prop]} times (TOCTOU)`);
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const parsed = parseCliArgs(proxyArgv);
    assert.equal(parsed.json, true);
  }
  const hostileCli = parseCliArgs(['--weeks', { toString: 1, valueOf: 2 }, '--json']);
  assert.equal(hostileCli.json, true);
  assert.equal(hostileCli.weeks, undefined);
  assert.deepStrictEqual(parseCliArgs(null), { json: false, markdown: false });

  // 9e. Son et al. (2025) BMC Infectious Diseases 25 provenance entry in bench-multibranch
  const miniBench = runMultibranchBenchmark({ seeds: '2026', weeks: 4 });
  const sonRef = miniBench.measuredReferences.find(r => r.agency && r.agency.includes('Son et al.'));
  assert.ok(sonRef, 'Son et al. reference must be present in measuredReferences');
  assert.equal(sonRef.agency, 'Son et al. (2025) BMC Infectious Diseases 25');
  assert.equal(sonRef.period, '2023-12 to 2024-02');
  assert.equal(sonRef.value, 4.81);
  assert.equal(sonRef.measured, true);
  assert.ok(sonRef.name.includes('measured: false'), 'Son et al. entry must scope 5-layer split as measured: false');
});

console.log(`PASS housing-transit-multibranch (${passed}/9)`);
