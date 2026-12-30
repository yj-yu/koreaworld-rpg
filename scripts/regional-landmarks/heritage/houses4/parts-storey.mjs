// Storeys of Japanese style timber houses drawn along a plan outline, the shutter boxes beside their windows, and the open balcony.
// An outline lists its corners from the left end of the front to the right and on round the back, so every edge runs left to right
// for someone who stands outside it. On an edge x is measured from its left end.
import { boardedStorey, cornerPosts } from '../civic-west/parts-timber.mjs';

const { atan2, hypot, max, round } = Math;

export const ring = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
/** Kit frame on the edge from p to q with its length L. */
export function edge(k, [ax, az], [bx, bz]) { const f = k.at(ax, az, atan2(az - bz, bx - ax)); f.L = hypot(bx - ax, bz - az); return f; }
export const edges = (k, P) => P.map((p, i) => edge(k, p, P[(i + 1) % P.length]));

/**
 * Boards from y0 to band and plaster from there to y1 on all edges of the outline P. sides[i] lists the openings of edge i
 * (see boardedStorey of civic-west), a null leaves that edge out. bay: distance of the posts. foot: colour of a base down into the ground.
 */
export function storey(k, P, y0, band, y1, sides, { bay = 1.85, foot = null, corner = .18, deep = 3.2, ...look } = {}) {
  const E = edges(k, P);
  E.forEach((f, i) => {
    if (sides[i] === null) return;
    const n = max(1, round(f.L / bay)), posts = Array.from({ length: n - 1 }, (_, j) => f.L * (j + 1) / n);
    boardedStorey(f, 0, f.L, y0, band, y1, { posts, openings: sides[i] ?? [], ...look });
    if (foot) { f.box(-.05, f.L + .05, -deep, y0 - .1, -.2, .06, foot, { skip: 'n' }); f.box(-.06, f.L + .06, y0 - .1, y0 + .04, -.1, .1, look.timber ?? '#2f2a27', { skip: 'n' }); }
  });
  cornerPosts(k, P, y0, y1, look.timber ?? '#2f2a27', corner);
  return E;
}

/** Flat box into which sliding shutters are pushed: upright boards between two rails under a sloping lid. */
export function shutterBox(f, x0, x1, y0, y1, { d = .24, hex = '#4a4038', n = max(3, round((x1 - x0) / .2)) } = {}) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) f.poly([[x0 + i * w + .006, y0, d], [x0 + (i + 1) * w - .006, y0, d], [x0 + (i + 1) * w - .006, y1, d], [x0 + i * w + .006, y1, d]], f.v(hex, .16));
  f.box(x0, x1, y0, y1, 0, d - .01, hex, { skip: 'n', low: .7 });
  for (const y of [y0 + .12, y1 - .16]) f.box(x0 - .02, x1 + .02, y - .04, y + .04, d, d + .03, hex, { skip: 'nb', low: .8 });
  f.poly([[x0 - .06, y1, d + .1], [x1 + .06, y1, d + .1], [x1 + .06, y1 + .1, 0], [x0 - .06, y1 + .1, 0]], f.v(hex, .1).map(v => v * 1.15));
  f.box(x0 - .06, x1 + .06, y1 - .05, y1, 0, d + .1, hex, { skip: 'nt' });
}

/** Balcony on brackets from x0 to x1, d deep, its floor at y: joists, floor, a railing of boards or thin bars. */
export function balcony(f, x0, x1, y, d, { h = .95, wood = '#5a4636', board = null, step = .13 } = {}) {
  f.box(x0, x1, y - .12, y, 0, d, wood, { skip: 'n' }); f.poly([[x0, y - .12, 0], [x1, y - .12, 0], [x1, y - .12, d], [x0, y - .12, d]], f.v(wood).map(v => v * .5));
  const n = max(2, round((x1 - x0) / 1.1));
  for (let i = 0; i <= n; i++) { const x = x0 + .05 + (x1 - x0 - .1) * i / n; f.beam([x, y - .62, .02], [x, y - .14, d * .85], .08, .09, wood, { ends: '' }); f.box(x - .04, x + .04, y, y + h, d - .09, d - .01, wood, { skip: 'b' }); }
  const run = (g, L) => {
    for (const t of board ? [h - .03] : [.1, h - .03]) g.box(0, L, y + t - .035, y + t + .035, -.05, .04, wood, { skip: '' });
    if (board) { const m = round(L / .3); for (let i = 0; i < m; i++) for (const s of [1, -1]) { const a = L * i / m + .01, c = L * (i + 1) / m - .01, P = [[a, y + .02, s * .02], [c, y + .02, s * .02], [c, y + h - .08, s * .02], [a, y + h - .08, s * .02]]; g.poly(s > 0 ? P : P.reverse(), g.v(board, .12)); } }
    else for (let i = 1, m = round(L / step); i < m; i++) { const u = L * i / m; g.box(u - .014, u + .014, y + .1, y + h - .05, -.014, .014, wood, { skip: 'tb' }); }
  };
  run(f.at(x0, d - .05), x1 - x0); run(f.at(x1 - .05, d, Math.PI / 2), d); run(f.at(x0 + .05, 0, -Math.PI / 2), d);
}
