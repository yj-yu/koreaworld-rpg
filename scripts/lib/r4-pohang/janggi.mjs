// Janggi walled town: east gate, its half round outer wall and wall runs with
// bastions along the ridge. x east, z south, true size.
import { createLeveled, addBox, addPolyFrustum, mulberry32, surface, ribbon } from '../leveled-kit.mjs';
import { tone, place } from './hanok.mjs';

// Ground heights (m) every 10 m, x -60..100, z -100..120, from the public DEM.
const DEM = [
  [94.4, 93.1, 91.8, 90.5, 89.1, 87.9, 87.2, 87.1, 87.6, 88.2, 88.5, 88.3, 87.7, 86.7, 85.3, 83.5, 81.2],
  [95.5, 94.4, 93.1, 91.8, 90.2, 88.8, 87.8, 87.8, 88.4, 89.4, 90.1, 90.4, 89.9, 89.2, 88.1, 86.4, 84.2],
  [96.4, 95.5, 94.1, 92.7, 91, 89.3, 88.3, 88.2, 88.9, 90.1, 91.1, 91.7, 91.4, 90.8, 90, 88.4, 86.2],
  [97.1, 96.1, 94.7, 93, 91.2, 89.4, 88.4, 88.3, 89, 90.2, 91.2, 91.8, 91.8, 91.5, 90.7, 89.2, 86.9],
  [97.4, 96.4, 95, 93.4, 91.5, 89.7, 88.8, 88.6, 89, 89.9, 90.7, 91, 91.1, 91, 90.5, 89, 86.9],
  [97.2, 96.2, 94.9, 93.6, 92.1, 90.4, 89.4, 89.1, 89, 89.5, 89.9, 90, 89.9, 89.8, 89.5, 88.1, 86.4],
  [96.7, 95.6, 94.4, 93.5, 92.3, 91, 90.1, 89.5, 89.1, 89.2, 89.3, 89.2, 88.8, 88.4, 87.8, 86.6, 85.4],
  [96.2, 95.5, 94.5, 93.5, 92.5, 91.5, 90.7, 90, 89.2, 89, 88.9, 88.6, 87.8, 87, 86, 85, 84],
  [96, 95.7, 94.9, 93.8, 92.8, 92, 91.3, 90.4, 89.4, 89, 88.7, 88, 86.9, 85.6, 84.3, 83.4, 82.4],
  [96, 95.7, 95, 94.2, 93.2, 92.1, 91.4, 90.6, 89.8, 89.3, 88.6, 87.5, 86.2, 84.8, 83, 81.7, 80.5],
  [96.1, 95.7, 95.1, 94.6, 93.8, 92.8, 91.8, 91, 90.3, 89.4, 88.1, 86.6, 85, 83.4, 81.7, 79.9, 78.4],
  [96.4, 95.8, 95.3, 95.2, 94.7, 93.8, 92.7, 91.6, 90.7, 89.2, 87.3, 85.4, 83.4, 81.7, 80.2, 78, 76],
  [96.8, 96.5, 96.3, 96.3, 95.7, 94.7, 93.4, 92, 90.5, 88.7, 86.5, 84.2, 82, 80.3, 78.9, 76.6, 74.3],
  [97.4, 97.6, 97.5, 97.4, 96.8, 95.6, 94.2, 92.3, 90, 87.8, 85.4, 82.9, 80.9, 79.2, 77.7, 75.4, 73.1],
  [98.5, 98.9, 98.8, 98.3, 97.6, 96.7, 95, 92.6, 89.6, 86.9, 84.3, 81.8, 80, 78.5, 76.7, 74.6, 72.3],
  [99.8, 100.3, 100.5, 99.7, 98.7, 97.5, 95.4, 92.7, 89.4, 86.3, 83.5, 81, 79.3, 77.9, 76.3, 74, 71.8],
  [101.1, 101.7, 101.9, 101.1, 99.8, 98.2, 95.6, 92.7, 89.4, 86.1, 83, 80.3, 78.7, 77.4, 76.1, 74, 71.6],
  [102.7, 102.7, 102.7, 102.1, 100.8, 98.8, 95.9, 92.7, 89.4, 86.1, 82.9, 79.9, 78.1, 77, 76.1, 74.3, 72],
  [104.2, 103.8, 103.5, 102.8, 101.6, 99.5, 96.5, 93, 89.4, 86.1, 82.9, 80.1, 78.3, 77.3, 76.5, 74.8, 72.7],
  [105.4, 104.9, 104.3, 103.6, 102.3, 100.1, 97.1, 93.5, 89.7, 86.2, 83.2, 80.6, 79, 77.9, 77.1, 75.5, 73.3],
  [106.1, 105.7, 105.4, 104.5, 102.9, 100.8, 97.7, 94.2, 90.3, 86.9, 83.8, 81.3, 79.7, 78.6, 77.8, 76.1, 74.2],
  [106.7, 106.4, 106.2, 105.2, 103.6, 101.4, 98.4, 94.9, 91.3, 87.9, 85, 82.7, 81.2, 79.9, 78.6, 76.8, 75],
  [107.1, 107.1, 106.9, 105.9, 104.3, 102.2, 99.3, 96.1, 92.7, 89.5, 86.7, 84.6, 83, 81.5, 79.6, 77.6, 75.8],
];
export const Y0 = 91.85;
export const ground = (x, z) => {
  const u = Math.max(0, Math.min(15.999, (x + 60) / 10)), v = Math.max(0, Math.min(21.999, (z + 100) / 10)), i = u | 0, j = v | 0, f = u - i, g = v - j;
  return (DEM[j][i] * (1 - f) + DEM[j][i + 1] * f) * (1 - g) + (DEM[j + 1][i] * (1 - f) + DEM[j + 1][i + 1] * f) * g - Y0;
};
const STONE = 0xa39b8c, GRASS = 0x8a8a5c, EARTH = 0x9c8f72, H = 3.5, HALF = 2;

