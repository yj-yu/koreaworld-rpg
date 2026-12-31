// Sea farms: every region off its own coast, pieces that keep to their block and leave lanes, seasons, and the cost
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as plan from '../public/nature/sea-farms-plan.js';
import { ENDS, STRIPS, HEAD, PAINT, PLACE, mesh } from '../public/nature/sea-farms-shapes.js';
import { MOST, coastline } from '../public/nature/sea-farms.js';
import { readLand } from '../public/nature/sea.js';

const { CELL, farmAt, layBlock, placed, inSeason, chance, probes, stands, FLOATS } = plan;
const { regions } = JSON.parse(readFileSync('public/data/nature/sea-farms.json', 'utf8'));
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const R = placed(regions, xz);
const WINTER = 355;
const SUMMER = 200;
const known = ['laver', 'poles', 'abalone', 'cages', 'setnet', 'weir', ...Object.keys(FLOATS)];

// ---- regions on the real coast ----

const files = new Map();
/** 1 sea, 0 other water, -1 land, from the 40 m land cover */
function land(x, z) {
  const gx = Math.floor(x / 16e3);
  const gz = Math.floor(z / 16e3);
  const f = `public/korea/lc_${gx}_${gz}.bin`;
  if (!files.has(f)) files.set(f, existsSync(f) ? readLand(new Uint8Array(inflateRawSync(readFileSync(f))), gx, gz) : null);
  const t = files.get(f);
  return t ? t[Math.floor((z - gz * 16e3) / 40) * 400 + Math.floor((x - gx * 16e3) / 40)] : 1;
}
function shore(x, z) {
  if (land(x, z) < 1) return 0;
  for (let r = 60; r < 5000; r += 60) for (let a = 0; a < 24; a++) if (land(x + r * Math.cos(a / 12 * Math.PI), z + r * Math.sin(a / 12 * Math.PI)) < 1) return r;
  return 5000;
}
assert.equal(new Set(regions.map(r => r[0] + r[4])).size, regions.length);
{ // no farm off the bathing beach of Sinji, others still in the same bay
  const [bx, bz] = xz(34.3235, 126.817), at = (x, z) => farmAt(R, Math.floor(x / CELL), Math.floor(z / CELL), 400, WINTER);
  assert.ok(plan.bathing(bx, bz));
  for (let dx = -900; dx <= 900; dx += CELL) for (let dz = -150; dz <= 300; dz += CELL) assert.equal(at(bx + dx, bz + dz), null, 'farm in the bathing water');
  let n = 0; for (let a = 0; a < 12; a++) for (let q = 5; q < 14; q++) n += !!at(bx + a * CELL - 1800, bz + q * CELL); assert.ok(n > 5, `${n} farms farther out`);
}
let farms = 0;
for (const g of R) {
  assert(known.includes(g.kind), g.kind);
  assert(g.share > 0 && g.share < .8 && g.from >= 80 && g.to > g.from);
  let n = 0;
  for (let i = Math.floor((g.x - g.r) / CELL); i * CELL < g.x + g.r; i++) {
    for (let j = Math.floor((g.z - g.r) / CELL); j * CELL < g.z + g.r; j++) {
      const d = shore((i + .5) * CELL, (j + .5) * CELL);
      if (d && farmAt([g], i, j, d, WINTER)) n++;
    }
  }
  assert(n >= 4, `${g.name}: ${n} blocks`);
  farms += n;
}
// the west grows laver, Wando abalone, Tongyeong oysters, the east sets nets
const kinds = (lat, lon) => new Set(R.filter(g => Math.hypot(g.x - xz(lat, lon)[0], g.z - xz(lat, lon)[1]) < g.r).map(g => g.kind));
assert.deepEqual([...new Set(R.filter(g => g.kind === 'weir').map(g => g.name))].length, 1, 'bamboo weirs stand in one strait only');
assert(kinds(34.35, 126.47).has('laver') && kinds(34.18, 126.57).has('abalone') && kinds(34.90, 128.47).has('oyster'));
for (const g of R.filter(q => q.z < 11e4 && q.x > 15e4)) assert(['setnet', 'scallop'].includes(g.kind), `${g.name} on the east coast`);

