// Chungju Hyanggyo and the Yeonhahyeop footbridge in Goesan. Models of the actual places instead of shared archetypes.
// What is published and what is estimated is in each notes field. The hanok helpers follow gongju-buyeo.mjs.
// Run: node scripts/regional-landmarks/chungcheong/historic-sites.mjs [id ...]
import { createHeritageBuilder, addBox, addZelkovaTree, addKoreanPine, addHongsalmun, addStrut, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, LIT, rect, flat, prism, wallFrame, pane, rib, lathe, tube, stairs, letters, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const floor5 = b => Math.floor(b.rng() * 5);
const { cos, sin, hypot, PI, max, min, round, abs } = Math;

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
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(b, [0, .3, .65, 1].map(v => [sx * (ex - (ex - tx) * v), Y(ex - (ex - tx) * v, v, ex, tx) + .1 + (v ? 0 : .1), sz * (ez - (ez - tz) * v)]), hipR, tile.ridge, { sides: 5 });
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
      const E = [0, .5, 1].map(v => [s * X, y(X, v), q * gz * (1 - v)]);
      for (let i = 0; i < 2; i++) { const [a, c] = [E[i], E[i + 1]], lo = p => [p[0], p[1] - .42, p[2]]; b.pushQuad(WALL, lo(a), lo(c), c, a, barge); b.pushQuad(WALL, lo(c), lo(a), a, c, barge); }
      tube(b, E.map(p => [p[0] - s * .25, p[1] + .1, p[2]]), .15, tile.ridge, { sides: 5 });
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
  gabled(b, { gx: gx - .5, gz: ez * (1 - g), y1, yR, pitch, end, chimiHex, gable, barge, lift: 0, bow: 0, segs: 1 });
}
const RED = '#8d3a2b', GREEN = '#3c6b5a', LIME = '#ded6c4', PAPER = '#cdb98c';
// One side of a timber building on a wall frame, bays between columns from y0 to y1. kinds: one letter a bay.
// d leafed doors, w window with upright bars, p plaster, o open.
function bays(b, p, q, kinds, y0, y1, { r = .2, red = RED, wide = 1, cols = true, lit = .4, brackets = 0, bars = 7, fine = 3, sides = 6, lite = false, slim = false, first = true } = {}) {
  const f = wallFrame(p, q), n = kinds.length, mid = (n - 1) / 2, W = [...kinds].map((_, i) => (i === mid ? wide : 1)), sum = W.reduce((a, c) => a + c, 0), U = [0];
  W.forEach(w => U.push(U.at(-1) + w / sum * f.L));
  if (cols) U.forEach((u, i) => { if (i < n && (i || first)) { const c = f.at(u, 0, 0); lathe(b, c[0], c[2], [[r * 1.08, y0], [r * .9, y1]], red, { sides }); } });
  rib(b, f, 0, f.L, y1 - .38, y1, -.12, .12, red, { ends: false }); rib(b, f, -.2, f.L + .2, y1 - .08, y1 + .1, -.2, .2, GREEN);
  [...kinds].forEach((k, i) => {
    const a = U[i] + r * .7, c = U[i + 1] - r * .7, w = c - a, top = y1 - .38;
    if (k === 'o') return;
    rib(b, f, a, c, y0, y0 + .22, -.1, .1, red, { ends: false, under: false });
    if (k === 'd') {
      const m = max(2, round(w / (lite ? 1.5 : 1))), t = top - (top - y0 > 4 ? 1.1 : .5); // leaves under a lattice transom
      pane(b, f, a, c, y0 + .22, top, -.06, red);
      for (let j = 0; j < m; j++) { const u = a + w * j / m + .08, v = a + w * (j + 1) / m - .08, L = b.rng() < lit ? LIT : WALL, s = y0 + .22 + (t - y0) * .28;
        pane(b, f, u, v, s, t, -.02, PAPER, L); pane(b, f, u, v, y0 + .3, s - .1, -.02, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u + (v - u) * g / fine - .025, u + (v - u) * g / fine + .025, s, t, .01, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u, v, s + (t - s) * g / fine - .025, s + (t - s) * g / fine + .025, .01, GREEN);
        if (!lite) pane(b, f, u, v, t + .12, top - .08, -.02, GREEN); }
    } else {
      pane(b, f, a, c, y0 + .22, top, -.06, LIME);
      if (k === 'w') { const s = y0 + (top - y0) * .36, t = top - .35, u0 = a + w * .12, u1 = c - w * .12, m = max(3, min(bars, round((u1 - u0) / .42)));
        pane(b, f, u0 - .12, u1 + .12, s - .12, t + .12, -.03, red); pane(b, f, u0, u1, s, t, -.01, '#3b332a');
        for (let j = 0; j < m; j++) pane(b, f, u0 + (u1 - u0) * (j + .22) / m, u0 + (u1 - u0) * (j + .78) / m, s, t, .02, GREEN);
      } else pane(b, f, a, c, (y0 + top) / 2 - .1, (y0 + top) / 2 + .1, .0, red);
    }
  });
  if (brackets) { // plaster band with the Baekje inverted V struts, block brackets over the columns
    const h = brackets; pane(b, f, 0, f.L, y1 + .1, y1 + h + .25, -.05, LIME); rib(b, f, 0, f.L, y1 + h - .12, y1 + h + .12, -.05, .16, red, { ends: false });
    U.forEach((u, i) => {
      if (i || first) { rib(b, f, u - .16, u + .16, y1 + .1, y1 + h * .55, -.05, .45, GREEN, { under: !lite }); if (lite || slim) { if (slim) rib(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); return; } rib(b, f, u - .55, u + .55, y1 + h * .32, y1 + h * .6, -.05, .3, red); rib(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); }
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
// Ground at local points as the game shows it, relative to the origin of a site.
function slopeOf(lat, lon, ry, town) { const [X, Z] = latLonToXZ(lat, lon), at = P => groundAt([[X, Z], ...P.map(([x, z]) => { const [a, c] = toWorld(x, z, ry); return [X + a, Z + c]; })], town).map((h, _, A) => h - A[0]).slice(1); return at; }
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(v + (y[i] - v) * max(0, min(1, t))).toString(16).padStart(2, '0')).join(''); };
const STONES = ['#a8a294', '#98917f', '#b3ab9b', '#8d8778', '#a29782'];
// Low stone base of a vanished building: face slabs between posts, a cap of separate stones round the edge, packed earth inside.
// open: spans [side, from, to] without cap stones (side 0 front, 1 right, 2 back, 3 left), worn: share of missing or sunken stones.
function base(b, x0, x1, z0, z1, top, { h = .75, cap = .62, unit = 1.35, earth = '#a8926b', worn = .12, face = '#8f8877', depth = 5 } = {}) {
  const R = b.rng, S = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]];
  prism(b, rect(x0 + .12, x1 - .12, z0 + .12, z1 - .12), top - depth, top - .14, face, { roofHex: earth });
  for (const [p, q] of S) {
    const f = wallFrame(p, q), n = max(2, round(f.L / unit)), w = f.L / n;
    for (let i = 0; i < n; i++) {
      const u = i * w, c = STONES[floor5(b)], g = R() < worn, d = g ? .1 + R() * .1 : R() * .025;
      const P = [f.at(u + .02, 0, -d * .4), f.at(u + w - .02, 0, -d * .4), f.at(u + w - .02, 0, -cap - R() * .12), f.at(u + .02, 0, -cap - R() * .12)].map(v => [v[0], v[2]]);
      prism(b, P, top - .2 - d * .5, top - d * .5, c);
      pane(b, f, u + .04, u + w - .04, top - h, top - .22, -.06 + R() * .03, STONES[floor5(b)]);
    }
    rib(b, f, 0, f.L, top - h - 2.5, top - h, -.2, .1, '#8a8373', { ends: false });
  }
}
// Rubble patch that once carried a column, and a flat footing stone on some.
function footing(b, x, z, y, r, stone) {
  const n = r < .4 ? 4 : 6; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + b.rng(), q = i ? r * (.45 + .5 * b.rng()) : 0, s = r * (.26 + .14 * b.rng()), t = b.rng() * PI; const P = Array.from({ length: 4 }, (_, k) => { const c = t + k * 1.5708; return [x + q * cos(a) + s * cos(c) * (.8 + .3 * b.rng()), z + q * sin(a) + s * sin(c)]; }); prism(b, P, y - .2, y + .05 + b.rng() * .07, STONES[floor5(b)]); }
  if (stone) lathe(b, x, z, [[r * .62, y - .1], [r * .6, y + .2], [0, y + .21]], '#aca595', { sides: 7, smooth: false });
}
const steps3 = (b, cx, z, y, w, s = 1, n = 3) => { for (let i = 0; i < n; i++) addBox(b, cx - w / 2, cx + w / 2, y - 3, y - .02 - i * .2, min(z + s * i * .32, z + s * (i + 1) * .32), max(z + s * i * .32, z + s * (i + 1) * .32), STONES[i % 5]); for (const k of [-1, 1]) addBox(b, cx + k * (w / 2 + .14) - .14, cx + k * (w / 2 + .14) + .14, y - 3, y - .1, min(z, z + s * n * .32), max(z, z + s * n * .32), '#a39c8c'); };
// Visitor board on two posts.
function board(b, x, z, y, w, h, text, a = 0, size = .3) { const g = at(b, x, z, a, y); for (const s of [-1, 1]) addBox(g, s * (w / 2 - .12) - .07, s * (w / 2 - .12) + .07, -2, h, -.07, .07, '#5a4a3a'); addBox(g, -w / 2, w / 2, h - 1, h, -.05, .1, '#4a3b2e', 0, { bottom: true }); addBox(g, -w / 2 - .1, w / 2 + .1, h, h + .08, -.16, .2, '#6b5642', 0, { bottom: true }); letters(g, text, { y: h - .5 - size / 2, z: .1, h: size, hex: '#e8e0cc', depth: .02 }); }

