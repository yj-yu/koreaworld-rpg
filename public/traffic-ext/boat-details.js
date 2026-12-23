// The detailed boats: the normal models (./boat-models.js) with the equipment you only see from close by. Loaded on demand, at medium
// graphics quality and above, when a boat is near; low quality never downloads this file. Everything here is added on top, so the outline,
// colours and size stay those of the normal model. Positions are estimates from the usual layout of each kind of vessel.
import * as M from './boat-models.js';
import { poly, block, tube, sweep, lathe, onWall, spans, PAINT, DECK, STEEL, RUBBER, LAMP } from './boat-geometry.js';
const { sin, cos, PI, max, min, abs, hypot } = Math;

const W = [0.93, 0.94, 0.94], OFF = [0.8, 0.82, 0.83], K = [0.045, 0.05, 0.06], GR = [0.42, 0.45, 0.47], ST = [0.62, 0.64, 0.66], RED = [0.72, 0.045, 0.035], ROPE = [0.72, 0.66, 0.5], BLUE = [0.04, 0.22, 0.5], ORG = [0.92, 0.27, 0.06], YEL = [0.86, 0.6, 0.03], BRASS = [0.95, 0.9, 0.72];
const both = f => { f(1); f(-1); };

// ── on the hull ──
// raised weld seams: along the ship at heights Y between t0 and t1, and upright at the positions T between y0 and y1
function seams(G, H, col, Y, t0, t1, T = [], y0 = 0, y1 = 1) {
  both(s => {
    for (const y of Y) tube(G, H.line(y, s, 0.004, t0, t1, 14), 0.014, col, PAINT, 3);
    for (const t of T) tube(G, Array.from({ length: 4 }, (_, k) => { const p = H.at(t, y0 + (y1 - y0) * k / 3); return [s * (p[0] + 0.004), p[1], p[2]]; }), 0.014, col, PAINT, 3);
  });
}
// flat mark on the plating: outline points are [metres along, height]
const mark = (G, H, t, s, P, col) => { const L = 1 / (H.at(1, 0.5)[2] - H.at(0, 0.5)[2]); poly(G, P.map(([u, y]) => { const p = H.at(t + u * L, y); return [s * (p[0] + 0.016), y, p[2]]; }), col, PAINT, [s, 0, 0]); };
// draught marks: a ladder of short bars every 0.2 m, long ones every 0.4 m
const draught = (G, H, t, y0, y1, col = W) => both(s => { for (let y = y0, k = 0; y <= y1; y += 0.2, k++) mark(G, H, t, s, [[0, y], [k % 2 ? 0.12 : 0.24, y], [k % 2 ? 0.12 : 0.24, y + 0.05], [0, y + 0.05]], col); });
// load line: ring with a bar through it, and the seasonal ladder beside it
const loadLine = (G, H, t, y) => both(s => {
  const n = 14; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, q = (r, v) => [r * cos(v), y + r * sin(v)]; mark(G, H, t, s, [q(0.15, a), q(0.15, b), q(0.115, b), q(0.115, a)], W); }
  mark(G, H, t, s, [[-0.23, y - 0.013], [0.23, y - 0.013], [0.23, y + 0.013], [-0.23, y + 0.013]], W); mark(G, H, t, s, [[0.42, y - 0.18], [0.445, y - 0.18], [0.445, y + 0.18], [0.42, y + 0.18]], W);
  for (const d of [-0.17, -0.06, 0.05, 0.16]) mark(G, H, t, s, [[0.445, y + d], [0.62, y + d], [0.62, y + d + 0.022], [0.445, y + d + 0.022]], W);
});
// ── on deck ──
const spiral = (x, y, z, R, turns, flat) => Array.from({ length: turns * 10 + 1 }, (_, k) => { const a = k / 10 * 2 * PI, f = k / (turns * 10), r = flat ? R * (1 - 0.68 * f) : R; return [x + r * cos(a), y + (flat ? 0 : 0.055 * turns * f), z + r * sin(a)]; });
const coil = (G, x, y, z, R = 0.26, turns = 4, col = ROPE, flat = false) => tube(G, spiral(x, y + 0.03, z, R, turns, flat), 0.028, col, DECK, 4);
const cleat = (G, x, y, z, s = 1) => { block(G, x, y, z, 0.07 * s, 0.09 * s, 0.14 * s, GR, STEEL); block(G, x, y + 0.08 * s, z, 0.055 * s, 0.045 * s, 0.4 * s, GR, STEEL); };
// roller fairlead on the rail
const fairlead = (G, x, y, z) => { block(G, x, y, z, 0.2, 0.05, 0.62, GR, STEEL); for (const k of [-0.22, 0, 0.22]) lathe(G, [x, y + 0.05, z + k], [[0.05, 0], [0.05, 0.17], [0.07, 0.19]], ST, STEEL, { n: 6 }); };
const locker = (G, x, y, z, sx, sy, sz, col = W) => { block(G, x, y + 0.06, z, sx, sy, sz, col); block(G, x, y + 0.06 + sy, z, sx + 0.06, 0.05, sz + 0.06, col); for (const k of [-0.3, 0.3]) { block(G, x + (sx < sz ? 0 : k * sx), y, z + (sx < sz ? k * sz : 0), sx < sz ? sx * 0.9 : 0.08, 0.07, sx < sz ? 0.08 : sz * 0.9, GR, STEEL); for (const s of [1, -1]) sx < sz ? block(G, x + s * (sx / 2 + 0.02), y + sy - 0.08, z + k * sz, 0.03, 0.13, 0.06, ST, STEEL) : block(G, x + k * sx, y + sy - 0.08, z + s * (sz / 2 + 0.02), 0.06, 0.13, 0.03, ST, STEEL); } };
// goose-neck deck vent, opening towards dz
const vent = (G, x, y, z, dz = -1, s = 1) => { lathe(G, [x, y, z], [[0.13 * s, 0], [0.13 * s, 0.04], [0.075 * s, 0.05], [0.075 * s, 0.1]], W, PAINT, { n: 8 }); tube(G, [[x, y + 0.08, z], [x, y + 0.52 * s, z], [x, y + 0.66 * s, z + dz * 0.07 * s], [x, y + 0.66 * s, z + dz * 0.2 * s], [x, y + 0.5 * s, z + dz * 0.26 * s]], 0.07 * s, W, PAINT, 8); };
const speaker = (G, x, y, z, dz = 1) => { block(G, x, y, z, 0.05, 0.14, 0.05, GR, STEEL); lathe(G, [x, y + 0.2, z], [[0.05, -0.1 * dz], [0.06, 0], [0.13, 0.17 * dz]], OFF, PAINT, { axis: 'z', n: 8 }); };
const horn = (G, x, y, z) => { block(G, x, y, z, 0.3, 0.08, 0.12, GR, STEEL); for (const [k, L] of [[-0.09, 0.42], [0.09, 0.32]]) lathe(G, [x + k, y + 0.14, z], [[0.035, -0.08], [0.035, L * 0.5], [0.085, L]], BRASS, STEEL, { axis: 'z', n: 8 }); };
const searchlight = (G, x, y, z, s = 1) => { lathe(G, [x, y, z], [[0.1 * s, 0], [0.04 * s, 0.04], [0.04 * s, 0.22 * s]], GR, STEEL, { n: 8 }); both(k => block(G, x + k * 0.19 * s, y + 0.2 * s, z, 0.025, 0.26 * s, 0.05, GR, STEEL)); block(G, x, y + 0.19 * s, z, 0.4 * s, 0.03, 0.05, GR, STEEL); lathe(G, [x, y + 0.42 * s, z], [[0.1 * s, -0.16 * s], [0.17 * s, -0.06 * s], [0.17 * s, 0.14 * s]], W, PAINT, { axis: 'z', n: 10 }); lathe(G, [x, y + 0.42 * s, z], [[0.15 * s, 0.142 * s], [0.001, 0.146 * s]], BRASS, LAMP, { axis: 'z', n: 10, ends: false }); };
const flood = (G, x, y, z, dz = 1, w = 0.34) => { block(G, x, y, z, 0.05, 0.1, 0.05, GR, STEEL); block(G, x, y + 0.09, z, w, 0.2, 0.12, K); poly(G, [[x - w * 0.44, y + 0.115, z + dz * 0.063], [x + w * 0.44, y + 0.115, z + dz * 0.063], [x + w * 0.44, y + 0.265, z + dz * 0.063], [x - w * 0.44, y + 0.265, z + dz * 0.063]], BRASS, LAMP, [0, 0, dz]); for (const k of [-0.3, 0, 0.3]) block(G, x + k * w, y + 0.1, z - dz * 0.08, 0.02, 0.17, 0.05, K); };
const whip = (G, x, y, z, h, rake = -0.1) => { lathe(G, [x, y, z], [[0.05, 0], [0.05, 0.12], [0.025, 0.16]], W, PAINT, { n: 6 }); tube(G, [[x, y + 0.1, z], [x, y + h, z + rake * h]], 0.013, W, PAINT, 4); };
// bulkhead lamp on a wall facing +-x
const bulkhead = (G, x, y, z, s) => { lathe(G, [x, y, z], [[0.13, 0], [0.13, s * 0.03], [0.1, s * 0.035]], GR, STEEL, { axis: 'x', n: 6 }); lathe(G, [x, y, z], [[0.095, s * 0.034], [0.07, s * 0.09], [0.001, s * 0.105]], BRASS, LAMP, { axis: 'x', n: 6, sharp: false, ends: false }); };
// window wiper lying on the glass: from the sill at q, leaning by dq
const wiper = (G, w, q, dq, y0, y1) => { const a = onWall(w, q, y0 - 0.04, 0.1), b = onWall(w, q + dq, y0 + (y1 - y0) * 0.62, 0.09), c = onWall(w, q + dq * 0.45, y0 + (y1 - y0) * 0.18, 0.085), d = onWall(w, q + dq * 1.35, y0 + (y1 - y0) * 0.94, 0.085); tube(G, [a, b], 0.014, K, STEEL, 4); tube(G, [c, d], 0.018, K, RUBBER, 4); const e = onWall(w, q, y0 - 0.1, 0.06); block(G, e[0], e[1], e[2], 0.12, 0.1, 0.1, GR, STEEL); };
// thin dark joints on a deck, along z
const joints = (G, X, y, z0, z1, col, w = 0.018) => { for (const x of X) poly(G, [[x - w, y, z0], [x + w, y, z0], [x + w, y, z1], [x - w, y, z1]], col, DECK, [0, 1, 0]); };
const across = (G, Z, y, x0, x1, col, w = 0.018) => { for (const z of Z) poly(G, [[x0, y, z - w], [x1, y, z - w], [x1, y, z + w], [x0, y, z + w]], col, DECK, [0, 1, 0]); };
const steps = (a, b, d) => Array.from({ length: Math.floor((b - a) / d + 1e-6) + 1 }, (_, k) => a + k * d);
// upright ladder on a surface facing dz (rungs across x) or, with side, facing +-x
const ladder = (G, x, y0, y1, z, dz, side = 0, w = 0.4) => { const p = (u, y) => (side ? [x + side * 0.12, y, z + u] : [x + u, y, z + dz * 0.12]); for (const u of [-w / 2, w / 2]) tube(G, [p(u, y0), p(u, y1)], 0.022, W, STEEL, 4); for (let y = y0 + 0.2; y < y1 - 0.05; y += 0.28) tube(G, [p(-w / 2, y), p(w / 2, y)], 0.015, W, STEEL, 4); };
// ridged mat (gangway landings)
const mat = (G, x, y, z, sx, sz) => { block(G, x, y, z, sx, 0.02, sz, K, RUBBER); for (const v of steps(-sz / 2 + 0.08, sz / 2 - 0.08, 0.16)) block(G, x, y + 0.02, z + v, sx * 0.94, 0.012, 0.05, GR, RUBBER); };
// chain of flat links between two points, hanging by sag
const chain = (G, a, b, sag, n, r = 0.035) => { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < n; k++) { const p = at((k + 0.5) / n), L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n; k % 2 ? block(G, p[0], p[1] - r * 0.4, p[2], r * 2.2, r * 0.8, L * 1.25, GR, STEEL) : block(G, p[0], p[1] - r * 1.1, p[2], r * 0.8, r * 2.2, L * 1.25, GR, STEEL); } };

