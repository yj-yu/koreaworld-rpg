// Gyeongju Hyanggyo, Gyo-dong. Published (encykorea.aks.ac.kr E0002934, dh.aks.ac.kr heritage
// wiki): shrine court in front, lecture court behind; shrine hall one storey, three by three
// bays, gable roof; east and west side shrines, lecture hall, two dormitories, book store,
// inner and outer gates. Plan, sizes, angle and position of all nine buildings: OpenStreetMap
// (ODbL); ground steps: terrain model. Estimated: heights, bay counts of the other halls,
// gable roofs there, door types, colours, walls and paving.
// Local frame: x across the axis (east), z down the axis (south), origin near the shrine hall.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, place, giwaRoof, steps, tone, outEdges, rewind, boxPts } from '../andong/hanok.mjs';

export const RY = .309;
/** Middle, half eave sizes, ground level and facing (0 south, 1 east, -1 west). */
export const H = {
  shrine: { x: -.4, z: 8.6, X: 8.9, Z: 7, y: 0 }, east: { x: 19.1, z: 20.8, X: 20, Z: 4, y: -.3, f: -1 }, west: { x: -18.8, z: 22, X: 20, Z: 4, y: -.3, f: 1 },
  hall: { x: 0, z: -27.9, X: 9.9, Z: 7.1, y: 1 }, dormE: { x: 16.2, z: -14.5, X: 9.1, Z: 3.8, y: .5, f: -1 }, dormW: { x: -15, z: -14.4, X: 9.1, Z: 3.8, y: .5, f: 1 },
  gate: { x: 0, z: 45.3, X: 4.3, Z: 2.2, y: -1.6 }, outer: { x: 1.8, z: 62.3, X: 4.1, Z: 2.3, y: -2.8 }, store: { x: 19.9, z: -47.9, X: 2.85, Z: 1.95, y: 1.9 },
};
const Zs = [-55, -45, -35, -25, -15, -5, 5, 15, 25, 35, 45, 55, 65], Gs = [2.4, 2, 1.5, .9, .5, .3, -.1, -.6, -.9, -1.3, -1.7, -2.4, -2.8];
export const ground = z => { let i = 0; while (i < Zs.length - 2 && z > Zs[i + 1]) i++; return Gs[i] + (Gs[i + 1] - Gs[i]) * Math.max(0, Math.min(1, (z - Zs[i]) / 10)); };
const RED = 0x74463a, WOOD = 0x77604a, PL = 0xd3ccbb, PAPER = 0xdad1ba;
export const WALLS = [[-24.4, -40.5, 24.4, -40.5], [24.4, -40.5, 24.4, 45.3], [-24.4, 45.3, -24.4, -40.5], [-24.4, 45.3, -4.1, 45.3], [4.1, 45.3, 24.4, 45.3], [-24.4, -2, -2, -2], [2, -2, 24.4, -2]];

