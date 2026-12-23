// The square of the German Village (Dogil Maeul) in Mulgeon-ri, Namhae, with the houses round it.
// Facts: homes of returned miners and nurses on a hillside, German style with red roofs and bright walls; the exhibition hall about 30 m from the
//   listed coordinate: https://www.ktriptips.com/kor/tourspot/129489
// Plan: OpenStreetMap footprints (ODbL) set right after the aerial view (looked at only), which also gives ridge directions, orange tiles,
//   the round turret, stalls and white tents; ground from the terrain model.
// Brick gate arch, clock tower, gift house, timbered gables: after public tourism photographs of the square (viewed only).
// Estimated: heights read off those photographs, rear and side walls, windows of the other houses.
// Origin: ground in the open space between the houses. x east, z south.
import { createLeveled, addBox, addStrut, addPolyFrustum, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, lamp, bench, steps } from './parts.mjs';

const TILE = 0xa95a3e, BRICK = 0x9d6a4a, GREY = 0x9a9ea3, BEAM = 0x6d4a35, WHITE = 0xd8d2c4, STONE = 0xa39a8b, SASH = 0xdcd8cd;

/** Steep tiled gable roof, ridge along x, with rolls up close. */
function roof(L, X, Z, y, h, o = {}) {
  const { b, d } = L, ov = o.over ?? .55, ox = X + (o.ends ?? .45), k = h / Z, oz = Z + ov, y0 = y - ov * k, t = .2, hex = o.hex ?? TILE, x0 = o.x0 ?? -ox, x1 = o.x1 ?? ox;
  for (const s of [1, -1]) { const N = [0, 1, s * k];
    const m = 3; for (let i = 0; i < m; i++) { const f = i / m, g = (i + 1) / m, P = (x, q) => [x, y0 + t + (h + ov * k) * q, s * oz * (1 - q)]; b.pushQuad(0, P(x0, f), P(x1, f), P(x1, g), P(x0, g), tone(hex, [.95, 1, 1.05][i]), N);
      if (i) d.pushQuad(0, P(x0, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f + .02).map((v, a) => a === 1 ? v + .03 : v), P(x0, f + .02).map((v, a) => a === 1 ? v + .03 : v), tone(hex, .7), N); }
    const n = Math.round((x1 - x0) / 1.1); for (let i = 0; i <= n; i++) { const x = x0 + .06 + (x1 - x0 - .12) * i / n, P = (dx, dy, q) => [x + dx, y0 + t + dy + (h + ov * k) * q, s * oz * (1 - q)]; d.pushQuad(0, P(-.09, .02, 0), P(-.09, .02, 1), P(.07, .1, 1), P(.07, .1, 0), tone(hex, i % 2 ? 1.13 : 1.06), [-.4, 1, s * k]); }
    b.pushQuad(0, [x0, y0, s * oz], [x1, y0, s * oz], [x1, y0 + t, s * oz], [x0, y0 + t, s * oz], tone(hex, .75), [0, 0, s]);
    b.pushQuad(0, [x0, y0, s * oz], [x1, y0, s * oz], [x1, y + .02, s * Z], [x0, y + .02, s * Z], 0xa98f70, [0, -1, 0]);
    for (const x of [x0, x1]) { b.pushQuad(0, [x, y0 - .06, s * oz], [x, y0 + t, s * oz], [x, y + h + t, 0], [x, y + h - .06, 0], BEAM, [Math.sign(x), 0, 0]); }
    ribbon(d, [[x0, y0 + .1, s * (oz + .07)], [x1, y0 + .1, s * (oz + .07)]], .13, 0x7c6a5a); for (const x of [x0 + .6, x1 - .6]) ribbon(d, [[x, y0 + .1, s * (oz + .04)], [x, y0 - .3, s * (Z + .1)], [x, .2, s * (Z + .1)]], .09, 0x7c6a5a, { across: [1, 0, 0] }); }
  addBox(b, x0, x1, y + h + t - .08, y + h + t + .12, -.14, .14, tone(hex, .82));
}
/** Casement with frame, shutters and a flower box. */
function win(L, e, m, y0, w, h, { shut = 0x5b7a62, lit = false, box = false } = {}) {
  e.bar(L.b, m - w / 2 - .09, m + w / 2 + .09, y0 - .09, y0 + h + .09, 0, .08, SASH); e.quad(L.b, m - w / 2, m + w / 2, y0, y0 + h, .085, lit ? 0xf0dab0 : 0x52666f, lit ? GLOW : 1);
  e.quad(L.d, m - .03, m + .03, y0, y0 + h, .1, SASH); e.quad(L.d, m - w / 2, m + w / 2, y0 + h * .64, y0 + h * .64 + .05, .1, SASH);
  if (shut) for (const s of [-1, 1]) { const a = m + s * (w / 2 + .1), c = a + s * w * .48; e.quad(L.b, Math.min(a, c), Math.max(a, c), y0 - .05, y0 + h + .05, .06, shut); for (let i = 1; i < 4; i++) e.quad(L.d, Math.min(a, c) + .05, Math.max(a, c) - .05, y0 + h * i / 4 - .04, y0 + h * i / 4 + .04, .072, tone(shut, .7)); }
  if (box) { e.bar(L.b, m - w / 2 - .05, m + w / 2 + .05, y0 - .35, y0 - .12, .02, .32, 0x7d5638); for (let i = 0; i < 5; i++) { const s = m - w / 2 + w * (i + .5) / 5; L.d.pushTri(0, e.p(s - .13, y0 - .14, .3), e.p(s + .13, y0 - .14, .3), e.p(s, y0 + .1, .2), [0xb7504a, 0xc98a93, 0x6f8052][i % 3]); } }
}
/** House with its ridge along x. H = eave height, h = roof rise, frame = timbered upper walls. */
function house(L, { X, Z, H, h, wall = WHITE, base = .9, frame = 0, shut, cols = 3, ends = 2, door = 1, skirt = 4, chimney = .5, floors = 2, bare = [], lit = () => false, eaves }) {
  const { b, d } = L, f = faces(-X, X, -Z, Z), fh = (H - .3) / floors;
  f.forEach((e, k) => { e.quad(b, 0, e.len, base, H, 0, wall); e.bar(b, 0, e.len, -skirt, base, 0, .07, STONE); for (let r = 0; r < 2; r++) for (let s = (r % 2) * .35 + .02; s < e.len - .3; s += 1.6) e.quad(d, s, Math.min(e.len, s + 1.5), base - .32 - r * .32, base - .04 - r * .32, .082, tone(STONE, .85 + ((r * 3 + Math.round(s * 5)) % 5) * .07)); });
  for (const s of [-1, 1]) { b.pushTri(0, [s * X, H, -Z], [s * X, H, Z], [s * X, H + h, 0], wall, [s, 0, 0]); }
  roof(L, X, Z, H, h, eaves);
  f.forEach((e, k) => { if (bare.includes(k)) return; const gable = k % 2 === 1, n = gable ? ends : cols, w = e.len / n;
    for (let r = 0; r < floors; r++) { const y = base + .1 + r * fh; for (let i = 0; i < n; i++) { const m = (i + .5) * w; if (r === 0 && k === 0 && i === door) { // door with a small tiled hood
          e.bar(b, m - .75, m + .75, .1, 2.75, 0, .1, BEAM); e.quad(b, m - .58, m + .58, .15, 2.6, .105, 0x4c6b58); for (const q of [-.3, .3]) for (const [y0, y1] of [[.4, 1.2], [1.4, 2.4]]) e.quad(d, m + q - .2, m + q + .2, y0, y1, .115, tone(0x4c6b58, .78)); e.bar(b, m - 1.1, m + 1.1, 2.85, 2.98, 0, 1, TILE); e.bar(b, m - 1.1, m + 1.1, -skirt, .12, .07, 1.2, STONE); continue; }
        win(L, e, m, y + .55, Math.min(1.15, w * .36), 1.3, { shut, lit: lit(k, r, i), box: r === 1 && !gable }); } }
    if (gable) win(L, e, Z, H + h * .22, .85, 1.05, { shut: 0, lit: lit(k, 9, 0) });
    if (frame) { const y = H - fh, B = (s0, s1, y0, y1) => e.bar(b, s0, s1, y0, y1, 0, .05, BEAM); // half timbering on the upper floor
      B(0, e.len, y - .1, y + .1); B(0, e.len, H - .2, H); for (let i = 0; i <= n; i++) B(Math.max(0, i * w - .09), Math.min(e.len, i * w + .09), y, H);
      const X2 = (a, ya, c, yc) => { const p = e.p(a, ya, .045), q = e.p(c, yc, .045); ribbon(b, [p, q], .17, BEAM); }; X2(.1, y + .1, w * .22, H - .2); X2(e.len - .1, y + .1, e.len - w * .22, H - .2);
      if (gable) { for (const q of [.5, .28, .72]) { const s = e.len * q, top = H + h * (1 - Math.abs(q - .5) * 2) - .12; if (q === .5) { B(s - .08, s + .08, H + h * .22 + 1.2, top); B(s - .08, s + .08, H, H + h * .22 - .1); } else B(s - .08, s + .08, H, top); } B(e.len * .22, e.len * .78, H + h * .42, H + h * .42 + .16); } } });
  if (chimney != null) { const x = X * chimney, z = -Z * .4, y = H + h * .5; addBox(b, x - .35, x + .35, y, H + h + 1, z - .3, z + .3, 0xa5583f); addBox(b, x - .43, x + .43, H + h + .95, H + h + 1.1, z - .38, z + .38, 0x8b8276); }
}
/** Small dormer on the front slope. */
function dormer(L, x, Z, H, h, lit) {
  const { b } = L, k = h / Z, z1 = Z * .78, y0 = H + (Z - z1) * k + .1, zb = Z * .12, w = .85, t = y0 + 1.25;
  b.pushQuad(0, [x - w, y0, z1], [x + w, y0, z1], [x + w, t, z1], [x - w, t, z1], WHITE, [0, 0, 1]); b.pushTri(0, [x - w, t, z1], [x + w, t, z1], [x, t + .75, z1], WHITE, [0, 0, 1]); win(L, faces(x - w, x + w, z1 - 1, z1)[0], w, y0 + .2, .8, .9, { shut: 0, lit });
  for (const s of [-1, 1]) { b.pushTri(0, [x + s * w, y0, z1], [x + s * w, t, z1], [x + s * w, t, z1 - 1.25 / k], WHITE, [s, 0, 0]); b.pushQuad(0, [x + s * (w + .2), t - .17, z1 + .25], [x, t + .8, z1 + .25], [x, t + .8, zb], [x + s * (w + .2), t - .17, zb + .4], tone(TILE, 1.02), [s * .8, 1, 0]); }
}

