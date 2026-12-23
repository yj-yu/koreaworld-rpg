// West Chungnam (Naepo): Sudeoksa main hall, Haemi fortress gate, provincial office, Yedang bridge and others.
// Outlines and headings come from the mapped buildings, forms from public descriptions listed in the notes.
// Run: node scripts/regional-landmarks/chungcheong/naepo.mjs [id ...]
import { createHeritageBuilder, addBox, addStrut, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { abs, min, max, hypot, PI, cos, sin, round, ceil, floor, sqrt } = Math;

// ---- tiled roofs ----------------------------------------------------------------------------------------------------
// Korean tile roof, ridge along x. hx, hz half size at the eaves, rx half length of the ridge: rx = hx gives an open gable
// roof, smaller a hip-and-gable roof whose hips run at 45 degrees. ey, ry eave and ridge height, L corner lift.
function giwa(b, { cx = 0, cz = 0, hx, hz, rx = hx, ey, ry, L = .35, over = 2, pitch = .34, tile = '#4a4e52', tile2 = '#5b6064', wood = '#6d4a33', gable = '#b99a5a', rafter = .5, curve = 1.22, seg = 6, skirt = 0, crown = '#3f4346' }) { // skirt: only the lowest metres of the slope, a roof that runs round a taller core
  if (skirt) rx = hx - skirt;
  const D = hx - rx, H = d => (ry - ey) * (d / hz) ** curve;
  const lift = (e, d) => L * max(0, 1 - e / (hx * .62)) ** 2 * max(0, 1 - d / hz);
  const yF = (x, d) => ey + H(d) + lift(max(0, hx - abs(x) - (D ? d : 0)), d), yS = (z, d) => ey + H(d) + lift(max(0, hz - abs(z) - d), d);
  const F = (x, d, s) => [cx + x * s, yF(x, d), cz + s * (hz - d)], S = (z, d, s) => [cx + s * (hx - d), yS(z, d), cz - z * s];
  const T = .2, w = d => max(rx, hx - d);
  const rows = (n, d1, d0 = 0) => [d0, d1, n];
  const slope = (f, wd, [d0, d1, n]) => sheet(b, (u, v) => { const d = d1 + (d0 - d1) * v; return f((u * 2 - 1) * wd(d), d); }, 10, n, tile, { thick: T, underHex: wood });
  const cover = (f, a, dm) => { // one line of round cover tiles from the eave up
    const n = max(1, round(seg * dm / hz)), r = .085, h = .1;
    let p = null;
    for (let i = 0; i <= n; i++) {
      const d = dm * i / n, q = [f(a - r, d), f(a, d), f(a + r, d)]; q[1][1] += h; q[0][1] -= .01; q[2][1] -= .01;
      if (p) { b.pushQuad(WALL, p[0], p[1], q[1], q[0], tile2); b.pushQuad(WALL, p[1], p[2], q[2], q[1], tile2); }
      else b.pushQuad(WALL, [q[0][0], q[0][1] - .12, q[0][2]], [q[2][0], q[2][1] - .12, q[2][2]], q[2], q[1], '#7b7f80') && b.pushTri(WALL, [q[0][0], q[0][1] - .12, q[0][2]], q[1], q[0], '#7b7f80');
      p = q;
    }
  };
  for (const s of [-1, 1]) {
    const f = (x, d) => F(x, d, s), g = (z, d) => S(z, d, s);
    if (D) { slope(f, w, rows(3, D)); if (!skirt) slope(f, w, rows(5, hz, D)); slope(g, d => hz - d, rows(3, D)); } else slope(f, w, rows(seg, hz));
    const n = floor(hx * 2 / pitch);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * pitch, a = abs(x); if (a < hx - .15) cover(f, x, a > rx ? hx - a : skirt || hz); }
    if (D) { const m = floor(hz * 2 / pitch); for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * pitch, a = abs(z); if (a < hz - .15) cover(g, z, min(D, hz - a)); } }
    // rafters under the eaves, two rows as in a double eave
    const raf = (q, a, o) => {
      const p0 = q(a, .12), p1 = q(a, o); p0[1] -= T + .1; p1[1] -= T + .1; addStrut(b, p0, p1, .075, '#7d583c');
    };
    const k = floor(hx * 2 / rafter); for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * rafter; raf(f, x, D ? min(over, max(.4, hx - abs(x))) : over); }
    if (D) { const j = floor(hz * 2 / rafter); for (let i = 0; i < j; i++) { const z = (i - (j - 1) / 2) * rafter; raf(g, z, min(over, max(.4, hz - abs(z)))); } }
  }
  const crest = (pts, h, t, hex = crown, low = .05) => { for (let i = 0; i + 1 < pts.length; i++) { // standing ridge of stacked tiles
    const [p, q] = [pts[i], pts[i + 1]], l = hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * t, nz = (q[0] - p[0]) / l * t;
    const c = (o, s, y) => [o[0] + nx * s, o[1] + y, o[2] + nz * s];
    b.pushQuad(WALL, c(p, 1, -low), c(q, 1, -low), c(q, 1, h), c(p, 1, h), hex); b.pushQuad(WALL, c(q, -1, -low), c(p, -1, -low), c(p, -1, h), c(q, -1, h), hex);
    b.pushQuad(WALL, c(p, 1.25, h), c(q, 1.25, h), c(q, 0, h + .12), c(p, 0, h + .12), tile2); b.pushQuad(WALL, c(q, -1.25, h), c(p, -1.25, h), c(p, 0, h + .12), c(q, 0, h + .12), tile2);
    if (!i || i + 2 === pts.length) { const o = i ? q : p, e = i ? [1, -1] : [-1, 1]; b.pushQuad(WALL, c(o, e[0], -low), c(o, e[1], -low), c(o, e[1], h), c(o, e[0], h), '#74787a'); if (pts.length === 2) b.pushQuad(WALL, c(q, 1, -low), c(q, -1, -low), c(q, -1, h), c(q, 1, h), '#74787a'); }
  } };
  const top = Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * (rx - .05); return [cx + x, ry + L * .5 * (x / rx) ** 2, cz]; });
  if (!skirt) crest(top, .5, .16, crown, .1 + L * .5);
  if (!skirt) for (const s of [-1, 1]) { b.pushTri(WALL, [cx + s * rx, ry, cz - .2], [cx + s * rx, ry, cz + .2], [cx + s * rx, ry + .9, cz], '#4a4e52'); addBox(b, cx + s * rx - .18, cx + s * rx + .18, ry + L * .4, ry + L * .5 + .95, cz - .14, cz + .14, '#4a4e52'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const e = D || .0, path = Array.from({ length: 5 }, (_, i) => { const d = hz - (hz - e) * (i / 4) - (D ? 0 : i / 4 * .15); return [cx + sx * (rx - .22), yF(rx - .22, max(d, 0)), cz + sz * (hz - max(d, 0))]; });
    if (!skirt) crest(path, .3, .13);
    if (D) crest(Array.from({ length: 4 }, (_, i) => { const d = D * (1 - i / 3) + .1 * i / 3; return [cx + sx * (hx - d), yF(hx - d, d), cz + sz * (hz - d)]; }), .28, .13);
    // barge boards on the gable
    if (!skirt) for (let i = 0; i < 6; i++) { const [d0, d1] = [D + (hz - D) * i / 6, D + (hz - D) * (i + 1) / 6], x = cx + sx * (rx + .03), p = d => [x, yF(rx, d) - .02, cz + sz * (hz - d)], [P, Q] = [p(d0), p(d1)], W = .42;
      const q = [[P[0], P[1] - W, P[2]], [Q[0], Q[1] - W, Q[2]], Q, P]; b.pushQuad(WALL, ...(sx * sz > 0 ? q : q.reverse()), wood); const i4 = q.map(v => [v[0] - sx * .06, v[1], v[2]]).reverse(); b.pushQuad(WALL, ...i4, wood); }
  }
  if (D && !skirt) for (const s of [-1, 1]) { // closed gable of a hip-and-gable roof
    const x = cx + s * (rx - .35), P = []; for (let i = -5; i <= 5; i++) { const z = i / 5 * (hz - D); P.push([x, yF(rx, hz - abs(z)) - .1, cz + z]); }
    const y0 = yF(rx, D) - .3; for (let i = 0; i < 10; i++) { const [p, q] = [P[i], P[i + 1]], v = [[x, y0, q[2]], [x, y0, p[2]], p, q]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), gable); }
  }
  return { yF, yS };
}
// Beam drawn on a wall frame between two points [u, y].
function bar(b, f, p, q, w, d, hex, d0 = 0) {
  const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
  const c = [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]], A = c.map(([u, y]) => f.at(u, y, d)), B = c.map(([u, y]) => f.at(u, y, d0));
  b.pushQuad(WALL, A[1], A[0], A[3], A[2], hex);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, A[i], A[j], B[j], B[i], hex); }
}
const arc = (b, f, pts, w, d, hex) => { for (let i = 0; i + 1 < pts.length; i++) bar(b, f, pts[i], pts[i + 1], w, d, hex); };
// Lattice door or window: paper that glows at night behind wooden bars. kind 'x' diagonal, '+' upright grid.
function lattice(b, f, u0, u1, y0, y1, { kind = '+', step = .3, leaves = 1, hex = '#6b4a33', paper = '#cfc09b', board = 0, d = .06 } = {}) {
  const W = (u1 - u0) / leaves;
  for (let k = 0; k < leaves; k++) {
    const a = u0 + k * W, c = a + W, yb = y0 + board;
    pane(b, f, a, c, yb, y1, d, paper, LIT); if (board) pane(b, f, a, c, y0, yb, d + .03, hex);
    for (const [p, q] of [[a, a + .09], [c - .09, c]]) rib(b, f, p, q, y0, y1, d, d + .07, hex);
    for (const y of [yb, y1 - .09]) rib(b, f, a, c, y, y + .09, d, d + .07, hex, { ends: false });
    const w = .022, D = d + .035;
    if (kind === '+') { for (let u = a + step; u < c - .1; u += step) pane(b, f, u - w, u + w, yb, y1, D, hex); for (let y = yb + step; y < y1 - .1; y += step) pane(b, f, a, c, y - w, y + w, D, hex); }
    else for (const s of [1, -1]) { const h = y1 - yb, S = step * 1.41;
      for (let o = -h + S / 2; o < W; o += S) { const t0 = max(0, o), t1 = min(W, o + h); if (t1 - t0 < .1) continue; const X = t => (s > 0 ? a + t : c - t), p = [X(t0), yb + t0 - o], q = [X(t1), yb + t1 - o];
        const A = f.at(p[0], p[1] - w * 1.4, D), B = f.at(q[0], q[1] - w * 1.4, D), C = f.at(q[0], q[1] + w * 1.4, D), E = f.at(p[0], p[1] + w * 1.4, D); b.pushQuad(WALL, ...(s > 0 ? [B, A, E, C] : [A, B, C, E]), hex); } }
  }
}
// Round wooden column with a slight belly on a stone.
const column = (b, x, z, y0, y1, r, hex, stone = '#a9a498') => { lathe(b, x, z, [[r * 1.7, y0 - .1], [r * 1.6, y0 + .12]], stone, { sides: 10 }); flat(b, ellipse(x, z, r * 1.6, r * 1.6, 10), y0 + .12, stone); lathe(b, x, z, [[r * .95, y0 + .12], [r * 1.08, y0 + (y1 - y0) * .35], [r * .84, y1]], hex, { sides: 10 }); };
// Masonry base of long dressed stones, courses drawn with small changes of colour and a lip on top.
function gidan(b, hx, hz, y1, { cz = 0, depth = -4, hex = ['#a8a294', '#b3ad9f', '#9f998c', '#aea899'], course = .36, len = 2.2 } = {}) {
  prism(b, rect(-hx + .06, hx - .06, cz - hz + .06, cz + hz - .06), depth, y1 - .22, '#837d71', { top: false });
  const Q = outward(rect(-hx, hx, cz - hz, cz + hz));
  Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % 4]); let k = 0; for (let y = y1 - .22; y > -1.6; y -= course, k++) for (let u = 0; u < f.L - .01;) { const v = min(f.L, u + len * (k % 2 && !u ? .5 : 1) * (.8 + b.rng() * .4)); pane(b, f, u + .012, v - .012, y - course + .025, y, 0, hex[floor(b.rng() * 4)]); u = v; } });
  prism(b, rect(-hx - .1, hx + .1, cz - hz - .1, cz + hz + .1), y1 - .22, y1, '#bdb7a9', { bottom: true });
}
// Hand drawn strokes for the board over a gate, one glyph in a 0..1 box.
const HAN = {
  '大': 'M0,.62 1,.62|.5,1 .48,.55 .3,.2 0,0|.52,.55 .75,.2 1,0', '門': 'M.05,0 .05,1 .42,1 .42,.6 .05,.6|.05,.8 .42,.8|.58,1 .95,1 .95,.02 .85,.05|.58,1 .58,.6 .95,.6|.58,.8 .95,.8',
  '南': 'M.1,.85 .9,.85|.5,1 .5,.68|.06,0 .06,.68 .94,.68 .94,0 .85,.04|.35,.62 .4,.5|.65,.62 .6,.5|.25,.46 .75,.46|.2,.28 .8,.28|.5,.46 .5,.02',
  '鎭': 'M.22,1 0,.72|.22,1 .45,.74|.1,.66 .36,.66|.05,.46 .4,.46|.23,.66 .23,.06|.08,.34 .13,.16|.38,.34 .32,.16|0,.06 .45,.08|.72,1 .55,.86|.7,.92 .95,.92|.6,.8 .6,.36|.92,.8 .92,.36|.6,.8 .92,.8|.6,.65 .92,.65|.6,.5 .92,.5|.52,.34 1,.34|.52,.18 1,.18|.68,.12 .55,0|.84,.12 .98,0',
  '雄': 'M0,.78 .46,.78|.2,1 .16,.5 0,.1|.24,.56 .1,.2 .4,.2|.32,.34 .44,.1|.62,1 .5,.66|.6,.8 .6,0|.6,.8 1,.8|.62,.55 .96,.55|.62,.3 .96,.3|.6,.04 1,.04|.78,1 .78,.04',
  '殿': 'M.08,.95 .48,.95 .48,.75 .08,.75|.08,.95 .08,.4 0,.05|.14,.55 .5,.55|.24,.66 .24,.36|.38,.66 .38,.36|.1,.36 .54,.36|.24,.28 .14,.08|.4,.28 .5,.08|.64,.95 .62,.6|.64,.95 .86,.95 .86,.62 1,.62|.6,.45 .92,.45 .6,.05|.62,.4 1,.05',
  '忠': 'M.15,.9 .85,.9 .85,.6 .15,.6 .15,.9|.5,1 .5,.4|.05,.3 .02,.08|.25,.34 .28,.05 .75,.05 .78,.18|.5,.36 .56,.2|.85,.32 .98,.12',
  '義': 'M.32,1 .38,.88|.68,1 .62,.88|.1,.86 .9,.86|.18,.73 .82,.73|.5,.86 .5,.58|.02,.6 .98,.6|.3,.54 .1,.42|0,.36 1,.36|.28,.5 .28,.04 .18,.08|.05,.16 .45,.24|.6,.54 .7,.2 .98,.02|.92,.26 .5,.02|.8,.5 .9,.42', '祠': 'M.2,1 .26,.86|.04,.76 .4,.76 .04,.34|.24,.55 .24,0|.3,.48 .42,.36|.5,.92 .95,.92 .95,.02 .84,.06|.52,.7 .82,.7|.56,.52 .8,.52 .8,.24 .56,.24 .56,.52',
};
function plaque(b, text, x, y, z, h, { bg = '#2e2b28', ink = '#d8d2c0', rtl = true } = {}) {
  const n = text.length, w = n * h * 1.12 + h * .5, H = h * 1.5;
  addBox(b, x - w / 2, x + w / 2, y - H / 2, y + H / 2, z - .1, z, bg, 0, { bottom: true });
  for (const [a, c, d, e] of [[-w / 2 - .06, w / 2 + .06, H / 2, H / 2 + .08], [-w / 2 - .06, w / 2 + .06, -H / 2 - .08, -H / 2], [-w / 2 - .06, -w / 2, -H / 2, H / 2], [w / 2, w / 2 + .06, -H / 2, H / 2]]) addBox(b, x + a, x + c, y + d, y + e, z - .1, z + .05, '#7b3a2c', 0, { bottom: true });
  [...text].forEach((c, i) => { const k = rtl ? n - 1 - i : i, x0 = x + (k - (n - 1) / 2) * h * 1.12 - h / 2, y0 = y - h / 2;
    for (const l of HAN[c].slice(1).split('|')) { const p = l.split(' ').map(q => q.split(',').map(Number)); for (let j = 0; j + 1 < p.length; j++) { const [A, B] = [p[j], p[j + 1]], L = hypot(B[0] - A[0], B[1] - A[1]) || 1, t = .045 * h, ex = (B[0] - A[0]) / L * t, ey = (B[1] - A[1]) / L * t, P = (q, a, d) => [x0 + q[0] * h + a * ex - d * ey, y0 + q[1] * h + a * ey + d * ex, z + .02]; b.pushQuad(WALL, P(A, -1, -1), P(B, 1, -1), P(B, 1, 1), P(A, -1, 1), ink); } } });
}
// Stair flight that keeps going under the ground on a slope.
const steps = (b, x0, x1, z, y1, y0, hex, tread = .3) => { const n = max(2, ceil((y1 - y0) / .2)); stairs(b, x0, x1, z, y1 - n * .2, y1, hex, { n, tread }); };

