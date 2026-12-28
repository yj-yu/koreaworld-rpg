// Museom village, Yeongju: the log footbridge, Haeudang house and two thatched houses. Plans, angles and
// positions of the houses and the line of the bridge: OpenStreetMap (ODbL); ground: public terrain model.
// The stream bed under the bridge comes from public/nature/museom-ground.js, which also holds its line.
// Published in press and heritage pages: footbridge about 150 m long, 30 cm wide and 60 cm over the bed,
// of halved logs, passing in an S over the sandy Naeseongcheon (the mapped line is about 185 m long); Haeudang is a square courtyard house of tiled roofs;
// thatched houses with small smoke holes under the ridge ends. Estimated: heights, bays, roof types,
// the short passing planks and the bank stairs.
// World axes, x east, z south, y = 0 at 114.5 m, origin at the old marker by the village road.
import { createLeveled, addBox, addPolyFrustum, addTri, surface, ribbon } from '../leveled-kit.mjs';
import { BRIDGE, LEVEL, SAND, LOG_RISE, END_DROP } from '../../../public/nature/museom-ground.js';
import { C, place, giwaRoof, body, balustrade, steps, terrace, tone, noise, outEdges } from './hanok.mjs';

export const HA = { x: 38.3, y: 6.5, z: -52.6, ry: -.75 }, CA = { x: 15.95, y: 1.75, z: .55, ry: -Math.PI / 2 + .06 }, CB = { x: 34.6, y: 8, z: 1.7, ry: -Math.PI / 2 + .376 }, SH = { x: 24, y: 5.2, z: -1.9, ry: -Math.PI / 2 + .17 };
const Y0 = 114.5, BED = LEVEL + SAND - Y0, DECK = BED + LOG_RISE, WIDE = .16;
/** Joints of the deck, one log of about 3.6 m between two: the mapped line, its corners rounded */
export const JOINTS = (() => {
  const at = (P, s) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l || i === P.length - 1) { const t = Math.min(1, s / l); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } s -= l; } };
  let P = BRIDGE; for (let k = 0; k < 2; k++) P = [P[0], ...P.slice(1).flatMap((q, i) => { const p = P[i]; return [[p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]]; }), P[P.length - 1]];
  const L = P.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), 0), M = Math.round(L / 3.6);
  // the first and the last log climb from the ground
  return Array.from({ length: M + 1 }, (_, k) => { const [x, z] = at(P, L * k / M); return [x, DECK - (k === 0 || k === M ? END_DROP : 0), z]; });
})();
/** Walkable top of the bridge for landmarks-meta.json plat: .6 m wide, so that a person on the logs is not thrown off by a rounding */
export const deck = () => JOINTS.slice(1).map((q, k) => { const p = JOINTS[k], l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l, r = v => +v.toFixed(2), W = .3, E = .15;
  const pts = [[p, -1, 1], [q, 1, 1], [q, 1, -1], [p, -1, -1]].map(([c, e, s]) => [r(c[0] + ux * E * e - uz * W * s), r(c[2] + uz * E * e + ux * W * s)]), g = (q[1] - p[1]) / l;
  return g ? { pts, slope: [+p[1].toFixed(3), +(g * uz).toFixed(5), r(-p[2]), +(g * ux).toFixed(5), r(-p[0])] } : { pts, h: +p[1].toFixed(3) }; });

