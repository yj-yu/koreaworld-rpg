// Offline network audit. Treat each corridor as a set of potential stops,
// not a promise that one actual departure calls at all of them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { RAIL_DATA as data } from '../public/journey/rail-data.js';
import { createRailCore, JUMP_M, STAMP_R } from '../public/journey/rail-core.js';
import { regionalStops } from '../scripts/lib/rail-stations-regional.mjs';
import { extraStops } from '../scripts/lib/rail-services.mjs';

const root = new URL('../', import.meta.url);
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root))).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const signs = JSON.parse(readFileSync(new URL('public/data/small-stations.json', root))).s;
const saved = {};
const core = createRailCore(data, toXZ, saved);
const stations = new Map(core.stations.map(s => [s.name, s]));
const lines = new Map(core.lines.map(l => [l.name, l]));
assert.equal(lines.size, data.lines.length, 'quiz choices and cards require unique labels');
assert.equal(data.estimated, true);
assert.ok(data.access > 0 && data.transfer > 0);
const ids = new Set();
for (const [name, la, lo, entity] of [...extraStops, ...regionalStops]) {
  assert.match(entity, /^Q[1-9]\d*$/);
  assert.ok(!ids.has(entity), entity + ' counted twice');
  ids.add(entity);
  assert.deepEqual(data.stations[stations.get(name).i], [name, la, lo]);
}
// Closely named stops can be kilometres apart or even in different provinces.
for (const [a, b, minKm] of [
  ['판교', '판교(서천)', 100], ['김천', '김천구미', 4],
  ['문경', '점촌', 10], ['대구', '서대구', 3], ['천안아산', '천안', 2],
]) {
  const s = stations.get(a), t = stations.get(b);
  assert.ok(Math.hypot(s.x - t.x, s.z - t.z) > minKm * 1000, a);
}
// Every stop must be collectable by itself, including in the sorted index's
// first and last buckets. The first poll can arrive before the clock starts.
for (const s of core.stations) {
  assert.deepEqual(core.stamp(s.x, s.z, 0).stamped.map(t => t.name), [s.name]);
  assert.equal(core.stamp(s.x, s.z).stamped.length, 0);
}
assert.equal(core.progress().got, stations.size);
for (const s of core.stations) {
  const fresh = createRailCore(data, toXZ, {});
  // Probe away from the platform so this boundary tests only the travel pin.
  const sign = signs.find(([name]) => name === s.name);
  const away = sign && sign[2] > s.x ? -1 : 1;
  assert.ok(!fresh.stamp(s.x + away * (STAMP_R + 1), s.z).stamped.includes(fresh.stations[s.i]));
  assert.equal(fresh.stamp(s.x + away * (STAMP_R - 1), s.z).stamped[0]?.name, s.name);
}