// ---- Sudeoksa main hall ---------------------------------------------------------------------------------------------
sites['yesan-sudeoksa-daeungjeon'] = async () => {
  const b = createHeritageBuilder({ seed: 1308, emissive: [.62, .45, .2] });
  const wood = '#7d6049', dark = '#64493a', ochre = '#cf9f4e', F = 1.7, X = 7.05, Z = 5.35, col = 3.75, C = F + col;
  gidan(b, 8.7, 7, F, { hex: ['#a68f78', '#b29b82', '#9a836d', '#ad9a86'], course: .42 });
  for (const s of [-1, 1]) { // white granite stairs beside both ends of the terrace, with railings
    const xa = s * 10, z0 = 5.2, g = '#dedcd5'; prism(b, rect(min(s * 8.6, s * 11.2), max(s * 8.6, s * 11.2), 1.8, z0 + .1), -4, F, '#b9ab9a'); steps(b, xa - 1, xa + 1, z0, F, -2.2, g);
    for (const o of [-1.12, 1.12]) { const x = xa + o, y = z => F - (z - z0) * .665, z1 = 11; for (const e of [-1, 1]) { const q = [[x + e * .11, -4, z0], [x + e * .11, -4, z1], [x + e * .11, y(z1) + .15, z1], [x + e * .11, F + .15, z0]]; b.pushQuad(WALL, ...(e < 0 ? q : q.reverse()), '#d0cdc4'); }
      b.pushQuad(WALL, [x - .11, F + .15, z0], [x - .11, y(z1) + .15, z1], [x + .11, y(z1) + .15, z1], [x + .11, F + .15, z0], g); tube(b, [[x, F + .95, z0], [x, y(z1) + .95, z1]], .08, g, { sides: 6 }); tube(b, [[x, F + .5, z0], [x, y(z1) + .5, z1]], .045, g, { sides: 4 }); for (let k = 0; k <= 5; k++) { const z = z0 + (z1 - z0) * k / 5; addBox(b, x - .1, x + .1, y(z), y(z) + (k % 5 ? .95 : 1.15), z - .1, z + .1, '#e6e4dd'); } } }
  { const z = 12, g = ['#b5ab9b', '#c3b9a8'], box = (w, y0, y1, h = g[0]) => addBox(b, -w, w, y0, y1, z - w, z + w, h, 0, { bottom: true }); // small three storey stone pagoda on the axis
    box(1.15, -3, .15); box(.95, .15, .95, g[1]); box(1.1, .95, 1.1); let y = 1.1; for (const [w, h, e] of [[.55, .85, 1], [.42, .38, .86], [.33, .3, .74]]) { box(w, y, y + h, g[1]); y += h; box(e * .7, y, y + .1); lathe(b, 0, z, [[e * 1.36, y + .2], [e * 1.41, y + .3], [w * 1.2, y + .52]], g, { sides: 4, smooth: false, a0: PI / 4, a1: PI / 4 + 2 * PI }); flat(b, rect(-e * .96, e * .96, z - e * .96, z + e * .96), y + .2, '#8f8778', { up: false }); y += .5; } lathe(b, 0, z, [[.2, y], [.26, y + .12], [.12, y + .2], [.24, y + .36], [.12, y + .5], [0, y + .62]], g, { sides: 8 }); }
  const R = giwa(b, { hx: 8.95, hz: 7.72, tile: '#535a61', tile2: '#717980', crown: '#6b7278', ey: C + 1.05, ry: C + 5.55, L: .22, over: 2.3, wood: '#6a4733', pitch: .335 });
  const roofAt = z => R.yF(X, 7.72 - abs(z)) - .3;
  // purlins run through both gables, their ends show under the wide roof edge
  for (const z of [0, 1.35, 2.7, 4.05, 5.35, 6.5]) for (const s of z ? [-1, 1] : [1]) { const y = roofAt(z) - .16; tube(b, [[-8.8, y, z * s], [8.8, y, z * s]], .16, wood, { sides: 6 }); addBox(b, -8.7, 8.7, y - .36, y - .15, z * s - .06, z * s + .06, dark, 0, { bottom: true }); for (const e of [-1, 1]) addBox(b, e * 8.7, e * 8.84, y - .13, y + .13, z * s - .13, z * s + .13, '#a08a63'); }
  // long walls: front three bays with three lattice leaves each, back with a board door and two windows
  prism(b, rect(-X + .05, X - .05, -Z + .05, Z - .05), F - .3, C + .8, ochre, { top: false });
  const front = wallFrame([X, Z], [-X, Z]), back = wallFrame([-X, -Z], [X, -Z]);
  const xs = [-X, -2.4, 2.4, X], long = [[front, 1], [back, -1]];
  for (const [f, s] of long) {
    const U = x => (s > 0 ? X - x : x + X);
    for (const x of xs) column(b, x, Z * s, F, C, .3, wood);
    rib(b, f, 0, f.L, C - .42, C - .08, -.05, .14, wood); rib(b, f, 0, f.L, F, F + .28, -.05, .16, dark);
    for (let i = 0; i < 3; i++) {
      const [a, c] = [U(xs[i]), U(xs[i + 1])].sort((p, q) => p - q), u0 = a + .3, u1 = c - .3;
      for (const [p, q] of [[a + .2, u0 + .1], [u1 - .1, c - .2]]) if (s > 0) rib(b, f, p, q, F + .28, C - .42, 0, .12, wood);
      if (s > 0) lattice(b, f, u0 + .1, u1 - .1, F + .28, C - .45, { kind: 'x', leaves: 3, step: .19, board: .42, hex: wood, paper: '#8f8370' });
      else if (i === 1) { for (let k = 0; k < 2; k++) { const w = (u1 - u0 - .8) / 2, p = u0 + .4 + k * w; rib(b, f, p + .02, p + w - .02, F + .28, C - .7, 0, .1, '#7f5b41'); for (const y of [F + .7, C - 1.2]) rib(b, f, p + .1, p + w - .1, y, y + .12, .1, .15, dark); } }
      else { lattice(b, f, (u0 + u1) / 2 - .85, (u0 + u1) / 2 + .85, F + 1.2, C - 1, { leaves: 2, step: .2, hex: wood }); rib(b, f, a, c, F + 1.02, F + 1.2, 0, .1, wood); }
    }
    // brackets on the column heads: block, two arms along the wall, two tongues stepping out to the outer purlin
    const zz = (d0, d1) => [min(Z * s + d0 * s, Z * s + d1 * s), max(Z * s + d0 * s, Z * s + d1 * s)];
    for (const x of xs) {
      addBox(b, x - .27, x + .27, C - .02, C + .24, ...zz(-.27, .27), wood, 0, { bottom: true });
      addBox(b, x - .65, x + .65, C + .24, C + .46, ...zz(-.08, .08), wood, 0, { bottom: true }); addBox(b, x - .95, x + .95, C + .56, C + .76, ...zz(-.08, .08), wood, 0, { bottom: true });
      addBox(b, x - .1, x + .1, C + .1, C + .32, ...zz(-.5, .72), dark, 0, { bottom: true }); addBox(b, x - .1, x + .1, C + .38, C + .6, ...zz(-.5, 1.12), wood, 0, { bottom: true });
      addBox(b, x - .5, x + .5, C + .62, C + .78, ...zz(1.07, 1.23), wood, 0, { bottom: true });
      for (const o of [-.55, .55]) addBox(b, x + o - .11, x + o + .11, C + .46, C + .57, ...zz(-.11, .11), dark);
    }
  }
  plaque(b, '大雄殿', 0, C + .48, Z + .75, .58, { bg: '#e4dfd2', ink: '#24221f' });
  // the two gable walls: ochre plaster with every timber of the frame showing
  for (const s of [-1, 1]) {
    const f = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]), u = z => Z + z, y0 = F - .3;
    for (let i = 0; i < 12; i++) { const a = -Z + i * Z / 6, c = a + Z / 6; b.pushQuad(WALL, f.at(u(c), y0, 0), f.at(u(a), y0, 0), f.at(u(a), roofAt(a), 0), f.at(u(c), roofAt(c), 0), ochre); }
    for (const z of [-Z, Z]) bar(b, f, [u(z), F], [u(z), C + .1], .5, .2, wood);
    for (const z of [-2.7, 2.7]) bar(b, f, [u(z), F], [u(z), C + 1.32], .44, .24, wood);
    bar(b, f, [u(0), F], [u(0), C + 1.5], .36, .26, wood);
    bar(b, f, [0, F + .12], [2 * Z, F + .12], .26, .16, dark); for (const [p, q] of s > 0 ? [[0, Z + 3.35], [Z + 4.55, 2 * Z]] : [[0, Z - 4.55], [Z - 3.35, 2 * Z]]) bar(b, f, [p, F + 1.55], [q, F + 1.55], .16, .13, wood); bar(b, f, [0, C - .25], [2 * Z, C - .25], .32, .18, wood);
    // side beams from the outer to the taller inner posts, the main beam and the upper beam, each deepest at the middle
    for (const q of [-1, 1]) { bar(b, f, [u(q * Z), C + .62], [u(q * 2.6), C + .62], .3, .24, wood); bar(b, f, [u(q * 4.05), C + .78], [u(q * 4.05), roofAt(4.05) - .3], .26, .18, wood); }
    bar(b, f, [u(-3.05), C + 1.62], [u(3.05), C + 1.62], .5, .32, wood); bar(b, f, [u(-2.3), C + 1.4], [u(2.3), C + 1.4], .16, .3, dark);
    bar(b, f, [u(-1.75), C + 3.05], [u(1.75), C + 3.05], .36, .3, wood);
    for (const q of [-1, 1]) {
      bar(b, f, [u(q * 2.7), C + 1.85], [u(q * 2.7), roofAt(2.7) - .3], .3, .2, wood); bar(b, f, [u(q * 1.35), C + 1.85], [u(q * 1.35), C + 2.9], .42, .22, wood); bar(b, f, [u(q * 1.35), C + 3.2], [u(q * 1.35), roofAt(1.35) - .3], .26, .2, wood);
      // the curved "ox tail" beams climbing from purlin to purlin
      const curve = (z0, z1, Y0, Y1) => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [u(q * (z0 + (z1 - z0) * t)), Y0 + (Y1 - Y0) * t + .34 * sin(t * PI) - .1 * sin(t * 2 * PI)]; });
      arc(b, f, curve(Z, 4.05, C + .85, roofAt(4.05) - .55), .25, .26, wood); arc(b, f, curve(4.05, 2.7, C + 1.35, roofAt(2.7) - .55), .25, .27, wood); arc(b, f, curve(2.7, 1.35, C + 2.25, roofAt(1.35) - .55), .24, .26, wood);
      bar(b, f, [u(q * 1.2), C + 3.25], [u(0), roofAt(0) - .35], .2, .2, wood);
    }
    bar(b, f, [u(0), C + 1.85], [u(0), C + 2.9], .5, .22, wood); bar(b, f, [u(0), C + 3.2], [u(0), roofAt(0) - .3], .6, .2, wood); bar(b, f, [u(-.55), C + 3.55], [u(.55), C + 3.55], .18, .28, dark);
    // small lattice door in the front bay of the side
    const fz = s > 0 ? [Z + 3.35, Z + 4.55] : [Z - 4.55, Z - 3.35]; lattice(b, f, fz[0], fz[1], F + .28, C - .45, { kind: 'x', step: .19, board: .42, hex: wood, paper: '#8f8370' });
  }
  await finishSite(b, { id: 'yesan-sudeoksa-daeungjeon', name: '예산 수덕사 대웅전', en: 'Yesan Sudeoksa Daeungjeon Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .9,
    lat: 36.663288, lon: 126.622679, ry: -.095, footprint: [[-9.2, -8], [9.2, -8], [9.2, 1.5], [11.4, 1.5], [11.4, 11.2], [2, 11.2], [2, 13.4], [-2, 13.4], [-2, 11.2], [-11.4, 11.2], [-11.4, 1.5], [-9.2, 1.5]], coll: [[-X - .2, X + .2, -Z - .2, Z + .2, 11], [-8.8, 8.8, -7.1, 7.1, F], [-1.15, 1.15, 10.85, 13.15, 4]],
    notes: 'Place from the mapped roof outline (18 x 15.5 m), ridge line, heading and front eave compared with satellite imagery. Documented: built 1308, 3 bays wide and 4 deep, open gable roof on column-head brackets, eleven purlins, high base of long dressed stones, three diagonal lattice leaves a bay in front, board door and two windows behind, single lattice door in the front bay of each side, bellied columns, plain ochre plaster with the frame showing on the gables (https://encykorea.aks.ac.kr/Article/E0031276). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=845d1bda-d8f5-41a4-8ed8-d2ae745f3913), which confirm the warm brown granite base, white granite stairs with railings beside its two ends, grey weathered timber, dark lattice leaves above a plain sill, a yellow band under the brackets, a pale name board with black characters and a small three storey stone pagoda on the axis. Column spacing, heights, pagoda size, timber sections, colours and night glow are estimates. Hand-drawn board, no imagery.' });
};

// Fortress face of rough stones, big at the foot and smaller above. skip(u, y) leaves openings. f is a wall frame.
const STONE = ['#a0917b', '#8f8270', '#ab9c86', '#83786a', '#a3917a', '#958e82', '#b0a28c'];
function rubble(b, f, top, { bottom = -1.5, skip = () => false, d = .1, big = .75, batter = 0, u0 = 0, u1 = f.L } = {}) {
  const T = typeof top === 'function' ? top : () => top; let y = bottom, k = 0;
  const M = max(T(u0), T(u1));
  while (y < M - .05) {
    const h = max(.26, big * (1 - .6 * max(0, y) / M)) * (.9 + b.rng() * .2), Y = M - y - h < .2 ? M : y + h;
    for (let u = u0; u < u1 - .02;) {
      let v = u + h * (1.1 + b.rng() * 1.1); if (u1 - v < h * .7) v = u1;
      const t = min(T(u), T(v)); if (y < t && !skip(u, v, y, min(Y, t))) {
        const g = .035, e = d + b.rng() * .06, D = q => e + batter * (M - q) / M, a = y + g, c = min(Y, t) - g, j = () => (b.rng() - .5) * .09;
        if (c > a) b.pushQuad(WALL, f.at(v - g + j(), a, D(a)), f.at(u + g + j(), a, D(a)), f.at(u + g + j(), c, D(c)), f.at(v - g + j(), c, D(c)), STONE[floor(b.rng() * 7)]);
      } u = v;
    } y = Y; k++;
  }
}
// Wooden pavilion on a stone base: columns, painted lintels, brackets, railing and a hip-and-gable roof.
function pavilion(b, { xs, zs, y0, h, hx, hz, rx, rise, L = .5, col = '#8e4131', rail = 1, over = 1.9, r = .19, green = '#4f7566', wall = null }) {
  const X = xs[xs.length - 1], Z = zs[zs.length - 1], y1 = y0 + h, ends = (a, i) => i === 0 || i === a.length - 1;
  xs.forEach((x, i) => zs.forEach((z, j) => { if (ends(xs, i) || ends(zs, j)) column(b, x, z, y0, y1, r, col); }));
  for (const s of [-1, 1]) {
    addBox(b, -X - .4, X + .4, y1 - .36, y1 - .06, s * Z - .1, s * Z + .1, green, 0, { bottom: true }); addBox(b, s * X - .1, s * X + .1, y1 - .36, y1 - .06, -Z - .4, Z + .4, green, 0, { bottom: true });
    addBox(b, -X - .3, X + .3, y1 - .46, y1 - .36, s * Z - .08, s * Z + .08, '#a5452f', 0, { bottom: true }); addBox(b, s * X - .08, s * X + .08, y1 - .46, y1 - .36, -Z - .3, Z + .3, '#a5452f', 0, { bottom: true });
    addBox(b, -X - .5, X + .5, y1 + .42, y1 + .66, s * Z - .12, s * Z + .12, '#7a4330', 0, { bottom: true }); addBox(b, s * X - .12, s * X + .12, y1 + .42, y1 + .66, -Z - .5, Z + .5, '#7a4330', 0, { bottom: true });
    addBox(b, -X, X, y1 - .06, y1 + .42, s * Z - .04, s * Z + .04, '#cfc3a6', 0); addBox(b, s * X - .04, s * X + .04, y1 - .06, y1 + .42, -Z, Z, '#cfc3a6', 0);
    for (const x of xs) { addBox(b, x - .11, x + .11, y1 - .3, y1 + .42, min(s * Z, s * (Z + .62)), max(s * Z, s * (Z + .62)), green, 0, { bottom: true }); addBox(b, x - .5, x + .5, y1 + .06, y1 + .24, s * Z - .1, s * Z + .1, '#6d8d7a', 0, { bottom: true }); }
    for (const z of zs) { addBox(b, min(s * X, s * (X + .62)), max(s * X, s * (X + .62)), y1 - .3, y1 + .42, z - .11, z + .11, green, 0, { bottom: true }); addBox(b, s * X - .1, s * X + .1, y1 + .06, y1 + .24, z - .5, z + .5, '#6d8d7a', 0, { bottom: true }); }
  }
  flat(b, rect(-X - .4, X + .4, -Z - .4, Z + .4), y1 + .64, '#a07a58', { up: false, bucket: LIT });
  if (rail) for (const s of [-1, 1]) for (const [a, c, along] of [[-X, X, 1], [-Z, Z, 0]]) {
    const o = s * ((along ? Z : X) + .28), bx = (p, q, y, Y, t, hex) => (along ? addBox(b, p, q, y, Y, o - t, o + t, hex, 0, { bottom: true }) : addBox(b, o - t, o + t, y, Y, p, q, hex, 0, { bottom: true }));
    bx(a - .3, c + .3, y0 + .95, y0 + 1.03, .05, '#9a4a36'); bx(a - .3, c + .3, y0 + .1, y0 + .5, .03, '#5d7d6c'); bx(a - .3, c + .3, y0 + .5, y0 + .58, .05, '#9a4a36'); const n = round((c - a) / .8); for (let i = 0; i <= n; i++) bx(a + (c - a) * i / n - .04, a + (c - a) * i / n + .04, y0, y0 + .95, .04, '#9a4a36');
  }
  return giwa(b, { hx, hz, rx, ey: y1 + .5 - (hz - Z) * .28 + .25, ry: y1 + .5 + rise, L, over, wood: '#8a5038', gable: '#8f4a37' });
}

