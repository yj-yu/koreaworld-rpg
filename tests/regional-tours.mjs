import { decode, encode } from '../public/journey/save-code.js';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { tourPicker } from '../public/journey/tour-picker.js';
import { tourCatalog, nearestUnfinished } from '../public/journey/tour-catalog.js';
import { createTourCore, loopLen, MIN_STOPS, MAX_STOPS, REACH_M } from '../public/journey/tour-core.js';
import { center, distance } from '../scripts/tour-sources/geometry.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const cities = CITY_DATA.cities;
let calls = 0;
const catalog = tourCatalog(cities, (lat,lon) => {
  calls++;
  return xz(lon,lat);
});
assert.equal(calls,160);
assert.deepEqual(catalog.map(t=>t.id), cities.map(c=>c.id));
assert.equal(catalog.filter(t=>!/^경기 |^인천$/.test(t.id)).length,128);
const first = catalog[0];
assert.equal(nearestUnfinished(catalog, {}, first.x, first.z), first);
assert.notEqual(nearestUnfinished(catalog, {[first.id]:1}, first.x, first.z), first);
assert.equal(calls,160,'listing and proximity must not expand stops');
assert(gzipSync(readFileSync('public/journey/tour-data.js')).length < 16*1024);

const dir = 'data/journey/tours/';
const places = readdirSync(dir).filter(f=>f.endsWith('.json')).flatMap(f=>JSON.parse(readFileSync(dir+f)));
const newIds = new Set(places.map(row=>row[0]));
assert.equal(newIds.size,133);
function* permutations(a) {
  if (!a.length) yield [];
  for (const item of a)
    for (const others of permutations(a.filter(v=>v!==item))) yield [item,...others];
}
let count = 0;
for (const t of catalog) {
  const stops = t.stops;
  assert.equal(t.stops,stops);
  assert.equal(stops[0].x,t.x);
  assert.equal(stops[0].z,t.z);
  assert(stops.length>=MIN_STOPS && stops.length<=MAX_STOPS,t.id);
  assert.equal(new Set(stops.map(s=>s.name)).size,stops.length);
  for (const s of stops) {
    assert(s.icon && s.name && Number.isFinite(s.x+s.z),t.id);
    assert(!/[<>|]/.test(s.name));
  }
  if (newIds.has(t.id)) {
    const c = cities.find(c=>c.id===t.id);
    const rows = places.filter(r=>r[0]===t.id);
    assert.equal(stops.length,rows.length);
    const radii = stops.map(s=>{
      const row = rows.find(r=>r[1]===s.name);
      assert(row,s.name);
      const [,name,lat,lon] = row;
      assert.deepEqual([s.x,s.z],xz(lon,lat),name);
      for (const other of stops) if (other!==s)
        assert(Math.hypot(s.x-other.x,s.z-other.z)>2*REACH_M,name);
      return distance(...center(c),lat,lon);
    });
    assert.equal(radii[0],Math.min(...radii));
    for (const rest of permutations(stops.slice(1)))
      assert(t.len <= loopLen([stops[0],...rest])+1e-6,t.id);
  }
  let saved = {};
  let game = createTourCore(catalog,saved);
  game.start(t.id);
  for (const s of stops) {
    assert.equal(game.next().stop.name,s.name);
    const event = game.step(s.x,s.z,12345);
    assert.equal(event.stop.name,s.name);
    assert.equal(game.step(s.x,s.z),null);
    saved = structuredClone(saved);
    game = createTourCore(catalog,saved);
    count++;
  }
  assert.equal(game.active,null);
  assert.equal(saved.tour.done[t.id],12345);
}

// The county centre corrections changed the first stop in three loops.
// Restore by name even when an old index now points at another place.
for (const [id, order] of [
  ['경북 영양군', ['영양시장','서부공원','영양 현리 삼층석탑','영양사정','영양도서관']],
  ['전북 김제시', ['금만시장','김제학생교육문화관','김제 백산서원','김제군 관아와 향교','재궁리석등']],
  ['충남 청양군', ['청양전통시장','청양도서관','청양삼층석탑','청양향교','지천생태공원']],
]) {
  const current = catalog.find(t => t.id === id).stops.map(s => s.name);
  const got = [3, 2, 0];
  const retained = got.map(i => order[i]).filter(name => current.includes(name));
  for (const record of [{ active: { id, order, got } }, { paused: { [id]: got.map(i => order[i]) } }]) {
    const saved = { tour: { ...record, done: { [id]: 12345 } } };
    const game = createTourCore(catalog, saved);
    game.start(id);
    assert.deepEqual(game.progress(id), retained);
    assert.deepEqual(game.got.map(i => current[i]), retained);
    assert.equal(saved.tour.done[id], 12345);
    assert(!retained.includes(game.next().stop.name));
  }
}

// Traverse the exact picker callbacks used by the journey panel.
let selection;
const reachable = new Set();
const picker = () => tourPicker(catalog, {}, 0, 0, selection, v=>{selection=v;}, id=>reachable.add(id), Math.round);
const home = picker();
assert(home.btns.length<=15);
for (const [,,browse] of home.btns.slice(0,3)) assert(!browse);
for (const [button,open,browse] of home.btns.slice(3)) {
  assert(browse);
  if (button==='🔎 테마별 투어') continue;
  open();
  for (let i=0;i<6;i++) {
    const {btns,desc} = picker();
    assert(btns.length<=9 && !desc.includes('NaN'));
    for (const [,go,nav] of btns) if (!nav) go();
    const next = btns.find(([label])=>label==='다음 도시 ▶');
    if (!next) {
      btns.find(([label])=>label==='🗺️ 권역 선택')[1]();
      break;
    }
    next[1]();
  }
  assert.equal(selection,null);
}
assert.equal(reachable.size,catalog.length);
assert.equal(nearestUnfinished(catalog,Object.fromEntries(catalog.map(t=>[t.id,1])),0,0),undefined);
console.log('Regional tour loops, picker, save and resume passed',catalog.length,count,places.length);

// Worst case in a normal save: each city stopped with one stop still unvisited.
const all = {};
const maximum = createTourCore(catalog, all);
for (const t of catalog) {
  maximum.start(t.id);
  for (const s of t.stops.slice(0,-1)) maximum.step(s.x,s.z,12345);
}
maximum.stop();
const bytes = new TextEncoder().encode(JSON.stringify(all.tour)).length;
assert.ok(bytes < 32*1024);
const beforeRestore = calls;
const restored = createTourCore(catalog, (await decode(await encode(all))).data);
assert.equal(calls, beforeRestore, 'paused route names restore without projecting coordinates');
for (const t of catalog) {
  restored.start(t.id);
  assert.equal(restored.next().i, t.stops.length-1);
  assert.equal(restored.step(t.stops.at(-1).x,t.stops.at(-1).z,12345).done, true);
}
assert.deepEqual(restored.saved.paused ?? {}, {});
assert.equal(Object.keys(restored.saved.done).length, catalog.length);
console.log('Paused save bytes', bytes);
