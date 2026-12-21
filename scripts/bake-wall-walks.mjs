// [BLDG-B] Walls walked on top (lead request 2026-12-13, Suwon Hwaseong: 37.2870,127.0110 to 37.2880,127.0200, walkers on the wall top
// by day and evening). The wall is the landmark GLBs kr-hwaseong-wall-1 to -29 (public/models/heroes, landmarks-meta.json coll pieces:
// 2.4 m wide boxes up to the parapet top). For each piece 1.2 to 4.5 m wide this measures, in the GLB, the walkway across the piece
// (the upward faces lowest across the box, the parapet and its crenels stand above it on one side) and its height at both ends, and
// writes the walkway middle line of the piece. Pieces end to end (JOIN m, heights within JOIN_DY m) are joined into lines; a slope over
// MAX_SLOPE breaks a line (stairs on the hill). World y = landmarkDemY (world-static.json) + yOff + the walkway height in the GLB.
// Out: public/props-ext/wall-walks.json { v, est, walls: [{ id, lines: [[x, z, y, ...]] }] }, world metres (manifest origin).
// The lines follow the GLB (itself ESTIMATED, approxDims); whether the walk is open along all of them is not checked: ESTIMATED.
// Usage: node scripts/bake-wall-walks.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { walk as nodaeWalk } from './lib/dongbuk-nodae.mjs';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// [id, landmark id prefix]
export const WALLS = [['hwaseong', 'kr-hwaseong-wall-']];
export const W_MIN = 1.2, W_MAX = 4.5, BAND = 0.12, BAND_MIN = 1, STEP = 0.1, JOIN = 3.5, JOIN_DY = 1.2, MAX_SLOPE = 0.6, LINE_MIN = 20;
const OUT = path.join(ROOT, 'public/props-ext/wall-walks.json');
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r2 = v => Math.round(v * 100) / 100;

// upward faces of a GLB (node world matrices), and the top upward hit at (x, z) (local metres; -Infinity when none)
async function glbTris(file) {
  let deps = {};
  try { const { MeshoptDecoder } = await import('meshoptimizer'); await MeshoptDecoder.ready; deps = { 'meshopt.decoder': MeshoptDecoder }; } catch { /* no meshopt */ }
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies(deps).read(file);
  const T = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const M = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      const pos = p.getAttribute('POSITION'), idx = p.getIndices(), n = idx ? idx.getCount() : pos.getCount(), a = [];
      const v = i => { pos.getElement(i, a); return [M[0] * a[0] + M[4] * a[1] + M[8] * a[2] + M[12], M[1] * a[0] + M[5] * a[1] + M[9] * a[2] + M[13], M[2] * a[0] + M[6] * a[1] + M[10] * a[2] + M[14]]; };
      for (let k = 0; k + 2 < n; k += 3) {
        const A = v(idx ? idx.getScalar(k) : k), B = v(idx ? idx.getScalar(k + 1) : k + 1), C = v(idx ? idx.getScalar(k + 2) : k + 2);
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nz);
        if (nl > 1e-9 && ny / nl > 0.5) T.push([A, B, C, Math.min(A[0], B[0], C[0]), Math.max(A[0], B[0], C[0]), Math.min(A[2], B[2], C[2]), Math.max(A[2], B[2], C[2])]);
      }
    }
  }
  return T;
}
function topAt(T, x, z) {
  let best = -Infinity;
  for (const [a, b, c, x0, x1, z0, z1] of T) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * a[1] + l2 * b[1] + l3 * c[1]; if (y > best) best = y;
  }
  return best;
}
// the walkway across a piece at (cx, cz) along across-axis (ax, az), half width hw: [offset of its middle, height] or null
function walkway(T, cx, cz, ax, az, hw) {
  const s = [];
  for (let t = -hw + 0.05; t <= hw - 0.05; t += STEP) { const y = topAt(T, cx + ax * t, cz + az * t); if (y > -Infinity) s.push([t, y]); }
  if (!s.length) return null;
  const floor = Math.min(...s.map(q => q[1])), band = s.filter(q => q[1] - floor <= BAND);
  if ((band.at(-1)[0] - band[0][0]) + STEP < BAND_MIN) return null;
  return [band.reduce((a, q) => a + q[0], 0) / band.length, floor];
}

