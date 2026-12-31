// Park planting (public/props-ext/park-planting.js): season switch, stretches along a path, placement rules, one geometry for every plant
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createParkPlanting, BIG, T, plantSeason, sampler, stretches, treatOf, wayIndex, groveAt, planter, plantGeometry, viewPlanes, inWide, joined, readTrees, readGreen, greenAt, RIVER, TILE } from '../public/props-ext/park-planting.js';
import { bench, bins, board, BENCH_BOXES } from '../public/props-ext/park-furniture.js';
import { local as mulbitLocal, UP, LOW, FALL } from '../public/nature/mulbit.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ids = JSON.parse(read('public/data/seoul-park-boundaries.json')).parks.map(p => p.id);
for (const id of BIG) assert.ok(ids.includes(id), 'outline of ' + id);
// season by date in Seoul, and the ?season= override
const at = md => plantSeason(Date.parse('2026-' + md + 'T03:00:00Z'), null);
assert.equal(at('01-15').k, 'bare'); assert.equal(at('07-15').k, 'summer'); assert.equal(at('04-22').k, 'spring'); assert.equal(at('11-10').k, 'autumn');
assert.equal(at('04-22').bloom, 1, 'azalea in full flower in late April'); assert.equal(at('04-05').bloom, 0); assert.equal(at('05-20').bloom, 0); assert.ok(at('04-15').bloom > 0 && at('04-15').bloom < 1);
for (const d of ['11-05', '12-22', '01-31', '03-05']) assert.equal(at(d).straw, true, 'straw wraps on ' + d);
for (const d of ['10-20', '03-20', '07-01']) assert.equal(at(d).straw, false, 'no straw on ' + d);
assert.equal(plantSeason(0, 'spring').bloom, 1); assert.equal(plantSeason(0, 'summer').bloom, 0); assert.equal(plantSeason(0, 'bare').straw, true);
for (const k of ['spring', 'summer', 'autumn', 'bare']) {
  const s = plantSeason(0, k); assert.equal(s.tones.length, 7);
  for (const t of [T.hedge, T.yew, T.ball, T.liriope]) assert.ok(s.tones[t][1] > s.tones[t][0] && s.tones[t][1] > s.tones[t][2], k + ': evergreens stay green');
}
const az = plantSeason(0, 'bare').tones[T.azalea]; assert.ok(az[0] > az[1], 'azalea bronze in winter');
const az2 = plantSeason(0, 'summer').tones[T.azalea]; assert.ok(az2[1] > az2[0], 'azalea green in summer');
// stretches never overlap, stay on the way and leave openings
for (let seed = 0; seed < 60; seed++) { const L = stretches(140, seed); assert.ok(L.length >= 4); L.forEach(([a, b], i) => { assert.ok(a >= 2.5 && b <= 137.5 && b > a); if (i) assert.ok(a - L[i - 1][1] >= 3, 'opening'); }); }
const n = {}; for (let i = 0; i < 2000; i++) { const k = treatOf((i + .5) / 2000); n[k] = (n[k] || 0) + 1; } assert.ok(n.hedge > 400 && n.azalea > 300 && n.lawn > 150, JSON.stringify(n));
// a bent 2.6 m path crossed by a 6 m road, water south of z = 14, a gentle slope
const path = { c: 7, w: 2.6, pts: [[0, 0], [60, 4], [120, -6], [200, 0]] }, road = { c: 5, w: 6, pts: [[90, -40], [90, 40]] }, wayD = wayIndex([path, road]);
assert.ok(Math.abs(wayD(30, 2)  + 1.3) < .05); assert.ok(Math.abs(sampler(path.pts).at(0)[2] - 1) < .01);
const H = (x, z) => x * .03 + z * .02, free = (x, z, r) => wayD(x, z) >= r + .12 && z < 14 && !(x > 20 && x < 30 && z > 0);
const plan = () => { const p = planter({ free, H }); for (const _ of p.way(path.pts, path.w)); for (const _ of p.groves(0, -60, 200, 14)); return p.out; };
const A = plan(), B = plan(); assert.deepEqual(A, B, 'the same place gets the same planting');
assert.ok(A.fol.length > 150 && A.trees.length > 10 && A.lamps.length >= 4 && A.box.length > 60, [A.fol.length, A.trees.length, A.lamps.length, A.box.length].join());
for (const [t, x, y, z, , sx, sy, sz] of A.fol) { assert.ok(t >= 0 && t <= 6); assert.ok(wayD(x, z) > .1, 'off the ways'); assert.ok(z < 14); assert.ok(Math.abs(y - H(x, z)) < .25, 'on the ground'); assert.ok(sx > .3 && sx < 1.7 && sz < 1.7); if (t < 2) assert.ok(sy >= .5 && sy <= .95, 'clipped hedge 0.5 to 0.9 m: ' + sy); }
for (const [x, , z, , h] of A.trees) { assert.ok(wayD(x, z) > 1.1); assert.ok(h > 6 && h < 13); }
for (const [x, , z] of A.lamps) assert.ok(wayD(x, z) >= .25);
for (let i = 0; i < A.trees.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(A.trees[i][0] - A.trees[j][0], A.trees[i][2] - A.trees[j][2]) > 2.5, 'trees apart');
// small park edge: inside the outline
const Q = [0, 0, 60, 0, 60, 40, 0, 40], e = planter({ free: (x, z) => x > 0 && x < 60 && z > 0 && z < 40, H }); for (const _ of e.edge(Q)); assert.ok(e.out.fol.length > 40 && e.out.lamps.length >= 1); for (const f of e.out.fol) assert.ok(f[1] > 0 && f[1] < 60 && f[3] > 0 && f[3] < 40 && Math.min(f[1], 60 - f[1], f[3], 40 - f[3]) < 4);
let g = 0; for (let i = 0; i < 4000; i++) g += groveAt(i * 13.7, i * 7.9) > .59; assert.ok(g > 700 && g < 1900, 'open lawn between groves ' + g);
// far away one piece of a hedge or bed stands for itself and the next, so a run never falls apart into single boxes
{
  const run = (type, step, n) => new Float32Array(Array.from({ length: n }, (_, i) => { const f = new Array(18).fill(0); f[12] = i * step; f[17] = type; return f; }).flat());
  assert.deepEqual([joined(run(T.hedge, 1, 2), 0), joined(run(T.yew, 1, 2), 0), joined(run(T.azalea, .78, 2), 0)], [true, true, true]);
  assert.deepEqual([joined(run(T.hedge, 1, 1), 0), joined(run(T.hedge, 3, 2), 0), joined(run(T.ball, 1, 2), 0), joined(run(T.silver, 1, 2), 0)], [false, false, false, false]);
}
// geometry: light enough to repeat, every vertex has its three places
const G = plantGeometry(THREE), tri = G.index.count / 3; assert.ok(tri <= 120, tri + ' triangles'); for (const k of ['aP1', 'aP2', 'uv', 'aUv2', 'aCard', 'normal']) assert.equal(G.attributes[k].count, G.attributes.position.count);
for (const k of ['position', 'aP1', 'aP2']) for (const v of G.attributes[k].array) assert.ok(Number.isFinite(v) && Math.abs(v) < 1.6);
// the light plant (grasses, far shrubs) costs half, and is made of the same vertices
{ const L = plantGeometry(THREE, true); assert.ok(L.index.count <= G.index.count * .5, L.index.count / 3 + ' triangles in the light plant'); assert.ok(L.index.array.every(i => i < G.attributes.position.count)); }
// plants out of view are left out, but none that a turn of 3 degrees or a step of 2 m could bring in before the next sorting
{
  const cam = (x, z, yaw) => { const c = new THREE.PerspectiveCamera(60, 1.78, .1, 3000); c.position.set(x, 1.7, z); c.rotation.y = yaw; c.updateMatrixWorld(true); return c; };
  const at = cam(100, 50, .4), V = viewPlanes(at.projectionMatrix.elements, at.matrixWorldInverse.elements, new Float64Array(20)), P = new THREE.Vector3(); let kept = 0, all = 0;
  const near = [-1, 0, 1].flatMap(t => [[0, 0], [1.9, 0], [-1.9, 0], [0, 1.9], [0, -1.9]].map(([x, z]) => cam(100 + x, 50 + z, .4 + t * .049)));
  for (let x = -70; x <= 270; x += 5) for (let z = -120; z <= 220; z += 5) {
    all++; const keep = inWide(V, x, 0, z, 100, 1.7, 50); kept += keep;
    if (!keep) for (const c of near) { P.set(x, .5, z).project(c); assert.ok(Math.abs(P.x) > 1 || Math.abs(P.y) > 1 || P.z > 1, `a plant at ${x}, ${z} is missing`); }
  }
  assert.ok(kept > all * .15 && kept < all * .45, kept + ' of ' + all + ' kept');
}
let c = 0; const box = (x, y, z, s) => { c++; assert.ok(y > -.02 && y < 2.2 && s.every(v => v > 0)); }; bench(box); assert.equal(c, BENCH_BOXES); bins(box); board(box);
assert.ok(read('public/props-ext/sign-extras.js').includes('ppl?.dispose()'));
// Han River parks: the stored trees are what the script makes from today's roads, buildings and terrain, on their tile and apart
const { build, encode } = await import('../scripts/build-han-park-trees.mjs'), made = build(), file = fs.readFileSync(new URL('../public/data/han-park-trees.bin', import.meta.url));
assert.ok(encode(made).equals(file), 'rerun scripts/build-han-park-trees.mjs');
const stands = readTrees(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)); let nt = 0; assert.equal(stands.size, made.length);
for (const { i, j, trees } of made) {
  const L = stands.get('t' + i + ',' + j); assert.equal(L.length, trees.length);
  L.forEach(([x, y, z, k, h], n) => { nt++; assert.ok(Math.hypot(x - trees[n][0], z - trees[n][2]) < .02 && Math.abs(y - trees[n][1]) < .02 && y > 3.6 && y < 40 && k < 3 && h > 6 && h < 13 && Math.floor(x / TILE) === i && Math.floor(z / TILE) === j, [x, y, z].join()); });
}
assert.ok(nt > 8000 && nt < 25000, nt + ' trees');
// Test the shipped, centimetre-quantized stems against the two basins,
// the deck on the west side and the sloping seats on the east side.
{
  let nearby = 0;
  for (const trees of stands.values()) for (const [x, , z] of trees) {
    const [s, v] = mulbitLocal(x, z);
    if (s < -44 || s > 200 || Math.abs(v) > 40) continue;
    nearby++;
    const upper = s >= UP.s0 && s <= UP.s1 && v >= UP.v0 - 9.5 && v <= UP.v1 + 8;
    const rim = s >= -2.4 && s <= 124 && v >= UP.v0 - 9.5 && v <= UP.v1 + 1;
    const lower = s >= LOW.s0 - 2 && s <= FALL.s + FALL.run * FALL.n && v >= LOW.v0 - 1 && v <= LOW.v1 + 1;
    const steps = s >= -22 && s <= -12 && v >= UP.v0 && v <= UP.v1;
    assert.ok(!(upper || rim || lower || steps), 'park tree in Mulbit Square at ' + [x, z]);
  }
  assert.ok(nearby > 0, 'retain the trees along the paths outside Mulbit Square');
}
// close by the given trees are checked against what stands there, and no other tree is planted
const given = [[10, 0, -8, 1, 8, 0], [25, 0, 5, 0, 8, 0], [40, 0, -9, 0, 9, 0]], rv = planter({ free, H, river: true, trees: given }); for (const _ of rv.way(path.pts, path.w)); for (const _ of rv.groves(0, -60, 200, 14));
assert.deepEqual(rv.out.trees, [given[0], given[2]], 'only the given trees that stand free'); assert.ok(rv.out.fol.length > 60 && !rv.out.fol.some(f => f[0] === T.hedge || f[0] === T.ball), 'no clipped beds by the river'); assert.ok(RIVER.hedge);
// estate lawn lies in the terrain wherever plain ground was listed
assert.match((await import('node:child_process')).execFileSync(process.execPath, ['scripts/paint-estate-green.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }), / 0 points/);
assert.match((await import('node:child_process')).execFileSync(process.execPath, ['scripts/paint-park-lawn.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }), / 0 points/);
// The ground beside the park paths is green, not paving (paint-path-green-seoul.py): the wooded bank of Seokchon Lake, x, z in metres.
{
  const { decodeTerrainTile } = await import('../src/chunk-format.js'), b = (await import('node:fs')).readFileSync(new URL('../public/chunks/height_10_6.bin', import.meta.url)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const [x, z] of [[10790, 6250], [10810, 6240], [10760, 6270], [10650, 6300]]) assert.equal(t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] > 0, true, `paving in the park at ${x}, ${z}`);
}
// the new estates have at least the estimated share of planted ground
assert.match((await import('node:child_process')).execFileSync(process.execPath, ['scripts/fill-estate-green.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }), / 0 points/);
// Apartment estates: beds and trees only on the measured ground, the same every time, and nothing of a wide park
const raw = fs.readFileSync(new URL('../public/data/seoul-estate-green.bin', import.meta.url)), yards = readGreen(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
assert.equal(raw.length, 2 + yards.size * 84); assert.ok(yards.size > 3000);
const helio = [...yards].find(([k]) => { const [i, j] = k.slice(1).split(',').map(Number); return i === Math.floor((127.107 - 126.978) * 88237.38 / TILE) && j === Math.floor((37.5665 - 37.4975) * 110950 / TILE); });
assert.ok(helio, 'Helio City has planted ground');
const [ex, ez] = helio[0].slice(1).split(',').map(v => v * TILE), onGreen = (x, z) => greenAt(helio[1], x - ex, z - ez);
const yard = () => { const p = planter({ free: (x, z) => x >= ex && x < ex + TILE && z >= ez && z < ez + TILE && onGreen(x, z), H: () => 20, yard: true }); for (const _ of p.estate(ex, ez, helio[1].yaw, onGreen)); return p.out; };
const Y = yard(); assert.deepEqual(Y, yard(), 'the same estate gets the same planting');
let points = 0; for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) points += onGreen(ex + i * 10, ez + j * 10);
assert.ok(Y.trees.length > points * .3 && Y.trees.length < points * 1.5, Y.trees.length + ' trees on ' + points + ' points'); assert.ok(Y.fol.length > points); assert.equal(Y.box.length, 0, 'no kerbs in the lawn');
for (const [x, , z] of Y.trees) assert.ok(onGreen(x, z)); const nearGreen = (x, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => onGreen(x + a, z + b))); // a bed follows its 1 m pieces
for (const f of Y.fol) assert.ok(nearGreen(f[1], f[3]) && f[0] !== T.silver && f[0] !== T.muhly);
// A piece of a yard that ends after 6 m gets no clipped bed (it looked like a dark patch on the paving), a park path still does
for (const [yard, len, want] of [[true, 7, 0], [true, 40, 1], [false, 7, 1]]) { let n = 0; for (let i = 0; i < 30; i++) { const p = planter({ free: x => x > 0 && x < len, H: () => 20, yard }); for (const _ of p.way([[-20, i * 50], [60, i * 50]], 2)); n += p.out.fol.filter(f => f[0] === T.hedge || f[0] === T.yew || f[0] === T.azalea).length; } assert.equal(n > 0, !!want, `${yard ? 'yard' : 'park'} ${len} m: ${n}`); }
// river paths get lamps too, one row for a walk and a cycle way side by side, and none where a model brings its own
const L2 = rv.out.lamps.length; assert.ok(L2 >= 4, 'lamps by the river'); for (const _ of rv.way(path.pts.map(([x, z]) => [x, z - 5]), 3)); rv.out.lamps.forEach((a, i) => { for (let j = 0; j < i; j++) assert.ok(Math.hypot(a[0] - rv.out.lamps[j][0], a[2] - rv.out.lamps[j][2]) > 13, 'lamps apart'); });
const own = planter({ free, H, river: true, trees: [], lit: () => true }); for (const _ of own.way(path.pts, path.w)); assert.equal(own.out.lamps.length, 0);
// Drawing: the picture takes the plants in view, on both renderers. WebGL asks each mesh for the count of its shadow. WebGPU does not and draws
// the shadows before the picture, so there the lists are whole between two pictures.
{
  const kept = { fetch: globalThis.fetch, document: globalThis.document, setInterval, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, __game: globalThis.__game }, jobs = []; let tick;
  const park = [-60, -60, 60, -60, 60, 60, -60, 60], g2d = new Proxy({}, { get: (_, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} }), set: () => true });
  Object.assign(globalThis, {
    fetch: async u => String(u).endsWith('seoul-small-parks.json') ? { json: async () => ({ p: [['', 0, park]] }) } : { ok: false, json: async () => { throw 0; }, status: 404 },
    document: { baseURI: 'http://x/', createElement: () => ({ getContext: () => g2d }) }, setInterval: f => (tick = f, 0), requestAnimationFrame: f => jobs.push(f), cancelAnimationFrame() {},
  });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, .3, 5000), other = new THREE.PerspectiveCamera();
  scene.userData.smallParkTaken = new Map([[0, []]]);
  globalThis.__game = { camera, st: { pos: { x: 0, z: 0 } }, heightAt: () => 0, coverAt: () => 2, streamer: { roadWaysAround: () => [], roadsOfChunk: () => [], collider: { kindAt: () => 0, hits: () => false, extra: [] } } };
  let first = 0; scene.onAfterRender = () => { first++; };
  const plants = createParkPlanting({ THREE }, scene), run = async n => { while (n--) { await new Promise(r => setTimeout(r, 0)); tick(); while (jobs.length) jobs.shift()(); } };
  // Keep the atlas pending while the main WebGL picture queues the real plant material.
  const oldWork = globalThis.__koopWork;
  let finish;
  globalThis.__koopWork = { run: steps => new Promise(resolve => {
    finish = () => { let part; do part = steps.next(); while (!part.done); resolve(part.value); };
  }) };
  await run(12);
  globalThis.__koopWork = oldWork;
  const warmed = [], renderer = { isWebGLRenderer: true, worldPass: true, extensions: { has: k => k === 'KHR_parallel_shader_compile' },
    getRenderTarget: () => ({}), compile: (...args) => warmed.push(args) };
  scene.onBeforeRender(renderer, null, other);
  scene.onBeforeRender({ ...renderer, worldPass: false }, null, camera);
  scene.onBeforeRender({ ...renderer, extensions: { has: () => false } }, null, camera);
  assert.equal(warmed.length, 0);
  scene.onBeforeRender(renderer, null, camera);
  scene.onBeforeRender(renderer, null, camera);
  assert.equal(warmed.length, 1);
  const [[pending, eye, world]] = warmed;
  assert.equal(eye, camera); assert.equal(world, scene);
  assert.equal(pending.parent, null, 'no plants before the atlas is ready');
  finish(); await run(2);
  const meshes = ['park-plants', 'park-plants-light'].map(n => scene.getObjectByName(n)), counts = () => meshes.map(m => m ? m.count : 0), sum = L => L.reduce((a, b) => a + b, 0);
  assert.equal(pending.material, meshes.find(Boolean).material);
  assert.ok(pending.material.map.image.data);
  const look = (x, z) => { camera.position.set(0, 1.7, 0); camera.lookAt(x, 1.7, z); camera.updateMatrixWorld(); };
  const picture = (renderer, eye = camera) => { scene.onBeforeRender(renderer, null, eye); const n = counts(); scene.onAfterRender(renderer, null, eye); return n; }, gl = {}, gpu = { drawsLists: true };
  look(50, 0); const all = picture(gl, other), seen = picture(gl);
  assert.ok(sum(all) > 300 && sum(seen) > 20 && sum(seen) < sum(all) * .6, seen + ' of ' + all); assert.deepEqual(counts(), seen);
  assert.deepEqual([picture(gpu), counts(), picture(gpu), counts(), picture(gpu, other)], [seen, all, seen, all, all]);
  // The WebGPU picture is shifted by another part of a pixel each time. That is no new view.
  const sent = meshes.map(m => m?.instanceMatrix.version);
  for (let i = 0; i < 16; i++) { camera.setViewOffset(160, 90, i * .37 % 1 - .5, i * .61 % 1 - .5, 160, 90); assert.deepEqual(picture(gpu), seen); }
  camera.clearViewOffset(); assert.deepEqual(meshes.map(m => m?.instanceMatrix.version), sent);
  look(-50, 0); picture(gpu); const at = m => m ? Array.from({ length: m.count }, (_, i) => [...m.instanceMatrix.array.subarray(i * 16 + 12, i * 16 + 15)].join()).sort().join() : '';
  const back = meshes.map(at); look(50, 0); picture(gpu); assert.deepEqual(meshes.map(at), back, 'no plant lost or doubled');
  assert.ok(first > 20, 'the hook of the scene still runs');
  // Exercise both ends of the shared budget. The final plant is beyond
  // capacity. Moving the player forces a refill on each quality change.
  const bed = plants.done.values().next().value;
  for (const [low, split, cap] of [[false, 1500, 9000], [true, 0, 1500], [false, 3000, 9000]]) {
    globalThis.__game.env = { quality: low ? 'low' : 'high' };
    globalThis.__game.st.pos.x = globalThis.__game.st.pos.x ? 0 : 7;
    const f = bed.f = new Float32Array(3001 * 18);
    for (let i = 0; i <= 3000; i++) {
      const row = i * 18;
      new THREE.Matrix4().makeTranslation(1 + i / 4096, 0, 0).toArray(f, row);
      f[row + 16] = (i + 1) / 4096;
      f[row + 17] = i < split ? 1 : 4;
    }
    tick(); picture(gpu);
    assert.equal(plants.count, cap);
    for (const [name, begin, end, type] of [['park-plants', 0, split, 1], ['park-plants-light', split, cap / (low ? 2 : 3), 4]]) {
      const mesh = scene.getObjectByName(name), copies = low ? 2 : 3;
      assert.equal(mesh?.count ?? 0, (end - begin) * copies);
      for (let i = begin; i < end; i++) for (let j = 0; j < copies; j++) {
        const at = (i - begin) * copies + j;
        assert.equal(mesh.instanceMatrix.array[at * 16 + 12], 1 + i / 4096);
        for (let c = 0; c < 3; c++) assert.equal(mesh.instanceColor.array[at * 3 + c], (i + 1) / 4096);
        assert.equal(mesh.geometry.attributes.aType.array[at], type + (j ? 8 : 0));
      }
    }
  }
  plants.dispose();
  // Two tiles of a tree-lined KAIST approach. Leave the intersecting road,
  // the bridge, a building and the water clear, including across tile edges.
  const verges = await import('../public/props-ext/kaist-verges.js');
  const roads = [
    { c: 2, w: 14, pts: [[33860, 133190], [34160, 133190]] },
    { c: 4, w: 5, pts: [[34000, 133130], [34000, 133250]] },
    { c: 2, w: 14, bridge: true, pts: [[33860, 133150], [34160, 133150]] },
  ];
  const game = globalThis.__game, trees = new Set();
  game.st.pos = { x: 34000, z: 133190 };
  game.coverAt = x => x > 34100 ? 3 : 5;
  game.streamer.collider.hits = p => p.x < 33900;
  game.streamer.roadWaysAround = () => roads;
  game.streamer.addTrees = (species, matrices) => {
    trees.add(matrices);
    return () => trees.delete(matrices);
  };
  const verge = createParkPlanting({ THREE }, scene, undefined, verges);
  await run(45);
  const positions = [...verge.done.values()].flatMap(d => Array.from(d.at));
  assert.ok(positions.length > 12 && trees.size);
  assert.ok([...verge.done.values()].some(d => d.f.length));
  const unique = new Set();
  for (let i = 0; i < positions.length; i += 2) {
    const x = positions[i], z = positions[i + 1];
    assert.ok(x >= 33900 && x <= 34100 && Math.abs(x - 34000) > 5);
    assert.ok(Math.abs(z - 133190) > 9 && Math.abs(z - 133190) < 14);
    unique.add(x + ',' + z);
  }
  assert.equal(unique.size * 2, positions.length);
  verge.dispose();
  assert.equal(trees.size, 0);
  Object.assign(globalThis, { fetch: kept.fetch, document: kept.document, setInterval: kept.setInterval, requestAnimationFrame: kept.raf, cancelAnimationFrame: kept.caf, __game: kept.__game });
  console.log('plants drawn: ' + seen + ' of ' + all);
}
console.log('park-planting: PASS (' + tri + ' triangles a plant, ' + A.fol.length + ' plants and ' + A.trees.length + ' trees on 200 m of path, ' + nt + ' trees in the Han River parks)');
