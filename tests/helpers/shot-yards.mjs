import { createShotChecks, createShotSearch, SHOT_TRUNK, SHOT_STALL, SHOT_CLR } from '../../public/app-ext/shot.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { ChunkCollider } from '../../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../../src/chunk-format.js';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeTerrainTile } from '../../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

// Build the same worker chunks and yard props for each set of camera locations.
export async function shotYards(locations) {
  const SPOTS = locations.map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
    await import('../../src/chunk-worker.js');
    self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
    for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
  } finally { delete globalThis.self; delete globalThis.postMessage; globalThis.fetch = origFetch; }
  const sp = await import('../../src/street-props.js');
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
  const BY = (await import('../../public/props/block-yards.js')).make(L);
  const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];

  const PARKS = BY.parksOf((await import('../../public/props/small-parks-data.js')).SMALL_PARKS);
  assert.ok(SHOT_TRUNK >= 1.5 && SHOT_STALL >= 2 && SHOT_CLR >= 1, 'shot clearance radii');
  const mkTrunks = P => { const tm = new THREE.MeshBasicMaterial(), im = new THREE.InstancedMesh(new THREE.BoxGeometry(), tm, Math.max(1, P.length)), m4 = new THREE.Matrix4(); im.count = P.length; P.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z))); return { mats: { trunk: tm }, root: { children: [im] } }; };
  const near5 = (roads, x, z, maxD) => { let best = null, bd = maxD; for (const r of roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; best = { x: qx, z: qz }; } } return best; };
  const res = {};
  for (const [id, X, Z, TX, TZ] of SPOTS) {
    const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
    const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    // the yards of the spot's chunk and its 8 neighbours, as the runtime layer computes them per chunk
    const trunks = [], stalls = new Map();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const k = (TX + dx) + ',' + (TZ + dz), cb = built.get(k);
      const items = BY.place({ tx: TX + dx, tz: TZ + dz, coll: cb.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS });
      for (const it of items) if (it.tree) trunks.push([it.x, it.z]);
      stalls.set(k + '#yards', BY.placeSteps.last.stalls);
    }
    res[id] = { X, Z, roads, trunks, stalls, nStalls: [...stalls.values()].reduce((a, v) => a + v.length, 0) };
  }
  const ctxFor = (r, extraTrunks = []) => {
    const streamer = { ...mkTrunks([...r.trunks, ...extraTrunks]), nearestRoad: (x, z, d) => near5(r.roads, x, z, d) }, scene = { userData: { aptStalls: r.stalls } };
    const { shotTrunk, shotLot, shotBlocked } = createShotChecks({
      streamer, scene, heightAt: () => 0, coll: cc, point: new THREE.Vector3(),
    });
    const spots = createShotSearch({ shotTrunk, shotLot, shotBlocked, shotClear: () => true }, 2.2, { h: 0, p: 0 }, 75);
    const search = (x, z) => spots.ground(x, z, 20, streamer);
    return { shotTrunk, shotLot, shotBlocked, search };
  };
  return { res, ctxFor, near5 };
}

export const minD = (P, x, z) => P.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x, b - z)), Infinity);
export const minS = (S, x, z) => { let m = Infinity; for (const L of S.values()) for (const s of L) m = Math.min(m, Math.hypot(s.x - x, s.z - z)); return m; };
