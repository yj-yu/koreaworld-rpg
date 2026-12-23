// Gongju and Buyeo: museums, the 1937 brick church, the rebuilt Baekje palace and temple, the county hall and memorials.
// Positions, headings and plan sizes come from the mapped outlines. What is published and what is estimated is in each notes field.
// Run: node scripts/regional-landmarks/chungcheong/gongju-buyeo.mjs [id ...]
import { createHeritageBuilder, addBox, addStonePodium, addZelkovaTree, addHongsalmun } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, tube, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';
import { farFrom } from './far-from.mjs';

const only = process.argv.slice(2), sites = {};
const floor5 = b => Math.floor(b.rng() * 5);
const { cos, sin, hypot, PI, max, min, round, abs } = Math;

// Light version of the timber parts for the two large courts: what lies under an eave or against a wall gets no hidden faces.
let light = false;
const eaves = (b, f, u0, u1, y0, y1, d0, d1, hex, { ends = true, under = true } = {}) => { // rib() whose top is under a roof
  if (!light) return rib(b, f, u0, u1, y0, y1, d0, d1, hex, { ends, under });
  pane(b, f, u0, u1, y0, y1, d1, hex);
  if (under) b.pushQuad(WALL, f.at(u0, y0, d1), f.at(u1, y0, d1), f.at(u1, y0, max(-.08, d0)), f.at(u0, y0, max(-.08, d0)), hex);
  if (ends) for (const [u, s] of [[u0, 1], [u1, -1]]) { const c = [f.at(u, y0, d1), f.at(u, y0, max(-.08, d0)), f.at(u, y1, max(-.08, d0)), f.at(u, y1, d1)]; b.pushQuad(WALL, ...(s > 0 ? c : c.reverse()), hex); }
};
// ---- helpers --------------------------------------------------------------------------------------------------------
// The same builder with everything pushed through it turned by a, scaled by k and moved to x, y, z.
function at(b, x, z, a = 0, y = 0, k = 1) {
  const c = cos(a), s = sin(a), T = p => [x + (p[0] * c + p[2] * s) * k, p[1] * k + y, z + (p[2] * c - p[0] * s) * k], N = n => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { ...b, rng: b.rng, buckets: b.buckets,
    pushTri: (m, p, q, r, h, n) => b.pushTri(m, T(p), T(q), T(r), h, n && N(n)),
    pushQuad: (m, p, q, r, t, h, n) => b.pushQuad(m, T(p), T(q), T(r), T(t), h, n && N(n)),
    pushIndexedMesh: (m, P, n, C, I) => b.pushIndexedMesh(m, P.map(T), n.map(N), C, I) };
}
const TILE = { cap: '#50565a', pan: '#3c4145', edge: '#2d3134', ridge: '#33383b', lime: '#c9c5ba' };
// Rows of tiles as column edges from -L to L: wide trough, narrow round tile.
function rows(L, pitch) {
  const n = max(2, round(2 * L / pitch)), w = 2 * L / n, U = [];
  for (let i = 0; i < n; i++) U.push([-L + i * w, -L + (i + .64) * w, 0], [-L + (i + .64) * w, -L + (i + 1) * w, 1]);
  return U;
}
const SIDES = [(u, y, w) => [u, y, w], (u, y, w) => [w, y, -u], (u, y, w) => [-u, y, -w], (u, y, w) => [-w, y, u]];
// Four sided tiled skirt from the eave (ex, ez, y0) up to (tx, tz, y1), corners swept up by lift, eave edge and painted rafters
// back to the wall (hx, hz). It is the whole lower roof of a hall in tiers and the lower half of a hip and gable roof.
function skirt(b, { ex, ez, tx, tz, y0, y1, lift = .5, bow = .35, pitch = .62, segs = 3, hx = tx, hz = tz, under = ['#7a3a2a', '#2f5d50'], hipR = .17, tile = TILE }) {
  const Y = (u, v, L, l) => y0 + (y1 - y0) * (v * (1 - bow) + bow * v * v) + lift * (abs(u) / max(.01, L - (L - l) * v)) ** 4 * (1 - v) ** 2;
  SIDES.forEach((S, k) => {
    const [L, D, l, d, hL, hD] = k % 2 ? [ez, ex, tz, tx, hz, hx] : [ex, ez, tx, tz, hx, hz];
    const end = u => (abs(u) <= l ? 1 : max(0, (L - abs(u)) / (L - l))), P = (u, v) => S(u, Y(u, v, L, l), D - (D - d) * v);
    for (const [a, c, up] of rows(L, pitch)) {
      const va = end(a), vc = end(c);
      for (let i = 0; i < segs; i++) b.pushQuad(WALL, P(a, va * i / segs), P(c, vc * i / segs), P(c, vc * (i + 1) / segs), P(a, va * (i + 1) / segs), up ? tile.cap : tile.pan);
    }
    const t = .2;
    for (const [a, c, up] of rows(L, pitch * 3)) {
      const A = P(a, 0), C = P(c, 0), dn = (p, h) => [p[0], p[1] - h, p[2]], q = u => S(u * hL / L, y0 - t + .25, hD);
      b.pushQuad(WALL, dn(A, t), dn(C, t), C, A, up ? '#4b5054' : tile.edge);
      b.pushQuad(WALL, q(a), q(c), dn(C, t), dn(A, t), under[up]);
    }
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(b, [0, .3, .65, 1].map(v => [sx * (ex - (ex - tx) * v), Y(ex - (ex - tx) * v, v, ex, tx) + .1 + (v ? 0 : .1), sz * (ez - (ez - tz) * v)]), light ? hipR * 1.15 : hipR, tile.ridge, { sides: light ? 3 : 5 });
}
// Bird tail ridge end, facing +x or -x.
function chimi(b, x, y, h, s, hex = '#40464a') {
  const P = [[-.18, 0], [.62, 0], [.6, .42], [.34, .66], [.05, 1], [-.12, .98], [.06, .62], [-.02, .3]].map(([u, v]) => [x + s * -u * h, y + v * h]), w = .13 * h;
  const c = [x - s * .24 * h, y + .36 * h];
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], o = s > 0 ? [q, p] : [p, q];
    b.pushTri(WALL, [c[0], c[1], w], [...o[0], w], [...o[1], w], hex); b.pushTri(WALL, [c[0], c[1], -w], [...o[1], -w], [...o[0], -w], hex);
    b.pushQuad(WALL, [...o[0], w], [...o[0], -w], [...o[1], -w], [...o[1], w], hex); });
}
// Two slopes from (x half length gx, z half depth gz, height y1) to the ridge, with gables, barge boards and ridge courses.
function gabled(b, { gx, gz, y1, yR, pitch = .62, segs = 2, over = .5, gable = '#8b4a35', barge = '#6b3425', lift = .15, bow = .2, end = 1.2, chimiHex, tile = TILE, soffit = 0 }) {
  const X = gx + over, y = (u, v) => y1 + (yR - y1) * (v * (1 - bow) + bow * v * v) + lift * (u / X) ** 4;
  for (const s of [1, -1]) {
    const P = (u, v) => [s * u, y(u, v), s * gz * (1 - v)];
    for (const [a, c, up] of rows(X, pitch)) for (let i = 0; i < segs; i++) b.pushQuad(WALL, P(a, i / segs), P(c, i / segs), P(c, (i + 1) / segs), P(a, (i + 1) / segs), up ? tile.cap : tile.pan);
    if (soffit) for (const [a, c, up] of rows(X, pitch * 3)) { const A = P(a, 0), C = P(c, 0), k = p => [p[0], p[1] - .2, p[2]], q = p => [p[0], y1 + .15, p[2] - s * soffit];
      b.pushQuad(WALL, k(A), k(C), C, A, up ? '#4b5054' : tile.edge); b.pushQuad(WALL, q(A), q(C), k(C), k(A), up ? '#2f5d50' : '#7a3a2a'); }
  }
  for (const s of [1, -1]) {
    const x = s * gx, G = [[x, y(gx, 0) - .15, gz], [x, y(gx, .5) - .1, gz / 2], [x, yR - .05, 0], [x, y(gx, .5) - .1, -gz / 2], [x, y(gx, 0) - .15, -gz]], m = [x, y1, 0];
    for (let i = 0; i < 4; i++) b.pushTri(WALL, m, ...(s > 0 ? [G[i], G[i + 1]] : [G[i + 1], G[i]]), gable);
    for (const q of [1, -1]) { // barge board under the tile edge, both faces
      const E = (light && segs === 1 ? [0, 1] : [0, .5, 1]).map(v => [s * X, y(X, v), q * gz * (1 - v)]); // straight tiles, straight board
      for (let i = 0; i + 1 < E.length; i++) { const [a, c] = [E[i], E[i + 1]], lo = p => [p[0], p[1] - .42, p[2]]; b.pushQuad(WALL, lo(a), lo(c), c, a, barge); if (!light) b.pushQuad(WALL, lo(c), lo(a), a, c, barge); }
      tube(b, E.map(p => [p[0] - s * .25, p[1] + .1, p[2]]), light ? .18 : .15, tile.ridge, { sides: light ? 3 : 5 });
    }
  }
  const h = .2 + .22 * end;
  addBox(b, -X + .1, X - .1, yR - .1, yR + h * .5, -.24, .24, tile.lime); addBox(b, -X, X, yR + h * .5, yR + h, -.2, .2, tile.ridge);
  if (end) for (const s of [1, -1]) chimi(b, s * (X - .1), yR + .05, end * 1.25, s, chimiHex);
}
// Hip and gable roof: (ex, ez) eave half sizes, gx gable half length, g share of the depth below the gables.
function paljak(b, { ex, ez, gx, g = .45, y0, yR, lift = .5, hx, hz, pitch, end, chimiHex, gable, barge, segs = 3, ...o }) {
  const y1 = y0 + (yR - y0) * g * .82;
  skirt(b, { ex, ez, tx: gx, tz: ez * (1 - g), y0, y1, lift, hx, hz, pitch, segs, ...o });
  gabled(b, { gx: gx - .5, gz: ez * (1 - g), y1, yR, pitch, end, chimiHex, gable, barge, lift: 0, bow: 0, segs: 1, tile: o.tile });
}
const CALM = { ...TILE, cap: '#4a4f53', pan: '#404549', lime: '#8f8c85' }; // for roofs whose tile rows are drawn wide
const RED = '#8d3a2b', GREEN = '#3c6b5a', LIME = '#ded6c4', PINK = '#d9b5a3', GABLE = '#9a3d33', PAPER = '#cdb98c';
// One side of a timber building on a wall frame, bays between columns from y0 to y1. kinds: one letter a bay.
// d leafed doors, w window with upright bars, p plaster, o open.
function bays(b, p, q, kinds, y0, y1, { r = .2, red = RED, wide = 1, cols = true, lit = .4, brackets = 0, bars = 7, fine = 3, sides = 6, lite = false, slim = false, first = true, plaster = LIME, sill = .36 } = {}) {
  const f = wallFrame(p, q), n = kinds.length, mid = (n - 1) / 2, W = [...kinds].map((_, i) => (i === mid ? wide : 1)), sum = W.reduce((a, c) => a + c, 0), U = [0];
  W.forEach(w => U.push(U.at(-1) + w / sum * f.L));
  if (cols) U.forEach((u, i) => { if (i < n && (i || first)) { const c = f.at(u, 0, 0), o = f.at(u, 0, 1), a = Math.atan2(o[2] - c[2], o[0] - c[0]), back = light && i && kinds[i - 1] !== 'o' && kinds[i] !== 'o'; // half a column where walls join it
    lathe(b, c[0], c[2], [[r * 1.08, y0], [r * .9, y1]], red, back ? { sides: 3, a0: a - PI / 2 - .42, a1: a + PI / 2 + .42 } : { sides }); } });
  eaves(b, f, 0, f.L, y1 - .38, y1, -.12, .12, red, { ends: false }); eaves(b, f, -.2, f.L + .2, y1 - .08, y1 + .1, -.2, .2, GREEN);
  [...kinds].forEach((k, i) => {
    const a = U[i] + r * .7, c = U[i + 1] - r * .7, w = c - a, top = y1 - .38;
    if (k === 'o') return;
    if (light) pane(b, f, a, c, y0, y0 + .22, -.06, red); else rib(b, f, a, c, y0, y0 + .22, -.1, .1, red, { ends: false, under: false });
    if (k === 'd') {
      const m = max(2, round(w / (lite ? 1.5 : 1))), t = top - (top - y0 > 4 ? 1.1 : .5); // leaves under a lattice transom
      pane(b, f, a, c, y0 + .22, top, -.06, red);
      for (let j = 0; j < m; j++) { const u = a + w * j / m + .08, v = a + w * (j + 1) / m - .08, L = b.rng() < lit ? LIT : WALL, s = y0 + .22 + (t - y0) * .28;
        pane(b, f, u, v, s, t, -.02, PAPER, L); pane(b, f, u, v, y0 + .3, s - .1, -.02, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u + (v - u) * g / fine - .025, u + (v - u) * g / fine + .025, s, t, .01, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u, v, s + (t - s) * g / fine - .025, s + (t - s) * g / fine + .025, .01, GREEN);
        if (!lite) pane(b, f, u, v, t + .12, top - .08, -.02, GREEN); }
    } else {
      pane(b, f, a, c, y0 + .22, top, -.06, plaster);
      if (k === 'w') { const s = y0 + (top - y0) * sill, t = top - .35, u0 = a + w * .12, u1 = c - w * .12, m = max(3, min(bars, round((u1 - u0) / .42)));
        pane(b, f, u0 - .12, u1 + .12, s - .12, t + .12, -.03, red); pane(b, f, u0, u1, s, t, -.01, '#3b332a');
        for (let j = 0; j < m; j++) pane(b, f, u0 + (u1 - u0) * (j + .22) / m, u0 + (u1 - u0) * (j + .78) / m, s, t, .02, GREEN);
      } else pane(b, f, a, c, (y0 + top) / 2 - .1, (y0 + top) / 2 + .1, .0, red);
    }
  });
  if (brackets) { // plaster band with the Baekje inverted V struts, block brackets over the columns
    const h = brackets; pane(b, f, 0, f.L, y1 + .1, y1 + h + .25, -.05, plaster); eaves(b, f, 0, f.L, y1 + h - .12, y1 + h + .12, -.05, .16, red, { ends: false });
    U.forEach((u, i) => {
      if (i || first) { eaves(b, f, u - .16, u + .16, y1 + .1, y1 + h * .55, -.05, .45, GREEN, { under: !lite }); if (lite || slim) { if (slim) eaves(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); return; } eaves(b, f, u - .55, u + .55, y1 + h * .32, y1 + h * .6, -.05, .3, red); eaves(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); }
      if (i < n) { const m = (u + U[i + 1]) / 2, w = min(.8, (U[i + 1] - u) * .28), t = y1 + h - .12, o = .02;
        for (const s of [-1, 1]) { const A = [f.at(m + s * w, y1 + .1, o), f.at(m + s * (w - .24), y1 + .1, o), f.at(m - s * .02, t, o), f.at(m + s * .2, t, o)]; b.pushQuad(WALL, ...(s > 0 ? [A[0], A[1], A[2], A[3]] : [A[1], A[0], A[3], A[2]]), red); }
      }
    });
  }
}
// Four walls of a timber hall. k = [front, right, back, left] bay letters.
function walls(b, hx, hz, y0, y1, k, o = {}) {
  const Q = [[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]];
  [[Q[3], Q[0]], [Q[0], Q[1]], [Q[1], Q[2]], [Q[2], Q[3]]].forEach(([p, q], i) => bays(b, q, p, k[i], y0, y1, { ...o, wide: i % 2 ? 1 : o.wide }));
}
// Upper storey of a two tiered building: red rail with green panels round it, short walls (X, Z, u to u + h) and the hip and gable roof.
function upper(b, { X, Z, u, h, k, rail = .7, railHex = GREEN, o = {}, ...roof }) {
  const x = X + rail, z = Z + rail, Q = [[-x, z], [x, z], [x, -z], [-x, -z]];
  Q.forEach((p, i) => { const f = wallFrame(Q[(i + 1) % 4], p); pane(b, f, 0, f.L, u - .5, u + .28, .02, RED); pane(b, f, 0, f.L, u + .36, u + .78, 0, railHex); rib(b, f, -.1, f.L + .1, u + .84, u + .98, -.07, .07, RED);
    for (let j = 0, n = round(f.L / 2.6); j <= n; j++) pane(b, f, f.L * j / n - .07, f.L * j / n + .07, u, u + .9, .04, RED); });
  walls(b, X, Z, u, u + h, k, { slim: true, lit: .3, sides: 4, ...o });
  paljak(b, { hx: X, hz: Z, ...roof });
}
// Long gabled gallery along x with an open front (+z) and a wall of pink panels under wide barred windows at the back.
function gallery(b, L, D, { y0 = .4, y1 = 3.2, yR = 5.6, back = true, pitch = 3, over = 1, open = true, end = 0 } = {}) {
  const hx = L / 2, hz = D / 2, n = max(2, round(L / 4.5));
  addBox(b, -hx - .2, hx + .2, -5, y0, -hz - .5, hz + .5, '#d3cfc5');
  for (let i = 0; i <= n; i++) { const x = -hx + L * i / n; lathe(b, x, hz - .2, [[.17, y0], [.15, y1]], RED, { sides: 4 }); }
  addBox(b, -hx, hx, y1 - .3, y1, hz - .32, hz - .08, RED, 0, { bottom: true });
  const wall = (p, q) => { const f = wallFrame(p, q); pane(b, f, 0, f.L, y0, y1 + .2, 0, PINK); pane(b, f, 0, f.L, y1 - .3, y1, .04, RED); pane(b, f, 0, f.L, y0, y0 + .2, .04, RED); pane(b, f, 0, f.L, 1.7, 1.85, .04, RED);
    for (let i = 0; i < n; i++) { const u = f.L * i / n, w = f.L / n; pane(b, f, u, u + .3, y0, y1, .06, RED); pane(b, f, u + .42, u + w - .12, 1.95, 2.8, .03, '#7f3527'); pane(b, f, u + .55, u + w - .25, 2.05, 2.7, .05, '#aeac74'); } };
  if (back) { wall([-hx, -hz + .2], [hx, -hz + .2]); if (open) { const f = wallFrame([hx, -hz + .3], [-hx, -hz + .3]); pane(b, f, 0, f.L, y0, y1 + .2, 0, PINK); for (let i = 0; i <= n; i++) pane(b, f, max(0, f.L * i / n - .15), min(f.L, f.L * i / n + .15), y0, y1, .04, RED); } }
  if (!open) wall([-hx, hz - .3], [hx, hz - .3]);
  gabled(b, { gx: hx - .3, gz: hz + over, y1: y1 + .05, yR, pitch, segs: 1, over: .3, end, soffit: over, gable: GABLE, tile: CALM });
}
// addStonePodium with steps drawn as treads and risers between the cheeks, without the faces inside the stone.
function podium(b, { stairs: S, ...o }) {
  addStonePodium(b, { ...o, stairs: [] });
  for (const { side, offset, width, steps, run } of S) {
    const turn = 'SENW'.indexOf(side) * PI / 2, w = width / 2, h = o.height, g = at(b, 0, 0, turn), d = side === 'S' || side === 'N' ? o.halfZ : o.halfX, x = side === 'N' || side === 'E' ? -offset : offset, q = (...p) => g.pushQuad(WALL, ...p);
    for (let i = 0; i < steps; i++) { const y = h * (1 - i / steps), Y = h * (1 - (i + 1) / steps), z = d + run * i / steps, Z = d + run * (i + 1) / steps, hex = i % 2 ? '#b2aca0' : '#c8c2b6'; q([x - w, y, Z], [x + w, y, Z], [x + w, y, z], [x - w, y, z], hex); q([x - w, Y, Z], [x + w, Y, Z], [x + w, y, Z], [x - w, y, Z], hex); }
    for (const s of [-1, 1]) { const c = x + s * (w + .11); addBox(g, c - .11, c + .11, 0, h + .18, d, d + run / 2, '#c8c2b6'); addBox(g, c - .11, c + .11, 0, h * .58, d + run / 2, d + run, '#c8c2b6'); }
  }
}
const stonePath = (b, x0, x1, z0, z1, y = .06) => { addBox(b, x0, x1, -3, y, z0, z1, '#b3aa99'); };