/** Resample a polyline every `step` m. Each point: x, z, outward normal, s. */
function run(pts, step, side = 1) {
  const out = []; let s = 0;
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), len = seg.reduce((a, c) => a + c, 0), n = Math.round(len / step);
  for (let i = 0; i <= n; i++) {
    let t = len * i / n, k = 0; while (k < seg.length - 1 && t > seg[k]) t -= seg[k++];
    const f = t / seg[k]; out.push({ x: pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, z: pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, s: len * i / n });
  }
  out.forEach((p, i) => { const a = out[Math.max(0, i - 1)], c = out[Math.min(n, i + 1)], l = Math.hypot(c.x - a.x, c.z - a.z); p.nx = -(c.z - a.z) / l * side; p.nz = (c.x - a.x) / l * side; });
  // Wall top follows the smoothed ground.
  const g = out.map(p => ground(p.x, p.z)); out.forEach((p, i) => { p.top = (g[Math.max(0, i - 1)] + g[i] * 2 + g[Math.min(n, i + 1)]) / 4 + H; });
  return out;
}
const off = (p, o) => [p.x + p.nx * o, p.z + p.nz * o];
// Outward is south east on every run. Lines follow aerial imagery. The road enters between the two gate ends.
export const south = run([[13.6, 4], [8.5, 21], [-9.5, 53.5], [-18.5, 70.5], [-40.5, 105.5]], 4.4, -1);
export const north = run([[20.6, -5.2], [28, -10.4], [40.5, -23], [59, -45], [68.5, -59], [80.5, -78.5]], 4.4, 1);
export const arc = run([[25.5, -6.5], [31, -2.5], [35, 2.2], [35.6, 7], [32, 13], [25.2, 20.4]], 3, -1);
arc.forEach((p, i) => { p.top -= 1.3 + i * .08; });
const ramp = r => r.forEach((p, i) => { const left = r.length - 1 - i; if (left < 3) p.top -= [2.6, 1.5, .5][left]; });
ramp(south); ramp(north);

