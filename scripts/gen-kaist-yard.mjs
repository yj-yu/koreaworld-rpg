#!/usr/bin/env node
// Sports courts and bicycle stands of the KAIST campus from the OpenStreetMap outlines in yj-yu/kaist-rpg (ODbL).
//
//   node scripts/gen-kaist-yard.mjs ../kaist-rpg
//
// Writes public/campus/yard.json: where each thing stands, in metres from the campus landmark. public/campus/yard.js builds it.
// Position, direction and size are the mapped ones. Heights, fence spacing, gates, the number of stands and which of them hold a
// bicycle are estimates (est). Baseball and nameless pitches are left out: the map does not say which way they face. The stand beside the track is left out too, a building of the game stands there.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || '../kaist-rpg');
const data = JSON.parse(fs.readFileSync(path.join(SRC, 'campus.json'), 'utf8'));
const { hero } = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/regional-landmarks/reusable/kaist-campus.json'), 'utf8')).landmarks[0];
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const win = { console }; win.window = win.globalThis = win; vm.createContext(win);
vm.runInContext(fs.readFileSync(path.join(SRC, 'campus-road-data.js'), 'utf8'), win);

const KX = 111320 * Math.cos(data.origin[1] * Math.PI / 180), KZ = 110574;
const local = ([x, z]) => [(data.origin[0] + x / KX - hero.lon) * O.kx, (hero.lat - data.origin[1] + z / KZ) * O.kz];
const round = v => Math.round(v * 100) / 100, pt = p => p.map(round);
const inside = ([x, z], R) => { let hit = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[j], b = R[i]; if (a[1] > z !== b[1] > z && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) hit = !hit; } return hit; };
const middle = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
const campus = p => data.campus.some(r => inside(p, r));
const toSeg = ([x, z], [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };

// Smallest rectangle around points: middle, direction of the long side, length, width. With `along` the direction is given.
function rect(P, along) {
  let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!along && L < .5) continue;
    const [c, s] = along || [(b[0] - a[0]) / L, (b[1] - a[1]) / L], U = P.map(p => p[0] * c + p[1] * s), V = P.map(p => p[1] * c - p[0] * s);
    const u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), l = u1 - u0, w = v1 - v0;
    if (best && l * w >= best.l * best.w) continue;
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, at = [u * c - v * s, u * s + v * c];
    best = along || l >= w ? { at, dir: [c, s], l, w } : { at, dir: [-s, c], l: w, w: l };
  }
  return best;
}
const corners = ({ at: [x, z], dir: [c, s], l, w }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * l / 2 * c - j * w / 2 * s, z + i * l / 2 * s + j * w / 2 * c]);

const buildings = data.b.map(b => b.p.map(local)), WIDE = { primary: 12, secondary: 10, tertiary: 8, residential: 6, unclassified: 6, service: 4.5 };
const roads = data.r.filter(r => !r.tu).map(r => ({ half: (WIDE[r.t] || 2) / 2, p: r.p.map(local) }));
const blocked = q => buildings.some(b => inside(q, b)) || roads.some(r => r.p.some((p, i) => i && toSeg(q, r.p[i - 1], p) < r.half + .3));
const walk = (P, step = 1) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });

