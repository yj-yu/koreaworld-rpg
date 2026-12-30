import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regions, islandRuns } from '../public/journey/rural/places.js';
import { piers } from '../public/journey/islands/piers.js';
import { sailings, leg } from '../public/journey/islands/network.js';
import { outingOptions, searchOutings, cargoLeg } from '../public/journey/regional/outings.js';
import { timeText } from '../public/journey/regional/outing-view.js';
import { buildIndex, planStore } from '../public/journey/regional/plan.js';
import { progressFor, taskFor } from '../public/journey/regional/progress.js';

const { rows } = JSON.parse(readFileSync('public/data/trails/catalog.json'));
const index = buildIndex(regions, piers, rows);
const time = new Date(2026, 1, 28, 8, 15);
const options = outingOptions({ rows, time });
const t = name => name === '완도' ? 'Wando' : name;
const find = args => searchOutings(options, { ids:[], t, index, origin:regions.wando, ...args });
const all = find({});
assert.equal(all.length, options.length);
assert.equal(new Set(all.map(item => item.ids.join('/'))).size, all.length);
assert.equal(all[0].distance, 0);
for (const { ids, append, points } of all) {
  assert.deepEqual(ids, append);
  assert.deepEqual(ids, points.map(point => point.id));
  assert.equal(new Set(ids).size, ids.length);
}
const cargo = find({ mode:'delivery' });
assert.equal(cargo.length, Object.keys(islandRuns).length);
for (const trip of cargo) {
  const [start, from, to] = trip.points;
  assert.equal(start.kind, 'rural');
  assert.ok(trip.goods.length);
  assert.deepEqual(islandRuns[start.key], [piers[from.key], piers[to.key]]);
  assert.equal(cargoLeg(start.key), leg(from.key, to.key));
  assert.equal(trip.minutes, leg(from.key, to.key).minutes);
}
assert.equal(cargoLeg('__proto__'), undefined);
const sea = find({ mode:'sea' });
assert.equal(sea.length, 2 * sailings.length);
for (const { visit, home, minutes, sameDay } of sea) {
  assert.ok(home.start >= visit.end + 30);
  assert.equal(visit.end - visit.start, minutes);
  assert.equal(sameDay, home.end < 1440);
}
const late = outingOptions({ rows:[], time:new Date(2026, 1, 28, 22), weather:{ mode:'wind' } });
assert.ok(late.length && late.every(item => item.blocked));
assert.ok(late.filter(item => item.visit).every(item => item.visit.start > 1440 && !item.sameDay));
assert.equal(timeText(1507), '01:07 (+1)');
assert.equal(timeText(2880), '00:00 (+2)');

for (const mode of ['walk', 'cycle']) {
  const trips = find({ mode });
  assert.ok(trips.length);
  for (const trip of trips) {
    const stages = trip.points.map(p => rows.find(row => row.key === p.key));
    assert.ok(trip.metres <= 25000);
    assert.equal(trip.metres, stages.reduce((sum, row) => sum + row.length, 0));
    assert.equal(trip.gain, stages.reduce((sum, row) => sum + row.gain, 0));
    assert.equal(trip.views, stages.reduce((sum, row) => sum + row.views, 0));
    assert.ok(stages.every((row, i) => row.part === stages[0].part + i && row.run === stages[0].run));
    assert.ok(stages.every(row => (row.group === 'cycle') === (mode === 'cycle')));
  }
}


// Standalone runs have no second stage to trigger the old pair generator.
const solo = rows.filter(row => row.parts === 1);
assert.ok(solo.length >= 159);
assert.deepEqual(new Set(all.filter(trip => trip.ids.length === 1).map(trip => trip.points[0].key)),
  new Set(solo.map(row => row.key)));
for (const row of solo) {
  const id = 'trails:' + row.key;
  const trip = all.find(item => item.ids[0] === id);
  assert.deepEqual(trip.append, [id]);
  assert.equal(trip.metres, row.length);
  assert.ok(!find({ ids:[id] }).some(item => item.ids.includes(id) || !item.append.length));
}
const seven = Object.keys(regions).slice(0,7).map(key => 'rural:' + key);
const lastSlot = outingOptions({ rows, time, slots:1 });
assert.deepEqual(outingOptions({ rows, time, slots:0 }), []);
assert.ok(!lastSlot.some(item => item.kind === 'delivery'));
const withPort = [...seven.slice(1), 'islands:wando'];
const continuedSea = searchOutings(lastSlot, { ids:withPort, mode:'sea', index, t });
assert.ok(continuedSea.some(item => item.append[0] === 'islands:cheong'));
assert.ok(continuedSea.every(item => item.append.length === 1));
const remaining = args => searchOutings(lastSlot, { ids:seven, index, t, ...args })
  .filter(item => item.metres);
const singles = remaining({});
assert.equal(singles.length, rows.length);
assert.equal(new Set(singles.map(item => item.append[0])).size, rows.length);
assert.ok(singles.every(item => item.append.length === 1));
assert.equal(remaining({ fresh:true, recent:[{kind:'trails',key:rows[0].key}] }).length, rows.length - 1);
const tail = 'trails:' + rows[0].key;
assert.equal(remaining({ids:seven.slice(1).concat(tail)}).length, rows.length - 1);
assert.equal(remaining({ids:seven.concat(tail)}).length, 0);

