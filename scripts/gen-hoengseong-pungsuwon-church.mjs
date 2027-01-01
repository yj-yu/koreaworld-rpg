// Pungsuwon Catholic church, Hoengseong. Red and grey brick, buttressed nave under one gable, bell tower over the porch.
// Plan 11.7 x 29.75 m, roof 8.76 m and tower 21.78 m are published; the split of those lengths is estimated. Front +Z.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit, stairs } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1907, emissive: [0.62, 0.44, 0.22], rough: 0.9 });
const RED = ['#a04b34', '#95432f', '#a85339', '#9a4833', '#8c402d'], GREY = ['#857c6d', '#7e7667', '#8c8373', '#787062'];
const STONE = '#a49c8e', ROOF = '#66736f', GLASS = '#5d4e3a', DARK = '#1d1a18';
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f)), pick = a => lin(a[Math.floor(k.rng() * a.length)], 0.9 + k.rng() * 0.2);

// staggered brick field between two sloped edges, z = 0, outward +z
function bricks(f, xl0, xr0, y0, xl1, xr1, y1, pal = RED, { w = 1.35, h = 0.5, z = 0 } = {}) {
  const rows = Math.max(1, Math.round((y1 - y0) / h));
  for (let j = 0; j < rows; j++) {
    const a = j / rows, b = (j + 1) / rows, L = t => xl0 + (xl1 - xl0) * t, R = t => xr0 + (xr1 - xr0) * t, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b;
    const n = Math.max(1, Math.round((R(a) - L(a)) / w)), off = j % 2 && n > 1 ? 0.5 : 0, cuts = [0]; for (let i = 0; i < n; i++) { const c = (i + off) / n; if (c > 0) cuts.push(c); } cuts.push(1);
    for (let i = 0; i + 1 < cuts.length; i++) { const p = cuts[i], q = cuts[i + 1], X = (t, u) => L(t) + (R(t) - L(t)) * u; f.poly([[X(a, p), ya, z], [X(a, q), ya, z], [X(b, q), yb, z], [X(b, p), yb, z]], pick(pal)); }
  }
}
const N = 6, arch = (r, n, point) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; if (point === 'flat') return [r * (2 * t - 1), r * 0.36 * (1 - (2 * t - 1) ** 2)]; if (!point) return [-r * Math.cos(t * Math.PI), r * Math.sin(t * Math.PI)]; const R = r * 1.5, m = R - r, top = Math.acos(m / R), s = t < 0.5 ? -1 : 1, a = top * (t < 0.5 ? t * 2 : 2 - t * 2); return [s * (R * Math.cos(a) - m), R * Math.sin(a)]; });
// wall field with arched openings: {c, r, sill, spring, point, lit, louvre, door}
function field(f, x0, x1, y0, y1, ops, pal = RED) {
  let x = x0; const RW = 0.24, D = 0.32;
  for (const o of ops) {
    const l = o.c - o.r - RW, e = o.c + o.r + RW, A = arch(o.r, N, o.point), top = o.spring + Math.max(...A.map(p => p[1])) + RW;
    bricks(f, x, l, y0, x, l, y1, pal); if (o.sill > y0 + 0.05) bricks(f, l, e, y0, l, e, o.sill, pal); bricks(f, l, e, top, l, e, y1, pal); x = e;
    const out = A.map(([a, b]) => { const q = Math.hypot(a, b); return [a * (1 + RW / q), b * (1 + RW / q)]; }), S = pick(pal);
    for (let i = 0; i < N; i++) {
      const [a, b] = A[i], [c, d] = A[i + 1], [p, q] = out[i], [r, s] = out[i + 1], g = pick(GREY), Y = o.spring, X = o.c;
      f.poly([[X + a, Y + b, 0.07], [X + p, Y + q, 0.07], [X + r, Y + s, 0.07], [X + c, Y + d, 0.07]].reverse(), g);
      f.poly([[X + p, Y + q, 0], [X + r, Y + s, 0], [X + r, Y + s, 0.07], [X + p, Y + q, 0.07]], g);
      f.poly([[X + a, Y + b, 0.07], [X + c, Y + d, 0.07], [X + c, Y + d, -D], [X + a, Y + b, -D]], lin(GREY[1], 0.55));
      const sx = i < N / 2 ? -1 : 1; f.poly(sx < 0 ? [[l, Y + q, 0], [X + p, Y + q, 0], [X + r, Y + s, 0], [l, Y + s, 0]] : [[X + p, Y + q, 0], [e, Y + q, 0], [e, Y + s, 0], [X + r, Y + s, 0]], S);
    }
    const s0 = o.sill;
    for (const s of [-1, 1]) { const j = o.c + s * o.r, n = Math.max(2, Math.round((o.spring - s0) / 0.6)); for (let i = 0; i < n; i++) { const a = s0 + (o.spring - s0) * i / n, b = s0 + (o.spring - s0) * (i + 1) / n; f.poly([[Math.min(j, j + s * RW), a, 0.07], [Math.max(j, j + s * RW), a, 0.07], [Math.max(j, j + s * RW), b, 0.07], [Math.min(j, j + s * RW), b, 0.07]], pick(GREY)); }
      f.poly([[j, s0, s > 0 ? 0.07 : -D], [j, s0, s > 0 ? -D : 0.07], [j, o.spring, s > 0 ? -D : 0.07], [j, o.spring, s > 0 ? 0.07 : -D]], lin(GREY[1], 0.5)); }
    if (!o.door) f.box(l - 0.05, e + 0.05, s0 - 0.14, s0, -D, 0.16, STONE);
    if (o.blind) { const e0 = o.r * 0.82; f.box(o.c - e0, o.c + e0, s0, o.spring + 0.1, -D, -D + 0.12, '#e4e2da', { skip: 'nb' }); }
    const pane = [[-o.r, s0 - o.spring], [o.r, s0 - o.spring], ...A.slice(1, -1).reverse().map(p => p), ].map(([a, b]) => [o.c + a, o.spring + b, -D + 0.02]);
    pane.splice(2, 0, [o.c + o.r, o.spring, -D + 0.02]); pane.push([o.c - o.r, o.spring, -D + 0.02]);
    if (o.louvre) { f.poly(pane, lin(DARK)); const H = o.spring + o.r * 0.7 - s0, n = Math.round(H / 0.32); for (let i = 0; i < n; i++) { const y = s0 + H * (i + 0.2) / n, w = y > o.spring ? Math.sqrt(Math.max(0.04, o.r ** 2 - (y - o.spring) ** 2)) : o.r; f.poly([[o.c - w, y, -0.06], [o.c + w, y, -0.06], [o.c + w, y + 0.2, -0.26], [o.c - w, y + 0.2, -0.26]], lin('#dcdad2', 0.85 + 0.3 * k.rng())); } }
    else if (o.door) {
      f.poly(pane, lin('#4a3122')); for (const s of [-1, 1]) for (const [a, b] of [[0.12, 0.44], [0.5, 0.86]]) f.box(o.c + (s < 0 ? -o.r + 0.12 : 0.08), o.c + (s < 0 ? -0.08 : o.r - 0.12), s0 + (o.spring - s0) * a, s0 + (o.spring - s0) * b, -D, -D + 0.08, '#5f4030', { skip: 'nb' });
      f.box(o.c - o.r, o.c + o.r, o.spring - 0.05, o.spring + 0.08, -D, -D + 0.12, '#3a261b', { skip: 'n' }); f.box(o.c - 0.03, o.c + 0.03, s0, o.spring, -D, -D + 0.1, '#3a261b', { skip: 'nb' });
    } else {
      f.poly(pane, o.blind ? lin('#8c402d') : lin(['#7b7f76', '#6f756f', '#83806f'][Math.floor(k.rng() * 3)]), o.lit === false || o.blind ? 0 : 2);
      if (o.blind) { const e0 = o.r * 0.68, H = o.spring - s0; for (const t of [0, 1, 2]) f.poly([[o.c - e0, s0 + 0.08 + H * t / 3, -D + 0.13], [o.c + e0, s0 + 0.08 + H * t / 3, -D + 0.13], [o.c + e0, s0 + H * (t + 1) / 3, -D + 0.13], [o.c - e0, s0 + H * (t + 1) / 3, -D + 0.13]], lin('#39444a')); }
      const H = o.spring - s0; if (!o.blind) f.box(o.c - 0.03, o.c + 0.03, s0, o.spring + o.r * 0.95, -D + 0.02, -D + 0.08, '#dcd6c8', { skip: 'nbt' });
      if (!o.blind) for (const t of [0.34, 0.68, 1]) f.box(o.c - o.r, o.c + o.r, s0 + H * t - 0.025, s0 + H * t + 0.025, -D + 0.02, -D + 0.075, '#dcd6c8', { skip: 'nbtew' });
    }
  }
  bricks(f, x, x1, y0, x, x1, y1, pal);
}
// stepped grey buttress on the wall plane, sloping weathering
function buttress(f, x, w, steps) {
  f.box(x - w / 2, x + w / 2, -3.6, -0.2, -0.05, steps[0][1], '#7f796d', { skip: 'nbt' }); let y = -0.2; for (const [top, d] of steps) { const n = Math.max(1, Math.round((top - y) / 0.8)); for (let i = 0; i < n; i++) f.box(x - w / 2, x + w / 2, y + (top - y) * i / n, y + (top - y) * (i + 1) / n, -0.05, d, pick(GREY), { skip: 'nbt' });
    f.poly([[x - w / 2 - 0.05, top, d + 0.05], [x + w / 2 + 0.05, top, d + 0.05], [x + w / 2 + 0.05, top + d * 0.75, -0.02], [x - w / 2 - 0.05, top + d * 0.75, -0.02]], STONE);
    for (const s of [-1, 1]) { const q = [[x + s * (w / 2 + 0.05), top, d + 0.05], [x + s * (w / 2 + 0.05), top, -0.02], [x + s * (w / 2 + 0.05), top + d * 0.75, -0.02]]; f.poly(s > 0 ? q : q.reverse(), STONE); } y = top; }
}
const plinth = (f, x0, x1, y) => { const n = Math.max(2, Math.round((x1 - x0) / 1)); for (let i = 0; i < n; i++) f.box(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n - 0.01, 0, y, -0.05, 0.14, STONE, { skip: 'nb', amt: 0.14 }); f.poly([[x0, -4, 0.1], [x1, -4, 0.1], [x1, 0, 0.1], [x0, 0, 0.1]], lin(STONE, 0.6)); };

