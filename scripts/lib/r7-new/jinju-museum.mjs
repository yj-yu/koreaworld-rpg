// Jinju National Museum (1984) inside Jinju fortress: a stepped square tiled roof over blue-grey stone walls.
// Roof rings, breaks and flat-roofed wings read off an aerial view; eaves, entrance and stone read off public tourism
// photographs. Estimated: all heights, the wall lines hidden under the eaves, the north, west and south faces.
import { addBox, createLeveled, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { group, plane, box4, lamp } from './parts.mjs';
import { tone, boxPts } from './hanok.mjs';

const F = { x: 0, z: 0, ry: .28 };
export const SITE = { lat: 35.18892, lon: 128.07687, near: 1300, dem: 48.6, name: '국립진주박물관', nameEn: 'Jinju National Museum', gu: '경남 진주시',
  notes: 'Roof rings, their breaks and the flat wings follow an aerial view; the entrance side, deep stepped eaves and stone walls were compared with public tourism photographs. Heights, wall lines under the eaves and the rear faces are estimated.',
  note: '진주성 안 국립진주박물관의 층층이 겹친 기와지붕과 깊은 처마, 푸른 회색 돌벽, 동쪽 마당 쪽 넓은 현관 지붕을 옮겼습니다.' };
export const POLY = [[-60.8, -16.5], [-23, -16.5], [-23, -39.5], [-10.4, -39.5], [-10.4, -43.5], [21, -43.5], [28, -30], [37, -26], [37, 9], [25.5, 25], [-15.5, 29], [-15.5, 16], [-22, 4], [-60.8, 4]].map(p => { const c = Math.cos(F.ry), s = Math.sin(F.ry); return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c].map(v => +v.toFixed(1)); });

const TI = 0x474b51, TI2 = 0x595e64, MORT = 0xd3d3ce, CAP = 0x74797d, CONC = 0xc2c2bd, ST = 0x7f8386, ST2 = 0x64686b, PL = 0xdcd9d0, FLAT = 0xa39b8e, COP = 0xc9c7c0;
// outline boxes [u0, u1, v0, v1] and heights
const B0 = [-20.3, 24.5, -28.4, 14.7], B1 = [-16.6, 18.4, -24, 10.2], B2 = [-13.1, 14.9, -20.9, 7.6], B3 = [-7, 6, -10.8, 2.2], Y0 = 7, Y1 = 8.3, Y2 = 9.5, Y3 = 13, TOP = 15;
const side = (k, B, s, y) => k === 0 ? [s, y, B[3]] : k === 1 ? [B[1], y, s] : k === 2 ? [s, y, B[2]] : [B[0], y, s];
const ends = (k, B) => k % 2 ? [B[2], B[3]] : [B[0], B[1]];
const mix = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
const OUT = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
const nrm = (a, b, c) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) n = n.map(x => -x); const l = Math.hypot(...n) || 1; return n.map(x => x / l); };

