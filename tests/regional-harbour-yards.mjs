// V33 container yard vehicles at Busan New Port and Gwangyang port (scripts/bake-harbour-yards.mjs -> public/data/harbour-yards.bin;
//   runtime public/traffic-ext/harbour-yards.js through public/hanriver/han-water.js, out of the bundle). Yard places are estimated.
//   1. data: both ports have yard lanes (20+ km each) and container bands; every 8 m point of lanes and bands lies on WorldCover built ground
//      (not water), not in a building, clear of carriageways (half width + 2 m), outside Seoul chunks, within 4.5 km of the port point;
//      bands keep 10 m+ from every lane (stacks never in a vehicle's way)
//   2. runtime at Busan New Port: by day straddle carriers, yard trucks and forklifts drive the lanes (all three kinds, on a lane, moving),
//      container stacks stand in the bands; at night most vehicles still run (24 h port, YARD_NIGHT), none in a live gale, stacks stay; far from the ports nothing is drawn
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { O, cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const b = fs.readFileSync('public/data/harbour-yards.bin'); assert.equal(b.readUInt32LE(0), 0x44525948, 'HYRD');
const nl = b.readUInt32LE(4), nb = b.readUInt32LE(8); assert.equal(b.length, 12 + (nl + nb) * 20, 'size');
const seg = i => { const o = 12 + i * 20; return { ax: b.readFloatLE(o), az: b.readFloatLE(o + 4), bx: b.readFloatLE(o + 8), bz: b.readFloatLE(o + 12), y: b.readUInt16LE(o + 16), p: b[o + 18] }; };
const lanes = Array.from({ length: nl }, (_, i) => seg(i)), bands = Array.from({ length: nb }, (_, i) => seg(nl + i));
const LC = new Map(), lcTile = (gx, gz) => { const k = gx + '_' + gz; if (!LC.has(k)) { const f = `public/korea/lc_${k}.bin`; let t = null; if (fs.existsSync(f)) { const u = zlib.inflateRawSync(fs.readFileSync(f)); if (u.readUInt32LE(0) === 0x434c4b53) t = { n: u[4] | u[5] << 8, u }; } LC.set(k, t); } return LC.get(k); };
const lcAt = (x, z) => { const gi = Math.floor(x / 40), gj = Math.floor(z / 40), t = lcTile(Math.floor(gi / 400), Math.floor(gj / 400)); return t ? t.u[8 + (gj - Math.floor(gj / 400) * 400) * t.n + (gi - Math.floor(gi / 400) * 400)] : 255; };
const PORTS = [['Busan New Port', 35.080, 128.800], ['Gwangyang port', 34.902, 127.680]];
const pts = s => { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), out = []; for (let a = 0; a <= L; a += 8) out.push([s.ax + (s.bx - s.ax) * a / L, s.az + (s.bz - s.az) * a / L]); return out; };
let bad = { lc: 0, bld: 0, road: 0, seoul: 0, far: 0 }, n = 0;
for (const s of [...lanes, ...bands]) {
  const [px, pz] = xz(PORTS[s.p][1], PORTS[s.p][2]);
  for (const [x, z] of pts(s)) {
    n++; const tx = Math.floor(x / 500), tz = Math.floor(z / 500), c = cellOf(tx, tz);
    if (lcAt(x, z) !== 0) bad.lc++;
    if (manifest.chunks[tx + ',' + tz]) bad.seoul++;
    if (Math.hypot(x - px, z - pz) > 4500) bad.far++;
    if (c.b.some(B => inPoly(x, z, B))) bad.bld++;
    if (c.r.some(([hw, R, rc]) => { if (rc > 5) return false; for (let i = 0; i + 3 < R.length; i += 2) if (segD(x, z, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 2) return true; return false; })) bad.road++;
  }
}
assert.deepEqual(bad, { lc: 0, bld: 0, road: 0, seoul: 0, far: 0 }, `bad points of ${n}`);
for (let p = 0; p < 2; p++) {
  const km = lanes.filter(s => s.p === p).reduce((a, s) => a + Math.hypot(s.bx - s.ax, s.bz - s.az), 0) / 1000;
  assert.ok(km >= 20 && bands.some(s => s.p === p), `${PORTS[p][0]}: ${km.toFixed(1)} km of lanes`);
  console.log(`[info] ${PORTS[p][0]}: ${km.toFixed(1)} km of yard lanes, ${bands.filter(s => s.p === p).length} container bands`);
}
let close = 0; for (const s of bands) for (const [x, z] of pts(s)) if (lanes.some(l => segD(x, z, l.ax, l.az, l.bx, l.bz) < 10)) close++;
assert.equal(close, 0, `${close} band points within 10 m of a lane`);

// 2. runtime
globalThis.fetch = async url => { const fp = path.join(ROOT, 'public', String(url).replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; } return { ok: false, status: 404 }; };
globalThis.__game = { streamer: { hasTerrainAt: () => true }, heightAt: () => 4, coverAt: () => 0 };
const scene = new THREE.Scene(), { createHanWater } = await import('../public/hanriver/han-water.js'), hw = createHanWater({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 50 && !(globalThis.__game.harbourYards?.lanes); k++) await new Promise(r => setTimeout(r, 20));
const hy = globalThis.__game.harbourYards; assert.ok(hy?.lanes === nl, 'harbour yards loaded through han-water.js');
const busan = lanes.filter(s => s.p === 0), cx = busan.reduce((a, s) => a + s.ax, 0) / busan.length, cz = busan.reduce((a, s) => a + s.az, 0) / busan.length;
const P = new THREE.Vector3(cx, 0, cz), tick = async (tod, k = 3) => { for (let i = 0; i < k; i++) { hw.update(1, P, tod); await new Promise(r => setTimeout(r, 10)); } };
const where = () => { const M = new THREE.Matrix4(), v = new THREE.Vector3(), out = []; for (let i = 0; i < hy.mesh.count; i++) { hy.mesh.getMatrixAt(i, M); v.setFromMatrixPosition(M); out.push([v.x, v.z, hy.mesh.geometry.getAttribute('iKind').getX(i)]); } return out; };
await tick('noon'); const A = where(), shownA = [...hy.shown];
console.log(`[info] Busan New Port by day: ${A.length} vehicles (straddle ${shownA[0]}, truck ${shownA[1]}, forklift ${shownA[2]}), ${hy.stacks} containers`);
assert.ok(A.length >= 12 && shownA.every(v => v >= 3), 'all three kinds drive by day');
assert.ok(A.every(([x, z]) => busan.some(l => segD(x, z, l.ax, l.az, l.bx, l.bz) < 0.05)), 'on a yard lane');
assert.ok(hy.stacks >= 200, `container stacks (${hy.stacks})`);
{ const M = new THREE.Matrix4(), v = new THREE.Vector3(); let far = 0, maxD = 0; for (let i = 0; i < hy.stacks; i++) { hy.stackMesh.getMatrixAt(i, M); v.setFromMatrixPosition(M); const d = Math.hypot(v.x - cx, v.z - cz); maxD = Math.max(maxD, d); if (!bands.some(s => segD(v.x, v.z, s.ax, s.az, s.bx, s.bz) < 1.5)) far++; }
  assert.equal(far, 0, `${far} containers off a band`); console.log(`[info] containers within ${maxD.toFixed(0)} m (nearest bands first)`); }
{
  const m = hy.stackMesh, v = m.instanceMatrix.version, full = m.count;
  const cam = globalThis.__game.camera = new THREE.PerspectiveCamera(60, 390/664, .1, 3000);
  const gl = {isWebGLRenderer:true}, vp = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4(), current = new THREE.Matrix4(), box = new THREE.Box3();
  m.geometry.computeBoundingBox();
  cam.position.copy(P); cam.position.y = 15;
  let drawn = 0;
  for (let i = 0; i < 24; i++) {
    cam.rotation.y = i * Math.PI / 12; cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    scene.onBeforeRender(gl, scene, cam);
    for (const a of Object.values(m.geometry.attributes)) if (a.isInstancedBufferAttribute) a.onUploadCallback();
    const A = m.instanceMatrix, C = m.instanceColor;
    m.onBeforeRender(gl,scene,cam);
    let j = 0;
    for (let k = 0; k < full; k++) {
      matrix.fromArray(A.array,k*16);
      if (j < m.count && matrix.equals(current.fromArray(m.instanceMatrix.array,j*16))) {
        assert.deepEqual(m.instanceColor.array.subarray(j*3,j*3+3),C.array.subarray(k*3,k*3+3));
        j++;
      } else assert.ok(!frustum.intersectsBox(box.copy(m.geometry.boundingBox).applyMatrix4(matrix)));
    }
    assert.equal(j,m.count); drawn += j;
    m.onAfterRender(); assert.equal(m.count,full);
  }
  assert.ok(drawn > 0 && drawn < full * 24);
  console.log('Stack instances', drawn, 'of', full*24);
  await tick('noon',1);
  assert.equal(m.instanceMatrix.version,v,'stationary stack reuse');
  globalThis.__game.heightAt = () => 5;
  await tick('noon',1);
  assert.ok(m.instanceMatrix.version>v && m.instanceMatrix.array[13]===5);
  globalThis.__game.heightAt = () => 4;
  delete globalThis.__game.camera;
}
await tick('noon', 5); const Bp = where(); let moved = 0; for (let i = 0; i < Math.min(A.length, Bp.length); i++) if (Math.hypot(A[i][0] - Bp[i][0], A[i][1] - Bp[i][1]) > 1) moved++;
assert.ok(moved >= A.length * 0.5, `vehicles move (${moved}/${A.length})`);
const stacksDay = hy.stacks; await tick('night'); const nN = hy.mesh.count; assert.ok(nN >= A.length * 0.6 && nN < A.length, `24 h port: most vehicles at night (${nN}/${A.length})`); assert.equal(hy.stacks, stacksDay, 'stacks stay at night');
  globalThis.__game.weather = { liveOn: true, liveData: { windSpeedMs: 15 } }; await tick('noon'); assert.equal(hy.mesh.count, 0, 'gale: yard stops'); delete globalThis.__game.weather;
P.set(cx + 30000, 0, cz - 30000); await tick('noon'); assert.equal(hy.mesh.count + hy.stacks, 0, 'nothing far from the ports');
hw.dispose();
console.log(`[PASS] harbour yards: ${nl} lanes and ${nb} container bands at Busan New Port and Gwangyang, ${n} points on built ground clear of buildings and roads; by day ${A.length} yard vehicles of three kinds move along the lanes among ${stacksDay} containers, ${nN} at night`);
process.exit(0);
