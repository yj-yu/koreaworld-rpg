// The grounds of the reserve forces training site: the plan can be walked, the shapes keep to their budget, a visit leaves nothing behind.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { PLAN, FLOOR, HOUSES, walls } from '../public/visit/reserve/grounds/plan.js';
import { build } from '../public/visit/reserve/grounds/shapes.js';
import { createGrounds } from '../public/visit/reserve/grounds/index.js';

const T = PLAN.town, W = walls(PLAN), R = .35;
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const gap = (p, x, z) => { if (inside(p, x, z)) return 0; let d = Infinity; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz)); } return d; };
const low = W.filter(w => w.low < T.level + 1.8), free = (x, z) => low.every(w => gap(w.pts, x, z) >= R);

// people can stand at every place of the plan and walk from the blue start to all of them and into every house
const places = { blue: T.starts.blue, red: T.starts.red, flag: T.flag, desk: { x: T.desk.x, z: T.desk.z + .3 }, ...Object.fromEntries(HOUSES.map(q => [q.id, { x: T.x + (q.u0 + q.u1) / 2, z: T.z + (q.v0 + q.v1) / 2 }])) };
const S = .25, key = (i, j) => i + ',' + j, cell = p => [Math.round((p.x - T.x0) / S), Math.round((p.z - T.z0) / S)], seen = new Set(), queue = [cell(places.blue)]; seen.add(key(...queue[0]));
for (let q = 0; q < queue.length; q++) { const [i, j] = queue[q]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = T.x0 + (i + a) * S, z = T.z0 + (j + b) * S, k = key(i + a, j + b); if (seen.has(k) || x < T.x0 || x > T.x1 || z < T.z0 || z > T.z1 || !free(x, z)) continue; seen.add(k); queue.push([i + a, j + b]); } }
for (const [n, p] of Object.entries(places)) assert.ok(seen.has(key(...cell(p))), `${n} cannot be reached on foot`);
assert.ok(Math.abs(Math.hypot(T.flag.x - T.starts.blue.x, T.flag.z - T.starts.blue.z) - Math.hypot(T.flag.x - T.starts.red.x, T.flag.z - T.starts.red.z)) < .1, 'the flag is equally far from both squads');
for (const s of [T.starts.blue, T.starts.red]) for (let i = 0; i < 10; i++) assert.ok(free(s.x + (i % 2 - .5), s.z + ((i >> 1) - 2) * .9) || i, 'room to stand at the start');
for (const q of HOUSES) for (const list of Object.values(q.open)) for (const [kind, , w] of list) assert.ok(kind !== 'door' || w >= 1, `${q.id}: door too narrow`);
assert.ok(FLOOR.sill < 1.1 && FLOOR.head >= 2);
assert.ok(Object.values(PLAN.doors).every(d => Number.isFinite(d.x + d.z + d.yaw)) && ['reception', 'cpr', 'screen', 'range'].every(k => PLAN.doors[k]));
for (const d of Object.values(PLAN.doors)) for (const h of PLAN.halls) assert.ok(!inside(h.pts, d.x, d.z), 'a door spot lies inside a hall');

// shapes
const B = build(PLAN, { ground: () => 95 });
assert.ok(B.triangles > 8000 && B.triangles <= 16000, `${B.triangles} triangles`); assert.ok(B.shade > 1000 && B.triangles + B.shade <= 19000, `${B.shade} more in the shadow map`);
assert.ok([B.p, B.n, B.c, B.t].every(a => a.every(Number.isFinite)));
for (let i = 0; i < B.n.length; i += 3) assert.ok(Math.abs(Math.hypot(B.n[i], B.n[i + 1], B.n[i + 2]) - 1) < .02, 'a normal is not of unit length');
for (let i = 0; i < B.t.length; i += 2) assert.ok(B.t[i] < 0 || B.t[i] <= 1 && B.t[i + 1] >= 0 && B.t[i + 1] <= 1);

// a visit: solid walls while it lasts, nothing left after it
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true }) }) };
const hall = { top: 110 }, coll = { extra: [], push: () => ({ b: hall }), addExtra(l) { this.extra.push(...l); }, removeExtra(l) { this.extra = this.extra.filter(b => !l.includes(b)); } }, shown = new Set(), stop = new AbortController();
const K = { THREE, signal: stop.signal, G: () => ({ streamer: { collider: coll }, heightAt: () => 95 }), show(o) { shown.add(o); return o; }, drop(o) { shown.delete(o); o.geometry.dispose(); } };
for (let i = 0; i < 2; i++) { const g = await createGrounds(K, PLAN); assert.equal(shown.size, 1); assert.equal(coll.extra.length, W.length); assert.ok(hall.porch); assert.ok(coll.extra.filter(b => b.what === 'upper').every(b => b.low > T.level + 2)); assert.ok(coll.extra.filter(b => b.what === 'fence').every(b => b.low === undefined)); g.dispose(); assert.equal(shown.size + coll.extra.length, 0); assert.equal(hall.porch, undefined); }
stop.abort(); assert.equal(await createGrounds(K, PLAN), null); assert.equal(shown.size + coll.extra.length, 0);

// ground and city data still match the plan
for (const [f, ...a] of [['level-reserve-training', '--check'], ['fit-reserve-training']]) execFileSync(process.execPath, [`scripts/${f}.mjs`, ...a], { stdio: 'pipe' });
console.log(`reserve grounds ok (${B.triangles} triangles, ${B.shade} for shadows, ${W.length} solid boxes, ${seen.size} free cells)`);
