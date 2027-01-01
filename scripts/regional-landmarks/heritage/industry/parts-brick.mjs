// Brickwork of railway buildings: bonded faces with varied tones round openings, dressed stone blocks on arches, corbel tables, scars.
// Frames are Kit frames with the wall at z 0. Outlines come from ../churches-east/parts-walls.mjs.
import { both, spans } from '../churches-east/parts-walls.mjs';
import { range } from '../works/parts-site.mjs';

const { PI, cos, max, min, round, sin } = Math;
export const RED = ['#7f473a', '#864c3e', '#794238', '#8b5142', '#7e493d', '#744037'];

/** Bond of stretches of brick, a few courses high (h) and w long, over the outline P and round its holes, a hair in front of the wall. */
export function bond(f, P, holes = [], { h = .3, w = .9, tones = RED, d = .008, amt = .05, joint = 0, line = '#b09a88' } = {}) {
  const ys = P.map(p => p[1]), lo = min(...ys), n = max(1, round((max(...ys) - lo) / h)), H = (max(...ys) - lo) / n;
  range(n, r => {
    const y = lo + r * H, y2 = y + H, S = both(spans(P, y + .01, holes), spans(P, y2 - .01, holes));
    for (const [a, b] of S) for (let u = a, e; u < b - .01; u = e) { e = min(b, u + w * (u === a && r % 2 ? .5 : 1) * (.75 + .5 * f.rng())); if (b - e < w * .3) e = b; const c = f.v(tones[f.rng() * tones.length | 0], amt); f.poly([[u, y, d], [e, y, d], [e, y2, d], [u, y2, d]], c); }
    if (joint) for (const [a, b] of S) f.poly([[a, y - joint / 2, d + .004], [b, y - joint / 2, d + .004], [b, y + joint / 2, d + .004], [a, y + joint / 2, d + .004]], line);
  });
}

/** Ring of headers over a round or flattened arch around u with its springing at y: half width a, rise c, ring t wide. */
export function ringArch(f, u, y, a, c, { t = .38, n = 18, d = .03, tones = RED } = {}) {
  const P = (i, g) => { const q = PI * i / n; return [u + (a + g) * cos(q), y + (c + g) * sin(q)]; };
  range(n, i => { const [p, q, r, s] = [P(i, 0), P(i, t), P(i + 1, t), P(i + 1, 0)], k = f.v(tones[i % 2 ? 1 : 4], .1); f.poly([p, q, r, s].map(v => [...v, d]), k); f.poly([[...q, d], [...q, 0], [...r, 0], [...r, d]], k.map(v => v * .7)); });
}

/** Dressed blocks [x, y, w, h] standing d out of the wall. */
export const dressed = (f, blocks, { d = .05, hex = '#c9c1b0' } = {}) => { for (const [x, y, w, h] of blocks) f.box(x - w / 2, x + w / 2, y, y + h, 0, d, hex, { skip: 'n', amt: .05 }); };

/** Corbel table under an eave: stepped courses and a row of blocks. */
export function corbels(f, x0, x1, y, { step = .5, tones = RED } = {}) {
  f.box(x0, x1, y - .12, y, 0, .2, tones[0], { skip: 'nb' }); f.box(x0, x1, y - .24, y - .12, 0, .12, tones[3], { skip: 'nb' });
  const n = round((x1 - x0) / step); range(n, i => { const x = x0 + (i + .5) * (x1 - x0) / n; f.box(x - step * .22, x + step * .22, y - .42, y - .24, 0, .1, tones[(i % 3) + 1], { skip: 'nbt' }); });
}

/** Scars of bullets: dark pits with a pale rim of broken brick, scattered over x0..x1, y0..y1 outside the holes. */
export function scars(f, x0, x1, y0, y1, count, holes = []) {
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * f.rng(), y = y0 + (y1 - y0) * f.rng(), r = .03 + .035 * f.rng(); if (holes.some(h => x > h[0] - .1 && x < h[1] + .1 && y > h[2] - .1 && y < h[3] + .1)) continue;
    for (const [q, z, c] of [[r * 1.5, .016, '#a87763'], [r, .02, '#4a2a24']]) f.poly(range(4, j => [x + q * cos(j * PI / 2 + i), y + q * sin(j * PI / 2 + i), z]), c);
  }
}
