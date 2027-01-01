// [BLDG-A] V75 regional KTX station halls (public/props-ext/station-halls.js + station-halls.json, scripts/bake-station-halls.mjs;
// gpu-a shots-1214-p and -q: Daejeon station and its east plaza 36.33178,127.43411, Gangneung 37.76406,128.89916 read as ordinary blocks)
//  1. the JSON: halls from OSM building=train_station footprints (closed, counter-clockwise, 300 m2 or more), Daejeon and Gangneung among
//     them, all outside the Seoul chunks, estimated flag set where OSM gives no height, front edge index valid, depth rows per 3 m
//  2. buildHalls at Daejeon (drawn block, over the tracks): one geometry with a walk-under collider (rt at OVER_Y over the ground, top over
//     rt + 6), columns off the drawn tracks; nothing outside R
//  3. Gangneung (the chunk building covers it): dressing only (no collider), canopy at CAN_Y over the ground in front of the front edge,
//     forecourt strips outside the footprint; vertex colours in 0..1; finite positions
//  4. the module: createStationHalls follows window.__game.st.pos, adds one mesh named station-halls and its colliders, removes them
//     when the player leaves and on dispose
// Run: node tests/regional-station-halls.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const J = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8'));
const M = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = M.origin;
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) { const xi = P[2 * i], zi = P[2 * i + 1], xj = P[2 * j], zj = P[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const area = P => { let a = 0; for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) a += P[2 * j] * P[2 * i + 1] - P[2 * i] * P[2 * j + 1]; return a / 2; };
const { buildHalls, createStationHalls, R, OVER_Y, CAN_Y, COV_MK } = await import('../public/props-ext/station-halls.js');
const row = name => J.s.find(r => r[0] === name);
// 1)
{
  assert.ok(J.src.includes('OpenStreetMap') && J.s.length >= 15, 'OSM source and halls');
  for (const r of J.s) {
    const [name, cx, cz, F, fi, h, est, over, cov, depth, ch, cols, id] = r;
    assert.ok(F.length >= 6 && F.length % 2 === 0 && fi >= 0 && fi < F.length / 2, name + ' footprint and front');
    assert.ok(Math.abs(area(F)) >= 300, name + ' area');
    assert.ok(h > 0 && (est === 0 || est === 1) && cov >= 0 && cov <= 1 && Array.isArray(depth) && Array.isArray(cols) && ch >= 0 && id > 0, name + ' fields');
    assert.ok(!M.chunks[Math.floor(cx / 500) + ',' + Math.floor(cz / 500)], name + ' outside Seoul');
    assert.ok(depth.every(d => d >= 0 && d <= 35), name + ' depth');
  }
  for (const [n, la, lo] of [['대전역', 36.33178, 127.43411], ['강릉', 37.76406, 128.89916]]) {
    const r = row(n), [x, z] = xz(la, lo); assert.ok(r, n + ' hall');
    console.log(`[info] ${n}: ${Math.round(Math.abs(area(r[3])))} m2, centre ${Math.hypot(r[1] - x, r[2] - z).toFixed(0)} m from the shot spot, h ${r[5]}${r[6] ? ' est' : ''}, over ${r[7]}, cov ${r[8]}, forecourt ${Math.min(...r[9])} to ${Math.max(...r[9])} m`);
    assert.ok(Math.hypot(r[1] - x, r[2] - z) < 250, n + ' near the shot spot');
  }
  console.log(`[PASS] 1. ${J.s.length} halls from OSM footprints (${J.s.filter(r => r[8] < COV_MK).length} drawn as blocks)`);
}
const H = () => 40;
// 2)
{
  const r = row('대전역'), b = buildHalls(THREE, [r], r[1], r[2], H);
  assert.equal(r[7], 1, 'Daejeon over the tracks'); assert.ok(r[8] < COV_MK, 'Daejeon drawn as a block');
  assert.equal(b.colls.length, 1); const c = b.colls[0];
  assert.ok(Math.abs(c.rt - (40 + OVER_Y)) < .01 && c.top >= c.rt + 6 && c.x0 < c.x1 && c.z0 < c.z1 && c.pts.length === r[3].length, 'walk-under collider');
  assert.ok(b.P.every(Number.isFinite) && b.C.every(v => v >= 0 && v <= 1) && b.I.every(i => i < b.P.length / 3), 'finite geometry');
  assert.ok(r[11].length >= 8, 'columns');
  const far = buildHalls(THREE, [r], r[1] + R + 10, r[2], H); assert.equal(far.I.length + far.colls.length, 0, 'nothing outside R');
  console.log(`[info] Daejeon: ${b.P.length / 3} vertices, ${b.I.length / 3} triangles, ${r[11].length / 2} columns, collider top ${c.top} rt ${c.rt}`);
  console.log('[PASS] 2. Daejeon: raised concourse with a walk-under collider');
}
// 3)
{
  const r = row('강릉'), b = buildHalls(THREE, [r], r[1], r[2], H), F = r[3], n = F.length / 2, fi = r[4];
  assert.ok(r[8] >= COV_MK && b.colls.length === 0, 'Gangneung: dressing only');
  const cy = 40 + CAN_Y; let can = 0, out = 0;
  for (let i = 0; i < b.P.length; i += 3) { const y = b.P[i + 1]; if (Math.abs(y - cy) < .01 || Math.abs(y - cy - .4) < .01) can++; if (Math.abs(y - 40.05) < .01 && !pip(b.P[i], b.P[i + 2], F)) out++; }
  const ax = F[2 * fi], az = F[2 * fi + 1], bx = F[2 * ((fi + 1) % n)], bz = F[2 * ((fi + 1) % n) + 1];
  console.log(`[info] Gangneung: front edge ${Math.hypot(bx - ax, bz - az).toFixed(1)} m, ${b.P.length / 3} vertices, canopy vertices ${can}, forecourt vertices outside ${out}`);
  assert.ok(can >= 8 && out >= 4, 'canopy and forecourt');
  assert.ok(b.P.every(Number.isFinite) && b.C.every(v => v >= 0 && v <= 1), 'finite geometry');
  console.log('[PASS] 3. Gangneung: glass front, canopy and forecourt on the chunk building');
}
// 4)
{
  const ex = []; globalThis.window = globalThis;
  const r = row('대전역'), pos = { x: r[1], z: r[2] };
  globalThis.__game = { st: { pos }, streamer: { collider: { extra: ex, addExtra(l) { ex.push(...l); } } } };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => J });
  const scene = new THREE.Scene(), sh = createStationHalls({ THREE }, scene, H);
  const wait = async f => { for (let k = 0; k < 60 && !f(); k++) await new Promise(res => setTimeout(res, 100)); };
  await wait(() => scene.getObjectByName('station-halls'));
  const m = scene.getObjectByName('station-halls');
  assert.ok(m && m.isMesh && ex.length === 1 && ex[0].stationHall, 'mesh and collider while near');
  assert.equal(scene.children.filter(o => o.name === 'station-halls').length, 1, 'one mesh');
  pos.x += 20000; await wait(() => !scene.getObjectByName('station-halls'));
  assert.ok(!scene.getObjectByName('station-halls') && ex.length === 0, 'removed when far');
  pos.x -= 20000; await wait(() => scene.getObjectByName('station-halls'));
  assert.ok(scene.getObjectByName('station-halls') && ex.length === 1, 'back near');
  sh.dispose(); assert.ok(!scene.getObjectByName('station-halls') && ex.length === 0, 'disposed');
  globalThis.fetch = realFetch;
  console.log('[PASS] 4. module follows the player, one mesh, colliders added and removed');
}
console.log('=== REGIONAL STATION HALLS TESTS PASSED ===');
process.exit(0);