// Independently enumerate lines reachable in one change. Compare with the
// travel core for every station pair, including short hops and impossible trips.
const reachable = new Map();
for (const source of core.lines) {
  const next = new Set();
  for (const stop of source.st) for (const other of stop.lines) next.add(other);
  reachable.set(source, next);
}
const ride = (a, b) => core.trip(a.x, a.z, b.x, b.z);
function seconds(label, a, b) {
  const l = lines.get(label);
  assert.ok(l && l.st.includes(a) && l.st.includes(b) && a !== b, label);
  return Math.abs(l.seconds[l.st.indexOf(a)] - l.seconds[l.st.indexOf(b)]);
}
// The graph anchor for transfers is not the SRT timing point. Estimate
// both legs independently from the Korail sign, allowing for rounding.
{
  const jije = stations.get('평택지제');
  const [, , x, z] = signs.find(([name]) => name === jije.name);
  const { params } = JSON.parse(readFileSync(new URL('research/nationsim/data/regional_rail.json', root)));
  const { speed_kmh, dwell_s } = params.kinds.ktx;
  assert.ok(Math.hypot(jije.x - x, jije.z - z) < STAMP_R, 'Jije remains walkable');
  assert.ok(jije.lines.length > 0);
  for (const line of jije.lines) {
    for (const name of ['동탄', '천안아산']) {
      const neighbour = stations.get(name);
      const [, lat, lon] = data.stations[neighbour.i];
      const [tx, tz] = toXZ(lat, lon);
      const expected = Math.hypot(tx - x, tz - z) * params.track_detour * 3.6 / speed_kmh + dwell_s;
      assert.ok(Math.abs(seconds(line.name, jije, neighbour) - expected) < 2, line.name + ' ' + name);
    }
  }
}
let direct = 0, transfers = 0;
for (const a of core.stations) for (const b of core.stations) {
  const trip = ride(a, b);
  const tooClose = Math.hypot(a.x - b.x, a.z - b.z) < JUMP_M;
  const possible = a.lines.some(l => b.lines.some(r => reachable.get(l).has(r)));
  if (tooClose || !possible) {
    assert.equal(trip, null, a.name + ' -> ' + b.name);
    continue;
  }
  assert.equal(trip.from, a.name);
  assert.equal(trip.to, b.name);
  let total = data.access;
  if (a.lines.some(l => b.lines.includes(l))) {
    assert.equal(trip.via, undefined, 'prefer a direct journey');
    total += seconds(trip.line, a, b);
    direct++;
  } else {
    const via = stations.get(trip.via);
    assert.ok(via, 'must change at a named shared station');
    total += seconds(trip.line, a, via) + data.transfer + seconds(trip.nextLine, via, b);
    transfers++;
  }
  assert.equal(trip.min, Math.round(total / 60), 'charge one access and at most one transfer');
  assert.equal(trip.min, ride(b, a).min, 'symmetric estimated journey');
}
assert.equal(ride(stations.get('문경'), stations.get('벌교')), null, 'multiple changes are not direct trips');
assert.equal(ride(stations.get('보성'), stations.get('여천')).via, '순천');
assert.equal(ride(stations.get('홍성'), stations.get('천안')).line, '장항선');
assert.equal(ride(stations.get('문경'), stations.get('증평')).via, '충주');
// Platform signs are separate physical targets, never extra stations.
const halls = JSON.parse(readFileSync(new URL('public/props-ext/station-halls.json', root))).s;
const platformCore = createRailCore(data, toXZ, {});
let extraPlatforms = 0, matchedSigns = 0;
for (const [name, , x, z, neighbours] of signs) {
  const pin = stations.get(name);
  if (!pin) continue;
  // Check all station signs, including those already served by a baked exit.
  matchedSigns++;
  const gap = Math.hypot(x - pin.x, z - pin.z);
  if (gap < STAMP_R) {
    assert.deepEqual(platformCore.stamp(x, z, 42).stamped.map(s => s.name), [name]);
    assert.deepEqual(platformCore.stamp(pin.x, pin.z).stamped, [], name);
    continue;
  }
  extraPlatforms++;
  assert.equal(signs.filter(row => row[0] === name).length, 1, name);
  const adjacent = new Set(neighbours.map(i => signs[i][0]));
  assert.ok(pin.lines.some(({ st }) => st.some((s, i) =>
    adjacent.has(s.name) && Math.abs(i - st.indexOf(pin)) === 1)), name);
  // A distant namesake alone is insufficient. Require a surveyed station hall.
  if (gap > 600) assert.ok(halls.some(([n, hx, hz]) => n === name && Math.hypot(hx - x, hz - z) < 50), name);
  const outerX = x + Math.sign(x - pin.x || 1) * STAMP_R;
  assert.deepEqual(platformCore.stamp(outerX, z).stamped, [], name);
  assert.deepEqual(platformCore.stamp(x, z, 42).stamped.map(s => s.name), [name]);
  assert.equal(platformCore.saved[name], 42);
  assert.deepEqual(platformCore.stamp(pin.x, pin.z).stamped, [], name);
}
assert.equal(extraPlatforms, 5);
assert.equal(matchedSigns, 205);
assert.deepEqual(platformCore.progress(), { got: matchedSigns, n: stations.size });

const gzip = gzipSync(readFileSync(new URL('public/journey/rail-data.js', root))).length;
assert.ok(gzip < 6 * 1024, 'keep the mobile rail payload within 6 KiB compressed');
console.log('[PASS] rail network', stations.size, 'stops,', direct, 'direct,', transfers, 'one change, gzip', gzip);

// Stamp polling alone must not initialize the departure lookup. Exercise
// both sides of the byte boundary, including a repeated calling point.
for (const n of [255, 256]) {
  const points = Array.from({length:n}, (_, i) => ['s'+i, i*20000, 0]);
  const ids = points.map((_, i) => i);
  ids[12] = 1;
  const seconds = points.map((_, i) => i*60);
  const network = createRailCore({
    stations:points, lines:[['local','Local',ids,seconds]], access:0, transfer:0
  }, (x,z)=>[x,z], {});
  const line = network.lines[0];
  network.stamp(0,0);
  assert.equal(line.position,undefined);
  const end = points.at(-1)[1];
  assert.equal(network.trip(20000,0,end,0).min,n-2);
  const index = line.position;
  assert.equal(index[12],0);
  assert.equal(index[1],2);
  assert.equal(index[n-1],n);
  assert.equal(network.trip(end,0,20000,0).min,n-2);
  assert.equal(line.position,index);
}