/** Rough stone face through sections of points; lo/hi give base and top there. */
function face({ b, d }, sec, { seed, batter = .55, big = 1, depth = 1.6, loose = true }) {
  const rng = mulberry32(seed);
  for (let i = 0; i + 1 < sec.length; i++) {
    const p = sec[i], q = sec[i + 1], len = Math.hypot(q.x - p.x, q.z - p.z); if (len < .05) continue;
    // o: distance out from the top line for a point y below the top.
    const at = (t, y, e = 0) => { const top = p.top + (q.top - p.top) * t, k = Math.max(0, top - y) / 4 * batter + e, nx = p.nx + (q.nx - p.nx) * t, nz = p.nz + (q.nz - p.nz) * t; return [p.x + (q.x - p.x) * t + nx * k, y, p.z + (q.z - p.z) * t + nz * k]; };
    const base = Math.min(p.lo, q.lo), T = t => p.top + (q.top - p.top) * t;
    b.pushQuad(0, at(0, base - depth), at(1, base - depth), at(1, q.top), at(0, p.top), 0x857d6f, [p.nx, .12, p.nz]);
    // Courses run on from section to section, and each breaks the seam elsewhere.
    const seam = (k, r) => k === 0 || k === sec.length - 1 || !loose ? 0 : ((Math.sin(k * 91.7 + r * 47.3 + seed) * 4375.5) % 1) * .5;
    const lo = t => p.lo + (q.lo - p.lo) * t - .35;
    let c = 0;
    for (let r = 0; lo(.5) + c < T(.5) - .12 && r < 16; r++) {
      const h = (r < 2 ? .62 : r < 4 ? .52 : r < 6 ? .42 : .34) * (.94 + .06 * Math.sin(r * 12.9 + seed)) * big;
      const s0 = seam(i, r), s1 = len + seam(i + 1, r);
      for (let s = s0; s < s1 - .04;) {
        let e = s + (r < 4 ? 1.02 : .74) * (.6 + rng() * .9) * big; if (s1 - e < .35) e = s1;
        const t0 = s / len, t1 = e / len, g = .022 / len, j = () => rng() * .055, two = h > .4 && rng() < .16;
        // Some places take two thin stones instead of one.
        for (const [v0, v1] of two ? [[0, .48], [.48, 1]] : [[0, 1]]) {
          const Y = (t, v, u) => Math.min(lo(t) + c + h * v + u, T(t) - .02), A = [Y(t0, v0, .02 + j()), Y(t1, v0, .02 + j()), Y(t1, v1, -j()), Y(t0, v1, -j())];
          if (A[3] - A[0] > .08 || A[2] - A[1] > .08) (rng() < .55 ? b : d).pushQuad(0, at(t0 + g * (1 + rng() * 1.6), A[0], .05), at(t1 - g * (1 + rng()), A[1], .05), at(t1 - g * (1 + rng() * 1.6), Math.max(A[1] + .02, A[2]), .05), at(t0 + g * (1 + rng()), Math.max(A[0] + .02, A[3]), .05), tone([STONE, 0xaaa496, 0x948b7b, 0xb0a48e, 0x9d9a92][Math.floor(rng() * 5)], .9 + rng() * .18), [p.nx, .13, p.nz]);
        }
        s = e;
      }
      c += h;
    }
    // Flat coping stones, slightly proud of the face.
    for (const [a, c] of len > 2 ? [[0, .5], [.5, 1]] : [[0, 1]]) {
      const c0 = [a + .006, c - .006], col = tone(0xb1aa9b, .94 + rng() * .1), P = (t, u, e) => { const v = at(t, T(t), e); v[1] = T(t) + u; return v; };
      b.pushQuad(0, P(c0[0], -.02, .16), P(c0[1], -.02, .16), P(c0[1], .2, .16), P(c0[0], .2, .16), col, [p.nx, 0, p.nz]);
      b.pushQuad(0, P(c0[0], .2, .16), P(c0[1], .2, .16), P(c0[1], .2, -.62), P(c0[0], .2, -.62), col, [0, 1, 0]);
    }
  }
}
const sect = (r, o, sign = 1) => r.map(p => { const [x, z] = off(p, o * sign); return { x, z, nx: p.nx * sign, nz: p.nz * sign, top: p.top, lo: ground(...off(p, (o + .5) * sign)) }; });

