// Dadaepo reed bed walk: the west part of the real timber trail with its three shade decks and the way up to the coast road.
// Course, deck places and the outlines of the shade roofs are read by eye from an aerial view (reference only). Heights follow the terrain model.
import { createLeveled, ribbon, slab, tube, mulberry32 } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';

const { cos, sin, PI, hypot, max, round } = Math;
const WOOD = 0xa08b72, WOOD2 = 0x8d775e, POST = 0x7a664f, ROOF = 0xd6d5cf, GREEN = 0x9fb0a6;
// Origin: middle of the central deck. Points are [x, z, ground] in metres from 35.0485, 128.9617; ground as the game draws it.
const O = [-4.4, -4.1], G0 = .8, UP = .72;
const WEST = [[-75, -64, 6.1], [-62, -59.5, 5.6], [-49, -54.4, 4.85], [-43, -51.8, 4.25]];
const MID = [[-34.5, -48, 4.2], [-24, -44.5, 3.3], [-9, -39.3, 2.8], [5.5, -34.4, 2.6]];
const ROAD = [[5.5, -34.4, 2.6], [13, -32, 2.75], [20.5, -31, 3.15], [27, -33.4, 3.85], [32.7, -37.5, 4.65], [37.5, -42.6, 5.45], [41, -47.7, 6.05], [45.4, -58, 7], [49.8, -69, 8]];
const NORTH = [[5, -33, 2.5], [2.2, -24, 1.85], [-1.2, -13.4, 1.05], [-2.4, -9.2, .84]];
const SOUTH = [[-7.4, .6, .84], [-10, 9, 1.05], [-13.6, 20, .4], [-16, 27.5, .2]];
const EAST = [[1.2, -3, .84], [12, -4.4, 1.7], [18, -4.5, 2.1], [22.5, -3.8, 2.45], [27, -1.4, 2.8], [30.7, 2, 3.1], [34, 7.6, 3.45], [36.8, 13.6, 3.75], [40.4, 18.4, 4.25], [45, 22.5, 4.85]];

/** Even steps along a rounded line. */
function smooth(K, step) {
  const at = (i, f) => { const g = k => K[max(0, Math.min(K.length - 1, k))]; return [0, 1, 2].map(m => { const [a, b, c, e] = [g(i - 1)[m], g(i)[m], g(i + 1)[m], g(i + 2)[m]]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3); }); };
  const fine = []; for (let i = 0; i < K.length - 1; i++) for (let k = 0; k < 24; k++) fine.push(at(i, k / 24)); fine.push(K.at(-1));
  const s = [0]; for (let i = 1; i < fine.length; i++) s.push(s[i - 1] + hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const n = round(s.at(-1) / step), out = []; let j = 0;
  for (let i = 0; i <= n; i++) { const t = s.at(-1) * i / n; while (j < s.length - 2 && s[j + 1] < t) j++; const f = (t - s[j]) / (s[j + 1] - s[j] || 1); out.push(fine[j].map((v, m) => v + (fine[j + 1][m] - v) * f)); }
  return out;
}

