// V37 regional campus details (gpu-a shots-1212-s.md section 2), the build harness of tests/regional-campuses.mjs (copied):
//   1. athletic tracks: the red track and inner turf ends are 16 radial plates each (an inscribed half 16-gon): along every direction
//      of an end, the plates cover the ground out to between R(1 - cos(pi/32)) - 0.05 m inside the circle and the circle itself (never
//      outside); the old 6 cross slices left 1 m+ steps
//   2. gate towers keep 3 m from every building. Kyungpook: the estimated gate was the north gate junction (shop street; a tower 1.2 m from a
//      shop corner); it is now the OSM main gate (the '정문 요금소' toll booth, node 5635283393, scripts/fetch-osm-campuses.mjs), within 30 m of it
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CAMPUSES } from '../public/props/campus-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

const bbox = c => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < c.poly.length; i += 2) { x0 = Math.min(x0, c.poly[i]); x1 = Math.max(x1, c.poly[i]); z0 = Math.min(z0, c.poly[i + 1]); z1 = Math.max(z1, c.poly[i + 1]); } return [x0, z0, x1, z1]; };
const sp = await import('../src/street-props.js');
// 2 워커 빌드
const need = new Map();
for (const c of CAMPUSES) { const [x0, z0, x1, z1] = bbox(c); for (let a = Math.floor(x0 / 500) - 1; a <= Math.floor(x1 / 500) + 1; a++) for (let b = Math.floor(z0 / 500) - 1; b <= Math.floor(z1 / 500) + 1; b++) need.set(`${a},${b}`, [a, b]); }
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const bufs = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const [k, [tx, tz]] of need) bufs.set(k, (await kr.buildChunk(tx, tz)).raw);
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [k, buf] of bufs) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built', k); built.set(k, { coll: last.coll, roads: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, lin: rp.lin };
const RC = (await import('../public/props/regional-campuses.js')).make(L), SY = (await import('../public/props/school-yards.js')).make(L), RT = (await import('../public/props/regional-trees.js')).make(L);
const cc = new ChunkCollider();
for (const [k, c] of built) cc.setChunk(k, c.coll);
// 배치 판정은 평지(워커 충돌체 top이 평지 기준), 길 조각 지형 따라가기만 경사 지형 HS로 따로
const H = () => 0, HS = (x, z) => 0.004 * x - 0.003 * z + 2 * Math.sin(x * 0.01) * Math.cos(z * 0.013);
let drapeChecked = 0;
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${Math.floor(x / 500) + a},${Math.floor(z / 500) + b}`; if (!rail.has(k)) rail.set(k, railOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };

const MARGIN = 3;
const inRect = (it, x, z) => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), dx = x - it.x, dz = z - it.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= it.s[0] / 2 + 1e-6 && Math.abs(lz) <= it.s[2] / 2 + 1e-6; };
let tracks = 0, worst = 0, gates = 0;
const RED = [0.66, 0.3, 0.24].map(v => v ** 2.2);
for (const c of CAMPUSES) {
  const [x0, z0, x1, z1] = bbox(c);
  for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
    const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) nb.push(built.get(`${tx + a},${tz + b}`));
    const own = built.get(`${tx},${tz}`), blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    const ctx = { tx, tz, coll: own.coll, roads, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
    const inB = (x, z) => ctx.bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
    const items = RC.place(ctx), st = RC.placeSteps.last;
    for (const [fx, fz, ux, uz, hl, hw, kind] of c.fields) {
      if (kind !== 1 || Math.floor(fx / 500) !== tx || Math.floor(fz / 500) !== tz || !st.fields.some(f => f[0] === 1 && Math.abs(f[1] - fx) < 1e-6)) continue;
      tracks++;
      const red = items.filter(it => it.col.every((v, i) => Math.abs(v - RED[i]) < 1e-9) && Math.hypot(it.x - fx, it.z - fz) < hl + 1);
      assert.equal(red.length, 1 + 2 * 16, 'red track: straight plate + 2 x 16 end plates');
      const S = Math.max(0, hl - hw), R = hw - 0.5, nx = -uz, nz = ux, dev = R * (1 - Math.cos(Math.PI / 32));
      for (const q of [1, -1]) for (let k = 0; k <= 64; k++) {
        const t = -Math.PI / 2 + k / 64 * Math.PI, dx = Math.cos(t) * q, dz = Math.sin(t);
        let r = 0; for (let rr = 0; rr <= R + 1; rr += 0.01) { const a = q * S + dx * rr, b = dz * rr, x = fx + ux * a + nx * b, z = fz + uz * a + nz * b; if (red.some(it => inRect(it, x, z))) r = rr; else if (rr > R * 0.5) break; }
        assert.ok(r <= R + 0.011 && r >= R - dev - 0.05, `${c.id}: end reaches ${r.toFixed(2)} m of R ${R.toFixed(2)} at ${(t * 180 / Math.PI).toFixed(0)} deg`);
        worst = Math.max(worst, R - r);
      }
    }
    if (st.gates) {
      gates++;
      const [, , ux, uz, w] = c.gate, [gx, gz] = st.gate, nx = -uz, nz = ux;
      const towers = items.filter(it => Math.abs(it.s[0] - 1.8) < 1e-6 && Math.abs(it.s[2] - 1.8) < 1e-6 && Math.hypot(it.x - gx, it.z - gz) < w / 2 + 4.5);
      let gap = Infinity;
      for (const t of towers) for (let a = -0.9 - MARGIN; a <= 0.9 + MARGIN + 1e-6; a += 0.1) for (let b = -0.9 - MARGIN; b <= 0.9 + MARGIN + 1e-6; b += 0.1) {
        const x = t.x + ux * a + nx * b, z = t.z + uz * a + nz * b; if (inB(x, z)) gap = Math.min(gap, Math.max(Math.abs(a), Math.abs(b)) - 0.9);
      }
      assert.ok(gap >= MARGIN - 0.05, `${c.id}: gate tower ${gap.toFixed(2)} m from a building`);
      console.log(`[info] ${c.id} gate at ${Math.hypot(gx - c.gate[0], gz - c.gate[1]).toFixed(0)} m along the road from its point, towers ${gap === Infinity ? '> ' + MARGIN : gap.toFixed(2)} m from buildings`);
    }
  }
}
assert.ok(tracks >= 2 && gates === 4, `${tracks} tracks, ${gates} gates`);
{ const k = CAMPUSES.find(c => c.id === 'knu'), O = manifest.origin, x = (128.614466 - O.lon) * O.kx, z = (O.lat - 35.885556) * O.kz;
  assert.ok(Math.hypot(k.gate[0] - x, k.gate[1] - z) < 30 && k.gate[5] === 0, 'Kyungpook gate at the OSM main gate'); }
console.log(`[PASS] campus tracks and gates: ${tracks} tracks with 16-plate ends (at most ${worst.toFixed(2)} m inside the circle, never outside), 4 gates with towers 3 m+ from buildings, Kyungpook at its OSM main gate`);
process.exit(0);
