// Cheonan and Asan: the shrine of Yu Gwan-sun, her rebuilt thatched birthplace, and the scholar's house at the heart of Oeam village.
// Timber halls come from the Wonju builder. Thatch, rubble walls, jars, pond and gates are made here.
// Run: node scripts/regional-landmarks/chungcheong/cheonan-heritage.mjs [id ...]
import { addBlob, addKoreanPine, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { rect, ellipse, flat, lathe, letters, sheet, toWorld, tube, groundAt, finishSite } from '../../lib/modern-kit.mjs';
import { Kit, C, bay, hall, podium, stairs, wall } from '../gangwon/wonju-hanok.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, abs, min, max, hypot, pow, round, sign, atan2 } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], min(1, max(0, t)))).toString(16).padStart(2, '0')).join(''); };
// Raw ground at local x, z relative to the origin of a site.
function slopeOf(lat, lon, ry) {
  const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0];
  return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; };
}
const STRAW = ['#a98f5c', '#8b744a'], WOOD = '#6f5038', MUD = '#c9b48c';

// ---- thatch ---------------------------------------------------------------------------------------------------------
// Rounded hip of straw: hx, hz half sizes at the eave, r half ridge, thick shaggy edge, rope net and a plaited ridge.
function thatch(k, { hx, hz, r, y, h, t = .42, wx, wz, nu = 36, nv = 6, ropes = 1, straw = STRAW, plait = true, rope = '#6f5a38' }) {
  const e = (u, v, o = 0) => {
    const a = -PI / 2 + u * 2 * PI, c = cos(a), s = sin(a), p = 2 / 4.5, x = sign(c) * pow(abs(c), p), z = sign(s) * pow(abs(s), p);
    return k.w([lerp(x * hx, x * r, v), y + h * (.8 * v + .2 * (1 - (1 - v) ** 2)) + o + .05 * sin(a * 9) * (1 - v), lerp(z * hz, z * .16, v)]);
  };
  const tone = (u, v) => mix(...straw, .3 + .3 * sin(u * 97) * cos(v * 23 + u * 31) + .35 * (1 - v) * (sin(u * 211) > .2 ? 1 : .2));
  sheet(k.b, (u, v) => e(u, v), nu, nv, tone);
  const low = (u, v) => { const p = e(u, 0), q = k.w([0, 0, 0]), s = lerp(.965, 1, v); return [q[0] + (p[0] - q[0]) * s, p[1] - t * (1 - v), q[2] + (p[2] - q[2]) * s]; };
  sheet(k.b, low, nu, 1, u => mix(...(straw === STRAW ? ['#7d6841', '#5f4d31'] : ['#776c5a', '#574e40']), .5 + .5 * sin(u * 173)));
  const inn = (u, v) => { const a = -PI / 2 + u * 2 * PI, c = cos(a), s = sin(a), m = max(abs(c), abs(s)), q = k.w([c / m * wx, y - t + .28, s / m * wz]), p = low(u, 0); return p.map((n, i) => lerp(q[i], n, v)); };
  sheet(k.b, inn, 20, 1, '#5a452e');
  if (ropes) {
    // Ropes over the ridge at even steps along the front, a few more round each end.
    const U = [], q = 4.5 / 2, n = max(3, round(2 * hx / ropes)); for (let i = 0; i <= n; i++) { const x = (2 * i / n - 1) * .93, a = Math.acos(sign(x) * pow(abs(x), q)); U.push((a + PI / 2) / (2 * PI), (2.5 * PI - a) / (2 * PI)); }
    U.push(.25, .75, 0, .5); const line = (P, w = .035) => tube(k.b, P, w, rope, { sides: 3 });
    for (const u of U) line([0, .45, 1].map(v => e(u % 1, v, .035)));
    for (const v of [.12, .5]) line(Array.from({ length: 21 }, (_, i) => e(i / 20, v, .04)));
  }
  if (!plait) { k.beam([-r - .1, y + h - .03, 0], [r + .1, y + h - .03, 0], .46, .12, straw[0], { ends: 'both' }); return; }
  k.beam([-r - .15, y + h + .08, 0], [r + .15, y + h + .08, 0], .5, .26, '#94794a', { ends: 'both' });
  for (let i = 0, n = round(2 * r / .5); i < n; i++) k.beam([-r + 2 * r * i / n, y + h + .22, -.2], [-r + 2 * r * (i + .5) / n, y + h + .22, .2], .1, .07, '#6f5a38', { ends: '' });
}
// Thatched house on low field stones: bx bay widths along the front, d depth, faces as in bay().
function cottage(k, { bx, d, base = .4, colH = 2.1, s, n, e = ['wall'], w = ['wall'], over = .95, end = .8, rise = 1.75, panel = MUD, lod = 1, deep = 3, porch = [], fine = {} }) {
  const W = bx.reduce((a, c) => a + c, 0), X = W / 2, Z = d / 2, P = bx.reduce((a, c) => [...a, a.at(-1) + c], [-X]), y1 = base + colH;
  podium(k, X + .55, Z + .75, base, { plain: true, deep, top: '#a08d6c' });
  const face = (f, at, wd, kinds, z) => kinds.forEach((t, i) => { const a = at[i], c = at[i + 1]; if (t !== 'open') bay(f.at((a + c) / 2, z), t, c - a - .16, base, y1, { lod, wood: WOOD, panel, glow: t === 'door' }); });
  face(k.at(0, 0), P, W, s, Z); face(k.at(0, 0, PI), P.map(v => -v).reverse(), W, n, Z);
  face(k.at(0, 0, PI / 2), e.map((_, i) => -Z + d * i / e.length).concat(Z), d, e, X); face(k.at(0, 0, -PI / 2), w.map((_, i) => -Z + d * i / w.length).concat(Z), d, w, X);
  for (const x of P) for (const z of [-Z, Z]) { k.box(x - .09, x + .09, base, y1, z - .09, z + .09, WOOD); k.box(x - .2, x + .2, base - .06, base + .1, z - .2, z + .2, C.stoneHi); }
  s.forEach((t, i) => { if (t === 'open') { // plank floor and the lit room door behind it
    const a = P[i], c = P[i + 1]; k.box(a, c, base + .25, base + .42, -Z + .1, Z + .1, '#8d6d4a', { skip: '' }); bay(k.at((a + c) / 2, -Z + .3), 'wall', c - a - .1, base + .3, y1, { lod, wood: WOOD, panel }); } });
  for (const i of porch) k.box(P[i] + .1, P[i + 1] - .1, base + .28, base + .4, Z, Z + .55, '#8d6d4a', { skip: '' });
  for (const z of [-Z, Z]) k.beam([-X - .2, y1 + .02, z], [X + .2, y1 + .02, z], .17, .2, WOOD, { ends: 'both' });
  for (const x of [-X, X]) k.beam([x, y1 + .02, -Z], [x, y1 + .02, Z], .17, .2, WOOD, { ends: '' });
  thatch(k, { hx: X + end, hz: Z + over, r: max(.6, X - Z * .5), y: y1 + .22, h: rise, wx: X, wz: Z, ...fine });
  return { X, Z, top: y1 + rise };
}
// Dry field stone wall along [x, z, ground] with rounded stones on top. Outside is the left hand side when walking along it.
function rubble(k, pts, { h = 1.5, t = .7, deep = 2.2, size = .72, rows = 3, both = true } = {}) {
  const tones = ['#8d8576', '#a0988a', '#7a7466', '#978a74', '#6f6d62', '#888b78'], R = k.rng;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0, g0] = pts[i], [x1, z1, g1] = pts[i + 1], L = hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, atan2(-(z1 - z0), x1 - x0)), g = u => lerp(g0, g1, u / L);
    for (const s of both ? [1, -1] : [1]) {
      const q = (P, c) => f.poly(s > 0 ? P : [...P].reverse(), c);
      q([[0, g0 - deep, s * t / 2], [L, g1 - deep, s * t / 2], [L, g1 + h, s * t / 2 * .8], [0, g0 + h, s * t / 2 * .8]], '#4d473c');
      const rn = s > 0 ? rows : rows - 1, sz = s > 0 ? size : size * 1.5;
      for (let j = 0; j < rn; j++) { const n = max(1, round(L / sz));
        for (let m = 0; m < n; m++) { const o = (j % 2) * .5 / n * L, a = min(L, L * m / n + o + R() * .08) + .03, c = min(L, L * (m + 1) / n + o + R() * .08) - .03; if (c - a < .12) continue;
          const y = v => h * v / rn, z = v => s * (t / 2 * lerp(1, .8, v / rn) + .05), J = () => (R() - .5) * .1, col = k.v(tones[Math.floor(R() * 6)], .1), dk = col.map(v => v * .7);
          q([[a, g(a) + y(j) + .02 + J() * .5, z(j)], [c, g(c) + y(j) + .02 + J() * .5, z(j)], [c - .05, g(c) + y(j + 1) - .03 + J(), z(j + 1)], [a + .05, g(a) + y(j + 1) - .03 + J(), z(j + 1)]], [dk, dk, col, col]); } }
    }
    for (let m = 0, n = round(L / size); m < n; m++) { const a = L * m / n, c = L * (m + .96) / n, y = g(a) + h + .1 + R() * .12, col = k.v(tones[Math.floor(R() * 6)], .1), w = t * .42;
      f.poly([[a, g(a) + h - .1, w], [c, g(c) + h - .1, w], [c - .08, y, w * .45], [a + .08, y, w * .45]], col); f.poly([[c, g(c) + h - .1, -w], [a, g(a) + h - .1, -w], [a + .08, y, -w * .45], [c - .08, y, -w * .45]], col);
      f.poly([[a + .08, y, w * .45], [c - .08, y, w * .45], [c - .08, y, -w * .45], [a + .08, y, -w * .45]], col.map(v => v * 1.1)); }
    for (const [u, r] of [[0, 1], [L, 0]]) { const P = [[u, g(u) - deep, t / 2], [u, g(u) + h, t / 2 * .8], [u, g(u) + h, -t / 2 * .8], [u, g(u) - deep, -t / 2]]; f.poly(r ? P : P.reverse(), '#7f786a'); }
  }
}
const jars = (k, x, z, y, n = 6) => { for (let i = 0; i < n; i++) { const s = .62 + k.rng() * .4, [X, Y, Z] = k.w([x + (i % 3) * .75, y, z + Math.floor(i / 3) * .75]); lathe(k.b, X, Z, [[.2 * s, Y], [.38 * s, Y + .35 * s], [.36 * s, Y + .62 * s], [.24 * s, Y + .82 * s], [.3 * s, Y + .84 * s], [.27 * s, Y + .94 * s], [.02, Y + 1 * s]], k.rng() < .5 ? '#4d2f22' : '#5c3a29', { sides: 8 }); } };
// Level court on a slope: stone facing down to the ground, sandy top.
const court = (k, P, y, deep, top = '#b7a585') => { for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; k.poly([[...a.slice(0, 1), y - deep, a[1]], [c[0], y - deep, c[1]], [c[0], y, c[1]], [a[0], y, a[1]]], C.stone); } k.poly(P.map(p => [p[0], y, p[1]]), top); };
const box4 = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

