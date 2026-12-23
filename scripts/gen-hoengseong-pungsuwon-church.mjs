// Pungsuwon Catholic church, Hoengseong. Red and grey brick, buttressed nave under one gable, bell tower over the porch.
// Plan 11.7 x 29.75 m, roof 8.76 m and tower 21.78 m are published; the split of those lengths is estimated. Front +Z.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit, stairs } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1907, emissive: [0.62, 0.44, 0.22], rough: 0.9 });
const RED = ['#86503f', '#7c493b', '#8d5745', '#82503f', '#764638'], GREY = ['#77736c', '#6a6761', '#837f77', '#5f5c57'];
const STONE = '#a49c8e', ROOF = '#4b5257', GLASS = '#5d4e3a', DARK = '#1d1a18';
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f)), pick = a => lin(a[Math.floor(k.rng() * a.length)], 0.9 + k.rng() * 0.2);

// staggered brick field between two sloped edges, z = 0, outward +z
function bricks(f, xl0, xr0, y0, xl1, xr1, y1, pal = RED, { w = 0.62, h = 0.3, z = 0 } = {}) {
  const rows = Math.max(1, Math.round((y1 - y0) / h));
  for (let j = 0; j < rows; j++) {
    const a = j / rows, b = (j + 1) / rows, L = t => xl0 + (xl1 - xl0) * t, R = t => xr0 + (xr1 - xr0) * t, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b;
    const n = Math.max(1, Math.round((R(a) - L(a)) / w)), off = j % 2 && n > 1 ? 0.5 : 0, cuts = [0]; for (let i = 0; i < n; i++) { const c = (i + off) / n; if (c > 0) cuts.push(c); } cuts.push(1);
    for (let i = 0; i + 1 < cuts.length; i++) { const p = cuts[i], q = cuts[i + 1], X = (t, u) => L(t) + (R(t) - L(t)) * u; f.poly([[X(a, p), ya, z], [X(a, q), ya, z], [X(b, q), yb, z], [X(b, p), yb, z]], pick(pal)); }
  }
}
const arch = (r, n, point) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; if (!point) return [-r * Math.cos(t * Math.PI), r * Math.sin(t * Math.PI)]; const R = r * 1.5, m = R - r, top = Math.acos(m / R), s = t < 0.5 ? -1 : 1, a = top * (t < 0.5 ? t * 2 : 2 - t * 2); return [s * (R * Math.cos(a) - m), R * Math.sin(a)]; });
// wall field with arched openings: {c, r, sill, spring, point, lit, louvre, door}
function field(f, x0, x1, y0, y1, ops, pal = RED) {
  let x = x0; const RW = 0.24, D = 0.32;
  for (const o of ops) {
    const l = o.c - o.r - RW, e = o.c + o.r + RW, A = arch(o.r, 10, o.point), top = o.spring + Math.max(...A.map(p => p[1])) + RW;
    bricks(f, x, l, y0, x, l, y1, pal); if (o.sill > y0 + 0.05) bricks(f, l, e, y0, l, e, o.sill, pal); bricks(f, l, e, top, l, e, y1, pal); x = e;
    const out = A.map(([a, b]) => { const q = Math.hypot(a, b); return [a * (1 + RW / q), b * (1 + RW / q)]; }), S = pick(pal);
    for (let i = 0; i < 10; i++) {
      const [a, b] = A[i], [c, d] = A[i + 1], [p, q] = out[i], [r, s] = out[i + 1], g = pick(GREY), Y = o.spring, X = o.c;
      f.poly([[X + a, Y + b, 0.07], [X + p, Y + q, 0.07], [X + r, Y + s, 0.07], [X + c, Y + d, 0.07]].reverse(), g);
      f.poly([[X + p, Y + q, 0], [X + r, Y + s, 0], [X + r, Y + s, 0.07], [X + p, Y + q, 0.07]], g);
      f.poly([[X + a, Y + b, 0.07], [X + c, Y + d, 0.07], [X + c, Y + d, -D], [X + a, Y + b, -D]], lin(GREY[1], 0.55));
      const sx = i < 5 ? -1 : 1; f.poly(sx < 0 ? [[l, Y + q, 0], [X + p, Y + q, 0], [X + r, Y + s, 0], [l, Y + s, 0]] : [[X + p, Y + q, 0], [e, Y + q, 0], [e, Y + s, 0], [X + r, Y + s, 0]], S);
    }
    const s0 = o.sill;
    for (const s of [-1, 1]) { const j = o.c + s * o.r, n = Math.max(2, Math.round((o.spring - s0) / 0.34)); for (let i = 0; i < n; i++) { const a = s0 + (o.spring - s0) * i / n, b = s0 + (o.spring - s0) * (i + 1) / n; f.poly([[Math.min(j, j + s * RW), a, 0.07], [Math.max(j, j + s * RW), a, 0.07], [Math.max(j, j + s * RW), b, 0.07], [Math.min(j, j + s * RW), b, 0.07]], pick(GREY)); }
      f.poly([[j, s0, s > 0 ? 0.07 : -D], [j, s0, s > 0 ? -D : 0.07], [j, o.spring, s > 0 ? -D : 0.07], [j, o.spring, s > 0 ? 0.07 : -D]], lin(GREY[1], 0.5)); }
    if (!o.door) f.box(l - 0.05, e + 0.05, s0 - 0.14, s0, -D, 0.16, STONE);
    const pane = [[-o.r, s0 - o.spring], [o.r, s0 - o.spring], ...A.slice(1, -1).reverse().map(p => p), ].map(([a, b]) => [o.c + a, o.spring + b, -D + 0.02]);
    pane.splice(2, 0, [o.c + o.r, o.spring, -D + 0.02]); pane.push([o.c - o.r, o.spring, -D + 0.02]);
    if (o.louvre) { f.poly(pane, lin(DARK)); const H = o.spring + o.r * 0.7 - s0, n = Math.round(H / 0.24); for (let i = 0; i < n; i++) { const y = s0 + H * (i + 0.2) / n, w = y > o.spring ? Math.sqrt(Math.max(0.04, o.r ** 2 - (y - o.spring) ** 2)) : o.r; f.poly([[o.c - w, y, -0.06], [o.c + w, y, -0.06], [o.c + w, y + 0.2, -0.26], [o.c - w, y + 0.2, -0.26]], lin('#8a8478', 0.85 + 0.3 * k.rng())); } }
    else if (o.door) {
      f.poly(pane, lin('#4a3122')); for (const s of [-1, 1]) for (const [a, b] of [[0.12, 0.44], [0.5, 0.86]]) f.box(o.c + (s < 0 ? -o.r + 0.12 : 0.08), o.c + (s < 0 ? -0.08 : o.r - 0.12), s0 + (o.spring - s0) * a, s0 + (o.spring - s0) * b, -D, -D + 0.08, '#5f4030', { skip: 'nb' });
      f.box(o.c - o.r, o.c + o.r, o.spring - 0.05, o.spring + 0.08, -D, -D + 0.12, '#3a261b', { skip: 'n' }); f.box(o.c - 0.03, o.c + 0.03, s0, o.spring, -D, -D + 0.1, '#3a261b', { skip: 'nb' });
    } else {
      f.poly(pane, lin(['#6f5a34', '#59603f', '#5a4540'][Math.floor(k.rng() * 3)]), o.lit === false ? 0 : 2);
      const H = o.spring - s0; f.box(o.c - 0.03, o.c + 0.03, s0, o.spring + o.r * 0.95, -D + 0.02, -D + 0.08, '#dcd6c8', { skip: 'nbt' });
      for (const t of [0.34, 0.68, 1]) f.box(o.c - o.r, o.c + o.r, s0 + H * t - 0.025, s0 + H * t + 0.025, -D + 0.02, -D + 0.075, '#dcd6c8', { skip: 'nbtew' });
    }
  }
  bricks(f, x, x1, y0, x, x1, y1, pal);
}
// stepped grey buttress on the wall plane, sloping weathering
function buttress(f, x, w, steps) {
  f.box(x - w / 2, x + w / 2, -3.6, -0.2, -0.05, steps[0][1], '#7f796d', { skip: 'nbt' }); let y = -0.2; for (const [top, d] of steps) { const n = Math.max(1, Math.round((top - y) / 0.42)); for (let i = 0; i < n; i++) f.box(x - w / 2, x + w / 2, y + (top - y) * i / n, y + (top - y) * (i + 1) / n, -0.05, d, pick(GREY), { skip: 'nbt' });
    f.poly([[x - w / 2 - 0.05, top, d + 0.05], [x + w / 2 + 0.05, top, d + 0.05], [x + w / 2 + 0.05, top + d * 0.75, -0.02], [x - w / 2 - 0.05, top + d * 0.75, -0.02]], STONE);
    for (const s of [-1, 1]) { const q = [[x + s * (w / 2 + 0.05), top, d + 0.05], [x + s * (w / 2 + 0.05), top, -0.02], [x + s * (w / 2 + 0.05), top + d * 0.75, -0.02]]; f.poly(s > 0 ? q : q.reverse(), STONE); } y = top; }
}
const plinth = (f, x0, x1, y) => { const n = Math.max(2, Math.round((x1 - x0) / 1)); for (let i = 0; i < n; i++) f.box(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n - 0.01, 0, y, -0.05, 0.14, STONE, { skip: 'nb', amt: 0.14 }); f.poly([[x0, -4, 0.1], [x1, -4, 0.1], [x1, 0, 0.1], [x0, 0, 0.1]], lin(STONE, 0.6)); };