export function fishingBoat(open = false) {
  const G = M.fishingBoat(2, open), { H, top, house } = G.on, yd = 0.82, S = spans(house);
  seams(G, H, [0.84, 0.86, 0.87], [0.52, 0.86], 0.02, 0.9);
  // scuppers with lips, cleats and fairleads on the cap rail
  both(s => {
    for (const t of [0.08, 0.2, 0.38, 0.52]) { mark(G, H, t, s, [[-0.17, 0.9], [0.17, 0.9], [0.17, 0.99], [-0.17, 0.99]], K); const p = H.at(t, 0.99); block(G, s * (p[0] + 0.015), 0.995, p[2], 0.05, 0.025, 0.42, OFF); }
    for (const t of [0.06, 0.4, 0.62]) { const p = H.at(t, top(t)); cleat(G, s * (p[0] - 0.05), top(t) + 0.06, p[2], 0.75); }
  });
  // wheelhouse: wipers, eyebrow gutter, hand rails, floodlights, horn, search light, whip aerials, ladder up the back
  wiper(G, house, S.F[0] + 0.16, 0.08, 2.12, 2.78); wiper(G, house, S.F[0] + 0.84, -0.08, 2.12, 2.78);
  both(s => { tube(G, [[s * 1.19, 1.82, -3.2], [s * 1.21, 1.82, -3.1], [s * 1.21, 1.82, -1.6], [s * 1.19, 1.82, -1.5]], 0.02, ST, STEEL, 5); flood(G, s * 0.82, 3.13, -0.98); flood(G, s * 0.95, 3.13, -3.62, -1, 0.26); });
  tube(G, [[-1.12, 3.14, -1.3], [-1.12, 3.32, -1.3], [-1.12, 3.32, -3.4], [-1.12, 3.14, -3.4]], 0.018, ST, STEEL, 5); horn(G, 0.36, 3.13, -1.1); searchlight(G, 0, 3.53, -1.62, 0.7); ladder(G, 0.82, yd, 3.3, -3.62, -1, 0, 0.32);
  // GPS mushrooms, exhaust straps and spark guard, junction box with the lamp cables
  for (const [x, z] of [[-0.3, -3.2], [0.1, -3.4]]) lathe(G, [x, 3.13, z], [[0.03, 0], [0.03, 0.2], [0.09, 0.22], [0.08, 0.27], [0.001, 0.3]], W, PAINT, { n: 8 });
  for (const y of [3.3, 3.55]) lathe(G, [0.55, y, -3.35], [[0.105, 0], [0.105, 0.04]], ST, STEEL, { n: 8, ends: false }); block(G, 0, 1.55, 2.68, 0.3, 0.42, 0.16, OFF); both(s => tube(G, [[s * 0.08, 1.97, 2.7], [s * 0.1, 4.1, 2.68], [s * 1.0, 4.2, 2.64]], 0.014, K, RUBBER, 4));
  // each lamp has its shade; clamps on the yard
  both(s => { for (let k = 0; k < 5; k++) { const z = 2.25 - k * 0.78, y = z > 0.7 ? 3.55 + (z - 0.7) / 1.9 * 0.69 : 3.55 + (z - 0.7) * 0.175; lathe(G, [s, y - 0.13, z], [[0.07, 0.04], [0.15, -0.05]], ST, STEEL, { n: 8, ends: false }); lathe(G, [s, y - 0.131, z], [[0.15, -0.05], [0.07, 0.04]], W, PAINT, { n: 8, ends: false }); } for (const x of [0.45, 0.95]) block(G, s * x, 4.17, 2.6, 0.05, 0.14, 0.14, K); });
  // deck: grating joints, coiled lines, hose, bucket, gas bottle
  across(G, steps(-0.55, 1.85, 0.3), yd + 0.006, -0.6, 0.6, [0.2, 0.3, 0.3], 0.012); coil(G, -0.78, 1.37, 3.05, 0.24, 4); coil(G, 0.82, 1.37, 3.1, 0.2, 3, [0.05, 0.3, 0.55]); coil(G, 1.12, yd, 0.6, 0.23, 5, [0.03, 0.35, 0.3]);
  lathe(G, [-1.2, yd, -4.4], [[0.15, 0], [0.16, 0.08], [0.16, 0.62], [0.09, 0.74], [0.06, 0.76], [0.06, 0.86]], [0.55, 0.57, 0.58], PAINT, { n: 9 });
  lathe(G, [0.5, yd, 1.95], [[0.12, 0], [0.16, 0.26], [0.17, 0.27], [0.15, 0.27], [0.11, 0.03]], ORG, PAINT, { n: 9 });
  // fish crates: ribs and hand holes on the two stacks
  for (const [y, z] of [[0, 0.55], [0.27, 0.55], [0, 1.25], [0.27, 1.22], [0, -0.15]]) { for (const k of [-0.2, 0, 0.2]) block(G, -0.905, yd + y + 0.02, z + k, 0.02, 0.17, 0.03, K); block(G, -1.12, yd + y + 0.08, z + 0.305, 0.16, 0.05, 0.015, K); }
  // buoy poles with flags for the ends of the nets, lashed upright at the stern quarter
  for (const [x, z, h, c] of [[-1.25, -5.2, 2.5, ORG], [-1.1, -5.32, 2.2, K], [-1.32, -5.02, 2.0, ORG]]) {
    tube(G, [[x, yd, z], [x * 1.04, yd + h, z - 0.12]], 0.02, [0.62, 0.48, 0.25], DECK, 5); lathe(G, [x * 1.01, yd + 0.7, z - 0.03], [[0.03, -0.16], [0.11, -0.13], [0.11, 0.13], [0.03, 0.16]], [0.9, 0.9, 0.85], PAINT, { n: 8 });
    const y = yd + h - 0.02, X = x * 1.04, Z = z - 0.12; for (const o of [1, -1]) poly(G, [[X + o * 0.002, y, Z], [X + 0.05 + o * 0.002, y - 0.1, Z - 0.42], [X + o * 0.002, y - 0.34, Z]], c, DECK, [o, 0, 0.1]);
  }
  return G;
}