// ---- Haemi fortress south gate --------------------------------------------------------------------------------------
sites['seosan-haemieupseong-jinnammun'] = async () => {
  const b = createHeritageBuilder({ seed: 1491, emissive: [.6, .42, .2] });
  const E = 31, B = 6.6, H = 4.7, HB = 5.3, zf = 3.6, zi = -4.4, aw = 1.75, as = 2.15, dark = '#6f695e', grass = '#7d8a55';
  const arch = (r, y0 = -4) => [[r, y0], ...Array.from({ length: 13 }, (_, i) => [r * cos(i / 12 * PI), as + r * sin(i / 12 * PI)]), [-r, y0]];
  // gate block: backing, rough stones, arch ring of cut stones on both faces, vault between them
  const inArch = (u, v, y, Y, r = aw + .5) => { const x0 = u - B, x1 = v - B, x = x0 * x1 < 0 ? 0 : min(abs(x0), abs(x1)); return x < r && (y < as || hypot(x, max(0, y - as)) < r); };
  for (const s of [1, -1]) {
    const f = s > 0 ? wallFrame([B, zf + .3], [-B, zf + .3]) : wallFrame([-B, zi], [B, zi]), A = arch(aw), z = s > 0 ? zf + .3 : zi;
    // backing as strips above and beside the arch
    for (const q of [-1, 1]) { const u = [B + q * aw, B + q * B].sort((p, r) => p - r); pane(b, f, u[0], u[1], -4, HB, 0, dark); }
    for (let i = 1; i < 13; i++) { const [p, q] = [A[i], A[i + 1]]; b.pushQuad(WALL, ...(s > 0 ? [[q[0], q[1], z], [p[0], p[1], z], [p[0], HB, z], [q[0], HB, z]] : [[p[0], p[1], z], [q[0], q[1], z], [q[0], HB, z], [p[0], HB, z]]), dark); }
    rubble(b, f, HB - .25, { skip: (u, v, y, Y) => inArch(u, v, y, Y), big: .85 });
    const O = arch(aw + .55); for (let i = 1; i < 13; i++) { const c = [A[i], A[i + 1], O[i + 1], O[i]].map(([x, y]) => [x * (s > 0 ? 1 : -1), y]), P = c.map(([x, y]) => [x, y, z + s * .2]); b.pushQuad(WALL, ...(s > 0 ? [P[1], P[0], P[3], P[2]] : [P[1], P[0], P[3], P[2]]), i % 2 ? '#c2b9a8' : '#b4ab9a'); const I = c.slice(0, 2).map(([x, y]) => [x, y, z]); b.pushQuad(WALL, P[0], P[1], I[1], I[0], '#a29a8b'); }
    for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { const y0 = k ? as * k / 4 : -3.5, y1 = as * (k + 1) / 4; const x0 = q * aw, x1 = q * (aw + .5 + (k % 2) * .25); addBox(b, min(x0, x1), max(x0, x1), y0, y1 - .03, min(z, z + s * .2), max(z, z + s * .2), k % 2 ? '#b9b0a0' : '#aca393'); }
  }
  for (let i = 0; i < 14; i++) { const A = arch(aw), p = A[i], q = A[i + 1]; const n = 4; for (let k = 0; k < n; k++) { const z0 = zi + (zf + .3 - zi) * k / n, z1 = zi + (zf + .3 - zi) * (k + 1) / n; b.pushQuad(WALL, [p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], (i + k) % 2 ? '#8f8778' : '#9b9384'); } }
  for (const s of [-1, 1]) { // open door leaves of iron-clad boards against the passage walls
    addBox(b, s * (aw - .16) - .07, s * (aw - .16) + .07, .08, as + .5, .4, 2.1, '#4d4238', 0, { bottom: true });
    for (let y = .4; y < as + .4; y += .42) for (let z = .6; z < 2.1; z += .3) addBox(b, s * (aw - .23) - .03, s * (aw - .23) + .03, y, y + .1, z, z + .1, '#2f2b28');
    const side = s > 0 ? wallFrame([B, zi], [B, zf + .3]) : wallFrame([-B, zf + .3], [-B, zi]); pane(b, side, 0, side.L, -4, HB, 0, dark); rubble(b, side, HB - .25, { bottom: 1 });
  }
  flat(b, rect(-B, B, zi, zf + .3), HB - .02, '#a69e8f'); 
  const cope = rect(-B - .12, B + .12, zi - .12, zf + .5); prism(b, cope, HB - .26, HB, '#b9b1a1', { bottom: true });
  // fortress wall left and right: battered stone outside, a walk on top, a grassed earth bank inside
  for (const s of [-1, 1]) {
    const a = s * B, e = s * E, f = s > 0 ? wallFrame([E, zf], [B, zf]) : wallFrame([-B, zf], [-E, zf]), n = 6;
    b.pushQuad(WALL, f.at(f.L, -4, .3), f.at(0, -4, .3), f.at(0, H, 0), f.at(f.L, H, 0), dark);
    rubble(b, f, H, { batter: .3, big: .66, bottom: -1 });
    const K = s * 14, q = (z0, y0, z1, y1, hex, A = a) => { for (let i = 0; i < n; i++) { const x0 = A + (e - A) * i / n, x1 = A + (e - A) * (i + 1) / n, [l, r] = [min(x0, x1), max(x0, x1)]; b.pushQuad(WALL, [l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1], hex); } };
    q(zf + .12, H, zf - .7, H + .02, '#b0a898'); q(zf - .7, H + .02, .2, H, '#a3987c'); q(.2, H, -.6, H - .1, grass); q(-.6, H - .1, -4.2, 2.3, grass, K); 
    { const m = [[-4.2, 2.3], [-8.4, -.2], [-13, -3.6]]; for (let i = 0; i < 2; i++) q(m[i][0], m[i][1], m[i + 1][0], m[i + 1][1], i ? '#74814f' : '#78854f', K); }
    const prof = [[zf + .3, -4], [zf, H], [.2, H], [-.6, H - .1], [-4.2, 2.3], [-8.4, -.2], [-13, -3.6], [-13, -4]]; // cut end of the stretch, stone faced
    for (let i = 1; i + 1 < prof.length; i++) { const t = [prof[0], prof[i], prof[i + 1]].map(([z, y]) => [e, y, z]); b.pushTri(WALL, ...(s > 0 ? t.reverse() : t), '#8d8778'); }
    { // the bank ends short of the gate, there the wall shows its inner stone face with steps along it
      const c = [[-.6, -4], [-.6, H - .1], [-4.2, 2.3], [-8.4, -.2], [-13, -3.6], [-13, -4]]; for (let i = 1; i + 1 < c.length; i++) { const v = [c[0], c[i], c[i + 1]].map(([z, y]) => [K, y, z]); b.pushTri(WALL, ...(s > 0 ? v : v.reverse()), '#8a8474'); }
      const g = s > 0 ? wallFrame([a, -.6], [K, -.6]) : wallFrame([K, -.6], [a, -.6]); pane(b, g, 0, g.L, -4, H - .1, 0, dark); rubble(b, g, H - .12, { bottom: -.6, big: .7 });
      for (let i = 0; i < 15; i++) { const y = H - .1 - (i + 1) * .3, x = s * (B + .1 + i * .44); addBox(b, min(x, x + s * .44), max(x, x + s * .44), -3, y, -2.7, -.62, i % 2 ? '#aaa292' : '#b4ac9c'); }
      addBox(b, min(s * (B - 1.6), s * (B + .1)), max(s * (B - 1.6), s * (B + .1)), HB - .02, HB + .02, -2.7, -.6, '#b4ac9c'); }
    // command flags along the wall: tall poles with a trident head and a red tassel, cloth hanging in folds with a pointed foot
    const cl = ['#a8342e', '#33407f', '#c9a02f', '#a8342e', '#d9d2b8', '#33407f'], tr = ['#33407f', '#a8342e', '#8a2f2a', '#33407f', '#b8892c', '#a8342e'];
    for (let i = 0; i < 9; i++) { const x = s * (B + 2.2 + i * 2.75), y = H, z = zf - .9, k = (i + (s > 0 ? 2 : 0)) % 6; tube(b, [[x, y - .3, z], [x, y + 3.5, z]], .035, '#5d4632', { sides: 4 }); for (const o of [-.1, 0, .1]) tube(b, [[x + o * .4, y + 3.45, z], [x + o, y + 3.75, z]], .015, '#4a4a4a', { sides: 3 }); lathe(b, x, z, [[.02, y + 3.5], [.1, y + 3.25]], '#a8342e', { sides: 5 });
      const P = [[0, 3.15], [.45, 3], [.7, 2.2], [.45, 1.2], [.12, 1.5]].map(([u, v], m) => [x + .04 + u, y + v, z + .1 * sin(m * 2 + i)]), Q = [[.08, 1.9], [.62, 2.1], [.5, 1.1], [.14, 1.4]].map(([u, v]) => [x + .04 + u, y + v, z + .13]);
      for (const [p, c] of [[P, cl[k]], [Q, tr[k]]]) for (let m = 1; m + 1 < p.length; m++) { b.pushTri(WALL, p[0], p[m], p[m + 1], c); b.pushTri(WALL, p[0], p[m + 1], p[m], c); } }
  }
  // low parapet of the gate deck and the pavilion of 3 by 2 bays
  pavilion(b, { xs: [-4.7, -1.65, 1.65, 4.7], zs: [-2.75, 0, 2.75].map(z => z - .25), y0: HB + .12, h: 2.75, hx: 7.4, hz: 5.2, rx: 5, rise: 3.3 });
  flat(b, rect(-5.1, 5.1, -3.4, 2.9), HB + .1, '#8a7257'); prism(b, rect(-5.15, 5.15, -3.45, 2.95), HB, HB + .1, '#9c9484', { top: false });
  plaque(b, '鎭南門', 0, HB + 3.05, 3.1, .62, { bg: '#e8e2d2', ink: '#26231f' });
  await finishSite(b, { id: 'seosan-haemieupseong-jinnammun', name: '서산 해미읍성 진남문', en: 'Seosan Haemieupseong Jinnammun Gate', gu: '충남 서산시', enGu: 'Seosan, Chungnam', town: false,
    lat: 36.711495, lon: 126.547414, ry: -.8625, footprint: rect(-32, 32, -7, 6), coll: [-1, 1].flatMap(s => [[aw, B, zi, zf + .3, H], [B, 14, -.6, zf + .3, H], [14, E, -4.2, zf + .3, H]].map(([p, q, ...r]) => [min(s * p, s * q), max(s * p, s * q), ...r])),
    notes: 'Position and heading compared with satellite imagery (gate roof about 15 x 10 m, front of the wall in line on both sides). Stands on the mapped 13.5 x 10.5 m roof outline that stands alone inside the ring road where the street from the town meets the south-west side of the fortress; read as the south gate by its size, position and heading. Documented: arched stone gate with a 3 bay pavilion, stone wall 5 to 6 m high today (https://encykorea.aks.ac.kr/Article/E0062584), two storey gate of arch and pavilion in the old gazetteer (https://dh.aks.ac.kr/Edu/wiki/index.php/서산_해미읍성(瑞山海美邑城)). Walls and flags compared with public photographs (https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=cf6dc5e9-b391-4b2b-8810-31e8a39fc45b and https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=b6170808-b341-4192-a36d-5a26a504fb6d), which confirm the warm grey rough stone face, the grass bank inside and close rows of red, blue and yellow flags on trident poles; no photograph of the gate itself was found. Arch size, pavilion depth and height, stone pattern, colours, flags and the 31 m of wall modelled on each side are estimates; the rest of the 1.8 km wall is not modelled.' });
};

