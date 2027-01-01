// The floating buildings of the Han river: the data are current and the map blocks they replace are gone, every building stands in the water on its
// pontoon and clear of the others, the shapes stay within their size and budget, one mesh with the piers is drawn round the player, walls stop people.
// Run: node tests/float-houses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import '../public/lib/geometry-rest.js';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { shape, STYLES } from '../public/hanriver/float-shapes.js';
import { createFloatHouses, DECK_Y, house, pierScreen, screens } from '../public/hanriver/float-houses.js';
import { addKit, buildHouse, pierHouse } from '../public/hanriver/pier-houses.js';
import { kit } from '../public/traffic-ext/boat-geometry.js';
import { createPack, NEAR, REACH } from '../public/hanriver/river-pack.js';

const root = new URL('..', import.meta.url).pathname, run = f => execFileSync('node', [root + f, '--check'], { stdio: 'pipe' }), { hypot, abs, min, max } = Math;
run('scripts/hide-float-buildings.mjs'); run('scripts/nature/river-floats.mjs');
const { houses, floats } = JSON.parse(fs.readFileSync(root + 'public/data/nature/river-floats.json', 'utf8')), { ground: H, wet } = hanGround(root), piers = JSON.parse(fs.readFileSync(root + 'public/data/hangang-water.json', 'utf8')).piers;
assert.ok(houses.length >= 55); assert.ok(houses.every((h, i) => !i || h[0] >= houses[i - 1][0]), 'sorted along the river');

const box = ([x, z, ux, uz, a, b]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + ux * a * s - uz * b * t, z + uz * a * s + ux * b * t]);
const meet = (p, q) => { const A = box(p), B = box(q); return [[p[2], p[3]], [-p[3], p[2]], [q[2], q[3]], [-q[3], q[2]]].every(e => { const a = A.map(v => v[0] * e[0] + v[1] * e[1]), b = B.map(v => v[0] * e[0] + v[1] * e[1]); return max(...a) > min(...b) + .8 && max(...b) > min(...a) + .8; }); };
let tris = 0;
houses.forEach((h, i) => {
  const [x, z, , , a, b, r, style, floors] = h, name = `${style} at ${x}, ${z}`; assert.ok(STYLES[style] && abs(r) === 1, name);
  assert.ok(wet(x, z), name + ' stands in the river'); for (const p of box(h)) assert.ok(H(...p) < DECK_Y, `${name}: the bank is above its deck, ${H(...p)}`);
  for (let j = 0; j < i; j++) assert.ok(!meet(h, houses[j]), `${name} runs into ${houses[j][7]}`);
  // on a pontoon of its own or on that of a pier
  const on = (X, Z, ux, uz, A, B) => abs((x - X) * ux + (z - Z) * uz) < A && abs(-(x - X) * uz + (z - Z) * ux) < B; assert.ok(floats.some(f => on(...f)) || piers.some(p => on(...p.c, ...p.u, p.hl + 2.5, p.hw + 2.5)), name + ' has a pontoon');
  const { G, S } = shape({ x, z, a, b, style, floors }); tris += G.i.length / 3; assert.ok(S.length, name + ' has walls');
  for (let k = 0; k < G.p.length; k += 3) { const [u, y, v] = G.p.slice(k, k + 3); assert.ok(abs(u) < a + 6 && abs(v) < b + 3.2 && y > -1 && y < 20, `${name}: ${[u, y, v].map(q => q.toFixed(1))} is out of its size`); }
});
assert.ok(tris < 20000, `${tris} triangles`);

