// 서울 공영차고지의 세워 둔 버스(public/props-ext/bus-depots.js)와 아스팔트 마당(scripts/paint-bus-depots.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
import { COLORS, HALF_W, LEN, busShape, createBusDepots, layout } from '../public/props-ext/bus-depots.js';

const { depots } = JSON.parse(fs.readFileSync('public/data/bus-depots.json', 'utf8'));
assert.equal(depots.length, 10);
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const quad = (x, z, deg, hl, hw) => { const a = deg * Math.PI / 180, ux = Math.sin(a), uz = Math.cos(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + ux * p * hl - uz * q * hw, z + uz * p * hl + ux * q * hw]); };
const apart = (p, q) => [p, q].some(s => s.some((a, i) => { const b = s[(i + 1) % 4], n = [b[1] - a[1], a[0] - b[0]], r = v => v.map(c => c[0] * n[0] + c[1] * n[1]), P = r(p), Q = r(q); return Math.max(...P) <= Math.min(...Q) + 1e-6 || Math.max(...Q) <= Math.min(...P) + 1e-6; }));

// 버스끼리, 버스와 게임 건물이 겹치지 않는다
let total = 0;
for (const d of depots) {
  const walls = [];
  for (let tx = Math.floor((d.x - 150) / 500); tx <= Math.floor((d.x + 150) / 500); tx++) for (let tz = Math.floor((d.z - 150) / 500); tz <= Math.floor((d.z + 150) / 500); tz++) {
    const f = `public/chunks/c_${tx}_${tz}.bin`; if (!fs.existsSync(f)) continue;
    for (const b of decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer).buildings) walls.push(Array.from({ length: b.pts.length / 2 }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]));
  }
  assert.ok(walls.length > 3, d.name);
  const boxes = d.buses.map(([x, z, deg, c]) => { assert.ok(COLORS[c], c); assert.ok(Math.hypot(x - d.x, z - d.z) < 190); return quad(x, z, deg, LEN / 2 - .1, HALF_W - .05); });
  boxes.forEach((b, i) => {
    for (let j = 0; j < i; j++) assert.ok(apart(b, boxes[j]), `${d.name}: buses ${j} and ${i} overlap`);
    const [x, z] = d.buses[i];
    for (const w of walls) assert.ok(![[x, z], ...b].some(p => inside(p[0], p[1], w)), `${d.name}: bus ${i} stands in a building`);
  });
  total += boxes.length;
}
assert.ok(total > 420, `${total} buses`);

// 모양: 한 대 100 삼각형 아래, 차 크기, 바깥을 보는 면
const g = busShape(THREE), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.aK, I = g.index, tris = I.count / 3;
assert.ok(tris < 100, `${tris} triangles`);
const v = i => new THREE.Vector3().fromBufferAttribute(P, i);
for (let t = 0; t < I.count; t += 3) { const [a, b, c] = [0, 1, 2].map(k => I.getX(t + k)), n = v(b).sub(v(a)).cross(v(c).sub(v(a))); assert.ok(n.dot(new THREE.Vector3().fromBufferAttribute(N, a)) > 0, `triangle ${t / 3} faces in`); }
for (let i = 0; i < P.count; i++) if (K.getX(i) < .5) assert.ok(Math.abs(P.getX(i)) <= HALF_W + 1e-6 && Math.abs(P.getZ(i)) <= LEN / 2 + 1e-6 && P.getY(i) < 3.1);

// 땅이 없으면 놓지 않고, 있으면 땅을 따라 선다
assert.equal(layout(depots[0], () => NaN), null);
const L = layout(depots[0], x => x * .02);
assert.equal(L.buses.length, depots[0].buses.length);
assert.ok(L.buses.every(([x, y]) => Math.abs(y - x * .02) < .05));

// 가까우면 그리기 1번과 충돌벽, 멀어지면 둘 다 치운다
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.fetch = async () => ({ json: async () => ({ depots }) });
const extra = [], scene = new THREE.Scene();
globalThis.__game = { streamer: { collider: { extra } } };
const M = createBusDepots({ THREE }, scene, () => 10);
await new Promise(r => setTimeout(r, 20));
M.update(depots[0].x, depots[0].z);
assert.equal(scene.children.length, 1); assert.equal(extra.length, M.mesh.count); assert.equal(M.mesh.geometry.attributes.iBox.isInstancedBufferAttribute, true);
M.update(0, 0);
assert.equal(scene.children.length, 0); assert.equal(extra.length, 0);
M.dispose();

// 마당은 아스팔트다(다시 칠할 것이 없다)
execFileSync('node', ['scripts/paint-bus-depots.mjs', '--check']);
console.log('PASS bus-depots', total, 'buses,', tris, 'triangles each');