// ---- Baekje Cultural Land -------------------------------------------------------------------------------------------
const SRC_BJ = 'Sources: https://www.wikitree.co.kr/articles/1126487 (five storeys, 38 m, first rebuilt Baekje wooden pagoda, painted timber and tiled roofs) and https://www.chungnam.go.kr/cnportal/main/contents.do?menuNo=500248 (parts of the complex).';

sites['buyeo-baekje-neungsa'] = async () => {
  light = true;
  const raw = createHeritageBuilder({ seed: 38, emissive: [.8, .55, .25] }), b = at(raw, 2.6, 4.4), c0 = raw;
  // Pagoda: square, three bays a side, five diminishing tiers and a tall bronze finial.
  podium(b, { halfX: 6.2, halfZ: 6.2, height: 1.3, skirtDepth: 5, stairs: ['S', 'N', 'E', 'W'].map(side => ({ side, offset: 0, width: 2.6, steps: 6, run: 1.8 })) });
  let y = 1.3; const T = [[3.65, 7.4, 3.3], [3.35, 6.6, 2.35], [2.95, 6.05, 2.2], [2.6, 5.4, 2.05], [2.25, 4.95, 1.9]];
  T.forEach(([h, e, H], i) => {
    if (i) { for (const [p, q] of [[[-h - .75, h + .75], [h + .75, h + .75]], [[h + .75, h + .75], [h + .75, -h - .75]], [[h + .75, -h - .75], [-h - .75, -h - .75]], [[-h - .75, -h - .75], [-h - .75, h + .75]]]) { const f = wallFrame(q, p); rib(b, f, 0, f.L, y + .0, y + .14, -.7, 0, RED, { ends: false }); for (const k of [.45, .8]) rib(b, f, 0, f.L, y + k, y + k + .09, -.05, .05, RED, { ends: false, under: false }); for (let j = 0; j <= 6; j++) pane(b, f, f.L * j / 6 - .06, f.L * j / 6 + .06, y, y + .95, .06, GREEN); } }
    walls(b, h, h, y, y + H, ['wdw', 'wdw', 'wdw', 'wdw'], { r: .2, brackets: 1.15, wide: 1.25, lit: .3, plaster: '#5f4335', slim: i > 0, bars: i ? 3 : 6, fine: i ? 1 : 3, sides: i ? 5 : 6 });
    const ye = y + H + 1.0, nx = T[i + 1], top = i < 4 ? nx[0] + .75 : .55, rise = i < 4 ? 1.75 : 3.1;
    skirt(b, { ex: e, ez: e, tx: top, tz: top, y0: ye, y1: ye + rise, lift: .42, hx: h, hz: h, pitch: 1.3, segs: 2, bow: .3, tile: CALM });
    y = ye + rise - (i < 4 ? .1 : 0);
  });
  const br = '#bd9740', fin = 38 - y;
  addBox(b, -.62, .62, y - .1, y + .55, -.62, .62, br);
  lathe(b, 0, 0, [[.62, y + .55], [.55, y + .95], [.2, y + 1.2]], br, { sides: 12 });
  tube(b, [[0, y + 1, 0], [0, 38, 0]], .1, br, { sides: 6 });
  for (let i = 0; i < 9; i++) { const Y = y + 1.55 + i * (fin - 4.6) / 9, r = .72 - i * .045; lathe(b, 0, 0, [[r - .16, Y], [r, Y], [r, Y + .16]], br, { sides: 8 }); for (const a of [0, PI / 2]) b.pushQuad(WALL, [-r * cos(a), Y + .1, -r * sin(a)], [r * cos(a), Y + .1, r * sin(a)], [r * cos(a), Y + .02, r * sin(a)], [-r * cos(a), Y + .02, -r * sin(a)], br); }
  for (const a of [0, PI / 2]) for (const s of [0, PI]) { const c = cos(a + s), d = sin(a + s), Y = 38 - 2.9; for (const w of [1, -1]) b.pushQuad(WALL, ...(w > 0 ? [[.05 * c, Y, .05 * d], [.62 * c, Y + .5, .62 * d], [.4 * c, Y + 1.5, .4 * d], [.05 * c, Y + 1.2, .05 * d]] : [[.05 * c, Y + 1.2, .05 * d], [.4 * c, Y + 1.5, .4 * d], [.62 * c, Y + .5, .62 * d], [.05 * c, Y, .05 * d]]), br); }
  lathe(b, 0, 0, [[.05, 38 - 1], [.26, 38 - .75], [.05, 38 - .4]], '#d0aa50', { sides: 8 });
  // Main hall behind, two tiered roof look kept to one roof on the mapped 22 x 18 m outline.
  { const h = at(c0, 2.4, -19.8, 0, 1.3);
    podium(h, { halfX: 11, halfZ: 8.4, height: 1.4, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 3.4, steps: 6, run: 1.8 }] });
    walls(h, 8.6, 6, 1.4, 5.4, ['wdddw', 'pwp', 'ppdpp', 'pwp'], { r: .26, brackets: 1.3, wide: 1.15, fine: 2, bars: 5, sides: 5 });
    paljak(h, { ex: 11.2, ez: 8.7, gx: 7.2, y0: 6.5, yR: 12.6, lift: .6, hx: 8.6, hz: 6, pitch: 1.6, segs: 2, end: 1.5, tile: CALM }); }
  { const g = at(c0, 2, 19.6); // middle gate, open passage
    podium(g, { halfX: 6, halfZ: 3.7, height: .7, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 3.6, steps: 3, run: .9 }, { side: 'N', offset: 0, width: 3.6, steps: 3, run: .9 }] });
    walls(g, 4.7, 2.5, .7, 4.1, ['ooo', 'pp', 'ooo', 'pp'], { r: .22, brackets: .8, wide: 1.2, sides: 5 });
    for (const s of [-1, 1]) { addBox(g, s * 1.75 - .1, s * 1.75 + .1, .7, 3.8, -.15, .15, RED); addBox(g, s * 1.75, s * 4.6, .7, 3.8, -.08, .08, RED); addBox(g, s * 1.62 - .06, s * 1.62 + .06, .9, 3.5, -.2, -1.7, '#8d3a2b'); }
    addBox(g, -4.7, 4.7, 3.7, 4.4, -.1, .1, LIME, 0, { bottom: true });
    gabled(g, { gx: 5.2, gz: 4.1, y1: 4.75, yR: 7.9, over: .8, end: 1, segs: 1, soffit: 1.5, gable: GABLE, tile: CALM }); }
  // Lecture hall and the two side halls at the back, galleries round the court.
  { const h = at(c0, .8, -52.3, 0, 3.1); // mapped 39 x 16.5 m
    podium(h, { halfX: 19, halfZ: 7.9, height: 1.2, skirtDepth: 6, stairs: [-8, 8].map(offset => ({ side: 'S', offset, width: 3, steps: 5, run: 1.6 })) });
    walls(h, 16.6, 5.4, 1.2, 4.8, ['pdpdpdp', 'pp', 'pppp', 'pp'], { r: .22, brackets: 1, fine: 1, sides: 4, lite: true });
    paljak(h, { ex: 19.2, ez: 8.1, gx: 15, y0: 5.6, yR: 11.2, lift: .5, hx: 16.6, hz: 5.4, pitch: 2.4, segs: 2, end: 1.3, tile: CALM }); }
  // Long halls on both sides at the back and the two halls that flank the lecture hall (w, d wall half sizes, ridge along the long side).
  for (const [x, z, a, y, w, d] of [[-28.8, -34.8, PI / 2, 3.2, 9.4, 5.4], [29, -34.6, -PI / 2, 2.4, 9.4, 5.4], [-27.2, -54.6, 0, 3.9, 7.4, 4.9], [26.4, -54, 0, 3.4, 5, 4.6]]) { const h = at(c0, x, z, a, y);
    addBox(h, -w - .9, w + .9, -6, .8, -d - .9, d + .9, '#b2aca0'); addBox(h, -1.5, 1.5, -6, .4, d + .9, d + 1.6, '#c8c2b6');
    walls(h, w, d, .8, 4, [w > 6 ? 'pdpdp' : 'pdp', 'p', 'pp', 'p'], { r: .2, fine: 1, sides: 4, lite: true }); gabled(h, { gx: w + .6, gz: d + 1.9, y1: 4.2, yR: 8.2, over: .8, end: 0, soffit: 1.9, gable: GABLE, pitch: 2.4, segs: 1, tile: CALM }); }
  // Closed galleries round the court and the small west gate.
  for (const [x, z, L, a, y] of [[-22, 19, 34.6, PI, 1.2], [24.4, 19, 32.2, PI, .9], [-25.6, -4.4, 39, PI / 2, 1.8], [26.2, -4.4, 39, -PI / 2, 1.2]]) gallery(at(c0, x, z, a, y), L, 5.4, { over: 1.2 });
  gallery(at(c0, -34.4, -14.8, 0, 2.8), 10, 4.2, { over: 1, open: false });
  stonePath(b, -1.8, 1.8, 8.2, 11.4); 
  light = false;
  await finishSite(raw, { id: 'buyeo-baekje-neungsa', name: '백제문화단지 능사 오층목탑', en: 'Baekje Cultural Land, Neungsa Five-Storey Wooden Pagoda', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.307531, lon: 126.908194, ry: 0, maxTris: 18000, footprint: [[-40, 24], [-40, 14.5], [-30.5, 14.5], [-30.5, -11], [-40.5, -11], [-40.5, -47], [-37, -47], [-37, -62.5], [33.5, -62.5], [33.5, -47], [38, -47], [38, -23], [31, -23], [31, 14.5], [41.5, 14.5], [41.5, 24]],
    coll: [[-3.6, 8.8, -1.8, 10.6, 8], [-8.6, 13.4, -28.2, -11.4, 9], [-18.2, 19.8, -60.2, -44.4, 8], [-4, .2, 17.1, 22.1, 5], [3.8, 8, 17.1, 22.1, 5], [-39.3, -4, 16.4, 21.8, 4], [8, 40.5, 16.4, 21.8, 4], [-28.3, -23, -24, 15, 4], [23.6, 28.9, -24, 15, 4], [-34.2, -23.4, -44.2, -25.4, 6], [23.6, 34.4, -44, -25.2, 6], [-34.6, -19.8, -59.5, -49.7, 7], [21.4, 31.4, -58.6, -49.4, 7]],
    notes: `Rebuilt royal temple of Baekje. Documented: five storeys, three by three bays, 38 m to the top of the finial (37.5 m and a 16 pyeong ground floor in https://koreascience.kr/article/CFKO201230533391414.pdf), projecting lever brackets. Plan sizes and places of the pagoda, main hall, middle gate, lecture hall, side halls and galleries follow the mapped outlines, position and roof plan compared with satellite imagery, the front with its pink panels, wide barred windows and dark pagoda with photographs on Wikimedia Commons. Fronts compared with public photographs of the palace beside it (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=d99b97eb-60e3-4341-9160-3d50a868a2f9), whose corridors have the same dark tiles, pink panels and pale barred windows. Tier heights, bay counts, brackets, finial parts and the heights of the other halls are estimates. ${SRC_BJ}` });
  farFrom('buyeo-baekje-neungsa', 330);
};

sites['buyeo-baekje-jeongyangmun'] = async () => {
  const b = createHeritageBuilder({ seed: 5, emissive: [.8, .55, .25] });
  addBox(b, -11.4, 11.4, -6, .3, -6.6, 6.6, '#cfcac0');
  walls(b, 9.6, 4.6, .3, 4.5, ['ooooo', 'pp', 'ooooo', 'pp'], { r: .32, brackets: 1.15, wide: 1.2, sides: 8 });
  skirt(b, { ex: 12.9, ez: 8.3, tx: 8.5, tz: 4.2, y0: 5.4, y1: 7.1, lift: .55, hx: 9.6, hz: 4.6, segs: 3 });
  upper(b, { X: 7.7, Z: 3.4, u: 7.2, h: 1.8, k: ['wwwww', 'ww', 'wwwww', 'ww'], o: { r: .22, brackets: 1.1, wide: 1.2, bars: 5, sides: 5 }, ex: 11.1, ez: 6.9, gx: 7.6, y0: 9.9, yR: 14.8, lift: .65, segs: 3, end: 1.7 });
  // Three pairs of open board doors on the middle line, plastered end bays.
  const W = 19.2 / 5.2, x = i => (i === 0 ? 0 : Math.sign(i) * (W * 1.2 / 2 + (abs(i) - 1) * W));
  for (const s of [-1, 1]) for (const i of [1, 2, 3]) lathe(b, x(s * i), 0, [[.32, .3], [.28, 4.5]], RED, { sides: 6 });
  addBox(b, -9.3, 9.3, 4, 5.6, -.14, .14, LIME, 0, { bottom: true }); addBox(b, -9.3, 9.3, 3.8, 4.05, -.2, .2, RED, 0, { bottom: true });
  for (const s of [-1, 1]) { addBox(b, s * x(2), s * 9.3, .3, 3.9, -.1, .1, LIME); addBox(b, s * x(2), s * 9.3, 1.9, 2.15, -.16, .16, RED); }
  for (const [a, c] of [[x(-2), x(-1)], [x(-1), x(1)], [x(1), x(2)]]) for (const [u, s] of [[a + .3, 1], [c - .3, -1]]) { addBox(b, u - .07, u + .07, 0.35, 3.8, -.25, -1.75, '#7b2f24'); for (const y of [.9, 2.1, 3.2]) addBox(b, u - .1, u + .1, y, y + .12, -.25, -1.75, '#3b3531'); }
  flat(b, rect(-9.3, 9.3, -4.5, 4.5), 5.55, '#6b4a36', { up: false });
  // Board with the name over the middle bay.
  addBox(b, -2, 2, 8.5, 9.9, 4.5, 4.8, '#2a3a36', 0, { bottom: true }); letters(b, '정양문', { y: 8.75, z: 4.81, h: .9, hex: '#d9b968', depth: .04 });
  // Pale stone block walls with a tiled cap on both sides, drawn for the first metres only.
  for (const s of [-1, 1]) { const x0 = min(s * 10.4, s * 20), x1 = max(s * 10.4, s * 20); addBox(b, x0, x1, -5, 3, -.4, .4, '#d9d5ca'); for (const y of [.6, 1.2, 1.8, 2.4]) for (const z of [1, -1]) pane(b, wallFrame([z * x1 * (z > 0 ? 1 : 0) + (z < 0 ? x0 : 0), z * .4], [z > 0 ? x0 : x1, z * .4]), 0, 9.6, y, y + .05, .01, '#b3aea2');
    for (const z of [1, -1]) { const P = (x, y, w) => [z * x, y, z * w], [p, q] = z > 0 ? [x0, x1] : [-x1, -x0]; b.pushQuad(WALL, P(p, 3, .85), P(q, 3, .85), P(q, 3.7, 0), P(p, 3.7, 0), TILE.cap); b.pushQuad(WALL, P(p, 2.95, .4), P(q, 2.95, .4), P(q, 3, .85), P(p, 3, .85), '#6d5a4a'); } addBox(b, x0, x1, 3.6, 3.85, -.14, .14, TILE.ridge); }
  await finishSite(b, { id: 'buyeo-baekje-jeongyangmun', name: '백제문화단지 정양문', en: 'Baekje Cultural Land, Jeongyangmun Gate', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.305564, lon: 126.906606, ry: 0, footprint: [[-20, .8], [-20, -.8], [-12.2, -.8], [-12.2, -8.2], [12.2, -8.2], [12.2, -.8], [20, -.8], [20, .8], [12.2, .8], [12.2, 8.2], [-12.2, 8.2], [-12.2, .8]],
    coll: [[-20, -x(2), -.5, .5, 5], [x(2), 20, -.5, .5, 5], [-9.7, -9.1, -4.8, 4.8, 6], [9.1, 9.7, -4.8, 4.8, 6]],
    notes: `Front gate of the rebuilt Sabi palace. Place, heading and roof size follow the mapped outline (24 x 16 m) on the palace axis. The exact place on the paved axis was compared with satellite imagery. Two tiers, the rail between them, five open front bays, the low base, colours and the stone walls beside it were compared with a photograph on Wikimedia Commons. Heights and brackets are estimates, the real board is lettered in Chinese characters. ${SRC_BJ}` });
};

