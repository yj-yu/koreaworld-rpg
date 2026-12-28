// Pieces that several of the works are made of: walled tanks, water, rails, silos, heaps, the fence round a yard and its gate. Metres, in the frame of sculpt().
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, STEEL, panel } from '../field/parts.js';

export { CONCRETE, DARK, GLASS, STEEL, panel };
const { PI, ceil, cos, hypot, max, sin } = Math;
export const RAIL = [.78, .79, .77];
export const PIPE = [.24, .4, .58];

/** Level sheet with its middle at x, z */
export const sheet = (S, x, y, z, w, d, col) => S.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], col);

/** Four walls of an open tank, `thick` metres, from the footing to `top` */
export function walls(S, x, z, w, d, thick, drop, top, col) {
  const cap = tint(col, 1.08);
  for (const e of [-1, 1]) {
    S.box(x, -drop, z + e * (d - thick) / 2, w, drop + top, thick, col, { top: cap });
    S.box(x + e * (w - thick) / 2, -drop, z, thick, drop + top, d - 2 * thick, col, { top: cap });
  }
}

/** Handrail along a line of points [x, y, z] (y: what it stands on) */
export function rail(S, P, step = 3, col = RAIL) {
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    for (const up of [.55, 1.05]) S.bar([a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]], .03, .03, 3, col);
    const n = max(1, ceil(hypot(b[0] - a[0], b[2] - a[2]) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const [x, y, z] = a.map((v, j) => v + (b[j] - v) * k / n);
      S.bar([x, y, z], [x, y + 1.05, z], .03, .03, 3, col);
    }
  }
}
/** Rail round a rectangle */
export const railRound = (S, x, y, z, w, d, step) => rail(S, [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => [x + i * w / 2, y, z + j * d / 2]), step);

/** Ladder up a wall that looks along +z */
export function ladder(S, x, z, y0, y1, col = STEEL) {
  for (const e of [-.22, .22]) S.bar([x + e, y0, z], [x + e, y1, z], .025, .025, 3, col);
  for (let y = y0 + .4; y < y1; y += .6) S.bar([x - .22, y, z], [x + .22, y, z], .02, .02, 3, col);
}

/** Silo on four legs with a cone below and a flat cone above: r, foot of the body, top of the body */
export function silo(far, near, x, z, r, y0, y1, drop, col, sides = 12) {
  far.bar([x, y0, z], [x, y1, z], r, r, sides, col);
  far.bar([x, y1, z], [x, y1 + r * .35, z], r, r * .2, sides, tint(col, 1.05), 1);
  far.bar([x, y0 - r * 1.3, z], [x, y0, z], r * .18, r, sides, tint(col, .86));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.box(x + a * r * .72, -drop, z + b * r * .72, .24, drop + y0 + .3, .24, STEEL);
  for (let y = y0 + 1.6; y < y1; y += 2) near.bar([x, y, z], [x, y + .08, z], r + .03, r + .03, sides, tint(col, .84));
  ladder(near, x, z + r + .1, .4, y1);
}

/** Loose material in a heap of w by d with a rounded crest, sloping at about 35 degrees */
export function heap(S, x, z, w, d, h, col, seed, y = 0) {
  const nu = 6;
  const nv = 4;
  const at = (i, j) => {
    const a = i / nu * 2 - 1;
    const b = j / nv * 2 - 1;
    const edge = i === 0 || j === 0 || i === nu || j === nv;
    const up = edge ? 0 : h * (1 - max(Math.abs(a), Math.abs(b)) ** 1.6) * (.85 + .3 * hash(seed, i, j));
    return [x + a * w / 2, y + up, z + b * d / 2];
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) S.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), tint(col, .92 + .16 * hash(seed, i, j + 9)));
}