export function coastalFerry(open = false) {
  const G = M.coastalFerry(2, open), { H, w1, w2, bridge } = G.on, yd = 3.0, S = spans(bridge);
  seams(G, H, [0.045, 0.14, 0.36], [0.75, 1.25], 0.02, 0.95, [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8], 0.4, 1.5); draught(G, H, 0.95, 0.45, 2.0); draught(G, H, 0.02, 0.45, 1.5); loadLine(G, H, 0.48, 0.95);
  // freeing ports and hull vents, sockets of the gangway gate
  both(s => {
    for (const t of [0.1, 0.24, 0.38, 0.52, 0.64]) mark(G, H, t, s, [[-0.35, 3.03], [0.35, 3.03], [0.35, 3.15], [-0.35, 3.15]], K);
    fairlead(G, s * 5.2, 3.35, -18.6); fairlead(G, s * 5.3, 3.35, 9.4); vent(G, s * 1.0, yd, 14.6, 1); vent(G, s * 3.6, yd, 13.9, 1, 0.9);
    coil(G, s * 1.2, yd, 16.7, 0.3, 5); coil(G, s * 3.3, yd, -21.4, 0.36, 5); locker(G, s * 1.7, yd, 14.4, 0.9, 0.5, 0.5);
    chain(G, [s * 0.5, yd + 0.56, 18.25], [s * 0.78, yd + 0.1, 19.6], 0.05, 9, 0.045);
    // side passage: lamps under the promenade
    for (const z of steps(-15, 11, 4.4)) bulkhead(G, s * 4.56, 5.25, z, s);
    // foot and head plates of the promenade stanchions
    for (let z = -20; z < 10; z += 2.5) { block(G, s * 5.2, 3.3, z, 0.22, 0.03, 0.22, W); block(G, s * 5.2, 5.56, z, 0.2, 0.06, 0.3, W); }
    // promenade: lockers along the house, lamps, notice boards, scuppers, stern mooring
    for (const z of [-8.6, 0.4, 7.4]) locker(G, s * 4.42, 5.83, z, 0.42, 0.5, 1.5); for (const z of steps(-9.6, 8, 4.4)) bulkhead(G, s * 3.96, 7.85, z, s);
    // gangway stowed on its side along the rail
    const g = -16.8; for (const y of [5.98, 6.5]) block(G, s * 4.95, y, g + 1.2, 0.05, 0.07, 3.6, ST, STEEL); for (const z of steps(-0.5, 2.9, 0.34)) block(G, s * 4.95, 6.04, g + z, 0.035, 0.47, 0.05, ST, STEEL);
    // bridge: wipers, search lights, loudhailers
    searchlight(G, s * 2.6, 10.51, 10.3, 0.95); speaker(G, s * 3.3, 10.51, 9.8);
    // sun deck: slats on the benches, lashings of the rafts, deck lamps on the rail
    for (const z of [-2.8, -1.4, 0, 1.4]) { for (const d of [-0.1, 0.04]) poly(G, [[s * 1.0 - 0.75, 8.765, z + d], [s * 1.0 + 0.75, 8.765, z + d], [s * 1.0 + 0.75, 8.765, z + d + 0.025], [s * 1.0 - 0.75, 8.765, z + d + 0.025]], K, DECK, [0, 1, 0]); }
    for (const z of [-15.6, -14.2]) for (const d of [-0.12, 0.02]) poly(G, [[s * 2.4 - 1.3, 6.265, z + d], [s * 2.4 + 1.3, 6.265, z + d], [s * 2.4 + 1.3, 6.265, z + d + 0.025], [s * 2.4 - 1.3, 6.265, z + d + 0.025]], K, DECK, [0, 1, 0]);
    vent(G, s * 2.7, 8.33, -4.9, -1, 1.2); locker(G, s * 3.5, 8.33, 4.4, 0.6, 0.5, 1.6);
  });
  for (const k of [0.08, 0.41, 0.75]) wiper(G, bridge, S.F[0] + k + 0.02, 0.06, 9.25, 10.12); horn(G, 0.75, 10.51, 9.9); for (const x of [-1.2, 1.1]) whip(G, x, 10.51, 6.2, 3.2); whip(G, -3.2, 10.51, 7.4, 2.4);
  // signal halyards with the yard blocks, mast ladder, junction box
  both(s => { for (const x of [0.7, 1.2]) tube(G, [[s * x, 12.18, 7.7], [s * x * 0.9, 10.52, 6.6]], 0.008, OFF, DECK, 3); }); for (const y of steps(10.75, 11.4, 0.3)) tube(G, [[-0.22, y, 7.72], [0.22, y, 7.72]], 0.016, W, STEEL, 4); block(G, 0.24, 10.7, 7.9, 0.14, 0.4, 0.26, OFF);
  // funnel: ladder, hand rail round the top, seams of the casing
  ladder(G, 0, 8.7, 11.6, -9.12, -1); for (const y of [9.0, 9.7]) both(s => tube(G, [[s * 1.15, y, -8.0], [s * 1.15, y, -6.4]], 0.012, [0.5, 0.03, 0.025], PAINT, 3));
  // deck plating joints and the yellow edge at the stair heads
  across(G, steps(-19, 12, 2.0), 5.838, -5.0, -4.05, [0.1, 0.2, 0.18]); across(G, steps(-19, 12, 2.0), 5.838, 4.05, 5.0, [0.1, 0.2, 0.18]); across(G, steps(-12.4, 4, 1.8), 8.348, -4.1, 4.1, [0.1, 0.2, 0.18]);
  for (const s of [1, -1]) block(G, s * 3.2, 5.835, -17.72, 0.9, 0.012, 0.12, YEL, DECK); block(G, 0.9, 8.345, -10.72, 0.9, 0.012, 0.12, YEL, DECK);
  // stern: ramp hinges and locking pins, capstans, plain pennant
  for (const x of [-1.9, -0.6, 0.6, 1.9]) { lathe(G, [x, 0.95, -22.93], [[0.09, -0.2], [0.09, 0.2]], GR, STEEL, { axis: 'x', n: 8 }); block(G, x, 3.02, -22.9, 0.16, 0.26, 0.16, GR, STEEL); }
  both(s => lathe(G, [s * 1.7, yd, -21.3], [[0.34, 0], [0.34, 0.07], [0.2, 0.1], [0.15, 0.32], [0.24, 0.55], [0.26, 0.62], [0.2, 0.66]], [0.05, 0.25, 0.2], PAINT, { n: 9 })); for (const o of [1, -1]) poly(G, [[o * 0.003, 5.25, -23.16], [o * 0.003, 4.6, -23.06], [0.08 + o * 0.003, 4.75, -23.24]], BLUE, DECK, [o, 0, 0]);
  for (const [w, y] of [[w1, 5.38], [w2, 7.95]]) { const q = spans(w).B; tube(G, [onWall(w, q[0] + 0.05, y, 0.08), onWall(w, q[1] - 0.05, y, 0.08)], 0.02, OFF, PAINT, 4); }
  return G;
}

