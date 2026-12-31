import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { routes } from '../public/journey/regional-pass/ferry.js';
import { piers } from '../public/journey/islands/piers.js';
import {
  distance, nearest, edges, leg, sailings, hold, next, itineraries,
} from '../public/journey/islands/network.js';
import {
  KEY, activity, completed, openBook, readBook, rescue,
} from '../public/journey/islands/log.js';
import { liveBoard } from '../public/journey/islands/view.js';
import { localPier } from '../public/journey/islands/return-window.js';

// Connected dry samples from the game's 40 m WorldCover grid. Check
// departure as well as rescue: both Maemuldo islands exit at Tongyeong.
for (const [x, z, island, exit] of [
  [140040, 325120, 'dang', 'tong'],
  [138520, 325920, 'somae', 'tong'],
  [-62880, 493720, 'mara', 'mokpo'],
  [29600, 390560, 'dongdo', 'yeosu'],
  [27360, 391880, 'seodo', 'nok'],
  [72400, 341200, 'ando', 'singi'],
  [-136520, 318640, 'heuksan', 'songgong'],
  [112760, 306000, 'saryang', 'gaochi'],
  [57200, 330280, 'hahwa', 'nangdo'],
]) {
  const point = { lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38064104556 };
  assert.equal(localPier(point)?.id, island, island);
  assert.equal(rescue({}, point), exit, island);
}

// Check the municipal calls independently of the ship register. The game
// uses dry road meeting points, not necessarily the actual dock coordinates.
const calls = {
  'ferry-nangdo': 'nangdo sado chudo sanghwa hahwa',
  'ferry-hamgumi': 'yeosu jedo gaedo jabong songgo hamgumi',
  'ferry-yeondo': 'yeocheon yusong uhak ando seogoji yeokpo',
  'ferry-geomundo': 'yeosu sonjuk daedong dongdo seodo geo',
};
for (const route of routes) {
  const ids = calls[route.id].split(' ');
  assert.equal(ids.length, route.stops.length);
  for (const [i, id] of ids.entries()) {
    const [name, , lat, lon] = route.stops[i];
    const pier = piers[id];
    if (id !== 'geo' && id !== 'yeocheon') assert.equal(pier.name, name);
    assert.ok(distance(pier, { lat, lon }) < (id === 'yeosu' ? 500 : id === 'geo' ? 200 : 185), name);
    if (!i) continue;
    const line = leg(ids[i - 1], id);
    assert.equal(line.vessel, 'unknown');
    assert.equal(line.land, undefined);
    assert.equal(leg(id, ids[i - 1]).id, line.id);
  }
}
assert.equal(rescue({}, piers.hahwa), 'nangdo');
assert.equal(rescue({}, piers.yeokpo), 'singi');
assert.equal(leg('yeosu', 'geo').id, 'yeosu/geo');
const [yeondo] = itineraries('yeosu', 390, { target: 'yeokpo' });
assert.ok(yeondo.end < 1440);
assert.deepEqual(yeondo.legs.filter(e => e.land).map(e => e.id), ['songgo/yeocheon']);
assert.ok(itineraries('yeokpo', 390, { target: 'yeosu' })[0].end < 1440);

const store = new Map();
const storage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
const at = Date.UTC(2026, 0, 1);
const env = (p, mode = 'foot') => ({ at, position: piers[p], mode });
const open = (a = 'me') => openBook(a, storage);

