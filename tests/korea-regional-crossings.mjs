// Estimated pedestrian crossings at regional signal junctions (real Busan Seomyeon tiles, headless chunk-worker build).
// Regional chunk roads (Juso lines) crossed without a shared vertex, so the worker painted crosswalk pads (det 2) only at the few
// junctions that shared one. Citizens cross a road only over sidewalk or crosswalk pads (sidewalkAt(x, z, 2) in public/npc/npc.js),
// and wait for the pedestrian light there (traffic pedGo, regional estimated lights carry PED_LIGHT). korea-stream now joins at-grade
// class 1..4 crossings before encoding the chunk, so pads appear at most junctions where an arterial (c 1, 2) crosses a collector
// (c <= 3), the junctions that get an estimated signal (src/traffic refreshRegional).
// Run: node tests/korea-regional-crossings.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE, decodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { signalPhaseState, SIGNAL_FLAG } from '../src/traffic/index.js';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const X = (129.0597 - O.lon) * O.kx, Z = (O.lat - 35.1578) * O.kz, cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const msgs = [];
globalThis.self = { onmessage: null, postMessage: m => msgs.push(m) };
globalThis.postMessage = m => msgs.push(m);
await import('../src/chunk-worker.js');
const ovb = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.overview));
globalThis.self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: decodeTerrainOverview(ovb.buffer.slice(ovb.byteOffset, ovb.byteOffset + ovb.byteLength)), hanBridges: [], roofPalette: ROOF_PALETTE, bldgColors: null, treeClear: [], tables: WORKER_TABLES } });

const pads = [], J = [];
let id = 1;
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  const tx = cx + dx, tz = cz + dz, raw = (await kr.buildChunk(tx, tz)).raw, d = decodeChunk(raw);
  // junction candidates: an arterial (c 1, 2) crossing a collector or bigger (c <= 3) inside this chunk, at about a right angle
  const R = d.roads.filter(r => r.c >= 1 && r.c <= 3);
  for (const a of R) if (a.c <= 2) for (const b of R) if (b !== a) for (let i = 0; i + 3 < a.pts.length; i += 2) for (let j = 0; j + 3 < b.pts.length; j += 2) {
    const px = a.pts[i], pz = a.pts[i + 1], rx = a.pts[i + 2] - px, rz = a.pts[i + 3] - pz, qx0 = b.pts[j], qz0 = b.pts[j + 1], sx = b.pts[j + 2] - qx0, sz = b.pts[j + 3] - qz0, den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-6 || Math.abs(rx * sx + rz * sz) / Math.hypot(rx, rz) / Math.hypot(sx, sz) > 0.72) continue;
    const t = ((qx0 - px) * sz - (qz0 - pz) * sx) / den, u = ((qx0 - px) * rz - (qz0 - pz) * rx) / den;
    if (t < -0.001 || t > 1.001 || u < -0.001 || u > 1.001) continue;
    const x = px + rx * t, z = pz + rz * t;
    if (Math.floor(x / CHUNK_SIZE) === tx && Math.floor(z / CHUNK_SIZE) === tz && !J.some(q => Math.hypot(q[0] - x, q[1] - z) < 25)) J.push([x, z]);
  }
  const dem = await kr.buildTerrain(Math.floor(tx / 2), Math.floor(tz / 2), undefined, true);
  msgs.length = 0;
  globalThis.self.onmessage({ data: { type: 'build', id: id++, key: `${tx},${tz}`, lod: 'near', buffer: raw.slice(0), demBuf: dem.slice(0), extraDemBufs: [] } });
  const built = msgs.find(m => m.type === 'built');
  assert.ok(built, `worker built chunk ${tx},${tz}`);
  // crosswalk pads: road mesh vertices tagged detail 2 (the road collider streamer builds from built.road) (what sidewalkAt(x, z, 2) lets citizens walk on)
  const rd = built.road;
  if (rd?.detail) for (let v = 0; v < rd.detail.length; v++) if (rd.detail[v] === 2) pads.push([rd.pos[v * 3], rd.pos[v * 3 + 2]]);
}
const has = J.filter(([x, z]) => pads.some(p => Math.hypot(p[0] - x, p[1] - z) < 30)).length, share = has / Math.max(1, J.length);
console.log(`[info] Seomyeon 3 x 3 chunks: ${J.length} arterial x collector junctions, ${pads.length} crosswalk pad vertices, junctions with a pad within 30 m ${has} (${Math.round(share * 100)} %)`);
assert.ok(J.length >= 10, `junction candidates found (${J.length})`);
assert.ok(share >= 0.6, `most signal junctions get crosswalk pads (${Math.round(share * 100)} %)`);
console.log('[PASS] 1. crosswalk pads at regional signal junctions');

// pedestrians wait on the estimated regional signals: PED_LIGHT phases, walk only while the crossing axis has green
const L = [0, 0, 0, 1, 0, null, SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT, 12, -1];
let both = 0, walk = [0, 0];
for (let t = 0; t < 42; t += 0.25) { const a = signalPhaseState(L, t, 0, {}).ped > 0.9, b = signalPhaseState(L, t, 1, {}).ped > 0.9, v0 = signalPhaseState(L, t, 0, {}).veh; walk[0] += a; walk[1] += b; if (a && b) both++; if (a && v0 > 0.4 && v0 !== 0.25) throw new Error('walk with cars red on the same axis'); }
assert.equal(both, 0, 'never green for both crossing directions');
assert.ok(walk[0] > 0 && walk[1] > 0, 'each direction gets a walk phase');
console.log(`[PASS] 2. phase table: walk ${walk[0] / 4} s and ${walk[1] / 4} s per 42 s cycle, never both`);
console.log('=== KOREA REGIONAL CROSSINGS TESTS PASSED ===');