// ---- Chungju Hyanggyo: lecture hall below, shrine hall on the upper terrace ----------------------------------------------
sites['hyanggyo-chungju'] = async () => {
  const b = createHeritageBuilder({ seed: 1398, emissive: [.8, .55, .25] }), UP = 2.05, LOW = -1.0; // two levels, twelve steps apart
  const fence = (x0, z0, x1, z1, y, h = 1.7) => { const L = hypot(x1 - x0, z1 - z0), w = at(b, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), y);
    addBox(w, -L / 2, L / 2, -4, .7, -.28, .28, '#8c867a'); addBox(w, -L / 2, L / 2, .7, h, -.24, .24, '#cfc5b0'); for (const u of [1.05, 1.4]) addBox(w, -L / 2, L / 2, u, u + .07, -.26, .26, '#9a8d78');
    for (const s of [1, -1]) { const P = [[-s * L / 2, h - .05, s * .55], [s * L / 2, h - .05, s * .55], [s * L / 2, h + .4, 0], [-s * L / 2, h + .4, 0]]; w.pushQuad(WALL, ...P, TILE.pan); for (let i = 0; i < L / 1.1; i++) { const u = s * (-L / 2 + i * 1.1); w.pushQuad(WALL, [u, h - .01, s * .55], [u + s * .32, h - .01, s * .55], [u + s * .32, h + .44, 0], [u, h + .44, 0], TILE.cap); } }
    addBox(w, -L / 2, L / 2, h + .34, h + .52, -.1, .1, TILE.ridge); };
  const pod = (h, hx, hz, y, steps = [0]) => { addBox(h, -hx, hx, -5, y, -hz, hz, '#a59e91'); addBox(h, -hx - .1, hx + .1, y - .16, y + .01, -hz - .1, hz + .1, '#bdb6a8'); for (const x of steps) stairs(h, x - .9, x + .9, hz + .1, 0, y, '#aaa396'); };
  // Upper terrace with a coursed stone face and the twelve steps
  addBox(b, -19.3, 19.3, -5, UP, -31, 5.9, '#978f80'); flat(b, rect(-19.2, 19.2, -30.9, 5.8), UP + .01, '#c3b596');
  { const f = wallFrame([19.3, 5.9], [-19.3, 5.9]), n = 28, w = 38.6 / n; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const u = (i + (r % 2) * .5) * w; if (u + w > 38.61) continue; pane(b, f, u + .03, u + w - .03, UP - .16 - (r + 1) * .74 + .03, UP - .18 - r * .74, .05 + b.rng() * .04, STONES[floor5(b)]); } rib(b, f, 0, 38.6, UP - .16, UP, -.5, .16, '#b9b2a3', { ends: false }); }
  stairs(b, -2, 2, 6.05, LOW + .75, UP, '#b0a99b', { n: 12, tread: .34 }); for (const s of [-1, 1]) prism(b, rect(s > 0 ? 2 : -2.35, s > 0 ? 2.35 : -2, 6, 10.2), -4, (x, z) => (z < 6.3 ? UP + .05 : LOW + 1), '#a39c8d');
  for (const s of [-1, 1]) b.pushQuad(WALL, [s > 0 ? 2 : -2.35, LOW + 1, 10.2], [s > 0 ? 2.35 : -2, LOW + 1, 10.2], [s > 0 ? 2.35 : -2, UP + .05, 6], [s > 0 ? 2 : -2.35, UP + .05, 6], '#bab3a5');
  { const h = at(b, 0, -20.8, 0, UP); // Daeseongjeon, five bays by two, gable roof, mapped roof 16 x 10.5 m
    pod(h, 7.7, 4.5, 1, [-5.2, 0, 5.2]); walls(h, 6.7, 3.4, 1, 4.3, ['ddddd', 'pp', 'ppppp', 'pp'], { r: .24, brackets: .6, slim: true, wide: 1.1, lit: .15, fine: 3 });
    gabled(h, { gx: 7.35, gz: 5.2, y1: 4.8, yR: 8.7, over: .65, end: .55, soffit: 1.7, gable: LIME, pitch: .5 });
    addBox(h, -1.25, 1.25, 4.15, 5.05, 4.42, 4.56, '#23211d', 0, { bottom: true }); letters(h, '대성전', { y: 4.33, z: 4.57, h: .56, hex: '#e8e2d2', depth: .03 }); }
  for (const s of [-1, 1]) { const h = at(b, s > 0 ? 15.5 : -14.6, -9.3, -s * PI / 2, UP); // side shrines, 21 m long roofs
    pod(h, 9.9, 2.45, .55, [-5.4, 5.4]); walls(h, 9.3, 1.9, .55, 3, ['pdpdpdp', 'p', 'ppppppp', 'p'], { r: .16, brackets: .25, lite: true, fine: 2, sides: 6, lit: .1 }); gabled(h, { gx: 10, gz: 3, y1: 3.3, yR: 5.3, over: .4, end: .3, soffit: 1, gable: LIME, pitch: .5, segs: 1 }); }
  { const h = at(b, 0, 17.6, 0, LOW + .75); // Myeongnyundang, five bays by three, hip and gable roof, roof about 14.8 x 10.2 m
    pod(h, 6.6, 4.3, .85, [-2.3, 2.3]); walls(h, 5.7, 3.4, .85, 3.85, ['dooop', 'pwp', 'pwwwp', 'pwp'].map((k, i) => (i ? k : 'doood')), { r: .22, brackets: .4, slim: true, fine: 3, lit: .5, bars: 6 });
    { const f = wallFrame([3.3, 1.2], [-3.3, 1.2]); addBox(h, -3.3, 3.3, .85, 1.25, -3.2, 3.3, '#8d6a48'); pane(h, f, 0, f.L, 1.25, 3.85, 0, '#b9a585'); for (let i = 0; i < 6; i++) { pane(h, f, i * 1.1 + .1, i * 1.1 + 1, 1.35, 3.3, .02, PAPER, i % 2 ? LIT : WALL); for (const u of [.32, .55, .78]) pane(h, f, i * 1.1 + u - .02, i * 1.1 + u + .02, 1.35, 3.3, .04, '#6b4a36'); } pane(h, f, 0, f.L, 3.3, 3.85, .03, LIME); }
    paljak(h, { ex: 7.4, ez: 5.1, gx: 4.9, y0: 4.2, yR: 7.7, lift: .45, hx: 5.7, hz: 3.4, pitch: .5, segs: 2, end: .5 });
    addBox(h, -1.15, 1.15, 3.55, 4.35, 4.25, 4.37, '#23211d', 0, { bottom: true }); letters(h, '명륜당', { y: 3.7, z: 4.38, h: .5, hex: '#e8e2d2', depth: .03 }); }
  // Three door gates. The outer one has a raised middle roof.
  const gate = (z, y, w, tall) => { const g = at(b, 0, z, 0, y); pod(g, w + .35, 1.7, .4); const m = w * .36, H = tall ? 4 : 3;
    for (const x of [-w, -m, m, w]) for (const d of [-1.1, 1.1]) lathe(g, x, d, [[.19, .4], [.16, abs(x) < w ? H : 3]], RED, { sides: 7 });
    for (const [x0, x1, t] of [[-w, -m, 3], [-m, m, H], [m, w, 3]]) { const c = (x0 + x1) / 2; addBox(g, x0, x1, t - .35, t, -.12, .12, RED, 0, { bottom: true }); for (const d of [-1.1, 1.1]) addBox(g, x0, x1, t - .28, t + .05, d - .1, d + .1, GREEN, 0, { bottom: true });
      if (t === H && x0 === -m) for (const s of [-1, 1]) { addBox(g, s * (m - .12) - .04, s * (m - .12) + .04, .55, t - .4, -m + .1, -.1, '#7d3527'); for (const v of [1.1, 2.1]) addBox(g, s * (m - .16) - .05, s * (m - .16) + .05, v, v + .1, -m + .15, -.15, '#4a2a20'); } // open leaves of the middle door
      else for (const [u, v] of [[x0 + .18, c - .02], [c + .02, x1 - .18]]) { addBox(g, u, v, .5, t - .4, -.05, .05, '#7d3527', 0, { bottom: true }); for (const q of [1, 2]) addBox(g, u, v, q, q + .1, -.08, .08, '#4a2a20'); } }
    for (const s of [-1, 1]) addBox(g, s * w - .06, s * w + .06, .5, 3, -1, 1, LIME);
    if (tall) { for (const s of [-1, 1]) { const q = at(g, s * (m + (w - m) / 2 + .12), 0); gabled(q, { gx: (w - m) / 2 + .3, gz: 2.1, y1: 3.15, yR: 4.45, over: .2, end: .15, soffit: .95, gable: LIME, pitch: .5, segs: 1 }); addBox(g, s * m - .08, s * m + .08, 3, 4.4, -1, 1, LIME); }
      gabled(g, { gx: m + .5, gz: 2.4, y1: H + .2, yR: H + 1.8, over: .35, end: .45, soffit: 1.2, gable: LIME, pitch: .5, segs: 1 }); }
    else gabled(g, { gx: w + .4, gz: 2.2, y1: 3.15, yR: 4.7, over: .4, end: .35, soffit: 1, gable: LIME, pitch: .5, segs: 1 }); };
  gate(3.3, UP, 3.7, false); gate(37.6, LOW + .1, 4.2, true);
  // outer gate: blue green painted frieze, red and blue taegeuk on the closed side doors, yellow side panels, low stone step
  { const y = LOW + .1, z = 37.6, cur = (c, r, k) => { // half disc with its comma, k 0 red above, 1 blue below
      const n = 9, up = k ? -1 : 1, P = [], hz = z + .1; for (let i = 0; i <= n; i++) { const a = i / n * PI; P.push([c + r * cos(a), up * r * sin(a)]); } for (let i = 1; i <= n; i++) { const a = i / n * 2 * PI, x = -r + r * i / n * 2; void a; P.push([c + x, .5 * r * sin(PI * (x / r)) * -1]); } return P.map(([x, v]) => [x, y + 1.75 + v, hz]); };
    for (const s of [-1, 1]) { const c = s * 2.856, r = .62; for (const k of [0, 1]) { const P = cur(c, r, k), n = 10; for (let i = 0; i < n - 1; i++) { const a = P[i], d = P[i + 1], e = P[min(P.length - 1, P.length - 1 - i)], f = P[P.length - 2 - i] ?? e; const q = [a, d, f, e], o = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); b.pushQuad(WALL, ...(o > 0 ? q : q.reverse()), k ? '#2f55b0' : '#d9622b'); } }
      addBox(b, s * 4.23 - .05, s * 4.23 + .05, y + .5, y + 2.7, z + 1.12, z + 1.5, '#d3a24a'); }
    for (const [x0, x1, h] of [[-4.2, -1.6, 2.72], [1.6, 4.2, 2.72], [-1.4, 1.4, 3.72]]) { addBox(b, x0, x1, y + h - .3, y + h + .3, z + 1.18, z + 1.26, '#4b9488', 0, { bottom: true }); const n = round((x1 - x0) / .47); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; addBox(b, x - .11, x + .11, y + h - .14, y + h + .14, z + 1.26, z + 1.3, i % 2 ? '#c96a3c' : '#d9cfae', 0, { bottom: true }); } }
    for (const s of [-1, 1]) { const f = wallFrame([s > 0 ? 18.8 : -4.7, z + .3], [s > 0 ? 4.7 : -18.8, z + .3]); pane(b, f, 0, f.L, -1.2, .62, .02, '#a78d68'); for (let u = .2; u < f.L - .3; u += .56) for (let k = 0; k < 4; k++) { const a = u + (k % 2) * .27 + b.rng() * .07, v = -1.1 + k * .43 + b.rng() * .04, w = .36 + b.rng() * .14, q = .28 + b.rng() * .1, C = ['#8f7450', '#b59467', '#7d6a50', '#a8825a', '#c2ab84', '#8a8272'][floor5(b)]; if (a + w > f.L) continue; b.pushQuad(WALL, f.at(a + .05, v, .05), f.at(a + w - .04, v + .03, .05), f.at(a + w, v + q - .06, .05), f.at(a, v + q, .05), C); } } // round field stones in earth
    for (const [x, w] of [[-9.3, 1.1], [-7.9, 1.25]]) { addBox(b, x - w / 2, x + w / 2, -2.2, 1.15, 38.75, 38.87, '#4f5254'); addBox(b, x - w / 2 + .12, x + w / 2 - .12, .2, .95, 38.87, 38.885, '#8b8f90', 0, { bottom: true }); } addBox(b, 9, 9.9, -2.2, .35, 38.7, 38.95, '#6f706c'); addBox(b, 11.2, 11.9, -2.2, .4, 38.6, 38.95, '#b0a68f'); addBox(b, 11, 12.1, .4, .62, 38.45, 39.1, '#a2987f', 0, { bottom: true }); }
  for (const [x0, z0, x1, z1, y] of [[-18.8, -30.4, 18.8, -30.4, UP], [-18.8, -30.4, -18.8, 5.5, UP], [18.8, -30.4, 18.8, 5.5, UP], [-18.8, 3.4, -4, 3.4, UP], [4, 3.4, 18.8, 3.4, UP], [-18.8, 6.1, -18.8, 21, 0], [18.8, 6.1, 18.8, 21, 0], [-18.8, 21, -18.8, 37.6, -.75], [18.8, 21, 18.8, 37.6, -.75], [-18.8, 37.6, -4.6, 37.6, -1.05], [4.6, 37.6, 18.8, 37.6, -1.05]]) fence(x0, z0, x1, z1, y);
  // earth path from the outer gate to the lecture hall between old trees
  for (let i = 0; i < 6; i++) flat(b, rect(-2.6, 2.6, 23 + i * 2.2, 25.2 + i * 2.2), LOW + .62 - i * .1, i % 2 ? '#b9a27c' : '#b39c76');
  for (const [x, z, k, sd] of [[-12.5, 28, 1.05, 5], [12.8, 27, 1.1, 8], [-9, 13.6, .7, 3], [13.5, 14.5, .8, 11]]) addZelkovaTree(b, { x, z, y: z > 20 ? -.9 : -.4, scale: k, seed: sd, detail: 'low' });
  await finishSite(b, { id: 'hyanggyo-chungju', name: '충주향교', en: 'Chungju Hyanggyo Confucian School', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 36.974434, lon: 127.938898, ry: -.03, near: 1500, footprint: rect(-19.4, 19.4, -31.2, 40.4),
    coll: [[-7.8, 7.8, -25.4, -16.2, 9], [-17.1, -12.1, -19.3, .7, 6], [13, 18, -19.3, .7, 6], [-6.7, 6.7, 13.2, 22, 6], [-19.3, -2.3, -31, 6, UP], [2.3, 19.3, -31, 6, UP], [-19.1, -18.5, -30.4, 37.6, 3.8], [18.5, 19.1, -30.4, 37.6, 3.8], [-18.8, 18.8, -30.7, -30.1, 4], [-18.8, -1.4, 3.1, 3.7, 4], [1.4, 18.8, 3.1, 3.7, 4], [-18.8, -1.6, 37.3, 37.9, 3], [1.6, 18.8, 37.3, 37.9, 3]],
    notes: 'Moved about 800 m to the published address (Gyodong 8-gil 3, coordinates in https://www.ktriptips.com/kor/tourspot/1627220), where two mapped halls stand behind each other on one axis. Position, heading, the roofs of the shrine hall, of the two long side shrines, of the inner gate and of the lecture hall, and the path to the south compared with satellite imagery. Documented: faces south on two levels, twelve stone steps between them; below the outer gate with a raised middle roof and the lecture hall, five by three bays, hip and gable roof; above the inner gate, the shrine hall, five by two bays, gable roof, and two gabled side shrines; round columns throughout (https://hangyo.com/mobile/article.html?no=64167). East and west dormitories are listed in the first source, but the imagery shows trees and no roofs beside the path, so none are modelled. Outer gate compared with a public photograph (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=a49c1036-a25b-4f02-a49b-6008c6beb164): raised middle roof, three red door bays with red and blue taegeuk, blue green frieze, walls of round field stones under tiles, two dark notice slabs and old stones beside the gate; the middle door stands open here. Estimates: heights, colours, door patterns, bays of the side shrines, inner gate, other walls and trees.' });
};
// ---- Yeonhahyeop bridge, Goesan Lake: a pointed white arch on each shore, brown walkway between them ----------------------------------------
sites['sky-goesan-yeonhahyeop-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 2016, matteOpts: { rough: .5, metal: .1 }, emissive: [.9, .75, .5] }), lat = 36.739639, lon = 127.837076, ry = -.6708, G = slopeOf(lat, lon, ry, false), g = (x, z = 0) => G([[x, z]])[0];
  const S = 65, E = 75.5, H = 14.4, AH = 16.4, white = '#cdd0cc', steel = '#6f7679', conc = '#9d9a91', wood = '#8a4c3d', plank = '#7b4236', bronze = '#4d3c35', cable = '#5d6467', hw = 1.05;
  const yS = max(g(S), g(S + 5)) + 2.4, yE = yS, yW = max(g(-S), g(-S - 4)) + .1, yF = yW;
  const deckY = x => (x > S ? yE + (yS - yE) * (E - x) / (E - S) : x < -S ? yW + (yF - yW) * (-S - x) / (E - S) : (yW + (yS - yW) * (x + S) / (2 * S)) + 4.6 * (1 - (x / S) ** 2));
  const top = s => (s > 0 ? yS : yW) + H, cz = 1.75, zc = x => .72 + 1.03 * Math.min(1, (S - abs(x)) / 26), cy = x => { const t = (x + S) / (2 * S), ends = top(-1) - .5 + (top(1) - top(-1)) * t; return ends - (ends - deckY(x) - 1.55) * (1 - (x / S) ** 2); };
  // Walkway: plank edges, open steel grating down the middle, side beams, posts, rails and mesh wires.
  const n = 52, X = i => -S + 2 * S * i / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), ya = deckY(a), yc = deckY(c), q = (z0, z1, d, hex) => b.pushQuad(WALL, [a, ya + d, z1], [c, yc + d, z1], [c, yc + d, z0], [a, ya + d, z0], hex);
    const mesh = Math.abs(i - n / 2) < 15; q(-hw, -.38, 0, i % 2 ? wood : plank); q(.38, hw, 0, i % 2 ? plank : wood); q(-.38, .38, -.01, mesh ? '#8f9595' : i % 2 ? '#824739' : '#743d32');
    if (mesh) for (let k = 1; k < 5; k++) { const x = a + (c - a) * k / 5, y = ya + (yc - ya) * k / 5; b.pushQuad(WALL, [x - .035, y + .012, .38], [x + .035, y + .012, .38], [x + .035, y + .012, -.38], [x - .035, y + .012, -.38], '#a7adae'); }
    b.pushQuad(WALL, [a, ya - .16, -hw], [c, yc - .16, -hw], [c, yc - .16, hw], [a, ya - .16, hw], '#6b7174');
    addBox(b, a - .07, a + .07, ya - .34, ya - .1, -cz, cz, steel, 0, { bottom: true });
    for (const s of [-1, 1]) {
      const z = s * hw, w = [[a, ya - .32, z], [c, yc - .32, z], [c, yc + .07, z], [a, ya + .07, z]]; b.pushQuad(WALL, ...(s > 0 ? w : w.reverse()), steel); const v = [[a, ya, z - s * .06], [a, ya + .07, z - s * .06], [c, yc + .07, z - s * .06], [c, yc, z - s * .06]]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), steel);
      for (const [h, r] of [[1.2, .042], [.9, .014], [.6, .014], [.3, .014]]) addStrut(b, [a, ya + h, z], [c, yc + h, z], r, h > 1 ? '#5b4a42' : '#7a6d66'); addStrut(b, [a, ya, z], [a, ya + 1.2, z], .04, bronze);
      if (i) addStrut(b, [a, ya - .2, s * cz], [a, cy(a), s * zc(a)], .024, cable);
    }
  }
  for (const s of [-1, 1]) { tube(b, Array.from({ length: 41 }, (_, i) => { const x = -S + 2 * S * i / 40; return [x, cy(x), s * zc(x)]; }), .085, cable, { sides: 6 }); // main cables, wind cables below
    tube(b, Array.from({ length: 25 }, (_, i) => { const x = -S + 3 + 2 * (S - 3) * i / 24, k = 1 - (x / S) ** 2; return [x, deckY(x) - 1.1 + .5 * k - .9 * (1 - k), s * (cz + 3.4 * (1 - k))]; }), .045, cable, { sides: 5 });
    for (let i = 4; i < n; i += 4) { const x = X(i), k = 1 - (x / S) ** 2; addStrut(b, [x, deckY(x) - .25, s * cz], [x, deckY(x) - 1.1 + .5 * k - .9 * (1 - k), s * (cz + 3.4 * (1 - k))], .02, cable); } }
  // Pylons: a white arch with a pointed crown over the walkway on either shore, cross beam where the cables pass
  for (const e of [-1, 1]) { const N = 26, w = 3.55, y0 = (e > 0 ? yS : yW) - .9, P = t => { const v = 1 - abs(1 - 2 * t); return [(t < .5 ? -1 : 1) * w * (1 - v ** 2.5), y0 + (AH + .9) * v]; }, R = [], X0 = e * S;
    for (let i = 0; i <= N; i++) { const t = i / N, p = P(t), a = P(max(0, t - .01)), c = P(min(1, t + .01)), L = hypot(c[0] - a[0], c[1] - a[1]), m = [-(c[1] - a[1]) / L, (c[0] - a[0]) / L], k = .3 + .3 * Math.abs(2 * t - 1), d = .42 + .22 * Math.abs(2 * t - 1); R.push([[X0 - d, p[1] + m[1] * k, p[0] + m[0] * k], [X0 + d, p[1] + m[1] * k, p[0] + m[0] * k], [X0 + d, p[1] - m[1] * k, p[0] - m[0] * k], [X0 - d, p[1] - m[1] * k, p[0] - m[0] * k]]); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.pushQuad(WALL, R[i][k], R[i + 1][k], R[i + 1][j], R[i][j], k % 2 ? (i % 2 ? '#a9aeab' : '#b2b7b3') : white); }
    for (const s of [-1, 1]) prism(b, rect(X0 - 1.3, X0 + 1.3, s * w - 1.1, s * w + 1.1), g(X0) - 6, y0 + .3, conc); for (const s of [-1, 1]) { const q = [[X0, y0 + 5.4, s * w * .95], [X0, y0 + 7.6, s * w * .55], [X0, y0 + 9.4, 0]]; tube(b, q, .3, white, { sides: 4 }); } addBox(b, X0 - .5, X0 + .5, y0 + .1, y0 + .55, -3.3, 3.3, conc, 0, { bottom: true });
    for (const s of [-1, 1]) addBox(b, X0 - .5, X0 + .5, top(e) - .75, top(e) - .15, s * .72 - .2, s * .72 + .2, steel, 0, { bottom: true }); }
  // Backstays and anchor blocks
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = s * (E + 1.5), z = e * 5.6, y = g(x, z); addStrut(b, [s * S, top(s) - .5, e * .72], [x, y + .9, z], .1, cable); prism(b, rect(x - 1.2, x + 1.2, z - .8, z + .8), y - 4, y + 1, conc); }
  // Round timber platforms behind the arches: on the road side with wide curved steps to the south, a bench ring and a small pale roof
  const disc = (cx, cz0, rad, y, hex, a0 = 0, a1 = 2 * PI) => { const n = 28, P = Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 > 6 ? n : n - 1); return [cx + rad * cos(a), cz0 + rad * sin(a)]; }); prism(b, P, g(cx, cz0) - 5, y, '#7a5544', { roofHex: hex }); return P; };
  const fence = (cx, cz0, rad, y, a0, a1) => { const n = round((a1 - a0) * rad / 1.3), p = i => { const a = a0 + (a1 - a0) * i / n; return [cx + rad * cos(a), cz0 + rad * sin(a)]; }; for (let i = 0; i <= n; i++) { const [x, z] = p(i); addBox(b, x - .05, x + .05, y - .1, y + 1.2, z - .06, z + .06, bronze); if (i < n) { const [u, v] = p(i + 1); for (const h of [.4, .76, 1.12]) addStrut(b, [x, y + h, z], [u, y + h, v], .045, '#5b463d'); } } };
  { const c = S + 5; for (let k = 3; k > 0; k--) disc(c + .3 * k, .75 * k, 5.4 + k * 1.05, yS - k * .6, ['#7f4538', '#8d4f41', '#774035'][k - 1]); disc(c, 0, 5.4, yS, '#8f4f41'); for (const t of [2.1, 3.6]) lathe(b, c, 0, [[t, yS + .012], [t - .12, yS + .012]], '#743d32', { sides: 28 });
    prism(b, rect(S - .6, S + 1.2, -1.6, 1.6), yS - .4, yS + .01, wood); fence(c, 0, 5.2, yS, -1.95, -.35);
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * .17; addBox(b, c + 4.4 * cos(a) - .25, c + 4.4 * cos(a) + .25, yS + .4, yS + .5, 4.4 * sin(a) - .3, 4.4 * sin(a) + .3, '#9b7050', 0, { bottom: true }); if (i % 2 === 0) addBox(b, c + 4.4 * cos(a) - .08, c + 4.4 * cos(a) + .08, yS, yS + .4, 4.4 * sin(a) - .2, 4.4 * sin(a) + .2, steel); }
    const [px, pz] = [S + 18.2, 2.6], y = max(g(px - 2.6, pz), g(px + 2.6, pz)) + .15; prism(b, rect(px - 2.7, px + 2.7, pz - 2.2, pz + 2.2), y - 4, y, '#9a7a66'); for (const u of [-2.2, 2.2]) for (const v of [-1.7, 1.7]) addBox(b, px + u - .09, px + u + .09, y, y + 2.6, pz + v - .09, pz + v + .09, '#6f4b3b');
    for (const s of [1, -1]) { const q = [[px - 2.7 * s, y + 2.6, pz + 2.3 * s], [px + 2.7 * s, y + 2.6, pz + 2.3 * s], [px + 2.7 * s, y + 3.2, pz], [px - 2.7 * s, y + 3.2, pz]]; b.pushQuad(WALL, ...q, '#d9cfc2'); b.pushQuad(WALL, ...q.map(v => [v[0], v[1] - .1, v[2]]).reverse(), '#8a6a55'); } for (const s of [1, -1]) { const x = px + s * 2.7, q = [[x, y + 2.5, pz + 2.3 * s], [x, y + 2.5, pz - 2.3 * s], [x, y + 3.2, pz]]; b.pushTri(WALL, ...q, '#7a5544'); }
    // path of planks from the platform to the road
    for (let i = 0; i < 6; i++) { const x = S + 10 + i * 1.1, v = -1 + i * .1, h = g(x, v) + .12; addBox(b, x, x + 1.05, h - 2, h, v - 1.3, v + 1.3, i % 2 ? '#94695a' : '#8a614f'); } }
  { const c = -S - 5; disc(c, .6, 3.7, yW, '#a1746a'); prism(b, rect(-S - 1.6, -S + .6, -1.5, 1.5), yW - .4, yW + .01, wood); fence(c, .6, 3.55, yW, 1.1, 3.5);
    for (let i = 0; i < 9; i++) { const x = c - 2.6 - i * .42, z = -2 - i * .5, h = g(x, z) + .1; addBox(b, x - .7, x + .7, h - 2, max(h, yW - (i + 1) * .16 * Math.sign(yW - g(c - 6.5, -6.5))), z - .9, z + .9, i % 2 ? '#94695a' : '#80594a'); } }
  // wide front of the platform with a dark fence on both sides of the way in, name in white letters on the right, green board on the left
  prism(b, rect(S + .2, S + 5, -5.6, 5.6), yS - .5, yS + .005, '#7a5544', { roofHex: '#854839' });
  for (const s of [-1, 1]) { const x = S + .5, z = i => s * (1.3 + i * 1.4); for (let i = 0; i < 4; i++) { addBox(b, x - .08, x + .08, yS, yS + 1.3, z(i) - .08, z(i) + .08, bronze); if (i < 3) for (const h of [.3, .62, .94, 1.18]) addStrut(b, [x, yS + h, z(i)], [x, yS + h, z(i + 1)], .045, '#5b463d'); } }
  addBox(b, S + .56, S + .64, yS + .3, yS + 1.12, 1.45, 2.75, '#1f7d55', 0, { bottom: true }); letters(b, '괴산', { x: S + .64, y: yS + .52, z: 2.1, h: .38, dir: [0, -1], hex: '#e9efe9', depth: .02 });
  letters(b, '연하협구름다리', { x: S + .62, y: yS + .74, z: -3.4, h: .5, dir: [0, -1], hex: '#e6e6e0', depth: .1 });
  const PY = [-1, 1].flatMap(e => [-1, 1].map(k => [e * S - 1.3, e * S + 1.3, k * 3.55 - 1.1, k * 3.55 + 1.1, (e > 0 ? yS : yW) + 6]));
  await finishSite(b, { id: 'sky-goesan-yeonhahyeop-bridge', lines: true, name: '괴산 산막이 연하협구름다리', en: 'Yeonhahyeop Suspension Footbridge, Goesan Lake', gu: '충북 괴산군', enGu: 'Goesan, Chungbuk', lat, lon, ry, town: false, near: 2200, night: .8, clear: 2, footprint: [[-77, -8], [77, -8], [86, -2], [86, 7], [72, 9], [-77, 6.5]], coll: PY,
    notes: 'Documented: suspension footbridge between the Sanmagi trail and Chungcheongdo Yangban-gil, 167 m long, 134 m span, 2.1 m wide, opened in 2016 (https://www.telltrip.com/domestic-travel/goesan-yeonhahyup-suspension-bridge-lake-walk/), steel grating in part of the floor (https://www.telltrip.com/domestic-travel/goesan-yeonhyeop-gureumdari-bridge-sanmagi-yetgil/). Position, heading, distance between the two pylons (about 130 m), their form, the brown walkway, the round platforms at both ends and the small roof beside the road compared with satellite imagery. The first source speaks of one upright and one arched pylon; the imagery shows a white arch with a pointed crown on both shores, which the model follows. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=e233babe-993c-4db3-be4d-7d8bfd65ca4c): legs of pale grey plates that meet in a point with a small pointed brace inside, dark cables that run to the crown, red brown planks, dark brown railings, name in white letters on the fence and a green board beside the way in. Estimates: heights and thickness of the pylons, upward bow of the walkway (about 4.6 m, read from its curve in the imagery), level of the two ends, which follow the coarse ground data, cables, railings, steps, benches and lettering.' });
};


for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