// The optional routes use the same four municipal checkpoint groups as
// the regional pass. Only landings with a verified road anchor are served.
const additions = [
  ['dunbyeong', 'baegya yeoseok mojeon dunbyeong'],
  ['dokjeong', 'gunnae dsongdo wolho dokjeong'],
  ['hoenggan', 'daedura nabal woljeon hoenggan'],
  ['gwangdo', 'sogeomun - gwangdo'],
];
const ports = JSON.parse(readFileSync(new URL('../public/data/regional-pass/port-yeosu.json', import.meta.url)));
for (const [key, chain] of additions) {
  const stops = ports.rows.find(row => row[0] === key)[3];
  const ids = chain.split(' ');
  assert.equal(ids.length, stops.length);
  let prev = key === 'gwangdo' ? 'sonjuk' : null;
  for (const [index, id] of ids.entries()) {
    if (id === '-') continue;
    const [ko,,lat,lon] = stops[index];
    const p = piers[id];
    assert.equal(p.name, ko);
    assert.ok(distance(p, {lat, lon}) < 180, id);
    assert.equal(nearest({lat, lon}).id, id);
    if (p.island) {
      const exit = rescue({}, p);
      assert.ok(exit && !piers[exit].island);
      const out = itineraries(exit, 390, {target:id})[0];
      const back = itineraries(id, out.end + 30, {target:exit})[0];
      assert.ok(back.end < 1440, id);
    }
    if (prev) for (const [from,to] of [[prev,id],[id,prev]]) {
      const line = leg(from,to);
      assert.equal(line.vessel, 'unknown');
      const actor = 'mail-' + from + '-' + to;
      const event = {pier:from, to};
      assert.ok(open(actor).apply({...event, type:'collect'}, env(from)).state);
      assert.ok(open(actor).apply({...event, type:'board'}, env(from)).state.trip);
      assert.equal(open(actor).apply({type:'land'}, env(to)).stamp, piers[to].island ? to : null);
      assert.ok(open(actor).apply({type:'deliver'}, env(to)).state);
      assert.ok(completed(open(actor).current(),from,to));
      assert.equal(open(actor).apply({type:'deliver'}, env(to)).error, 'parcel');
    }
    prev = id;
  }
}
for (const [from,to] of [['gaedo','yeoseok'], ['dokjeong','woljeon']]) {
  assert.ok(leg(from,to).land && leg(to,from).land);
  assert.ok(!sailings.some(line=>line.id===leg(from,to).id));
}

assert.equal(nearest(null), null);
assert.equal(nearest({ lat: NaN, lon: NaN }), null);
assert.equal(nearest({ lat: 37.56, lon: 126.97 }), null);
assert.equal(new Set(sailings.map(l => l.id)).size, sailings.length);
for (const [id, p] of Object.entries(piers)) {
  assert.equal(nearest(p).id, id);
  assert.ok(edges(id).length);
  const book = open().current();
  if (p.island) {
    const back = rescue(book, p);
    assert.ok(back && !piers[back].island, 'escape from ' + id);
  }
  for (const e of edges(id)) {
    const reverse = leg(e.to, id);
    assert.equal(reverse.id, e.id);
    assert.equal(reverse.minutes, e.minutes);
    if (!e.land) {
      assert.equal(e.schedule, 'estimate');
      assert.equal(e.path, undefined, 'never draw a straight line across land');
      assert.ok(next(e, 1100).start > 1440);
    }
  }
  for (const time of [0, 390, 900, 1439]) {
    for (const trip of itineraries(id, time)) {
      let settled = time, current = id;
      const seen = new Set([id]);
      for (const e of trip.legs) {
        assert.equal(current, e.from);
        assert.ok(e.start >= settled && e.end > e.start);
        assert.ok(!seen.has(e.to));
        seen.add(e.to);
        current = e.to;
        settled = e.end + 15;
      }
      assert.equal(current, trip.to);
    }
  }
}
assert.equal(hold({ liveOn: true, liveData: { waveM: 3 } }), null);
assert.equal(hold({ liveOn: true, liveData: { waveM: 3.1 } }), 'wind');
assert.equal(hold({ climOn: true, liveData: { windSpeedMs: 11 } }), 'wind');
assert.equal(hold({ liveOn: true, liveData: { visM: 999 } }), 'fog');
assert.equal(hold({ mode: 'wind' }), 'wind');
assert.equal(activity('jeo', new Date(2026, 0, 1, 0)), 'rest');
assert.equal(activity('jeo', new Date(2026, 0, 1, 10)), 'market');
assert.equal(activity('wando', new Date(2026, 0, 1, 10)), 'sort');
const cross = itineraries('wando', 0).find(t => t.to === 'udo');
assert.ok(cross.legs.some(e => e.land));
assert.equal(cross.legs.at(-1).from, 'seong');
assert.deepEqual(itineraries('jeo', 0).map(t => t.to).sort(), ['gang', 'mukho', 'pohang', 'sadong']);

