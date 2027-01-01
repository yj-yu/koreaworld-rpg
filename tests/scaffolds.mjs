// Scaffolding on buildings under repair (public/props-ext/scaffolds.js): which walls carry one and what stands there
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { FACE } from '../public/props-ext/facade-relief.js';
import { BAY, createScaffolds, HIGH, INNER, LOW, NETS, OUTER, picked, REACH, scaffoldBoxes, seedOf, SHARE, stretches } from '../public/props-ext/scaffolds.js';

// the hash picks its share of plain houses and nothing else
const house = (i, more) => ({ pts: [0, 0, 12, 0, 12, 10, 0, 10], x0: i * 17, x1: i * 17 + 12, z0: i % 91 * 13, z1: i % 91 * 13 + 10, k: 2, ...more });
let n = 0;
for (let i = 0; i < 20000; i++) { const b = house(i); if (picked(b, 12, seedOf(b))) n++; }
assert.ok(Math.abs(n / 20000 - SHARE) < .012, `share ${n / 20000}`);
const one = Array.from({ length: 200 }, (_, i) => house(i)).find(b => picked(b, 12, seedOf(b))), seed = seedOf(one);
assert.ok(picked({ ...one }, 12, seed), 'the same house every time');
for (const [more, h, why] of [[{ k: 1 }, 12, 'apartment tower'], [{ k: 5 }, 12, 'church'], [{ k: 7 }, 12, 'public office'], [{ gw: 1 }, 12, 'hanok'], [{ ridge: [1] }, 12, 'tiled roof'], [{ pil: true }, 12, 'parking under the house'], [{}, LOW - .1, 'low house'], [{}, HIGH + .1, 'tall building']])
  assert.ok(!picked({ ...one, ...more }, h, seed), why);

// a 12 x 10 m house, a street on its south side at z 13 to 19
const P = [0, 0, 12, 0, 12, 10, 0, 10], street = (x, z, nx, nz) => nz > .9, yes = () => true;
for (const Q of [P, [0, 0, 0, 10, 12, 10, 12, 0]]) {
  const S = stretches(Q, 1, yes, yes, street);
  assert.equal(S.length, 1, 'only the street wall');
  const [x, z, nx, nz, l] = S[0];
  assert.ok(Math.abs(x - 6) < .01 && z === 10 && Math.abs(nx) < 1e-9 && nz === 1 && l > 11.5 && l < 12, 'before the whole street wall');
}
assert.equal(stretches(P, 1, () => false, yes, street).length, 0, 'not on a shop front or a modelled wall');
assert.equal(stretches(P, 1, yes, () => false, street).length, 0, 'not on a carriageway');
// a pole at x 4: the longer side of it
const [side] = stretches(P, 1, yes, x => Math.abs(x - 4) > 1, street);
assert.ok(side[0] - side[4] / 2 > 4.9 && side[0] + side[4] / 2 < 12, 'clear of the pole');
assert.equal(stretches(P, 1, yes, x => Math.abs(x - 6) > 1.5, street).length, 0, 'both rests are too short');
assert.ok(Array.from({ length: 40 }, (_, i) => stretches(P, i, yes, yes, yes).length).every((c, _, a) => c <= 2 && a.includes(1) && a.includes(2)), 'one or two walls');

