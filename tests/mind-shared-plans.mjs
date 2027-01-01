#!/usr/bin/env node
// Controlled tests of actual MindService /tick, /social-tick and MacroEngine /micro handlers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MindService, serve as serveMinds } from '../research/seoulsim/society/mind-service.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';

const make = () => new MindService({ personaCorpusPath: null });
// No browser can drive a private mind clock or read its snapshots directly.
{
  const mind = make();
  assert.throws(() => serveMinds(mind, 0, { servedOnly: true, host: '0.0.0.0' }), /loopback/);
  const server = await serveMinds(mind, 0, { servedOnly: true, host: '127.0.0.1' });
  const url = 'http://127.0.0.1:' + server.address().port;
  try {
    assert.equal((await fetch(url + '/stats')).status, 200);
    const blocked = await fetch(url + '/social-tick', {
      method: 'POST', headers: { Origin: 'https://example.org' }, body: '{"t":24}',
    });
    assert.equal(blocked.status, 403);
    assert.equal((await fetch(url + '/snapshot', {headers:{'Sec-Fetch-Site':'cross-site'}})).status, 403);
    // Bridge receipts are keyed by ID. Never acknowledge a rejected stop
    // just because that person already has a hot snapshot.
    const tick = async (t, ids) => {
      const res = await fetch(url + '/tick', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t, ids }),
      });
      assert.equal(res.status, 200);
      return res.json();
    };
    const a = 'nsim:0:0', b = 'nsim:1:0', research = 'h:1';
    assert.deepEqual(Object.keys(await tick(12, [a, b])), [a, b]);
    assert.deepEqual(Object.keys(await tick(13, [a])), [a]);
    assert.deepEqual(Object.keys(await tick(12.5, [b, research])), [research]);
    assert.deepEqual(Object.keys(await tick(12.99, [a, b])), [b]);
    assert.deepEqual(Object.keys(mind.snapshot([a, b])), [a, b]);
  } finally { await new Promise(resolve => server.close(resolve)); }
}
const id = i => 'nsim:' + i + ':0';
const stop = (i, t, patch) => ({
  nsim: i, activity: 'out', age: 38, job: '자영업', region: '서울/동작구', place: '서울 동작구',
  stopX: i, stopZ: 1, stopStart: t - 0.15, stopEnd: t + 0.5, seenAt: t, ...patch,
});
async function visit(ms, t, patches = [{}, {}], reverse = false) {
  const entries = patches.map((p, i) => [id(i), stop(i, t, p)]);
  const profiles = Object.fromEntries(reverse ? entries.reverse() : entries);
  return ms.tick(t, Object.keys(profiles), profiles);
}
const round = (ms, t) => ms.socialTick(t, { maxPairs: 1, seed: 41 });

async function scenario(patch, expected, t = 12) {
  const ms = make();
  await visit(ms, 12, [{}, patch]);
  const first = round(ms, t);
  assert.equal(first.pairs, expected);
  assert.equal(first.layerCounts.community, expected);
  for (let i = 1; i < 8; i++) assert.equal(round(ms, t).pairs, 0);
  assert.equal(ms.mind(id(0)).ties[id(1)] || 0, expected * 0.15);
  assert.equal(ms.sentiment().meanMood, expected * 0.03);
  return ms;
}

const near = await scenario({}, 1);
const far = await scenario({ stopX: 100 }, 0);
await scenario({ activity: 'transit' }, 0);
await scenario({}, 0, 14);
await scenario({ stopEnd: 12.1 }, 0, 12.1);
await scenario({ stopStart: 11.99 }, 0);
await scenario({ nsim: 8 }, 0);
await scenario({ stopX: -1 }, 1); // also meet across a grid boundary
await scenario({ stopStart: 12.01 }, 0);
await scenario({}, 0, 11.99);

// Missing fields must not inherit position, and a delayed packet cannot undo departure.
const moved = make();
await visit(moved, 12);
await visit(moved, 12.03, [{}, { stopX: undefined }]);
assert.equal(round(moved, 12.03).pairs, 0);
await visit(moved, 12.04, [{}, { activity: 'transit' }]);
await visit(moved, 12.01);
assert.equal(round(moved, 12.04).pairs, 0);