/** One wall run: stone face outside, walk on top, grassed bank inside. */
function wall(L, r, { seed, from = 0 }) {
  const { b } = L;
  face(L, sect(r, HALF), { seed, big: 1.24 });
  // Beside the gate the inner side is a stone face too.
  face(L, sect(r, HALF, -1).slice(0, from + 1), { seed: seed + 9, batter: .1 });
  for (let i = 0; i + 1 < r.length; i++) {
    const p = r[i], q = r[i + 1], P = (k, o, y) => { const [x, z] = off(k, o); return [x, y, z]; };
    b.pushQuad(0, P(p, HALF, p.top + .1), P(q, HALF, q.top + .1), P(q, -.9, q.top + .1), P(p, -.9, p.top + .1), EARTH, [0, 1, 0]);
    b.pushQuad(0, P(p, -.9, p.top + .1), P(q, -.9, q.top + .1), P(q, -HALF, q.top - .05), P(p, -HALF, p.top - .05), 0x918c62, [-p.nx * .1, 1, -p.nz * .1]);
    // Bank: two folds down to below the ground.
    const g = k => ground(...off(k, -5.4)) - .5, mid = k => k.top - .05 - (k.top - g(k)) * .58;
    if (i < from) continue;
    b.pushQuad(0, P(p, -HALF, p.top - .05), P(q, -HALF, q.top - .05), P(q, -3.6, mid(q)), P(p, -3.6, mid(p)), GRASS, [-p.nx * .8, .7, -p.nz * .8]);
    b.pushQuad(0, P(p, -3.6, mid(p)), P(q, -3.6, mid(q)), P(q, -5.6, g(q)), P(p, -5.6, g(p)), 0x838458, [-p.nx * .7, .8, -p.nz * .7]);
  }
}

/** Turn of a run section: local x points outward, local z back along the run. */
const turn = p => Math.atan2(-p.nz, p.nx);
/** Flat end of a run at the gate: tall squared stones, thickness of the wall. */
function gateEnd(L, p, dir, seed, inner = -HALF) {
  const { b, d } = L, rng = mulberry32(seed), z = dir * .02, foot = ground(p.x, p.z), lo = foot - 1.6, top = p.top + .02, a = inner, c = HALF + .55;
  place(L, { x: p.x, z: p.z, ry: turn(p) }, () => {
    b.pushQuad(0, [a, lo, z], [c, lo, z], [c - .5, top, z], [a, top, z], 0x6f695f, [0, 0, dir]);
    let y = foot - .3;
    for (let r = 0; y < top - .1; r++) { const h = [.95, .85, .8, .7, .55][r] ?? .5, y1 = Math.min(top, y + h), n = r % 2 ? 3 : 2; for (let i = 0; i < n; i++) { const w = (c - .5 * ((y - foot) / 4 + .3) - a) / n; b.pushQuad(0, [a + i * w + .02, y + .02, z + dir * .06], [a + (i + 1) * w - .02, y + .02, z + dir * .06], [a + (i + 1) * w - .02, y1 - .02, z + dir * .06], [a + i * w + .02, y1 - .02, z + dir * .06], tone(0xada697, .92 + rng() * .14), [0, 0, dir]); } y = y1; }
    // Door pivot stone and threshold post seat at the foot.
    addBox(b, -.5, .5, foot - .6, foot + .32, Math.min(z, z + dir * .75), Math.max(z, z + dir * .75), 0xb4ad9f); addPolyFrustum(d, { cx: 0, cz: z + dir * .42, y0: foot + .32, y1: foot + .335, r0: .16, r1: .16, sides: 10, hex: 0x5d574e });
  });
}

