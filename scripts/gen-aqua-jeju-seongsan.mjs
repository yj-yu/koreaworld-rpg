// Aquarium on the Seopjikoji shore, Seongsan, Jeju: angular basalt blocks with
// folded roofs round a tapering entrance wing, a stepped forecourt to the
// south-west and clay-coloured terraces towards the sea. Plan and roof folds
// were read from satellite pictures and fitted to the mapped outline; the
// entrance follows a photograph on Korean Wikipedia, looked at only. +Z is the entrance axis.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2012, [.5, .52, .46]), id = 'aqua-jeju-seongsan', S = Math.SQRT1_2;
const G0 = 4.6, G = G0 + 3.5;            // pivot ground and entrance floor above y = 0
const M = (x, z, h) => [S * (x + z), G + h, S * (z - x)];   // world metres from the pivot (x east, z south) to the model
const stone = 0x595957, grey = 0x8b8986, pale = 0xa3aeb1, tealDark = 0x4a665f, glass = 0x3f5963, frame = 0x59666a, clay = 0xa8694a;
const sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const tri = (p, q, r, dir, hex, k = 0) => dot(cross(sub(q, p), sub(r, p)), dir) > 0 ? addTri(b, p, q, r, hex, k) : addTri(b, p, r, q, hex, k);
const quad = (p, q, r, s, dir, hex, k = 0) => dot(cross(sub(r, p), sub(s, q)), dir) > 0 ? addQuad(b, p, q, r, s, hex, k) : addQuad(b, s, r, q, p, hex, k);
const UP = [0, 1, 0];
function roof(pts, hex) { for (const [i, j, k] of ShapeUtils.triangulateShape(pts.map(p => new Vector2(p[0], p[2])), [])) tri(pts[i], pts[j], pts[k], UP, hex); }
const ccw = p => p.reduce((s, v, i) => { const w = p[(i + 1) % p.length]; return s + v[0] * w[2] - w[0] * v[2]; }, 0) < 0 ? p : [...p].reverse();
// Wall from p to q (tops as given) down to y0: coursed stone panels with a coping.
function wall(p, q, y0, { hex = stone, w = 4.6, h = 1.7, cope = grey, ledges = 0, lift = .5 } = {}) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), t = [(q[0] - p[0]) / l, (q[2] - p[2]) / l];
  const f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[2] + t[1] * u + t[0] * d], top = u => p[1] + (q[1] - p[1]) * u / l + lift;
  addQuad(b, f(0, y0), f(l, y0), f(l, top(l)), f(0, top(0)), shade(hex, .5));
  const lo = Math.min(top(0), top(l)), rows = Math.max(1, Math.round((lo - y0) / h)), H = (lo - y0) / rows;
  for (let j = 0; j < rows; j++) { const n = Math.max(1, Math.round(l / w)), W = l / n, o = j % 2 && n > 1 ? W * .5 : 0;
    for (let i = 0; i < n + (o ? 1 : 0); i++) { const a = Math.max(0, i * W - o) + .02, c = Math.min(l, (i + 1) * W - o) - .02, last = j === rows - 1;
      addQuad(b, f(a, y0 + j * H + .02, .05), f(c, y0 + j * H + .02, .05), f(c, last ? top(c) : y0 + (j + 1) * H - .02, .05), f(a, last ? top(a) : y0 + (j + 1) * H - .02, .05), jitter(b, hex, .13)); } }
  for (let k = 0; k < ledges; k++) { const u = 2 + b.rng() * (l - 9), y = G + 1.6 + b.rng() * (lo - G - 2.6), len = 2.5 + b.rng() * 4; bar(b, f, u, u + len, y, y + .16, .04, .4, shade(hex, .8)); }
  addQuad(b, f(0, top(0) - .3, .16), f(l, top(l) - .3, .16), f(l, top(l) + .06, .16), f(0, top(0) + .06, .16), cope); addQuad(b, f(0, top(0) + .06, .16), f(l, top(l) + .06, .16), f(l, top(l) + .06, -.3), f(0, top(0) + .06, -.3), cope);
  return { f, l, top };
}
// Glass front hung on a wall frame.
function glazing(f, u0, u1, y0, y1, cols, rows, d = .1, lit = .35) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) addQuad(b, f(u0 + i * w, y0 + j * h, d), f(u0 + (i + 1) * w, y0 + j * h, d), f(u0 + (i + 1) * w, y0 + (j + 1) * h, d), f(u0 + i * w, y0 + (j + 1) * h, d), jitter(b, glass, .2), b.rng() < lit ? GLOW : 0);
  for (let i = 0; i <= cols; i++) bar(b, f, u0 + i * w - .06, u0 + i * w + .06, y0, y1, d, d + .14, frame);
  for (let j = 0; j <= rows; j++) bar(b, f, u0, u1, y0 + j * h - .05, y0 + j * h + .05, d, d + .1, frame);
}
const E = {}; // named wall frames kept for doors and windows
function block(name, ring, folds, y0, colour, opt = {}, skip = []) {
  ring = ccw(ring); ring.forEach((p, i) => { if (!skip.includes(i)) E[name + i] = wall(p, ring[(i + 1) % ring.length], y0, { ...opt, ledges: opt.ledgeAt?.includes(i) ? opt.ledges : 0 }); });
  folds.forEach((f, i) => roof(f, shade(colour, [1, .9, 1.1, .96, 1.05][i % 5])));
}