const HW = 5.45, Z1 = 11.4, Z0 = -11.6, B = 0.6, EAVE = 5.35, RIDGE = 8.76, TW = 2.45, TZ = 15.2;
// nave sides: seven bays of tall white windows under flat brick arches
for (const s of [1, -1]) {
  const f = k.at(s * HW, (Z0 + Z1) / 2, s * Math.PI / 2), L = (Z1 - Z0) / 2, n = 7, bw = 2 * L / n;
  plinth(f, -L, L, B); field(f, -L, L, B, EAVE, Array.from({ length: n }, (_, i) => ({ c: -L + bw * (i + 0.5), r: 0.62, sill: 1.6, spring: 3.95, point: 'flat' })));
  for (let i = 0; i <= n; i++) buttress(f, -L + bw * i, 0.5, [[2.3, 0.62], [4.3, 0.38]]);
  for (let i = 0; i < 28; i++) { const x = -L + 2 * L * (i + 0.5) / 28; f.box(x - 0.12, x + 0.12, EAVE - 0.3, EAVE - 0.06, 0, 0.13, GREY[0], { skip: 'nt' }); }
  f.box(-L - 0.1, L + 0.1, EAVE - 0.06, EAVE + 0.1, -0.1, 0.24, STONE, { skip: 'n' });
}
// roof with standing seams, tower side open
{
  const ov = 0.42, e = HW + ov, ye = EAVE + 0.1, za = Z0 - 0.25, zb = Z1 + 0.25, n = 18, sl = (RIDGE - ye) / e;
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) { const a = za + (zb - za) * i / n, c = za + (zb - za) * (i + 1) / n, q = [[s * e, ye, a], [s * e, ye, c], [0, RIDGE, c], [0, RIDGE, a]], v = lin(ROOF, 0.86 + 0.24 * k.rng()); k.poly(s > 0 ? q.reverse() : q, [v, v, v.map(t => t * 1.15), v.map(t => t * 1.15)]); k.beam([s * e, ye + 0.04, a], [0, RIDGE + 0.04, a], 0.05, 0.08, '#5b6368', { ends: '', under: false }); }
    k.box(s > 0 ? e - 0.05 : -e, s > 0 ? e : -e + 0.05, ye - 0.16, ye + 0.02, za, zb, '#6a675f', { skip: '' });
    const u = [[s * (HW + 0.2), ye - 0.1, za], [s * (HW + 0.2), ye - 0.1, zb], [s * e, ye - 0.1, zb], [s * e, ye - 0.1, za]]; k.poly(s > 0 ? u : u.reverse(), lin('#5a554c', 0.6));
    k.beam([s * e, ye - 0.1, zb], [0, RIDGE - 0.1, zb], 0.1, 0.24, STONE, { ends: 'both' }); k.beam([s * e, ye - 0.1, za], [0, RIDGE - 0.1, za], 0.1, 0.24, STONE, { ends: 'both' });
  }
  k.beam([0, RIDGE + 0.05, za], [0, RIDGE + 0.05, zb], 0.22, 0.14, '#5b6368', { ends: 'both' });
  // short piers with a cross on the four corners
  for (const s of [1, -1]) for (const z of [Z0, Z1]) { k.box(s * (HW + 0.1) - 0.33, s * (HW + 0.1) + 0.33, EAVE - 0.9, EAVE + 0.75, z - 0.33, z + 0.33, RED[4]); k.box(s * (HW + 0.1) - 0.44, s * (HW + 0.1) + 0.44, EAVE + 0.75, EAVE + 0.9, z - 0.44, z + 0.44, GREY[3]); spike(k, s * (HW + 0.1), z, EAVE + 0.9, 0.34, 0.35); cross(k, s * (HW + 0.1), EAVE + 1.2, z, 0.85, '#3a3835'); }
}
function spike(f, x, z, y, r, h, n = 4) { const o = n === 4 ? Math.PI / 4 : Math.PI / n, R = n === 4 ? r * 1.35 : r; for (let i = 0; i < n; i++) { const a = o + i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, v = lin(ROOF, 0.85 + 0.3 * k.rng()); f.poly([[x + R * Math.sin(a), y, z + R * Math.cos(a)], [x + R * Math.sin(b), y, z + R * Math.cos(b)], [x, y + h, z]], v); } }
function cross(f, x, y, z, s, h = '#3a3835') { f.box(x - 0.045 * s, x + 0.045 * s, y, y + 1.1 * s, z - 0.045 * s, z + 0.045 * s, h); f.box(x - 0.34 * s, x + 0.34 * s, y + 0.62 * s, y + 0.72 * s, z - 0.045 * s, z + 0.045 * s, h, { skip: '' }); }

