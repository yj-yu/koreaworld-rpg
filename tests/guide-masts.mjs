// Guide signs of ordinary Seoul streets hang from one post on the right, as in Seoul's guidance. Expressways keep their portals.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

execFileSync(process.execPath, ['scripts/build-guide-masts.mjs', '--check-list']); // --check builds the drawn ground of every sign again (several minutes)
const { m, p: plain } = JSON.parse(readFileSync('public/data/guide-masts.json'));
assert.ok(m.length / 8 > 1000 && m.length % 8 === 0 && plain.length % 3 === 0);
const post = (x, z) => { for (let i = 0; i < m.length; i += 8) if (Math.hypot(m[i] / 10 - x, m[i + 1] / 10 - z) < 30) return m.slice(i + 2, i + 8); return null; };
// Jongno, Teheran-ro and three on Euljiro: divided avenues, where a portal stood over each carriageway.
for (const [x, z, both] of [[1071.7, -425.9, 1], [5496, 7186.7, 0], [630.3, 46.5, 1], [898.4, 29.7, 0], [1484.6, -4.1, 0]]) {
  const q = post(x, z);
  assert.ok(q && !!q[0] === !!both && q[3] > 0, `one-post sign at ${x},${z}`);
}
for (let i = 0; i < m.length; i += 8) {
  assert.ok(m[i + 2] || m[i + 5]);
  for (const j of [i + 2, i + 5]) assert.ok(m[j] >= 0 && m[j] < 400 && Math.abs(m[j + 1]) <= 180 && Math.abs(m[j + 2]) <= 150, `post ${m.slice(i, i + 8)}`);
}

const atlas = { glyph: c => (c === ' ' ? null : 1), adv: () => .8, uv: (t, o) => { o[0] = o[1] = 0; o[2] = o[3] = 1; return o; }, solidUv: o => { o[0] = o[1] = .5; return o; }, flush() {} };
const mat = new THREE.MeshBasicMaterial();
// places north (ahead), west, east and south of a sign at the origin
const D = [['북', 'N', 0, 0, 3, 0, -3000], ['서', 'W', 0, 0, 3, -3000, 0], ['동', 'E', 0, 0, 3, 3000, 0], ['남', 'S', 0, 0, 3, 0, 3000]];
const make = (await import('../public/app-ext/guide-signs.js')).default;
const kit = make({ THREE, masts: { m: [0, 0, 105, 0, 0, 0, 0, 0, 1000, 0, 105, 0, 0, 105, 0, 0, 2000, 0, 120, 30, 20, 0, 0, 0], p: [3000, 0, 1, 4000, 0, 2] }, getSignAtlas: () => atlas, getSignMaterial: () => mat, J: { 'data/guide-sign-dests.json': async () => ({ json: async () => D.map(d => d.slice(0, 5)) }) } });
const host = new THREE.Group();
let n = 0;
const signs = kit.createGuideSigns(() => host, () => D[n >> 1 & 3][5], () => D[n++ >> 1 & 3][6]);
await new Promise(r => setTimeout(r, 5));

const row = (x, sx = 1) => [7, x, 0, 0, 0, sx], info = r => ({ x: r[1], y: r[2], z: r[3], yaw: r[4], sx: r[5], mount: signs.fit(r) });
assert.equal(signs.fit(row(50)), null, 'a sign that is not listed stays a portal');
assert.equal(signs.fit(row(0)).posts.length, 1);

// Traffic that sees the face +z drives towards -z. Its right is +x, so the post stands at +x and the board hangs back over the lanes.
const [p] = kit.postsOf(info(row(0)));
assert.deepEqual([p.x, p.z, p.nz], [10.5, 0, 1]);
const two = kit.postsOf(info(row(100)));
assert.deepEqual(two.map(q => q.x), [110.5, 89.5]);
// A post beside the free spot: 12 m to the driver's right, 3 m towards the traffic, 20 cm up.
const [moved] = kit.postsOf(info(row(200)));
assert.deepEqual([moved.x, moved.y, moved.z], [212, .2, 3]);

const obstacles = [];
signs.update([info(row(0))], obstacles);
assert.equal(obstacles.length, 1);
assert.ok(obstacles[0].x1 - obstacles[0].x0 < 1, 'only the post is solid');
const mesh = host.children[0], P = mesh.geometry.attributes.position.array;
assert.ok(signs.mounted && mesh.geometry.index.count / 3 < 200);
let low = Infinity, left = Infinity;
for (let i = 0; i < P.length; i += 3) { left = Math.min(left, P[i]); if (P[i] < 9.5) low = Math.min(low, P[i + 1]); }
assert.ok(low > 5, 'five metres clear above the lanes: ' + low);
assert.ok(left > 0, 'the board stays on its own side of the street');
assert.equal(mesh.geometry.attributes.color.count, P.length / 3);
assert.ok(mesh.geometry.attributes.color.array.every(Number.isFinite));

// A narrow street gets a smaller board.
assert.ok(kit.postsOf({ ...info(row(0)), sx: .5 })[0].k < 1);
// A portal keeps its towers and gets the same sheeting on both sides of its two boards, facing outwards.
signs.update([info(row(50))], []);
assert.equal(signs.mounted, false);
const { position: Q, normal: Nn, color: Cc, aSgEm: Em } = host.children[0].geometry.attributes;
let green = 0;
for (let i = 0; i < Q.count; i++) if (Cc.getY(i) > .1 && Cc.getX(i) < .1) { green++; assert.equal(Math.sign(Nn.getZ(i)), Math.sign(Q.getZ(i))); assert.ok(Math.abs(Em.getX(i) - .7) < 1e-6); }
assert.equal(green, 16);
// Over a one-way carriageway only the side that drivers see is lettered. The back is bare metal and has no names.
for (const [x, side] of [[300, 1], [400, -1]]) {
  signs.update([info(row(x))], []);
  const { position: q, color: c, aSgEm: e } = host.children[0].geometry.attributes;
  let front = 0, back = 0;
  for (let i = 0; i < q.count; i++) if (Math.sign(q.getZ(i)) === side) front++; else { back++; assert.equal(e.getX(i), 0); assert.ok(c.getX(i) > .3); }
  assert.ok(front > back && back === 32, `front ${front} back ${back}`);
}
signs.update([], []);
assert.equal(signs.mounted, false);
signs.dispose();
assert.equal(host.children.length, 0);
console.log('guide-masts ok', m.length / 8, 'signs');