// Hill of offices: rows run from the high end to the foot of the lawn, each [height, what lies below it, five points: outer and
// inner edge of the left frame, bend, inner and outer edge of the right frame]. 'slot' is an open court cut through the roof.
const HILLS = {
  main: [
    [29, 'white', [[-105.7,-27.7],[-99.3,-25.4],[-29.3,-0.4],[15.2,45.5],[20.7,50.6]]],
    [33, 'teal', [[-105.3,-15.7],[-92.9,-9.3],[-38.4,8.9],[2.5,53.4],[9.8,58.3]]],
    [31.5, 'slot', [[-105.1,-0.5],[-96.9,2.0],[-43.7,19.1],[-5.7,61.6],[1.6,65.3]]],
    [27.5, 'white', [[-112.0,13.8],[-103.8,18.0],[-57.1,38.9],[-18.0,74.7],[-12.0,77.8]]],
    [27, 'green', [[-113.5,16.2],[-106.0,21.6],[-58.6,40.9],[-21.1,77.3],[-14.8,80.3]]],
    [25, 'white', [[-120.6,30.2],[-113.8,33.9],[-67.8,51.1],[-29.3,88.4],[-22.9,87.9]]],
    [24.6, 'slot', [[-122.0,32.8],[-114.8,36.2],[-68.8,53.1],[-31.5,90.4],[-24.8,89.8]]],
    [22, 'white', [[-126.6,42.3],[-118.4,45.6],[-72.9,62.9],[-39.3,96.3],[-33.9,97.8]]],
    [21.6, 'green', [[-128.9,46.5],[-121.1,49.8],[-76.2,65.6],[-42.9,98.9],[-36.9,100.7]]],
    [18.5, 'cliff', [[-137.5,62.8],[-130.2,64.7],[-85.3,81.9],[-52.9,116.5],[-50.2,112.8]]],
    [[-0.5, -3.2], 'tip', [[-173.8,134.4],[-167.8,137.5],[-116.6,137.1],[-75.7,134.4],[-63.8,130.7]]],
  ],
  north: [
    [19, 'white', [[-15.1,-23.3],[-9.7,-25.6],[29.7,-44.9],[71.4,-83.6],[76.1,-87.4]]],
    [23, 'metal', [[-18.9,-33.4],[-16.6,-34.9],[24.3,-53.8],[61.4,-89.0],[65.3,-91.3]]],
    [20, 'slot', [[-25.1,-49.2],[-20.0,-56.1],[13.8,-71.6],[40.2,-97.1],[43.6,-100.2]]],
    [18, 'white', [[-32.1,-60.8],[-26.2,-65.4],[6.9,-82.1],[25.9,-98.8],[29.7,-104.8]]],
    [17.5, 'green', [[-37.5,-65.2],[-32.1,-69.0],[5.0,-85.3],[21.2,-100.7],[24.8,-106.6]]],
    [15, 'cliff', [[-52.2,-77.3],[-45.2,-80.7],[-5.0,-98.2],[5.3,-108.2],[9.3,-112.9]]],
    [[0.4, -0.7], 'tip', [[-76.6,-96.4],[-70.7,-99.5],[-56.8,-111.1],[-42.9,-122.7],[-34.4,-126.9]]],
  ],
  east: [
    [19, 'white', [[89.1,-55.1],[84.7,-51.0],[63.6,-29.6],[53.4,-5.6],[50.8,-2.0]]],
    [22, 'metal', [[101.0,-52.6],[104.4,-49.0],[74.2,-21.4],[68.0,-3.2],[67.3,0.2]]],
    [20.5, 'slot', [[106.5,-51.0],[110.2,-42.3],[80.6,-16.1],[77.9,-7.4],[73.1,1.1]]],
    [18, 'white', [[124.0,-45.5],[122.8,-39.4],[92.0,-8.4],[87.6,3.5],[81.8,9.3]]],
    [17.5, 'green', [[129.1,-44.3],[126.9,-37.0],[95.6,-7.9],[92.0,8.8],[86.9,14.6]]],
    [15.5, 'cliff', [[137.8,-41.3],[135.6,-35.5],[101.4,-2.8],[96.4,14.7],[91.3,19.8]]],
    [[-4.2, -2.4], 'tip', [[193.1,-18.9],[186.5,-14.2],[144.4,7.6],[107.3,29.4],[105.4,37.0]]],
  ],
  west: [
    [18, 'white', [[-133.2,-52.1],[-134.7,-52.1],[-145.5,-14.2],[-159.4,5.1],[-161.0,6.3]]],
    [22, 'metal', [[-144.0,-54.5],[-144.7,-53.7],[-157.9,-17.1],[-171.0,3.5],[-172.6,4.3]]],
    [20, 'white', [[-161.7,-56.8],[-163.7,-53.7],[-173.3,-27.4],[-192.2,-4.2],[-193.4,0.4]]],
    [19.6, 'green', [[-165.9,-59.7],[-167.9,-54.3],[-174.9,-28.8],[-195.0,-4.8],[-196.2,0.3]]],
    [19, 'green', [[-174.9,-67.2],[-176.4,-61.0],[-182.6,-33.2],[-200.1,-4.9],[-201.1,-0.1]]],
    [17, 'white', [[-190.3,-60.5],[-188.8,-54.8],[-196.2,-31.6],[-205.5,-4.6],[-207.3,-0.2]]],
    [16.6, 'green', [[-191.6,-59.7],[-190.3,-52.3],[-197.3,-29.9],[-206.5,-4.4],[-208.4,-0.1]]],
    [14, 'cliff', [[-210.4,-51.3],[-209.6,-46.3],[-215.8,-25.8],[-224.0,-5.7],[-225.9,-0.9]]],
    [[-0.7, 0], 'tip', [[-255.2,-27.0],[-252.9,-25.8],[-266.0,-18.0],[-284.6,-8.5],[-287.7,-4.9]]],
  ],
};
function hillBlock(b, rows, { fh = 4.3, yb = -10, glass = '#6f8790', white = '#e9e7e1' } = {}) {
  const col = { white: '#dfddd6', metal: '#aeb0b2', teal: '#7f9a9b', green: '#7f8558' }, Y = (r, j) => (Array.isArray(r[0]) ? r[0][0] + (r[0][1] - r[0][0]) * j / 4 : r[0]);
  const P = (r, j, d = 0) => [r[2][j][0], Y(r, j) + d, r[2][j][1]], n = rows.length, mid = rows[floor(n / 2)][2][2];
  const up = (q, hex, B = WALL) => { const [p, r, s] = q; b.pushQuad(B, ...((r[2] - p[2]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[2] - p[2]) > 0 ? q : [...q].reverse()), hex); };
  // glass wall under a sloping edge, away from the reference point. a and c are top corners
  const face = (a, c, from, { base = yb, edge = 1.1, band = 1, fins = 1, floor0 = 0, lit = .3 } = {}) => {
    const out = (c[2] - a[2]) * (a[0] - from[0]) - (c[0] - a[0]) * (a[2] - from[1]) > 0; if (!out) [a, c] = [c, a];
    const f = wallFrame([a[0], a[2]], [c[0], c[2]]), m = max(1, round(f.L / 3.6)), w = f.L / m, T = u => a[1] + (c[1] - a[1]) * u / f.L;
    const v = (u0, u1, y0, d, hex, B, k = 0) => b.pushQuad(B, f.at(u1, y0(u1), d), f.at(u0, y0(u0), d), f.at(u0, T(u0) - k, d), f.at(u1, T(u1) - k, d), hex);
    v(0, f.L, () => base, 0, glass, GLASS);
    if (edge) { v(0, f.L, u => T(u) - edge, .35, white, WALL); b.pushQuad(WALL, f.at(0, T(0) - edge, 0), f.at(f.L, T(f.L) - edge, 0), f.at(f.L, T(f.L) - edge, .35), f.at(0, T(0) - edge, .35), '#a5a49e'); }
    for (let k = 0; k < m; k++) for (let y = floor0; y + fh < min(T(k * w), T(k * w + w)) - edge + .6; y += fh) if (b.rng() < lit) pane(b, f, k * w + .15, k * w + w - .15, y + .7, min(y + fh - .5, T(k * w) - edge, T(k * w + w) - edge), .05, glass, LIT);
    if (band) for (let y = floor0 + fh; y < max(T(0), T(f.L)) - edge; y += fh) { const g = u => T(u) - edge > y + .25; let u0 = 0, u1 = f.L; while (u0 < u1 && !g(u0)) u0 += w; while (u1 > u0 && !g(u1)) u1 -= w; if (u1 - u0 > 1) rib(b, f, u0, u1, y - .45, y + .25, 0, .2, '#cbc9c2', { ends: false }); }
    if (fins) for (let k = 1; k < m; k++) { const y = T(k * w) - edge; if (y > floor0 + 2) rib(b, f, k * w - .06, k * w + .06, floor0, y, 0, .3, '#d6d4cd', { under: false }); }
  };
  for (let i = 0; i + 1 < n; i++) {
    const r = rows[i], s = rows[i + 1], k = r[1], last = k === 'cliff', lawn = 5, lid = i ? 1 : .0;
    for (const [o, e] of [[0, 1], [4, 3]]) { // frames that run down both long sides, standing a little above the roof
      const h1 = i ? 1 : 0, A = P(r, o, h1), B = P(r, e, h1), C = P(s, e, s[1] === 'tip' ? .4 : 1), D = P(s, o, s[1] === 'tip' ? .4 : 1); up([A, B, C, D], white);
      face(A, D, mid, { fins: !last }); // outside
      const low = last ? P(s, e, 0)[1] : Y(s, e), t = last ? lawn : k === 'slot' ? .2 : Y(r, e); // inside lip, or the full wall over a court or the lawn
      const q = [[B[0], t - .3, B[2]], [C[0], (k === 'slot' ? .2 : low) - .3, C[2]], C, B], c = [r[2][2], s[2][2]], nx = (C[2] - B[2]), nz = -(C[0] - B[0]), into = nx * ((c[0][0] + c[1][0]) / 2 - B[0]) + nz * ((c[0][1] + c[1][1]) / 2 - B[2]) > 0;
      b.pushQuad(WALL, ...(into ? [q[1], q[0], q[3], q[2]] : q), '#d2d0c9');
      if (last) { const g = [[D[0], yb, D[2]], [C[0], yb, C[2]], C, D]; b.pushQuad(WALL, ...g, white); b.pushQuad(WALL, ...[g[1], g[0], g[3], g[2]], white); }
    }
    for (const [e, c] of [[1, 2], [2, 3]]) {
      if (k === 'slot') { up([P(r, e), P(r, c), P(s, c), P(s, e)].map(p => [p[0], .2, p[2]]), '#6f6e68');
        const m = [(P(r, e)[0] + P(s, c)[0]) / 2, (P(r, e)[2] + P(s, c)[2]) / 2], far = [2 * (P(r, e)[0] + P(r, c)[0]) / 2 - m[0], (P(r, e)[2] + P(r, c)[2]) - m[1]], far2 = [(P(s, e)[0] + P(s, c)[0]) - m[0], (P(s, e)[2] + P(s, c)[2]) - m[1]];
        face(P(r, e), P(r, c), far, { base: .2, edge: .8, fins: 0 }); face(P(s, e), P(s, c), far2, { base: .2, edge: .8, fins: 0 }); }
      else if (last) { const m = r[2][2], g = [P(r, e), P(r, c)].map(p => [p[0], lawn, p[2]]); face(P(r, e), P(r, c), rows[i - 1][2][2], { base: lawn - 2, edge: .9, fins: 0, floor0: lawn - fh }); up([g[0], g[1], P(s, c), P(s, e)], '#9a8f5f'); const [x, z] = [P(s, e), P(s, c)]; for (const q of [[x, z], [z, x]]) b.pushQuad(WALL, [q[0][0], yb, q[0][2]], [q[1][0], yb, q[1][2]], q[1], q[0], '#8d8468'); }
      else { up([P(r, e), P(r, c), P(s, c), P(s, e)], col[k], k === 'teal' ? GLASS : WALL);
        if (k === 'green') { const f = [P(r, e), P(r, c)], g = [P(s, e), P(s, c)]; for (const [[p, q], t] of [[f, .07], [g, .93]]) { const o = t < .5 ? g : f, l = (u, v, w) => [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w + .06, u[2] + (v[2] - u[2]) * w], a = t < .5 ? .1 : .1; up([l(p, o[0], 0), l(q, o[1], 0), l(q, o[1], a), l(p, o[0], a)], '#dcdad3'); } } }
    }
    // the joint line of the metal roof
    if (k === 'metal') for (const [e, c] of [[1, 2], [2, 3]]) { const l = (j, w) => { const a = P(r, j), z = P(s, j); return [a[0] + (z[0] - a[0]) * w, a[1] + (z[1] - a[1]) * w + .05, a[2] + (z[2] - a[2]) * w]; }; up([l(e, .42), l(c, .42), l(c, .46), l(e, .46)], '#6d6f71'); }
  }
  // high end
  const t = rows[0]; face(P(t, 0), P(t, 2), rows[1][2][2], { edge: 1.6 }); face(P(t, 2), P(t, 4), rows[1][2][2], { edge: 1.6 });
}
const hillColl = rows => rows.slice(0, -2).map((r, i) => { const s = rows[i + 1]; return { pts: [r[2][0], r[2][2], r[2][4], s[2][4], s[2][2], s[2][0]].flat(), h: min(r[0], s[0]) }; });

// ---- South Chungcheong provincial office ----------------------------------------------------------------------------
sites['civic-chungnam-office'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.7, .6, .4], waterOpts: { rough: .14, metal: .4 } });
  for (const k in HILLS) hillBlock(b, HILLS[k]);
  // bridges between the cores inside the courts
  for (const [x, z, a, w, l, y] of [[-65.8, 20.5, 1.22, 4, 16, 28], [-79, 53.5, 1.22, 3.5, 13, 22], [7.6, -76, -1.1, 5, 13, 16.5], [90, -30.5, .95, 6, 15, 16]]) { const [c, s] = [cos(a), sin(a)], Q = [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); prism(b, Q, .2, y, '#9fb0b5', { bucket: GLASS, roofHex: '#e4e2dc' }); }
  // long roof hall on the lawn of the eastern block
  { const Q = [[148.5, -27.4], [154.5, -23.2], [125.7, 7], [119, 1.2]]; prism(b, Q, -8, 9.4, '#cfc9bb', { roofHex: '#ddd3c2' }); parapet(b, Q, 9.4, .5, '#e4e2dc'); windowsAll(b, Q, { y0: 5.2, floors: 1, fh: 3.8, bay: 3, style: 'ribbon', sill: .6, head: .7, glass: '#5d7078' }); }
  // footbridges over the mall
  for (const [p, q, w, y] of [[[14, 38], [51, 11], 3.4, 5], [[-133.5, -47], [-108, -31], 4, 6], [[52, -56], [66, -34], 3.4, 5]]) { const L = hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * w / 2, nz = (q[0] - p[0]) / L * w / 2, Q = [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]]; prism(b, Q, y - .7, y, '#dcdad3', { bottom: true, roofHex: '#b9b4a8' });
    const O = outward(Q); O.forEach((u, i) => { const v = O[(i + 1) % 4], f = wallFrame(u, v); if (f.L > 6) { pane(b, f, 0, f.L, y, y + 1.1, -.05, '#8fa6ae', GLASS); const g = wallFrame(v, u); pane(b, g, 0, g.L, y, y + 1.1, .05, '#8fa6ae', GLASS); } }); for (const s of [.25, .75]) lathe(b, p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, [[.4, -6], [.4, y - .6]], '#cbc9c2', { sides: 8 }); }
  // main entrance in the bend of the north front of the main block, with the name on the roof edge
  { const [A, B, C] = [HILLS.main[0][2][0], HILLS.main[0][2][2], HILLS.main[0][2][4]], f = wallFrame(A, B), g = wallFrame(B, C), W = f.L;
    rib(b, f, W - 33, W - 3, 5, 5.7, 0, 6.5, '#e9e7e1'); for (const u of [W - 5, W - 14, W - 23, W - 31]) { const p = f.at(u, 0, 5.8); lathe(b, p[0], p[2], [[.35, -4], [.35, 5]], '#d6d4cd', { sides: 10 }); }
    for (let i = 0; i < 9; i++) pane(b, f, W - 7 - i * 3.1, W - 4.2 - i * 3.1, .1, 4.4, .12, '#7d96a0', LIT); rib(b, f, W - 34, W - 2, -5, .05, 0, 9, '#bdb8ad');
    const p = f.at(f.L * .5, 0, .4), d = [(A[0] - B[0]) / f.L, (A[1] - B[1]) / f.L]; letters(b, '충청남도', { x: p[0], y: 24.4, z: p[2], h: 2.6, dir: d, bucket: LIT, hex: '#f3f1ea', depth: .3 });
    rib(b, g, 4, 24, 5, 5.6, 0, 3.5, '#e9e7e1'); }
  for (let i = 0; i < 5; i++) { const x = -4 + i * 3, z = 2 - i * 1.2; flagpole(b, x, z, 13, ['#f4f4f2', '#dfe6ee', '#e4ece0', '#f0eadb', '#e6e6ea'][i]); prism(b, rect(x - .4, x + .4, z - .4, z + .4), -4, .4, '#b8b4aa'); }
  const o = (k, i, j) => HILLS[k][i][2][j];
  await finishSite(b, { id: 'civic-chungnam-office', name: '충청남도청 내포청사', en: 'Chungnam Provincial Government Naepo', gu: '충남 홍성군', enGu: 'Hongseong, Chungnam',
    lat: 36.6596, lon: 126.6737, ry: 0, footprint: [o('west', 8, 4), o('west', 8, 0), o('west', 4, 0), o('west', 0, 0), [-60, -76], o('north', 6, 0), o('north', 6, 4), o('north', 0, 4), o('east', 0, 0), o('east', 6, 0), o('east', 6, 4), [22, 52], o('main', 10, 4), [-90, 138], o('main', 10, 0), [-140, 40], o('west', 0, 4)],
    coll: Object.values(HILLS).flatMap(hillColl),
    notes: 'Position and outline compared with satellite imagery: four separate hill-shaped blocks round an open mall, each climbing from a lawn at its outer end to a high front at the mall, with long roof courts, planted roof strips and pale frames on both sides; the outlines of the mapped buildings agree with the feet of the walls. Documented: called The Great Hill, up to seven storeys and two basements, 22,365 m2 footprint, 104,933 m2 floor area, four buildings (main office, council, annex, culture hall) joined by the Baekje Mall, clustered low hills forming one peak (https://www.chungnam.go.kr/cnportal/main/contents.do?menuNo=500993). Heights of every step, facade grid, glass, court facades, canopy, footbridges, flags and lettering are estimates; which block holds which office is not stated.' });
};

