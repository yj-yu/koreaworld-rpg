import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regions } from '../public/journey/rural/places.js';
import { piers } from '../public/journey/islands/piers.js';
import { buildIndex, planStore, candidates, candidatePage, destination, offset, maxStops } from '../public/journey/regional/plan.js';
import { handsetDate, journeySession } from '../public/journey/regional/session.js';
import { itineraries, minute } from '../public/journey/islands/network.js';

// Leaving Sanisudong at 04:06 reaches Seongsan at 08:16. The 15-minute
// transfer misses the 08:30 boat to Udo by one minute.
{
  const utc = Date.UTC(2026, 2, 8);
  const clock = hours => minute(handsetDate(hours, utc));
  const arrival = hours => itineraries('sani', clock(hours), { target: 'udo' })[0].end;
  assert.equal(arrival(246 / 60), 555);
  assert.equal(arrival(246 / 60 - 1e-12), 525);
  assert.equal(clock(0.3833333333333333), 22); // Just before 00:23, despite multiplying to 23.
  for (let m = 0; m < 1440; m++) {
    assert.equal(clock(m / 60), m);
    assert.equal(clock((m + 0.99) / 60), m);
  }
  assert.equal(clock(24), 0);
  assert.equal(clock(NaN), 540);
}

const { rows } = JSON.parse(readFileSync('public/data/trails/catalog.json', 'utf8'));
const index = buildIndex(regions, piers, rows);
assert.equal(index.size, rows.length + Object.keys(regions).length + Object.keys(piers).length);
for (const [id, point] of index) {
  assert.equal(id, point.kind + ':' + point.key);
  assert.ok(destination(point.kind, point.key));
}
assert.deepEqual(destination('islands', 'wando'), { from:'wando' });
assert.deepEqual(destination('rural', 'wando'), { region:'wando' });
assert.equal(destination('trails', '../other'), undefined);
assert.equal(destination('unknown', 'wando'), undefined);

const store = new Map();
const storage = { getItem:key => store.get(key) ?? null, setItem:(key, value) => store.set(key, value) };
const a = planStore('actor', storage);
const other = planStore('actor', storage);
const b = planStore('other', storage);
assert.deepEqual(a.read(), []);
assert.deepEqual(other.read(), []);
assert.equal(a.edit('add', 'rural:wando'), 'saved');
assert.equal(a.edit('add', 'rural:wando'), 'duplicate');
assert.equal(other.edit('add', 'islands:cheong'), 'conflict');
assert.deepEqual(other.read(), ['rural:wando']);
assert.deepEqual(b.read(), []);
assert.equal(a.edit('add', 'islands:wando'), 'saved');
assert.equal(a.edit('earlier', 'islands:wando'), 'saved');
assert.deepEqual(a.read(), ['islands:wando', 'rural:wando']);
assert.equal(a.edit('remove', 'islands:wando'), 'saved');
assert.equal(a.edit('earlier', 'rural:wando'), 'invalid');
for (const point of rows.slice(0, maxStops - 1)) assert.equal(a.edit('add', 'trails:' + point.key), 'saved');
assert.equal(a.edit('add', 'islands:wando'), 'full');
assert.equal(a.edit('remove', 'rural:wando'), 'saved');
assert.equal(a.edit('add', 'islands:wando'), 'saved');

const key = store.keys().next().value;
for (const raw of ['null', '{}', '["islands:wando","islands:wando"]', '["<script>"]', '['.repeat(2000)]) {
  store.set(key, raw);
  assert.equal(a.read(), null);
  assert.equal(a.edit('add', 'islands:wando'), 'unavailable');
  assert.equal(store.get(key), raw);
}
const locked = planStore('x', { getItem:() => null, setItem() { throw Error('quota'); } });
locked.read();
assert.equal(locked.edit('add', 'rural:wando'), 'unavailable');

const t = word => word === '완도항' ? 'Wando Port' : word;
const near = candidates(index.values(), ['rural:wando'], regions.wando, '', '', t);
assert.equal(near[0].point.id, 'islands:wando');
assert.equal(candidates(index.values(), [], null, 'islands', 'WANdo  port', t).length, 1);
assert.equal(candidates(index.values(), [], null, 'trails', '올레', t)[0].point.kind, 'trails');
{
  const search = (query, translate) => candidates(index.values(), [], null, 'islands', query, translate)
    .some(item => item.point.id === 'islands:wando');
  assert.ok(search('완 도항', t));
  assert.ok(!search('Port 완', t));
  assert.ok(!search('항 완', String));

  const translate = word => word === '올레길6' ? 'Olle Trail 6' : t(word);
  const list = candidates(index.values(), ['rural:wando'], regions.wando, '', '', translate);
  const first = candidatePage(list, 'trails', '올레길6 1-1', 0);
  assert.ok(first.total > 0);
  assert.deepEqual(first, candidatePage(list, 'trails', 'OLLE trail 6 1-1', 0));
  for (const [kind, query] of [['', ''], ['islands', ''], ['', '항'], ['trails', '올레'], ['rural', '완도항']]) {
    const expected = candidates(index.values(), ['rural:wando'], regions.wando, kind, query, translate);
    for (const page of [0, 1, Math.floor(expected.length / 5), Math.ceil(expected.length / 5)]) {
      const { items, total } = candidatePage(list, kind, query, page);
      assert.equal(total, expected.length);
      assert.deepEqual(items, expected.slice(page * 5, page * 5 + 5));
    }
  }
}
assert.equal(offset(null, regions.wando), null);
assert.ok(offset(piers.wando, piers.cheong).north < 0);

let finish, closed = 0, visible = true, canceled = 0;
const session = journeySession({
  G:{ manifest:{ origin:{ ...regions.wando, kx:90000, kz:111000 } }, st:{ pos:{x:0,z:0} } },
  close() { closed++; }, actor:() => 'actor', t,
  safeTeleport:() => new Promise(resolve => { finish = resolve; }),
});
const ctx = session.context(() => visible);
ctx.track(() => {}, () => { assert.ok(ctx.current()); canceled++; });
const landing = ctx.go(piers.wando.lat, piers.wando.lon, piers.wando.name);
visible = false;
finish();
assert.ok(await landing);
assert.equal(closed, 0, 'late arrival should not close another app');
assert.equal(ctx.navigate(piers.wando.lat, piers.wando.lon, piers.wando.name), false);
session.reset();
session.reset();
assert.equal(canceled, 1);
assert.equal(ctx.current(), false);
console.log('Regional plans: indexing, ordering, ownership, failed writes and late arrival passed');
