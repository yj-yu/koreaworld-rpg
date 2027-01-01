// Apartment block numbers and tower names outside Seoul (public/data/building-names/): the files, what counts as a number or a name, which
// building it goes to, and every baked row against the building tiles of the game.
// Run: node tests/building-names-bake.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TILE, cellOf, decodeCell, encodeTiles, tileOf } from '../public/props-ext/building-names/codec.js';
import { blockNumber, regionalTowerName, towerName } from '../scripts/lib/building-names/rules.mjs';
import { anchor, matchNumbers, matchTowers } from '../scripts/lib/building-names/match.mjs';
import { regionalBlocks } from '../scripts/lib/building-names/blocks.mjs';
import { MIN_H, endWalls, needWidth } from '../src/apt-end-walls.js';
import { pip, toXZ } from '../scripts/patch-korea-buildings-overture.mjs';

const root = new URL('../', import.meta.url), read = p => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const DIR = 'public/data/building-names/', index = read(DIR + 'index.json'), towers = read(DIR + 'towers.json');

// what a name says
const num = (name, cls = 'apartments') => blockNumber({ name, cls });
assert.deepEqual(['101동', '한빛마을 1203동', '쌍용아파트7동', '304', '5313'].map(n => num(n)), [101, 1203, 7, 304, 5313]);
assert.deepEqual(['가동', 'A동', '17', '0101', '14-1동', '효자5동 주민센터', '10105동'].map(n => num(n)), [0, 0, 0, 0, 0, 0, 0]);
assert.deepEqual([num('101동', null), num('101', null), num('효자5동', null), num('3동', 'industrial'), num('2동', 'school')], [101, 0, 0, 0, 0]);
const tower = (name, cls = 'commercial') => regionalTowerName({ name, cls });
assert.deepEqual([tower('센텀T타워'), tower('해운대 까르띠움'), tower("코포모 타워'")], ['센텀T타워', '해운대 까르띠움', '코포모 타워']);
for (const n of ['101', '103동', '대동 피렌체아파트', '본관', '기숙사 신관', 'ap', '메르세데스 벤츠', '르노삼성자동차', '정부인천지방합동청사별관건물동']) assert.equal(tower(n), null, n);
assert.equal(tower('센텀T타워', 'apartments'), null);
const seoul = read('public/data/tower-names.json').filter(r => /[가-힣]/.test(r[7]));
assert.ok(seoul.filter(r => towerName({ name: r[7], cls: null }) === r[7]).length > seoul.length * .98, 'the shared rule still keeps the names of the Seoul list');

// which building it goes to
const slab = (x, z, w, d, h, more) => ({ pts: [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2], h, tx: 0, tz: 0, ...more });
const world = (blds, signs = []) => ({ at: (x, z) => blds.filter(b => pip(x, z, b.pts)), chunk: () => ({ blds, signs }) });
{
  const a = slab(100, 100, 60, 14, 45), b = slab(100, 150, 60, 14, 45), low = slab(300, 100, 60, 14, 9), thin = slab(400, 100, 30, 5, 45), roof = slab(300, 300, 40, 40, 6), top = slab(300, 300, 20, 14, 40);
  const { rows, tally } = matchNumbers([
    { x: 90, z: 101, num: 101 }, { x: 95, z: 101, num: 101 },    // the same block mapped twice
    { x: 90, z: 150, num: 102 }, { x: 110, z: 150, num: 103 },   // two numbers in one outline: neither is sure
    { x: 100, z: 125, num: 104 },                                // between two blocks: no guess
    { x: 300, z: 100, num: 105 }, { x: 400, z: 100, num: 106 }, { x: 300, z: 300, num: 107 },
  ], world([a, b, low, thin, roof, top]));
  assert.deepEqual(rows.map(r => [r.num, r.x, r.z]), [[101, 90, 101], [107, 300, 300]]);
  assert.deepEqual(tally, { miss: 1, low: 1, overlap: 0, clash: 2, again: 1, wall: 1, ok: 2 });
  assert.equal(matchNumbers([{ x: 100, z: 100, num: 1 }], world([a, { ...a }])).tally.overlap, 1);
  assert.deepEqual(anchor(a.pts, 129.7, 106.8), [100, 100], 'a point that rounds out of the outline moves to its middle');
}
{
  const t = slab(0, 0, 20, 50, 80), at = { x: 0, z: 0, name: '센텀T타워' };
  const [cx, cz, ux, uz, a, b, h, name] = matchTowers([at, at], world([t])).rows[0].row;
  assert.deepEqual([cx, cz, a, b, h, name, Math.abs(ux) < .001, Math.abs(uz)], [0, 0, 25, 10, 80, '센텀T타워', true, 1], 'long axis first');
  assert.equal(matchTowers([at], world([t], [{ x: 1, z: 1, name: '센텀호텔' }])).tally.sign, 1, 'a rooftop shop sign is there already');
  assert.equal(matchTowers([at], world([{ ...t, h: 30 }])).tally.low, 1);
}