// ---- Yedang lake suspension bridge ----------------------------------------------------------------------------------
// Local x runs along the mapped way from the south-west shore to the north-east one, the tower stands in the middle of the lake.
sites['sky-yesan-yedang-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 402, emissive: [.45, .62, .8] });
  const L = 201, white = '#eceeed', steel = '#c9ced0', deckY = x => 7.3 + 4.2 * (1 - (x / L) ** 2), cabY = x => deckY(x) + 1.5 + (52 - deckY(0) - 1.5) * (1 - min(1, abs(x) / 197)) ** 2, cabZ = x => 1.9 + .4 * sin(min(1, abs(x) / 197) * PI);
  const n = 80, X = i => -L + 2 * L * i / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), A = deckY(a), C = deckY(c), q = (z0, z1, d, hex, up = 1, B = WALL) => { const v = [[a, A + d, z1], [c, C + d, z1], [c, C + d, z0], [a, A + d, z0]]; b.pushQuad(B, ...(up ? v : v.reverse()), hex); };
    q(-1.5, -.45, 0, i % 2 ? '#8d7356' : '#957b5d'); q(.45, 1.5, 0, i % 2 ? '#957b5d' : '#8d7356'); q(-.45, .45, .01, '#8e9496'); // timber on both sides, steel grating in the middle
    q(-1.75, 1.75, -.55, '#aab0b2', 0);
    for (const s of [-1, 1]) { const side = (z, y0, y1, hex, B = WALL, f = s) => { const v = [[a, A + y0, z], [c, C + y0, z], [c, C + y1, z], [a, A + y1, z]]; b.pushQuad(B, ...(f > 0 ? v : v.reverse()), hex); };
      side(s * 1.75, -.55, .12, white); side(s * 1.76, -.32, -.18, '#dfeaf0', LIT); side(s * 1.5, 0, .12, white, WALL, -s); q(s > 0 ? 1.5 : -1.75, s > 0 ? 1.75 : -1.5, .12, white);
      for (const y of [.35, .62, .89]) { side(s * 1.6, y, y + .035, steel); side(s * 1.6, y, y + .035, steel, WALL, -s); }
      side(s * 1.66, 1.14, 1.24, white); side(s * 1.54, 1.14, 1.24, white, WALL, -s); q(s * 1.6 - .06, s * 1.6 + .06, 1.24, white);
    }
  }
  for (let i = 0; i <= 2 * n; i++) { const x = X(i / 2), y = deckY(x); for (const s of [-1, 1]) addBox(b, x - .03, x + .03, y + .1, y + 1.14, s * 1.6 - .03, s * 1.6 + .03, steel, 0, { top: false }); if (i % 4 === 0) addBox(b, x - .12, x + .12, y - .85, y - .55, -1.9, 1.9, '#b5bbbd', 0, { bottom: true }); if (i % 2 === 0 && abs(x) > 9) for (const s of [-1, 1]) { const v = [[y - .55, 2.3], [y - .55, 1.55], [y - 1.55, .25], [y - 1.55, .85]].map(([Y, z]) => [Y, s * z]), at = (k, X) => [X, v[k][0], v[k][1]]; for (const [X, o] of [[x - .3, -s], [x + .3, s]]) { const q = [0, 1, 2, 3].map(k => at(k, X)); b.pushQuad(WALL, ...(o > 0 ? q : q.reverse()), white); } for (const [k, l] of [[0, 3]]) { const q = [at(k, x - .3), at(k, x + .3), at(l, x + .3), at(l, x - .3)]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), '#d9dddd'); } } }
  // two main cables, 96 hangers on each side of each half: 384
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    tube(b, Array.from({ length: 33 }, (_, i) => { const x = e * 197 * i / 32; return [x, cabY(x), s * cabZ(x)]; }), .13, white, { sides: 6 });
    for (let i = 1; i <= 96; i++) { const x = e * (i * 2.03 + 1.2), y = cabY(x); if (y - deckY(x) > .15) tube(b, [[x, deckY(x) - .3, s * 1.78], [x, y, s * cabZ(x)]], .022, '#dde1e2', { sides: 3 }); }
    tube(b, [[e * 197, cabY(197), s * cabZ(197)], [e * 212, 4.2, s * 2.9]], .13, white, { sides: 6 });
  }
  // tower 64 m high: two slender blades, one on each side of the deck, close together, with pointed tips and four cross bars
  const leg = [[3.1, -8, 1], [2.95, 11.5, .95], [2.5, 22, .8], [2, 40, .72], [1.9, 59.5, .7]], box = (y, z, w, d) => [[-w, y, z + d], [w, y, z + d], [w, y, z - d], [-w, y, z - d]];
  const loft = R => { for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], i % 2 ? '#dfe3e3' : white); } const T = R[R.length - 1]; b.pushQuad(WALL, ...T, white); };
  const w = y => 1.75 - max(0, y) / 60;
  for (const s of [-1, 1]) { loft([...leg.map(([z, y, d]) => box(y, s * z, w(y), d)), box(64, s * 1.9, .06, .06)]);
    for (const x of [-1, 1]) { const q = [[28, 2.33], [56, 1.92]].map(([y, z]) => [x * (w(y) + .03), y, s * z]), v = [[q[0][0], q[0][1], q[0][2] + .1], [q[0][0], q[0][1], q[0][2] - .1], [q[1][0], q[1][1], q[1][2] - .1], [q[1][0], q[1][1], q[1][2] + .1]]; b.pushQuad(LIT, ...(x > 0 ? v : v.reverse()), '#e6edf0'); } }
  for (const y of [32.5, 41, 49.5, 57.5]) addBox(b, -.45, .45, y, y + .5, -1.6, 1.6, white, 0, { bottom: true });
  // webs with round arches: the portal the walkway passes through, and one above the ring gallery
  const web = (ys, R, yt, zo, hw) => { const n = 10, A = Array.from({ length: n + 1 }, (_, i) => [R * cos(i / n * PI), ys + R * sin(i / n * PI)]); for (let i = 0; i < n; i++) { const [p, q] = [A[i], A[i + 1]]; for (const x of [-hw, hw]) { const v = [[x, p[1], p[0]], [x, q[1], q[0]], [x, yt, q[0]], [x, yt, p[0]]]; b.pushQuad(WALL, ...(x < 0 ? v.reverse() : v), white); } b.pushQuad(WALL, [-hw, p[1], p[0]], [hw, p[1], p[0]], [hw, q[1], q[0]], [-hw, q[1], q[0]], '#d3d7d7'); }
    for (const s of [-1, 1]) addBox(b, -hw, hw, ys, yt, min(s * R, s * zo), max(s * R, s * zo), white, 0, { bottom: true }); flat(b, rect(-hw, hw, -zo, zo), yt, white); };
  web(14.3, 1.95, 17.8, 2.6, 1.1); web(24.3, 1.6, 26.8, 2.2, .9);
  // ring gallery round both blades, a quarter of the way up
  lathe(b, 0, 0, [[2.6, 19.9], [4.6, 21], [5.4, 21.3], [5.4, 21.75]], ['#c5caca', '#d3d7d7', white], { sides: 28 }); flat(b, ellipse(0, 0, 5.4, 5.4, 28), 21.75, '#a9adac');
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, c = (i + 1) / 24 * 2 * PI, q = (t, y) => [5.3 * cos(t), y, 5.3 * sin(t)]; tube(b, [q(a, 21.7), q(a, 22.95)], .035, steel, { sides: 3 }); for (const y of [22.95]) tube(b, [q(a, y), q(c, y)], .035, white, { sides: 3 }); }
  // two round viewing decks at the foot of the tower, one on each side, standing on a broad pier
  const D0 = deckY(0), pr = 8.1, pz = 3.2;
  for (const s of [-1, 1]) {
    const y = D0 - (s > 0 ? .02 : .04); lathe(b, 0, s * pz, [[2.6, y - 1.6], [pr - .4, y - .7], [pr, y - .5], [pr, y]], ['#9da3a4', '#aab0b2', white], { sides: 40 }); flat(b, ellipse(0, s * pz, pr, pr, 40), y, '#a88b78');
    lathe(b, 0, s * pz, [[pr - 1.05, y + .015], [pr - 1.25, y + .015]], '#8e735f', { sides: 40 });
    const vis = i => { const a = i / 40 * 2 * PI, x = pr * cos(a), z = s * pz + pr * sin(a); return hypot(x, z + s * pz) > pr && !(abs(z) < 1.9); }; for (let i = 0; i < 40; i++) { if (!vis(i) || !vis(i + 1)) continue; const p = [i, i + 1].map(k => [(pr - .15) * cos(k / 40 * 2 * PI), s * pz + (pr - .15) * sin(k / 40 * 2 * PI)]); for (const h of [.4, .8]) tube(b, p.map(([x, z]) => [x, y + h, z]), .025, steel, { sides: 3 }); tube(b, p.map(([x, z]) => [x, y + 1.18, z]), .06, white, { sides: 4 }); tube(b, [[p[0][0], y, p[0][1]], [p[0][0], y + 1.18, p[0][1]]], .04, steel, { sides: 4 }); const e = [i, i + 1].map(k => [(pr + .02) * cos(k / 40 * 2 * PI), s * pz + (pr + .02) * sin(k / 40 * 2 * PI)]); b.pushQuad(LIT, [e[1][0], y - .35, e[1][1]], [e[0][0], y - .35, e[0][1]], [e[0][0], y - .2, e[0][1]], [e[1][0], y - .2, e[1][1]], '#dfeaf0'); }
    lathe(b, 0, s * 4.2, [[3.6, -9], [3.6, 1.4], [3.2, 1.8], [2.4, 1.8], [2.6, D0 - 1.6]], '#b7b9b5', { sides: 20 });
  }
  // abutments with the anchor blocks and the landing at both ends
  for (const e of [-1, 1]) { const y = deckY(L); for (const [x0, x1, z, t] of [[L, L + 11, 3.2, y], [L + 7, L + 14, 5, 4.6]]) prism(b, rect(min(e * x0, e * x1), max(e * x0, e * x1), -z, z), -8, t, '#b9b6ad', { roofHex: '#a79f92' });
    for (const s of [-1, 1]) { addBox(b, e * (L + 5.5) - 5.4, e * (L + 5.5) + 5.4, y, y + 1.1, s * 3.05 - .1, s * 3.05 + .1, '#cfccc3'); addBox(b, e * L - .35, e * L + .35, y - 1, y + 4.6, s * 2.45 - .3, s * 2.45 + .3, white); }
    addBox(b, e * L - .3, e * L + .3, y + 3.6, y + 4.4, -2.7, 2.7, white, 0, { bottom: true }); letters(b, '예당호출렁다리', { x: e * (L + .31), y: y + 3.72, z: 0, h: .56, dir: [0, -e], hex: '#40606e', depth: .05 }); }
  const dk = +(D0 - .03).toFixed(2), coll = [[-1.6, 1.6, 2, 3.9, 30], [-1.6, 1.6, -3.9, -2, 30]]; for (const [x, z] of [[4.5, 10.3], [6.7, 8.1], [8, 5]]) coll.push([-x, x, -z, z, dk, null, +(dk - .6).toFixed(2)]); for (let i = 0; i < 50; i++) { const a = -L + i * 2 * L / 50, y = +deckY(a + L / 50).toFixed(2); coll.push([+a.toFixed(2), +(a + 2 * L / 50).toFixed(2), -1.6, 1.6, y, null, +(y - .6).toFixed(2)]); }
  for (const e of [-1, 1]) coll.push([min(e * L, e * (L + 11)), max(e * L, e * (L + 11)), -3.2, 3.2, +deckY(L).toFixed(2)]);
  await finishSite(b, { id: 'sky-yesan-yedang-bridge', lines: true, name: '예산 예당호 출렁다리', en: 'Yesan Yedang Lake Suspension Bridge', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, clear: -150, near: 2600, h: 64,
    lat: 36.63883, lon: 126.80201, ry: 1.17518, footprint: [[-215, -5], [-9, -5], [-9, -12.5], [9, -12.5], [9, -5], [215, -5], [215, 5], [9, 5], [9, 12.5], [-9, 12.5], [-9, 5], [-215, 5]], coll,
    notes: 'Line across the lake from the mapped footway 36.63704,126.80107 to 36.64062,126.80295; its middle lies within 10 m of the published position 36.638858,126.802082 with two suspended spans (https://www.bridgemeister.com/bridge.php?bid=5335). Documented: 402 m long, tower 64 m, 384 hangers, white, timber deck with a steel grating down the middle, tower as the body and head of a stork and cables as its wings, coloured lights along the deck after dark (https://m.seoul.co.kr/news/2019/05/31/20190531033001). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ae0ab957-abb8-4ea6-a777-ec2d9e782d2e), which confirm two white blades close together with pointed tips and four cross bars, arches at the foot, a ring gallery a quarter of the way up, cables that meet the tower well below its tips and slanted white brackets under the deck. Deck height above the water, exact tower outline, gallery size, bracket spacing, deck width, railings and end portals are estimates. Line of the deck, the tower in the middle with its two slender blades and the two round decks at its foot were compared with satellite imagery.' });
};

// ---- Sapgyoho Ferris wheel ------------------------------------------------------------------------------------------
sites['dangjin-sapgyoho-wheel'] = async () => {
  const b = createHeritageBuilder({ seed: 1503, emissive: [.75, .5, .45] });
  const R = 26.4, Y = 32, N = 36, steel = '#dcdedc', w = 1.5, red = '#c9643f', P = (a, r, z) => [r * sin(a), Y + r * cos(a), z];
  const ring = (r, z, t, hex, B = WALL, n = 72) => tube(b, Array.from({ length: n + 1 }, (_, i) => P(i / n * 2 * PI, r, z)), t, hex, { sides: 4, bucket: B });
  const hue = ['#cf4f7c', '#b565b8', '#6f86cf', '#54a98f', '#55a566', '#5c9cc0', '#74b2cf', '#86b8a4', '#c3b458', '#6f9ccc', '#b0609f', '#cc5068'], lit = i => hue[floor(i / N * hue.length)];
  for (const s of [-1, 1]) {
    ring(R, s * w, .15, steel); ring(R - 2, s * w, .1, steel, WALL, 48); ring(R * .82, s * w, .06, steel, WALL, 36); ring(R * .54, s * w * .9, .06, steel, WALL, 36); ring(R * .38, s * w * .85, .1, '#f0f0ec', WALL, 36); ring(R * .7, s * w * .95, .07, steel, WALL, 36); ring(R + .02, s * (w + .18), .07, '#f1d9c8', LIT);
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI, c = (i + 1) / N * 2 * PI, g = (i + 1.5) / N * 2 * PI;
      tube(b, [P(a, 1.2, s * w * .8), P(a, R, s * w)], .07, steel, { sides: 4 }); 
      tube(b, [P(a, R * .4, s * (w + .02)), P(a, R - 2.1, s * (w + .14))], .09, lit(i), { sides: 3, bucket: LIT }); tube(b, [P(c, 1.6, s * (w * .85 + .06)), P(c, R * .38, s * (w * .85 + .06))], .16, '#f2f1ec', { sides: 3, bucket: LIT }); // white fan round the hub
      for (const [p, q, r0, r1] of [[a, c, R * .54, R * .7], [c, a, R * .54, R * .7]]) tube(b, [P(p, r0, s * w), P(q, r1, s * w)], .035, '#cfd8c4', { sides: 3 }); // lattice between the spokes
      for (const q of [a, g]) tube(b, [P(c, R + 1.8, s * w * .6), P(q, R, s * w)], .06, steel, { sides: 3 }); // pointed outer truss over every cabin
      for (const [p, q] of [[a, c], [c, g]]) tube(b, [P(p, p === a ? R : R - 2, s * w), P(q, p === a ? R - 2 : R, s * w)], .05, steel, { sides: 3 }); }
    // stand of four stout round legs, green at the foot, red in the middle and yellow to the hub, with ties and bracing
    const leg = (e, t) => { const k = 1 - t; return [e * (13.5 * k + .9 * t), (Y + .1) * t, s * (4 * k + 2.4 * t)]; }, green = '#3f8a78', yellow = '#d3b13f';
    for (const e of [-1, 1]) { for (const [p, q, c, d] of [[-.06, .32, green, .55], [.32, .7, red, .5], [.7, 1, yellow, .44]]) tube(b, [leg(e, p), leg(e, q)], d, c, { sides: 10 }); for (const t of [.32, .7]) tube(b, [leg(e, t - .008), leg(e, t + .008)], .66, '#8d4632', { sides: 10 });
      const q = leg(e, 0); addBox(b, q[0] - 1.6, q[0] + 1.6, -4, .6, q[2] - 1.2, q[2] + 1.2, '#a9a69d');
      if (s > 0) { for (const [t, c] of [[.16, green], [.32, green], [.52, red], [.69, red]]) { const m = leg(e, t); tube(b, [m, [m[0], m[1], -m[2]]], .16, c, { sides: 5 }); } for (const [t, u, c] of [[.02, .32, green], [.32, .69, red]]) { const m = leg(e, t), o = leg(e, u); tube(b, [m, [o[0], o[1], -o[2]]], .1, c, { sides: 4 }); tube(b, [[m[0], m[1], -m[2]], o], .1, c, { sides: 4 }); } } }
    for (const [t, c, d] of [[.16, green, .16], [.32, green, .26], [.63, red, .16], [.69, red, .24]]) tube(b, [leg(-1, t), leg(1, t)], d, c, { sides: 6 });
    for (const e of [-1, 1]) { const o = leg(e, .69), m = leg(1, .32), h = leg(1, .16), z = (o[2] + m[2]) / 2; tube(b, [o, [e * .5, m[1], m[2]]], .2, red, { sides: 5 }); tube(b, [[e * 4.4, leg(1, .69)[1], z], [e * 6.4, m[1], m[2]]], .15, red, { sides: 5 });
      for (const [p, q] of [[leg(e, .02), [e * 6, m[1], m[2]]], [[e * 6, m[1], m[2]], [e * 2.6, h[1], h[2]]], [[e * 2.6, h[1], h[2]], [0, m[1], m[2]]], [leg(e, .16), [e * 6.4, .6, 4 * s]], [[e * 6.4, .6, 4 * s], [e * 2.6, h[1], h[2]]]]) tube(b, [p, q], .15, green, { sides: 5 }); }
    // maintenance ladder up one leg
    for (const o of [-.25, .25]) tube(b, [leg(-1, .02), leg(-1, .97)].map(v => [v[0] + o - .75, v[1] + .3, v[2]]), .035, '#d9d4c6', { sides: 3 }); //], .035, '#d9d4c6', { sides: 3 });
  }
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI; tube(b, [P(a, R, -w), P(a, R, w)], .07, steel, { sides: 4 }); tube(b, [P(a, R - 2, -w), P(a, R - 2, w)], .05, steel, { sides: 3 }); }
  tube(b, [[0, Y, -3.2], [0, Y, 3.2]], .75, '#b9bcba', { sides: 12 }); for (const s of [-1, 1]) { tube(b, [[0, Y, s * 1.1], [0, Y, s * 1.45]], 2, '#e9e9e4', { sides: 18 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, c = (i + 1) / 18 * 2 * PI, z = s * 1.46, f = [[0, Y, z], P(a, 2, z), P(c, 2, z)]; b.pushTri(LIT, ...(s < 0 ? f : [f[0], f[2], f[1]]), i % 2 ? '#e6c5a2' : '#f2efe6'); const g = [[0, Y, s * 3.2], P(a, .75, s * 3.2), P(c, .75, s * 3.2)]; b.pushTri(WALL, ...(s < 0 ? g : [g[0], g[2], g[1]]), '#9a9f9f'); } }
  // round cabins in fairground colours, hanging upright from the rim
  const pal = ['#b5524a', '#d0a24a', '#4f7f9a', '#5f8f6e', '#c8794a', '#8a6fa3'];
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, [x, yr] = P(a, R, 0), c = pal[i % 6], y = yr - 2.6;
    tube(b, [[x, yr, -w], [x, yr, w]], .07, '#8f9594', { sides: 4 }); for (const s of [-1, 1]) tube(b, [[x, yr, s * .1], [x + s * .5, y + 2.05, 0]], .05, '#8f9594', { sides: 3 });
    addBox(b, x - .92, x + .92, y, y + .85, -.85, .85, c, 0, { bottom: true }); addBox(b, x - .86, x + .86, y + .85, y + 1.7, -.79, .79, '#8fa6ac', GLASS, { top: false }); addBox(b, x - 1, x + 1, y + 1.7, y + 1.95, -.93, .93, '#d9dcda', 0, { bottom: true });
    for (const s of [-1, 1]) { for (const o of [-.86, .86]) addBox(b, x + o - .05, x + o + .05, y + .85, y + 1.7, s * .8 - .05, s * .8 + .05, '#e2e4e2', 0, { top: false }); const [u, v] = P(a + PI / N, R - 2.1, 0); addBox(b, u - .2, u + .2, v - .2, v + .2, s * w * 1.02 - .16, s * w * 1.02 + .16, lit(i), LIT, { bottom: true }); } }
  // boarding deck under the wheel, steps, railings, ticket booth on the park side
  prism(b, rect(-9, 9, -2.8, 6.4), -4, .72, '#9aa09f', { roofHex: '#8b7a64' }); stairs(b, 3.6, 7.6, 6.4, 0, .72, '#a7aaa7', { n: 4 }); stairs(b, -7.6, -3.6, 6.4, 0, .72, '#a7aaa7', { n: 4 });
  for (const [x0, x1, z0, z1] of [[-9, 9, -2.8, -2.8], [-9, -9, -2.8, 6.4], [9, 9, -2.8, 6.4], [-3.6, 3.6, 6.4, 6.4]]) { for (const y of [1.2, 1.75]) tube(b, [[x0, y, z0], [x1, y, z1]], .04, '#c9a45a', { sides: 4 }); const n = max(1, round(hypot(x1 - x0, z1 - z0) / 1.8)); for (let i = 0; i <= n; i++) tube(b, [[x0 + (x1 - x0) * i / n, .7, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, 1.75, z0 + (z1 - z0) * i / n]], .04, '#c9a45a', { sides: 3 }); }
  const bt = rect(-1.5, 1.5, 9.4, 11.8); prism(b, bt, -4, 2.6, '#3f5c4a'); pane(b, wallFrame([1.5, 11.8], [-1.5, 11.8]), .4, 2.6, 1, 2, .04, '#a9bcc0', LIT); prism(b, rect(-1.9, 1.9, 9, 12.4), 2.6, 3.45, '#d8b53a', { bottom: true }); letters(b, '매표소', { x: 0, y: 2.76, z: 12.42, h: .55, hex: '#a8382c', depth: .03 });
  await finishSite(b, { id: 'dangjin-sapgyoho-wheel', lines: true, name: '삽교호 대관람차', en: 'Sapgyoho Ferris Wheel', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2600, night: 1.5,
    lat: 36.889616, lon: 126.822192, ry: 3.3516, footprint: rect(-16, 16, -6.5, 13), coll: [[-15.1, -11.9, 2.8, 5.2, 6], [11.9, 15.1, 2.8, 5.2, 6], [-15.1, -11.9, -5.2, -2.8, 6], [11.9, 15.1, -5.2, -2.8, 6], [-9, 9, -2.8, 6.4, .72], [-1.5, 1.5, 9.4, 11.8, 3.4]],
    notes: 'Static wheel. Position, heading and span compared with satellite imagery: the stand has its feet about 27 m apart at the southern edge of the amusement park, 40 m south of the earlier guess, the rim measures about 55 to 59 m across and lies nearly east to west, with coloured spokes and a white fan round the hub. Documented: large wheel of the amusement park at Sapgyocheon 3-gil 15, retro and many coloured (https://www.ktriptips.com/kor/tourspot/2718545), LED lights that change colour, rice fields on one side and the sea with Seohae Bridge on the other (https://brunch.co.kr/@qrssa/5050). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=eca19f4e-c68f-479b-8c07-4a5a443736c0, a night view), which confirm four stout round legs painted green, red and yellow from the foot up with ties and bracing, several rings with lattice between the spokes, a pointed truss over every box cabin, coloured lamps on the spokes with a white glow at the hub, and a yellow ticket sign with red letters. No published height or cabin count was found, so the 60 m height, 36 cabins, sizes of the members, boarding deck, booth and exact colours are estimates. The changing light is shown as one steady glow.' });
};

