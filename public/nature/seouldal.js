// Yeouido Park: the tethered helium balloon Seouldal (서울달) with its landing pad, and what makes the park recognisable. Drawn by kit.js, out of the main bundle.
//   ball    the envelope in its net over the ring shaped gondola, moored. While the ride is up (public/sights/seouldal.js) it is left out: the moving one
//           is made by the same functions of this file, so the two look alike
//   dock    landing platform, cable channel and winch house, fence with its gate, ticket booth, flood lamps
//   sejong  King Sejong on his pedestal between eight relief panels, and the four instruments of his time (angbuilgu, jagyeongnu, honcheonui, cheugugi)
//   flag    the flagpole, sajeong  the square pavilion at the pond, palgak  the octagonal pavilion of the Korean forest
//   Facts: balloon 22.46 m across, 34 m high as a whole, gondola 5.80 m across with 13 square metres of floor for up to 30 people, platform 9.50 m,
//   winch house 4 x 2.2 x 1.5 m, cable 22 mm (maker's data sheet of the type, aerophile.com 2023; the type itself is an inference from the size and the 30 seats).
//   Seouldal: 22 m, up to 20 riders, 130 m (culture.seoul.go.kr, 2026). King Sejong: 10 m high, 1999, a gentle face, an open book in his hand (mediahub.seoul.go.kr 2002858),
//   eight relief panels and copies of the instruments round him (parks.seoul.go.kr); flagpole 50 m; pavilions of 8.91 and 27.72 square metres (parks.seoul.go.kr).
//   Places of the balloon, the statue, the instruments and the flagpole: OpenStreetMap (ODbL).
//   ESTIMATES: print and shade of the envelope, net pattern, shape of the gondola wall, fence, booth, lamps, where the winch house stands; that the king stands and
//   which way he looks; sizes of the panels and instruments; the exact spots of the two pavilions (the pond's shore is mapped, they are not).
import { hash, tint, mix } from './kit.js';
import * as walks from './hill-walks.js'; // its wooden pavilion

export const id = 'seouldal', R = 230, FINE = 60;
const { sin, cos, PI, hypot, max, min, atan2 } = Math, T2 = 2 * PI;
export const AT = [-4900.5, 4481, .6];            // balloon: x, z, yaw (the gate side looks along +z of this frame)
export const BALL = { r: 11.23, cy: 22.75, ring: 5.9, rr: 1.5 }; // envelope radius and centre, load ring height and radius, metres above the platform
export const CAR = { r0: 2.06, r1: 2.9, floor: .42, wall: 1.12, net: 2.3, n: 16, y0: .16 }; // gondola: ring between r0 and r1; heights above the ground
export const PAD = 4.75, FENCE = 15, BOOTH = [6.6, 19.4];
const SKIN = [.91, .87, .75], STEEL = [.62, .64, .65], WALL = [.80, .82, .83], DECK = [.40, .41, .42], CONC = [.60, .59, .56], DARK = [.17, .18, .20], GRANITE = [.66, .64, .60], BRONZE = [.33, .31, .26], ROPE = [.80, .79, .73];
const P3 = (r, h, a) => [sin(a) * r, h, cos(a) * r];