/** Square bastion standing out from the wall at section i. */
export const near = (r, x, z) => r.reduce((m, p, i) => Math.hypot(p.x - x, p.z - z) < Math.hypot(r[m].x - x, r[m].z - z) ? i : m, 0);
export const BAST = [[south, near(south, -11, 56.5), 9, 4.2], [north, near(north, 61.5, -48.5), 5.6, 3.6]];
function bastion(L, r, i, out, half, seed) {
  const p = r[i], tx = p.nz, tz = -p.nx, C = (u, o) => ({ x: p.x + tx * u + p.nx * o, z: p.z + tz * u + p.nz * o }), top = p.top + .06;
  const line = [[-half, HALF - .3], [-half, HALF + out], [half, HALF + out], [half, HALF - .3]].map(a => C(...a));
  for (let k = 0; k < 3; k++) {
    const a = line[k], c = line[k + 1], n = k === 1 ? [p.nx, p.nz] : [tx * (k ? 1 : -1), tz * (k ? 1 : -1)];
    const m = 2, sec = Array.from({ length: m + 1 }, (_, j) => { const x = a.x + (c.x - a.x) * j / m, z = a.z + (c.z - a.z) * j / m; return { x, z, nx: n[0], nz: n[1], top, lo: ground(x + n[0] * .5, z + n[1] * .5) }; });
    face(L, sec, { seed: seed + k, loose: false });
    // Corner quoins close the wedge left by the batter.
    if (k) { const o = k === 1 ? [-1, 0] : [0, 0]; const y = Math.min(sec[0].lo, sec[1].lo) - 1.4, w = (top - y) / 4 * .55, prev = k === 1 ? [-tx, -tz] : [p.nx, p.nz]; for (const s of [0]) { const A = [a.x, top, a.z], B = [a.x + n[0] * w, y, a.z + n[1] * w], D = [a.x + prev[0] * w, y, a.z + prev[1] * w], E = [a.x + (n[0] + prev[0]) * w, y, a.z + (n[1] + prev[1]) * w]; L.b.pushTri(0, A, B, E, 0xa39b8c, [n[0], .1, n[1]]); L.b.pushTri(0, A, E, D, 0x9a9283, [prev[0], .1, prev[1]]); } }
  }
  const T = line.map(a => [a.x, top + .08, a.z]); L.b.pushQuad(0, ...T, EARTH, [0, 1, 0]);
}

/** Stone stairs up the inside of the north wall beside the gate. */
function stairs(L) {
  const p = north[3], n = 9, t = .62, at = off(p, -3), top = p.top + .1, g = ground(...off(p, -5)) - .1;
  place(L, { x: at[0], z: at[1], ry: turn(p) }, () => {
    for (let i = 0; i < n; i++) addBox(L.b, -.9, .9, g - 1.6, g + (top - g) * (i + 1) / n, (n - 1 - i) * t, (n - i) * t, i % 2 ? 0xaba496 : 0xa19a8b);
    addBox(L.b, -.9, 1.2, g - 1.6, top, -1.6, 0, 0xa79f90);
  });
}