// Throne hall court: hall on two terraces, inner gate, galleries stepping down the slope.
sites['buyeo-baekje-cheonjeongjeon'] = async () => {
  light = true;
  const b = createHeritageBuilder({ seed: 9, emissive: [.8, .55, .25] });
  // Closed corridor along x, wall and barred windows on the -z side, posts on the +z side. o: also the +z side is walled.
  const corridor = (g, L, D = 9, o = false) => {
    const hx = L / 2, hz = D / 2, y0 = .45, y1 = 3.5, yR = 6.3, n = max(1, round(L / 6)), w = L / n, e = 1.25, X = hx + .1;
    addBox(g, -hx - .1, hx + .1, -6, y0, -hz - .6, hz + .6, '#d0ccc2');
    const wall = (p, q) => { const f = wallFrame(p, q); pane(g, f, 0, f.L, y0, y1 + .3, 0, PINK); pane(g, f, 0, f.L, y1 - .3, y1 + .05, .05, RED); pane(g, f, 0, f.L, y0, y0 + .35, .05, RED); for (let i = 0; i < n; i++) { pane(g, f, i * w - .02, i * w + .28, y0, y1, .05, RED); pane(g, f, i * w + w * .12, i * w + w * .94, 2.05, 2.95, .06, '#7f3527'); pane(g, f, i * w + w * .15, i * w + w * .91, 2.17, 2.83, .09, '#aeac74'); } };
    wall([-hx, -hz], [hx, -hz]); if (o) wall([hx, hz], [-hx, hz]); else { pane(g, wallFrame([hx, -hz + .1], [-hx, -hz + .1]), 0, L, y0, y1 + .3, 0, PINK); for (let i = 0; i <= n; i++) lathe(g, -hx + i * w, hz - .1, [[.19, y0], [.17, y1]], RED, { sides: 4, smooth: false }); addBox(g, -hx, hx, y1 - .3, y1, hz - .22, hz + .02, RED, 0, { bottom: true, top: false }); }
    for (const s of [1, -1]) { const P = (u, v) => [s * u, y1 + .1 + (yR - y1 - .1) * v, s * (hz + e) * (1 - v)];
      for (const [a, c, up] of rows(X, 5.6)) g.pushQuad(WALL, P(a, 0), P(c, 0), P(c, 1), P(a, 1), up ? CALM.cap : CALM.pan);
      const k = (u, y, z) => [s * u, y, s * z]; g.pushQuad(WALL, k(-X, y1 - .1, hz + e), k(X, y1 - .1, hz + e), P(X, 0), P(-X, 0), '#454a4d'); g.pushQuad(WALL, k(-X, y1 + .3, hz - .1), k(X, y1 + .3, hz - .1), k(X, y1 - .1, hz + e), k(-X, y1 - .1, hz + e), '#7a3a2a'); const w = [[s * (X - .02), y1, s * (hz + e - .2)], [s * (X - .02), y1, -s * (hz + e - .2)], [s * (X - .02), yR - .1, 0]]; g.pushTri(WALL, ...w, GABLE); }
    addBox(g, -X, X, yR - .1, yR + .3, -.2, .2, TILE.ridge);
  };
  // Hall on a stone base: hx, hz wall half sizes, ex, ez eave half sizes.
  const hall = (x, z, y, hx, hz, ex, ez, front, side, yR) => { const h = at(b, x, z, 0, y);
    podium(h, { halfX: hx + 1.8, halfZ: hz + 1.8, height: 1.2, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 4.6, steps: 4, run: 1.6 }] });
    const o = { r: .24, fine: 1, bars: 3, sides: 4, lite: true, wide: 1.15 }; bays(h, [hx, hz], [-hx, hz], front, 1.2, 5, { ...o, brackets: 1 });
    for (const [p, q, k] of [[[hx, -hz], [hx, hz], side], [[-hx, -hz], [hx, -hz], 'pppp'], [[-hx, hz], [-hx, -hz], side]]) { bays(h, p, q, k, 1.2, 5, o); pane(h, wallFrame(p, q), 0, hypot(q[0] - p[0], q[1] - p[1]), 5, 6.4, -.05, LIME); } paljak(h, { ex, ez, gx: ex - 4.2, y0: 6, yR, lift: .55, hx, hz, pitch: 3.6, segs: 2, end: 1.3, tile: CALM }); };
  // Gate: open middle bays, pink plastered end bays. The big one (five bays) stands on a high pale base with three flights of steps.
  const gate = (g, hx, hz, k, yR) => { const big = k.length === 5, y = big ? 1.3 : .6, yc = y + 3.8, S = big ? 5 : 2.5; addBox(g, -hx - 1.2, hx + 1.2, -5, y, -hz - 1.4, hz + 1.4, '#c4beb2');
    for (const s of [-1, 1]) for (let i = 0, n = big ? 3 : 1; i < n; i++) { const a = hz + 1.4 + i * .36, e = a + .36; addBox(g, -S, S, -5, y - (i + 1) * (big ? .34 : .3), s < 0 ? -e : a, s < 0 ? -a : e, '#cdc8bd'); }
    walls(g, hx, hz, y, yc, [k, 'pp', k, 'pp'], { r: .24, brackets: big ? .7 : 0, wide: 1.2, sides: 4, lite: true, plaster: PINK }); const c = hx * (big ? .23 : .37), m = hx * (big ? .615 : .37);
    for (const s of [-1, 1]) { addBox(g, s * m, s * hx, y, yc - .4, -.1, .1, PINK); addBox(g, s * m - .12, s * m + .12, y, yc - .4, -.14, .14, RED); addBox(g, s * c - .06, s * c + .06, y + .1, yc - .7, -.2, -1.6, '#7b2f24'); if (m > c) addBox(g, s * c - .13, s * c + .13, y, yc - .4, -.13, .13, RED); }
    addBox(g, -hx, hx, yc - .5, yc + .4, -.12, .12, GREEN, 0, { bottom: true });
    if (big) { skirt(g, { ex: 11, ez: 6.4, tx: 7.1, tz: 2.9, y0: 5.75, y1: 7.3, lift: .4, hx, hz, pitch: 2.2, segs: 2, tile: CALM }); upper(g, { X: 6.4, Z: 2.2, u: 7.4, h: 1.9, k: ['wwwww', 'p', 'wwwww', 'p'], railHex: '#c3b27c', o: { r: .18, brackets: .9, bars: 3 }, ex: 9.8, ez: 5.4, gx: 6.5, y0: 10.2, yR, lift: .55, pitch: 2.2, segs: 2, end: 1.3, tile: CALM }); addBox(g, -1.7, 1.7, 9.1, 10.25, 3.3, 3.6, '#20262a', 0, { bottom: true }); letters(g, '천정문', { y: 9.3, z: 3.61, h: .75, hex: '#e6dfcc', depth: .03 }); }
    else gabled(g, { gx: hx + .6, gz: hz + 2.2, y1: 5.1, yR, over: .8, end: 1, segs: 1, soffit: 2, gable: GABLE, pitch: 2, tile: CALM }); };
  const Y = z => max(-5.3, -.11 * z);
  // Throne hall in two tiers on stone terraces.
  addBox(b, -17.5, 17.5, -7, .3, -11.5, 12.7, '#a9a294'); addBox(b, -17.8, 17.8, .05, .32, -11.8, 13, '#c0b9ab');
  stairs(b, -5.4, 5.4, 13, -2.2, .32, '#c4beb2');
  { const h = at(b, 0, 0, 0, .3); podium(h, { halfX: 14.6, halfZ: 9.6, height: 1.6, skirtDepth: .2, stairs: [{ side: 'S', offset: 0, width: 10.4, steps: 8, run: 2.2 }] });
    for (const s of [-1, 1]) { const f = wallFrame(...(s > 0 ? [[14.4, 9.4], [5.4, 9.4]] : [[-5.4, 9.4], [-14.4, 9.4]])); for (const y of [2, 2.42]) rib(h, f, 0, f.L, y, y + .1, -.05, .05, RED); for (let i = 0; i <= 5; i++) { const u = max(.07, min(f.L - .07, f.L * i / 5)); rib(h, f, u - .07, u + .07, 1.6, 2.65, -.07, .07, RED, { under: false }); } }
    walls(h, 12.4, 6.9, 1.6, 6.3, ['wwdddww', 'pwp', 'ppdddpp', 'pwp'], { plaster: PINK, sill: .56, r: .32, brackets: 1.35, wide: 1.2, fine: 2, bars: 4, sides: 5, lite: true });
    skirt(h, { ex: 15.6, ez: 10.1, tx: 11.2, tz: 5.8, y0: 7.4, y1: 9.5, lift: .7, hx: 12.4, hz: 6.9, pitch: 1.8, segs: 2, tile: CALM });
    upper(h, { X: 10.4, Z: 5, u: 9.6, h: 2, railHex: '#c3b27c', k: ['wwwwwww', 'ww', 'wwwwwww', 'ww'], o: { r: .24, brackets: 1.15, bars: 3, wide: 1.2 }, ex: 13.7, ez: 8.3, gx: 9.6, y0: 12.6, yR: 17.5, lift: .75, pitch: 1.8, segs: 2, end: 2.1, chimiHex: '#4b5053', tile: CALM });
    addBox(h, -2.1, 2.1, 11.2, 12.6, 6.1, 6.4, '#2a3a36', 0, { bottom: true }); letters(h, '천정전', { y: 11.45, z: 6.41, h: .9, hex: '#d9b968', depth: .04 }); }
  gate(at(b, 0, 59.4, 0, -5.4), 8, 3.6, 'ooooo', 13.5);
  for (let z = 16; z < 53; z += 4.4) addBox(b, -5.6, 5.6, -9, Y(z + 2.2) + .1, z, z + 4.4, '#a8a59b');
  // Side courts to the east and west, each with a big and a small hall and a gate to the front and to the back.
  for (const s of [-1, 1]) {
    hall(s * 54.5, 8.3, Y(8) + .2, 13, 6.6, 15.3, 9.6, 'wdddddw', 'pp', 12.2); hall(s * (s < 0 ? 56 : 54.2), 36.9, Y(37) + .1, 8.8, 6.6, 11, 9.6, 'wdddw', 'pp', 11.4);
    gate(at(b, s * 54.8, 59.6, 0, -5.4), 5.4, 3.6, 'ooo', 9); gate(at(b, s * 54.8, -15, 0, 1.6), 5.4, 3.6, 'ooo', 9);
    for (const [x, a] of [[80, s < 0 ? PI / 2 : -PI / 2], [31.4, s < 0 ? PI / 2 : -PI / 2]]) for (let i = 0; i < 5; i++) { const z = -20.6 + (i + .5) * 17.16; corridor(at(b, s * x, z, a, Y(z) - .1), 17.16); }
    for (const [x0, x1] of [[33, 47.8], [61.8, 78.5]]) { corridor(at(b, s * (x0 + x1) / 2, -15, 0, 1.4), x1 - x0); corridor(at(b, s * (x0 + x1) / 2, 59.4, PI, -5.5), x1 - x0); }
    corridor(at(b, s * 18.2, 59.4, PI, -5.5), 18); corridor(at(b, s * 21.2, -1.5, 0, .2), 11.6, 7.4, true); for (const x of [38.4, 71.6]) corridor(at(b, s * x, 6, 0, Y(6) - .1), x < 50 ? 5 : 7.8, 6.6, true);
  }
  const C = []; for (const s of [-1, 1]) { const m = (x0, x1, z0, z1, h) => C.push([min(s * x0, s * x1), max(s * x0, s * x1), z0, z1, h]);
    m(84, 84.8, -20, 64, 5); m(26.6, 36, -20, 54, 5); m(36, 49, -20, -10, 6); m(60.6, 84, -20, -10, 6); m(36, 49, 54.6, 64.2, 1); m(60.6, 84, 54.6, 64.2, 1); m(9.2, 36, 54.6, 64.2, 1); m(15, 27, -5.5, 2.5, 5); m(41.3, 67.7, 1.5, 15.1, 10); m(s < 0 ? 47 : 45.2, s < 0 ? 65 : 63.2, 30.2, 43.6, 6); }
  light = false;
  await finishSite(b, { id: 'buyeo-baekje-cheonjeongjeon', name: '백제문화단지 천정전', en: 'Baekje Cultural Land, Cheonjeongjeon Throne Hall', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.307406, lon: 126.906608, ry: 0, near: 2200, footprint: rect(-87.5, 87.5, -23, 67.5),
    coll: [[-17.8, 17.8, -11.8, 13, .35], [-14.6, 14.6, -9.6, 9.6, 1.95], [-12.6, 12.6, -7.1, 7.1, 14], ...C],
    notes: `Main hall of the rebuilt Sabi palace with its inner gate, closed corridors and the east and west side courts with two halls each. Places and plan sizes follow the mapped outlines (main hall roof 31 x 20 m), position and roof plan compared with satellite imagery. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=d99b97eb-60e3-4341-9160-3d50a868a2f9): the inner gate with its two dark tiled tiers, low upper storey behind a red rail with pale lattice, five bays with pink plastered ends, high pale base with a wide flight of steps, and the corridors with pink panels under pale barred windows. The main hall (https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=3b180fba-8a23-455c-8a0b-647cedddb328): two tiers with a red rail between them, seven bays, three door bays in the middle, pink ends with high green barred windows, one wide flight of steps and a red rail on the pale base. Bay counts of the side halls, heights, terraces and brackets are estimates, the real board is lettered in Chinese characters. The corridors step down with the slope of the elevation data. ${SRC_BJ}` });
  farFrom('buyeo-baekje-cheonjeongjeon', 310);
};

