// Oksanseowon: gate, two-storey pavilion, lecture hall, dormitories, shrine and stores
// on their mapped footprints. The axis runs from the stream in the west up to the shrine.
// The keepers' houses round a second court to the south and three stores follow the map and
// aerial views (plan only); their walls, doors and heights are estimated. Paint of the main court
// (dark red posts, yellow panels, green doors and rafters, rose base walls) and the gate with a
// raised middle roof follow visitor photos (viewed only).
import { createLeveled, addBox, addPolyFrustum, addStrut } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, terrace, steps, tone, masonry, balustrade, outEdges } from '../r8-gyeongju/hanok.mjs';

export const RY = -1.364;
/** Mapped footprints: middle x, z and half sizes along the front and in depth. */
export const HALLS = {
  gate: { y: -4, x: -24, z: 4.8, X: 4, Z: 1.8 }, pavilion: { y: -2.9, x: -12.75, z: 2.95, X: 7.2, Z: 3.3 }, hall: { y: 1.5, x: 7, z: -1.85, X: 8.6, Z: 3.6 },
  north: { y: .1, x: -4.4, z: -7.75, X: 5.9, Z: 2.3, ry: RY - Math.PI / 2 }, south: { y: -.5, x: -1.3, z: 8.5, X: 5.9, Z: 2.3, ry: RY + Math.PI / 2 },
  inner: { y: 4.7, x: 15.6, z: -4.3, X: 3.5, Z: 1.8 }, shrine: { y: 8, x: 24.9, z: -6.1, X: 4.6, Z: 2.9 },
};
export function oksan() {
  const L = createLeveled({ matte: { rough: .84, metal: 0 }, seed: 12 }), { b, d } = L;
  const W = 0x77604a, PL = 0xd0c9b8, P = 0xdad1ba, RED = 0x713a31, OCH = 0xc9a352, GRN = 0x6d9b86, ROSE = 0xa97880, TEAL = 0x4f7a6b, PAINT = { soffit: 0x5d7f6c, rafter: TEAL, gable: OCH };
  const line = (n, w, o = 0) => Array.from({ length: n + 1 }, (_, i) => o - w / 2 + w * i / n);
  const at = (h, fn) => place(L, { x: h.x, y: h.y, z: h.z, ry: h.ry ?? RY }, fn);
  const roof = (h, o) => giwaRoof(L, { X: h.X, Z: h.Z, nu: 4, gap: 1.5, ribW: .18, flat: true, rafters: 1.9, rafterR: .08, soffit: 0x9a8a72, rafter: 0x5f4c3a, gable: PL, ornament: .18, ridgeH: .34, ridgeW: .3, lift: .28, ridgeLift: .12, ...o });

  at(HALLS.gate, L => { // Yeongnakmun, three plank doors.
    const xs = line(3, 6.4), zs = [-.95, .95]; terrace(L.b, -3.7, 3.7, -1.5, 1.5, -4, .3, { course: .95, len: 2.3 });
    body(L, { xs, zs, y0: .3, y1: 3.1, r: .14, wood: W, round: 4, lite: true, sides: { front: 'open', back: ['plank', 'open', 'plank'], left: 'plaster', right: 'plaster' }, opt: { plaster: PL } });
    // Middle bay stands higher than the two side bays.
    for (const e of outEdges(-1.07, 1.07, -.95, .95)) e.quad(L.b, 0, e.len, 3, 3.75, .1, tone(W, .9));
    roof({ X: 1.75, Z: 1.8 }, { kind: 'matbae', y: 3.7, h: 1.35, wx: 1.07, wz: .95, nu: 2, rafters: 0 });
    for (const v of [-1, 1]) L.b && place(L, { x: v * 2.55, y: 0, z: 0 }, L => roof({ X: 1.45, Z: 1.7 }, { kind: 'matbae', y: 2.9, h: 1.15, wx: .85, wz: .95, nu: 2, gap: 1, ornament: 0, rafters: 0 })); steps(L.b, -1.2, 1.2, 1.5, 2.5, -.4, .3, 3);
  });
  at(HALLS.pavilion, L => { // Mubyeonru: seven bays, open middle, rooms and end porches.
    const w = 12.6, xs = line(7, w), zs = [-2, 0, 2], fl = 2.3; terrace(L.b, -6.9, 6.9, -2.6, 2.6, -4, .22, { course: .95, len: 2.3 });
    body(L, { xs, zs: [-2, 2], y0: .2, y1: fl, r: .16, wood: RED, round: 4, lite: true, head: .22, sides: { front: ['plaster', 'plaster', 'plaster', 'open', 'plaster', 'plaster', 'plaster'], back: ['plaster', 'plaster', 'plaster', 'open', 'plaster', 'plaster', 'plaster'], left: 'plaster', right: 'plaster' }, opt: { plaster: ROSE } });
    addBox(L.b, -6.75, 6.75, fl, fl + .2, -2.6, 2.6, TEAL, 0, { bottom: true });
    body(L, { xs, zs, y0: fl + .2, y1: 4.75, r: .13, wood: RED, round: 4, lite: true, base: .02, head: .24, sides: { front: ['open', 'window', 'plank', 'plank', 'plank', 'window', 'open'], back: ['open', 'door', 'open', 'open', 'open', 'door', 'open'], left: 'open', right: 'open' }, opt: { plaster: OCH, paper: GRN } });
    for (const s of [-1, 1]) addBox(L.b, s * 4.5 - .05, s * 4.5 + .05, fl + .2, 4.6, -2, 2, PL);
    balustrade(L, [[-6.7, fl + .2, 2.5], [6.7, fl + .2, 2.5], [6.7, fl + .2, -2.5], [2.8, fl + .2, -2.5]], { h: .5, gap: 1.8, wood: RED }); balustrade(L, [[-2.8, fl + .2, -2.5], [-6.7, fl + .2, -2.5], [-6.7, fl + .2, 2.5]], { h: .5, gap: 1.8, wood: RED });
    roof({ X: 7.5, Z: 3.35 }, { ...PAINT, kind: 'matbae', y: 4.75, h: 1.95, wx: 6.3, wz: 2 });
  });
  at(HALLS.hall, L => { // Guindang: three open middle bays, a room at each end, two stone stairs.
    const xs = line(5, 14), zs = [-2.35, 0, 2.35], y = 1.35; terrace(L.b, -8, 8, -3.2, 3.6, -3.5, y - .35, { course: .8, len: 2 });
    addBox(L.b, -7.1, 7.1, y - .35, y, -2.5, 2.5, tone(RED, .95));
    body(L, { xs, zs, y0: y, y1: y + 2.95, r: .17, wood: RED, round: 6, base: .05, inner: true, sides: { front: ['door', 'open', 'open', 'open', 'door'], back: ['window', 'plank', 'plank', 'plank', 'window'], left: 'window', right: 'window' }, opt: { plaster: OCH, paper: GRN, leaves: 4 } });
    for (const s of [-1, 1]) { addBox(L.b, s * 4.2 - .06, s * 4.2 + .06, y, y + 2.8, -2.3, 2.3, PL); for (const v of [y + 1.1, y + 2.2]) addBox(L.d, s * 4.2 - .1, s * 4.2 + .1, v, v + .14, -2.3, 2.3, RED); steps(L.b, s * 4.2 - .8, s * 4.2 + .8, 3.6, 5, -.1, y - .35, 5); }
    L.b.pushQuad(0, [-4.2, y + .01, -2.3], [-4.2, y + .01, 2.3], [4.2, y + .01, 2.3], [4.2, y + .01, -2.3], 0x9a7f60);
    L.b.pushQuad(0, [-7, y + 3.05, -2.3], [-7, y + 3.05, 2.3], [7, y + 3.05, 2.3], [7, y + 3.05, -2.3], 0x6d8474, [0, -1, 0]);
    addBox(L.b, -1.25, 1.25, y + 2.75, y + 3.5, 2.55, 2.63, 0xcfc8b6); L.d.pushQuad(0, [-1.15, y + 2.83, 2.64], [1.15, y + 2.83, 2.64], [1.15, y + 3.42, 2.64], [-1.15, y + 3.42, 2.64], 0x2e2c29, [0, 0, 1]);
    for (let i = 1; i < 5; i++) addStrut(L.b, [xs[i], y + 2.9, -2.4], [xs[i], y + 2.9, 2.4], .15, tone(RED, .95));
    roof({ X: 9, Z: 4.1 }, { ...PAINT, y: y + 2.95, h: 2.7, g: .46, wx: 7, wz: 2.35, nu: 6, lift: .38, rafters: 1.4, gap: 1.1, flat: false, ribW: .09, ornament: .25, ridgeH: .45 });
  });
  for (const k of ['north', 'south']) at(HALLS[k], L => { // Dormitories facing the court.
    const xs = line(5, 10.2), zs = [-1.35, 1.35], y = .8; terrace(L.b, -5.6, 5.6, -1.9, 2.1, -4, .5, { course: .95, len: 2.3 });
    addBox(L.b, -5.2, 5.2, .5, y, -1.45, 1.75, tone(RED, 1.05));
    body(L, { xs, zs, y0: y, y1: y + 2.3, r: .13, wood: RED, round: 4, lite: true, base: .02, head: .2, sides: { front: ['door', 'open', 'open', 'door', 'door'], back: ['window', 'plank', 'plank', 'window', 'window'], left: 'plaster', right: 'plaster' }, opt: { plaster: OCH, paper: GRN } });
    L.b.pushQuad(0, [-3, y + .01, -1.3], [-3, y + .01, 1.3], [1, y + .01, 1.3], [1, y + .01, -1.3], 0x9a7f60);
    for (const x of [xs[1], xs[3]]) addBox(L.b, x - .05, x + .05, y, y + 2.2, -1.3, 1.3, PL);
    roof(HALLS[k], { ...PAINT, kind: 'matbae', y: y + 2.25, h: 1.6, wx: 5.1, wz: 1.35 });
  });
  const small = (h, y, o) => at(h, L => { // Shrine side buildings.
    const w = h.X * 2 - 1.6, q = h.Z - .9, xs = line(o.n, w); terrace(L.b, -w / 2 - .45, w / 2 + .45, -q - .5, q + .6, -4, y, { course: .95, len: 2.3 });
    body(L, { xs, zs: [-q, q], y0: y, y1: y + o.t, r: .14, wood: o.wood ?? W, round: 4, lite: true, sides: o.sides, opt: { plaster: PL, paper: P } });
    roof(h, { kind: 'matbae', y: y + o.t - .02, h: h.Z * .62, wx: w / 2, wz: q, ...o.roof }); if (o.stair) for (const x of o.stair) steps(L.b, x - .55, x + .55, q + .6, q + 1.6, y - .9, y, 4);
  });
  small(HALLS.inner, .8, { n: 3, t: 2.5, wood: RED, sides: { front: ['plank', 'open', 'plank'], back: 'open', left: 'plaster', right: 'plaster' }, stair: [0] });
  small(HALLS.shrine, 1.5, { n: 3, t: 2.8, wood: RED, sides: { front: 'plank', back: 'plaster', left: 'plaster', right: 'plaster' }, stair: [-1.8, 1.8], roof: { rafters: 1 } });

  // Stores and the keepers' houses: earth walls, small doors, plain gabled roofs.
  for (const [x, z, y, X, Z, turn, h] of HOUSES) place(L, { x, y, z, ry: RY + (turn ? Math.PI / 2 : 0) }, L => {
    const w = X - .75, q = Z - .75, n = Math.max(2, Math.round(w / 1.15)), t = .35 + h; addBox(L.b, -w - .35, w + .35, -3, .35, -q - .35, q + .45, 0x9b9486);
    outEdges(-w, w, -q, q).forEach((e, i) => { e.quad(L.b, 0, e.len, .35, t, 0, i % 2 ? 0xc3b494 : 0xcabb9b); e.quad(i % 2 ? L.d : L.b, 0, e.len, t - .2, t, .05, W); e.quad(i % 2 ? L.d : L.b, 0, e.len, .35, .55, .04, W);
      const m = i % 2 ? 2 : n; for (let k = 0; k <= m; k++) { const s = Math.max(.08, Math.min(e.len - .08, e.len * k / m)); e.quad(k % m ? L.d : L.b, s - .08, s + .08, .35, t, .06, tone(W, .92)); }
      if (i % 2 === 0) for (let k = 0; k < m; k++) if ((k + i) % 2 === 0) { const s = e.len * (k + .5) / m, a = Math.min(.55, e.len / m * .36); e.quad(L.b, s - a, s + a, .6, t - .45, .05, i ? 0x86694c : P); for (const u of [-1, 1]) e.quad(L.d, s + u * a - .03, s + u * a + .03, .6, t - .45, .07, tone(W, .8)); for (const v of [1.35]) e.quad(L.d, s - a, s + a, v, v + .03, .07, tone(W, .8)); } });
    giwaRoof(L, { X, Z, y: t - .02, h: Z * .56, kind: 'matbae', nu: 2, gap: 1.6, ribW: .18, flat: true, rafters: 0, soffit: 0x9a8a72, rafter: 0x5f4c3a, gable: 0xc3b494, ornament: .12, ridgeH: .28, ridgeW: .26, lift: .15, ridgeLift: .08, wx: w, wz: q });
  });
  // Tile-capped earth and stone walls round the court and the shrine.
  const wall = (p, q, y = 0, h = 1.7) => place(L, { x: p[0], z: p[1], ry: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), y }, L => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (const e of outEdges(0, l, -.24, .24).filter((_, i) => i % 2 === 0)) { masonry(L.b, e, { y0: -.4, y1: h * .72, course: 1.25, len: 4.2, hex: 0xa3917a, vary: .16, joint: 0xa08a6c, seed: Math.round(l * 10) }); e.quad(L.b, 0, e.len, -2.5, -.4, 0, 0x8d7c66); }
    for (const s of [-1, 1]) { L.b.pushQuad(0, [-.1, h * .7, s * .52], [l + .1, h * .7, s * .52], [l + .1, h, 0], [-.1, h, 0], C.tile); L.b.pushQuad(0, [-.1, h * .7, s * .52], [l + .1, h * .7, s * .52], [l + .1, h * .7, s * .2], [-.1, h * .7, s * .2], C.tileDark); }
    addBox(L.b, -.1, l + .1, h - .04, h + .14, -.1, .1, C.tileDark); for (const x of [0, l]) L.b.pushTri(0, [x, h * .7, -.5], [x, h * .7, .5], [x, h, 0], 0xb8ad97);
  });
  // Walls follow the slope of the site in level steps.
  for (const [s0, t0, s1, t1] of WALLS) { const n = Math.max(1, Math.round(Math.hypot(s1 - s0, t1 - t0) / 6.5)); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, m = (i + .5) / n; wall(g(s0 + (s1 - s0) * a, t0 + (t1 - t0) * a), g(s0 + (s1 - s0) * c, t0 + (t1 - t0) * c), rise(s0 + (s1 - s0) * m, t0 + (t1 - t0) * m)); } }
  // Court stone lamp stand and the narrow channel before the pavilion.
  addPolyFrustum(b, { cx: .8, cz: .4, y0: -1.5, y1: .25, r0: .5, r1: .42, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: .8, cz: .4, y0: .25, y1: 1.25, r0: .15, r1: .13, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: .8, cz: .4, y0: 1.25, y1: 1.45, r0: .42, r1: .46, sides: 6, hex: C.granite });
  return { L };
}
export const g = (s, t) => [-6 + s * -.979 + t * .205, 1.5 + s * .205 + t * .979].map(v => +v.toFixed(2)); // s toward the stream, t along the front, south positive
/** Ground height along the axis, from the terrain data. */
const S = [18.4, 12, 6, 0, -6, -12, -20, -28, -37], N = [-3.3, -3, -2.2, -.8, .9, 3.1, 6.3, 9.5, 12.9], Q = [-4.2, -3.5, -2.5, -1.3, -.1, 1, 3.1, 5.7, 8.5];
export const rise = (s, t) => { let i = 0; while (i < S.length - 2 && s < S[i + 1]) i++; const k = Math.max(0, Math.min(1, (S[i] - s) / (S[i] - S[i + 1]))), u = (t + 13) / 25, f = A => A[i] + (A[i + 1] - A[i]) * k; return f(N) * (1 - u) + f(Q) * u; };
/** x, z, ground, half sizes, turned, wall height: stores, then the houses round the south court. */
export const HOUSES = [[16.6, -17.9, 7.6, 3, 2.7, 0, 2.3], [26.8, 2.3, 7.4, 2.7, 1.8, 1, 2.2], [21.6, 12, 4.6, 4, 2.5, 0, 2.4],
  [2.6, 18, -.2, 10.4, 2.6, 1, 2.5], [-3, 28.5, -1.1, 9.4, 2.6, 0, 2.5], [13.7, 27.6, 1.7, 4.4, 3.1, 0, 2.5], [25, 27.8, 4.1, 3.8, 2.3, 0, 2.2], [11.9, 37.5, .9, 6.5, 2.5, 1, 2.5]];
export const WALLS = [
  [18.4, -13, 18.4, -4.2], [18.4, 3.9, 18.4, 12], [18.4, -13, -20, -13], [18.4, 12, 3, 12],
  [-20, -13, -20, -5.2], [-22, -9.4, -37, -9.4], [-37, -9.4, -37, 5.5], [-37, 5.5, -22, 5.5],
];
