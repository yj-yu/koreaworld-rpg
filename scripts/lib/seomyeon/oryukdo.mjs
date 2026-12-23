// Oryukdo Skywalk, Yongho-dong (2013): U shaped glass deck on blue steel girders over the sea cliff.
// Facts: glass floor about 15 m long made of 24 panels, opened October 2013
//   https://www.busan.go.kr/eng/bsnews01/798767
// Place, plaza outline and direction read by eye from an aerial view; girder, rails, kiosk and benches from the photo at
// english.visitkorea.or.kr vcontsId=220533 (reference only).
// Estimated: heights, sections, rock surface. y = 0 is the plaza, about 23 m above the sea in the game terrain.
import { createLeveled, GLASS, GLOW, addStrut, addBox, slab, walls, ribbon, tube } from '../leveled-kit.mjs';
import { blend, hash, mix } from './common.mjs';

const BLUE = 0x2a55a0, BLUE2 = 0x23478a, RAIL = 0xa9cdd2, PAVE = 0xc6c2b7, WOOD = 0x8a5f45;
const U = [.816, .578], P = (u, y, w) => [u * U[0] - w * U[1], y, u * U[1] + w * U[0]], xz = (u, w) => { const p = P(u, 0, w); return [p[0], p[2]]; };
export const PLAZA = [[-38, -32], [-30, -27], [-21, -21], [-11, -14], [-6.4, -9.7], [-2.8, -4.5], xz(.4, -2.9), xz(7.4, -2.9), xz(7.4, 2.9), xz(.4, 2.9), [-10.8, 1.6], [-28, -.4], [-39, -4.7]];

