// [BLDG-A] V90 tests/regional-mountain-sites.mjs: summit transmitter masts, pavilions, stairs and rocks (public/props/mountain-sites.js on
// public/props/mountain-sites-data.js, scripts/bake-mountain-sites.mjs: OSM points and lines, generic and estimated) and the regional chunk
// building changes there (src/korea-stream.js with public/props/mountain-sites-drop.js). gpu-a shots-1215-j (terrain on): Busan
// Hwangnyeongsan hwTop, a 36.5 m commercial box (glass by the procedural rule) by the summit masts, its walls cut by the slope; Mokpo
// Yudalsan with no rocks, Nojeokbong outcrop, pavilion or stairs. Real worker-built chunks (harness of tests/regional-terminal-bays.mjs, copied):
//  1. data: --check, four sites, shapes only; a lower row per mast, a drop row per pavilion
//  2. chunks (korea-stream buildChunk): no building within 120 m of a mast taller than 8 m or glass (Hwangnyeongsan: the 36.5 m box now
//     an 8 m house), no building holding a pavilion point
//  3. the layer on the real chunks: 5 masts, 4 pavilions, stair treads, Yudalsan summit rocks, the Nojeokbong outcrop and path
//     boulders; nothing in a chunk building or on a road; within maxCount; deterministic, finite
//  4. gpu-a spots: open ground, clear line (no chunk building) to the Hwangnyeongsan mast and the Nojeokbong outcrop
//  5. bundle: L.THREE members, the loader chained after terminal-bays, the korea-stream hook
// Run: node tests/regional-mountain-sites.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeChunk } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const TERMS = [['hwangnyeong', 35.1584, 129.0830], ['apsan', 35.8240, 128.5795], ['mudeung', 35.1265, 126.9901], ['yudal-top', 34.7899, 126.3726], ['yudal-noj', 34.7880, 126.3821], ['yudal-north', 34.7972, 126.3745]];
const SPOTS = TERMS.map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];