export function dadaepo() {
  const L = createLeveled({ matte: { rough: .88, metal: 0 }, seed: 61 }), { b, d } = L, rand = mulberry32(35047);
  const P = ([x, z, g]) => [x - O[0], g - G0 + UP, z - O[1]], all = [];
  const board = i => [WOOD, 0xa9957c, 0x978269][(i * 7 + 3) % 3];
  const walk = (K, w = 1.25, { closed = false, skip = -1 } = {}) => {
    const p = smooth(K, 2.9).map(P), n = p.length - 1, nr = p.map((q, i) => { const a = p[max(0, i - 1)], c = p[Math.min(n, i + 1)], l = hypot(c[0] - a[0], c[2] - a[2]); return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; });
    const q = (i, s, y = 0) => [p[i][0] + nr[i][0] * s, p[i][1] + y, p[i][2] + nr[i][1] * s]; all.push(...p.map((v, i) => [v, nr[i]]));
    for (let i = 0; i < n; i++) {
      b.pushQuad(0, q(i, -w), q(i, w), q(i + 1, w), q(i + 1, -w), board(i), [0, 1, 0]);
      const f = (k, s) => q(i, s, .008).map((v, j) => v + (q(i + 1, s, .008)[j] - v) * k), t = p[i + 1].map((v, j) => v - p[i][j]), l = hypot(t[0], t[2]);
      for (let k = 0; k < 5; k++) ribbon(d, [f(k / 5, -w), f(k / 5, w)], .035, 0x6c5a47, { across: [t[0] / l, t[1] / l, t[2] / l] });
      for (const s of [-1, 1]) {
        ribbon(b, [q(i, s * w, -.12), q(i + 1, s * w, -.12)], .3, WOOD2);
        const o = s * (w - .08); if (s > 0 && i === (skip < 0 ? n - 1 : skip) && skip !== -1) { const e = skip < 0 ? i : i + 1, m = q(e, o), c = q(skip < 0 ? i + 1 : i, o), h = m.map((v, j) => v + (c[j] - v) * .5); for (const [y, hh] of [[1.08, .12], [.62, .08]]) ribbon(b, [[m[0], m[1] + y, m[2]], [h[0], h[1] + y, h[2]]], hh, WOOD); for (const v of [m, h]) ribbon(b, [v, [v[0], v[1] + 1.12, v[2]]], .13, POST, { across: [t[0] / l, 0, t[2] / l] }); continue; }
        ribbon(b, [q(i, o, 1.08), q(i + 1, o, 1.08)], .12, WOOD); d.pushQuad(0, q(i, o - .09, 1.145), q(i, o + .09, 1.145), q(i + 1, o + .09, 1.145), q(i + 1, o - .09, 1.145), 0xb09c82, [0, 1, 0]);
        ribbon(b, [q(i, o, .62), q(i + 1, o, .62)], .08, WOOD2); ribbon(d, [q(i, o, .3), q(i + 1, o, .3)], .08, WOOD2);
        const v = q(i, o); ribbon(b, [[v[0], v[1] - .1, v[2]], [v[0], v[1] + 1.12, v[2]]], .13, POST, { across: [t[0] / l, 0, t[2] / l] }); ribbon(d, [[v[0], v[1], v[2]], [v[0], v[1] + 1.12, v[2]]], .13, POST, { across: [nr[i][0], 0, nr[i][1]] });
        if (i % 2 === 0) tube(b, [[v[0], v[1] - 3.2, v[2]], [v[0], v[1] - .1, v[2]]], .1, POST, { sides: 3 });
      }
    }
    if (closed) for (const y of [.3, .62, 1.08]) ribbon(b, [q(n, -w, y), q(n, w, y)], .1, WOOD);
    return p;
  };
  walk([...WEST].reverse(), 1.25, { closed: true }); walk(MID, 1.25, { skip: -2 }); walk(ROAD, 1.25, { skip: 0 }); walk(NORTH); walk(SOUTH); walk(EAST, 1.25, { closed: true });

  /** Deck of straight sides with rails where wanted, and a flat shade roof with openings on thin splayed posts. */
  const deck = ([cx, cz, g], X, Z, a, open, roof, holes, h, hex, posts) => {
    const y = g - G0 + UP + .02, at = (u, w, yy) => [cx + u * cos(a) - w * sin(a) - O[0], yy, cz + u * sin(a) + w * cos(a) - O[1]], C = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    prism(b, C.map(([u, w]) => { const p = at(u, w, 0); return [p[0], p[2]]; }), y - .32, y, WOOD2, { top: false });
    for (let k = 0; k < 6; k++) { const w0 = -Z + 2 * Z * k / 6, w1 = w0 + 2 * Z / 6; b.pushQuad(0, at(-X, w0, y), at(X, w0, y), at(X, w1, y), at(-X, w1, y), board(k), [0, 1, 0]); for (let m = 0; m < 3; m++) ribbon(d, [at(-X, w0 + m * Z / 9, y + .008), at(X, w0 + m * Z / 9, y + .008)], .03, 0x6c5a47, { across: [-sin(a), 0, cos(a)] }); }
    for (const [u, w] of [[-X, -Z], [0, -Z], [X, -Z], [-X, Z], [0, Z], [X, Z]]) { const p = at(u * .96, w * .96, 0); tube(b, [[p[0], y - 3.4, p[2]], [p[0], y - .3, p[2]]], .13, POST, { sides: 4 }); }
    C.forEach((p, i) => { const q = C[(i + 1) % 4], n = round(hypot(q[0] - p[0], q[1] - p[1]) / 1.6), m = k => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n];
      for (let k = 0; k < n; k++) { const [s, t] = [m(k), m(k + 1)], c = [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2], pc = at(c[0], c[1], 0); if (open.some(([x, z, r]) => hypot(pc[0] + O[0] - x, pc[2] + O[1] - z) < r)) continue;
        for (const [v, hh] of [[1.08, .12], [.62, .08]]) ribbon(b, [at(...s, y + v), at(...t, y + v)], hh, WOOD); ribbon(d, [at(...s, y + .3), at(...t, y + .3)], .08, WOOD2); for (const e of [s, t]) ribbon(b, [at(...e, y), at(...e, y + 1.12)], .13, POST, { across: [cos(a), 0, sin(a)] }); } });
    const R = roof.map(([x, z]) => [x - O[0], z - O[1]]), H = holes.map(([x, z, r, s]) => [[-r, -r * .7], [r, -r * .7], [r, r * .7], [-r, r * .7]].map(([u, w]) => [x - O[0] + u * cos(s) - w * sin(s), z - O[1] + u * sin(s) + w * cos(s)]));
    slab(b, R, y + h + .2, hex, { holes: H }); slab(b, R, y + h, hex, { holes: H, down: true });
    const side = (r, q) => r.forEach((p, i) => { const n = r[(i + 1) % r.length]; q.pushQuad(0, [p[0], y + h, p[1]], [n[0], y + h, n[1]], [n[0], y + h + .2, n[1]], [p[0], y + h + .2, p[1]], hex); }); side(R, b); H.forEach(r => side(r, d));
    for (const [x, z, dx, dz] of posts) for (const s of [0, 1]) tube(b, [[x - O[0], y, z - O[1]], [x + (s ? dx : -dx) - O[0], y + h, z + (s ? dz : -dz) - O[1]]], .07, hex, { sides: 5 });
    // Benches in the shade.
    for (const [x, z, dx, dz] of posts.slice(0, 2)) { const l = hypot(dx, dz), ux = dx / l, uz = dz / l, B = (u, w, yy) => [x - O[0] + ux * u - uz * w, yy, z - O[1] + uz * u + ux * w]; b.pushQuad(0, B(-1.1, .35, y + .45), B(1.1, .35, y + .45), B(1.1, .8, y + .45), B(-1.1, .8, y + .45), 0xb39f85, [0, 1, 0]); for (const w of [.35, .8]) ribbon(b, [B(-1.1, w, y + .41), B(1.1, w, y + .41)], .09, WOOD2); for (const u of [-.9, .9]) ribbon(b, [B(u, .57, y), B(u, .57, y + .42)], .36, WOOD2, { across: [-uz, 0, ux] }); }
  };
  deck([-4.9, -4.9, .82], 6.4, 4.1, .3, [[-2.4, -9.6, 1.6], [-7.4, 1, 1.6], [1.6, -3, 1.6]],
    [[-6.85, -6.85], [-4.9, -6.55], [-3.4, -5.1], [.2, -5.3], [.05, -3.1], [-1.9, .95], [-5.1, -.85], [-4.3, -2.8], [-8.2, -3.4]],
    [[-6.6, -5.9, .42, 1.2], [-4.8, -5.1, .42, .9], [-6.4, -4, .75, .1], [-3.5, -2.1, .5, .8], [-1.1, -4.1, .42, .4], [-2.3, -.6, .4, .8]], 2.8, ROOF, [[-6.6, -4.9, .9, .3], [-2.8, -.9, .6, .5], [-1.2, -3.4, .5, -.7]]);
  deck([-38.8, -49.6, 4.2], 4.4, 3.3, .36, [[-43, -51.8, 2.2], [-34.5, -48, 2.2]],
    [[-37, -51.5], [-35.5, -48.1], [-37.3, -46], [-39.4, -44.9], [-40.7, -45.9], [-40.4, -49.3]],
    [[-37.1, -49.1, .4, 1.2], [-39.2, -48.3, .4, .8], [-38, -47.1, .55, .4], [-39.6, -46.3, .4, .2]], 3.2, GREEN, [[-38, -49.8, .5, .6], [-38.4, -47.2, .8, .3]]);
  deck([-17.2, 32, .1], 4, 4.8, .3, [[-16, 27.5, 1.7]],
    [[-20.4, 31], [-16.8, 30.4], [-13.6, 33.4], [-15.8, 37], [-20, 35.8]],
    [[-18.6, 32.4, .45, .5], [-16, 32.6, .5, .9], [-17.6, 34.8, .5, .2], [-15.6, 35, .4, 1.2]], 3.2, GREEN, [[-18.4, 33.4, .8, .5], [-15.6, 33.6, .5, .8]]);

  // Reeds beside the walk, brown as in winter: loose clumps of thin blades with buff plumes.
  const near = (x, z) => Math.min(...all.map(([p]) => hypot(p[0] - x, p[2] - z)));
  const clump = (q, x, z, y, h) => {
    const hex = [0x8f7250, 0x9c8059, 0x826748, 0xa58a62][rand() * 4 | 0];
    for (let i = 0; i < (q === b ? 4 : 3); i++) { const a = rand() * 2 * PI, t = a + 1.4, r = .5 * rand(), X = x + cos(a) * r, Z = z + sin(a) * r, H = h * (.7 + rand() * .4), lx = cos(a) * .3 + .2, lz = sin(a) * .3 + .1;
      q.pushTri(0, [X - cos(t) * .17, y - .5, Z - sin(t) * .17], [X + lx, y + H, Z + lz], [X + cos(t) * .17, y - .5, Z + sin(t) * .17], hex);
      if (i === 0) q.pushTri(0, [X + lx * .75, y + H * .82, Z + lz * .75], [X + lx + .12, y + H + .42, Z + lz + .05], [X + lx * .9 + .1, y + H * .86, Z + lz * .9 + .07], 0xbfa680); }
  };
  let k = 0; for (const [p, n] of all) for (const s of [-1, 1]) for (let m = 0; m < 3 - (n[0] > .4); m++) {
    const o = s * (2.1 + (m + rand()) * 1.1), f = (rand() - .5) * 3, x = p[0] + n[0] * o + n[1] * f, z = p[2] + n[1] * o - n[0] * f;
    if (near(x, z) < 1.95 || hypot(x + .5, z + .8) < 7.6 || hypot(x + 34.4, z + 45.5) < 5.6 || hypot(x + 12.8, z - 36) < 6.6) continue;
    clump(k++ % 9 < 4 ? b : d, x, z, p[1] - UP - .1, 1.5 + rand() * .8);
  }
  return { L, coll: [] };
}