/** Brick courses up close: thin pale joints and a few darker bricks. */
function courses(d, e, s0, s1, y0, y1, seed = 1, skip = () => false) {
  for (let y = y0 + .45; y < y1; y += .45) if (!skip((s0 + s1) / 2, y)) e.quad(d, s0, s1, y - .012, y + .012, .012, 0x86583d);
  for (let k = 0; k < (s1 - s0) * (y1 - y0) * .5; k++) { const a = Math.sin((k + 1) * 12.9898 + seed) * 43758.5453, c = Math.sin((k + 1) * 78.233 + seed) * 24634.63, s = s0 + (a - Math.floor(a)) * (s1 - s0 - .5), y = y0 + Math.floor((c - Math.floor(c)) * (y1 - y0) / .45) * .45 + .08; if (y + .25 < y1 && !skip(s, y)) e.quad(d, s, s + .42, y, y + .13, .014, tone(BRICK, k % 2 ? .82 : 1.17)); }
}
// Capitals as plain strokes on a unit square (own drawing, no font).
const CAP = { D: [[0, 0, 0, 1], [0, 1, .5, .9], [.5, .9, .6, .5], [.6, .5, .5, .1], [.5, .1, 0, 0]], E: [[0, 0, 0, 1], [0, 1, .55, 1], [0, .5, .45, .5], [0, 0, .55, 0]], U: [[0, 1, 0, .1], [0, .1, .55, .1], [.55, .1, .55, 1]], T: [[0, 1, .6, 1], [.3, 1, .3, 0]], S: [[.55, .95, .05, .95], [.05, .95, .05, .55], [.05, .55, .55, .45], [.55, .45, .55, .05], [.55, .05, 0, .05]], C: [[.55, .95, .05, .9], [.05, .9, .05, .1], [.05, .1, .55, .05]], H: [[0, 0, 0, 1], [.55, 0, .55, 1], [0, .5, .55, .5]], R: [[0, 0, 0, 1], [0, 1, .5, .95], [.5, .95, .5, .55], [.5, .55, 0, .5], [.2, .5, .55, 0]], P: [[0, 0, 0, 1], [0, 1, .5, .95], [.5, .95, .5, .5], [.5, .5, 0, .45]], L: [[0, 1, 0, 0], [0, 0, .5, 0]], A: [[0, 0, .3, 1], [.3, 1, .6, 0], [.12, .35, .48, .35]], Z: [[0, 1, .55, 1], [.55, 1, 0, 0], [0, 0, .55, 0]] };
function words(b, e, text, s, y, size, w, hex, o) { [...text].forEach((c, i) => { for (const [x0, y0, x1, y1] of CAP[c] ?? []) { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, X = s + (i - text.length / 2) * size * .82, at = (x, v, k) => e.p(X + x * size + nx * k, y + v * size + ny * k, o); b.pushQuad(0, at(x0, y0, -1), at(x1, y1, -1), at(x1, y1, 1), at(x0, y0, 1), hex, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); } }); }

