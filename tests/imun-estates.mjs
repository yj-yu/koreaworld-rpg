// Ground of the new estates of Imun and Hwigyeong: public/data/nature/imun-ground.bin and what public/nature/imun-*.js make of it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { PLOTS, onPlot, plotGap } from '../public/lib/imun-range.js';
import { PARKS, estates, scenery } from '../public/lib/park-range.js';
import { sculpt } from '../public/nature/kit.js';
import { KINDS, arrays, createPlan, planted, read, thingsOf } from '../public/nature/imun-ground.js';
import * as shapes from '../public/nature/imun-shapes.js';
import * as M from '../public/nature/imun-estates.js';
import { planter } from '../public/props-ext/park-planting.js';
import { underground } from '../public/props/underground-areas.js';

const drain = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const packed = inflateSync(readFileSync(new URL('../public/data/nature/imun-ground.bin', import.meta.url))), file = () => packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length);
const H = (x, z) => 20 + .02 * (x - 7000) - .03 * (z + 3000), { estates: L, step } = read(file());
assert.equal(L.length, 4);

// ---- the surfaces: every triangle looks up, none spans two halves of a terrain square, and the file ends where it says
const report = [];
for (const e of L) {
  const [ox, oz] = e.o, C = e.corners, area = new Map(); let t = 0;
  assert.ok(PLOTS.some(([a, b, c, d]) => e.box[0] >= a && e.box[1] >= b && e.box[2] <= c && e.box[3] <= d), 'estate ' + e.id + ' lies in imun-range.js');
  for (const [kind, n] of e.g) {
    assert.ok(KINDS[kind]);
    for (const to = t + n; t < to; t++) {
      const P = [0, 1, 2].map(k => { const i = e.tris[t * 3 + k]; assert.ok(i < e.n[0]); return [ox + C[i * 2] * step, oz + C[i * 2 + 1] * step]; }), [a, b, c] = P, s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      assert.ok(s < 0, 'triangle turned over'); area.set(kind, (area.get(kind) || 0) - s / 2);
      const mx = (a[0] + b[0] + c[0]) / 3, mz = (a[1] + b[1] + c[1]) / 3, i = Math.floor(mx / 10), j = Math.floor(mz / 10), low = mx / 10 - i + mz / 10 - j < 1;
      for (const [x, z] of P) { const u = x / 10 - i, v = z / 10 - j; assert.ok(u > -.01 && u < 1.01 && v > -.01 && v < 1.01 && (low ? u + v < 1.01 : u + v > .99), 'a triangle crosses a fold of the terrain'); }
    }
  }
  assert.equal(t, e.n[1]);
  const all = [...area.values()].reduce((a, b) => a + b), soft = area.get(0) + area.get(1);
  assert.ok(soft / all > .35 && soft / all < .85, 'planted share'); assert.ok(all - soft > 1200, 'paving');
  const A = drain(arrays(e, step, H, shapes.season())); assert.ok(A.position.every(Number.isFinite) && A.index.length === e.n[1] * 3 + e.n[2] * 6 && Math.max(...A.index.subarray(-6)) < A.position.length / 3);
  // the kerb stands over the drives of the map, which rise to .11 m, and paving does too
  for (let i = 0; i < e.n[0]; i += 37) assert.ok(A.position[i * 3 + 1] + A.base - H(ox + A.position[i * 3], oz + A.position[i * 3 + 2]) > .115);
  const [covers, open] = drain(planted(e, step)); let on = 0;
  for (let i = 0; i < e.trees.length; i += 4) { const x = e.trees[i] / 10, z = e.trees[i + 1] / 10; if (covers(x, z) && open(x, z)) on++; }
  assert.ok(on / (e.trees.length / 4) > .97, 'trees stand in planted ground');
  // beds keep to the planted ground
  const pl = planter({ free: (x, z, r) => open(x, z) && open(x + r, z) && open(x - r, z) && open(x, z + r) && open(x, z - r), H, yard: true, open: null, river: false, trees: null });
  drain(pl.beds(e.edges, open)); assert.ok(pl.out.fol.length > 100, 'beds in estate ' + e.id); assert.ok(pl.out.fol.every(p => open(p[1], p[3])), 'a shrub on the paving');
  report.push(`${e.id}: ${Math.round(all)} m2, ${e.trees.length / 4} trees, ${pl.out.fol.length} shrubs`);
}