export function carFerry() {
  const G = M.carFerry(2), { bridge } = G.on, S = spans(bridge), hw = z => 5.5 - 0.7 * max(0, min(1, (abs(z) - 13.5) / 6.1)) ** 2.2, c = 3.9;
  both(s => {
    // plate seams, ribs under the rubbing strake, draught marks, load line bar
    for (const z of steps(-17, 17, 3.4)) tube(G, [[s * (hw(z) + 0.004), 0.16, z], [s * (hw(z) + 0.004), 0.74, z]], 0.013, [0.06, 0.16, 0.38], PAINT, 3); tube(G, steps(-13.5, 13.5, 3).map(z => [s * 5.504, 0.45, z]), 0.013, [0.06, 0.16, 0.38], PAINT, 3);
    for (const z of [-12.8, 12.8]) for (let k = 0; k < 4; k++) block(G, s * 5.508, 0.2 + k * 0.16, z, 0.012, 0.045, k % 2 ? 0.14 : 0.28, W);
    // inside of the bulwark: lashing rings, deck lamps
    for (const z of steps(-16.7, 16.7, 2.9)) { const x = s * (hw(z) - 0.2); if (s > 0 && abs(z) < 8) continue; lathe(G, [x, 1.9, z], [[0.075, -0.02], [0.075, 0.02]], ST, STEEL, { axis: 'x', n: 6 }); }
    for (const z of [-14.2, 14.2]) { block(G, s * 5.25, 2.51, z, 0.16, 0.06, 0.16, GR, STEEL); tube(G, [[s * 5.25, 2.5, z], [s * 5.25, 4.3, z], [s * 4.95, 4.42, z]], 0.035, W, PAINT, 6); block(G, s * 4.82, 4.36, z, 0.42, 0.08, 0.2, W); poly(G, [[s * 4.82 - 0.18, 4.355, z - 0.08], [s * 4.82 + 0.18, 4.355, z - 0.08], [s * 4.82 + 0.18, 4.355, z + 0.08], [s * 4.82 - 0.18, 4.355, z + 0.08]], BRASS, LAMP, [0, -1, 0]); }
    fairlead(G, s * 5.05, 2.5, 16.4 * s); coil(G, s * 4.72, 1.44, s * 15.9, 0.26, 4);
  });
  // lashing chains hanging on the left bulwark, wheel chocks in a stack
  for (const z of [-7.4, -6.9, 6.9, 7.4]) chain(G, [-5.26, 2.3, z], [-5.26, 1.62, z + 0.01], 0, 7, 0.03); for (const [z, k] of [[-9.2, 0], [-9.2, 1], [-8.85, 0]]) block(G, -5.12, 1.44 + k * 0.17, z, 0.2, 0.16, 0.3, YEL);
  // non-slip bars across the deck between the tie-down pots, plate joints
  across(G, steps(-17, 17, 1), 1.4495, -4.45, -1.92, [0.19, 0.2, 0.21], 0.03); across(G, steps(-17, 17, 1), 1.4495, -1.78, 0.74, [0.19, 0.2, 0.21], 0.03);
  for (const k of [1, -1]) {
    // ramp: hinge lugs, side curbs' gussets, wire from the post to the ramp, sheaves, hydraulic hose
    for (const x of [-4.3, -2.7, -1.0, 0.6]) block(G, x, 1.05, k * 18.62, 0.14, 0.32, 0.34, GR, STEEL);
    for (const x of [-4.95, 1.25]) for (const z of [19.4, 20.4, 21.4, 22.4]) block(G, x < 0 ? x - 0.14 : x + 0.14, 1.16, k * z, 0.1, 0.5, 0.08, [0.05, 0.15, 0.34]);
    for (const x of [-5.22, 1.55]) {
      const X = x < 0 ? -4.95 : 1.25, Z = k * 17.9; lathe(G, [X, 4.42, Z + k * 0.27], [[0.17, -0.05], [0.13, -0.02], [0.13, 0.02], [0.17, 0.05]], GR, STEEL, { axis: 'x', n: 10 });
      tube(G, [[X, 4.3, Z + k * 0.45], [X, 1.8, Z + k * 4.3]], 0.014, K, STEEL, 4); tube(G, [[x, 3.2, Z + k * 0.23], [x * 0.98, 3.0, Z + k * 0.55], [X, 3.5, Z + k * 1.35]], 0.02, K, RUBBER, 4); if (x > 0) ladder(G, 1.55, 1.5, 4.5, Z, -k, 0, 0.26);
    }
  }
  // tower: lamps, pipes, louvre frame, wipers, gutters, loudhailers, search lights, aerials, name-board blanks
  for (const z of [-3.9, 0.2, 3.9]) bulkhead(G, 2.44, 3.45, z, -1); for (const z of [-4.4, 4.4]) { tube(G, [[2.41, 1.5, z], [2.41, 3.7, z]], 0.035, OFF, PAINT, 5); for (const y of [2.0, 3.0]) block(G, 2.41, y, z, 0.1, 0.04, 0.12, GR, STEEL); }
  for (const y of [2.16, 3.4]) block(G, 2.42, y, 0, 0.09, 0.05, 1.62, W); for (const z of [-0.8, 0.8]) block(G, 2.42, 2.16, z, 0.09, 1.28, 0.05, W);
  for (const s of ['F', 'B']) { wiper(G, bridge, S[s][0] + 0.12, 0.1, 6.85, 7.62); wiper(G, bridge, S[s][0] + 0.8, 0.1, 6.85, 7.62); } both(s => { searchlight(G, c + 0.95, 7.97, s * 2.4, 0.8); speaker(G, c - 1.1, 7.97, s * 2.5, s); block(G, c, 7.98, s * 2.9, 1.5, 0.24, 0.05, W); locker(G, c + 0.7, 3.89, s * 5.7, 0.9, 0.45, 0.5); });
  horn(G, c - 0.5, 7.97, 1.9); whip(G, c + 1.5, 7.97, 1.2, 2.4, 0.05); whip(G, c - 1.5, 7.97, -1.2, 2.1, -0.05); ladder(G, c, 8.0, 9.8, 0.02, -1, 0, 0.3); both(s => tube(G, [[c + s * 0.6, 9.88, 0], [c + s * 1.2, 7.98, 0.4]], 0.008, OFF, DECK, 3));
  both(s => { const X = c + s * 1.46; tube(G, [[X, 5.75, -4.5], [X, 5.75, 4.5]], 0.022, OFF, PAINT, 4); });
  // raft lashings and the lids of the deck lockers
  for (const z of [12.5, -12.5]) for (const k of [-0.45, 0.45]) block(G, 4.1, 1.8, z + k, 0.04, 0.16, 0.08, ST, STEEL);
  return G;
}