// ---- Yu Gwan-sun shrine, Byeongcheon --------------------------------------------------------------------------------
sites['memorial-cheonan-yugwansun'] = async () => {
  const lat = 36.758849, lon = 127.308815, ry = -2.4176, k = new Kit({ seed: 1919, rough: .84 }), b = k.b, G = slopeOf(lat, lon, ry);
  const back = -8.4, front = 9.4, X = 9, yb = 1.4, zg = 49.5, red = '#83301f';
  // Level court of the hall, faced in granite where the hill falls away.
  court(k, box4(-X, X, back, front), yb, 7, '#b3a890');
  for (let r = 0; r < 8; r++) for (let i = 0; i < 11; i++) { const w = 2 * X / 11, a = -X + w * i + (r % 2 ? .4 : 0), y = yb - .42 * r, z = front + .03; k.poly([[a + .02, y - .4, z], [min(X, a + w) - .02, y - .4, z], [min(X, a + w) - .02, y - .02, z], [a + .02, y - .02, z]], k.v(C.stone, .13)); }
  { const n = 22, z1 = front + n * .32; stairs(k.at(0, front + .05), 4.4, yb, { y0: G(0, z1) - .05, rise: (yb - G(0, z1) + .05) / n, tread: .32 }); }
  // Straight pale path down through the lawn to the gate.
  { const w = 1.65, z0 = front + 7, z1 = zg - 3.2, n = 24, y = z => max(G(-w, z), G(0, z), G(w, z)) + .1; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n - .05; k.poly([[-w, y(c), c], [w, y(c), c], [w, y(a), a], [-w, y(a), a]], k.v('#cdc3ac', .06)); for (const s of [-1, 1]) { const q = [[s * w, y(a) - 1, a], [s * w, y(c) - 1, c], [s * w, y(c), c], [s * w, y(a), a]]; k.poly(s > 0 ? q.reverse() : q, '#a59b86'); } } }
  // Two clipped round trees at the head of the path.
  for (const s of [-1, 1]) addBlob(b, { x: s * 4.6, y: G(s * 4.6, 17.4) + 1.5, z: 17.4, rx: 2.5, ry: 2, rz: 2.5, hex: '#3f5a35', shadeHex: '#2c4128', sunHex: '#567546', jit: .05, sub: 2, seed: 5 + s });
  // Hall: three by two bays under a gabled roof, on a granite base.
  const H = hall(k.at(0, 0, 0, yb), { bx: [3.4, 3.7, 3.4], bz: [4.1, 4.1], base: 1.1, colH: 3.35, over: 2.2, overEnd: 1.95, rise: 3.5, kind: 'matbae', bracket: 'ik', painted: true, colCol: red, beamCol: C.green, wood: red, panel: '#cbbfa6', gable: '#8a4a38', r: .23, podiumOut: 1.25, podium: true,
    faces: { s: ['door', 'door', 'door'], n: 'wall', e: ['wall', 'wall'], w: ['wall', 'wall'] }, glow: ['s0', 's1', 's2'], steps: [{ side: 's', at: 0, w: 3.4 }], deep: 1, pitch: .4, rows: 3, sides: 10 });
  const yt = yb + 1.1 + 3.35; k.box(-1.25, 1.25, yt - .2, yt + .75, H.Z + .55, H.Z + .68, '#20221f', { skip: '' }); letters(b, '추모각', { y: yt + .02, z: H.Z + .69, h: .55, hex: '#d8b45c', depth: .03 });
  for (const s of [-1, 1]) lathe(b, s * 6.6, 8.4, [[.42, yb], [.42, yb + .25], [.16, yb + .4], [.14, yb + 1.2], [.36, yb + 1.4], [.26, yb + 1.46], [.26, yb + 1.85], [.55, yb + 1.92], [.18, yb + 2.2], [.05, yb + 2.45]], '#b4ada0', { sides: 6, smooth: false });
  // Three door gate far down the axis, one roof of about 10 x 6.5 m, short tiled walls at both sides.
  const yg = max(G(-3.6, zg), G(3.6, zg), G(0, zg - 2)) + .05, gt = k.at(0, zg, 0, yg), leaf = { wood: C.timberDark, panel: red };
  const Q = hall(gt, { bx: [2.5, 2.9, 2.5], bz: [2, 2], base: .35, colH: 3.05, over: 1.25, overEnd: 1, rise: 2.1, lod: 1, kind: 'matbae', bracket: 'none', podiumOut: .7, painted: true, colCol: red, beamCol: C.green, wood: red, panel: '#cbbfa6', gable: '#8a4a38', r: .18, deep: 3, steps: [], pitch: .42, rows: 3, sides: 8, lift: .15, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' } });
  for (const [x, w] of [[-2.7, 2.2], [2.7, 2.2]]) for (const r of [0, PI]) bay(gt.at(x, 0, r), 'board', w, .37, 3.1, leaf);
  const W = P => wall(k, P.map(([x, z]) => [x, z, G(x, z)]), { h: 1.9, t: .5, seg: 2.4, deep: 1.6, body: '#b5aa94' });
  W([[Q.X + .3, zg], [Q.X + 5.3, zg]]); W([[-Q.X - 5.3, zg], [-Q.X - .3, zg]]);
  for (const [x, z, h] of [[-15, 9.5, 7.4], [14.5, 14, 7], [-13, 36, 6.4], [13, 38, 6.8]]) addKoreanPine(b, { x, z, y: G(x, z) - .1, scale: h / 5.6, seed: round(h * 10), detail: 'low' });
  await finishSite(b, { id: 'memorial-cheonan-yugwansun', clear: 4, name: '천안 유관순열사기념관', en: 'Yu Gwan-sun Memorial, Cheonan', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', lat, lon, ry, town: false, night: .8,
    footprint: [[-X - .6, back - .6], [X + .6, back - .6], [X + .6, 20], [3, 21], [3, zg - 4], [Q.X + 6, zg - 3.4], [Q.X + 6, zg + 3.4], [-Q.X - 6, zg + 3.4], [-Q.X - 6, zg - 3.4], [-3, zg - 4], [-3, 21], [-X - .6, 20]], coll: [[-X, X, back, front, yb], [-H.X - 1.2, H.X + 1.2, -H.Z - 1.2, H.Z + 1.2, yb + 1.1], [-H.X, H.X, -H.Z, H.Z, yb + 8], [-Q.X - .2, -1.4, zg - .3, zg + .3, yg + 3.4], [1.4, Q.X + .2, zg - .3, zg + .3, yg + 3.4], [Q.X + .2, Q.X + 5.4, zg - .3, zg + .3, G(Q.X + 3, zg) + 2.2], [-Q.X - 5.4, -Q.X - .2, zg - .3, zg + .3, G(-Q.X - 3, zg) + 2.2], [-6.8, -2.6, 15.4, 19.4, G(-4.6, 17.4) + 3.2], [2.6, 6.8, 15.4, 19.4, G(4.6, 17.4) + 3.2]],
    notes: NOTE.shrine });
};
// ---- Birthplace, Yongdu-ri ------------------------------------------------------------------------------------------
sites['ancient-cheonan-yugwansun-birthplace'] = async () => {
  const lat = 36.7574, lon = 127.31687, ry = .25, k = new Kit({ seed: 1902, rough: .92 }), b = k.b, G = slopeOf(lat, lon, ry);
  // Two levelled yards on the slope: the main house above, the annex and the way in below.
  const yu = 1, yl = -.7, X = 13.6, Lx = -8.2, back = -9.6, mid = 1.6, front = 8.2;
  court(k, box4(.4, X, back, mid), yu, 5, '#b09c78'); court(k, box4(Lx, X, mid, front), yl, 5, '#b5a27f'); court(k, box4(Lx, .4, -1.2, mid), yl, 4, '#b5a27f');
  rubble(k, [[.4, mid + .02, yl - .3], [4.4, mid + .02, yl - .3]], { h: yu - yl + .3, t: .3, size: .55, rows: 4, both: false, deep: 1 }); rubble(k, [[7.4, mid + .02, yl - .3], [X, mid + .02, yl - .3]], { h: yu - yl + .3, t: .3, size: .55, rows: 4, both: false, deep: 1 });
  stairs(k.at(5.9, mid), 2.6, yu, { y0: yl, rise: .17, tread: .34, color: C.stone });
  // Clay wall set with field stones under a straw cover along the lane in the south, a gap with a brushwood gate leaf in front of the house.
  const CLAY = '#c08a55', GREY = ['#a0937d', '#7c705d'], g0 = 3.9, g1 = 7.6;
  const clay = (x0, z0, x1, z1, y, h = 1.55, rows = 3) => { // seen from both sides
    const L = hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, atan2(-(z1 - z0), x1 - x0), y), t = .24, n = round(L / .9), R = k.rng; f.box(0, L, -2.4, h, -t, t, CLAY, { skip: '' });
    for (const s of [1, -1]) for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const u = L * (i + .5 + (j % 2 ? .25 : -.2) + (R() - .5) * .3) / n, v = h * (j + .5) / rows - .05 + (R() - .5) * .1, a = .13 + R() * .1, c = .08 + R() * .05; if (u < .25 || u > L - .25) continue; const Q = [[u - a, v - c * .5, s * (t + .015)], [u, v - c, s * (t + .015)], [u + a, v - c * .3, s * (t + .015)], [u + a * .5, v + c, s * (t + .015)], [u - a * .7, v + c, s * (t + .015)]]; f.poly(s > 0 ? Q : Q.reverse(), k.v(['#6f675b', '#857b6c', '#5f594f'][Math.floor(R() * 3)], .1)); }
    const m = max(2, round(L / 1.1)), P = [[.46, -.1], [.4, .12], [.2, .32], [0, .38]]; for (let i = 0; i < m; i++) { const a = L * i / m - (i ? 0 : .08), c = L * (i + 1) / m + (i < m - 1 ? 0 : .08); for (const s of [1, -1]) for (let q = 0; q < 3; q++) { const [w0, h0] = P[q], [w1, h1] = P[q + 1], Q = [[a, h + h0, s * w0], [c, h + h0, s * w0], [c, h + h1, s * w1], [a, h + h1, s * w1]]; f.poly(s > 0 ? Q : Q.reverse(), k.v(mix(...GREY, q === 0 ? .9 : .5 - q * .2), .08)); } }
    for (const [u, d] of [[-.08, -1], [L + .08, 1]]) { const Q = [[u, h - .1, .46], [u, h + .12, .4], [u, h + .32, .2], [u, h + .38, 0], [u, h + .32, -.2], [u, h + .12, -.4], [u, h - .1, -.46]]; f.poly(d < 0 ? Q : Q.reverse(), GREY[1]); }
  };
  clay(Lx + .25, front - .3, g0, front - .3, yl); clay(g1, front - .3, X - .2, front - .3, yl); clay(X - .3, front - .4, X - .3, mid, yl, 1.55, 2); clay(X - .3, mid - .1, X - .3, back + .3, yu, 1.15, 2); clay(X - .3, back + .3, .7, back + .3, yu, 1.15, 2);
  { const f = k.at(g1 - .05, front - .3, 1.95, yl); for (let i = 0; i < 9; i++) f.box(.06 + i * .17, .19 + i * .17, .1, 1.5 + .1 * sin(i * 2.3), -.03, .03, i % 2 ? '#7a7062' : '#8b8070', { skip: 'b' }); for (const y of [.45, 1.15]) f.box(0, 1.6, y, y + .08, -.07, .07, '#5b4d3d', { skip: '' }); k.box(g1 - .12, g1 + .04, yl - .3, yl + 1.9, front - .4, front - .22, '#5b4d3d', { skip: 'b' }); k.box(g0 - .04, g0 + .12, yl - .3, yl + 1.9, front - .4, front - .22, '#5b4d3d', { skip: 'b' }); }
  // Main house on an angled plan: a wing whose end looks to the lane, the lower range with the open floor set back on its left. Ochre clay walls, dark posts, grey straw.
  const look = { panel: '#c9874b', deep: 1, fine: { straw: GREY, plait: false, rope: '#83775f', ropes: 2 } };
  const Hw = cottage(k.at(10.1, -5.1, PI / 2, yu), { ...look, bx: [2, 1.8, 1.8], d: 3.4, s: ['wall', 'window', 'wall'], n: ['board', 'door', 'door'], w: ['wall', 'wall'], e: ['wall', 'wall'], over: 1, end: .95, rise: 1.7 });
  const Hl = cottage(k.at(5.5, -6.3, 0, yu), { ...look, bx: [1.9, 2, 1.9], d: 3.2, s: ['door', 'open', 'board'], n: ['wall', 'window', 'wall'], w: ['wall', 'wall'], e: ['wall'], over: .9, end: .9, rise: 1.4, base: .35, colH: 2 });
  k.box(10.9, 11.5, yu + 1.75, yu + 2.3, -2.3, -2.24, '#3a3027', { skip: '' }); for (let i = 1; i < 5; i++) k.box(10.88 + i * .125, 10.92 + i * .125, yu + 1.75, yu + 2.3, -2.24, -2.21, '#7a634a', { skip: 'b' });
  // Annex behind the wall on the left of the gate, its roof turned square to the main range.
  const A = cottage(k.at(-4, 4.1, PI / 2, yl), { ...look, bx: [1.9, 1.9, 1.7], d: 2.9, base: .25, colH: 2.05, s: ['door', 'open', 'board'], n: ['wall', 'wall', 'wall'], w: ['wall', 'open'], over: .95, end: .8, rise: 1.5 });
  jars(k, 9.8, 3.4, yl, 6); k.box(9.4, 12, yl, yl + .1, 3, 4.6, C.stone);
  // Memorial stone with a poem beside the house.
  { const m = k.at(-3.6, -4.4, .5, G(-3.6, -4.4) + .05); m.box(-1.6, 1.6, -1.2, .3, -.7, .7, C.stoneHi); m.box(-1.15, 1.15, .3, .62, -.42, .42, C.stone); m.box(-.95, .95, .62, 2.15, -.16, .16, '#55565a');
    for (let i = 0; i < 9; i++) { const x = .78 - i * .19, t = 1.95, q = 1 + .25 * abs(sin(i * 2.1)); m.poly([[x - .025, q, .165], [x + .025, q, .165], [x + .025, t, .165], [x - .025, t, .165]], '#c4c1b8'); } m.box(-1.05, 1.05, 2.15, 2.3, -.24, .24, C.stoneHi); }
  k.cyl(2.6, 4.6, yl, yl + .3, .5, .48, 10, C.stone, { cap: true }); k.cyl(12.5, -5.4, yu, yu + 2.2, .24, .2, 6, '#8d7a5d', { cap: true });
  for (let i = 0; i < 14; i++) k.beam([1, yu + .1 + .17 * Math.floor(i / 5), -7.6 + .17 * (i % 5)], [2, yu + .1 + .17 * Math.floor(i / 5), -7.6 + .17 * (i % 5)], .15, .15, '#80633f', { ends: 'both', endCol: '#b59468' });
  await finishSite(b, { id: 'ancient-cheonan-yugwansun-birthplace', name: '천안 아우내 유관순 열사 생가 유적', en: 'Yu Gwan-sun Birthplace Historic Site, Cheonan', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', lat, lon, ry, town: false, night: .8,
    footprint: [[Lx - .3, -1.5], [-5.4, -1.5], [-5.4, -5.4], [.1, -5.4], [.1, back - .3], [X + .3, back - .3], [X + .3, front + .4], [Lx - .3, front + .4]], coll: [[.4, X, back, mid, yu], [10.1 - Hw.Z, 10.1 + Hw.Z, -5.1 - Hw.X, -5.1 + Hw.X, yu + 4], [5.5 - Hl.X, 5.5 + Hl.X, -6.3 - Hl.Z, -6.3 + Hl.Z, yu + 3.7], [-4 - A.Z, -4 + A.Z, 4.1 - A.X, 4.1 + A.X, yl + 3.2], [-5.2, -2, -5.4, -3.4, G(-3.6, -4.4) + 2.3], [Lx, g0, front - .6, front, yl + 1.8], [g1, X, front - .6, front, yl + 1.8], [X - .6, X, mid, front, yl + 1.8], [X - .6, X, back, mid, yu + 1.4], [.4, X, back, back + .6, yu + 1.4]],
    notes: NOTE.birth });
};