// ---- what stands there
const [R, , at] = estates['imun-estates'], x0 = (at[1] - 126.978) * 88237.38064104556, z0 = (37.5665 - at[0]) * 110950; let most = 0;
assert.ok(!PARKS['imun-estates'] && !scenery['imun-estates']);
for (const e of L) {
  assert.ok(Math.hypot(Math.max(x0 - e.box[0], e.box[2] - x0), Math.max(z0 - e.box[1], e.box[3] - z0)) + 700 < R, 'the surfaces start from 700 m');
  const keys = new Set();
  for (const s of thingsOf(e)) {
    assert.ok(shapes.KINDS.includes(s.kind), s.kind); assert.ok(!keys.has(s.k)); keys.add(s.k); assert.ok(plotGap(s.x, s.z) < 1);
    const out = { far: sculpt(), near: sculpt(), solid(x, z, r, top) { assert.ok([x, z, r, top].every(Number.isFinite)); }, text() {}, crown() {} }; for (const _ of shapes.build(s, { H }, out));
    const n = out.far.tris + out.near.tris; most = Math.max(most, n); assert.ok(n > 0 && n < 2600, `${s.kind} ${n} triangles`);
    for (const g of [out.far.done(0, 0), out.near.done(0, 0)]) for (let i = 0; i < g.p.length; i += 3) assert.ok(Math.hypot(g.p[i] - s.x, g.p[i + 2] - s.z) < s.r + 3.2, s.kind + ' reaches farther than its radius');
  }
}

// ---- coming and going: nothing far away, all surfaces near, nothing left behind
{
  const scene = new THREE.Scene(); globalThis.__game = { scene, streamer: { groundReady: () => true, mats: {} } };
  const env = { THREE, scene, H, unzip: async () => file() }, pause = () => new Promise(r => setTimeout(r, 5));
  const plan = await createPlan(env); plan.tick(0, 0); await pause(); assert.equal(plan.meshes().length, 0);
  plan.tick(7300, -3700); for (let i = 0; i < 100 && plan.meshes().length < 3; i++) await pause();
  assert.ok(plan.meshes().length >= 3 && scene.children.length === plan.meshes().length); assert.ok(scene.userData.yardPlan.ready && scene.userData.yardPlan.trees(7000, -4200, 7800, -2700).length > 2500);
  plan.tick(7300, -5600); assert.equal(scene.children.length, 0, 'far surfaces are released');
  plan.tick(7300, -3700); plan.dispose(); await pause(); assert.ok(!scene.children.length && !scene.userData.yardPlan, 'nothing stays after leaving');
  const stop = new AbortController(), here = M.load({ ...env, signal: stop.signal }); assert.deepEqual(M.sites(here, 0, 0, 200), []); assert.equal(here.busy, null, 'no file for a player elsewhere');
  M.sites(here, 7300, -3700, 200); for (let i = 0; i < 200 && !here.plan; i++) await pause(); assert.ok(M.sites(here, 7300, -3700, 200).length > 40); stop.abort(); assert.ok(!here.plan && !scene.userData.yardPlan);
}
assert.ok(onPlot(7250, -3750, 7500, -3500) && !onPlot(0, 0, 250, 250));
assert.ok([[7300, -3700], [7500, -2980], [7500, -3500], [7050, -3780]].every(p => underground(...p)) && !underground(6800, -3300), 'no poles in the estates');
console.log(`[PASS] imun-estates ${report.join(' | ')} | largest piece ${most} triangles`);