// ---- Gongju Jungdong cathedral --------------------------------------------------------------------------------------
const BRICK = '#8a5140', DARK = '#62564d', STONE = '#8f8a82', CAP = '#d6d4cc', WHITE = '#dcdad2', SEAM = ['#748783', '#687b78'];
// Half outline of a pointed arch of width w and height h, from the left springing over the tip to the right one: [u, y].
const ARC = [[-1, 0], [-.72, .62], [0, 1], [.72, .62], [1, 0]];
const arch = (w, h, r = .85) => ARC.map(([a, v]) => [a * w / 2, h - w * r * (1 - v)]);
// Pointed window centred at u on frame f: dark brick surround, white frame with bars, sloping stone sill.
function lancet(b, f, u, y, w, h, { hex = '#40525d', bucket = GLASS, band = .34, bars = 2, d = .05, sill = true, frame = WHITE } = {}) {
  const fan = (P, e, c, bk) => { for (let i = 1; i + 1 < P.length; i++) b.pushTri(bk, f.at(u + P[0][0], y + P[0][1], e), f.at(u + P[i + 1][0], y + P[i + 1][1], e), f.at(u + P[i][0], y + P[i][1], e), c); };
  const shape = (k, lo) => { const A = arch(w + 2 * k, h + k * 1.3); return [[-w / 2 - k, lo], ...A, [w / 2 + k, lo]]; };
  if (band) fan(shape(band, h * .55), d, DARK, WALL);
  fan(shape(.07, 0), d + .03, frame, WALL); fan(shape(-.05, .08), d + .05, hex, bucket);
  for (let i = 1; i < bars; i++) pane(b, f, u - w / 2 + w * i / bars - .03, u - w / 2 + w * i / bars + .03, y, y + h - w * .5, d + .07, frame);
  if (bars) pane(b, f, u - w / 2, u + w / 2, y + h * .42 - .07, y + h * .42 + .07, d + .08, frame);
  if (sill) pane(b, f, u - w / 2 - .25, u + w / 2 + .25, y - .24, y, .09, STONE);
}
// Wall with an open pointed doorway: brick, dark voussoirs, reveal of depth t behind the face.
function archWall(b, f, L0, L1, u, w, h, y0, y1, t, hex = BRICK) {
  const A = arch(w, h).map(([a, v]) => [u + a, y0 + v]), O = arch(w + .9, h + .55).map(([a, v]) => [u + a, y0 + v]);
  pane(b, f, L0, u - w / 2, -4, y1, 0, hex); pane(b, f, u + w / 2, L1, -4, y1, 0, hex);
  pane(b, f, u - w / 2 - .45, u - w / 2, y0, O[0][1], .05, DARK); pane(b, f, u + w / 2, u + w / 2 + .45, y0, O[0][1], .05, DARK);
  const quad = (p, q, r, v, c) => b.pushQuad(WALL, p, q, r, v, c);
  for (const [a, c] of [[u - w / 2, 1], [u + w / 2, -1]]) { const P = [f.at(a, y0 - 1, -t), f.at(a, y0 - 1, 0), f.at(a, A[0][1], 0), f.at(a, A[0][1], -t)]; quad(...(c > 0 ? P : [P[1], P[0], P[3], P[2]]), DARK); }
  for (let i = 1; i < A.length; i++) { const p = A[i - 1], q = A[i], o = O[i - 1], r = O[i];
    quad(f.at(p[0], p[1], 0), f.at(q[0], q[1], 0), f.at(q[0], y1, 0), f.at(p[0], y1, 0), hex);
    quad(f.at(p[0], p[1], .05), f.at(q[0], q[1], .05), f.at(r[0], r[1], .05), f.at(o[0], o[1], .05), DARK);
    quad(f.at(p[0], p[1], -t), f.at(q[0], q[1], -t), f.at(q[0], q[1], .05), f.at(p[0], p[1], .05), '#544a43'); }
}
// Flat ring or disc on a wall.
function disc(b, f, u, y, r, d, hex, bucket = WALL, n = 10) { for (let i = 1; i + 1 < n; i++) { const P = k => f.at(u + r * cos(k / n * 2 * PI), y + r * sin(k / n * 2 * PI), d); b.pushTri(bucket, P(0), P(i), P(i + 1), hex); } }
// Pale parapet band pierced by dark wheels, from (u0, y0) to (u1, y1) on frame f, with corbels below and a coping.
function wheels(b, f, u0, y0, u1, y1, n, h = .95) {
  const Y = u => y0 + (y1 - y0) * (u - u0) / (u1 - u0), Q = (a, c, lo, hi, d, hex) => b.pushQuad(WALL, f.at(a, Y(a) + lo, d), f.at(c, Y(c) + lo, d), f.at(c, Y(c) + hi, d), f.at(a, Y(a) + hi, d), hex);
  Q(u0, u1, -.42, 0, .1, DARK); Q(u0, u1, 0, h, .06, '#c9c6bc'); Q(u0, u1, h, h + .24, .16, '#5b5550');
  b.pushQuad(WALL, f.at(u0, Y(u0) + h + .24, .16), f.at(u1, Y(u1) + h + .24, .16), f.at(u1, Y(u1) + h + .24, -.3), f.at(u0, Y(u0) + h + .24, -.3), '#77716a');
  b.pushQuad(WALL, f.at(u1, Y(u1) - .42, -.28), f.at(u0, Y(u0) - .42, -.28), f.at(u0, Y(u0) + h + .24, -.28), f.at(u1, Y(u1) + h + .24, -.28), DARK);
  for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + .5) / n, y = Y(u) + h / 2; disc(b, f, u, y, h * .43, .09, '#4a4541', WALL, 8); }
}
// Row of small brick corbels.
const dentils = (b, f, u0, u1, y, n) => { pane(b, f, u0, u1, y + .28, y + .5, .16, DARK); for (let i = 0; i < n; i++) { const w = (u1 - u0) / n; pane(b, f, u0 + i * w + w * .2, u0 + i * w + w * .75, y, y + .3, .12, DARK); } };
// Rounded white stone cap on a pier.
const bullet = (b, x, z, r, y, h) => { lathe(b, x, z, [[r * 1.4, y - .22], [r * 1.2, y + h * .45], [.12, y + h]], CAP, { sides: 4, smooth: false, a0: PI / 4, a1: PI * 2.25 }); };
sites['gongju-jungdong-cathedral'] = async () => {
  const raw = createHeritageBuilder({ seed: 37, emissive: [.8, .58, .3], waterOpts: { rough: .2, metal: .3 } }), b = at(raw, 0, 0, 0, 0, .87); // drawn larger, scaled to the mapped width
  const A = 7.4, B = 9, H = 6.7, T = 12.4, W = 12.1, zB = -18.2, t0 = -5.6, t1 = 1.2, zt = (t0 + t1) / 2, zH = zB + 5, over = .35, X = A + over, m = (T - H) / X, yn = x => T - m * abs(x), glow = () => (b.rng() < .35 ? LIT : GLASS);
  // Nave and aisles under one gable roof, transept arms with gables to the sides, hipped chancel.
  const P = [[-A, zB + 2.2], [-A + 2.2, zB], [A - 2.2, zB], [A, zB + 2.2], [A, W], [-A, W]], base = Q => prism(b, inset(outward(Q), -.14), -5, 1.15, STONE);
  prism(b, P, -5, H, BRICK, { top: false }); base(P);
  const n = 9; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const Z = k => zB + 2 + (W - zB - 2) * k / n, z0 = Z(i), z1 = Z(i + 1), k = z => min(T, H + (T - H) * (z - zB + .4) / (zH - zB + .4)), u = z => (T - k(z)) / m, Q = [[s * X, H, z0], [s * X, H, z1], [s * u(z1), k(z1), z1], [s * u(z0), k(z0), z0]]; b.pushQuad(WALL, ...(s > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q), SEAM[i % 2]); }
  { const ky = H + (T - H) * 2.4 / (zH - zB + .4), ux = (T - ky) / m, zz = zB + 2, R = [[-X, H, zz], [-A + 2, H, zB - .4], [A - 2, H, zB - .4], [X, H, zz]], ap = [0, T, zH];
    b.pushTri(WALL, R[2], R[1], ap, SEAM[0]); b.pushTri(WALL, R[1], R[0], [-ux, ky, zz], SEAM[1]); b.pushTri(WALL, R[1], [-ux, ky, zz], ap, SEAM[1]); b.pushTri(WALL, R[3], R[2], [ux, ky, zz], SEAM[1]); b.pushTri(WALL, [ux, ky, zz], R[2], ap, SEAM[1]);
    for (let i = 0; i < 3; i++) { const f = wallFrame(P[i], P[i + 1]); dentils(b, f, 0, f.L, H - .5, 0); for (const u of [.5]) lancet(b, f, f.L * u, 2.3, 1.25, 3.5, { bucket: LIT, band: 0 }); } }
  tube(b, [[0, T + .05, zH], [0, T + .05, W]], .14, SEAM[1], { sides: 3 });
  for (const s of [-1, 1]) {
    const f = wallFrame(...(s > 0 ? [[A, zB + 2.2], [A, W]] : [[-A, W], [-A, zB + 2.2]])), U = z => (s > 0 ? z - zB - 2.2 : W - z);
    const pier = z => { const u = U(z); rib(b, f, u - .38, u + .38, -4, H - .75, 0, .62, DARK, { under: false }); pane(b, f, u - .4, u + .4, -4, 1.15, .66, STONE); };
    for (const [a, c, k] of [[t1, W - .4, 3], [zB + 2.4, t0, 3]]) { const g = [U(a), U(c)].sort((x, y) => x - y); dentils(b, f, ...g, H - .5, 0); for (let i = 0; i < k; i++) { const w = (c - a) / k; lancet(b, f, U(a + (i + .5) * w), 2.3, 1.45, 3.6, { bucket: glow(), band: a === t1 ? .34 : 0 }); if (i) pier(a + i * w); } }
    pier(zB + 2.65);
    // Transept arm: two dark corner piers with white caps, a gable and a wide window.
    const R = rect(s > 0 ? A : -B, s > 0 ? B : -A, t0, t1), yT = 10.2, hw = (t1 - t0) / 2; prism(b, R, -5, H, BRICK, { top: false }); base(R);
    const g = wallFrame(...(s > 0 ? [[B, t0], [B, t1]] : [[-B, t1], [-B, t0]])), tri = [g.at(0, H, 0), g.at(g.L, H, 0), g.at(hw, yT, 0)]; b.pushTri(WALL, ...tri, BRICK);
    const xi = (T - yT) / m; for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const L = (e, v) => { const x = X + (xi - X) * v; return [s * (e ? x : B), H + (yT - H) * v, zt + q * (hw + .3) * (1 - v)]; }, Q = [L(0, i / 3), L(1, i / 3), L(1, (i + 1) / 3), L(0, (i + 1) / 3)]; b.pushQuad(WALL, ...(s * q > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q), SEAM[i % 2]); }
    for (const q of [0, 1]) { const a = [q ? g.L : 0, H - .1], c = [hw, yT + .1], o = q ? [c, a] : [a, c]; b.pushQuad(WALL, g.at(o[0][0], o[0][1] - .35, .14), g.at(o[1][0], o[1][1] - .35, .14), g.at(o[1][0], o[1][1] + .3, .14), g.at(o[0][0], o[0][1] + .3, .14), DARK); b.pushQuad(WALL, g.at(o[0][0], o[0][1] + .3, .14), g.at(o[1][0], o[1][1] + .3, .14), g.at(o[1][0], o[1][1] + .3, -.25), g.at(o[0][0], o[0][1] + .3, -.25), '#77716a'); }
    for (const u of [-1.35, 1.35]) lancet(b, g, hw + u, 2.3, 1.35, 3.8, { bucket: glow() }); disc(b, g, hw, 8, .72, .06, DARK); disc(b, g, hw, 8, .52, .09, '#40525d', GLASS);
    for (const z of [t0 + .15, t1 - .15]) { const x = s * (B - .1); prism(b, rect(x - .55, x + .55, z - .55, z + .55), -4, H + 1.1, DARK, { top: false }); if (z > zt) prism(b, rect(x - .66, x + .66, z - .66, z + .66), -4, 1.15, STONE); bullet(b, x, z, .5, H + 1.3, 1.5); }
    { const e = wallFrame(...(s > 0 ? [[B, t1], [A, t1]] : [[-A, t1], [-B, t1]])); lancet(b, e, e.L * (s > 0 ? .56 : .44), 2.3, .62, 3.3, { bars: 2, band: .1 }); }
    // Front wall of the aisle, corner pier and the raked parapet with wheels up to the tower.
    const d = wallFrame([s > 0 ? A : -2.7, W], [s > 0 ? 2.7 : -A, W]), yo = 7.55, yi = yo + (A - .9 - 2.9) * m; { const q = [[0, H - .1], [d.L, H - .1], [d.L, yn(s > 0 ? 2.7 : A)], [0, yn(s > 0 ? A : 2.7)]].map(([u, y]) => d.at(u, y, 0)); b.pushQuad(WALL, ...q, BRICK); }
    { const u0 = s > 0 ? .9 : .2, u1 = s > 0 ? d.L - .2 : d.L - .9; b.pushQuad(WALL, d.at(u0, H - .2, .03), d.at(u1, H - .2, .03), d.at(u1, s > 0 ? yi : yo, .03), d.at(u0, s > 0 ? yo : yi, .03), BRICK); wheels(b, d, u0, s > 0 ? yo : yi, u1, s > 0 ? yi : yo, 6, .8); dentils(b, d, u0, u1, H - .4, 0); }
    lancet(b, d, s > 0 ? 1.42 : d.L - 1.42, 2.3, .95, 3.6, { bars: 2, bucket: glow(), band: .2 });
    prism(b, rect(s * A - .5, s * A + .5, W - .6, W + .55), -4, 9, DARK, { top: false }); prism(b, rect(s * A - .62, s * A + .62, W - .7, W + .7), -4, 1.15, STONE); bullet(b, s * A, W, .48, 9.2, 1.8);
  }
  // Open porch across the front: arches to the front and to the sides, pierced parapet, corner piers with white caps.
  const t = 2.75, zc = 14.1, zP = zc + t - .55, XP = 5.35, y1 = 6.3, F = .72;
  for (const s of [-1, 1]) {
    const f = wallFrame([s > 0 ? XP : -t + .3, zP], [s > 0 ? t - .3 : -XP, zP]), g = wallFrame(...(s > 0 ? [[XP, W], [XP, zP]] : [[-XP, zP], [-XP, W]]));
    archWall(b, f, 0, f.L, s > 0 ? 1.28 : f.L - 1.28, 1.6, 4.2, F, y1, .5); archWall(b, g, 0, g.L, g.L * (s > 0 ? .46 : .54), 2.1, 4.3, F, y1, .5);
    wheels(b, f, s > 0 ? .5 : .4, y1, f.L - (s > 0 ? .4 : .5), y1, 2); wheels(b, g, s > 0 ? .1 : .5, y1, g.L - (s > 0 ? .5 : .1), y1, 4);
    prism(b, rect(s * XP - .48, s * XP + .48, zP - .5, zP + .46), -4, 7.6, DARK, { top: false }); prism(b, rect(s * XP - .6, s * XP + .6, zP - .62, zP + .58), -4, 1.15, STONE); bullet(b, s * XP, zP - .02, .46, 7.8, 1.6);
    lancet(b, wallFrame([s * 4 + .9, W], [s * 4 - .9, W]), .9, F, 1.1, 3.3, { hex: '#4b3a30', bucket: WALL, bars: 0, band: 0, sill: false, d: .1 });
  }
  flat(b, rect(-XP, XP, W, zP), y1 - .05, '#5c5147', { up: false }); flat(b, rect(-XP, XP, W, zP), y1 + .05, '#7f8a87'); prism(b, rect(-XP - .1, XP + .1, W, zc + t + .1), -4, F, '#a7a196');
  lancet(b, wallFrame([2, W], [-2, W]), 2, F, 2.2, 4.4, { hex: '#4b3a30', bucket: WALL, bars: 2, band: .3, sill: false, d: .1 });
  // Bell tower over the middle door.
  const sq = k => rect(-k, k, zc - k, zc + k), top = 21; prism(b, sq(t), y1, top - .9, BRICK, { roofHex: '#6f6a63' }); 
  archWall(b, wallFrame([t, zc + t], [-t, zc + t]), 0, 2 * t, t, 2.5, 5, F, y1 + .1, 1.4);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = (r, lo, hi, o = 0, h = DARK) => prism(b, rect(x * (t + o) - r, x * (t + o) + r, zc + z * (t + o) - r, zc + z * (t + o) + r), lo, hi, h); if (z > 0) k(.98, -4, 1.15, -.2, STONE); if (z > 0) k(.86, 1, 8.6, -.2); k(.68, z > 0 ? 8.6 : y1, top + .1, -.2); }
  outward(sq(t)).forEach((p, i, O) => { const f = wallFrame(p, O[(i + 1) % 4]), c = f.L / 2, back = f.at(1, 0, 5)[2] < zc - 6;
    for (const y of [12, 15.6, 19.3]) dentils(b, f, .5, f.L - .5, y, back ? 0 : 4); rib(b, f, .3, f.L - .3, top - 1.2, top - .35, -.3, .16, '#6d655d', { ends: false });
    for (const u of [-.78, .78]) { if (!back) lancet(b, f, c + u, 8.5, .9, 3, { band: .2, bucket: glow() }); lancet(b, f, c + u, 16.7, .85, 2.2, { hex: '#6a6a66', bucket: WALL, band: back ? 0 : .22, bars: 0, frame: '#8d8a83' }); }
    if (back) return;
    disc(b, f, c, 14.1, 1.02, .06, DARK); disc(b, f, c, 14.1, .8, .09, WHITE); disc(b, f, c, 14.1, .7, .11, '#40525d', LIT);
    for (let k = 0; k < 3; k++) { const a = k * PI / 3 + .26, q = (r, w) => f.at(c + r * cos(a) - w * sin(a), 14.1 + r * sin(a) + w * cos(a), .13); b.pushQuad(WALL, q(-.7, -.035), q(.7, -.035), q(.7, .035), q(-.7, .035), WHITE); } });
  lathe(b, 0, zc, [[2.45, top - .5], [1.6, top + .9], [.1, top + 8]], ['#5a6266', '#55636b'], { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 });
  tube(b, [[0, top + 8, zc], [0, top + 10.2, zc]], .06, '#3b3d3e', { sides: 3 }); addBox(b, -.5, .5, top + 9.4, top + 9.52, zc - .06, zc + .06, '#3b3d3e');
  stairs(b, -XP + .7, XP - .7, zc + t + .1, -.6, F, '#a7a196', { n: 5 });
  await finishSite(raw, { id: 'gongju-jungdong-cathedral', name: '공주 중동성당', en: 'Gongju Jungdong Cathedral', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.454996, lon: 127.127450, ry: -1.64, town: false,
    footprint: [[-8.8, -16.8], [8.8, -16.8], [8.8, 17.6], [-8.8, 17.6]], coll: [[-6.4, 6.4, -15.9, 10.6, 9], [-7.8, 7.8, -4.8, 1, 8], [-2.3, 2.3, 10.6, 11.4, 18], [-2.8, -1.2, 11.4, 14.5, 18], [1.2, 2.8, 11.4, 14.5, 18], [-5, -4.2, 13.4, 14.5, 7], [4.2, 5, 13.4, 14.5, 7]],
    notes: 'Moved about 250 m from the old rough point to the church at Seongdang-gil 6 (coordinates in https://www.ktriptips.com/eng/tourspot/3459136). Place and axis compared with satellite imagery, the chancel lies in the east and the front in the west. Documented there and in https://encykorea.aks.ac.kr/Article/E0004503 and https://www.gongju.go.kr/prog/tursmCn/tour/sub02_03/view.do?cntno=41: red brick Gothic church finished in 1937, Latin cross, three aisles and seven bays, tall pointed bell tower over the middle entrance, pointed arches over doors and windows, on a hill. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=1e2db4ee-1885-4d2d-8e60-24fb971d8b8b): red brick between dark grey-brown brick piers, grey stone base, open porch with arches to the front and side, parapets pierced by round wheels, rounded white caps on the piers, tower with paired pointed windows, a round window and small paired belfry openings between corbel bands, slim dark spire, white window frames, three aisle bays in front of the transept arm. Heights, window sizes, the chancel, the far side and the bays behind the transept are estimates.' });
};