/** Tiled slope a-b (eave) to d-c (top), rolled tile rows running straight up, cut at the hips. */
function slope(L, a, b, c, d, { gap = .9, hex = TI } = {}) {
  const n = nrm(a, b, c), len = Math.hypot(b[0] - a[0], b[2] - a[2]), e = [(b[0] - a[0]) / len, (b[2] - a[2]) / len], S = p => (p[0] - a[0]) * e[0] + (p[2] - a[2]) * e[1];
  L.b.pushQuad(0, a, b, c, d, hex, n);
  const sc = S(c), sd = S(d), foot = mix(a, b, Math.max(0, Math.min(1, sd / len))), rise = d.map((x, i) => x - foot[i]), m = Math.floor(len / gap), h = sd < 0 ? d.map((x, i) => x - a[i] - e0(i) * sd) : rise;
  function e0(i) { return i === 0 ? e[0] : i === 2 ? e[1] : 0; }
  for (let i = 0; i <= m; i++) { const s = (len - m * gap) / 2 + i * gap, t1 = Math.min(1, sd > .01 ? s / sd : 1, sc < len - .01 ? (len - s) / (len - sc) : 1); if (t1 < .06) continue;
    const p = (w, t, u) => [0, 1, 2].map(j => a[j] + e0(j) * (s + w) + (b[1] - a[1]) * (j === 1) * s / len + h[j] * t + n[j] * u), w = gap * .16;
    L.d.pushQuad(0, p(-w, 0, .012), p(w, 0, .07), p(w, t1, .07), p(-w, t1, .012), TI2, n); }
}
/** Ridge: pale mortar sides with a tile cap. */
function ridge(L, p, q, h = .34, w = .2) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = -(q[2] - p[2]) / l * w, nz = (q[0] - p[0]) / l * w, g = (r, k, y) => [r[0] + nx * k, r[1] + y, r[2] + nz * k];
  for (const k of [-1, 1]) L.b.pushQuad(0, g(p, k, -.12), g(q, k, -.12), g(q, k, h), g(p, k, h), MORT, [nx * k / w, 0, nz * k / w]);
  L.b.pushQuad(0, g(p, -1.2, h), g(q, -1.2, h), g(q, 1.2, h), g(p, 1.2, h), CAP, [0, 1, 0]);
  L.d.pushQuad(0, g(p, -.45, h + .1), g(q, -.45, h + .1), g(q, .45, h + .1), g(p, .45, h + .1), TI, [0, 1, 0]);
  const c = [q[0] - p[0], 0, q[2] - p[2]]; for (const [r, k] of [[p, -1], [q, 1]]) L.b.pushQuad(0, g(r, -1, -.12), g(r, 1, -.12), g(r, 1, h), g(r, -1, h), MORT, c.map(x => x * k));
}
/** Raised strip of roof on side k with its ridge from s0 to s1; h0/h1 tell whether the end runs into a corner hip. */
function lap(L, k, Bo, Bi, yo, yi, dh, s0, s1, h0, h1) {
  const [o0, o1] = ends(k, Bo), [i0, i1] = ends(k, Bi), y = yi + dh, a = side(k, Bo, h0 ? o0 : s0 - .5, yo + .06), b = side(k, Bo, h1 ? o1 : s1 + .5, yo + .06), c = side(k, Bi, h1 ? i1 : s1, y), d = side(k, Bi, h0 ? i0 : s0, y);
  slope(L, a, b, c, d); ridge(L, d, c);
  const back = p => { const q = [...p]; q[1] = yi - .1; return q; }, inn = OUT[k].map(x => -x);
  L.b.pushQuad(0, back(d), back(c), c, d, MORT, inn);
  if (!h0) { L.b.pushTri(0, a, d, back(d), TI, k % 2 ? [0, 0, -1] : [-1, 0, 0]); ridge(L, a, d, .2, .15); }
  if (!h1) { L.b.pushTri(0, b, c, back(c), TI, k % 2 ? [0, 0, 1] : [1, 0, 0]); ridge(L, b, c, .2, .15); }
}
/** Rough stone on a wall plane: a base tone and scattered blocks. */
function stones(L, e, y0, y1, rng, base = ST) {
  e.quad(L.b, 0, e.len, y0, y1, 0, base);
  for (let y = Math.max(y0, -.6), r = 0; y < y1 - .3; y += .62, r++) for (let s = (r % 2) * .7 + rng() * .5; s < e.len - .5; s += 1.95 + rng() * 1.6) { const w = Math.min(.8 + rng() * .9, e.len - s - .05); if (w > .3) e.quad(L.d, s, s + w, y + .04, Math.min(y1 - .02, y + .58), .02, tone(base, .84 + rng() * .32)); }
}
/** Flat-roofed stone block with pale coping. */
function block(L, u0, u1, v0, v1, h, rng, { roof = FLAT, skip = [], hex = ST } = {}) {
  box4(u0, u1, v0, v1).forEach((e, k) => { if (skip.includes(k)) return; stones(L, e, -4, h, rng, hex); });
  for (const [a, b, c, d] of [[u0, u1, v1 - .4, v1], [u0, u1, v0, v0 + .4], [u0, u0 + .4, v0, v1], [u1 - .4, u1, v0, v1]]) addBox(L.b, a - .05, b + .05, h, h + .35, c - .05, d + .05, COP);
  L.b.pushQuad(0, [u0, h + .04, v1], [u1, h + .04, v1], [u1, h + .04, v0], [u0, h + .04, v0], roof, [0, 1, 0]);
}
/** Stepped concrete ribs under the eave, from the wall line out to the tile edge. */
function eave(L, B, y, n, step, rise) {
  for (let i = 0; i < n; i++) { const o = step * i + .15, C = [B[0] + o, B[1] - o, B[2] + o, B[3] - o], y1 = y - .12 - i * rise, hex = tone(CONC, 1.05 - i * .06);
    box4(...C).forEach((e, k) => { e.quad(L.b, 0, e.len, y1 - rise, y1, 0, hex); const j = o + step, D = [B[0] + j, B[1] - j, B[2] + j, B[3] - j], [p0, p1] = ends(k, C), [q0, q1] = ends(k, D); L.b.pushQuad(0, side(k, C, p0, y1 - rise), side(k, C, p1, y1 - rise), side(k, D, q1, y1 - rise), side(k, D, q0, y1 - rise), tone(hex, .8), [0, -1, 0]); }); }
  box4(...B).forEach(e => { e.quad(L.b, 0, e.len, y - .3, y + .06, .02, TI2); });
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, glass: { color: 0x33424a, rough: .2, metal: .2 }, emissive: [1, .82, .52] }), { b, d } = L, rng = mulberry32(1984);
  group(L, F.x, F.z, F.ry, () => {
    // main slopes: eave to ring 2, ring 2 to ring 3
    for (let k = 0; k < 4; k++) for (const [P, Q, y, z] of [[B0, B2, Y0, Y2], [B2, B3, Y2 - .25, Y3]]) { const [p0, p1] = ends(k, P), [q0, q1] = ends(k, Q); slope(L, side(k, P, p0, y), side(k, P, p1, y), side(k, Q, q1, z), side(k, Q, q0, z)); }
    // raised corner strips with their pale ridges, broken where the aerial view shows them
    const lo = [[0, -16.6, -.7, 1, 0], [0, 5.6, 18.4, 0, 1], [1, -24, -10.7, 1, 0], [1, .6, 10.2, 0, 1], [2, -16.6, -7, 1, 0], [2, 10.3, 18.4, 0, 1], [3, -24, -8.8, 1, 0], [3, 1.6, 10.2, 0, 1]];
    for (const [k, s0, s1, a, c] of lo) lap(L, k, B0, B1, Y0, Y1, .75, s0, s1, a, c);
    const m1 = B1.map((v, i) => v + (B2[i] - v) * .15), hi = [[0, -13.1, 4.6, 1, 0], [0, 9, 14.9, 0, 1], [1, -20.9, -.2, 1, 0], [1, 4, 7.6, 0, 1], [2, -8.8, 14.9, 0, 1], [3, -14.5, 7.6, 0, 1]];
    for (const [k, s0, s1, a, c] of hi) lap(L, k, m1, B2, Y1 + .2, Y2, .5, s0, s1, a, c);
    // hips
    const cor = (B, i, y) => [B[i % 3 ? 1 : 0], y, B[i < 2 ? 2 : 3]];
    for (let i = 0; i < 4; i++) { ridge(L, cor(B0, i, Y0), cor(B1, i, Y1 + .75), .3); ridge(L, cor(B2, i, Y2), cor(B3, i, Y3), .3); }
    for (let k = 0; k < 4; k++) { const [q0, q1] = ends(k, B3); ridge(L, side(k, B3, q0, Y3), side(k, B3, q1, Y3), .55, .22); }
    // the lantern: four corner roofs parted by a glazed cross
    const cx = (B3[0] + B3[1]) / 2, cz = (B3[2] + B3[3]) / 2, H = 6.1, g = 1.1, P = (x, y, z) => [cx + x, y, cz + z];
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const c = P(i * H, Y3 + .3, j * H), t = P(i * g, TOP, j * g), p = P(i * g, Y3 + .3, j * H), q = P(i * H, Y3 + .3, j * g);
      b.pushTri(0, c, p, t, TI, nrm(c, p, t)); b.pushTri(0, c, q, t, TI2, nrm(c, q, t)); ridge(L, c, t, .24, .16); ridge(L, p, t, .24, .14); ridge(L, q, t, .24, .14); }
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = [z, x], a = P(x * H + w[0] * g, Y3 + .3, z * H + w[1] * g), c = P(x * H - w[0] * g, Y3 + .3, z * H - w[1] * g), e = P(x * g - w[0] * g, TOP - .35, z * g - w[1] * g), f = P(x * g + w[0] * g, TOP - .35, z * g + w[1] * g); b.pushQuad(GLASS, a, c, e, f, 0x33424a, nrm(a, c, e)); }
    addBox(b, cx - g, cx + g, TOP - .35, TOP + .1, cz - g, cz + g, 0xc7d3d4);
    // eave ribs, plaster band, stone below
    eave(L, B0, Y0, 5, .95, .3);
    const W = [B0[0] + 5, B0[1] - 5, B0[2] + 5, B0[3] - 5];
    box4(...W).forEach(e => { e.quad(b, 0, e.len, 3.4, Y0 - 1.4, 0, PL); stones(L, e, -4, 3.5, rng); });
    // entrance: broad hipped canopy on stone piers in front of a lit glass wall
    const K = [15, 30, -14.2, 6.2], KT = [19, 21.5, -9.5, 1.5], ky = 4.3;
    for (const k of [0, 1, 2]) { const [p0, p1] = ends(k, K), [q0, q1] = ends(k, KT); slope(L, side(k, K, p0, ky), side(k, K, p1, ky), side(k, KT, q1, 7.1), side(k, KT, q0, 7.1)); }
    b.pushQuad(0, [KT[0], 7.1, KT[2]], [KT[0], 7.1, KT[3]], [KT[1], 7.1, KT[3]], [KT[1], 7.1, KT[2]], TI, [0, 1, 0]);
    ridge(L, [30, ky, 6.2], [21.5, 7.1, 1.5], .24); ridge(L, [30, ky, -14.2], [21.5, 7.1, -9.5], .24); ridge(L, [21.5, 7.1, 1.5], [21.5, 7.1, -9.5], .3);
    eave(L, K, ky, 2, .7, .3); b.pushQuad(0, [16, 3.65, 5], [28.7, 3.65, 5], [28.7, 3.65, -13], [16, 3.65, -13], CONC, [0, -1, 0]);
    const g0 = plane([21.6, 5], [21.6, -13]); g0.quad(b, 0, g0.len, .1, 3.6, 0, 0xf0dcae, GLOW); for (let s = 0; s <= g0.len + .01; s += g0.len / 12) g0.bar(b, Math.max(0, s - .07), Math.min(g0.len, s + .07), 0, 3.6, 0, .12, 0x4a4038); g0.bar(b, 0, g0.len, 2.45, 2.6, 0, .1, 0x4a4038); g0.bar(d, 0, g0.len, .1, .3, 0, .1, 0x4a4038); for (let s = .75; s < g0.len; s += 1.5) g0.quad(d, s - .03, s + .03, .1, 2.5, .03, 0x5b4f45);
    for (const v of [-11.6, -4, 3.6]) { addBox(b, 27, 28.1, -.2, 3.7, v - .6, v + .6, ST2); }
    // forecourt with its broad steps
    const FL = 0xaaa396; b.pushQuad(0, [16, .1, 9], [34, .1, 9], [34, .1, -17], [16, .1, -17], FL, [0, 1, 0]);
    for (let i = 0; i < 6; i++) { addBox(b, 34 + i * .4, 34.4 + i * .4, -4, .1 - (i + 1) * .19, -14, 6, i % 2 ? 0x8f8d86 : 0xa3a098); }
    for (const v of [-14.4, 6.4]) addBox(b, 33.6, 36.6, -4, .5, v - .4, v + .4, ST);
    for (const v of [-8, -1]) addBox(b, 34, 36.4, -3, .35, v - .15, v + .15, ST2);
    stones(L, plane([34, 9], [34, 6.8]), -4, .5, rng); stones(L, plane([34, -14.8], [34, -17]), -4, .5, rng);
    for (let v = -16; v < 9; v += 2) d.pushQuad(0, [22, .106, v], [34, .106, v], [34, .106, v + .05], [22, .106, v + .05], 0x89847a, [0, 1, 0]); for (let u = 23; u < 34; u += 2) d.pushQuad(0, [u, .107, 9], [u + .05, .107, 9], [u + .05, .107, -17], [u, .107, -17], 0x89847a, [0, 1, 0]);
    // stone block with the lower door to the right, a sunken green court wall, and the block to the left
    block(L, 17, 26.5, -26.5, -17, 4.4, rng); { const e = plane([26.5, -18], [26.5, -25.5]); e.quad(b, 1.6, 5.8, -.6, 1.9, .03, 0xe8cf9c, GLOW); for (const s of [1.6, 3, 4.4, 5.65]) e.bar(b, s, s + .15, -.6, 1.9, 0, .1, 0x4a3b30); e.bar(b, 1.4, 6, 1.9, 2.2, 0, .14, CONC); }
    b.pushQuad(0, [26.5, -.7, -17.6], [33.5, -.7, -17.6], [33.5, -.7, -27.5], [26.5, -.7, -27.5], 0x5f8a62, [0, 1, 0]);
    for (const [p, q] of [[[34, -17], [34, -28]], [[34, -28], [26.5, -28]], [[34, -17], [28, -17]]]) { const u0 = Math.min(p[0], q[0]) - .25, u1 = Math.max(p[0], q[0]) + .25, v0 = Math.min(p[1], q[1]) - .25, v1 = Math.max(p[1], q[1]) + .25; box4(u0, u1, v0, v1).forEach(e => stones(L, e, -4, .5, rng, ST2)); addBox(b, u0 - .04, u1 + .04, .5, .6, v0 - .04, v1 + .04, COP); }
    block(L, 17, 25, 8, 13, 3.8, rng);
    // flat-roofed wings: north steps, west gallery, south
    block(L, -9.4, 20, -42.5, -35.5, 3.4, rng, { skip: [0] }); block(L, -9.4, 17.5, -36.5, -31, 4.6, rng); block(L, -9.4, 15, -31.5, -23, 5.4, rng, { skip: [0] }); block(L, -22, -9.4, -38.5, -23, 4.2, rng, { skip: [0] });
    block(L, -59.8, -27.5, -15.6, 3, 6, rng); block(L, -27.5, -15, -13, 2.4, 5, rng, { roof: 0xcfcdc6 });
    for (const u of [-48, -37]) { addBox(b, u - 1.7, u + 1.7, 6, 6.55, -8.4, -5.4, COP); b.pushQuad(GLASS, [u - 1.4, 6.57, -5.7], [u + 1.4, 6.57, -5.7], [u + 1.4, 6.57, -8.1], [u - 1.4, 6.57, -8.1], 0x5b6d74, [0, 1, 0]); }
    { const e = plane([-59.8, 3], [-27.5, 3]); for (let s = 3; s < 30; s += 5) { e.quad(b, s, s + 1.1, 1.2, 4.6, .04, 0x35434a, GLASS); e.bar(d, s - .12, s + 1.22, 4.6, 4.8, 0, .12, CONC); } }
    block(L, -14.5, -2.5, 9, 28, 5, rng); block(L, 2.5, 9, 9, 23.5, 3.9, rng); block(L, 10.5, 24, 14, 23, 3.2, rng, { roof: 0xc4c4bf });
    for (const [u, v] of [[32.8, 8], [32.8, -16]]) lamp(L, u, v, 3.4, .1);
  });
  return L;
}
export const COLL = () => [[-15.3, 21.6, -23.4, 9.7, 6], [17, 26.5, -26.5, -17, 4.4], [17, 25, 8, 13, 3.8], [-9.4, 20, -42.5, -23, 3.6], [-22, -9.4, -38.5, -23, 4.2], [-59.8, -15, -15.6, 3, 5.5], [-14.5, -2.5, 9, 28, 5], [2.5, 9, 9, 23.5, 3.9], [10.5, 24, 14, 23, 3.2], ...[-11.6, -4, 3.6].map(v => [27, 28.1, v - .6, v + .6, 3.7]), [21.6, 34, -17, 9, .1]].map(([a, c, u, v, h]) => ({ pts: boxPts(F, a, c, u, v), h }));
