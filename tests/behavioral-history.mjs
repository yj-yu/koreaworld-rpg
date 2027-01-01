import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BEHAVIORAL_HISTORY_SCHEMA,
  MAX_BEHAVIORAL_EVENTS,
  BEHAVIORAL_DOMAINS,
  DOMAIN_ACTIONS,
  createBehavioralHistory,
  ensureBehavioralHistory,
  serializeBehavioralHistory,
  recordBehavioralEvent,
  extractBehavioralHistoryFeatures,
  computeBoundedRationalityProfile,
  prospectValue,
  hyperbolicDiscountedValue,
  detectAsymmetricDominance,
  evaluateBoundedRationalChoice,
  allocateDistributionFirst,
  inspectBehavioralHistory,
  aggregateBehavioralHistory,
} from '../research/seoulsim/society/behavioral-history.mjs';
import {
  normalizeWorldBrief,
  ingestWorldBrief,
  runSocialRound,
  computeMindPsyche,
  initMindOpinions,
} from '../research/seoulsim/society/social-loop.mjs';
import {
  buildCitizenGrounding,
  BEHAVIORAL_GAMES,
  runCitizenPanel,
} from '../research/seoulsim/society/simile-grounding.mjs';
import { MindService, serve } from '../research/seoulsim/society/mind-service.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function assertFiniteNoNegZero(val, loc = 'root', depth = 0) {
  if (depth > 20 || val === null || val === undefined) return;
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `Non-finite number at ${loc}: ${val}`);
    assert.ok(!Object.is(val, -0), `Negative zero detected at ${loc}`);
    return;
  }
  if (typeof val === 'string') {
    assert.ok(!BANNED_PUNCT_RE.test(val), `Banned punctuation detected at ${loc}: ${val}`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      assertFiniteNoNegZero(val[i], `${loc}[${i}]`, depth + 1);
    }
    return;
  }
  if (typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      assert.ok(!BANNED_PUNCT_RE.test(k), `Banned punctuation in key at ${loc}.${k}`);
      assertFiniteNoNegZero(v, `${loc}.${k}`, depth + 1);
    }
  }
}

function makeTestMind(id, profileOverride = {}) {
  const p = {
    name: `시민_${id}`,
    age: 34,
    sex: 'F',
    job: '회사원',
    region: '서울 마포구',
    inc: 420,
    commH: 0.9,
    workH: 8.5,
    emp: true,
    ...profileOverride,
  };
  const psyche = computeMindPsyche(id, p, { gameDay: 1 });
  const opinions = initMindOpinions(id, p.age, psyche.traits);
  const grounding = buildCitizenGrounding(id, p, psyche);
  const m = {
    id,
    p,
    psyche,
    opinions,
    grounding,
    ties: {},
    knownNews: [],
    mem: { items: [], add() {} },
  };
  ensureBehavioralHistory(m);
  return m;
}

function pearsonCorr(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  return dx > 0 && dy > 0 ? num / Math.sqrt(dx * dy) : 0;
}

async function reqJson(url) {
  const res = await fetch(url);
  const text = await res.text();
  return { status: res.status, data: JSON.parse(text), text };
}

const t0 = Date.now();
let passed = 0;
async function section(name, fn) {
  await fn();
  passed += 1;
}

// 1. Ring Buffer Ledger & Cap (<= 24)
await section('1. Ring buffer cap, FIFO eviction, dedup & finite invariants', () => {
  const m = makeTestMind('ring_1');
  assert.equal(m.behavioralHistory.schema, BEHAVIORAL_HISTORY_SCHEMA);
  assert.equal(m.behavioralHistory.maxEvents, MAX_BEHAVIORAL_EVENTS);
  assert.equal(serializeBehavioralHistory(m.behavioralHistory), null, 'empty history serializes to null');

  for (let i = 0; i < 36; i++) {
    const domain = BEHAVIORAL_DOMAINS[i % BEHAVIORAL_DOMAINS.length];
    const actions = DOMAIN_ACTIONS[domain];
    const r = recordBehavioralEvent(m, {
      t: i * 12,
      domain,
      action: actions[i % actions.length],
      outcome: ((i % 5) - 2) * 0.35,
      magnitude: 0.2 + (i % 4) * 0.2,
      context: `ev_${i}`,
    });
    assert.equal(r.recorded, true);
    assert.ok(m.behavioralHistory.events.length <= MAX_BEHAVIORAL_EVENTS, 'ring buffer cap must never exceed 24');
  }

  assert.equal(m.behavioralHistory.events.length, 24);
  assert.equal(m.behavioralHistory.totalRecorded, 36);
  assert.equal(m.behavioralHistory.events[0].context, 'ev_12', 'FIFO eviction must keep 24 most recent events');
  assert.equal(m.behavioralHistory.events[23].context, 'ev_35');

  // Dedup check
  const d1 = recordBehavioralEvent(m, { t: 500, domain: 'spending', action: 'cut_discretionary', outcome: -0.2, magnitude: 0.6, context: 'dedup_test' }, { dedupKey: 'day:10:spending' });
  const d2 = recordBehavioralEvent(m, { t: 501, domain: 'spending', action: 'cut_discretionary', outcome: -0.2, magnitude: 0.6, context: 'dedup_test' }, { dedupKey: 'day:10:spending' });
  assert.equal(d1.recorded, true);
  assert.equal(d2.recorded, false);
  assert.equal(d2.reason, 'dedup');

  const view = inspectBehavioralHistory(m);
  assert.equal(view.ok, true);
  assert.equal(view.estimated, true);
  assert.equal(view.eventCount, 24);
  assert.equal(view.totalRecorded, 37);
  assertFiniteNoNegZero(view, 'inspect_ring');
});

// 2. Automatic Evolution in social-loop.mjs & mind-service.mjs (+ ablation respect)
await section('2. Automatic evolution in social-loop & MindService + ablation invariants', async () => {
  const wbNorm = normalizeWorldBrief({
    gameDay: 5,
    week: 2,
    cpiYoY: 3.6,
    transitStrike: true,
    weather: 'dust',
    heatwave: true,
    housingCredit: {
      seoulJeonseIdx: 103.2,
      seoulWolseIdx: 111.5,
      seoulWolseSharePct: 59.4,
      seoulYouthRirPct: 29.1,
      rateHikeStressActive: true,
    },
    transitLogistics: {
      peakSubwayCrowdingPct: 162.5,
      busCrowdingPct: 121.0,
      transitDelayMin: 14.5,
      crowdingLevel: 'severe',
      portThroughputIndex: 94.2,
      ktxReliabilityPct: 97.1,
      resilienceIndex: 78.4,
      logisticsAlertLevel: 'watch',
      portDisruptionActive: false,
    },
    news: [{ id: 'n_infl', text: '물가 상승과 지하철 파업으로 출퇴근 부담이 커졌다', topic: 'wfh', bias: 0.3, salience: 7 }],
  });
  assert.equal(wbNorm.housingCredit?.rateHikeStressActive, true);
  assert.equal(wbNorm.housingCredit?.seoulWolseSharePct, 59.4);
  assert.equal(wbNorm.transitLogistics?.peakSubwayCrowdingPct, 162.5);
  assertFiniteNoNegZero(wbNorm, 'wbNorm');

  const ms = new MindService({ hot: 100 });
  const ids = [];
  for (let i = 0; i < 16; i++) {
    const id = `evo_${i}`;
    ids.push(id);
    ms.mind(id, { age: 22 + i * 3, job: i % 2 ? '회사원' : '자영업', region: '서울 강남구', inc: 260 + i * 35, commH: 1.1 });
  }

  const briefRes = ms.applyWorldBrief(wbNorm);
  assert.ok(briefRes.behavioralEventsAdded >= 16, 'brief should record media/spending/housing behavioral events');
  await ms.tick(120, ids);
  const sRes = ms.socialTick(122, { seed: 7 });
  assert.ok(sRes.behavioralEventsAdded >= 2, 'socialTick should record behavioral events');
  ms.observe('evo_0', 124, '장보기가 너무 비싸서 지출을 줄였다', 'econ', [], 5);

  const stats = ms.stats();
  assert.ok(stats.behavioralEventsTotal > 30);
  assert.ok(stats.avgBehavioralEventsPerHotMind >= 2);
  for (const m of ms.hot.values()) {
    assert.ok(m.behavioralHistory.events.length <= MAX_BEHAVIORAL_EVENTS);
  }
  const sent = ms.sentiment();
  assert.equal(sent.behavioralHistory?.estimated, true);
  assert.equal(sent.worldBrief?.housingCredit?.rateHikeStressActive, true);
  assert.equal(sent.worldBrief?.transitLogistics?.peakSubwayCrowdingPct, 162.5);

  // Verify ablation no_dialogue_or_norms still has exact 0 opinionUpdates, newsSpreads, normUpdates
  const msAbl = new MindService({ hot: 64, ablation: ['no_dialogue_or_norms'] });
  for (let i = 0; i < 12; i++) msAbl.mind(`abl_${i}`, { age: 25 + i * 3, region: '서울 마포구' });
  const rAbl = msAbl.socialTick(10, { seed: 3 });
  assert.equal(rAbl.opinionUpdates, 0);
  assert.equal(rAbl.newsSpreads, 0);
  assert.equal(rAbl.normUpdates, 0);
});