// end walls: both ends of a slab, none on a wall that is too narrow or slanted
{
  const s = endWalls(slab(0, 0, 60, 14, 45).pts, 8);
  assert.deepEqual(s.map(w => [w.x, w.z, w.nx, Math.abs(w.nz), w.l]), [[30, 0, 1, 0, 14], [-30, 0, -1, 0, 14]]);
  const back = slab(0, 0, 60, 14, 45).pts, turned = []; for (let i = back.length - 2; i >= 0; i -= 2) turned.push(back[i], back[i + 1]);
  assert.deepEqual(endWalls(turned, 8).map(w => [w.x, w.nx]), [[30, 1], [-30, -1]], 'either winding faces out');
  assert.equal(endWalls(slab(0, 0, 60, 7, 45).pts, 8).length, 0);
  assert.equal(endWalls([-30, -7, 23, -7, 37, 7, -30, 7], 8).length, 1, 'the slanted end stays blank');
}

// files
assert.equal(index.license, 'ODbL-1.0'); assert.equal(index.size, TILE); assert.match(index.release, /^\d{4}-\d\d-\d\d\.\d$/);
assert.deepEqual(Object.keys(index.sources), ['OpenStreetMap']);
assert.deepEqual(fs.readdirSync(new URL(DIR, root)).sort(), ['index.json', 'towers.json', ...index.tiles.map(t => `t_${t}.json`)].sort());
const size = f => fs.statSync(new URL(DIR + f, root)).size, all = index.tiles.map(t => size(`t_${t}.json`));
assert.ok(Math.max(...all) < 90e3 && size('towers.json') < 45e3 && size('index.json') < 6e3, 'one tile under 90 KB, the tower list under 45 KB');
assert.ok(all.reduce((a, b) => a + b, 0) < 1.2e6);

// every row stands in one building of the game, outside Seoul, on a block that can carry it
const { chunks } = read('public/chunks/manifest.json'), blocks = regionalBlocks(new URL('public/korea/', root), chunks), rows = [];
let lost = 0;
for (const id of index.tiles) {
  const t = read(DIR + `t_${id}.json`), [gx, gz] = id.split('_').map(Number);
  for (const c of Object.keys(t).map(Number)) {
    assert.ok(Number.isInteger(c) && c >= 0 && c < 1024 && t[c].length && t[c].length % 3 === 0 && t[c].every(Number.isInteger), `${id} ${c}`);
    const tx = gx * 32 + c % 32, tz = gz * 32 + (c >> 5);
    assert.ok(tileOf(tx, tz) === id && cellOf(tx, tz) === c && !chunks[tx + ',' + tz], `${id} ${c} is a chunk outside Seoul`);
    for (const [x, z, n] of decodeCell(t, tx, tz)) {
      const own = blocks.chunk(tx, tz).blds.filter(b => b.h >= MIN_H && pip(x, z, b.pts));
      assert.ok(n > 0 && n < 1e4, `${n} at ${x}, ${z}`);
      if (own.length !== 1 || !endWalls(own[0].pts, needWidth(String(n).length, own[0].h)).length) lost++;
      rows.push({ tx, tz, x, z, num: n });
    }
  }
}
// building tiles are edited by hand now and then. The game leaves such a block blank, and the list is due for a new bake past 1 percent
assert.ok(lost < rows.length * .01, `${lost} rows lost their building: run scripts/bake-regional-names.mjs`);
assert.equal(rows.length, index.numbers.ok);
for (const [id, t] of encodeTiles(rows.reverse())) assert.equal(JSON.stringify(t) + '\n', fs.readFileSync(new URL(DIR + `t_${id}.json`, root), 'utf8'), 'the order of the input does not matter');
assert.equal(towers.length, index.towers.ok);
for (const [cx, cz, ux, uz, a, b, h, name] of towers) assert.ok(!chunks[Math.floor(cx / 500) + ',' + Math.floor(cz / 500)] && Math.abs(Math.hypot(ux, uz) - 1) < .002 && a >= b && b >= 5 && h >= 40 && regionalTowerName({ name, cls: null }) === name, name);

// coverage: 16 provinces, at least 80 percent of the mapped numbers on a building in each
assert.equal(Object.keys(index.sido).length, 16);
for (const [s, { mapped, numbers }] of Object.entries(index.sido)) assert.ok(numbers >= 100 && numbers / mapped > .8, `${s} ${numbers} of ${mapped}`);
for (const [k, n] of Object.entries({ numbers: rows.length, towers: towers.length })) assert.equal(Object.values(index.sido).reduce((s, r) => s + r[k], 0), n);

// real estates, by the numbers their residents use
const near = (lat, lon, r) => { const [x, z] = toXZ(lat, lon); return rows.filter(p => Math.hypot(p.x - x, p.z - z) < r).map(p => p.num); };
for (const [place, lat, lon] of [['Dunsan, Daejeon', 36.352, 127.39], ['Jwa-dong, Busan', 35.169, 129.175], ['Sangnam, Changwon', 35.222, 128.69], ['Bunpyeong, Cheongju', 36.612, 127.483]]) {
  const n = near(lat, lon, 1200);
  assert.ok(n.length >= 20 && n.filter(v => v > 100).length > n.length * .7, `${place}: ${n.length}`);
}
const check = execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-regional-names.mjs', root)), '--check'], { encoding: 'utf8' });
assert.match(check, /same|skipped/);
console.log(`[PASS] building-names-bake: ${rows.length} block numbers of ${index.numbers.mapped} mapped, ${towers.length} tower names, ${index.tiles.length} tiles, bake ${/same/.test(check) ? 'same' : 'not repeated (no raw file)'}`);
