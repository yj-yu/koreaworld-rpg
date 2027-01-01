// Pusan National University main gate plaza, Jangjeon-dong: gate posts, guard room and the restored clock tower.
// Facts: open plaza instead of a closed gate, by architect Seung H-Sang, with a round traffic island, a guide room
//   and new gate posts (2015). https://dhnews.co.kr/news/view/179512898833129
//   Clock tower of 1977 had a cross-shaped plan and stood 12.4 m; taken down in 2007.
//   https://dhnews.co.kr/news/view/1065584209920589
//   Rebuilt in November 2026, about 13 m, with donors' names in the shape of an eagle on the outer wall.
//   https://m.joongdo.co.kr/view.php?key=20261113010004734
// Plan: guide room from its OpenStreetMap outline; plaza edge from the neighbouring outlines and the road line.
// Estimated: island place and size, tower width and head, post sizes, lamps, seats, paving, colours. Ground heights: open terrain tiles.
import { createLeveled, GLASS, GLOW, addBlob, ribbon, tube, walls } from '../leveled-kit.mjs';
import { lettering } from '../nampo/jamo.mjs';
import { blend, hash } from './common.mjs';
import { frame } from './frame.mjs';

const CONC = 0xc4c0b6, CONC2 = 0xaaa69c, STONE = 0x8d8a83, DARK = 0x4a4c4d, RUST = 0x8a5a43, STEEL = 0x9aa1a3, PAVE = 0xaca79c, PAVE2 = 0x97928a, LAWN = 0x6f8a55;
// Terrain heights every 10 m from 40 m west and north of the listed point, minus the origin height.
const GROUND = [[30.9, 30, 29.4, 28.7, 28.3, 28.3, 28.3], [31.4, 30.7, 30, 29.4, 28.9, 28.9, 28.9], [32, 31.3, 30.6, 30, 29.6, 29.6, 29.3], [32.4, 31.7, 31.1, 30.5, 30.2, 30, 29.4], [32.5, 31.8, 31.2, 30.9, 30.6, 30.1, 29.4], [32.9, 32.2, 31.6, 31.2, 30.8, 30.1, 29.4]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .03 }, emissive: [1, .88, .68] }), { b, d } = L;
  // Local z faces the street (east), x points north to the shopping block.
  const F = frame(-77.3), { P, V, T, ring, box } = F;
  const g = (x, z) => { const [u, v] = T(x, z), a = Math.min(5.999, Math.max(0, (u - 4 + 40) / 10)), c = Math.min(4.999, Math.max(0, (v - 20 + 40) / 10)), i = Math.floor(a), j = Math.floor(c), s = a - i, t = c - j; return (GROUND[j][i] * (1 - s) + GROUND[j][i + 1] * s) * (1 - t) + (GROUND[j + 1][i] * (1 - s) + GROUND[j + 1][i + 1] * s) * t - 29.9; };
  // Draped paving bands with short skirts.
  const pave = (x0, x1, z0, z1, nx, nz, hex, up = .12) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = k => x0 + (x1 - x0) * (i + k) / nx, Z = k => z0 + (z1 - z0) * (j + k) / nz, q = (a, c) => P(X(a), g(X(a), Z(c)) + up, Z(c)); b.pushQuad(0, q(0, 0), q(0, 1), q(1, 1), q(1, 0), (i + j) % 2 ? hex : blend(hex, PAVE2, .45), [0, 1, 0]); }
    for (const [A, B, o] of [[[x0, z0], [x1, z0], [0, 0, -1]], [[x0, z1], [x1, z1], [0, 0, 1]], [[x0, z0], [x0, z1], [-1, 0, 0]], [[x1, z0], [x1, z1], [1, 0, 0]]]) { const n = Math.max(nx, nz); for (let k = 0; k < n; k++) { const m = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], p = m(k / n), q = m((k + 1) / n); b.pushQuad(0, P(p[0], g(...p) - .6, p[1]), P(p[0], g(...p) + up, p[1]), P(q[0], g(...q) + up, q[1]), P(q[0], g(...q) - .6, q[1]), CONC2, V(...o)); } } };
  pave(-15.5, -3.6, -4, 15.5, 5, 7, PAVE); pave(12.5, 19, -16, 15.5, 3, 10, PAVE);
  for (const [x0, x1, z0, z1] of [[-15.5, -3.6, -4, 15.5], [12.5, 19, -16, 15.5]]) for (let z = z0 + 1.3; z < z1; z += 1.3) ribbon(d, Array.from({ length: 5 }, (_, k) => { const x = x0 + (x1 - x0) * k / 4; return P(x, g(x, z) + .135, z); }), .05, STONE, { across: V(0, 0, 1) });
  // Round island: cobbled apron, granite kerb, mounded lawn.
  const cx = 4.3, cz = -7, N = 32, dy = g(cx, cz), at = (r, k, y, flat = 0) => { const a = k / N * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return P(x, (flat ? dy : g(x, z)) + y, z); };
  const rings = [[7.7, .1, 0, PAVE2], [6.55, .16, 0, PAVE2], [6.5, .42, 0, CONC], [6.05, .42, 0, CONC], [6, .34, 0, LAWN], [3.9, .62, 1, LAWN], [2.3, .74, 1, LAWN]];
  for (let k = 0; k < N; k++) { b.pushQuad(0, at(7.7, k, -.6), at(7.7, k, .1), at(7.7, k + 1, .1), at(7.7, k + 1, -.6), CONC2); for (let r = 0; r + 1 < rings.length; r++) { const [r0, y0, f0] = rings[r], [r1, y1, f1, h] = rings[r + 1]; b.pushQuad(0, at(r0, k, y0, f0), at(r0, k + 1, y0, f0), at(r1, k + 1, y1, f1), at(r1, k, y1, f1), r === 4 || r === 5 ? blend(LAWN, 0x83965f, hash(k, r) * .6) : h); } if (k % 2) { d.pushQuad(0, at(6.56, k, .165), at(6.56, k + .5, .165), at(7.6, k + .5, .115), at(7.6, k, .115), 0x86827a, [0, 1, 0]); } ribbon(d, [at(6.51, k + .1, .3), at(6.51, k + .1, .42)], .05, STONE, { across: [1, 0, 0] }); }
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .2, x = cx + Math.cos(a) * 4.7, z = cz + Math.sin(a) * 4.7, p = P(x, dy + .62, z); if (k % 7 === 2) continue; addBlob(b, { x: p[0], y: p[1], z: p[2], rx: .72, ry: .42, rz: .66, shadeHex: 0x4c6340, midHex: 0x5f7a4a, sunHex: 0x7f9659, jit: .12, sub: 0, flattenBottom: .5, seed: 40 + k }); }
  // Clock tower: two crossing concrete slabs, square clock head, four pale dials.
  const y0 = dy + .74, H = y0 + 12.6, B = (B1, x0, x1, a, c, z0, z1, hex, o) => box(B1, cx + x0, cx + x1, a, c, cz + z0, cz + z1, hex, o);
  B(b, -2.3, 2.3, dy - 1, y0 + .28, -2.3, 2.3, STONE); B(b, -1.95, 1.95, y0 + .28, y0 + .56, -1.95, 1.95, CONC2);
  B(b, -1.55, 1.55, y0 + .5, H, -.38, .38, CONC); B(b, -.38, .38, y0 + .5, H, -1.55, 1.55, CONC);
  for (let y = y0 + 1.8; y < y0 + 8.4; y += 1.32) for (const [x, z] of [[1.55, .38], [.38, 1.55]]) for (const s of [1, -1]) { B(d, -x - .012, x + .012, y, y + .05, s * z - .012, s * z + .012, CONC2, { top: false }); }
  for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { B(b, s > 0 ? .38 : -.62, s > 0 ? .62 : -.38, y0 + .56, H - .5, t > 0 ? .38 : -.62, t > 0 ? .62 : -.38, blend(CONC, CONC2, .5)); }
  B(b, -1.3, 1.3, y0 + 8.55, y0 + 11.15, -1.3, 1.3, 0xd0ccc2, { bottom: true }); B(b, -1.42, 1.42, y0 + 11.15, y0 + 11.4, -1.42, 1.42, CONC2, { bottom: true }); B(b, -1.42, 1.42, y0 + 8.35, y0 + 8.55, -1.42, 1.42, CONC2, { bottom: true });
  const face = [[[0, 1], [1, 0]], [[0, -1], [-1, 0]], [[1, 0], [0, -1]], [[-1, 0], [0, 1]]], yc = y0 + 9.85;
  for (const [[nx, nz], [ux, uz]] of face) {
    const o = nx || nz ? 1.6 : 0, p = (u, v, k) => P(cx + nx * (o + k) + ux * u, yc + v, cz + nz * (o + k) + uz * u), n = V(nx, 0, nz), c = (r, k, w) => p(Math.cos(w) * r, Math.sin(w) * r, k), M = 20;
    for (let k = 0; k < M; k++) { const a = k / M * Math.PI * 2, e = (k + 1) / M * Math.PI * 2; b.pushQuad(0, c(1.16, 0, a), c(1.16, 0, e), c(1.02, .03, e), c(1.02, .03, a), DARK, n); b.pushQuad(0, c(1.16, 0, a), c(1.16, -.34, a), c(1.16, -.34, e), c(1.16, 0, e), DARK); b.pushTri(GLOW, p(0, 0, .02), c(1.03, .02, a), c(1.03, .02, e), 0xc9c6b8, n); }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, w = k % 3 ? .022 : .045, t = [-Math.sin(a) * w, Math.cos(a) * w], q = (r, s) => p(Math.cos(a) * r + t[0] * s, Math.sin(a) * r + t[1] * s, .04); d.pushQuad(0, q(.82, -1), q(.96, -1), q(.96, 1), q(.82, 1), 0x2e3132, n); }
    for (const [a, r, w] of [[Math.PI / 2 - 10.15 / 12 * Math.PI * 2, .56, .05], [Math.PI / 2 - .15 * Math.PI * 2, .84, .034]]) { const t = [-Math.sin(a) * w, Math.cos(a) * w], q = (l, s) => p(Math.cos(a) * l + t[0] * s, Math.sin(a) * l + t[1] * s, .055); b.pushQuad(0, q(-.14, -1), q(r, -.6), q(r, .6), q(-.14, 1), 0x2e3132, n); }
  }
  // Names of donors on the street side: a bronze spread-wing shape made of thin plates.
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const q = (u, v) => P(cx + s * u, y0 + v, cz + 1.575), yy = 3.1 + k * .24; d.pushQuad(0, q(.03, yy - .1), q(.34 - k * .012, yy + .02), q(.34 - k * .012, yy + .16), q(.03, yy + .06), 0x8c7247, V(0, 0, 1)); }
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + nx * 3.2, z = cz + nz * 3.2; box(d, x - .14, x + .14, dy + .6, dy + .92, z - .14, z + .14, DARK); box(b, x - .1, x + .1, dy + .92, dy + .95, z - .1, z + .1, 0xe6dcc0, { bucket: GLOW }); }
  // Gate posts along the street: tall slabs with the school name, a long low name wall.
  const post = (x, z, w, h, hex, name) => { const y = g(x, z); box(b, x - w / 2, x + w / 2, y - 1.5, y + h, z - .32, z + .32, hex); box(b, x - w / 2 - .08, x + w / 2 + .08, y - 1.4, y + .22, z - .4, z + .4, DARK); for (let k = 1; k < 5; k++) box(d, x - w / 2 - .008, x + w / 2 + .008, y + h * k / 5, y + h * k / 5 + .025, z - .328, z + .328, blend(hex, 0, .25), { top: false });
    if (name) [...name].forEach((ch, i) => lettering(b, ch, .62, (u, v) => P(x + u, y + h - 1.15 - i * .84 + v, z + .335), 0xd8d4c6, { weight: .15 })); };
  post(-4.6, 14.6, 1.15, 6.2, 0x5d5a56, '부산대학교'); post(-6.3, 14.2, .8, 4.8, RUST); post(12.9, 14.6, 1.15, 6.2, 0x5d5a56); post(14.5, 14.2, .8, 4.8, RUST);
  { const x0 = 15.6, x1 = 19, z = 14.4, y = g(17, z); box(b, x0, x1, y - 1.5, y + 1.7, z - .25, z + .25, CONC); }
  // Guide room: concrete box on the mapped outline, deep flat roof, glass to the street, steel side wall.
  { const y = g(-10.4, 11.6) + .15, x0 = -13.9, x1 = -7.1, z0 = 8.4, z1 = 13.6; box(b, x0, x1, y - 1.5, y + .02, z0, z1, CONC2);
    walls(ring(x0, x1, z0, z1), (e, i) => { const glass = i === 2 || i === 1; if (!glass) { e.quad(b, 0, e.len, y, y + 3, 0, i ? RUST : CONC); for (let s = .8; s < e.len; s += .8) e.quad(d, s, s + .035, y, y + 3, .012, i ? 0x6f4735 : CONC2); e.quad(b, 1, 2, y, y + 2.15, .03, DARK); e.bar(d, 1.8, 1.86, y + .9, y + 1.15, .03, .1, STEEL); return; }
      e.quad(b, 0, e.len, y, y + .35, 0, DARK); const n = Math.round(e.len / 1.3), w = e.len / n; for (let k = 0; k < n; k++) e.quad(b, k * w, (k + 1) * w, y + .35, y + 3, -.04, k % 2 ? 0x6d828a : 0x4a5e67, k % 3 === 1 ? GLOW : GLASS); for (let k = 0; k <= n; k++) e.bar(d, Math.max(0, k * w - .04), Math.min(e.len, k * w + .04), y + .35, y + 3, -.04, .05, DARK); e.quad(d, 0, e.len, y + 2.3, y + 2.36, .03, DARK); });
    box(b, x0 - .9, x1 + 1.2, y + 3, y + 3.38, z0 - .6, z1 + 1.5, CONC, { bottom: true }); box(d, x0 - .92, x1 + 1.22, y + 3.3, y + 3.4, z0 - .62, z1 + 1.52, DARK); for (const x of [x0 - .6, x1 + .9]) box(b, x - .09, x + .09, y - 1.2, y + 3, z1 + 1.1, z1 + 1.28, DARK, { top: false }); box(d, x0 + 1, x0 + 2.2, y + 3.4, y + 4, z0 + 1, z0 + 1.8, STEEL); }
  // Glass hut over the stairs to the car park below, by the shopping block.
  { const x0 = 15.4, x1 = 18.4, z0 = -13, z1 = -6.4, y = g(17, -10) + .1; box(b, x0, x1, y - 1.5, y + .45, z0, z1, CONC, { top: false }); walls(ring(x0, x1, z0, z1), (e, i) => { if (i === 2) return; const n = Math.round(e.len / 1.6), w = e.len / n; for (let k = 0; k < n; k++) e.quad(b, k * w, (k + 1) * w, y + .45, y + 2.8, 0, k % 2 ? 0x76909a : 0x688089, GLASS); for (let k = 0; k <= n; k++) e.bar(d, Math.max(0, k * w - .04), Math.min(e.len, k * w + .04), y + .45, y + 2.8, 0, .08, DARK); });
    box(b, x0 - .3, x1 + .3, y + 2.8, y + 3, z0 - .3, z1 + 1.1, DARK, { bottom: true }); box(b, x0 + .3, x1 - .3, y + 2.76, y + 2.79, z1 - .3, z1 - .1, 0xe6dcc0, { bucket: GLOW, bottom: true }); for (let k = 0; k < 7; k++) box(d, x0 + .2, x1 - .2, y - .3 * k - .2, y - .3 * k + .1, z1 - .4 - .32 * (k + 1), z1 - .4 - .32 * k, k % 2 ? CONC2 : CONC); }
  // Lamps, seats, bollards along the car lanes.
  for (const [x, z, s] of [[-5.6, -2, 1], [-5.6, 8, 1], [13.4, -13, -1], [13.4, 2, -1], [13.4, 10, -1]]) { const y = g(x, z); tube(b, [P(x, y - .6, z), P(x, y + 5.4, z)], .07, DARK, { sides: 6 }); box(b, x + (s > 0 ? -.1 : -1.1), x + (s > 0 ? 1.1 : .1), y + 5.32, y + 5.42, z - .11, z + .11, DARK); box(b, x + (s > 0 ? .3 : -1), x + (s > 0 ? 1 : -.3), y + 5.29, y + 5.315, z - .08, z + .08, 0xe6dcc0, { bucket: GLOW, bottom: true }); box(d, x - .13, x + .13, y - .3, y + .35, z - .13, z + .13, DARK); }
  for (const [x, z] of [[-9.5, -1.5], [-9.5, 2], [-9.5, 5.5], [17, -2], [17, 2.5], [17, 7]]) { const y = g(x, z); box(b, x - .28, x + .28, y - .5, y + .4, z - 1.1, z + 1.1, CONC2, { top: false }); for (let k = 0; k < 4; k++) box(d, x - .3 + k * .155, x - .18 + k * .155, y + .4, y + .47, z - 1.15, z + 1.15, 0x9a7450); box(b, x - .27, x + .27, y + .39, y + .43, z - 1.1, z + 1.1, 0x9a7450); }
  for (let z = -14; z < 14.5; z += 1.7) for (const x of [-3.9, 12.9]) { if (x < 0 && z < -3.5) continue; if (Math.abs(z - 14.6) < 1.4) continue; const y = g(x, z); box(d, x - .08, x + .08, y - .3, y + .85, z - .08, z + .08, STONE); box(d, x - .085, x + .085, y + .66, y + .72, z - .085, z + .085, 0xd6d2c4); }
  return L;
}
