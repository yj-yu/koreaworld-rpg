// Granite paving, channel and street furniture of Jeonju Hanok Village (public/props-ext/jeonju-streets.js): lines on the map, the built
// mesh against a sloping ground, its cost, and that everything looks outward. Run: node tests/jeonju-streets.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createJeonju, dry, MID, SHOW, TILES } from '../public/props-ext/jeonju-streets.js';
import { EUNHAENG, lineDist, TAEJO } from '../public/props/jeonju-lines.js';

const V = JSON.parse(readFileSync(new URL('../data/palaces/jeonju/village.json', import.meta.url)));
for (const [n, line] of [['태조로', TAEJO], ['은행로', EUNHAENG]]) for (const [x, z] of line) assert.ok(V.streets.some(s => s.n === n && s.p.some(p => Math.hypot(p[0] - x, p[1] - z) < .2)), n + ' ' + x);
for (const [x, z] of [...TAEJO, ...EUNHAENG]) assert.ok(TILES.some(([a, b]) => Math.floor(x / 500) === a && Math.floor(z / 500) === b) && Math.hypot(x - MID[0], z - MID[1]) < 340);
assert.ok(SHOW < 600 && dry(1) && dry(12) && !dry(7));

const ground = (x, z) => 40 + (x - MID[0]) * .02 + (z - MID[1]) * .01, extra = [];
const ways = V.streets.map(s => ({ c: { primary: 1, secondary: 2, tertiary: 3 }[s.c] || 5, w: s.w, pts: s.p }));
const tile = w => TILES.findIndex(([a, b]) => Math.floor(w.pts[0][0] / 500) === a && Math.floor(w.pts[0][1] / 500) === b);
globalThis.__game = { heightAt: ground, streamer: { isChunkLoaded: () => true, roadsOfChunk: (a, b) => ways.filter(w => tile(w) === TILES.findIndex(t => t[0] === a && t[1] === b)), collider: { extra, hasRoad: () => true, byChunk: new Map(), roadAt: ground, hits: () => false } } };
const J = createJeonju({ THREE }, new THREE.Scene()), job = J.build(); let r, steps = 0, worst = 0; do { const t = performance.now(); r = job.next(); if (steps++ > 40) worst = Math.max(worst, performance.now() - t); } while (!r.done);
const { geo, solids, stats } = r.value; J.dispose(); console.log(stats, solids.length, 'solids, longest step', worst.toFixed(1), 'ms');
assert.ok(stats.tris < 19000, 'triangles ' + stats.tris); assert.ok(stats.channel > 350 && stats.paved > 1100);
assert.ok(stats.planters > 12 && stats.benches > 6 && stats.rails > 3);
const P = geo.attributes.position, N = geo.attributes.normal, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3(); let bad = 0;
for (let i = 0; i < geo.index.count; i += 3) {
  const [a, b, c] = [0, 1, 2].map(k => geo.index.getX(i + k)); A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b).sub(A); C.fromBufferAttribute(P, c).sub(A); M.fromBufferAttribute(N, a);
  if (B.cross(C).dot(M) < -1e-3) bad++;
  const h = A.y - ground(A.x, A.z); assert.ok(h > -.4 && h < 1.9, 'height ' + h);
}
assert.equal(bad, 0, bad + ' faces look inward');
// a drawn road that ends 3.3 m from the middle, 12 cm above the ground beside it: the channel moves in and stays whole
const off = (x, z) => Math.min(lineDist(TAEJO, x, z), lineDist(EUNHAENG, x, z));
Object.assign(globalThis.__game.streamer.collider, { roadAt: (x, z) => ground(x, z) + (off(x, z) < 3.3 ? .12 : 0) });
const N2 = createJeonju({ THREE }, new THREE.Scene()), j2 = N2.build(); do r = j2.next(); while (!r.done); N2.dispose();
assert.ok(r.value.stats.channel > 350, 'channel on a narrow road ' + r.value.stats.channel);
console.log('PASS jeonju streets');
