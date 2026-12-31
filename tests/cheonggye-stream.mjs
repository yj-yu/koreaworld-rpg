// Cheonggyecheon dressing: what stands in and beside the stream, and where a foot may stand (청계천 디테일).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setCheonggyeData, buildCgcMeshes, cgcFloorAt, cgcUnder, dryTrees } from '../src/cheonggyecheon.js';
import { TILED } from '../scripts/lib/cheonggye-places.mjs';
import { solids, plants, plantView, piers, barriers, ART, REACH, PIERS, at, PIECE, CAP, RANGE, NEAR, riffleAt, outOfSight, trackMesh, layTrack } from '../public/props-ext/cheonggye-stream.js';

const D = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url)));
setCheonggyeData(D);
const root = new THREE.Group(); await buildCgcMeshes(root, new THREE.MeshBasicMaterial());
const C = root.children[0].userData.cgc; C.street = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggye-track.json', import.meta.url)));
const end = (D.s.length - 2) * D.step, last = Math.floor(end / PIECE);

// Sweep the banks in portrait. Even at full sway every omitted clump must miss the view.
{
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 390 / 664, .1, 500);
  const gl = { isWebGLRenderer: true }, frustum = new THREE.Frustum(), vp = new THREE.Matrix4();
  const s = 59 * PIECE, candidates = [];
  for (let k = Math.floor((s - RANGE) / PIECE); k <= Math.floor((s + RANGE) / PIECE); k++) {
    const d = Math.abs((k + .5) * PIECE - s);
    for (const p of plants(C, k)) if (d < RANGE / 2 || p[8] < .6) candidates.push([p[8] * (.35 + d / RANGE), p]);
  }
  const rows = candidates.sort((a, b) => a[0] - b[0]).slice(0, CAP).map(pair => pair[1]);
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), rows.length);
  const obj = new THREE.Object3D(), box = new THREE.Box3(), current = new THREE.Matrix4();
  rows.forEach(([x, y, z, t, w, h, card, shade], i) => {
    obj.position.set(x, y, z); obj.rotation.y = t; obj.scale.set(w, h, w); obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix); mesh.setColorAt(i, new THREE.Color(card / 8, shade, 0));
  });
  scene.add(mesh);
  const view = plantView(scene, mesh), saved = globalThis.__game, P = at(C, s);
  globalThis.__game = { camera };
  camera.position.set(P.x, P.y + 1.7, P.z);
  const A = mesh.instanceMatrix, colors = mesh.instanceColor;
  let drawn = 0;
  for (let i = 0; i < 24; i++) {
    camera.rotation.y = i * Math.PI / 12; camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    scene.onBeforeRender(gl, scene, camera);
    for (const attr of Object.values(mesh.geometry.attributes)) if (attr.isInstancedBufferAttribute) attr.onUploadCallback();
    mesh.onBeforeRender(gl, scene, camera);
    let j = 0;
    rows.forEach(([x, y, z, , w, h], k) => {
      if (j < mesh.count && current.fromArray(mesh.instanceMatrix.array, j * 16).equals(obj.matrix.fromArray(A.array, k * 16))) {
        assert.deepEqual(mesh.instanceColor.array.subarray(j * 3, j * 3 + 3), colors.array.subarray(k * 3, k * 3 + 3));
        j++;
      } else {
        const r = .596 * w;
        box.min.set(x - r, y, z - r); box.max.set(x + r, y + h, z + r);
        assert.ok(!frustum.intersectsBox(box));
      }
    });
    assert.equal(j, mesh.count); drawn += j;
    mesh.onAfterRender(); assert.equal(mesh.count, rows.length);
    assert.equal(mesh.instanceMatrix, A); assert.equal(mesh.instanceColor, colors);
  }
  assert.ok(drawn > 0 && drawn < rows.length * 24);
  console.log('Stream plants', drawn, 'of', rows.length * 24);
  view.dispose(); globalThis.__game = saved;
}

