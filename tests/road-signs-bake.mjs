// Road signs outside Seoul, from OpenStreetMap elements to tiles: names and numbers (scripts/lib/road-signs/osm-parse.mjs), the rule
// that moves a sign onto a game road (match.mjs), boards before a junction (boards.mjs), then the committed tiles
// (public/data/road-signs/): schema, size, coverage by province, known interchanges. With the raw answers on disk, the bake is repeated.
// Run: node tests/road-signs-bake.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseOsm, destinations, junctionName } from '../scripts/lib/road-signs/osm-parse.mjs';
import { snap, placeShields, SPACE } from '../scripts/lib/road-signs/match.mjs';
import { placeBoards, walkBack, BACK, ADVANCE } from '../scripts/lib/road-signs/boards.mjs';
import { gameRoads } from '../scripts/lib/road-signs/game-roads.mjs';
import { provinceReport } from '../scripts/lib/road-signs/report.mjs';
import { encodeTile, decodeTile, tileError, tileOf, TILE } from '../public/props-ext/road-signs/codec.js';

// 1. tags
assert.deepEqual(destinations('진주;사천 ;Jinju;진주;창원(동)'), ['진주', '사천', '창원']);
assert.deepEqual(destinations('쌍용;현대자동차;기아차'), ['쌍용'], 'a place name stays, a maker of cars does not');
assert.deepEqual([junctionName('진성 나들목'), junctionName('사천 IC'), junctionName('진주분기점'), junctionName('Jinju')], ['진성IC', '사천IC', '진주JC', '']);
const way = (id, highway, geometry, tags = {}) => ({ type: 'way', id, tags: { highway, ...tags }, geometry: geometry.map(([lon, lat]) => ({ lon, lat })) });
const line = [[128, 35], [128.01, 35]];
{
  const els = [
    way(1, 'motorway', line, { ref: '10' }), way(2, 'trunk', line, { ref: '2;3' }), way(3, 'primary', line, { ref: '60' }), way(4, 'secondary', line, { ref: '1005' }), way(5, 'trunk', line, { ref: '3', oneway: '-1' }),
    { type: 'relation', id: 9, tags: { network: 'KR:national', ref: '3' }, members: [{ type: 'way', ref: 2 }, { type: 'way', ref: 5 }] },
    { type: 'relation', id: 8, tags: { network: 'KR:27:Dalseong', ref: '7' }, members: [{ type: 'way', ref: 3 }] },
    { type: 'node', id: 7, lon: 128, lat: 35, tags: { name: '진주 IC', ref: '23' } }, { type: 'node', id: 6, lon: 128, lat: 35, tags: { ref: '23' } },
  ];
  const { junctions, roads } = parseOsm([{ elements: els }, { elements: els.slice(0, 2) }]);
  assert.deepEqual(roads.map(r => r.route), ['e10', 'n3', '', 'p1005', 'n3'], 'two digits without a route relation may be national or provincial: no sign');
  assert.deepEqual(roads.map(r => r.oneway), [1, 0, 0, 0, 1]);
  assert.equal(roads[4].pts[0][0], 128.01, 'a line drawn against the traffic is turned round');
  assert.deepEqual(junctions.map(j => [j.name, j.ref]), [['진주IC', '23']], 'a junction without a name carries no board');
}