// ---- Ongdo lighthouse -----------------------------------------------------------------------------------------------
// Local axes are east and south. The level top of the island with the tower at its south-west end.
sites['taean-ongdo-lighthouse'] = async () => {
  const b = createHeritageBuilder({ seed: 1907, emissive: [1, .86, .55] });
  const white = '#eceae3', shade = '#d8d6ce', glass = '#4c626c', grey = '#a7a59c', G = .35;
  const T = outward([[-26.4, 17.3], [-21.7, 10.6], [-21.7, -1.5], [-19.7, -4.2], [-13.5, -10.8], [-4.2, -15.5], [5.2, -21.3], [10.3, -17.8], [17.7, -17.4], [22.7, -9.6], [25, 2], [19.6, 5.7], [8.3, 13.4], [.5, 17.6], [-7.3, 22.3], [-15.1, 29.7], [-25.2, 20]]);
  prism(b, T, -19.8, G, '#8d887b', { roofHex: '#b7b3aa' }); { const I = inset(T, -1.6), J = inset(T, -1.9); T.forEach((_, i) => { const j = (i + 1) % T.length; b.pushQuad(WALL, [I[i][0], G + .02, I[i][1]], [J[i][0], G + .02, J[i][1]], [J[j][0], G + .02, J[j][1]], [I[j][0], G + .02, I[j][1]], '#97938a'); }); }
  T.forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q); rubble(b, f, G - .05, { bottom: -4, big: 1.2, d: .05 }); const gate = p[0] > 22 && q[0] > 22 || q[0] > 22 && p[0] > 22;
    if (gate) return; rib(b, f, 0, f.L, G - .1, 1.15, -.35, 0, i % 2 ? '#c9c5bb' : '#bfbbb0'); });
  // round mint green lawn with the big pale jar that gave the island its name, and three round stone seats
  { const x = 12.6, z = 3.2; lathe(b, x, z, [[5.95, G], [5.95, G + .1]], '#cfcbc0', { sides: 36 }); flat(b, ellipse(x, z, 5.95, 5.95, 36), G + .1, '#76b790'); for (const [u, v, r] of [[-3.6, -.6, .75], [-1.6, 3.2, 1.05], [2.6, -1.9, .85]]) { lathe(b, x + u, z + v, [[r, G], [r, G + .5]], '#a5a29b', { sides: 16 }); flat(b, ellipse(x + u, z + v, r, r, 16), G + .5, '#b1aea6'); }
    lathe(b, x - .1, z - .1, [[1, G], [1, G + .35], [1.1, .85], [1.6, 1.6], [1.82, 2.5], [1.65, 3.4], [1.2, 4.2], [.75, 4.75], [.62, 5], [.72, 5.15], [.5, 5.15], [.45, 4.6]], ['#b9b6ac', '#c9c6bb', '#efeee8'], { sides: 24 }); flat(b, ellipse(x - .1, z - .1, .5, .5, 12), 4.9, '#5a5a55'); }
  // museum: straight long wall to the south-east, both ends rounded, the tower standing in its roof terrace. Local u north-east, v south-east
  const M = (u, v) => [-11 + .766 * u + .643 * v, 15 - .643 * u + .766 * v], R = 5.3, turn = (cu, ru, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI; return [cu + ru * cos(a), -.2 + 5.7 * sin(a)]; });
  const shape = [[-11.4, 5.5], [6.4, 5.5], ...turn(6.4, 5.4, .3, -.5, 9), ...turn(-6.6, 5.2, -.5, -1, 6)], A = outward(shape.map(p => M(...p)));
  prism(b, A, -3, R, white, { roofHex: '#a99a8d' }); parapet(b, A, R, 1, white, { copeHex: '#c3ccd6' });
  { const f = wallFrame(M(6.4, 5.5), M(-11.4, 5.5)), U = u => 6.4 - u, blue = '#c3ced8'; // pale panels with a blue grey joint grid, square windows below and portholes above
    for (let u = 0; u <= f.L + .01; u += f.L / 14) pane(b, f, max(0, u - .025), min(f.L, u + .025), G, R + 1, .02, blue); for (let y = 1.2; y < 6; y += .92) pane(b, f, 0, f.L, y, y + .05, .02, blue);
    for (const u of [-9.4, -6.6, -1.1, 2]) { pane(b, f, U(u) - .8, U(u) + .8, 1.3, 2.9, .05, '#4f6f74', LIT); for (const [p, q, y, Y] of [[-.92, -.8, 1.2, 3], [.8, .92, 1.2, 3], [-.92, .92, 2.9, 3.02], [-.92, .92, 1.18, 1.3], [-.04, .04, 1.3, 2.9]]) rib(b, f, U(u) + p, U(u) + q, y, Y, .02, .12, '#dfe3e4'); }
    for (const u of [-9.8, -7, -3.6, -1.4, 3.6]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, c = (i + 1) / 10 * 2 * PI, r = u < -5 ? .5 : .26; b.pushTri(GLASS, f.at(U(u), 4.45, .05), f.at(U(u) + r * cos(a), 4.45 + r * sin(a), .05), f.at(U(u) + r * cos(c), 4.45 + r * sin(c), .05), '#5a6e7a'); } }
  A.forEach((p, i) => { const q = A[(i + 1) % A.length], f = wallFrame(p, q), m = [(p[0] + q[0]) / 2 + 11, (p[1] + q[1]) / 2 - 15], u = .766 * m[0] - .643 * m[1], v = .643 * m[0] + .766 * m[1]; if (v > 5) return; if (v < -5 && f.L > 5) for (const x of [2.4, 6.4, 10.4]) { pane(b, f, x - .8, x + .8, 1.3, 2.9, .04, '#4f6f74', LIT); rib(b, f, x - .95, x + .95, 1.15, 1.3, 0, .12, '#dfe3e4'); }
    if (u > 7 && v > -2) { pane(b, f, .1, f.L - .1, .5, 3.7, .05, '#3f7d74', LIT); for (const x of [0, f.L - .1]) rib(b, f, x, x + .1, .4, 3.8, .02, .14, white); rib(b, f, 0, f.L, 3.7, 3.85, .02, .14, white, { ends: false }); } else if (u < -7) { pane(b, f, .3, f.L - .3, R - .1, R + .5, .04, i % 2 ? '#5b7fae' : '#89a8cc'); if (i % 2) pane(b, f, f.L / 2 - .5, f.L / 2 + .5, 1.4, 2.8, .04, '#4f6f74', LIT); } });
  { const box = (u0, u1, v0, v1) => [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)]; prism(b, box(-9.4, -5, -4, 3.8), R, R + .1, '#d3c9b8'); prism(b, box(2, 10, -3.6, 3.4), R, R + .08, '#c4aa95'); // terrace decks, a glazed roof light, the stair head and the curved guard round the tower foot
    const L = box(3.4, 6.8, -1.6, 1); prism(b, L, R, R + .8, '#dcdcd6', { roofHex: '#a9bdb6' }); for (let i = 1; i < 5; i++) prism(b, box(3.4 + i * .68 - .04, 3.4 + i * .68 + .04, -1.6, 1), R + .8, R + .88, '#e4e6e2'); prism(b, box(-3.4, -2.4, 3.1, 5.1), R, R + 1.9, white); }
  const [cx, cz] = M(-.7, 1.2), S = 28, Y = 15.6; // plain white shaft, a wide gallery with a solid parapet, white drum, glass band and dome
  lathe(b, cx, cz, [[2.45, R - .1], [2.4, R + .5], [2.12, 13.9], [2.2, 14.1], [2.95, 14.7], [3.1, 15], [3.1, Y + .75], [2.95, Y + .75], [2.95, Y]], [white, white, shade, white], { sides: S }); flat(b, ellipse(cx, cz, 3, 3, S), Y, '#c9c4ba');
  lathe(b, cx, cz, [[1.75, Y], [1.75, Y + 1.5], [1.85, Y + 1.55], [1.85, Y + 1.7]], white, { sides: S }); lathe(b, cx, cz, [[1.5, Y + 1.6], [1.5, Y + 2.5]], '#7d999c', { sides: 14, bucket: GLASS }); lathe(b, cx, cz, [[0, Y + 1.7], [.6, Y + 1.72], [.6, Y + 2.4], [0, Y + 2.45]], '#f0dfae', { sides: 10, bucket: LIT });
  flat(b, ellipse(cx, cz, 1.85, 1.85, S), Y + 1.7, white); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; tube(b, [[cx + 1.53 * cos(a), Y + 1.65, cz + 1.53 * sin(a)], [cx + 1.53 * cos(a), Y + 2.5, cz + 1.53 * sin(a)]], .05, white, { sides: 4 }); }
  lathe(b, cx, cz, [[1.75, Y + 2.45], [1.75, Y + 2.65], ...dome(1.62, 1.15, Y + 2.65, 6)], white, { sides: S }); lathe(b, cx, cz, [[.3, Y + 3.72], [.28, Y + 3.95], [0, Y + 4.05]], white, { sides: 10 });
  { const f = wallFrame([cx + 1.77 * .643 + .3, cz + 1.77 * .766 - .25], [cx + 1.77 * .643 - .3, cz + 1.77 * .766 + .25]); pane(b, f, .05, f.L - .05, Y + .35, Y + 1.05, .08, '#4a5a60', GLASS); }
  for (const y of [7.6, 10.4, 12.6]) { const r = 2.4 - (y - 5.8) / 8.1 * .28 + .06, t = 2.4, q = (d, H) => [cx + r * cos(t + d), H, cz + r * sin(t + d)]; b.pushQuad(LIT, q(.15, y), q(-.15, y), q(-.15, y + .9), q(.15, y + .9), glass); }
  // white keepers' house north of the plaza: a low block and two taller ones, planted bays with three white canopies in front
  { const N = (u, v) => [5.3 + .81 * u + .58 * v, -6 - .58 * u + .81 * v], box = (u0, u1, v0, v1) => outward([N(u0, v0), N(u1, v0), N(u1, v1), N(u0, v1)]), front = (u0, u1, v) => wallFrame(N(u1, v), N(u0, v));
    for (const [u0, u1, v0, h] of [[-8.5, -2.9, -9, 3.6], [-2.9, 2.8, -7.6, 5.7], [2.8, 8.5, -7.6, 5.7]]) { const P = box(u0, u1, v0, u0 < -5 ? 0 : -1.4), f = front(u0, u1, u0 < -5 ? 0 : -1.4); prism(b, P, -3, h, white, { roofHex: '#d6d8da' }); parapet(b, P, h, .3, white);
      if (h > 5) { const w = u0 > 0 ? 1.7 : .7; prism(b, box(u0, u1, -1.4, 0), -3, 3.1, white, { roofHex: '#c9c9c4' }); pane(b, f, f.L / 2 - w, f.L / 2 + w, 3.9, 5, .05, '#54686c', LIT); for (const o of [-w, 0, w]) rib(b, f, f.L / 2 + o - .05, f.L / 2 + o + .05, 3.9, 5, .04, .12, '#dfe3e4'); }
      const g = front(u0, u1, 0); pane(b, g, 1.9, g.L - .5, .5, 2.7, .05, '#33484a', LIT); for (let k = 0; k <= 3; k++) rib(b, g, 1.85 + k * (g.L - 2.4) / 3, 1.95 + k * (g.L - 2.4) / 3, .5, 2.7, .04, .14, white); // glazed room, planted bay between low walls, canopy over the door
      for (const u of [u0 + .1, u1 - 1.6]) prism(b, box(u, u + .22, 0, 1.9), -1, 2.2, white); prism(b, box(u0 + .3, u1 - 1.6, 1.68, 1.9), -1, .9, white); prism(b, box(u0 + .32, u1 - 1.6, 0, 1.7), -1, .75, '#4f6f42'); prism(b, box(u1 - 1.75, u1 + .15, 0, 2.1), 2.55, 2.8, '#f3f2ee', { bottom: true }); }
    prism(b, box(4.6, 5.8, -5, -3.8), 5.7, 6.4, '#e1e2e0'); }
  // painted blue play court with grey floor beside it, a parasol and wooden seats, and the shed with a turquoise roof above the panels
  flat(b, [[-19.2, 1.4], [-17.2, -2.6], [-14.2, -4.6], [-11.4, -3.4], [-13, .6], [-15.6, 2.9]], G + .03, '#3f9bd0'); flat(b, [[-11.3, -3.4], [-8.8, -1.6], [-10.6, 1.4], [-13, .7]], G + .035, '#a3a19a'); for (const [x, z] of [[-16.4, -.6], [-14.6, -1.8], [-15.2, .8]]) prism(b, rect(x, x + 1.1, z, z + .22), G, .75, '#2c3d58');
  tube(b, [[4.4, G, 7.2], [4.4, 2.5, 7.2]], .05, '#8b8f8d', { sides: 5 }); lathe(b, 4.4, 7.2, [[1.4, 2.1], [0, 2.7]], '#cfcac0', { sides: 8, smooth: false }); for (const [x, z] of [[6.2, 6.6], [6.9, 8.6]]) prism(b, rect(x, x + 1.4, z, z + .8), G, .9, '#a88a5e');
  { const P = rect(23.6, 28, -14, -9.6); prism(b, P, -8, 2, '#9fc0b8'); prism(b, rect(23.3, 28.3, -14.3, -9.3), 2, 2.2, '#2fa593', { bottom: true }); windowsAll(b, P, { y0: .1, floors: 1, fh: 1.8, bay: 1.5, sill: .3, head: .2, gap: .15, glass: '#5f9f98', lit: .2, frame: '#d9e2de' }); }
  // stepped path down the eastern slope between two fields of solar panels
  const gy = x => (x < 26 ? 0 : -4.6 - (x - 26) * .43); // ground along the slope as the elevation data has it
  for (let i = 0; i < 33; i++) { const x = 23 + i, y = G - i * .5, c = -4.2 - (x - 23) * .27; prism(b, rect(x, x + 1.02, c - 1.1, c + 1.1), max(-19.8, y - 6), y, i % 2 ? '#aaa79c' : '#b3b0a6'); }
  for (const [z0, z1, s] of [[-11.5, -6.6, 0], [-1.4, 5.4, 1]]) for (let k = 0; k < 5; k++) { const x = 31 + k * 4.9, y = gy(x + 2.4) + 1.3, m = -.28 * (x - 31), Z0 = z0 + m, Z1 = z1 + m, q = [[x, y - .4, Z1], [x + 4.7, y - .4, Z1], [x + 4.7, y + 1.5, Z0], [x, y + 1.5, Z0]]; b.pushQuad(GLASS, ...q, '#2c3c54'); b.pushQuad(WALL, ...q.map(v => [v[0], v[1] - .08, v[2]]).reverse(), '#8c9296');
    for (let i = 1; i < 4; i++) { const u = x + i * 1.175; b.pushQuad(WALL, [u - .03, y - .38, Z1], [u + .03, y - .38, Z1], [u + .03, y + 1.52, Z0], [u - .03, y + 1.52, Z0], '#a9b0b5'); } b.pushQuad(WALL, [x, y + .52, (Z0 + Z1) / 2 + .04], [x + 4.7, y + .52, (Z0 + Z1) / 2 + .04], [x + 4.7, y + .6, (Z0 + Z1) / 2 - .12], [x, y + .6, (Z0 + Z1) / 2 - .12], '#a9b0b5'); for (const u of [x + .6, x + 4.1]) for (const [z, h] of [[Z0 + .5, 1.3], [Z1 - .5, -.3]]) addBox(b, u - .06, u + .06, max(-19.8, y - 6), y + h, z - .06, z + .06, '#8c9296', 0, { top: false }); }
  // a few round shrubs along the edge
  for (const [x, z, r] of [[-19.6, 2, .8], [-19.4, 5.4, .9], [9, 11.6, .85], [15.6, 6.9, .7], [19.6, -11, .85], [14, -14.9, .8]]) lathe(b, x, z, [[r * .8, .2], [r, r * .7 + .2], [r * .8, r * 1.3 + .2], [r * .35, r * 1.6 + .2], [0, r * 1.65 + .2]], (k, i) => x === 9 ? '#8d4b4a' : (i + k) % 2 ? '#4d6140' : '#566b47', { sides: 9, smooth: false });
  await finishSite(b, { id: 'taean-ongdo-lighthouse', name: '태안 옹도 등대', en: 'Taean Ongdo Lighthouse', gu: '충남 태안군', enGu: 'Taean, Chungnam', town: false, near: 2600,
    lat: 36.64767, lon: 126.0088, ry: 0, footprint: [[-27.4, 17.3], [-22.7, -2], [-14, -12], [5.2, -22.5], [24, -18], [56, -21], [56, 0], [30, 7], [21, 7], [9, 14.6], [-15.1, 31], [-26, 21]], coll: [{ pts: A.flat(), h: 6.3 }, [cx - 2, cx + 2, cz - 2, cz + 2, 16], { pts: [[-8.5, -9], [8.5, -9], [8.5, 0], [-8.5, 0]].flatMap(([u, v]) => [5.3 + .81 * u + .58 * v, -6 - .58 * u + .81 * v]), h: 3.6 }, [10.9, 14.1, 1.5, 4.7, 5]],
    notes: 'Position and layout compared with satellite imagery: the level top of the island with the tower at its south-west end, a white house to the north, a round green to the east and two dark panel fields down the eastern slope with a path between them; no building is mapped there. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=141ee481-8294-4d00-8f3a-d9caef9c7e1a), which confirm one museum building with rounded ends, pale panelled walls, square windows and portholes, a plain white shaft rising from its roof terrace to a wide gallery with a solid parapet and a domed lantern, the white house in three blocks with canopies, the jar on the green, the blue painted court and solar panels. Documented: station of 1907, present tower of 2009, tower of 14 m rising from a museum building of one and a half storeys, focal plane 75 m above the sea, reached by boat only (https://ibiblio.org/lighthouse/krtaea.htm). The 14 m are read as the part above the roof terrace, which fits the photographs; every other height, window sizes, back walls and planting are estimates.' });
};