// ---- choice ----

const [haenam] = R;
const [i0, j0] = [Math.floor(haenam.x / CELL), Math.floor(haenam.z / CELL)];
assert.equal(farmAt(R, i0, j0, 40, WINTER), null, 'nothing at the shore');
assert.equal(farmAt(R, 0, 0, 1000, WINTER), null, 'nothing off Seoul');
let laver = 0;
for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) {
  const a = farmAt(R, i0 + i, j0 + j, 900, WINTER);
  assert.equal(a, farmAt(R, i0 + i, j0 + j, 900, WINTER), 'always the same');
  assert.equal(farmAt(R, i0 + i, j0 + j, 900, SUMMER)?.kind === 'laver', false, 'no laver in July');
  if (a) laver++;
}
assert(laver / 576 > .35 && laver / 576 < .8, `${laver / 576}`);
assert(inSeason('laver', WINTER) && !inSeason('laver', SUMMER) && inSeason('kelp', 60) && inSeason('oyster', SUMMER));
for (let k = 0; k < 500; k++) assert(chance(k, -k, 3) >= 0 && chance(k, -k, 3) < 1);

// ---- blocks ----

for (const kind of known) {
  for (const angle of [0, .7, 2.2, -1.4]) {
    const P = layBlock(8, -5, kind, angle);
    if (kind === 'weir') assert.equal(P.length, 1, 'one trap to a block');
    else assert.equal(P.filter(p => p.kind === plan.MARK).length, 2, 'two lights');
    for (const p of P) {
      assert(p.kind < plan.KINDS && p.l > 0 && p.w > 0 && p.seed >= 0 && p.seed < 1);
      for (const [x, z] of probes(p)) assert(Math.hypot(x - 8.5 * CELL, z + 4.5 * CELL) < CELL * .56, `${kind} reaches into the next block`);
    }
  }
  // no raft on another, and a lane for the boat
  const P = layBlock(8, -5, kind, 0).filter(p => p.kind !== plan.MARK && p.kind !== plan.HUT);
  for (const p of P) for (const q of P) {
    if (p === q) continue;
    const gap = Math.max(Math.abs(p.x - q.x) - (p.l + q.l) / 2, Math.abs(p.z - q.z) - (p.w + q.w) / 2);
    assert(gap >= 6, `${kind}: ${gap.toFixed(1)} m apart`);
  }
}
const lanes = layBlock(8, -5, 'laver', 0).filter(p => p.kind === plan.NET).map(p => p.z);
const rows = [...new Set(lanes)].sort((a, b) => a - b);
for (let k = 1; k < rows.length; k++) assert(rows[k] - rows[k - 1] - 40 >= 15, 'lanes of 15 to 20 m');
assert(stands(0) > 3 && stands(1) < 1 && stands(2) === stands(1), 'poles stand high at low water');

// ---- direction of the shore ----

const south = (x, z) => Math.max(0, z); // land to the north
assert(Math.abs(coastline(south, 0, 900)) < 1e-9);
assert(Math.abs(coastline((x, z) => Math.max(0, x), 900, 0) - Math.PI / 2) < 1e-9);
assert.equal(coastline(() => null, 0, 0), null);
assert.equal(coastline(() => 2500, 0, 0), 0, 'far out the rows follow the grid');

// ---- mesh ----

const M = mesh();
assert.equal(M.I.length / 3, 14);
assert(M.I.every(v => v < M.P.length / 3));
assert(MOST * 14 < 1e4, 'triangles');
assert(ENDS.every(e => e.length === STRIPS && e.every(q => q.length === 4 && q.every(v => Math.abs(v) <= .5))));
for (const name of ['uSfTime', 'uSfNight', 'uSfStand', 'uSfEnd']) assert((HEAD + PAINT + PLACE).includes(name));
console.log(`[OK] ${regions.length} regions, ${farms} blocks of sea farm`);