// West block: pointed towards the sea, three folded roof planes.
const w1 = M(-78.6, -72, 11.4), w2 = M(-100.5, -47.9, 9.8), w3 = M(-83, 1.5, 7.6), w4 = M(-70, 7.5, 7.4), w5 = M(-44, -28, 8.4), wa = M(-66, -34, 9.6), wb = M(-70, -4, 8), wc = M(-90, -52, 10.2);
block('W', [w1, w2, w3, w4, w5], [[w1, wc, w2], [w1, wa, wb, wc], [w1, w5, wa], [wa, w5, w4, wb], [wb, w4, w3], [wc, wb, w3, w2]], 0, grey, { ledges: 12, ledgeAt: [1, 2], lift: .35 });
// Main hall: low pale roof with a raised box, skylights and a plant well.
const m1 = M(-56, 24, 7.6), m2 = M(-34, 56, 7.6), m3 = M(40, 60, 7.6), m4 = M(53, 14, 8.4), m5 = M(68, 5, 8.6), m6 = M(92, 6, 8.6), m7 = M(91, -2, 8.6), m8 = M(56, 1, 8.6), m9 = M(-18, -8, 8.6), m10 = M(-19, 4, 8.4);
block('M', [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10], [[m1, m2, m3, m4, m10], [m10, m4, m5, m6, m7, m8, m9]], 0, pale, { ledges: 7, ledgeAt: [8, 9, 0], lift: .4 }, [2, 3, 4, 5]);
const r1 = M(-15, 26, 11), r2 = M(-18.5, 56.6, 10.6), r3 = M(38.5, 61.8, 10.6), r4 = M(44, 31, 11);
block('R', [r1, r2, r3, r4], [[r1, r2, r3, r4]], G + 7.2, 0x908a84, { lift: .3 });
// East block: a leaf folded along one dark valley, high towards the sea.
const e1 = M(53, 15, 9.5), e2 = M(42, 56, 9), e3 = M(71, 66, 9.8), e4 = M(103, 43, 10.6), e5 = M(103, 13.5, 12.6), e6 = M(68, 6, 12.4), ev = M(56.5, 22, 10.6);
block('X', [e1, e2, e3, e4, e5, e6], [[e6, ev, e3, e4, e5], [ev, e1, e2, e3], [e6, e1, ev]], 0, grey, { ledges: 8, ledgeAt: [0, 1, 2, 3], lift: .35 });
{ const L = (p, q, w, hex) => { const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d), n = [-d[1] / l * w, d[0] / l * w]; quad([p[0] - n[0], p[1] + .12, p[2] - n[1]], [q[0] - n[0], q[1] + .12, q[2] - n[1]], [q[0] + n[0], q[1] + .12, q[2] + n[1]], [p[0] + n[0], p[1] + .12, p[2] + n[1]], UP, hex); };
  L(ev, e3, .55, 0x53514f); L(e6, ev, 1.1, 0x56605f); L(w1, wa, .22, 0x68645f); L(wa, wb, .22, 0x68645f); L(wc, wb, .22, 0x6d6a66); L(r2, r1, .4, 0x5f5c59);
  for (let i = 1; i < 9; i++) { const t = i / 9, P = (a, c) => a.map((v, k) => v + (c[k] - v) * t); L(P(m10, m9).map((v, k) => k === 1 ? m9[1] : v), P(m4, m5), .06, 0x7e898c); } }