// ---- Geonjae house, Oeam ----------------------------------------------------------------------------------------------
sites['folk-asan-oeam-village'] = async () => {
  // Local axes follow the roofs: +x to the north-east (rear), +z to the south-east, the men's hall looks along -x to the south-west.
  const lat = 36.73055, lon = 127.016, ry = .7, k = new Kit({ seed: 1869, rough: .88 }), b = k.b, G = slopeOf(lat, lon, ry), W = -PI / 2, E = PI / 2;
  const level = (x, z, w, d) => max(...[-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => G(x + i * w / 2, z + j * d / 2))));
  const DW = '#4b382a'; // dark old timber and ochre clay walls, as in the photograph of the court
  const base = { colCol: DW, beamCol: DW, wood: DW, panel: '#c0936e', gable: '#b38b69', lod: 2, deep: 4, r: .13, sides: 4, pitch: .62, rafters: .7, rows: 2, steps: [], lift: .22, bracket: 'none', kind: 'matbae', podiumOut: .5 };
  const coll = [], wing = (x, z, r, y, o) => { const w = o.bx.reduce((a, c) => a + c, 0) / 2, d = o.bz.reduce((a, c) => a + c, 0) / 2, t = abs(sin(r)) > .5; coll.push([x - (t ? d : w), x + (t ? d : w), z - (t ? w : d), z + (t ? w : d), y + o.base + o.colH + 1.2]); const f = k.at(x, z, r, y), H = hall(f, { ...base, ...o });
    const n = round(2 * H.EX / .62); for (let i = 0; i < n; i++) { const a = -H.EX + 2 * H.EX * (i + .5) / n, e = H.eave + base.lift * abs(a / H.EX) ** 5; for (const s of [1, -1]) { const Q = [[a - .1, e - .12, s * (H.EZ + .03)], [a + .1, e - .12, s * (H.EZ + .03)], [a + .1, e + .08, s * (H.EZ + .03)], [a - .1, e + .08, s * (H.EZ + .03)]]; f.poly(s > 0 ? Q : Q.reverse(), '#ded9cc'); } } // white lime plugs in the ends of the cover tiles
    return H; };
  // Men's hall: five bays by two under a hip and gable roof, raised open room at the north-west end, garden in front.
  const ys = level(-10.8, 9, 6, 14) + .1; { const s = k.at(-10.7, 9.3, W, ys), o = { bx: [2.6, 2.5, 2.6, 2.5, 2.5], bz: [2.6, 2.4], base: .75, colH: 2.75 };
    const H = wing(-10.7, 9.3, W, ys, { ...o, over: 1.3, rise: 2.5, kind: 'paljak', podiumOut: .9, r: .15, rows: 3, faces: { s: ['open', 'door', 'open', 'door', 'door'], n: ['open', 'window', 'board', 'window', 'wall'], e: ['wall', 'window'], w: ['open', 'open'] }, steps: [{ side: 's', at: 0, w: 2 }], floor: .5, glow: ['s1', 's3'], lod: 1, sides: 6, pitch: .44, rafters: .75, plasterRidge: true });
    const X = H.X, Z = H.Z, y1 = .75; bay(s.at(-X + 2.6, 0, -PI / 2), 'door', 4.7, y1 + .5, y1 + 2.45, { lod: 1, wood: DW, panel: base.panel }); bay(s.at(0, -Z + .3), 'door', 2.4, y1 + .5, y1 + 2.45, { lod: 1, wood: DW, panel: base.panel });
    for (const [p, q] of [[[-X, 0, Z + .25], [-X + 2.5, 0, Z + .25]], [[-X - .25, 0, -Z], [-X - .25, 0, Z + .25]]]) { for (const h of [.08, .42]) s.beam([p[0], 1.25 + h, p[2]], [q[0], 1.25 + h, q[2]], .07, .08, DW, { ends: 'both' }); for (let i = 0; i <= 6; i++) s.beam([lerp(p[0], q[0], i / 6), 1.25, lerp(p[2], q[2], i / 6)], [lerp(p[0], q[0], i / 6), 1.67, lerp(p[2], q[2], i / 6)], .06, .06, DW, { ends: '' }); }
    s.box(-X - .3, -X + 2.5, 1.1, 1.24, -Z, Z + .3, '#80603f', { skip: '' }); s.box(-1.1, 1.1, 2.88, 3.38, Z + .1, Z + .18, '#2b2620', { skip: '' }); }
  // Lower part that joins it to the north-west range, and the side wing towards the middle gate.
  wing(-10.2, -.6, W, level(-10, -.6, 6, 6) + .05, { bx: [2.4, 2.4], bz: [4], base: .45, colH: 2.35, over: 1, overEnd: .5, rise: 1.75, faces: { s: ['door', 'board'], n: ['board', 'window'], e: 'wall', w: 'wall' } });
  wing(-2.6, 14.1, 0, level(-3, 14, 9, 6) + .05, { bx: [2.4, 2.4, 2.4, 1.9], bz: [2.6, 2.6], base: .5, colH: 2.45, over: 1.1, overEnd: .6, rise: 2.1, rows: 3, faces: { s: ['window', 'wall', 'door', 'board'], n: ['door', 'door', 'board', 'board'], e: ['wall', 'wall'], w: 'wall' }, glow: ['n1'] });
  // North-west range.
  wing(-4, -7.6, 0, level(-4, -7.6, 15, 6) + .05, { bx: [2.5, 2.5, 2.5, 2.5, 2.5, 2.2], bz: [4.5], base: .45, colH: 2.4, over: .95, overEnd: .55, rise: 1.9, rows: 3, faces: { s: ['door', 'door', 'board', 'board', 'door', 'board'], n: ['wall', 'window', 'wall', 'wall', 'window', 'wall'], e: 'stonewall', w: 'stonewall' }, glow: ['s1'] });
  // Women's hall, L plan: rooms and open floor on the court, wing down to the south-east.
  const ya = level(7, 3, 11, 11) + .1;
  wing(6.2, .6, 0, ya, { bx: [2.4, 2.4, 2.4, 2.4, 1.6], bz: [1.6, 2.1], base: .6, colH: 2.6, over: 1, overEnd: .6, rise: 2.1, rows: 3, podiumOut: .7, faces: { s: ['door', 'open', 'open', 'door', 'wall'], n: ['window', 'board', 'board', 'window', 'wall'], e: 'wall', w: 'wall' }, floor: .45, glow: ['s0'] }); bay(k.at(5, -1, 0, ya), 'board', 4.6, 1.05, 3, { wood: DW });
  wing(9.4, 6.7, W, ya, { bx: [2.5, 2.6, 2.6], bz: [2, 2.2], base: .6, colH: 2.45, over: 1, overEnd: .6, rise: 2, rows: 3, podiumOut: .6, buried: true, faces: { s: ['board', 'door', 'door'], n: ['wall', 'window', 'wall'], e: 'wall', w: 'wall' }, glow: ['s1'] });
  // Storehouse beside the middle gate, family shrine at the rear behind its own wall.
  wing(7.5, 21, 0, level(7.5, 21, 7, 5) + .05, { bx: [2.2, 2.2, 2.2], bz: [4.2], base: .35, colH: 2.25, over: .85, overEnd: .5, rise: 1.75, faces: { s: 'stonewall', n: 'board', e: 'stonewall', w: 'board' }, panel: '#cbbd9f' });
  const yh = level(19.8, 18.4, 4, 4) + .1; wing(19.8, 18.4, W, yh, { bx: [2.4], bz: [1, 1.8], base: .5, colH: 2.1, over: .75, overEnd: .6, rise: 1.3, porch: 1, faces: { s: 'door', n: 'wall', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 1.4 }] });
  // Garden before the men's hall: pond with a stone bridge, rocks, old pines.
  { const px = -21, pz = 14, y = level(px, pz, 5, 6) + .06, P = ellipse(px, pz, 2.3, 3.4, 14).map(([x, z], i) => [x + .3 * sin(i * 2.4), z + .3 * cos(i * 1.7)]);
    flat(b, P, y, '#4d5d50', { bucket: 1 }); P.forEach(([x, z], i) => { const s = .3 + .22 * k.rng(), r = k.at(x, z, i * 1.3); r.box(-s * 1.2, s * 1.2, y - 1.5, y + .22 + s * .6, -s * .8, s * .8, i % 2 ? '#8b8577' : '#777264'); });
    k.at(px, pz, 1.2).beam([-.2, y + .42, -2.7], [.2, y + .42, 2.7], .9, .2, '#a29b8c', { ends: 'both' });
    for (const [x, z, h, sc, d] of [[-22.6, 7, 7.4, 31, 0], [-18.6, 20.6, 6.6, 12, 0], [-9.5, 25.6, 8, 8, 0], [2.6, 30, 7.6, 21, 0], [12, 33, 7, 5, 0]]) addKoreanPine(b, { x, z, y: G(x, z) - .1, scale: h / 5.6, seed: sc, detail: 'low' }); }
  jars(k, 13.8, -.6, level(14.5, 0, 2, 2), 6);
  // Field stone walls: along the lane in the east and south, round the garden, to the thatched house.
  const run = P => P.flatMap((p, i) => { if (i + 1 === P.length) return [p]; const q = P[i + 1], n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / 9)); return Array.from({ length: n }, (_, j) => [lerp(p[0], q[0], j / n), lerp(p[1], q[1], j / n)]); }).map(([x, z]) => [x, z, G(x, z)]);
  const lane = [[25, 2.4], [28.6, 7.2], [20.6, 27.6], [17.6, 40.4], [11.6, 44.6], [-5.4, 40.6], [-17, 33], [-26, 24.6]], garden = [[-26, 21.4], [-26.4, 6], [-17, 1.6], [-15.4, -8.4]];
  for (const P of [lane, garden]) { rubble(k, run(P).reverse(), { h: 1.5, size: 1.15, rows: 2 }); for (let i = 0; i + 1 < P.length; i++) { const [a, c] = [P[i], P[i + 1]], L = hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L * .35, uz = (c[1] - a[1]) / L * .35; coll.push({ pts: [[a[0] - uz, a[1] + ux], [c[0] - uz, c[1] + ux], [c[0] + uz, c[1] - ux], [a[0] + uz, a[1] - ux]], h: max(G(...a), G(...c)) + 1.6 }); } }
  // Thatched servants' house north of the walls, L plan with the measured bays.
  { const y = level(3, -25, 9, 9) + .05, c = k.at(2, -26.6, 0, y), f = { nu: 28, nv: 4, ropes: 1.6 };
    cottage(c, { bx: [2.45, 2.25, 2.32, 2.32], d: 2.5, s: ['board', 'door', 'open', 'door'], n: ['wall', 'window', 'board', 'window'], porch: [1], rise: 1.55, over: 1, colH: 2.13, lod: 2, fine: f });
    cottage(k.at(6.1, -21.4, W, y), { bx: [2.32, 2.6], d: 2.3, s: ['door', 'board'], n: ['wall', 'window'], rise: 1.35, over: .85, end: .7, colH: 2, lod: 2, fine: f });
    coll.push([-2.7, 6.7, -27.9, -25.3, y + 3.6], [4.9, 7.3, -23.9, -18.9, y + 3.4]); }
  await finishSite(b, { id: 'folk-asan-oeam-village', clear: 6, name: '아산 외암민속마을', en: 'Oeam Folk Village, Asan', gu: '충남 아산시', enGu: 'Asan, Chungnam', lat, lon, ry, town: false, night: .8, maxTris: 18000,
    footprint: [[-27, 5.4], [-17.6, 1], [-16, -12], [-5.6, -17], [-5.6, -31], [9.6, -31], [9.6, -12], [25.4, 1.6], [29.4, 7], [21.4, 27.8], [18.4, 41], [11.6, 45.4], [-5.8, 41.4], [-27, 25.4]], coll, notes: NOTE.oeam });
};