/** Plain stone base: faces and cap in the standard version, block joints up close. */
function terrace({ b, d }, x0, x1, z0, z1, y0, y1) {
  addBox(b, x0, x1, y0, y1 - .16, z0, z1, 0xa8a297, 0, { top: false }); addBox(b, x0 - .06, x1 + .06, y1 - .16, y1, z0 - .06, z1 + .06, 0xb3ada2);
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    for (let r = 0, y = y1 - .16; r < 2 && y > y0; r++, y -= .5) { const n = Math.max(2, Math.round(e.len / 3.4)), lo = Math.max(y0, y - .5); if (r) e.quad(d, 0, e.len, y - .015, y + .015, .012, C.joint); for (let i = 1; i < n; i++) { const t = e.len * (i + (r ? .5 : 0)) / n; e.quad(d, t - .015, t + .015, lo, y, .012, C.joint); } }
  });
}
/** Post and beam walls. Panels and posts always, lattice, studs and base stones up close. */
function body({ b, d }, { xs, zs, y0, y1, r, wood, round = 4, inner = false, head = .3, sides, opt }) {
  const x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), dark = tone(wood, .75), v0 = y0 + .22, v1 = y1 - head;
  for (const x of xs) for (const z of zs) {
    if (!inner && x > x0 && x < x1 && z > z0 && z < z1) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .9, sides: round, hex: wood, capTop: false }); if (!inner || z === z1) addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .05, y1: y0 + .16, r0: r * 1.8, r1: r * 1.5, sides: 4, hex: C.granite });
  }
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const t = sides[['front', 'right', 'back', 'left'][i]], cut = i % 2 ? zs.slice().reverse() : i ? xs.slice().reverse() : xs;
    if (t !== 'none') e.bar(b, -.1, e.len + .1, v1, y1, -.1, .1, wood);
    for (let k = 0; k + 1 < cut.length; k++) {
      const s0 = Math.abs(cut[k] - cut[0]) + r * .7, s1 = Math.abs(cut[k + 1] - cut[0]) - r * .7, type = Array.isArray(t) ? t[k] : t, m = (s0 + s1) / 2, w = s1 - s0;
      if (type === 'open' || type === 'none') continue;
      e.quad(b, s0, s1, y0, v0, .05, wood);
      if (type === 'door') {
        const hip = v0 + (v1 - v0) * .22, n = opt.leaves ?? 2; e.quad(b, s0, s1, v0, hip, -.03, tone(wood, .9)); e.quad(b, s0, s1, hip, v1, -.05, opt.paper);
        for (let j = 0; j <= n; j++) { const a = s0 + w * j / n; e.quad(j === n / 2 ? b : d, Math.max(s0, a - .06), Math.min(s1, a + .06), v0, v1, 0, tone(wood, .85)); }
        for (let j = 0; j < n; j++) for (let q = 1; q < 4; q++) { const a = s0 + w * (j + q / 4) / n; e.quad(d, a - .015, a + .015, hip, v1, -.035, dark); }
        for (const q of [.3, .7]) { const v = hip + (v1 - hip) * q; e.quad(d, s0, s1, v - .03, v + .03, -.03, dark); }
      } else if (type === 'plank') {
        e.quad(b, s0, s1, v0, v1, -.05, wood); const n = Math.round(w / .5); for (let j = 1; j < n; j++) e.quad(d, s0 + w * j / n - .02, s0 + w * j / n + .02, v0, v1, -.035, tone(wood, .6));
      } else {
        e.quad(b, s0, s1, v0, v1, -.05, opt.plaster); const a = v0 + (v1 - v0) * .42; e.quad(b, s0, s1, a, a + .14, .02, wood);
        if (type === 'window') { e.quad(b, m - .6, m + .6, a + .14, v1 - .15, -.02, opt.paper); for (const u of [-.6, 0, .6]) e.quad(d, m + u - .04, m + u + .04, a + .14, v1 - .15, .01, wood); for (const u of [-.3, .3]) e.quad(d, m + u - .012, m + u + .012, a + .14, v1 - .15, 0, dark); } else e.quad(d, m - .07, m + .07, v0, v1, 0, wood);
      }
    }
  });
}
/** Light gable roof for the smaller buildings: curved slopes, soffit, boards, ridge. */
function gable({ b, d }, { X, Z, y, h, wx, wz, nu = 2, gap = 1.5 }) {
  const N = 2, T = [0, .42, 1], f = t => .62 * t + .38 * t * t, Y = (x, t) => y + h * f(t) + .24 * Math.abs(x / X) ** 3 * (1 - t) + .12 * (x / X) ** 2 * t, xs = Array.from({ length: nu + 1 }, (_, i) => -X + 2 * X * i / nu);
  for (const s of [-1, 1]) {
    for (let i = 0; i < nu; i++) { const [a, c] = [xs[i], xs[i + 1]];
      for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]]; b.pushQuad(0, [a, Y(a, p), s * Z * (1 - p)], [c, Y(c, p), s * Z * (1 - p)], [c, Y(c, q), s * Z * (1 - q)], [a, Y(a, q), s * Z * (1 - q)], C.tile, [0, 1, s * h / Z]); }
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, Y(c, 0), s * Z], [a, Y(a, 0), s * Z], 0x5a554d, [0, 0, s]);
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, y + h * f(1 - wz / Z) - .1, s * wz], [a, y + h * f(1 - wz / Z) - .1, s * wz], 0x94816a, [0, -1, 0]); }
    const m = Math.round(2 * X / gap);
    for (let i = 0; i < m; i++) { const x = -X + (i + .5) * 2 * X / m; for (const [p, q] of [[0, .42], [.42, 1]]) { d.pushQuad(0, [x - .15, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, q) + .1, s * Z * (1 - q)], [x - .13, Y(x, q) + .1, s * Z * (1 - q)], C.rib, [0, 1, s * h / Z]); } }
    for (let x = -X + .6; x < X; x += 2.2) d.pushQuad(0, [x - .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, y + h * f(1 - wz / Z) - .16, s * wz], [x - .09, y + h * f(1 - wz / Z) - .16, s * wz], 0x5f4c3a, [0, -1, 0]);
    // Gable wall, verge board and the short ridge down the verge.
    for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]], E = s * X; for (const k of [-1, 1]) { const P = (t, u) => [E, Y(X, t) + u, k * Z * (1 - t)], I = (t, u) => [E - s * .34, Y(X, t) + u, k * Z * (1 - t)]; b.pushQuad(0, P(p, -.36), P(q, -.36), P(q, .22), P(p, .22), 0x4a4a48, [s, 0, 0]); b.pushQuad(0, P(p, .22), P(q, .22), I(q, .22), I(p, .22), C.tileDark, [0, 1, 0]); if (j) b.pushQuad(0, I(p, 0), I(q, 0), I(q, .22), I(p, .22), C.tileDark, [-s, 0, 0]); } }
    const g = 1 - wz / Z; b.pushTri(0, [s * wx, y + h * f(g) - .2, -wz], [s * wx, y + h * f(g) - .2, wz], [s * wx, Y(0, 1) - .1, 0], PL, [s, 0, 0]); for (const k of [-1, 1]) b.pushQuad(0, [s * X, Y(X, g) - .34, k * wz], [s * X, Y(X, 1) - .34, 0], [s * wx, Y(X, 1) - .34, 0], [s * wx, Y(X, g) - .34, k * wz], 0x94816a, [0, -1, 0]);
  }
  addBox(b, -X, X, Y(0, 1) - .12, Y(X, 1) + .32, -.16, .16, C.tileDark);
  for (const s of [-1, 1]) addBox(b, s * X - .16, s * X + .16, Y(X, 1) + .3, Y(X, 1) + .55, -.2, .2, C.tileDark);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 6 });
  const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);
  const roof = (h, o) => giwaRoof(L, { X: h.X, Z: h.Z, kind: 'matbae', nu: 4, gap: .8, ribW: .13, flat: true, rafters: 1.3, rafterR: .09, soffit: 0x94816a, rafter: 0x5f4c3a, gable: PL, ornament: .2, ridgeH: .4, ridgeW: .32, lift: .26, ridgeLift: .14, ...o });
  const put = (h, fn) => place(L, { x: h.x, y: h.y, z: h.z, ry: (h.f || 0) * Math.PI / 2 }, fn);
  place(L, { ry: RY }, L => {
    put(H.shrine, L => { // Daeseongjeon: three wide bays on a tall stone base, three stairs.
      const xs = line(3, 14.4), zs = [-4.6, -2.2, 2.2, 4.6].map(v => v * .98), y = 1.25;
      terrace(L, -8.7, 8.7, -6.4, 6.6, -2.4, y);
      for (const x of [-4.8, 0, 4.8]) steps(L.b, x - .9, x + .9, 6.6, 8.3, -.4, y, 4);
      body(L, { xs, zs, y0: y, y1: y + 3.7, r: .23, wood: RED, round: 6, sides: { front: 'door', back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xb9a68a, leaves: 4, bars: 5, lite: true } });
      // Wing brackets under the eaves, painted soberly.
      for (const s of [-1, 1]) { addBox(L.b, -7.3, 7.3, y + 3.7, y + 3.95, s * 4.51 - .16, s * 4.51 + .16, 0x4c6f5f); for (let i = 0; i < 7; i++) addBox(L.d, -7.2 + i * 2.4 - .1, -7.2 + i * 2.4 + .1, y + 3.35, y + 3.85, s > 0 ? 4.55 : -5.25, s > 0 ? 5.25 : -4.55, i % 2 ? 0x4c6f5f : 0x6b4438, 0, { bottom: true }); }
      roof({ X: 8.9, Z: 7 }, { y: y + 3.75, h: 3.7, nu: 4, wx: 7.25, wz: 4.55, rafters: 1.5, gap: .95, ribW: .11, ridgeH: .6, ridgeW: .42, ornament: .4, lift: .36, rafter: 0x55705f });
      addBox(L.b, -.85, .85, y + 3.25, y + 4, 4.95, 5.05, 0x2f3230);
    });
    for (const k of ['east', 'west']) put(H[k], L => { // Side shrines: twelve bays with a slim porch.
      const xs = line(12, 37.2), y = .75; terrace(L, -19.2, 19.2, -3, 3.2, -3.2, y);
      for (const x of [-10.85, 0, 10.85]) steps(L.b, x - .9, x + .9, 3.2, 4.2, -.5, y, 2);
      body(L, { xs, zs: [-2.3, 2.3], y0: y, y1: y + 2.65, r: .15, wood: RED, round: 4, lite: true, sides: { front: xs.slice(1).map((_, i) => i % 3 === 1 ? 'door' : 'plank'), back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xb9a68a, bars: 4 } });
      gable(L, { ...H[k], y: y + 2.6, h: 2.1, wx: 18.65, wz: 2.35, nu: 4 });
    });
    put(H.hall, L => { // Myeongnyundang: open three-bay floor between two rooms.
      const xs = line(5, 16), zs = [-4.5, 0, 4.5], y = 1.4; terrace(L, -9.1, 9.1, -5.9, 6.2, -2, y - .5);
      addBox(L.b, -8.2, 8.2, y - .5, y, -4.7, 4.8, tone(WOOD, .95));
      body(L, { xs, zs, y0: y, y1: y + 3.2, r: .2, wood: WOOD, round: 6, base: .05, inner: true, sides: { front: ['door', 'open', 'open', 'open', 'door'], back: ['window', 'plank', 'plank', 'plank', 'window'], left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, leaves: 4, lite: true } });
      for (const s of [-1, 1]) { addBox(L.b, s * 4.8 - .06, s * 4.8 + .06, y, y + 3.1, -4.4, 4.4, PL); for (const v of [y + 1.2, y + 2.4]) addBox(L.d, s * 4.8 - .1, s * 4.8 + .1, v, v + .14, -4.4, 4.4, WOOD); steps(L.b, s * 3.2 - .8, s * 3.2 + .8, 6.2, 7.6, -.5, y - .5, 3); }
      L.b.pushQuad(0, [-4.8, y + .01, -4.4], [-4.8, y + .01, 4.4], [4.8, y + .01, 4.4], [4.8, y + .01, -4.4], 0x9a7f60, [0, 1, 0]);
      for (const x of [-4.8, -1.6, 1.6, 4.8]) addBox(L.b, x - .17, x + .17, y + 2.85, y + 3.25, -4.6, 4.6, tone(WOOD, .9), 0, { bottom: true });
      roof({ X: 9.9, Z: 7.1 }, { y: y + 3.2, h: 3.5, nu: 4, wx: 8.1, wz: 4.55, rafters: 1.5, gap: .95, ribW: .11, ridgeH: .55, ridgeW: .4, ornament: .35, lift: .34 });
      addBox(L.b, -1.3, 1.3, y + 3, y + 3.8, 4.9, 5, 0xcfc8b6); L.d.pushQuad(0, [-1.18, y + 3.1, 5.02], [1.18, y + 3.1, 5.02], [1.18, y + 3.7, 5.02], [-1.18, y + 3.7, 5.02], 0x2e2c29, [0, 0, 1]);
    });
    for (const k of ['dormE', 'dormW']) put(H[k], L => { // Dormitories facing the lecture court.
      const xs = line(5, 16), y = .95; terrace(L, -8.7, 8.7, -2.6, 3.1, -2, y - .35); addBox(L.b, -8.1, 8.1, y - .35, y, -2.1, 2.7, tone(WOOD, .92));
      body(L, { xs, zs: [-2, 2], y0: y, y1: y + 2.5, r: .14, wood: WOOD, round: 4, lite: true, base: .02, head: .22, sides: { front: ['door', 'door', 'open', 'door', 'door'], back: ['window', 'window', 'plank', 'window', 'window'], left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER, bars: 5 } });
      for (const x of [xs[2], xs[3]]) addBox(L.b, x - .05, x + .05, y, y + 2.4, -2, 2, PL);
      gable(L, { ...H[k], y: y + 2.45, h: 2, wx: 8.05, wz: 2.05 });
    });
    const gate = (h, w, t) => put(h, L => { // Three plank doors, the middle bay a little higher.
      const xs = [-w, -w * .36, w * .36, w]; terrace(L, -w - .5, w + .5, -1.6, 1.6, -2, .35); steps(L.b, -1.1, 1.1, 1.6, 2.6, -.4, .35, 3);
      body(L, { xs, zs: [-1.1, 1.1], y0: .35, y1: .35 + t, r: .15, wood: RED, round: 6, lite: true, sides: { front: 'open', back: 'open', left: 'plaster', right: 'plaster' }, opt: { plaster: PL } });
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = (xs[i] + xs[i + 1]) / 2, q = (xs[i + 1] - xs[i]) / 2 - .16; if (i === 1) addBox(L.b, a + s * q - .04, a + s * q + .04, .5, t, .05, .05 + q, tone(RED, .9)); else addBox(L.b, a + (s < 0 ? -q : .02), a + (s < 0 ? -.02 : q), .5, t, -.05, .05, RED); }
      gable(L, { ...h, y: .3 + t, h: 1.4, wx: w + .05, wz: 1.15 });
    });
    gate(H.gate, 3.4, 2.8); gate(H.outer, 3.2, 3);
    put(H.store, L => { // Book store behind the lecture hall.
      terrace(L, -2.4, 2.4, -1.6, 1.6, -2.4, .4); body(L, { xs: line(2, 3.8), zs: [-1.1, 1.1], y0: .4, y1: 2.8, r: .13, wood: WOOD, round: 4, lite: true, sides: { front: 'plank', back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL } }); gable(L, { ...H.store, y: 2.75, h: 1.3, wx: 1.95, wz: 1.15 });
    });
    // Tile-capped walls stepping down with the ground.
    for (const [x0, z0, x1, z1] of WALLS) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(Math.abs(z1 - z0) / 15)), ry = Math.atan2(-(z1 - z0), x1 - x0);
      for (let i = 0; i < n; i++) { const zm = z0 + (z1 - z0) * (i + .5) / n; place(L, { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, y: ground(zm), ry }, L => {
        const w = l / n, h = 1.75; for (const e of outEdges(0, w, -.22, .22).filter((_, k) => k % 2 === 0)) { e.quad(L.b, 0, e.len, -2.2, .55, .04, 0x9b9486); e.quad(L.b, 0, e.len, .55, 1.3, 0, 0xc4b79c); for (let r = 0; r < 3; r++) e.quad(L.d, 0, e.len, .1 + r * .42, .13 + r * .42, r < 2 ? .05 : .012, 0x7d766a); }
        for (const s of [-1, 1]) L.b.pushQuad(0, [-.05, 1.26, s * .5], [w + .05, 1.26, s * .5], [w + .05, h, 0], [-.05, h, 0], C.tile, [0, .8, s]);
        L.b.pushQuad(0, [-.05, 1.26, -.5], [w + .05, 1.26, -.5], [w + .05, 1.26, .5], [-.05, 1.26, .5], C.tileDark, [0, -1, 0]); addBox(L.b, -.05, w + .05, h - .05, h + .13, -.1, .1, C.tileDark);
        for (const x of [0, w]) { L.b.pushTri(0, [x, 1.26, -.5], [x, 1.26, .5], [x, h, 0], 0xb8ad97); L.b.pushQuad(0, [x, -2.2, -.26], [x, -2.2, .26], [x, 1.3, .26], [x, 1.3, -.26], 0xa49a86); }
      }); }
    }
    // Paved axis in the shrine court, and the fire stand before the hall.
    for (let i = 0; i < 5; i++) { const z = 18 + i * 5; addBox(L.b, -1.15, 1.15, ground(z) - 1, ground(z) + .1, z, z + 5, i % 2 ? 0xaea898 : 0xa39d8e); for (let k = 1; k < 4; k++) L.d.pushQuad(0, [-1.15, ground(z) + .11, z + k * 1.25], [1.15, ground(z) + .11, z + k * 1.25], [1.15, ground(z) + .11, z + k * 1.25 + .04], [-1.15, ground(z) + .11, z + k * 1.25 + .04], 0x7d766a, [0, 1, 0]); }
    const b = L.b, y = ground(20); addPolyFrustum(b, { cx: 4.2, cz: 20, y0: y - 1, y1: y + .25, r0: .5, r1: .42, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: 4.2, cz: 20, y0: y + .25, y1: y + 1.3, r0: .15, r1: .13, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: 4.2, cz: 20, y0: y + 1.3, y1: y + 1.5, r0: .42, r1: .46, sides: 6, hex: C.granite });
  });
  return rewind(L);
}