// Delayed tile packets may not rewind activity, even with a cold checkpoint.
// A late social round must not pair yesterday's people. Another citizen who
// is still within the observation window may join the current round.
const delayed = make();
await visit(delayed, 36, [{ activity: 'transit' }, { activity: 'transit' }]);
assert.deepEqual(await visit(delayed, 12), {});
assert.equal(delayed.hot.get(id(1)).p.activity, 'transit');
assert.equal(delayed.hot.get(id(1)).last, 36);
assert.equal(round(delayed, 12).pairs, 0);
delayed.demote(id(0));
delayed.demote(id(1));
await visit(delayed, 35.98);
assert.equal(delayed.hot.size, 0);
const clockDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-stop-'));
try {
  const file = path.join(clockDir, 'checkpoint');
  delayed.save(file);
  const restored = make();
  restored.load(file);
  await visit(restored, 35.99);
  assert.equal(restored.hot.size, 0);
  await visit(restored, 36.05);
  assert.equal(round(restored, 36.05).pairs, 1);
  round(restored, 84);
  restored.save(file);
  const quiet = make();
  quiet.load(file);
  await visit(quiet, 60);
  assert.equal(quiet.hot.size, 0, 'quiet days also count after a restart');
  assert.equal(round(quiet, 60).pairs, 0);
} finally {
  fs.rmSync(clockDir, { recursive: true, force: true });
}
// A model response can arrive after a newer observation completed.
const pending = make();
const asked = Promise.withResolvers(), release = Promise.withResolvers();
const ask = pending.brain.ask.bind(pending.brain);
pending.brain.ask = async (kind, key, ...args) => {
  if (kind !== 'thought') return ask(kind, key, ...args);
  if (key.endsWith(':12')) {
    asked.resolve();
    await release.promise;
    return { thought: '어제 생각' };
  }
  return { thought: '오늘 생각' };
};
const late = visit(pending, 12, [{}]);
await asked.promise;
await visit(pending, 36, [{ activity: 'transit' }]);
release.resolve();
assert.deepEqual(await late, {}, 'a superseded model reply cannot acknowledge the older stop');
assert.equal(pending.hot.get(id(0)).thought, '오늘 생각');
assert.equal(pending.hot.get(id(0)).last, 36);

const clock = make();
await visit(clock, 12);
assert.equal(clock.socialTick(500000, {}, true).pairs, 0);
assert.equal(clock.sharedAt, 12, 'a research timer cannot advance the shared clock');
await clock.tick(36, [id(3)], { [id(3)]: stop(3, 36) });
assert.equal(round(clock, 12).pairs, 0);
assert.equal(clock.mind(id(0)).encounter, undefined);
await clock.tick(35.98, [id(2)], { [id(2)]: stop(2, 35.98) });
assert.equal(round(clock, 36).pairs, 1);

const partial = make();
await partial.tick(12, [id(0)], { [id(0)]: stop(0, 12) });
await partial.tick(12.1, [id(1)], { [id(1)]: stop(1, 12.1, { stopStart: 12.01 }) });
assert.equal(round(partial, 12.1).pairs, 0); // no common observed interval

