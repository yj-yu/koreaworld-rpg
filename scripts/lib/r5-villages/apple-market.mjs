// Cheongsong apple direct market, golden apple research grounds, 220 Juwangsan-ro, Cheongsong-eup.
// Published (idaegu.co.kr idxno=561738, supple.kr): farmers' market held at that address with 17 county
// sellers (apples, honey, sauces, oils, flower tea). Place: the level orchard field on the west side of
// Juwangsan-ro about 2.2 km along it, read from the road number and land cover (OpenStreetMap, ODbL;
// ESA WorldCover, CC BY 4.0). Estimated: that reading and the whole layout: peaked canopies in two rows,
// arch, golden apple figure, crates, light strings and the wired dwarf-apple rows behind.
// Local frame: x along the road, z toward it (north-east); y = 0 at 201.7 m.
import { createLeveled, addBox, addPolyFrustum, addStrut, lathe, ribbon, surface, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone, noise } from './hanok.mjs';
import { place, heights } from './parts.mjs';

export const RY = 2.34;
export const ground = heights(-28, -28, 8, [[-.5, -.7, -.8, -.8, -.7, -.4, .1, .4], [-.6, -.7, -.7, -.7, -.8, -.6, -.1, .2], [-.7, -.7, -.7, -.7, -.8, -.6, -.1, .2], [-.3, -.4, -.3, -.3, -.3, -.2, .2, .4], [.3, .2, .3, .3, .2, .3, .4, .4], [.4, .3, .3, .3, .3, .4, .4, .3], [.3, .3, .4, .3, .2, .4, .3, .3]]);
const CLOTH = 0xd6d4cc, STEEL = 0x9aa0a2, GOLD = 0xd3ae3f, RED = 0x9c3b31, WOODB = 0x9d8058;
export const BOOTHS = [...Array.from({ length: 8 }, (_, i) => ({ x: -21 + i * 6, z: -6.6, ry: 0 })), ...[-21, -15, -9, 9, 15, 21].map(x => ({ x, z: 6.6, ry: Math.PI })), { x: -27.2, z: -3, ry: Math.PI / 2 }, { x: -27.2, z: 3, ry: Math.PI / 2 }, { x: 27.2, z: 0, ry: -Math.PI / 2 }];