// 2. onto the game road. Segment: [ax, az, bx, bz, half width, class, flags]
const world = segs => () => segs;
{
  const oneway = [0, 0, 100, 0, 5, 0, 2], back = [100, -12, 0, -12, 5, 0, 2], lane = [0, 3, 100, 3, 3, 4, 0], cross = [50, -50, 50, 50, 5, 0, 0];
  const near = world([oneway, back, lane, cross]);
  const a = snap(near, 40, 4, 1, 0, 2), b = snap(near, 40, 2, -1, 0, 2);
  assert.ok(a.x === 40 && a.z === 0 && a.ux === 1 && a.hw === 5, 'not the lane nearby, not the crossing road');
  assert.ok(b.z === -12 && b.ux === -1, 'the carriageway of that direction');
  assert.equal(snap(near, 40, 15.5, 1, 0, 2), null, 'more than 15 m away');
  assert.equal(snap(world([[0, 0, 100, 0, 12, 0, 0]]), 40, 21, 1, 0, 2)?.z, 0, 'a wide road reaches half its width and 10 m');
  assert.equal(snap(near, 40, 4, Math.SQRT1_2, Math.SQRT1_2, 2), null, 'at 45 degrees');
}
{
  const road = { route: 'n3', oneway: 0, xz: [[0, 0], [5000, 0]] }, near = world([[0, 0, 5000, 0, 4, 1, 0]]);
  const all = placeShields([road, { ...road }], near, () => true), east = all.filter(s => s.ux > 0).map(s => s.x);
  assert.equal(all.length, east.length * 2, 'both directions');
  assert.equal(east.length, 3); assert.ok(east.every((x, i) => !i || x - east[i - 1] >= SPACE), 'one number every 2 km, also where two ways overlap');
  assert.ok(placeShields([road], near, x => x > 3000).every(s => s.x > 3000), 'nothing on the Seoul map');
}

// 3. boards: a motorway in three pieces, the ramp leaves at x = 3000
{
  const piece = (a, b, more) => ({ kind: 'motorway', link: false, route: 'e10', oneway: 1, dest: [], xz: [[a, 0], [b, 0]], keys: [a + '', b + ''], ...more });
  const roads = [piece(0, 1500), piece(1500, 3000), piece(3000, 5000), piece(3000, 3100, { link: true, route: '', dest: ['진주', '사천'], xz: [[3000, 0], [3100, 30]], keys: ['3000', 'r'] })];
  const main = [0, 0, 5000, 0, 6, 0, 2], junctions = [{ key: '3000', name: '진주IC', ref: '23' }];
  const at = placeBoards({ junctions, roads }, world([main]), () => true).map(b => [b.x, b.km, b.name, b.ref, b.dest]);
  assert.deepEqual(at, [[3000 - BACK, 0, '진주IC', '23', '진주;사천'], [3000 - ADVANCE, 1, '진주IC', '23', '진주;사천']]);
  const lay = [2930, 10, 2950, 10, 3, 3, 0], [first] = placeBoards({ junctions, roads }, world([main, lay]), () => true);
  assert.equal(first.x, 2925, 'moved back until it does not stand on the other road');
  assert.deepEqual(placeBoards({ junctions: [], roads }, world([main]), () => true).map(b => [b.name, b.dest]), [['', '진주;사천']], 'a signed ramp without a junction name: destinations only');
  const ends = new Map([['1500', [[roads[0], 1], [roads[1], 0]]]]);
  assert.equal(walkBack(ends, roads[1], 1, 1, 9000), null, 'the road ends first');
}

// 4. tiles
{
  const s = { x: -1.5, z: 16003.2, ux: 0, uz: -1, hw: 4.25, id: 'n3' }, id = tileOf(s.x, s.z), t = encodeTile(id, [s], []), [r] = decodeTile(id, t).shields;
  assert.equal(id, '-1_1'); assert.equal(tileError(t), null);
  assert.ok(Math.abs(r[0] - s.x) < .06 && Math.abs(r[1] - s.z) < .06 && Math.abs(r[3] + 1) < 1e-9 && r[5] === 'n3');
  for (const bad of [{}, { s: [[0, 0, 360, 40, 'n3']], b: [] }, { s: [[0, 0, 0, 40, 'x3']], b: [] }, { s: [], b: [[0, 0, 0, 40, '', '', '', 0]] }, { s: [], b: [[0, 0, 0, 40, '진주IC', '23', '', 2]] }]) assert.ok(tileError(bad));
}
console.log('[PASS] road signs: tags, matching rule, boards, tile format');