/** Plain building of plastered block with a flat roof, a band of windows on its long sides and a door in front */
export function block(far, near, w, d, h, drop, col, { trim = [.36, .44, .5], door = 0, wide = 1.8, sill = 1.1, band = 1.2 } = {}) {
  far.box(0, -drop, 0, w, drop + h, d, col);
  far.box(0, h, 0, w + .3, .35, d + .3, tint(col, .82), { bottom: true, top: [.5, .51, .5] });
  panel(far, 0, d / 2 + .05, door, 0, wide, 2.3, trim);
  const bays = max(1, Math.floor(w / 3.4));
  for (let k = 0; k < bays; k++) {
    const u = ((k + .5) / bays - .5) * w;
    if (Math.abs(u - door) > wide / 2 + 1.1) panel(far, 0, d / 2 + .05, u, sill, 2, band, GLASS);
    panel(far, 2, d / 2 + .05, u, sill, 2, band, GLASS);
    for (const side of [0, 2]) if (side || Math.abs(u - door) > wide / 2 + 1.1) panel(near, side, d / 2 + .09, u, sill, .07, band, RAIL);
  }
  for (const side of [0, 1, 2, 3]) panel(near, side, (side % 2 ? w : d) / 2 + .045, 0, 0, side % 2 ? d : w, .3, tint(col, .7));
  near.box(door, 2.5, d / 2 + .5, wide + .6, .1, 1, tint(col, .8), { bottom: true });
}

const POST = 4;
/** Fence along u, following the ground. gap: [from, to], the part left open for the gate */
export function* fence(h, { w, gap }, env) {
  const { f, y, far, near } = h;
  const n = Math.round(w / POST);
  const P = [];
  for (let k = 0; k <= n; k++) {
    const u = (k / n - .5) * w;
    const [x, z] = f.at(u, 0);
    P.push({ u, g: env.H(x, z) - y, ok: env.free(x, z, .25) });
    if (k % 6 === 5) yield;
  }
  const mesh = [.36, .5, .42];
  for (let k = 0; k <= n; k++) {
    const p = P[k];
    const inGap = gap && p.u > gap[0] - .1 && p.u < gap[1] + .1;
    if (p.ok && !inGap) far.bar([p.u, p.g - .3, 0], [p.u, p.g + 1.85, 0], .05, .05, 3, mesh);
    const q = P[k + 1];
    if (!q || !p.ok || !q.ok || gap && q.u > gap[0] && p.u < gap[1]) continue;
    for (const up of [1.72, .9, .08]) (up > 1 ? far : near).quad([p.u, p.g + up, 0], [q.u, q.g + up, 0], [q.u, q.g + up + .05, 0], [p.u, p.g + up + .05, 0], mesh).quad([q.u, q.g + up, 0], [p.u, p.g + up, 0], [p.u, p.g + up + .05, 0], [q.u, q.g + up + .05, 0], mesh);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const at = [p.u + (q.u - p.u) * t, p.g + (q.g - p.g) * t];
      for (const e of [-.02, .02]) near.quad([at[0] - e, at[1] + .05, 0], [at[0] + e, at[1] + .05, 0], [at[0] + e, at[1] + 1.75, 0], [at[0] - e, at[1] + 1.75, 0], mesh);
    }
    h.block((p.u + q.u) / 2, 0, q.u - p.u, .12, max(p.g, q.g) + 1.8);
  }
}

/** Gate posts with the name on the left one and a sliding gate drawn half open */
export function* gate(h, { w, sign }, env) {
  const { f, y, far, near } = h;
  if (!env.free(...f.at(-w / 2, 0), .6) || !env.free(...f.at(w / 2, 0), .6)) return;
  const g = [-w / 2, w / 2].map(u => env.H(...f.at(u, 0)) - y);
  const stone = [.74, .72, .67];
  const wide = 2.9;
  far.box(-w / 2 - wide / 2 + .3, g[0] - .4, 0, wide, 2.1, .4, stone, { top: tint(stone, .85) });
  far.box(w / 2, g[1] - .4, 0, .5, 2.5, .5, stone, { top: tint(stone, .85) });
  h.text(sign, -w / 2 - wide / 2 + .3, .26, wide / 2 - .2, g[0] + .85, .5, [.13, .2, .3]);
  h.block(-w / 2 - wide / 2 + .3, 0, wide, .4, g[0] + 1.7);
  h.block(w / 2, 0, .5, .5, g[1] + 2.1);
  yield;
  for (const up of [.15, .8, 1.35]) far.box(w / 4, g[1] + up, -.45, w / 2, .06, .06, RAIL, { bottom: true });
  for (let k = 0; k <= 10; k++) near.bar([w / 2 * k / 10, g[1] + .15, -.45], [w / 2 * k / 10, g[1] + 1.4, -.45], .02, .02, 3, RAIL);
}
/** Points of a circle, n of them, as [x, z] */
export const circle = (r, n) => Array.from({ length: n + 1 }, (_, i) => [r * sin(i / n * 2 * PI), r * cos(i / n * 2 * PI)]);