/** Brick gate with a round arch in grey stone, cornice, three blind windows, corner turrets and a stepped top. */
function gate(L) {
  const { b, d } = L, W = 5.5, H = 9.4, D = 1.1, R0 = 3.15, YS = 2.9, N = 14, K = 7.35;
  for (const [e, z] of [[faces(-W, W, -D, D)[0], 1], [faces(-W, W, -D, D)[2], -1]]) {
    const P = (x, y, o = 0) => [x, y, z * (D + o)], n = [0, 0, z], hole = (s, y) => Math.abs(s - W) < R0 + .8 && y < YS + R0 + .6;
    for (const k of [-1, 1]) b.pushQuad(0, P(k * R0, -3), P(k * W, -3), P(k * W, H), P(k * R0, H), BRICK, n);
    for (let i = 0; i < N; i++) { const a = Math.PI * i / N, c = Math.PI * (i + 1) / N, p = q => [Math.cos(q) * R0, YS + Math.sin(q) * R0];
      const [x0, y0] = p(a), [x1, y1] = p(c); b.pushQuad(0, P(x0, y0), P(x0, H), P(x1, H), P(x1, y1), BRICK, n);
      const g = (q, r) => P(Math.cos(q) * r, YS + Math.sin(q) * r, .1); b.pushQuad(0, g(a + .012, R0 - .05), g(a + .012, R0 + .68), g(c - .012, R0 + .68), g(c - .012, R0 - .05), i % 2 ? GREY : 0xa5a8ac, n); }
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -.6 + i * .585, a = k * (R0 - .05), c = k * (R0 + .68); b.pushQuad(0, P(a, y, .1), P(c, y, .1), P(c, y + .565, .1), P(a, y + .565, .1), i % 2 ? 0xa5a8ac : GREY, n); }
    courses(d, e, 0, 2 * W, -.5, K, z + 3, hole); courses(d, e, 0, 2 * W, K + .3, H, z + 5);
    e.bar(b, -.12, 2 * W + .12, K, K + .28, 0, .22, GREY); e.bar(b, -.06, 2 * W + .06, H - .02, H + .18, 0, .12, GREY);
    for (const [x, w, h] of [[-1.35, .5, 1.25], [0, .52, 1.3], [1.35, .5, 1.25]]) { e.quad(b, W + x - w, W + x + w, 7.85, 7.85 + h, .04, GREY); e.quad(b, W + x - w + .13, W + x + w - .13, 7.97, 7.72 + h, .055, 0xb9bcc0); if (!x) { b.pushTri(0, e.p(W - .52, 9.15, .04), e.p(W + .52, 9.15, .04), e.p(W, 9.6, .04), GREY, n); } e.quad(d, W + x - .02, W + x + .02, 7.97, 7.72 + h, .07, 0x80858a); }
    for (const x of [-3.55, 3.55]) { const f = [[-.55, 0], [-.3, .42], [.3, .42], [.55, 0]]; for (let i = 0; i < 3; i++) { const [a, c] = [f[i], f[i + 1]], N2 = [(c[1] - a[1]) * -1, 0, z]; b.pushQuad(0, P(x + a[0], 7.1, a[1]), P(x + c[0], 7.1, c[1]), P(x + c[0], 9.75, c[1]), P(x + a[0], 9.75, a[1]), tone(BRICK, i === 1 ? 1.08 : .95), N2); b.pushTri(0, P(x + a[0] * 1.1, 9.75, a[1] * 1.1), P(x + c[0] * 1.1, 9.75, c[1] * 1.1), P(x, 10.75, 0), i === 1 ? 0xb9bcc0 : GREY, [N2[0], .6, z]); b.pushTri(0, P(x + a[0], 7.1, a[1]), P(x + c[0], 7.1, c[1]), P(x, 6.6, 0), GREY, [N2[0], -.6, z]); } b.pushQuad(0, P(x - .13, 7.9, .44), P(x + .13, 7.9, .44), P(x + .13, 9.2, .44), P(x - .13, 9.2, .44), GREY, n); }
    if (z < 0) words(d, e, 'DEUTSCHER PLATZ', W, 6.72, .42, .09, 0x2f2b2a, .16);
  }
  for (let i = 0; i < N; i++) { const p = q => [Math.cos(q) * R0, YS + Math.sin(q) * R0], [x0, y0] = p(Math.PI * i / N), [x1, y1] = p(Math.PI * (i + 1) / N); b.pushQuad(0, [x0, y0, -D], [x0, y0, D], [x1, y1, D], [x1, y1, -D], 0x8f9297, [-x0, -(y0 - YS), 0]); }
  for (const k of [-1, 1]) { b.pushQuad(0, [k * R0, -3, -D], [k * R0, -3, D], [k * R0, YS, D], [k * R0, YS, -D], 0x8f9297, [-k, 0, 0]); b.pushQuad(0, [k * W, -3, -D], [k * W, -3, D], [k * W, H, D], [k * W, H, -D], BRICK, [k, 0, 0]); }
  addBox(b, -W, W, H, H + .1, -D, D, 0x8b8e92); for (const [w, y0, y1] of [[1.05, 9.5, 9.85], [.7, 9.85, 10.2], [.32, 10.2, 10.75]]) addBox(b, -w, w, y0, y1, -.4, .4, GREY);
}

