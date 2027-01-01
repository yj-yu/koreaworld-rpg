import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { stages } from '../public/god/introductions/fan-stages.js';
import { fanJobs, fanTrip } from '../public/god/introductions/fan-pass.js';
import { fanMap, fanSteps, traceFan } from '../public/god/introductions/fan-route.js';
import { festivalDays, collectionDesk, collectionPlan } from '../public/god/introductions/fan-collection.js';
import { award, exportPass, importPass, passportData, passPreview } from '../public/god/introductions/fan-passport.js';
import { encodeBook } from '../public/god/introductions/book-code.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const map = fanMap(db);
const days = festivalDays(map);
const empty = () => ({ stamps: new Map(), active: new Map(), best: new Map() });
function watch(day, book, taps = []) {
  const trip = fanTrip(db, day.plan, day.index);
  assert.ok(trip.record(taps));
  award(book, trip);
  book.active.set(day.index, trip);
  return trip;
}
const read = async book => importPass(db, map, await exportPass(db, book));

test('all collection offers replay, with complete coverage even above the 32-bit boundary', () => {
  const ids = new Set();
  for (const day of days) {
    const replay = traceFan(map, fanJobs[day.index], fanSteps(day.plan));
    assert.ok(replay.done);
    assert.equal(replay.cost, day.cost);
    assert.deepEqual(replay.rows.slice(0, -1).map(r => r.id), day.ids);
    day.ids.forEach(i => ids.add(i));
  }
  assert.equal(ids.size, stages.length);
  const desk = collectionDesk(days, new Map());
  for (const [priority, count, fare] of [['days', 21, 836800], ['fare', 22, 815100]]) {
    desk.prefer(priority);
    const result = desk.plan();
    assert.equal(result.rows.length, count);
    assert.equal(result.cost, fare);
    assert.deepEqual(result.missing, []);
    const fresh = result.rows.flatMap(row => row.fresh);
    assert.equal(fresh.length, stages.length);
    assert.deepEqual(new Set(fresh), ids);
    assert.ok(result.rows.every(r => r.fresh.length && r.fresh.every(id => r.day.ids.includes(id))));
  }
});

test('both priorities match brute force across every target subset on overlapping mini-routes', () => {
  const ids = [0, 1, 32, 33, 35];
  const options = [
    [9, [0, 1, 32]], [7, [0, 33]], [1, [0]], [4, [1, 35]], [2, [32]],
    [2, [33]], [1, [35]], [3, [1, 35]],
  ].map(([cost, ids]) => ({ cost, ids }));
  const subsets = [];
  for (let mask = 0; mask < 1 << options.length; mask++) {
    const selected = options.filter((_, i) => mask & (1 << i));
    subsets.push({
      ids: new Set(selected.flatMap(o => o.ids)), count: selected.length,
      cost: selected.reduce((n, d) => n + d.cost, 0),
    });
  }
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const targets = ids.filter((_, i) => mask & (1 << i));
    for (const key of ['days', 'fare']) {
      const feasible = subsets.filter(s => targets.every(id => s.ids.has(id)));
      const best = feasible.sort((a, b) => key === 'days' ? a.count - b.count || a.cost - b.cost :
        a.cost - b.cost || a.count - b.count)[0];
      const result = collectionPlan(options, targets, key);
      assert.deepEqual([result.rows.length, result.cost], [best.count, best.cost]);
    }
  }
  assert.equal(collectionPlan(options, [-1]), null);
  assert.equal(collectionPlan(options, [36]), null);
});

test('home and expense filters flag missing stamps without deleting their selection', () => {
  const owned = new Map([[12, {}]]);
  const desk = collectionDesk(days, owned);
  desk.replace([0, 12, 23, 23, -1]);
  assert.deepEqual(desk.targets, [0, 23]);
  assert.equal(desk.toggle(12), false);
  desk.depart('gwangju');
  assert.deepEqual(desk.plan().missing, [0]);
  assert.ok(desk.options(23).every(day => day.home === 'gwangju'));
  desk.limit(1);
  assert.equal(desk.plan().missing.length, 2);
  assert.equal(desk.plan().cost, 0);
  desk.limit(0);
  desk.depart('');
  assert.equal(desk.plan().missing.length, 0);
  owned.set(23, {});
  assert.deepEqual(desk.targets, [0]);
  desk.toggle(0);
  assert.deepEqual(desk.plan().rows, []);
});

