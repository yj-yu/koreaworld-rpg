import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { terminals, loadBoard } from '../public/god/introductions/dispatch-board.js';
import { cases } from '../public/god/introductions/dispatch-jobs.js';
import {
  protectedOptions, lastChance, transfer, start, blocked, boardCoach, follow, alternatives, review, reroute, delivered,
} from '../public/god/introductions/dispatch-route.js';
import { emptyLog, dispatchSession } from '../public/god/introductions/dispatch-session.js';

const read = async slug => JSON.parse(await readFile(new URL(
  '../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8'));
const db = await loadBoard(new AbortController().signal, read);
const ids = s => s.legs.map(l => l.id);

test('sample links only named stops to priced departures, never fare-only records', async () => {
  assert.equal(db.outgoing.size, Object.keys(terminals).length);
  assert.equal(db.sample, (await read('index')).sample);
  const all = [...db.outgoing.values()].flat();
  assert.equal(all.length, db.byId.size);
  assert.ok(all.length > 1000);
  for (const [from, services] of db.outgoing) {
    let time = -1;
    for (const leg of services) {
      assert.equal(leg.from, from);
      assert.ok(leg.depart >= time && leg.arrive >= leg.earliest && leg.earliest > leg.depart);
      assert.ok(leg.fare > 0);
      assert.ok(db.outgoing.has(leg.to));
      assert.equal(db.byId.get(leg.id), leg);
      time = leg.depart;
    }
  }
});

test('the loader aborts before a second batch, and an incomplete sample never opens', async () => {
  const controller = new AbortController();
  let requested = 0;
  const result = await loadBoard(controller.signal, async slug => {
    requested++;
    if (slug !== 'index') controller.abort();
    return read(slug);
  });
  assert.equal(result, null);
  assert.equal(requested, 2);
  await assert.rejects(() => loadBoard(new AbortController().signal, async slug =>
    slug === 'seoul' ? { r: [] } : read(slug)));
  await assert.rejects(() => loadBoard(new AbortController().signal, async slug => {
    const data = await read(slug);
    if (slug === 'index') data.t = [];
    return data;
  }));
});

// Reference search enumerates terminal sequences without merging states.
// On any one link at the same grade only the first feasible departure
// matters, since all departures on the link have the same duration bound.
function reference(job) {
  const finishes = new Map();
  function visit(at, ready, fare, seen) {
    if (at === job.to) {
      if (!job.via || seen.includes(job.via)) finishes.set(ready, Math.min(fare, finishes.get(ready) ?? Infinity));
      return;
    }
    if (seen.length > job.max) return;
    const used = new Set();
    for (const l of db.outgoing.get(at)) {
      if (l.depart < ready || l.arrive > job.close || seen.includes(l.to)) continue;
      if (l.fare + fare > job.money) continue;
      if (seen.length === job.max && l.to !== job.to) continue;
      const key = [l.to, l.grade, l.fare, l.arrive - l.depart].join('/');
      if (used.has(key)) continue;
      used.add(key);
      visit(l.to, l.arrive + (l.to === job.to ? 0 : 12), fare + l.fare, [...seen, l.to]);
    }
  }
  visit(job.from, job.open, 0, [job.from]);
  const pairs = [...finishes].sort((a, b) => a[0] - b[0]);
  return pairs.filter((a, i) => !pairs.slice(0, i).some(b => b[1] <= a[1]));
}

test('each assignment has exactly the fare versus time options found by independent search', () => {
  for (const job of cases) {
    const routes = alternatives(db, job);
    assert.ok(routes.length, job.title[1]);
    assert.deepEqual(routes.map(s => [s.ready, s.spent]), reference(job));
    for (const s of routes) {
      assert.deepEqual(follow(db, job, ids(s)), s);
      assert.equal(delivered(job, s), true);
      assert.equal(new Set(s.visited).size, s.visited.length);
      assert.ok(s.legs.length <= job.max && s.ready <= job.close && s.spent <= job.money);
      assert.ok(!job.via || s.visited.includes(job.via));
    }
  }
});

test('include exact departure, allowance, transfer and deadline boundaries', () => {
  const [job] = cases;
  const s = alternatives(db, job)[0];
  const [first, second] = s.legs;
  const ready = start(job);
  const boarded = boardCoach(db, job, ready, first.id);
  assert.equal(boarded.ready, first.arrive + transfer);
  assert.equal(blocked(job, { ...ready, ready: first.depart }, first), null);
  assert.equal(blocked(job, { ...ready, ready: first.depart + 1 }, first), 'missed');
  assert.equal(blocked(job, { ...boarded, ready: second.depart }, second), null);
  assert.equal(blocked(job, { ...boarded, ready: second.depart + 1 }, second), 'missed');
  assert.equal(blocked({ ...job, money: first.fare - 1 }, ready, first), 'fare');
  assert.equal(blocked({ ...job, via: 'mokpo' }, boarded, second), 'pickup');
  assert.equal(blocked({ ...job, max: 1 }, ready, first), 'limit');
  assert.deepEqual(follow(db, { ...job, money: s.spent, close: s.ready }, ids(s)), s);
  assert.equal(follow(db, { ...job, close: s.ready - 1 }, ids(s)), null);
  assert.equal(follow(db, job, ['forged']), null);
  assert.equal(follow(db, job, [...ids(s), first.id]), null);
});

test('each recovery keeps the paid prefix and excludes every departure at the missed minute', () => {
  let solved = 0, impossible = 0;
  for (const job of cases) {
    const s = alternatives(db, job)[0];
    const coverage = review(db, job, ids(s));
    assert.ok(coverage.margin.every(n => n >= 0));
    assert.equal(coverage.misses.length, s.legs.length);
    for (const [i, miss] of coverage.misses.entries()) {
      assert.equal(miss.stranded.spent, s.legs.slice(0, i).reduce((n, l) => n + l.fare, 0));
      assert.equal(boardCoach(db, job, miss.stranded, miss.lost.id), null);
      if (miss.choices.length === 0) impossible++;
      for (const alt of miss.choices) {
        solved++;
        assert.deepEqual(alt.legs.slice(0, i), s.legs.slice(0, i));
        assert.ok(alt.legs[i].depart > miss.lost.depart);
        assert.deepEqual(follow(db, job, ids(alt).slice(i), miss.stranded), alt);
      }
    }
  }
  assert.ok(solved && impossible);
});

test('repair a missed connection, switch assignment and later replay both branches independently', () => {
  const log = emptyLog();
  const session = dispatchSession(db, log);
  const job = cases[0], s = alternatives(db, job)[0];
  assert.equal(session.take('missing'), false);
  assert.equal(session.drill(0), false);
  for (const id of ids(s)) assert.ok(session.take(id));
  assert.equal(session.completed(0), true);
  assert.ok(session.drill(1));
  assert.equal(session.undo(), false);
  const recovery = reroute(db, job, s, 1).choices[0];
  for (const id of ids(recovery).slice(1)) assert.ok(session.take(id));
  assert.ok(session.snapshot().wins.includes('rescue'));
  assert.ok(session.undo());
  assert.ok(session.redo());
  assert.deepEqual(session.snapshot().s, recovery);
  session.open(2);
  assert.equal(session.snapshot().s.legs.length, 0);
  const reopened = dispatchSession(db, log);
  reopened.open(0);
  assert.deepEqual(reopened.snapshot().s, recovery);
  reopened.leaveDrill();
  assert.deepEqual(reopened.snapshot().s, s);
  reopened.restart();
  assert.ok(reopened.resumeProof('rescue'));
  assert.deepEqual(reopened.snapshot().s, recovery);
  assert.ok(reopened.resumeProof('early'));
  assert.deepEqual(reopened.snapshot().s, s);
  assert.equal(reopened.open(-1), false);
  assert.equal(reopened.snapshot().index, 0);
});

test('a protected itinerary survives every single missed departure at the quoted budget', () => {
  let possible = 0;
  for (const job of cases) {
    const plans = protectedOptions(db, job);
    if (plans.length) possible++;
    for (const plan of plans) {
      const analysis = review(db, job, ids(plan));
      assert.equal(analysis.covered, plan.legs.length);
      for (const [i, leg] of plan.legs.entries()) {
        const prefix = follow(db, job, ids(plan).slice(0, i));
        const t = lastChance(db, job, prefix);
        assert.ok(t > leg.depart);
        assert.ok(alternatives(db, job, { ...prefix, ready: t }).length);
        assert.equal(alternatives(db, job, { ...prefix, ready: t + 1 }).length, 0);
      }
    }
  }
  assert.ok(possible > 0 && possible < cases.length);
});

test('earlier legs cannot be made safe by changing a later connection', () => {
  const job = cases[0];
  const cheap = alternatives(db, job).at(-1);
  const report = review(db, job, ids(cheap));
  const firstUnsafe = report.misses.findIndex(m => !m.choices.length);
  assert.ok(firstUnsafe >= 0);
  const prefix = follow(db, job, ids(cheap).slice(0, firstUnsafe + 1));
  assert.equal(protectedOptions(db, job, prefix).length, 0);
  const safe = protectedOptions(db, job).at(-1);
  assert.ok(safe.spent > cheap.spent);
  const game = dispatchSession(db, emptyLog());
  for (const id of ids(cheap)) assert.ok(game.take(id));
  assert.ok(!game.awards(0).includes('safe'));
  game.restart();
  for (const id of ids(safe)) assert.ok(game.take(id));
  assert.ok(game.awards(0).includes('safe'));
  assert.ok(game.resumeProof('thrifty'));
  assert.deepEqual(game.snapshot().s, cheap);
  assert.ok(game.resumeProof('safe'));
  assert.deepEqual(game.snapshot().s, safe);
});

test('simultaneous departures do not provide a backup, even with a different operator or destination', () => {
  const leg = (from, to, depart, fare) => ({
    id: [from, to, depart].join('-'), from, to, depart, arrive: depart + 20, fare,
  });
  const a = leg('a', 'b', 120, 10), b = leg('a', 'c', 120, 20);
  const c = leg('b', 'c', 152, 10), d = leg('b', 'c', 160, 11);
  const data = { outgoing: new Map([['a', [a, b]], ['b', [c, d]], ['c', []]]),
    byId: new Map([a, b, c, d].map(l => [l.id, l])) };
  const job = { from: 'a', to: 'c', open: 120, close: 180, money: 21, max: 2 };
  assert.equal(lastChance(data, job, start(job)), 120);
  assert.deepEqual(protectedOptions(data, job), []);
  const last = leg('a', 'c', 130, 21);
  data.byId.set(last.id, last);
  data.outgoing.get('a').push(last);
  assert.equal(lastChance(data, job, start(job)), 130);
  assert.deepEqual(protectedOptions(data, job).map(ids), [[b.id]]);
});
