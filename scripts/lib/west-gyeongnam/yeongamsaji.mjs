// Yeongamsa temple site: main hall podium on an upper terrace, twin lion lantern on a bastion between two arched
// one piece stairs, three storey pagoda in the court below and the two tortoise stele bases to the south west.
// Local z runs downhill (east) along the temple axis, local x to the north. y = 0 is the pagoda court.
import { addBox, addPolyFrustum, edge, surface, tube, lathe } from '../leveled-kit.mjs';
import { place, masonry, outEdges, steps, tone } from './timber.mjs';

export const FRAME_OF = { x: 0, z: 0, ry: 84 * Math.PI / 180 };
const G = 0xa49e93, G1 = 0x958f84, G2 = 0xb0aa9e, G3 = 0x827d73, TURF = 0x77845a, SOIL = 0xa39678, U = 2.9;

const box = (b, w, dp, y0, y1, hex, x = 0, z = 0, o) => addBox(b, x - w / 2, x + w / 2, y0, y1, z - dp / 2, z + dp / 2, hex, 0, o);
const oct = (b, y0, y1, r0, r1, hex, o = {}) => addPolyFrustum(b, { y0, y1, r0, r1, sides: 8, hex, ...o });

/** Square roof stone: stepped underside, level eaves lifting at the corners, curved slopes. */
function roofStone({ b, d }, y, body, eave, h, top) {
  const n = 4, uh = h * .42; for (let i = 0; i < n; i++) box(i % 2 ? d : b, body + (eave * .86 - body) * (i + 1) / n, body + (eave * .86 - body) * (i + 1) / n, y + uh * i / n, y + uh * (i + 1) / n, tone(G1, .92 + i * .03), 0, 0, { bottom: true });
  const e = eave / 2, t = top / 2, ye = y + uh, f = h * .14, N = 6, lift = x => h * .2 * Math.abs(x) ** 3;
  for (let k = 0; k < 4; k++) { const R = p => k === 0 ? p : k === 1 ? [p[2], p[1], -p[0]] : k === 2 ? [-p[0], p[1], -p[2]] : [-p[2], p[1], p[0]];
    surface(b, (u, v) => { const s = u * 2 - 1, w = e + (t - e) * v; return R([s * w, ye + f + lift(s) * (1 - v) ** 2 + (h - uh - f) * (.55 * v + .45 * v * v), w]); }, N, 2, k % 2 ? G : G2);
    surface(b, (u, v) => { const s = u * 2 - 1; return R([s * e, ye + v * f + lift(s), e]); }, N, 1, G1);
    b.pushQuad(0, R([-e, ye, e]), R([e, ye, e]), R([eave * .4, ye, eave * .4]), R([-eave * .4, ye, eave * .4]), G3, [0, -1, 0]); }
  box(b, top, top, y + h - .02, y + h, G2);
}

function pagoda(L) {
  const { b, d } = L; let y = -.05;
  const post = (w, y0, y1, mid) => { for (const e of outEdges(-w / 2, w / 2, -w / 2, w / 2)) for (const s of mid ? [0, w / 2 - .06, w - .12] : [0, w - .1]) e.bar(d, s, s + (mid ? .12 : .1), y0, y1, 0, .018, G2); };
  const tier = (w, h, hex, mid, posts = true) => { box(b, w, w, y, y + h, hex); if (posts) post(w, y, y + h, mid); y += h; };
  tier(2.3, .2, G3, 0, false); tier(1.86, .55, G, true); tier(2.12, .15, G2, 0, false); tier(1.36, .75, G, true); tier(1.62, .08, G2, 0, false); tier(1.02, .06, G1, 0, false);
  for (const [w, h, e, r, t] of [[.84, .75, 1.5, .33, .86], [.73, .25, 1.3, .29, .75], [.63, .2, 1.1, .26, .34]]) { tier(w, h, G, false); roofStone(L, y, w, e, r, t); y += r; }
  box(d, .16, .16, y - .01, y + .012, 0x5b574f);
}

