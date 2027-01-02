// Direction signs before large junctions outside Seoul, from the road packs to tiles: junctions and turns
// (scripts/lib/guide-boards/junctions.mjs), the way to a place and the choice of names (choose.mjs), numbers and tags from
// OpenStreetMap (osm.mjs), room for the post (place.mjs), then the committed tiles public/data/guide-boards/: schema, size,
// coverage by province, places that must lie where the arrow points. With the raw answers on disk, the bake is repeated.
// Run: node tests/guide-boards-bake.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildNetwork, routesTo } from '../scripts/lib/guide-boards/network.mjs';
import { approaches, clusters, sideOf, turn } from '../scripts/lib/guide-boards/junctions.mjs';
import { assignPlaces, choose, lies } from '../scripts/lib/guide-boards/choose.mjs';
import { osmIndex, routeOf, signedOn, signEnglish } from '../scripts/lib/guide-boards/osm.mjs';
import { readPlaces, shortName } from '../scripts/lib/guide-boards/places.mjs';
import { blocked } from '../scripts/lib/guide-boards/place.mjs';
import { isMajor } from '../scripts/lib/guide-boards/signs.mjs';
import { provinceOf } from '../scripts/lib/road-signs/report.mjs';
import { gameRoads } from '../scripts/lib/road-signs/game-roads.mjs';
import { snap } from '../scripts/lib/road-signs/match.mjs';
import { encodeGuides, decodeGuides, guideError } from '../public/props-ext/road-signs/guide-codec.js';
import { tileOf, TILE } from '../public/props-ext/road-signs/codec.js';

// 1. a cross of two national roads at the origin. x east, z south
const road = (c, w, ...pts) => [c, w, ...pts];
const cross = [road(1, 14, -9000, 0, 0, 0, 9000, 0), road(1, 14, 0, -9000, 0, 0, 0, 9000)];
const none = () => '';
// as in the packs, a road comes in pieces, which end every kilometre here
const pieces = Array.from({ length: 18 }, (_, i) => i * 1000 - 9000).flatMap(k => [road(1, 14, k, 0, k + 1000, 0), road(1, 14, 0, k, 0, k + 1000)]);
const net = buildNetwork({ ways: pieces, flags: pieces.map(() => 0) });
const [junction, ...more] = clusters(net);
assert.ok(junction && !more.length && Math.hypot(junction.x, junction.z) < 1, 'one junction');
const list = approaches(net, junction, none);
assert.equal(list.length, 4); assert.ok(isMajor(list, none));
const east = list.find(a => a.ux > .9), sides = Object.fromEntries([...east.exits.values()].map(q => [q.side, [Math.round(q.ux), Math.round(q.uz)]]));
assert.deepEqual(sides, { 0: [1, 0], [-1]: [0, -1], 1: [0, 1] }, 'driving east, north is to the left and south to the right');
assert.deepEqual([turn(1, 0, 0, 1), sideOf(90), sideOf(-90), sideOf(10), sideOf(170)], [90, 1, -1, 0, null]);
assert.ok(Math.abs(east.back(90)[0] + 90) < 1e-6 && east.back(90)[2] > .99, 'ninety metres before the junction');
{ // a bridge over the road is no junction
  const over = buildNetwork({ ways: cross.map(r => r.slice()), flags: [0, 1] });
  assert.equal(clusters(over).length, 0);
}
{ // a one-way road is driven one way only
  const one = buildNetwork({ ways: cross.map(r => r.slice()), flags: [2, 0] }), a = approaches(one, clusters(one)[0], none);
  assert.ok(a.some(q => q.ux > .9) && !a.some(q => q.ux < -.9));
}