const TEAL = [0.012, 0.27, 0.36], WOOD = [0.2, 0.1, 0.04];
export function riverBus() {
  const G = M.riverBus(2), { w, bridge } = G.on, S = spans(bridge);
  both(s => {
    // hull seams on the outer side, draught marks, step and grab rail at the stern
    tube(G, steps(-15, 5, 4).map(z => [s * 4.815, 0.38, z]), 0.013, [0.03, 0.08, 0.22], PAINT, 3); for (let k = 0; k < 3; k++) for (const z of [-14.6, 6.2]) block(G, s * 4.81, 0.22 + k * 0.15, z, 0.02, 0.04, k % 2 ? 0.12 : 0.22, W);
    // boarding doors: middle joint, handles, sill plate, rail above, landing mat, lamp, buttons
    for (const z of [-2.52, -2.38]) tube(G, [[s * 4.6, 2.3, z], [s * 4.58, 3.1, z]], 0.02, ST, STEEL, 5); block(G, s * 4.56, 1.6, -2.45, 0.2, 0.06, 2.5, ST, STEEL); mat(G, s * 4.68, 1.604, -2.45, 0.34, 2.3); tube(G, [[s * 4.58, 3.98, -4.2], [s * 4.58, 3.98, -0.7]], 0.025, ST, STEEL, 5); bulkhead(G, s * 4.42, 3.98, -5.6, s); bulkhead(G, s * 4.42, 3.98, 3.2, s); block(G, s * 4.5, 2.6, -0.72, 0.06, 0.24, 0.14, K);
    // roof: hand rail, hatches, cable tray, rainwater gutter
    tube(G, [[s * 4.45, 4.46, -13], [s * 4.45, 4.46, 7.4]], 0.03, [0.02, 0.33, 0.43], PAINT, 4); block(G, s * 1.35, 4.44, -5.6, 0.16, 0.07, 9.4, GR, STEEL); for (const z of [-1.4, -4.2, -7.0]) { tube(G, [[s * 1.02, 4.62, z], [s * 1.35, 4.5, z]], 0.03, OFF, RUBBER, 5); for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) block(G, s * 1.005, 4.5, z + k, 0.02, 0.26, 0.17, GR, STEEL); }
    for (const z of [-0.4, 0.55]) block(G, s * 3.3, 4.44, z, 0.7, 0.09, 0.7, OFF); vent(G, s * 3.5, 4.44, -5.2, -1, 0.7);
    // bow deck: lockers, coiled lines, cleats, bow step; aft deck: bicycle hoops, bench
    coil(G, s * 2.5, 1.592, 12.9, 0.26, 4); cleat(G, s * 4.55, 1.592, 8.6); cleat(G, s * 4.55, 1.592, -14.2); locker(G, s * 1.3, 1.592, 12.25, 1.0, 0.42, 0.45); for (const k of [0, 1, 2]) { const x = s * (1.5 + k * 0.55); tube(G, [[x, 1.6, -14.9], [x, 2.35, -14.9], [x, 2.35, -14.3], [x, 1.6, -14.3]], 0.026, ST, STEEL, 5); }
    speaker(G, s * 2.2, 5.98, 6.4); searchlight(G, s * 1.35, 5.98, 6.4, 0.7);
  });
  // wipers on the bridge and the cabin front
  { const q = spans(w).F; for (const f of [0.14, 0.46, 0.78]) wiper(G, bridge, S.F[0] + f, 0.08, 4.98, 5.82); for (const f of [0.2, 0.5, 0.8]) wiper(G, w, q[0] + f, 0.05, 2.34, 3.78); }
  // non-slip bands on both decks, yellow edges, roof joints, ensign staff
  across(G, steps(-15.2, -13.3, 0.32), 1.598, -4.3, 4.3, [0.2, 0.22, 0.24], 0.03); across(G, steps(11.9, 13.9, 0.32), 1.598, -2.4, 2.4, [0.2, 0.22, 0.24], 0.03); across(G, steps(-12, 0.5, 2.5), 4.444, -4.3, 4.3, [0.01, 0.2, 0.28]); across(G, [-15.42], 1.6, -4.2, 4.2, YEL, 0.05);
  horn(G, 0.7, 5.98, 5.6); tube(G, [[0, 1.6, -15.4], [0, 3.4, -15.65]], 0.025, W, PAINT, 5); for (const o of [1, -1]) poly(G, [[o * 0.003, 3.35, -15.65], [o * 0.003, 2.85, -15.57], [0.06 + o * 0.003, 2.95, -15.6 - 0.02]], TEAL, DECK, [o, 0, 0]);
  return G;
}

