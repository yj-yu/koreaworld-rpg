// Naksan Park and Ihwa mural village: the shapes build whole, stay in budget and stand where the plan says.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { build, lampLight, row, END } from '../public/visit/naksan-build.js';
import { shops, covers, spot } from '../public/visit/naksan-signs.js';
import { CELLS, SHEET } from '../public/visit/naksan-cells.js';
import { WALL, PICTURES, SHOPS } from '../public/visit/naksan-line.js';
import { shapes } from '../public/visit/kit.js';
import { onNaksan } from '../public/props-ext/naksan-ways.js';

const noise = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const ground = (x, z) => { let best = 1e9, y = 70; for (const r of WALL) { const d = Math.hypot(x - r[1], z - r[2]); if (d < best) { best = d; y = r[8]; } } return y; };
const K = { THREE, shapes: () => shapes(THREE), G: () => ({ heightAt: ground, st: { pos: { x: 0, y: 0, z: 0 } } }), ground };
const all = it => { let r; do r = it.next(); while (!r.done); return r.value; };

for (const winter of [false, true]) {
  const m = all(build(K, null, { winter })), shop = all(shops(K, m.dress, { noise }));
  all(lampLight(THREE, m.first, m.lamps));
  const lamp = m.first.geometry.attributes.aLamp; assert.ok(lamp.array.some(v => v > 100) && lamp.array.some(v => v === 0), 'lamps light only what is near');
  let n = 0;
  for (const g of [m.first.geometry]) { const p = g.attributes.position; for (let i = 0; i < p.count * 3; i++) assert.ok(Number.isFinite(p.array[i])); n += (g.index ? g.index.count : p.count) / 3; }
  assert.ok(n > 20e3 && n < 80e3, `ground mesh ${n}`);
  assert.ok(m.solids.length > 50); assert.ok(shop.boards.length >= 6, 'boards ' + shop.boards.length); assert.ok(Object.values(shop.seats).flat().length >= 4 && Object.keys(shop.desks).length >= 4, 'seats');
}
for (const [k, [x, y, w, h]] of Object.entries(CELLS)) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET[0] && y + h <= SHEET[1], k);
assert.equal(PICTURES.length, 11); assert.equal(new Set(PICTURES.map(p => p.id)).size, 11); assert.equal(SHOPS.length, 16);
for (const q of SHOPS) { const [x, z] = spot(q.id, q.L / 2, .1); assert.ok(covers(x, z), q.id); }
assert.ok(!covers(2700, -900));
for (let s = 1; s < END; s += 7) { const r = row(s); assert.ok(r.foot > r.low - .6, `the wall stands above the way at ${s}`); assert.ok(Math.abs(Math.hypot(r.ux, r.uz) - 1) < 1e-6); }
assert.equal(typeof onNaksan(2650, -1356), 'boolean');
assert.ok(statSync('public/textures/naksan.webp').size < 7e5);
for (const k of ['naksan', 'ihwa', 'changsinup']) for (const w of JSON.parse(readFileSync(`data/streets/${k}/fronts.json`)).walls) assert.match(w.note, /estimate|road view/);
console.log('[PASS] Naksan Park and Ihwa mural village');