// 2. names
const place = (ko, x, z, kind, pop = 0) => ({ ko, en: ko, x, z, kind, pop });
const N = place('북시', 0, -8000, 3, 1e5), S = place('남면', 0, 5000, 1), E = place('동시', 9000, 0, 3, 1e5), near = place('가읍', 4000, 0, 2);
assignPlaces(net, [N, S, E, near], list);
const names = a => { const c = choose(a.found); return [c.ahead.map(f => f.place.ko).join(), c.left?.place.ko || '', c.right?.place.ko || '']; };
assert.deepEqual(names(east), ['가읍,동시', '북시', '남면'], 'near before far, the left name lies left, the right name right');
assert.deepEqual(names(list.find(a => a.uz > .9)), ['남면', '가읍', ''], 'driving south, the east is to the left, and nothing is known to the west');
assert.ok(!lies(east, S, -1) && lies(east, S, 1) && !lies(east, place('here', 100, 0, 3), 0), 'not on the wrong side, not the place itself');
{
  const f = (ko, side, metres, kind, pop = 0) => ({ place: place(ko, 0, 0, kind, pop), side, metres, direct: true });
  assert.equal(choose([f('가', -1, 3000, 1), f('나', -1, 20000, 3, 5e5)]).left.place.ko, '가', 'a near place beats a city seven times as far');
  assert.equal(choose([f('나', -1, 20000, 3, 5e5), f('나', 0, 21000, 3, 5e5)]).left, null, 'one name stands once on a sign');
}
{ // the quickest way, not the shortest: 2 km at 45 km/h against 2.4 km at 65 km/h
  const n = buildNetwork({ ways: [road(2, 8, 0, 0, 2000, 0), road(1, 14, 0, 0, 100, 500, 1900, 500, 2000, 0)], flags: [0, 0] }), at = (x, z) => n.at.findIndex(p => p[0] === x && p[1] === z);
  let first;
  routesTo(n, at(2000, 0), 9e3, (v, m, e) => { if (v === at(0, 0)) first = e; });
  assert.equal(first.c, 1);
}
assert.deepEqual(['진주시', '금산면', '중구', '평거동', '문산읍'].map(shortName), ['진주', '금산', '중구', '평거동', '문산']);

// 3. OpenStreetMap
{
  const line = (o) => ({ route: '', dest: [], oneway: 0, xz: [[0, 0], [1000, 0]], ...o });
  const find = osmIndex([line({ route: 'n3' }), line({ route: 'e10', xz: [[0, 5], [1000, 5]] }), line({ dest: ['진주'], oneway: 1, xz: [[0, 9], [1000, 9]] })]);
  const e = { L: 1000, pts: [0, 2, 1000, 2] }, out = [[0, 2], [1000, 2]], home = [[1000, 2], [0, 2]];
  assert.equal(routeOf(find)(e), 'n3', 'the expressway beside it lends no number');
  assert.equal(routeOf(find)({ L: 1000, pts: [500, -500, 500, 500] }), '', 'nor does a road that crosses');
  assert.deepEqual([signedOn(find, out, 1000), signedOn(find, home, 1000)], [['진주'], []], 'a one-way road is signed in its own direction');
  const messy = osmIndex([line({ dest: ["시청'주성동", '서산IC'], oneway: 1 })]);
  assert.deepEqual(signedOn(messy, out, 1000), ['서산IC'], 'two names typed into one are left out');
  assert.deepEqual(['서산IC', '시청', '충남도청', '대전역', '영역', '진주', '종로'].map(signEnglish), ['Seosan IC', 'City Hall', 'Chungnam Provincial Office', 'Daejeon Sta.', 'Yeongyeok', 'Jinju', 'Jongno']);
}

// 4. room for the post
{
  const m = { x: 0, z: 0, ux: 1, uz: 0, hw: 5 }, own = [5, [-100, 0, 100, 0]], at = (r, b) => [{ r: [own, ...r], b }];
  assert.equal(blocked(m, at([], [])), null);
  assert.equal(blocked(m, at([[4, [-100, 10, 100, 10]]], [])), 'road');
  assert.equal(blocked(m, at([], [[-5, 7, 5, 7, 5, 20, -5, 20]])), 'building');
  assert.equal(blocked(m, at([], [[-5, -20, 5, -20, 5, -7, -5, -7]])), null, 'a house on the other side does not matter');
}
// 5. format
{
  const s = { x: -2.5, z: 16007.1, ux: 0, uz: 1, hw: 6.5, ahead: [['진주', 'Jinju']], left: null, right: ['사천', 'Sacheon'], routes: ['n3', '', 'p1005'], signed: 4 }, id = tileOf(s.x, s.z), t = encodeGuides(id, [s]), [r] = decodeGuides(id, t);
  assert.deepEqual([r.ahead, r.left, r.right, r.routes, r.signed, r.hw], [s.ahead, null, s.right, s.routes, 4, 6.5]);
  assert.ok(Math.hypot(r.x - s.x, r.z - s.z) < .1 && Math.abs(r.uz - 1) < 1e-9);
  for (const bad of [{}, { ...t, r: ['x1', 'n2'] }, { ...t, n: [['a<b', 'A']] }, { ...t, b: [t.b[0].with(6, 9)] }, { ...t, b: [t.b[0].with(6, 0).with(7, 0)] }, { ...t, b: [t.b[0].slice(1)] }]) assert.ok(guideError(bad), JSON.stringify(bad));
}
console.log('[PASS] guide boards: junctions, sides, choice of names, numbers, room for the post, format');