const HW = 5.45, Z1 = 9.4, Z0 = -11, B = 0.6, EAVE = 5.35, RIDGE = 8.76, TW = 2.3, TZ = 12.9;
// nave sides: seven bays
for (const s of [1, -1]) {
  const f = k.at(s * HW, (Z0 + Z1) / 2, s * Math.PI / 2), L = (Z1 - Z0) / 2, n = 7, bw = 2 * L / n;
  plinth(f, -L, L, B); field(f, -L, L, B, EAVE, Array.from({ length: n }, (_, i) => ({ c: -L + bw * (i + 0.5), r: 0.52, sill: 1.85, spring: 3.75, point: true })));
  for (let i = 0; i <= n; i++) buttress(f, -L + bw * i, 0.5, [[2.3, 0.62], [4.3, 0.38]]);
  for (let i = 0; i < 40; i++) { const x = -L + 2 * L * (i + 0.5) / 40; f.box(x - 0.12, x + 0.12, EAVE - 0.3, EAVE - 0.06, 0, 0.13, GREY[0], { skip: 'nt' }); }
  f.box(-L - 0.1, L + 0.1, EAVE - 0.06, EAVE + 0.1, -0.1, 0.24, STONE, { skip: 'n' });
}
// roof with standing seams, tower side open
{
  const ov = 0.42, e = HW + ov, ye = EAVE + 0.1, za = Z0 - 0.25, zb = Z1 + 0.25, n = 26, sl = (RIDGE - ye) / e;
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) { const a = za + (zb - za) * i / n, c = za + (zb - za) * (i + 1) / n, q = [[s * e, ye, a], [s * e, ye, c], [0, RIDGE, c], [0, RIDGE, a]], v = lin(ROOF, 0.86 + 0.24 * k.rng()); k.poly(s > 0 ? q.reverse() : q, [v, v, v.map(t => t * 1.15), v.map(t => t * 1.15)]); k.beam([s * e, ye + 0.04, a], [0, RIDGE + 0.04, a], 0.05, 0.08, '#5b6368', { ends: '', under: false }); }
    k.box(s > 0 ? e - 0.05 : -e, s > 0 ? e : -e + 0.05, ye - 0.16, ye + 0.02, za, zb, '#6a675f', { skip: '' });
    const u = [[s * (HW + 0.2), ye - 0.1, za], [s * (HW + 0.2), ye - 0.1, zb], [s * e, ye - 0.1, zb], [s * e, ye - 0.1, za]]; k.poly(s > 0 ? u : u.reverse(), lin('#5a554c', 0.6));
    k.beam([s * e, ye - 0.1, zb], [0, RIDGE - 0.1, zb], 0.1, 0.24, STONE, { ends: 'both' }); k.beam([s * e, ye - 0.1, za], [0, RIDGE - 0.1, za], 0.1, 0.24, STONE, { ends: 'both' });
  }
  k.beam([0, RIDGE + 0.05, za], [0, RIDGE + 0.05, zb], 0.22, 0.14, '#5b6368', { ends: 'both' });
  // east end: pinnacles at the shoulders
  for (const s of [1, -1]) { k.box(s * HW - 0.3, s * HW + 0.3, EAVE, EAVE + 1.3, Z0 - 0.3, Z0 + 0.3, GREY[0]); spike(k, s * HW, Z0, EAVE + 1.3, 0.38, 1.3); }
}
function spike(f, x, z, y, r, h, n = 4) { const o = n === 4 ? Math.PI / 4 : Math.PI / n, R = n === 4 ? r * 1.35 : r; for (let i = 0; i < n; i++) { const a = o + i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, v = lin(ROOF, 0.85 + 0.3 * k.rng()); f.poly([[x + R * Math.sin(a), y, z + R * Math.cos(a)], [x + R * Math.sin(b), y, z + R * Math.cos(b)], [x, y + h, z]], v); } }
function cross(f, x, y, z, s) { f.box(x - 0.045 * s, x + 0.045 * s, y, y + 1.1 * s, z - 0.045 * s, z + 0.045 * s, '#d8d5cc'); f.box(x - 0.34 * s, x + 0.34 * s, y + 0.62 * s, y + 0.72 * s, z - 0.045 * s, z + 0.045 * s, '#d8d5cc', { skip: '' }); }