const things = [], put = (kind, r, more = {}) => things.push({ kind, at: pt(r.at), dir: r.dir.map(v => Math.round(v * 1e5) / 1e5), l: round(r.l), w: round(r.w), ...more });
const open = [];
for (const a of data.a) {
  if (!['pitch', 'track', 'bicycle_parking'].includes(a.t) || !campus(middle(a.p))) continue;
  const info = win.KaistRoadData.forArea(a) || {}, sport = info.sport, P = a.p.map(local), r = rect(P);
  if (a.t === 'bicycle_parking') { // in pieces of at most 12 m and rows 4.5 m apart, so that only near ones have to be drawn
    if (r.l < 1.5) continue;
    const n = Math.ceil(r.l / 12), rows = Math.max(1, Math.round(r.w / 4.5));
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
      const u = (i + .5 - n / 2) * r.l / n, v = (j + .5 - rows / 2) * r.w / rows, at = [r.at[0] + u * r.dir[0] - v * r.dir[1], r.at[1] + u * r.dir[1] + v * r.dir[0]];
      if (inside(at, P) && !buildings.some(b => inside(at, b))) put('bikes', { at, dir: r.dir, l: r.l / n, w: r.w / rows });
    }
    continue;
  }
  if (a.t === 'track') {
    // Lanes of 1.22 m from the outer edge inwards, as many as fit before the infield.
    const hole = info.holes[0].map(local), wide = Math.min(...P.map(p => Math.min(...hole.map((q, i) => toSeg(p, q, hole[(i + 1) % hole.length]))))), m = middle(P), lines = [];
    const inset = d => P.map((p, i) => {
      const b = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = ([x0, z0], [x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0), q = [(z1 - z0) / L, (x0 - x1) / L]; return q[0] * (m[0] - x0) + q[1] * (m[1] - z0) > 0 ? q : q.map(v => -v); };
      const e = n(b, p), f = n(p, c), k = 1 + e[0] * f[0] + e[1] * f[1]; return [p[0] + (e[0] + f[0]) / k * d, p[1] + (e[1] + f[1]) / k * d];
    });
    for (let d = .15; d < wide - .1; d += 1.22) lines.push(inset(d).map(pt));
    things.push({ kind: 'lanes', at: pt(r.at), lines });
    continue;
  }
  if (sport === 'soccer' || sport === 'futsal' || sport === 'tennis') { put(sport, r); if (sport !== 'soccer') open.push({ sport, r }); }
  if (sport === 'badminton') { // several courts beside each other in one outline
    const n = Math.floor(r.l / 8), side = [-r.dir[1], r.dir[0]];
    for (let i = 0; i < n; i++) { const o = (i + .5 - n / 2) * r.l / n; put('badminton', { at: [r.at[0] + r.dir[0] * o, r.at[1] + r.dir[1] * o], dir: side, l: 13.4, w: 6.1 }); }
  }
}
for (const p of data.poi) if (p.t === 'bicycle_parking' && campus(p.c)) {
  const q = local(p.c); let best = Infinity, dir = [1, 0];
  for (const r of roads) r.p.forEach((b, i) => { const a = r.p[i - 1]; if (!i || Math.hypot(b[0] - a[0], b[1] - a[1]) < .5) return; const d = toSeg(q, a, b); if (d < best) { best = d; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; } });
  if (!blocked(q)) put('bikes', { at: q, dir, l: 3.8, w: 1.8 });
}

// One fence around courts that lie side by side. Its margin shrinks until it stands clear of buildings and roads.
while (open.length) {
  const group = [open.pop()];
  for (let i = 0; i < group.length; i++) for (let k = open.length; k--;) if (open[k].sport === group[i].sport && Math.hypot(open[k].r.at[0] - group[i].r.at[0], open[k].r.at[1] - group[i].r.at[1]) < (open[k].r.w + group[i].r.w) / 2 + 9) group.push(...open.splice(k, 1));
  const { sport } = group[0], all = rect(group.flatMap(g => corners(g.r)), group[0].r.dir);
  for (let m = sport === 'tennis' ? [5.5, 3.2] : [1.2, 1.2]; m[0] > .4; m = m.map(v => v * .85)) {
    const ring = corners({ ...all, l: all.l + 2 * m[0], w: all.w + 2 * m[1] });
    if (walk(ring).some(blocked)) continue;
    things.push({ kind: 'fence', at: pt(all.at), high: sport === 'tennis' ? 3.6 : 3, ring: ring.map(pt) });
    break;
  }
}
fs.writeFileSync(path.join(ROOT, 'public/campus/yard.json'), '{"source":"OpenStreetMap contributors, ODbL, via yj-yu/kaist-rpg","est":1,"things":[\n' + things.map(t => JSON.stringify(t)).join(',\n') + '\n]}\n');
console.log(things.reduce((n, t) => ({ ...n, [t.kind]: (n[t.kind] || 0) + 1 }), {}));