// ---- Gongsanseong north gate ----------------------------------------------------------------------------------------
sites['gongju-gongsanseong-gongbungnu'] = async () => {
  const b = createHeritageBuilder({ seed: 64, emissive: [.8, .55, .25] }), b0 = b, hx = 7.1, hz = 2.9, F = 4.1;
  const stone = (x0, x1, z0, z1, y0, y1, b = b0) => { const n = max(1, round((x1 - x0) / 1.1)), m = round((y1 - y0) / .62), c = ['#8f897c', '#9d978a', '#858074', '#a59f91', '#7d786d']; prism(b, rect(x0, x1, z0, z1), -5, y1, '#77726a');
    for (const s of [-1, 1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, o = j % 2 ? .35 : 0, a = max(x0, x0 + (i + o) * w), e = min(x1, x0 + (i + 1 + o) * w), z = s > 0 ? z1 + .05 : z0 - .05, y = y0 + j * (y1 - y0) / m, h = (y1 - y0) / m; const P = [[a + .03, y + .03, z], [e - .03, y + .03, z], [e - .03, y + h, z], [a + .03, y + h, z]]; b.pushQuad(WALL, ...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), c[floor5(b)]); } };
  const W = 2 * hx / 5;
  for (const s of [-1, 1]) stone(s > 0 ? W * 1.5 + .25 : -hx - .3, s > 0 ? hx + .3 : -W * 1.5 - .25, -2.1, 2.1, -.6, 3.1);
  // Fortress wall running on from both sides, its outer face level with the front of the pavilion, following the slope.
  for (const [x, z, L, a, y] of [[-11.2, 3.7, 7.6, 0, 3.2], [-19.2, 3.8, 8.6, 0, 4], [11.6, 3.9, 8.2, .16, 3.1], [19.6, 2.4, 8.4, .2, 3.3]]) { const w = at(b, x, z, a); stone(-L / 2, L / 2, -1.5, 1.5, -.6, y, w); flat(w, rect(-L / 2, L / 2, -1.5, 1.5), y + .02, '#b7a78f');
    for (let i = 0; i < L / 1.15 - .5; i++) { const u = -L / 2 + .6 + i * 1.15; addBox(w, u - .47, u + .47, y, y + .8, .95, 1.5, '#9a9488'); addBox(w, u - .52, u + .52, y + .8, y + .92, .88, 1.57, '#7d786d'); } }
  // Tall posts on stone feet, open below, floor and rail above.
  for (let i = 0; i <= 5; i++) for (const z of [-hz, 0, hz]) { const x = -hx + i * W; lathe(b, x, z, [[.42, -4], [.36, .75]], '#a8a296', { sides: 6 }); lathe(b, x, z, [[.25, .75], [.22, F + 3.1]], RED, { sides: 7 }); }
  addBox(b, -hx - .75, hx + .75, F - .32, F, -hz - .75, hz + .75, '#7b4a33', 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, -hx - .8, hx + .8, F - .36, F + .04, s * (hz + .72), s * (hz + .84), GREEN);
  for (const [p, q] of [[[hx + .7, hz + .7], [-hx - .7, hz + .7]], [[-hx - .7, -hz - .7], [hx + .7, -hz - .7]], [[hx + .7, -hz - .7], [hx + .7, hz + .7]], [[-hx - .7, hz + .7], [-hx - .7, -hz - .7]]]) { const f = wallFrame(q, p); for (const y of [.42, .85]) rib(b, f, 0, f.L, F + y, F + y + .09, -.05, .05, RED); const n = round(f.L / 1.2); for (let i = 0; i <= n; i++) rib(b, f, f.L * i / n - .05, f.L * i / n + .05, F, F + .95, -.05, .05, i % 2 ? GREEN : RED); }
  walls(b, hx, hz, F, F + 3.1, ['ooooo', 'oo', 'ooooo', 'oo'], { r: .22, brackets: .7, cols: false, slim: true });
  flat(b, rect(-hx, hx, -hz, hz), F + 3.3, '#5d4434', { up: false });
  paljak(b, { ex: 9, ez: 5.1, gx: 6.4, tile: { ...TILE, ridge: '#b9b4a8' }, y0: F + 3.75, yR: F + 6.9, lift: .5, hx, hz, pitch: .6, segs: 2, end: .7 });
  addBox(b, -1.2, 1.2, F + 2.55, F + 3.35, -hz - .4, -hz - .25, '#26332f', 0, { bottom: true }); letters(b, '공북루', { y: F + 2.7, z: -hz - .41, h: .5, hex: '#e4dfcf', depth: .03, dir: [-1, 0] }); // the name board hangs on the inner side
  for (const s of [-1, 1]) addBox(b, s * (W * .5 - .32), s * (W * .5 - .22), .1, 3.4, .1, 1.35, '#5e3626'); // open plank gate
  for (let i = 0; i < 12; i++) addBox(b, W * 1.05, W * 1.95, -1, F * (i + 1) / 13, -hz - 3.8 + i * .32, -hz - 3.48 + i * .32, '#8a5b40');
  await finishSite(b, { id: 'gongju-gongsanseong-gongbungnu', name: '공주 공산성 공북루', en: 'Gongju Gongsanseong Fortress, Gongbungnu North Gate', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.464661, lon: 127.12667, ry: PI - .6136, town: false,
    footprint: [[-24, 1.8], [-9.6, 1.8], [-9.6, -7], [9.6, -7], [9.6, 1.6], [24, -.6], [24, 3.6], [9.6, 6], [-24, 6]], coll: [[-hx - .3, -W * 1.5, -2.2, 2.2, 4.1], [W * 1.5, hx + .3, -2.2, 2.2, 4.1], [-23.5, -7.4, 2.2, 5.3, 5], { pts: [7.4, 2.9, 24, .1, 24, 3.2, 7.8, 6], h: 4.2 }],
    notes: 'North gate of the fortress towards the Geum river. Documented (https://dh.aks.ac.kr/Edu/wiki/index.php/%EA%B3%B5%EC%A3%BC_%EA%B3%B5%EC%82%B0%EC%84%B1): two storey pavilion, five by two bays, hip and gable roof, passage through the middle bay, repaired in 1964. The name board hangs under the eaves on the inner side and the upper floor is open on all four sides (https://ko.wikipedia.org/wiki/%EA%B3%B5%EC%A3%BC_%EA%B3%B5%EB%B6%81%EB%A3%A8). Place, heading and roof size follow the mapped outline (17.5 x 9 m); the roof, its pale ridges and the line of the fortress wall on both sides were compared with satellite imagery. Heights, stonework, the height of the wall, stair, colours and board are estimates, the real board is lettered in Chinese characters.' });
};

// ---- museums --------------------------------------------------------------------------------------------------------
const METAL = { cap: '#6a7074', pan: '#5a6064', edge: '#43484b', ridge: '#4b5053', lime: '#5a6064' };
// Low hipped metal roof with deep eaves over a rectangle.
function hip(b, x0, x1, z0, z1, y, rise, over = 1.6, tile = METAL) {
  const w = (x1 - x0) / 2, d = (z1 - z0) / 2, k = min(w, d) + over;
  skirt(at(b, (x0 + x1) / 2, (z0 + z1) / 2), { ex: w + over, ez: d + over, tx: max(.05, w + over - k), tz: max(.05, d + over - k), y0: y + .2, y1: y + .2 + rise, lift: 0, bow: 0, pitch: 1.6, segs: 1, hx: w, hz: d, under: ['#8b8a84', '#8b8a84'], hipR: .12, tile });
  if (w > d) addBox(b, x0 - over + k, x1 + over - k, y + rise, y + rise + .4, (z0 + z1) / 2 - .15, (z0 + z1) / 2 + .15, tile.ridge); else addBox(b, (x0 + x1) / 2 - .15, (x0 + x1) / 2 + .15, y + rise, y + rise + .4, z0 - over + k, z1 + over - k, tile.ridge);
}
// Granite wall on an outline: plinth, panel joints, a cornice.
function granite(b, P, y1, { hex = '#c4bcac', base = '#8f897d', joint = '#a69f90', step = 3.2, rows: R = [], bay = 6, y0 = -5, top = false } = {}) {
  prism(b, P, y0, y1, hex, { top, roofHex: '#8a8d8b' }); const O = outward(P);
  O.forEach((p, i) => { const f = wallFrame(p, O[(i + 1) % O.length]); if (f.L < 1) return;
    pane(b, f, 0, f.L, y0, 1.1, .05, base); for (let y = 1.1 + step; y < y1 - .5; y += step) pane(b, f, 0, f.L, y - .03, y + .03, .02, joint);
    const n = max(1, round(f.L / bay)); for (let k = 1; k < n; k++) pane(b, f, f.L * k / n - .03, f.L * k / n + .03, 1.1, y1, .02, joint);
    rib(b, f, 0, f.L, y1 - .45, y1, 0, .3, R[0] || base, { ends: false }); });
}
// Narrow full height window slots, n on the wall from p to q.
const slots = (b, p, q, n, y0, y1, w = .9) => { const f = wallFrame(p, q); for (let i = 0; i < n; i++) { const u = f.L * (i + .5) / n; pane(b, f, u - w / 2 - .12, u + w / 2 + .12, y0 - .12, y1 + .12, .04, '#6d6a63'); pane(b, f, u - w / 2, u + w / 2, y0, y1, .07, '#3a4c57', b.rng() < .35 ? LIT : GLASS); } };

sites['gongju-national-museum'] = async () => {
  // Drawn along the mapped axes (x to the south-east, z to the south-west) and turned so that the entrance side is +z.
  const raw = createHeritageBuilder({ seed: 71, emissive: [.74, .62, .4], waterOpts: { rough: .15, metal: .35 } }), b = at(raw, 0, 0, PI / 2), tn = ([x, z]) => [z, -x], tb = ([x0, x1, z0, z1, h]) => [z0, z1, -x1, -x0, h];
  const ROOF = '#b9c1c3', EDGE = '#dfe1df', ST = '#c3beb2';
  // Exhibition wing: long gabled hall, pale metal on the plaza side, dark solar panels on the other side.
  { const x0 = -18.6, x1 = 12.6, z0 = -75.4, z1 = -3, xr = -5.6, y = 9.6, yr = 13.6, P = rect(x0 + .6, x1 - .6, z0 + .6, z1 - .6); granite(b, P, y, { hex: ST, step: 2.1, bay: 5.4, y0: -9 });
    for (const [z, s] of [[z0 + .6, -1], [z1 - .6, 1]]) { const T = [[x0 + .6, y, z], [x1 - .6, y, z], [xr, yr - .2, z]]; b.pushTri(WALL, ...(s > 0 ? T : [T[1], T[0], T[2]]), '#cfc9bc'); }
    const n = 60; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n; b.pushQuad(WALL, [x0 - .3, y + .05, a], [x0 - .3, y + .05, c], [xr, yr, c], [xr, yr, a], i % 2 ? '#d9d9d5' : '#cdcecb'); b.pushQuad(WALL, [x1 + .3, y + .05, c], [x1 + .3, y + .05, a], [xr, yr, a], [xr, yr, c], '#b4b9ba'); }
    // Panel rows a hand above the roof, with thin pale joints.
    const S = (u, z) => [xr + .9 + (x1 - .4 - xr - .9) * u, yr + .16 - (yr - y) * ((.9 + (x1 - .4 - xr - .9) * u) / (x1 + .3 - xr)), z]; for (let j = 0; j < 9; j++) for (let i = 0; i < 18; i++) { const a = z0 + .8 + (z1 - z0 - 1.6) * i / 18, c = z0 + .8 + (z1 - z0 - 1.6) * (i + 1) / 18 - .14; b.pushQuad(WALL, S((j + .97) / 9, c), S((j + .97) / 9, a), S(j / 9, a), S(j / 9, c), (i + j) % 3 ? '#232c3d' : '#273145'); }
    for (const s of [0, 1]) addBox(b, s ? x1 - .6 : x0 - .3, s ? x1 + .3 : x0 + .6, y - .4, y + .05, z0, z1, '#7d8284', 0, { bottom: true }); addBox(b, xr - .45, xr + .45, yr - .1, yr + .3, z0, z1, '#a9aeae');
    slots(b, [x1 - .6, z0 + 4], [x1 - .6, z1 - 12], 11, 1.6, 8, 1.1); slots(b, [x0 + 3, z0 + .6], [x1 - 3, z0 + .6], 5, 0, 7.6, 1.4);
    // Plaza front: a tall stone wall that hides the eave, deep dark bays between square piers, a tall glazed bay, small windows and the name.
    prism(b, rect(x0 - .3, x0 + .5, z0 - .2, z1 + .2), -9, 11.7, ST, { roofHex: EDGE }); const f = wallFrame([x0 - .3, z1 + .2], [x0 - .3, z0 - .2]), U = z => z1 + .2 - z;
    for (let y = 1.9; y < 11.4; y += .95) pane(b, f, 0, y > 9 ? f.L : U(-31), y - .02, y + .02, .02, '#a5a094'); for (let u = 3; u < f.L; u += 4) pane(b, f, u - .02, u + .02, u < U(-31) ? -1 : 9.2, 11.7, .02, '#a5a094');
    const p0 = U(-33), n0 = 7, w = (f.L - 1.2 - p0) / n0; pane(b, f, p0 - .4, f.L - .4, -4, 9, .04, '#20262a'); for (let i = 0; i < n0; i++) { for (let k = 0; k < 3; k++) pane(b, f, p0 + i * w + .9 + k * (w - 1.8) / 3 + .08, p0 + i * w + .9 + (k + 1) * (w - 1.8) / 3 - .08, .5, 8.6, .07, '#36444c', b.rng() < .3 ? LIT : GLASS); for (const y of [2.6, 4.7, 6.8]) pane(b, f, p0 + i * w + .8, p0 + (i + 1) * w - .8, y, y + .12, .09, '#1d2225'); }
    for (let i = 0; i <= n0; i++) rib(b, f, p0 + i * w - .85, p0 + i * w + .85, -7, 9.1, 0, 1.5, ST, { under: false }); rib(b, f, p0 - .85, p0 + n0 * w + .85, 9, 11.7, 0, 1.5, ST);
    rib(b, f, U(-26.4), U(-31.2), .4, 9.4, 0, .9, '#2c383f', { bucket: GLASS }); for (let i = 0; i <= 3; i++) rib(b, f, U(-26.4) + i * 1.6 - .06, U(-26.4) + i * 1.6 + .06, .4, 9.4, .9, 1, '#8b9194', { under: false }); for (let k = 0; k <= 6; k++) rib(b, f, U(-26.4), U(-31.2), .4 + k * 1.5 - .05, .4 + k * 1.5 + .05, .9, .98, '#8b9194');
    for (const z of [-13, -20]) for (let k = 0; k < 4; k++) pane(b, f, U(z) - 1.7, U(z) + 1.7, 1.6 + k * 1.95, 2.5 + k * 1.95, .05, '#2f3c44', b.rng() < .4 ? LIT : GLASS);
    letters(b, '국립공주박물관', { x: x0 - .32, y: 9.75, z: -16.5, h: 1.25, hex: '#a98a3c', dir: [0, 1], depth: .12 }); }
  // Education and office wing: flat metal roofs at slightly different heights with pale edges.
  const block = (x0, x1, z0, z1, y, hex = ST) => { const P = rect(x0, x1, z0, z1); granite(b, P, y, { hex, step: 2.1, bay: 4.8, y0: -5, top: true }); parapet(b, P, y, .55, EDGE); flat(b, inset(outward(P), .3), y + .08, ROOF); const n = round((x1 - x0) / 3); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; b.pushQuad(WALL, [x - .06, y + .1, z1 - .4], [x + .06, y + .1, z1 - .4], [x + .06, y + .1, z0 + .4], [x - .06, y + .1, z0 + .4], '#a7b0b3'); } };
  block(-44, -25, 13.4, 41.6, 9.4); block(-25, -6.6, 12, 38, 10); block(-6.6, 12.2, 12, 39.4, 9.4); block(18, 36, 14, 48, 9.6, '#b6ad9d'); block(12.2, 18, 14, 29, 8.4); block(12.2, 18, 36, 46.6, 7.2);
  block(-44, -16.6, 41.6, 50, 5.2); prism(b, rect(12.4, 17.8, 29, 36), -5, .4, '#8f8a7e');
  block(-6.6, 6.2, -3, 12, 9); // spine between the two wings
  // Glazed entrance lobby at the inner corner, porch on piers over the way from the plaza.
  prism(b, rect(-14, -6.6, -2.8, 12), -4, 7, '#50656f', { bucket: GLASS, roofHex: '#3a434b' }); windows(b, [-14, 12], [-14, -2.8], { y0: .3, floors: 2, fh: 3.3, bay: 1.9, style: 'curtain', lit: .8, glass: '#46606c', frame: '#d6d8d6', margin: .2 });
  { const f = wallFrame([-14, 12], [-14, -2.8]); for (const u of [5.6, 8]) pane(b, f, u, u + 1.9, .3, 3.1, .25, '#33454f', LIT); }
  prism(b, rect(-20, -14, -1.6, 11.4), -4, .25, '#b0a899'); for (let i = 0; i < 12; i++) addBox(b, -19.4, -14, 6.2, 6.55, -1.4 + i * 1.12, -1.1 + i * 1.12, '#8f9496', 0, { bottom: true }); for (const z of [-1.5, 11.2]) addBox(b, -19.8, -14, 5.75, 6.2, z - .2, z + .2, '#7c8183', 0, { bottom: true }); addBox(b, -19.9, -19.4, 5.75, 6.3, -1.7, 11.4, '#7c8183', 0, { bottom: true }); for (const z of [-1.4, 4.8, 11]) prism(b, rect(-19.95, -19.35, z - .3, z + .3), -4, 5.75, ST, { top: false });
  addBox(b, -21.6, -20, -4, .1, -1.6, 11.4, '#b8b1a3');
  // Low roofs with solar panels on the car park side.
  prism(b, rect(6.4, 19, 0, 13.6), -4, 4.6, ST, { roofHex: '#a9afb0' }); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) flat(b, rect(6.9 + i * 2.4, 9.15 + i * 2.4, .5 + j * 2.6, 2.95 + j * 2.6), 4.7, '#232c3d'); prism(b, rect(12, 19, -12.6, -1), -4, 4, ST, { roofHex: '#8d9395' });
  windows(b, [36, 48], [18, 48], { y0: .6, floors: 2, fh: 4.1, bay: 3, style: 'ribbon', lit: .4, frame: '#d1d0ca', margin: .8 }); windows(b, [36, 14], [36, 48], { y0: .6, floors: 2, fh: 4.1, bay: 3.4, style: 'ribbon', lit: .4, frame: '#d1d0ca', margin: .8 });
  windows(b, [-44, 33], [-44, 14], { y0: .3, floors: 4, fh: 2.15, bay: 2.3, style: 'curtain', lit: .25, glass: '#2f3c44', frame: '#a2a7a8', margin: 1.4 }); windows(b, [-17, 50], [-44, 50], { y0: .3, floors: 1, fh: 4.2, bay: 3.4, style: 'curtain', lit: .5, glass: '#46606c', frame: '#d1d0ca', margin: 1 }); windows(b, [12, 39.4], [-6, 39.4], { y0: .5, floors: 2, fh: 4.1, bay: 3.2, style: 'ribbon', lit: .4, frame: '#d1d0ca', margin: .8 });
  // Guardian beast of the royal tomb, a large stone copy on the plaza.
  { const s = at(b, -63.5, 13.5, PI + .3, -.95, 1.05), c = '#8e8a7e'; lathe(s, 0, 0, [[4.3, .9], [4.3, 1.03], [.02, 1.04]], '#47663f', { sides: 20 });
    const blob = (x, y, z, rx, ry, rz) => lathe(s, x, z, Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + PI * i / 6; return [max(.01, cos(a)), y + sin(a) * ry]; }), c, { sides: 12, sx: rx, sz: rz });
    blob(0, 2.55, -.2, 1.05, .95, 2.15); blob(0, 3.05, 1.65, .8, .85, .85); addBox(s, -.5, .5, 2.55, 3.05, 2.2, 2.65, c); addBox(s, -.42, .42, 2.62, 2.74, 2.64, 2.68, '#7a3c30');
    for (const x of [-.6, .6]) for (const z of [-1.4, 1.1]) addBox(s, x - .3, x + .3, 1.05, 2.1, z - .35, z + .35, c); tube(s, [[0, 3.8, 1.6], [0, 4.5, 1.4], [.05, 4.75, 1]], .1, '#5b4c3f', { sides: 5 }); for (const x of [-.95, .95]) addBox(s, x - .08, x + .08, 2.3, 2.9, -1.2, .8, '#7d796d'); }
  for (const z of [-24.5, -22.5, -20.5]) flagpole(b, -28, z, 9);
  await finishSite(raw, { id: 'gongju-national-museum', name: '국립공주박물관', en: 'Gongju National Museum', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.465486, lon: 127.112206, ry: -.781 - PI / 2, town: false,
    footprint: [[-20, -77], [14, -77], [14, -14], [20, -14], [20, 12.5], [37.5, 12.5], [37.5, 49.5], [11, 49.5], [11, 41], [-15, 41], [-15, 51.5], [-45.5, 51.5], [-45.5, 12], [-20, 12]].map(tn), coll: [[-18, 12, -74.8, -3.6, 14], [-44, -6.6, 12, 41.6, 10], [-6.6, 18, -3, 39.4, 10], [18, 36, 14, 48, 10], [12.2, 18, 36, 46.6, 8], [-44, -16.6, 41.6, 50, 6], [-14, -6.6, -2.8, 12, 7], [6.4, 19, -12.6, 13.6, 5], [-65.4, -61.6, 10.8, 16.2, 3.4]].map(tb),
    notes: 'Outline and heading from the mapped building, roof plan and position compared with satellite imagery: a long gabled exhibition wing with a pale roof side and dark solar panels on the other side, a wing of flat roofed blocks, a spine between them, and the entrance at the inner corner towards the plaza. Documented by the architects (https://junglim.com/en/natl-gongju-museum/): two floors over one basement, building area 5,093 m2, exhibition wing apart from the education and office wing, finished 2003. The plaza front (stone wall with deep dark bays between piers, small windows, gold lettering, dark glazed front of the other wing, entrance between them, big guardian beast on a round green mat) was compared with a published photograph. Heights and the other sides are estimates.' });
};

