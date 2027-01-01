import assert from 'node:assert/strict';
import {decode, notebook} from '../public/journey/exhibit/ledger.js';
import {catalogue, createRun, keyFor, signature, stages, total} from '../public/journey/exhibit/programme.js';
import {brief, resume} from '../public/journey/exhibit/collection.js';
import {deductions} from '../public/journey/exhibit/collection-puzzle.js';

const hosts = [
  {id: '37000001/128000002', name: '솔', district: 'A'},
  {id: '37000002/128000003', name: '별', district: 'B'},
];
const version = signature(hosts);
const sites = new Map(hosts.map(s => [s.id, s]));
const candidate = (seed = 0, theme = 'art', level = 1, site = hosts[0]) =>
  createRun(site, theme, level, seed, version);

function storage() {
  const data = new Map();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function select(run) {
  const job = brief(run.theme, run.level, run.seed);
  const answer = deductions(job).at(-1).common;
  const items = job.cards.filter(c => answer.includes(c.id)).map(c => c.code);
  return {job, answer, items};
}

function complete(book, run, scores) {
  assert.ok(book.begin(run));
  const {items} = select(book.active);
  for (const stars of scores) {
    const current = book.active;
    const next = book.finish(current, {stars, items});
    assert.ok(next);
    assert.equal(book.finish(current, {stars, items}), null);
    assert.deepEqual(next.items, items);
    assert.equal(next.saved, null);
  }
  assert.equal(book.active, null);
  return book.history[0];
}

// Round trip real collection state, then reload between every stage.
// The first result must never be submitted twice by a stale button.
const device = storage();
const open = () => notebook('gw', hosts, device);
let book = open();
assert.ok(book.persistent);
assert.equal(book.version, version);
assert.deepEqual(book.history, []);
const start = candidate(0xffffffff);
assert.ok(book.begin(start));
assert.notEqual(book.active, start);
const {job, answer, items} = select(start);
const draft = {...resume(job, null), ids: answer.slice(0, 2)};
assert.ok(book.save(book.active, draft));
draft.ids.push('X');
assert.deepEqual(book.active.saved.ids, answer.slice(0, 2));
book = notebook('gw', [...hosts].reverse(), device);
assert.equal(book.version, version);
assert.deepEqual(resume(job, book.active.saved).ids, answer.slice(0, 2));
const before = [...device.data.values()];
for (const invalid of [null, [], 42, 'x', {large: 'x'.repeat(2049)}, {n: 1n}]) {
  assert.equal(book.save(book.active, invalid), false);
}
const cycle = {};
cycle.self = cycle;
assert.equal(book.save(book.active, cycle), false);
for (const invalid of [null, {stars: 0, items}, {stars: 4, items}, {stars: 1.5, items},
  {stars: 3}, {stars: 3, items: items.slice(1)}, {stars: 1, items: ['art-1','art-1','art-2']},
  {stars: 2, items: ['science-1','science-2','science-3']}]) {
  assert.equal(book.finish(book.active, invalid), null);
}
for (const patch of [{seed: -1}, {level: 0}, {venue: 'retired'}, {theme: 'unknown'},
  {scores: [1], items}, {version: version + 1}]) {
  assert.equal(book.begin({...start, ...patch}), false);
}
assert.deepEqual([...device.data.values()], before);
for (const [i, stage] of stages.entries()) {
  const previous = book.active;
  assert.equal(previous.scores.length, i);
  assert.ok(book.save(previous, {stage, step: i}));
  book = open();
  assert.deepEqual(book.active.saved, {stage, step: i});
  assert.equal(book.finish(previous, {stars: 3, items}), null);
  const run = book.active;
  const next = book.finish(run, {stars: 3, items: i ? [] : [...items]});
  assert.equal(next.saved, null);
  assert.equal(book.save(run, {stale: true}), false);
  assert.equal(book.finish(run, {stars: 3, items}), null);
  assert.deepEqual(next.items, items);
  assert.equal(book.history.length, i === stages.length - 1 ? 1 : 0);
  book = open();
}
assert.equal(book.active, null);
assert.equal(book.history[0].visits, 1);
assert.equal(total(book.history[0]), 12);
assert.equal(book.history[0].district, hosts[0].district);

// Lower scores count as visits but never overwrite the best collection.
// Level, venue and theme are independent records, even in the same region.
const repeated = complete(book, candidate(7), [1,2,3,1]);
assert.equal(repeated.visits, 2);
assert.equal(repeated.seed, start.seed);
assert.deepEqual(repeated.items, items);
assert.equal(book.history.length, 1);
complete(book, candidate(1, 'art', 2), [1,1,1,1]);
const improved = complete(book, candidate(2, 'art', 2), [3,3,3,2]);
assert.equal(total(improved), 11);
assert.equal(improved.visits, 2);
assert.equal(improved.seed, 2);
complete(book, candidate(3, 'history'), [2,2,2,2]);
complete(book, candidate(4, 'art', 1, hosts[1]), [2,1,1,1]);
assert.equal(new Set(open().history.map(keyFor)).size, 4);
assert.deepEqual(catalogue(open().history), {venues: 2, districts: 2, themes: 2, best: 12});
const elsewhere = notebook('gg', hosts, device);
assert.deepEqual(elsewhere.history, []);
assert.ok(elsewhere.begin(start));
assert.equal(open().active, null);

// A competing writer wins on disk. The stale window can keep playing
// without reverting a newer draft, even if it later discards its copy.
const early = open(), late = open();
assert.ok(early.begin(candidate(99)));
assert.ok(late.begin(candidate(44)));
assert.equal(late.persistent, false);
assert.equal(late.active.seed, 44);
late.discard();
assert.equal(open().active.seed, 99);
const twin = open();
assert.ok(early.save(early.active, {step: 2}));
assert.ok(twin.save(twin.active, {step: 4}));
assert.equal(twin.persistent, false);
assert.equal(open().active.saved.step, 2);
complete(twin, candidate(81), [1,1,1,1]);
assert.equal(open().active.saved.step, 2);
assert.equal(open().history.length, 4);

// Venue renames invalidate a running draft, removed venues drop their
// records and the district comes from the current directory.
const changed = hosts.map(s => ({...s, name: s.name + '2', district: 'D'}));
const revision = notebook('gw', changed, device);
assert.notEqual(revision.version, version);
assert.equal(revision.active.saved, null);
assert.equal(revision.save(revision.active, {step: 1}), false);
assert.equal(revision.finish(revision.active, {stars: 3, items}), null);
assert.ok(revision.history.every(r => r.district === 'D'));
const reduced = notebook('gw', hosts.slice(1), device);
assert.equal(reduced.active, null);
assert.equal(reduced.history.length, 1);
revision.discard();
assert.equal(open().active, null);
assert.equal(open().history.length, 4);
assert.equal(elsewhere.active.seed, start.seed);

// Decode valid siblings independently. Raw state is user-editable.
const read = payload => decode(JSON.stringify(payload), sites, version);
const good = book.history[0];
const blank = {v: 1, active: null, history: []};
assert.deepEqual(decode(null, sites, version), blank);
for (const raw of [undefined, '', '{', true, 'x'.repeat(196609), '{"v":2}', '{"v":1,"history":{}}']) {
  assert.equal(decode(raw, sites, version), null);
}
assert.equal(read({...blank, history: Array(513).fill(null)}), null);
const invalidHistory = [{visits: 0}, {visits: -1}, {visits: 1.5}, {scores: [1,2,3]}, {scores: [1,0,1,1]},
  {items: []}, {theme: 'bad'}, {venue: 'deleted'}, {level: 4}, {seed: 4294967296}, {version: -1}];
const recovered = read({v: 1, active: good, history: [
  ...invalidHistory.map(patch => ({...good, ...patch})), {...good, district: 'fake'}, good,
]});
assert.equal(recovered.active, null);
assert.deepEqual(recovered.history, [good]);
assert.deepEqual(read({...blank, active: {...start, saved: ['bad']}}).active, start);

for (const storage of [null, {getItem() { throw Error('Storage disabled'); }},
  {getItem: () => null, setItem() { throw Error('Quota exceeded'); }}]) {
  const local = notebook('gw', hosts, storage);
  assert.equal(complete(local, start, [2,3,2,1]).visits, 1);
  assert.equal(local.persistent, false);
}
const corrupt = storage();
corrupt.setItem([...device.data.keys()][0], '{');
const fallback = notebook('gw', hosts, corrupt);
assert.equal(fallback.persistent, false);
assert.ok(fallback.begin(start));
assert.deepEqual([...corrupt.data.values()], ['{']);
console.log('Exhibition ledger recovery, handoff, rankings and competing writers passed.');