// 5. what is committed
const ROOT = fileURLToPath(new URL('../', import.meta.url)), DIR = ROOT + 'public/data/road-signs/', index = JSON.parse(fs.readFileSync(DIR + 'index.json'));
const { origin, chunks } = JSON.parse(fs.readFileSync(ROOT + 'public/chunks/manifest.json'));
assert.equal(index.size, TILE); assert.equal(index.license, 'ODbL-1.0');
assert.deepEqual(fs.readdirSync(DIR).sort(), [...index.tiles.map(id => id + '.json'), 'index.json'].sort(), 'the index lists every tile');
const shields = [], boards = [], near = gameRoads(ROOT).near;
let total = 0;
for (const id of index.tiles) {
  const text = fs.readFileSync(DIR + id + '.json');
  total += text.length;
  assert.ok(text.length < 24e3, id + ' is ' + text.length + ' bytes');
  const t = decodeTile(id, JSON.parse(text));
  shields.push(...t.shields.map(([x, z, ux, uz, hw, id]) => ({ x, z, ux, uz, hw, id }))); boards.push(...t.boards);
}
assert.ok(total < 1.5e6, total + ' bytes in all');
for (const r of [...shields, ...boards]) assert.ok(!chunks[Math.floor(r.x / 500) + ',' + Math.floor(r.z / 500)], 'on the Seoul map, which has its own signs');
for (let i = 0; i < shields.length; i += 97) { const r = shields[i]; assert.ok(snap(near, r.x, r.z, r.ux, r.uz, 3)?.d < .5, 'on a game road ' + JSON.stringify(r)); }

{ // signs within 1 km, the reach of road-signs/index.js
  const grid = new Map(), all = [...shields, ...boards], cell = v => Math.floor(v / 1000);
  for (const r of all) { const k = cell(r.x) + ',' + cell(r.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(r); }
  const most = Math.max(...all.map(r => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get((cell(r.x) + i) + ',' + (cell(r.z) + j)) || []) if (Math.hypot(q.x - r.x, q.z - r.z) < 1000) n++; return n; }));
  assert.ok(most <= 60, most + ' signs around one place, more than the game draws');
}

const rows = provinceReport(ROOT, origin, shields, boards);
for (const [name, r] of Object.entries(rows)) {
  if (name === '서울') continue;
  assert.ok(r.national + r.provincial + r.expressway >= 20, name + ' route signs ' + JSON.stringify(r));
  if (name !== '제주') assert.ok(r.expressway >= 5 && r.exitBoards >= 5, name + ' expressway ' + JSON.stringify(r));
}
assert.equal(rows['제주'].expressway, 0, 'Jeju has no expressway');
// known places: name, exit number, lat, lon
const xz = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
for (const [name, ref, lat, lon] of [['사천IC', '21', 35.1146, 128.0871], ['진주IC', '23', 35.158, 128.1131], ['문산IC', '24', 35.1714, 128.1568]]) {
  const [x, z] = xz(lat, lon);
  assert.ok(boards.some(b => b.name === name && b.ref === ref && !b.km && Math.hypot(b.x - x, b.z - z) < 200), name + ' of the Namhae expressway');
}
assert.ok(shields.some(s => s.id === 'e10' && Math.hypot(s.x - xz(35.17, 128.15)[0], s.z - xz(35.17, 128.15)[1]) < 3000), 'expressway 10 at Jinju');
console.table(rows);
console.log(`[PASS] road signs: ${shields.length} route signs and ${boards.length} boards in ${index.tiles.length} tiles, ${total} bytes`);

if (fs.existsSync(ROOT + 'raw/osm/road-signs')) { execFileSync('node', [ROOT + 'scripts/bake-road-signs.mjs', '--check'], { cwd: ROOT }); console.log('[PASS] road signs: the bake gives the committed tiles'); }
else console.log('[SKIP] no raw/osm/road-signs: bake --check not run');