const NOTE = {
  birth: 'Rebuilt thatched birthplace of Yu Gwan-sun in Yongdu-ri. Documented by the City of Cheonan (https://www.cheonan.go.kr/yugwansun/sub03_02_01.do): only an empty plot was left, the thatched house was rebuilt in 1991, and a monument with a poem stands beside it. The national tourist office describes a thatched main house with an annex, a tiled caretaker house and a church beside it (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=5411d413-a9c7-48b7-ac63-e949ee962615). Position and outline compared with satellite imagery: the only two thatched roofs of the hamlet, one of about 11 x 7 m and a smaller one square to it, stand north of the lane, 25 m from the outline that was used before, with the large dark roofs of the church on the other side of the lane. That they are the main house and the annex is inferred from this. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=5411d413-a9c7-48b7-ac63-e949ee962615): grey straw roofs without a plaited ridge, ochre clay walls between dark posts, a main house on an angled plan whose wing end looks to the lane, the annex left of the entrance, a clay wall set with field stones under a straw cover and a brushwood gate leaf. The number and kind of rooms, wall and roof heights, the step in the yard, jars, firewood and the shape of the monument are estimates.', oeam: 'Geonjae house in the middle of Oeam village stands for the whole village, with field stone walls and one thatched servants house. Published: walled compound with gate range, five by two bay hipped and gabled men\'s hall with a raised open room at its west end, L-shaped women\'s hall, storehouses, family shrine, garden with pond, stone bridge and pines, thatched house outside the wall (https://encykorea.aks.ac.kr/Article/E0034329, https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%95%84%EC%82%B0_%EC%99%B8%EC%95%94%EB%A7%88%EC%9D%84_%EA%B1%B4%EC%9E%AC%EA%B3%A0%ED%83%9D). The L plan and main wing bays of 2.45, 2.25, 2.32 and 2.32 m of the thatched house are measured in https://koreascience.kr/article/JAKO201809258121170.pdf. The village has about 60 old houses and 5.3 km of stone walls (https://brunch.co.kr/@6fe5671e95844e0/596). The house faces south-west and closes a square court (E0034329). Position and outline compared with satellite imagery: men\'s hall range, side wing, north-west range, L-shaped women\'s hall, storehouse beside the way in, small shrine at the rear, thatched L-shaped house to the north and the lane in the east and south. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=84b9830c-9145-48ed-b9ec-37036b98874a): ochre clay walls between dark timber, dark lattice doors, white lime plugs in the tile ends, low field stone base. Which roof is which hall is inferred from the published description. The gate range under the trees could not be seen and is left out, a gap in the wall stands for it. Walls under the trees, garden, inner plans and heights are estimates.',
  shrine: 'Shrine (Chumogak) of the Yu Gwan-sun memorial site in Byeongcheon, not the exhibition hall below it, whose look could not be sourced. Documented by the City of Cheonan (https://www.cheonan.go.kr/yugwansun/sub03_02_01.do): a timber building on a granite base, three bays wide and two deep, gabled roof, 86.58 m2, a wall around it with a three-door gate. Place, heading and the 15 x 13.5 m roof follow the mapped outline that fits this size, uphill from the exhibition hall. That this outline is the shrine, and not the nearby one of 180 m2 to the west, is inferred from the site plan of the city. The gate about 50 m down the axis, its roof size, the straight path and the two round trees compared with satellite imagery, the surrounding wall is hidden by trees there and is shown only beside the gate. All heights, bay widths, painted colours, doors, brackets, terraces, stairs, lanterns, other trees and the Korean name board are estimates.',
};

const run = only.length ? only : Object.keys(sites);
for (const id of run) await sites[id]();
