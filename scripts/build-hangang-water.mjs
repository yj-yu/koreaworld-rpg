#!/usr/bin/env node
/**
 * build-hangang-water.mjs, Han River ferry piers and boat routes for public/hanriver/han-water.js -> public/data/hangang-water.json.
 * Source: data/hangang/overture-ferry.json (scripts/fetch-hangang-ferry.py, Overture base/infrastructure, OpenStreetMap contributors, ODbL).
 * Piers: every ferry_terminal polygon east of lon 126.80 (the floating terminal buildings, which the chunks already draw as buildings).
 *   Name = its own name or the nearest named ferry_terminal point within 120 m. Kind 'bus' (한강버스 ...) or 'cruise' (others).
 *   Box = oriented bounding rectangle of the polygon (long axis), the runtime draws a pontoon 2.5 m wider around it.
 *   Ways = the link bridges of the map (data/hangang/pier-bridges.json), each { b: end on land, q: [[metres, height], ...] } from the edge
 *   of the pontoon. Where the bank is high the bridge is a gentle ramp and a stair; heights, stairs and width are estimates from the terrain.
 *   Shore = the end of the first of them (without one: the nearest land vertex, terrain cover != 3, with its ground height).
 *   Pontoon size, gangway and boat shapes are estimates (generic Han River pontoon and catamaran), not surveyed per pier.
 * Lines: the published timetable (data/hangang/bus-timetable.json) as [pier, arrival, departure] of the first run each way, minutes of the day.
 * Usage: node scripts/build-hangang-water.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { hanGround } from './lib/han-ground.mjs';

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

// Link bridges. Height along one, from the deck (y0) to the ground at its end: straight where that is gentle, else a stair between two
// gentle ramps, put where it clears the bank; where nothing clears it the bridge runs over the bank like a taut line.
const { ground } = hanGround(ROOT), LINKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/pier-bridges.json'), 'utf8')).rows, TOP = 3.55 + 0.8, RAMP = 1 / 12, STAIR = 0.55, r2 = v => Math.round(v * 100) / 100;
const profile = (G, L) => {
  const y1 = Math.max(G(L) + 0.05, 3.55 + 0.3), R = y1 - TOP, clear = q => { let w = 1e9, k = 1; for (let d = 0.5; d < L; d += 0.5) { while (k + 1 < q.length && q[k][0] < d) k++; const [a, b] = q[k - 1], [c, e] = q[k]; w = Math.min(w, b + (e - b) * (d - a) / (c - a) - G(d)); } return w; };
  const flat = [[0, TOP], [L, y1]]; if (Math.abs(R) / L <= 0.125 && clear(flat) > 0) return flat;
  const w = (R - RAMP * L) / (STAIR - RAMP); let best = null;
  if (w > 0 && w <= L) for (let a = L - w; a >= 0; a -= 0.5) { const q = [[0, TOP], [a, TOP + RAMP * a], [a + w, TOP + RAMP * a + STAIR * w], [L, y1]].filter((p, i, A) => !i || p[0] - A[i - 1][0] > 0.05), c = clear(q); if (c > 0.03) { best = q; break; } }
  if (best) return best;
  const P = [[0, TOP]]; for (let d = 1; d < L; d++) P.push([d, G(d) + 0.2]); P.push([L, y1]);
  const H = []; for (const p of P) { while (H.length > 1 && (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= (p[1] - H.at(-2)[1]) * (H.at(-1)[0] - H.at(-2)[0])) H.pop(); H.push(p); }
  for (let k = 1; k + 1 < H.length;) { const [a, b] = H[k - 1], [c, e] = H[k + 1]; if (H[k][1] - b - (e - b) * (H[k][0] - a) / (c - a) < 0.08 && clear(H.filter((p, i) => i !== k)) > 0.05) H.splice(k, 1); else k++; } return H;
};
const ways = (id, bx, bz, ux, uz, a, b) => LINKS.filter(l => l.pier === id).map(l => {
  const at = ([lo, la]) => { const x = X(lo) - bx, z = Z(la) - bz; return [x * ux + z * uz, -x * uz + z * ux]; }, e = at(l.to), s = Math.max(-a, Math.min(a, e[0])), t = Math.max(-b, Math.min(b, e[1])), W = (p, q) => [bx + ux * p - uz * q, bz + uz * p + ux * q];
  const [x0, z0] = W(s, t); let [x1, z1] = W(...e), L = Math.hypot(x1 - x0, z1 - z0); const f = Math.min(1, (l.bank || L) / L); x1 = r1(x0 + (x1 - x0) * f); z1 = r1(z0 + (z1 - z0) * f); L = Math.hypot(x1 - x0, z1 - z0);
  return { b: [x1, z1], q: profile(d => ground(x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L), L).map(p => p.map(r2)) };
});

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
  const over = vtx(bx, bz), R4 = v => Math.round(v * 1e4) / 1e4, W = ways(r.id, r1(bx), r1(bz), R4(bb.ux), R4(bb.uz), r1((bb.u1 - bb.u0) / 2) + 2.5, r1((bb.v1 - bb.v0) / 2) + 2.5);
  piers.push({
    name: name || '선착장', kind: /한강버스/.test(name || '') ? 'bus' : 'cruise', id: r.id,
    c: [r1(bx), r1(bz)], u: [Math.round(bb.ux * 1e4) / 1e4, Math.round(bb.uz * 1e4) / 1e4], hl: r1((bb.u1 - bb.u0) / 2), hw: r1((bb.v1 - bb.v0) / 2),
    shore: W.length ? [...W[0].b, r1(W[0].q.at(-1)[1])] : shore ? [shore[1], shore[2], shore[3]] : null, ...(W.length ? { ways: W } : {}), water: over ? over[1] === 3 : false, s: Math.round(spineS(bx, bz)),
  });
}
piers.sort((a, b) => a.s - b.s);
function lines(piers) {
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, no = n => { const i = piers.findIndex(p => p.name === `한강버스 ${n}선착장`); if (i < 0) throw new Error('no pier ' + n); return i; };
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/bus-timetable.json'), 'utf8')).lines.map(l => {
    const way = (S, M) => S.map(([n, t], i) => { const go = min(t), last = i === S.length - 1, at = i ? min(S[i - 1][1]) + M[i - 1] : go; if (at > go || last && at !== go) throw new Error(`${l.name} ${n}: arrives ${at}, leaves ${go}`); return [no(n), at, go]; });
    return { name: l.name, runs: l.runs, every: l.every, in: way(l.in, l.minutes), out: way(l.out, [...l.minutes].reverse()) };
  });
}
const out = {
  source: src.source + ', transportation/segment for the link bridges; pontoon, gangway and boat shapes are estimates',
  waterY: 3.55,
  piers,
  lines: lines(piers),
  spine: spine.map(([x, z, w]) => [r1(x), r1(z), Math.round(w)]),
};
const txt = JSON.stringify(out);
if (CHECK) { const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (old !== txt) { console.error('[hangang-water] --check: stale, run node scripts/build-hangang-water.mjs'); process.exit(1); } console.log('[hangang-water] --check: clean'); process.exit(0); }
fs.writeFileSync(OUT, txt);
for (const p of piers) console.log(p.name, p.kind, p.c, 'len', p.hl * 2, 'wid', p.hw * 2, 'shore', p.shore && Math.round(Math.hypot(p.shore[0] - p.c[0], p.shore[1] - p.c[1])), 'm', 'water', p.water, 's', p.s);
console.log(`[hangang-water] ${piers.length} piers, lines ${out.lines.map(l => l.name).join(', ')}, ${txt.length} B`);