/** Square brick clock tower with a tall green copper spire. */
function clockTower(L) {
  const { b, d } = L, W = 1.8, H = 15.4;
  faces(-W, W, -W, W).forEach((e, k) => { e.quad(b, 0, 2 * W, -3, H, 0, tone(BRICK, k % 2 ? .96 : 1.02)); courses(d, e, 0, 2 * W, 0, H, k + 9);
    for (const s of [1.25, 2.35]) { e.quad(b, s - .3, s + .3, 10.7, 11.75, .03, 0xc9ccd0); b.pushTri(0, e.p(s - .3, 11.75, .03), e.p(s + .3, 11.75, .03), e.p(s, 12.05, .03), 0xc9ccd0); e.quad(d, s - .2, s + .2, 10.8, 11.7, .045, 0x9aa0a6); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a), g = (r, t) => e.p(1.8 + c * r - n * t, 13.7 + n * r + c * t, .035); b.pushQuad(0, g(.78, -.045), g(1.02, -.045), g(1.02, .045), g(.78, .045), 0xe0ddd2, e.p(0, 0, 1).map((v, m) => v - e.p(0, 0, 0)[m])); }
    for (const [a, l] of [[2.2, .55], [1.1, .8]]) { const c = Math.cos(a), n = Math.sin(a), g = (r, t) => e.p(1.8 + c * r - n * t, 13.7 + n * r + c * t, .045); b.pushQuad(0, g(-.12, -.04), g(l, -.03), g(l, .03), g(-.12, .04), 0xe0ddd2, e.p(0, 0, 1).map((v, m) => v - e.p(0, 0, 0)[m])); }
    e.bar(b, -.12, 2 * W + .12, H - .05, H + .15, 0, .16, 0x5f8f86);
    const A = e.p(-.18, H + .12, .18), C = e.p(2 * W + .18, H + .12, .18), T = [0, H + 5.6, 0], m = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), N = e.p(0, .3, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
    b.pushTri(0, A, C, T, k % 2 ? 0x6f9f95 : 0x7aa99e, N); for (let i = 1; i < 7; i++) { const t = i / 7; ribbon(d, [m(A, C, t), m(A, T, 1 - t)].map((p, j) => p.map((v, q) => v + N[q] * .02)), .05, 0x5b877e); ribbon(d, [m(A, C, t), m(C, T, t)].map(p => p.map((v, q) => v + N[q] * .02)), .05, 0x5b877e); } });
  addStrut(b, [0, H + 5.4, 0], [0, H + 6.2, 0], .04, 0x5a5f5c);
}