// one point of the envelope: round on top, drawn in to a blunt cone towards the load ring
const skin = (t, a, up = 0) => { const s = sin(t), c = cos(t), k = t > 2 ? (t - 2) ** 2 : 0, r = BALL.r + up; return [[sin(a) * s * r * (1 - k * .05), BALL.cy + c * r - k * 1.15, cos(a) * s * r * (1 - k * .05)], [sin(a) * s, c, cos(a) * s]]; };
/** the envelope with its printed seas and craters. glow: how much of it is lit from inside after dark */
export function* envelope(S, glow = .75, fine = false) {
  const n = fine ? 40 : 28, m = fine ? 22 : 15; S.mark(0, glow);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) { const V = (u, v) => skin(u / m * PI, v / n * T2), a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1), k = tint(SKIN, .975 + (j & 1) * .03 + hash(j, 1) * .015 - max(0, i / m - .55) * .16); if (i < m - 1) S.tri(a[0], b[0], c[0], k, [a[1], b[1], c[1]]); if (i) S.tri(a[0], c[0], d[0], k, [a[1], c[1], d[1]]); }
    if (i % 4 === 3) yield;
  }
  for (let q = 0; q < 19; q++) {
    const big = q < 7, t = .5 + hash(q, 11) * 1.75, a = q * 2.4 + hash(q, 12), r = big ? .2 + hash(q, 13) * .16 : .06 + hash(q, 13) * .08, k = mix(SKIN, [.60, .58, .53], big ? .36 : .5), N = big ? 11 : 8;
    const at = (u, e, up) => { const w = r * (.8 + hash(q, u, 14) * .35) * e; return skin(t + cos(u / N * T2) * w, a + sin(u / N * T2) * w / sin(t), up); }, o = at(0, 0, .09), I = Array.from({ length: N }, (_, u) => at(u, .55, .08)), O = Array.from({ length: N }, (_, u) => at(u, 1, .07));
    for (let u = 0; u < N; u++) { const v = (u + 1) % N; S.tri(o[0], I[u][0], I[v][0], tint(k, 1.03), [o[1], I[u][1], I[v][1]]); S.quad(I[u][0], O[u][0], O[v][0], I[v][0], k, [I[u][1], O[u][1], O[v][1], I[v][1]]); }
    if (q % 6 === 5) yield;
  }
  S.mark(0, 0);
}
/** net, load ring, ropes and the gondola down to its floor. far: seen from afar, near: small parts */
export function* rig(far, near, fine = false) {
  const N = 16, eq = fine ? [.32, .52, .72, .92, 1.12, 1.32, 1.52, 1.72, 1.92, 2.12] : [1.45, 1.75, 2.05], low = 2.33, foot = skin(low, 0, .07)[0], fr = hypot(foot[0], foot[2]);
  // ropes of the net over the gores, leaving the skin low down and running to the load ring
  far.mark(0, .4);
  for (let i = 0; i < N; i++) {
    const a = i / N * T2, w = fine ? .03 : .045; let p = skin(fine ? .12 : 1.15, a, .13)[0]; for (const t of [...eq, low]) { if (!fine && t < 1.2) continue; const q = skin(t, a, .13)[0]; far.bar(p, q, w, w, 3, ROPE); p = q; }
    if (fine) for (const t of [.72, 1.12, 1.52, 1.92]) for (const e of [0, .5]) far.bar(skin(t, a + e * T2 / N, .13)[0], skin(t, a + (e + .5) * T2 / N, .13)[0], .018, .018, 3, ROPE);
    far.bar(P3(fr, foot[1], a), P3(BALL.rr, BALL.ring, a), .035, .035, 3, ROPE);
  }
  yield; far.mark(0, 0);
  for (let i = 0; i < N; i++) { const a = i / N * T2, b = (i + 1) / N * T2; far.bar(P3(BALL.rr, BALL.ring, a), P3(BALL.rr, BALL.ring, b), .1, .1, 5, STEEL); if (!(i & 1)) { far.bar(P3(BALL.rr, BALL.ring, a), P3(CAR.r1, CAR.net, a), .028, .028, 3, STEEL); far.bar(P3(BALL.rr * .9, BALL.ring, a), P3(CAR.r0, CAR.net, a), .02, .02, 3, STEEL); } if (!(i & 3)) far.bar(P3(BALL.rr, BALL.ring, a), [0, BALL.ring - 1.3, 0], .035, .035, 3, STEEL); }
  far.bar([0, BALL.ring - 1.5, 0], [0, BALL.ring - 1.1, 0], .16, .16, 7, DARK, 2);
  yield;
  // the gondola: floor, panels outside and inside, rail, posts and net above them. The panel at angle 0 is the gate
  const n = CAR.n, st = T2 / n, { r0, r1, floor: f, wall, net, y0 } = CAR;
  for (let i = 0; i < n; i++) {
    const a = (i - .5) * st, b = a + st, W = (r, h, q) => P3(r, h, q), gate = i === 0, col = tint(gate ? [.86, .70, .28] : WALL, .96 + (i & 1) * .05), so = (p, q, u, v, c) => far.quad(p, q, u, v, c);
    so(W(r0, f, a), W(r1, f, a), W(r1, f, b), W(r0, f, b), DECK); so(W(r0, y0, b), W(r1, y0, b), W(r1, y0, a), W(r0, y0, a), tint(DECK, .7));
    if (!gate) { so(W(r1, y0, a), W(r1, y0, b), W(r1, f + wall, b), W(r1, f + wall, a), col); near.quad(W(r1 - .04, f, b), W(r1 - .04, f, a), W(r1 - .04, f + wall, a), W(r1 - .04, f + wall, b), tint(col, .82)); } else so(W(r1, y0, a), W(r1, y0, b), W(r1, f, b), W(r1, f, a), col);
    so(W(r0, y0, b), W(r0, y0, a), W(r0, f + wall, a), W(r0, f + wall, b), tint(WALL, .85)); near.quad(W(r0 + .04, f, a), W(r0 + .04, f, b), W(r0 + .04, f + wall, b), W(r0 + .04, f + wall, a), tint(WALL, .9));
    for (const r of [r0 + .02, r1 - .02]) { if (r < 2.5 ? i & 1 : 1) far.bar(W(r, f + wall - .1, a), W(r, net, a), .022, .022, 4, STEEL); far.bar(W(r, net, a), W(r, net, b), .03, .03, 4, STEEL); if (gate && r > 2.5) continue; near.bar(W(r, f + wall, a), W(r, f + wall, b), .035, .035, 5, tint(STEEL, 1.15)); for (let k = 1; k < (fine ? 5 : r > 2.5 ? 3 : 1); k++) near.bar(W(r, f + wall + k * .155 * (fine ? 1 : 1.7), a), W(r, f + wall + k * .155 * (fine ? 1 : 1.7), b), .006, .006, 3, DARK); if (r > 2.5) for (let k = 0, m = fine ? 4 : 2; k < m; k++) near.bar(W(r, f + wall, a + st * k / m), W(r, net, a + st * (k + 1) / m), .006, .006, 3, DARK); }
    if (i & 1) { near.mark(0, .9); near.box(...[P3(r0 + .07, f + .1, a + st / 2)].flat(), .05, .05, .05, [1, .93, .75]); near.mark(0, 0); }
    if (i % 6 === 5) yield;
  }
}
/** the gate of the gondola in its panel, shut */
export const gateLeaf = S => { const st = T2 / CAR.n, { r1, floor: f, wall } = CAR, a = -st / 2, b = st / 2, c = [.86, .70, .28]; S.quad(P3(r1, f + .06, a), P3(r1, f + .06, b), P3(r1, f + wall, b), P3(r1, f + wall, a), c); S.quad(P3(r1 - .04, f + .06, b), P3(r1 - .04, f + .06, a), P3(r1 - .04, f + wall, a), P3(r1 - .04, f + wall, b), tint(c, .85)); S.bar(P3(r1 - .02, f + wall, a), P3(r1 - .02, f + wall, b), .035, .035, 5, STEEL); return S; };
export const cable = (S, from, to) => S.bar([0, from, 0], [0, to, 0], .022, .022, 5, [.33, .34, .35]);

