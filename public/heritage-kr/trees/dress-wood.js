// Wooden things under a village tree: the low platform people rest on in summer (pyeongsang) and a fence of round posts.
import { hash, tint } from '../../nature/kit.js';
import { dir } from './skin.js';
const { PI, cos, sin, max, min, round } = Math;
const DECK = [.6, .46, .3], POST = [.46, .34, .23];

/** Platform centred at local (u, v), its long side along yaw. */
export function deck({ near, out, x, y, z, ground, seed }, u, v, yaw) {
  const long = 2.4, deep = 1.7, c = cos(yaw), s = sin(yaw), at = (a, b) => [u + c * a + s * b, v - s * a + c * b];
  const feet = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * (long / 2 - .12), b * (deep / 2 - .12))), g = feet.map(p => ground(...p)), top = max(...g, ground(u, v)) + .42;
  const oy = y + top;
  near.at(x + u, oy, z + v, yaw);
  for (let i = 0; i < 6; i++) near.box(0, -.05, (i - 2.5) * deep / 6, long, .05, deep / 6 - .015, tint(DECK, .85 + .25 * hash(seed, i, 271)));
  for (const e of [-1, 1]) { near.box(0, -.15, e * (deep / 2 - .06), long - .06, .1, .06, tint(DECK, .72), { bottom: true }); near.box(e * (long / 2 - .06), -.15, 0, .06, .1, deep - .12, tint(DECK, .72), { bottom: true }); }
  near.at(x, y, z);
  feet.forEach((p, i) => near.box(p[0], g[i] - .2, p[1], .1, top - .06 - g[i] + .2, .1, tint(DECK, .65), { yaw }));
  for (const a of [-.75, 0, .75]) for (const b of [-.4, .4]) { const [px, pz] = at(a, b); out.solid(x + px, z + pz, .42, oy); }
}

/** Post and rail fence at radius q, stepping with the ground; open towards angle `gate` and where something else stands. Generator. */
export function* fence({ near, out, plot, x, y, z, ground, seed }, q, gate) {
  const n = max(9, min(12, round(2 * PI * q / 1.8))), posts = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = dir(gate + (i + .5) / n * 2 * PI), px = u * q, pz = v * q;
    yield; posts.push(plot.free(x + px, z + pz, .15) ? [px, ground(px, pz), pz] : null);
  }
  posts.forEach((p, i) => {
    if (!p) return;
    near.bar([p[0], p[1] - .3, p[2]], [p[0], p[1] + .95, p[2]], .06, .055, 4, tint(POST, .85 + .3 * hash(seed, i, 272)), 1);
    out.solid(x + p[0], z + p[2], .14, y + p[1] + .95);
    const o = posts[i + 1]; if (!o) return; // none after the last post: the way in
    for (const h of [.4, .78]) near.bar([p[0], p[1] + h, p[2]], [o[0], o[1] + h, o[2]], .038, .038, 3, tint(POST, 1.08));
    for (const t of [.25, .5, .75]) out.solid(x + p[0] + (o[0] - p[0]) * t, z + p[2] + (o[2] - p[2]) * t, .14, y + p[1] + .85);
  });
}