// ---- Yun Bong-gil memorial hall --------------------------------------------------------------------------------------
sites['memorial-yesan-yunbonggil'] = async () => {
  // Local +z looks east down the paved approach. Tall gabled hall behind, flat roof, then a low front range under a lean-to of tiles.
  const b = createHeritageBuilder({ seed: 1932, emissive: [.75, .6, .36] });
  const wall = '#e6dcc6', brick = '#8f4f3c', stone = '#b7b1a4', frame = '#4c453d', X = 21.4, Z = 6.8, E = 6.2;
  prism(b, rect(-X, X, -Z, 8), -5, E + .5, wall, { top: false });
  const R = giwa(b, { pitch: .42, rafter: 1.1, seg: 5, tile: '#4d5053', tile2: '#666a6d', wood: '#cfc5b2', gable: wall, hx: 23.1, hz: 8.8, ey: E, ry: 10.3, L: .4, over: 2, curve: 1.15, crown: '#b9bdbc' });
  for (const s of [-1, 1]) { const P = Array.from({ length: 11 }, (_, i) => { const z = (i / 5 - 1) * Z; return [s * X, R.yF(X, 8.8 - abs(z)) - .3, z]; }); for (let i = 0; i < 10; i++) { const v = [[s * X, E - .2, P[i + 1][2]], [s * X, E - .2, P[i][2]], P[i], P[i + 1]]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), wall); }
    const f = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]); pane(b, f, 0, f.L, -1, 2.3, .05, brick); rib(b, f, 0, f.L, 2.3, 2.42, 0, .12, '#d6ccb6', { ends: false }); rib(b, f, Z - 1.2, Z + 1.2, E + .5, E + 1.6, 0, .1, '#a39a8a'); }
  { const f = wallFrame([-X, -Z], [X, -Z]); pane(b, f, 0, f.L, -1, 2.3, .05, brick); rib(b, f, 0, f.L, 2.3, 2.42, 0, .12, '#d6ccb6', { ends: false }); for (let i = 0; i < 9; i++) { const u = 2.4 + i * 4.75; pane(b, f, u - .9, u + .9, 3, 4.5, .05, '#5b6c70', LIT); for (const [p, q, y, Y] of [[-1, 1, 2.88, 3], [-1, 1, 4.5, 4.6], [-1, -.9, 3, 4.5], [.9, 1, 3, 4.5], [-.04, .04, 3, 4.5]]) rib(b, f, u + p, u + q, y, Y, .02, .12, frame); } }
  // middle range with the flat bright green roof between the two tiled roofs, longer to the north
  const x0 = -19.5, x1 = 29, zf = 19.2, ze = 20.8;
  { const A = [[x0, 7], [28, 7], [28, 15.4], [x0, 15.4]]; prism(b, A, -5, 4.9, wall, { roofHex: '#3f8a58' }); parapet(b, A, 4.9, .6, '#3f4244', { copeHex: '#3f4244' }); }
  for (const z of [10.4, 13]) tube(b, [[-18, 6.1, z], [-5.5, 6.1, z]], .08, '#e4e4df', { sides: 4 }); for (let i = 0; i <= 5; i++) for (const z of [10.4, 13]) tube(b, [[-18 + i * 2.5, 4.9, z], [-18 + i * 2.5, 6.1, z]], .06, '#e4e4df', { sides: 4 }); addBox(b, 24, 26, 4.5, 7.6, 8.6, 10, brick); addBox(b, 23.9, 26.1, 7.6, 7.8, 8.5, 10.1, '#6d6a66', 0, { bottom: true });
  // front range: tiled lean-to with a slight lift of the slope
  prism(b, rect(x0, x1, 15, zf), -5, 3.75, wall, { top: false });
  const top = z => 3.65 + 1.75 * ((ze - z) / (ze - 15)) ** 1.12, xa = x0 - .9, xb = x1 + .9;
  sheet(b, (u, v) => { const z = ze + (15 - ze) * v; return [xb + (xa - xb) * u, top(z), z]; }, 6, 4, '#4d5053', { thick: .2, underHex: '#cfc5b2' });
  for (let i = 0, n = floor((xb - xa) / .42); i < n; i++) { const x = xa + .25 + i * .42; let p = null; for (const z of [ze + .02, 18, 15]) { const y = top(min(z, ze)), q = [[x - .09, y - .01, z], [x, y + .11, z], [x + .09, y - .01, z]]; if (p) { b.pushQuad(WALL, p[0], p[1], q[1], q[0], '#666a6d'); b.pushQuad(WALL, p[1], p[2], q[2], q[1], '#666a6d'); } else b.pushQuad(WALL, [x - .09, y - .14, z], [x + .09, y - .14, z], q[1], q[0], '#878b8c'); p = q; } }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const v = [[x, 3.5, zf], [x, 3.5, 15], [x, top(15) - .2, 15], [x, top(zf) - .2, zf]]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), wall); addBox(b, min(x + s * .7, x + s * .95), max(x + s * .7, x + s * .95), 5, 5.75, 14.8, 15.4, '#b9bdbc'); const c = [[ze, 3.7], [18, top(18) + .05], [15, 5.5]]; for (let i = 0; i < 2; i++) tube(b, [[x + s * .85, c[i][1], c[i][0]], [x + s * .85, c[i + 1][1], c[i + 1][0]]], .16, '#b9bdbc', { sides: 5 }); }
  addBox(b, xa, xb, 5.25, 5.6, 14.8, 15.1, '#3f4244');
  // front wall: cream plaster over a red brick band, wooden windows, the glazed entrance between two pilasters
  const f = wallFrame([x1, zf], [x0, zf]), U = x => x1 - x, C = 9, F = .4;
  for (const [a, c] of [[C + 2.9, x1], [x0, C - 2.9]]) { pane(b, f, U(c), U(a), -.6, 2.3, .06, brick); for (let y = .3; y < 2.2; y += .25) pane(b, f, U(c), U(a), y, y + .02, .07, '#a87563'); rib(b, f, U(c), U(a), 2.3, 2.4, 0, .14, '#efe7d4', { ends: false }); rib(b, f, U(c), U(a), -.6, .3, .02, .16, stone, { ends: false }); }
  for (const x of [-26, -21.6, -17.2, -12, -6.4, 4.3, 6.2, 10, 14, 18.4].map(v => v + C)) { const u = U(x), w = x === C + 4.3 || x === C + 6.2 ? .6 : .85, y0 = .95, y1 = 2.15; pane(b, f, u - w, u + w, y0, y1, .08, '#a08a5c', LIT); for (const [p, q, y, Y] of [[-w - .08, w + .08, y0 - .1, y0], [-w - .08, w + .08, y1, y1 + .1], [-w - .08, -w, y0, y1], [w, w + .08, y0, y1], [-.04, .04, y0, y1]]) rib(b, f, u + p, u + q, y, Y, .06, .17, '#b08d55'); for (let k = 1; k < 8; k++) if (k !== 4) pane(b, f, u - w + k * w / 4 - .015, u - w + k * w / 4 + .015, y0, y1, .1, '#7d6238'); for (let y = y0 + .24; y < y1 - .1; y += .24) pane(b, f, u - w, u + w, y, y + .03, .1, '#7d6238'); }
  for (const s of [-1, 1]) { rib(b, f, U(C + s * 2.67) - .27, U(C + s * 2.67) + .27, 0, 3.5, 0, .3, '#f0eadb'); tube(b, [[C + s * 2.67, 2.75, zf + .42], [C + s * 2.67, 3.02, zf + .42]], .08, '#3a332c', { sides: 6 }); }
  pane(b, f, U(C) - 2.4, U(C) + 2.4, F, 2.35, .04, '#5f7378', LIT); rib(b, f, U(C) - 2.42, U(C) + 2.42, 2.35, 2.48, 0, .28, frame); for (let k = 0; k <= 8; k++) { const u = U(C) - 2.4 + k * .6, w = k % 4 ? .025 : .05; rib(b, f, u - w, u + w, F, 2.35, .04, k % 4 ? .12 : .2, k === 4 ? '#a98d62' : frame, { under: false }); }
  for (const [p, q] of [[-2.35, -.5], [.5, 2.35]]) for (let k = 0; k <= 9; k++) { const u = U(C) + p + (q - p) * k / 9; pane(b, f, u - .025, u + .025, F, .98, .24, '#efece2'); if (k < 9) for (const y of k % 2 ? [.5, .74, .94] : [.62, .84, .94]) pane(b, f, u, u + (q - p) / 9, y, y + .04, .24, '#efece2'); }
  addBox(b, C - 1.45, C + 1.45, 2.66, 3.24, zf + .02, zf + .16, '#7a4a32', 0, { bottom: true }); addBox(b, C - 1.37, C + 1.37, 2.74, 3.16, zf + .1, zf + .19, '#ece6d6'); letters(b, '윤봉길의사기념관', { x: C, y: 2.8, z: zf + .19, h: .29, hex: '#26221e', depth: .03 });
  prism(b, rect(C - 3.2, C + 3.2, zf, zf + 2), -4, F, stone); steps(b, C - 2.9, C + 2.9, zf + 2, F, -.6, '#c0baad', .36);
  // approach of tan paving with flags and planted bronze bowls on both sides
  prism(b, rect(C - 2.9, C + 2.9, zf + 3.2, 34), -4, -.2, '#b9a078', { roofHex: '#c9ad7c' });
  for (const s of [-1, 1]) { for (const z of [24.5, 28.5, 32.5]) flagpole(b, C + s * 4.6, z, 6.5, '#f4f4f2'); for (const z of [23.6, 30.5]) { const x = C + s * 3.7; lathe(b, x, z, [[.32, -.6], [.32, .2], [.24, .3], [.6, .55], [.75, .8], [.75, .88]], '#8a5637', { sides: 10 }); lathe(b, x, z, [[.78, .85], [.9, 1.1], [.62, 1.4], [0, 1.5]], (k, i) => ((i + k) % 3 ? '#c9b43c' : '#8f3148'), { sides: 9, smooth: false }); } }
  await finishSite(b, { id: 'memorial-yesan-yunbonggil', name: '예산 윤봉길의사기념관', en: 'Yesan Yun Bong-gil Memorial Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .3, clear: 1,
    lat: 36.686455, lon: 126.651326, ry: 1.7416, footprint: [[-24, -10], [24, -10], [24, 6], [30.5, 6], [30.5, 23], [-21, 23], [-24, 10]], coll: [[-X, X, -Z, 8, 8], [x0, 28, 7, 15.4, 5.5], [x0, x1, 15, zf, 4.5], [C - 3.2, C + 3.2, zf, zf + 2, F]],
    notes: 'Position, heading and roofs compared with satellite imagery: a gable roof of dark tiles about 46 x 17.5 m with its ridge nearly north to south, a flat bright green roof along its east side and a lower dark roof in front of that; the mapped 54 x 31 m outline ends at the front eave. The paved approach comes from the east, so the entrance faces east (an earlier version had it west). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ed8252f6-cd32-4c85-91ee-99be18a5fd2f), which confirm the two tiled roofs one behind the other with pale mortar ridges, cream plaster above red brick, the glazed entrance between pilasters with low lattice guards and the name board above, wooden lattice windows, a brick chimney and the approach with flags and planted bowls. Documented: opened 2001 inside the historic site beside the shrine Chunguisa of 1968 (https://encykorea.aks.ac.kr/Article/E0018016). Heights, back and side walls, the number of windows behind the planting and the length of the approach are estimates; flags are plain. The shrine, birthplace houses and gates are not modelled.' });
};

