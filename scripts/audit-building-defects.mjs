#!/usr/bin/env node
/**
 * audit-building-defects.mjs — [BLDG-A5ct] Run src/chunk-worker.js under Node (fake self, the same boot path as
 *   tests/worker-geometry-check.mjs) to generate Near output for every chunk, then mechanically scan the base buildings for defects.
 *   Not part of the bundle; reads only, never modifies sources or data. Results go to .agent-shots/a5ct/ (reports are estimates: they have to be confirmed by eye in shots).
 *
 *   ① coplanar : z-fighting candidates — a triangle pair from wall, det, glass or shop with matching normals (dot > 0.9995), plane distance < 2 cm,
 *                and a 2D overlap > 0.01 m². Both a 0 cm duplicate and a 1–2 cm offset count. Classified by the buffer pair and the det detail/colour signature.
 *   ② badTri   : degenerate triangles (area < 1e-5 m², or the shortest altitude < 1 mm while the longest edge > 0.1 m — slivers),
 *                flipped triangles (geometric normal from index order dot vertex normal < 0),
 *                inward walls (a vertical wall face whose normal points into the building it belongs to — c + 0.3n is inside a footprint, below its roof, and c − 0.3n is outside every footprint)
 *   ③ ground   : building collider footprint (coll) + the same DEM sampling. The worker puts the wall bottom at gmin − 1.2 (minimum ground at the footprint vertices),
 *                so terrain between vertices that dips more than 1.2 m below gmin leaves a gap under the wall (floating) — sampled every 1 m along each edge.
 *                Buried: terrain at an edge > ground-floor level (min(average vertex ground, centre ground)) + 3 m — at least one storey of windows below ground (slope).
 *   ④ overlap  : building footprint pairs (gathered across chunks, so cross-chunk pairs count too) where one's vertex is ≥ 0.3 m inside the other
 *                (depth = distance from that vertex to the other's boundary). Two near-identical footprints (≥ 95% of area and centroid within 0.5 m) are reported as dup.
 *                Limitation: crossings where no vertex is inside (two thin rectangles crossing like a +) are missed.
 *
 *   Usage: node scripts/audit-building-defects.mjs [--threads 6] [--chunks c_0_0,c_1_1] [--top 40] [--shots 12]
 *   Output: .agent-shots/a5ct/defects.json (totals, top per type and per chunk, coordinates), .agent-shots/a5ct/gpu-a-shots.json (__game.shot arguments)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '..');
const CHUNK_DIR = path.join(ROOT, 'public/chunks');
const OUT_DIR = path.resolve(ROOT, process.env.A5CT_OUT || '.agent-shots/a5ct');
const r2 = v => Math.round(v * 100) / 100;
const PLANE_D = 0.02, DOT_MIN = 0.9998, OV_MIN = 0.01, MIN_AREA = 0.01;
const DEG_AREA = 1e-5, SLIVER_H = 0.001, SLIVER_L = 0.1;
const FLOAT_EPS = 0.05, BURY_MIN = 3.0, OVL_MIN = 0.3;
const KEEP = +(process.env.A5CT_KEEP || 60); // samples kept per type per chunk (counts are full totals)

// ── 2D polygon helpers ──
function insidePoly(P, x, z) {
  let inside = false;
  const n = P.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function edgeDist(P, x, z) {
  let m = Infinity;
  const n = P.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L)) : 0;
    m = Math.min(m, Math.hypot(xi + t * dx - x, zi + t * dz - z));
  }
  return m;
}
function polyArea(P) { let s = 0; const n = P.length >> 1; for (let i = 0, j = n - 1; i < n; j = i++) s += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; return s / 2; }
// convex clip (Sutherland–Hodgman): subject polygon [[u,v]...] against a convex triangle clip (counter-clockwise)
function clipArea(subj, clip) {
  let out = subj;
  for (let i = 0; i < 3 && out.length; i++) {
    const [ax, ay] = clip[i], [bx, by] = clip[(i + 1) % 3], inp = out;
    out = [];
    const side = p => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    for (let j = 0; j < inp.length; j++) {
      const P = inp[j], Q = inp[(j + 1) % inp.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
  }
  let s = 0;
  for (let i = 0, j = out.length - 1; i < out.length; j = i++) s += out[j][0] * out[i][1] - out[i][0] * out[j][1];
  return Math.abs(s) / 2;
}

// ════════════════ per-chunk checker (once per thread) ════════════════
async function createChecker() {
  const workerPath = path.join(ROOT, 'src/chunk-worker.js');
  const { decodeChunk, decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } = await import(pathToFileURL(path.join(ROOT, 'src/chunk-format.js')).href);
  let lastMsg = null;
  globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(workerPath).href } };
  await import(pathToFileURL(workerPath).href);
  const send = msg => { lastMsg = null; self.onmessage({ data: msg }); return lastMsg; };
  const manifest = JSON.parse(fs.readFileSync(path.join(CHUNK_DIR, 'manifest.json'), 'utf8'));
  const ab = file => { const b = fs.readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const ovFile = path.join(ROOT, 'public', manifest.terrain?.overview || 'chunks/terrain_overview.bin');
  const OV = fs.existsSync(ovFile) ? decodeTerrainOverview(ab(ovFile)) : null;
  const tablesFile = path.join(ROOT, 'src/worker-tables.js');
  const tables = fs.existsSync(tablesFile) ? (await import(pathToFileURL(tablesFile).href)).WORKER_TABLES : undefined;
  send({ type: 'init', grid: manifest.grid, overview: OV, roofPalette: ROOF_PALETTE, tables });
  const tileTpl = manifest.terrain?.template || 'chunks/height_{tx}_{tz}.bin';
  const tileCache = new Map();
  // same sampling as the worker's heightAt (copied from tests/worker-geometry-check.mjs)
  function sampleGrid(g, x, z) {
    let fx = (x - g.x0) / g.cell, fz = (z - g.z0) / g.cell;
    fx = Math.min(Math.max(fx, 0), g.nx - 1.0001); fz = Math.min(Math.max(fz, 0), g.nz - 1.0001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = g.nx, H = g.heights;
    const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
  }
  const makeHeightAt = t => (x, z) => {
    if (t) {
      const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
      if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) {
        const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = t.n, H = t.heights;
        const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
        return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
      }
    }
    return OV ? sampleGrid(OV, x, z) : 0;
  };
  const GS = 25;
  const gridIndex = (items, bbox) => {
    const g = new Map();
    for (const it of items) {
      const [x0, z0, x1, z1] = bbox(it);
      for (let i = Math.floor(x0 / GS); i <= Math.floor(x1 / GS); i++)
        for (let j = Math.floor(z0 / GS); j <= Math.floor(z1 / GS); j++) { const k = i * 100003 + j; (g.get(k) || g.set(k, []).get(k)).push(it); }
    }
    return (x, z) => g.get(Math.floor(x / GS) * 100003 + Math.floor(z / GS)) || [];
  };
  const colSig = (col, v) => {
    const r = col[v * 3], g = col[v * 3 + 1], b = col[v * 3 + 2];
    return Math.max(r, g, b) - Math.min(r, g, b) < 0.02 ? 'gray' + (Math.round(r * 10) / 10).toFixed(1) : 'colored';
  };
  const detSig = d => d === undefined ? '-' : Math.abs(d) >= 5000 ? String(Math.round(d)) : d === 2 ? '2' : 'var';

  return function checkChunk(name) {
    const t0 = performance.now();
    const out = { name, ok: false, counts: { coplanar: 0, coplanarSame: 0, coplanarArea: 0, degenerate: 0, sliver: 0, flipped: 0, inwardWall: 0, inwardNarrow: 0, floating: 0, buried: 0, floatingCross: 0, buriedCross: 0, floatingDem: 0, buriedDem: 0 }, bySig: {}, samples: { coplanar: [], degenerate: [], flipped: [], inwardWall: [], floating: [], buried: [] }, blds: [] };
    const file = path.join(CHUNK_DIR, name + '.bin');
    const buf = ab(file);
    const ch = decodeChunk(buf.slice(0));
    const ttx = Math.floor(ch.tx / 2), ttz = Math.floor(ch.tz / 2), tKey = ttx + ',' + ttz;
    let tc = tileCache.get(tKey);
    if (!tc) {
      const tFile = path.join(ROOT, 'public', tileTpl.replace('{tx}', ttx).replace('{tz}', ttz));
      const raw = fs.existsSync(tFile) ? ab(tFile) : null;
      tc = { raw, t: raw ? decodeTerrainTile(raw.slice(0), 1) : null }; tc.heightAt = makeHeightAt(tc.t); // [BLDG-A5cz] fixWater = 1 like the worker and streamer
      tileCache.set(tKey, tc); if (tileCache.size > 16) tileCache.delete(tileCache.keys().next().value);
    }
    // truth = terrain as rendered: the 1 km tile that holds each point (falls back to the overview past the edge); [BLDG-A5cz] defined before the neighbour list below, fixWater = 1 like streamer
    const tileAt = (x, z) => { const k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); let c = tileCache.get(k); if (!c) { const f = path.join(ROOT, 'public', tileTpl.replace('{tx}', Math.floor(x / 1000)).replace('{tz}', Math.floor(z / 1000))); const raw = fs.existsSync(f) ? ab(f) : null; c = { raw, t: raw ? decodeTerrainTile(raw.slice(0), 1) : null }; c.heightAt = makeHeightAt(c.t); tileCache.set(k, c); if (tileCache.size > 24) tileCache.delete(tileCache.keys().next().value); } return c; };
    // [BLDG-A5cz] neighbour tiles like the runtime (src/streamer.js runCJ: x,z and diagonal neighbour on the chunk's side) — the worker samples them before the 100 m overview
    const nb = [[ch.tx & 1 ? 1 : -1, 0], [0, ch.tz & 1 ? 1 : -1], [ch.tx & 1 ? 1 : -1, ch.tz & 1 ? 1 : -1]].map(([a, b]) => tileAt(1000 * (ttx + a), 1000 * (ttz + b))).filter(c => c.raw);
    const res = send({ type: 'build', id: 1, key: name, lod: 'near', buffer: buf, demBuf: tc.raw ? tc.raw.slice(0) : null, extraDemBufs: nb.map(c => c.raw.slice(0)) });
    if (!res || res.type !== 'built') { out.err = res?.message || 'no response'; return out; }
    out.ok = true;
    const TL = [tc, ...nb].filter(c => c.t), H = (x, z) => { for (const c of TL) { const t = c.t, fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell; if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) return c.heightAt(x, z); } return tc.heightAt(x, z); }; // the worker's sampling (own tile, then the runtime's 3 neighbour tiles, then overview) — wall bottom and floor level
    const HT = (x, z) => tileAt(x, z).heightAt(x, z);
    // DEM spike (a one-cell trench or peak — e.g. the x = 1940 column): differs by > 5 m from both ±10 m neighbours on one axis → counted separately as a terrain-data cause
    const spike = (x, z) => { const h = HT(x, z); return [10, 20].some(o => { const a = HT(x - o, z), b = HT(x + o, z), c = HT(x, z - o), d = HT(x, z + o); return Math.min(a, b) - h > 5 || h - Math.max(a, b) > 5 || Math.min(c, d) - h > 5 || h - Math.max(c, d) > 5; }); }; // ±20 m too: points between samples get half the depth by interpolation
    const bump = (type, k) => { const m = out.bySig[type] || (out.bySig[type] = {}); m[k] = (m[k] || 0) + 1; };
    const keep = (type, s) => { const L = out.samples[type]; if (L.length < KEEP) L.push(s); else if (s.score > L[L.length - 1].score) { L[L.length - 1] = s; } L.sort((a, b) => b.score - a.score); };

    const blds = (res.coll || []).filter(c => !c.tank && !c.ledge && c.bx === undefined && c.pts && c.pts.length >= 6);
    const bAt = gridIndex(blds, c => [c.x0, c.z0, c.x1, c.z1]);

    // ── gather triangles (wall, det, glass, shop) ──
    const tris = []; // [buf, i0, i1, i2] references; geometry computed into typed arrays
    const bufs = [['wall', res.wall], ['det', res.det], ['glass', res.glass], ['shop', res.shop]].filter(([, g]) => g && g.idx);
    const OX = (ch.tx + 0.5) * 500, OZ = (ch.tz + 0.5) * 500, DBIN = 1; // bins only find candidates; the real distance is measured per vertex below
    const MAT = bufs.map(([bn]) => bn === 'det' ? 'wall' : bn);
    let nT = 0; for (const [, g] of bufs) nT += g.idx.length / 3;
    const TN = new Float32Array(nT * 3), TD = new Float64Array(nT), TA = new Float32Array(nT), TB = new Int32Array(nT), TI = new Int32Array(nT), TBox = new Float32Array(nT * 6), TC = new Float32Array(nT * 3);
    let t = 0;
    bufs.forEach(([bn, g], bi) => {
      const { pos, norm, idx, col, detail } = g;
      for (let q = 0; q < idx.length; q += 3, t++) {
        const a = idx[q] * 3, b = idx[q + 1] * 3, c = idx[q + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz), area = L / 2;
        TB[t] = bi; TI[t] = q; TA[t] = area; TC[t * 3] = col[idx[q] * 3]; TC[t * 3 + 1] = col[idx[q] * 3 + 1]; TC[t * 3 + 2] = col[idx[q] * 3 + 2];
        const cx = (pos[a] + pos[b] + pos[c]) / 3, cy = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, cz = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
        const sg = `${bn} d=${detail ? detSig(detail[idx[q]]) : '-'} ${colSig(col, idx[q])}`;
        // ② degenerate / sliver
        const e1 = Math.hypot(ux, uy, uz), e2 = Math.hypot(vx, vy, vz), e3 = Math.hypot(pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2]), le = Math.max(e1, e2, e3);
        if (area < DEG_AREA) {
          out.counts.degenerate++; bump('degenerate', sg);
          if (out.samples.degenerate.length < 8) out.samples.degenerate.push({ chunk: name, x: r2(cx), y: r2(cy), z: r2(cz), sig: sg, area, longEdge: r2(le), score: le });
          TA[t] = 0; continue;
        }
        if (le > SLIVER_L && 2 * area / le < SLIVER_H) { out.counts.sliver++; bump('sliver', sg); }
        const ix = nx / L, iy = ny / L, iz = nz / L;
        TN[t * 3] = ix; TN[t * 3 + 1] = iy; TN[t * 3 + 2] = iz; TD[t] = ix * (pos[a] - OX) + iy * pos[a + 1] + iz * (pos[a + 2] - OZ); // chunk-local (at world coords ~8 km a 0.01° normal difference moves n.p by tens of cm)
        TBox.set([Math.min(pos[a], pos[b], pos[c]), Math.min(pos[a + 1], pos[b + 1], pos[c + 1]), Math.min(pos[a + 2], pos[b + 2], pos[c + 2]), Math.max(pos[a], pos[b], pos[c]), Math.max(pos[a + 1], pos[b + 1], pos[c + 1]), Math.max(pos[a + 2], pos[b + 2], pos[c + 2])], t * 6);
        // ② flipped (vertex-normal disagreement)
        if (nx * norm[a] + ny * norm[a + 1] + nz * norm[a + 2] < 0 || nx * norm[b] + ny * norm[b + 1] + nz * norm[b + 2] < 0 || nx * norm[c] + ny * norm[c + 1] + nz * norm[c + 2] < 0) {
          out.counts.flipped++; bump('flipped', sg); keep('flipped', { chunk: name, g: r2(H(cx, cz)), x: r2(cx), y: r2(cy), z: r2(cz), nx: r2(ix), ny: r2(iy), nz: r2(iz), sig: sg, area: r2(area), score: area });
        }
        // ② inward wall (wall buffer, vertical faces ≥ 0.05 m²)
        if (bn === 'wall' && Math.abs(iy) < 0.3 && area > 0.05) {
          const hl = Math.hypot(ix, iz), ox = cx + ix / hl * 0.3, oz = cz + iz / hl * 0.3, px = cx - ix / hl * 0.3, pz = cz - iz / hl * 0.3;
          let into = false, back = false;
          for (const B of bAt(ox, oz)) if (cy < B.top && insidePoly(B.pts, ox, oz) && edgeDist(B.pts, ox, oz) > 0.1) { into = true; break; }
          if (into) { for (const B of bAt(px, pz)) if (cy < B.top + 0.5 && insidePoly(B.pts, px, pz)) { back = true; break; } }
          const wid = Math.hypot(TBox[t * 6 + 3] - TBox[t * 6], TBox[t * 6 + 5] - TBox[t * 6 + 2]);
          if (into && !back && wid < 1) { out.counts.inwardNarrow++; bump('inwardNarrow', sg); } // faces < 1 m wide (footprint micro-edges, notches): the 0.3 m test point falls back into the notch → counted separately
          else if (into && !back) { out.counts.inwardWall++; bump('inwardWall', sg); keep('inwardWall', { chunk: name, g: r2(H(cx, cz)), x: r2(cx), y: r2(cy), z: r2(cz), nx: r2(ix), nz: r2(iz), sig: sg, area: r2(area), score: area }); }
        }
        tris.push([t, bn, sg, cx, cy, cz]);
      }
    });

    // ① coplanar pairs via (quantised normal, plane-distance bin) hash
    const bins = new Map();
    const keyOf = (a, b, c, d) => ((a + 64) * 129 + (b + 64)) * 129 + (c + 64) + ',' + d;
    for (const [ti] of tris) {
      if (TA[ti] < MIN_AREA) continue;
      const k = keyOf(Math.round(TN[ti * 3] * 40), Math.round(TN[ti * 3 + 1] * 40), Math.round(TN[ti * 3 + 2] * 40), Math.floor(TD[ti] / DBIN));
      (bins.get(k) || bins.set(k, []).get(k)).push(ti);
    }
    const sigOf = new Map(tris.map(r => [r[0], r]));
    const triPts = ti => { const g = bufs[TB[ti]][1], q = TI[ti], P = g.pos; return [g.idx[q] * 3, g.idx[q + 1] * 3, g.idx[q + 2] * 3].map(o => [P[o], P[o + 1], P[o + 2]]); };
    const seen = new Set();
    const sites = new Map(); // merge pair hits per 1 m cell + buffer pair
    for (const [ti] of tris) {
      if (TA[ti] < MIN_AREA) continue;
      const qa = Math.round(TN[ti * 3] * 40), qb = Math.round(TN[ti * 3 + 1] * 40), qc = Math.round(TN[ti * 3 + 2] * 40), qd = Math.floor(TD[ti] / DBIN);
      for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) for (let dd = -1; dd <= 1; dd++) {
        const L = bins.get(keyOf(qa + da, qb + db, qc + dc, qd + dd)); if (!L) continue;
        for (const tj of L) {
          if (tj <= ti) continue;
          const dot = TN[ti * 3] * TN[tj * 3] + TN[ti * 3 + 1] * TN[tj * 3 + 1] + TN[ti * 3 + 2] * TN[tj * 3 + 2];
          if (dot < DOT_MIN || Math.abs(TD[ti] - TD[tj]) >= DBIN) continue;
          const A = ti * 6, B = tj * 6;
          if (TBox[A] > TBox[B + 3] + .01 || TBox[B] > TBox[A + 3] + .01 || TBox[A + 1] > TBox[B + 4] + .01 || TBox[B + 1] > TBox[A + 4] + .01 || TBox[A + 2] > TBox[B + 5] + .01 || TBox[B + 2] > TBox[A + 5] + .01) continue;
          const pk = ti * 4194304 + tj; if (seen.has(pk)) continue; seen.add(pk);
          // project both onto tri i's plane basis
          const n = [TN[ti * 3], TN[ti * 3 + 1], TN[ti * 3 + 2]];
          const u = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0]; const ul = Math.hypot(...u); u[0] /= ul; u[1] /= ul; u[2] /= ul;
          const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
          const pr = p => [p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * w[0] + p[1] * w[1] + p[2] * w[2]];
          let ca = triPts(ti).map(pr), cb = triPts(tj).map(pr);
          const ccw = T => ((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0])) >= 0 ? T : [T[0], T[2], T[1]];
          ca = ccw(ca);
          // real separation: the largest distance from each triangle's vertices to the other's plane (both ways)
          const Pi = triPts(ti), Pj = triPts(tj), pd = (P, k, Q) => Math.max(...Q.map(v => Math.abs(TN[k * 3] * (v[0] - P[0][0]) + TN[k * 3 + 1] * (v[1] - P[0][1]) + TN[k * 3 + 2] * (v[2] - P[0][2]))));
          const sep = Math.max(pd(Pi, ti, Pj), pd(Pj, tj, Pi));
          if (sep >= PLANE_D) continue;
          const ov = clipArea(cb, ca);
          if (ov < OV_MIN) continue;
          const ri = sigOf.get(ti), rj = sigOf.get(tj), dist = sep;
          const pairSig = [ri[2], rj[2]].sort().join(' × ');
          // visible flicker needs a difference: another buffer (material, texture) or vertex colour off by > 0.03 — same material and colour = invisible
          const cd = Math.max(Math.abs(TC[ti * 3] - TC[tj * 3]), Math.abs(TC[ti * 3 + 1] - TC[tj * 3 + 1]), Math.abs(TC[ti * 3 + 2] - TC[tj * 3 + 2])), vis = MAT[TB[ti]] !== MAT[TB[tj]] || cd > 0.03; // det is drawn with mats.wall (streamer add('det', mats.wall)) → wall/det are the same material
          const cx = (ri[3] + rj[3]) / 2, cy = (ri[4] + rj[4]) / 2, cz = (ri[5] + rj[5]) / 2;
          const sk = Math.floor(cx) + ',' + Math.floor(cy) + ',' + Math.floor(cz) + '|' + pairSig + vis;
          const s = sites.get(sk);
          if (s) { s.area += ov; s.pairs++; s.cd = Math.max(s.cd, cd); } else sites.set(sk, { chunk: name, x: cx, y: cy, z: cz, nx: n[0], ny: n[1], nz: n[2], sig: pairSig, dist, area: ov, pairs: 1, cd, vis, tri: [triPts(ti), triPts(tj)].map(T => T.map(v => v.map(r2))) });
        }
      }
    }
    for (const s of sites.values()) {
      if (!s.vis) { out.counts.coplanarSame++; bump('coplanarSame', s.sig); continue; } // same material and colour: invisible, counted only
      out.counts.coplanar++; out.counts.coplanarArea += s.area; bump('coplanar', s.sig + (s.dist < 0.0005 ? ' 0cm' : ' offset') + (Math.abs(s.ny) > 0.8 ? ' horiz' : ' vert'));
      keep('coplanar', { cd: r2(s.cd), ...s, g: r2(H(s.x, s.z)), x: r2(s.x), y: r2(s.y), z: r2(s.z), nx: r2(s.nx), ny: r2(s.ny), nz: r2(s.nz), dist: Math.round(s.dist * 1000) / 10 + 'cm', area: r2(s.area), score: s.area });
    }

    // ③ ground: floating gap / buried storey per building collider
    for (const B of blds) {
      const P = B.pts, n = P.length >> 1;
      let gmin = Infinity, gsum = 0, cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { const g = H(P[i * 2], P[i * 2 + 1]), j = (i + 1) % n; gmin = Math.min(gmin, g, ...[...Array(9).keys()].map(q => H(P[i * 2] + (P[j * 2] - P[i * 2]) * q / 8, P[i * 2 + 1] + (P[j * 2 + 1] - P[i * 2 + 1]) * q / 8))); gsum += g; cx += P[i * 2]; cz += P[i * 2 + 1]; } // [BLDG-A5cz] gmin also over edge midpoints, like the worker since B104
      cx /= n; cz /= n;
      const base = gmin - 1.2, floor = Math.min(gsum / n, H(cx, cz));
      let gap = 0, gx = 0, gz = 0, bury = 0, bx = 0, bz = 0;
      for (let i = 0; i < n; i++) {
        const ax = P[i * 2], az = P[i * 2 + 1], j = (i + 1) % n, ex = P[j * 2], ez = P[j * 2 + 1], L = Math.hypot(ex - ax, ez - az), m = Math.max(1, Math.ceil(L));
        for (let s = 0; s <= m; s++) {
          const x = ax + (ex - ax) * s / m, z = az + (ez - az) * s / m, g = HT(x, z);
          if (base - g > gap) { gap = base - g; gx = x; gz = z; }
          if (g - floor > bury) { bury = g - floor; bx = x; bz = z; }
        }
      }
      const crossTile = n && [...Array(n).keys()].some(i => Math.floor(P[i * 2] / 1000) !== ttx || Math.floor(P[i * 2 + 1] / 1000) !== ttz);
      if (gap > FLOAT_EPS && crossTile) out.counts.floatingCross++;
      if (bury > BURY_MIN && crossTile) out.counts.buriedCross++;
      const vs = (gap > FLOAT_EPS || bury > BURY_MIN) && ([...Array(n).keys()].some(i => spike(P[i * 2], P[i * 2 + 1])) || spike(cx, cz)); // a vertex or the centre on a spike skews gmin and floor level
      const gs = gap > FLOAT_EPS && (vs || spike(gx, gz)), bs = bury > BURY_MIN && (vs || spike(bx, bz));
      if (gs) out.counts.floatingDem++; if (bs) out.counts.buriedDem++;
      if (gap > FLOAT_EPS && !gs) { out.counts.floating++; keep('floating', { chunk: name, x: r2(gx), y: r2(HT(gx, gz)), edge: Math.floor(gx / 1000) !== ttx || Math.floor(gz / 1000) !== ttz, z: r2(gz), gap: r2(gap), k: B.k, top: r2(B.top), score: gap }); }
      if (bury > BURY_MIN && !bs) { out.counts.buried++; keep('buried', { chunk: name, x: r2(bx), y: r2(HT(bx, bz)), edge: Math.floor(bx / 1000) !== ttx || Math.floor(bz / 1000) !== ttz, z: r2(bz), bury: r2(bury), slope: r2(bury), k: B.k, top: r2(B.top), score: bury }); }
      out.blds.push([Array.from(P, r2), r2(B.top), B.k]);
    }
    out.tris = nT; out.ms = Math.round(performance.now() - t0);
    return out;
  };
}

if (!isMainThread) {
  const check = await createChecker();
  parentPort.on('message', m => { if (m === null) { parentPort.close(); return; } let r; try { r = check(m); } catch (e) { r = { name: m, ok: false, err: String(e && e.stack || e).slice(0, 300) }; } parentPort.postMessage(r); });
  parentPort.postMessage('ready');
} else await main();

async function main() {
  const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  const THREADS = Math.max(1, Math.min(+(opt('--threads') || 6), os.cpus().length)), TOP = +(opt('--top') || 40), SHOTS = +(opt('--shots') || 12);
  const manifest = JSON.parse(fs.readFileSync(path.join(CHUNK_DIR, 'manifest.json'), 'utf8'));
  const chunks = opt('--chunks') ? opt('--chunks').split(',') : fs.readdirSync(CHUNK_DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(0, -4)).sort();
  console.log(`[a5ct] ${chunks.length} chunks, ${THREADS} threads`);
  const results = [], queue = [...chunks], t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(THREADS, chunks.length) }, () => new Promise((ok, bad) => {
    const w = new Worker(SELF, { workerData: {}, resourceLimits: { maxOldGenerationSizeMb: 3072 } });
    const next = () => { const c = queue.shift(); if (c === undefined) { w.postMessage(null); return; } w.postMessage(c); };
    w.on('message', m => { if (m !== 'ready') { results.push(m); if (results.length % 100 === 0) console.log(`[a5ct] ${results.length}/${chunks.length}, ${((Date.now() - t0) / 1e3) | 0}s`); } next(); });
    w.on('error', bad); w.on('exit', ok);
  })));
  const okR = results.filter(r => r.ok), errs = results.filter(r => !r.ok);

  // ④ global footprint overlap (across chunks)
  const B = [];
  for (const r of okR) for (const [pts, top, k] of r.blds) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    B.push({ pts, top, k, chunk: r.name, x0, z0, x1, z1, area: Math.abs(polyArea(pts)) });
  }
  const GS = 25, g = new Map();
  B.forEach((b, i) => { for (let a = Math.floor(b.x0 / GS); a <= Math.floor(b.x1 / GS); a++) for (let c = Math.floor(b.z0 / GS); c <= Math.floor(b.z1 / GS); c++) { const k = a * 100003 + c; (g.get(k) || g.set(k, []).get(k)).push(i); } });
  const pairDone = new Set(), overlaps = [], dups = [];
  for (const L of g.values()) for (let p = 0; p < L.length; p++) for (let q = p + 1; q < L.length; q++) {
    const i = Math.min(L[p], L[q]), j = Math.max(L[p], L[q]), A = B[i], C = B[j];
    if (A.x0 > C.x1 || C.x0 > A.x1 || A.z0 > C.z1 || C.z0 > A.z1) continue;
    const pk = i * 2000003 + j; if (pairDone.has(pk)) continue; pairDone.add(pk);
    let depth = 0, at = null;
    for (const [S, T] of [[A, C], [C, A]]) for (let v = 0; v < S.pts.length; v += 2) {
      const x = S.pts[v], z = S.pts[v + 1];
      if (x < T.x0 || x > T.x1 || z < T.z0 || z > T.z1 || !insidePoly(T.pts, x, z)) continue;
      const d = edgeDist(T.pts, x, z); if (d > depth) { depth = d; at = [x, z]; }
    }
    if (depth < OVL_MIN) continue;
    const acx = (A.x0 + A.x1) / 2, acz = (A.z0 + A.z1) / 2, ccx = (C.x0 + C.x1) / 2, ccz = (C.z0 + C.z1) / 2;
    const rec = { chunk: A.chunk, chunk2: C.chunk, x: r2(at[0]), z: r2(at[1]), y: r2(Math.min(A.top, C.top)), depth: r2(depth), tops: [A.top, C.top], ks: [A.k, C.k], areas: [r2(A.area), r2(C.area)], score: depth };
    if (Math.min(A.area, C.area) / Math.max(A.area, C.area) > 0.95 && Math.hypot(acx - ccx, acz - ccz) < 0.5) dups.push(rec); else overlaps.push(rec);
  }
  overlaps.sort((a, b) => b.score - a.score); dups.sort((a, b) => b.areas[0] - a.areas[0]);

  // ── aggregate ──
  const tot = {}, bySig = {}, samples = {}, perChunk = {};
  for (const r of okR) {
    for (const [k, v] of Object.entries(r.counts)) tot[k] = (tot[k] || 0) + v;
    for (const [ty, m] of Object.entries(r.bySig)) for (const [s, n] of Object.entries(m)) { const o = bySig[ty] || (bySig[ty] = {}); o[s] = (o[s] || 0) + n; }
    for (const [ty, L] of Object.entries(r.samples)) (samples[ty] || (samples[ty] = [])).push(...L);
    for (const ty of ['coplanar', 'flipped', 'inwardWall', 'floating', 'buried', 'degenerate']) if (r.counts[ty]) (perChunk[ty] || (perChunk[ty] = [])).push([r.name, r.counts[ty]]);
  }
  tot.overlap = overlaps.length; tot.duplicate = dups.length; tot.coplanarArea = r2(tot.coplanarArea || 0);
  for (const ty of Object.keys(samples)) samples[ty] = samples[ty].sort((a, b) => b.score - a.score).slice(0, TOP);
  samples.overlap = overlaps.slice(0, TOP); samples.duplicate = dups.slice(0, TOP);
  for (const ty of Object.keys(perChunk)) perChunk[ty] = perChunk[ty].sort((a, b) => b[1] - a[1]).slice(0, 25);
  for (const ty of Object.keys(bySig)) bySig[ty] = Object.fromEntries(Object.entries(bySig[ty]).sort((a, b) => b[1] - a[1]).slice(0, 20));
  const { origin } = manifest, ll = (x, z) => [+(origin.lat - z / origin.kz).toFixed(6), +(x / origin.kx + origin.lon).toFixed(6)];
  for (const L of Object.values(samples)) for (const s of L) [s.lat, s.lon] = ll(s.x, s.z);

  // ── gpu-a shot list: camera 18 m off the defect, looking at it (heading: forward = (sin h, −cos h)) ──
  const shots = [];
  const addShot = (type, s, i) => {
    let hx = s.nx ?? 0, hz = s.nz ?? 0, hl = Math.hypot(hx, hz);
    if (hl < 0.2) { const a = (i * 2.399963) % (2 * Math.PI); hx = Math.sin(a); hz = -Math.cos(a); hl = 1; } // horizontal face/no normal: golden-angle spread
    const D = 18, cx = s.x + hx / hl * D, cz = s.z + hz / hl * D;
    const g0 = s.g ?? s.y, eye = Math.abs(s.ny ?? 0) > 0.8 ? Math.max(25, s.y - g0 + 15) : 2.2; // horizontal faces: from above
    const heading = (Math.atan2(s.x - cx, -(s.z - cz)) * 180 / Math.PI + 360) % 360;
    const [lat, lon] = ll(cx, cz);
    shots.push({ id: `a5ct-${type}-${i + 1}`, type, lat, lon, heading: Math.round(heading), eye, pitch: eye > 5 ? -40 : Math.round(Math.max(-20, Math.min(45, Math.atan2(s.y - (g0 + eye), D) * 180 / Math.PI))), fov: 60, target: { x: s.x, y: s.y, z: s.z, lat: s.lat, lon: s.lon }, chunk: s.chunk, note: s.sig || `depth/gap/bury ${s.depth ?? s.gap ?? s.bury}`, targetY: s.y, call: '' });
  };
  for (const ty of ['coplanar', 'overlap', 'floating', 'buried', 'inwardWall', 'flipped', 'duplicate']) (samples[ty] || []).slice(0, SHOTS).forEach((s, i) => addShot(ty, s, i));
  for (const s of shots) s.call = `__game.shot(${s.lat}, ${s.lon}, ${s.heading}, ${s.eye}, ${s.pitch}, ${s.fov})`;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const meta = { generated: new Date().toISOString(), chunks: chunks.length, ok: okR.length, errors: errs.map(e => [e.name, e.err]).slice(0, 20), buildings: B.length, tris: okR.reduce((s, r) => s + r.tris, 0), sec: ((Date.now() - t0) / 1e3) | 0,
    thresholds: { PLANE_D, DOT_MIN, OV_MIN, MIN_AREA, DEG_AREA, SLIVER_H, SLIVER_L, FLOAT_EPS, BURY_MIN, OVL_MIN }, note: 'estimated: mechanical candidates, confirm by eye in shots' };
  fs.writeFileSync(path.join(OUT_DIR, 'defects.json'), JSON.stringify({ meta, totals: tot, bySig, perChunk, samples }, null, 1));
  fs.writeFileSync(path.join(OUT_DIR, 'gpu-a-shots.json'), JSON.stringify(shots, null, 1));
  console.log(`[a5ct] done ${meta.sec}s, ok ${okR.length}/${chunks.length}, buildings ${B.length}, tris ${meta.tris}`);
  console.log('[a5ct] totals', JSON.stringify(tot));
  if (errs.length) console.log('[a5ct] errors', JSON.stringify(meta.errors.slice(0, 5)));
}
