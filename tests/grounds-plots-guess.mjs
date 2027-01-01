// Guessed car parks keep off the beds and lawns of the map: rings of the sites, and the open ground of block-yards.js with and without them.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { encodeTile } from '../public/grounds/format.js';
import { encode } from '../public/grounds/plots/format.js';
import { plotRings, ringOf } from '../public/grounds/plots/real.js';
import { make } from '../public/props/block-yards.js';
import * as props from '../src/street-props.js';

const near = (a, b) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < .11, `${a} and ${b}`));
near(ringOf({ x: 100, z: 50, yaw: 0, long: 20, wide: 6 }), [90, 47, 110, 47, 110, 53, 90, 53]);
near(ringOf({ x: 100, z: 50, yaw: Math.PI / 2, long: 20, wide: 6 }), [97, 60, 97, 40, 103, 40, 103, 60]);

const [TX, TZ] = [97, 129];
const [X, Z] = [TX * 500 + 250, TZ * 500 + 250]; // in tile 3, 4 of the land
const sites = [
  { kind: 'lawn', x: X, z: Z, ring: [[X - 60, Z - 30], [X + 60, Z - 30], [X + 60, Z + 30], [X - 60, Z + 30]] },
  { kind: 'bench', x: X, z: Z + 100 },
];
const tile = encodeTile(sites.map(s => [(s.x - 48000) * 10, (s.z - 64000) * 10, ...encode(s)]));
const real = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, json: async () => ({ groups: { plots: [3, 4] } }), arrayBuffer: async () => tile.slice().buffer });
const wait = plotRings({ tx: TX, tz: TZ });
let step;
for (let i = 0; !(step = wait.next()).done; i++) {
  assert(i < 50, 'the wait ends');
  await new Promise(r => setTimeout(r, 2));
}
globalThis.fetch = real;
const plots = step.value;
assert.equal(plots.length, 1, 'a bench takes no ground');
near(plots[0], [X - 60, Z - 30, X + 60, Z - 30, X + 60, Z + 30, X - 60, Z + 30]);

// a paved yard between four blocks
const slab = (x, z, a, b) => ({ k: 0, top: 14, x0: x - a, x1: x + a, z0: z - b, z1: z + b, pts: [x - a, z - b, x + a, z - b, x + a, z + b, x - a, z + b] });
const coll = [slab(X, Z - 60, 70, 8), slab(X, Z + 60, 70, 8), slab(X - 90, Z, 8, 60), slab(X + 90, Z, 8, 60)];
const bAt = (x, z) => coll.filter(b => x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4);
const yards = make({ THREE, ...props });
const ctx = { tx: TX, tz: TZ, coll, bAt, rd: () => false, H: () => 10, roads: [], lots: true, plazas: true, mk: [{ x: X, z: Z, r: 500 }], cover: () => 0 };
const on = items => items.filter(p => Math.abs(p.x - X) < 60 && Math.abs(p.z - Z) < 30).length;
const [before, after] = [yards.place(ctx), yards.place({ ...ctx, plots })].map(out => on(out.items || out));
assert(before > 0, 'without the map something is guessed there');
assert.equal(after, 0, `${after} of ${before} things still stand on the lawn`);
console.log(`[PASS] ${before} guessed things on the lawn of a garden -> ${after}`);
