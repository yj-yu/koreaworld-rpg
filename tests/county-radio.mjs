import { broadcastSummary, calls, result } from '../public/journey/rural/radio/network.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogue } from '../public/journey/rural/radio/stories.js';
import { desks, ids, empty, valid, report, progress, points } from '../public/journey/rural/radio/desk.js';
import { read, send, prefix } from '../public/journey/rural/radio/archive.js';
import { leads, sample, spot, radius } from '../public/journey/rural/radio/field.js';
import { distance } from '../public/journey/rural/places.js';

const dictionary = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const data = new Map();
let writes = 0;
const db = {
  getItem: k => data.get(k) ?? null,
  setItem(k, s) { writes++; data.set(k, s); },
};
const actor = 'county/reporter';
let here = null;
let now = new Date(2028, 1, 29, 23, 59);
const ctx = { active: () => actor, now: () => now, position: () => here };
const env = () => sample(ctx);
const load = () => read(actor, catalogue, db);
const command = (fields, s = load()) => ({ ...fields, actor, rev: s.state.rev, day: env().day });
const act = fields => send(load(), command(fields), env, catalogue, db, {});
const start = empty();
assert.deepEqual(load().state, start);
assert.deepEqual(Object.keys(catalogue).sort(), [...ids].sort());
assert.equal(new Set(ids).size, 24);
assert.equal(leads(start, null).length, 0);
assert.equal(spot('constructor', 'interview'), null);
assert.equal((await act({ type: 'record', id: '__proto__' })).error, 'unknown');
assert.equal((await act({ type: 'edition', desk: 0, order: desks[0].slice(0, 3) })).error, 'lineup');
assert.equal(writes, 0);

const first = ids[0];
const take = { id: first, type: 'interview' };
const snapshot = load();
const locked = command(take);
here = spot(first, 'interview');
const switched = { request: (id, cb) => { here = null; return cb(); } };
assert.equal((await send(snapshot, locked, env, catalogue, db, switched)).error, 'away');
assert.equal((await send(snapshot, locked, () => null, catalogue, db, {})).error, 'stale');
assert.equal((await send(snapshot, locked, () => ({ ...env(), actor: 'B' }), catalogue, db, {})).error, 'stale');
now = new Date(2028, 2, 1, 0, 0);
assert.equal((await send(snapshot, locked, env, catalogue, db, {})).error, 'stale');
here = spot(first, 'interview');
const full = { ...db, setItem() { throw Error('quota'); } };
assert.equal((await send(snapshot, command(take), env, catalogue, full, {})).error, 'storage');
assert.equal(writes, 0);

for (const [desk, list] of desks.entries()) {
  for (const [i, id] of list.entries()) {
    const item = catalogue[id];
    assert.equal(new Set(item.answers).size, 3);
    assert.ok(Number.isInteger(item.correct) && item.answers[item.correct]);
    for (const phrase of [item.title, item.tip, item.interview, item.record,
      item.question, ...item.answers, item.followup]) {
      assert.ok(dictionary[phrase], phrase);
    }
    const interview = spot(id, 'interview');
    const archive = spot(id, 'record');
    assert.ok(Number.isFinite(distance(interview, archive)));
    assert.ok(distance(interview, archive) > radius, id);
    const clue = i % 2 ? 'interview' : 'record';
    const other = i % 2 ? 'record' : 'interview';
    here = spot(id, other);
    assert.equal((await act({ type: clue, id })).error, 'away');
    here = spot(id, clue);
    assert.ok(leads(load().state, here).some(lead => lead.id === id && lead.metres === 0));
    const old = load(), request = command({ id, type: clue });
    assert.equal((await act(request)).event, clue);
    assert.equal((await send(old, request, env, catalogue, db, {})).error, 'stale');
    assert.equal((await act(request)).error, 'duplicate');
    const file = { type: 'file', id, answer: item.correct };
    assert.equal((await act(file)).error, 'incomplete');
    here = spot(id, other);
    assert.equal((await act({ type: other, id })).event, other);
    assert.equal((await act({ ...file, answer: 3 })).error, 'incomplete');
    if (i % 2) {
      assert.equal((await act({ ...file, answer: (item.correct + 1) % 3 })).event, 'revise');
      assert.equal(points(load().state.stories[id]), 0);
    }
    assert.equal((await act(file)).event, 'published');
    assert.equal(points(load().state.stories[id]), i % 2 ? 2 : 3);
    assert.equal((await act(file)).error, 'finished');
    assert.equal(valid(JSON.parse(JSON.stringify(load().state)), catalogue), true);
  }
  const order = [list[3], list[0], list[5]];
  const special = { type: 'edition', desk, order };
  assert.equal((await act({ ...special, order: [list[0], list[1], list[5]] })).error, 'lineup');
  assert.equal((await act(special)).event, 'edition');
  assert.deepEqual(load().state.editions[desk].order, order);
  assert.equal((await act(special)).error, 'lineup');
}
assert.deepEqual(progress(load().state), { published: 24, awards: 4, trust: 80, complete: false });
assert.deepEqual(read('B', catalogue, db).state, start);
assert.equal(leads(load().state, here).length, 0);
const aired = load().state;
const show = calls(aired.editions);
assert.equal(show.length, 4);
assert.equal(result(aired), null);
assert.deepEqual(broadcastSummary(aired), { published:24, corrections:12, editions:4, calls:0, retries:0, ending:null });
for (const [round, call] of show.entries()) {
  const match = { type: 'call', round, id: call.source };
  if (round === 0) {
    const wrong = call.choices.find(id => id !== call.source);
    assert.equal((await act({ ...match, id: wrong })).event, 'retry');
    assert.equal(load().state.show.round, 0);
  }
  assert.equal((await act(match)).event, round === 3 ? 'finale' : 'connected');
  assert.equal((await act(match)).error, 'stale');
}
assert.equal(result(load().state), 'reunion');
assert.deepEqual(broadcastSummary(load().state), { published:24, corrections:12, editions:4, calls:4, retries:1, ending:'reunion' });
assert.deepEqual(progress(load().state), { published: 24, awards: 4, trust: 88, complete: true });
const corrected = { ...aired, show: { round: 4, retries: 0 } };
assert.equal(result(corrected), 'corrections');
const clean = JSON.parse(JSON.stringify(corrected));
for (const row of Object.values(clean.stories)) row.mistakes = 0;
assert.equal(result(clean), 'scoop');
assert.equal(valid({ ...clean, show: { round: 5, retries: 0 } }, catalogue), false);
assert.equal(valid({ ...start, show: { round: 1, retries: 1 } }, catalogue), false);
const done = load();
const saved = done.raw;
const k = prefix + encodeURIComponent(actor);
assert.ok(saved.length < 16384);
const altered = JSON.parse(saved);
altered.stories[first].answer = (catalogue[first].correct + 1) % 3;
const count = writes;
for (const broken of ['{', JSON.stringify(altered), JSON.stringify({ ...done.state, version: 2 }),
  JSON.stringify({ ...done.state, future: true }), ' '.repeat(16385)]) {
  data.set(k, broken);
  assert.equal(load(), null);
  assert.equal((await send(done, locked, env, catalogue, db, {})).error, 'storage');
  assert.equal(db.getItem(k), broken);
}
data.set(k, JSON.stringify({ ...start, rev: done.state.rev }));
assert.equal((await send(done, locked, env, catalogue, db, {})).error, 'stale');
assert.equal(writes, count);
assert.equal(report(start, null, null, catalogue).error, 'stale');
console.log('County Radio: all 24 cases, 4 editions, corrections, travel, replay and storage passed.');
