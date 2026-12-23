// Nari basin, Ulleungdo: a shingle house and a thatch house of the log frame kind, with a rest shelter and yard.
// Published (https://encykorea.aks.ac.kr/Article/E0040439): shingle house one row deep, cattle shed, kitchen gap and
// three rooms in log frame, an outer wind and snow screen (udegi) all round, split maple shingles; the thatch house has
// silver grass, an outbuilding and a separate privy. Estimated: all sizes, screens, yard, shelter and the exact spot.
import { createLeveled, addBox, addPolyFrustum, addStrut, addBlob, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, plate, lamp, hash, mix } from './common.mjs';

const LOG = 0x7a644e, LOG2 = 0x5f4d3c, MUD = 0xa58c6d, REED = 0x9b8d70, REED2 = 0x7e7158, THATCH = 0x8e826a, SH = [0x7c7468, 0x8a8275, 0x6d665c, 0x948a7a], STONE = [0x77756f, 0x8b8981, 0x65635f], EARTH = 0x9b8b72, DARK = 0x37302a;
const log = (b, p, q, r, hex = LOG) => addStrut(b, p, q, r, hex);

/** Low wall of piled round stones. */
function stones(b, pts, h, seed, w = .5) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.12);
    for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { const t = (k + (r ? .9 : .5)) / n; if (t > 1) continue; const s = hash(i * 31 + k, r, seed); addBlob(b, { x: x0 + (x1 - x0) * t, y: (r ? .72 : .22) * h, z: z0 + (z1 - z0) * t, rx: .66, ry: h * .42, rz: w * (r ? .75 : 1), hex: STONE[Math.floor(s * 3)], jit: .2, sub: 0, seed: seed + k * 7 + r, flattenBottom: 1 }); }
  }
}
/** Woven grass screen between posts. Doors are gaps: [from, to]. */
function screen(L, e, y1, gaps = []) {
  const { b, d } = L, cuts = [0, ...gaps.flat(), e.len];
  for (let k = 0; k < cuts.length; k += 2) {
    const [a, c] = [cuts[k], cuts[k + 1]], n = Math.max(1, Math.round((c - a) / 1.15));
    for (let i = 0; i < n; i++) e.quad(b, a + (c - a) * i / n, a + (c - a) * (i + 1) / n, -1.2, y1, 0, mix(REED, REED2, hash(i, k, e.len) * .75));
    for (const y of [.55, 1.35]) e.bar(d, a, c, y, y + .06, 0, .06, LOG2);
    for (let s = a + .12; s < c; s += .32) e.quad(d, s, s + .035, 0, y1, .015, hash(s * 9) > .5 ? 0xb5a57f : 0x786a4c);
    for (let i = 0; i <= n; i += 2) e.quad(b, Math.max(0, a + (c - a) * i / n - .05), Math.min(e.len, a + (c - a) * i / n + .05), -.8, y1, .04, LOG2);
  }
  for (const [a, c] of gaps) { e.quad(b, a, c, 1.75, y1, 0, REED2); for (const s of [a - .06, c - .06]) e.bar(b, s, s + .12, 0, 1.8, -.1, .06, LOG2); }
}
/** Log frame core seen through the doorways: logs with mud between, small paper doors. */
function core(L, x0, x1, z0, z1, h, doors) {
  const { b, d } = L;
  addBox(b, x0, x1, 0, .3, z0, z1, 0x8d8574); addBox(b, x0 + .1, x1 - .1, .3, h, z0 + .1, z1 - .1, MUD, 0, { bottom: false });
  for (let y = .45; y < h; y += .34) for (const z of [z0 + .1, z1 - .1]) log(d, [x0 - .15, y, z], [x1 + .15, y, z], .12, hash(y) > .5 ? LOG : LOG2);
  for (const s of doors) { b.pushQuad(GLOW, [s, .55, z1 + .05], [s, 1.75, z1 + .05], [s + .75, 1.75, z1 + .05], [s + .75, .55, z1 + .05], 0xb3a88c, [0, 0, 1]); for (const q of [-.05, .35, .72]) b.pushQuad(0, [s + q, .5, z1 + .07], [s + q, 1.8, z1 + .07], [s + q + .07, 1.8, z1 + .07], [s + q + .07, .5, z1 + .07], LOG2, [0, 0, 1]); for (const y of [.5, .95, 1.35, 1.75]) b.pushQuad(0, [s - .05, y, z1 + .075], [s - .05, y + .05, z1 + .075], [s + .8, y + .05, z1 + .075], [s + .8, y, z1 + .075], LOG2, [0, 0, 1]); }
}
/** Gabled roof of split boards laid in courses, held by poles and stones. */
function shingles(L, X, Z, y0, y1, rows, cols, seed) {
  const { b, d } = L, n = Math.hypot(Z, y1 - y0), ny = Z / n, nz = (y1 - y0) / n;
  for (const s of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows + .05, za = s * Z * (1 - t0), ya = y0 + (y1 - y0) * t0 + .11, zb = s * Z * (1 - Math.min(1, t1)), yb = y0 + (y1 - y0) * Math.min(1, t1) + .02;
      for (let c = 0; c < cols; c++) { // each course is split into boards of uneven width, tone and length
        const j = (k) => (k && k < cols ? (hash(k, r, seed) - .5) * .5 : 0), xa = -X + 2 * X * (c + j(c)) / cols, xb = -X + 2 * X * (c + 1 + j(c + 1)) / cols, o = (hash(c, r, seed + 3) - .3) * .14, hex = SH[Math.floor(hash(c, r, seed + 9) * 4)];
        const zo = za + s * o, yo = ya - o * (y1 - y0) / Z + hash(c, r, 4) * .03;
        b.pushQuad(0, [xa, yo, zo], [xb, yo, zo], [xb, yb, zb], [xa, yb, zb], hex, [0, ny, nz * s]);
        (r ? d : b).pushQuad(0, [xa, yo, zo], [xb, yo, zo], [xb, yo - .09, zo], [xa, yo - .09, zo], 0x4d463d, [0, 0, s]);
      }
    }
    // Under face, so the eave is not see-through.
    b.pushQuad(0, [-X, y0 - .04, s * Z], [X, y0 - .04, s * Z], [X, y1 - .06, 0], [-X, y1 - .06, 0], LOG2, [0, -ny, -nz * s]);
    for (const t of [.2, .55, .86]) { const y = y0 + (y1 - y0) * t + .2, z = s * Z * (1 - t); log(b, [-X + .15, y, z], [X - .15, y, z], .06, LOG2); for (let k = 0; k < 6; k++) addBlob(d, { x: -X + (k + .3 + hash(k, t * 9, seed) * .5) * X / 3, y: y + .05, z: z + s * -.16, rx: .19, ry: .13, rz: .15, hex: STONE[k % 3], jit: .2, sub: 0, seed: k + seed, flattenBottom: 1 }); }
  }
  log(b, [-X, y1 + .1, 0], [X, y1 + .1, 0], .13, LOG2);
  for (const x of [-X + .55, X - .55]) { const g = x > 0 ? 1 : -1; b.pushTri(0, [x, y0, -Z + .6], [x, y1 - .1, 0], [x, y0, Z - .6], REED2, [g, 0, 0]); for (const s of [1, -1]) log(b, [g * X, y0 + .02, s * Z], [g * X, y1, 0], .07, LOG); }
}
/** Hipped thatch roof with a round shoulder and a rope net. */
function thatch(L, X, Z, y0, y1, seed, ropes = 9) {
  const { b, d } = L, R = X - Z * .8, ring = (t) => { const k = Math.cos(t * 1.3), z = Z * k, y = y0 + (y1 - y0) * Math.sin(t * 1.3) / Math.sin(1.3), rx = R + (X - R) * k; return { rx, z, y }; };
  const pt = (t, a) => { const { rx, z, y } = ring(t), c = Math.cos(a), s = Math.sin(a), p = 2 / 3.4, f = v => Math.sign(v) * Math.abs(v) ** p; return [rx * f(c), y, z * f(s)]; };
  const N = 24, M = 4, at = [], ix = [], col = [], nor = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, p = pt(j / M, a); at.push(p); const q = pt(Math.min(1, j / M + .01), a), u = pt(j / M, a + .02), v = pt(j / M, a - .02), A = q.map((x, k) => x - p[k]), B = u.map((x, k) => x - v[k]); let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; if (n[1] < 0) n = n.map(x => -x); nor.push(j === M ? [0, 1, 0] : n); const m = mix(THATCH, hash(i, j, seed) > .5 ? 0xa3967a : 0x766b54, hash(j, i, seed) * .7); col.push([m >> 16 & 255, m >> 8 & 255, m & 255].map(c => (c / 255) ** 2.2)); if (j < M) { const e = (i + 1) % N; ix.push(j * N + i, (j + 1) * N + i, (j + 1) * N + e, j * N + i, (j + 1) * N + e, j * N + e); } }
  b.pushIndexedMesh(0, at, nor, col, ix);
  const cap = Array.from({ length: N }, (_, i) => pt(1, i / N * 2 * Math.PI)); for (let i = 0; i < N; i++) b.pushTri(0, [0, y1 + .03, 0], cap[i], cap[(i + 1) % N], THATCH, [0, 1, 0]);
  const eave = Array.from({ length: N }, (_, i) => pt(0, i / N * 2 * Math.PI)); // cut thatch edge and under face
  for (let i = 0; i < N; i++) { const p = eave[i], q = eave[(i + 1) % N], lo = v => [v[0] * .97, y0 - .28, v[2] * .95]; b.pushQuad(0, p, q, lo(q), lo(p), i % 2 ? 0x877855 : 0x75684a, [p[0] / X, 0, p[2] / Z]); b.pushTri(0, lo(p), lo(q), [0, y0 - .1, 0], 0x5d513c, [0, -1, 0]); }
  for (let k = 0; k <= ropes; k++) { const x = -R + 2 * R * k / ropes, a = []; for (const s of [1, -1]) { const l = []; for (let j = 0; j <= 5; j++) { const { rx, z, y } = ring(j / 5), xx = Math.min(1, Math.abs(x) / rx); l.push([x, y + .035, s * z * (1 - xx ** 3.4) ** (1 / 3.4) + s * .02]); } a.push(s > 0 ? l : l.reverse()); } ribbon(k % 2 ? d : b, a.flat(), .06, 0x5f543e, { across: [1, 0, 0] }); }
  for (const t of [.18, .45, .72]) ribbon(b, Array.from({ length: N + 1 }, (_, i) => { const p = pt(t, i / N * 2 * Math.PI); return [p[0] * 1.004, p[1] + .04, p[2] * 1.004]; }), .07, 0x5f543e);
}
function chimney(b, x, z, h) { addPolyFrustum(b, { cx: x, cz: z, y0: -.6, y1: h, r0: .2, r1: .15, sides: 7, hex: LOG2 }); addPolyFrustum(b, { cx: x, cz: z, y0: -.6, y1: .5, r0: .5, r1: .32, sides: 7, hex: 0x7d7a73 }); }

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, emissive: [1, .8, .52], seed: 13 }), { b, d } = L;
  // Shingle house: 13.6 x 6.4 m over the screens, doors to the south.
  place(L, { x: -7.5, z: -7.5, ry: .18 }, () => {
    plate(b, -7, 7, -1.6, .02, -3.4, 3.4, EARTH, false);
    core(L, -5.6, -3.3, -1.7, 1.7, 2.1, []); core(L, -1.3, 5.6, -1.7, 1.7, 2.1, [-.7, 1.7, 4]);
    for (const [e, g] of [[south(-6.6, 6.6, 3), [[4.0, 5.5], [8.6, 9.8]]], [north(-6.6, 6.6, -3), [[7.6, 8.8]]], [east(-3, 3, 6.6), []], [west(-3, 3, -6.6), [[2.2, 3.6]]]]) screen(L, e, 2.45, g);
    for (const x of [-6.6, -2.6, -1.1, 2, 6.6]) for (const z of [-3, 3]) log(b, [x, -.8, z], [x, 2.5, z], .1, LOG);
    // Kitchen hearth with two iron pots.
    addBox(b, -3, -1.5, 0, .6, -1.5, -.3, 0x7f6d58); for (const x of [-2.6, -1.9]) addPolyFrustum(d, { cx: x, cz: -.9, y0: .6, y1: .78, r0: .3, r1: .22, sides: 8, hex: 0x2f3234 });
    shingles(L, 7.4, 4.1, 2.35, 4.75, 7, 22, 3); chimney(b, 7.6, -2.1, 3.6);
    // Firewood stacked on the east side and a feed trough by the shed.
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7 - (r > 2 ? 2 : 0); k++) addPolyFrustumX(d, 6.75, 7.5, .12 + r * .23, -1 + k * .26 + (r % 2) * .13, .12);
    addBox(b, -5.5, -4.1, .25, .6, 3.2, 3.6, LOG2);
  });
  // Thatch house: 10.8 x 6 m, turned to face the same yard.
  place(L, { x: 8.6, z: 1.2, ry: -1.22 }, () => {
    plate(b, -5.8, 5.8, -1.6, .02, -3.3, 3.3, EARTH, false);
    core(L, -4.3, -.6, -1.6, 1.6, 2, [-3.7, -1.9]); core(L, 1, 4.3, -1.6, 1.6, 2, [1.6]);
    for (const [e, g] of [[south(-5.3, 5.3, 2.8), [[1.4, 2.6], [5, 6.4]]], [north(-5.3, 5.3, -2.8), []], [east(-2.8, 2.8, 5.3), []], [west(-2.8, 2.8, -5.3), [[2, 3.4]]]]) screen(L, e, 2.35, g);
    for (const x of [-5.3, -.3, 1.1, 5.3]) for (const z of [-2.8, 2.8]) log(b, [x, -.8, z], [x, 2.3, z], .1, LOG);
    thatch(L, 6.2, 3.9, 2.45, 4.9, 5); chimney(b, -6.4, -1.4, 3.3);
  });
  // Privy with a small round thatch.
  place(L, { x: -17, z: -2.2 }, () => { for (const [e, g] of [[south(-.95, .95, .95), [[.5, 1.3]]], [north(-.95, .95, -.95), []], [east(-.95, .95, .95), []], [west(-.95, .95, -.95), []]]) screen(L, e, 1.95, g); addBox(b, -.9, .9, -.6, 1.7, -.9, .1, DARK); thatch(L, 1.5, 1.45, 2.05, 3, 8, 2); });
  // Rest shelter: open timber frame on stone feet with a bench floor and a shingle roof.
  place(L, { x: -6.5, z: 9.2, ry: .18 }, () => {
    for (const x of [-2.2, 2.2]) for (const z of [-1.7, 1.7]) { addPolyFrustum(b, { cx: x, cz: z, y0: -1.2, y1: .22, r0: .34, r1: .27, sides: 7, hex: STONE[1] }); log(b, [x, .2, z], [x, 2.75, z], .13, LOG); for (const s of [1]) log(b, [x, 2.1, z], [x - Math.sign(x) * .7, 2.7, z], .06, LOG2); }
    for (const z of [-1.7, 1.7]) log(b, [-2.7, 2.75, z], [2.7, 2.75, z], .12, LOG); for (const x of [-2.2, 2.2]) log(b, [x, 2.7, -2.1], [x, 2.7, 2.1], .11, LOG);
    plate(b, -2.35, 2.35, .42, .56, -1.85, 1.85, 0x9a7b5b); for (let x = -2.2; x < 2.3; x += .3) d.pushQuad(0, [x, .572, -1.85], [x + .025, .572, -1.85], [x + .025, .572, 1.85], [x, .572, 1.85], LOG2, [0, 1, 0]);
    for (const x of [-2.2, 0, 2.2]) addBox(b, x - .08, x + .08, -.6, .42, -1.6, 1.6, LOG2); addBox(b, -.8, .8, .1, .28, 1.95, 2.45, STONE[1]);
    shingles(L, 3, 2.6, 2.75, 4.15, 4, 9, 21); lamp(b, 0, 2.62, 0, 0xd2b98a, .12);
  });
  // Stone field walls, sauce jars, a tilted field frame, sign board and a table with stools.
  stones(b, [[-19.4, -6], [-19.4, 4.5], [-16.5, 8]], .95, 41); stones(b, [[-16, -13.2], [-2, -14.2], [4, -11.5]], .95, 77); stones(b, [[15.2, 8.5], [9, 12.5], [2.5, 13.2]], .85, 93);
  for (const [i, [x, z, r]] of [[.3, -11.2, .42], [1.3, -11.4, .36], [2.2, -10.7, .46], [1, -10.3, .3], [3.1, -11.2, .3]].entries()) { const h = r * 2.1; for (const [y0, y1, r0, r1] of [[.05, h * .5, r * .62, r], [h * .5, h * .9, r, r * .72]]) addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides: 8, hex: i % 2 ? 0x5a3d30 : 0x4c352b, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: h * .9, y1: h * .98, r0: r * .85, r1: r * .5, sides: 8, hex: 0x68493a }); }
  plate(b, -.4, 3.8, -.4, .06, -12.1, -9.8, 0x8c887f, false);
  for (const x of [1.2, 3.4]) log(b, [x, -.5, 10], [x, 2.1, 10], .07, LOG2); addBox(b, 1, 3.6, 1, 1.95, 9.95, 10.05, 0x8a6b4c); b.pushQuad(0, [1.15, 1.1, 10.07], [3.45, 1.1, 10.07], [3.45, 1.85, 10.07], [1.15, 1.85, 10.07], 0xcdc6b4, [0, 0, 1]); for (const y of [1.22, 1.36, 1.5]) d.pushQuad(0, [2.2, y, 10.08], [3.3, y, 10.08], [3.3, y + .05, 10.08], [2.2, y + .05, 10.08], 0x6d6456, [0, 0, 1]); b.pushQuad(0, [1.25, 1.2, 10.08], [2, 1.2, 10.08], [2, 1.75, 10.08], [1.25, 1.75, 10.08], 0x7f9070, [0, 0, 1]);
  addPolyFrustum(b, { cx: -.6, cz: 2.8, y0: -.4, y1: .55, r0: .24, r1: .3, sides: 7, hex: LOG }); addPolyFrustum(b, { cx: -.6, cz: 2.8, y0: .55, y1: .66, r0: .8, r1: .8, sides: 12, hex: 0x9a7b5b }); for (let k = 0; k < 4; k++) addPolyFrustum(b, { cx: -.6 + Math.cos(k * 1.57 + .5) * 1.35, cz: 2.8 + Math.sin(k * 1.57 + .5) * 1.35, y0: -.4, y1: .42, r0: .24, r1: .22, sides: 7, hex: LOG2 });
  return L;
}
/** Short round log lying along x, ends pale. */
function addPolyFrustumX(b, x0, x1, y, z, r) { const p = i => [y + Math.cos(i / 6 * 2 * Math.PI) * r, z + Math.sin(i / 6 * 2 * Math.PI) * r]; for (let i = 0; i < 6; i++) { const [a, c] = [p(i), p(i + 1)]; b.pushQuad(0, [x0, ...a], [x1, ...a], [x1, ...c], [x0, ...c], LOG2); b.pushTri(0, [x1, y, z], [x1, ...a], [x1, ...c], 0xb39a76, [1, 0, 0]); } }