export function janggi() {
  const L = createLeveled({ seed: 31, flat: true, matte: { rough: .92, metal: 0 } }), { b, d } = L, rng = mulberry32(77);
  wall(L, south, { seed: 1, from: 1 }); wall(L, north, { seed: 2, from: 3 });
  gateEnd(L, south[0], -1, 5); gateEnd(L, north[0], 1, 6);
  // Half round outer wall: stone on both sides, worn top, lower toward its end.
  face(L, sect(arc, 1.7), { seed: 3 }); face(L, sect(arc, 1.7, -1), { seed: 4, batter: .3 });
  for (let i = 0; i + 1 < arc.length; i++) { const [p, q] = [arc[i], arc[i + 1]], P = (k, o) => { const [x, z] = off(k, o); return [x, k.top + .08, z]; }; b.pushQuad(0, P(p, 1.7), P(q, 1.7), P(q, -1.7), P(p, -1.7), i % 2 ? 0x8f8a60 : EARTH, [0, 1, 0]); }
  { const p = arc.at(-1), a = off(p, -1.8), c = off(p, 1.9), y = ground(p.x, p.z) - 1.6, n = [p.nz, 0, -p.nx], s = n[2] > 0 ? 1 : -1; b.pushQuad(0, [a[0], y, a[1]], [c[0], y, c[1]], [c[0], p.top, c[1]], [a[0], p.top, a[1]], 0x6f695f, [0, 0, 1]);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) { const t0 = i / 4 + .01, t1 = (i + 1) / 4 - .01, h = (p.top - y - 1.4) / 5, v = y + 1.4 + r * h, P = (t, u) => [a[0] + (c[0] - a[0]) * t, u, a[1] + (c[1] - a[1]) * t + .06]; b.pushQuad(0, P(t0, v + .02), P(t1, v + .02), P(t1, v + h - .02), P(t0, v + h - .02), tone(STONE, .9 + rng() * .2), [0, 0, 1]); } }
  // The Baeildae stone on the outer wall, facing sunrise.
  { const p = arc[Math.round(arc.length * .62)], y = p.top + .05, ring = [[-1.05, -.5], [-.3, -.72], [.75, -.6], [1.15, .05], [.7, .62], [-.55, .66], [-1.15, .15]], at = (u, k, v) => [p.x + p.nz * u * k + p.nx * v * k, 0, p.z - p.nx * u * k + p.nz * v * k];
    const lay = [[1, 0], [1.04, .4], [.86, .8], [.5, 1.02]].map(([k, h]) => ring.map(([u, v], i) => { const q = at(u, k, v); q[1] = y + h + (i % 3) * .05; return q; }));
    for (let j = 0; j < 3; j++) ring.forEach((_, i) => { const m = (i + 1) % 7; b.pushQuad(0, lay[j][i], lay[j][m], lay[j + 1][m], lay[j + 1][i], tone(0x8e887c, .9 + ((i * 3 + j) % 4) * .06)); });
    ring.forEach((_, i) => b.pushTri(0, lay[3][i], lay[3][(i + 1) % 7], [p.x, y + 1.08, p.z], 0x979184, [0, 1, 0])); }
  BAST.forEach((a, k) => bastion(L, ...a, 40 + k * 10)); stairs(L);
  // Rubble where the runs fade into the ground.
  for (const r of [south, north, arc]) { const p = r.at(-1); for (let i = 0; i < 16; i++) { const a = rng() * 6.28, q = 1 + rng() * 3.4, x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q, s = .22 + rng() * .35; if (r === arc && x < 24) continue; const g = ground(x, z); addPolyFrustum(i % 2 ? b : d, { cx: x, cz: z, y0: g - .4, y1: g + s * .8, r0: s, r1: s * .55, sides: 5, hex: tone(STONE, .88 + rng() * .24), angleOff: a }); } }
  // Blank site board at the inner side of the gate.
  { const x = 2.6, z = 13.5, g = ground(x, z); for (const s of [-.9, .9]) addBox(b, x + s - .06, x + s + .06, g - .5, g + 2, z - .06, z + .06, 0x6b5440); addBox(b, x - 1.05, x + 1.05, g + .85, g + 1.9, z - .05, z + .05, 0x7a6048); addBox(b, x - .95, x + .95, g + .95, g + 1.8, z + .05, z + .07, 0xc9c4b4); addBox(d, x - 1.2, x + 1.2, g + 2, g + 2.1, z - .25, z + .25, 0x6b5440); }
  return L;
}