const flat = (x0, z0, x1, z1, x2, z2, x3, z3, h, hex, k = 0) => quad(M(x0, z0, h), M(x1, z1, h), M(x2, z2, h), M(x3, z3, h), UP, hex, k);
const slabBox = (pts, h0, h1, hex, side = hex) => { const t = ccw(pts.map(([x, z]) => M(x, z, h1))); roof(t, hex); t.forEach((p, i) => { const q = t[(i + 1) % t.length], lo = v => [v[0], G + h0, v[2]]; addQuad(b, lo(p), lo(q), q, p, side); }); };
slabBox([[10, 3], [28.5, 5], [28, 11.5], [10.6, 10.2]], 8.2, 9.2, 0x4f6e72, frame); for (let i = 1; i < 6; i++) flat(10 + i * 3.1 - .1, 3 + i * .33, 10 + i * 3.1 + .1, 3 + i * .33, 10.6 + i * 2.9 + .1, 10.2 + i * .22, 10.6 + i * 2.9 - .1, 10.2 + i * .22, 9.24, 0x9aa5a6);
slabBox([[-15, 9], [-11.5, 9.3], [-12.6, 18.6], [-16, 18.2]], 7.9, 8.8, 0x59676a); slabBox([[0, 35.5], [9.6, 36.5], [8.4, 52.3], [-1.2, 51.6]], 10.6, 11.7, 0x5f4c58, 0x6d6a66);
slabBox([[34, 25], [43, 26], [42.4, 31.5], [33.6, 30.6]], 7.9, 10, 0x66756f, 0x5d6663);
for (const [x, z, sx, sz, h] of [[-31, 28, 6, 5.5, 2], [-24, 31, 3.4, 5, 1.6], [-36, 31, 3, 3.4, 1.4], [-27, 38, 4.5, 3, 1.5], [-22, 40, 3, 6, 1.7], [-31, 36, 2.6, 2.6, 1.2], [-25, 46, 5, 2.4, 1.3]]) slabBox([[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], 7.5, 7.6 + h, x === -31 && z === 28 ? 0x8b6a57 : 0x9b9a95, 0x77756f);
flat(-37.5, 25.5, -17.5, 27, -20.5, 50, -23.5, 50.5, 7.68, 0x6c6863); slabBox([[-68, -23], [-61, -26.5], [-57.5, -19.5], [-64.5, -16]], 8, 10.3, 0x7d736a, 0x6a625b);
// Service side: doors, louvres and a yard wall facing south.
for (const [k, list] of [['M1', [8, 20, 33, 46, 58]], ['X1', [6, 16]]]) { const e = E[k]; for (const u of list) if (u < e.l - 5) { bar(b, e.f, u, u + 3.6, G - 3.2, G + .6, .05, .2, 0x6e7473); bar(b, e.f, u + .4, u + 4.6, G + 3, G + 4.3, .05, .22, 0x3c4a50); } }
glazing(E.X3.f, 3, E.X3.l - 3, G + .2, G + 6.8, 10, 3); glazing(E.X4.f, 6, E.X4.l - 3, G + .6, G + 6.6, 9, 3); glazing(E.M7.f, 6, E.M7.l - 5, G - .4, G + 6, 18, 3); glazing(E.W4.f, 14, E.W4.l - 8, G + .4, G + 5.2, 9, 2);

// Entrance wing: battered walls clad in green panels, a splayed mouth, recessed glass.
const CX = -30.4, ZF = 64, ZB = -5, side = z => z > 0 ? 1 : .985;
const P = (s, y, z) => { const t = y / 12.6; return [CX + s * (12.4 - 3.1 * t), G + y, z]; }, H = z => 12.6 - 1.6 * (ZF - z) / (ZF - ZB);
for (const s of BOTH) { const nz = 14, ny = 5; for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) { const z0 = ZB + (ZF - ZB) * i / nz, z1 = ZB + (ZF - ZB) * (i + 1) / nz - .05, a = j / ny, c = (j + 1) / ny - .006;
  quad(P(s, H(z0) * a, z0), P(s, H(z1) * a, z1), P(s, H(z1) * c, z1), P(s, H(z0) * c, z0), [s, .2, 0], jitter(b, 0x66857c, .06)); }
  quad([CX + s * 12.4, 0, ZB], [CX + s * 12.4, 0, ZF], [CX + s * 12.4, G, ZF], [CX + s * 12.4, G, ZB], [s, 0, 0], stone); }