const LIST = [
  { k: 'ball', x: AT[0], z: AT[1], r: 40, yaw: AT[2] }, { k: 'dock', x: AT[0], z: AT[1], r: 20, yaw: AT[2] },
  { k: 'sejong', x: -4697, z: 4380.4, r: 8, yaw: -.75 }, { k: 'tools', x: -4697, z: 4380.4, r: -60, yaw: 0 }, { k: 'flag', x: -4987.6, z: 4552.9, r: 60, yaw: .5 },
  { k: 'sajeong', x: -4633.6, z: 4255.4, r: -40, yaw: 0 }, { k: 'palgak', x: -4655, z: 4262, r: -20, yaw: 0 },
];
export const sites = (_, x, z, r) => LIST.filter(s => (s.k !== 'ball' || !globalThis.__game?.scene?.userData?.seouldalUp) && hypot(x - s.x, z - s.z) < r + s.r);

// a body turned on a lathe that may lean and be flat: rings [y, half width, half depth, z offset], rounded shading
function turned(S, L, n, col, { cap = true, a0 = 0, a1 = T2 } = {}) {
  const at = (i, j) => { const [y, rx, rz, oz = 0] = L[i], a = a0 + (a1 - a0) * j / n, p = L[max(0, i - 1)], q = L[min(L.length - 1, i + 1)], sl = (p[1] + p[2] - q[1] - q[2]) / 2 / (q[0] - p[0] || 1), nx = sin(a) / rx, nz = cos(a) / rz, l = hypot(nx, nz), m = hypot(1, sl); return [[sin(a) * rx, y, oz + cos(a) * rz], [nx / l / m, sl / m, nz / l / m]]; };
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < n; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j), k = typeof col === 'function' ? col(i, j, n) : col; S.quad(a[0], b[0], c[0], d[0], k, [a[1], b[1], c[1], d[1]]); }
  if (cap) { const e = L.length - 1, o = [0, L[e][0] + L[e][1] * .12, L[e][3] || 0]; for (let j = 0; j < n; j++) S.tri(at(e, j)[0], at(e, j + 1)[0], o, typeof col === 'function' ? col(e - 1, j, n) : col); }
}