// in the game: one mesh with the piers, filled with what is near the player
const scene = new THREE.Scene(), solids = createSolids(); globalThis.__game = { streamer: { collider: { solids } } };
// Count full builds by observing the last field read by house(). Plain
// registration and distance checks only need the first few columns.
const builds = houses.map(() => 0);
const rows = houses.map((row, i) => Object.defineProperty(row.slice(), 8, {
  get() { builds[i]++; return row[8]; }
}));
globalThis.fetch = async () => ({ json: async () => ({ houses: rows }) });
const pack = createPack({ THREE, scene, material: new THREE.MeshBasicMaterial(), name: 'pack' }), m = createFloatHouses({ assetUrl: p => p, pack }); await new Promise(r => setTimeout(r, 50));
assert.equal(pack.parts.length, houses.length);
assert.ok(builds.every(n => !n), 'loading the river must not construct every house');
const wave = houses.find(h => h[7] === 'wave'), P = { x: wave[0], y: 5, z: wave[1] - 60 }, step = P => { for (let k = 0; k < houses.length + 2; k++) pack.update(P); m.update(.1, P); };
m.update(.1, P);
assert.ok(solids.top(wave[0], wave[1], DECK_Y + 20) > DECK_Y + 10, 'a jump to a roof is safe before the first mesh');
{ const made = () => pack.parts.filter(o => o.a).length; for (let k = 0, was = 0; k < 9; k++, was = made()) { pack.update(P); assert.ok(made() - was < 2, 'one shape a frame'); } } step(P); assert.equal(scene.children.length, 1);
assert.deepEqual(builds, pack.parts.map(o => o.a ? 1 : 0), 'build each house in reach once, even after a jump');
const near = houses.filter(h => hypot(h[0] - P.x, h[1] - P.z) < REACH), count = () => pack.mesh.geometry.index.count / 3, want = near.reduce((s, h) => s + house(h).G.i.length / 3, 0); assert.equal(count(), want); assert.ok(want < tris / 2, 'only a stretch is drawn');
{ const g = pack.mesh.geometry; pack.mesh.onBeforeShadow(); const n = g.drawRange.count / 3; assert.ok(n > 500 && n < 3000, `${n} triangles in the shadow`); pack.mesh.onAfterShadow(); assert.equal(g.drawRange.count, Infinity); }
assert.ok(pack.mesh.castShadow && pack.mesh.visible && [...pack.mesh.geometry.attributes.position.array].every(Number.isFinite)); { const n = pack.mesh.geometry.attributes.position.count; assert.ok(pack.mesh.geometry.index.array.every(i => i < n)); }
// rails and the like come in from near, and a fill keeps them while the player only wavers at the edge
{ const g = pack.mesh.geometry; pack.add({ x: P.x, z: P.z, reach: NEAR, G: house(wave).G }); { const far = pack.parts.filter(o => o.make && hypot(o.x - P.x, o.z - P.z) > REACH * 1.1 + 300); assert.ok(far.length && far.every(o => !o.a) && pack.parts.every(o => !o.on || o.a), 'shapes out of reach are let go'); } step(P); const full = count(); assert.ok(full > want && pack.mesh.geometry !== g); step({ ...P, x: P.x + NEAR * 1.05 }); assert.ok(count() >= full * .9); step({ ...P, x: P.x + NEAR * 1.2 }); assert.ok(count() < full); step(P); }
{ assert.ok(solids.top(wave[0], wave[1], DECK_Y + 20) > DECK_Y + 10, 'the roof is solid'); const [x, z, ux, uz, , b] = wave, q = { x: x - uz * (b + .1), y: DECK_Y, z: z + ux * (b + .1) }, w = { ...q }; solids.push(q, .3, DECK_Y + .45, DECK_Y, {}); assert.ok(hypot(q.x - w.x, q.z - w.z) > .2, 'the wall pushes back'); }
step({ x: 0, y: 40, z: -9000 }); assert.ok(!pack.mesh.visible, 'nothing is drawn far from the river'); assert.equal(solids.top(wave[0], wave[1], DECK_Y + 20) > DECK_Y, false, 'the walls are taken away'); m.dispose(); pack.dispose(); assert.equal(scene.children.length, 0);
// A jump can evict a source before the replacement mesh is ready. Draw
// the old combined mesh intact until both incoming houses are built.
{
  class BufferAttribute extends THREE.BufferAttribute {
    constructor(...args) { super(...args); this._a = this.array; } // bundled Three.js
  }
  const batch = createPack({ THREE: { ...THREE, BufferAttribute }, scene, material: new THREE.MeshBasicMaterial(), name: 'crossing' });
  const source = house(wave).G, make = () => source;
  const drops = [0, 0, 0];
  [0, 1000, 1010].forEach((x, i) => batch.add({ x, z: 0, reach: NEAR, make, cast: 10, release() { drops[i]++; } }));
  const move = x => batch.update({ x, y: 5, z: 0 });
  const buffers = g => [...Object.values(g.attributes), g.index].map(a => a.array);
  const released = a => { if (ArrayBuffer.prototype.transfer) assert.ok(a.every(v => !v.byteLength)); };
  move(0); move(0);
  const mesh = batch.mesh, first = mesh.geometry, part = batch.parts[0];
  const copies = [...part.a, part.i], arrays = buffers(first);
  let disposed = 0;
  first.addEventListener('dispose', () => {
    assert.notEqual(mesh.geometry, first);
    released(arrays);
    disposed++;
  });
  move(1000); move(1000);
  assert.equal(mesh.geometry, first);
  released(copies);
  assert.deepEqual(drops, [1, 0, 0]);
  assert.ok(arrays.every(v => v.byteLength > 0));
  move(1000);
  assert.equal(disposed, 1);
  assert.equal(mesh.geometry.index.count, 2 * source.i.length);
  assert.ok(mesh.castShadow && mesh.visible);
  const pair = buffers(mesh.geometry);
  move(0); move(0);
  released(pair);
  assert.deepEqual(mesh.geometry.index.array, new Uint32Array(source.i));
  const last = buffers(mesh.geometry), active = [...part.a, part.i];
  batch.dispose();
  released(last); released(active);
  assert.deepEqual(drops, [2, 1, 1]);
  assert.equal(scene.children.length, 0);
  mesh.material.dispose();
}
// What a house hides (src/horizon.js, through collider.extra) lies behind closed walls: every level line of sight through the outline meets a drawn face
{
  let walls = 0, rays = 0; const open = [];
  // the buildings of the river bus piers too, placed as in han-water.js
  const bus = piers.flatMap(p => { const b = p.hw + 2.5, h = pierHouse(p, b); if (!h) return []; const side = Math.sign((p.c[0] - p.shore[0]) * -p.u[1] + (p.c[1] - p.shore[1]) * p.u[0]) || 1, G = kit(0); addKit(G, p, buildHouse(h), side, DECK_Y); return [[p.c[0], p.c[1], , , , , , p.name, G, pierScreen({ x: p.c[0], z: p.c[1], ux: p.u[0], uz: p.u[1], side, top: DECK_Y, house: h })]]; });
  assert.ok(bus.length >= 7);
  for (const row of [...houses, ...bus]) {
    const { G, solids } = row[8] instanceof Object ? { G: row[8] } : house(row), T = G.i, P = G.p;
    for (const w of row[9] || screens(row, solids)) {
      walls++; const n = w.pts.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += w.pts[2 * i] / n; cz += w.pts[2 * i + 1] / n; }
      for (let a = 0; a < 16; a++) for (const f of [0, .25, .5, .75, 1]) for (const q of [0, .6, -.6]) {
        const s = Math.sin(a * Math.PI / 8 + .1), c = Math.cos(a * Math.PI / 8 + .1), i = a % n, x = cx + (w.pts[2 * i] - cx) * Math.abs(q), z = cz + (w.pts[2 * i + 1] - cz) * Math.abs(q), y = w.low + .25 + (w.top - w.low - .3) * f; /* the pontoon covers the lowest part */ let hit = false;
        for (let k = 0; k < T.length && !hit; k += 3) { // the line through (x, y, z) along (s, 0, c), all the way
          const v = [0, 1, 2].map(m => { const o = 3 * T[k + m], dx = P[o] - x, dz = P[o + 2] - z; return [dx * c - dz * s, P[o + 1] - y]; }), e = (A, B) => A[0] * B[1] - A[1] * B[0], g = [e(v[0], v[1]), e(v[1], v[2]), e(v[2], v[0])]; hit = g.every(m => m >= -1e-9) || g.every(m => m <= 1e-9);
        }
        rays++; if (!hit) open.push(`${row[7]} at ${row[0]}, ${row[1]}, ${(y - w.low).toFixed(1)} m`);
      }
    }
  }
  assert.ok(walls > 40, walls + ' closed rooms'); assert.deepEqual([...new Set(open)], [], `${open.length} of ${rays} lines of sight pass through a wall that hides`);
}
console.log(`[PASS] ${houses.length} floating buildings, ${Object.keys(STYLES).length} kinds, ${tris} triangles, ${floats.length} pontoons`);