// ---- Haengdamdo service area ----------------------------------------------------------------------------------------
sites['rest-haengdamdo'] = async () => {
  const b = createHeritageBuilder({ seed: 15, emissive: [.8, .68, .45] });
  const wall = '#e4dac4', trim = '#f1ede2', base = '#bfa98a', glass = '#5f7a86', tile = ['#c97f59', '#bf7550', '#cf8761'], ridge = '#a9613f', awn = '#9a6459', E = 8.6;
  const up = (q, hex, B = WALL) => { const [p, r, s] = q; b.pushQuad(B, ...((r[2] - p[2]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[2] - p[2]) > 0 ? q : [...q].reverse()), hex); };
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), down = q => b.pushQuad(WALL, ...((q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) < 0 ? q : [...q].reverse()), '#b7a58c');
  // tiled slope between the eave line p-q and the ridge line r-s (r above q): courses with a small lip, and a closed underside
  const slope = (p, q, r, s, n = 9) => { for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, L = t => [mix(p, s, t), mix(q, r, t)], [A, B] = L(a), [D, C] = L(c), h = .09; A[1] += h; B[1] += h; up([A, B, C, D], tile[(i * 5 + (i >> 1)) % 3]); if (i) { const lo = [[...A], [...B]]; lo[0][1] -= h; lo[1][1] -= h; b.pushQuad(WALL, lo[0], lo[1], B, A, ridge); b.pushQuad(WALL, lo[1], lo[0], A, B, ridge); } }
    const d = v => [v[0], v[1] - .28, v[2]]; down([p, q, r, s].map(d)); for (const [u, v] of [[p, q], [q, r], [s, p]]) { const k = [d(u), d(v), [v[0], v[1] + .09, v[2]], [u[0], u[1] + .09, u[2]]]; b.pushQuad(WALL, ...k, '#e3d5bd'); b.pushQuad(WALL, k[1], k[0], k[3], k[2], '#e3d5bd'); } };
  const cap = (p, q) => tube(b, [p, q].map(v => [v[0], v[1] + .1, v[2]]), .2, ridge, { sides: 6 });
  const tri = (p, q, r, hex = wall) => { b.pushTri(WALL, p, q, r, hex); b.pushTri(WALL, q, p, r, hex); };
  // house with the ridge along x: eaves at zn and zs, ridge at zr
  const long = (x0, x1, zn, zs, zr, ye, yr, { o = .7, gn = .5, gs = .5 } = {}) => { slope([x0 - o, ye, zn - gn], [x1 + o, ye, zn - gn], [x1 + o, yr, zr], [x0 - o, yr, zr]); slope([x0 - o, ye, zs + gs], [x1 + o, ye, zs + gs], [x1 + o, yr, zr], [x0 - o, yr, zr]); cap([x0 - o, yr, zr], [x1 + o, yr, zr]); for (const x of [x0, x1]) tri([x, ye - .2, zn], [x, ye - .2, zs], [x, yr - .2, zr]); };
  // gable that stands across a slope: face at zf, its ridge runs back until it meets the slope at zi
  const cross = (xc, w, zf, zi, zeave, ye, yr, win = 1) => { const s = Math.sign(zf - zi), z1 = zf + s * .5; for (const e of [-1, 1]) slope([xc + e * w, ye, z1], [xc + e * w, ye, zeave], [xc, yr, zi], [xc, yr, z1], 6); cap([xc, yr, z1], [xc, yr, zi]); const f = s > 0 ? wallFrame([xc + w, zf], [xc - w, zf]) : wallFrame([xc - w, zf], [xc + w, zf]);
    tri([xc - w, ye - .2, zf], [xc + w, ye - .2, zf], [xc, yr - .25, zf], trim); pane(b, f, 0, 2 * w, 1, ye, 0, wall); if (win) { pane(b, f, w - 1.1, w + 1.1, ye - .1, ye + 1.9, .06, glass, LIT); rib(b, f, w - 1.3, w + 1.3, ye - .3, ye - .1, 0, .2, trim); for (const u of [w - 1.2, w - .05, w + 1.1]) rib(b, f, u, u + .1, ye - .1, ye + 1.9, .05, .14, trim, { under: false }); } };
  const back = { y0: .2, floors: 2, fh: 4, bay: 4, sill: 1, head: .7, gap: 2.2, glass, frame: trim, lit: .35 };
  const body = (x0, x1, z0, z1, y1 = E, opt = back) => { const P = rect(x0, x1, z0, z1); prism(b, P, -5, y1, wall, { top: false }); outward(P).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % 4]); rib(b, f, 0, f.L, -.5, .9, 0, .08, base, { ends: false }); }); if (opt) windowsAll(b, P, opt); };
  // two outer wings, each with two gables to the north and a taller one to the south
  for (const [x0, x1, g, s] of [[-56.5, -27.3, [-48, -33.5], -37.5], [34.3, 64, [41, 55.5], 45]]) {
    body(x0, x1, -31, 3.5); long(x0, x1, -31, 3.5, -15, E, 12.2); for (const x of g) cross(x, 4.4, -32, -19, -31, E, 11.4); cross(s, 4.4, 5, -11, 3.5, E, 11.6);
  }
  // middle range with four light wells at its corners, and two broad gables each way
  body(-27.3, 34.3, -23.4, -7.4); body(-19, 26, -31, 2.4); long(-19, 26, -31, 2.4, -16, E, 12); 
  { const h = z => E + 3.4 * (z < -16 ? (z + 31.5) / 15.5 : (2.9 - z) / 18.9); for (const [x0, x1] of [[-27.3, -19], [26, 34.3]]) { slope([x0, h(-23.2), -23.2], [x1, h(-23.2), -23.2], [x1, 12, -16], [x0, 12, -16], 5); slope([x0, h(-7.6), -7.6], [x1, h(-7.6), -7.6], [x1, 12, -16], [x0, 12, -16], 5); cap([x0, 12, -16], [x1, 12, -16]); for (const [z, s] of [[-23.4, -1], [-7.4, 1]]) { const f = s > 0 ? wallFrame([x1, z], [x0, z]) : wallFrame([x0, z], [x1, z]); pane(b, f, 0, f.L, E - .5, h(z) - .1, 0, trim); } } }
  for (const [x0, x1, z0, z1, hex, B] of [[-27.3, -19, -30.5, -23.4, '#5c5a5a', GLASS], [26, 34.3, -30.5, -23.4, '#9aa09f', WALL], [-27.3, -19, -7.4, 2, '#5c5a5a', GLASS], [26, 34.3, -7.4, 2, '#6f9a5c', WALL]]) { const P = rect(x0, x1, z0, z1); prism(b, P, -5, 7.6, wall, { top: false }); flat(b, P, 7.6, hex, { bucket: B }); parapet(b, P, 7.6, .8, trim); if (z1 > 0) addBox(b, x0, x1, 7.6, 9.2, 1.7, 2.6, trim); }
  for (const x of [-11.8, 18.8]) { cross(x, 5.4, 3, -14.5, 2.4, E, 11.7, 0); cross(x, 5.4, -31.6, -16.5, -31, E, 11.7); }
  // tall central gable from the back court to the car park, where it stands open on four round columns
  const xc = 3.5, w = 8.2, zc = 8.3;
  { const z0 = -35.5, z1 = 8.6, ye = 11.6, yr = 15.7; prism(b, rect(xc - w + .3, xc + w - .3, z0, -1), -5, ye, wall, { top: false }); for (const e of [-1, 1]) slope([xc + e * (w + .4), ye - .2, z0 - .6], [xc + e * (w + .4), ye - .2, z1 + .8], [xc, yr, z1 + .8], [xc, yr, z0 - .6], 9); cap([xc, yr, z0 - .6], [xc, yr, z1 + .8]);
    tri([xc - w + .3, ye - .2, z0], [xc + w - .3, ye - .2, z0], [xc, yr - .3, z0], trim);
    const f = wallFrame([xc + w, z1], [xc - w, z1]); tri([xc - w, ye - .1, z1], [xc + w, ye - .1, z1], [xc, yr - .25, z1], trim); prism(b, rect(xc - 7.9, xc + 7.9, .5, 2.75), -4, 11.1, trim); prism(b, rect(xc - w, xc + w, -1, z1 + .02), 11, ye - .1, trim, { top: false }); flat(b, rect(xc - w, xc + w, -1, z1), 11, '#a8957f', { up: false });
    for (const [o, d, W] of [[.1, .75, .55], [.75, .4, .4]]) for (const e of [-1, 1]) bar(b, f, [w + e * (w + .3 - o * 1.6), ye - .1 + (o === .1 ? 0 : -.1)], [w, yr - o], W, d, '#ece4d3'); rib(b, f, 0, 2 * w, 11, 11.3, 0, .3, '#ece4d3', { ends: false });
    letters(b, '행담도휴게소', { x: xc, y: 11.55, z: z1 + .06, h: 1.35, hex: '#39404f', depth: .28 }); for (let k = 0; k < 8; k++) for (const [x, z] of [[xc - 5 + (k % 4) * 3.3, k < 4 ? 2 : 5.5]]) flat(b, rect(x - .15, x + .15, z - .15, z + .15), 10.98, '#f4ead0', { up: false, bucket: LIT });
    for (const x of [-7.1, -4.8, 4.8, 7.1]) lathe(b, xc + x, zc, [[.52, -4], [.52, .5], [.44, .6], [.4, 10.4], [.42, 10.45], [.6, 10.7], [.6, 11]], '#ebe5d8', { sides: 14 });
    // gallery beam between the columns and back to the building, first floor edge, back wall with shop windows
    addBox(b, xc - 7.4, xc + 7.4, 7, 7.75, zc - .25, zc + .25, trim, 0, { bottom: true }); for (const x of [-7.1, 7.1]) addBox(b, xc + x - .25, xc + x + .25, 7, 7.75, 2.7, zc, trim, 0, { bottom: true });
    for (const e of [-1, 1]) prism(b, rect(xc + min(e * 2.9, e * 7.9), xc + max(e * 2.9, e * 7.9), 2.7, 4.9), 4.2, 5.1, trim, { bottom: true }); prism(b, rect(xc - 2.9, xc + 2.9, 2.7, 3.2), 4.2, 5, trim, { bottom: true });
    const g = wallFrame([xc + 7.9, 2.75], [xc - 7.9, 2.75]); pane(b, g, .3, g.L - .3, .2, 4.1, .05, '#a8895f', LIT); for (let i = 0; i <= 6; i++) rib(b, g, .3 + i * (g.L - .8) / 6, .5 + i * (g.L - .8) / 6, 0, 4.2, 0, .2, trim, { under: false }); rib(b, g, .4, 4.6, 3.3, 3.9, .05, .2, '#d8ab3c', { bucket: LIT }); rib(b, g, 11.2, 15.4, 3.3, 3.9, .05, .2, '#4a5a74', { bucket: LIT });
    pane(b, g, 5.2, g.L - 5.2, 5.1, 7.4, .05, '#6f8489', LIT); for (const [p, q, c] of [[1, 3.4, '#8a4a42'], [12.4, 14.8, '#c99a3a']]) rib(b, g, p, q, 5.4, 7.2, 0, .12, c); rib(b, g, 0, g.L, 7.9, 8.2, 0, .15, '#cfc5b2', { ends: false });
    // broad stair with an escalator on each side
    const n = 14, dz = .5, y1 = 4.95, cl = ['#d8d2c2', '#c98a4a', '#8fa56a', '#d8c98a', '#b8604a']; for (let i = 0; i < n; i++) { const y = y1 * (1 - i / n), Y = y1 * (1 - (i + 1) / n), z = 3.2 + i * dz; b.pushQuad(WALL, [xc - 1.2, y, z + dz], [xc + 1.2, y, z + dz], [xc + 1.2, y, z], [xc - 1.2, y, z], '#bdb7aa'); b.pushQuad(WALL, [xc - 1.2, Y, z + dz], [xc + 1.2, Y, z + dz], [xc + 1.2, y, z + dz], [xc - 1.2, y, z + dz], cl[i % 5]); }
    const L = n * dz, ramp = (x0, x1, a, c, hex, B = WALL) => { const p = (x, o) => [[x, y1 + o, 3.2], [x, o, 3.2 + L]], [A, D] = p(x0, c), [Bq, C] = p(x1, c), [a0, d0] = p(x0, a), [b0, c0] = p(x1, a); b.pushQuad(B, D, C, Bq, A, hex); b.pushQuad(B, a0, d0, D, A, hex); b.pushQuad(B, c0, b0, Bq, C, hex); b.pushQuad(B, d0, c0, C, D, hex); b.pushQuad(B, c0, d0, a0, b0, hex); };
    for (const e of [-1, 1]) { const x = q => xc + e * q, R = (p, q, ...o) => ramp(min(x(p), x(q)), max(x(p), x(q)), ...o); R(1.25, 2.75, -.9, .05, '#77797b'); R(1.55, 2.45, .05, .12, '#3f4245'); for (const q of [1.25, 2.45]) { R(q + .1, q + .2, .05, .85, '#8f9a9c'); R(q, q + .3, .85, .97, '#26282a'); } }
    prism(b, rect(xc - 8.6, xc + 8.6, -1, 14), -4, .12, '#b7a48f'); }
  // front of the upper floor on both sides: ribbon of windows under a broad flat eave, higher plain walls at the outer ends
  for (const e of [-1, 1]) { const X = (p, q) => [min(xc + e * p, xc + e * q), max(xc + e * p, xc + e * q)], [a0, a1] = X(8, 30.8), [c0, c1] = X(21.2, 30.8), [d0, d1] = X(7.6, 21.4), z = 3.7, f = wallFrame([a1, z], [a0, z]);
    prism(b, rect(a0, a1, 1.6, z), 3, 8.7, wall, { bottom: true }); prism(b, rect(c0, c1, 1.2, z + .15), 3, 10.1, wall, { bottom: true, roofHex: '#cfc5b2' }); prism(b, rect(c0 - .1, c1 + .1, 1.1, z + .25), 9.8, 10.15, '#d8cdb6', { bottom: true });
    prism(b, rect(d0, d1, 1.6, 5.6), 8.3, 8.75, '#c9bca6', { bottom: true }); prism(b, rect(d0 - .1, d1 + .1, 1.5, 5.8), 8.75, 9.5, '#efe9dc', { bottom: true, roofHex: '#c7beb0' });
    for (let k = 0; k < 4; k++) { const u0 = f.L * k / 4 + .45, u1 = f.L * (k + 1) / 4 - .45, d = .17; pane(b, f, u0, u1, 5.9, 7.7, d, e < 0 ? '#6f9490' : ['#7b6f64', '#4f9fae', '#d9d4c8', '#d08a34'][k], e < 0 ? LIT : WALL); rib(b, f, u0 - .12, u1 + .12, 5.75, 5.9, 0, d + .1, trim); if (e < 0) for (let m = 0; m <= 6; m++) rib(b, f, u0 + (u1 - u0) * m / 6 - .04, u0 + (u1 - u0) * m / 6 + .04, 5.9, 7.7, d, d + .08, trim, { under: false }); else { for (const [p, q, y, Y] of [[u0, u1, 7.6, 7.75], [u0, u1, 5.9, 6], [u0, u0 + .1, 6, 7.6], [u1 - .1, u1, 6, 7.6]]) rib(b, f, p, q, y, Y, d, d + .08, '#ece4d3'); } }
    for (let k = 0; k <= 4; k++) { const u = min(f.L - .3, max(.3, f.L * k / 4)); rib(b, f, u - .28, u + .28, 5.4, 8.3, 0, .5, '#e9dfca', { under: false }); }
    const [g0, g1] = e < 0 ? [-49.5, -4.9] : [11.9, 55.4]; tube(b, [[g0, 4.15, 13.8], [g1, 4.15, 13.8]], .2, '#eceae2', { sides: 8 }); }
  // corner turrets with pointed roofs and the round bays at both ends
  for (const [x, z] of [[-52.2, 3], [60, 2.4]]) { lathe(b, x, z, [[4.1, -5], [4.1, .9], [3.8, .95], [3.8, 9]], [base, base, wall], { sides: 8, smooth: false }); for (const y of [1.6, 5.4]) lathe(b, x, z, [[3.86, y], [3.86, y + 2.2]], (k, i) => (i % 2 ? glass : wall), { sides: 16, a0: PI / 16, a1: 2 * PI + PI / 16, bucket: (k, i) => (i % 2 ? LIT : WALL), smooth: false }); lathe(b, x, z, [[3.8, 8.6], [4.9, 8.7]], trim, { sides: 8, smooth: false }); lathe(b, x, z, [[4.9, 8.7], [3.4, 10.9], [1.7, 13.4], [0, 16]], (k, i) => tile[(k + i) % 3], { sides: 8, smooth: false }); lathe(b, x, z, [[.18, 15.6], [.1, 17]], ridge, { sides: 6 }); }
  for (const [x, r, sz, a] of [[-56.5, 7.4, .85, PI / 2], [64, 4.8, 1, -PI / 2]]) { const o = { sides: 12, a0: a, a1: a + PI, sz }; const at = -15 * 1; lathe(b, x, at, [[r, -5], [r, .8]], base, o); lathe(b, x, at, [[r, .8], [r, 3.6]], glass, { ...o, bucket: LIT }); lathe(b, x, at, [[r + .05, 3.6], [r + .05, 4.6], [r + .7, 4.6], [r * .5, 6.8], [0, 8.6]], [wall, trim, tile[0], tile[1]], o); for (let i = 0; i <= 12; i++) { const t = a + PI * i / 12; tube(b, [[x + r * cos(t), .8, at + r * sin(t) * sz], [x + r * cos(t), 3.6, at + r * sin(t) * sz]], .1, trim, { sides: 4 }); } }
  // food stalls under the long lean-to roof on the car park side
  for (const [x0, x1] of [[-49.5, -4.9], [11.9, 55.4]]) {
    const n = round((x1 - x0) / 5.5), w = (x1 - x0) / n, f = wallFrame([x1, 3.5], [x0, 3.5]);
    slope([x0, 4.1, 13.6], [x1, 4.1, 13.6], [x1, 5.7, 3.4], [x0, 5.7, 3.4], 1); up([[x0, 4.22, 13.6], [x1, 4.22, 13.6], [x1, 5.84, 3.4], [x0, 5.84, 3.4]], awn); for (let i = 0; i <= n * 2; i++) up([[x0 + i * w / 2 - .05, 4.26, 13.6], [x0 + i * w / 2 + .05, 4.26, 13.6], [x0 + i * w / 2 + .05, 5.88, 3.4], [x0 + i * w / 2 - .05, 5.88, 3.4]], '#7f5048');
    for (let i = 0; i <= n; i++) { const x = x0 + .3 + i * (w - .6 / n); lathe(b, x, 13, [[.26, -4], [.26, .5], [.17, .6], [.17, 4.1]], trim, { sides: 8 }); }
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u + .3, u + w - .3, .9, 3, .1, '#a8895f', LIT); rib(b, f, u + .2, u + w - .2, .1, .95, 0, .9, i % 2 ? '#8f6b4c' : '#a07a58'); rib(b, f, u + .3, u + w - .3, 3.05, 3.8, .1, .3, ['#9c5a42', '#4f6f62', '#b08a4a', '#54687c', '#8a4f55'][i % 5], { bucket: LIT }); rib(b, f, u - .12, u + .12, 0, 4.6, 0, .3, trim, { under: false }); }
    prism(b, rect(x0, x1, 3.4, 14), -4, .12, '#b5a593');
  }
  // two tiled halls behind, joined by the arched link to the northern car park
  for (const [x0, x1] of [[-25.5, -2], [9.6, 33.5]]) { body(x0, x1, -50, -35.6, 6, { ...back, fh: 3 }); long(x0, x1, -50, -35.6, -43, 6, 10.6, { o: .5, gn: .4, gs: .4 }); addBox(b, x0 + 4, x0 + 5, 7, 11.2, -47.4, -46.6, wall); addBox(b, x1 - 5, x1 - 4, 7, 11.2, -47.4, -46.6, wall); }
  prism(b, rect(-1, 8.6, -51.5, -35.5), -5, 5, wall, { top: false }); sheet(b, (u, v) => [-1.4 + 10.4 * u, 5 + 3.2 * sin(PI * u), -52 + 16.6 * v], 12, 1, '#a9adab', { thick: .25 }); { const f = wallFrame([-1, -51.5], [8.6, -51.5]); pane(b, f, .8, 8.8, .1, 4, .08, '#7d959c', LIT); for (let i = 0; i <= 4; i++) rib(b, f, .8 + i * 1.95, .95 + i * 1.95, .1, 4, .08, .2, trim, { under: false }); for (let i = 0; i < 12; i++) { const X = t => -1 + 9.6 * t, Y = t => 4.9 + 3.1 * sin(PI * t), a = i / 12, c = (i + 1) / 12; for (const z of [-51.5, -35.6]) { const q = [[X(a), 4.9, z], [X(c), 4.9, z], [X(c), Y(c), z], [X(a), Y(a), z]]; b.pushQuad(GLASS, ...(z < -40 ? [q[1], q[0], q[3], q[2]] : q), '#8fa3a8'); } } }
  for (const x of [-60, -58, 66]) { const z = x > 0 ? -6 : x + 62; tube(b, [[x, 0, z], [x, 2.6, z]], .05, '#8b8f8d', { sides: 5 }); lathe(b, x, z, [[1.5, 2.1], [0, 2.75]], '#e8e4d8', { sides: 8, smooth: false }); lathe(b, x, z, [[0, .72], [.6, .72], [.6, .8], [0, .8]], '#d6d1c4', { sides: 8 }); }
  await finishSite(b, { id: 'rest-haengdamdo', name: '행담도휴게소', en: 'Haengdamdo Service Area', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2000,
    lat: 36.944766, lon: 126.807558, ry: .5604, footprint: [[57, 15], [-51, 15], [-58, 8], [-65, -8], [-65, -24], [-57, -33], [-27, -33], [-27, -52], [35, -52], [35, -33], [65, -33], [70, -16], [66, 6]],
    coll: [[-56.5, 64, -31, 3.5, 9], [-4.7, 11.7, -35.5, 2.75, 12], [xc - 2.8, xc + 2.8, 2.75, 6.7, 4.9], [xc - 2.8, xc + 2.8, 6.7, 10.2, 2.6], ...[-7.1, -4.8, 4.8, 7.1].map(x => [xc + x - .5, xc + x + .5, zc - .5, zc + .5, 11]), [-25.5, 33.5, -51.5, -35.6, 7], [-56.4, -48, -1, 7, 9], [55.8, 64.2, -1.6, 6.4, 9], [-63.5, -56.5, -21, -9, 6], [64, 68.8, -19.8, -10.2, 6]],
    notes: 'Position and outline compared with satellite imagery: a 120 m long building between the two car parks under terracotta tiled gable roofs, with a tall central cross gable, narrower gables on both wings, light wells, two pointed corner turrets, round bays at the ends, a long lean-to roof on the south side and two tiled halls behind with a grey arched link to the northern car park; main outline also in the map (4,516 m2). Documented: one building for both directions, food halls and shops on the first floor, an outlet on the second (https://www.wassupkorea.com/Travel/discovering-haengdamdo-rest-area-a-unique-coastal-stopover/?page=4). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=174dbf45-d5e8-47bc-8cbf-cdc6969d7345), which confirm the open gable on four tall white columns with dark letters on a cream field, the gallery beam, the broad stair between two escalators, the upper floor under a wide flat eave with higher plain walls at its ends, small gables that just show above it and the long canopy with its gutter below. All heights, sides, back, turrets and stalls are estimates; shop advertisements are left out or shown as plain colour panels. Stall signs are plain colour panels without brands. The separate red-roofed house to the west is not modelled.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
