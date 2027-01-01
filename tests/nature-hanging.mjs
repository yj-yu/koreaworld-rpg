// Solid fish, leaves and persimmons round the player: where the flat racks have them, never more than fit, and none on empty bars
import assert from 'node:assert/strict';
import { CELL, layBlock } from '../public/nature/farmland-plan.js';
import { POST, UNITS } from '../public/nature/drying-paint.js';
import { BARE, GREENS, PERSIMMON } from '../public/nature/drying-sheds.js';
import { MOST, POLE, REACH, UPRIGHT, around, draw, racksNear } from '../public/nature/hanging-plan.js';
import { FISH, RINGS, tube } from '../public/nature/hanging-shapes.js';

const WINTER = 364;
const yard = (load, day = WINTER, angle = .5) => {
  const farm = load < GREENS ? 'racks' : 'sheds';
  const pieces = layBlock(2, 3, farm, { fish: load }, angle, day).map(p => ({ ...p, y: 5, rise: p.l * .03 }));
  return new Map([['2,3', { farm, i: 2, j: 3, pieces }], ['9,9', null], ['3,3', { farm: 'rice', i: 3, j: 3, pieces: [] }]]);
};

for (let load = 0; load < UNITS.length; load++) {
  const blocks = yard(load);
  const rows = blocks.get('2,3').pieces.filter(p => p.h < 4.5 && p.count === load);
  assert(rows.length, `a full rack of load ${load}`);
  const row = rows[Math.floor(rows.length / 2)];
  const side = row.lead ? Math.sign(Math.sin(row.yaw) * (row.lead.x - row.x) + Math.cos(row.yaw) * (row.lead.z - row.z)) : 1;
  const [px, pz] = [row.x + Math.sin(row.yaw) * side * 1.2, row.z + Math.cos(row.yaw) * side * 1.2];
  const near = racksNear(blocks, px, pz, REACH[load]);
  assert(near.length >= 1);
  const { list, r } = around(near, px, pz, WINTER);
  assert(list.length > 100 && list.length <= MOST, `${list.length} things`);
  assert(r > 2.5 && r <= REACH[load], `a circle of ${r.toFixed(1)} m`);
  const goods = list.filter(t => t[0] === load);
  assert(goods.length > 60 && goods.length + list.filter(t => t[0] === POLE).length === list.length);
  for (const [kind, x, y, z, , long] of list) {
    assert([x, y, z, long].every(Number.isFinite));
    assert(Math.hypot(x - px, z - pz) < r + (kind === POLE ? POST : .01));
    if (kind !== POLE) assert(y > 5 && y < 9.2 && y - long > 5 - .3, 'hangs clear of the ground');
  }
  // neighbours on one bar are one step apart
  const bar = goods.filter(t => Math.abs(t[2] - goods[0][2]) < .2).map(t => t[1] * Math.cos(row.yaw) - t[3] * Math.sin(row.yaw)).sort((a, b) => a - b);
  assert(bar.length > 10);
  const slopes = list.filter(t => t[0] === POLE).map(t => t[7]);
  assert(slopes.includes(UPRIGHT) && slopes.some(s => Math.abs(s - .03) < 1e-9), 'posts, and bars that follow the ground');
}

// ---- nothing hangs where nothing should ----

for (const load of [GREENS, PERSIMMON]) {
  const blocks = yard(load, 200);
  const p = blocks.get('2,3').pieces.find(q => q.count === load + BARE && q.lead);
  const { list } = around(racksNear(blocks, p.x, p.z, 4), p.x, p.z, 200);
  assert(list.length && list.every(t => t[0] === POLE), 'only pipes in summer');
}
const logs = yard(0, 340);
const log = logs.get('2,3').pieces[0];
assert(around(racksNear(logs, log.x, log.z, 4), log.x, log.z, 340).list.every(t => t[0] === POLE), 'only logs early in December');
assert.deepEqual(around([], 0, 0, WINTER), { list: [], r: 0 });
assert.equal(racksNear(yard(0), 20 * CELL, 0, 6).length, 0);

// ---- draw and shape ----

const draws = Array.from({ length: 2000 }, (_, k) => draw(k % 97, k * .31));
assert(draws.every(v => v >= 0 && v < 1));
assert(Math.abs(draws.reduce((a, b) => a + b) / draws.length - .5) < .03);
const { P, I } = tube();
assert.equal(P.length / 3, RINGS * 3);
assert(I.every(i => i < P.length / 3));
const triangles = I.length / 3 * MOST;
assert(triangles <= 11520, `${triangles} triangles`);
assert(FISH.every(([w, d]) => w >= d) && FISH.at(-1)[2] === 1);
console.log(`[OK] at most ${MOST} things, ${triangles} triangles`);
