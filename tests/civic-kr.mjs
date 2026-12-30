// Public service points outside Seoul: public/data/civic-kr (scripts/bake-civic-kr.mjs), public/lib/civic-kr-core.js, public/lib/civic-kr.js
//  1. the committed tiles are what the bake writes from data/gov/overture-korea-services.json (--check), and every file has the declared shape
//  2. payload: each tile and the index stay small, and the whole set stays under the budget
//  3. coverage: all 16 provinces outside Seoul have schools, community centres and hospitals; no point lies in a Seoul chunk
//  4. core: tile keys, tiles around a circle, decoding, nearest point, forecourt rows of a chunk
//  5. loader: fetches the index once and only the tiles asked for, keeps at most 9, survives a missing file
//  6. real places: a school and a community centre exist near the centres of provincial towns
// Run: node tests/civic-kr.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { KINDS, TILE, tileKey, tilesAround, decodeTile, nearest, siteRows, SITE_WORD } from '../public/lib/civic-kr-core.js';
import * as civic from '../public/lib/civic-kr.js';
import { points, tiles, project, DEDUP_M } from '../scripts/lib/civic-kr-tiles.mjs';
import { tileProblems, indexProblems, tileCount } from '../scripts/lib/civic-kr-schema.mjs';
import { WORDS } from '../public/props/civic-sites.js';

const DIR = 'public/data/civic-kr/', read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const manifest = read('public/chunks/manifest.json'), O = manifest.origin, src = read('data/gov/overture-korea-services.json');

// 1. bake and shape
execFileSync(process.execPath, ['scripts/bake-civic-kr.mjs', '--check'], { stdio: 'pipe' });
const index = read(DIR + 'index.json'), files = fs.readdirSync(DIR).filter(f => f.startsWith('t_'));
assert.deepEqual(indexProblems(index), []);
assert.equal(index.release, src.release); assert.equal(index.fetched, src.fetched);
assert.deepEqual(files.map(f => f.slice(2, -5)).sort(), Object.keys(index.tiles).sort(), 'index lists exactly the tile files');
const all = new Map(files.map(f => [f.slice(2, -5), read(DIR + f)]));
let total = 0;
for (const [k, t] of all) { assert.deepEqual(tileProblems(k, t), []); assert.equal(tileCount(t), index.tiles[k], k); total += tileCount(t); }
assert.ok(tileProblems('1_2', { school: [1, 2, 3] }).length && tileProblems('1_2', { school: [0, TILE] }).length && tileProblems('1_2', { cafe: [1, 2] }).length && tileProblems('1_2', { hospital: [1, 2], school: [1, 2] }).length);
assert.ok(indexProblems({ ...index, license: 'unknown' }).length && indexProblems({ ...index, estimated: [] }).length);
console.log(`[PASS] bake --check, ${files.length} tiles and the index have the declared shape (${total} points)`);

// 2. payload
const size = f => fs.statSync(DIR + f).size, sizes = files.map(size), sum = sizes.reduce((a, b) => a + b, 0) + size('index.json');
assert.ok(Math.max(...sizes) < 12e3, `largest tile ${Math.max(...sizes)} B`);
assert.ok(size('index.json') < 12e3 && sum < 250e3, `total ${sum} B`);
console.log(`[PASS] payload: largest tile ${Math.max(...sizes)} B, index ${size('index.json')} B, all ${sum} B`);