sites['buyeo-national-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 93, emissive: [.78, .62, .38], waterOpts: { rough: .15, metal: .3 } }), G = '#c9c4b9', DECK = '#dcdad2', BLUE = { cap: '#87a0ad', pan: '#7b95a3', edge: '#5d7380', ridge: '#91a8b3', lime: '#91a8b3' }, GR = { cap: '#928c81', pan: '#847e74', edge: '#625e57', ridge: '#9a958a', lime: '#9a958a' };
  const slotWall = (q, p, y0, y1, bay = 4.6) => { const f = wallFrame(p, q), n = max(1, round(f.L / bay)); slots(b, p, q, n, y0, y1, min(1.5, f.L / n * .4)); };
  // Exhibition hall: sloping tiled band, pale flat ring, second slope and a pale flat top (t: x0, x1, z0, z1 of the top).
  const hall = (x0, x1, z0, z1, t, y, oct) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ex = (x1 - x0) / 2, ez = (z1 - z0) / 2, h = at(b, cx, cz), P = rect(x0 + 1.7, x1 - 1.7, z0 + 1.7, z1 - 1.7), y1 = y + 2.1;
    granite(b, P, y + .3, { hex: G, step: 1.9, bay: 4.6, y0: -7 });
    skirt(h, { ex, ez, tx: ex - 3.4, tz: ez - 3.4, y0: y, y1, lift: 0, bow: 0, pitch: .7, segs: 1, hx: ex - 1.7, hz: ez - 1.7, under: ['#b9b1a1', '#a79f90'], hipR: .16, tile: GR });
    flat(b, rect(x0 + 3.3, x1 - 3.3, z0 + 3.3, z1 - 3.3), y1 - .05, DECK); parapet(b, rect(x0 + 3.3, x1 - 3.3, z0 + 3.3, z1 - 3.3), y1 - .1, .4, '#cfccc2');
    if (oct) return;
    const T = rect(...t), I = rect(x0 + 5.8, x1 - 5.8, z0 + 5.8, z1 - 5.8);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = 14, L = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k];
      for (let k = 0; k < n; k++) { const a = L(I[i], I[j], k / n), c = L(I[i], I[j], (k + 1) / n), d = L(T[i], T[j], (k + 1) / n), e = L(T[i], T[j], k / n); b.pushQuad(WALL, [c[0], y1, c[1]], [a[0], y1, a[1]], [e[0], y1 + 3.2, e[1]], [d[0], y1 + 3.2, d[1]], k % 2 ? GR.cap : GR.pan); } }
    prism(b, T, y1 + 3.15, y1 + 3.55, '#c9c6bc', { roofHex: '#e2e0d9' });
  };
  hall(28, 61.5, -45.5, -23.5, [37.5, 54.5, -36, -29.5], 10); hall(63.5, 91, -39.5, -15.5, [72, 83.5, -30, -23], 11.8); hall(61, 97.5, -14.5, 10, [69, 90, -5, 2], 10); hall(41.5, 71, 10.5, 31.5, [51.5, 63, 19.5, 23], 8.2);
  slotWall([61.5 - 1.7, -43.8], [29.7, -43.8], 5.4, 8.2); slotWall([97.5 - 1.7, 8.3], [97.5 - 1.7, -12.8], 4.6, 8.2); slotWall([72, 8.3], [95.8, 8.3], 3.2, 8.2); slotWall([43.2, 29.8], [69.3, 29.8], 2.4, 5.8); slotWall([43.2, 17], [43.2, 29.8], 2.4, 5.8); slotWall([69.3, 29.8], [69.3, 12.2], 2.4, 5.8); slotWall([89.3, -17], [89.3, -37.8], 7, 10);
  // Octagonal lobby in the middle: glazed drum, sloping roof, pale ring, round skylight, on a blue flat deck.
  const C = [[25, -23.5], [61, -23.5], [61, 10.5], [41.5, 10.5], [41.5, 16], [32, 16], [22.6, 7.5], [22.6, -5], [25, -5]];
  prism(b, C, -7, 5.6, G, { roofHex: '#8ba2ae' }); parapet(b, C, 5.6, .7, '#d9d6cc');
  // Main entrance on the slanted face: a deep granite fascia on two round columns, dark glass doors, rough stone band above, steps.
  { const F3 = [[41.5, 16], [32, 16], [22.6, 7.5], [22.6, -5], [19.6, -5], [19.6, 8.83], [30.84, 19], [41.5, 19]]; prism(b, F3, 3.9, 5.2, '#d3cfc5', { bottom: true, roofHex: '#bab6ac' }); prism(b, F3, -7, .45, '#b7b1a6');
    for (const [p, q, u0, u1, n] of [[[41.5, 16], [32, 16], 1.4, 8, 4], [[32, 16], [22.6, 7.5], 1.8, 10.8, 7], [[22.6, 7.5], [22.6, -5], 2.4, 10.4, 5]]) { const f = wallFrame(p, q); pane(b, f, 0, f.L, 5.25, 5.35, .03, '#8d887d'); rib(b, f, 0, f.L, 5.75, 6.35, 0, .3, '#c2bdb1'); pane(b, f, u0, u1, .5, 3.85, .05, '#22282c'); for (let i = 0; i < n; i++) { const w = (u1 - u0) / n; pane(b, f, u0 + i * w + .1, u0 + (i + 1) * w - .1, .6, 3.75, .08, '#37464e', n === 7 && i > 1 && i < 5 ? LIT : GLASS); } }
    const e = at(b, 25.22, 13.92, -.735); for (const x of [-4.9, 4.9]) lathe(e, x, -.9, [[.72, .45], [.72, .7], [.55, .8], [.52, 3.55], [.68, 3.7], [.68, 3.9]], '#d3cfc5', { sides: 14 });
    prism(e, rect(-6.4, 6.4, -.2, 2.2), -7, .45, '#c3bdb2'); stairs(e, -6.4, 6.4, 2.2, -.7, .45, '#c3bdb2'); letters(e, '국립부여박물관', { x: .4, y: 4.2, z: .02, h: .72, hex: '#8a867d', depth: .1 }); for (let i = 0; i < 9; i++) pane(e, wallFrame([4.6 - i, -2.96], [3.75 - i, -2.96]), 0, .7, 5.38, 5.7, .06, '#5d5a53'); }
  { const cx = 44.5, cz = -6.5, o8 = { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 }, k = 1 / cos(PI / 8);
    lathe(b, cx, cz, [[11.6 * k, 5.6], [11.6 * k, 8.2]], '#4d646f', { ...o8, bucket: LIT }); for (let i = 0; i < 24; i++) { const a = PI / 8 + (i / 3 | 0) * PI / 4, A = a + PI / 4, t = (i % 3) / 3, p = [cos(a) * (1 - t) + cos(A) * t, sin(a) * (1 - t) + sin(A) * t]; tube(b, [[cx + p[0] * 11.65 * k, 5.6, cz + p[1] * 11.65 * k], [cx + p[0] * 11.65 * k, 8.3, cz + p[1] * 11.65 * k]], .16, '#cfc8b9', { sides: 4 }); }
    lathe(b, cx, cz, [[11.6 * k, 8.1], [13.2 * k, 8.2], [13.2 * k, 8.6]], '#a9a497', o8); const cols = [GR.cap, GR.pan], N = 6;
    for (let s = 0; s < 8; s++) for (let i = 0; i < N * 2; i++) { const a = PI / 8 + s * PI / 4, A = a + PI / 4, P = (r, t, y) => [cx + r * k * (cos(a) * (1 - t) + cos(A) * t), y, cz + r * k * (sin(a) * (1 - t) + sin(A) * t)], t = i / N / 2, u = (i + 1) / N / 2; b.pushQuad(WALL, P(13.2, u, 8.6), P(13.2, t, 8.6), P(9, t, 11.9), P(9, u, 11.9), cols[i % 2]); }
    lathe(b, cx, cz, [[9 * k, 11.85], [9 * k, 12.3], [8.5 * k, 12.3], [8.5 * k, 12]], '#cfccc2', o8); lathe(b, cx, cz, [[8.5 * k, 12.02], [.02, 12.04]], '#dcdad2', o8);
    lathe(b, cx, cz, [[5.2, 12], [5.2, 12.7], [4.9, 12.7]], '#c9ccca', { sides: 20 }); lathe(b, cx, cz, [[4.9, 12.7], [3.4, 13.4], [.02, 13.8]], '#5f8296', { sides: 20, bucket: GLASS }); for (let i = 0; i < 10; i++) { const a = i * PI / 5; tube(b, [[cx + 5 * cos(a), 12.75, cz + 5 * sin(a)], [cx + 3.4 * cos(a), 13.47, cz + 3.4 * sin(a)], [cx, 13.87, cz]], .06, '#cfd3d3', { sides: 4 }); } }
  // Entrance wing, flat roofed, with the porch, and the square pavilion with an octagonal roof to the west.
  const F = [[-3, -29], [18.5, -29], [18.5, -23], [25, -23], [25, -5], [-3, -5]]; granite(b, F, 6.4, { hex: G, step: 1.9, bay: 5, y0: -6, top: true }); parapet(b, F, 6.4, .8, '#d9d6cc'); flat(b, inset(outward(F), .4), 6.5, DECK);
  prism(b, rect(-14, -3, -29, -25), -6, 5.2, G, { roofHex: DECK }); parapet(b, rect(-14, -3, -29, -25), 5.2, .6, '#d9d6cc'); slotWall([0, -5], [24, -5], 1.2, 5);
  prism(b, rect(-13, -1.6, -13, -9.6), -5, 5, '#4d646f', { bucket: GLASS, roofHex: DECK }); windows(b, [-1.6, -9.6], [-13, -9.6], { y0: .2, floors: 1, fh: 4.6, bay: 1.9, style: 'curtain', lit: .9, margin: .2 });
  prism(b, rect(-14, -.6, -13.5, -6.4), 5, 5.8, '#d2ccbf', { bottom: true, roofHex: '#ebe8e0' }); for (const x of [-12.8, -9, -5.6, -1.8]) lathe(b, x, -7.2, [[.36, -5], [.32, 5]], '#cfc7b7', { sides: 10 }); prism(b, rect(-14, -.6, -9.6, -5.6), -5, .2, '#b2a999');
  hall(-37.5, -15, -28, 0, 0, 5.4, true); slotWall([-35.8, -1.7], [-16.7, -1.7], .2, 3.8); slotWall([-35.8, -26.3], [-35.8, -1.7], .2, 3.8); slotWall([-16.7, -1.7], [-16.7, -9], .4, 3.8, 3.5); slotWall([-16.7, -26.3], [-35.8, -26.3], 1.4, 3.8);
  { const o8 = { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 }, k = 1 / cos(PI / 8); lathe(b, -26, -13, [[7.6 * k, 7.4], [4.7 * k, 9.6]], (a, i) => [GR.cap, GR.pan][(i ?? a) % 2], o8); lathe(b, -26, -13, [[4.7 * k, 9.55], [4.7 * k, 9.95], [.02, 10]], '#dcdad2', o8); }
  prism(b, rect(-32, -22, 0, 4.6), 2.9, 3.4, '#e6e3da', { bottom: true }); for (const x of [-31.3, -22.7]) prism(b, rect(x - .3, x + .3, 3.6, 4.2), -5, 2.9, G, { top: false }); pane(b, wallFrame([-22.5, -1.7], [-31.5, -1.7]), .6, 8.4, -.6, 2.6, .2, '#4d646f', LIT);
  // West wing: two big halls under blue metal gable roofs over a pale flat building, and a lower blue lean-to in front.
  const Y = -2.4, L = [[-114, -72], [-104, -72], [-104, -31], [-77, -31], [-77, -22], [-114, -22]]; granite(b, L, Y + 7.4, { hex: '#cdc4b3', step: 3.4, bay: 5, y0: -9, top: true }); parapet(b, L, Y + 7.4, .9, '#d8d2c4'); flat(b, inset(outward(L), .4), Y + 7.5, '#d3c9b6');
  for (const [x0, x1, z0, z1, zr, y, r] of [[-104, -77, -72, -31, -53, Y + 9.6, Y + 13.4], [-70, -47, -63, -28, -48.5, Y + 8.6, Y + 12]]) {
    const P = rect(x0 + .5, x1 - .5, z0 + .5, z1 - .5); granite(b, P, y, { hex: '#cdc4b3', step: 3.2, bay: 4.6, y0: -9 });
    for (const s of [1, -1]) { const x = s > 0 ? x1 - .5 : x0 + .5, T = [[x, y, z1 - .5], [x, y, z0 + .5], [x, r - .15, zr]]; b.pushTri(WALL, ...(s > 0 ? T : [T[1], T[0], T[2]]), '#c3b9a7'); }
    const n = round((x1 - x0) / 1.15) * 2; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, h = i % 2 ? BLUE.cap : BLUE.pan; b.pushQuad(WALL, [a, y + .1, z1 + .3], [c, y + .1, z1 + .3], [c, r, zr], [a, r, zr], h); b.pushQuad(WALL, [c, y + .1, z0 - .3], [a, y + .1, z0 - .3], [a, r, zr], [c, r, zr], h); }
    addBox(b, x0, x1, y - .35, y + .1, z1 - .5, z1 + .3, BLUE.edge, 0, { bottom: true }); addBox(b, x0, x1, y - .35, y + .1, z0 - .3, z0 + .5, BLUE.edge, 0, { bottom: true }); addBox(b, x0, x1, r - .05, r + .2, zr - .25, zr + .25, BLUE.ridge); }
  slotWall([-47.5, -29], [-47.5, -62], Y + 1.4, Y + 7); slotWall([-77.5, -72], [-103, -72], Y + 3, Y + 7); slotWall([-114, -72], [-114, -22], Y + 1.4, Y + 5.6);
  windows(b, [-77, -22], [-114, -22], { y0: Y + .3, floors: 2, fh: 3.4, bay: 4.6, style: 'grid', lit: .4, glass: '#41555f', frame: '#d8d2c4', margin: 1 });
  prism(b, rect(-77, -70, -62, -28), -8, Y + 6.4, '#cdc4b3', { roofHex: '#d3c9b6' });
  { const x0 = -77, x1 = -47, z0 = -28, z1 = -15.2, yb = Y + 6.6, yf = Y + 4.6; prism(b, rect(x0 + .4, x1 - .4, z0, z1), -8, yf, '#cdc4b3', { top: false }); const n = 52; for (let i = 0; i < n; i++) { const a = x0 + 30 * i / n, c = x0 + 30 * (i + 1) / n; b.pushQuad(WALL, [a, yf, z1 + .7], [c, yf, z1 + .7], [c, yb, z0], [a, yb, z0], i % 2 ? BLUE.pan : '#6f8a99'); }
    for (const s of [1, -1]) { const x = s > 0 ? x1 - .4 : x0 + .4, T = [[x, yf, z1], [x, yf, z0], [x, yb - .1, z0]]; b.pushTri(WALL, ...(s > 0 ? T : [T[1], T[0], T[2]]), '#c3b9a7'); } addBox(b, x0, x1, yf - .3, yf, z1 - .2, z1 + .7, BLUE.edge, 0, { bottom: true });
    windows(b, [x1 - .4, z1], [x0 + .4, z1], { y0: Y + .2, floors: 1, fh: 4, bay: 2.8, style: 'curtain', lit: .6, glass: '#46606c', frame: '#dedbd2', margin: .6 }); }
  prism(b, rect(-100, -87, -22, -17.6), Y + 3.3, Y + 3.8, '#ece9e1', { bottom: true }); for (const x of [-99, -88]) prism(b, rect(x - .3, x + .3, -18.6, -18), -8, Y + 3.3, '#cdc4b3', { top: false });
  // Stone basin on its stand and two banner poles beside the red paved forecourt.
  lathe(b, 14, 8, [[1.1, -4], [1.1, .3], [.55, .35], [.5, .95], [.85, 1.05], [1.15, 1.6], [1.2, 2.4], [1.08, 2.4], [1, 1.9]], '#aaa396', { sides: 16 }); for (const x of [2, 4.4]) flagpole(b, x, 0, 9);
  await finishSite(b, { id: 'buyeo-national-museum', name: '국립부여박물관', en: 'Buyeo National Museum', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat: 36.276231, lon: 126.918506, ry: .17, town: false, near: 2200,
    footprint: [[-116, -74], [-75, -74], [-75, -65], [-45, -65], [-45, -31], [26, -31], [26, -47], [63, -47], [63, -41], [93, -41], [93, -16], [99, -16], [99, 12], [73, 12], [73, 33], [39.5, 33], [39.5, 20], [30, 20], [18, 9.6], [16, 12], [0, 2], [-15, -4], [-15, 6], [-39, 6], [-39, -13], [-116, -13]],
    coll: [[-114, -77, -72, -22, 11], [-77, -47, -62.5, -15.2, 9], [-35.8, -16.7, -26.3, -1.7, 9], [-14, -3, -29, -13, 6], [-3, 25, -29, -5, 7], [-13, -1.6, -13, -9.6, 5], { pts: C.flat(), h: 9 }, [29.7, 59.8, -43.8, -23.5, 13], [65.2, 89.3, -37.8, -17.2, 13], [61, 95.8, -12.8, 8.3, 13], [43.2, 69.3, 10.5, 29.8, 11], [12.8, 15.2, 6.8, 9.2, 3]],
    notes: 'Position, outline and roof plan of the whole complex compared with satellite imagery: the exhibition building (octagonal lobby with a round skylight, four halls with stepped hipped roofs round it), the flat entrance wing, the square pavilion with an octagonal roof, and the west wing with two blue gabled halls. The map data has only the west wing. Documented (https://encykorea.aks.ac.kr/Article/E0006225): opened in 1993 at the foot of Mt. Geumseong, exhibition, education, office and conservation buildings, the Buyeo stone basin among its stone works. Documented (https://www.ktriptips.com/kor/culture/130062): traditional Korean design with an octagonal central court and four galleries round it. The main entrance (slanted lobby face, granite fascia on two round columns, dark glass, low ribbed roof behind) was compared with a published photograph. All heights, wall stone elsewhere, windows, porches, colours of the walls and the place of the basin are estimates.' });
};

