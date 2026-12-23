// Guide signs of ordinary Seoul streets hang from one post on the right, as in Seoul's guidance. Expressways keep their portals.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

execFileSync(process.execPath, ['scripts/build-guide-masts.mjs', '--check']);
const masts = JSON.parse(readFileSync('public/data/guide-masts.json')), { m } = masts;
assert.ok(m.length / 3 > 700 && m.length % 3 === 0);

const atlas = { glyph: c => (c === ' ' ? null : 1), adv: () => .8, uv: (t, o) => { o[0] = o[1] = 0; o[2] = o[3] = 1; return o; }, solidUv: o => { o[0] = o[1] = .5; return o; }, flush() {} };
const mat = new THREE.MeshBasicMaterial();
// places north (ahead), west, east and south of a sign at the origin
const D = [['북', 'N', 0, 0, 3, 0, -3000], ['서', 'W', 0, 0, 3, -3000, 0], ['동', 'E', 0, 0, 3, 3000, 0], ['남', 'S', 0, 0, 3, 0, 3000]];
const make = (await import('../public/app-ext/guide-signs.js')).default;
const kit = make({ THREE, masts: { m: [0, 0, 1, 1000, 0, 3] }, getSignAtlas: () => atlas, getSignMaterial: () => mat, J: { 'data/guide-sign-dests.json': async () => ({ json: async () => D.map(d => d.slice(0, 5)) }) } });
const host = new THREE.Group();
let n = 0;
const signs = kit.createGuideSigns(() => host, () => D[n >> 1 & 3][5], () => D[n++ >> 1 & 3][6]);
await new Promise(r => setTimeout(r, 5));

const row = (x, sx = 1) => [7, x, 0, 0, 0, sx], info = r => ({ x: r[1], y: r[2], z: r[3], yaw: r[4], sx: r[5], mount: signs.fit(r) });
assert.equal(signs.fit(row(50)), null, 'a sign that is not listed stays a portal');
assert.equal(signs.fit(row(0)).sides, 1);

// Traffic that sees the face +z drives towards -z. Its right is +x, so the post stands at +x and the board hangs back over the lanes.
const [p] = kit.postsOf(info(row(0)));
assert.deepEqual([p.x, p.z, p.nz], [10.5, 0, 1]);
const two = kit.postsOf(info(row(100)));
assert.deepEqual(two.map(q => q.x), [110.5, 89.5]);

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
signs.update([], []);
assert.equal(signs.mounted, false);
signs.dispose();
assert.equal(host.children.length, 0);
console.log('guide-masts ok', m.length / 3, 'signs');