function lion(L, s) {
  const { b, d } = L, P = p => [p[0] * s, p[1], p[2]], H = 0x9e988c;
  tube(b, [[.3, .06, 0], [.29, .2, 0], [.22, .36, 0], [.145, .52, 0], [.15, .64, 0]].map(P), t => [.05, .125, .118, .125, .09][Math.round(t * 4)], H, { sides: 8 });
  // Mane, head thrown back, muzzle, ears.
  lathe(b, .185 * s, 0, [[.05, .56], [.135, .62], [.14, .71], [.09, .79], [.02, .82]], tone(H, 1.05), { sides: 8 });
  tube(b, [[.15, .7, 0], [.07, .77, 0], [.045, .785, 0]].map(P), t => .07 - t * .03, H, { sides: 6 });
  for (const z of [-1, 1]) {
    tube(b, [[.27, .16, .09 * z], [.17, .19, .15 * z], [.19, .03, .13 * z], [.11, .02, .13 * z]].map(P), t => .06 - t * .015, H, { sides: 6 });
    tube(b, [[.15, .52, .1 * z], [.2, .66, .15 * z], [.14, .86, .11 * z]].map(P), t => .05 - t * .01, H, { sides: 6 });
    tube(d, [[.22, .78, .07 * z], [.24, .84, .09 * z]].map(P), .025, H, { sides: 5 });
    for (let k = 0; k < 3; k++) tube(d, [[.24 - k * .02, .64 + k * .05, .11 * z], [.29 - k * .02, .62 + k * .05, .07 * z]].map(P), .022, G3, { sides: 4 });
  }
  tube(d, [[.36, .12, 0], [.41, .26, .02], [.37, .38, 0]].map(P), t => .035 - t * .015, H, { sides: 5 });
}

function lantern(L) {
  const { b, d } = L;
  box(b, 1.35, 1.35, -.1, .1, G3); oct(b, .1, .3, .53, .51, G1); oct(b, .3, .38, .54, .54, G2); oct(b, .38, .52, .5, .34, G);
  const petals = (y0, y1, r0, r1, n = 16) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = (g, r, y) => [Math.cos(g) * r, y, Math.sin(g) * r], w = Math.PI / n * .82; d.pushTri(0, q(a - w, r0, y0), q(a + w, r0, y0), q(a, r1 + .01, y1), G2); d.pushTri(0, q(a - w, r0, y0), q(a, r0 + .035, (y0 + y1) / 2), q(a, r1 + .01, y1), G2); d.pushTri(0, q(a + w, r0, y0), q(a, r0 + .035, (y0 + y1) / 2), q(a, r1 + .01, y1), G); } };
  petals(.39, .52, .52, .35); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, r = .49; addBox(d, Math.cos(a) * r - .09, Math.cos(a) * r + .09, .14, .25, Math.sin(a) * r - .09, Math.sin(a) * r + .09, G2); }
  place(L, { y: .52 }, L => { lion(L, 1); lion(L, -1); });
  oct(b, 1.37, 1.55, .25, .44, G, { capBot: true }); oct(b, 1.55, 1.62, .46, .46, G2, { capBot: true }); petals(1.55, 1.4, .45, .27);
  // Fire chamber: windows on four faces, guardian reliefs on the others.
  oct(b, 1.62, 2.04, .26, .255, G); const R = .245;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8 * (addFaceOffset ? 1 : 0), n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]], p = (s, y, o) => [n[0] * (R + o) + t[0] * s, y, n[1] * (R + o) + t[1] * s], q = (B, s, y0, y1, o, hex) => B.pushQuad(0, p(-s, y0, o), p(s, y0, o), p(s, y1, o), p(-s, y1, o), hex, [n[0], 0, n[1]]);
    if (i % 2) { q(b, .05, 1.68, 1.97, .006, 0x3f3b35); q(d, .07, 1.655, 1.675, .012, G2); } else { q(b, .045, 1.7, 1.93, .012, G2); q(d, .025, 1.93, 1.985, .014, G2); q(d, .06, 1.78, 1.84, .02, G2); } }
  oct(b, 2.04, 2.1, .4, .52, G1, { capBot: true, capTop: false }); oct(b, 2.1, 2.15, .53, .54, G2, { capTop: false }); oct(b, 2.15, 2.24, .53, .3, G, { capTop: false }); oct(b, 2.24, 2.31, .3, .13, G);
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; tube(d, [[.42, 2.17], [.52, 2.16], [.55, 2.21]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), .028, G2, { sides: 4 }); }
}
const addFaceOffset = true;

