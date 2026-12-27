// What lies on top of the arches: paving, long edge stones, the ends of the cross beams that carry them, and earth ramps to the banks.
// deck(x) is the walking surface; x runs along the bridge, w is the full width.
import { lerp, range } from '../works/parts-site.mjs';

const { max, min, round } = Math;
const pick = (k, list) => list[k.rng() * list.length | 0];

/** Paving slabs in rows between z0 and z1 over a darker bed. rows: number along z, len: length of a slab along x. */
export function paving(k, x0, x1, z0, z1, deck, { tones, bed = '#6f6a5f', rows = 4, len = 1.2, gap = .03, wild = .4, broken = 0 }) {
  const n = max(1, round((x1 - x0) / .9));
  for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n); k.poly([[a, deck(a) - .035, z1], [c, deck(c) - .035, z1], [c, deck(c) - .035, z0], [a, deck(a) - .035, z0]], bed); }
  for (let r = 0; r < rows; r++) {
    const a = lerp(z0, z1, r / rows) + gap / 2, c = lerp(z0, z1, (r + 1) / rows) - gap / 2;
    for (let x = x0 - len * k.rng() * .8; x < x1;) {
      const w = len * (1 - wild / 2 + wild * k.rng()), p = max(x0, x) + gap / 2, q = min(x1, x + w) - gap / 2, y = v => deck(v) - .012 * k.rng(); x += w;
      if (q - p < .12 || k.rng() < broken) continue;
      k.poly([[p, y(p), c], [q, y(q), c], [q, y(q), a], [p, y(p), a]], k.v(pick(k, tones), .09));
    }
  }
}

/** Rows of rough flat stones set in earth, for decks topped with clay or natural stones. */
export function trodden(k, x0, x1, z0, z1, deck, { earth = '#8d7f66', tones, stone = .5, cover = .5 }) {
  const n = max(2, round((x1 - x0) / .8)), m = 4, y = (x, z) => deck(x) - .02 - .05 * k.rng() * (z > z0 && z < z1);
  const H = range(n + 1, i => range(m + 1, j => y(lerp(x0, x1, i / n), lerp(z0, z1, j / m)))), P = (i, j) => [lerp(x0, x1, i / n), H[i][j], lerp(z0, z1, j / m)];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.poly([P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], k.v(earth, .1));
  for (let q = 0, all = (x1 - x0) * (z1 - z0) / stone ** 2 * cover; q < all; q++) {
    const r = stone * (.35 + .35 * k.rng()), x = lerp(x0 + r, x1 - r, k.rng()), z = lerp(z0 + r, z1 - r, k.rng()), s = k.rng() * 6;
    k.poly(range(6, i => { const a = s - i / 6 * 6.283, d = r * (.75 + .3 * k.rng()); return [x + d * Math.cos(a), deck(x + d * Math.cos(a)) + .012, z + d * Math.sin(a)]; }), k.v(pick(k, tones), .1));
  }
}

/** Long stones along both edges. up: how far they stand over the deck, out: beyond the wall face, joints: their x positions. */
export function edging(k, joints, w, deck, { tones, t = .42, h = .36, up = .14, out = .1, gap = .02, sides = [-1, 1] }) {
  for (const s of sides) for (let i = 0; i + 1 < joints.length; i++) {
    const a = joints[i] + gap / 2, c = joints[i + 1] - gap / 2, z = s * (w / 2 + out - t / 2), y = x => deck(x) + up - h / 2;
    k.beam([a, y(a), z], [c, y(c), z], t, h * (.95 + .08 * k.rng()), pick(k, tones), { ends: 'both' });
  }
}

/** Ends of the cross beams under the edge stones. */
export function beamEnds(k, xs, w, deck, { tones, drop = .24, size = .4, out = .32 }) {
  for (const x of xs) for (const s of [-1, 1]) {
    const y = deck(x) - drop, z = s * w / 2, e = out * (.8 + .4 * k.rng()), h = size * (.9 + .2 * k.rng());
    k.box(x - size / 2, x + size / 2, y - h, y, min(z, z + s * e), max(z, z + s * e), pick(k, tones), { skip: s > 0 ? 'n' : 's', amt: .08 });
  }
}

/** Earth or paved ramp between x0 and x1, sides down to y deep. top(x) is its surface. */
export function ramp(k, x0, x1, w, top, { hex = '#8c806a', side = hex, deep = -4, n = 3, ends = '', w1 = w } = {}) {
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), p = lerp(w, w1, i / n) / 2, q = lerp(w, w1, (i + 1) / n) / 2;
    k.poly([[a, top(a), p], [c, top(c), q], [c, top(c), -q], [a, top(a), -p]], k.v(hex, .06));
    k.poly([[a, deep, p], [c, deep, q], [c, top(c), q], [a, top(a), p]], side); k.poly([[c, deep, -q], [a, deep, -p], [a, top(a), -p], [c, top(c), -q]], side);
  }
  const v = w / 2, u = w1 / 2;
  if (ends.includes('a')) k.poly([[x0, deep, -v], [x0, deep, v], [x0, top(x0), v], [x0, top(x0), -v]], side);
  if (ends.includes('b')) k.poly([[x1, deep, u], [x1, deep, -u], [x1, top(x1), -u], [x1, top(x1), u]], side);
}
