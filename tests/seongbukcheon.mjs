import fs from 'node:fs';
// Seongbukcheon (성북천) from Hansung University station to the Cheonggyecheon: the data is what the build makes, the bed only falls and
// meets the bed of the Cheonggyecheon, one can walk the whole way on its floor, the bridges leave headroom, and it stays cheap.
// Run: node tests/seongbukcheon.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { cgcDirAt, cgcFloorAt, cgcShape, buildCgcMeshes, dryTrees, setCheonggyeData } from '../src/cheonggyecheon.js';
import { readStreams, loadStreams } from '../scripts/lib/streams.mjs';
import { at, CAP_AT, ford, stems, solids, plants, barriers, pathAt, PIECE, RANGE, NEAR } from '../public/props-ext/cheonggye-stream.js';
import { fold, reeds } from '../public/props-ext/brook-mesh.js';
import { streamWalks } from '../public/npc/stream-walks.js';

// At a bend, two equally close banks in neighbouring cells must give the
// same direction as scanning from the lower x and z cells first.
for (const offset of [0, -25, 50]) {
  const s = [[4,-4], [4,4], [0,18], [-4,4], [-4,-4]].map(([x,z]) => [x + offset,z + offset,6,6,10]);
  setCheonggyeData({ s, step: 8, walk: 1, depth: 5 });
  assert.deepEqual(cgcDirAt(offset, offset), [0, -1]);
  const tree = new Float32Array(32);
  tree[12] = tree[14] = tree[30] = offset;
  tree[28] = offset + 20;
  const built = { treeBs: [offset, 0, offset, 25], trees1Mats: tree };
  const dry = tree.slice(16);
  dryTrees(built);
  assert.deepEqual(built.trees1Mats, dry);
}
setCheonggyeData();
assert.equal(cgcDirAt(50, 50), null);