// Paired services use the shared calls only. Check each corridor in both
// directions, including one-sided calls and the two different Gyeongju stops.
for (const [id, from, to, seconds, skipped] of [
  ['ch', '제천', '정읍', 13665, '극락강'],
  ['cj', '제천', '여수엑스포', 19200, '주덕'],
  ['db', '동대구역', '부전', 8940, '센텀'],
  ['dy', '동대구역', '동해', 17070, '신기'],
  ['dd', '동대구역', '강릉', 14940, '영해'],
  ['gm', '부전', '목포', 16890, '벌교'],
  ['cy', '동대구역', '영주', 18660, '이원'],
  ['gb', '부전', '목포', 20280, '예당'],
  ['dj', '동대구역', '진주', 8850, '진례'],
  ['jb', '청량리', '부전', 20850, '봉양'],
  ['td', '청량리', '동해', 17070, '신기'],
]) {
  const line = core.lines.find(l => l.id === id);
  assert.equal(line.st[0].name, from);
  assert.equal(line.st.at(-1).name, to);
  assert.equal(line.seconds.at(-1), seconds);
  assert.ok(!line.st.some(s => s.name === skipped));
  if (id === 'cy') assert.ok(line.st.includes(stations.get('대전역')));
  if (id === 'gb') assert.ok(line.st.includes(stations.get('벌교')));
  if (id === 'db') assert.ok(line.st.includes(stations.get('신경주')));
  if (id === 'dd') assert.ok(line.st.includes(stations.get('서경주')));
  for (const [a, b] of [[from, to], [to, from]]) {
    const trip = ride(stations.get(a), stations.get(b));
    assert.equal(trip.via, undefined, id);
    assert.ok(trip.min <= Math.round((data.access + seconds) / 60));
  }
}

// A line with ordinal 32 shares a bit with line 0. Their disjoint stops
// must not create a transfer. The real interchange on line 31 must work.
{
  const stops = ['A', 'B', 'C', 'D', 'E'].map((n, i) => [n, 20000 * i, 0]);
  const services = Array.from({ length: 33 }, (_, i) =>
    [i, String(i), i === 31 ? [1, 2] : i === 32 ? [3, 4] : [0, 1], [0, 600]]);
  const network = createRailCore({ stations: stops, lines: services, access: 60, transfer: 120 }, (x, z) => [x, z], {});
  assert.equal(network.trip(0, 0, 80000, 0), null);
  assert.deepEqual(network.trip(0, 0, 40000, 0),
    { from: 'A', to: 'C', via: 'B', line: '0', nextLine: '31', min: 23 });
}

// Independent reference: relax a complete ride on each corridor three
// times. Do not use the routing masks, position index or junction order.
function relax(previous) {
  const next = new Float64Array(core.stations.length).fill(Infinity);
  for (const { st, seconds } of core.lines) {
    for (let i = 0; i < st.length; i++) {
      const start = previous[st[i].i];
      if (!Number.isFinite(start)) continue;
      for (let j = 0; j < st.length; j++) {
        if (i === j) continue;
        const end = st[j].i;
        next[end] = Math.min(next[end], start + Math.abs(seconds[j] - seconds[i]));
      }
    }
  }
  return next;
}

let extended = 0;
for (const a of core.stations) {
  const seed = new Float64Array(core.stations.length).fill(Infinity);
  seed[a.i] = 0;
  const best = relax(relax(relax(seed)));
  for (const b of core.stations) {
    const trip = core.travel([a.x, a.z, 0, 'travel', b.x, b.z], b.x, b.z);
    const old = ride(a, b);
    if (old || !Number.isFinite(best[b.i]) || Math.hypot(a.x - b.x, a.z - b.z) < JUMP_M) {
      assert.deepEqual(trip, old);
      continue;
    }
    const x = stations.get(trip.via), y = stations.get(trip.onward);
    assert.equal(new Set([a, x, y, b]).size, 4);
    const rideSeconds = seconds(trip.line, a, x) + seconds(trip.nextLine, x, y) + seconds(trip.lastLine, y, b);
    assert.equal(rideSeconds, best[b.i], a.name + ' to ' + b.name);
    assert.equal(trip.min, Math.round((data.access + 2 * data.transfer + rideSeconds) / 60));
    extended++;
  }
}
assert.ok(extended > 0);
console.log('[PASS] two-change rail journeys', extended);