export function riverCruiser() {
  const G = M.riverCruiser(2), { H, w1, bridge } = G.on, S = spans(bridge), GD = [0.6, 0.4, 0.12];
  seams(G, H, [0.02, 0.07, 0.2], [0.62], 0.02, 0.95, [0.1, 0.24, 0.38, 0.52, 0.66, 0.8], 0.38, 1.1); draught(G, H, 0.95, 0.3, 1.2); draught(G, H, 0.02, 0.3, 1.0); loadLine(G, H, 0.46, 0.75);
  both(s => {
    // main deck: scuppers, lamps, fairleads, coils, boarding gate mat
    for (const t of [0.12, 0.26, 0.4, 0.54, 0.66]) mark(G, H, t, s, [[-0.3, 1.78], [0.3, 1.78], [0.3, 1.88], [-0.3, 1.88]], K); for (const z of steps(-18, 10, 4.6)) bulkhead(G, s * 5.93, 4.3, z, s); fairlead(G, s * 6.3, 2.08, -20.6); fairlead(G, s * 6.5, 2.08, 8.4); coil(G, s * 4.6, 1.75, -21.9, 0.32, 5); coil(G, s * 1.9, 1.75, 19.9, 0.28, 4); mat(G, s * 6.12, 1.76, -10, 0.36, 2.2); vent(G, s * 3.4, 1.75, 17.2, 1);
    locker(G, s * 1.7, 1.75, 16.2, 1.1, 0.42, 0.5);
    // promenade: lamps, lockers, tables' foot plates and seat backs
    for (const z of steps(-13, 7, 4.4)) bulkhead(G, s * 5.13, 6.95, z, s); for (const z of [-9, 1.5]) locker(G, s * 5.5, 4.8, z, 0.42, 0.45, 1.4);
    for (const z of [-20.2, -18.6, -17.0]) { for (const e of [1, -1]) { block(G, s * 3.6 + e * 0.95, 5.25, z, 0.05, 0.42, 0.42, [0.05, 0.16, 0.24], DECK); for (const k of [-0.17, 0.17]) block(G, s * 3.6 + e * 0.75, 4.8, z + k, 0.44, 0.03, 0.03, ST, STEEL); } lathe(G, [s * 3.6, 5.58, z], [[0.05, 0], [0.05, 0.11], [0.03, 0.12]], BRASS, LAMP, { n: 6 }); }
    // open deck: bench slats and arm rests, post caps, loudhailers, search lights
    for (const z of [-13.8, -11.8, -9.8, -7.8, -5.8]) { for (const d of [-0.13, 0, 0.13]) poly(G, [[s * 2.4 - 1.5, 7.885, z + d], [s * 2.4 + 1.5, 7.885, z + d], [s * 2.4 + 1.5, 7.885, z + d + 0.022], [s * 2.4 - 1.5, 7.885, z + d + 0.022]], WOOD, DECK, [0, 1, 0]); for (const d of [0.12, 0.25]) block(G, s * 2.4, 7.95 + d, z - 0.223, 3.0, 0.02, 0.01, WOOD, DECK); for (const e of [-1.5, 0, 1.5]) tube(G, [[s * 2.4 + e, 7.9, z + 0.18], [s * 2.4 + e, 8.1, z + 0.18], [s * 2.4 + e, 8.12, z - 0.22]], 0.022, GR, STEEL, 5); }
    for (const z of [-15.9, -11.4, -6.9, -2.4, 2.1]) { lathe(G, [s * 5.35, 9.75, z], [[0.08, 0], [0.08, 0.04], [0.001, 0.12]], GD, STEEL, { n: 8 }); block(G, s * 5.35, 7.43, z, 0.2, 0.03, 0.2, W); }
    speaker(G, s * 2.2, 9.48, 7.4); searchlight(G, s * 1.4, 9.48, 7.4, 0.8); cleat(G, s * 6.1, 1.75, -14, 1.1);
  });
  // teak joints on the open deck, plate joints below, yellow stair heads
  joints(G, steps(-5.1, 5.1, 0.3), 7.437, -15.9, 2.9, WOOD, 0.01); across(G, steps(-20.8, -15.4, 0.9), 4.808, -6.0, 6.0, [0.2, 0.22, 0.24]); block(G, 0, 7.437, -15.72, 1.0, 0.012, 0.12, YEL, DECK); both(s => block(G, s * 4.3, 4.805, -19.82, 0.95, 0.012, 0.12, YEL, DECK));
  // glass: wipers on the bridge and the two saloon fronts, gutters
  for (const f of [0.14, 0.46, 0.78]) wiper(G, bridge, S.F[0] + f, 0.08, 8.1, 9.13); { const q = spans(w1).F; for (const f of [0.18, 0.5, 0.82]) wiper(G, w1, q[0] + f, 0.05, 2.45, 4.1); }
  both(s => tube(G, [[s * 5.17, 6.98, -14], [s * 5.17, 6.98, 7]], 0.02, OFF, PAINT, 4));
  // mast: yard with halyards and aerials; windlass chain; ensign staff
  tube(G, [[-0.8, 9.95, 4.48], [0.8, 9.95, 4.48]], 0.03, W, PAINT, 5); both(s => { tube(G, [[s * 0.7, 9.94, 4.48], [s * 0.75, 9.48, 4.0]], 0.008, OFF, DECK, 3); whip(G, s * 1.9, 9.48, 4.2, 1.9); chain(G, [s * 0.35, 2.3, 17.7], [s * 0.6, 1.82, 19.2], 0.05, 9, 0.04); }); horn(G, 0.6, 9.48, 6.6);
  tube(G, [[0, 4.8, -21.3], [0, 6.9, -21.6]], 0.03, W, PAINT, 5); for (const o of [1, -1]) poly(G, [[o * 0.003, 6.85, -21.59], [o * 0.003, 6.25, -21.51], [0.07 + o * 0.003, 6.4, -21.56 - 0.02]], TEAL, DECK, [o, 0, 0]);
  return G;
}