export async function bake() {
  const O = J('public/chunks/manifest.json').origin, meta = J('public/data/landmarks-meta.json').meta, ws = J('public/data/world-static.json');
  const dem = ws.landmarkDemY || {}, anchors = new Map();
  (function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.id === 'string' && typeof o.lat === 'number' && typeof o.lon === 'number' && !anchors.has(o.id)) anchors.set(o.id, o); Object.values(o).forEach(walk); } })(ws);
  const walls = [];
  for (const [wid, pre] of WALLS) {
    const segs = [];
    for (const m of meta.filter(q => q.id.startsWith(pre) && q.coll?.length).sort((p, q) => p.id.localeCompare(q.id, 'en', { numeric: true }))) {
      const a = anchors.get(m.id), file = path.join(ROOT, 'public', m.glb);
      if (!a || dem[m.id] == null || !fs.existsSync(file)) continue;
      const T = await glbTris(file), ax0 = (a.lon - O.lon) * O.kx, az0 = -(a.lat - O.lat) * O.kz, ry = m.ry || 0, cs = Math.cos(ry), sn = Math.sin(ry);
      const base = dem[m.id] + (m.yOff || 0);
      for (const c of m.coll) {
        const P = c.pts; if (!P || P.length !== 4) continue;
        const e0 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), e1 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]), w = Math.min(e0, e1), L = Math.max(e0, e1);
        if (w < W_MIN || w > W_MAX || L < 1) continue;
        const [s0, s1] = e0 < e1 ? [P[0], P[1]] : [P[1], P[2]], [l0, l1] = e0 < e1 ? [P[1], P[2]] : [P[0], P[1]];
        const ax = (s1[0] - s0[0]) / w, az = (s1[1] - s0[1]) / w, ux = (l1[0] - l0[0]) / L, uz = (l1[1] - l0[1]) / L;
        const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cz = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
        // both ends (0.3 m in) and the middle
        const k = L / 2 - 0.3, ends = [-k, k].map(t => walkway(T, cx + ux * t, cz + uz * t, ax, az, w / 2));
        if (!ends[0] || !ends[1]) continue;
        const pt = (t, [o, y]) => { const lx = cx + ux * t + ax * o, lz = cz + uz * t + az * o; return [ax0 + lx * cs + lz * sn, az0 - lx * sn + lz * cs, base + y]; };
        segs.push([pt(-L / 2, ends[0]), pt(L / 2, ends[1])]);
      }
    }
    // The tower replaces the short loop along the outside of the old
    // bastion. Follow its sloping inner landing between the two wall ends.
    const tower = 'suwon-seobuk-gongsimdon', a = anchors.get(tower);
    if (wid === 'hwaseong' && a) {
      const ry = meta.find(m => m.id === tower).ry, c = Math.cos(ry), s = Math.sin(ry);
      const path = [[6.82,3.91],[4.7,4.64],[1.28,5.08],[-.04,5.95]].map(([u,v]) => [
        (a.lon-O.lon)*O.kx + u*c + v*s, (O.lat-a.lat)*O.kz - u*s + v*c, dem[tower]+5.24+.065*(3.4-u)
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1],path[j]]);
    }
    // Cross the inner platform below the beacon chimneys.
    const beacon = anchors.get('suwon-bongdon');
    if (wid === 'hwaseong' && beacon) {
      const yaw = meta.find(m => m.id === beacon.id).ry;
      const path = [[-9.55,-.45],[-6,1.1],[7,1.1],[10.78,-.42]].map(([u,v]) => [
        (beacon.lon-O.lon)*O.kx + u*Math.cos(yaw) + v*Math.sin(yaw),
        (O.lat-beacon.lat)*O.kz - u*Math.sin(yaw) + v*Math.cos(yaw), dem[beacon.id]+4.86
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1], path[j]]);
    }
    const nodae = anchors.get('suwon-dongbuk-nodae');
    if (wid === 'hwaseong' && nodae) {
      const yaw = meta.find(m => m.id === nodae.id).ry;
      const path = nodaeWalk.map(([u,v,y]) => [
        (nodae.lon-O.lon)*O.kx + u*Math.cos(yaw) + v*Math.sin(yaw),
        (O.lat-nodae.lat)*O.kz - u*Math.sin(yaw) + v*Math.cos(yaw), dem[nodae.id]+y
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1],path[j]]);
    }
    // join end to end
    const used = new Array(segs.length).fill(false), lines = [];
    const grow = (ln, atEnd) => {
      for (;;) {
        const p = atEnd ? ln.at(-1) : ln[0]; let best = null;
        segs.forEach((s, i) => { if (used[i]) return; for (const k of [0, 1]) { const d = Math.hypot(p[0] - s[k][0], p[1] - s[k][1]); if (d < JOIN && Math.abs(p[2] - s[k][2]) < JOIN_DY && (!best || d < best[0])) best = [d, i, k]; } });
        if (!best) return;
        used[best[1]] = true; const q = segs[best[1]][1 - best[2]];
        if (atEnd) ln.push(q); else ln.unshift(q);
      }
    };
    segs.forEach((s, i) => { if (used[i]) return; used[i] = true; const ln = [s[0], s[1]]; grow(ln, true); grow(ln, false); lines.push(ln); });
    // break at steep steps; keep LINE_MIN m and longer
    const out = [];
    for (const ln of lines) {
      let cur = [ln[0]];
      const put = () => { let l = 0; for (let i = 1; i < cur.length; i++) l += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]); if (cur.length > 1 && l >= LINE_MIN) out.push(cur.flatMap(([x, z, y]) => [r2(x), r2(z), r2(y)])); };
      for (let i = 1; i < ln.length; i++) {
        const d = Math.hypot(ln[i][0] - ln[i - 1][0], ln[i][1] - ln[i - 1][1]);
        if (d > 0.05 && Math.abs(ln[i][2] - ln[i - 1][2]) / d > MAX_SLOPE) { put(); cur = []; }
        cur.push(ln[i]);
      }
      put();
    }
    out.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    walls.push({ id: wid, lines: out });
  }
  return { v: 1, est: 1, walls };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const d = await bake(), s = JSON.stringify(d) + '\n';
  for (const w of d.walls) { let L = 0; for (const q of w.lines) for (let i = 3; i < q.length; i += 3) L += Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2]); console.log(w.id, 'lines', w.lines.length, 'm', Math.round(L)); }
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== s) { console.error('wall-walks.json differs from the bake'); process.exit(1); }
    console.log('wall-walks.json matches');
  } else { fs.writeFileSync(OUT, s); console.log('wrote', path.relative(ROOT, OUT), s.length, 'bytes'); }
}