for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const u = (k, z) => [CX + 9.3 * (-1 + 2 * k / 9 + .006), G + H(z) + .02, z], z0 = ZB + (ZF - ZB) * j / 7, z1 = ZB + (ZF - ZB) * (j + 1) / 7 - .06; quad(u(i, z0), u(i + 1, z0), u(i + 1, z1), u(i, z1), UP, jitter(b, i === 3 || i === 6 ? 0xc0c9c9 : 0x9aabac, .04)); }
quad(P(-1, 11, ZB), P(1, 11, ZB), P(1, -1, ZB), P(-1, -1, ZB), [0, 0, -1], tealDark);
{ const f = (u, y, d = 0) => [CX - u, y, ZB - d]; glazing(f, -8.4, 8.4, G + .2, G + 8, 8, 4, .1); }
const Q = (s, w, y, z) => [CX + s * w, G + y, z], zi = 59.6, gt = 5.7; // inner frame
for (const s of BOTH) { for (let j = 0; j < 6; j++) { const y0 = 12.6 * j / 6, y1 = 12.6 * (j + 1) / 6 - .05, inn = y => [CX + s * (10.4 - 2.5 * Math.min(1, y / 12.6 * 9 / 8.9)), G + y * 8.9 / 12.6, zi]; quad(P(s, y0, ZF), P(s, y1, ZF), inn(y1), inn(y0), [-s, 0, 1], jitter(b, 0x607f76, .06)); }
  quad(P(s, 0, ZF), P(s, 12.6, ZF), [P(s, 12.6, ZF)[0] - s * .3, G + 12.3, ZF + .01], [P(s, 0, ZF)[0] - s * .3, G, ZF + .01], [0, 0, 1], 0x7a9d90); }
for (let i = 0; i < 6; i++) { const x = (w, k) => CX + w * (-1 + k / 3), g = .04; quad([x(9.3, i) + g, G + 12.6, ZF], [x(9.3, i + 1), G + 12.6, ZF], [x(7.9, i + 1), G + 8.9, zi], [x(7.9, i) + g, G + 8.9, zi], [0, -1, 1], jitter(b, tealDark, .06)); // soffit, then the sign band
  quad([x(7.9, i) + g, G + 8.9, zi], [x(7.9, i + 1), G + 8.9, zi], [x(8.8, i + 1), G + gt, zi + .9], [x(8.8, i) + g, G + gt, zi + .9], [0, 0, 1], jitter(b, 0x6f9286, .05)); }