test('a full passport restores each proof independently from active journeys and never exports personal bests', async () => {
  const book = empty();
  for (const day of days) {
    const trip = fanTrip(db, day.plan, day.index);
    while (!trip.complete) {
      trip.record([2000, 6000]);
      award(book, trip);
    }
    book.best.set(day.index, trip);
  }
  for (let i = 0; i < fanJobs.length; i++) watch(days.find(d => d.index === i), book);
  assert.equal(book.stamps.size, stages.length);
  const result = await read(book);
  assert.equal(result.active.size, fanJobs.length);
  assert.equal(result.best, undefined);
  for (const stamp of result.stamps.values()) {
    assert.ok(stamp.restored);
    assert.equal(stamp.points, 4);
  }
  for (const trip of result.active.values()) assert.ok(trip.imported);
  assert.deepEqual(passportData(db, result), passportData(db, book));
  watch(days[0], result);
  assert.equal(result.stamps.get(days[0].ids[0]).restored, false);
});

test('a partial imported itinerary earns only the stamps actually claimed here', async () => {
  const book = empty();
  const day = days[0];
  const trip = fanTrip(db, day.plan, day.index);
  trip.record([2000]);
  trip.imported = true;
  trip.record([]);
  assert.ok(award(book, trip));
  const result = await read(book);
  assert.deepEqual([...result.stamps.keys()], [day.ids[1]]);
});

test('preview preserves existing stamps and unrelated journeys, with explicit conflict resolution and guarded undo', async () => {
  const book = empty(), other = empty();
  const original = watch(days[0], book);
  const unrelated = watch(days.find(d => d.index === 1), book);
  watch(days[1], other, [2000]);
  const extra = watch(days.find(d => d.index === 2), other);
  const imported = await read(other);
  const preview = passPreview(db, book, imported);
  assert.deepEqual(preview.conflicts, [0]);
  preview.apply();
  assert.equal(book.active.get(0), original);
  assert.equal(book.active.get(1), unrelated);
  assert.equal(book.active.get(2).code, extra.code);
  assert.equal(book.stamps.get(days[0].ids[0]).points, 0);
  assert.throws(preview.apply);
  preview.undo();
  assert.equal(book.active.size, 2);
  preview.selected.add(0);
  preview.apply();
  assert.equal(book.active.get(0).code, imported.active.get(0).code);
  book.active.get(0).record([]);
  assert.throws(preview.undo);
});

test('reject a stale preview and malformed, foreign, duplicate or falsely attributed stamps', async () => {
  const book = empty();
  await assert.rejects(exportPass(db, book));
  const trip = watch(days[0], book);
  const original = passportData(db, book);
  for (const edit of [
    d => d[0][1] = 'other', d => d[0][2] = 'old', d => d[1].push(d[1][0]),
    d => d[1][0][0] = 35, d => d[1][0][1] += ' ', d => d[2][0][0] = 1,
    d => d[1][0][1] = 'FAN1[]', d => d[1][0].push(999), d => d.push([]),
  ]) {
    const bad = structuredClone(original);
    edit(bad);
    const code = (await encodeBook(bad)).replace('BOOK1-', 'PASS1-');
    await assert.rejects(importPass(db, map, code));
  }
  const code = await exportPass(db, book);
  await assert.rejects(importPass(db, map, code.slice(0, -4)));
  await assert.rejects(importPass(db, map, code.replace('PASS1-', 'BOOK1-')));
  const controller = new AbortController();
  const reading = importPass(db, map, code, controller.signal);
  controller.abort();
  await assert.rejects(reading);
  const preview = passPreview(db, book, await read(book));
  trip.record([]);
  assert.throws(preview.apply);
  await assert.rejects(read(book));
});