// west front shoulders beside the tower, gabled
{
  const f = k.at(0, Z1), g = (EAVE - B), slope = x => EAVE + 0.1 + (RIDGE - EAVE - 0.1) * (1 - x / (HW + 0.42)) - 0.12;
  for (const s of [1, -1]) {
    const a = s > 0 ? TW : -HW, c = s > 0 ? HW : -TW; plinth(f, a, c, B);
    field(f, a, c, B, EAVE - 0.2, [{ c: (a + c) / 2, r: 0.48, sill: 1.9, spring: 3.6, point: true }]);
    const yo = slope(HW), yi = slope(TW); bricks(f, a, c, EAVE - 0.2, a, c, yo - 0.02); s > 0 ? bricks(f, TW, HW, yo - 0.02, TW, TW + 0.02, yi) : bricks(f, -HW, -TW, yo - 0.02, -TW - 0.02, -TW, yi);
    f.box(a, c, EAVE - 0.24, EAVE - 0.1, 0, 0.12, STONE, { skip: 'nb' }); buttress(f, s * (HW - 0.25), 0.55, [[2.3, 0.6], [4.4, 0.36]]);
  }
}
// tower
const P = TW, stage = [B, 6.3, 10.1, 14.4], cz = TZ - P;
for (const [ry, side] of [[0, 'f'], [Math.PI / 2, 's'], [-Math.PI / 2, 's'], [Math.PI, 'b']]) {
  const f = k.at(0, cz, ry).at(0, P), low = side === 'b' ? 8.2 : 0;
  if (side !== 'b') {
    plinth(f, -P, P, side === 'f' ? 0.02 : B);
    if (side === 'f') field(f, -P, P, 0, stage[1], [{ c: 0, r: 1.05, sill: B, spring: 3.1, door: true }]); else bricks(f, -P, P, B, -P, P, stage[1]);
    // hood gable over the door
    if (side === 'f') for (const s of [1, -1]) f.beam([s * 1.75, 4.15, 0.1], [0, 5.35, 0.1], 0.22, 0.2, STONE, { ends: 'both' });
  }
  // middle stage with the round window
  if (side !== 'f') bricks(f, -P, P, Math.max(low, stage[1]), -P, P, stage[2]);
  else {
    const y = 8.15, r = 0.8, R = 1.12, N = 16; bricks(f, -P, P, stage[1], -P, P, y - R); bricks(f, -P, P, y + R, -P, P, stage[2]); bricks(f, -P, -R, y - R, -P, -R, y + R); bricks(f, R, P, y - R, R, P, y + R);
    const G = [];
    for (let i = 0; i < N; i++) {
      const a = i * 2 * Math.PI / N, b = (i + 1) * 2 * Math.PI / N, p = (q, t, z) => [q * Math.cos(t), y + q * Math.sin(t), z], g = pick(GREY), sq = t => { const c = Math.cos(t), s = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(s)); return [R * c / m, y + R * s / m, 0]; };
      f.poly([p(r, a, 0.08), p(R, a, 0.08), p(R, b, 0.08), p(r, b, 0.08)], g); f.poly([p(R, a, 0), p(R, b, 0), p(R, b, 0.08), p(R, a, 0.08)], g); f.poly([p(R, a, 0), sq(a), sq(b), p(R, b, 0)], pick(RED));
      f.poly([p(r, a, 0.08), p(r, b, 0.08), p(r, b, -0.25), p(r, a, -0.25)], lin(GREY[1], 0.5)); G.push(p(r, a, -0.24));
      if (i % 2 === 0) { const c = Math.cos(a), s = Math.sin(a), w = 0.025; f.poly([[-s * w, y + c * w, -0.2], [s * w, y - c * w, -0.2], [c * r + s * w, y + s * r - c * w, -0.2], [c * r - s * w, y + s * r + c * w, -0.2]], '#dcd6c8'); }
    }
    f.poly(G, lin('#6f5a34'), 2);
  }
  field(f, -P, P, stage[2], stage[3], [{ c: -0.85, r: 0.52, sill: 11, spring: 12.8, louvre: true }, { c: 0.85, r: 0.52, sill: 11, spring: 12.8, louvre: true }]);
  for (const y of [stage[1], stage[2], stage[3]]) if (y > low) f.box(-P - 0.12, P + 0.12, y - 0.1, y + 0.1, -0.1, 0.14, STONE, { skip: 'n' });
  for (let i = 0; i < 9; i++) { const x = -P + 2 * P * (i + 0.5) / 9; f.box(x - 0.14, x + 0.14, stage[3] - 0.42, stage[3] - 0.1, 0, 0.13, GREY[0], { skip: 'nt' }); }
  if (side !== 'b') for (const s of [1, -1]) { buttress(f, s * (P - 0.24), 0.48, [[3, 0.55], [6, 0.38], [9.6, 0.24]]); }
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) f.box(s * (P - 0.18) - 0.18, s * (P - 0.18) + 0.18, stage[2] + 0.12 + i * 0.43, stage[2] + 0.55 + i * 0.43, 0, 0.08, pick(GREY), { skip: 'nbt' });
  // small gable at the foot of the spire
  f.poly([[-1.1, stage[3] + 0.1, 0.02], [1.1, stage[3] + 0.1, 0.02], [0, stage[3] + 1.35, 0.02]], pick(RED)); for (const s of [1, -1]) f.beam([s * 1.2, stage[3] + 0.12, 0.02], [0, stage[3] + 1.45, 0.02], 0.2, 0.16, STONE, { ends: '' });
  f.poly([[-1.1, stage[3] + 0.1, 0], [0, stage[3] + 1.35, 0], [0, stage[3] + 1.35, -1.4]], lin(ROOF)); f.poly([[1.1, stage[3] + 0.1, 0], [0, stage[3] + 1.35, -1.4], [0, stage[3] + 1.35, 0]], lin(ROOF));
}
k.box(-P, P, stage[3], stage[3] + 0.12, cz - P, cz + P, STONE);
for (const x of [-P + 0.3, P - 0.3]) for (const z of [cz - P + 0.3, cz + P - 0.3]) { for (let i = 0; i < 4; i++) k.box(x - 0.32, x + 0.32, stage[3] + 0.1 + i * 0.36, stage[3] + 0.46 + i * 0.36, z - 0.32, z + 0.32, pick(GREY), { skip: 'bt' }); k.box(x - 0.4, x + 0.4, stage[3] + 1.54, stage[3] + 1.66, z - 0.4, z + 0.4, STONE, { skip: '' }); spike(k, x, z, stage[3] + 1.66, 0.36, 1.25); }
{ // octagonal spire in slate courses
  const y0 = stage[3] + 0.15, y1 = 20.65, R = 1.95, n = 8, rows = 7;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = Math.PI / 8 + i * Math.PI / 4, b = a + Math.PI / 4, t0 = j / rows, t1 = (j + 1) / rows, r0 = R * (1 - t0) + 0.05, r1 = R * (1 - t1) + 0.02, Y = t => y0 + (y1 - y0) * t, v = lin(ROOF, 0.82 + 0.34 * k.rng()); k.poly([[r0 * Math.sin(a), Y(t0), cz + r0 * Math.cos(a)], [r0 * Math.sin(b), Y(t0), cz + r0 * Math.cos(b)], [r1 * Math.sin(b), Y(t1), cz + r1 * Math.cos(b)], [r1 * Math.sin(a), Y(t1), cz + r1 * Math.cos(a)]], v); }
  for (let i = 0; i < n; i++) { const a = Math.PI / 8 + i * Math.PI / 4; k.beam([R * Math.sin(a), y0 + 0.03, cz + R * Math.cos(a)], [0, y1, cz], 0.08, 0.08, '#666e73', { ends: '', under: false }); }
  cross(k, 0, 20.62, cz, 1.0545);
}
// polygonal apse, lower roof
{
  const w = 3.0, pts = [[-HW, Z0], [-w, Z0], [-1.65, Z0 - 2.9], [1.65, Z0 - 2.9], [w, Z0], [HW, Z0]].reverse(), top = 5;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, c] = [pts[i], pts[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), f = k.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0])); plinth(f, -L / 2, L / 2, B);
    if (i === 0 || i === 4) { bricks(f, -L / 2, L / 2, B, -L / 2, L / 2, EAVE); continue; }
    field(f, -L / 2, L / 2, B, top, L > 3 ? [-1, 0, 1].map(j => ({ c: j * 0.98, r: 0.3, sill: 2, spring: 3.7, point: true })) : [{ c: 0, r: 0.45, sill: 2, spring: 3.6, point: true }]);
    f.box(-L / 2 - 0.1, L / 2 + 0.1, top - 0.1, top + 0.12, -0.1, 0.22, STONE, { skip: 'n' }); buttress(f, -L / 2 + 0.05, 0.42, [[2.2, 0.5], [4, 0.3]]); buttress(f, L / 2 - 0.05, 0.42, [[2.2, 0.5], [4, 0.3]]);
    const E = 1.07, q = p => [p[0] * E, top + 0.12, Z0 + (p[1] - Z0) * 1.09]; for (let j = 0; j < 3; j++) { const m = t => { const A = q(a), D = q(c); return [A[0] + (D[0] - A[0]) * t, A[1], A[2] + (D[2] - A[2]) * t]; }; k.poly([m(j / 3), m((j + 1) / 3), [0, 7.5, Z0]], lin(ROOF, 0.85 + 0.25 * k.rng())); }
  }
  const f = k.at(0, Z0, Math.PI), y = EAVE; bricks(f, -HW, HW, y, -0.05, 0.05, RIDGE - 0.1); f.box(-w, w, 4.9, EAVE, -0.1, 0, RED[1]);
}
// porch steps and paving
stairs(k.at(0, TZ + 0.75), 3.4, B - 0.02, { y0: -0.9, rise: 0.16, tread: 0.34 }); k.box(-1.6, 1.6, -3, B - 0.02, TZ - 0.3, TZ + 0.75, STONE, { skip: 'nb' });
await k.save('hoengseong-pungsuwon-church');