addBox(b, CX - 9.3, CX + 9.3, G + 12.45, G + 12.72, ZF - .35, ZF + .12, 0x7f9f94); addBox(b, CX - 9.6, CX + 9.6, G - .05, G + gt + .1, zi - 1, zi - .5, 0x2f3f43); quad(Q(-1, 9.2, gt, zi - .5), Q(1, 9.2, gt, zi - .5), Q(1, 8.8, gt, zi + .9), Q(-1, 8.8, gt, zi + .9), [0, -1, 0], 0x6d7a76);
{ const f = (u, y, d = 0) => [CX + u, y, zi - .5 + d], sg = (u, y, d = 0) => [CX + u, y, zi + .9 - (y - G - gt) * .281 + d]; signText(b, sg, '제주 성산 해양아쿠아리움', 0, G + 6.7, 1.12, { d: .1, bucket: GLOW, gap: .1, w: .12 });
  glazing(f, -9, -2.6, G + 3, G + gt, 4, 1, .02, .6); glazing(f, 2.6, 9, G + 3, G + gt, 4, 1, .02, .6); glazing(f, -9, -2.6, G + .1, G + 3, 6, 1, .02, .6); glazing(f, 2.6, 9, G + .1, G + 3, 6, 1, .02, .6); glazing(f, -2.6, 2.6, G + 3, G + gt, 3, 1, .02, .6);
  addPolyFrustum(b, { cx: CX, cz: zi, y0: G, y1: G + 2.75, r0: 2.1, r1: 2.1, sides: 12, hex: 0x6e8388, bucket: GLOW }); addPolyFrustum(b, { cx: CX, cz: zi, y0: G + 2.75, y1: G + 3.15, r0: 2.3, r1: 2.3, sides: 12, hex: 0x4a5558 });
  for (const s of BOTH) for (const u of [4.6, 7]) addStrut(b, [CX + s * u, G, zi + .4], [CX + s * (u + .3), G + gt, zi + .4], .13, 0x8d9796); }
addBox(b, CX - 12.4, CX + 12.4, 0, G, 58, ZF, 0x8f887c);

// Forecourt: landing, then fourteen shallow treads widening to the car park.
const half = v => 10 + (v - 66) / 50 * 7, N = 14, T = 3.5, R = .165; addBox(b, CX - 13.5, CX + 13.5, 0, G - .01, ZF, 68, 0xa3947c);
for (let i = 0; i < N; i++) { const z0 = 68 + i * T, z1 = z0 + T, y = G - .01 - (i + 1) * R, w0 = half(z0), w1 = half(z1), c = CX - (z0 - 66) * .05;
  for (const [a, e, hex] of [[-1, -.52, 0x5c5c5b], [-.52, .46, 0xa49b8b], [.46, 1, 0x4e4f50]]) { const n = hex === 0xa49b8b ? 4 : 2; for (let k = 0; k < n; k++) { const s = a + (e - a) * k / n + .004, t = a + (e - a) * (k + 1) / n - .004; quad([c + s * w0, y, z0], [c + t * w0, y, z0], [c + t * w1, y, z1], [c + s * w1, y, z1], UP, jitter(b, hex, .1)); }
    quad([c + a * w1, y + .02, z1 - .5], [c + e * w1, y + .02, z1 - .5], [c + e * w1, y + .02, z1 - .08], [c + a * w1, y + .02, z1 - .08], UP, 0xb3ab9c); }
  quad([c - w1, y, z1], [c + w1, y, z1], [c + w1, y - R - .1, z1], [c - w1, y - R - .1, z1], [0, 0, 1], 0x7c766c);
  for (const s of BOTH) { quad([c + s * w0, 0, z0], [c + s * w1, 0, z1], [c + s * w1, y, z1], [c + s * w0, y, z0], [s, 0, 0], stone); }
  for (const s of [-.52, .46]) addBox(b, c + s * w0 - .25, c + s * w0 + .25, y - .3, y + .42, z0 + .1, z1 - .3, 0x8b8579); }