// boxes: in front of the wall, inside the reach, on the ground, over the roof, and none that box-surface.js would take for something else
const kinds = new Set();
for (let s = 0; s < 120; s++) for (const [l, h, fall] of [[5.4, 8.5, 0], [11.9, 14.2, .06], [16.5, 21, -.05]]) {
  const ground = x => -Math.abs(fall) * l / 2 + fall * x, B = scaffoldBoxes(l, h, ground, s * 977, 1.1), over = scaffoldBoxes(l, h, ground, s * 977, 0), near = B.filter(b => b[10] !== 3), far = B.filter(b => !b[10] || b[10] === 3);
  assert.ok(near.length <= 225 && far.length <= 85 && far.length < near.length * .55, `${near.length} boxes close by, ${far.length} far off`);
  assert.ok(B.every(b => b.every((v, i) => i === 6 ? v.every(c => c >= 0 && c <= 1) : Number.isFinite(v)) && b[3] > 0 && b[4] > 0 && b[5] > 0));
  assert.ok(Math.max(...B.map(b => b[1] + b[4] / 2)) > h + .8, 'rail over the roof edge');
  for (const [x, y, z, sx, sy, sz, , rx] of over) {
    assert.ok(z - sz / 2 > -.05 && z + sz / 2 < REACH + .16, 'between the wall and the reach');
    assert.ok(Math.abs(x) < l / 2 + .2);
    assert.ok(!(sx > .3 && Math.abs(sx - sy) < .003 && sz < .03), 'no net drawn as a fan');
    for (const t of [.0451, .0401, .0261]) assert.ok(Math.abs(sy - t) > .0002, 'no platform drawn as food');
    if (!rx && y - sy / 2 < -1) assert.fail('sunk in the ground');
  }
  const posts = over.filter(b => b[4] > 5 && b[3] < .05 && Math.abs(b[2] - OUTER) < .05).map(b => b[0]);
  assert.ok(posts.length >= 4 && posts.slice(1).every((x, i) => x - posts[i] < 1.86 && x - posts[i] > BAY * .6), 'bays of about 1.8 m');
  kinds.add(over.some(b => Math.abs(b[5] - .1007) < 1e-6) ? 'legs' : 'fence');
}
assert.equal(kinds.size, 2, 'fences and open legs');
assert.ok(NETS.every(c => Math.max(...c) < .5) && INNER >= .3 && OUTER <= .9);

// in a small town: drawn in the shared pool, solid from the wall to the outer row, and nothing on houses with a shop
const run = async (shops, kindAt) => {
  globalThis.requestAnimationFrame ||= f => setTimeout(f, 0); globalThis.cancelAnimationFrame ||= clearTimeout;
  const scene = new THREE.Scene(), coll = new ChunkCollider(), own = [], F = [];
  for (let i = 0; i < 120; i++) {
    const x = i % 12 * 40 + 5, z = Math.floor(i / 12) * 40 + 5, pts = [x, z, x + 12, z, x + 12, z + 10, x, z + 10];
    own.push({ pts, x0: x, z0: z, x1: x + 12, z1: z + 10, top: 12, k: 2 });
    for (let e = 0; e < 4; e++) { const f = new Array(FACE).fill(0), j = (e + 1) % 4; f.splice(0, 6, pts[e * 2], pts[e * 2 + 1], pts[j * 2], pts[j * 2 + 1], 0, 12); f[10] = .3; F.push(...f); }
  }
  coll.byChunk.set('0,0', own); coll.kindAt = kindAt; coll.sidewalkAt = () => -Infinity; coll.warmAt = () => true;
  globalThis.__game = { st: { pos: { x: 240, z: 200 } }, heightAt: () => 0, scene, streamer: { collider: coll, committedCount: 1, shopsAt: async () => shops(own), root: new THREE.Group() } };
  const wall = createScaffolds({ THREE }, scene, { faces: k => k === '0,0' ? F : null });
  for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 100));
  const s = scene.userData.scaffolds, out = { boxes: s.boxes, list: s.list.flatMap(q => q[1].W), extra: coll.extra.slice() };
  wall.dispose();
  assert.equal(coll.extra.length, 0, 'collision goes with it');
  assert.equal(scene.userData.boxPool, undefined);
  return out;
};
const lane = (x, z) => z % 40 > 18 && z % 40 < 24 ? 1 : 0, made = await run(() => [], lane);
assert.ok(made.boxes > 60 && made.boxes <= 250 && made.list.length >= 3, `${made.boxes} boxes, ${made.list.length} walls`);
for (const w of made.list) for (const t of [-1, 0, 1]) for (const d of [.1, REACH]) assert.equal(lane(w.x + Math.cos(w.yaw) * t * w.l / 2 + Math.sin(w.yaw) * d, w.z - Math.sin(w.yaw) * t * w.l / 2 + Math.cos(w.yaw) * d), 0, 'off the lane');
assert.ok(made.extra.length > 0 && made.extra.every(b => b.scaffold && b.top > 12 && (b.x1 - b.x0 < 1.1 || b.z1 - b.z0 < 1.1)));
assert.equal((await run(own => own.map(b => [b.x0 + 6, b.z0 + 5, 0, 0, 'shop']), lane)).list.length, 0, 'none before a real shop');
assert.equal((await run(() => [], () => 1)).list.length, 0, 'none on a carriageway');
console.log('[PASS] scaffolds');
process.exit(0);