/** White gable of the gift house: brick corners, shuttered window, shop window, arched doorway. */
function giftFront(L, e, Z, H, h) {
  const { b, d } = L, l = 2 * Z, N = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
  for (const s of [0, l]) for (let i = 0; i < 9; i++) { const w = i % 2 ? .62 : .38, y = -.1 + i * .44; if (y > H - .3) break; e.quad(b, s ? l - w : 0, s ? l : w, y, y + .42, .03, tone(BRICK, .9 + i % 3 * .1)); }
  win(L, e, l / 2, H + h * .28, 1.1, 1.6, { shut: 0x7a4f38 }); win(L, e, l * .36, 1.1, 2.2, 1.35, { shut: 0, lit: true });
  const c = l * .72, r = .95; for (const [k, hex, o] of [[1.28, 0x55473f, .04], [1, 0x3f4a4c, .06]]) { e.quad(b, c - r * k, c + r * k, .05, 2.1, o, hex); for (let i = 0; i < 8; i++) { const p = q => e.p(c + Math.cos(q) * r * k, 2.1 + Math.sin(q) * r * k, o); b.pushTri(0, e.p(c, 2.1, o), p(Math.PI * i / 8), p(Math.PI * (i + 1) / 8), hex, N); } }
  for (let i = 0; i < 9; i++) { const q = Math.PI * i / 9, g = Math.PI * (i + 1) / 9, p = (a, k) => e.p(c + Math.cos(a) * r * k, 2.1 + Math.sin(a) * r * k, .055); b.pushQuad(0, p(q + .04, 1.02), p(q + .04, 1.26), p(g - .04, 1.26), p(g - .04, 1.02), [0xb7a65a, 0x9c4a3c, 0x4f5f4a][i % 3], N); }
  e.quad(b, c - .75, c + .75, .1, 2, .07, 0xe9d3a4, GLOW); e.quad(d, c - .04, c + .04, .1, 2, .08, 0x4a3b32);
  e.quad(b, l * .16, l * .82, H + .25, H + .33, .02, 0x9c4a42); 
}