sites['ancient-gongju-seokjangri'] = async () => {
  const b = createHeritageBuilder({ seed: 64, emissive: [.8, .6, .34], waterOpts: { rough: .15, metal: .3 } }), S = '#bfa18b', S2 = '#cdb29d', BAR = '#4b4744', Y = 5, TEAL = '#5c9c86', MINT = '#7cb79c';
  // Museum set into the slope under a planted flat roof, a lower west wing, faceted canopy points towards the plaza.
  const main = [[-13.4, -11], [6.6, -11], [6.6, -20.6], [38.6, -20.6], [35.6, -8], [33.4, 11], [-14, 11]], west = [[-24.6, -1.6], [-13.8, -1.6], [-14, 11], [-19, 15.2], [-25.2, 9.6]];
  prism(b, main, -8, Y, S, { roofHex: '#4c6a41' }); prism(b, west, -8, 2.6, '#8d8578', { roofHex: TEAL }); parapet(b, west, 2.6, .45, '#8fb3a5');
  const O = outward(main); parapet(b, main, Y, .5, S2, { t: .45 });
  O.forEach((p, i) => { const f = wallFrame(p, O[(i + 1) % O.length]), n = max(1, round(f.L / 6)); pane(b, f, 0, f.L, -8, -.9, .08, '#8f8578'); for (const y of [.55, 2.95]) pane(b, f, 0, f.L, y - .04, y + .04, .03, '#7d6a5c'); rib(b, f, 0, f.L, 3.5, Y + .5, 0, .22, S2, { ends: false }); // pale concrete with a deep upper band
    const front = f.at(0, 0, 0)[2] > 10.9 && f.at(f.L, 0, 0)[2] > 10.9; for (const u of front ? [-13.6, -5.1, 6.45, 16.1, 26.8].map(x => p[0] - x) : Array.from({ length: n + 1 }, (_, k) => max(.15, min(f.L - .15, f.L * k / n)))) rib(b, f, u - .09, u + .09, -1.2, 4.1, 0, .3, BAR, { under: false });
    const m = round(f.L / 2.4); for (let k = 0; k <= m; k++) { const u = max(.1, min(f.L - .1, f.L * k / m)); rib(b, f, u - .04, u + .04, Y + .5, Y + 1.35, -.3, -.22, '#59736a', { under: false }); } for (const y of [Y + .9, Y + 1.3]) rib(b, f, 0, f.L, y, y + .06, -.3, -.22, '#59736a', { ends: false }); });
  windows(b, [-19, 15.2], [-25.2, 9.6], { y0: -2, floors: 1, fh: 4, bay: 2, style: 'curtain', lit: .5, glass: '#46606c', frame: '#4a433b', margin: .6 }); windows(b, [-14, 11], [-19, 15.2], { y0: -2, floors: 1, fh: 4, bay: 2, style: 'curtain', lit: .5, glass: '#46606c', frame: '#4a433b', margin: .6 });
  // Worn paths and shrubs on the roof, the raised pale green roof of the main hall.
  const PATH = [[-9, 1.5], [-2, -2.5], [6, -5], [11, -11], [18, -16], [30, -16.4], [33, -10], [31.6, 4], [24, 7.4]]; for (let i = 1; i < PATH.length; i++) { const [a, c] = [PATH[i - 1], PATH[i]], L = hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L * .55, nz = (c[0] - a[0]) / L * .55; b.pushQuad(WALL, [a[0] + nx, Y + .04, a[1] + nz], [c[0] + nx, Y + .04, c[1] + nz], [c[0] - nx, Y + .04, c[1] - nz], [a[0] - nx, Y + .04, a[1] - nz], '#6f7a50'); }
  for (let i = 0; i < 16; i++) { const [x, z] = [[-11, -8], [-6, -8.4], [-1, -8.6], [4, -8], [9, -18], [13, -18.6], [24, -18.8], [35, -18], [33.6, -4], [9, 2], [5, 8], [-9, 8], [12, 8.4], [30.6, 8.6], [14, -4], [-3, 4]][i], r = .6 + b.rng() * .5; lathe(b, x, z, [[r, Y], [r * .85, Y + r * .7], [.05, Y + r * 1.2]], ['#3f5f38', '#57753f', '#486a3d'][i % 3], { sides: 7 }); }
  { const R = rect(17, 27.8, -9, 2.2); prism(b, R, Y, Y + 2, '#a9c7b7', { roofHex: MINT }); parapet(b, R, Y + 2, .35, '#dfe9e2'); windowsAll(b, R, { y0: Y + .3, floors: 1, fh: 1.6, bay: 1.8, style: 'ribbon', sill: .25, head: .2, lit: .5, glass: '#46606c', frame: '#d5ddd8' }); lathe(b, 1.6, 5.6, [[1.9, Y], [1.7, Y + 1], [.1, Y + 2.1]], '#75827f', { sides: 8, smooth: false }); }
  // Entrance porch with a point in the middle: deep beige fascia leaning back, dark glass doors on both sides of a stone pillar. A second canopy at the east end.
  for (const [C, lo] of [[[[-4.6, 11], [-4.6, 13], [.7, 16.2], [6, 13], [6, 11]], 1.15], [[[16.4, 11], [16.4, 12.6], [21, 17.4], [26.4, 17.4], [26.4, 11]], 1.6]]) { const c = [C.reduce((t, p) => t + p[0], 0) / 5, 11], In = C.map(([x, z]) => [c[0] + (x - c[0]) * .9, 11 + (z - 11) * .88]), O = outward(C), I2 = O.map(p => In[C.indexOf(p)]);
    prism(b, C, lo, 2.5, S2, { bottom: true, top: false }); flat(b, In, 3.5, TEAL); O.forEach((p, i) => { const j = (i + 1) % 5, k = I2[i], l = I2[j]; if (p[1] === 11 && O[j][1] === 11) return; b.pushQuad(WALL, [O[j][0], 2.5, O[j][1]], [p[0], 2.5, p[1]], [k[0], 3.5, k[1]], [l[0], 3.5, l[1]], '#b8977f'); }); }
  const glassRun = (p, q, y0, y1, n, door = -1) => { const f = wallFrame(p, q); pane(b, f, 0, f.L, y0, y1, 0, BAR); for (let i = 0; i < n; i++) { const w = f.L / n; pane(b, f, i * w + .07, (i + 1) * w - .07, y0 + .07, y1 - .07, .05, i === door ? '#26313a' : '#46606c', i === door ? LIT : GLASS); } };
  glassRun([5.5, 12.6], [1.4, 15], -1.05, 1.15, 4, 2); glassRun([0, 15], [-4.1, 12.6], -1.05, 1.15, 4, 1); glassRun([5.5, 11], [5.5, 12.6], -1.05, 1.15, 1); glassRun([-4.1, 12.6], [-4.1, 11], -1.05, 1.15, 1);
  prism(b, [[0, 14.4], [0, 15.1], [.7, 15.55], [1.4, 15.1], [1.4, 14.4]], -2, 1.2, '#aeb1ae'); prism(b, [[-5, 11], [-5, 13.4], [.7, 16.9], [6.4, 13.4], [6.4, 11]], -8, -1.05, '#a8a298'); for (const [x, z] of [[20.8, 16.2], [25.6, 16.4]]) lathe(b, x, z, [[.26, -8], [.24, 1.6]], '#7f786c', { sides: 8 });
  // Left of the porch a dark panel with five big stone tools, right of it a long ribbon window.
  { const f = wallFrame([-5.4, 11], [-13, 11]); pane(b, f, .1, f.L - .1, -.35, 2.05, .06, '#c9cbc8'); pane(b, f, .3, f.L - .3, -.12, 1.82, .09, '#3f4a52'); for (let i = 0; i < 5; i++) { const p = f.at(1 + i * 1.4, 0, .16); lathe(b, p[0], p[2], [[.04, .1], [.34, .5], [.36, .95], [.05, 1.55]], ['#d0a15c', '#d8d6ce', '#c79a63', '#b98a57', '#c4a37c'][i], { sides: 6, sz: .4 }); } }
  glassRun([15.8, 11.02], [6.9, 11.02], -.1, 1.95, 6); glassRun([25.8, 11.02], [16.9, 11.02], -1.3, 1.95, 6, 3);
  // Big cat on the porch roof and two posts with a stone lashed on top beside the plaza.
  { const B = (x, y, z, r, h, sx, col) => lathe(b, x, z, [[.05, y - h], [r, y - h * .3], [r, y + h * .3], [.05, y + h]], col, { sides: 7, sx }); B(-3.3, 4.15, 12.3, .32, .42, 2.3, '#b98442'); B(-2.45, 4.6, 12.3, .32, .34, 1, '#c08f4e'); for (const x of [-3.9, -2.8]) for (const z of [12.12, 12.5]) addBox(b, x - .1, x + .1, 3.45, 4, z - .09, z + .09, '#a87538'); tube(b, [[-4, 4.2, 12.3], [-4.5, 4.5, 12.3], [-4.6, 5, 12.3]], .06, '#8e6130', { sides: 4 });
    for (const x of [-10.5, 12]) { lathe(b, x, 28, [[.42, -8], [.36, 1.4]], '#8a5f47', { sides: 8 }); lathe(b, x, 28.25, [[.1, .1], [.72, .4], [.72, .85], [.12, 1.2]], '#b7a180', { sides: 8 }); tube(b, [[x - .4, .2, 28.75], [x + .4, 1, 28.75]], .06, '#5b4a38', { sides: 4 }); } }
  prism(b, rect(-14, 26.4, 10.9, 14.6), -8, -1.5, '#a39c8e');
  for (const [x0, x1, z0, z1, h] of [[26.6, 31, 12.6, 20, .9], [21.6, 26.4, 17.6, 20, .4]]) prism(b, rect(x0, x1, z0, z1), -8, h, '#b9674a', { roofHex: '#d8704c' }); // low orange roofed stores
  // Paleolithic shelters rebuilt on the grass beside the plaza: pole frames under hides and reeds.
  for (const [x, z, r, y] of [[24.6, 26, 2.2, -3.2], [31, 25.6, 2.4, -2.8], [28.4, 33, 2.5, -4]]) { lathe(b, x, z, [[r, y - 3], [r, y + .5], [r * .62, y + 2], [.3, y + 3.1]], (k, i) => ['#8a7450', '#9b8259', '#7c6846', '#a08a62'][(i * 3 + k) % 4], { sides: 11, smooth: false });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; tube(b, [[x + cos(a) * r * 1.04, y, z + sin(a) * r * 1.04], [x + cos(a) * r * .66, y + 2, z + sin(a) * r * .66], [x - cos(a) * .3, y + 3.7, z - sin(a) * .3]], .06, '#5f4a34', { sides: 4 }); }
    const w = wallFrame([x + .6, z + r * .87], [x - .6, z + r * .87]); pane(b, w, 0, 1.2, y, y + 1.5, .12, '#2a221b'); }
  // Large copy of a hand axe on a plinth on the plaza.
  { const x = 0, z = 24, y = -3; addBox(b, x - 1.1, x + 1.1, y - 3, y + .5, z - .8, z + .8, '#9b9488'); lathe(b, x, z, [[.5, y + .5], [.95, y + 1.1], [.9, y + 1.7], [.55, y + 2.5], [.04, y + 3.2]], (k, i) => ['#6d6a62', '#7f7b71', '#5f5c55'][(i * 2 + k) % 3], { sides: 9, sz: .45, smooth: false }); }
  await finishSite(b, { id: 'ancient-gongju-seokjangri', name: '공주 석장리 구석기 유적', en: 'Gongju Seokjangri Paleolithic Site', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.447625, lon: 127.189542, ry: -.44, town: false,
    footprint: [[-15, -12.4], [5.4, -12.4], [5.4, -22], [40.2, -22], [37, -8], [34.6, 12], [32.4, 21], [22, 21], [16, 13], [6, 13], [.6, 17.6], [-13, 13], [-19, 16.6], [-26.6, 10.4], [-26, -3], [-15, -3]], coll: [{ pts: main.flat(), h: 6 }, { pts: west.flat(), h: 3 }, [26.6, 31, 12.6, 20, 1.2], [21.6, 26.4, 17.6, 20, .6]],
    notes: 'Seokjangri Museum at the Paleolithic site by the Geum river. Outline from the mapped building; heading, planted green roof with worn paths, raised pale green roof, lower west wing, pointed canopy edges and small orange roofs compared with satellite imagery. Documented (https://encykorea.aks.ac.kr/Article/E0069359): opened in 2006, open air display with rebuilt Paleolithic shelters; https://www.ktriptips.com/kor/culture/1184872: position, statues and stone tool copies outside. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=616cb816-6c48-4c48-847b-d971fe7a38ad): low beige wall with a deep upper band, dark posts and a railing on top, porch coming to a point with a deep beige fascia over dark glass doors and a stone pillar, dark panel with five stone tools to the left, ribbon window to the right, big cat on the porch, posts with lashed stones on the plaza. Heights, the east canopy, the other sides and the number and place of the shelters and the hand axe are estimates.' });
};