/** Rounded straw roof with a ridge roll, ropes and smoke holes. */
function thatch({ b, d }, { X, Z, y, h, ridge = .56, holes = true, seed = 1 }) {
  const n = noise(seed), S = 0x9a8a68, N = 20, P = (a, t) => { const c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.abs(v) ** .55, x = X + (X * ridge - X) * t, z = Z * (1 - t * .97); return [q(c) * x, y + h * (.55 * t + .45 * (1 - (1 - t) ** 2)), q(s) * z]; };
  surface(b, (u, v) => { const p = P(-u * Math.PI * 2, v); return p; }, N, 5, (u, v) => tone(S, .93 + .16 * v + .12 * n(u * 40, v * 5)));
  for (let i = 0; i < N; i++) { const [p, q] = [i, i + 1].map(k => P(-k / N * Math.PI * 2, 0)), w = r => [r[0], y - .3, r[2]], f = r => [r[0] * .8, y - .12, r[2] * .72], m = [p[0] + q[0], 0, p[2] + q[2]]; b.pushQuad(0, w(p), w(q), q, p, tone(S, .78 + .1 * (i % 2)), m); b.pushQuad(0, w(p), w(q), f(q), f(p), 0x6d5d45, [0, -1, 0]); }
  const R = X * ridge + .15; for (const s of [-1, 1]) b.pushQuad(0, [-R, y + h - .12, s * .34], [R, y + h - .12, s * .34], [R - .1, y + h + .2, 0], [-R + .1, y + h + .2, 0], tone(S, .86), [0, 1, s]);
  if (holes) for (const s of [-1, 1]) { const x = s * (X * ridge + .3); addTri(b, [x, y + h - .75, -.55], [x, y + h - .75, .55], [x - s * .1, y + h + .02, 0], 0x2e2822); for (const k of [-1, 1]) b.pushQuad(0, [x + s * .3, y + h - .82, k * .75], [x + s * .3, y + h + .16, 0], [x - s * .7, y + h + .16, 0], [x - s * .7, y + h - .7, k * .75], tone(S, .95), [0, 1, k]); }
  for (let i = 0; i < 9; i++) { const x = X * (-.82 + i * .205); for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 3; k++) { const t = k / 3, p = P(s * Math.acos(Math.sign(x) * Math.min(1, Math.abs(x) / (X + (X * ridge - X) * t)) ** (1 / .55)), t); if (Number.isFinite(p[0])) pts.push([p[0], p[1] + .05, p[2]]); } ribbon(d, pts, .05, 0x75644a, { across: [1, 0, 0] }); } }
}
export function build() {
  const L = createLeveled({ matte: { rough: .88, metal: 0 }, glass: { rough: .22, metal: .1 }, seed: 5 }), { b, d } = L, n = noise(3);
  // Log bridge: halved logs end to end on pairs of driven posts, over sand and shallow water.
  const P = JOINTS.map(([x, y, z], k) => [x, y + .03 * n(k, 3), z]), M = P.length - 1;
  const plank = (k, p, q, w, hex) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = -(q[2] - p[2]) / l * w, nz = (q[0] - p[0]) / l * w, e = (r, s, y) => [r[0] + nx * s, r[1] + y, r[2] + nz * s]; k.pushQuad(0, e(p, -1, 0), e(q, -1, 0), e(q, 1, 0), e(p, 1, 0), hex, [0, 1, 0]); for (const s of [-1, 1]) k.pushQuad(0, e(p, s, 0), e(q, s, 0), e(q, s * .35, -.2), e(p, s * .35, -.2), tone(hex, .72), [nx * s, -.02, nz * s]); };
  const post = (x, y, z, h = .16) => addPolyFrustum(b, { cx: x, cz: z, y0: BED - 1.2, y1: y + h, r0: .1, r1: .08, sides: 3, hex: 0x6e6253, capTop: false });
  for (let k = 0; k < M; k++) { const p = P[k], q = P[k + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l, o = .05 * (k % 2 ? 1 : -1); plank(b, [p[0] - ux * .08 - uz * o, p[1], p[2] - uz * .08 + ux * o], [q[0] + ux * .08 - uz * o, q[1], q[2] + uz * .08 + ux * o], WIDE, [0xa08c6d, 0x93805f, 0xab987a][k % 3]); ribbon(d, [[p[0], p[1] + .006, p[2]], [q[0], q[1] + .006, q[2]]], .02, 0x6b5c45, { across: [-uz, 0, ux] });
    if (k) { for (const s of [-1, 1]) post(p[0] - uz * .25 * s, p[1] + .02 * s, p[2] + ux * .25 * s); d.pushQuad(0, [p[0] - uz * .33 - ux * .05, p[1] - .2, p[2] + ux * .33 - uz * .05], [p[0] + uz * .33 - ux * .05, p[1] - .2, p[2] - ux * .33 - uz * .05], [p[0] + uz * .33 - ux * .05, p[1] - .3, p[2] - ux * .33 - uz * .05], [p[0] - uz * .33 - ux * .05, p[1] - .3, p[2] + ux * .33 - uz * .05], 0x6e6253, [-ux, 0, -uz]); }
    if (k % 13 === 8) { const s = [p[0] - uz * .52, p[1] - .03, p[2] + ux * .52], e = [q[0] - uz * .52, q[1] - .03, q[2] + ux * .52]; plank(b, s, e, .16, 0x9a8767); for (const r of [s, e]) post(r[0] - uz * .22, r[1], r[2] + ux * .22, 0); } }
  // Haeudang: four wings round a small court, front toward the river.
  place(L, HA, () => {
    terrace(b, -8.3, 8.3, -7.8, 7.9, -4.2, 0, { course: .7, len: 1.6, floor: 0xb5a78a });
    const W = tone(C.wood, .94), line = (m, w, o = 0) => Array.from({ length: m + 1 }, (_, i) => o - w / 2 + w * i / m), wing = (o, X, Z, h, r) => giwaRoof(L, { X, Z, y: o, h, nu: 4, gap: .85, ribW: .13, flat: true, rafters: 1.6, rafterR: .06, ornament: .22, ridgeH: .34, ridgeW: .32, lift: .24, ridgeLift: .12, ...r });
    place(L, { z: 5.1 }, () => { // gate bay left of the middle, men's quarters with a railed floor on the right
      const xs = line(6, 15), y = .55; addBox(b, -7.7, 7.7, -.1, y - .25, -1.9, 2.3, 0xaaa396);
      body(L, { xs, zs: [-1.6, 1.6], y0: y, y1: y + 2.55, r: .14, round: 4, lite: true, wood: W, base: .02, head: .24, sides: { front: ['plank', 'window', 'none', 'door', 'door', 'open'], back: ['plaster', 'plaster', 'none', 'plaster', 'window', 'open'], left: 'plaster', right: 'open' }, opt: { bars: 5 } });
      const g = -1.25; for (const s of [-1, 1]) addBox(b, g + s * 1.02 - .03, g + s * 1.02 + .03, .35, y + 2.3, .1, 1.2, tone(W, .8)); addBox(b, g - 1.1, g + 1.1, y + 2.25, y + 2.45, 1.5, 1.7, W, 0, { bottom: true }); steps(b, g - .9, g + .9, 2.3, 3, -.1, .3, 1);
      addBox(b, 4.9, 7.7, y - .1, y + .12, -1.65, 2.05, tone(W, 1.05), 0, { bottom: true }); balustrade(L, [[5, y + .12, 2.05], [7.75, y + .12, 2.05], [7.75, y + .12, -1.6]], { h: .55, gap: 1.2 }); b.pushQuad(0, [5, y, -1.6], [5, y, 1.6], [5, y + 2.4, 1.6], [5, y + 2.4, -1.6], C.plaster, [1, 0, 0]);
      wing(y + 2.5, 8.75, 2.95, 2.0, { kind: 'paljak', wx: 7.55, wz: 1.65, g: .45 }); addBox(b, 2.6, 4.3, y + 2.3, y + 2.75, 1.74, 1.8, 0x34322e); for (let i = 0; i < 3; i++) for (const [a, c, u, v] of [[-.13, .13, .08, .11], [-.02, .02, -.14, .16], [-.13, .13, -.1, -.07]]) d.pushQuad(0, [3.45 + (i - 1) * .5 + a, y + 2.52 + u, 1.81], [3.45 + (i - 1) * .5 + c, y + 2.52 + u, 1.81], [3.45 + (i - 1) * .5 + c, y + 2.52 + v, 1.81], [3.45 + (i - 1) * .5 + a, y + 2.52 + v, 1.81], 0xcfc8b6, [0, 0, 1]);
    });
    place(L, { z: -5 }, () => { const y = .95; addBox(b, -7.7, 7.7, -.1, y - .25, -2.2, 2.4, 0xa39c90); body(L, { xs: line(6, 15), zs: [-1.9, 1.9], y0: y, y1: y + 2.6, r: .15, round: 4, lite: true, wood: W, base: .02, head: .24, sides: { front: ['plaster', 'door', 'open', 'open', 'door', 'plaster'], back: ['window', 'window', 'plank', 'plank', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 5 } }); wing(y + 2.55, 8.75, 3.25, 2.25, { kind: 'matbae', wx: 7.6, wz: 1.95 }); });
    for (const s of [-1, 1]) place(L, { x: s * 6.1, ry: s * -Math.PI / 2 }, () => { const y = .55; body(L, { xs: line(3, 7), zs: [-1.4, 1.4], y0: y, y1: y + 2.15, r: .13, round: 4, lite: true, wood: W, base: .02, head: .22, sides: { front: ['door', 'plank', 'door'], back: ['plaster', 'window', 'plaster'], left: 'none', right: 'none' }, opt: { bars: 5 } }); addBox(b, -3.6, 3.6, 0, y, -1.5, 1.5, 0x9b9486); wing(y + 2.1, 4.6, 2.35, 1.35, { kind: 'matbae', nu: 2, wx: 3.6, wz: 1.45, ornament: 0 }); });
  });
  // Thatched houses: mud walls on posts under a deep straw roof.
  const cottage = (o, X, Z, bays, sides, seed) => place(L, o, () => { const wx = X - 1, wz = Z - .95, y = .4; for (const e of outEdges(-wx - .45, wx + .45, -wz - .4, wz + .6)) e.quad(b, 0, e.len, -3.6, .22, 0, 0x968e80); addBox(b, -wx - .45, wx + .45, 0, .22, -wz - .4, wz + .6, 0xa89a80); addBox(b, -wx, wx, .2, y, -wz, wz, C.woodDark);
    body(L, { xs: Array.from({ length: bays + 1 }, (_, i) => -wx + 2 * wx * i / bays), zs: [-wz, wz], y0: y, y1: y + 2.05, r: .11, round: 4, lite: true, wood: tone(C.wood, .85), base: .02, head: .2, sides, opt: { bars: 5, plaster: 0xb39c78 } }); thatch(L, { X, Z, y: y + 1.95, h: 2.05, seed }); });
  cottage(CA, 6.6, 3.8, 4, { front: ['door', 'plank', 'door', 'window'], back: ['window', 'plaster', 'plaster', 'window'], left: 'plaster', right: 'plaster' }, 4);
  cottage(CB, 7.4, 4, 4, { front: ['window', 'door', 'plank', 'door'], back: ['plaster', 'window', 'plaster', 'plaster'], left: 'plaster', right: 'window' }, 9);
  place(L, SH, () => { for (const e of outEdges(-2.6, 2.6, -1.5, 1.5)) { e.quad(b, 0, e.len, -3.8, 0, 0, 0x968e80); e.quad(b, 0, e.len, 0, 1.75, 0, 0xb39c78); for (let k = 0; k < 4; k++) e.quad(d, 0, e.len, .25 + k * .4, .32 + k * .4, .012, 0x8f8069); } b.pushQuad(0, [-.5, 0, 1.52], [.5, 0, 1.52], [.5, 1.6, 1.52], [-.5, 1.6, 1.52], C.woodDark, [0, 0, 1]); thatch(L, { X: 3.3, Z: 2.2, y: 1.65, h: 1.35, holes: false, seed: 12 }); });
  // Stone stairs up the bank, and jars behind the thatched house.
  for (let i = 0; i < 11; i++) addBox(b, 21 + i * .8, 21 + (i + 1) * .8 + (i === 10 ? 1 : 0), 0, 2.3 + i * .37, -12.5, -10.6, i % 2 ? 0xa8a297 : 0x9d978c);
  for (let i = 0; i < 6; i++) { const x = 30 + (i % 3) * .95, z = -9.6 + (i > 2 ? .9 : 0), h = .62 + .12 * (i % 3); addPolyFrustum(b, { cx: x, cz: z, y0: 6.6, y1: 7.6 + h * .55, r0: .22, r1: .36, sides: 7, hex: 0x5c4636, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 7.6 + h * .55, y1: 7.6 + h, r0: .36, r1: .24, sides: 7, hex: 0x664e3c }); }
  return L;
}
