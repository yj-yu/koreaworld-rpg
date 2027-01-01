// The guessed school yards and car parks outside Seoul (public/props/school-yards.js, block-yards.js) leave the real pitches free
import { yardsFromMesh } from '../public/traffic-ext/school-runs.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const SY = (await import('../public/props/school-yards.js')).make(L);
const BY = (await import('../public/props/block-yards.js')).make(L);

// a chunk far from any place that the layers know, level, without roads
const [TX, TZ] = [500, 100];
const [X, Z] = [TX * 500, TZ * 500];
const block = (x, z, long, wide, k, h) => {
  const pts = new Float32Array([x - long / 2, z - wide / 2, x + long / 2, z - wide / 2, x + long / 2, z + wide / 2, x - long / 2, z + wide / 2]);
  return { pts, x0: pts[0], z0: pts[1], x1: pts[2], z1: pts[5], top: h, k };
};
const bare = { tx: TX, tz: TZ, rd: () => null, H: () => 0 };
const around = list => (x, z) => list.filter(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
const ring = (x, z, long, wide) => [x - long / 2, z - wide / 2, x + long / 2, z - wide / 2, x + long / 2, z + wide / 2, x - long / 2, z + wide / 2];
const within = (it, [x0, z0, x1, , , z1], edge = 0) => it.x > x0 - edge && it.x < x1 + edge && it.z > z0 - edge && it.z < z1 + edge;

// ---- a school with a yard to its south ----
const school = [block(X + 250, Z + 200, 60, 12, 4, 15)];
const ask = taken => {
  const items = SY.place({ ...bare, coll: school, bAt: around(school), taken });
  return { items, yards: SY.placeSteps.yards, clocks: items.filter(i => i.t === 1).length };
};
const plain = ask([]);
assert.equal(plain.yards.length, 1, 'without a real pitch a yard is guessed');
assert.deepEqual(ask(undefined).items, plain.items);
const yard = plain.yards[0];
const real = ring(yard.cx, yard.cz + 4, 90, 50);
const kept = ask([real]);
assert.equal(kept.yards.length, 0, 'none on or beside a real one');
assert(kept.items.length > 20 && kept.clocks === 1, 'the school keeps its front and clock');
assert(!kept.items.some(it => within(it, real)), 'nothing is guessed on the real pitch');
// parents still drive to a school whose yard is a mapped one
const named = kept.items.filter(it => it.t === 2).map(it => it.yard);
assert.equal(named.length, 1);
assert(Math.hypot(named[0].x - yard.cx, named[0].z - yard.cz - 4) < .1 && Math.hypot(named[0].ux, named[0].uz) > .999);
assert.deepEqual([named[0].Lx, named[0].D].map(Math.round).sort(), [50, 90]);
const mesh = { isInstancedMesh: true, count: 0, instanceMatrix: { array: [] }, userData: { realYards: named } };
assert.deepEqual(yardsFromMesh(mesh), named);
const court = ring(yard.cx, yard.cz, 28, 15);
const moved = ask([court]);
for (const y of moved.yards) assert(Math.abs(y.cz - yard.cz) > (y.D + 15) / 2, 'a yard beside a single court keeps clear of it');

// ---- a car park between houses ----
// walls all round, so that the ground between them is one block of a town
const houses = Array.from({ length: 5 }, (_, i) => 170 + i * 40).flatMap(t => [[t, 170], [t, 330], [170, t], [330, t]]).map(([x, z]) => block(X + x, Z + z, 38, 38, 1, 12));
const lot = taken => {
  const items = BY.place({ ...bare, coll: houses, bAt: around(houses), cover: () => 0, taken });
  return { items, stalls: BY.placeSteps.last.stalls };
};
const before = lot([]);
const { x, z } = before.stalls[Math.floor(before.stalls.length / 2)];
const pitch = ring(x, z, 40, 25);
assert(before.stalls.some(s => within(s, pitch)));
const after = lot([pitch]);
assert(after.stalls.length > 0, 'the rest of the ground stays a car park');
assert(!after.stalls.some(s => within(s, pitch, 1)), 'no bay on the pitch');
assert(!after.items.some(i => within(i, pitch)), 'nor anything else');
console.log(`[OK] school yard and car park leave the pitches free (${before.stalls.length} bays, ${after.stalls.length} beside the pitch)`);
process.exit(0);