// 3. Compact minds-cold.jsonl Persistence, Legacy Compatibility & Corrupted Checkpoint Recovery
await section('3. Compact minds-cold.jsonl persistence, legacy reload & hostile checkpoint recovery', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-bh-ckpt-'));
  try {
    const ckptPath = path.join(tmpDir, 'minds-cold.jsonl');
    const ms1 = new MindService({ hot: 32, stateFile: ckptPath });
    const m0 = ms1.mind('persist_0', { age: 38, job: '회사원', inc: 480 });
    for (let i = 0; i < 28; i++) {
      recordBehavioralEvent(m0, {
        t: i * 10,
        domain: BEHAVIORAL_DOMAINS[i % 6],
        action: DOMAIN_ACTIONS[BEHAVIORAL_DOMAINS[i % 6]][0],
        outcome: -0.25,
        magnitude: 0.65,
        context: `step_${i}`,
      });
    }
    // Also add an unpopulated mind whose bh must serialize as omitted (0 bytes overhead)
    ms1.mind('empty_0', { age: 29, job: '학생', inc: 180 });
    const saved = ms1.save(ckptPath);
    assert.equal(saved.ok, true);

    const lines = fs.readFileSync(ckptPath, 'utf8').trim().split('\n');
    const recMap = new Map(lines.map(l => JSON.parse(l)));
    const p0Rec = recMap.get('persist_0');
    const e0Rec = recMap.get('empty_0');
    assert.ok(p0Rec.bh && p0Rec.bh.v === 1, 'populated mind must persist compact bh');
    assert.equal(p0Rec.bh.e.length, 24);
    assert.equal(p0Rec.bh.n, 28);
    assert.ok(JSON.stringify(p0Rec.bh).length < 2000, 'compact bh must stay < 2 KB per citizen');
    assert.ok(!BANNED_PUNCT_RE.test(JSON.stringify(p0Rec.bh)));
    assert.equal(e0Rec.bh, undefined, 'empty behavioralHistory must add 0 bytes to JSONL');

    // Append legacy checkpoint (no bh) and hostile checkpoint (>24 events, __proto__, NaN, -0, banned punct, bad tuples)
    const legacyLine = JSON.stringify(['legacy_1', { mood: 0.15, mem: [[1, '옛날 기억', 'obs', [], 4]] }]);
    const hostileEvents = Array.from({ length: 40 }, (_, idx) => [
      idx * 5,
      idx % 6,
      idx === 3 ? '__proto__' : 'cut_discretionary',
      idx === 2 ? -0 : -0.3,
      0.5,
      `bad${String.fromCharCode(0x2014)}ctx_${idx}`,
    ]);
    hostileEvents.push([null, 'bad_domain', 'x', 0, 0, 'drop']);
    hostileEvents.push(['NaN', 0, 'x', 0, 0, 'drop']);
    const hostileLine = JSON.stringify([
      'hostile_1',
      {
        mood: 0,
        mem: [],
        bh: { v: 1, n: -99, q: 999999999999, e: hostileEvents, __proto__: { polluted: true } },
      },
    ]);
    fs.appendFileSync(ckptPath, legacyLine + '\n' + hostileLine + '\n', 'utf8');

    const ms2 = new MindService({ hot: 32 });
    const loadRes = ms2.load(ckptPath);
    assert.ok(loadRes.loaded >= 4);

    const restoredP0 = ms2.getBehavioralHistory('persist_0', undefined, { promote: false });
    assert.equal(restoredP0.eventCount, 24);
    assert.equal(restoredP0.totalRecorded, 28);
    assert.equal(restoredP0.history[0].context, 'step_4');
    assert.equal(restoredP0.history[23].context, 'step_27');

    const restoredLegacy = ms2.getBehavioralHistory('legacy_1', undefined, { promote: false });
    assert.equal(restoredLegacy.ok, true);
    assert.equal(restoredLegacy.eventCount, 0);
    assert.ok(restoredLegacy.boundedRationality.lossAversionLambda >= 1.4 && restoredLegacy.boundedRationality.lossAversionLambda <= 3.2);

    const restoredHostile = ms2.getBehavioralHistory('hostile_1', undefined, { promote: false });
    assert.equal(restoredHostile.ok, true);
    assert.ok(restoredHostile.eventCount <= 24);
    assert.equal(({}).polluted, undefined, 'prototype must never be polluted');
    assertFiniteNoNegZero(restoredHostile, 'restoredHostile');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 4. Kahneman-Tversky Prospect Theory Loss Aversion (lambda_i in [1.4, 3.2], heterogeneous SD > 0.15)
await section('4. Prospect Theory loss aversion, heterogeneity & simile-grounding compatibility', () => {
  const lambdas = [];
  const minds = [];
  for (let i = 0; i < 80; i++) {
    const m = makeTestMind(`pt_${i}`, {
      age: 19 + (i * 7) % 66,
      inc: 180 + (i * 37) % 800,
      commH: 0.3 + (i % 5) * 0.35,
      workH: 6 + (i % 6),
    });
    minds.push(m);
    // Preserve simile-grounding normalized biasProfile.lossAversion in [0.2, 0.95]
    assert.ok(m.grounding.biasProfile.lossAversion >= 0.2 && m.grounding.biasProfile.lossAversion <= 0.95);
    const br = computeBoundedRationalityProfile(m);
    assert.ok(br.lossAversionLambda >= 1.4 && br.lossAversionLambda <= 3.2, `lambda out of bounds: ${br.lossAversionLambda}`);
    lambdas.push(br.lossAversionLambda);
  }
  const meanL = lambdas.reduce((a, b) => a + b, 0) / lambdas.length;
  const sdL = Math.sqrt(lambdas.reduce((a, b) => a + (b - meanL) ** 2, 0) / lambdas.length);
  assert.ok(meanL >= 1.7 && meanL <= 2.7, `expected mean lambda in [1.7, 2.7], got ${meanL}`);
  assert.ok(sdL > 0.15, `expected heterogeneous lambda SD > 0.15, got ${sdL}`);

  // Value function diminishing sensitivity & loss asymmetry
  const pSample = computeBoundedRationalityProfile(minds[0]);
  const vPos1 = prospectValue(10, pSample);
  const vPos2 = prospectValue(20, pSample);
  const vNeg1 = prospectValue(-10, pSample);
  assert.ok(vPos1 > 0 && vPos2 < 2 * vPos1, 'diminishing sensitivity on gains must hold');
  assert.ok(Math.abs(vNeg1) > vPos1 * 1.3, 'loss must loom larger than equal gain');

  // Positive-EV 50/50 gamble (+120, -100, EV=+10) rejected by high-lambda bounded-rational citizens vs hyper-rational EV
  const gambleSet = {
    domain: 'micro_econ',
    valueScale: 100,
    options: [
      { id: 'safe', netValue: 0 },
      { id: 'gamble', riskProb: 0.5, gain: 120, loss: 100 },
    ],
  };
  let divergedCount = 0;
  for (const m of minds) {
    const ch = evaluateBoundedRationalChoice(m, gambleSet);
    assert.equal(ch.hyperRationalOptionId, 'gamble', 'hyper-rational EV must pick positive-EV gamble');
    if (ch.divergedFromHyperRational && ch.chosenOptionId === 'safe') divergedCount += 1;
  }
  assert.ok(divergedCount >= 60, `expected strong loss-aversion rejection of (+120/-100) gamble, got ${divergedCount}/80`);
});

// 5. Status-Quo / Default Bias
await section('5. Status-Quo / Default bias lifts default option symmetrically', () => {
  const minds = Array.from({ length: 40 }, (_, i) => makeTestMind(`sq_${i}`, { age: 25 + i }));
  let pickAWhenADefault = 0;
  let pickBWhenBDefault = 0;
  const pDefaultA = [];
  for (const m of minds) {
    const rA = evaluateBoundedRationalChoice(m, {
      domain: 'micro_econ',
      options: [
        { id: 'A', netValue: 1.0, isDefault: true },
        { id: 'B', netValue: 1.0, isDefault: false },
      ],
    });
    const rB = evaluateBoundedRationalChoice(m, {
      domain: 'micro_econ',
      options: [
        { id: 'A', netValue: 1.0, isDefault: false },
        { id: 'B', netValue: 1.0, isDefault: true },
      ],
    });
    pDefaultA.push(rA.probabilities.A);
    if (rA.chosenOptionId === 'A') pickAWhenADefault += 1;
    if (rB.chosenOptionId === 'B') pickBWhenBDefault += 1;
    assert.ok(rA.probabilities.A > 0.52);
    assert.ok(rB.probabilities.B > 0.52);
  }
  assert.equal(pickAWhenADefault, 40);
  assert.equal(pickBWhenBDefault, 40);
  const sqVals = minds.map(m => computeBoundedRationalityProfile(m).statusQuoBias);
  assert.ok(pearsonCorr(sqVals, pDefaultA) > 0.9, 'P(default) must scale monotonically with statusQuoBias');
});

// 6. Attraction / Compromise Decoy Effect (Asymmetric Dominance)
await section('6. Asymmetric Dominance (Attraction) & Compromise decoy effects', () => {
  const baseTwo = {
    domain: 'micro_econ',
    valueScale: 10,
    options: [
      { id: 'A', quality: 80, cost: 70 },
      { id: 'B', quality: 60, cost: 50 },
    ],
  };
  const withDecoy = {
    domain: 'micro_econ',
    valueScale: 10,
    options: [
      { id: 'A', quality: 80, cost: 70 },
      { id: 'B', quality: 60, cost: 50 },
      { id: 'D', quality: 72, cost: 75 }, // asymmetrically dominated by A, not by B
    ],
  };
  const domRes = detectAsymmetricDominance(withDecoy.options);
  assert.ok(domRes[0].attractionBonus > 0, 'Target A must receive attractionBonus');
  assert.equal(domRes[1].attractionBonus, 0, 'Competitor B must not receive attractionBonus');
  assert.equal(domRes[2].isDominated, true, 'Decoy D must be flagged isDominated');

  const minds = Array.from({ length: 40 }, (_, i) => makeTestMind(`dec_${i}`, { age: 22 + i, workH: 6 + (i % 6) }));
  let lifted = 0;
  const decoySens = [];
  for (const m of minds) {
    decoySens.push(computeBoundedRationalityProfile(m).decoySensitivity);
    const r2 = evaluateBoundedRationalChoice(m, baseTwo);
    const r3 = evaluateBoundedRationalChoice(m, withDecoy);
    const relShare2 = r2.probabilities.A / (r2.probabilities.A + r2.probabilities.B);
    const relShare3 = r3.probabilities.A / (r3.probabilities.A + r3.probabilities.B);
    if (relShare3 > relShare2 + 0.01) lifted += 1;
  }
  assert.equal(lifted, 40, 'asymmetrically dominated decoy must lift target relative share across citizens');
  const dMean = decoySens.reduce((a, b) => a + b, 0) / decoySens.length;
  const dSd = Math.sqrt(decoySens.reduce((a, b) => a + (b - dMean) ** 2, 0) / decoySens.length);
  assert.ok(dSd > 0.05, 'decoySensitivity must vary heterogeneously across citizens');

  // Compromise effect on 2D tradeoff frontier
  const compromiseFrontier = [
    { id: 'low', quality: 50, cost: 30 },
    { id: 'mid', quality: 75, cost: 55 },
    { id: 'high', quality: 100, cost: 80 },
  ];
  const compDom = detectAsymmetricDominance(compromiseFrontier);
  assert.equal(compDom[0].compromiseBonus, 0);
  assert.ok(compDom[1].compromiseBonus > 0.2, 'interior compromise option must receive compromiseBonus');
  assert.equal(compDom[2].compromiseBonus, 0);
});

// 7. Hyperbolic Present Bias (beta_i-delta_i dynamic preference reversal)
await section('7. Hyperbolic Present Bias dynamic preference reversal vs exponential discounting', () => {
  const m = makeTestMind('hyp_1', { age: 24, inc: 250 });
  const br = computeBoundedRationalityProfile(m);
  assert.ok(br.presentBiasBeta >= 0.55 && br.presentBiasBeta <= 0.98);
  assert.ok(br.longRunDiscountDelta >= 0.88 && br.longRunDiscountDelta <= 0.995);

  // Smaller-sooner (100 at t=0) vs Larger-later (115 at t=1)
  const ssNow = hyperbolicDiscountedValue([100, 0], { presentBiasBeta: 0.72, longRunDiscountDelta: 0.96 });
  const llNext = hyperbolicDiscountedValue([0, 115], { presentBiasBeta: 0.72, longRunDiscountDelta: 0.96 });
  // Shifted forward by 4 periods: 100 at t=4 vs 115 at t=5
  const ssLater = hyperbolicDiscountedValue([0, 0, 0, 0, 100, 0], { presentBiasBeta: 0.72, longRunDiscountDelta: 0.96 });
  const llLater = hyperbolicDiscountedValue([0, 0, 0, 0, 0, 115], { presentBiasBeta: 0.72, longRunDiscountDelta: 0.96 });

  // Hyperbolic reverses preference: prefers SS now (100 > 0.72*0.96*115 = 79.488), prefers LL later (0.96*115 > 100)!
  assert.ok(ssNow.hyperbolic > llNext.hyperbolic, 'present-biased citizen must prefer SS at t=0');
  assert.ok(llLater.hyperbolic > ssLater.hyperbolic, 'present-biased citizen must reverse to LL when shifted to t=4 vs t=5');
  // Exponential discounting NEVER reverses preference (LL > SS in both frames)
  assert.ok(llNext.exponential > ssNow.exponential);
  assert.ok(llLater.exponential > ssLater.exponential);

  // Also test through evaluateBoundedRationalChoice
  const chNow = evaluateBoundedRationalChoice(m, {
    domain: 'spending',
    valueScale: 50,
    options: [
      { id: 'ss_now', payoffs: [100, 0] },
      { id: 'll_next', payoffs: [0, 120] },
    ],
  });
  assert.equal(chNow.hyperRationalOptionId, 'll_next');
  assert.equal(chNow.ok, true);
  assertFiniteNoNegZero(chNow, 'chNow');
});

// 8. Behavioral History Dominating Static Demographics (Pourtaheri & Zareei 2026)
await section('8. Longitudinal behavioral history outweighs static demographics', () => {
  const demoYoung = { age: 25, sex: 'F', job: '학생', region: '서울 마포구', inc: 220, commH: 1.1 };
  const demoOlder = { age: 58, sex: 'M', job: '회사원', region: '부산 해운대구', inc: 780, commH: 0.5 };

  // Same ID seed prefix for demographics test, diverging history vs diverging demographics
  const frugalSameDemo = makeTestMind('bh_ctrl_A', demoYoung);
  const spenderSameDemo = makeTestMind('bh_ctrl_A', demoYoung);
  const frugalDiffDemo = makeTestMind('bh_ctrl_B', demoOlder);

  // Zero-shift backward compatibility check on simile-grounding before populating history
  const gBefore = BEHAVIORAL_GAMES.dictator_share.evaluate(frugalSameDemo, 0);
  const gBeforeDup = BEHAVIORAL_GAMES.dictator_share.evaluate(spenderSameDemo, 0);
  assert.equal(gBefore, gBeforeDup, 'empty behavioralHistory must produce bit-exact simile-grounding scores');

  for (let i = 0; i < 8; i++) {
    recordBehavioralEvent(frugalSameDemo, { t: i * 24, domain: 'spending', action: 'cut_discretionary', outcome: 0.5, magnitude: 0.8, context: 'save' });
    recordBehavioralEvent(frugalDiffDemo, { t: i * 24, domain: 'spending', action: 'cut_discretionary', outcome: 0.5, magnitude: 0.8, context: 'save' });
    recordBehavioralEvent(spenderSameDemo, { t: i * 24, domain: 'spending', action: 'impulse_spend', outcome: 0.5, magnitude: 0.8, context: 'spend' });
  }

  const brFrugal = computeBoundedRationalityProfile(frugalSameDemo);
  assert.ok(brFrugal.historyWeight > 0.50, `populated historyWeight must exceed 0.50, got ${brFrugal.historyWeight}`);
  assert.ok(brFrugal.historyWeight > brFrugal.demographicWeight, 'historyWeight must outweigh demographicWeight');

  const spendChoice = {
    domain: 'spending',
    options: [
      { id: 'save_opt', action: 'cut_discretionary', netValue: 0, austerity: 1.0 },
      { id: 'spend_opt', action: 'impulse_spend', netValue: 0, austerity: -1.0 },
    ],
  };
  const cSameDemoFrugal = evaluateBoundedRationalChoice(frugalSameDemo, spendChoice);
  const cSameDemoSpender = evaluateBoundedRationalChoice(spenderSameDemo, spendChoice);
  const cDiffDemoFrugal = evaluateBoundedRationalChoice(frugalDiffDemo, spendChoice);

  const diffFromHistory = Math.abs(cSameDemoFrugal.probabilities.save_opt - cSameDemoSpender.probabilities.save_opt);
  const diffFromDemographics = Math.abs(cSameDemoFrugal.probabilities.save_opt - cDiffDemoFrugal.probabilities.save_opt);
  assert.ok(
    diffFromHistory > diffFromDemographics * 2,
    `behavioral history gap (${diffFromHistory.toFixed(4)}) must clearly dominate demographic gap (${diffFromDemographics.toFixed(4)})`,
  );
  assert.equal(cSameDemoFrugal.chosenOptionId, 'save_opt');
  assert.equal(cDiffDemoFrugal.chosenOptionId, 'save_opt');
  assert.equal(cSameDemoSpender.chosenOptionId, 'spend_opt');
});

// 9. Calibrated Distribution-First Allocation (Ozkan 2026)
await section('9. Calibrated O(1) Distribution-First Allocation (over-dispersion damping & collapse expansion)', () => {
  const minds = [];
  for (let i = 0; i < 160; i++) {
    const m = makeTestMind(`df_${i}`, { age: 20 + (i % 60), inc: 200 + (i % 10) * 70, commH: 0.3 + (i % 5) * 0.3 });
    recordBehavioralEvent(m, {
      t: 10,
      domain: 'civic',
      action: i % 3 === 0 ? 'help_neighbor' : (i % 3 === 1 ? 'follow_advisory' : 'voice_complaint'),
      outcome: i % 3 === 0 ? 0.6 : -0.2,
      magnitude: 0.6,
      context: 'civic_hist',
    });
    minds.push(m);
  }

  // (a) Already-calibrated skewed Korean survey distribution -> low TVD, no unnecessary damping
  const skewedTarget = [0.09, 0.21, 0.34, 0.25, 0.11];
  const tStart = Date.now();
  const rSkew = allocateDistributionFirst(minds, { domain: 'civic', options: [1, 2, 3, 4, 5], targetDistribution: skewedTarget }, { seed: 'df_skew' });
  const elapsedMs = Date.now() - tStart;
  assert.equal(rSkew.ok, true);
  assert.equal(rSkew.o1CostModel, true);
  assert.equal(rSkew.estimated, true);
  assert.equal(rSkew.sampleCount, 160);
  assert.ok(rSkew.tvdVsCalibrated < 0.03, `expected TVD < 0.03, got ${rSkew.tvdVsCalibrated}`);
  assert.ok(rSkew.empiricalSdRatio >= 0.85 && rSkew.empiricalSdRatio <= 1.10, `skewed empiricalSdRatio out of [0.85, 1.10]: ${rSkew.empiricalSdRatio}`);
  assert.ok(elapsedMs < 150, `O(1) allocation should be fast, took ${elapsedMs} ms`);

  // Grounded rank correlation: higher citizen score -> higher assigned Likert value
  const corr = pearsonCorr(rSkew.assignments.map(a => a.score), rSkew.assignments.map(a => a.value));
  assert.ok(corr > 0.75, `grounded assignment must correlate strongly with citizen latent score, got r=${corr.toFixed(3)}`);

  // (b) Over-dispersed raw Verbalized Sampling overshoot (rawSdRatio ~ 1.45) -> damped strictly into [0.85, 1.10]
  const vsOvershoot = [0.30, 0.10, 0.20, 0.10, 0.30];
  const rDamp = allocateDistributionFirst(minds, { domain: 'civic', options: [1, 2, 3, 4, 5], targetDistribution: vsOvershoot }, { seed: 'df_damp' });
  assert.ok(rDamp.rawSdRatio > 1.26, `expected VS overshoot rawSdRatio > 1.26, got ${rDamp.rawSdRatio}`);
  assert.equal(rDamp.dampingApplied, 'over_dispersion_damped');
  assert.ok(rDamp.calibratedSdRatio >= 0.85 && rDamp.calibratedSdRatio <= 1.10, `damped calibratedSdRatio=${rDamp.calibratedSdRatio}`);
  assert.ok(rDamp.empiricalSdRatio >= 0.85 && rDamp.empiricalSdRatio <= 1.10, `damped empiricalSdRatio=${rDamp.empiricalSdRatio}`);

  // (c) Mode-collapsed input (rawSdRatio < 0.50) -> expanded strictly into [0.85, 1.10]
  const collapsed = [0.01, 0.04, 0.90, 0.04, 0.01];
  const rExp = allocateDistributionFirst(minds, { domain: 'civic', options: [1, 2, 3, 4, 5], targetDistribution: collapsed }, { seed: 'df_exp' });
  assert.ok(rExp.rawSdRatio < 0.50, `expected collapsed rawSdRatio < 0.50, got ${rExp.rawSdRatio}`);
  assert.equal(rExp.dampingApplied, 'mode_collapse_expanded');
  assert.ok(rExp.calibratedSdRatio >= 0.85 && rExp.calibratedSdRatio <= 1.10, `expanded calibratedSdRatio=${rExp.calibratedSdRatio}`);
  assert.ok(rExp.empiricalSdRatio >= 0.85 && rExp.empiricalSdRatio <= 1.10, `expanded empiricalSdRatio=${rExp.empiricalSdRatio}`);

  // (d) Categorical choice-set allocation + simile-grounding runCitizenPanel distribution_first opt-in
  const rCat = allocateDistributionFirst(minds.slice(0, 60), {
    domain: 'commute',
    mode: 'categorical',
    options: [
      { id: 'subway', value: 1, quality: 7, cost: 3, isDefault: true },
      { id: 'wfh', value: 2, quality: 8, cost: 2, remote: 1 },
      { id: 'car', value: 3, quality: 8, cost: 6, remote: -1 },
    ],
    targetDistribution: [0.45, 0.35, 0.20],
  }, { seed: 'df_cat' });
  assert.equal(rCat.assignmentMode, 'categorical');
  assert.equal(rCat.assignments.length, 60);
  assert.ok(rCat.tvdVsCalibrated < 0.03);

  const panelDf = runCitizenPanel(minds, { allocationMode: 'distribution_first', seed: 42 });
  assert.equal(panelDf.distributionFirst?.enabled, true);
  assert.ok(panelDf.distributionFirst.sdRatioMean >= 0.85 && panelDf.distributionFirst.sdRatioMean <= 1.10);
  assert.ok(
    panelDf.diversity.testRetestConsistency >= 0.65,
    `distribution_first must calibrate w2 consistently for high testRetestConsistency, got ${panelDf.diversity.testRetestConsistency}`,
  );
  const panelDf12 = runCitizenPanel(minds.slice(0, 12), { allocationMode: 'distribution_first', seed: 42 });
  assert.ok(
    panelDf12.diversity.testRetestConsistency >= 0.50,
    `12-mind distribution_first testRetestConsistency must stay high vs uncalibrated ~0.30, got ${panelDf12.diversity.testRetestConsistency}`,
  );
  assertFiniteNoNegZero(panelDf, 'panelDf');

  // (e) Regression: Equal-value options preserve rawTargetShares, simplex sum=1, sum(quotas)=N, 0 undefined assignments
  const minds20 = minds.slice(0, 20);
  for (const eqVal of [0, 1, 3]) {
    const eqRes = allocateDistributionFirst(minds20, {
      options: [
        { id: 'a', value: eqVal },
        { id: 'b', value: eqVal },
        { id: 'c', value: eqVal },
      ],
      targetDistribution: [0.3, 0.4, 0.3],
    }, { seed: `eq_${eqVal}` });
    assert.equal(eqRes.dampingApplied, 'none', `equal-value (${eqVal}) must not damp/expand`);
    assert.deepStrictEqual(eqRes.calibratedShares, [0.3, 0.4, 0.3]);
    assert.equal(eqRes.quotas.reduce((a, b) => a + b, 0), 20);
    assert.equal(eqRes.assignments.length, 20);
    assert.ok(eqRes.assignments.every(a => a && typeof a.optionId === 'string'), 'zero undefined assignments on equal-value options');
    const empSum = eqRes.empiricalShares.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(empSum - 1) < 1e-3, `empiricalShares must sum to 1, got ${empSum}`);
    assertFiniteNoNegZero(eqRes, `eqRes_${eqVal}`);
  }

  // (f) Regression: K-aware default refSd (K=2 balanced untouched, K=2 collapsed expands; K=3 uniform untouched, K=3 bimodal damps)
  const binBal = allocateDistributionFirst(minds20, {
    options: ['stay', 'switch'],
    targetDistribution: [0.5, 0.5],
  }, { seed: 'k2_bal' });
  assert.equal(binBal.dampingApplied, 'none', `K=2 balanced [0.5,0.5] must not be damped, got ${binBal.dampingApplied}`);
  assert.equal(binBal.tvdVsRawTarget, 0);
  assert.deepStrictEqual(binBal.calibratedShares, [0.5, 0.5]);

  const binColl = allocateDistributionFirst(minds20, {
    options: [0, 1],
    targetDistribution: [0.98, 0.02],
  }, { seed: 'k2_coll' });
  assert.equal(binColl.dampingApplied, 'mode_collapse_expanded', 'K=2 collapsed [0.98,0.02] must still expand');
  assert.ok(binColl.calibratedSdRatio >= 0.85 && binColl.calibratedSdRatio <= 1.10);

  const triUnif = allocateDistributionFirst(minds.slice(0, 30), {
    options: [1, 2, 3],
    targetDistribution: [1 / 3, 1 / 3, 1 / 3],
  }, { seed: 'k3_unif' });
  assert.equal(triUnif.dampingApplied, 'none', `K=3 uniform must not be over-damped, got ${triUnif.dampingApplied}`);

  const triBimodal = allocateDistributionFirst(minds.slice(0, 30), {
    options: [1, 2, 3],
    targetDistribution: [0.5, 0, 0.5],
  }, { seed: 'k3_bi' });
  assert.equal(triBimodal.dampingApplied, 'over_dispersion_damped', 'K=3 bimodal [0.5,0,0.5] must damp cleanly');
  assert.ok(triBimodal.calibratedSdRatio >= 0.85 && triBimodal.calibratedSdRatio <= 1.10);

  // (g) Regression: Ordered mode sorts options ascending by value (descending options must NOT invert citizen scores)
  const descRes = allocateDistributionFirst(minds.slice(0, 10), {
    mode: 'ordered',
    options: [{ id: 'hi', value: 5 }, { id: 'lo', value: 1 }],
    targetDistribution: [0.5, 0.5],
  }, { seed: 'desc_ord', scoreFn: (_m, idx) => idx });
  assert.equal(descRes.assignments[0].optionId, 'lo', 'lowest-score citizen must receive value=1 (lo)');
  assert.equal(descRes.assignments[0].value, 1);
  assert.equal(descRes.assignments[9].optionId, 'hi', 'highest-score citizen must receive value=5 (hi)');
  assert.equal(descRes.assignments[9].value, 5);

  const desc5 = allocateDistributionFirst(minds.slice(0, 15), {
    mode: 'ordered',
    options: [5, 4, 3, 2, 1],
    targetDistribution: [0.2, 0.2, 0.2, 0.2, 0.2],
  }, { seed: 'desc_5', scoreFn: (_m, idx) => idx });
  assert.equal(desc5.assignments[0].value, 1);
  assert.equal(desc5.assignments[14].value, 5);

  // (h) Regression: Categorical attrs, payoffs, and riskProb passthrough in allocateDistributionFirst
  const catPass = allocateDistributionFirst(minds.slice(0, 12), {
    domain: 'micro_econ',
    options: [
      { id: 'target', value: 1, attrs: [80, 70], payoffs: [50, 20], riskProb: 0.8 },
      { id: 'comp', value: 2, attrs: [70, 80], payoffs: [10, 80], riskProb: 0.6 },
      { id: 'decoy', value: 3, attrs: [75, 65], payoffs: [10, 10], riskProb: 0.5 },
    ],
    targetDistribution: [0.5, 0.35, 0.15],
  }, { seed: 'cat_pass' });
  assert.equal(catPass.assignmentMode, 'categorical', 'attrs/payoffs/riskProb must auto-activate categorical mode');
  assert.equal(catPass.assignments.length, 12);
  assertFiniteNoNegZero(catPass, 'catPass');
});

// 10. Adversarial Hardening Matrix
await section('10. Adversarial hardening matrix (TOCTOU, sparse arrays, -0, proto pollution, non-coercible)', () => {
  // (a) Single-read getter TOCTOU traps
  let savedEReads = 0;
  const hostileSaved = {};
  Object.defineProperty(hostileSaved, 'v', { enumerable: true, get() { return 1; } });
  Object.defineProperty(hostileSaved, 'e', {
    enumerable: true,
    get() {
      savedEReads += 1;
      return savedEReads === 1 ? [[10, 0, 'cut_discretionary', -0.2, 0.5, 'ok']] : [[NaN, 99, '__proto__']];
    },
  });
  const bhToctou = createBehavioralHistory({ id: 'toctou_1' }, hostileSaved);
  assert.equal(savedEReads, 1, `createBehavioralHistory must read saved.e once, read ${savedEReads} times`);
  assert.equal(bhToctou.events.length, 1);

  let gainReads = 0;
  const toctouOpt = { id: 'opt_t' };
  Object.defineProperty(toctouOpt, 'gain', {
    enumerable: true,
    get() {
      gainReads += 1;
      return gainReads === 1 ? 50 : NaN;
    },
  });
  const mT = makeTestMind('toctou_m');
  const chT = evaluateBoundedRationalChoice(mT, { domain: 'micro_econ', options: [toctouOpt, { id: 'opt_b', netValue: 10 }] });
  assert.equal(gainReads, 1, `evaluateBoundedRationalChoice must read opt.gain once, read ${gainReads} times`);
  assertFiniteNoNegZero(chT, 'chT');

  let allocGainReads = 0;
  const allocOpt = { id: 'a1', value: 1 };
  Object.defineProperty(allocOpt, 'gain', {
    enumerable: true,
    get() {
      allocGainReads += 1;
      return allocGainReads === 1 ? 10 : NaN;
    },
  });
  const allocT = allocateDistributionFirst([mT], { options: [allocOpt, { id: 'a2', value: 2, netValue: 5 }] });
  assert.equal(allocGainReads, 1, `allocateDistributionFirst must read ro.gain once, read ${allocGainReads} times`);
  assertFiniteNoNegZero(allocT, 'allocT');

  // Single-read TOCTOU traps across toMindArraySafe, readMindTraits, inspectBehavioralHistory, aggregateBehavioralHistory, runCitizenPanel
  const flipOnce = (val) => {
    let n = 0;
    return {
      get() { n += 1; return n === 1 ? val : null; },
      count: () => n,
    };
  };

  // toMindArraySafe array element getter
  const evilArr = [];
  const fArrElem = flipOnce(makeTestMind('evil_arr_0'));
  Object.defineProperty(evilArr, 0, { enumerable: true, get: fArrElem.get });
  const aggEvilArr = aggregateBehavioralHistory(evilArr);
  assert.equal(aggEvilArr.sampleCount, 1);
  assert.equal(fArrElem.count(), 1, `toMindArraySafe must read mindsMap[0] once, read ${fArrElem.count()} times`);

  const evilArr2 = [];
  const fArrElem2 = flipOnce(makeTestMind('evil_arr_1'));
  Object.defineProperty(evilArr2, 0, { enumerable: true, get: fArrElem2.get });
  const allocEvilArr = allocateDistributionFirst(evilArr2, { options: [1, 2, 3] });
  assert.equal(allocEvilArr.sampleCount, 1);
  assert.equal(fArrElem2.count(), 1);

  // readMindTraits getters on p, psyche, grounding, biasProfile
  const evilMindTraits = { id: 'evil_traits' };
  const fP = flipOnce({ age: 34, inc: 400, commH: 1.0, workH: 8 });
  const fPs = flipOnce({ b5: [0.1, 0.2, 0.3, 0.4, 0.5], jeong: 60, nunchi: 55, stress: true, src: 'money', lonely: false });
  const fBp = flipOnce({ lossAversion: 0.62, statusQuoBias: 0.55, trustPrior: 0.48 });
  const fGr = flipOnce({});
  Object.defineProperty(evilMindTraits, 'p', { enumerable: true, get: fP.get });
  Object.defineProperty(evilMindTraits, 'psyche', { enumerable: true, get: fPs.get });
  Object.defineProperty(evilMindTraits, 'grounding', {
    enumerable: true,
    get() {
      const g = fGr.get();
      if (g) Object.defineProperty(g, 'biasProfile', { enumerable: true, get: fBp.get });
      return g;
    },
  });
  const brEvil = computeBoundedRationalityProfile(evilMindTraits);
  assert.equal(brEvil.id, 'evil_traits');
  assert.equal(fP.count(), 1);
  assert.equal(fPs.count(), 1);
  assert.equal(fGr.count(), 1);
  assert.equal(fBp.count(), 1);

  // inspectBehavioralHistory single-read getter traps on behavioralHistory & its fields
  const bhSample = createBehavioralHistory(makeTestMind('insp_t'));
  recordBehavioralEvent({ id: 'insp_t', behavioralHistory: bhSample }, { t: 12, domain: 'spending', action: 'cut_discretionary', outcome: -0.3, magnitude: 0.6, context: 'cpi' });
  const fBhEvents = flipOnce(bhSample.events);
  const fBhLastT = flipOnce(bhSample.lastRecordedT);
  const fBhDomCounts = flipOnce(bhSample.domainCounts);
  const fBhDomMeans = flipOnce(bhSample.domainMeanOutcome);
  const bhTrapObj = { schema: BEHAVIORAL_HISTORY_SCHEMA, totalRecorded: 1, maxEvents: 24 };
  Object.defineProperty(bhTrapObj, 'events', { enumerable: true, get: fBhEvents.get });
  Object.defineProperty(bhTrapObj, 'lastRecordedT', { enumerable: true, get: fBhLastT.get });
  Object.defineProperty(bhTrapObj, 'domainCounts', { enumerable: true, get: fBhDomCounts.get });
  Object.defineProperty(bhTrapObj, 'domainMeanOutcome', { enumerable: true, get: fBhDomMeans.get });
  const fMindBh = flipOnce(bhTrapObj);
  const evilInspMind = { id: 'insp_t' };
  Object.defineProperty(evilInspMind, 'behavioralHistory', { enumerable: true, get: fMindBh.get });
  const inspRes = inspectBehavioralHistory(evilInspMind);
  assert.equal(inspRes.ok, true);
  assert.equal(inspRes.eventCount, 1);
  assert.equal(inspRes.lastRecordedT, 12);
  assert.ok(fMindBh.count() <= 1, `inspectBehavioralHistory must read behavioralHistory <= 1, read ${fMindBh.count()}`);
  assert.ok(fBhEvents.count() <= 1, `inspectBehavioralHistory must read bh.events <= 1, read ${fBhEvents.count()}`);
  assert.ok(fBhLastT.count() <= 1, `inspectBehavioralHistory must read bh.lastRecordedT <= 1, read ${fBhLastT.count()}`);
  assert.ok(fBhDomCounts.count() <= 1, `inspectBehavioralHistory must read bh.domainCounts <= 1, read ${fBhDomCounts.count()}`);
  assert.ok(fBhDomMeans.count() <= 1, `inspectBehavioralHistory must read bh.domainMeanOutcome <= 1, read ${fBhDomMeans.count()}`);

  // aggregateBehavioralHistory single-read getter traps
  const fAggBhEvents = flipOnce(bhSample.events);
  const fAggDomCounts = flipOnce(bhSample.domainCounts);
  const aggBhTrap = { schema: BEHAVIORAL_HISTORY_SCHEMA };
  Object.defineProperty(aggBhTrap, 'events', { enumerable: true, get: fAggBhEvents.get });
  Object.defineProperty(aggBhTrap, 'domainCounts', { enumerable: true, get: fAggDomCounts.get });
  const fAggMindBh = flipOnce(aggBhTrap);
  const evilAggMind = { id: 'agg_t' };
  Object.defineProperty(evilAggMind, 'behavioralHistory', { enumerable: true, get: fAggMindBh.get });
  const aggTrapRes = aggregateBehavioralHistory([evilAggMind]);
  assert.equal(aggTrapRes.sampleCount, 1);
  assert.equal(aggTrapRes.populatedCount, 1);
  assert.equal(fAggMindBh.count(), 1);
  assert.equal(fAggBhEvents.count(), 1);
  assert.equal(fAggDomCounts.count(), 1);

  // runCitizenPanel single-read getter traps on seed, targetDistributions, worldBrief, sdRatioBounds
  const panelMinds = [makeTestMind('pm_0'), makeTestMind('pm_1'), makeTestMind('pm_2'), makeTestMind('pm_3')];
  const fPanelSeed = flipOnce('panel_seed_1');
  const fPanelTargets = flipOnce({ trust: [0.1, 0.2, 0.4, 0.2, 0.1] });
  const fPanelBrief = flipOnce({ gameDay: 2, cpiYoY: 3.1 });
  const fPanelBounds = flipOnce([0.85, 1.10]);
  const panelOpts = { allocationMode: 'distribution_first' };
  Object.defineProperty(panelOpts, 'seed', { enumerable: true, get: fPanelSeed.get });
  Object.defineProperty(panelOpts, 'targetDistributions', { enumerable: true, get: fPanelTargets.get });
  Object.defineProperty(panelOpts, 'worldBrief', { enumerable: true, get: fPanelBrief.get });
  Object.defineProperty(panelOpts, 'sdRatioBounds', { enumerable: true, get: fPanelBounds.get });
  const panelTrapRes = runCitizenPanel(panelMinds, panelOpts);
  assert.equal(panelTrapRes.ok, true);
  assert.equal(panelTrapRes.distributionFirst?.enabled, true);
  assert.ok(fPanelSeed.count() <= 1, `runCitizenPanel must read seed <= 1, read ${fPanelSeed.count()}`);
  assert.ok(fPanelTargets.count() <= 1, `runCitizenPanel must read targetDistributions <= 1, read ${fPanelTargets.count()}`);
  assert.ok(fPanelBrief.count() <= 1, `runCitizenPanel must read worldBrief <= 1, read ${fPanelBrief.count()}`);
  assert.ok(fPanelBounds.count() <= 1, `runCitizenPanel must read sdRatioBounds <= 1, read ${fPanelBounds.count()}`);

  // (b) Sparse array prototype trap
  let trapHits = 0;
  Object.defineProperty(Array.prototype, 0, {
    configurable: true,
    get() {
      trapHits += 1;
      return [1, 0, 'cut_discretionary', 0, 0.5, 'trap'];
    },
    set(v) {
      Object.defineProperty(this, 0, { value: v, writable: true, enumerable: true, configurable: true });
    },
  });
  try {
    const sparseSaved = { v: 1, e: new Array(5) };
    const bhSp = createBehavioralHistory({ id: 'sp_1' }, sparseSaved);
    assert.equal(bhSp.events.length, 0);
    const hSp = hyperbolicDiscountedValue(new Array(5), { presentBiasBeta: 0.8, longRunDiscountDelta: 0.95 });
    assert.equal(hSp.horizon, 0);
    const chSp = evaluateBoundedRationalChoice(mT, { domain: 'micro_econ', options: new Array(4) });
    assert.equal(chSp.ok, false);
    const alSp = allocateDistributionFirst(new Array(5), { options: new Array(5), targetDistribution: new Array(5) });
    assert.equal(alSp.sampleCount, 0);
    assert.equal(trapHits, 0, `sparse arrays must never trigger Array.prototype[0] trap, got ${trapHits}`);
  } finally {
    delete Array.prototype[0];
  }

  // (c) Duplicate option IDs, forbidden-key collision guards, and extra Object.prototype keys
  const dupChoice = evaluateBoundedRationalChoice(mT, {
    domain: 'micro_econ',
    options: [
      { id: 'same', netValue: 10 },
      { id: 'same', netValue: 0 },
    ],
  });
  assert.equal(Object.keys(dupChoice.probabilities).length, 2, 'duplicate IDs must produce 2 distinct keys');
  assert.equal(Object.keys(dupChoice.utilities).length, 2);
  assert.equal(Object.keys(dupChoice.hyperRationalUtilities).length, 2);
  const dupSum = Object.values(dupChoice.probabilities).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(dupSum - 1) < 0.01, `duplicate ID probabilities must sum to ~1, got ${dupSum}`);

  const collideChoice = evaluateBoundedRationalChoice(mT, {
    domain: 'micro_econ',
    options: [
      { id: 'opt_1', netValue: 10 },
      { id: '__proto__', netValue: 0 },
      { id: 'isPrototypeOf', netValue: 2 },
      { id: 'toLocaleString', netValue: 3 },
      { id: '__defineGetter__', netValue: 4 },
      { id: '__lookupSetter__', netValue: 1 },
    ],
  });
  assert.equal(Object.keys(collideChoice.probabilities).length, 6, 'forbidden-key rename must never collide with opt_1');
  assert.ok(!Object.hasOwn(collideChoice.probabilities, 'isPrototypeOf'));
  assert.ok(!Object.hasOwn(collideChoice.probabilities, 'toLocaleString'));
  assert.ok(!Object.hasOwn(collideChoice.probabilities, '__defineGetter__'));
  assert.ok(!Object.hasOwn(collideChoice.probabilities, '__lookupSetter__'));
  const colSum = Object.values(collideChoice.probabilities).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(colSum - 1) < 0.01, `colliding choice probabilities must sum to ~1, got ${colSum}`);

  const domDup = detectAsymmetricDominance([
    { id: 'opt_1', quality: 80, cost: 40 },
    { id: '__proto__', quality: 75, cost: 45 },
    { id: 'opt_1', quality: 60, cost: 20 },
  ]);
  assert.equal(new Set(domDup.map(x => x.id)).size, 3, 'detectAsymmetricDominance must deduplicate option IDs');

  const allocCollide = allocateDistributionFirst([mT, makeTestMind('ac_2')], {
    mode: 'categorical',
    options: [
      { id: 'opt_2', value: 1, netValue: 10 },
      { id: '__proto__', value: 2, netValue: 0 },
    ],
    targetDistribution: [0.5, 0.5],
  }, { seed: 'ac_col' });
  assert.equal(new Set(allocCollide.options.map(x => x.id)).size, 2, 'allocateDistributionFirst must deduplicate colliding IDs');
  assert.equal(allocCollide.assignments.length, 2);

  // (d) Corrupted bh metadata hardening in ensureBehavioralHistory
  const mCorrupt = makeTestMind('corrupt_meta');
  ensureBehavioralHistory(mCorrupt);
  mCorrupt.behavioralHistory.maxEvents = NaN;
  mCorrupt.behavioralHistory.nextSeq = NaN;
  mCorrupt.behavioralHistory.totalRecorded = NaN;
  const rCorr = recordBehavioralEvent(mCorrupt, { t: 5, domain: 'spending', action: 'cut_discretionary', outcome: -0.1, magnitude: 0.4, context: 'fix' });
  assert.equal(rCorr.recorded, true);
  assert.ok(Number.isFinite(rCorr.event.seq) && rCorr.event.seq === 0);
  assert.ok(Number.isFinite(rCorr.totalRecorded) && rCorr.totalRecorded === 1);
  assert.equal(mCorrupt.behavioralHistory.maxEvents, MAX_BEHAVIORAL_EVENTS);
  for (let i = 0; i < 30; i++) {
    recordBehavioralEvent(mCorrupt, { t: 10 + i, domain: 'spending', action: 'cut_discretionary', outcome: 0, magnitude: 0.3, context: `ev_${i}` });
  }
  assert.equal(mCorrupt.behavioralHistory.events.length, MAX_BEHAVIORAL_EVENTS, 'ring-buffer cap must still evict after metadata repair');

  // (e) Extreme numerics, -0, non-coercible objects, whitespace-padded >32-char forbidden keys, banned punct
  const nonCoercible = { toString: 1, valueOf: 1 };
  const nullProto = Object.create(null);
  nullProto.id = 'np_1';
  const paddedKey = 'constructor' + ' '.repeat(25) + 'x';
  const rExt = recordBehavioralEvent(mT, {
    t: -0,
    domain: 'spending',
    action: paddedKey,
    outcome: '-0',
    magnitude: 1e308,
    context: `note${String.fromCharCode(0x2014, 0x2013, 0x00b7)}end`,
  });
  assert.equal(rExt.recorded, true);
  assert.notEqual(rExt.event.action, paddedKey);
  assertFiniteNoNegZero(rExt, 'rExt');

  const chExt = evaluateBoundedRationalChoice(nonCoercible, {
    domain: nonCoercible,
    referencePoint: -1e308,
    valueScale: Number.MAX_SAFE_INTEGER + 1,
    options: [
      { id: '__proto__', gain: 1e308, loss: -0 },
      { id: paddedKey, netValue: NaN, payoffs: [Infinity, -Infinity, -0, 1e308] },
      { id: nonCoercible, quality: 10, cost: 5 },
    ],
  });
  assert.equal(chExt.ok, true);
  assert.equal(({}).polluted, undefined);
  assertFiniteNoNegZero(chExt, 'chExt');
  assertFiniteNoNegZero(computeBoundedRationalityProfile(nullProto), 'nullProto');

  // (f) Surrogate-safe scrubText truncation, 128-unit ID preservation, single-read opts.historyEnabled &
  //     mind.behavioralHistory in evaluateBoundedRationalChoice, fractional-span K=2 [0, 0.05],
  //     and 10M sparse bh.events / recentDedupKeys compaction in ensureBehavioralHistory.
  const idStraddle1 = 'x'.repeat(63) + '😀'; // 64 code points, 65 UTF-16 code units (straddles offset 64)
  const idStraddle2 = 'a' + '😀'.repeat(32); // 33 code points, 65 UTF-16 code units
  const idMax128Ascii = 'a'.repeat(128);
  const idMax128Emoji = '😀'.repeat(64);
  for (const cid of [idStraddle1, idStraddle2, idMax128Ascii, idMax128Emoji]) {
    const mCid = makeTestMind(cid);
    const profCid = computeBoundedRationalityProfile(mCid);
    assert.equal(profCid.id, cid, `128-unit citizen ID must be preserved intact: len=${cid.length}`);
    assert.equal(profCid.id.isWellFormed(), true, 'citizen ID must remain well-formed UTF-16');
    const inspCid = inspectBehavioralHistory(mCid);
    assert.equal(inspCid.id, cid);
    assert.equal(inspCid.id.isWellFormed(), true);
  }
  // Truncation across astral emoji boundary in scrubText (context maxLen=40, option id maxLen=48, raw lone surrogate)
  const mSurr = makeTestMind('x'.repeat(127) + '😀'); // 129 UTF-16 units -> safely sliced to 127 without lone surrogate
  const profSurr = computeBoundedRationalityProfile(mSurr);
  assert.equal(profSurr.id, 'x'.repeat(127), '129-unit straddling astral ID must slice cleanly to 127 without lone surrogate');
  assert.equal(profSurr.id.isWellFormed(), true);
  const evSurr = recordBehavioralEvent(mSurr, {
    t: 1,
    domain: 'spending',
    action: 'cut_discretionary',
    outcome: 0,
    magnitude: 0.5,
    context: 'c'.repeat(39) + '😀',
  });
  assert.equal(evSurr.recorded, true);
  assert.equal(evSurr.event.context, 'c'.repeat(39), 'context straddling maxLen=40 must not split surrogate pair');
  assert.equal(evSurr.event.context.isWellFormed(), true);
  const evLone = recordBehavioralEvent(mSurr, {
    t: 2,
    domain: 'spending',
    action: 'cut_discretionary',
    outcome: 0,
    magnitude: 0.5,
    context: 'bad' + String.fromCharCode(0xd83d) + 'surrogate',
  });
  assert.equal(evLone.recorded, true);
  assert.equal(evLone.event.context.isWellFormed(), true, 'raw lone surrogate in context must be replaced to well-formed UTF-16');
  const chAstralOpt = evaluateBoundedRationalChoice(mT, {
    domain: 'micro_econ',
    options: [
      { id: 'o'.repeat(47) + '😀', netValue: 5 },
      { id: 'o'.repeat(47) + '😀', netValue: 2 },
    ],
  });
  assert.equal(chAstralOpt.ok, true);
  for (const k of Object.keys(chAstralOpt.probabilities)) {
    assert.equal(k.isWellFormed(), true, `option key must be well-formed UTF-16: ${JSON.stringify(k)}`);
  }

  // Single-read opts.historyEnabled & mind.behavioralHistory inside evaluateBoundedRationalChoice
  const mEvalTrap = makeTestMind('eval_single_read');
  recordBehavioralEvent(mEvalTrap, { t: 10, domain: 'spending', action: 'cut_discretionary', outcome: 0.4, magnitude: 0.7, context: 'cpi' });
  const bhSnap = mEvalTrap.behavioralHistory;
  const fEvalBh = flipOnce(bhSnap);
  const evilChoiceMind = { id: mEvalTrap.id, p: mEvalTrap.p, psyche: mEvalTrap.psyche };
  Object.defineProperty(evilChoiceMind, 'behavioralHistory', { enumerable: true, get: fEvalBh.get });
  let histFlagReads = 0;
  const evilChoiceOpts = {};
  Object.defineProperty(evilChoiceOpts, 'historyEnabled', {
    enumerable: true,
    get() {
      histFlagReads += 1;
      return histFlagReads === 1;
    },
  });
  const evalTrapRes = evaluateBoundedRationalChoice(
    evilChoiceMind,
    {
      domain: 'spending',
      options: [
        { id: 'cut', action: 'cut_discretionary', austerity: 0.9, netValue: 1 },
        { id: 'spend', action: 'impulse_spend', austerity: -0.9, netValue: 1 },
        { id: 'hold', action: 'maintain_budget', austerity: 0.1, netValue: 1 },
      ],
    },
    evilChoiceOpts,
  );
  assert.equal(evalTrapRes.ok, true);
  assert.equal(histFlagReads, 1, `opts.historyEnabled must be read exactly once, got ${histFlagReads}`);
  assert.equal(fEvalBh.count(), 1, `mind.behavioralHistory must be read exactly once in evaluateBoundedRationalChoice, got ${fEvalBh.count()}`);
  assert.equal(evalTrapRes.historyUsed, true);
  assert.ok(
    evalTrapRes.decomposition.some(d => d.historyComponent !== 0),
    'single-read historyEnabled=true must consistently apply historyComponent across options',
  );

  // Fractional-span K=2 [0, 0.05] must scale refSd proportionally and preserve [0.7, 0.3] without flattening
  const fracMinds = Array.from({ length: 100 }, (_, i) => makeTestMind(`frac_${i}`));
  const fracAlloc = allocateDistributionFirst(
    fracMinds,
    {
      options: [
        { id: 'lo', value: 0 },
        { id: 'hi', value: 0.05 },
      ],
      targetDistribution: [0.7, 0.3],
    },
    { seed: 'frac_span_k2' },
  );
  assert.equal(fracAlloc.ok, true);
  assert.equal(fracAlloc.dampingApplied, 'none', `fractional K=2 [0, 0.05] [0.7,0.3] must not be flattened, got ${fracAlloc.dampingApplied}`);
  assert.ok(Math.abs(fracAlloc.calibratedShares[0] - 0.7) < 0.01, `expected calibrated share ~0.7, got ${fracAlloc.calibratedShares[0]}`);
  assert.ok(Math.abs(fracAlloc.calibratedShares[1] - 0.3) < 0.01, `expected calibrated share ~0.3, got ${fracAlloc.calibratedShares[1]}`);
  assert.ok(fracAlloc.tvdVsRawTarget < 0.01, `expected tvd < 0.01, got ${fracAlloc.tvdVsRawTarget}`);
  assertFiniteNoNegZero(fracAlloc, 'fracAlloc');

  // Sparse 10M bh.events & bh.recentDedupKeys compaction in ensureBehavioralHistory (fast, zero prototype trap)
  const mSparse10M = makeTestMind('sparse_10m');
  ensureBehavioralHistory(mSparse10M);
  const hugeSparseEvents = new Array(1e7);
  hugeSparseEvents[1e7 - 1] = { t: 99, domain: 'spending', action: 'cut_discretionary', outcome: 0.2, magnitude: 0.5, context: 'tail' };
  const hugeSparseDedup = new Array(1e7);
  hugeSparseDedup[1e7 - 1] = 'tail_dedup_key';
  mSparse10M.behavioralHistory.events = hugeSparseEvents;
  mSparse10M.behavioralHistory.recentDedupKeys = hugeSparseDedup;
  let sparse10MTrap = 0;
  Object.defineProperty(Array.prototype, 0, {
    configurable: true,
    get() {
      sparse10MTrap += 1;
      return 'proto_trap';
    },
    set(v) {
      Object.defineProperty(this, 0, { value: v, writable: true, enumerable: true, configurable: true });
    },
  });
  try {
    const tStart10M = Date.now();
    const rSp10M = recordBehavioralEvent(
      mSparse10M,
      { t: 100, domain: 'spending', action: 'precautionary_save', outcome: 0.3, magnitude: 0.4, context: 'new' },
      { dedupKey: 'new_key' },
    );
    const elapsed10M = Date.now() - tStart10M;
    assert.equal(rSp10M.recorded, true);
    assert.ok(elapsed10M < 250, `sparse 10M compaction must be fast (<250ms), took ${elapsed10M} ms`);
    assert.equal(sparse10MTrap, 0, `sparse 10M compaction must not trigger Array.prototype[0], got ${sparse10MTrap}`);
    assert.equal(mSparse10M.behavioralHistory.events.length, 2, 'compacted tail event + new event must both be retained');
    assert.ok(mSparse10M.behavioralHistory.recentDedupKeys.includes('tail_dedup_key'));
    assert.ok(mSparse10M.behavioralHistory.recentDedupKeys.includes('new_key'));
  } finally {
    delete Array.prototype[0];
  }
});