// triangles face the way their normals say, and nothing is NaN
let flipped = 0, all = 0; const tri = [], leaf = [];
for (let k = 0; k <= last; k++) {
  const o = solids(C, k); tri.push(o.idx.length / 3); if (!k) { const p = piers(C); for (const i of p.idx) o.idx.push(i + o.n); for (const f of ['pos', 'nor', 'uv', 'col']) o[f].push(...p[f]); }
  assert.ok(o.pos.every(Number.isFinite) && o.uv.every(Number.isFinite), `piece ${k} has broken numbers`);
  assert.ok(o.col.every(v => v >= 0 && v <= 255), `piece ${k}: a colour runs over a byte`);
  for (let i = 0; i < o.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => o.idx[i + j] * 3), v = q => [0, 1, 2].map(j => o.pos[q + j] - o.pos[a + j]), u = v(b), w = v(c);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; all++; if (n[0] * o.nor[a] + n[1] * o.nor[a + 1] + n[2] * o.nor[a + 2] < 0) flipped++;
  }
  const p = plants(C, k); leaf.push(p.length);
  for (const [x, y, z, , , h, card] of p) {
    assert.ok(card >= 0 && card < 4 && h > .2 && h < 2.6, 'plant size');
    // rooted on the bank: off the walkway, not in the middle of the water
    const s = k * PIECE; let best = 1e9, side = 0, P0; for (let e = 0; e <= PIECE; e += .5) { const P = at(C, s + e), d = Math.hypot(P.x - x, P.z - z), o = (x - P.x) * P.nx + (z - P.z) * P.nz, along = Math.abs((x - P.x) * P.nz - (z - P.z) * P.nx); if (along < best) { best = along; side = o; P0 = P; } }
    const q = side > 0 ? 0 : 1, off = P0.hw[q] - Math.abs(side);
    assert.ok(off > D.walk - .3 && off < D.walk + P0.bank[q] + .6, `a plant stands ${off.toFixed(2)} m from the wall at s ${s}`);
  }
}
assert.ok(flipped / all < .001, `${flipped} of ${all} triangles are inside out`);

// cost near one viewer stays inside what was measured for the pull request
let most = 0, green = 0;
for (let s = RANGE; s < end - RANGE; s += PIECE / 2) { let t = 0, g = 0; for (let j = Math.floor((s - RANGE) / PIECE); j <= Math.floor((s + RANGE) / PIECE); j++) { t += Math.abs((j + .5) * PIECE - s) <= NEAR ? tri[j] : solidsFar(j); g += leaf[j] ?? 0; } most = Math.max(most, t); green = Math.max(green, g); }
function solidsFar(k) { return (solidsFar.c ||= new Map()).get(k) ?? (solidsFar.c.set(k, solids(C, k, true).idx.length / 3), solidsFar.c.get(k)); }
// 12,360 before the railing ran on under the viaducts and along the bridge decks, 13,230 with the riverside terrace beside the lower stream
assert.ok(most < 13300, `${most} triangles of stone near one viewer`);
assert.ok(CAP * 12 + most < 19500, 'stone and plants together');

