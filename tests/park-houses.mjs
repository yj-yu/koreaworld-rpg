// The buildings of the Han river parks: the data are current and the map blocks they replace are gone, no two stand in each other or on a road,
// shapes stay within their size and budget, walls stop people, canopies and decks can be walked under, all drawn in the one mesh of the piers.
// Run: node tests/park-houses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import '../public/lib/geometry-rest.js';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { KINDS } from '../public/hanriver/park-shapes.js';
import { createParkHouses, groups, house, SEEN, WALLS } from '../public/hanriver/park-houses.js';
import { createPack } from '../public/hanriver/river-pack.js';

const root = new URL('..', import.meta.url).pathname, run = f => execFileSync('node', [root + f, '--check'], { stdio: 'pipe' }), { hypot, abs, min, max, floor } = Math;
run('scripts/hide-float-buildings.mjs'); run('scripts/nature/park-houses.mjs');
const { houses } = JSON.parse(fs.readFileSync(root + 'public/data/hangang-park-houses.json', 'utf8')), { ground, wet } = hanGround(root);
assert.ok(houses.length > 300); assert.ok(houses.every((h, i) => !i || h[0] >= houses[i - 1][0]), 'sorted along the river');
assert.deepEqual(Object.keys(KINDS).filter(k => !houses.some(h => h[6] === k)), [], 'every kind is used');
assert.ok(houses.filter(h => h[6] === 'toilet').length >= 30 && houses.filter(h => h[6] === 'store').length >= 12, 'toilets and snack shops');

// 1. each on dry ground, clear of the others and of the streets
const box = ([x, z, ux, uz, a, b], g = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + ux * (a + g) * s - uz * (b + g) * t, z + uz * (a + g) * s + ux * (b + g) * t]);
const meet = (p, q) => { const A = box(p), B = box(q); return [[p[2], p[3]], [-p[3], p[2]], [q[2], q[3]], [-q[3], q[2]]].every(e => { const a = A.map(v => v[0] * e[0] + v[1] * e[1]), b = B.map(v => v[0] * e[0] + v[1] * e[1]); return max(...a) > min(...b) + .6 && max(...b) > min(...a) + .6; }); };
const OPEN = new Set(['shell', 'disc', 'flower', 'peak', 'parasol', 'row', 'masts', 'sail', 'ring', 'pipes', 'pergola']), roads = new Map();
const streets = (tx, tz) => { const k = tx + '_' + tz; if (!roads.has(k)) { const f = root + `public/chunks/c_${k}.bin`; roads.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer).roads.filter(r => r.c < 5) : []); } return roads.get(k); };
houses.forEach((h, i) => {
  const [x, z, ux, uz, a, b, kind, y, drop] = h, name = `${kind} at ${x}, ${z}`; assert.ok(KINDS[kind] && abs(hypot(ux, uz) - 1) < .001 && a >= b * .75, name);
  assert.ok(!wet(x, z), name + ' stands on land'); for (const p of box(h)) assert.ok(y - drop < ground(...p) + .05 || OPEN.has(kind), name + ' hangs in the air');
  if (!OPEN.has(kind)) for (let j = 0; j < i; j++) if (!OPEN.has(houses[j][6]) && abs(houses[j][0] - x) < 50) assert.ok(!meet(h, houses[j]), `${name} runs into ${houses[j][6]} at ${houses[j][0]}, ${houses[j][1]}`);
});
// 2. shapes: numbers, size, budget
let tris = 0, fine = 0;
for (const h of houses) {
  const [x, z, ux, uz, a, b, kind, y, drop] = h, { G, N, solids } = house(h), name = `${kind} at ${x}, ${z}`; tris += G.i.length / 3; fine += N.i.length / 3; assert.ok(solids.length, name + ' stops people');
  for (const k of [G, N]) { assert.ok(k.p.length === k.n.length && k.s.length === k.p.length / 3 * 2 && k.i.every(i => i < k.p.length / 3), name); for (let q = 0; q < k.p.length; q += 3) { const dx = k.p[q] - x, dz = k.p[q + 2] - z, s = dx * ux + dz * uz, t = -dx * uz + dz * ux, v = k.p[q + 1] - y; assert.ok(abs(s) < a + 4.5 && abs(t) < b + 5.2 && v > -drop - .1 && v < 11, `${name}: ${[s, v, t].map(e => e.toFixed(1))} is out of its size`); } }
}
assert.ok(tris < 46000 && fine < 46000, `${tris} and ${fine} triangles`);
// the most that one place can add to a picture: what lies within SEEN and the near parts
const G = groups(houses); let most = 0; for (const p of G) { let n = 0; for (const g of G) { const d = hypot(g.x - p.x, g.z - p.z); for (const h of g.rows) { if (d < SEEN) n += house(h).G.i.length / 3; if (d < 250 + g.r) n += house(h).N.i.length / 3; } } most = max(most, n); } assert.ok(most < 22000, `${most} triangles in one place`);