// The picker searches each language separately, including the run and
// section in either spelling. A query cannot straddle two names.
{
  const names = new Map([['완도', 'Wando'], ['건다시마', 'Dried Kelp'], ['올레길6', 'Olle Trail 6']]);
  const search = query => find({ query, t:name => names.get(name) || name });
  assert.equal(search('도 Wando').length, 0);
  assert.equal(search('마 Dried').length, 0);
  assert.equal(search('항완도항').length, 0);
  assert.ok(search('Dried KELP').some(item => item.ids[0] === 'rural:wando'));
  // An old entry with a malformed key cannot hide a real port.
  assert.deepEqual(find({ fresh:true, recent:[{ kind:'islands', key:['cheong'] }] }), all);
  const walk = search('올레길6 1-1');
  assert.ok(walk.length);
  assert.deepEqual(walk, search('OLLE trail 6 1-1'));
  assert.deepEqual(search('도 Wando'), search('도\nWando'));
}

const wando = find({ mode:'delivery', query:'Wa Ndo' })[0];
const chain = find({ mode:'walk' }).find(item => item.ids.length === 3);
assert.ok(chain);
const more = find({ mode:'walk', ids:[chain.ids[0]] });
const continued = more.filter(item => item.append.join() === chain.ids.slice(1).join());
assert.equal(continued.length, 1);
assert.deepEqual(continued[0].ids, chain.ids.slice(1));
const first = rows.find(row => row.key === chain.points[0].key);
assert.equal(continued[0].metres, chain.metres - first.length);
assert.equal(continued[0].gain, chain.gain - first.gain);
assert.equal(continued[0].views, chain.views - first.views);
const batch = ['rural:wando', 'islands:wando', 'islands:cheong'];
assert.deepEqual(wando.ids, batch);

// The picker builds all four modes before applying the search filter.
const ownDescriptor = Object.getOwnPropertyDescriptor(Object, 'hasOwn');
const atDescriptor = Object.getOwnPropertyDescriptor(Array.prototype, 'at');
try {
  delete Object.hasOwn;
  delete Array.prototype.at;
  const legacy = outingOptions({ rows, time });
  assert.deepEqual(legacy, options);
  assert.equal(cargoLeg('__proto__'), undefined);
  assert.equal(cargoLeg('constructor'), undefined);
  const extend = ids => searchOutings(legacy, { ids, index, t, mode:'delivery', query:'청산도' });
  assert.deepEqual(extend([])[0].append, batch);
  assert.deepEqual(extend([batch[0]])[0].append, batch.slice(1));
} finally {
  if (ownDescriptor) Object.defineProperty(Object, 'hasOwn', ownDescriptor);
  if (atDescriptor) Object.defineProperty(Array.prototype, 'at', atDescriptor);
}
assert.deepEqual(find({ ids:[batch[0]], mode:'delivery', query:'청산도' })[0].append, batch.slice(1));
assert.ok(!find({ ids:[batch[1]] }).some(trip => trip.ids.join() === batch.join()));
assert.ok(!find({ fresh:true, recent:[{ kind:'islands', key:'cheong' }] })
  .some(trip => trip.ids.includes(batch[2])));
assert.ok(!find({ ids:rows.slice(0, 7).map(row => 'trails:' + row.key), mode:'sea' }).length);

let writes = 0;
const data = new Map();
const storage = {
  getItem:key => data.get(key) ?? null,
  setItem(key, value) { writes++; data.set(key, value); },
  removeItem(key) { data.delete(key); },
};
const a = planStore('a', storage), stale = planStore('a', storage);
assert.deepEqual(a.read(), []);
stale.read();
assert.equal(a.edit('append', [batch[0], batch[0]]), 'duplicate');
assert.equal(a.edit('append', new Array(2)), 'invalid');
assert.equal(a.edit('append', ['rural:wando', '../test']), 'invalid');
assert.equal(writes, 0);
assert.equal(a.edit('append', batch), 'saved');
assert.equal(writes, 1);
assert.equal(stale.edit('append', ['islands:udo']), 'conflict');
assert.equal(a.edit('append', batch), 'duplicate');
assert.equal(a.edit('append', rows.slice(0, 6).map(row => 'trails:' + row.key)), 'full');
assert.deepEqual(a.read(), batch);
const blocked = planStore('a', { ...storage, setItem() { throw Error('quota'); } });
blocked.read();
assert.equal(blocked.edit('append', ['islands:udo']), 'unavailable');
assert.deepEqual(a.read(), batch);

const run = progressFor('a', storage);
run.reload();
assert.ok(run.start(wando.points));
assert.deepEqual(taskFor(run.current).intent, { region:'wando', channel:'island', ports:['wando', 'cheong'] });
assert.equal(run.arrive('islands', 'wando'), 'ignored');
assert.equal(run.arrive('rural', 'wando'), 'advanced');
assert.deepEqual(taskFor(run.current).intent, { from:'wando', to:'cheong' });
assert.equal(run.arrive('islands', 'wando'), 'advanced');
assert.equal(run.arrive('islands', 'cheong'), 'complete');
assert.equal(run.arrive('islands', 'cheong'), 'ignored');
console.log('Regional outing combinations, schedule estimates and atomic saving passed', all.length);
