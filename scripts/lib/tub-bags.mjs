/**
 * tub-bags.mjs — [BLDG-B91] Bag piles next to the red rubber tubs of the alley pot groups (B75), as bake rows for the A53 bag models.
 *   Used by scripts/bake-alley-bags.mjs, which bakes them into the same slots (alley-bags-3 · alley-bags-2) as the A53 alley piles.
 *
 * estimated: true — procedural. There is no data on where bags are put out; this only moves the B75 bags (three identical balls in every
 *   tub group) to the A53 models with varied shape.
 * Positions: the runtime pot groups are recomputed here with the runtime code. The chunk worker runs in Node (Near build), and
 *   src/alley-pots.js placePotsSteps gets the same inputs as src/street-props.js chunkJob: own collider, 3×3 roads and building quads
 *   (ChunkCollider.quads, without bx/tank/ledge), road index (pad 0.3), shop strip geometry, road meshes within 12 m (groundIndex), runtime heightAt, terrain-loaded test.
 *   Each group with tub = true gets one pile in the B75 bag place: local X 1.4–2.2 m (X = along the wall, +Z = away from the wall), the area the
 *   runtime already keeps clear for tub groups. The pile centre sits at local X 1.76–1.80 and Z 0.1; y = the group's floor (same as the tub).
 * Shape (hash of the group position): the two-bag model 70 % at scale 0.72–0.82, the three-bag model 30 % at 0.58–0.64, so the pile's half-width
 *   (models 0.46 m and 0.57 m at scale 1) stays within 0.4 m of the centre, inside the 0.8 m place; yaw = group yaw ± 0.1; width/depth ratio ±5 %; height 0.92–1.08.
 * Parallel: chunk files are split into BAKE_JOBS (default 6) contiguous shards on worker_threads; rows are sorted afterwards, so the output does not depend on the split.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CD = path.join(ROOT, 'public/chunks');
const listChunks = () => fs.readdirSync(CD).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4).split('_').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);

export async function tubBagRows({ jobs = +(process.env.BAKE_JOBS || Math.min(6, os.cpus().length)) } = {}) {
  const all = listChunks(), n = Math.max(1, jobs), size = Math.ceil(all.length / n), parts = [];
  for (let i = 0; i < n; i++) parts.push(all.slice(i * size, (i + 1) * size));
  const res = await Promise.all(parts.filter(p => p.length).map(list => new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { list } });
    w.once('message', ok); w.once('error', bad); w.once('exit', c => c && bad(new Error('[tub-bags] worker exit ' + c)));
  })));
  const rows = { 3: [], 2: [] };
  for (const r of res) for (const k of [3, 2]) rows[k].push(...r[k]);
  for (const k of [3, 2]) rows[k].sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  return rows;
}

if (!isMainThread) {
  await import('./node-shim.mjs'); // [BLDG-A5cp] 훅·fetch 대역은 스레드마다 — 워커 안에서도 src/ 모듈보다 먼저
  const P = f => pathToFileURL(path.join(ROOT, f)).href;
  const man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8'));
  const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const { decodeTerrainOverview, ROOF_PALETTE, terrainTileCoords } = await import(P('src/chunk-format.js'));
  const { WORKER_TABLES } = await import(P('src/worker-tables.js'));
  const { heightAt } = await import(P('scripts/bake-props.mjs'));
  await import(P('scripts/lib/world-static.mjs'));
  const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
  let last; globalThis.self = { location: { href: P('src/chunk-worker.js') }, postMessage: m => { last = m; } };
  await import(P('src/chunk-worker.js'));
  self.onmessage({ data: { type: 'init', grid: man.grid, overview: OV, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES } });
  const { ChunkCollider } = await import(P('src/streamer.js'));
  const sp = await import(P('src/street-props.js')), pots = await import(P('src/alley-pots.js'));
  const quads = new ChunkCollider().quads, CS = 500;
  const tfile = (tx, tz) => path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
  const demF = (tx, tz) => { const t = tfile(tx, tz); return fs.existsSync(t) ? ab(t) : null; };
  const TE = new Map(), ter = (x, z) => { const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz; if (!TE.has(k)) TE.set(k, fs.existsSync(tfile(tx, tz))); return TE.get(k); };
  const geo = p => p && { attributes: { position: { array: p.pos }, normal: { array: p.norm }, color: { array: p.col } }, index: { array: p.idx }, boundingSphere: { center: { x: p.bs[0], y: p.bs[1], z: p.bs[2] }, radius: p.bs[3] } };
  const cache = new Map();
  const build = (tx, tz) => {
    const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k);
    const f = path.join(CD, `c_${tx}_${tz}.bin`); let r = null;
    if (fs.existsSync(f)) { self.onmessage({ data: { type: 'build', id: 1, key: k, lod: 'near', buffer: ab(f), demBuf: demF(Math.floor(tx / 2), Math.floor(tz / 2)) } }); if (last.type !== 'built') throw new Error(`[tub-bags] chunk ${k}: ${last.message}`); const q = last.result || last; r = { coll: q.coll || [], roadSegs: q.roadSegs || [], shop: geo(q.shop), road: geo(q.road) }; }
    cache.set(k, r); if (cache.size > 300) cache.delete(cache.keys().next().value); return r;
  };
  const hash = (x, z, s) => { const v = Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453; return v - Math.floor(v); };
  const out = { 3: [], 2: [] };
  for (const [tx, tz] of workerData.list) {
    const r = build(tx, tz); if (!r || !r.coll.length) continue;
    const roads = [], blds = [], rms = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const q = build(tx + dx, tz + dz); if (!q) continue; roads.push(...q.roadSegs); for (const b of q.coll) if (!b.bx && !b.tank && !b.ledge) blds.push(...quads(b)); if (q.road) rms.push(q.road); }
    const rm = rms.filter(({ boundingSphere: { center: { x, z }, radius: rr } }) => x + rr > tx * CS - 12 && x - rr < tx * CS + CS + 12 && z + rr > tz * CS - 12 && z - rr < tz * CS + CS + 12);
    const bAt = sp.run(sp.gridSteps(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]));
    const ctx = { tx, tz, own: r.roadSegs, coll: r.coll, roads, blds, bAt, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), shop: r.shop, H: heightAt, ter, rm };
    for (const o of sp.run(pots.placePotsSteps(ctx)) || []) {
      if (!o.tub) continue;
      const h0 = hash(o.x, o.z, 0), h1 = hash(o.x, o.z, 1), h2 = hash(o.x, o.z, 2), h3 = hash(o.x, o.z, 3), k = h0 < 0.3 ? 3 : 2;
      const nx = Math.sin(o.yaw), nz = Math.cos(o.yaw), a = 1.78 + 0.04 * (h3 - 0.5), c = 0.1;
      const sc = k === 3 ? 0.58 + 0.06 * h2 : 0.72 + 0.1 * h2, w = 1 + 0.1 * (h1 - 0.5);
      out[k].push([o.x + nz * a + nx * c, o.y, o.z - nx * a + nz * c, o.yaw + 0.2 * (h1 - 0.5), sc * w, sc * (0.92 + 0.16 * h3), sc / w]);
    }
  }
  parentPort.postMessage(out);
}