sites['county-buyeo-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.74, .64, .42], waterOpts: { rough: .16, metal: .35 } }), P = rect(-29, 28.6, -16.8, 1.2), W = '#cfc8b9', D = '#8d8779', G = '#417c5e';
  prism(b, P, -5, 15.6, W, { roofHex: G }); prism(b, inset(P, -.08), -5, 1, D, { top: false });
  windowsAll(b, P, { y0: .9, floors: 4, fh: 3.6, bay: 3.2, style: 'ribbon', sill: .95, head: .75, lit: .35, glass: '#3f5663', frame: '#e2dfd6', minEdge: 5 });
  const f = wallFrame([28.6, 1.2], [-29, 1.2]), g = wallFrame([-29, -16.8], [28.6, -16.8]), c = 23.8; // c: middle of the entrance bay along the front
  for (const w of [f, g]) for (let i = 0; i <= 18; i++) { const u = max(.3, min(w.L - .3, w.L * i / 18)); if (w === g || abs(u - c) > 7.2) rib(b, w, u - .26, u + .26, -5, 15.6, 0, .42, W, { under: false }); }
  parapet(b, inset(P, .3), 15.6, 1.1, '#c5beaf', { t: .5 }); rib(b, f, 0, f.L, 15.2, 15.6, 0, .55, '#b8b0a0');
  // Entrance bay: tall glazed strip, name above, green canopy of three panels on posts over the drive.
  rib(b, f, c - 7, c + 7, -5, 16.9, 0, .55, '#b8b0a0'); windows(b, [28.6 - c + 5.6, 1.78], [28.6 - c - 5.6, 1.78], { y0: 5.4, floors: 3, fh: 3.2, bay: 2.2, style: 'curtain', lit: .6, glass: '#486270', frame: '#d9dad6', margin: .1 });
  windows(b, [28.6 - c + 5.6, 1.78], [28.6 - c - 5.6, 1.78], { y0: .25, floors: 1, fh: 3.9, bay: 2.2, style: 'curtain', lit: .9, glass: '#4a6470', frame: '#d9dad6', margin: .1 });
  letters(b, '부여군청', { x: 28.6 - c, y: 15.25, z: 1.75, h: 1.25, hex: '#2f4a56', depth: .14 });
  for (let i = 0; i < 3; i++) { const x = -3 + i * 5.2; prism(b, rect(x + .12, x + 5.08, 1.8, 6.6), 4.55, 4.72, '#58b06c', { bottom: true }); } for (const z of [1.9, 6.5]) addBox(b, -3.1, 12.7, 4.3, 4.6, z - .14, z + .14, '#e4e6e3', 0, { bottom: true }); for (let i = 0; i < 4; i++) { const x = -3 + i * 5.2; addBox(b, x - .12, x + .12, 4.5, 4.8, 1.8, 6.6, '#e4e6e3', 0, { bottom: true }); lathe(b, x, 6.3, [[.17, -4], [.17, 4.4]], '#d9dad6', { sides: 8 }); }
  prism(b, rect(-3.4, 13, 1.2, 5.4), -4, .2, '#b2ab9d'); stairs(b, -3.4, 13, 5.4, -.15, .2, '#b2ab9d', { n: 2 });
  // Green roof deck with solar panels on frames at both ends, a stair head and plant between them.
  const solar = (x0, x1, z0, z1, y) => { const n = round((x1 - x0) / 2.1), m = round((z1 - z0) / 3.4); for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .5]) for (const z of [z0 + .5, z1 - .5]) addBox(b, x - .1, x + .1, 15.6, y, z - .1, z + .1, '#9aa0a1'); prism(b, rect(x0, x1, z0, z1), y - .12, y, '#6d7476', { bottom: true }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) flat(b, rect(x0 + (x1 - x0) * i / n + .06, x0 + (x1 - x0) * (i + 1) / n - .06, z0 + (z1 - z0) * j / m + .06, z0 + (z1 - z0) * (j + 1) / m - .06), y + .03, (i + j) % 2 ? '#2f3c44' : '#35434b'); };
  solar(-28.2, -9.4, -15.6, -.2, 18.4); solar(12.6, 22.6, -14, -.2, 18.4);
  prism(b, rect(-1.2, 5.4, -14.6, -7.2), 15.6, 18.5, '#c5beaf', { roofHex: G }); parapet(b, rect(-1.2, 5.4, -14.6, -7.2), 18.5, .5, '#c5beaf'); prism(b, rect(-5.6, -3, -9.6, -7), 15.6, 17.2, '#e3e2dc'); for (const x of [7.2, 9.4]) prism(b, rect(x - .8, x + .8, -13.6, -11.6), 15.6, 17, '#a9afb0'); prism(b, rect(24.4, 27.6, -14.8, -12.4), 15.6, 17.8, '#b9b4a8');
  for (let i = 0; i < 4; i++) flagpole(b, -18 + i * 2.4, 7.4, 10, ['#f4f4f2', '#dfe8f4', '#e3efe0', '#f3ecd6'][i]); prism(b, rect(-19.4, -9.4, 6.6, 8.2), -3, .5, '#b2ab9d');
  await finishSite(b, { id: 'county-buyeo-hall', name: '부여군청', en: 'Buyeo County Office', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat: 36.2757, lon: 126.909899, ry: PI / 2,
    footprint: [[-30, -17.8], [32.4, -17.8], [32.4, 2.5], [14, 2.5], [14, 11.6], [-8, 11.6], [-8, 8.8], [-20, 8.8], [-20, 2.5], [-30, 2.5]], coll: [[-29, 28.6, -16.8, 1.2, 17], [-19.4, -9.4, 6.6, 8.2, .5]],
    notes: 'Outline and heading from the mapped building, position, green roof deck, dark raised panels on the roof, stair head and the green canopy over the entrance compared with satellite imagery. No published description was found: the four floors, height, stone, windows, sign and small roof plant are estimates.' });
};

// ---- Gongju Hyanggyo ------------------------------------------------------------------------------------------------
sites['hyanggyo-gongju'] = async () => {
  const b = createHeritageBuilder({ seed: 16, emissive: [.8, .55, .25] });
  // Wall of rubble and lime under a tile cap, level on each length.
  const fence = (x0, z0, x1, z1, y, h = 1.7) => { const L = hypot(x1 - x0, z1 - z0), w = at(b, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), y);
    addBox(w, -L / 2, L / 2, -5, .55, -.28, .28, '#8c867a'); addBox(w, -L / 2, L / 2, .55, h, -.24, .24, '#cdbb98'); // tan field stones in lime
    for (const s of [1, -1]) { const f = wallFrame([s * L / 2, s * .24], [-s * L / 2, s * .24]); for (let i = 0; i < L * 1.6; i++) { const u = .2 + b.rng() * (L - .7), v = .6 + (i % 4) * .26, d = .22 + b.rng() * .22; pane(w, f, u, u + d, v, v + .19, .02, ['#a58a63', '#b59a70', '#94805f', '#8f897d'][floor5(b) % 4]); } }
    for (const s of [1, -1]) { const P = [[-s * L / 2, h - .05, s * .55], [s * L / 2, h - .05, s * .55], [s * L / 2, h + .4, 0], [-s * L / 2, h + .4, 0]]; w.pushQuad(WALL, ...P, TILE.pan); for (let i = 0; i < L / 1.1; i++) { const u = s * (-L / 2 + i * 1.1); w.pushQuad(WALL, [u, h - .01, s * .55], [u + s * .32, h - .01, s * .55], [u + s * .32, h + .44, 0], [u, h + .44, 0], TILE.cap); } }
    addBox(w, -L / 2, L / 2, h + .34, h + .52, -.1, .1, TILE.ridge); };
  const base = (h, hx, hz, y, steps = [0]) => { addBox(h, -hx, hx, -5, y, -hz, hz, '#a59e91'); addBox(h, -hx - .1, hx + .1, y - .16, y + .01, -hz - .1, hz + .1, '#bdb6a8'); for (const x of steps) stairs(h, x - .9, x + .9, hz + .1, -.5, y, '#aaa396'); };
  { const h = at(b, 1, -14.3, 0, 1.2); // shrine hall, gabled, open porch bay in front
    base(h, 6.3, 5, 1.1, [-3.6, 0, 3.6]);
    walls(h, 5.2, 3.7, 1.1, 4.5, ['ooo', 'pp', 'ppp', 'pp'], { r: .25, brackets: .6, slim: true, wide: 1.1 }); bays(h, [5.2, 1.7], [-5.2, 1.7], 'ddd', 1.1, 4.5, { r: .22, fine: 3, lit: .3, wide: 1.1 });
    gabled(h, { gx: 6.1, gz: 5.4, y1: 5, yR: 9.1, over: .8, end: .5, soffit: 1.7, gable: LIME, pitch: .55 }); }
  { const h = at(b, 0, 10.8, 0, -1); // lecture hall, hip and gable
    base(h, 7.6, 4, 1, [-4, 0, 4]); walls(h, 6.7, 3.1, 1, 4, ['pdddp', 'pwp', 'pwdwp', 'pwp'], { r: .22, brackets: .45, slim: true, fine: 3, lit: .5 });
    paljak(h, { ex: 8.4, ez: 4.75, gx: 5.6, y0: 4.35, yR: 7.7, lift: .45, hx: 6.7, hz: 3.1, pitch: .55, segs: 2, end: .5 }); }
  // Three door gates: the inner one before the shrine court, the outer one at the foot of the slope.
  for (const [z, y, w] of [[2.3, -.1, 4], [38.6, -6.7, 3.4]]) { const g = at(b, 0, z, 0, y); base(g, w + .3, 1.5, .45, [0]);
    walls(g, w, 1.05, .45, 3.1, ['ooo', 'p', 'ooo', 'p'], { r: .16, brackets: .25, lite: true, wide: 1.15, sides: 6 }); const f = wallFrame([w, 0], [-w, 0]);
    for (let i = 0; i < 3; i++) { const u0 = f.L * [0, .317, .683][i] + .16, u1 = f.L * [.317, .683, 1][i] - .16, m = (u0 + u1) / 2; for (const [a, c] of [[u0, m - .03], [m + .03, u1]]) { rib(g, f, a, c, .55, 2.75, -.04, .04, '#7d3527'); pane(g, f, a, c, .55, 2.75, -.05, '#7d3527'); for (const v of [1, 2.2]) pane(g, f, a, c, v, v + .1, .05, '#4a2a20'); }
      if (z > 30) for (const [q, hex] of [[0, '#c9793f'], [PI, '#3a5fa8']]) for (let k = 0; k < 6; k++) { const P = a => g.pushTri(WALL, f.at(m, 1.65, .07), f.at(m + .62 * cos(a), 1.65 + .62 * sin(a), .07), f.at(m + .62 * cos(a + PI / 6), 1.65 + .62 * sin(a + PI / 6), .07), hex); P(q + .45 + k * PI / 6); } }
    if (z > 30) stairs(g, -w - .2, w + .2, 1.9, -.75, .45, '#a39c8f', { n: 7 });
    gabled(g, { gx: w + .35, gz: 2.3, y1: 3.4, yR: 5.1, over: .45, end: .35, soffit: 1.1, gable: LIME, pitch: .55, segs: 1 }); }
  // East and west side shrines beside the court, the dormitory west of its own yard, two small houses in the east.
  for (const [x, z, a, y, L, d] of [[-9.8, -2, PI / 2, .7, 3.6, 2.1], [10.1, -1.4, -PI / 2, -.7, 3.2, 2.1], [-23.6, 7.4, PI / 2, .2, 4.8, 1.5], [13.4, 8.2, -PI / 2, -2.3, 2.2, 1.4], [13.7, 20.2, -PI / 2, -4, 3.2, 1.6]]) { const h = at(b, x, z, a, y); base(h, L + .5, d + .5, .6); walls(h, L, d, .6, 3, [L > 4.5 ? 'pddwp' : L > 3 ? 'pdp' : 'd', 'p', 'pp', 'p'], { r: .16, brackets: .25, lite: true, fine: 2, sides: 6 }); gabled(h, { gx: L + .4, gz: d + 1.1, y1: 3.3, yR: 3.3 + d + .3, over: .4, end: .3, soffit: 1, gable: LIME, pitch: .6, segs: 1 }); }
  for (const [p, q, y] of [[[-13.6, -24], [-3, -24], 1.9], [[-3, -24], [8.4, -24], 1.8], [[-13.6, -24], [-13.6, -7], 1.8], [[8.4, -24], [14.4, -14], 1], [[14.4, -14], [14.4, -6], -.2], [[-13.6, 5.3], [-4.4, 5.3], .2], [[4.4, 5.3], [15.2, 5.3], -1.4], [[-13.6, -7], [-13.6, 5.3], 1.1], [[-20.8, 1.6], [-13.6, 1.6], .5], [[-20.8, 13.6], [-8.6, 13.6], -.4],
    [[15.6, 24.4], [15.6, 36], -6], [[15.6, 36], [4, 38.6], -7.2], [[-4, 38.6], [-14, 36], -6]]) fence(...p, ...q, y);
  for (let i = 0; i < 6; i++) { const z = 17.4 + i * 3.3; addBox(b, -2.4, 2.4, -12, -2.1 - i * .68, z, z + 3.3, '#c9bfae'); }
  addHongsalmun(b, { cx: 0, cz: 43.6, y: -7.6, width: 5.6, height: 5.4, spikes: 15 });
  for (const [x, z, y, sc, sd] of [[-11, 23.5, -2, 1.25, 3], [15.4, -13.6, .4, 1, 8]]) addZelkovaTree(b, { x, z, y, scale: sc, seed: sd, detail: 'low' });
  await finishSite(b, { id: 'hyanggyo-gongju', name: '공주향교', en: 'Gongju Hyanggyo Confucian School', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.458458, lon: 127.116834, ry: .7, town: false,
    footprint: [[-14.6, -25], [9, -25], [15.8, -14], [15.8, 5], [15.9, 5], [15.9, 37], [4.5, 45], [-4.5, 45], [-15, 37], [-15, 14.8], [-27, 14.8], [-27, 1], [-14.6, 1]],
    coll: [[-4.2, 6.2, -18, -10.6, 7], [-6.7, 6.7, 7.7, 13.9, 6], [-11.9, -7.7, -5.6, 1.6, 4], [8, 12.2, -4.6, 1.8, 3], [-25.1, -22.1, 2.6, 12.2, 3.5], [12, 14.8, 6, 10.4, 1.4], [12.1, 15.3, 17, 23.4, .3], [-13.9, 8.4, -24.3, -23.7, 3.6], [-13.9, -13.3, -24, 5.3, 3], [-13.6, -4, 5, 5.6, 2], [4, 15.2, 5, 5.6, .4], [-20.8, -13.6, 1.3, 1.9, 2.2], [-20.8, -8.6, 13.3, 13.9, 1.3]],
    notes: 'Moved about 640 m from the old rough point to the address (Hyanggyo 1-gil 26, coordinates in https://www.ktriptips.com/kor/tourspot/1954463). Places and roof sizes of the shrine hall, inner gate, side shrines, lecture hall, dormitory with its yard, two small houses, court walls and the paved way to the outer gate were compared with satellite imagery, trees hide part of the shrine hall. Documented (https://encykorea.aks.ac.kr/Article/E0004510): shrine hall of three bays with a gable roof, lecture hall with a hip and gable roof, inner and outer three door gates, side shrines, dormitory, book store, red spiked gate, moved here in 1623. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=037e36bd-34c0-4d04-a436-693c7e521e57): the wide red spiked gate over the approach, the outer gate of three red door bays with orange and blue round signs above a wide flight of stone steps, and walls of tan field stone under tiles. The small side gate right of the approach is not modelled. Heights, colours, bay counts apart from the shrine hall, what the small houses are, the place of the red gate and part of the outer walls are estimates.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