for (const s of ['grade-seongbukcheon', 'build-seongbukcheon']) { const r = spawnSync(process.execPath, [`scripts/${s}.mjs`, '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, s + ' ' + r.stdout + r.stderr); }
const [A, B] = loadStreams(), S = B.s, N = S.length, st = B.step; assert.ok((N - 1) * st > 3600);
for (let i = 1; i < N; i++) assert.ok(S[i][4] <= S[i - 1][4] + .05, `the bed rises at ${i * st}`);
// two channels at once change nothing on the Cheonggyecheon away from the mouth
const spots = Array.from({ length: 6000 }, (_, i) => [i * 6500 / 6000, -650 + (i * 137) % 2100]).filter(([x]) => Math.abs(x - 4385) > 60), both = spots.map(p => cgcFloorAt(...p, true)); setCheonggyeData(A); assert.deepEqual(spots.filter(([, z]) => z > -440).map(p => cgcFloorAt(...p, true)), both.filter((_, i) => spots[i][1] > -440)); setCheonggyeData(...readStreams());
// water to water, without a sill
const end = S.at(-1), far = [end[0], end[1] + 10], bed = cgcFloorAt(end[0], end[1], true); assert.ok(Math.abs(bed - cgcFloorAt(...far, true)) < .25, 'the two beds meet');
// the shapes both streams hand to the renderer
const Bs = (() => { const root = new THREE.Group(); return buildCgcMeshes(root, new THREE.MeshBasicMaterial()).then(() => root.children); });
const [main, brook] = await Bs(), C = brook.userData.cgc; C.street = B.street; assert.equal(brook.name, 'seongbukcheon'); assert.equal(main.name, 'cheonggyecheon');
const tris = brook.children.reduce((t, m) => t + m.geometry.index.count / 3, 0); assert.equal(brook.children.length, 2, 'two draws'); assert.ok(tris < 16000, tris + ' triangles');
// on foot along the path: level floor, no wall or railing in the way, one side or the other all the way down
const fence = []; for (let k = 0; k <= N * st / PIECE; k++) fence.push(...barriers(C, k));
const hits = (x, z, y) => fence.some(b => { if (y > b.top || y < b.low || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, d, e, f] = [b.pts[i * 2], b.pts[i * 2 + 1], b.pts[j * 2], b.pts[j * 2 + 1]]; if (d > z !== f > z && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; });
let side = null, turns = 0, last = null;
for (let s = 10; s < (N - 4) * st; s += 1) {
  const P = at(C, s), open = [0, 1].filter(q => pathAt(C, s, q) > 2.4); assert.ok(open.length, `no path at ${s}`);
  if (!open.includes(side)) { side = open[0]; turns++; last = null; }
  const seat = (B.stands || []).some(([a, b, g]) => s > a - 9 && s < b + 9 && g === (side ? -1 : 1)), o = (side ? -1 : 1) * (P.hw[side] - pathAt(C, s, side) + (seat ? 1.2 : 1.5)), x = P.x + P.nx * o, z = P.z + P.nz * o, y = cgcFloorAt(x, z, true);
  assert.ok(y !== null && (last === null || Math.abs(y - last) < .3), `a step in the path at ${s}: ${last} to ${y}`); assert.ok(!hits(x, z, y + .5), `the path is blocked at ${s}`); last = y;
}
assert.ok(turns <= 2, turns + ' changes of side'); assert.ok(B.rows.some(r => r > 800 && r < 1080), 'stepping stones where the path changes sides');
// the street: nobody drives over the edge between the bridges
for (let s = 20; s < (N - 6) * st; s += 1.7) for (const q of [0, 1]) { const g = q ? -1 : 1; if (B.street.open[q].some(([a, b]) => s > a - .4 && s < b + .4) || C.stairs.some(t => t.sg === g && s > t.s - 1 && s < t.e + 1) || B.mouth.some(m => m[2] === g && s > m[0] - 1)) continue; const P = at(C, s), o = g * (P.hw[q] + .2); assert.ok(hits(P.x + P.nx * o, P.z + P.nz * o, P.top[q] + .58), `no railing at ${s.toFixed(0)}`); }
assert.ok(B.street.deck.length >= 36, 'both edges of the bridges');
for (const d of B.street.deck) { const i = Math.round(d[0] / st); for (let k = 2; k < d.length; k += 3) assert.ok(d[k] - (S[i][4] - B.depth + .4) > 2.7, `low bridge at ${d[0]}: ${(d[k] - S[i][4] + B.depth - .4).toFixed(1)}`); }
// close up
let most = 0; for (let s = RANGE; s < N * st - RANGE; s += 25) { let t = 0; for (let k = Math.floor((s - RANGE) / PIECE); k <= Math.floor((s + RANGE) / PIECE); k++) t += solids(C, k, Math.abs((k + .5) * PIECE - s) > NEAR).idx.length / 3; most = Math.max(most, t); }
assert.ok(most < 13300, most + ' triangles of stone near one viewer'); assert.ok(plants(C, 200).length > 20);
// what the game draws of it: two meshes, under 20,000 triangles beside it and a third of that from afar
const tub = fold(THREE, brook, st); tub.set(0, [], -1); const bare = tub.triangles; assert.ok(bare < 8000, bare + ' triangles from afar'); let drawn = 0; const beside = [];
// the last bridge: two arches, the ford under it, a foot on stone, slab and slope, and no number that is not one
const bridge = ford(C, 3600), [f0, f1, , high] = C.D.ford;
{ assert.ok(bridge.pos.every(Number.isFinite) && bridge.nor.every(Number.isFinite)); const n = bridge.idx.length / 3; assert.ok(n > 800 && n < 2200, n + ' triangles of the last bridge'); assert.ok(bridge.pos.length === bridge.n * 3 && Math.max(...bridge.idx) < bridge.n);
  const foot = (s, o) => { const P = at(C, s); return cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o, true) - P.y; }; for (const o of [-6, 0, 6]) { assert.ok(Math.abs(foot(f0 + 1, o) - high) < .02, 'slab'); assert.ok(Math.abs(foot(3617.5, o) - .52) < .02, 'stone'); assert.ok(foot(f1 + 5, o) < high && foot(f1 + 5, o) > -.2, 'slope'); } console.log('last bridge', n); }
for (let s = RANGE; s < N * st - RANGE; s += 45) {
  const list = [], P = []; for (let k = Math.floor((s - RANGE) / PIECE); k <= Math.floor((s + RANGE) / PIECE); k++) { const away = Math.abs((k + .5) * PIECE - s); list.push(solids(C, k, away > NEAR)); for (const p of plants(C, k)) if (away < RANGE * .5 || p[8] < .6) P.push([away, p]); }
  P.sort((p, r) => p[1][8] * (.35 + p[0] / RANGE) - r[1][8] * (.35 + r[0] / RANGE)); tub.set(s, [...list, ford(C, s), reeds(P.slice(0, CAP_AT), RANGE)]); drawn = Math.max(drawn, tub.triangles); beside.push([s, tub.triangles]);
  for (const m of brook.children) { const g = m.geometry, n = g.attributes.position.count; for (let i = 0; i < g.drawRange.count; i++) assert.ok(g.index.array[i] < n); }
}
assert.ok(drawn < 17500, drawn + ' triangles beside it');
const walk = []; for (let x = 4; x < 10; x++) for (let z = -7; z < 0; z++) walk.push(...streamWalks(B, x, z)); assert.ok(walk.reduce((t, w) => t + w.pts.length, 0) * st > 3300, 'people stroll along it');
// the plaza at Seongbuk-gu Office: level stone over the water, a slope behind it that starts at its floor, a stair down to it
{ const [a, b, sg, go, rise, u, v] = B.plaza[0], m = (a + b) / 2, q = sg > 0 ? 0 : 1, P = at(C, m), f = o => { const d = sg * (P.hw[q] - o); return cgcFloorAt(P.x + P.nx * d, P.z + P.nz * d, true); };
  assert.ok(pathAt(C, m, q) > 6 && Math.abs(f(go + .1) - (P.y + .4)) < .02 && Math.abs(f(pathAt(C, m, q) - .2) - f(go + .1)) < .01, 'a level plaza'); assert.ok(f(.1) > f(go + .1) + rise * .9 && f(.1) < P.top[q] + .3, 'the slope stays under the street');
  const t = C.stairs.find(t => t.sg === sg && t.s >= a && t.e < u + 2); assert.ok(t, 'a stair down to the plaza'); assert.ok(v < b);
  let bad = 0; for (let k = Math.floor(a / PIECE); k <= b / PIECE; k++) { const { pos, nor, idx, col } = solids(C, k); for (let i = 0; i < idx.length; i += 3) { if (col[idx[i] * 4 + 3] !== 160) continue; const [A, D, E] = [0, 1, 2].map(j => idx[i + j] * 3), e = [0, 1, 2].map(j => pos[D + j] - pos[A + j]), f = [0, 1, 2].map(j => pos[E + j] - pos[A + j]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (c[0] * nor[A] + c[1] * nor[A + 1] + c[2] * nor[A + 2] < -1e-4) bad++; } }
  assert.equal(bad, 0, bad + ' stone faces look the wrong way and would stay black in the sun'); }
// where it meets the Cheonggyecheon: water from path to path under the last bridge, and stones to cross it on
{ const row = B.rows.at(-1), w = s => { const P = at(C, s); return P.hw[0] + P.hw[1] - pathAt(C, s, 0) - pathAt(C, s, 1) - (C.sward(s, 0) + C.sward(s, 1)); }, end = B.cross.at(-1); assert.ok(row > end[0] && row < end[1], 'stones under the bridge'); assert.ok(w(row) > 14 && w(row) > w(3560) + 4 && w(3300) > w(2700) + 2, 'the water widens');
  const P = at(C, row), n = 40; let dry = 0; for (let i = 0; i <= n; i++) { const o = P.hw[0] - .5 - (P.hw[0] + P.hw[1] - 1) * i / n; if (cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o, true) >= P.y + .3) dry++; } assert.equal(dry, n + 1, 'dry feet from wall to wall'); }
// and no path or reeds of the Cheonggyecheon bar the way out: open water in the mouth, but its path meets the one of the tributary on both sides
{ const M = main.userData.cgc, [[a, b, g]] = M.gaps, q = g > 0 ? 0 : 1, f = (s, o) => { const P = at(M, s), d = g * (P.hw[q] - o); return cgcFloorAt(P.x + P.nx * d, P.z + P.nz * d, true) - P.y; }; assert.ok(b - a > 14);
  for (let s = a + 2; s < b - 2; s += 2) for (const o of [.5, 2, 3.4, 5]) assert.ok(f(s, o) < .1, `the mouth is barred at ${s}, ${o}`); for (const s of [a - 1.5, b + 1.5]) assert.ok(Math.abs(f(s, 1.5) - .4) < .05, 'the path ends short of the tributary');
  for (let k = Math.floor(a / PIECE); k <= b / PIECE; k++) for (const p of (await import('../public/props-ext/cheonggye-stream.js')).plants(M, k)) { const i = cgcFloorAt(p[0], p[2], true); assert.ok(i !== null); } }
// the red cycle path: unbroken on the west bank from 2.48 km to the mouth, beside the green one on the other
for (let s = 2485; s < B.mouth[1][0]; s += 5) assert.ok(pathAt(C, s, 1) > 2.9 && pathAt(C, s, 0) > 2.9, `one of the two paths is broken at ${s}`);
// seen from the Cheonggyecheon the red path is on the left, in the west, the green one on the right (photographs of a walker, December 2026)
{ const g = brook.children.find(m => m.name === 'cgc-stone').geometry.attributes, red = [], green = []; for (let i = 0; i < g.position.count; i++) if (Math.floor(g.color.getW(i) * 12.75 + .5) === 3 && g.uv.getX(i) > 22770 + 3000 && g.uv.getX(i) < 22770 + 3600) (g.color.getY(i) < .1 ? red : green).push(g.position.getX(i) - at(C, g.uv.getX(i) - 22770).x);
  assert.ok(red.length > 20 && green.length > 20 && red.every(x => x < 0) && green.every(x => x > 0), 'the red path belongs on the west bank'); }
// trees along the street: outside the channel, never on a stair or a bridge, and handed to the streamer without doubles
{ const { unpack, more } = await import('../public/props-ext/stream-trees.js'), T = unpack(JSON.parse(fs.readFileSync(new URL('../public/data/seongbukcheon-trees.json', import.meta.url)))); assert.ok(T.length > 400 && T.filter(t => t[2] === 4).length > 200, 'cherry trees');
  for (const [x, z] of T) assert.equal(cgcFloorAt(x, z, true), null, `a tree in the stream at ${x}, ${z}`);
  const args = { cx: T[9][0], cz: T[9][1], R: 200, heightAt: () => 1 }, one = more(T, args, []); assert.ok(one.length > 20); assert.equal(more(T, args, one).length, one.length, 'no tree twice'); assert.equal(more(T, { ...args, cx: -9e3 }, one), one);
  // the trees and the stream together stay within 20,000 triangles: a light tree is 9 of them, five boughs near the viewer make it 54
  let most = 0; for (const [s, stream] of beside) { const { x: cx, z: cz } = at(C, s), l = more(T, { ...args, cx, cz, R: 360 }, []); let n = stems(C, l, s).idx.length / 3; for (const t of l) { const b = t.lite(Math.hypot(t.x - cx, t.z - cz) < 110); n += b.length * 9; for (const q of b) if (q.m) assert.ok(q.m.length === 16 && q.m.every(Number.isFinite) && q.m[5] > 0 && Math.abs(q.m[0] * q.m[4] + q.m[1] * q.m[5] + q.m[2] * q.m[6]) < 1e-6, 'a bough stands straight on its axes'); } most = Math.max(most, stream + n); }
  assert.ok(most < 20000, `${most} triangles of the stream and its trees at one place`); globalThis.wood = most; }
// the way from Bomun station to the shops of the new towers: nothing old left on the estate ground, trees and benches off the houses
{ const { decodeChunk } = await import('../src/chunk-format.js'), { TREES, BENCHES, spot } = await import('../public/props-ext/bomun-park.js'), read = f => fs.readFileSync(new URL('../' + f, import.meta.url));
  const [lot] = JSON.parse(read('scripts/lib/seoul-new-estates.json')).lots['7,-5'], pip = (x, z, P) => { let o = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < P[i] + (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1])) o = !o; return o; };
  const on = [-5, -4].flatMap(z => decodeChunk(Uint8Array.from(read(`public/chunks/c_7_${z}.bin`)).buffer).buildings).filter(b => { let x = 0, z = 0, a = 0; const n = b.pts.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { x += b.pts[i * 2] / n; z += b.pts[i * 2 + 1] / n; a += b.pts[j * 2] * b.pts[i * 2 + 1] - b.pts[i * 2] * b.pts[j * 2 + 1]; } return Math.abs(a) > 4 && pip(x, z, lot); });
  assert.equal(on.length, 4, on.length + ' buildings on the ground of the estate'); for (const [x, z] of [...TREES, ...BENCHES.map(b => spot(...b))]) assert.ok(pip(x, z, lot) && !on.some(b => pip(x, z, b.pts)), `in a building at ${x}, ${z}`); }
// the stairs of Bomun station run along the road beside them (exit 5 stood across it, turned away from houses that are gone)
{ const st = JSON.parse(fs.readFileSync(new URL('../public/data/subway-stations.json', import.meta.url))).stations.find(s => s.name === '보문'), roads = [[48, 112], [117, -53]]; assert.equal(st.exits.length, 8);
  for (const [lat, lon, yaw, no] of st.exits) { const x = (lon - 126.978) * 88237.38 - 3652, z = (37.5665 - lat) * 110950 + 2083, [u, v] = roads.map(r => [Math.abs(x * r[1] - z * r[0]) / Math.hypot(...r), r]).sort((a, b) => a[0] - b[0])[0][1], a = yaw * Math.PI / 180; assert.ok(Math.abs(Math.sin(a) * v - Math.cos(a) * u) / Math.hypot(u, v) < .1, `exit ${no} stands across its road`); } }
// tables in front of a cafe: beside the wall, a strip to walk on left free, none away from the water
{ const { seats } = await import('../public/props-ext/stream-cafes.js'), box = (x, z) => ({ h: 9, k: 3, pts: [x, z, x + 14, z, x + 14, z + 9, x, z + 9], x0: x, z0: z, x1: x + 14, z1: z + 9 });
  const coll = w => ({ kindAt: (x, z) => z > -1825 && z < -1825 + w ? 2 : z >= -1825 + w && z < -1810 + w ? 1 : 0, sidewalkAt: () => 5, hits: () => false }), n = (w, x = 3870) => { let c = 0; for (let i = 0; i < 12; i++) { const X = x + i * .5; c += seats([box(X, -1834)], [[X + 7, -1826, 1]], coll(w), () => 5, false).length; } return c; };
  assert.ok(n(4.5) > 6, 'tables on a wide pavement'); assert.equal(n(1.8), 0, 'none on a narrow one'); assert.equal(n(4.5, 9000), 0); }
console.log(`seongbukcheon: PASS (${((N - 1) * st / 1000).toFixed(2)} km, ${B.street.deck.length / 2} bridges, ${tris} triangles in 2 draws, ${bare} from afar, at most ${drawn} beside it, ${globalThis.wood} with the trees, floor query ${(() => { const t = performance.now(); for (let k = 0; k < 2e5; k++) cgcFloorAt(4400 + k % 7, -900 - k % 90); return ((performance.now() - t) / 200).toFixed(2); })()} us)`);
