// Real parking lots outside Seoul (public/data/parking-std, scripts/bake-parking-standard.mjs, 전국주차장정보표준데이터, KOGL Type 1):
// tile format, totals against data/parking-standard/meta.json, size budget, a few rows against the pinned upstream, stalls clear of buildings, roads and
// Seoul, the tile list, and the bake reproducing the committed tiles when the raw download is present.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { parkedTilesIndex } from '../scripts/lib/parked-tiles.mjs';
import { TILE, Q, tileErrors, decodeLots, encodeTile, flagsOf } from '../public/traffic-ext/parking-lots-tile.js';
import { SHA, LICENSE, RAW, META } from '../scripts/parking-standard/upstream.mjs';
import { CAP } from '../scripts/parking-standard/layout.mjs';

const D = 'public/data/parking-std', meta = JSON.parse(fs.readFileSync(META, 'utf8')); // data/parking-standard/meta.json
assert.equal(meta.license, '공공누리 제1유형 (KOGL Type 1)'); assert.equal(meta.license, LICENSE);
assert.ok(meta.upstream.includes(SHA) && /^[0-9a-f]{40}$/.test(SHA), 'meta names the pinned upstream commit');
assert.match(meta.release, /^\d{4}-\d{2}-\d{2}$/); assert.match(meta.estimated, /stall positions/); assert.equal(meta.stallCap, CAP);

const files = fs.readdirSync(D);
assert.ok(files.every(f => /^p_-?\d+_-?\d+\.bin$/.test(f)), 'only tiles in the runtime directory');
const all = new Map(), cars = []; let lots = 0, stalls = 0, bays = 0, bytes = 0, big = 0, none = 0;
for (const f of files) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`${D}/${f}`), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  assert.deepEqual(tileErrors(v), [], f);
  const t = decodeLots(v, X, Z); assert.ok(t, f);
  bytes += b.length; big = Math.max(big, b.length); lots += t.lots.length; stalls += t.n;
  for (const L of t.lots) {
    assert.ok(L.n <= CAP && L.n <= L.spots, `${f} ${L.name}: ${L.n} stalls for ${L.spots} bays`);
    assert.ok(Math.floor(L.x / TILE) === X && Math.floor(L.z / TILE) === Z, `${f} ${L.name} outside its tile`);
    assert.ok(!cellOf(Math.floor(L.x / 500), Math.floor(L.z / 500)).seoul, `${f} ${L.name} is inside Seoul chunks`);
    bays += L.spots; if (!L.n) none++;
    all.set(`${L.name}|${L.x.toFixed(1)}|${L.z.toFixed(1)}`, L);
  }
  // the codec writes back the same bytes
  const S = []; for (let i = 0; i < t.n; i++) { const o = 8 + i * 6; S.push([v.getUint16(o, true), v.getUint16(o + 2, true), v.getUint8(o + 4), v.getUint8(o + 5)]); if (i % 60 === 0) cars.push([X * TILE + S[i][0] * Q, Z * TILE + S[i][1] * Q, S[i][2] * Math.PI / 128]); }
  const rows = t.lots.map(L => [Math.round((L.x - X * TILE) * 10), Math.round((L.z - Z * TILE) * 10), L.name, flagsOf(L), L.spots, L.n, L.hours || 0, L.rate || 0]);
  assert.ok(Buffer.from(encodeTile(S, rows)).equals(b), `${f} does not survive decode and encode`);
}
assert.deepEqual([lots, stalls, bays, none], [meta.lots, meta.stalls, meta.bays, meta.lotsWithoutStalls], 'tiles against meta.json');
assert.ok(lots > 15000 && lots < 19415, `lots: ${lots}`);
assert.equal(meta.rows, lots + Object.values(meta.dropped).reduce((a, b) => a + b, 0), 'every source row is kept or counted as dropped');

// size budget: one tile is one fetch while the player is in it (6 km), so the largest tile is the cost that matters
assert.ok(big <= 80e3, `largest tile ${big} B`); assert.ok(bytes <= 3.5e6, `all tiles ${bytes} B`); assert.ok(bytes / files.length <= 4e3, `mean tile ${Math.round(bytes / files.length)} B`);

// rows read from the pinned upstream files (provinces 38, 21, 36): point, bays, kind, hours, tariff
const row = (lng, lat, name) => { const [x, z] = xz(lng, lat); return all.get(`${name}|${x.toFixed(1)}|${z.toFixed(1)}`); };
const jinju = row(128.08325, 35.19214, '본성2주차장'), busan = row(129.05736, 35.07167, '75광장앞'), suncheon = row(127.5251, 34.95306, '금당 제1공영주차장');
assert.ok(jinju && busan && suncheon, 'known lots are in the tiles');
assert.deepEqual([jinju.spots, jinju.type, jinju.fee, jinju.div, jinju.hours, jinju.rate], [19, 'onstreet', 'paid', 'public', [480, 1320, 480, 1320, 480, 1320], [30, 500, 10, 200, -1, 100000]]);
assert.deepEqual([busan.spots, busan.type, busan.hours, busan.rate], [19, 'onstreet', [480, 1200, 480, 1200, 480, 1200], [10, 100, 10, 100, 2400, 30000]]);
assert.deepEqual([suncheon.spots, suncheon.type, suncheon.hours, suncheon.rate, suncheon.n], [68, 'offstreet', [480, 1200, -1, -1, -1, -1], [60, 500, 30, 500, 8000, 80000], 32]);

// sampled stalls: body corners never inside a building, never on a carriageway, never in Seoul chunks
let inBld = 0, onRoad = 0, seoul = 0;
for (const [x, z, yaw] of cars) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), fx = Math.sin(yaw), fz = Math.cos(yaw), pts = [[x, z]];
  if (cellOf(tx, tz).seoul) { seoul++; continue; }
  for (const a of [2.3, -2.3]) for (const s of [0.9, -0.9]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  let b = false, r = false;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const c = cellOf(tx + dx, tz + dz);
    if (!b && c.b.some(B => pts.some(([px, pz]) => inPoly(px, pz, B)))) b = true;
    if (!r) for (const [hw, P] of c.r) for (let i = 0; i + 3 < P.length && !r; i += 2) if (pts.some(([px, pz]) => segD(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw)) r = true;
  }
  inBld += b; onRoad += r;
}
assert.deepEqual([seoul, inBld, onRoad], [0, 0, 0], `of ${cars.length} sampled stalls: ${seoul} in Seoul, ${inBld} in buildings, ${onRoad} on carriageways`);

// the runtime fetches only listed tiles
const index = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.equal(index['parking-std'].split(',').length, files.length);
assert.equal(fs.readFileSync('public/data/parked-tiles.json', 'utf8'), parkedTilesIndex(), 'public/data/parked-tiles.json is stale (node scripts/lib/parked-tiles.mjs)');

// with the raw download at hand the bake must give back the committed files byte for byte (CI has no raw: the bake then skips)
let again = 'no raw download here, bake --check skipped';
if (fs.existsSync(`${RAW}/pin.json`)) { const o = execFileSync('node', ['scripts/bake-parking-standard.mjs', '--check'], { encoding: 'utf8' }); assert.match(o, /--check: same/); again = 'bake --check same'; }
console.log(`[PASS] parking standard: ${files.length} tiles, ${lots} real lots (${bays} bays), ${stalls} estimated stalls, ${(bytes / 1e6).toFixed(2)} MB, largest tile ${(big / 1e3).toFixed(1)} kB, ${cars.length} stalls sampled clear, ${again}`);