export function build() {
  const L = createLeveled({ glass: { rough: .1, metal: .2 }, emissive: [.78, .92, 1] }), { b, d } = L;
  const box = (B, u0, u1, y0, y1, w0, w1, hex, k = 0, top = true, low = true) => { const r = [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(p => xz(...p)); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, k)); if (top) slab(B, r, y1, hex, { bucket: k }); if (low) slab(B, r, y0, hex, { bucket: k, down: true }); };
  // Headland: bedded rock falling from the plaza edge to the sea, with grass on the ledges.
  const pts = []; PLAZA.forEach((p, i) => { const q = PLAZA[(i + 1) % PLAZA.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)); for (let k = 0; k < n; k++) pts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const n = pts.length, NV = 9, nor = pts.map((p, i) => { const a = pts[(i + n - 2) % n], c = pts[(i + 2) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
  const at = (i, j) => { const k = i % n, p = pts[k], m = nor[k], v = j / NV, o = j ? 1.2 + 8.5 * v ** 1.2 + (hash(k, j) - .5) * 1.9 + (j % 3 === 1 ? .8 : 0) : .25; return [p[0] + m[0] * o, -.25 - 19.5 * v + (j && j < NV ? (hash(j, k, 3) - .5) * 1.2 : 0), p[1] + m[1] * o]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < NV; j++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], c = k => { const h = hash(i, j, k); return j < 4 && hash(i >> 1, j, 7) < .45 - j * .06 ? blend(0x8a8a5c, 0x74643f, h) : blend(blend(0xa09483, 0x7c7266, h), 0x5f564b, j % 3 === 2 ? .3 : j === NV - 1 ? .5 : 0); };
    if (hash(i, j, 9) < .5) { b.pushTri(0, q[0], q[1], q[2], c(1)); b.pushTri(0, q[0], q[2], q[3], c(2)); } else { b.pushTri(0, q[0], q[1], q[3], c(1)); b.pushTri(0, q[1], q[2], q[3], c(2)); }
  }
  // Plaza paving with a stone kerb and rail along the open edges.
  slab(b, PLAZA, .06, PAVE); walls(PLAZA, e => e.bar(b, 0, e.len, -.5, .2, -.32, .1, 0xaea99d));
  for (let k = 1; k < 30; k++) { // paving joints across the plaza
    const x = -39 + k * 1.35, zs = []; PLAZA.forEach((p, i) => { const q = PLAZA[(i + 1) % PLAZA.length]; if ((p[0] - x) * (q[0] - x) < 0) zs.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }); zs.sort((a, c) => a - c);
    for (let m = 0; m + 1 < zs.length; m += 2) d.pushQuad(0, [x, .075, zs[m]], [x + .04, .075, zs[m]], [x + .04, .075, zs[m + 1]], [x, .075, zs[m + 1]], 0x9c978b, [0, 1, 0]);
  }
  const rail = (r, { h = 1.2, hex = 0x8fa9a4, y = .15 } = {}) => { for (let i = 0; i + 1 < r.length; i++) { const p = r[i], q = r[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 2)), g = (t, z) => [mix(p[0], q[0], t), z, mix(p[1], q[1], t)];
    ribbon(b, [g(0, y + h), g(1, y + h)], .08, hex); ribbon(b, [g(0, y + .2), g(1, y + .2)], .06, hex);
    for (let k = 0; k <= m; k++) addStrut(b, g(k / m, 0), g(k / m, y + h), .06, hex);
    for (let k = 0; k < m * 9; k++) ribbon(d, [g(k / m / 9, y + .2), g(k / m / 9, y + h)], .025, hex, { across: [.7, 0, .7] }); } };
  rail([...PLAZA.slice(1, 7), xz(7.3, -2.8)]); rail([xz(7.3, 2.8), ...PLAZA.slice(9, 12)]);
  // Entrance: kiosk with a brown hipped roof, timber benches, sign panel without lettering, lamps.
  { const K = (u, y, w) => P(u - 4.2, y, w + 2.6), kb = (B, u0, u1, y0, y1, w0, w1, hex, k = 0) => box(B, u0 - 4.2, u1 - 4.2, y0, y1, w0 + 2.6, w1 + 2.6, hex, k);
    kb(b, -1.4, 1.4, 0, 2.5, -1.2, 1.2, 0xc9c2b2); for (const [u0, u1, w0, w1] of [[-1, 1, -1.24, -1.2], [1.4, 1.44, -.8, .8]]) kb(b, u0, u1, 1, 2.1, w0, w1, 0x55707a, GLASS);
    const c = [[-2, -1.8], [2, -1.8], [2, 1.8], [-2, 1.8]]; for (let i = 0; i < 4; i++) { const [p, q] = [c[i], c[(i + 1) % 4]]; b.pushTri(0, K(p[0], 2.45, p[1]), K(0, 3.7, 0), K(q[0], 2.45, q[1]), i % 2 ? 0x8a4436 : 0x97503f); } }
  for (const [u, w] of [[1.8, -2.1], [4.4, -2.1], [1.8, 2.1], [4.4, 2.1], [-3.6, -4.6], [-7, -5.4]]) { box(b, u - 1, u + 1, .42, .52, w - .27, w + .27, WOOD); for (const s of [-.75, .75]) box(d, u + s - .06, u + s + .06, .05, .42, w - .22, w + .22, 0x555c60, 0, false, false); }
  for (const s of [-1, 1]) box(b, 6.9, 7.1, .05, 2.5, s * 2.55 - .1, s * 2.55 + .1, BLUE); box(b, 6.88, 7.12, 2.5, 3.1, -2.75, 2.75, BLUE2); box(b, 6.84, 6.88, 2.62, 2.98, -2.2, 2.2, 0xd2d5d2);
  for (const [x, z] of [[-14, -10], [-25, -17], [-24, -5], [-34, -20]]) { tube(b, [[x, 0, z], [x, 4.4, z]], .06, 0x59646a, { sides: 5 }); addBox(b, x - .3, x + .3, 4.35, 4.46, z - .16, z + .16, 0x59646a); addBox(b, x - .24, x + .24, 4.3, 4.35, z - .12, z + .12, 0xe6ece8, GLOW, { bottom: true }); }
  // Deck: two lanes and a cross lane, blue girders below, glass floor and rails.
  const A = 7.4, B0 = 22.6, W = 2.45, GAP = .62, H = .34, floor = (B, u0, u1, w0, w1, y, hex, k = 0) => B.pushQuad(k, P(u0, y, w0), P(u0, y, w1), P(u1, y, w1), P(u1, y, w0), hex, [0, 1, 0]);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 12; k++) { const u0 = A + k * (B0 - A - 1.9) / 12, u1 = A + (k + 1) * (B0 - A - 1.9) / 12; floor(b, u0 + .03, u1 - .03, s * GAP, s * W, H, blend(0x86b4bb, 0xa9cacb, hash(k, s + 3)), GLASS); for (const u of [u0]) box(b, u - .05, u + .05, H - .3, H - .02, Math.min(s * GAP, s * W), Math.max(s * GAP, s * W), BLUE2, 0, false); floor(d, u0 - .03, u0 + .03, s * GAP, s * W, H + .01, 0xc7d2d2); }
    box(b, A - 1.4, B0, H - 1.5, H + .1, s > 0 ? W : -W - .3, s > 0 ? W + .3 : -W, BLUE); box(b, A, B0 - 1.9, H - .7, H + .1, s > 0 ? GAP - .14 : -GAP, s > 0 ? GAP : -GAP + .14, BLUE);
    box(b, A - 1.4, B0 + .02, H - 1.52, H - 1.4, s > 0 ? W - .12 : -W - .42, s > 0 ? W + .42 : -W + .12, BLUE2);
    for (let u = A; u < B0; u += 1.9) box(d, u - .03, u + .03, H - 1.4, H + .05, s > 0 ? W + .3 : -W - .4, s > 0 ? W + .4 : -W - .3, BLUE2, 0, false, false);
    box(b, 9.2, 11.6, H - 4.4, H - 1.5, s * 1.9 - .45, s * 1.9 + .45, BLUE); addStrut(b, P(11.2, H - 4, s * 1.9), P(14.6, H - 1.4, s * 2.3), .3, BLUE);
  }
  for (let k = 0; k < 3; k++) floor(b, B0 - 1.87, B0 - .05, -W + k * W * 2 / 3 + .03, -W + (k + 1) * W * 2 / 3 - .03, H, 0x97c0c4, GLASS);
  box(b, B0, B0 + .3, H - 1.5, H + .1, -W - .3, W + .3, BLUE); box(b, B0 - 2, B0 - 1.88, H - .7, H + .1, -GAP, GAP, BLUE); box(b, 6, A, -.2, H - .02, -2.75, 2.75, 0xbab5a9); box(b, 7.2, 12.4, -9, H - 4.4, -2.9, 2.9, 0x8f8779);
  // Glass panels in pale blue frames around the outside and round the opening.
  const outer = [[A, -W - .15], [B0 + .15, -W - .15], [B0 + .15, W + .15], [A, W + .15]], inner = [[A, -GAP], [B0 - 1.94, -GAP], [B0 - 1.94, GAP], [A, GAP]];
  for (const [line, close] of [[outer, false], [inner, true]]) for (let i = 0; i < line.length - (close ? 0 : 1); i++) {
    const p = line[i], q = line[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 1.27)), g = (t, y) => P(mix(p[0], q[0], t), H + y, mix(p[1], q[1], t));
    b.pushQuad(GLASS, g(0, .18), g(0, 1.18), g(1, 1.18), g(1, .18), 0x9cc4ca); ribbon(b, [g(0, 1.32), g(1, 1.32)], .09, RAIL); ribbon(b, [g(0, .16), g(1, .16)], .05, RAIL); ribbon(d, [g(0, .75), g(1, .75)], .03, RAIL);
    for (let k = 0; k <= m; k++) addStrut(b, g(k / m, .05), g(k / m, 1.34), .055, RAIL);
    if (!close) ribbon(b, [g(0, -.03).map((v, c) => v + (i === 1 ? [U[0], 0, U[1]][c] * .16 : (i ? 1 : -1) * [-U[1], 0, U[0]][c] * .16)), g(1, -.03).map((v, c) => v + (i === 1 ? [U[0], 0, U[1]][c] * .16 : (i ? 1 : -1) * [-U[1], 0, U[0]][c] * .16))], .05, 0xd2e4ea, { bucket: GLOW });
  }
  return L;
}