// Pick up a crate, reject a stale origin, then transfer across a reload.
const collect = { type: 'collect', pier: 'wando', to: 'cheong' };
const board = { ...collect, type: 'board' };
assert.equal(open().apply(collect, env('nok')).error, 'away');
assert.equal(open().apply(collect, env('wando', 'drive')).error, 'walk');
assert.equal(open().apply(collect, { ...env('wando'), weather: { mode: 'wind' } }).error, 'wind');
assert.ok(!open().apply(collect, env('wando')).error);
assert.equal(open().apply(collect, env('wando')).error, 'parcel');
assert.equal(open().apply({ type: 'deliver' }, env('cheong')).error, 'parcel');
assert.equal(open().apply(board, { ...env('wando'), weather: { mode: 'wind' } }).error, 'wind');
assert.equal(open().apply({ ...board, to: 'jeju' }, env('wando')).error, 'parcel');
assert.equal(open().apply({ ...board, to: 'jeo' }, env('wando')).error, 'route');
assert.ok(open().apply(board, env('wando')).state.trip);
assert.equal(open().apply({ type: 'visit' }, env('cheong')).error, 'aboard');
assert.equal(open().apply({ type: 'rescued', pier: 'wando' }, env('cheong')).error, 'away');
assert.equal(open().apply(board, env('wando')).error, 'aboard');
assert.equal(open().apply({ type: 'land' }, env('wando')).error, 'away');
assert.equal(open('citizen').current().trip, null);
assert.equal(open('citizen').apply({ type: 'land' }, env('cheong')).error, 'away');
assert.equal(open().apply({ type: 'land' }, env('cheong')).stamp, 'cheong');
assert.equal(open().apply({ type: 'visit' }, env('cheong')).stamp, null);
assert.equal(open().apply({ type: 'visit' }, env('cheong')).arrived, 'cheong');
assert.equal(open().apply({ type: 'land' }, env('cheong')).error, 'away');
assert.equal(rescue(open().current(), piers.cheong), 'wando');
assert.equal(open().apply({ type: 'deliver' }, env('nok')).error, 'parcel');
assert.ok(open().apply({ type: 'deliver' }, env('cheong')).state);
assert.ok(completed(open().current(), 'wando', 'cheong'));
assert.equal(open().apply({ type: 'deliver' }, env('cheong')).error, 'parcel');
assert.equal(open().apply(collect, env('wando')).error, 'parcel');
assert.equal(open('citizen').apply(board, env('wando')).state.trip.to, 'cheong');
assert.equal(open('citizen').apply({ type: 'cancel' }, env('wando')).state.trip, null);
assert.equal(open('citizen').apply({ type: 'land' }, env('cheong')).error, 'away');
assert.equal(rescue(open().current(), { lat: 37.56, lon: 126.97 }), null);
for (const p of Object.values(piers).filter(q => !q.island)) {
  assert.equal(rescue(open().current(), p), null);
}

// No silent save repair, lost fields or overwritten future versions.
const raw = JSON.parse(storage.getItem(KEY));
raw.actors['id:me'].futureField = 'kept';
raw.other = true;
storage.setItem(KEY, JSON.stringify(raw));
open().apply({ type: 'visit' }, env('udo'));
assert.equal(open().current().futureField, 'kept');
assert.ok(JSON.parse(storage.getItem(KEY)).other);
assert.throws(() => readBook('!', 'me'));
assert.throws(() => readBook('{"version":2}', 'me'));
assert.throws(() => openBook('me', { ...storage, setItem() { throw Error('full'); } })
  .apply({ type: 'visit' }, env('jeo')));
assert.equal(open().current().visits.jeo, undefined);

const signs = [];
const harbours = {
  ports: [{ id: 'mokpo', e: 0, l: { b: 'jeju' } }, { id: 'jeju', name: 'Jeju' }],
  now: () => ({ left: 77.5 }), goes: () => true,
};
liveBoard({ game: { harbours }, t: s => s }, 'mokpo', s => signs.push(s));
assert.match(signs[0], /Jeju.*78/);
console.log('Island journeys passed:', Object.keys(piers).length, 'piers,', sailings.length, 'ferry links');