// stairs join the street to the walkway: every step at most 20 cm, on the way down as the player walks it
assert.ok(C.stairs.length >= 30, `${C.stairs.length} stairs`);
for (const t of C.stairs) {
  const q = t.sg > 0 ? 0 : 1, y = s => { const P = at(C, s), o = t.sg * (P.hw[q] - C.STW / 2); return cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o); };
  let prev = y(t.s + .7), drop = 0; assert.ok(Math.abs(prev - t.top) < .06, `landing of the stair at ${t.s.toFixed(0)}`);
  for (let s = t.s + .8; s < t.e + 1; s += .1) { const v = y(s); drop = Math.max(drop, Math.abs(prev - v)); prev = v; }
  assert.ok(drop < .4, `a ${drop.toFixed(2)} m step on the stair at ${t.s.toFixed(0)}`);
  const P = at(C, t.e + 1); assert.ok(Math.abs(prev - P.y - C.KERB) < .25, `the stair at ${t.s.toFixed(0)} ends ${(prev - P.y).toFixed(2)} m over the bed`);
}
// stepping stones carry a foot from bank to bank, above the water
for (const s of C.rows) { const P = at(C, s); for (const o of [-2, -1, 0, 1, 2]) assert.ok(cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o) > P.y + .2, `stepping stones at ${s.toFixed(0)}`); }
// what stops a body: { low, top } as the streamer's collider reads them, with the test point half a metre over the feet
const fence = []; for (let k = 0; k <= last; k++) fence.push(...barriers(C, k));
assert.ok(fence.every(b => b.pts.every(Number.isFinite) && b.top > b.low && b.x1 > b.x0 && b.z1 > b.z0), 'broken barrier');
const hits = (s, o, foot) => { const P = at(C, s), x = P.x + P.nx * o, z = P.z + P.nz * o, y = foot + .5; return fence.some(b => { if (y > b.top || y < b.low || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, d, e, f] = [b.pts[i * 2], b.pts[i * 2 + 1], b.pts[j * 2], b.pts[j * 2 + 1]]; if (d > z !== f > z && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; }); };
let rail = 0, wall = 0, n = 0;
for (let s = C.SILL + 12; s < end - 12; s += 1.3) for (const [q, sg] of [[0, 1], [1, -1]]) {
  const P = at(C, s), stair = C.stairs.some(t => t.sg === sg && s > t.s - 1 && s < t.e + 1); if (stair) continue;
  if ((D.mouth || []).some(m => m[2] === sg && s > m[0] - 1 && s < m[1] + 1)) continue; // Seongbukcheon runs in
  n++; if (hits(s, sg * (P.hw[q] + .2), P.y + .4)) wall++; // from the walkway, under the bridges too
  assert.ok(!hits(s, sg * (P.hw[q] - 1.2), P.y + .4), `the walkway is blocked at ${s.toFixed(0)}`);
  const deck = C.street.open[q].some(([a, b]) => s > a - .3 && s < b + .3), inside = C.street.open[q].some(([a, b]) => s > a + .6 && s < b - .6);
  if ((D.mouth || []).some(m => m[2] === sg && s > m[0] - 1 && s < m[1] + 1)) continue; // Seongbukcheon runs in
  if (!deck) { if (hits(s, sg * (P.hw[q] + .2), P.top[q] + .08)) rail++; else assert.fail(`no railing at ${s.toFixed(0)}`); }
  else if (inside) assert.ok(!hits(s, sg * (P.hw[q] + .2), P.top[q] + .08), `the railing crosses the bridge at ${s.toFixed(0)}`);
}
assert.equal(wall, n, 'the wall lets a body through');
// the cycle tracks: both banks from the plaza to Gosanja Bridge, on dry land behind the railing, as wide as surveyed, facing up
{
  let metres = 0; for (const [q, runs] of C.street.track.entries()) for (const r of runs) for (let i = 0; i < r.p.length / 4; i++) {
    const s = r.s + i * 5, P = at(C, s), [a, b, y0, y1] = r.p.slice(i * 4, i * 4 + 4); metres += 5;
    assert.ok(b - a > 1.2 && b - a < 2.1, `track ${(b - a).toFixed(2)} m wide at ${s}`); assert.ok(a > P.hw[q] + .45, `track over the wall at ${s}`);
    assert.ok(Math.abs(y0 - y1) < .8, `track tilted ${(y0 - y1).toFixed(2)} m at ${s}`);
  }
  assert.ok(metres > 9100, `${metres} m of cycle track`);
  for (const [q, runs] of C.street.track.entries()) assert.ok(runs[0].s <= 10 && runs.some(r => r.s <= 85 && r.s + r.p.length / 4 * 5 >= 200), `the track of bank ${q} starts at the plaza`);
  // the slices it is drawn in hold every face once, and what is drawn at a time (11 slices) stays small
  const cut = Array.from({ length: 60 }, (_, k) => trackMesh(C, k * 100, k * 100 + 100).idx.length / 3); assert.equal(cut.reduce((p, q) => p + q, 0), trackMesh(C, 0, 6000).idx.length / 3);
  for (let k = 0; k < 60; k++) assert.ok(cut.slice(k, k + 11).reduce((p, q) => p + q, 0) < 6000, `cycle track triangles from ${k * 100} m`);
  const t = trackMesh(C, 0, 6000); assert.ok(t.pos.every(Number.isFinite) && t.idx.length / 3 < 19000);
  let down = 0; for (let i = 0; i < t.idx.length; i += 3) { const [A, B, D] = [0, 1, 2].map(j => t.idx[i + j] * 3), v = (p, k) => t.pos[p + k] - t.pos[A + k]; if (v(B, 2) * v(D, 0) - v(B, 0) * v(D, 2) <= 0) down++; } assert.equal(down, 0, 'track faces the ground');
  // laid a slice at a time while the player walks: the same corners, normals and sphere as three gives for the whole track, in short steps
  const whole = new THREE.BufferGeometry(), want = { pos: [], col: [], idx: [] }, from = [0];
  for (let k = 0; k < 60; k++) { const u = trackMesh(C, k * 100, k * 100 + 100), o = want.pos.length / 3; want.pos.push(...u.pos); want.col.push(...u.col); for (const v of u.idx) want.idx.push(o + v); from.push(want.idx.length); }
  whole.setAttribute('position', new THREE.Float32BufferAttribute(want.pos, 3)); whole.setAttribute('color', new THREE.Float32BufferAttribute(want.col, 3)); whole.setIndex(want.idx); whole.computeVertexNormals(); whole.computeBoundingSphere();
  const it = layTrack(THREE, C); let r, steps = 0; do { r = it.next(); steps++; } while (!r.done);
  const { geometry, starts } = r.value; assert.ok(steps > 60, `${steps} steps`); assert.deepEqual(starts, from);
  for (const k of ['position', 'color', 'normal']) assert.ok(Buffer.from(geometry.attributes[k].array.buffer).equals(Buffer.from(whole.attributes[k].array.buffer)), `the ${k} of the track changed`);
  assert.deepEqual([...geometry.index.array], want.idx); assert.ok(geometry.boundingSphere.equals(whole.boundingSphere), 'sphere of the track');
}
// from .45: beside a bend the foot of the normal lies up to .4 m along from the start of the landing
for (const t of C.stairs) for (let s = t.s + .45; s < t.e; s += .2) { const q = t.sg > 0 ? 0 : 1, P = at(C, s), o = t.sg * (P.hw[q] - C.STW / 2), y = cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o); assert.ok(!hits(s, o, y), `the stair at ${t.s.toFixed(0)} is blocked`); if (s > t.s + .45 && s < t.s + 1.1) assert.ok(!hits(s, t.sg * (P.hw[q] + .2), t.top + .08), `no way in at the head of the stair at ${t.s.toFixed(0)}`); }

