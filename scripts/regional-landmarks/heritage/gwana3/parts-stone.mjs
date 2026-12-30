// Stone work that the other groups lack: praise stones with carved caps, stepping stones before porches, the broken face of a town wall.
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { floor, quad } from './parts-site.mjs';

/** Outline drawn as a slab of thickness t round the plane z 0 of f: the front, the back and the edge. */
function plate(f, P, t, hex) {
  const c = f.v(hex, 0.05), lo = c.map(v => v * 0.78);
  f.poly(P.map(([x, y]) => [x, y, t / 2]), c); f.poly(P.map(([x, y]) => [x, y, -t / 2]).reverse(), lo);
  P.forEach(([x, y], i) => { const [a, b] = P[(i + 1) % P.length]; f.poly([[x, y, t / 2], [x, y, -t / 2], [a, b, -t / 2], [a, b, t / 2]], lo); });
}

/** Tall inscribed stone on a flat base. cap: 'dragons' (square, a creature on either side of the middle), 'shell' (ribbed dome with curls) or 'scroll' (arched with curls). */
export function crownedStele(k, x, z, y, { h = 2, cap = 'scroll', hex = '#a99c88', turn = Math.PI } = {}) {
  const f = k.at(x, z, turn, y), w = 0.3 + h * 0.06, t = 0.2, top = h * 0.8, dark = f.v(hex, 0).map(v => v * 0.55);
  f.box(-w * 1.5, w * 1.5, -0.6, 0.12, -0.42, 0.42, '#b9b6ab', { low: 0.8 });
  f.box(-w, w, 0.12, top, -t, t, hex, { skip: 'tb', low: 0.85 });
  for (let i = 0; i < 6; i++) { const v = top - 0.24 - i * (top - 0.6) / 6; quad(f, -0.045, 0.045, v - 0.045, v + 0.035, t + 0.006, dark); quad(f, -0.075, 0.075, v, v + 0.014, t + 0.01, dark); }
  const W = w * 1.42, H = h - top, g = f.at(0, 0, 0, top);
  if (cap === 'dragons') {
    g.box(-W, W, 0, H, -0.27, 0.27, hex, { low: 0.8 });
    for (const q of [-1, 1]) for (const s of [0, Math.PI]) { const e = g.at(0, 0, s); for (let i = 0; i < 3; i++) e.beam([q * W * (0.2 + 0.26 * i), H * (0.3 + 0.35 * (i % 2)), 0.29], [q * W * (0.44 + 0.24 * i), H * (0.65 - 0.35 * (i % 2)), 0.29], 0.07, 0.08, hex, { ends: 'both', under: false, back: false }); }
  } else {
    const arch = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * i / 6; return [W * 0.86 * Math.cos(a), H * (0.18 + 0.82 * Math.sin(a))]; });
    plate(g, [[-W * 0.86, 0], [W * 0.86, 0], ...arch], 0.5, hex);
    for (const q of [-1, 1]) for (const [r, d] of [[0.13, 0.31], [0.06, 0.34]]) plate(g.at(q * W * 0.86, 0), Array.from({ length: 6 }, (_, i) => [r * Math.cos(i * Math.PI / 3), 0.13 + r * Math.sin(i * Math.PI / 3)]), 2 * d, hex);
    if (cap === 'shell') for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; for (const q of [0, Math.PI]) g.at(0, 0, q).beam([0, H * 0.2, 0.26], [W * 0.78 * Math.cos(a), H * (0.18 + 0.76 * Math.sin(a)), 0.26], 0.045, 0.04, dark, { ends: '', under: false }); }
  }
  g.cyl(0, 0, H - 0.04, H + 0.1, 0.13, 0.11, 7, hex); g.cyl(0, 0, H + 0.1, H + 0.24, 0.11, 0.02, 7, hex, { cap: true });
}

/** Flat stones to step up from, their middles at xs on the line z. */
export const stepStones = (k, xs, z, y, { w = 1.3, d = 0.45, h = 0.18, hex = '#b3a68c' } = {}) => xs.forEach(x => k.box(x - w / 2 * (0.9 + 0.2 * k.rng()), x + w / 2 * (0.9 + 0.2 * k.rng()), y - 0.1, y + h, z - d / 2, z + d / 2, hex, { amt: 0.14, low: 0.75 }));

