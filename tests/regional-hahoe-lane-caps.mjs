// 하회 흙길 꺾임,만남 덮개(public/props/hanok-lanes.js, DIRT_Q): gpu-a shots-1215-k 하회 hh0 90도, hh2 180도, hh4 0도,270도에 흙바닥 위 회색 보도블록 판이
// 군데군데 남음. 골목(folkLanes 로 등급 6 보행로가 된 길)의 흙판은 토막마다 길 폭만큼 곧게 놓여, 꺾인 곳 바깥 쐐기와 길이 만나는 자리에
// 워커 보행로 판(등급 6, 회색 보도블록 색)이 드러남. 이제 흙길 마을에서는 꼭짓점마다 (폭 + 0.3) 정사각 흙판을 덧놓음. 자갈 마을(교촌,황남)은 그대로
// Run: node tests/regional-hahoe-lane-caps.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const HLM = await import('../public/props/hanok-lanes.js'), HL = HLM.make(L), Q = HL.quartersOf(O);
const RY6 = 0.075;
// an item's footprint (yaw = atan2(ux, uz): local z along the lane, local x across)
const covers = (it, x, z) => { const dx = x - it.x, dz = z - it.z, s = Math.sin(it.yaw), c = Math.cos(it.yaw); return Math.abs(dx * c - dz * s) <= it.s[0] / 2 && Math.abs(dx * s + dz * c) <= it.s[2] / 2; };
// an L-shaped lane (east 30 m, then south 30 m) and a T junction meeting its first leg, at a quarter centre
function run(id) {
  const [, la, lo] = HLM.QUARTERS.find(q => q[0] === id), [qx, qz] = toXZ(la, lo);
  // keep the whole bend inside one 500 m chunk
  const tx = Math.floor(qx / 500), tz = Math.floor(qz / 500), x = tx * 500 + 200, z = tz * 500 + 200, w = 4, hw = w / 2;
  const roads = [{ c: 6, w, pts: [[x, z], [x + 30, z], [x + 30, z + 30]] }, { c: 6, w, pts: [[x + 15, z - 25], [x + 15, z]] }];
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex([], b => [b.x0, b.z0, b.x1, b.z1]), H = () => 80;
  const out = HL.place({ tx, tz, bAt, rd, H, roads, coll: [], Q }), st = HLM.make(L).placeSteps?.last || HL.placeSteps?.last;
  const slabs = out.filter(it => it.s[1] === 0.3);
  // outer corner of the bend (east leg turning south: outside is +x, -z) and the corners where the T meets the first leg
  const pts = { bend: [x + 30 + 0.8 * hw, z - 0.8 * hw], teeW: [x + 15 - hw - 0.3, z - hw + 0.3], teeE: [x + 15 + hw + 0.3, z - hw + 0.3] };
  const cov = Object.fromEntries(Object.entries(pts).map(([k, [px, pz]]) => [k, slabs.some(it => covers(it, px, pz))]));
  for (const it of slabs) assert.ok(it.y + 0.15 >= H() + RY6 - 0.05 && it.y + 0.15 <= H() + RY6 + 0.2, 'slab top just above the lane');
  return { slabs, cov };
}
// 1. Hahoe (dirt): bend and junction corners covered by earth
{
  const { slabs, cov } = run('hahoe');
  assert.ok(cov.bend, 'outer corner of the bend covered');
  assert.ok(cov.teeW && cov.teeE, 'corners where the T meets covered');
  const caps = slabs.filter(it => Math.abs(it.s[0] - it.s[2]) < 1e-6 && Math.abs(it.s[0] - 4.3) < 1e-6);
  assert.ok(caps.length >= 4 && caps.length <= 5, `one cap per distinct vertex (${caps.length})`);
  console.log(`[PASS] 1. Hahoe: the outer corner of a bend and both corners of a T junction are earth (${caps.length} vertex caps, ${slabs.length} earth pieces)`);
}
// 2. gravel quarters (Gyochon, Hwangnam) unchanged: no caps
for (const id of ['gyochon', 'hwangnam']) {
  const { slabs, cov } = run(id);
  assert.equal(slabs.filter(it => Math.abs(it.s[0] - it.s[2]) < 1e-6).length, 0, `${id}: no caps`);
  assert.ok(!cov.bend, `${id}: bend as before`);
}
console.log('[PASS] 2. Gyochon and Hwangnam (gravel lanes) unchanged: no vertex caps');
// 3. tiled folk houses (scripts/blender/gen_palaces.py minga): hipped-gable roofs except narrow wings, varied bays, stone band; GLBs within budget
//    (shots-1215-k hh2 270, hh3 90, hh4 90: long straight gable roofs over an even door grid read as grey barracks)
{
  const py = fs.readFileSync('scripts/blender/gen_palaces.py', 'utf8');
  assert.match(py, /rk = 'matbae' if not main and rd < 4\.2 else 'paljak'/, 'gable only on narrow wings');
  assert.match(py, /if tiled and door and nb > 2:/, 'bays varied on tiled houses');
  assert.match(py, /if tiled:\n\s+bv0, bv1 = /, 'stone band on tiled houses');
  let bytes = 0; for (let i = 1; i <= 6; i++) bytes += fs.statSync(`public/models/heroes/palace-kr-hanok-hahoe-${i}.glb`).size;
  assert.ok(bytes < 1.6e6, `six Hahoe GLBs ${bytes} B under 1.6 MB`);
  console.log(`[PASS] 3. tiled folk houses: hipped-gable roofs except narrow wings, varied bays, stone band; six Hahoe GLBs ${(bytes / 1e6).toFixed(2)} MB`);
}
// 4. field rows in the folk village (shots-1215-k hh1 90 deg: the OSM farmland 110 to 200 m east of hh1 was one flat dark slab): every 10 m
//    farmland cell (cover 11) gets three crop ridges, clear of lanes and buildings; other covers and the gravel quarters get none
for (const id of ['hahoe', 'gyochon']) {
  const [, la, lo] = HLM.QUARTERS.find(q => q[0] === id), [qx, qz] = toXZ(la, lo);
  const tx = Math.floor(qx / 500), tz = Math.floor(qz / 500), x0 = tx * 500, z0 = tz * 500;
  // a 60 x 40 m field at chunk-local (200..260, 300..340), a lane across it at local z 320, a house at its west end
  const inF = (x, z) => x >= x0 + 200 && x < x0 + 260 && z >= z0 + 300 && z < z0 + 340;
  const cover = (x, z) => inF(x, z) ? 11 : 4;
  const roads = [{ c: 6, w: 3.4, pts: [[x0 + 180, z0 + 320], [x0 + 280, z0 + 320]] }];
  const house = { k: 2, x0: x0 + 200, z0: z0 + 300, x1: x0 + 210, z1: z0 + 310, pts: [x0 + 200, z0 + 300, x0 + 210, z0 + 300, x0 + 210, z0 + 310, x0 + 200, z0 + 310], h: 5 };
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex([house], b => [b.x0, b.z0, b.x1, b.z1]), H = () => 80;
  const out = HL.place({ tx, tz, bAt, rd, H, roads, coll: [house], Q, cover }), rows = out.filter(it => Math.abs(it.s[1] - 0.22) < 1e-6);
  if (id === 'gyochon') { assert.equal(rows.length, 0, 'no field rows in a gravel quarter'); continue; }
  // 24 cells, minus the house cell and the lane cells: three ridges per kept cell, a few dropped where a ridge meets the lane
  assert.ok(rows.length >= 30 && rows.length <= 72, `rows ${rows.length}`);
  for (const it of rows) {
    assert.ok(inF(it.x, it.z), 'rows only on farmland');
    assert.ok(!rd(it.x, it.z, 0.5, 7), 'rows clear of the lane');
    assert.ok(!sp.pip(it.x, it.z, house.pts), 'rows clear of the house');
    assert.ok(Math.abs(it.y - (H() + 0.06)) < 1e-6 && it.col[1] > it.col[0] && it.col[1] > it.col[2], 'low green crop ridge on the ground');
  }
  // one direction per 50 m block
  assert.equal(new Set(rows.map(it => it.yaw.toFixed(6))).size <= 2, true, 'one or two directions in a 60 x 40 m field');
  console.log(`[PASS] 4. Hahoe field rows: ${rows.length} crop ridges on a 60 x 40 m field, clear of the lane and the house; Gyochon (gravel) none`);
}
console.log('=== REGIONAL HAHOE LANE CAP TESTS PASSED ===');
