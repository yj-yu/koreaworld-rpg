// [BLDG-A] V69 shot eye clearance (public/app-ext/shot.js shot): gpu-a shots put the camera 1 m from a wall at Suwon 37.2762,127.0180
// (facing 180) and 37.2778,127.0160 (facing 90), and 1 m from a grey pillar at Gangneung 37.7560,128.8975. shotBlocked tested the eye
// with a 0.3 m collider radius, so a spot 1 m from a wall counted as free. Now SHOT_CLR (1.2 m): a spot closer than that to a wall or a
// prop collider taller than the eye moves out like a blocked one. On the real worker-built regional chunks around the two Suwon spots
// (harness of tests/regional-block-yards.mjs, copied), with the shotBlocked code taken from the source:
//  1. a spot 1.0 m and one 0.6 m from the nearest wall count as blocked (they did not with the old 0.3 m radius); 1.6 m out is free
//  2. the shot's move-out search (rings of 2 m, as in the source) from the 1 m spot finds a free spot at least SHOT_CLR from every wall
// Run: node tests/shot-wall-clearance.mjs
import { correctShot, createShotChecks, createShotSearch, SHOT_CLR as R0 } from '../public/app-ext/shot.js';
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
const SPOTS = [['suwon-a', 37.2762, 127.0180], ['suwon-b', 37.2778, 127.0160]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);
assert.ok(R0 >= 1, 'wall clearance');
const mk = r => createShotChecks({ heightAt: () => 0, coll: cc, point: new THREE.Vector3() }, r).shotBlocked;
const blocked = mk(R0), blocked0 = mk(0.3);
const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)); return [Math.hypot(px - ax - dx * t, pz - az - dz * t), ax + dx * t, az + dz * t]; };
const walls = [...built.values()].flatMap(c => c.coll.filter(b => sp.isBldg(b) && !b.ledge && b.pts?.length >= 6));
const wallAt = (x, z) => { let best = [Infinity]; for (const b of walls) { const P = b.pts; if (Math.abs(P[0] - x) > 300 || Math.abs(P[1] - z) > 300) continue; for (let k = 0; k < P.length; k += 2) { const k2 = (k + 2) % P.length, d = segD(x, z, P[k], P[k + 1], P[k2], P[k2 + 1]); if (d[0] < best[0]) best = [...d, b]; } } return best; };
const res = [];
for (const [id, x, z] of SPOTS) {
  const [d0, wx, wz, b] = wallAt(x, z);
  // out of the wall: away from the wall point, on the side of the spot (or out of the footprint when the spot is inside)
  let nx = x - wx, nz = z - wz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (sp.pip(x, z, b.pts)) { nx = -nx; nz = -nz; }
  const at = d => [wx + nx * d, wz + nz * d];
  const p10 = at(1.0), p06 = at(0.6), p16 = at(1.6);
  const r = { id, d0, b10: blocked(...p10, 1.7), b06: blocked(...p06, 1.7), b16: blocked(...p16, 1.7), old10: blocked0(...p10, 1.7) };
  const pos = createShotSearch({ shotBlocked: blocked, shotClear: () => true }, 1.7, { h: 0, p: 0 }, 75).wall(...p10);
  const free = pos && [pos.x, pos.z, Math.round(Math.hypot(pos.x - p10[0], pos.z - p10[1]))];
  r.free = free; r.freeWall = free ? wallAt(free[0], free[1])[0] : NaN;
  console.log(`[info] ${id}: nearest wall ${d0.toFixed(2)} m from the asked spot; 1.0 m out blocked ${r.b10} (old 0.3 m radius ${r.old10}), 0.6 m ${r.b06}, 1.6 m ${r.b16}; move-out from 1.0 m: ${free ? `${free[2]} m ring, ${r.freeWall.toFixed(2)} m from the nearest wall` : 'none'}`);
  res.push(r);
}
for (const r of res) {
  assert.ok(r.b10 && r.b06 && !r.old10, `${r.id}: 1.0 and 0.6 m from a wall count as blocked (old radius free)`);
  assert.ok(!r.b16, `${r.id}: 1.6 m from the wall is free`);
  assert.ok(r.free && r.freeWall >= R0 - 0.05, `${r.id}: the move-out finds a spot ${R0} m clear (${r.freeWall})`);
}
console.log(`[PASS] shot clearance ${R0} m: ${res.map(r => `${r.id} wall ${r.d0.toFixed(1)} m from the asked spot, moved out to ${r.freeWall.toFixed(1)} m`).join('; ')}`);
// A parking layer can appear after the wall pass. Recheck the new position
// before settling again, and keep the camera and teleport coordinates in sync.
{
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ph = { x: 0, z: 0, h: 0, p: 0, eye: 1.7 }, events = [];
  const result = await correctShot({
    scene, camera, heightAt: () => 0, streamer: { nearestRoad: () => ({ x: 6, z: 0 }) },
    coll: { push: () => null, roofAt: (x, z) => x === 0 && z === 0 ? 5 : 0 },
    teleport: async (x, z) => events.push([x, z]),
    syncS: () => events.push([ph.x, ph.z]),
    settle: async () => {
      scene.userData.aptStalls = new Map([['lot', [{ x: 2, z: 0 }]]]);
      events.push('settle');
      return 2;
    },
  }, ph, 65, 20);
  assert.deepEqual(events, [[2, 0], [2, 0], 'settle', [6, 0], [6, 0], 'settle']);
  assert.deepEqual(result, { x: 6, z: 0, ground: 0, insideBuilding: false, movedOut: 6, settled: true });
}
console.log('=== SHOT WALL CLEARANCE TESTS PASSED ===');
process.exit(0);
