import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regions } from '../public/journey/rural/places.js';
import { piers } from '../public/journey/islands/piers.js';
import { decode } from '../public/journey/trails/line.js';
import { buildIndex, offset, planStore } from '../public/journey/regional/plan.js';
import { progressFor, taskFor } from '../public/journey/regional/progress.js';
import { shorter } from '../public/journey/regional/shorter.js';

const read = name => JSON.parse(readFileSync('public/data/trails/' + name + '.json'));
const { rows } = read('catalog');
const index = buildIndex(regions, piers, rows);
const signal = new AbortController().signal;
const rural = key => index.get('rural:' + key);
const route = ['wando','yanggu','haenam','hongcheon'].map(rural);
const ids = stops => stops.map(s => s.id);
const result = await shorter(route, rows, signal);
assert.deepEqual(result.stops, [route[0], route[2], route[1], route[3]]);
assert.ok(result.before - result.after > 700000);
assert.equal(await shorter(result.stops, rows, signal), null);
let raw = JSON.stringify(ids(route));
const storage = {getItem:() => raw, setItem:(_, value) => {raw = value;}};
const plan = planStore('one', storage);
plan.read();
assert.equal(plan.edit('reorder', ids(route).reverse()), 'invalid');
assert.equal(plan.edit('reorder', ids([route[0],route[2],route[2],route[3]])), 'invalid');
assert.equal(plan.edit('reorder', ids(result.stops)), 'saved');
raw = JSON.stringify(ids(route));
assert.equal(plan.edit('reorder', ids(result.stops)), 'conflict');
assert.deepEqual(plan.read(), ids(route));

// Starting a trip writes a separate checkpoint; the saved plan IDs do
// not change until a user actually edits them.
{
  const records = new Map(), db = {
    getItem:k=>records.get(k) ?? null, setItem:(k,v)=>records.set(k,v), removeItem:k=>records.delete(k)
  };
  const itinerary = planStore('two',db);
  itinerary.read();
  assert.equal(itinerary.edit('append',ids(route)), 'saved');
  const preview = progressFor('two',db), other = progressFor('two',db);
  assert.ok(preview.canEdit());
  assert.ok(other.start(route));
  assert.equal(other.arrive('rural','wando'),'advanced');
  assert.equal(preview.canEdit(),false);
  assert.equal(preview.current.index,1);
  assert.deepEqual(itinerary.read(),ids(route));
  assert.ok(preview.stop());
  assert.ok(preview.canEdit());
}

// Independent brute-force check of all 720 interior orders for each group.
function cheapest(from, remaining, to) {
  if (!remaining.length) return offset(from,to).distance;
  return Math.min(...remaining.map((p, i) => offset(from,p).distance +
    cheapest(p, remaining.filter((_, j) => j !== i), to)));
}
const markets = Object.keys(regions).map(rural);
for (let i = 0; i < markets.length; i += 7) {
  const sample = [...markets, ...markets].slice(i, i+8);
  const best = cheapest(sample[0], sample.slice(1,-1), sample[7]);
  const actual = await shorter(sample, rows, signal);
  const ordered = actual?.stops || sample;
  const total = ordered.slice(1).reduce((d, p, j) => d + offset(ordered[j], p).distance, 0);
  assert.ok(Math.abs(total - best) < (actual ? .001 : 100));
}
const cargo = [rural('wando'), index.get('islands:wando'), index.get('islands:cheong')];
const trip = [rural('yanggu'), ...cargo, rural('hongcheon'), rural('haenam')];
const moved = await shorter(trip, rows, signal);
assert.deepEqual(moved.stops, [trip[0], trip[4], ...cargo, trip.at(-1)]);

// Neither the delivery port pair nor either leg of a crossing can be
// split or silently assigned to a different farm.
for (const stop of cargo) {
  const task = stops=>taskFor({stops,index:stops.indexOf(stop)}).intent;
  assert.deepEqual(task(moved.stops),task(trip));
}

// Each surveyed trail has a different exit. Compare the two legal
// orders independently, measuring from there rather than the trailhead.
const packs = new Map();
function survey(row) {
  if (!packs.has(row.pack)) packs.set(row.pack, read('pack-' + row.pack));
  return decode(row, packs.get(row.pack).paths[row.key]);
}
let changed = 0;
for (const row of rows) {
  const stage = index.get('trails:' + row.key);
  const exit = survey(row).points.at(-1);
  const [a,b,,d] = route;
  const before = offset(a,b).distance + offset(b,stage).distance + offset(exit,d).distance;
  const after = offset(a,stage).distance + offset(exit,b).distance + offset(b,d).distance;
  const option = await shorter([a,b,stage,d], rows, signal, survey);
  assert.equal(!!option, before - after >= 100);
  if (option) {
    changed++;
    assert.ok(Math.abs(option.after - after) < .001);
    assert.ok(Math.abs(option.before - before) < .001);
  }
}
const first = rows.find(r => r.parts > 1 && r.part === 1);
const pair = [1,2].map(part => index.get('trails:' + first.key.slice(0,-1) + part));
assert.equal(await shorter([route[0], ...pair, route[3]], rows, signal, survey), null);
// A late failure in another pack cannot produce a partial recommendation.
const otherStage = rows.find(r=>r.pack!==first.pack && r.key.split('-')[0]!==first.key.split('-')[0]);
const partial = [route[0],pair[0],route[2],index.get('trails:'+otherStage.key),route[3]];
const original = ids(partial);
let requests = 0;
await assert.rejects(shorter(partial, rows, signal, row=>{
  if (++requests===2) throw Error('offline');
  return survey(row);
}), /offline/);
assert.equal(requests,2);
assert.deepEqual(ids(partial),original);

const abort = new AbortController();
await assert.rejects(shorter([route[0],pair[0],route[2],route[3]], rows, abort.signal, row => {
  abort.abort();
  return survey(row);
}), {name:'AbortError'});
// Older webviews support aborted but not throwIfAborted or reason.
const legacyRoute = [route[0], route[1], pair[0], route[3]];
const legacy = {aborted:false};
const expected = await shorter(legacyRoute, rows, signal, survey);
assert.ok(expected);
assert.deepEqual(await shorter(legacyRoute, rows, legacy, survey), expected);
legacy.aborted = true;
let legacyRequests = 0;
await assert.rejects(shorter(legacyRoute, rows, legacy, row => {
  legacyRequests++;
  return survey(row);
}), {name:'AbortError'});
assert.equal(legacyRequests, 0);
legacy.aborted = false;
await assert.rejects(shorter(legacyRoute, rows, legacy, row => {
  legacyRequests++;
  legacy.aborted = true;
  return survey(row);
}), {name:'AbortError'});
assert.equal(legacyRequests, 1);

console.log('Itinerary order', {markets:markets.length, stages:rows.length, changed});