/** Timbered gable to the square: dark doors below, posts, rails and braces above, under a deep roof edge. */
function timberFront(L, e, Z, H, h, doors) {
  const { b, d } = L, l = 2 * Z, top = s => H + h * (1 - Math.abs(s / Z - 1)) - .15, B = (s0, s1, y0, y1) => e.bar(b, s0, s1, y0, y1, 0, .07, BEAM), X2 = (a, ya, c, yc) => ribbon(b, [e.p(a, ya, .05), e.p(c, yc, .05)], .15, BEAM);
  const half = y => y < H ? Z : Z * (1 - (y - H) / h) - .1;
  for (const y of [3.15, 3.75, 5.55, 7.6]) if (y < H + h - 1) B(Z - half(y), Z + half(y), y - .09, y + .09);
  for (const q of [.12, .3, .5, .7, .88]) { const s = l * q; B(s - .08, s + .08, 3.75, Math.max(3.8, top(s))); }
  X2(l * .5, 7.6, l * .34, 5.6); X2(l * .5, 7.6, l * .66, 5.6); X2(l * .12, 3.8, l * .28, 5.5); X2(l * .88, 3.8, l * .72, 5.5); X2(l * .5, 3.85, l * .4, 5.5); X2(l * .5, 3.85, l * .6, 5.5);
  for (const q of [.21, .79]) win(L, e, l * q, 3.95, 1.05, 1.1, { shut: 0 });
  if (doors) for (let i = 0; i < 4; i++) { const s = l * (.14 + i * .24); e.quad(b, s - .5, s + .5, .1, 2.6, .03, i % 3 ? 0x43382f : 0x3d6455); e.quad(d, s - .4, s + .4, .3, 2.45, .045, i % 3 ? 0x574a3e : 0x4c7766); B(s - .62, s - .5, .05, 3.1); B(s + .5, s + .62, .05, 3.1); if (i < 3) { X2(s + .7, 2.9, s + l * .12, .3); X2(s + l * .24 - .7, 2.9, s + l * .12, .3); } }
  else { e.quad(b, l * .12, l * .88, .3, 2.75, .03, 0x4c5f66, 1); for (let i = 0; i <= 5; i++) B(l * (.12 + .152 * i) - .06, l * (.12 + .152 * i) + .06, .1, 3.1); e.quad(b, l * .425, l * .575, .15, 2.6, .05, 0xe9d3a4, GLOW); e.bar(b, l * .1, l * .9, 2.8, 3, .02, .7, 0x7a4b3a); }
}

