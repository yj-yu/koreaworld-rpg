// [BLDG-A] V81 shot eye with a wall or a prop close in front anywhere across the view (public/app-ext/shot.js shotNear; gpu-a shots-1214-v
// Pohang yi0 36.0560,129.3780, Friday 13 h and 20 h, eye 1.7 m, pitch 2, fov 60: facing 270 a pole 1 m ahead covered the left of the
// frame, facing 0 a dark band ran up the left edge). yi0 is inside a 29.5 m beach-front building and no road is within the 20 m snap;
// the V69 move-out took the first ring spot SHOT_CLR m from the walls whose view is clear from 3 m out (shotClear), so a corner of the
// building could stand 1.2 to 3 m away at the side of the frame. On the real worker-built chunks around yi0 (harness of
// tests/shot-props-clear.mjs, copied), with the source's shotBlocked, shotClear, V69 move-out, shotStruct, shotFront, shotNear and the
// V81 move-out (camera aspect 16:9):
//  1. yi0 is inside the building; for the four headings the V69 spot is found, none with a wall within SHOT_NEAR m in the frame (so
//     no extra move without props). The 270 spot is the sidewalk edge of the 21.6 m class 2 road west of the building, where its
//     poles stand (street lamps, signals, signs of other layers, not built here)
//  2. props at the real 270 spot: a 0.14 m pole 1 m ahead and 0.45 m to the left (off the centre line: shotFront and shotStruct
//     miss it, why the eye stayed) counts, as does one 1.8 m ahead
//     at the frame's edge; one 1 m behind, one 2 m to the side outside the view, and one 4 m ahead (shotFront's job)
//     do not; with the pole the V81 move-out finds a spot without it or a wall in the frame, out of walls, view clear
//  3. an open spot on the beach 60 m east of the building: nothing near in any heading (no move)
// Run: node tests/shot-near-view.mjs
import { createShotChecks, createShotSearch, SHOT_CLR, SHOT_NEAR, SHOT_FRONT, SHOT_VIEW } from '../public/app-ext/shot.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const [X, Z] = toXZ(36.0560, 129.3780), TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const cc = new ChunkCollider();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); cc.setChunk(k, last.coll); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

assert.ok(SHOT_CLR >= 1 && SHOT_NEAR >= 2 && SHOT_FRONT >= 2 && SHOT_VIEW >= 2, 'wall and prop clearances');
const { min: Mn, hypot: Mh, sin: Ms, cos: Mc, tan: Mtan, atan: Matan, PI } = Math;
const heightAt = () => 0, camera = { aspect: 16 / 9 }, EYE = 1.7, FOV = 60, P2 = 2 * PI / 180;
const { shotBlocked, shotClear, shotNear, shotStruct, shotFront, shotView } =
  createShotChecks({ heightAt, camera, coll: cc, point: new THREE.Vector3() });
const no = () => false;
const spots = h => createShotSearch({
  shotBlocked, shotClear, shotNear, shotView, shotStruct, shotFront, shotDeck: no, shotRail: no, shotTrunk: no, shotLot: no,
}, EYE, { h, p: P2 }, FOV);
const v69 = (x, z, h) => spots(h).wall(x, z);
const v81 = (x, z, h, PN) => spots(h).near(x, z, PN);
// nearest wall distance in the frame (for the log)
const wallIn = (x, z, h) => { const hf = Matan(Mtan(FOV * PI / 360) * camera.aspect); let m = Infinity; for (let k = -8; k <= 8; k++) { const a = h + k * hf / 8; for (let d = .1; d <= 6; d += .1) if (cc.roofAt(x + Ms(a) * d, z - Mc(a) * d, Infinity) > EYE) { m = Mn(m, d); break; } } return m; };

// 1) the yi0 building
assert.ok(shotBlocked(X, Z, EYE) && cc.roofAt(X, Z, Infinity) > 20, 'yi0 is inside the tall beach-front building');
const H4 = [0, 90, 180, 270], V = {}, res = [];
for (const hd of H4) {
  const h = hd * PI / 180, a = v69(X, Z, h);
  assert.ok(a && !shotBlocked(a.x, a.z, EYE), `V69 finds a spot facing ${hd}`);
  assert.ok(!shotNear([], a.x, a.z, EYE, h, FOV), `facing ${hd}: no wall within SHOT_NEAR in the frame, so no V81 move without props`);
  V[hd] = a; res.push(`${hd}: ${a.x.toFixed(1)},${a.z.toFixed(1)} (${Mh(a.x - X, a.z - Z).toFixed(1)} m out, nearest wall in frame ${wallIn(a.x, a.z, h).toFixed(1)} m)`);
}
console.log(`[info] yi0 ${X.toFixed(1)},${Z.toFixed(1)} roof ${cc.roofAt(X, Z, Infinity).toFixed(1)} m; V69 spots ${res.join('; ')}`);
console.log('[PASS] 1. yi0 is inside the building; the V69 spots have no wall within SHOT_NEAR in the frame');

// 2) a pole at the real 270 spot (the sidewalk edge of the 21.6 m road west of the building) as gpu-a saw it: 1 m ahead, on the left
const h = 3 * PI / 2, E = [V[270].x, V[270].z];
// facing 270 (-x): ahead = -x, left = +z
const pole = (ahead, left, top = 4.6) => { const px = E[0] - ahead, pz = E[1] + left; return [px - .07, 0, pz - .07, px + .07, top, pz + .07]; };
const cases = [['1 m ahead 0.45 m left', pole(1, .45), true], ['1.8 m ahead at the frame edge (42 degrees)', pole(1.8, 1.6), true], ['1 m behind', pole(-1, 0), false], ['2 m to the side', pole(0.2, 2), false], ['4 m ahead', pole(4, .3), false]];
for (const [nm, b, want] of cases) assert.equal(shotNear([b], ...E, EYE, h, FOV), want, `pole ${nm}`);
assert.ok(!shotFront([pole(1, .45)], ...E, h) && !shotStruct([pole(1, .45)], ...E), 'shotFront and shotStruct miss the off-centre pole 1 m ahead (why the eye stayed)');
const PN = [pole(1, .45)], f = v81(...E, h, PN);
assert.ok(f, 'the V81 move-out finds a spot');
assert.ok(!shotNear(PN, f.x, f.z, EYE, h, FOV) && !shotStruct(PN, f.x, f.z) && !shotFront(PN, f.x, f.z, h) && !shotBlocked(f.x, f.z, EYE) && shotClear(f.x, f.z, EYE, h, P2, FOV) && Mh(f.x - E[0], f.z - E[1]) <= 30, 'the pole out of the near frame, out of walls, view clear, within 30 m');
assert.ok(wallIn(f.x, f.z, h) > SHOT_NEAR - 0.6, 'no wall close in the frame after the move');
console.log(`[PASS] 2. props: the off-centre pole 1 m ahead and the edge pole 1.8 m ahead count, the others do not; moved ${Mh(f.x - E[0], f.z - E[1]).toFixed(1)} m to ${f.x.toFixed(1)},${f.z.toFixed(1)}`);

// 3) an open spot on the beach 60 m east of the building: nothing near in any heading
const B = [X + 60, Z];
assert.ok(!shotBlocked(...B, EYE) && H4.every(d => !shotNear([], ...B, EYE, d * PI / 180, FOV)), 'no move on the open beach');
console.log('[PASS] 3. open beach spot: nothing near in any heading');
console.log('=== SHOT NEAR VIEW TESTS PASSED ===');
process.exit(0);