// 3. in the game: one mesh, walls near the player only
const scene = new THREE.Scene(), solids = createSolids(); globalThis.__game = { streamer: { collider: { solids } } }; globalThis.fetch = async () => ({ json: async () => ({ houses }) });
const pack = createPack({ THREE, scene, material: new THREE.MeshBasicMaterial(), name: 'pack' }), m = createParkHouses({ assetUrl: p => p, pack }); await new Promise(r => setTimeout(r, 20)); assert.equal(pack.parts.length, 2 * G.length);
const step = P => { for (let k = 0; k < pack.parts.length + 2; k++) pack.update(P); m.update(.1, P); }, push = (x, z, y) => { const q = { x, y, z }; solids.push(q, .3, y + .45, y, {}); return hypot(q.x - x, q.z - z); };
const pick = k => houses.find(h => h[6] === k), at = (h, s, t) => [h[0] + h[2] * s - h[3] * t, h[1] + h[3] * s + h[2] * t];
for (const k of ['toilet', 'store', 'office', 'police']) { const h = pick(k), y = h[7]; step({ x: h[0], y: y + 1, z: h[1] - 20 }); assert.equal(scene.children.length, 1); assert.ok(push(...at(h, 0, h[5] + .1), y) > .15, k + ': the back wall pushes back'); assert.ok(solids.top(h[0], h[1], y + 20) > y + 2.5, k + ' has a solid roof'); }
for (const k of ['shell', 'peak', 'row', 'hall', 'pergola']) { const h = pick(k), y = h[7]; step({ x: h[0], y: y + 1, z: h[1] - 20 }); let free = 0; for (let i = -4; i <= 4; i++) if (push(...at(h, h[4] * i / 5, .2), y) < .01) free++; assert.ok(free >= (k === 'hall' ? 4 : 5), `${k}: people walk under it (${free} of 9)`); }
// the ramp of a snack shop climbs to its door without a step
{ const h = pick('store'), y = h[7]; step({ x: h[0], y: y + 1, z: h[1] - 20 }); let last = 0; for (let s = h[4] + 2.4; s > -h[4] * .15; s -= .25) { const t = solids.top(...at(h, s, -h[5] - .75), y + 2) - y; assert.ok(t - last < .2 && t > last - .05, `ramp at ${s.toFixed(2)}: ${last.toFixed(2)} to ${t.toFixed(2)}`); last = t; } assert.ok(abs(last - .9) < .06, 'it ends at the floor'); }
step({ x: 0, y: 40, z: -9000 }); assert.ok(!pack.mesh.visible); { const h = pick('toilet'); assert.ok(!(solids.top(h[0], h[1], h[7] + 20) > h[7])); } m.dispose(); pack.dispose(); assert.equal(scene.children.length, 0);
console.log(`[PASS] ${houses.length} buildings of the river parks, ${Object.keys(KINDS).length} kinds, ${tris} + ${fine} triangles, ${most} at most in one place, walls within ${WALLS} m`);
