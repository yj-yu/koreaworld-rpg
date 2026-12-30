// Salt pans: the hectares of every township, blocks on open ground by the sea, strips that do not touch, and the salt year
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { CELL, layBlock, probes } from '../public/nature/farmland-plan.js';
import { PAN, STORE, WIDTH, making, saltBlocks } from '../public/nature/salt-pans.js';
import { SECTIONS, PIECE_PAINT, outline } from '../public/nature/farmland-shapes.js';
import { fit, readCoverage } from '../scripts/salt-source/fit.mjs';
import { HECTARES, choose, openGround, landAt, toXZ, ponds } from '../scripts/bake-salt-pans.mjs';

execFileSync(process.execPath, ['scripts/bake-salt-pans.mjs', '--check']);
const data = JSON.parse(readFileSync('public/data/nature/salt-pans.json', 'utf8'));
const { places } = JSON.parse(readFileSync('data/sea/salterns.json', 'utf8'));

// Two medium cells can be exchanged for one sparse and one full cell.
{
  const candidates = [27, 27, 18, 36, 35].map((n, i) => ({ i, j: 0, open: n / 36 }));
  const prior = candidates.slice(0, 2);
  const mapped = new Map([['2,0', 8000], ['3,0', 6000], ['4,0', 9000]]);
  const evidence = { coverage: mapped, shared: () => false };
  assert.deepEqual(fit(candidates, prior, evidence), candidates.slice(2, 4));
  // A high-scoring cell cannot replace a shared block or change hectares.
  assert.deepEqual(fit(candidates, prior, { ...evidence, shared: b => b.i === 0 }), prior);
  const edge = new Map([['2,0', 10], ['3,0', 90]]);
  assert.deepEqual(fit(candidates, prior, { ...evidence, coverage: edge }), prior);
  const source = { origin: { lat: 0, lon: 0, kx: 1, kz: 1 }, cell: 240,
    cells: [[1, 0, 1000], [1, 0, 400]] };
  assert.throws(() => readCoverage(source, 240, () => [1, 1]), /Invalid salt pond/);
  assert.throws(() => readCoverage(source, 120, () => [1, 1]), /grid or projection/);
}

// ---- how many ----

const blocks = saltBlocks(data);
assert.equal(blocks.size, data.at.length / 2, 'no block twice');
const shinan = places.filter(p => ['shinan', 'share'].includes(p.source));
assert.equal(shinan.reduce((n, p) => n + p.ha, 0), 1869, 'Shinan County in 2025');
const taken = new Set();
const old = [];
const overlap = pair => ponds.coverage.get(pair) || 0;
const coverage = names => names.reduce((sum, id) => sum + overlap(id), 0);
const ids = list => list.map(({ i, j }) => i + ',' + j);
const probesIn = list => list.reduce((n, b) => n + Math.round(b.open * 36), 0);
let short = 0;
for (const place of places) {
  const { blocks: own, ha, baseline } = choose(place, taken);
  assert.equal(own.length, baseline.length, place.name + ' block budget');
  assert.equal(probesIn(own), probesIn(baseline), place.name + ' open-ground budget');
  assert.deepEqual(ids(own.filter(ponds.shared)), ids(baseline.filter(ponds.shared)),
    place.name + ' shared area retained for the next township');
  assert(coverage(ids(own)) >= coverage(ids(baseline)), place.name + ' mapped footprint retained');
  for (const b of baseline) old.push(b.i, b.j);
  for (const { i, j } of own) {
    assert(blocks.has(i + ',' + j));
    taken.add(i + ',' + j);
    const [x, z] = toXZ(place.lat, place.lon);
    assert(Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - z) <= place.km * 1000);
  }
  assert(ha < place.ha + HECTARES, `${place.name}: more pans than there are`);
  if (ha < place.ha - HECTARES) short += place.ha - ha;
}
// The land cover shows some of the pans of Sinuido and Hauido as water, and nothing is laid on water
assert(short < 260, `${short.toFixed(0)} ha did not fit`);

// Compare against the original ordered allocation under the same budgets.
// These are intersections with rendered grid cells, not measured production.
const before = [...saltBlocks({ at: old })], after = [...blocks];
assert.equal(before.length, after.length);
assert(coverage(after) >= 2 * coverage(before));
const strong = list => list.filter(id => overlap(id) >= 5000).length;
assert(strong(after) > strong(before));
const original = JSON.stringify({ at: old }) + '\n';
const delivered = readFileSync('public/data/nature/salt-pans.json');
assert(delivered.length <= Buffer.byteLength(original));
assert(gzipSync(delivered).length <= gzipSync(original).length);
const area = list => (coverage(list) * HECTARES / 10000).toFixed(1);
console.log(`[OK] mapped salt pond overlap ${area(before)} to ${area(after)} grid ha, half-covered blocks ${strong(before)} to ${strong(after)}`);

// ---- where ----

for (let k = 0; k < data.at.length; k += 2) {
  const [i, j] = [data.at[k], data.at[k + 1]];
  assert(openGround(i, j) >= .5);
  assert(!landAt((i + .5) * CELL, (j + .5) * CELL)?.sea, 'not in the sea');
}

// ---- a block ----

for (const angle of [0, .5, 1.3, 2.4]) {
  const P = layBlock(-361, 1329, 'salt', { fruit: 0, straw: 0, lit: 0 }, angle, 200);
  const pans = P.filter(p => p.kind === PAN);
  const stores = P.filter(p => p.kind === STORE);
  assert(pans.length >= 4 && stores.length >= 1 && stores.length < pans.length, `${pans.length} strips, ${stores.length} stores`);
  assert.equal(P.length, pans.length + stores.length);
  for (const p of P) {
    assert(p.salt, 'may lie on bare soil as well');
    for (const [x, z] of probes(p)) assert(Math.abs(x + 360.5 * CELL) < CELL / 2 && Math.abs(z - 1329.5 * CELL) < CELL / 2, 'inside its block');
  }
  // seen along the strips: across and along distance of two pieces
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (const p of P) for (const q of P) {
    if (p === q) continue;
    const u = Math.abs(c * (p.x - q.x) - s * (p.z - q.z)) - (p.l + q.l) / 2;
    const v = Math.abs(s * (p.x - q.x) + c * (p.z - q.z)) - (p.w + q.w) / 2;
    assert(Math.max(u, v) > .5, `two pieces meet: ${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
}

// ---- year and shape ----

assert(making(200) && !making(355) && !making(20));
const pan = outline(PAN, WIDTH, .3);
assert(pan.some(([, y]) => y < -.4), 'the bank reaches into the ground');
assert(Math.max(...pan.map(([, y]) => y)) <= .3001);
assert(SECTIONS.length > STORE, 'both kinds have a section');
assert(PIECE_PAINT.indexOf('void frmPan(') < PIECE_PAINT.indexOf('void frmPaint('), 'declared before its use');
console.log(`[OK] ${blocks.size} blocks of salt pans, ${short.toFixed(0)} ha without room`);
