#!/usr/bin/env node
/**
 * build-hangang-water.mjs, Han River ferry piers and boat routes for public/hanriver/han-water.js -> public/data/hangang-water.json.
 * Source: data/hangang/overture-ferry.json (scripts/fetch-hangang-ferry.py, Overture base/infrastructure, OpenStreetMap contributors, ODbL).
 * Piers: every ferry_terminal polygon east of lon 126.80 (the floating terminal buildings, which the chunks already draw as buildings).
 *   Name = its own name or the nearest named ferry_terminal point within 120 m. Kind 'bus' (한강버스 ...) or 'cruise' (others).
 *   Box = oriented bounding rectangle of the polygon (long axis), the runtime draws a pontoon 2.5 m wider around it.
 *   Shore = nearest land vertex (terrain cover != 3) to the box edge, with its ground height; the runtime draws a gangway to it.
 *   Pontoon size, gangway and boat shapes are estimates (generic Han River pontoon and catamaran), not surveyed per pier.
 * Route: the Hangang Bus piers in west to east order along the Han spine (han-river.json), boats run them back and forth.
 * Usage: node scripts/build-hangang-water.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const OUT = path.join(ROOT, 'public/data/hangang-water.json');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = man.origin;
const X = lon => (lon - O.lon) * O.kx, Z = lat => (O.lat - lat) * O.kz, r1 = v => Math.round(v * 10) / 10;
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/overture-ferry.json'), 'utf8'));
const han = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
const spine = han.spine.map(([la, lo, w]) => [X(lo), Z(la), w]);

// terrain cover / height lookup (10 m vertices)
const TC = new Map();
const tile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!TC.has(k)) { const f = path.join(ROOT, `public/chunks/height_${tx}_${tz}.bin`); TC.set(k, fs.existsSync(f) ? fs.readFileSync(f) : null); }
  return TC.get(k);
};
const vtx = (x, z) => {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), b = tile(tx, tz); if (!b) return null;
  const n = b.readUInt16LE(12), h = b.readUInt16LE(14), i = Math.round((x - tx * 1000) / 10) + h, j = Math.round((z - tz * 1000) / 10) + h, q = j * n + i;
  return [b.readInt16LE(16 + q * 2) / 10, b[16 + n * n * 2 + q]];
};
// spine parameter (metres along the spine) of a point
const spineS = (x, z) => {
  let best = [1e18, 0], acc = 0;
  for (let k = 0; k + 1 < spine.length; k++) {
    const [ax, az] = spine[k], [bx, bz] = spine[k + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best[0]) best = [d, acc + L * t]; acc += L;
  }
  return best[1];
};

const named = src.rows.filter(r => r.c === 'ferry_terminal' && r.n);
const piers = [];
for (const r of src.rows) {
  if (r.c !== 'ferry_terminal' || r.t !== 'Polygon' || r.p[0][0] < 126.80) continue;
  const P = r.p.slice(0, -1).map(([lo, la]) => [X(lo), Z(la)]);
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
  let name = r.n;
  if (!name) { let bd = 120; for (const q of named) { const d = Math.hypot(X(q.p[0][0]) - cx, Z(q.p[0][1]) - cz); if (d < bd) { bd = d; name = q.n; } } }
  // oriented box: try 90 angles, keep the smallest area
  let bb = null;
  for (let a = 0; a < 180; a += 2) {
    const ux = Math.cos(a * Math.PI / 180), uz = Math.sin(a * Math.PI / 180);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of P) { const u = (x - cx) * ux + (z - cz) * uz, v = -(x - cx) * uz + (z - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0); if (!bb || area < bb.area) bb = { area, ux, uz, u0, u1, v0, v1 };
  }
  if (bb.u1 - bb.u0 < bb.v1 - bb.v0) { const { ux, uz, u0, u1, v0, v1 } = bb; Object.assign(bb, { ux: -uz, uz: ux, u0: v0, u1: v1, v0: -u1, v1: -u0 }); }
  const mu = (bb.u0 + bb.u1) / 2, mv = (bb.v0 + bb.v1) / 2, bx = cx + bb.ux * mu - bb.uz * mv, bz = cz + bb.uz * mu + bb.ux * mv;
  // nearest land vertex within 200 m of the box centre
  let shore = null;
  for (let rr = 10; rr <= 200 && !shore; rr += 10) {
    let best = null;
    for (let x = Math.round(bx / 10) * 10 - rr; x <= bx + rr; x += 10) for (let z = Math.round(bz / 10) * 10 - rr; z <= bz + rr; z += 10) {
      const v = vtx(x, z); if (!v || v[1] === 3) continue;
      const d = Math.hypot(x - bx, z - bz); if (d <= rr && (!best || d < best[0])) best = [d, x, z, v[0]];
    }
    if (best) shore = best;
  }
  const over = vtx(bx, bz);
  piers.push({
    name: name || '선착장', kind: /한강버스/.test(name || '') ? 'bus' : 'cruise', id: r.id,
    c: [r1(bx), r1(bz)], u: [Math.round(bb.ux * 1e4) / 1e4, Math.round(bb.uz * 1e4) / 1e4], hl: r1((bb.u1 - bb.u0) / 2), hw: r1((bb.v1 - bb.v0) / 2),
    shore: shore ? [shore[1], shore[2], shore[3]] : null, water: over ? over[1] === 3 : false, s: Math.round(spineS(bx, bz)),
  });
}
piers.sort((a, b) => a.s - b.s);
const out = {
  source: src.source + '; pontoon, gangway and boat shapes are estimates',
  waterY: 3.55,
  piers,
  route: piers.filter(p => p.kind === 'bus').map(p => piers.indexOf(p)),
  spine: spine.map(([x, z, w]) => [r1(x), r1(z), Math.round(w)]),
};
const txt = JSON.stringify(out);
if (CHECK) { const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (old !== txt) { console.error('[hangang-water] --check: stale, run node scripts/build-hangang-water.mjs'); process.exit(1); } console.log('[hangang-water] --check: clean'); process.exit(0); }
fs.writeFileSync(OUT, txt);
for (const p of piers) console.log(p.name, p.kind, p.c, 'len', p.hl * 2, 'wid', p.hw * 2, 'shore', p.shore && Math.round(Math.hypot(p.shore[0] - p.c[0], p.shore[1] - p.c[1])), 'm', 'water', p.water, 's', p.s);
console.log(`[hangang-water] ${piers.length} piers, route ${out.route.length}, ${txt.length} B`);