// 11. Deterministic Reproducibility & Honest estimated: true Tagging
await section('11. Deterministic reproducibility & honest estimated: true tagging', async () => {
  const runOnce = async () => {
    const ms = new MindService({ hot: 64 });
    const ids = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5'];
    for (let i = 0; i < ids.length; i++) {
      ms.mind(ids[i], { age: 24 + i * 7, job: '회사원', region: '서울 종로구', inc: 300 + i * 60 });
    }
    ms.applyWorldBrief({ gameDay: 3, week: 1, cpiYoY: 3.3, news: [{ id: 'n1', text: '물가 점검', topic: 'tax', bias: 0.1, salience: 6 }] });
    await ms.tick(72, ids);
    ms.socialTick(74, { seed: 99 });
    const agg = ms.behavioralHistorySummary();
    const one = ms.getBehavioralHistory('d0', undefined, { promote: false });
    const alloc = allocateDistributionFirst(ms.hot, { domain: 'spending', options: [1, 2, 3, 4, 5], targetDistribution: [0.1, 0.2, 0.4, 0.2, 0.1] }, { seed: 'rep_1' });
    return { agg, one, alloc };
  };
  const a = await runOnce();
  const b = await runOnce();
  assert.deepStrictEqual(a, b, 'identical inputs and seeds must be deterministically reproducible');
  assert.equal(a.agg.estimated, true);
  assert.equal(a.one.estimated, true);
  assert.equal(a.alloc.estimated, true);
  assert.equal(a.agg.measured, undefined);
  assert.equal(a.one.measured, undefined);
  assert.equal(a.alloc.measured, undefined);
});

