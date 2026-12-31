// The day at a reserve training centre: order, record, checking out, and how the site joins its parts (no browser).
import assert from 'node:assert/strict';
import * as Day from '../public/visit/reserve/day.js';

{ // the record
  const k = Day.today({}, '2026-12-27');
  assert.equal(Day.blocked(k, 'cpr'), '입소 접수를 먼저 해야 해요'); assert.equal(Day.blocked(k, 'reception'), null);
  assert.equal(Day.record(k, { id: 'cpr', pass: true, score: 90 }), false, 'nothing counts before reception');
  assert(Day.record(k, { id: 'reception', pass: true, score: 100 })); assert(Day.blocked(k, 'reception'));
  assert.equal(Day.record(k, { id: 'cpr', pass: false, score: 40 }), false); assert(!Day.passed(k, 'cpr'));
  assert(Day.record(k, { id: 'cpr', pass: true, score: 80 })); Day.record(k, { id: 'cpr', pass: true, score: 60 }); assert.equal(k.best.cpr, 80, 'the best stays');
  assert.equal(Day.record(k, { id: 'other', pass: true, score: 100 }), false, 'unknown subjects cannot be recorded');
  assert.equal(Day.checkOut(k), null); for (const id of ['screen', 'range', 'drone']) assert(Day.record(k, { id, pass: true, score: 65 }));
  assert.equal(Day.checkOut(k), null); assert(Day.record(k, Day.fromMiles({ won: false }))); assert.equal(k.best.miles, 50);
  assert.deepEqual(Day.checkOut(k), { score: 65, times: 1 }); assert.equal(Day.checkOut(k), null, 'once a day');
  assert(Day.blocked(k, 'miles')); Day.today(k, '2026-12-28'); assert.deepEqual([k.best, k.out, k.times], [{}, false, 1]);
  for (const bad of [{ day: '2026-12-28', best: null, times: 'x' }, { best: 3 }]) { Day.today(bad, '2026-12-28'); assert.deepEqual(bad.best, {}); assert.equal(bad.times, 0); }
  assert(Day.record(Day.today({}, 'a'), { id: 'reception', pass: true, score: NaN }));
}
{ // the joined site, with stand-ins for the parts
  const pos = { x: 0, y: 0, z: 0 }, said = [], calls = [], doors = { reception: { x: 0, z: 0, yaw: 0 }, cpr: { x: 10, z: 0, yaw: 0 }, screen: { x: 20, z: 0, yaw: 0 }, range: { x: 30, z: 0, yaw: 0 }, drone: { x: 40, z: 0, yaw: 0 } };
  const arena = { x: 200, z: 0, desk: { x: 190, z: 0, yaw: 0 } }, st = { pos, mode: 'walk' };
  globalThis.__game = { st }; const abort = new AbortController(), keptAll = {};
  const game = { st, streamer: { collider: {} } }, K = { THREE: {}, scene: {}, signal: abort.signal, G: () => game, kept: keptAll, save() { calls.push('save'); }, reward: n => calls.push('reward' + n),
    L: (s, o) => Object.entries(o || {}).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), s), say: (s, o) => said.push(K.L(s, o)), onFoot: () => true };
  let done = null, squad = null; const flush = () => new Promise(r => setImmediate(r));
  globalThis.document = { baseURI: 'http://x/', getElementById: () => null, createElement: () => ({ style: {}, append() {}, setAttribute() {} }), head: { append() {} }, body: { append() {}, classList: { contains: () => false } }, addEventListener() {} };
  const { centre } = await import('../public/visit/reserve/index.js');
  const room = async o => { done = o.onDone; return true; };
  const it = await centre({ name: 'x', arena, doors }, { grounds: async () => ({ dispose() { calls.push('ground gone'); } }), walls: () => ['wall'], rooms: { reception: async () => room, cpr: async () => room, screen: async () => room, range: async () => room, drone: async () => room },
    exercise: async () => o => { squad = o; return { near: (x, z, out) => out.push({ label: 'squad' }), step() {}, close() { calls.push('squad gone'); } }; } }).create(K);
  const ask = x => { const out = []; it.near(x, 0, out); return out; };
  assert.deepEqual(it.destination(), { x: 0, z: 0, r: ask(0)[0].r, label: ask(0)[0].label });
  assert.equal(ask(10)[0].label, '입소 접수를 먼저 해야 해요'); ask(10)[0].run(); assert.equal(done, null);
  it.step(.1); await flush(); assert.equal(squad, null, 'the exercise waits until one is near');
  ask(0)[0].run(); await flush(); done({ pass: true, score: 100 }); done({ pass: true, score: 100 }); assert.equal(said.filter(s => /완료/.test(s)).length, 1);
  assert.equal(it.destination().x, 10);
  pos.x = 40; assert.equal(it.destination().label, ask(40)[0].label, 'choosing another unfinished room works'); pos.x = 0;
  ask(10)[0].run(); await flush(); done({ id: 'cpr', pass: false, score: 40 }); assert.equal(keptAll.best.cpr, undefined);
  done({ id: 'cpr', pass: true, score: 80 }); done({ id: 'cpr', pass: true, score: 60 }); assert.equal(keptAll.best.cpr, 80, 'a pass after a fail in the same visit counts');
  assert.equal(said.filter(s => /완료/.test(s)).length, 2);
  for (const [x, id] of [[20, 'screen'], [30, 'range'], [40, 'drone']]) { ask(x)[0].run(); await flush(); done({ pass: true, score: 100 }); assert.equal(keptAll.best[id], 100); }
  assert.equal(it.destination().x, 190, 'can find the equipment before the exercise loads');
  pos.x = 190; it.step(.1); await flush(); assert.equal(ask(190)[0].label, 'squad'); assert.equal(it.destination().label, 'squad'); assert.deepEqual(squad.walls, ['wall']); squad.onDone({ won: true });
  assert.equal(it.destination().label, '퇴소하기');
  assert.equal(ask(0)[0].label, '퇴소하기'); ask(0)[0].run(); assert(calls.includes('reward156')); assert.equal(keptAll.times, 1);
  assert.equal(it.destination(), null, 'finished for today');
  pos.x = 0; it.step(.1); assert.equal(calls.filter(c => c === 'squad gone').length, 1); it.dispose(); it.dispose(); assert.equal(calls.filter(c => c === 'ground gone').length, 1);
}
console.log('PASS reserve-day: order of the day, best scores, checking out once, doors, exercise fetched near and given back');