function hall(L) {
  const { b, d } = L, X = 7.725, Z = 8.08, h = 1; // 15.45 m by 16.16 m, about 1 m high
  outEdges(-X, X, -Z, Z).forEach((e, i) => {
    e.bar(b, -.12, e.len + .12, -.1, .16, -.2, .16, G3); e.quad(b, 0, e.len, .16, h - .16, 0, G); e.bar(b, -.14, e.len + .14, h - .16, h, -.75, .16, G2);
    const m = e.len / 2, n = 4; for (const s0 of [0, m + 1.5]) { const w = m - 1.5; for (let k = 0; k <= n; k++) { const s = Math.min(s0 + w - .2, s0 + w * k / n); e.bar(b, s, s + .2, .16, h - .16, 0, .05, G2); }
      // Crouching lion reliefs on the panels.
      for (let k = 0; k < n; k++) { const s = s0 + w * (k + .5) / n + .1; e.bar(d, s - .42, s + .28, .3, .56, 0, .05, tone(G, 1.1)); e.bar(d, s + .16, s + .42, .46, .74, 0, .07, G2); e.bar(d, s - .5, s - .4, .4, .7, 0, .04, G2); for (const q of [-.36, .14]) e.bar(d, s + q, s + q + .14, .2, .32, 0, .05, G2); } }
    // Middle stairs with rounded side stones.
    for (let k = 0; k < 4; k++) { const o = 1.3 - k * .31; e.bar(b, m - 1.05, m + 1.05, -.1, .25 * (k + 1) - (k === 3 ? .01 : 0), 0, o, k % 2 ? G : G2); }
    for (const s of [m - 1.32, m + 1.05]) for (let k = 0; k < 4; k++) { const a = k / 4, c = (k + 1) / 4, y = t => h * (1 - t ** 1.7) + .1; const [o0, o1] = [a * 1.5, c * 1.5]; for (const q of [s, s + .27]) b.pushQuad(0, e.p(q, -.1, o0), e.p(q, y(a), o0), e.p(q, y(c), o1), e.p(q, -.1, o1), G1); b.pushQuad(0, e.p(s, y(a), o0), e.p(s + .27, y(a), o0), e.p(s + .27, y(c), o1), e.p(s, y(c), o1), G2); }
    for (let s = 1.7; s < e.len; s += 1.75) e.quad(d, s - .012, s + .012, h - .16, h, .165, 0x6f6a60);
  });
  b.pushQuad(0, [-X + .7, h - .01, -Z + .7], [-X + .7, h - .01, Z - .7], [X - .7, h - .01, Z - .7], [X - .7, h - .01, -Z + .7], SOIL, [0, 1, 0]);
  const xs = [-4.735, -2.295, 2.295, 4.735], zs = [-5.06, -2.62, 2.57, 5.06];
  for (const x of xs) for (const z of zs) { box(b, 1.05, 1.0, h - .1, h + .1, G1, x, z); addPolyFrustum(b, { cx: x, cz: z, y0: h + .1, y1: h + .17, r0: .36, r1: .33, sides: 10, hex: G2 }); }
  for (const s of [-1, 1]) { box(b, 9.4, .3, h - .1, h + .05, G3, 0, s * 5.06, {}); box(b, .3, 9.8, h - .1, h + .045, G3, s * 4.735, 0); }
  box(b, 2.7, 2.5, h - .1, h + .22, G1, 0, -.6); box(b, 2.2, 2, h + .22, h + .34, G2, 0, -.6); box(d, 1.7, 1.5, h + .34, h + .37, G, 0, -.6);
}