/** Piece of a town wall: field stones on the front and the exposed ends, earth on top that falls to the rear. ground(x, z), all in the frame of f; tops: height at x0 and x1. */
export function rampart(f, x0, x1, { front = 0, back = -3, tops = [2.6, 2.6], ends = 'ew', size = 0.62, row = 0.34, hex = '#8a7a66', top = '#7d7a50', seg = 3, ...o } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / seg)), T = x => tops[0] + (tops[1] - tops[0]) * (x - x0) / (x1 - x0);
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, y = T((a + b) / 2);
    stoneFace(f, a, b, 0, y, front, { size, row, hex, amt: 0.3, deep: 3, ...o }); floor(f, a, b, back, front, y, top); quad(f.at(a + b, 0, Math.PI), a, b, -3, y, -back, '#77705f');
  }
  if (ends.includes('e')) stoneFace(f.at(x1, 0, Math.PI / 2), -front, -back, 0, T(x1), 0, { size, row, hex, amt: 0.3, deep: 3, ...o });
  if (ends.includes('w')) stoneFace(f.at(x0, 0, -Math.PI / 2), back, front, 0, T(x0), 0, { size, row, hex, amt: 0.3, deep: 3, ...o });
}

/** Square pond behind a wall of the caller at z0: three sides of dressed stone with a flat rim, water level with weed on it. */
export function squarePond(k, x0, x1, z0, z1, { water, rim, hex = '#5c6a3c', stone = '#c7c2b6', weed = [], patches = 26 }) {
  k.poly([[x0, water, z1], [x1, water, z1], [x1, water, z0], [x0, water, z0]], hex);
  for (let i = 0; i < patches && weed.length; i++) {
    const r = 0.7 + 1.1 * k.rng(), x = x0 + r + (x1 - x0 - 2 * r) * k.rng(), z = z0 + r + (z1 - z0 - 2 * r) * k.rng(), t = k.rng() * 6;
    k.poly(Array.from({ length: 6 }, (_, j) => { const q = r * (0.7 + 0.3 * k.rng()); return [x + q * Math.sin(t + j * Math.PI / 3), water + 0.012 + i * 0.0015, z + q * Math.cos(t + j * Math.PI / 3)]; }), k.v(weed[i % weed.length], 0.1));
  }
  for (const [x, z, turn, L] of [[x0, (z0 + z1) / 2, Math.PI / 2, z1 - z0], [(x0 + x1) / 2, z1, Math.PI, x1 - x0], [x1, (z0 + z1) / 2, -Math.PI / 2, z1 - z0]]) {
    const f = k.at(x, z, turn); // looks at the water
    stoneFace(f, -L / 2, L / 2, water - 0.05, rim, 0, { size: 1.5, row: 0.3, dressed: true, hex: stone, deep: 0.3, amt: 0.08 });
    floor(f, -L / 2 - 0.4, L / 2 + (turn === Math.PI ? 0.4 : 0), -0.4, 0, rim, stone); quad(f.at(0, -0.4, Math.PI), -L / 2 - 0.4, L / 2 + 0.4, -3, rim, 0, stone);
  }
}

/** Free standing chimney of laid roof tiles that narrows upwards, openings under a small tiled cap. */
export function tileChimney(k, x, z, y, { w = 1, h = 2.5, hex = '#a88f74', joint = '#d2bd9c', row = 0.13, cap = '#4b5054' } = {}) {
  const n = Math.round(h / row), half = v => w / 2 * (1 - 0.24 * v / h), f = k.at(x, z, 0, y);
  for (let s = 0; s < 4; s++) {
    const g = f.at(0, 0, s * Math.PI / 2), H = half(h); g.poly([[-half(0), 0, half(0)], [half(0), 0, half(0)], [H, h, H], [-H, h, H]], joint); quad(g, -half(0), half(0), -1, 0, half(0), '#6d665b');
    for (let i = 0; i < n; i++) { const v = row * i, a = half(v), b = half(v + row * 0.6), o = 0.025, c = g.v(hex, 0.16); g.poly([[-a, v, a + o], [a, v, a + o], [b, v + row * 0.6, b + o], [-b, v + row * 0.6, b + o]], c); }
    quad(g, -H * 0.4, H * 0.4, h - 0.42, h - 0.16, H + 0.035, '#211c18');
    g.poly([[-H - 0.16, h, H + 0.16], [H + 0.16, h, H + 0.16], [0.05, h + 0.34, 0.05], [-0.05, h + 0.34, 0.05]], cap); quad(g, -H - 0.16, H + 0.16, h - 0.08, h, H + 0.16, '#c9c2b2');
  }
  f.cyl(0, 0, h + 0.3, h + 0.5, 0.09, 0.03, 6, cap, { cap: true });
}