// A prior mutual choice changes whom both people choose at a later stop.
const triad = [{}, {}, { stopX: 0 }];
const fresh = make();
await visit(fresh, 36, triad);
assert.equal(round(fresh, 36).pairs, 1);
assert.equal(fresh.mind(id(0)).encounter.peer, id(2));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-shared-stops-'));
try {
  const checkpoint = path.join(dir, 'minds.jsonl');
  near.save(checkpoint);
  assert.doesNotMatch(fs.readFileSync(checkpoint, 'utf8'), /"(stopX|stopZ|stopStart|stopEnd|seenAt)"/);
  const restore = () => {
    const ms = make();
    assert.equal(ms.load(checkpoint).loaded, 2);
    return ms;
  };
  for (const reverse of [false, true]) {
    const ms = restore();
    await visit(ms, 12);
    assert.equal(round(ms, 12).pairs, 0);
    await visit(ms, 36, triad, reverse);
    assert.equal(round(ms, 36).pairs, 1);
    assert.equal(ms.mind(id(0)).encounter.peer, id(1));
    assert.equal(ms.mind(id(1)).ties[id(0)], 0.3);
  }
  const short = [{}, { stopStart: 36 - 2 / 60 }];
  const familiar = restore(), strangers = make();
  await visit(familiar, 36, short);
  await visit(strangers, 36, short);
  assert.equal(round(familiar, 36).pairs, 1);
  assert.equal(round(strangers, 36).pairs, 0);
  const distant = restore();
  await visit(distant, 36, [{}, { stopX: 100 }, { stopX: 0 }]);
  assert.equal(round(distant, 36).pairs, 1);
  assert.equal(distant.mind(id(0)).encounter.peer, id(2));
  const faded = restore();
  await visit(faded, 12 + 8 * 24, triad);
  assert.equal(round(faded, 12 + 8 * 24).pairs, 1);
  assert.equal(faded.mind(id(0)).encounter.peer, id(2));

  // The visit lock survives a restart, but an interrupted greeting cannot
  // be promoted by replaying even identical stop details from the client.
  familiar.save(checkpoint);
  assert.doesNotMatch(fs.readFileSync(checkpoint, 'utf8'), /"(visit|greeting|stopX|stopZ)"/);
  const resumed = restore();
  const sameStops = [0, 1].map(i => stop(i, 36, short[i]));
  for (const ms of [familiar, resumed]) {
    await visit(ms, 36.1, sameStops.map(p => ({ ...p, seenAt: 36.1 })));
    const r = round(ms, 36.1);
    assert.equal(r.pairs, 0);
    assert.equal(r.tieUpdates, ms === familiar ? 1 : 0);
  }
  familiar.save(checkpoint);
  const replay = restore();
  await visit(replay, 36.2, sameStops.map(p => ({ ...p, seenAt: 36.2 })));
  assert.equal(round(replay, 36.2).tieUpdates, 0);
  assert.equal(replay.mind(id(0)).ties[id(1)], 0.3);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
const midnight = make();
await visit(midnight, 23.95);
assert.equal(round(midnight, 23.95).pairs, 1);
await visit(midnight, 24.06, [0, 1].map(() => ({ stopStart: 23.8, stopEnd: 24.45 })));
assert.equal(round(midnight, 24.06).pairs, 0);

// One crowded centroid should not direct everyone's first choice to ID zero.
const crowd = make();
await visit(crowd, 12, Array.from({ length: 64 }, () => ({ stopX: 0, stopZ: 0 })));
const batch = crowd.socialTick(12);
assert.ok(batch.pairs > 2 && batch.pairs <= 32);
assert.equal(crowd.socialTick(12).pairs, 0);
assert.equal([...crowd.hot.values()].filter(m => m.encounter).length, 2 * batch.pairs);

// Aggregate feedback only. The existing, bounded weekly response must neither
// vanish nor turn into an additional per-pair economic reward.
function week(ms) {
  const engine = new MacroEngine({ seed: 4242 });
  const result = engine.ingestMicro({ gameDay: 7, hour: 12, agents: 2, sentiment: ms.sentiment() });
  assert.equal(result.weeksAdvanced, 1);
  assert.equal(engine.micro.sentiment.meanMood, ms.sentiment().meanMood);
  return [engine.seoulEconState.agg, engine.natEconState.agg];
}
const base = week(far), paired = week(near);
for (const [i, v] of paired.entries()) assert.ok(v > base[i] && v - base[i] <= 0.03 * 0.008);

// Posting the same completed slot after a lost reply or restart must not
// replay a week or move opinions again. A different instance has no authority.
{
  const a = new MacroEngine({ seed: 4242 });
  const served = { v: 1, instance: 'b'.repeat(32), rev: 7 * 96 };
  const report = { served, gameDay: 7, hour: 0, agents: 2, sentiment: near.sentiment() };
  assert.equal(a.ingestMicro(report).weeksAdvanced, 1);
  const checkpoint = a.exportCheckpoint();
  const b = new MacroEngine({ seed: 4242 });
  // A week without a survey must not reuse the previous quarter hour's mood.
  b.ingestMicro({ ...report, served: { ...served, rev: served.rev - 1 }, gameDay: 6, hour: 23.75 });
  assert.equal(b.ingestMicro({ ...report, sentiment: {} }).weeksAdvanced, 1);
  assert.deepEqual(b.getMicroSummary().sentiment, { meanMood: 0, lonelyRate: 0, stressRate: 0, sampleCount: 0 });
  // A half-restored week must not acknowledge its own missing closing sample.
  assert.equal(b.importCheckpoint({ ...checkpoint, week: 0 }), false);
  for (const key of ['seoulEconState', 'natEconState']) {
    assert.equal(b.importCheckpoint({ ...checkpoint, [key]: { ...checkpoint[key], week: 0 } }), false);
  }
  assert.equal(b.importCheckpoint(checkpoint), true);
  for (const m of [a, b]) {
    const before = m.exportCheckpoint();
    assert.equal(m.ingestMicro({ ...report, sentiment: far.sentiment() }).duplicate, true);
    assert.equal(m.ingestMicro({ ...report, served: { ...served, instance: 'a'.repeat(32) } }).ok, false);
    assert.equal(m.ingestMicro({ ...report, served: { ...served, rev: 0 } }).ok, false);
    assert.equal(m.ingestMicro({ ...report, gameDay: 14 }).ok, false);
    const after = m.exportCheckpoint();
    assert.deepEqual({ ...after, savedUtcMs: 0 }, { ...before, savedUtcMs: 0 });
  }
}
// Exercise the real HTTP boundary before, during and after the first clock binding.
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-clock-'));
async function withMacro(services, run) {
  const engine = new MacroEngine({ seed: 4242 });
  const server = await serveMacro(engine, { host: '127.0.0.1', port: 0, checkpointEveryS: 0, ...services });
  const request = async (route, status, body, headers = {}) => {
    const res = await fetch('http://127.0.0.1:' + server.port + route, body === undefined ? {} : {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
    });
    const result = await res.json();
    assert.equal(res.status, status, route);
    return result;
  };
  try { await run(request, engine); } finally { await server.close(); }
}
try {
  const shared = { stateDir: path.join(root, 'shared'), servedOnly: true };
  const manual = { stateDir: path.join(root, 'manual') };
  const served = { v: 1, instance: 'd'.repeat(32), rev: 7 * 96 };
  const first = { served, gameDay: 7, hour: 0, agents: 2 };
  const early = { autoStep: 1, seoul: { wfh: 0.72 } };
  await assert.rejects(withMacro({ ...shared, autoTickS: 1 }, assert.fail), /backbone clock/);
  await withMacro(shared, async (request, engine) => {
    const before = engine.getState();
    await request('/micro', 403, first, { Origin: 'https://example.org' });
    await request('/policy', 403, early, { 'Sec-Fetch-Site': 'cross-site' });
    await request('/tick', 409, { gameDay: 14 });
    await request('/policy', 409, early);
    await request('/micro', 409, { gameDay: 14 });
    assert.deepEqual(engine.getState(), before);
  });
  await assert.rejects(withMacro({ ...shared, servedOnly: false }, assert.fail), /served-only/);
  await withMacro(shared, async (request, engine) => {
    for (const rev of [7 * 96 + 1, 14 * 96]) {
      await request('/micro', 409, { ...first, served: { ...served, rev }, gameDay: Math.floor(rev / 96) });
      assert.equal(engine.week, 0);
    }
    assert.equal((await request('/micro', 200, first)).weeksAdvanced, 1);
    await request('/policy', 409, early);
    await request('/policy', 200, { seoul: early.seoul });
    const state = await request('/state', 200);
    assert.deepEqual(state.served, served);
    assert.equal(state.gameDay, 7);
  });
  await withMacro(shared, async request => {
    await request('/micro', 409, { ...first, served: { ...served, instance: 'f'.repeat(32) } });
    assert.equal((await request('/micro', 200, first)).duplicate, true);
    assert.deepEqual((await request('/state', 200)).served, served);
  });
  await withMacro(manual, async (request, engine) => {
    await request('/policy', 200, early);
    assert.equal(engine.week, 1);
  });
  await assert.rejects(withMacro({ ...manual, servedOnly: true }, assert.fail), /shared macro checkpoint/);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
console.log('mind-shared-plans ok: contact replay, reciprocal choices, expiry, checkpoint, macro feedback and clock isolation');