// 3. coverage outside Seoul
const SIDO = ['부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
assert.deepEqual(Object.keys(index.sido).sort(), [...SIDO].sort());
const col = k => KINDS.indexOf(k);
for (const s of SIDO) {
  const r = index.sido[s];
  assert.ok(r[col('school')] >= 50, `${s} schools ${r[col('school')]}`);
  assert.ok(r[col('dong_office')] >= 5 && r[col('hospital')] >= 2, s);
}
assert.equal(Object.values(index.sido).flat().reduce((a, b) => a + b, 0), total);
const dec = new Map([...all].map(([k, t]) => [k, decodeTile(k, t)]));
for (const t of dec.values()) for (const k of KINDS) for (let i = 0; i < (t[k]?.length || 0); i += 2) assert.ok(!manifest.chunks[Math.floor(t[k][i] / 500) + ',' + Math.floor(t[k][i + 1] / 500)], 'no point in a Seoul chunk');
// Check Overture separately now that the two KOIES passes together can
// take the combined total above the original Overture school row count.
const srcN = k => src.rows.filter(r => r[0] === k).length, outN = k => Object.values(index.sido).reduce((a, r) => a + r[col(k)], 0);
const { added, infill } = index.schoolSupplement;
const koies = added + infill.added;
assert.ok(koies > 0 && koies <= read('data/places/koies-schools.json').rows.length);
for (const k of KINDS) {
  const count = outN(k) - (k === 'school' ? koies : k === 'library' ? index.librarySupplement.added : 0);
  assert.ok(count > 0 && count <= srcN(k), k);
}
assert.ok(outN('school') - koies > 7000 && outN('school') - koies < srcN('school'));
console.log(`[PASS] 16 provinces outside Seoul covered: ${outN('school')} schools, ${outN('dong_office')} community centres, ${outN('hospital')} hospitals`);

// 4. core
assert.equal(tileKey(0, 0), '0_0'); assert.equal(tileKey(-1, 15999), '-1_0'); assert.equal(tileKey(16000, -16000), '1_-1');
assert.deepEqual(tilesAround(100, 100, 50), ['0_0']);
assert.deepEqual(tilesAround(100, 100, 200).sort(), ['-1_-1', '-1_0', '0_-1', '0_0']);
const damaged = decodeTile('-1_0', {
  school: [null, 20, 200, 300, 4, '2', -1, 5, 4, TILE, 7.5, 3, 0, TILE - 1],
  hospital: [TILE, 10, 30, null]
});
assert.deepEqual([...damaged.school], [-15800, 300, -16000, 15999]);
assert.equal(nearest([damaged], 'school', -16000, 20, 100), null);
assert.equal(damaged.hospital, undefined);
const d = decodeTile('-2_3', { school: [0, 0, 15999, 15999], hospital: [10, 20], bogus: [1, 2], library: [1] });
assert.deepEqual([...d.school], [-32000, 48000, -16001, 63999]); assert.deepEqual(Object.keys(d), ['school', 'hospital']);
assert.equal(nearest([d], 'school', -32010, 48000).d, 10);
assert.equal(nearest([d], 'school', -32010, 48000, 5), null);
assert.equal(nearest([d, null], 'library', 0, 0), null);
assert.deepEqual(nearest([d, decodeTile('-2_3', { school: [5, 0] })], 'school', -31996, 48000), { x: -31995, z: 48000, d: 1 });
const rows = siteRows(decodeTile('0_0', { school: [10, 10], hospital: [20, 30, 600, 30], dong_office: [499, 499], gu_office: [5, 5], health_center: [6, 6] }), 0, 0);
assert.deepEqual(rows, [[499, 499, 1, 7], [20, 30, 0, 11]]);
assert.equal(WORDS[SITE_WORD.dong_office[1]], '행정복지센터'); assert.equal(WORDS[SITE_WORD.hospital[1]], '병원');
// bake helpers: projection, dedup within 30 m of the same kind only, tile split with local coordinates
assert.deepEqual(project(O, O.lat, O.lon), [0, 0]);
const P = points([['school', O.lat, O.lon], ['school', O.lat + 10 / O.kz, O.lon], ['hospital', O.lat, O.lon], ['cafe', O.lat, O.lon], ['school', O.lat - 100 / O.kz, O.lon - 100 / O.kx]], O);
assert.equal(DEDUP_M, 30); assert.deepEqual(P.map(p => [p.kind, p.x, p.z]), [['school', -100, 100], ['school', 0, -10], ['hospital', 0, 0]]);
assert.deepEqual([...tiles(P)], [['-1_0', { school: [15900, 100] }], ['0_-1', { school: [0, 15990] }], ['0_0', { hospital: [0, 0] }]]);
console.log('[PASS] core: keys, circles, decoding, nearest, forecourt rows, projection, dedup');

// 5. loader
const asked = [];
civic.setSource(async f => { asked.push(f); if (!fs.existsSync(DIR + f)) throw Error('404'); return read(DIR + f); });
const xz = (lat, lon) => project(O, lat, lon), [bx, bz] = xz(35.1796, 129.0756); // Busan city hall area
const near = await civic.around(bx, bz, 1500);
assert.ok(near.length >= 1 && near.length <= 4);
assert.ok(asked.filter(f => f === 'index.json').length === 1 && asked.length === near.length + 1, 'index once, then only the tiles touched');
await civic.around(bx, bz, 1500); assert.equal(asked.length, near.length + 1, 'held tiles are not fetched again');
assert.deepEqual(await civic.around(-150000, 400000, 100), [], 'open sea: no tile, no request'); assert.equal(asked.length, near.length + 1);
for (const k of Object.keys(index.tiles).slice(0, 14)) { const [gx, gz] = k.split('_').map(Number); await civic.around(gx * TILE + 8000, gz * TILE + 8000, 10); }
assert.ok(civic.held().length <= 9, 'old tiles are released');
civic.setSource(async () => { throw Error('offline'); });
assert.deepEqual(await civic.around(bx, bz, 1500), []); assert.equal(await civic.nearestOf('school', bx, bz, 1500), null);
console.log('[PASS] loader: index once, tiles on demand, at most 9 held, offline gives nothing');

// 6. real places (town centres from public/data/korea-atlas.json region centres)
civic.setSource(async f => read(DIR + f));
const atlas = read('public/data/korea-atlas.json').regions, centre = (sido, gu) => { const r = atlas.find(a => a[0] === sido && a[1] === gu); assert.ok(r, sido + ' ' + gu); return xz(r[2], r[3]); };
for (const [sido, gu] of [['경남', '진주시'], ['전남', '순천시'], ['강원', '강릉시'], ['경북', '안동시'], ['제주', '서귀포시 시내'], ['충북', '충주시']]) {
  const [x, z] = centre(sido, gu), s = await civic.nearestOf('school', x, z, 3000), o = await civic.nearestOf('dong_office', x, z, 5000);
  assert.ok(s && o, `${sido} ${gu}: school ${s?.d}, community centre ${o?.d}`);
  const t = Math.floor(s.x / 500), u = Math.floor(s.z / 500);
  assert.ok(!manifest.chunks[t + ',' + u]);
}
const [jx, jz] = centre('경남', '진주시'), js = await civic.nearestOf('school', jx, jz, 3000);
const chunkRows = await civic.sitesOfChunk(...(o => [Math.floor(o.x / 500), Math.floor(o.z / 500)])(await civic.nearestOf('dong_office', jx, jz, 5000)));
assert.ok(chunkRows.some(r => r[2] === 1 && r[3] === SITE_WORD.dong_office[1]));
console.log(`[PASS] provincial towns: nearest school to the centre of Jinju is ${Math.round(js.d)} m away; six towns have a school within 3 km and a community centre within 5 km`);
