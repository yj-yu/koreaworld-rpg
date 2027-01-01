// Rough stone: squared granite rubble on a wall, boulder embankments, steps, statues and planting of the church yards.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { flat, lathe, tube } from '../../../lib/modern-kit.mjs';
import { plane } from './parts-wall.mjs';

const { cos, max, min, round, sin } = Math;
export const GRANITE = ['#a39c8d', '#948c7d', '#b0a897', '#877f70', '#9c9079', '#a8a294'];
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// Squared blocks in broken courses over the outline of wall e, holes left free (grown by `clear`). Blocks stand `o` out of the mortar face.
export function ashlar(b, e, outline, holes, { row = .42, len = .75, o = .04, tones = GRANITE, clear = .02, gap = .025, wild = .35 } = {}) {
  const R = b.rng, S = outline.map(p => p[0]), Y = outline.map(p => p[1]), s0 = min(...S), s1 = max(...S), top = max(...Y);
  const free = (a, c, y, z) => [[a, y], [c, y], [c, z], [a, z], [(a + c) / 2, z], [(a + c) / 2, y], [a, (y + z) / 2], [c, (y + z) / 2]].every(([p, q]) => inside(p, q, outline) && !holes.some(h => inside(p, q, h)))
    && !holes.some(h => h.some(p => p[0] > a && p[0] < c && p[1] > y && p[1] < z));
  for (let y = min(...Y); y < top - .1;) {
    const h = min(row * (1 + (R() - .5) * wild), top - y);
    for (let s = s0 - R() * len * .5; s < s1 - .05;) {
      const w = len * (.65 + R() * .8), a = max(s0 + .005, s) + gap / 2, c = min(s1 - .005, s + w) - gap / 2; s += w;
      const hex = tones[Math.floor(R() * tones.length)], put = (p, q, u, v) => q - p > .07 && v - u > .07 && (b.pushQuad(0, e.P(p, u, o), e.P(q, u, o), e.P(q, v, o), e.P(p, v, o), hex, tilt(e, R)), 1);
      const y0 = y + gap / 2, y1 = y + h - gap / 2;
      if (c - a < .1) continue;
      if (free(a - clear, c + clear, y0, y1)) { put(a, c, y0, y1); continue; }
      const m = (a + c) / 2, n = (y0 + y1) / 2; // cut stones along openings and slopes
      for (const [p, q] of [[a, m - gap / 2], [m + gap / 2, c]]) if (free(p, q, y0, y1)) put(p, q, y0, y1); else for (const [u, v] of [[y0, n - gap / 2], [n + gap / 2, y1]]) if (free(p, q, u, v)) put(p, q, u, v);
    }
    y += h;
  }
}
const tilt = (e, R) => { const t = (R() - .5) * .5; return [e.n[0] + e.dx * t, (R() - .4) * .5, e.n[2] + e.dz * t]; };