function tortoise(L, tall) {
  const { b, d } = L, H = tall ? 0x9c968a : 0xa39d91;
  box(b, 2, 2.7, -1.6, .16, G3);
  surface(b, (u, v) => { const a = u * Math.PI * 2, r = Math.cos(v * Math.PI / 2) ** .7; return [Math.cos(a) * .92 * r, .24 + Math.sin(v * Math.PI / 2) * .56, Math.sin(a) * 1.15 * r]; }, 12, 3, (u, v) => (Math.round(u * 12) + Math.round(v * 4)) % 2 ? H : tone(H, 1.08));
  surface(b, (u, v) => { const a = u * Math.PI * 2, r = 1 - v * .06; return [Math.cos(a) * .95 * r, .24 - v * .1, Math.sin(a) * 1.18 * r]; }, 12, 1, tone(H, .85));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(b, .36, .5, .14, .32, H, x * .78, z * .82); for (let k = 0; k < 3; k++) box(d, .06, .14, .15, .22, G2, x * (.66 + k * .12), z * .82 + .3); }
  tube(b, [[0, .34, 1], [0, .5, 1.24], [0, tall ? .95 : .72, 1.3]], t => .25 - t * .05, H, { sides: 8 }); tube(b, [[0, tall ? .98 : .76, 1.2], [0, tall ? 1 : .78, 1.46], [0, tall ? .96 : .74, 1.62]], t => .22 - t * .09, tone(H, 1.05), { sides: 8 });
  for (const x of [-1, 1]) { box(d, .05, .05, tall ? 1.06 : .84, tall ? 1.11 : .89, 0x5e594f, x * .15, 1.46); tube(d, [[x * .12, tall ? 1.14 : .92, 1.3], [x * .1, tall ? 1.2 : .98, 1.12]], .035, G2, { sides: 4 }); }
  box(b, .86, .5, .7, .98, G2, 0, -.05); box(b, .6, .26, .98, .985, 0x6a655b, 0, -.05);
}

