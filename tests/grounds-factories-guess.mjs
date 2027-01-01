// Guessed car parks keep off the things of a factory yard and the lane before them: the open ground of block-yards.js with and without them
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { unpack, pack } from '../public/grounds/factories/format.js';
import { ringOf } from '../public/grounds/factories/real.js';
import { make } from '../public/props/block-yards.js';
import * as props from '../src/street-props.js';

const [TX, TZ] = [97, 129];
const [X, Z] = [TX * 500 + 250, TZ * 500 + 250];
const slab = (x, z, a, b) => ({ k: 6, top: 14, x0: x - a, x1: x + a, z0: z - b, z1: z + b, pts: [x - a, z - b, x + a, z - b, x + a, z + b, x - a, z + b] });
const coll = [slab(X, Z - 60, 70, 8), slab(X, Z + 60, 70, 8), slab(X - 90, Z, 8, 60), slab(X + 90, Z, 8, 60)];
const bAt = (x, z) => coll.filter(b => x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4);
const yards = make({ THREE, ...props });
const ctx = { tx: TX, tz: TZ, coll, bAt, rd: () => false, H: () => 10, roads: [], lots: true, plazas: true, mk: [{ x: X, z: Z, r: 500 }], cover: () => 0 };

const site = unpack([0, 0, ...pack({ kind: 'cars', yaw: 0, look: 1, nx: 7, nz: 2 })], X, Z);
const ring = ringOf(site);
const within = p => p.x > ring[0] && p.x < ring[2] && p.z > ring[1] && p.z < ring[5];
const on = items => items.filter(within).length;
const [before, after] = [yards.place(ctx), yards.place({ ...ctx, plots: [ring] })].map(out => out.items || out);
assert(on(before) > 0, 'without the yard something is guessed there');
assert.equal(on(after), 0);
assert(after.length > 0, 'the rest of the open ground keeps its guess');
console.log(`[PASS] ${on(before)} guessed things where finished cars stand -> 0, ${after.length} beside them`);