/** Square event tent: four posts, valance and a low pyramid of cloth. */
function tent(L, x, z, y, w, l, ry, hex = 0xd2d3cd, top = 0xaebbb0, H = 2.6) {
  place(L, { x, y, z, ry }, () => { const { b, d } = L, X = w / 2, Z = l / 2, c = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    c.forEach(([p, q], i) => { const [u, v] = c[(i + 1) % 4], N = [(p + u) / 2, 1.5, (q + v) / 2], k = .72; addBox(b, p - .06, p + .06, -.9, H, q - .06, q + .06, 0x9ea19f);
      b.pushQuad(0, [p, H, q], [u, H, v], [u * k, H + .32, v * k], [p * k, H + .32, q * k], hex, N); b.pushTri(0, [p * k, H + .32, q * k], [u * k, H + .32, v * k], [0, H + 1.15, 0], top, N); b.pushQuad(0, [p, H - .3, q], [u, H - .3, v], [u, H, v], [p, H, q], tone(hex, .93), [p + u, 0, q + v]);
      ribbon(d, [[p, H + .02, q], [0, H + 1.17, 0]], .05, tone(hex, .75)); });
    addBox(d, -X * .55, X * .55, .7, .78, -.4, .4, 0x8c7253, 0, { bottom: true }); for (const s of [-1, 1]) addBox(d, s * X * .4 - .05, s * X * .4 + .05, -.6, .7, -.3, .3, 0x6a5a48); });
}