// Embankment of boulders along [x, z] points (outside on the right hand when walking), from y0 up to y1. Each stone is a
// faceted lump. A point [x, z, g] gives its own ground instead of y0, a wall then starts at the lower end.
export function boulders(b, path, y0, y1, { size = .9, tones = GRANITE, lean = .12, back = '#5d564a' } = {}) {
  const R = b.rng;
  for (let i = 0; i + 1 < path.length; i++) {
    const e = plane(path[i], path[i + 1]), g = min(path[i][2] ?? y0, path[i + 1][2] ?? y0), H = y1 - g, rows = max(1, round(H / (size * .72)));
    b.pushQuad(0, e.P(0, g - 3, lean * H), e.P(e.len, g - 3, lean * H), e.P(e.len, y1, 0), e.P(0, y1, 0), back);
    for (let j = -1; j < rows; j++) for (let s = -R() * .4 * size; s < e.len - .15;) {
      const w = size * (.7 + R() * .8), h = H / rows, y = g + h * j, a = max(0, s), c = min(e.len, s + w); s += w;
      if (c - a < .15) continue;
      const base = lean * (y1 - y - h / 2), hex = tones[Math.floor(R() * tones.length)], j0 = () => (R() - .5) * .24 * size;
      const ring = [[a + .03, y + .03], [c - .03, y + .03 + j0() * .4], [c - .03 + j0() * .2, y + h - .02 + (j === rows - 1 ? j0() : 0)], [a + .03 - j0() * .2, y + h - .02 + (j === rows - 1 ? j0() : 0)]];
      const mid = ring.map(([u, v]) => [u + ((a + c) / 2 - u) * .35 + j0(), v + (y + h / 2 - v) * .35 + j0()]), d = base + .16 + R() * .16;
      ring.forEach((p, k) => { const q = (k + 1) % 4; b.pushQuad(0, e.P(...p, base), e.P(...ring[q], base), e.P(...mid[q], d), e.P(...mid[k], d), hex); });
      b.pushQuad(0, ...mid.map(m => e.P(...m, d)), hex);
    }
  }
}
// Level yard: a flat top with its earth sides down to `deep`.
export function yard(b, P, y, deep, hex, side = '#6f6656') {
  flat(b, P, y, hex);
  P.forEach((p, i) => { const e = plane(p, P[(i + 1) % P.length]); e.quad(b, 0, e.len, -deep, y, 0, side); });
}
// Steps falling along the direction ry (0 is +z) from the top edge at (x, z).
export function flight(b, x, z, w, y1, y0, { n = max(1, round((y1 - y0) / .17)), tread = .32, hex = '#a9a497', dark = '#8b867a', ry = 0, deep = 1.5 } = {}) {
  const c = cos(ry), s = sin(ry), P = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c], h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y1 - h * (i + 1), v = i * tread, t = v + tread, lo = i === n - 1 ? y - deep : y - h;
    b.pushQuad(0, P(-w / 2, y, t), P(w / 2, y, t), P(w / 2, y, v), P(-w / 2, y, v), hex);
    b.pushQuad(0, P(-w / 2, y, v), P(w / 2, y, v), P(w / 2, y + h, v), P(-w / 2, y + h, v), dark);
    b.pushQuad(0, P(-w / 2, lo, t), P(w / 2, lo, t), P(w / 2, y, t), P(-w / 2, y, t), dark);
    for (const k of [-1, 1]) { const q = [P(k * w / 2, y0 - deep, v), P(k * w / 2, y0 - deep, t), P(k * w / 2, y, t), P(k * w / 2, y, v)]; b.pushQuad(0, ...(k < 0 ? q : q.reverse()), dark); }
  }
  return P(0, y0, n * tread);
}

// Robed figure facing +z, h tall. sash paints a band down the front, arms 'wide' opens them, 'prayer' folds them.
export function statue(b, x, y, z, h, { hex = '#ece9e1', sash = null, arms = 'prayer' } = {}) {
  const k = h / 1.7, R = [[.27, 0], [.25, .3], [.2, .8], [.21, 1.05], [.23, 1.28], [.17, 1.4], [.09, 1.46], [.115, 1.54], [.12, 1.62], [.07, 1.7], [.001, 1.72]].map(([r, v]) => [r * k, y + v * k]);
  lathe(b, x, z, R, hex, { sides: 12, sz: .8 });
  const arm = (pts, r) => tube(b, pts.map(([u, v, w]) => [x + u * k, y + v * k, z + w * k]), r * k, hex, { sides: 6 });
  for (const s of [-1, 1]) {
    if (arms === 'prayer') { arm([[s * .19, 1.33, .02], [s * .23, 1.08, .06], [s * .02, 1.2, .24]], .065); continue; }
    arm([[s * .12, 1.36, 0], [s * .5, 1.38, .02], [s * .92, 1.52, .05]], .06);
    for (const f of [1, -1]) { const q = [[.1, .95, .1], [.5, 1.1, .04], [.78, 1.42, .04], [.12, 1.4, .1]].map(([u, v, w]) => [x + s * u * k, y + v * k, z + f * w * k]); b.pushQuad(0, ...(s * f > 0 ? q : q.reverse()), hex); }
  }
  if (sash) for (let i = 0; i < 4; i++) { const y0 = y + (.15 + i * .22) * k, y1 = y0 + .22 * k, r = v => (v < .8 ? .255 - v * .07 : .21) * .83 * k; b.pushQuad(0, [x - .07 * k, y0, z + r(.15 + i * .22) + .015], [x + .07 * k, y0, z + r(.15 + i * .22) + .015], [x + .05 * k, y1, z + r(.37 + i * .22) + .015], [x - .05 * k, y1, z + r(.37 + i * .22) + .015], sash); }
}
export function shrub(b, x, y, z, r, h, seed, hex = '#4d6b3a') {
  addBlob(b, { x, y: y + h * .45, z, rx: r, ry: h * .58, rz: r, hex, shadeHex: '#33492a', sunHex: '#6b8a4c', jit: .14, sub: 1, seed });
}
// Yard lamp, lit at night.
export function lamp(b, x, y, z, h = 3.2) {
  lathe(b, x, z, [[.13, y - .4], [.13, y + .25], [.05, y + .35], [.045, y + h]], '#3a3d3c', { sides: 6 });
  lathe(b, x, z, [[.08, y + h], [.17, y + h + .12], [.17, y + h + .26], [.06, y + h + .4]], '#efe6cd', { sides: 8, bucket: 2 });
}