const make = {
  * ball({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z); far.at(x, y, z, yaw); near.at(x, y, z, yaw); yield* envelope(far); yield* rig(far, near); cable(far, .1, BALL.ring - 1.2);
    if (!globalThis.__game?.scene?.userData?.sights?.all?.find(s => s.id === 'seouldal')?.made) out.solid(x, z, 1.6, y + 2.4); // the sight module brings the walls of the gondola
  },
  * dock({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z), W = (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v], gh = (u, v) => env.H(...W(u, v)) - y; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    // platform: a low round deck with a yellow rim and the pit of the pulley in the middle, a gravel ring round it
    const O = (r, n = 28) => Array.from({ length: n }, (_, i) => [sin(i / n * T2) * r, cos(i / n * T2) * r]), n = 28; far.mark(.5, 0);
    for (let i = 0; i < n; i++) { const a = i / n * T2, b = (i + 1) / n * T2, q = (r, h, t) => P3(r, h, t), g = (r, t) => { const p = P3(r, 0, t); p[1] = gh(p[0], p[2]) + .035; return p; }, ring = (ra, ha, rb, hb, c) => far.quad(q(ra, ha, a), q(rb, hb, a), q(rb, hb, b), q(ra, ha, b), c); ring(.75, .1, 4.35, .1, tint(CONC, .96 + hash(i >> 2, 5) * .07)); ring(4.35, .1, PAD, .1, i & 1 ? [.80, .66, .20] : DARK); far.quad(q(PAD, .1, a), q(PAD, -.5, a), q(PAD, -.5, b), q(PAD, .1, b), tint(CONC, .8)); far.quad(q(PAD, .02, a), g(8.6, a), g(8.6, b), q(PAD, .02, b), tint([.55, .53, .48], .93 + hash(i, 6) * .12)); ring(0, -.7, .75, -.7, DARK); far.quad(q(.75, -.7, a), q(.75, .1, a), q(.75, .1, b), q(.75, -.7, b), tint(CONC, .5)); }
    far.mark(0, 0); near.box(0, -.7, 0, .5, .55, .3, [.70, .57, .18]); near.bar([-.1, -.12, 0], [.1, -.12, 0], .3, .3, 12, STEEL, 2); yield;
    // cable channel and winch house behind, with louvres
    const wz = -11.4, wy = gh(0, wz); for (let v = -PAD; v > wz + 1.4; v -= 1.1) { const h = max(gh(0, v), gh(0, v - 1.1)); far.box(0, h - .3, v - .55, .5, .36, 1.06, tint(STEEL, .72 + hash(v * 10 | 0, 3) * .08)); }
    far.box(0, wy - .4, wz, 4.3, .55, 2.5, tint(CONC, .9)); far.box(0, wy + .15, wz, 4, 1.5, 2.2, [.74, .76, .76], { top: [.58, .60, .61] }); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) near.box(s * 1.05, wy + .5 + k * .16, wz + 1.11, 1.4, .05, .05, tint(STEEL, .62)); near.box(0, wy + .2, wz + 1.11, .5, 1.3, .04, [.42, .46, .48]); near.box(1.6, wy + 1.65, wz, .35, .25, .35, [.85, .55, .16]); for (const s of [-1.2, 0, 1.2]) out.solid(...W(s, wz), 1, y + wy + 1.7); yield;
    // mooring blocks and flood lamps that light the ball from below
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * T2, p = P3(7.2, 0, a), h = gh(p[0], p[2]); near.box(p[0], h - .2, p[2], .5, .42, .5, CONC, { yaw: a }); near.bar([p[0], h + .2, p[2]], [p[0], h + .36, p[2]], .05, .05, 5, STEEL, 1); if (i & 1) { const q = P3(9.4, 0, a), g = gh(q[0], q[2]); far.box(q[0], g - .1, q[2], .4, .35, .28, DARK, { yaw: a }); far.mark(0, 1); far.box(q[0] - sin(a) * .03, g + .25, q[2] - cos(a) * .03, .32, .03, .2, [1, .96, .84], { yaw: a }); far.mark(0, 0); } }
    // fence, open at the gate towards +z
    const M = 28; for (let i = 1; i < M; i++) {
      const p = i / M * T2, q = (i + 1) / M * T2, a = P3(FENCE, 0, p), b = P3(FENCE, 0, q); a[1] = gh(a[0], a[2]); b[1] = gh(b[0], b[2]); if (!env.free(...W(a[0], a[2]), .3)) continue; far.box(a[0], a[1] - .2, a[2], .07, 1.35, .07, STEEL, { yaw: p });
      const m = W((a[0] + b[0]) / 2, (a[2] + b[2]) / 2); if (i < M - 1 && env.free(...m, .4) && env.free(...W(b[0], b[2]), .3)) { for (const [h, w, o] of [[1.1, .03, far], [.12, .025, far], [.45, .01, near], [.78, .01, near]]) o.bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], w, w, 4, STEEL); for (let k = 1; k < 5; k++) { const t = k / 5, c = [0, 1, 2].map(e => a[e] + (b[e] - a[e]) * t); near.bar([c[0], c[1] + .12, c[2]], [c[0], c[1] + 1.1, c[2]], .009, .009, 3, STEEL); } for (const t of [.25, .75]) out.solid(...W(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t), .35, y + (a[1] + b[1]) / 2 + 1.15); }
      if (i % 6 === 5) yield;
    }
    // ticket booth beside the gate, its counter to the outside, and the queue rail
    const [bx, bz] = BOOTH, B = W(bx, bz), by = min(gh(bx - 2, bz - 1), gh(bx + 2, bz - 1), gh(bx - 2, bz + 1), gh(bx + 2, bz + 1)) , fy = env.H(...B) - y, WH = [.84, .85, .84], NV = [.17, .22, .36];
    if (env.free(...B, 2)) {
      far.box(bx, by - .3, bz, 4.6, fy - by + .4, 2.6, tint(CONC, .9)); far.box(bx, fy + .1, bz, 4.4, .95, 2.4, WH); for (const s of [-1, 1]) far.box(bx + s * 1.95, fy + 1.05, bz, .5, 1.15, 2.4, WH); far.box(bx, fy + 1.05, bz - 1.05, 3.4, 1.15, .3, WH); far.box(bx, fy + 2.2, bz, 4.4, .55, 2.4, NV); far.box(bx, fy + 2.75, bz + .1, 4.8, .12, 2.9, [.36, .38, .41]);
      far.mark(0, .55); far.quad([bx - 1.7, fy + 1.05, bz + .95], [bx + 1.7, fy + 1.05, bz + .95], [bx + 1.7, fy + 2.2, bz + .95], [bx - 1.7, fy + 2.2, bz + .95], [.46, .50, .52]); far.mark(0, 0);
      near.box(bx, fy + 1.0, bz + 1.3, 3.5, .07, .5, STEEL, { bottom: true }); for (const u of [-1.7, -.57, .57, 1.7]) near.box(bx + u, fy + 1.05, bz + 1.0, .06, 1.15, .06, DARK); near.box(bx + .1, fy + 1.12, bz + .98, .5, .32, .03, DARK); near.mark(0, .8); for (const u of [-1.1, 1.1]) near.box(bx + u, fy + 2.14, bz + 1.15, .8, .04, .12, [1, .95, .82], { bottom: true }); near.mark(0, 0);
      const T = (u, h, hw, t, H, c) => out.text(t, ...W(bx + u, bz + 1.225), sin(yaw), cos(yaw), hw, y + fy + h, H, c); T(-.7, 2.27, 1.25, '서울달 매표소', .4, [1, .96, .82]); T(1.35, 2.33, .6, 'TICKET', .24, [.9, .9, .9]);
      for (const s of [-1.1, 1.1]) out.solid(...W(bx + s, bz), 1.15, y + fy + 2.8);
      for (let k = 0; k < 4; k++) { const u = bx - 2 + k * 1.35, h = gh(u, bz + 3); near.bar([u, h, bz + 3], [u, h + .95, bz + 3], .03, .03, 5, STEEL, 1); near.bar([u, h, bz + 3], [u, h + .04, bz + 3], .16, .14, 8, DARK, 1); if (k < 3) near.bar([u, h + .88, bz + 3], [u + 1.35, gh(u + 1.35, bz + 3) + .88, bz + 3], .022, .022, 4, NV); }
    }
    yield;
    // board at the gate: the moon over the river
    const gx = -3.4, gz = FENCE + .6, g = gh(gx, gz); if (env.free(...W(gx, gz), .6)) { near.box(gx - .75, g - .2, gz, .08, 2.3, .08, DARK); near.box(gx + .75, g - .2, gz, .08, 2.3, .08, DARK); far.box(gx, g + .75, gz, 1.5, 1.3, .07, NV); near.mark(0, .4); for (let k = 0; k < 14; k++) { const e = k / 14 * T2, h = (k + 1) / 14 * T2; near.tri([gx - .45, g + 1.55, gz + .05], [gx - .45 + sin(h) * .26, g + 1.55 + cos(h) * .26, gz + .05], [gx - .45 + sin(e) * .26, g + 1.55 + cos(e) * .26, gz + .05], SKIN); } near.mark(0, 0); out.text('서울달', ...W(gx + .26, gz + .05), sin(yaw), cos(yaw), .4, y + g + 1.4, .3, [1, .95, .8]); out.text('SEOULDAL 130m', ...W(gx, gz + .05), sin(yaw), cos(yaw), .62, y + g + .92, .17, [.85, .88, .95]); out.solid(...W(gx, gz), .4, y + g + 2.1); }
  },
  // the king stands on a stepped granite pedestal, open book in the left hand; panels in a half ring behind him
  * sejong({ x, z, yaw }, env, out) {
    const { far, near } = out, y = min(...[[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([a, b]) => env.H(x + a, z + b))), W = (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v]; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    far.box(0, -.4, 0, 7.6, .62, 7.6, tint(GRANITE, .92)); far.box(0, .22, 0, 6.6, .2, 6.6, GRANITE); far.box(0, .42, 0, 4.4, .45, 4.4, tint(GRANITE, 1.04)); far.box(0, .87, 0, 3.4, 2.7, 3.4, tint(GRANITE, .98), { taper: .92 }); far.box(0, 3.57, 0, 3.6, .28, 3.6, tint(GRANITE, 1.06), { bottom: true }); far.box(0, 3.85, 0, 2.6, .25, 2.6, BRONZE);
    near.quad(...[[-1.2, 1.5, 1.70], [1.2, 1.5, 1.70], [1.2, 2.9, 1.64], [-1.2, 2.9, 1.64]], [.30, .29, .27]); out.text('세종대왕', ...W(0, 1.76), sin(yaw), cos(yaw), 1, y + 1.85, .62, [.86, .80, .62]); yield;
    const b = 4.1, B = (y0, ...r) => [b + y0, ...r], shade = (i, j, n) => tint(BRONZE, .92 + (hash(j, i >> 2, 9) - .5) * .22);
    // robe down to the boots, belt, chest, shoulders
    turned(far, [B(0, 1.02, .82), B(.5, .98, .80), B(1.6, .86, .70), B(2.7, .78, .60), B(3.25, .74, .55), B(3.8, .82, .56), B(4.35, .86, .52), B(4.62, .56, .40), B(4.72, .26, .26)], 16, shade); yield;
    far.box(0, b, .62, .95, .18, .75, tint(BRONZE, .8)); turned(near, [[b + 3.12, .82, .63], [b + 3.32, .80, .61]], 16, tint(BRONZE, 1.35), { cap: false });
    // sleeves: wide, the left arm forward with the book, the right one lowered
    const arm = (s, el, ha) => { far.bar([s * .74, b + 4.25, 0], el, .34, .36, 8, BRONZE); far.bar(el, ha, .36, .46, 8, tint(BRONZE, .95), 1); far.rock(ha[0] - s * .02, ha[1] + .03, ha[2] + .16, .15, .15, .2, tint(BRONZE, 1.2), { sunk: .5, rough: .05, smooth: true }); }; arm(1, [1.12, b + 3.2, .22], [.86, b + 3.15, .98]); arm(-1, [-1.18, b + 3.2, .2], [-1.02, b + 2.5, .82]);
    far.box(1.1, b + 2.0, .7, .42, 1.1, .3, tint(BRONZE, .9), { taper: 1.1 }); far.box(-1.1, b + 1.5, .55, .42, 1.1, .3, tint(BRONZE, .9), { taper: 1.1 });
    for (const s of [-1, 1]) far.quad(...(s > 0 ? [[.8, b + 3.3, 1.02], [1.28, b + 3.38, .98], [1.28, b + 3.86, 1.3], [.8, b + 3.78, 1.34]] : [[.32, b + 3.38, .98], [.8, b + 3.3, 1.02], [.8, b + 3.78, 1.34], [.32, b + 3.86, 1.3]]).map(p => [p[0], p[1], p[2] + .1]).reverse(), tint(BRONZE, 1.5)).quad(...(s > 0 ? [[.8, b + 3.3, 1.02], [1.28, b + 3.38, .98], [1.28, b + 3.86, 1.3], [.8, b + 3.78, 1.34]] : [[.32, b + 3.38, .98], [.8, b + 3.3, 1.02], [.8, b + 3.78, 1.34], [.32, b + 3.86, 1.3]]).map(p => [p[0], p[1], p[2] + .14]), tint(BRONZE, .95)); yield;
    // head, beard, the winged cap of a king with its high back and the two upright wings
    turned(far, [[b + 4.66, .2, .2, .02], [b + 4.8, .27, .29, .05], [b + 5.0, .315, .35, .05], [b + 5.2, .31, .35, .03], [b + 5.36, .3, .34, .02]], 12, tint(BRONZE, 1.12)); far.box(0, b + 4.42, .31, .26, .46, .14, tint(BRONZE, .9), { taper: 1.5 }); near.box(0, b + 4.98, .4, .09, .16, .09, tint(BRONZE, 1.2)); for (const s of [-1, 1]) { near.box(s * .12, b + 5.08, .385, .1, .035, .03, tint(BRONZE, .55)); near.box(s * .32, b + 4.95, .02, .05, .16, .1, BRONZE); }
    turned(far, [[b + 5.24, .345, .385, .0], [b + 5.5, .34, .37, -.02], [b + 5.52, .30, .28, -.1], [b + 5.8, .25, .2, -.13]], 12, tint(BRONZE, .8)); for (const s of [-1, 1]) far.box(s * .13, b + 5.42, -.36, .17, .52, .035, tint(BRONZE, .85), { yaw: s * .2 });
    // the dragon roundel on the chest
    for (let k = 0; k < 10; k++) { const p = k / 10 * T2, q = (k + 1) / 10 * T2; near.tri([0, b + 3.92, .6], [sin(p) * .26, b + 3.92 + cos(p) * .26, .57], [sin(q) * .26, b + 3.92 + cos(q) * .26, .57], tint(BRONZE, 1.45)).tri([0, b + 3.92, .6], [sin(q) * .26, b + 3.92 + cos(q) * .26, .57], [sin(p) * .26, b + 3.92 + cos(p) * .26, .57], tint(BRONZE, 1.45)); }
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.solid(...W(u * 1.4, v * 1.4), 1.6, y + 8); yield;
    // eight relief panels, four on each side behind him
    for (let k = 0; k < 8; k++) { const a = PI + (k - 3.5) * .33, r = 7.4, px = sin(a) * r, pz = cos(a) * r, [wx, wz] = W(px, pz); if (!env.free(wx, wz, 1)) continue; const h = env.H(wx, wz) - y, q = (u, e) => [px + cos(a) * u - sin(a) * e, pz - sin(a) * u - cos(a) * e]; far.box(px, h - .3, pz, 2.2, .75, .7, tint(GRANITE, .93), { yaw: a }); far.box(px, h + .45, pz, 2.0, 1.75, .32, GRANITE, { yaw: a }); { const [cx, cz] = q(0, .15); far.box(cx, h + .6, cz, 1.7, 1.4, .06, tint(BRONZE, 1.15), { yaw: a }); } for (let g = 0; g < 7; g++) { const [cx, cz] = q(-.68 + g * .225, .2), t = .5 + hash(k, g, 3) * .5; near.box(cx, h + .68, cz, .15, t, .07, tint(BRONZE, 1.3 + hash(g, k) * .4), { yaw: a, taper: .7 }); near.rock(cx, h + .72 + t, cz, .07, .08, .06, tint(BRONZE, 1.5), { sunk: .3, sides: 5, rows: 1 }); } out.solid(wx, wz, .7, y + h + 2.2); if (k & 1) yield; }
  },
  // the instruments of his time beside the paths, each on a granite base where the map has them
  * tools(_, env, out) {
    const { far, near } = out; let O; const put = (mx, mz, w, h) => { let x = mx, z = mz, ok = false; for (let i = 0; i < 49 && !ok; i++) { const d = Math.ceil(i / 8) * .7, a = i * PI / 4; x = mx + sin(a) * d; z = mz + cos(a) * d; ok = env.free(x, z, w / 2 + .2); } if (!ok) return false; /* beside the path, at most 4.2 m from the mapped point */ const y = env.H(x, z); O = [x, y, z, .8]; far.at(x, y, z, .8); near.at(x, y, z, .8); far.box(0, -.3, 0, w + .5, .5, w + .5, tint(GRANITE, .9)); far.box(0, .2, 0, w, h, w, GRANITE); out.solid(x, z, w / 2, y + 2); return true; };
    // sundial: a bronze bowl on four legs, open to the sky, its pointer in it
    if (put(-4698.9, 4392.5, 1.1, .55)) { const L = [], n = 14; for (let i = 0; i <= 4; i++) { const t = PI / 2 + i / 4 * PI / 2; L.push([1.42 + cos(t) * .42, sin(t) * .46]); } for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) { const p = (k, q, e) => P3(L[k][1] * e, L[k][0] + (1 - e) * .5, q / n * T2); far.quad(p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1), p(i, j, 1), tint(BRONZE, 1.1)); far.quad(p(i, j, .9), p(i, j + 1, .9), p(i + 1, j + 1, .9), p(i + 1, j, .9), tint(BRONZE, 1.35)); } for (let j = 0; j < n; j++) far.quad(P3(.46, 1.42, j / n * T2), P3(.46, 1.42, (j + 1) / n * T2), P3(.4, 1.47, (j + 1) / n * T2), P3(.4, 1.47, j / n * T2), tint(BRONZE, 1.4)); near.bar([0, 1.1, -.3], [0, 1.42, .02], .03, .008, 5, tint(BRONZE, 1.6)); for (let i = 0; i < 4; i++) near.bar(P3(.42, .75, i * PI / 2 + .8), P3(.4, 1.2, i * PI / 2 + .8), .05, .04, 5, BRONZE); }
    yield;
    // water clock: three jars on steps and the two tall cylinders with the ball rack
    if (put(-4695.4, 4368.2, 2.6, .3)) { const jar = (x, z, y, r, h) => { far.box(x, .5, z, r * 2.2, y - .5, r * 2.2, tint(GRANITE, .95)); const c = tint(BRONZE, 1.3); far.bar([x, y, z], [x, y + h * .5, z], r * .72, r, 12, c); far.bar([x, y + h * .5, z], [x, y + h, z], r, r * .84, 12, c, 1); }; jar(-.8, -.7, 1.7, .5, .8); jar(-.1, -.7, 1.15, .4, .6); jar(.45, -.7, .8, .33, .5); for (const s of [0, 1]) { far.bar([-.4 + s * .8, .5, .35], [-.4 + s * .8, 2.2, .35], .2, .2, 12, tint(BRONZE, 1.2), 1); } far.box(.0, 2.35, .35, 1.6, .5, .4, [.36, .22, .15]); near.box(0, 2.3, .35, 1.8, .06, .5, [.28, .17, .12]); }
    yield;
    // celestial globe of rings in a stand of dragons
    if (put(-4685.5, 4384.6, 1.5, .5)) { const c = [0, 1.75, 0], C = tint(BRONZE, 1.5), rg = (r, u, v, w) => { for (let i = 0; i < 16; i++) { const p = i / 16 * T2, q = (i + 1) / 16 * T2, f = t => c.map((o, e) => o + r * (u[e] * cos(t) + v[e] * sin(t))); far.bar(f(p), f(q), w, w, 4, C); } }; rg(.72, [1, 0, 0], [0, 0, 1], .035); rg(.7, [1, 0, 0], [0, 1, 0], .035); rg(.62, [0, .8, .6], [1, 0, 0], .028); rg(.56, [0, -.5, .86], [1, 0, 0], .025); far.rock(0, 1.75, 0, .12, .12, .12, C, { sunk: .5, rough: 0, smooth: true }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; far.bar(P3(.62, .7, a), P3(.5, 1.2, a), .08, .06, 6, BRONZE); far.bar(P3(.5, 1.2, a), P3(.74, 1.75, a), .06, .04, 6, BRONZE); } }
    yield;
    // rain gauge: a plain iron cylinder on a stone block
    if (put(-4710.1, 4376.2, .8, .7)) { far.bar([0, .9, 0], [0, 1.28, 0], .13, .13, 12, tint(BRONZE, 1.1)); far.bar([0, 1.28, 0], [0, 1.0, 0], .11, .11, 12, DARK); near.bar([0, .9, 0], [0, .95, 0], .16, .16, 12, BRONZE, 1); near.box(.7, .2, .3, .06, 1, .06, STEEL); near.box(.7, 1.1, .3, .5, .35, .05, [.30, .28, .24]); }
  },
  // 50 m pole with the national flag on it, 12 m by 8 (its size is an estimate): the flag hangs a little in the wind
  * flag({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z); if (env.road(x, z, .2)?.d < -1.5) return; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    const O = Array.from({ length: 12 }, (_, i) => [sin(i / 12 * T2) * 2.4, cos(i / 12 * T2) * 2.4]); far.slab(O, -.3, .35, tint(GRANITE, .95), { top: GRANITE }); far.bar([0, .3, 0], [0, 25, 0], .42, .3, 12, [.80, .82, .83]); far.bar([0, 25, 0], [0, 50, 0], .3, .16, 10, [.80, .82, .83], 1); far.rock(0, 50.2, 0, .34, .34, .34, [.80, .64, .24], { sunk: .3, rough: 0, smooth: true, sides: 8 }); near.box(0, .35, .42, .4, 1.1, .1, STEEL); out.solid(x, z, .7, y + 5); yield;
    // cloth: u along the pole side to the free end, v up. Both faces
    const L = 12, H = 8, q = (u, v, s = 0) => { const k = sin(u * 5.2 + v * .7) * .55 * u + s * .03; return [.35 + u * L * .97, 49 - H + v * H - u * u * 1.1, k]; }, both = (a, b, c, d, col) => { far.quad(q(...a, 1), q(...b, 1), q(...c, 1), q(...d, 1), col); far.quad(q(...d, -1), q(...c, -1), q(...b, -1), q(...a, -1), tint(col, .96)); }, WHT = [.93, .93, .92]; for (let i = 0; i < 10; i++) both([i / 10, 0], [(i + 1) / 10, 0], [(i + 1) / 10, 1], [i / 10, 1], WHT); yield;
    const e = (r, a, s) => { const [p0, p1] = [r * cos(a) / L, r * sin(a) / H], p = q(.5 + p0, .5 + p1, s * 3); return p; }, tilt = -atan2(2, 3), D = H / 2, N = 20, RED = [.80, .16, .20], BLU = [.08, .28, .60], arc = (cx, cy, r, a0, a1, col, m) => { for (let i = 0; i < m; i++) for (const s of [1, -1]) { const f = a => { const px = cx + r * cos(a), py = cy + r * sin(a); return e(hypot(px, py), atan2(py, px), s); }, o = e(hypot(cx, cy), atan2(cy, cx), s), A = f(a0 + (a1 - a0) * i / m), B = f(a0 + (a1 - a0) * (i + 1) / m); s > 0 ? far.tri(o, A, B, col) : far.tri(o, B, A, col); } }, R0 = D / 2;
    arc(0, 0, R0, tilt, tilt + PI, RED, N / 2); arc(0, 0, R0, tilt + PI, tilt + T2, BLU, N / 2);
    { const h = R0 / 2, lift = far; const cx = cos(tilt) * h, cy = sin(tilt) * h, e2 = (px, py, s) => q(.5 + px / L, .5 + py / H, s * 5), half = (X, Y, a0, col) => { for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const f = a => e2(X + h * cos(a), Y + h * sin(a), s), o = e2(X, Y, s), A = f(a0 + PI * i / 8), B = f(a0 + PI * (i + 1) / 8); s > 0 ? lift.tri(o, A, B, col) : lift.tri(o, B, A, col); } }; half(-cx, -cy, tilt + PI, RED); half(cx, cy, tilt, BLU); }
    yield;
    // the four trigrams: solid and broken bars, 1/2 of the disc wide, square to the diagonals
    const BLK = [.10, .10, .11]; for (const [sx, sy, bars] of [[-1, 1, '111'], [1, 1, '010'], [-1, -1, '101'], [1, -1, '000']]) { const l = hypot(3, 2), dx = sx * 3 / l, dy = sy * 2 / l, c = R0 * 2 * .95; bars.split('').forEach((b, i) => { const m = c + (i - 1) * R0 * .26; for (const [p0, p1] of b === '1' ? [[-.5, .5]] : [[-.5, -.05], [.05, .5]]) { const pt = (u, v, s) => { const X = dx * (m + v) - dy * u, Y = dy * (m + v) + dx * u; return q(.5 + X / L, .5 + Y / H, s * 3); }, w = R0 * .085; for (const s of [1, -1]) { const A = [pt(p0 * R0, -w, s), pt(p1 * R0, -w, s), pt(p1 * R0, w, s), pt(p0 * R0, w, s)]; far.quad(...(s > 0 ? A.reverse() : A), BLK); } } }); }
  },
  * sajeong(s, env, out) { yield* pavilion(s, env, out, 4, 1.5, '사모정'); },
  * palgak(s, env, out) { yield* pavilion(s, env, out, 8, 3.13, '팔각정'); },
};
function* pavilion({ x, z, yaw }, env, out, n, a, name) { const s = { x, z, yaw, n, a, b: a, seed: n, name }; for (const t of ['p', 'q']) yield* walks.build({ ...s, t }, env, out); }

export function* build(s, env, out) { yield* make[s.k](s, env, out); }