// tile walls: no stair in front of them, no bridge over them, inside the wall; the shader and the channel agree on where they are
for (const [i, a] of ART.entries()) {
  assert.ok(a.a - 1 >= TILED[i][0] && a.b + 1 <= TILED[i][1] && (TILED[i][2] === -1) === a.north, `${a.id}: TILED in scripts/lib/cheonggye-places.mjs`);
  assert.ok(!C.stairs.some(t => t.e > a.a && t.s < a.b && (!a.north || t.sg === -1)), `a stair hides ${a.id}`);
  for (let s = a.a; s <= a.b; s += 2) { assert.ok(C.clear(s, .5), `${a.id} lies under a bridge`); const P = at(C, s); for (const q of a.north ? [1] : [0, 1]) assert.ok(P.top[q] - P.y - .4 > a.y1 + .15, `${a.id} sticks out over the wall at ${s}`); }
}
assert.equal(Math.round((ART[0].b - ART[0].a) * (ART[0].y1 - ART[0].y0) / .09), 5120, 'the procession has 5,120 tiles of 30 cm');
assert.ok(at(C, 500).nz > 0, 'the left bank (north) is the negative side');
assert.ok(PIERS.every(s => C.clear(s, 6)) && piers(C).pos.every(Number.isFinite) && REACH[0] < REACH[1]);
// under a bridge a body stands on the walkway, on the bridge it does not; trees sown into the channel are dropped
{ const [a, b] = D.cross[5], P = at(C, (a + b) / 2), x = P.x - P.nx * 9, z = P.z - P.nz * 9; assert.ok(Math.abs(cgcUnder(x, z, P.y + .4) - P.y - .4) < .01); assert.equal(cgcUnder(x, z, P.top[1]), null); assert.equal(cgcUnder(x, z, Infinity), null); }
{ const P = at(C, 3000), Q = at(C, 3000), tree = o => { const m = new Float32Array(16); m[12] = P.x + P.nx * o; m[13] = P.y; m[14] = P.z + P.nz * o; return [...m]; }, b = { trees0Mats: new Float32Array([...tree(-30), ...tree(2), ...tree(30)]), trees1Mats: new Float32Array(tree(-9)), treeBs: [Q.x, Q.y, Q.z, 60] }; dryTrees(b); assert.equal(b.trees0Mats.length, 32); assert.ok(b.trees0Mats[30] === Math.fround(P.z + P.nz * 30)); assert.equal(b.trees1Mats, null); }
// from a street further off the sunken channel is not drawn; near it, on its bridges and from above it is
assert.deepEqual([[false, 300, 1.7], [false, 180, 1.7], [true, 180, 1.7], [true, 160, 1.7], [false, 900, 30], [true, 900, 30], [true, 900, 99]].map(a => outOfSight(...a)), [true, false, true, false, false, false, false]);
// riffles come one by one downstream
for (let k = 3; k < 110; k++) assert.ok(riffleAt(k + 1) - riffleAt(k) > 20);
console.log(`cheonggye-stream: PASS (${C.stairs.length} stairs, ${C.rows.length} rows of stepping stones, at most ${Math.round(most)} triangles and ${green} plants near one viewer)`);
