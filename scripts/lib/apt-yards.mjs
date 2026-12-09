/**
 * apt-yards.mjs — [BLDG-B97] Apartment-yard bake rows: playgrounds (apt-playground model) and bicycle racks (bike-rack model).
 *   Used by scripts/bake-apt-yards.mjs.
 *
 * Playgrounds — position from OSM (real, data/osm-apt-yards.json play, ODbL); the model's equipment layout is estimated.
 *   For each OSM leisure=playground rectangle (centre in a chunk), a 12 × 9 m reference pad scaled sx = clamp(2a/12, 0.7, 1.3),
 *   sz = clamp(2b/9, 0.7, 1.3) (rectangles under 8.4 × 6.3 m are skipped) is fitted inside the rectangle, long axis on the rectangle's:
 *   offsets on a 1 m grid inside the rectangle, nearest the centre first. A place is accepted when, on a ≤ 1.5 m sample grid over the pad + 0.3 m,
 *   no point is in a building or on a road (runtime road index, class ≤ 7, pad 0.3 m), no tree trunk is within 1 m of the pad, the pad does not
 *   overlap any runtime civic item (walls, parking lines, canopies …) or alley pot group, no other bake row is on it, and the ground range over the samples is ≤ 1.0 m (the model is a terrace: its retaining-wall
 *   skirt reaches 1.05 m down, and src/props/rooftop-props.js OBSTACLES gives the mat top as a walkable box).
 *   Among accepted places the flattest wins (ties: nearest the centre). y = highest sample ground (mat top +0.05 m).
 * Estimated playgrounds — the B78 rule (formerly runtime src/civic-props.js; same places, now this model instead of civic boxes): see b78() below.
 *   A B78 set gives way to an OSM playground within 20 m (real data first).
 * Bicycle racks:
 *   - OSM amenity=bicycle_parking points (real): rack at the point, or up to 1.5 m away, parallel to the nearest building wall within 12 m.
 *   - estimated: one rack beside each B23 apartment entrance canopy (runtime civic item 3.2 × 0.4 × 2.4 m), 2.8 m to the side along the wall,
 *     0.9 m from the wall (either side, the first that passes) — real complexes keep racks by the entrance; the place is procedural.
 *   Same clear tests as above on the rack footprint + 0.2 m, ground range ≤ 0.25 m, y = highest corner ground; OSM racks 3 m apart at least, estimated racks 45 m from any rack (about one per three
 *   canopies — keeps the bike-rack slot, shared with the runtime sidewalk racks, under its 200 instances within the 400 m bake radius).
 * [BLDG-B98] Benches and pavilions (OSM amenity=bench / amenity=shelter gazebo|picnic_shelter|untyped nodes — real places, models estimated),
 *   only within 30 m of an apartment block (k = 1) bounding box: park-bench-lamp (3.0 × 0.6 m) and park-pavilion (5.9 × 5.4 m) rows for
 *   scripts/bake-bike-parks.mjs (it owns those slots). Untyped shelters within 6 m of a road are skipped (mostly bus shelters).
 *   Parallel to the nearest building wall within 15 m; the point or up to 1.5 m (bench) / 2 m (pavilion) away; same clear tests as the racks
 *   on the footprint + 0.2 m (also clear of the playgrounds and racks above, and 3 m from each other); ground range ≤ 0.25 m (bench) / 0.4 m
 *   (pavilion, its skirt reaches 0.45 m); y = highest footprint ground.
 * Inputs are the runtime ones (as in scripts/lib/tub-bags.mjs): chunk worker Near build in Node, ChunkCollider quads, road index,
 *   civic-props placeCivic and alley-pots placePotsSteps with the runtime ctx, bake-props heightAt.
 * Parallel: chunk files are split into BAKE_JOBS (default 6) contiguous shards on worker_threads; rows are sorted afterwards.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CD = path.join(ROOT, 'public/chunks');
const listChunks = () => fs.readdirSync(CD).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4).split('_').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
// slots this lib writes (their old bake rows are ignored as obstacles — no feedback between runs): playgrounds and racks (bake-apt-yards),
// [BLDG-B98] park-pavilion · park-bench-lamp (bake-bike-parks hook — the C103 park rows of those slots are also ignored; they are in parks, away from apartments)
const OWN = ['apt-playground', 'bike-rack', 'park-pavilion', 'park-bench-lamp'];

export async function aptYardRows({ jobs = +(process.env.BAKE_JOBS || Math.min(6, os.cpus().length)) } = {}) {
  const all = listChunks(), n = Math.max(1, jobs), size = Math.ceil(all.length / n), parts = [];
  for (let i = 0; i < n; i++) parts.push(all.slice(i * size, (i + 1) * size));
  const res = await Promise.all(parts.filter(p => p.length).map(list => new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { list } });
    w.once('message', ok); w.once('error', bad); w.once('exit', c => c && bad(new Error('[apt-yards] worker exit ' + c)));
  })));
  const out = { play: [], bike: [], bench: [], pav: [], stat: {} };
  const est = [];
  out.bench = []; out.pav = [];
  for (const r of res) { out.play.push(...r.play); est.push(...r.est); out.bike.push(...r.bike); out.bench.push(...r.bench); out.pav.push(...r.pav); for (const [k, v] of Object.entries(r.stat)) out.stat[k] = (out.stat[k] || 0) + v; }
  // estimated (B78-rule) sets give way to an OSM playground within 20 m, also across chunk borders
  const nearOsm = est.filter(r => out.play.some(q => Math.hypot(q[0] - r[0], q[2] - r[2]) < 20));
  out.stat['play:b78NearOsm'] = (out.stat['play:b78NearOsm'] || 0) + nearOsm.length;
  out.play.push(...est.filter(r => !nearOsm.includes(r)));
  out.stat['play:b78Placed'] = est.length - nearOsm.length;
  const srt = L => L.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  srt(out.play); srt(out.bike); srt(out.bench); srt(out.pav);
  // chunk-border duplicates (two shards): keep the first in sorted order
  const thin = (L, d) => L.filter((r, i) => !L.slice(0, i).some(q => Math.abs(q[0] - r[0]) < d && Math.hypot(q[0] - r[0], q[2] - r[2]) < d));
  out.play = thin(out.play, 10); out.bike = thin(out.bike, 3); out.bench = thin(out.bench, 3); out.pav = thin(out.pav, 6);
  return out;
}

if (!isMainThread) {
  const P = f => pathToFileURL(path.join(ROOT, f)).href;
  const man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8'));
  const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const { decodeTerrainOverview, ROOF_PALETTE, terrainTileCoords } = await import(P('src/chunk-format.js'));
  const { WORKER_TABLES } = await import(P('src/worker-tables.js'));
  const { heightAt, FILES } = await import(P('scripts/bake-props.mjs'));
  await import(P('scripts/lib/world-static.mjs'));
  const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
  let last; globalThis.self = { location: { href: P('src/chunk-worker.js') }, postMessage: m => { last = m; } };
  await import(P('src/chunk-worker.js'));
  self.onmessage({ data: { type: 'init', grid: man.grid, overview: OV, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES } });
  const { ChunkCollider } = await import(P('src/streamer.js'));
  const sp = await import(P('src/street-props.js')), pots = await import(P('src/alley-pots.js')), civic = await import(P('src/civic-props.js'));
  const { rnd } = await import(P('src/rooftop-props.js'));
  const quads = new ChunkCollider().quads, CS = 500;
  const tfile = (tx, tz) => path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
  const demF = (tx, tz) => { const t = tfile(tx, tz); return fs.existsSync(t) ? ab(t) : null; };
  const TE = new Map(), ter = (x, z) => { const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz; if (!TE.has(k)) TE.set(k, fs.existsSync(tfile(tx, tz))); return TE.get(k); };
  const geo = p => p && { attributes: { position: { array: p.pos }, normal: { array: p.norm }, color: { array: p.col } }, index: { array: p.idx }, boundingSphere: { center: { x: p.bs[0], y: p.bs[1], z: p.bs[2] }, radius: p.bs[3] } };
  const cache = new Map();
  const build = (tx, tz) => {
    const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k);
    const f = path.join(CD, `c_${tx}_${tz}.bin`); let r = null;
    if (fs.existsSync(f)) {
      self.onmessage({ data: { type: 'build', id: 1, key: k, lod: 'near', buffer: ab(f), demBuf: demF(Math.floor(tx / 2), Math.floor(tz / 2)) } });
      if (last.type !== 'built') throw new Error(`[apt-yards] chunk ${k}: ${last.message}`);
      const q = last.result || last, trees = [];
      for (const M of [q.trees0Mats, q.trees1Mats]) if (M) for (let i = 0; i + 15 < M.length; i += 16) trees.push([M[i + 12], M[i + 14]]);
      r = { coll: q.coll || [], roadSegs: q.roadSegs || [], shop: geo(q.shop), road: geo(q.road), trees };
    }
    cache.set(k, r); if (cache.size > 300) cache.delete(cache.keys().next().value); return r;
  };
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm-apt-yards.json'), 'utf8'));
  const own = new Set(OWN.map(n => FILES.indexOf(n)));
  const BK = new Map();
  const bakeF = path.join(CD, 'bake.json');
  for (const r of fs.existsSync(bakeF) ? JSON.parse(fs.readFileSync(bakeF, 'utf8')) : []) if (!own.has(r[0])) { const k = Math.floor(r[1] / CS) + ',' + Math.floor(r[3] / CS); (BK.get(k) || BK.set(k, []).get(k)).push(r); }
  const inChunk = (x, z, tx, tz) => Math.floor(x / CS) === tx && Math.floor(z / CS) === tz;
  // oriented boxes: centre, unit axis u (local X), half sizes a (along u) · b
  const obb = (x, z, ux, uz, a, b) => ({ x, z, u: [ux, uz], a, b });
  const ov = (A, B) => { for (const ax of [A.u, [-A.u[1], A.u[0]], B.u, [-B.u[1], B.u[0]]]) { const r = o => o.a * Math.abs(o.u[0] * ax[0] + o.u[1] * ax[1]) + o.b * Math.abs(-o.u[1] * ax[0] + o.u[0] * ax[1]); if (Math.abs((A.x - B.x) * ax[0] + (A.z - B.z) * ax[1]) > r(A) + r(B)) return false; } return true; };
  const grid = (x, z, ux, uz, a, b, st) => { const out = [], na = Math.max(1, Math.ceil(2 * a / st)), nb = Math.max(1, Math.ceil(2 * b / st)); for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const s = -a + 2 * a * i / na, t = -b + 2 * b * j / nb; out.push([x + s * ux - t * uz, z + s * uz + t * ux]); } return out; };
  const CV = new Map();
  const ctxOf = (X, Z) => {
    const q = build(X, Z); if (!q || !q.coll.length) return null;
    const R2 = [], B2 = [], rms = [];
    for (let ez = -1; ez <= 1; ez++) for (let ex = -1; ex <= 1; ex++) { const w = build(X + ex, Z + ez); if (!w) continue; R2.push(...w.roadSegs); for (const b of w.coll) if (!b.bx && !b.tank && !b.ledge) B2.push(...quads(b)); if (w.road) rms.push(w.road); }
    const rm = rms.filter(({ boundingSphere: { center: { x, z }, radius: rr } }) => x + rr > X * CS - 12 && x - rr < X * CS + CS + 12 && z + rr > Z * CS - 12 && z - rr < Z * CS + CS + 12);
    return { tx: X, tz: Z, own: q.roadSegs, coll: q.coll, roads: R2, blds: B2, bAt: sp.run(sp.gridSteps(B2, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4])), rd: sp.run(sp.roadIndex(R2, 9, undefined, 0.3)), shop: q.shop, H: heightAt, ter, rm, pg: man.playgrounds?.[X + ',' + Z] };
  };
  const civicOf = (X, Z) => {
    const k = X + ',' + Z; if (CV.has(k)) return CV.get(k);
    const c = ctxOf(X, Z), L = [];
    if (c) for (const o of civic.placeCivic(c) || []) { const ux = Math.cos(o.yaw), uz = -Math.sin(o.yaw); L.push({ B: obb(o.x, o.z, ux, uz, o.s[0] / 2, o.s[2] / 2), can: o.s[0] === 3.2 && o.s[1] === 0.4 && o.s[2] === 2.4 }); }
    CV.set(k, L); if (CV.size > 300) CV.delete(CV.keys().next().value); return L;
  };
  // [B78 → B97] apartment playground sets (formerly runtime src/civic-props.js, same rule and inputs): apartment (k = 1) blocks with detail facades
  //   (h ≥ 6 and roof − (lowest ground − 1.2) > 6); south-facing (outward normal z > 0.5) long sides ≥ 30 m with building hash r2 < 0.5;
  //   pad centre 12 m out from the side's midpoint, 10 × 8 m along the side; its 18 sample points (corners, centre and side midpoints of the 10 × 8 m and
  //   5 × 4 m rectangles) are off roads and buildings, and their ground range is < 0.3 m. y = highest sample ground.
  const R9 = (x, z, a, b, ux, uz) => [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]);
  const b78 = c => {
    const out = [], inB = (x, z) => c.bAt(x, z).some(o => sp.pip(x, z, o.pts)), free = R => !R.some(([x, z]) => c.rd(x, z, 0, 7) || inB(x, z));
    for (const b of c.coll) {
      if (b.k !== 1) continue;
      const P = b.pts, [cx, cz, s, n, gs, gmin] = sp.ring(P, heightAt), top = b.top - (b.ridge ? b.ridge[4] : 0), gc = heightAt(cx, cz), r2 = rnd(Math.round(cz * 5), Math.round(cx * 2));
      if (top - Math.min(gs / n, gc) < 6 || top - (gmin - 1.2) <= 6) continue;
      for (let i = 0; i < n; i++) {
        const [xi, zi, dx, dz, L, xj, zj] = sp.edge(P, i, n);
        if (L < 30 || r2 >= 0.5) continue;
        const ux = dx / L, uz = dz / L, sg = s < 0 ? -1 : 1, nx = sg * uz, nz = -sg * ux;
        if (nz <= 0.5) continue;
        const px = (xi + xj) / 2 + nx * 12, pz = (zi + zj) / 2 + nz * 12, Q = [...R9(px, pz, 5, 4, ux, uz), ...R9(px, pz, 2.5, 2, ux, uz)], H = Q.map(q => heightAt(...q)), Y = Math.max(...H);
        if (Y - Math.min(...H) < 0.3 && free(Q)) out.push([px, Y, pz, ux, uz]);
      }
    }
    return out;
  };
  const RGMAX = 1;
  const stat = {}, bump = (k, v = 1) => { stat[k] = (stat[k] || 0) + v; };
  const out = { play: [], est: [], bike: [], bench: [], pav: [], stat };
  for (const [tx, tz] of workerData.list) {
    const PL = D.play.filter(([x, z]) => inChunk(x, z, tx, tz)), BI = D.bike.filter(([x, z]) => inChunk(x, z, tx, tz));
    const r = build(tx, tz); if (!r || !r.coll.length) { for (const _ of PL) bump('play:noChunk'); continue; }
    const trees = [], bake = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const q = build(tx + dx, tz + dz); bake.push(...(BK.get((tx + dx) + ',' + (tz + dz)) || [])); if (q) trees.push(...q.trees); }
    const ctx = ctxOf(tx, tz), { blds, bAt } = ctx;
    // civic items of the 3×3 neighbourhood (an item near the border may belong to a neighbour chunk) — each chunk's civic output computed once with its own 3×3 ctx
    const items = [], canopies = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const o of civicOf(tx + dx, tz + dz)) {
      items.push(o.B);
      if (!dx && !dz && o.can) canopies.push([o.B.x, o.B.z, ...o.B.u]);
    }
    for (const o of sp.run(pots.placePotsSteps(ctx)) || []) items.push(obb(o.x, o.z, 1, 0, 1.6, 1.6));
    const B78 = b78(ctx);
    const inB = (x, z) => bAt(x, z).some(o => sp.pip(x, z, o.pts)), onR = (x, z) => ctx.rd(x, z, 0, 7);
    // first failing test ('' = clear)
    const why = (B, pts, tr) => pts.some(([x, z]) => inB(x, z)) ? 'bldg' : pts.some(([x, z]) => onR(x, z)) ? 'road'
      : trees.some(([x, z]) => Math.abs(x - B.x) < B.a + B.b + tr && Math.abs(z - B.z) < B.a + B.b + tr && ov(B, obb(x, z, 1, 0, tr, tr))) ? 'tree'
      : items.some(I => Math.abs(I.x - B.x) < 30 && Math.abs(I.z - B.z) < 30 && ov(B, I)) ? 'civic'
      : bake.some(q => Math.abs(q[1] - B.x) < 20 && Math.abs(q[3] - B.z) < 20 && ov(B, obb(q[1], q[3], 1, 0, .5, .5))) ? 'bake' : '';
    const clear = (B, pts, tr) => !why(B, pts, tr);
    const placed = [];
    for (const [cx, cz, t, a, b] of PL) {
      bump('play:osm');
      if (a < 4.2 || b < 3.15) { bump('play:small'); continue; }
      const ux = Math.cos(t), uz = Math.sin(t), sx = Math.min(1.3, Math.max(0.7, a / 6)), sz = Math.min(1.3, Math.max(0.7, b / 4.5)), A = 6 * sx, Bh = 4.5 * sz;
      const offs = [];
      for (let i = -Math.floor(Math.max(0, a - A)); i <= Math.max(0, a - A); i++) for (let j = -Math.floor(Math.max(0, b - Bh)); j <= Math.max(0, b - Bh); j++) offs.push([i, j]);
      offs.sort((p, q) => p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2);
      let best = null, fail = 'range';
      for (const [i, j] of offs.slice(0, 120)) {
        const x = cx + i * ux - j * uz, z = cz + i * uz + j * ux, B = obb(x, z, ux, uz, A + .3, Bh + .3), pts = grid(x, z, ux, uz, A + .3, Bh + .3, 1.5);
        if (placed.some(p => ov(B, p))) continue;
        const H = pts.map(([px, pz]) => heightAt(px, pz)), rg = Math.max(...H) - Math.min(...H);
        if (rg > RGMAX || (best && rg >= best.rg)) continue;
        const w = why(B, pts, 1);
        if (w) { fail = w; continue; }
        best = { x, z, y: Math.max(...H), rg, B };
        if (rg < 0.1) break;
      }
      if (!best) { bump('play:noPlace:' + fail); continue; }
      placed.push(best.B); bump('play:placed');
      out.play.push([best.x, best.y, best.z, Math.atan2(-uz, ux), sx, 1, sz]);
    }
    for (const [x, y, z, ux, uz] of B78) {
      bump('play:b78');
      if (out.play.some(r => Math.hypot(r[0] - x, r[2] - z) < 20)) { bump('play:b78NearOsm'); continue; }
      placed.push(obb(x, z, ux, uz, 5.3, 4.3)); out.est.push([x, y, z, Math.atan2(-uz, ux), 10 / 12, 1, 8 / 9]);
    }
    const racks = [];
    const tryRack = (x, z, ux, uz, tag) => {
      const B = obb(x, z, ux, uz, 1.08, .58), pts = grid(x, z, ux, uz, 1.08, .58, .6);
      if (racks.some(([px, pz]) => Math.hypot(px - x, pz - z) < (tag === 'osm' ? 3 : 45)) || placed.some(p => ov(B, p))) return false;
      const H = grid(x, z, ux, uz, .88, .38, 1.76).map(([px, pz]) => heightAt(px, pz));
      if (Math.max(...H) - Math.min(...H) > 0.25 || !clear(B, pts, .6)) return false;
      racks.push([x, z]); bump('bike:' + tag); out.bike.push([x, Math.max(...H), z, Math.atan2(-uz, ux)]); return true;
    };
    for (const [x, z] of BI) {
      bump('bike:osmIn');
      // nearest building wall within 12 m → rack parallel to it
      let bd = 12, u = [1, 0];
      for (const q of blds) { if (x < q.x0 - 12 || x > q.x1 + 12 || z < q.z0 - 12 || z > q.z1 + 12) continue; const p = q.pts; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, d = sp.segD(x, z, p[i], p[i + 1], p[j], p[j + 1]); if (d < bd) { const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); if (L > .5) { bd = d; u = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L]; } } } }
      let ok = false;
      for (const [s, e] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (tryRack(x + s * u[0] - e * u[1], z + s * u[1] + e * u[0], u[0], u[1], 'osm')) { ok = true; break; }
      ok || bump('bike:osmNoPlace');
    }
    for (const [x, z, ux, uz] of canopies) {
      // outward normal n: the wall side (1.2 m behind the canopy centre) is inside the building
      let nx = -uz, nz = ux;
      if (inB(x + nx * 1.6, z + nz * 1.6)) { nx = -nx; nz = -nz; } else if (!inB(x - nx * 1.6, z - nz * 1.6)) { bump('bike:canopyNoWall'); continue; }
      bump('bike:canopy');
      for (const s of [2.8, -2.8]) if (tryRack(x + ux * s - nx * .3, z + uz * s - nz * .3, ux, uz, 'estimated')) break;
    }
    // [BLDG-B98] apartment benches · pavilions (OSM points)
    const aptNear = (x, z) => blds.some(q => q.k === 1 && x > q.x0 - 30 && x < q.x1 + 30 && z > q.z0 - 30 && z < q.z1 + 30);
    const wallDir = (x, z) => { let bd = 15, u = [1, 0]; for (const q of blds) { if (x < q.x0 - 15 || x > q.x1 + 15 || z < q.z0 - 15 || z > q.z1 + 15) continue; const p = q.pts; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, d = sp.segD(x, z, p[i], p[i + 1], p[j], p[j + 1]); if (d < bd) { const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); if (L > .5) { bd = d; u = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L]; } } } } return u; };
    const furn = [];
    // local box of the model (centre offset, half sizes) and max ground range
    const tryFurn = (x, z, [ux, uz], [ox, oz, a, b], rgMax, L, tag) => {
      const cx = x + ox * ux - oz * uz, cz = z + ox * uz + oz * ux, B = obb(cx, cz, ux, uz, a + .2, b + .2);
      if (furn.some(F => ov(B, F)) || placed.some(p => ov(B, p)) || racks.some(([px, pz]) => Math.hypot(px - cx, pz - cz) < 3)) return false;
      const H = grid(cx, cz, ux, uz, a, b, 1.5).map(([px, pz]) => heightAt(px, pz));
      if (Math.max(...H) - Math.min(...H) > rgMax || !clear(B, grid(cx, cz, ux, uz, a + .2, b + .2, .75), .6)) return false;
      furn.push(B); bump(tag); L.push([x, Math.max(...H), z, Math.atan2(-uz, ux)]); return true;
    };
    for (const [x, z] of D.bench || []) {
      if (!inChunk(x, z, tx, tz) || !aptNear(x, z)) continue;
      bump('bench:osmApt');
      const u = wallDir(x, z);
      let ok = false;
      for (const [s, e] of [[0, 0], [.75, 0], [-.75, 0], [0, .75], [0, -.75], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (tryFurn(x + s * u[0] - e * u[1], z + s * u[1] + e * u[0], u, [-.28, 0, 1.52, .31], .25, out.bench, 'bench:placed')) { ok = true; break; }
      ok || bump('bench:noPlace');
    }
    for (const [x, z, k] of D.shelter || []) {
      if (!inChunk(x, z, tx, tz) || !aptNear(x, z)) continue;
      bump('pav:osmApt');
      if (!k && ctx.rd(x, z, 6, 5)) { bump('pav:busShelter'); continue; }
      const u = wallDir(x, z);
      let ok = false;
      for (const [s, e] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (tryFurn(x + s * u[0] - e * u[1], z + s * u[1] + e * u[0], u, [0, .11, 2.93, 2.68], .4, out.pav, 'pav:placed')) { ok = true; break; }
      ok || bump('pav:noPlace');
    }
  }
  parentPort.postMessage(out);
}
