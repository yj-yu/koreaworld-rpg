// 농촌 농기계(public/data/farm, scripts/bake-farm-vehicles.mjs, public/traffic-ext/farm-vehicles.js) 검사:
// 1) index.bin이 모든 칸을 나열, 형식, 수량, 모두 남한 범위(data/overture-korea-cores.json region) 안
// 2) 세운 차 표본(10대마다 1대): 건물 밖, 모든 길(c 0~5) 반폭 + 0.8 m 밖. 움직이는 트랙터 길의 모든 점: 건물 밖, 차가 다니는 길(c 0~4) 반폭 + 0.3 m 밖
// 3) 런타임(han-water.js 고리): 지형 없으면 0대, 낮에 세운 차 + 움직이는 트랙터, 밤엔 움직이는 트랙터 0, 메시 1개, 셰이더 주입
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { O, cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd(), D = 'public/data/farm', ix = fs.readFileSync(`${D}/index.bin`), list = [];
for (let i = 0, n = ix.readUInt16LE(0); i < n; i++) list.push(`f_${ix.readInt16LE(2 + i * 4)}_${ix.readInt16LE(4 + i * 4)}.bin`);
assert.deepEqual(list.slice().sort(), fs.readdirSync(D).filter(f => f.startsWith('f_')).sort(), 'index lists every tile');
const REG = JSON.parse(fs.readFileSync('data/overture-korea-cores.json', 'utf8')).region, inBox = (lo, la, b) => lo >= b[0] && la >= b[1] && lo <= b[2] && la <= b[3];
const inKorea = (x, z) => { const lo = x / O.kx + O.lon, la = O.lat - z / O.kz; return inBox(lo, la, REG.bbox) && (REG.keep.some(b => inBox(lo, la, b)) || !REG.drop.some(b => inBox(lo, la, b))); };
const parked = [], routes = [], kinds = [0, 0];
for (const f of list) {
  const [, gx, gz] = f.match(/^f_(-?\d+)_(-?\d+)/).map(Number), b = fs.readFileSync(`${D}/${f}`), X0 = gx * 16000, Z0 = gz * 16000;
  assert.equal(b.readUInt32LE(0), 0x544d5246, f);
  const np = b.readUInt16LE(4), nr = b.readUInt16LE(6); let o = 8;
  for (let i = 0; i < np; i++, o += 6) { const m = b[o + 5]; assert.ok(m <= 1, f); kinds[m]++; parked.push([X0 + b.readUInt16LE(o) / 4, Z0 + b.readUInt16LE(o + 2) / 4, b[o + 4] * Math.PI / 128, m]); }
  for (let r = 0; r < nr; r++) { const n = b.readUInt16LE(o), rx = b.readInt32LE(o + 2), rz = b.readInt32LE(o + 6); o += 10; const q = []; for (let i = 0; i < n; i++, o += 4) q.push([(rx + b.readUInt16LE(o)) / 4, (rz + b.readUInt16LE(o + 2)) / 4]); routes.push(q); }
  assert.equal(o, b.length, `${f} length`);
}
assert.ok(kinds[0] >= 40000 && kinds[1] >= 50000 && routes.length >= 800, `tractors ${kinds[0]}, trucks ${kinds[1]}, routes ${routes.length}`);
assert.equal(parked.filter(([x, z]) => !inKorea(x, z)).length, 0, 'all parked inside South Korea');
const hitB = pts => { const tx = Math.floor(pts[0][0] / 500), tz = Math.floor(pts[0][1] / 500); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (cellOf(tx + a, tz + c).b.some(B => pts.some(([x, z]) => inPoly(x, z, B)))) return true; return false; };
const hitR = (pts, maxC, g) => { const tx = Math.floor(pts[0][0] / 500), tz = Math.floor(pts[0][1] / 500); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [hw, P, rc] of cellOf(tx + a, tz + c).r) { if (rc > maxC) continue; for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + g)) return true; } return false; };
let bad = 0, n = 0;
for (let i = 0; i < parked.length; i += 10) {
  const [x, z, y, m] = parked[i], [hl, hw] = m ? [2.3, 0.9] : [1.6, 0.8], fx = Math.sin(y), fz = Math.cos(y), pts = [[x, z]];
  for (const a of [hl, -hl]) for (const s of [hw, -hw]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  n++; if (hitB(pts) || hitR(pts, 5, 0.8)) bad++;
}
assert.equal(bad, 0, `${bad} of ${n} parked farm vehicles in a building or on a road`);
let rb = 0, rp = 0;
for (const q of routes) for (const [x, z] of q) { rp++; if (hitB([[x, z]]) || hitR([[x, z]], 4, 0.3 + 0.9)) rb++; }
assert.equal(rb, 0, `${rb} of ${rp} route points in a building or in a traffic lane`);

// 런타임
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return { ok: false, status: 404 };
};
const r0 = routes.find(q => q.length > 20), [px, pz] = r0[Math.floor(r0.length / 2)];
let terrain = false;
globalThis.__game = { month: 5, streamer: { hasTerrainAt: () => terrain }, heightAt: () => 12, coverAt: () => 0 };
const scene = new THREE.Scene(), { createHanWater } = await import('../public/hanriver/han-water.js'), hw = createHanWater({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 30 && !globalThis.__game.farmVehicles; k++) await new Promise(r => setTimeout(r, 20));
const fv = globalThis.__game.farmVehicles; assert.ok(fv, 'farm vehicles loaded through han-water.js');
const P = new THREE.Vector3(px, 0, pz), tick = async tod => { for (let k = 0; k < 6; k++) { hw.update(0.8, P, tod); await new Promise(r => setTimeout(r, 30)); } return fv.mesh.count; };
assert.equal(await tick('noon'), 0, 'nothing before the terrain tile is loaded');
terrain = true;
const day = await tick('noon'), dayShown = fv.shown.slice(), night = await tick('night'), nightShown = fv.shown.slice();
assert.ok(dayShown[2] >= 1, `moving tractor by day (${dayShown})`);
assert.ok(dayShown[0] + dayShown[1] >= 1, `parked farm vehicles near the route (${dayShown})`);
assert.equal(nightShown[2], 0, 'no moving tractor at night');
assert.equal(night, nightShown[0] + nightShown[1], 'parked vehicles stay at night');
// 높이는 지형(12 m), 메시 1개
const M = new THREE.Matrix4(), V = new THREE.Vector3(); fv.mesh.getMatrixAt(0, M); V.setFromMatrixPosition(M); assert.ok(Math.abs(V.y - 12) < 0.05, 'on the terrain');
assert.equal(scene.children.filter(o => o.name === 'farm-vehicles').length, 1, '1 instanced mesh');
const sh = { vertexShader: '#include <common>\nvoid main(){\n#include <begin_vertex>\n}' }; fv.mesh.material.onBeforeCompile(sh);
assert.match(sh.vertexShader, /attribute float iKind;[\s\S]*abs\(aPart - iKind\) > \.5/, 'part collapse injected');
// Compare the runtime's packed parking lookup with the independently
// decoded national records. Include both kinds of tile (with and without
// tractor routes), negative origins, and a return to a cached tile.
for (const [x, z] of [[-5757, 199715], [161687, 35876.5], [-45644.25, 451211.75], [-5757, 199715]]) {
  P.set(x, 0, z);
  await tick('night');
  const expected = parked.filter(([u, v]) => Math.hypot(u - x, v - z) < 350)
    .map(([u, v, yaw, kind]) => [Math.hypot(u - x, v - z), u, v, Math.fround(yaw), kind])
    .sort((a, b) => a[0] - b[0]).slice(0, 64);
  assert.ok(expected.length > 0);
  assert.deepEqual(fv.near.map(row => row.slice(0, 5)), expected, 'nearby vehicles at ' + [x, z]);
}
hw.dispose(); assert.ok(!scene.children.includes(fv.mesh), 'disposed');
console.log(`[PASS] farm vehicles: ${kinds[0]} tractors + ${kinds[1]} trucks parked, ${routes.length} tractor routes in ${list.length} tiles; ${n} parked samples and ${rp} route points clear; runtime day ${day} (moving ${dayShown[2]}), night ${night} (moving 0), 1 mesh`);
process.exit(0);