const MS = await import('../public/props/mountain-sites.js'), { MOUNTAIN_SITES } = await import('../public/props/mountain-sites-data.js'), { MOUNTAIN_DROP, MOUNTAIN_LOWER } = await import('../public/props/mountain-sites-drop.js');
const { execFileSync } = await import('node:child_process');
// 1) data
{
  assert.match(execFileSync(process.execPath, ['scripts/bake-mountain-sites.mjs', '--check'], { encoding: 'utf8' }), /check ok|missing \(skipped/);
  assert.deepEqual(MOUNTAIN_SITES.map(r => r[0]), ['busan-hwangnyeongsan', 'daegu-apsan', 'gwangju-mudeungsan', 'mokpo-yudalsan']);
  assert.ok(!/[A-Za-z가-힣]/.test(JSON.stringify(MOUNTAIN_SITES.map(r => r.slice(1)))), 'shapes only');
  assert.equal(MOUNTAIN_LOWER.length, MOUNTAIN_SITES.reduce((a, r) => a + r[1].length, 0), 'a lower row per mast');
  assert.equal(MOUNTAIN_DROP.length, MOUNTAIN_SITES.reduce((a, r) => a + r[3].length, 0), 'a drop row per pavilion');
  console.log(`[PASS] 1. data: masts ${MOUNTAIN_LOWER.length}, pavilions ${MOUNTAIN_DROP.length}`);
}
// 2) the chunk buildings
{
  const bl = [...raws.values()].flatMap(r => decodeChunk(r.buf).buildings.map(b => { let x = 0, z = 0; for (let i = 0; i < b.pts.length; i += 2) { x += b.pts[i]; z += b.pts[i + 1]; } return { ...b, mx: x / (b.pts.length / 2), mz: z / (b.pts.length / 2) }; }));
  const byMast = bl.filter(b => MOUNTAIN_LOWER.some(([x, z, r]) => Math.hypot(b.mx - x, b.mz - z) < r));
  const tall = byMast.filter(b => b.h > 8.01 || b.flags & 2), holds = bl.filter(b => MOUNTAIN_DROP.some(([x, z]) => sp.pip(x, z, b.pts)));
  const [hx, hz] = toXZ(35.15790, 129.08271), was = bl.find(b => sp.pip(hx, hz, b.pts));
  console.log(`[info] buildings within 120 m of a mast ${byMast.length} (h ${byMast.map(b => b.h).join(', ')}), taller than 8 m or glass ${tall.length}; holding a pavilion point ${holds.length}; Hwangnyeongsan box at 35.15790,129.08271: h ${was?.h}, kind ${was?.k}, glass ${was ? was.flags & 2 : '-'}`);
  assert.equal(tall.length, 0, 'no tall or glass box by a mast');
  assert.equal(holds.length, 0, 'no box holding a pavilion point');
  assert.ok(was && was.h === 8 && was.k === 4 && !(was.flags & 2), 'the Hwangnyeongsan box is an 8 m house');
  console.log('[PASS] 2. chunk buildings: masts clear, pavilion boxes left out');
}
// 3) the layer
const M = MS.make(L), all = { boxes: [], rocks: [], roofs: [] }, stT = {}, BI = new Map();
const ctxOf = (TX, TZ) => {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((TX + dx) + ',' + (TZ + dz)); if (c) nb.push(c); }
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { tx: TX, tz: TZ, bAt, rd, H: () => 0, inB: (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts)) };
};
{
  const chunks = new Set(MOUNTAIN_SITES.flatMap(r => MS.anchors(r).map(([x, z]) => Math.floor(x / 500) + ',' + Math.floor(z / 500))));
  for (const k of chunks) {
    const [TX, TZ] = k.split(',').map(Number);
    assert.ok(built.has(k), `anchor chunk ${k} built`);
    const ctx = ctxOf(TX, TZ), r = M.mountain(ctx), s = { ...M.mountainSteps.last };
    assert.deepEqual(M.mountain(ctx), r, `${k}: deterministic`);
    for (const key of ['boxes', 'rocks', 'roofs']) for (const it of r[key]) {
      assert.ok([it.x, it.y, it.z, it.yaw, it.roll || 0, ...it.s, ...it.col].every(Number.isFinite), `${k}: finite`);
      all[key].push(it); BI.set(it, ctx);
    }
    for (const [a, v] of Object.entries(s)) stT[a] = (stT[a] || 0) + v;
  }
  const bad = Object.values(all).flat().filter(it => it.s[1] < 20 && BI.get(it).inB(it.x, it.z)).length;
  const onRd = all.rocks.filter(it => BI.get(it).rd(it.x, it.z, 0, 6)).length;
  const [nx, nz] = MOUNTAIN_SITES[3][2].find(p => p[2] === 2), [px, pz] = MOUNTAIN_SITES[3][2].find(p => p[2] === 1);
  const noj = all.rocks.filter(it => Math.hypot(it.x - nx, it.z - nz) < 16).length, top = all.rocks.filter(it => Math.hypot(it.x - px, it.z - pz) < 16).length, bould = all.rocks.length - noj - top;
  console.log(`[info] layer: ${JSON.stringify(stT)}; boxes ${all.boxes.length}, rocks ${all.rocks.length} (Nojeokbong ${noj}, summit ${top}, path boulders ${bould}), roofs ${all.roofs.length}; items in chunk buildings ${bad}, rocks on roads ${onRd}`);
  assert.equal(stT.masts, 5, 'masts'); assert.equal(stT.pavilions, 4, 'pavilions'); assert.equal(all.roofs.length, 4, 'roofs');
  assert.ok(stT.treads >= 150, `stair treads (${stT.treads})`);
  assert.ok(noj >= 4 && top >= 6 && bould >= 20, `rocks (${noj}, ${top}, ${bould})`);
  assert.equal(bad, 0, 'nothing in a chunk building'); assert.equal(onRd, 0, 'no rock on a road');
  assert.ok(all.boxes.length <= 4000 && all.rocks.length <= 600, 'within maxCount');
  console.log(`[PASS] 3. layer: 5 masts, 4 pavilions, ${stT.treads} treads, ${all.rocks.length} rocks`);
}
// 4) gpu-a spots: the eye 60 to 160 m from the target, off buildings and roads, a clear line, heading to the target
{
  const spot = (id, tx0, tz0, d0, d1) => {
    const ctx = ctxOf(Math.floor(tx0 / 500), Math.floor(tz0 / 500));
    let best = null;
    for (let a = 0; a < 360; a += 10) for (let d = d0; d <= d1; d += 10) {
      const x = tx0 + Math.sin(a * Math.PI / 180) * d, z = tz0 - Math.cos(a * Math.PI / 180) * d;
      if (ctx.inB(x, z) || ctx.rd(x, z, 1, 9) || all.rocks.some(r => Math.hypot(r.x - x, r.z - z) < r.s[0] + 1)) continue;
      let clear = 0; for (let t = 0.03; t < 0.97; t += 0.01) if (!ctx.inB(x + (tx0 - x) * t, z + (tz0 - z) * t)) clear++;
      if (clear < 94) continue;
      if (!best || d < best.d) best = { x, z, d, h: (Math.round(Math.atan2(tx0 - x, -(tz0 - z)) * 180 / Math.PI) + 360) % 360 };
    }
    assert.ok(best, `${id}: a spot`);
    console.log(`[info] ${id} spot: shot(${(O.lat - best.z / O.kz).toFixed(6)},${(O.lon + best.x / O.kx).toFixed(6)},${best.h},1.7,2,60,0): ${best.d} m, clear line`);
  };
  spot('Hwangnyeongsan mast', ...MOUNTAIN_SITES[0][1][0], 60, 160);
  const [nx, nz] = MOUNTAIN_SITES[3][2].find(p => p[2] === 2); spot('Nojeokbong outcrop', nx, nz, 30, 90);
  spot('Yudalsan pavilion', MOUNTAIN_SITES[3][3][0][0], MOUNTAIN_SITES[3][3][0][1], 15, 60);
  console.log('[PASS] 4. gpu-a spots');
}
// 5) bundle
{
  const bsrc = fs.readFileSync('src/street-props-bundle.js', 'utf8'), msrc = fs.readFileSync('public/props/mountain-sites.js', 'utf8'), ks = fs.readFileSync('public/app-ext/korea-stream.js', 'utf8');
  const members = new Set(bsrc.match(/THREE: \{([^}]*)\}/)?.[1].split(',').map(s => s.trim().split(':')[0]).filter(Boolean) || []);
  const used = [...new Set([...msrc.matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
  for (const u of used) assert.ok(members.has(u), `L.THREE.${u} is in the bundle subset`);
  assert.match(bsrc, /ext\(o, 'terminal-bays\.js'\)\), ext\(o, 'mountain-sites\.js'\)\)/);
  assert.match(fs.readFileSync('src/korea-stream-deps.js', 'utf8'), /import \{ MOUNTAIN_DROP, MOUNTAIN_LOWER \} from '\.\.\/public\/props\/mountain-sites-drop\.js';/);
  console.log(`[PASS] 5. bundle: ${used.join(', ')} from L.THREE; chained; korea-stream hook`);
}
console.log('=== REGIONAL MOUNTAIN SITES TESTS PASSED ===');
process.exit(0);