// 12. Live MindService HTTP GET /behavioral-history (read-only promote: false + hostile 400 matrix)
await section('12. Live MindService HTTP GET /behavioral-history parity & read-only enforcement', async () => {
  const ms = new MindService({ hot: 4, cold: 32 });
  for (let i = 0; i < 6; i++) {
    const m = ms.mind(`http_${i}`, { age: 22 + i * 8, region: '서울 마포구' });
    recordBehavioralEvent(m, { t: 10 + i, domain: 'commute', action: 'subway_bus', outcome: 0.1, magnitude: 0.5, context: 'http_seed' });
  }
  // http_0 and http_1 were demoted to cold; http_2..http_5 are hot
  assert.equal(ms.hot.size, 4);
  assert.equal(ms.cold.size, 2);
  const srv = await serve(ms, 0);
  try {
    const port = srv.address().port;
    const base = `http://127.0.0.1:${port}`;

    // Aggregate 200
    const agg = await reqJson(`${base}/behavioral-history`);
    assert.equal(agg.status, 200);
    assert.equal(agg.data.ok, true);
    assert.equal(agg.data.estimated, true);
    assert.equal(agg.data.sampleCount, 4);
    assertFiniteNoNegZero(agg.data, 'http_agg');

    // Hot citizen 200 (promoted: true)
    const hotBefore = ms.hot.size;
    const coldBefore = ms.cold.size;
    const promBefore = ms.promotions;
    const hotRes = await reqJson(`${base}/behavioral-history?id=http_5`);
    assert.equal(hotRes.status, 200);
    assert.equal(hotRes.data.ok, true);
    assert.equal(hotRes.data.id, 'http_5');
    assert.equal(hotRes.data.promoted, true);
    assert.equal(hotRes.data.estimated, true);
    assert.equal(hotRes.data.eventCount, 1);

    // Cold citizen 200 (promoted: false, zero mutation)
    const coldRes = await reqJson(`${base}/behavioral-history?id=http_0`);
    assert.equal(coldRes.status, 200);
    assert.equal(coldRes.data.ok, true);
    assert.equal(coldRes.data.id, 'http_0');
    assert.equal(coldRes.data.promoted, false);
    assert.equal(coldRes.data.eventCount, 1);

    // Unknown valid citizen 200 (promoted: false, zero mutation)
    const unkRes = await reqJson(`${base}/behavioral-history?id=never_promoted_999`);
    assert.equal(unkRes.status, 200);
    assert.equal(unkRes.data.ok, true);
    assert.equal(unkRes.data.promoted, false);
    assert.equal(unkRes.data.eventCount, 0);

    // Valid Unicode boundary cases: 64 astral emojis (128 UTF-16 code units), straddling offset-64 astral IDs,
    // 128-char ASCII ID, and 512-char raw padded ID
    for (const validUid of ['😀'.repeat(64), 'x'.repeat(63) + '😀', 'a' + '😀'.repeat(32), 'a'.repeat(128)]) {
      const uidRes = await reqJson(`${base}/behavioral-history?id=${encodeURIComponent(validUid)}`);
      assert.equal(uidRes.status, 200, `valid 128-unit ID must succeed: len=${validUid.length}`);
      assert.equal(uidRes.data.id, validUid, 'HTTP response must preserve full 128-unit ID without truncation');
      assert.equal(uidRes.data.id.isWellFormed(), true, 'HTTP response id must be well-formed UTF-16');
      assert.ok(!/\\ud[89a-f][0-9a-f]{2}/i.test(uidRes.text), 'HTTP JSON wire must never emit lone surrogate escapes');
    }
    const pad512Res = await reqJson(`${base}/behavioral-history?id=${'%20'.repeat(506)}http_5`);
    assert.equal(pad512Res.status, 200, '512-char raw whitespace-padded ID must succeed');
    assert.equal(pad512Res.data.id, 'http_5');

    assert.equal(ms.hot.size, hotBefore, 'read-only GET must not grow ms.hot');
    assert.equal(ms.cold.size, coldBefore, 'read-only GET must not consume ms.cold');
    assert.equal(ms.promotions, promBefore, 'read-only GET must not increment ms.promotions');

    // Hostile ID matrix -> 400 { ok: false, error: 'bad_request', estimated: true }
    const hostileQueries = [
      '?id=',
      '?id=%20%20',
      '?id=http_5&id=http_4',
      '?id=__proto__',
      '?id=constructor',
      '?id=prototype',
      '?id=toString',
      '?id=valueOf',
      '?id=hasOwnProperty',
      '?id=..%2F..%2Fetc%2Fpasswd',
      '?id=a%2Fb',
      '?id=a%5Cb',
      '?id=http_5%0d%0a',
      '?id=%09http_5',
      '?id=bad%00id',
      '?id=%C2%85',
      '?id=%C2%85http_5',
      '?id=%EF%BB%BF',
      '?id=%EF%BB%BFhttp_5',
      `?id=${encodeURIComponent('😀'.repeat(65))}`,
      `?id=${'%20'.repeat(507)}http_5`,
      '?id=bad%E2%80%94id',
      '?id=bad%E2%80%93id',
      '?id=bad%C2%B7id',
      `?id=${'x'.repeat(129)}`,
    ];
    for (const q of hostileQueries) {
      const r = await reqJson(`${base}/behavioral-history${q}`);
      assert.equal(r.status, 400, `expected 400 for ${q}, got ${r.status}`);
      assert.equal(r.data.ok, false);
      assert.equal(r.data.error, 'bad_request');
      assert.equal(r.data.estimated, true);
      assert.ok(!BANNED_PUNCT_RE.test(r.text));
    }
  } finally {
    if (typeof srv.closeAllConnections === 'function') srv.closeAllConnections();
    await new Promise(r => srv.close(r));
  }
});

// 13. Source File Banned-Punctuation Scan across all Wave 1 files
await section('13. Zero banned punctuation across all Wave 1 files', () => {
  const wave1Files = [
    'research/seoulsim/society/behavioral-history.mjs',
    'research/seoulsim/society/social-loop.mjs',
    'research/seoulsim/society/simile-grounding.mjs',
    'research/seoulsim/society/mind-service.mjs',
    'research/nationsim/macro_bridge.py',
    'research/nationsim/backbone.py',
    'tests/behavioral-history.mjs',
  ];
  for (const rel of wave1Files) {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(content), `banned punctuation found in ${rel}`);
  }
});

console.log(`behavioral-history ok (${passed}/13 sections, ${Date.now() - t0} ms)`);