export function germanVillage() {
  const L = createLeveled({ flat: true, matte: { rough: .82 }, emissive: [1, .82, .52], seed: 2001 }), { b, d } = L, O = [6, 8];
  const at = (x, z, y, ry, fn) => place(L, { x: x - O[0], y, z: z - O[1], ry }, fn), lit = q => (k, r, i) => (k * 3 + r * 5 + i * 7 + q) % 5 === 0;
  // East side: two steep timbered gables to the square with a long low roofed range of shops between them.
  at(17, -5.3, -1.9, -1.209, () => { house(L, { X: 8.6, Z: 4.7, H: 3.7, h: 5, cols: 5, ends: 1, door: 9, floors: 1, wall: 0xd9d3c4, shut: 0, chimney: null, bare: [0, 1, 3], lit: lit(1), eaves: { over: .9 } });
    const e = faces(-8.6, 8.6, -4.7, 4.7)[0]; for (let i = 0; i < 7; i++) { const s = .5 + i * 2.35; e.quad(b, s, s + 2, i % 3 === 1 ? .15 : .9, 2.6, .03, i % 3 === 2 ? 0xe9d3a4 : 0x4c5f66, i % 3 === 2 ? GLOW : 1); for (const q of [s, s + 1, s + 2]) e.bar(b, q - .06, q + .06, .1, 2.75, 0, .08, BEAM); e.bar(b, s - .2, s + 2.2, 2.65, 2.85, 0, .1, BEAM); if (i % 3 === 0) e.bar(b, s, s + 2, .78, .9, .02, .5, 0x8c7253); } });
  const gable = (o, front, wall) => { house(L, { ...o, cols: 2, ends: 1, door: 9, floors: 1, wall, shut: 0, chimney: null, skirt: 5, bare: [0, 2, 3], lit: lit(2), eaves: { over: .85, ends: 1.25 } }); timberFront(L, faces(-o.X, o.X, -o.Z, o.Z)[3], o.Z, o.H, o.h, front); };
  at(12.7, -16.6, -2.2, .367, () => gable({ X: 5.9, Z: 4.5, H: 3.4, h: 6.9 }, true, 0xd8d2c4));
  at(21.6, 7, -1.6, .278, () => gable({ X: 6.1, Z: 4.3, H: 3.4, h: 6.6 }, false, 0xd4ccba));
  // Gift house with the clock tower at its corner, brick link wall and the arched gate over the entrance road.
  at(6.4, -20.2, -3, -.347, () => clockTower(L));
  at(2.9, -25, -3.2, -1.918, () => { house(L, { X: 4.3, Z: 4.1, H: 3.7, h: 5.4, floors: 1, cols: 2, ends: 1, door: 9, wall: 0xd3cfc4, shut: 0x7a4f38, chimney: null, skirt: 4, bare: [1], base: .5, lit: lit(1), eaves: { over: .8, ends: .7 } }); giftFront(L, faces(-4.3, 4.3, -4.1, 4.1)[1], 4.1, 3.7, 5.4); });
  at(-10.8, -25.3, -3.6, -.347, () => gate(L));
  at(-3.3, -23.1, -3.5, -.347, () => { addBox(b, -2.6, 2.4, -2.5, 5.2, -.35, .35, BRICK); addBox(b, -2.7, 2.4, 5.2, 5.36, -.45, .45, GREY); for (const [e, q] of [[faces(-2.6, 2.4, -.35, .35)[0], 1], [faces(-2.6, 2.4, -.35, .35)[2], 2]]) courses(d, e, 0, 5, 0, 5.2, q + 20); });
  // Two gabled houses at the south east end, joined by a flat link.
  at(28.2, 21.3, -.9, .24, () => { house(L, { X: 5.4, Z: 4.2, H: 5.6, h: 4, cols: 3, ends: 2, door: 9, wall: 0xd8d2c4, frame: 1, shut: 0, chimney: null, bare: [0], lit: lit(0) }); addBox(b, -4.6, 4.6, -3, 3.3, 4, 8, 0xc7bfae); addBox(b, -4.8, 4.8, 3.3, 3.5, 4.3, 7.9, 0x8b8c88); });
  at(30.6, 32.4, -.9, .24, () => house(L, { X: 5.4, Z: 3.9, H: 5.6, h: 3.8, cols: 3, ends: 2, door: 1, wall: 0xcfb79a, shut: 0x5f6f86, chimney: .5, bare: [2], lit: lit(2) }));
  // Glazed canopy walk between the hall and those houses.
  at(27.1, 12.2, -1.1, .19, () => { addBox(b, -10, 10, 2.95, 3.1, -1.9, 1.9, 0x8a9a94, 0, { bottom: true }); for (let i = 0; i <= 8; i++) { const x = -9.8 + i * 2.45; ribbon(d, [[x, 3.12, -1.9], [x, 3.12, 1.9]], .08, 0xb9bfba, { across: [1, 0, 0] }); if (i % 2 === 0) for (const z of [-1.7, 1.7]) addBox(b, x - .06, x + .06, -1.5, 2.95, z - .06, z + .06, 0x6e7471); } });
  // Tan gabled house at the west end.
  at(-33.5, 5.4, -.9, -.405, () => house(L, { X: 6.2, Z: 2.9, H: 3.3, h: 2.1, floors: 1, cols: 4, ends: 1, door: 1, wall: 0xd5cbb4, shut: 0x6b5a48, chimney: null, lit: lit(1) }));
  // Food stalls with white roofs along the south west edge.
  at(-18.6, 11.3, .75, -.643, () => { const e = faces(-9.2, 9.2, -2.5, 2.5); e.forEach((f, k) => { f.quad(b, 0, f.len, -2.5, 2.7, 0, 0xcfccc0); if (k === 2) for (let i = 0; i < 5; i++) { const s = 1 + i * 3.45; f.quad(b, s, s + 2.6, 1, 2.3, .03, i % 2 ? 0x4b5256 : 0xe5cfa0, i % 2 ? 1 : GLOW); f.bar(b, s - .1, s + 2.7, .86, 1, .02, .4, 0x8c7253); f.quad(d, s + 1.27, s + 1.33, 1, 2.3, .05, SASH); } });
    for (const [x0, x1] of [[-9.5, -.1], [.1, 9.5]]) for (const s of [-1, 1]) { b.pushQuad(0, [x0, 2.75, s * 2.9], [x1, 2.75, s * 2.9], [x1, 3.6, 0], [x0, 3.6, 0], 0xd3d3ce, [0, 3, s]); b.pushQuad(0, [x0, 2.6, s * 2.9], [x1, 2.6, s * 2.9], [x1, 2.75, s * 2.9], [x0, 2.75, s * 2.9], 0xaeb0ac, [0, 0, s]); for (const x of [x0, x1]) b.pushTri(0, [x, 2.7, -2.9], [x, 2.7, 2.9], [x, 3.6, 0], 0xc3c3bd, [x < (x0 + x1) / 2 ? -1 : 1, 0, 0]); } });
  // Event tents where the aerial view shows them.
  const T = (x, z, y, w, l, ry, ...c) => tent(L, x - O[0], z - O[1], y, w, l, ry, ...c);
  for (const [x, z, y, w, r] of [[-9.4, 20.8, 1.35, 4.6, -.65], [-5.6, 23.6, 1.6, 4.6, -.65], [-1.6, 26.6, 1.6, 4.6, -.65]]) T(x, z, y, w, w, r);
  T(-16.4, 7.2, .3, 5.4, 4.6, -.64, 0x6f777c, 0x7d868b); T(-9.4, 12.6, .3, 8, 4.8, -.64, 0xcfcfd2, 0xb4afc0);
  for (const [x, z, y] of [[-14, -8, -.9], [3, -12, -1.6], [-2, 6, .1], [12, 18, 0]]) lamp(L, x - O[0], z - O[1], y, 3.2, 0x39423e);
  bench(L, -9, -6, -.1, 1.8); bench(L, 1, 8, .3, 1.8);
  return L;
}