function booth(L, i) {
  const { b, d } = L, rng = mulberry32(70 + i), h = 2.35, R = 2.35, c = CLOTH, trim = [0xb9493a, 0x5f7f4e, 0xc79a35][i % 3];
  for (const x of [-R, R]) for (const z of [-R, R]) addPolyFrustum(b, { cx: x, cz: z, y0: -.5, y1: h, r0: .06, r1: .06, sides: 3, hex: STEEL, capTop: false, capBottom: false });
  // Peaked cover with a sagging profile, deep valance with a coloured hem.
  const T = [[R + .12, h], [1.35, h + .52], [.5, h + 1.3], [.09, h + 2.05]];
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const P = (s, r, y, o = 0) => [nx * (r + o) + nz * s * r, y, nz * (r + o) - nx * s * r];
    for (let k = 0; k < 3; k++) b.pushQuad(0, P(-1, ...T[k]), P(1, ...T[k]), P(1, ...T[k + 1]), P(-1, ...T[k + 1]), tone(c, nz ? 1 : .97), [nx, .9, nz]);
    b.pushQuad(0, P(-1, T[0][0], h - .32), P(1, T[0][0], h - .32), P(1, ...T[0]), P(-1, ...T[0]), tone(c, .97), [nx, 0, nz]); b.pushQuad(0, P(-1, T[0][0], h - .32, .012), P(1, T[0][0], h - .32, .012), P(1, T[0][0], h - .22, .012), P(-1, T[0][0], h - .22, .012), trim, [nx, 0, nz]); }
  addPolyFrustum(b, { cx: 0, cz: 0, y0: h + 2, y1: h + 2.3, r0: .07, r1: .03, sides: 5, hex: trim });
  b.pushQuad(0, [-R, .15, -R], [R, .15, -R], [R, h - .3, -R], [-R, h - .3, -R], tone(c, .93), [0, 0, 1]);
  // Counter with tilted crates of red and golden apples, scales and a price card.
  addBox(b, -2.05, 2.05, -.4, .72, .85, 1.75, [0xbfb9a6, 0x7d8d62, 0xa9573f][(i + 1) % 3]); addBox(b, -2.1, 2.1, .72, .78, .8, 1.85, 0xcfc8b4, 0, { bottom: true });
  for (let k = 0; k < 4; k++) { const x = -1.5 + k, a = (k + i) % 3 === 1 ? GOLD : (k + i) % 3 === 2 && k === 3 ? 0x8fa24e : RED, y = .78, f = [[x - .42, y + .16, 1.76], [x + .42, y + .16, 1.76], [x + .42, y + .4, .98], [x - .42, y + .4, .98]];
    b.pushQuad(0, ...f, tone(a, .82), [0, 1, .3]); b.pushQuad(0, [x - .45, y, 1.79], [x + .45, y, 1.79], [x + .45, y + .24, 1.79], [x - .45, y + .24, 1.79], WOODB, [0, 0, 1]); for (const s of [-1, 1]) b.pushQuad(0, [x + s * .45, y, 1.79], [x + s * .45, y, .95], [x + s * .45, y + .48, .95], [x + s * .45, y + .24, 1.79], tone(WOODB, .9), [s, 0, 0]);
    for (let q = 0; q < 4; q++) { const X = x - .3 + (q % 2) * .36 + (q > 1 ? .2 : 0), V = (q > 1 ? .6 : .2) + rng() * .06, Z = 1.72 - V * .78, Y0 = y + .2 + V * .24, r = .13, e = tone(a, .95 + rng() * .25); const O = [[r, 0], [0, r], [-r, 0], [0, -r]]; for (let m = 0; m < 4; m++) { const [p, w] = [O[m], O[(m + 1) % 4]]; d.pushTri(0, [X + p[0], Y0, Z + p[1]], [X + w[0], Y0, Z + w[1]], [X, Y0 + .14, Z], e); } } }
  for (let k = 0; k < 2; k++) { const x = -1.35 + k * .95 + rng() * .2, n = 1 + (k + i) % 3; addBox(k ? b : d, x - .36, x + .36, -.3, .3 * n, -1.9, -1.4, tone(0xb08a5c, .9 + rng() * .2)); }
  addBox(d, 1.72, 1.98, .78, 1.12, 1.1, 1.36, 0x6f7678); d.pushQuad(0, [-.55, 1.62, R - .02], [.55, 1.62, R - .02], [.55, 2.0, R - .02], [-.55, 2.0, R - .02], 0xe0dccb, [0, 0, 1]); for (const u of [-.3, 0, .3]) d.pushQuad(0, [u - .1, 1.74, R], [u + .1, 1.74, R], [u + .1, 1.88, R], [u - .1, 1.88, R], tone(trim, .8), [0, 0, 1]);
  b.pushQuad(GLOW, [-.7, h - .1, 0], [.7, h - .1, 0], [.7, h + .02, 0], [-.7, h + .02, 0], 0xfff0cc, [0, 0, 1]);
}
function apple({ b, d }, r, hex, sides = 18) {
  const P = [[.0, .16], [.3, .04], [.62, .1], [.88, .42], [1, .86], [.97, 1.22], [.78, 1.56], [.45, 1.7], [.16, 1.6], [0, 1.44]].map(([a, y]) => [a * r, y * r]);
  surface(b, (u, v) => { const t = v * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i, a = -u * Math.PI * 2, q = P[i][0] + (P[i + 1][0] - P[i][0]) * f; return [Math.cos(a) * q, P[i][1] + (P[i + 1][1] - P[i][1]) * f, Math.sin(a) * q]; }, sides, P.length - 1, (u, v) => tone(hex, .92 + .16 * v));
  addStrut(b, [0, 1.42 * r, 0], [.14 * r, 2.02 * r, .04 * r], .045 * r, 0x5f4a35); const q = (x, y, z) => [x * r, y * r, z * r]; b.pushQuad(0, q(.1, 1.78, 0), q(.42, 1.98, .2), q(.86, 1.9, .06), q(.44, 1.84, -.16), 0x62813f, [0, 1, 0]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, t = .45 + (i % 9) * .1, R = 1.006 * r * Math.sqrt(Math.max(.05, 1 - ((t - .95) / .95) ** 2)), s = .022 * r, p = (u, v) => [Math.cos(a + u) * R, t * r + v, Math.sin(a + u) * R]; if (t > 1.35 || t < .55) continue; d.pushQuad(0, p(-.022, 0), p(0, -s), p(.022, 0), p(0, s), 0xe6cf86, [Math.cos(a), 0, Math.sin(a)]); }
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .86, .6], seed: 10 }), { b, d } = L, g = ground, n = noise(17);
  place(L, { ry: RY }, () => {
    BOOTHS.forEach((f, i) => place(L, { ...f, y: g(f.x, f.z) }, () => booth(L, i)));
    // Golden apple on a round plinth, facing the arch.
    place(L, { y: g(0, 0) }, () => { lathe(b, 0, 0, [[2.1, -.6], [2.1, .35], [1.75, .35], [1.75, .75], [0, .75]], 0xb5afa3, { sides: 20 }); place(L, { y: .72 }, () => apple(L, 1.45, GOLD)); addBox(b, -.75, .75, .38, .68, 1.7, 1.8, 0x4d4a44); });
    for (const [x, r, c] of [[-3.4, .55, RED], [3.4, .55, RED]]) place(L, { x, z: 1.2, y: g(x, 1.2) }, () => apple(L, r, c, 10));
    // Arch at the road side: steel posts, curved blank sign and three apples on top.
    const y = g(0, 13); for (const s of [-1, 1]) { addBox(b, s * 3.6 - .16, s * 3.6 + .16, y - .8, y + 3.5, 12.84, 13.16, 0x7c5b41); addBox(b, s * 3.6 - .4, s * 3.6 + .4, y - .8, y + .4, 12.6, 13.4, 0xb5afa3); }
    const A = u => y + 3.45 + .75 * (1 - u * u); for (let i = 0; i < 8; i++) { const [u, v] = [i / 4 - 1, (i + 1) / 4 - 1], q = (t, o, z) => [t * 4, A(t) + o, z]; for (const s of [-1, 1]) { b.pushQuad(0, q(u, 0, 13 + s * .12), q(v, 0, 13 + s * .12), q(v, .95, 13 + s * .12), q(u, .95, 13 + s * .12), 0x5f7f4e, [0, 0, s]); b.pushQuad(0, q(u * .94, .14, 13 + s * .135), q(v * .94, .14, 13 + s * .135), q(v * .94, .8, 13 + s * .135), q(u * .94, .8, 13 + s * .135), 0xd9d3bf, [0, 0, s]); } for (const o of [0, .95]) b.pushQuad(0, q(u, o, 12.88), q(v, o, 12.88), q(v, o, 13.12), q(u, o, 13.12), 0x4d6a40, [0, o ? 1 : -1, 0]); }
    for (const s of [-1, 1]) b.pushQuad(0, [s * 4, A(1), 12.88], [s * 4, A(1), 13.12], [s * 4, A(1) + .95, 13.12], [s * 4, A(1) + .95, 12.88], 0x4d6a40, [s, 0, 0]);
    for (const [x, r, c] of [[-1.15, .42, RED], [0, .55, GOLD], [1.15, .42, RED]]) place(L, { x, z: 13, y: A(x / 4) + .9 }, () => apple({ b, d: { pushQuad() {} } }, r, c, 9));
    // Light strings over the lane on slim poles.
    const poles = [-24, -12, 12, 24]; for (const x of poles) for (const z of [-3.6, 3.6]) addBox(b, x - .04, x + .04, g(x, z) - .5, g(x, z) + 4.4, z - .04, z + .04, 0x54585a);
    for (let i = 0; i < 3; i++) for (const [z0, z1] of [[-3.6, 3.6], [3.6, -3.6]]) { const x0 = poles[i], x1 = poles[i + 1], pts = Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [x0 + (x1 - x0) * t, 4.3 + g(x0, 0) * (1 - t) + g(x1, 0) * t - (1 - (2 * t - 1) ** 2) * ((x1 - x0) > 13 ? .3 : .75), z0 + (z1 - z0) * t]; }); ribbon(d, pts, .03, 0x3f4244); for (const p of pts.slice(1, -1)) { const q = [[.08, 0], [0, .08], [-.08, 0], [0, -.08]]; for (let m = 0; m < 4; m++) { const [e, f] = [q[m], q[(m + 1) % 4]]; d.pushTri(GLOW, [p[0] + e[0], p[1] - .12, p[2] + e[1]], [p[0] + f[0], p[1] - .12, p[2] + f[1]], [p[0], p[1] - .26, p[2]], 0xffe2a6); } } }
    // Dwarf apple rows on wires behind the market: bare winter spindles, a few golden and red fruit left on.
    for (let r = 0; r < 2; r++) { const z = -13.5 - r * 4.4, X = 25;
      for (let k = 0; k <= 4; k++) { const x = -X + k * X / 2, q = g(x, z); addBox(b, x - .06, x + .06, q - .6, q + 3, z - .06, z + .06, 0x9b9d97); }
      for (const h of [.9, 1.8, 2.8]) ribbon(h > 2 ? b : d, [-1, -.5, 0, .5, 1].map(t => [t * X, g(t * X, z) + h, z]), .03, 0x7f8482);
      for (let k = 0; k < 17; k++) { const x = -X + 1.6 + k * 2.92, q = g(x, z), h = 2.7 + .25 * n(k, r * 3), c = 0x6b5a49; addPolyFrustum(b, { cx: x, cz: z, y0: q - .4, y1: q + h, r0: .06, r1: .02, sides: 3, hex: c });
        for (let m = 0; m < 8; m++) { const a = m * 2.4 + k, v = .6 + m * .25, l = .95 * (1 - m / 12), p = [x, q + v, z], e = [x + Math.cos(a) * l * .8, q + v + .12 - .1 * (m % 2), z + Math.sin(a) * l * .62], w = .06; const t = m % 2 ? d : b; t.pushTri(0, [p[0], p[1] - w, p[2]], [p[0], p[1] + w, p[2]], e, tone(c, 1.1)); t.pushTri(0, [e[0] * .55 + p[0] * .45, e[1] * .55 + p[1] * .45, e[2] * .55 + p[2] * .45], [e[0] - (e[2] - z) * .4, e[1] + .3, e[2] + (e[0] - x) * .4], [e[0] * .5 + p[0] * .5, e[1] * .5 + p[1] * .5 + .05, e[2] * .5 + p[2] * .5], c);
          if ((m + k + r) % 5 === 0) { const s = .09, f = (m + k) % 2 ? RED : GOLD, O = [[s, 0], [0, s], [-s, 0], [0, -s]]; for (let j = 0; j < 4; j++) { const [A1, B1] = [O[j], O[(j + 1) % 4]]; d.pushTri(0, [e[0] + A1[0], e[1] - .1, e[2] + A1[1]], [e[0] + B1[0], e[1] - .1, e[2] + B1[1]], [e[0], e[1] - .02, e[2]], f); d.pushTri(0, [e[0] + A1[0], e[1] - .1, e[2] + A1[1]], [e[0] + B1[0], e[1] - .1, e[2] + B1[1]], [e[0], e[1] - .19, e[2]], tone(f, .8)); } } } } }
    // Picnic tables in the lane.
    for (const x of [-15, -8, 8, 15]) place(L, { x, z: .2, y: g(x, .2) }, () => { addBox(b, -.9, .9, .7, .77, -.4, .4, WOODB, 0, { bottom: true }); for (const s of [-1, 1]) { addBox(b, -.9, .9, .42, .47, s * .78 - .14, s * .78 + .14, WOODB, 0, { bottom: true }); addBox(d, s * .65 - .05, s * .65 + .05, -.3, .7, -.05, .05, tone(WOODB, .7)); addBox(d, s * .65 - .05, s * .65 + .05, .34, .42, -.85, .85, tone(WOODB, .7), 0, { bottom: true }); for (const e of [-1, 1]) addBox(d, s * .65 - .05, s * .65 + .05, -.3, .34, e * .75 - .05, e * .75 + .05, tone(WOODB, .7)); } });
  });
  return L;
}