// 6. what is committed
const ROOT = fileURLToPath(new URL('../', import.meta.url)), DIR = ROOT + 'public/data/guide-boards/', index = JSON.parse(fs.readFileSync(DIR + 'index.json'));
const { origin: O, chunks } = JSON.parse(fs.readFileSync(ROOT + 'public/chunks/manifest.json')), signs = [];
assert.equal(index.size, TILE); assert.equal(index.license, 'ODbL-1.0'); assert.ok(index.estimated);
assert.deepEqual(fs.readdirSync(DIR).sort(), [...index.tiles.map(id => id + '.json'), 'index.json'].sort());
let bytes = 0, largest = 0;
for (const id of index.tiles) { const text = fs.readFileSync(DIR + id + '.json'); bytes += text.length; largest = Math.max(largest, text.length); signs.push(...decodeGuides(id, JSON.parse(text))); }
assert.ok(largest < 32e3 && bytes < 1e6, `${bytes} bytes, largest tile ${largest}`);

const roadsNear = gameRoads(ROOT).near;
let checked = 0;
for (const [i, s] of signs.entries()) {
  assert.ok(!chunks[Math.floor(s.x / 500) + ',' + Math.floor(s.z / 500)], 'Seoul keeps its own signs');
  const all = [...s.ahead, s.left, s.right].filter(Boolean).map(n => n[0]);
  if (!s.signed) assert.equal(new Set(all).size, all.length, all.join());
  if (i % 23) continue;
  checked++;
  assert.ok(snap(roadsNear, s.x, s.z, s.ux, s.uz, 2)?.d < .5, 'on a main road ' + JSON.stringify(s));
  assert.equal(blocked(s), null, JSON.stringify(s));
}

// the sign to the left names something that lies left: against the points of the places, cities of one name only
// (Gwangyang is a city and a town in it)
const places = readPlaces(ROOT, O), only = new Map(places.filter(p => p.kind > 2 && places.filter(q => q.ko === p.ko).length === 1).map(p => [p.ko, p]));
let left = 0;
for (const s of signs) for (const [name, side, bit] of [[s.left, -1, 2], [s.right, 1, 4], ...s.ahead.map(n => [n, 0, 1])]) {
  const p = name && !(s.signed & bit) && only.get(name[0]);
  if (!p) continue;
  const d = Math.hypot(p.x - s.x, p.z - s.z), t = turn(s.ux, s.uz, p.x - s.x, p.z - s.z);
  if (d < 3000 || d > 9e4) continue; // near the junction the angle from the post differs, far off it is a town that shares the name
  left++;
  assert.ok(side ? t * side > -2 : Math.abs(t) < 92, `${name[0]} at ${Math.round(t)} degrees, arrow ${side}: ` + JSON.stringify(s));
}
assert.ok(left > 2000, left + ' names checked against the map');

const of = provinceOf(ROOT, O), rows = {};
for (const s of signs) { const r = rows[of(s.x, s.z)] ||= { signs: 0, numbered: 0 }; r.signs++; if (s.routes.some(Boolean)) r.numbered++; }
for (const p of ['부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']) assert.ok(rows[p]?.signs >= 40, p + ' ' + JSON.stringify(rows[p]));
{ // the renderer draws at most GUIDE_CAP signs: how many stand within its reach at worst
  const { GUIDE_REACH, GUIDE_CAP } = await import('../public/props-ext/road-signs/guide-boards.js'), grid = new Map(), cell = v => Math.floor(v / GUIDE_REACH);
  for (const s of signs) { const k = cell(s.x) + ',' + cell(s.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  let over = 0;
  for (const s of signs) { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get((cell(s.x) + i) + ',' + (cell(s.z) + j)) || []) if (Math.hypot(q.x - s.x, q.z - s.z) < GUIDE_REACH) n++; if (n > GUIDE_CAP) over++; }
  assert.ok(over < signs.length * .02, over + ' places with more signs than are drawn');
}
console.table(rows);
console.log(`[PASS] guide boards: ${signs.length} signs in ${index.tiles.length} tiles, ${bytes} bytes, ${left} names on the right side, ${checked} posts clear`);

if (fs.existsSync(ROOT + 'raw/osm/road-signs')) { execFileSync('node', [ROOT + 'scripts/bake-guide-boards.mjs', '--check'], { cwd: ROOT }); console.log('[PASS] guide boards: the bake gives the committed tiles'); }
else console.log('[SKIP] no raw/osm/road-signs: bake --check not run');