export function yeongamsaji(L) {
  place(L, FRAME_OF, L => {
    const { b, d } = L, W = 17, B = 2.7, P = 3.7, back = -21, F = 18;
    // Upper terrace with its projecting bastion.
    const face = (e, y0, y1, seed, hex = 0x9a9488, big = 1) => { masonry(b, e, { y0, y1: y1 - .26, course: .46 * big, len: 1.15 * big, hex, vary: .12, seed }); e.bar(b, 0, e.len, y1 - .26, y1, -.8, .1, G2); };
    const E = (p, q) => { const e = edge(p, q, 1), m = e.p(e.len / 2, 0, .1); return Math.abs(m[0]) > Math.abs((p[0] + q[0]) / 2) + .05 || m[2] > (p[1] + q[1]) / 2 + .05 ? e : edge(q, p, 1); };
    face(E([-W, 0], [-B, 0]), -.4, U, 3); face(E([B, 0], [W, 0]), -.4, U, 4); face(E([-B, P], [B, P]), -.4, U, 5); face(E([-B, 0], [-B, P]), -.4, U, 6); face(E([B, 0], [B, P]), -.4, U, 7);
    for (const s of [-1, 1]) face(E([s * W, back], [s * W, 0]), -3, U, 8 + s, 0x938d81, 1.9);
    // Long tail stones pinning the wall, their square heads stand out in rows.
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (const [y, o] of [[.95, 0], [1.95, 1.15]]) { const x = s * (4.9 + k * 2.35 + o); if (Math.abs(x) < W - .4) box(b, .34, .5, y, y + .32, G2, x, .2, { bottom: true }); }
    for (const x of [-1.7, 0, 1.7]) box(b, .34, .5, 1.55, 1.87, G2, x, P + .2, { bottom: true });
    b.pushQuad(0, [-W + .7, U - .005, back], [-W + .7, U - .005, -.7], [W - .7, U - .005, -.7], [W - .7, U - .005, back], TURF, [0, 1, 0]); b.pushQuad(0, [-B + .7, U - .004, -.8], [-B + .7, U - .004, P - .7], [B - .7, U - .004, P - .7], [B - .7, U - .004, -.8], SOIL, [0, 1, 0]);
    b.pushQuad(0, [-1.6, U + .005, -3], [-1.6, U + .005, .2], [1.6, U + .005, .2], [1.6, U + .005, -3], SOIL, [0, 1, 0]);
    // Rainbow stairs: one arched stone each, narrow treads, daylight below.
    for (const s of [-1, 1]) { const n = 9, run = 4.3, h = t => U * (1 - t ** 1.55), x0 = s * (B + .12), x1 = s * (B + 1.12), [a, c] = [Math.min(x0, x1), Math.max(x0, x1)];
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = h(t0 + .02) - .02, z0 = .1 + t0 * run, z1 = .1 + t1 * run; addBox(b, a, c, Math.max(-.4, h(t1) - .42), y, z0, z1, i % 2 ? G : G2, 0, { bottom: true }); }
      box(b, 1.3, .7, -.4, .08, G3, (x0 + x1) / 2, run + .35); }
    // Court with its own retaining wall and stairs down the slope.
    face(E([-W + 1, F], [-1.8, F]), -5.2, .12, 12, 0x918b7f, 1.9); face(E([1.8, F], [W - 1, F]), -5.2, .12, 13, 0x918b7f, 1.9); for (const s of [-1, 1]) face(E([s * (W - 1), 0], [s * (W - 1), F]), -5.2, .12, 14 + s, 0x918b7f, 1.9);
    b.pushQuad(0, [-W + 1.7, .1, 0], [-W + 1.7, .1, F - .7], [W - 1.7, .1, F - .7], [W - 1.7, .1, 0], TURF, [0, 1, 0]); b.pushQuad(0, [-1.3, .11, 3.8], [-1.3, .11, F], [1.3, .11, F], [1.3, .11, 3.8], SOIL, [0, 1, 0]);
    steps(b, -1.8, 1.8, F - .2, F + 4.8, -4.4, .1, 14, 0xaaa396); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(b, .34, .5, -.9 - (k % 2) * 1, -.58 - (k % 2) * 1, G2, s * (3.6 + k * 3.3), F + .2, { bottom: true });
    place(L, { y: U + .02, z: -11 }, hall); place(L, { y: U, z: 1.7 }, lantern); place(L, { y: .12, z: 10.6 }, pagoda);
    // Kerb round the pagoda, corridor base stones, loose dressed stones.
    for (const e of outEdges(-2, 2, 8.6, 12.6)) e.bar(b, 0, e.len, .1, .22, -.22, 0, G3);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { box(b, .8, .75, 0, .24, k % 2 ? G1 : G, s * 13.6, 2.6 + k * 3.2); box(b, .75, .8, 0, .22, k % 2 ? G : G1, s * 10.8, 2.6 + k * 3.2); }
    for (let k = 0; k < 7; k++) box(b, .5 + (k * 3 % 4) * .2, .45, U - .1, U + .22 + (k % 3) * .09, k % 2 ? G1 : G3, 10.4 + (k % 3) * 1.6, -17 + k * 1.7);
    for (const [x, z, y] of [[4.8, 8, .1], [-5, -1.6, U]]) { for (const s of [-.45, .45]) box(b, .07, .07, y, y + 1.05, 0x5a544a, x + s, z); place(L, { x, y: y + .8, z }, L => { b.pushQuad(0, [-.6, 0, .25], [.6, 0, .25], [.6, .4, -.12], [-.6, .4, -.12], 0x8d8a80); d.pushQuad(0, [-.52, .06, .22], [.52, .06, .22], [.52, .37, -.07], [-.52, .37, -.07], 0xcfcabc); }); }
    // West hall site: two tortoise stele bases beside a low podium.
    place(L, { x: -26, y: 1.55, z: -12 }, L => { const { b } = L;
      for (const e of outEdges(-3.2, 3.2, -3.2, 3.2)) { e.bar(b, -.05, e.len + .05, -2.2, .4, -.6, .05, G); e.bar(b, -.12, e.len + .12, .4, .56, -.6, .12, G2); } b.pushQuad(0, [-2.7, .54, -2.7], [-2.7, .54, 2.7], [2.7, .54, 2.7], [2.7, .54, -2.7], SOIL, [0, 1, 0]);
      for (const x of [-2, 2]) for (const z of [-2, 2]) box(b, .7, .7, .5, .66, G1, x, z); for (let k = 0; k < 2; k++) box(b, 1.6, .34 * (2 - k), -1.6, .28 * (k + 1), G2, 0, 3.25 + .17 * (2 - k));
      place(L, { x: 5.2, y: .15, z: .3 }, L => tortoise(L, true)); place(L, { x: -5.2, y: .15, z: .3 }, L => tortoise(L, false)); });
  });
}