quad([CX - 2.4 - 17, 0, 117], [CX - 2.4 + 17, 0, 117], [CX - 2.4 + 17, G - .01 - N * R, 117], [CX - 2.4 - 17, G - .01 - N * R, 117], [0, 0, 1], stone);
// Palms on both sides of the wing.
for (const [x, z, h] of [[-49, 64, 5.6], [-53.5, 62.5, 6.4], [-59, 64, 6], [-64.5, 61, 5.4], [-12, 66.5, 5.8], [-6.5, 68, 5.2]]) { const g = G0 + 2; addPolyFrustum(b, { cx: x, cz: z, y0: g - .5, y1: g + h, r0: .3, r1: .2, sides: 6, hex: 0x6f604d });
  for (let i = 0; i < 11; i++) { const a = i * 2.4, up = i % 3, c = Math.cos(a), s = Math.sin(a), r = 1.9, q = (d, y, w) => [[x + c * d - s * w, g + h + y, z + s * d + c * w], [x + c * d + s * w, g + h + y, z + s * d - c * w]], m = q(r * .55, .35 + up * .28, .3), e = q(r, -.35 + up * .3, .04), o = q(0, 0, .06); quad(o[0], o[1], m[1], m[0], UP, jitter(b, 0x4d5a36, .15)); quad(m[0], m[1], e[1], e[0], UP, jitter(b, 0x5a6540, .15)); } }

// Clay terraces towards the sea in three steps, with stairs across them.
const L0 = [[-7, -64], [14, -52], [21, -39], [30, -42], [40, -39], [46, -28], [61, -25], [68, -17]], L1 = [[-15, -60], [-2, -46], [9, -33], [18, -28], [30, -24.5], [43, -21], [55, -19.5], [68.2, -14.5]], L2 = [[-23, -46], [-13, -37], [-4, -28], [6, -20], [18, -14.5], [32, -13], [50, -14], [68.4, -11.5]], L3 = [[-29, -31], [-18, -23.5], [-7, -16.5], [-6, -10], [12, -6], [30, -4], [50, -1.5], [68.5, -4]];
const lv = [-4.05, -3.1, -2.1]; [[L0, L1], [L1, L2], [L2, L3]].forEach(([p, q], j) => { for (let i = 0; i < 7; i++) { const y = lv[j], a = M(...p[i], y), c = M(...p[i + 1], y), d = M(...q[i + 1], y), e = M(...q[i], y); quad(a, c, d, e, UP, jitter(b, [0xb87d5c, 0xb27455, clay][j], .05));
    const lo = v => [v[0], j ? G + lv[j - 1] - .05 : 0, v[2]], out = M(p[i + 1][1] - p[i][1], -(p[i + 1][0] - p[i][0]), 0); quad(a, c, lo(c), lo(a), [out[0], 0, out[2]], shade(clay, .8)); if (j) { const m = (v, w) => v.map((t, k) => t + (w[k] - t) * .035); quad(a, c, m(c, d), m(a, e), UP, 0x5f4a40); a[1] = c[1] = y + G; } } });
{ const s = [[-23, -46], [-15, -60]].concat([[-7, -64]]); const a = M(-29, -31, lv[2]), c = M(-23, -46, lv[2]), d = M(-15, -60, lv[1]), e = M(-7, -64, lv[0]); for (const [p, q] of [[a, c], [c.map((v, k) => k === 1 ? G + lv[1] : v), d], [d.map((v, k) => k === 1 ? G + lv[0] : v), e]]) quad(p, q, [q[0], 0, q[2]], [p[0], 0, p[2]], [-1, 0, -1], shade(clay, .8)); }
{ const a = M(68, -17, lv[0]), c = M(68.5, -4, lv[2]); quad(a, c, [c[0], 0, c[2]], [a[0], 0, a[2]], [.7, 0, -.7], shade(clay, .8)); }
for (const [x, z, a] of [[-3, -37.5, 2.45], [13.5, -30.5, 2.3], [-3.5, -20.5, 2.4]]) for (let i = 0; i < 6; i++) { const c = Math.cos(a), s = Math.sin(a), k = (i - 2.5) * 1.5, o = (d, w) => [x + c * d - s * w, z + s * d + c * w], y = (z === -20.5 ? -2.95 : z === -37.5 ? -3.05 : -3.95) + i * .16; slabBox([o(k - .75, -1), o(k + .75, -1), o(k + .75, 1), o(k - .75, 1)], y - .6, y + .16, 0x66564d); }
handrail(b, [[...w3], [...w2], [...w1]].map(p => [p[0] * .985, p[1] + .35, p[2] * .985]), { rails: 2, step: 4.5 });
await finishModel(b, id, { quantum: .004, fine: .9 });
