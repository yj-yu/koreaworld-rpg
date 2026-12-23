// Jukseong Dream set on the shore rocks of Gijang: small chapel of white brick with battered brown-grey brick piers,
// a red-hatted tower over the arched porch and a white lighthouse at the sea end.
// Sources: aerial view and OSM footprint (ODbL) for place, size and angle; visitor photos (Korea Tourism
// Organization), looked at only, for every elevation. Estimated: heights scaled from the photos, the north and east sides.
import { createLeveled, addBox, lathe, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { rect, steps, tone } from './kit.mjs';
import { part, prism, range } from './shared.mjs';
import { box4 } from './temple.mjs';

const WHITE = 0xd6d4cd, BRICK = [0x8c8075, 0x7f7a74, 0x95877a, 0x86807b, 0x7b736b], ROCK = 0x55565a, RED = 0xb8445c, GREY = 0x8b8a86, F = 1;
const HX = 4.6, HZ = 5.4, EV = 4.3, TOP = 6.2;

/** Upright pier with a broad foot, courses in changing brick tones. out = [x, z] direction it leans from. */
function pier({ b, d }, x, z, w, y0, y1, foot, out, k = 0, t0 = .55) {
  const n = 6, [ox, oz] = out, r = (y, s) => { const v = (y - y0) / (y1 - y0), g = t0 + foot * (1 - v) ** 1.5; return s * g; };
  const P = (a, o, y) => [x + (oz ? a : o * ox), y, z + (oz ? o * oz : a)];
  for (const i of range(n)) { const [a, c] = [i, i + 1].map(j => y0 + (y1 - y0) * j / n), h = BRICK[(i * 2 + k) % 5], [ga, gc] = [r(a, 1), r(c, 1)];
    b.pushQuad(0, P(-w, ga, a), P(w, ga, a), P(w, gc, c), P(-w, gc, c), h, [ox, .1, oz]); for (const s of [-1, 1]) b.pushQuad(0, P(s * w, -.3, a), P(s * w, ga, a), P(s * w, gc, c), P(s * w, -.3, c), tone(h, .93), [oz ? s : 0, 0, oz ? 0 : s]);
    for (const j of [0, 1, 2, 3]) { const y = a + (c - a) * j / 4, g = r(y, 1) + .012; d.pushQuad(0, P(-w, g, y), P(w, g, y), P(w, g, y + .025), P(-w, g, y + .025), 0x5d554d, [ox, 0, oz]); } }
  b.pushQuad(0, P(-w - .04, -.3, y1), P(w + .04, -.3, y1), P(w + .04, t0 + .06, y1), P(-w - .04, t0 + .06, y1), GREY, [0, 1, 0]); b.pushQuad(0, P(-w - .04, t0 + .06, y1 - .14), P(w + .04, t0 + .06, y1 - .14), P(w + .04, t0 + .06, y1), P(-w - .04, t0 + .06, y1), GREY, [ox, 0, oz]);
}
/** Arched panel on a face. */
function arch(to, e, s, y, w, h, o, hex, bk = 0, n = 8) {
  const q = h - w, pts = [[-w, 0], [w, 0], ...range(n + 1).map(i => [Math.cos(i / n * Math.PI) * w, q + Math.sin(i / n * Math.PI) * w])], nn = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  for (let i = 1; i + 1 < pts.length; i++) to.pushTri(bk, e.p(s + pts[0][0], y, o), e.p(s + pts[i][0], y + pts[i][1], o), e.p(s + pts[i + 1][0], y + pts[i + 1][1], o), hex, nn);
}
function window(L, e, s, y, lit) {
  const { b, d } = L; arch(b, e, s, y - .16, .52, 1.62, .03, 0x7d7168); arch(b, e, s, y, .36, 1.3, .06, 0x5d7077, lit ? GLOW : GLASS);
  e.quad(d, s - .025, s + .025, y, y + 1.28, .08, WHITE); for (const v of [.42, .84]) e.quad(d, s - .35, s + .35, y + v, y + v + .05, .08, WHITE); e.bar(b, s - .56, s + .56, y - .2, y - .08, 0, .14, GREY);
}
/** Rubble foot: dark stones with pale joints. */
const rubble = ({ b, d }, e, s0, s1) => { e.quad(b, s0, s1, F, F + 1.05, .05, ROCK); let k = 0; for (const y of [0, .36, .7]) for (let s = s0 + .1 + (k++ % 2) * .25; s < s1 - .35; s += .56) if (Math.abs(s + .2 - e.len / 2) > 1 || e.dx < .5) e.quad(d, s, s + .44, F + y + .05, F + y + .3, .065, k % 2 ? 0x6a6a6d : 0x4c4e53); };

function chapel(L) {
  const { b, d } = L, W = box4(-HX, HX, -HZ, HZ);
  prism(b, rect(-HX - .5, HX + .5, -HZ - .4, HZ + .5), -2.5, F, 0x8a8478);
  const up = x => EV + (TOP - EV) * (1 - Math.abs(x) / HX);
  for (const [k, e] of W.entries()) {
    e.quad(b, 0, e.len, F, EV, 0, WHITE); for (let y = F + 1.3; y < EV; y += .24) e.quad(d, 0, e.len, y, y + .02, .01, 0xbab8b1);
    if (k % 2) { rubble(L, e, 0, e.len); for (const i of range(5)) window(L, e, 1.5 + i * 1.95, F + 1.35, i % 2); for (const i of range(6)) { const p = e.p(.52 + i * 1.95, 0, 0); pier(L, p[0], p[2], .32, F, EV - .35, .3, [Math.sign(p[0]), 0], i, .16); } }
    else { b.pushTri(0, e.p(0, EV), e.p(e.len, EV), e.p(e.len / 2, TOP), WHITE); rubble(L, e, 0, e.len); if (k) { window(L, e, 2.4, F + 1.35); window(L, e, e.len - 2.4, F + 1.35); } else for (const s of [1.45, e.len - 1.45]) window(L, e, s, F + 1.35, s < 3); }
  }
  // Corner piers lean out to the front and sides.
  for (const [i, x] of [-HX + .1, HX - .1].entries()) { pier(L, x, HZ, .42, 0, EV + .1, .55, [0, 1], i, .35); pier(L, x, -HZ, .42, 0, EV + .1, .55, [0, -1], i + 2, .35); }
  // Roof: grey slabs at the verge, red metal on the slopes with seams.
  for (const s of [-1, 1]) {
    const P = (u, z, h = 0) => [s * HX * 1.09 * u, up(HX * 1.09 * u) + .18 + h, z], z0 = -HZ - .35, z1 = HZ + .3;
    b.pushQuad(0, P(0, z0), P(1, z0), P(1, z1), P(0, z1), 0xa8586a, [s * .4, 1, 0]); b.pushQuad(0, P(1, z0), P(1, z1), P(1, z1, -.2), P(1, z0, -.2), GREY, [s, 0, 0]); b.pushQuad(0, P(.85, z0, -.22), P(1, z0, -.22), P(1, z1, -.22), P(.85, z1, -.22), 0x77716a, [0, -1, 0]);
    for (const [z, q] of [[z1, 1], [z0, -1]]) { b.pushQuad(0, P(0, z, .08), P(1, z, .08), P(1, z, -.26), P(0, z, -.26), GREY, [0, 0, q]); b.pushQuad(0, P(0, z, .08), P(1, z, .08), P(1, z - q * .5, .08), P(0, z - q * .5, .08), 0x9c9a95, [s * .4, 1, 0]); for (let u = .12; u < 1; u += .12) d.pushQuad(0, P(u, z + q * .01, .08), P(u + .012, z + q * .01, .08), P(u + .012, z + q * .01, -.26), P(u, z + q * .01, -.26), 0x66645f, [0, 0, q]); }
    for (let z = -5; z < 5.2; z += .55) ribbon(d, [P(0, z, .04), P(1, z, .04)], .05, 0x8a4455, { across: [0, 0, 1] });
  }
  addBox(b, -.14, .14, TOP + .1, TOP + .32, -HZ - .3, HZ, 0x9a4a5c);
  // Porch under the tower: round arch between two strong piers, small arches at its sides.
  const z = HZ + 1.7, PT = 4.7; for (const s of [-1, 1]) { pier(L, s * 1.62, z - .35, .4, 0, 6.3, .75, [0, 1], s + 2, .4); pier(L, s * 1.62 + s * .1, z - .4, .42, 0, 6, .6, [s, 0], s + 1, .3); }
  const Q = box4(-1.6, 1.6, HZ, z); for (const k of [0, 1, 3]) { const e = Q[k], c = e.len / 2, w = k ? .5 : .95, h = k ? 2.4 : 2.9; e.quad(b, 0, c - w, F, PT + .5, 0, WHITE); e.quad(b, c + w, e.len, F, PT + .5, 0, WHITE);
    for (const i of range(8)) { const [a, g] = [i, i + 1].map(j => j / 8 * Math.PI), A = t => [c - Math.cos(t) * w, F + h - w + Math.sin(t) * w]; const [p, q] = [A(a), A(g)]; b.pushQuad(0, e.p(p[0], p[1]), e.p(q[0], q[1]), e.p(q[0], PT + .5), e.p(p[0], PT + .5), WHITE); const R = (t, r) => e.p(c - Math.cos(t) * (w + r), F + h - w + Math.sin(t) * (w + r), .04); b.pushQuad(0, R(a, 0), R(g, 0), R(g, .28), R(a, .28), BRICK[i % 5]); }
    for (const s of [-1, 1]) for (const i of range(5)) e.quad(b, c + s * w - (s < 0 ? .28 : 0), c + s * w + (s < 0 ? 0 : .28), F + i * (h - w) / 5, F + (i + 1) * (h - w) / 5, .04, BRICK[(i + 2) % 5]); }
  W[0].quad(b, HX - 1.4, HX + 1.4, F, PT, .02, 0xbdb9b0); arch(b, W[0], HX, F, .8, 2.5, .05, 0x4f4138); arch(b, W[0], HX, F + 1.75, .5, .62, .07, 0xcdb98a, GLOW); W[0].quad(d, HX - .03, HX + .03, F, F + 2.4, .07, 0x2f2823);
  for (const s of [-1, 1]) for (const [u, v] of [[.2, .95]]) { ribbon(b, [Q[0].p(1.6 + s * u - s * .2, PT + .35, .05), Q[0].p(1.6 + s * v, PT - .15, .05)], .1, 0xbdbab2); }
  addBox(d, -.55, .55, F + 3.45, F + 3.6, z, z + .05, 0x9d9a93);
  // Tower: brick corners, arched niches, flared red hat and spire.
  const t0 = PT + .5, t1 = 7.4, tz = HZ + .35, h = 1.35, E = box4(-h, h, tz - h, tz + h);
  for (const [k, e] of E.entries()) { e.quad(b, 0, e.len, k === 2 ? 5 : 4.2, t1, 0, WHITE); for (const s of [0, e.len - .34]) for (const i of range(5)) e.quad(b, s, s + .34, t0 - .4 + i * .52, t0 + .12 + i * .52, .035, BRICK[(i + k) % 5]); for (const i of [-1, 0, 1]) { arch(b, e, e.len / 2 + i * .56, 5.75, .19, 1.05, .03, i ? 0x9ba0a0 : 0xb9ad90, i ? 0 : GLOW, 5); } e.quad(d, .34, e.len - .34, 5.5, 5.58, .05, 0xb1aea7); e.quad(b, 0, e.len, t1 - .12, t1, .06, WHITE); }
  slab(b, rect(-h - .4, h + .4, tz - h - .4, tz + h + .4), t1 - .02, 0x9c3f55, { down: true });
  const hat = [[h + .42, t1], [h + .42, t1 + .1], [.95, t1 + .55], [.5, t1 + 1]], C = (r, i, y) => [[-r, y, tz + r], [r, y, tz + r], [r, y, tz - r], [-r, y, tz - r]][i % 4];
  for (let j = 0; j + 1 < hat.length; j++) for (const i of range(4)) { const [r0, y0] = hat[j], [r1, y1] = hat[j + 1]; b.pushQuad(0, C(r0, i, y0), C(r0, i + 1, y0), C(r1, i + 1, y1), C(r1, i, y1), j ? RED : tone(RED, .85), [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][i].map((v, k) => k === 1 ? .8 : v)); }
  lathe(b, 0, tz, [[.62, t1 + .95], [.4, t1 + 1.7], [.17, t1 + 2.9], [.03, t1 + 3.7]], RED, { sides: 6, hard: true }); for (let y = 1.2; y < 3; y += .22) { const r = .56 - (y - 1) * .2; for (const i of range(6)) if ((i + Math.round(y * 5)) % 2) { const a = (i + .5) / 6 * Math.PI * 2, x = Math.cos(a) * r, q = Math.sin(a) * r; ribbon(d, [[x - q * .3, t1 + y, tz + q + x * .3], [x + q * .3, t1 + y, tz + q - x * .3]], .05, 0xe0a7b2); } }
  for (const s of [-1, 1]) for (const v of [-1, 1]) lathe(d, s * (h + .3), tz + v * (h + .3), [[.07, t1 + .1], [.07, t1 + .4], [0, t1 + .55]], RED, { sides: 5 });
  // Wide dark steps in front.
  part(L, l => { steps(l.b, -3.6, 3.6, 0, -.1, F, 6, 0x6f6f70, .42); }, 0, 0, z + .5); addBox(b, -3.6, 3.6, -2, F, HZ, z + .5, 0x77767a);
}

function lighthouse({ b, d }) {
  lathe(b, 0, 0, [[1.05, -2.5], [1, .4], [.78, 5.2], [.98, 5.4], [1.18, 5.6], [1.18, 5.75]], WHITE, { sides: 10 }); lathe(b, 0, 0, [[1.18, 5.75], [.62, 5.76], [.62, 7.1]], WHITE, { sides: 10 }); lathe(b, 0, 0, [[.74, 7.1], [.66, 7.45], [.4, 7.75], [0, 7.88]], 0xcf8a97, { sides: 10 });
  for (const i of range(10)) { const [a, c] = [i, i + 1].map(j => j / 10 * Math.PI * 2), P = (t, y, r = 1.12) => [Math.cos(t) * r, y, Math.sin(t) * r]; for (const y of [6.1, 6.5]) ribbon(b, [P(a, y), P(c, y)], .05, 0xc9c8c3); ribbon(d, [P(a, 5.75), P(a, 6.5)], .06, 0xc9c8c3, { across: [-Math.sin(a), 0, Math.cos(a)] }); if (i % 2) b.pushQuad(GLASS, P(a + .1, 6.3, .64), P(c - .1, 6.3, .64), P(c - .1, 6.9, .64), P(a + .1, 6.9, .64), 0x5f727a); }
  for (const y of [1.6, 3.4]) for (const a of [1.2, 3.3]) { const r = 1.03 - y * .043, P = (t, h) => [Math.cos(t) * r, y + h, Math.sin(t) * r]; b.pushQuad(GLASS, P(a - .22, 0), P(a + .22, 0), P(a + .22, .75), P(a - .22, .75), 0x57666c); }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 73, emissive: [1, .8, .5], matte: { rough: .85, metal: 0 } }), A = 83 * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
  part(L, chapel, A, 0, 0); part(L, lighthouse, 0, 1.6 * c + 8 * s, 1.6 * s - 8 * c);
  // White fence on the sea side.
  const P = (x, z) => [x * c - z * s, x * s + z * c], f = [P(-6.2, 9.5), P(-6.4, -6.5), P(-4, -10.5)]; for (let i = 0; i < 2; i++) { const [p, q] = [f[i], f[i + 1]]; for (const y of [.75, 1.25]) ribbon(L.b, [[p[0], y, p[1]], [q[0], y, q[1]]], .12, WHITE); const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6); for (const k of range(n + 1)) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; addBox(L.b, x - .07, x + .07, -1.5, 1.4, z - .07, z + .07, WHITE); } }
  return L;
}