// west front shoulders beside the tower, gabled
{
  const f = k.at(0, Z1), g = (EAVE - B), slope = x => EAVE + 0.1 + (RIDGE - EAVE - 0.1) * (1 - x / (HW + 0.42)) - 0.12;
  for (const s of [1, -1]) {
    const a = s > 0 ? TW : -HW, c = s > 0 ? HW : -TW; plinth(f, a, c, B);
    field(f, a, c, B, EAVE - 0.2, [{ c: (a + c) / 2, r: 0.72, sill: 1.5, spring: 3.9, point: 'flat' }]);
    const yo = slope(HW), yi = slope(TW); bricks(f, a, c, EAVE - 0.2, a, c, yo - 0.02); s > 0 ? bricks(f, TW, HW, yo - 0.02, TW, TW + 0.02, yi) : bricks(f, -HW, -TW, yo - 0.02, -TW - 0.02, -TW, yi);
    f.box(a, c, EAVE - 0.24, EAVE - 0.1, 0, 0.12, STONE, { skip: 'nb' }); buttress(f, s * (HW - 0.25), 0.55, [[2.3, 0.6], [4.4, 0.36]]);
  }
}
// tower: door, round window, paired square-headed windows, paired louvres; grey corner piers all the way up
const P = TW, ST = [5.3, 9, 11.9, 15.5], cz = TZ - P;
for (const [ry, side] of [[0, 'f'], [Math.PI / 2, 's'], [-Math.PI / 2, 's'], [Math.PI, 'b']]) {
  const f = k.at(0, cz, ry).at(0, P), low = side === 'b' ? 8.2 : 0;
  if (side === 'f') {
    plinth(f, -P, P, 0.02); field(f, -P, P, 0, ST[0], [{ c: 0, r: 1.15, sill: B, spring: 2.7, point: true, door: true }]);
    for (const [r0, r1, z] of [[1.42, 1.72, 0.16]]) { const A = arch(1.15, N, true); for (let i = 0; i < N; i++) { const q = (p, r) => { const l = Math.hypot(...p); return [p[0] * r / 1.15, 2.7 + p[1] * r / 1.15 * (l / l), z]; }; f.poly([q(A[i], r0), q(A[i + 1], r0), q(A[i + 1], r1), q(A[i], r1)], pick(GREY)); } }
    const y = 7.15, r = 0.86, W = 1.28, M = 16; bricks(f, -P, P, ST[0], -P, P, y - W); bricks(f, -P, P, y + W, -P, P, ST[1]); bricks(f, -P, -W, y - W, -P, -W, y + W); bricks(f, W, P, y - W, W, P, y + W); const G = [];
    for (let i = 0; i < M; i++) {
      const a = i * 2 * Math.PI / M, b = (i + 1) * 2 * Math.PI / M, p = (q, t, z) => [q * Math.cos(t), y + q * Math.sin(t), z], g = pick(GREY), sq = t => { const c = Math.cos(t), v = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(v)); return [W * c / m, y + W * v / m, 0]; };
      f.poly([p(r, a, 0.1), p(W, a, 0.1), p(W, b, 0.1), p(r, b, 0.1)], g); f.poly([p(W, a, 0), sq(a), sq(b), p(W, b, 0)], pick(RED)); f.poly([p(r, a, 0.1), p(r, b, 0.1), p(r, b, -0.25), p(r, a, -0.25)], lin(GREY[1], 0.5)); G.push(p(r, a, -0.24));
    }
    f.poly(G, lin('#4f5a4e'), 2);
    // rosette tracery: a ring of eight lobes
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), v = Math.sin(a), w = 0.03, e = 0.34, R1 = 0.84; f.poly([[c * e - v * w, y + v * e + c * w, -0.2], [c * e + v * w, y + v * e - c * w, -0.2], [c * R1 + v * w, y + v * R1 - c * w, -0.2], [c * R1 - v * w, y + v * R1 + c * w, -0.2]], '#2f3433'); const b = a + Math.PI / 4; f.poly([[c * e, y + v * e, -0.19], [c * (e + 0.05), y + v * (e + 0.05), -0.19], [Math.cos(b) * (e + 0.05), y + Math.sin(b) * (e + 0.05), -0.19], [Math.cos(b) * e, y + Math.sin(b) * e, -0.19]], '#2f3433'); }
  } else if (side === 's') { plinth(f, -P, P, B); bricks(f, -P, P, B, -P, P, ST[0]); field(f, -P, P, ST[0], ST[1], [{ c: 0, r: 0.45, sill: 6.3, spring: 7.9, point: 'flat', lit: false }]); }
  else bricks(f, -P, P, low, -P, P, ST[1]);
  if (side === 'b') bricks(f, -P, P, ST[1], -P, P, ST[2]); else field(f, -P, P, ST[1], ST[2], [-0.72, 0.72].map(c => ({ c, r: 0.46, sill: 9.55, spring: 10.95, blind: true })));
  field(f, -P, P, ST[2], ST[3], [-0.72, 0.72].map(c => ({ c, r: 0.44, sill: 12.5, spring: 14.2, louvre: true, point: true })));
  for (const y of ST.slice(0, 3)) if (y > low) { f.box(-P, P, y - 0.06, y + 0.1, 0, 0.14, GREY[1], { skip: 'newb' }); for (let i = 0; i < 9; i++) { const x = -P + 2 * P * (i + 0.5) / 9; f.box(x - 0.13, x + 0.13, y - 0.24, y - 0.06, 0, 0.1, GREY[0], { skip: 'ntb' }); } }
  if (side !== 'b') for (const v of [1, -1]) buttress(f, v * (P - 0.33), 0.72, side === 'f' ? [[4.9, 0.95], [9, 0.62], [12.2, 0.4], [15.4, 0.16]] : [[4.9, 0.9], [9, 0.58], [12.2, 0.36], [15.4, 0.13]]);
  else for (const v of [1, -1]) f.box(v * (P - 0.33) - 0.36, v * (P - 0.33) + 0.36, low, 15.4, 0, 0.14, GREY[0], { skip: 'nbt' });
}
{ // flat dark eave, low metal spire, corner blocks and five crosses; the spire is octagonal
  const e = P + 0.52, y = ST[3]; k.box(-e + 0.14, e - 0.14, y - 0.2, y, cz - e + 0.14, cz + e - 0.14, '#4a4540', { skip: 't' }); k.box(-e, e, y, y + 0.2, cz - e, cz + e, '#34322f', { skip: '' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * (e - 0.32), Z = cz + z * (e - 0.32); k.box(X - 0.26, X + 0.26, y + 0.2, y + 0.6, Z - 0.26, Z + 0.26, '#34322f'); spike(k, X, Z, y + 0.6, 0.24, 0.4); cross(k, X, y + 0.92, Z, 0.8); }
  const R0 = e - 0.35, H = 3.9, Y0 = y + 0.2, n = 5; for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) { const T = Math.tan(Math.PI / 8), f = k.at(0, cz, i * Math.PI / 4), a = R0 * (1 - j / n) + 0.1, b = R0 * (1 - (j + 1) / n) + 0.1, ya = Y0 + H * j / n, yb = Y0 + H * (j + 1) / n; f.poly([[-a * T, ya, a], [a * T, ya, a], [b * T, yb, b], [-b * T, yb, b]], lin('#a9b2b4', 0.88 + 0.2 * k.rng())); }
  k.cyl(0, cz, Y0 + H - 0.1, Y0 + H + 0.35, 0.18, 0.12, 6, '#34322f', { cap: true }); cross(k, 0, Y0 + H + 0.3, cz, (21.78 - Y0 - H - 0.3) / 1.1);
}
// polygonal apse, lower roof
{
  const w = 3.0, pts = [[-HW, Z0], [-w, Z0], [-1.65, Z0 - 2.9], [1.65, Z0 - 2.9], [w, Z0], [HW, Z0]].reverse(), top = 5;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, c] = [pts[i], pts[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), f = k.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0])); plinth(f, -L / 2, L / 2, B);
    if (i === 0 || i === 4) { bricks(f, -L / 2, L / 2, B, -L / 2, L / 2, EAVE); continue; }
    field(f, -L / 2, L / 2, B, top, L > 3 ? [{ c: 0, r: 0.5, sill: 1.9, spring: 3.8, point: true }] : [{ c: 0, r: 0.45, sill: 2, spring: 3.6, point: true }]);
    f.box(-L / 2 - 0.1, L / 2 + 0.1, top - 0.1, top + 0.12, -0.1, 0.22, STONE, { skip: 'n' }); buttress(f, -L / 2 + 0.05, 0.42, [[2.2, 0.5], [4, 0.3]]); 
    const E = 1.07, q = p => [p[0] * E, top + 0.12, Z0 + (p[1] - Z0) * 1.09]; for (let j = 0; j < 3; j++) { const m = t => { const A = q(a), D = q(c); return [A[0] + (D[0] - A[0]) * t, A[1], A[2] + (D[2] - A[2]) * t]; }; k.poly([m(j / 3), m((j + 1) / 3), [0, 7.5, Z0]], lin(ROOF, 0.85 + 0.25 * k.rng())); }
  }
  const f = k.at(0, Z0, Math.PI), y = EAVE; bricks(f, -HW, HW, y, -0.05, 0.05, RIDGE - 0.1); f.box(-w, w, 4.9, EAVE, -0.1, 0, RED[1]);
}
// porch steps and paving
stairs(k.at(0, TZ + 0.75), 3.4, B - 0.02, { y0: -0.9, rise: 0.16, tread: 0.34 }); k.box(-1.6, 1.6, -3, B - 0.02, TZ - 0.3, TZ + 0.75, STONE, { skip: 'nb' });
await k.save('hoengseong-pungsuwon-church');
