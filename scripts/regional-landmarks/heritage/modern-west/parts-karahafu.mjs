// The curved karahafu porch roof of the Mokpo temple: sheet metal over a cusped curve, its thick bargeboard, and the yard trees.
import { addStrut, jitter, shade } from '../../../lib/honam-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';

const steps = (half, n) => Array.from({ length: n + 1 }, (_, i) => -half + 2 * half * i / n);

// Roof skin y = curve(x) from z0 to z1 in strips with raised seams; rust spreads unevenly over the patina.
export function curvedRoof(b, curve, half, z0, z1, { hex, rust, under, n = 24, thick = .16 }) {
  const X = steps(half, n), m = 4;
  for (let i = 0; i < n; i++) {
    const [a, c] = [X[i], X[i + 1]], ya = curve(a), yc = curve(c);
    for (let j = 0; j < m; j++) {
      const p = z0 + (z1 - z0) * j / m, q = z0 + (z1 - z0) * (j + 1) / m, worn = b.rng() < .3 + .35 * Math.sin(i * .55 + j) ** 2;
      b.pushQuad(0, [a, ya, q], [c, yc, q], [c, yc, p], [a, ya, p], jitter(b, worn ? rust : hex, .12));
    }
    b.pushQuad(0, [a, ya - thick, z0], [c, yc - thick, z0], [c, yc - thick, z1], [a, ya - thick, z1], under);
    if (i % 2 === 0) addStrut(b, [a, ya + .02, z0], [a, ya + .02, z1], .035, shade(hex, .85));
  }
  for (const x of [-half, half]) addStrut(b, [x, curve(x) - thick / 2, z0], [x, curve(x) - thick / 2, z1], thick * .6, under);
}

// Bargeboard in two layers following the curve, thicker towards the crown, with a carved pendant.
export function bargeboard(b, curve, half, z, hex, n = 24) {
  const X = steps(half, n), depth = x => .42 + .2 * Math.cos(Math.PI * x / half / 2);
  for (const [k, d, tone] of [[1, 0, 1], [.45, .07, 1.35]]) for (let i = 0; i < n; i++) {
    const [a, c] = [X[i], X[i + 1]], ya = curve(a) + .02, yc = curve(c) + .02, za = z + d;
    b.pushQuad(0, [a, ya - depth(a) * k, za], [c, yc - depth(c) * k, za], [c, yc, za], [a, ya, za], shade(hex, tone));
    b.pushQuad(0, [a, ya - depth(a) * k, z - .12], [c, yc - depth(c) * k, z - .12], [c, yc - depth(c) * k, za], [a, ya - depth(a) * k, za], shade(hex, .7));
  }
  const y = curve(0) - .55;
  for (const [u, v, w, h] of [[0, -.3, .16, .45], [-.32, -.12, .2, .2], [.32, -.12, .2, .2]]) b.pushQuad(0, [u - w, y + v, z + .1], [u + w, y + v, z + .1], [u + w * .7, y + v + h, z + .1], [u - w * .7, y + v + h, z + .1], shade(hex, 1.5));
}

// Old yard tree: a leaning trunk that forks into three flat crowns.
export function yardTree(b, x, z, h) {
  const lean = Math.sign(-x) * .5, fork = [x + lean * .6, h * .45, z];
  addStrut(b, [x, -.6, z], fork, .17, 0x4f4034);
  [[lean * 2.2, .95, .2, 1.25], [-lean * 1.8, .82, .5, 1.05], [lean * .4, .72, -1, 1.1]].forEach(([dx, dy, dz, r], i) => {
    addStrut(b, fork, [x + dx, h * dy - .3, z + dz], .09, 0x4f4034);
    addBlob(b, { x: x + dx, y: h * dy, z: z + dz, rx: r, ry: r * .62, rz: r, hex: 0x3e5434, seed: Math.round(x * 3 + i + 40) });
  });
}
