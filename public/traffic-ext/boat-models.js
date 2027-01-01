// The boats of the game as detailed models (shape kit: ./boat-geometry.js). Generic types, estimated from the usual layout of each kind of
// vessel; no operator, livery, name or registration. Each builder takes a level (0 normal, 1 far, 2 the base of the detailed
// boat in ./boat-details.js) and returns the kit arrays, bow at +z, with the walls and hull the details are fixed to in G.on.
//   fishingBoat   coastal FRP fishing boat, 11.5 x 3.6 m
//   coastalFerry  coastal passenger ship, 46 x 11 m
//   carFerry      double ended open deck car ferry, 40 x 11 m plus ramps (deck height, lanes and ramps fixed by ferries.js)
//   riverBus      Han river commuter catamaran, 35 x 9.5 m and 7.45 m from the keel to the top as published, white with a blue that fades in towards the water and, slanting, towards the stern
//   riverCruiser  Han river sightseeing boat with two halls and an open top, 66 x 13.8 m (./river-cruiser-plan.js)
import {
  kit, openKit, smooth, poly, grid, block, tube, sweep, lathe, hull, deckIn, plan, walls, cap, slab, pane, sheet, mullion, spans, windows, door, rail, edge,
  bollard, buoy, tyre, raft, radar, dome, lamp, stair, PAINT, DECK, STEEL, RUBBER, CABIN, LAMP,
} from './boat-geometry.js';
import * as C from './river-cruiser-plan.js';
const { sin, cos, PI, max, min } = Math;

const W = [0.93, 0.94, 0.94], OFF = [0.8, 0.82, 0.83], K = [0.045, 0.05, 0.06], GR = [0.42, 0.45, 0.47], ST = [0.62, 0.64, 0.66], RED = [0.72, 0.045, 0.035], GRN = [0.03, 0.42, 0.12], BRASS = [0.95, 0.9, 0.72];
const navLights = (G, x, y, z) => { lamp(G, x, y, z, RED, 0.08); lamp(G, -x, y, z, GRN, 0.08); };
// doorway of the fishing boat's wheelhouse: x from, x to, height of its head (the room itself: ./boat-cabins.js)
export const CABIN_DOOR = [-0.36, 0.44, 2.72];
const S3 = (w, x) => { const [a, b] = spans(w).B, p = w.A[a % w.A.length][0], q = w.A[b % w.A.length][0]; return a + (x - p) / (q - p); };
const clamp = (v, a, b) => max(a, min(b, v));
// plan curve of the bow: full beam up to t0, rounding in to nothing at the stem
const bow = (t, t0, p) => (t <= t0 ? 1 : max(0, cos(min(1, (t - t0) / (1 - t0)) * PI / 2)) ** p);
// anchor in its hawse, flat on the bow plating at both sides
const anchor = (G, H, t, y, s) => {
  if (G.lod) return;
  for (const k of [1, -1]) {
    const p = H.at(t, y), x = k * (p[0] + 0.07 * s), z = p[2];
    lathe(G, [x - k * 0.1 * s, y + 0.42 * s, z], [[0.2 * s, 0], [0.2 * s, k * 0.14 * s], [0.13 * s, k * 0.15 * s]], GR, STEEL, { axis: 'x', n: 8 });
    tube(G, [[x, y + 0.5 * s, z], [x + k * 0.02, y - 0.35 * s, z - 0.05 * s]], 0.055 * s, K); tube(G, [[x + k * 0.05, y + 0.05 * s, z - 0.4 * s], [x + k * 0.03, y - 0.36 * s, z - 0.18 * s], [x + k * 0.03, y - 0.36 * s, z + 0.12 * s], [x + k * 0.05, y + 0.05 * s, z + 0.32 * s]], 0.06 * s, K);
  }
};

// fire station: red box with a white plate and a hose reel, on a wall facing +-x
const fire = (G, x, y, z, s) => { block(G, x + s * 0.09, y, z, 0.18, 0.62, 0.56, RED); const X = x + s * 0.185; poly(G, [[X, y + 0.36, z - 0.16], [X, y + 0.36, z + 0.16], [X, y + 0.54, z + 0.16], [X, y + 0.54, z - 0.16]], W, PAINT, [s, 0, 0]); block(G, x + s * 0.19, y + 0.2, z + 0.2, 0.03, 0.1, 0.03, ST, STEEL); };

// open: the wheelhouse can be looked into. Its windows are left without glass and the wall around them to fishingCabin(true) (./boat-cabins.js)
export function fishingBoat(level = 0, open = false) {
  const G = kit(level), lod = G.lod, Bl = [0.05, 0.2, 0.5], BlL = [0.1, 0.36, 0.62], RB = [0.42, 0.045, 0.035], T = [0.36, 0.5, 0.5], yd = 0.82;
  const top = t => 1.22 + 0.14 * smooth(0.2, 0, t) + 0.95 * smooth(0.5, 1, t);
  const o = { z0: y => -5.6 - 0.12 * clamp(y, 0, 1.3), z1: y => 4.3 + 1.42 * clamp((y + 0.7) / 2.9, 0, 1) ** 0.8, half: t => 1.76 * (0.9 + 0.1 * smooth(0, 0.3, t)) * bow(t, 0.56, 0.66) + 0.02, keel: t => -0.7 + 0.2 * smooth(0.25, 0, t) + 0.25 * smooth(0.8, 1, t), top, vee: t => 0.1 + 0.8 * smooth(0.6, 1, t), wl: 0.12, bot: [RB, PAINT], bands: [[0.1, [W, PAINT]], [0.17, [Bl, PAINT]], [0.8, [W, PAINT]], [1, [Bl, PAINT]]] };
  const H = hull(G, o); deckIn(G, H, o, t => yd + 0.55 * smooth(0.62, 0.66, t), { deck: [T, DECK], inner: [OFF, PAINT], cap: [W, PAINT], capW: 0.17, capH: 0.06 });
  for (const s of [1, -1]) { sweep(G, H.line(t => top(t) - 0.3, s, 0.02, 0, 0.99), 0.09, 0.09, K, RUBBER); for (const t of [0.12, 0.3, 0.46]) { const p = H.at(t, 0.62); tyre(G, s * (p[0] + 0.12), 0.62, p[2], 'x', 0.24); } }
  // foredeck: hatch, anchor on its roller, winch, rail
  slab(G, plan(G, 0.5, 3.05, 3.85, 0.12), 1.37, 0.3, BlL, PAINT); lathe(G, [0, 1.5, 4.6], [[0.09, -0.3], [0.09, 0.3]], ST, STEEL, { axis: 'x', n: 8 });
  tube(G, [[0, 1.65, 4.4], [0, 2.24, 5.55]], 0.045, GR); tube(G, [[-0.28, 2.0, 5.62], [0, 2.22, 5.75], [0.28, 2.0, 5.62]], 0.04, GR); bollard(G, 0, 1.37, 2.72, 0.8);
  for (const s of [1, -1]) rail(G, H.line(t => top(t) + 0.06, s, -0.05, 0.66, 0.965, 8), 0.55, [0.8, 0.82, 0.83], { step: 0.7, bars: 2, r: 0.02 });
  // work deck: fish hold hatches, crates, net pile with floats, line hauler
  if (!lod) {
    for (const z of [0.05, 1.15]) { slab(G, plan(G, 0.62, z - 0.42, z + 0.42, 0.07), yd, 0.2, W); tube(G, [[-0.18, yd + 0.22, z], [-0.18, yd + 0.27, z], [0.18, yd + 0.27, z], [0.18, yd + 0.22, z]], 0.015, ST); }
    for (const [x, y, z, c] of [[-1.12, 0, 0.55, [0.85, 0.45, 0.04]], [-1.12, 0.27, 0.55, [0.85, 0.45, 0.04]], [-1.12, 0, 1.25, [0.03, 0.25, 0.55]], [-1.12, 0.27, 1.22, [0.03, 0.25, 0.55]], [-1.12, 0, -0.15, [0.03, 0.25, 0.55]]]) { block(G, x, yd + y, z, 0.42, 0.25, 0.6, c); block(G, x, yd + y + 0.2, z, 0.47, 0.05, 0.65, c); block(G, x, yd + y + 0.252, z, 0.36, 0.002, 0.53, K); }
    lathe(G, [0.95, yd, -5.0], [[0.6, 0], [0.56, 0.2], [0.42, 0.38], [0.2, 0.48], [0.001, 0.5]], [0.04, 0.22, 0.2], DECK, { sharp: false });
    for (let k = 0; k < 9; k++) { const a = k * 0.7; lathe(G, [0.95 + 0.42 * cos(a), yd + 0.32 + 0.07 * sin(k * 2), -5.0 + 0.42 * sin(a)], [[0.001, -0.06], [0.06, 0], [0.001, 0.06]], [0.9, 0.42, 0.03], PAINT, { sharp: false, n: 6 }); }
    block(G, 1.28, yd, 1.7, 0.34, 0.62, 0.4, Bl); lathe(G, [1.3, yd + 0.8, 1.7], [[0.3, -0.13], [0.2, -0.05], [0.2, 0.05], [0.3, 0.13]], ST, STEEL, { axis: 'x' }); tube(G, [[1.3, yd + 0.8, 1.7], [1.72, yd + 0.8, 1.7]], 0.04, GR); lathe(G, [1.62, yd + 0.8, 1.7], [[0.2, -0.06], [0.13, 0], [0.2, 0.06]], ST, STEEL, { axis: 'x' });
  }
  if (!lod) { lathe(G, [1.12, yd, -0.35], [[0.24, 0], [0.24, 0.24], [0.255, 0.25], [0.255, 0.28], [0.24, 0.29], [0.24, 0.54], [0.255, 0.55], [0.255, 0.58], [0.24, 0.59], [0.24, 0.78], [0.22, 0.8]], [0.04, 0.22, 0.5], PAINT, { n: 10 }); } // water drum
  if (!lod) for (const s of [1, -1]) { for (const z of [-4.9, -1.9]) { const t = (z + 5.6) / 10.5, p = H.at(t, 1.0); lathe(G, [s * (p[0] + 0.1), 0.75, z], [[0.001, -0.2], [0.09, -0.15], [0.12, 0], [0.09, 0.15], [0.04, 0.21], [0.04, 0.27]], [0.92, 0.27, 0.06], PAINT, { n: 9, sharp: false }); tube(G, [[s * (p[0] + 0.1), 1.0, z], [s * (p[0] + 0.02), 1.42, z]], 0.014, [0.72, 0.66, 0.5], DECK, 4); } } // fender balls
  // wheelhouse: rounded corners, windows leaning in, visor roof
  const A = plan(G, 1.13, -3.6, -1.0, 0.14, 0.32), B = plan(G, 1.08, -3.55, -1.22, 0.14, 0.32), gap = lod ? null : [CABIN_DOOR[0], CABIN_DOOR[1]];
  walls(G, A, yd, A, 1.95, W, PAINT, gap); const up = open ? walls(kit(0), A, 1.95, B, 3.0, W) : walls(G, A, 1.95, B, 3.0, W, PAINT, gap), S = spans(up), see = open ? { glass: null, r: 0.02 } : {};
  pane(G, up, S.F[0] - 0.02, S.F[0] + 0.32, 2.12, 2.78, see); pane(G, up, S.F[0] + 0.36, S.F[0] + 0.64, 2.12, 2.78, see); pane(G, up, S.F[0] + 0.68, S.F[1] + 0.02, 2.12, 2.78, see);
  for (const s of ['N', 'P']) windows(G, up, s, 2, 2.12, 2.78, { pad: 0.1, gap: 0.2, ...see }); 
  if (lod) windows(G, up, 'B', 2, 2.15, 2.72, { pad: 0.22, gap: 0.5 });
  else { // open doorway into the wheelhouse, its sliding door pushed aside on a rail
    const [x0, x1, h] = CABIN_DOOR, z = t => -3.6 + 0.05 * (t - 1.95) / 1.05, S = [0.85, 0.87, 0.88], F = [0.5, 0.53, 0.56];
    poly(G, [[x0, h, z(h)], [x1, h, z(h)], [x1, 3, -3.55], [x0, 3, -3.55]], W, PAINT, [0, 0, -1]);
    for (const x of [x0, x1]) block(G, x, yd, -3.585, 0.05, h - yd, 0.1, F); block(G, (x0 + x1) / 2, h, -3.585, x1 - x0 + 0.05, 0.05, 0.1, F); block(G, (x0 + x1) / 2, yd, -3.585, x1 - x0, 0.02, 0.12, F, STEEL);
    block(G, x0 - 0.39, yd + 0.03, -3.655, 0.74, h - yd - 0.05, 0.035, S); block(G, x0 - 0.02, h - 0.01, -3.65, 1.5, 0.05, 0.06, F, STEEL); block(G, x0 - 0.08, 1.8, -3.69, 0.03, 0.24, 0.04, ST, STEEL);
    const X = x0 - 0.39; sheet(G, [[X - 0.2, 2.05, -3.673], [X + 0.2, 2.05, -3.673], [X + 0.2, 2.5, -3.673], [X - 0.2, 2.5, -3.673]], 0.4, 0.45, [0, 0, -1]);
    pane(G, up, S3(up, x1 + 0.12), S3(up, 0.9), 2.15, 2.72);
  }
  sweep(G, [[1.14, 1.9, -3.4], [1.14, 1.9, -1.35]], 0.05, 0.07, Bl); sweep(G, [[-1.14, 1.9, -3.4], [-1.14, 1.9, -1.35]], 0.05, 0.07, Bl); sweep(G, [[-0.8, 1.9, -0.99], [0.8, 1.9, -0.99]], 0.05, 0.07, Bl);
  slab(G, plan(G, 1.32, -3.85, -0.78, 0.2, 0.42), 3.0, 0.13, BlL, PAINT, W);
  if (!lod) { block(G, 1.17, 1.15, -2.2, 0.05, 0.5, 0.7, OFF); buoy(G, 1.21, 1.42, -2.95, 'x', 0.25); buoy(G, -1.21, 1.42, -2.95, 'x', 0.25); navLights(G, 1.2, 3.13, -1.15); }
  radar(G, 0, 3.13, -1.6, 1.0); dome(G, 0.62, 3.13, -2.4, 0.2); raft(G, -0.62, 3.13, -2.6, 'z', 0.95, 0.23);
  lathe(G, [0.55, 3.1, -3.35], [[0.09, 0], [0.09, 0.62], [0.115, 0.62], [0.115, 0.68]], K, STEEL, { n: 10 }); for (const x of [-0.95, 0.95]) tube(G, [[x, 3.13, -3.4], [x * 1.05, 5.0, -3.55]], 0.016, W, PAINT, 5);
  // aft awning on posts
  if (!lod) for (const x of [-1.38, 1.38]) for (const z of [-5.35, -4.05]) tube(G, [[x, 1.2, z], [x * 0.94, 2.72, z]], 0.028, ST);
  slab(G, plan(G, 1.42, -5.5, -3.62, 0.12), 2.72, 0.05, [0.07, 0.3, 0.5], DECK);
  // mast with yard, stays and the squid lamp strings
  const my = 5.85, mz = 2.6; tube(G, [[0, yd, mz], [0, 3.6, mz], [0, my, mz]], 0.075, W, PAINT, 10); tube(G, [[-1.3, 4.24, mz], [1.3, 4.24, mz]], 0.055, W, PAINT, 8);
  tube(G, [[0, 4.7, mz], [0, 2.2, 5.45]], 0.012, K, STEEL, 4); for (const s of [1, -1]) { tube(G, [[s * 1.25, 4.24, mz], [s * 1.6, 1.4, mz - 0.4]], 0.012, K, STEEL, 4); tube(G, [[0, 1.3, mz], [s * 0.95, 4.24, mz]], 0.02, W, PAINT, 5); }
  lamp(G, 0, my - 0.02, mz, BRASS, 0.07); if (!lod) block(G, 0, 5.1, mz + 0.12, 0.2, 0.16, 0.14, K);
  for (const s of [1, -1]) {
    tube(G, [[s * 1.0, 4.24, mz], [s * 1.0, 3.55, 0.7], [s * 0.95, 3.2, -1.3]], lod ? 0.055 : 0.022, GR);
    for (let k = 0; k < 5; k++) { const z = 2.25 - k * 0.78, y = z > 0.7 ? 3.55 + (z - 0.7) / 1.9 * 0.69 : 3.55 + (z - 0.7) * 0.175, c = [s * 1.0, y, z]; if (!lod) lathe(G, c, [[0.05, -0.02], [0.065, -0.12], [0.05, -0.16]], K, STEEL, { n: 8 }); lathe(G, c, [[0.05, lod ? 0 : -0.16], [0.125, -0.27], [0.125, -0.38], [0.06, -0.48], [0.001, -0.5]], BRASS, LAMP, { n: 8, sharp: false }); }
  }
  // rudder and propeller guard
  if (!lod) { block(G, 0, -0.62, -5.78, 0.06, 0.75, 0.36, RB); bollard(G, 1.1, yd, -4.2, 0.6); bollard(G, -1.1, yd, -4.2, 0.6); }
  G.on = { H, top, house: up }; return G;
}

// open: leave the house walls, windows and doors to ./coastal-ferry-cabin.js, which builds them with real openings and rooms behind
export function coastalFerry(level = 0, open = false, vessel) {
  const G = kit(level), h = open ? openKit(level) : G, lod = G.lod, NV = vessel?.band ?? [0.035, 0.11, 0.3], BL = vessel?.trim ?? [0.05, 0.2, 0.46], TD = [0.16, 0.3, 0.27], yd = 3.0;
  const top = t => 3.25 + 1.75 * smooth(0.66, 1, t);
  const o = { z0: y => -22.4 - 0.55 * clamp(y / 3.2, 0, 1), z1: y => 19.6 + 3.3 * clamp((y + 0.7) / 5.7, 0, 1) ** 1.1, half: t => 5.42 * (0.93 + 0.07 * smooth(0, 0.22, t)) * bow(t, 0.68, 0.72) + 0.03, keel: t => -0.9 + 0.5 * smooth(0.2, 0, t), top, vee: t => 0.9 * smooth(0.7, 1, t), wl: 0.25, bot: [[0.36, 0.04, 0.035], PAINT], bands: [[0.05, [W, PAINT]], [0.48, [NV, PAINT]], [0.54, [vessel?.trim ?? [0.1, 0.42, 0.68], PAINT]], [1, [W, PAINT]]] };
  const H = hull(G, o); deckIn(G, H, o, yd, { th: 0.12, deck: [TD, DECK], inner: [OFF, PAINT], cap: [W, PAINT], capW: 0.22, capH: 0.08 });
  for (const s of [1, -1]) {
    sweep(G, H.line(t => 2.55 + 0.5 * smooth(0.7, 1, t), s, 0.03, 0, 0.98), 0.18, 0.18, K, RUBBER);
    if (!lod) for (let k = 0; k < 11; k++) { const p = H.at(0.13 + k * 0.052, 2.15); lathe(G, [s * p[0], 2.12, p[2]], [[0.27, -0.05 * s], [0.2, 0.045 * s]], ST, STEEL, { axis: 'x', ends: false }); lathe(G, [s * p[0], 2.12, p[2]], [[0.001, 0.045 * s], [0.2, 0.044 * s]], [0.05, 0.075, 0.1], CABIN, { axis: 'x', ends: false }); }
    for (const t of [0.1, 0.3, 0.5]) { const p = H.at(t, 1.6); tyre(G, s * (p[0] + 0.14), 1.55, p[2], 'x', 0.42); }
  }
  anchor(G, H, 0.9, 2.05, 1.1);
  // foredeck: breakwater, windlass, bollards, rail, jack staff
  if (!lod) {
    for (const s of [1, -1]) poly(G, [[0, yd, 16.4], [s * 2.8, yd, 15.2], [s * 2.8, yd + 0.55, 15.1], [0, yd + 0.75, 16.3]], W, PAINT, [s * 0.3, 0, 1]), poly(G, [[0, yd, 16.38], [s * 2.8, yd, 15.18], [s * 2.8, yd + 0.55, 15.08], [0, yd + 0.75, 16.28]], OFF, PAINT, [0, 0, -1]);
    block(G, 0, yd, 17.9, 1.5, 0.3, 0.8, GR, STEEL); lathe(G, [0, yd + 0.55, 17.9], [[0.3, -1.05], [0.3, -0.9], [0.2, -0.86], [0.2, -0.3], [0.34, -0.26], [0.34, 0.26], [0.2, 0.3], [0.2, 0.86], [0.3, 0.9], [0.3, 1.05]], [0.05, 0.25, 0.2], PAINT, { axis: 'x' });
    for (const s of [1, -1]) { bollard(G, s * 1.6, yd, 18.3, 1.1); bollard(G, s * 4.4, yd, -21.3, 1.3); bollard(G, s * 3.4, yd, 14.6, 1.2); tube(G, [[s * 0.5, yd + 0.5, 18.2], [s * 0.75, yd + 0.05, 19.7]], 0.05, K); }
    tube(G, [[0, 4.9, 21.9], [0, 7.0, 22.3]], 0.035, W);
  }
  for (const s of [1, -1]) rail(G, H.line(t => top(t) + 0.08, s, -0.06, 0.76, 0.97, 12), 0.6, W, { bars: 2, step: 1.1 });
  // saloon deck: full width house, big windows, doors, side passage
  const A1 = plan(G, 4.55, -17.2, 13.3, 0.5, 1.5), B1 = plan(G, 4.55, -17.2, 12.8, 0.5, 1.5), w1 = walls(h, A1, yd, B1, 5.62, W);
  for (const s of ['N', 'P']) windows(h, w1, s, 17, 3.95, 4.95, { pad: 1.7, gap: 0.42, r: 0.16, skip: k => k === (s === 'P' ? 12 : 4) }); door(h, w1, 'P', 19.77, yd, { w: 0.95 }); door(h, w1, 'N', 7.77, yd, { w: 0.95 });
  windows(h, w1, 'F', 5, 3.95, 4.95, { pad: 0.05, gap: 0.3, r: 0.16, skip: k => k === 4 }); door(h, w1, 'F', 5.0, yd, { w: 0.9 }); windows(h, w1, 'B', 2, 3.95, 4.9, { pad: 0.5, gap: 4.6 }); door(h, w1, 'B', 2.7, yd, { w: 1.0 }); door(h, w1, 'B', 4.4, yd, { w: 1.0 });
  // promenade deck overhangs to the ship's side on stanchions
  const D2 = plan(G, 5.35, -20.4, 13.3, 0.6, 2.4); slab(G, D2, 5.62, 0.2, W, PAINT, OFF); cap(G, plan(G, 5.2, -20.25, 13.15, 0.5, 2.3), 5.832, TD, DECK);
  const q = D2.length / 4;
  if (!lod) for (const s of [1, -1]) for (let z = -20; z < 10; z += 2.5) tube(G, [[s * 5.2, 3.3, z], [s * 5.2, 5.64, z]], 0.05, W, PAINT);
  rail(G, edge(D2, 5.83, 0, 4 * q, 0.14), 1.08, W, { step: 1.4, bars: 4 });
  // upper saloon
  const w2 = walls(h, plan(G, 3.95, -10.5, 10.9, 0.5, 1.4), 5.8, plan(G, 3.95, -10.5, 10.3, 0.5, 1.4), 8.15, W);
  for (const s of ['N', 'P']) windows(h, w2, s, 11, 6.65, 7.62, { pad: 0.9, gap: 0.42, r: 0.16, skip: k => k === (s === 'P' ? 9 : 1) }); for (const s of ['N', 'P']) door(h, w2, s, s === 'P' ? 15.86 : 2.69, 5.83, { w: 0.95 });
  const half = lod ? 1 : 3; pane(h, w2, spans(w2).F[0] - half, spans(w2).F[1] + half, 6.65, 7.62); if (!lod) for (let k = 1; k < 6; k++) mullion(h, w2, spans(w2).F[0] + k / 6, 6.6, 7.67, 0.12, W);
  windows(h, w2, 'B', 2, 6.65, 7.55, { pad: 0.5, gap: 3.4 }); door(h, w2, 'B', 2.95, 5.83, { w: 1.0 });
  if (!lod) for (const s of [1, -1]) { const X = s * 4.58; sweep(G, [[X, 3.32, -16.6], [X, 3.32, 11.5]], 0.05, 0.12, BL); }
  // sun deck, bridge
  const D3 = plan(G, 4.45, -13.4, 11.2, 0.6, 2.0); slab(G, D3, 8.15, 0.18, W, PAINT, OFF); cap(G, plan(G, 4.3, -13.25, 11.05, 0.5, 1.9), 8.342, TD, DECK);
  if (!lod) for (const s of [1, -1]) for (const z of [-13.1, -11.6]) tube(G, [[s * 4.2, 5.8, z], [s * 4.2, 8.17, z]], 0.05, W, PAINT);
  rail(G, edge(D3, 8.33, 2 * q - 1, 4 * q - 1, 0.14).filter((p, i, a) => p[2] < 6.2 || i === 0 || i === a.length - 1).map(p => [p[0], p[1], min(p[2], 6.2)]), 1.08, W, { step: 1.4, bars: 4 });
  const bA = plan(G, 3.7, 5.9, 10.3, 0.4, 1.0), bM = plan(G, 3.7, 5.9, 10.3, 0.4, 1.0), bB = plan(G, 3.75, 5.9, 10.75, 0.4, 1.1), b0 = walls(h, bA, 8.32, bM, 9.15, W), b1 = walls(h, bM, 9.15, bB, 10.35, W), bs = spans(b1);
  pane(h, b1, bs.F[0] - (lod ? 1.9 : 5.9), bs.F[1] + (lod ? 1.9 : 5.9), 9.25, 10.12); if (!lod) for (let k = 0; k < 7; k++) mullion(h, b1, bs.F[0] + k / 6, 9.2, 10.17, 0.1, W);
  for (const s of ['N', 'P']) windows(h, b1, s, 3, 9.25, 10.12, { pad: 0.12, gap: 0.14 }); door(h, b0, 'B', 1.2, 8.32, { h: 0.8, port: false }); windows(h, b1, 'B', 3, 9.25, 10.05, { pad: 0.4, gap: 0.6 });
  // bridge wings
  for (const s of [1, -1]) { block(G, s * 4.45, 8.33, 9.0, 1.6, 0.85, 1.7, W); if (!lod) { block(G, s * 4.45, 9.18, 9.0, 1.45, 0.02, 1.55, TD, DECK); rail(G, [[s * 3.8, 9.18, 9.8], [s * 5.2, 9.18, 9.8], [s * 5.2, 9.18, 8.2], [s * 3.8, 9.18, 8.2]], 0.5, W, { bars: 2, step: 0.8 }); lamp(G, s * 5.3, 9.2, 9.5, s > 0 ? RED : GRN, 0.1); } }
  slab(G, plan(G, 4.0, 5.55, 11.2, 0.5, 1.3), 10.35, 0.16, W, PAINT, OFF);
  // mast on the bridge roof: tripod, radars, lights, antennas
  const mz = 7.9; tube(G, [[0, 10.5, mz], [0, 13.0, mz - 0.25]], 0.13, W, PAINT, 10); for (const s of [1, -1]) tube(G, [[s * 0.75, 10.5, mz - 1.0], [0, 12.4, mz - 0.2]], 0.07, W, PAINT, 8); tube(G, [[-1.5, 12.2, mz - 0.2], [1.5, 12.2, mz - 0.2]], 0.056, W, PAINT, 8);
  if (!lod) { block(G, 0, 11.55, mz + 0.45, 0.6, 0.07, 1.0, W); lamp(G, 0, 13.0, mz - 0.25, BRASS, 0.09); block(G, 0, 12.7, mz - 0.1, 0.24, 0.2, 0.14, K); for (const s of [1, -1]) tube(G, [[s * 1.4, 12.2, mz - 0.2], [s * 1.4, 13.0, mz - 0.2]], 0.018, W); }
  radar(G, 0, 11.62, mz + 0.6, 1.9); dome(G, 2.3, 10.5, 7.2, 0.5); dome(G, -2.5, 10.5, 6.8, 0.32); block(G, -1.9, 10.5, 9.4, 0.5, 0.4, 0.5, OFF);
  // funnel: raked, rounded, red with a white band and black top, exhausts, louvres
  const f = (h, zb, zf) => plan(G, h, zb, zf, h * 0.75, h * 0.95), F = [[8.32, 1.15, -8.9, -5.3], [10.3, 1.08, -9.15, -5.85], [10.7, 1.07, -9.2, -5.95], [11.45, 1.04, -9.3, -6.15], [12.0, 1.0, -9.4, -6.3]], fc = vessel ? [vessel.band, W, vessel.trim, K] : [RED, W, RED, K];
  for (let k = 0; k < 4; k++) walls(G, f(...F[k].slice(1)), F[k][0], f(...F[k + 1].slice(1)), F[k + 1][0], fc[k]); cap(G, f(0.95, -9.35, -6.35), 11.96, K, DECK); slab(G, plan(G, 1.7, -9.8, -4.7, 0.3), 8.32, 0.3, W);
  if (!lod) { for (const [x, z] of [[0.38, -7.5], [-0.38, -7.5], [0, -8.4]]) lathe(G, [x, 11.9, z], [[0.17, 0], [0.17, 0.5], [0.13, 0.5], [0.13, 0.35]], GR, STEEL); for (const s of [1, -1]) for (let k = 0; k < 6; k++) block(G, s * 1.13, 8.95 + k * 0.16, -7.3, 0.08, 0.08, 1.1, [0.4, 0.03, 0.025]); }
  if (!lod) for (const s of [1, -1]) { fire(G, s * 4.55, 3.7, s > 0 ? -7.6 : 6.2, s); fire(G, s * 3.95, 6.5, -4.3, s); block(G, s * 5.3, 9.18, 9.32, 0.5, 0.42, 0.04, s > 0 ? RED : [0.03, 0.42, 0.12]); }
  // sun deck gear: rafts, benches, vents, rescue boat, stairs
  if (!lod) {
    for (const s of [1, -1]) {
      for (const z of [-2.6, -1.0, 0.6]) raft(G, s * 3.55, 8.33, z, 'z'); for (const z of [2.6, 4.2]) lathe(G, [s * 1.6, 8.33, z], [[0.2, 0], [0.2, 0.55], [0.36, 0.6], [0.36, 0.78], [0.1, 0.88]], W);
      for (const z of [-2.8, -1.4, 0, 1.4]) { block(G, s * 1.0, 8.7, z, 1.5, 0.06, 0.42, [0.45, 0.22, 0.08], DECK); block(G, s * 1.0, 8.8, z - 0.24, 1.5, 0.35, 0.05, [0.45, 0.22, 0.08], DECK); for (const e of [-0.6, 0.6]) block(G, s * 1.0 + e, 8.33, z, 0.06, 0.4, 0.4, GR, STEEL); }
      stair(G, s * 3.2, yd, -20.3, 5.83, -17.9, 0.9); buoy(G, s * 4.62, 4.4, -16.4, 'x'); buoy(G, s * 4.02, 7.2, -9.95, 'x');
      for (const z of [-15.6, -14.2]) { block(G, s * 2.4, 6.2, z, 2.6, 0.06, 0.42, [0.45, 0.22, 0.08], DECK); block(G, s * 2.4, 6.3, z + 0.24, 2.6, 0.35, 0.05, [0.45, 0.22, 0.08], DECK); for (const e of [-1.1, 1.1]) block(G, s * 2.4 + e, 5.83, z, 0.06, 0.4, 0.4, GR, STEEL); }
    }
    stair(G, 0.9, 5.83, -13.2, 8.33, -10.9, 0.9);
    // orange rescue boat under a davit
    const z = -11.9, R = [0.85, 0.2, 0.03], y = 8.75;
    const sec = [[0.0, 0.05], [0.45, 0.12], [0.72, 0.4], [0.78, 0.62], [0.66, 0.66]], row = s => sec.map(([w, h]) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, b = bow(t, 0.5, 0.7); return [-0.6 - 2.3 + t * 3.6, y + h + 0.18 * t * t, z + s * w * b]; }));
    for (const s of [1, -1]) grid(G, row(s), [R, PAINT], p => [p[0], y + 0.5, z]); grid(G, [1, -1].map(s => row(s)[4].map(p => [p[0], p[1] - 0.15, p[2]])), [GR, DECK], p => [p[0], 0, p[2]]);
    tube(G, [[-2.4, 8.33, z - 1.0], [-2.4, 10.6, z - 0.95], [-2.0, 11.0, z - 0.5], [-1.4, 11.0, z]], 0.09, W, PAINT, 8); tube(G, [[-1.4, 11.0, z], [-1.4, 9.4, z]], 0.02, K); for (const x of [-2.4, 0]) block(G, x, 8.33, z, 0.12, 0.5, 1.0, GR, STEEL);
  }
  // stern: closed ramp door with ribs, ensign staff
  if (!lod) { block(G, 0, 0.9, -22.85, 4.4, 2.3, 0.14, OFF); for (let k = -2; k <= 2; k++) block(G, k * 0.95, 0.95, -22.95, 0.12, 2.2, 0.1, W); for (const s of [1, -1]) lathe(G, [s * 2.4, 3.1, -22.7], [[0.16, -0.2], [0.16, 0.2]], GR, STEEL, { axis: 'x' }); tube(G, [[0, 3.3, -22.8], [0, 5.3, -23.2]], 0.035, W); }
  G.on = { H, top, w1, w2, bridge: b1, b0, h }; return G;
}

// ramp leaf of the car ferry, level, its hinge along x through the origin and the lip at +z. ferries.js draws the leaves on their own, so
// that they come down on the slipway at a berth and stand up at sea; RAMP is the hinge of the +z leaf in the ferry's axes, z mirrored aft
export const RAMP = { x: -1.85, y: 1.445, z: 18.5, len: 4.9, hw: 3 };
export function carFerryRamp(level = 0) {
  const G = kit(level), HL = [0.07, 0.2, 0.42], RM = [0.17, 0.18, 0.19], YL = [0.86, 0.6, 0.03];
  block(G, 0, -0.145, 2.4, 6, 0.14, 5, RM, DECK); block(G, 0, -0.145, 4.82, 6, 0.1, 0.16, YL, PAINT);
  for (const x of [-3.1, 3.1]) block(G, x, -0.325, 2.25, 0.2, 0.62, 4.7, HL);
  const flat = (x0, x1, z0, z1) => poly(G, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], YL, PAINT, [0, 1, 0]);
  if (G.lod) { flat(-3, 3, 4.3, 4.9); return G; }
  for (let j = 0; j < 12; j++) poly(G, [[-3 + j * 0.5, 0, 4.25], [-2.75 + j * 0.5, 0, 4.25], [-2.5 + j * 0.5, 0, 4.9], [-2.75 + j * 0.5, 0, 4.9]].map(p => [min(p[0], 3), p[1], p[2]]), j % 2 ? K : YL, PAINT, [0, 1, 0]);
  for (let z = 0.4; z < 4.1; z += 0.36) for (const x of [-1.25, 1.25]) block(G, x, -0.005, z, 2.0, 0.02, 0.05, GR, STEEL);
  lathe(G, [0, -0.145, 0], [[0.13, -3.1], [0.13, 3.1]], GR, STEEL, { axis: 'x', n: 10 });
  // cross beams under the plate, seen while the leaf stands up; eyes of the hoisting wires
  for (const z of [1, 2.2, 3.4]) block(G, 0, -0.32, z, 5.8, 0.18, 0.12, HL);
  for (const x of [-3.1, 3.1]) block(G, x, 0.29, 4.2, 0.1, 0.2, 0.2, GR, STEEL);
  return G;
}
// a kit turned half round (k = -1) or not and put at x, y, z of another one
function join(G, H, x, y, z, k) {
  const o = G.p.length / 3;
  for (let i = 0; i < H.p.length; i += 3) { G.p.push(H.p[i] * k + x, H.p[i + 1] + y, H.p[i + 2] * k + z); G.n.push(H.n[i] * k, H.n[i + 1], H.n[i + 2] * k); }
  G.c.push(...H.c); G.s.push(...H.s); for (const i of H.i) G.i.push(i + o);
}
// saloon of the car ferry on the passenger deck, x 2.45 to 5.35, z -5 to 5: walls open at the windows and at a doorway in both ends, so the
// inside shows and can be walked through (moving-solids.js SHAPES.carFerry); benches along both sides, life jacket lockers, lamps
function saloon(G, y0, y1) {
  const x0 = 2.45, x1 = 5.35, zE = 5, IN = [0.78, 0.76, 0.69], FL = [0.42, 0.33, 0.22], SB = [0.05, 0.2, 0.36], sill = y0 + 0.78, head = y0 + 1.72, T = 0.08;
  const slabAt = (x, y, z, sx, sy, sz) => block(G, x, y, z, sx, sy, sz, W);
  const side = (x, s) => { // s: outward. Bands under and over the windows, posts between, light inner faces
    const X = x - s * T / 2, n = 6, w = 2 * zE / n;
    slabAt(X, y0, 0, T, sill - y0, 2 * zE); slabAt(X, head, 0, T, y1 - head, 2 * zE);
    for (let k = 0; k <= n; k++) { const e = k === 0 || k === n, z = -zE + k * w + (k === 0 ? 0.1 : k === n ? -0.1 : 0); slabAt(X, sill, z, T, head - sill, e ? 0.2 : 0.16); }
    for (const [a, b] of [[y0, sill], [head, y1]]) poly(G, [[x - s * 0.084, a, -zE + T], [x - s * 0.084, a, zE - T], [x - s * 0.084, b, zE - T], [x - s * 0.084, b, -zE + T]], IN, [0.8, 0.1], [-s, 0, 0]);
    block(G, x - s * 0.1, sill - 0.03, 0, 0.16, 0.03, 2 * zE - 0.3, OFF);
  };
  side(x0, -1); side(x1, 1);
  for (const k of [1, -1]) {
    const Z = k * (zE - T / 2), c = (x0 + x1) / 2, d = 0.45; // doorway 0.9 m wide, 1.95 m high
    for (const s of [1, -1]) {
      const wide = (x1 - x0) / 2 - d, X = c + s * (d + wide / 2); slabAt(X, y0, Z, wide, sill - y0, T); slabAt(X, head, Z, wide, y1 - head, T);
      slabAt(c + s * (d + 0.09), sill, Z, 0.18, head - sill, T); slabAt(c + s * (d + wide - 0.09), sill, Z, 0.18, head - sill, T);
      for (const [a, b] of [[y0, sill], [head, y1]]) poly(G, [[c + s * d, a, k * (zE - 0.084)], [c + s * (d + wide), a, k * (zE - 0.084)], [c + s * (d + wide), b, k * (zE - 0.084)], [c + s * d, b, k * (zE - 0.084)]], IN, [0.8, 0.1], [0, 0, -k]);
      block(G, c + s * (d + 0.02), y0, k * (zE - T / 2), 0.05, 1.95, 0.13, [0.5, 0.53, 0.56], STEEL);
    }
    slabAt(c, y0 + 1.95, Z, 2 * d, y1 - y0 - 1.95, T); block(G, c, y0, k * zE, 2 * d, 0.025, 0.16, [0.5, 0.53, 0.56], STEEL);
    // sliding door pushed open along the outside of the wall
    block(G, c - 0.92, y0 + 0.05, k * (zE + 0.05), 0.92, 1.9, 0.04, [0.85, 0.87, 0.88]); sheet(G, [[c - 1.2, y0 + 1.05, k * (zE + 0.072)], [c - 0.64, y0 + 1.05, k * (zE + 0.072)], [c - 0.64, y0 + 1.7, k * (zE + 0.072)], [c - 1.2, y0 + 1.7, k * (zE + 0.072)]], 0.56, 0.65, [0, 0, k], { r: 0.1, bead: 0.04 });
    // life jacket lockers beside the doorway, orange lids
    block(G, x1 - 0.42, y0, k * 4.62, 0.62, 0.95, 0.56, W); block(G, x1 - 0.42, y0 + 0.95, k * 4.62, 0.64, 0.05, 0.58, [0.74, 0.1, 0.05]);
  }
  poly(G, [[x0 + T, y0 + 0.012, -zE + T], [x1 - T, y0 + 0.012, -zE + T], [x1 - T, y0 + 0.012, zE - T], [x0 + T, y0 + 0.012, zE - T]], FL, [0.6, 0.04], [0, 1, 0]);
  poly(G, [[x0 + T, y1 - 0.02, -zE + T], [x1 - T, y1 - 0.02, -zE + T], [x1 - T, y1 - 0.02, zE - T], [x0 + T, y1 - 0.02, zE - T]], OFF, [0.8, 0.25], [0, -1, 0]);
  for (const z of [-3.2, 0, 3.2]) block(G, (x0 + x1) / 2, y1 - 0.07, z, 0.22, 0.05, 1.3, [0.95, 0.95, 0.9], LAMP);
  // benches facing the aisle: seat pads, backs, steel feet
  for (const [x, s] of [[x0 + 0.33, 1], [x1 - 0.33, -1]]) for (let k = 0; k < 7; k++) {
    const z = -3.75 + k * 1.25; block(G, x, y0 + 0.36, z, 0.46, 0.08, 1.16, SB, RUBBER); block(G, x - s * 0.2, y0 + 0.44, z, 0.07, 0.42, 1.16, SB, RUBBER);
    for (const d of [-0.45, 0.45]) block(G, x, y0, z + d, 0.36, 0.36, 0.05, ST, STEEL);
  }
  // grab rail along the ceiling, notice board over the benches' end
  for (const s of [1, -1]) tube(G, [[(x0 + x1) / 2 + s * 0.45, y1 - 0.2, -3.9], [(x0 + x1) / 2 + s * 0.45, y1 - 0.2, 3.9]], 0.018, ST);
}
/** ramps: false leaves the two ramp leaves out */
export function carFerry(level = 0, ramps = true) {
  const G = kit(level), lod = G.lod, H = [0.045, 0.12, 0.31], HL = [0.07, 0.2, 0.42], D = [0.24, 0.255, 0.265], RM = [0.17, 0.18, 0.19], YL = [0.86, 0.6, 0.03], OR = [0.74, 0.1, 0.05], yd = 1.46;
  // hull: full middle body with swim ends at both ends. The section is one outline swept from end to end
  const n = lod ? 8 : 20, zs = Array.from({ length: n + 1 }, (_, i) => -19.6 + 39.2 * i / n), e = z => clamp((Math.abs(z) - 13.5) / 6.1, 0, 1), keel = z => -1.2 + 1.55 * e(z) ** 1.7, hw = z => 5.5 - 0.7 * e(z) ** 2.2;
  const rows = [z => [hw(z) - 0.9, keel(z)], z => [hw(z) - 0.45, keel(z) + 0.1], z => [hw(z) - 0.12, max(keel(z) + 0.38, -0.4)], z => [hw(z), max(keel(z) + 0.6, 0.12)], z => [hw(z), 0.75], z => [hw(z), 0.86], z => [hw(z), 1.4]], rc = [[0.32, 0.04, 0.035], [0.32, 0.04, 0.035], [0.32, 0.04, 0.035], H, W, H];
  for (const s of [1, -1]) grid(G, rows.map(r => zs.map(z => { const [x, y] = r(z); return [s * x, y, z]; })), j => [rc[j], PAINT], q => [0, 1.2, q[2] * 0.7]);
  grid(G, [1, -1].map(s => zs.map(z => [s * (hw(z) - 0.9), keel(z), z])), [rc[0], PAINT], q => [q[0], q[1] + 1, q[2] * 0.8]);
  for (const k of [1, -1]) { const z = k * 19.6, P = rows.map(r => r(z)); for (let j = 0; j + 1 < P.length; j++) poly(G, [[-P[j][0], P[j][1], z], [P[j][0], P[j][1], z], [P[j + 1][0], P[j + 1][1], z], [-P[j + 1][0], P[j + 1][1], z]], j === 4 ? W : j < 3 ? rc[0] : H, PAINT, [0, 0, k]); }
  grid(G, [1, -1].map(s => zs.map(z => [s * hw(z), 1.4, z])), [D, DECK], q => [q[0], 0, q[2]]);
  // car deck plating with lane lines and tie-down pots (5 mm proud, wheels sit at 1.45)
  const flat = (x0, x1, z0, z1, y, c, m = DECK) => poly(G, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c, m, [0, 1, 0]);
  flat(-5.1, 5.1, -18.6, 18.6, 1.44, D); for (const x of [-4.5, -1.85, 0.8]) flat(x - 0.06, x + 0.06, -17.6, 17.6, 1.452, W); flat(1.66, 1.78, -17.6, 17.6, 1.452, YL);
  if (!lod) for (let z = -16; z <= 16; z += 2) for (const x of [-3.95, -2.4, -1.3, 0.25]) flat(x - 0.07, x + 0.07, z - 0.07, z + 0.07, 1.451, K, STEEL);
  // bulwarks: plate, outside ribs, freeing ports, cap rail
  for (const s of [1, -1]) {
    const Z = zs.filter(z => Math.abs(z) < 18.3), out = Z.map(z => [s * hw(z), 1.4, z]), hi = p => [p[0], 2.42, p[2]], inn = p => [p[0] - s * 0.12, p[1], p[2]];
    grid(G, [out, out.map(hi)], [W, PAINT], q => [0, q[1], q[2]]); grid(G, [out.map(inn), out.map(p => hi(inn(p)))], [OFF, PAINT], q => [s * 9, q[1], q[2]]); sweep(G, out.map(p => [p[0] - s * 0.06, 2.42, p[2]]), 0.26, 0.09, W);
    for (const p of [out[0], out[out.length - 1]]) poly(G, [p, inn(p), hi(inn(p)), hi(p)], W, PAINT, [0, 0, p[2]]);
    if (!lod) for (let z = -17.4; z <= 17.41; z += 1.45) { block(G, s * (hw(z) - 0.17), 1.44, z, 0.12, 0.98, 0.07, OFF); if (Math.round((z + 17.4) / 1.45) % 3 === 1) sheet(G, [[s * hw(z), 1.52, z + s * 0.62], [s * hw(z), 1.52, z - s * 0.62 + s * 0.4], [s * hw(z), 1.76, z - s * 0.62 + s * 0.4], [s * hw(z), 1.76, z + s * 0.62]], 0.84, 0.24, [s, 0, 0], { glass: K, m: DECK, r: 0.1, bead: 0.03, frame: OFF }); }
    sweep(G, zs.map(z => [s * (hw(z) + 0.05), 1.16, z]), 0.2, 0.2, K, RUBBER); for (const z of [-15.5, -10.5, -5.5, 0, 5.5, 10.5, 15.5]) tyre(G, s * (hw(z) + 0.13), 0.62, z, 'x', 0.42);
    for (const z of [-17.2, 17.2]) bollard(G, s * 4.75, 1.44, z, 1.2); buoy(G, s * 5.3, 1.95, s * 8.2, 'x', 0.33);
  }
  if (!lod) { fire(G, -5.36, 1.55, 3.0, 1); fire(G, -5.36, 1.55, -3.6, 1); }
  // hoisting posts of the ramps, rail across the deck end beside each ramp; the ramps themselves are carFerryRamp
  for (const k of [1, -1]) {
    for (const x of [-5.22, 1.55]) {
      const Z = k * 17.9; block(G, x, 1.44, Z, 0.32, 3.2, 0.42, W); block(G, x, 4.64, Z, 0.42, 0.1, 0.52, W); if (lod) continue;
      for (const y of [1.6, 2.0, 2.4]) block(G, x, y, Z, 0.335, 0.2, 0.435, YEL);
      lamp(G, x, 4.74, Z, BRASS, 0.07); block(G, x, 3.7, Z + k * 0.22, 0.34, 0.26, 0.03, YL);
    }
    rail(G, [[1.75, 1.44, k * 19.35], [4.68, 1.44, k * 19.35], [5.0, 1.44, k * 18.25]], 1.02, W, { step: 0.8 });
    if (ramps) join(G, carFerryRamp(level), RAMP.x, RAMP.y, k * RAMP.z, k);
  }
  // accommodation tower on the +x side: machinery casing, saloon over it, wheelhouse on top
  const c = 3.9, w0 = walls(G, plan(G, 1.45, -5, 5, 0.3, 0.3, c), 1.44, plan(G, 1.45, -5, 5, 0.3, 0.3, c), 3.75, W);
  door(G, w0, 'N', 1.0, 1.44, { w: 0.85 }); door(G, w0, 'N', 7.6, 1.44, { w: 0.85 }); door(G, w0, 'F', 0.7, 1.44, { w: 0.85 }); door(G, w0, 'B', 0.7, 1.44, { w: 0.85 }); windows(G, w0, 'P', 5, 2.5, 3.1, { pad: 0.9, gap: 0.95, r: 0.18 });
  if (!lod) { for (let k = 0; k < 7; k++) block(G, 2.43, 2.2 + k * 0.17, 0, 0.06, 0.09, 1.5, GR, STEEL); block(G, 2.45, 1.44, 0, 0.04, 0.3, 9.2, YL); buoy(G, 2.4, 2.9, 1.9, 'x', 0.33); buoy(G, 2.4, 2.9, -1.9, 'x', 0.33); for (const s of [1, -1]) block(G, 2.42, 2.2, s * 2.75, 0.14, 0.6, 0.35, RED); }
  // passenger deck round the saloon, longer aft for the stair up to the sun deck
  const D1 = plan(G, 1.75, -9.4, 6.6, 0.4, 0.4, c); slab(G, D1, 3.75, 0.14, W, PAINT, OFF);
  let w1 = null;
  if (lod) { w1 = walls(G, plan(G, 1.45, -5, 5, 0.35, 0.35, c), 3.88, plan(G, 1.45, -5, 5, 0.35, 0.35, c), 6.08, W); for (const s of ['N', 'P']) windows(G, w1, s, 7, 4.62, 5.52, { pad: 0.25, gap: 0.24, r: 0.14 }); }
  else {
    saloon(G, 3.89, 6.07); for (const x of [2.44, 5.36]) sweep(G, [[x, 4.2, -4.6], [x, 4.2, 4.6]], 0.05, 0.12, OR);
    // rails, open at the heads of the two stairs from the car deck
    const R = P => rail(G, P.map(([x, z]) => [x, 3.89, z]), 1.05, W, { step: 0.8 });
    R([[2.27, 5.1], [2.27, 6.48], [4.2, 6.48]]); R([[5.25, 6.48], [5.53, 6.48], [5.53, 5.1]]); R([[2.27, -5.1], [2.27, -9.28], [4.2, -9.28]]); R([[5.25, -9.28], [5.53, -9.28], [5.53, -5.1]]);
    rail(G, [[2.2, 1.44, -5.05], [2.2, 1.44, -9.3], [4.2, 1.44, -9.3]], 1.02, YEL, { step: 0.85 });
    for (const x of [2.32, 5.5]) tube(G, [[x, 1.44, -9.1], [x, 3.76, -9.1]], 0.07, W, PAINT, 8);
  }
  const D2 = plan(G, 1.85, -6.0, 6.0, 0.4, 0.4, c); slab(G, D2, 6.06, 0.14, W, PAINT, OFF); cap(G, plan(G, 1.75, -5.9, 5.9, 0.35, 0.35, c), 6.208, [0.16, 0.3, 0.27], DECK);
  for (const P of [[[2.17, 2.7], [2.17, 5.88], [5.63, 5.88], [5.63, 2.7]], [[2.17, -2.7], [2.17, -5.88], [2.3, -5.88]], [[3.2, -5.88], [5.63, -5.88], [5.63, -2.7]]]) rail(G, P.map(([x, z]) => [x, 6.21, z]), 1.0, W, { step: 0.8 });
  const h0 = plan(G, 1.6, -2.35, 2.35, 0.35, 0.35, c), h1 = plan(G, 1.75, -2.65, 2.65, 0.35, 0.35, c); walls(G, h0, 6.2, h0, 6.75, W); const wh = walls(G, h0, 6.75, h1, 7.8, W);
  for (const s of ['F', 'B']) windows(G, wh, s, 3, 6.85, 7.62, { pad: 0.0, gap: 0.12, r: 0.07 }); for (const s of ['N', 'P']) windows(G, wh, s, 5, 6.85, 7.62, { pad: 0.0, gap: 0.13, r: 0.07 });
  slab(G, plan(G, 1.98, -2.95, 2.95, 0.45, 0.45, c), 7.8, 0.17, OR, PAINT, W);
  // mast, radar, lights; stairs, rafts, exhausts
  tube(G, [[c, 7.95, 0], [c, 10.88, 0]], 0.09, W, PAINT, 10); tube(G, [[c - 0.9, 9.9, 0], [c + 0.9, 9.9, 0]], 0.056, W, PAINT); for (const s of [1, -1]) tube(G, [[c, 7.95, s * 0.9], [c, 9.6, 0]], 0.05, W, PAINT);
  if (!lod) {
    block(G, c, 9.05, 0.42, 0.45, 0.06, 0.8, W); radar(G, c, 9.1, 0.55, 1.4); lamp(G, c, 10.86, 0, BRASS, 0.08); block(G, c, 10.3, 0.1, 0.22, 0.18, 0.13, K); dome(G, c + 1.0, 7.97, -1.7, 0.27); for (const s of [1, -1]) { tube(G, [[c + s * 0.85, 9.9, 0], [c + s * 0.85, 10.6, 0]], 0.016, W); lamp(G, c + s * 1.88, 7.97, 0, s > 0 ? RED : GRN, 0.09); raft(G, c + 0.9, 6.21, s * 4.6, 'z'); }
    stair(G, 4.725, 1.44, 10, 3.89, 6.6, 0.95); stair(G, 4.725, 1.44, -12.8, 3.89, -9.4, 0.95); stair(G, 2.75, 3.89, -8.9, 6.2, -6, 0.8);
    for (const s of [1, -1]) lathe(G, [c - 0.8, 6.2, s * 3.6], [[0.24, 0], [0.24, 0.9], [0.16, 0.9], [0.16, 1.5], [0.12, 1.5], [0.12, 1.3]], OR, PAINT);
    for (const [x, z] of [[4.6, 12.5], [4.6, -15]]) { block(G, x, 1.44, z, 0.9, 0.55, 1.5, W); block(G, x, 1.99, z, 0.96, 0.06, 1.56, OFF); }
  }
  G.on = { w0, w1, bridge: wh }; return G;
}

// ── Han river: catamaran hulls, bridge deck, glass cabin ──
const TEAL = [0.012, 0.27, 0.36], NAVY = [0.014, 0.05, 0.16], AFT = [0.3, 0.33, 0.35], SEAT = [0.05, 0.16, 0.24], YEL = [0.86, 0.6, 0.03];
// The river bus is drawn 33.5 x 9.94 m and set to the published size at the end. HULL marks what the livery paints: white, blending into a vivid blue
// at the waterline and slanting over the stern half (the city's description of the boats; shades and the course of the blend are estimates, no emblem)
export const HULL = [0.921, 0.94, 0.94], BLUE = [0.012, 0.13, 0.56], ROOF = [0.74, 0.77, 0.79], marked = (G, i) => Math.abs(G.c[3 * i] - HULL[0]) < 1e-6 && G.c[3 * i + 1] === HULL[1];
export function livery(G) {
  // long faces are split, so that the blend has corners to run between
  const most = G.lod ? 9 : 3.4, T = []; for (let t = 0; t < G.i.length; t += 3) T.push([G.i[t], G.i[t + 1], G.i[t + 2]]); const I = [], half = new Map();
  const mid = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; let m = half.get(k); if (m === undefined) { m = G.p.length / 3; half.set(k, m); for (const [A, n] of [[G.p, 3], [G.n, 3], [G.c, 3], [G.s, 2]]) for (let q = 0; q < n; q++) A.push((A[a * n + q] + A[b * n + q]) / 2); const o = 3 * m, l = Math.hypot(G.n[o], G.n[o + 1], G.n[o + 2]) || 1; for (let q = 0; q < 3; q++) G.n[o + q] /= l; } return m; };
  while (T.length) {
    const [a, b, c] = T.pop(), d = (i, j) => Math.hypot(G.p[3 * i] - G.p[3 * j], G.p[3 * i + 1] - G.p[3 * j + 1], G.p[3 * i + 2] - G.p[3 * j + 2]);
    if (marked(G, a) && marked(G, b) && marked(G, c)) { const x = d(a, b), y = d(b, c), z = d(c, a), m = max(x, y, z); if (m > most) { if (m === x) { const q = mid(a, b); T.push([a, q, c], [q, b, c]); } else if (m === y) { const q = mid(b, c); T.push([a, b, q], [a, q, c]); } else { const q = mid(c, a); T.push([a, b, q], [q, b, c]); } continue; } }
    I.push(a, b, c);
  }
  G.i = I;
  for (let i = 0; i < G.p.length / 3; i++) if (marked(G, i)) { const y = G.p[3 * i + 1], z = G.p[3 * i + 2], f = max(1 - smooth(0.1, 1.25, y), 0.95 * (1 - smooth(-15.5, -3, z + 1.7 * (y - 0.8)))); for (let q = 0; q < 3; q++) G.c[3 * i + q] = W[q] + (BLUE[q] - W[q]) * f; }
}
/** to the published 35 x 9.5 m */
export function fitRiverBus(G) { const x = 9.5 / 9.94, z = 35 / 33.5; for (let i = 0; i < G.p.length; i += 3) { G.p[i] *= x; G.p[i + 2] *= z; const a = G.n[i] / x, b = G.n[i + 1], c = G.n[i + 2] / z, l = Math.hypot(a, b, c); G.n[i] = a / l; G.n[i + 1] = b / l; G.n[i + 2] = c / l; } return G; }
function twinHulls(G, L0, L1, B, off, top, stripe) {
  for (const s of [1, -1]) {
    const o = { cx: s * off, z0: y => L0 + 0.5 * clamp(-y, 0, 1), z1: y => L1 - 1.9 * clamp((top - y) / (top + 1), 0, 1) ** 1.3, half: t => B * (0.92 + 0.08 * smooth(0, 0.2, t)) * bow(t, 0.6, 0.85) + 0.03, keel: t => -0.95 + 0.4 * smooth(0.15, 0, t), top: () => top, vee: t => 0.2 + 0.7 * smooth(0.5, 0.95, t), wl: 0.12, bot: [NAVY, PAINT], bands: [[1, [stripe, PAINT]]] };
    const H = hull(G, o); grid(G, [H.line(top, 1, 0), H.line(top, -1, 0)], [W, PAINT], q => [q[0], 0, q[2]]);
    if (!G.lod) lathe(G, [s * off, -0.35, L0 + 0.1], [[0.32, -0.45], [0.36, -0.1], [0.36, 0.2]], GR, STEEL, { axis: 'z' }); // water jet
  }
}
// dark glass wrapped round a house, with upright bars: every `step` metres on the sides, `nf` panes at the front
function wrapGlass(G, w, y0, y1, step, nf, col = W, bw = 0.12) {
  const S = spans(w), z = (a, b) => Math.hypot(w.A[b][0] - w.A[a][0], w.A[b][1] - w.A[a][1]), n = w.A.length, Ls = z(S.N[0], S.N[1]), ns = max(1, Math.round(Ls / step));
  pane(G, w, S.P[0] - n + 0.0, S.N[1], y0, y1, { bead: 0.06 }); // left side, front, right side in one sheet
  for (let k = 0; k <= ns; k++) { mullion(G, w, S.N[0] + (S.N[1] - S.N[0]) * k / ns, y0 - 0.02, y1 + 0.02, bw, col, PAINT, 0.075); mullion(G, w, S.P[0] - n + k / ns, y0 - 0.02, y1 + 0.02, bw, col, PAINT, 0.075); }
  for (let k = 0; k <= nf; k++) mullion(G, w, S.F[0] + k / nf, y0 - 0.02, y1 + 0.02, 0.07, K, PAINT, 0.075);
}
function wheelhouse(G, y, zb, zf, hw, h, roof, step) {
  const A = plan(G, hw + 0.12, zb, zf + 0.35, 0.35, hw * 0.55), B = plan(G, hw + 0.05, zb, zf + 0.1, 0.35, hw * 0.55), C = plan(G, hw - 0.12, zb + 0.1, zf - 0.55, 0.35, hw * 0.55);
  walls(G, A, y, B, y + h * 0.3, W); const w = walls(G, B, y + h * 0.3, C, y + h, W); wrapGlass(G, w, y + h * 0.36, y + h * 0.9, step, 3, W, 0.09); windows(G, w, 'B', 2, y + h * 0.42, y + h * 0.85, { pad: 0.35, gap: 1.2 });
  slab(G, plan(G, hw + 0.12, zb - 0.2, zf - 0.2, 0.4, hw * 0.6), y + h, 0.16, roof, PAINT, W);
  return w;
}
// open: without the walls, windows and doors of the cabin and not yet set to size, so that ./river-bus-cabin.js can open and furnish it
export function riverBus(level = 0, open = false) {
  const G = kit(level), lod = G.lod, H = open ? kit(level) : G;
  twinHulls(G, -16.0, 17.5, 1.18, 3.62, 1.3, HULL);
  // bridge deck with a shaped front edge and an arched tunnel roof
  const D = plan(G, 4.86, -15.7, 14.6, 0.5, 2.2); slab(G, D, 1.08, 0.5, HULL); cap(G, plan(G, 4.7, -15.55, 14.4, 0.45, 2.1), 1.592, AFT, DECK); poly(G, [[-2.6, 1.07, 14.0], [2.6, 1.07, 14.0], [2.4, 0.72, 11.0], [-2.4, 0.72, 11.0]], W, PAINT, [0, -1, 0.1]);
  for (const s of [1, -1]) sweep(G, [[s * 4.9, 1.2, -15.1], [s * 4.9, 1.2, 12.3]], 0.14, 0.18, K, RUBBER);
  // cabin: low sill, tall wrapped glass, raked rounded front
  const A = plan(G, 4.4, -13, 11.7, 0.45, 2.7), M = plan(G, 4.4, -13, 11.5, 0.45, 2.7), B = plan(G, 4.32, -13, 10.1, 0.45, 2.7);
  walls(H, A, 1.58, M, 2.2, HULL); const w = walls(H, M, 2.2, B, 4.2, HULL); wrapGlass(H, w, 2.34, 3.78, 2.0, 5); if (!lod) for (const x of [4.42, -4.42]) sweep(H, [[x, 1.98, -12.4], [x, 1.98, 8.6]], 0.05, 0.1, BLUE);
  // boarding doors: a glazed pair amidships on both sides, one aft
  if (!lod) for (const s of [1, -1]) {
    for (const z of [-3.05, -1.85]) sheet(H, [[s * 4.5, 1.68, z + s * 0.55], [s * 4.5, 1.68, z - s * 0.55], [s * 4.47, 3.8, z - s * 0.55], [s * 4.47, 3.8, z + s * 0.55]], 1.1, 2.12, [s, 0, 0], { frame: BLUE, r: 0.12, bead: 0.09 });
    block(H, s * 4.46, 3.86, -2.45, 0.16, 0.16, 2.6, BLUE); tube(G, [[s * 4.5, 2.0, -1.0], [s * 4.48, 3.2, -1.0]], 0.025, YEL); tube(G, [[s * 4.5, 2.0, -3.9], [s * 4.48, 3.2, -3.9]], 0.025, YEL); block(G, s * 4.72, 1.592, -2.45, 0.3, 0.012, 2.4, YEL, DECK);
    fire(G, s * 4.4, 1.62, -9.4, s); buoy(G, s * 4.5, 2.0, -11.6, 'x', 0.3); buoy(G, s * 4.5, 2.0, 6.6, 'x', 0.3);
  }
  windows(H, w, 'B', 2, 2.4, 3.7, { pad: 0.3, gap: 2.9 }); if (!lod) for (const x of [-0.62, 0.62]) sheet(H, [[x + 0.55, 1.68, -13.02], [x - 0.55, 1.68, -13.02], [x - 0.55, 3.8, -13.02], [x + 0.55, 3.8, -13.02]], 1.1, 2.12, [0, 0, -1], { frame: BLUE, r: 0.12, bead: 0.09 });
  // roof: light cover running past the aft deck, blue rails along it
  slab(G, plan(G, 4.78, -13.6, 11.1, 0.6, 3.0), 4.2, 0.24, W, PAINT, W); cap(G, plan(G, 4.6, -13.4, 10.9, 0.6, 3.0), 4.443, ROOF, DECK); if (!lod) sweep(G, [[-3.3, 4.44, -12.8], [-3.3, 4.44, 7.6]], 0.08, 0.05, BLUE), sweep(G, [[3.3, 4.44, -12.8], [3.3, 4.44, 7.6]], 0.08, 0.05, BLUE);
  const bridge = wheelhouse(G, 4.42, 1.4, 7.5, 2.55, 1.55, K, 1.4);
  if (!lod) {
    tube(G, [[-0.55, 6.12, 3.0], [-0.55, 6.3, 2.8], [0.55, 6.3, 2.8], [0.55, 6.12, 3.0]], 0.05, W); radar(G, 0, 5.98, 4.4, 1.3); lamp(G, 0, 6.32, 2.8, BRASS, 0.05); for (const s of [1, -1]) { lamp(G, s * 2.55, 6.12, 5.6, s > 0 ? RED : GRN, 0.08); tube(G, [[s * 2.1, 6.12, 1.6], [s * 2.1, 6.48, 1.55]], 0.014, W); }
    for (const z of [-1.4, -4.2, -7.0]) { slab(G, plan(G, 1.0, z - 0.95, z + 0.95, 0.12), 4.44, 0.42, OFF); for (const x of [-0.45, 0.45]) lathe(G, [x, 4.84, z], [[0.36, 0], [0.36, 0.05], [0.3, 0.06], [0.3, 0.03]], GR, STEEL); }
    for (const s of [1, -1]) for (const z of [-9.4, -11.2]) raft(G, s * 2.6, 4.44, z, 'z');
    // aft and bow decks
    const q = D.length / 4; rail(G, edge(D, 1.59, 2 * q, 3 * q, 0.12).concat(edge(D, 1.59, 3 * q + 1, 4 * q - 1, 0.12)).flatMap((p, i, a) => i === 0 ? [[p[0], p[1], -13.1], p] : i === a.length - 1 ? [p, [p[0], p[1], -13.1]] : [p]), 1.1, W, { step: 1.2, bars: 4 }); rail(G, [[4.74, 1.59, 9.6]].concat(edge(D, 1.59, 0, 2 * q - 1, 0.12), [[-4.74, 1.59, 9.6]]), 1.1, W, { step: 1.2, bars: 4 });
    for (const s of [1, -1]) { bollard(G, s * 3.6, 1.59, -14.7, 1); bollard(G, s * 3.3, 1.59, 13.0, 1); tyre(G, s * 5.0, 0.95, -9, 'x', 0.34); tyre(G, s * 5.0, 0.95, 4, 'x', 0.34); }
  }
  livery(G); G.on = { w, bridge }; return G.fine || open ? G : fitRiverBus(G); // the detailed boat is set to size when all is on it
}
// open: an openKit takes the windows and doors of the two halls, so that ./river-cruiser-cabin.js can open the walls and furnish the rooms
export function riverCruiser(level = 0, open = null) {
  const G = kit(level), lod = G.lod, CR = [0.9, 0.86, 0.76], GD = [0.6, 0.4, 0.12], { Y1, Y2, Y3, SLAB } = C;
  const top = t => 2.0 + 1.0 * smooth(0.8, 1, t), o = { z0: y => -32.5 - 0.45 * clamp(y / 2, 0, 1), z1: y => 30.1 + 2.9 * clamp((y + 0.6) / 3.6, 0, 1), half: t => 6.82 * (0.94 + 0.06 * smooth(0, 0.2, t)) * bow(t, 0.7, 0.68) + 0.03, keel: t => -0.95 + 0.4 * smooth(0.15, 0, t), top, vee: t => 0.85 * smooth(0.74, 1, t), wl: 0.15, bot: [NAVY, PAINT], bands: [[0.12, [W, PAINT]], [0.55, [NAVY, PAINT]], [0.62, [GD, PAINT]], [1, [W, PAINT]]] };
  const H = hull(G, o); deckIn(G, H, o, Y1, { th: 0.12, deck: [AFT, DECK], inner: [OFF, PAINT], cap: [W, PAINT], capW: 0.22, capH: 0.08 }); anchor(G, H, 0.92, 1.15, 0.85);
  for (const s of [1, -1]) {
    sweep(G, H.line(t => 1.5 + 0.5 * smooth(0.8, 1, t), s, 0.03, 0, 0.98), 0.2, 0.18, K, RUBBER); for (const t of [0.24, 0.35, 0.46, 0.57]) { const p = H.at(t, 0.9); tyre(G, s * (p[0] + 0.16), 0.9, p[2], 'x', 0.4); }
    // rail on the bulwark all round, with a gate at the boarding door
    const r = C.sideRail(s); for (const P of [r.aft, r.fore]) rail(G, P.map(([x, z]) => [x, top((z + 32.5) / 65) + 0.08, z]), 0.8, W, { bars: 3, step: 1.5 });
  }
  // two saloon decks with tall glass and rounded fronts (drawn with their openings by openWalls when the rooms are shown)
  const X = open || G, house = (h, y, y1, step, nf) => { const w = walls(open ? kit(level) : G, plan(G, h.hw, h.zb, h.zf, h.rb, h.rf), y, plan(G, h.hw, h.zb, h.zf - 0.4, h.rb, h.rf), y1, W); wrapGlass(X, w, y + C.SILL, y + C.HEAD, step, nf); return w; };
  const w1 = house(C.H1, Y1, Y2 - SLAB, 2.3, 7), w2 = house(C.H2, Y2, Y3 - SLAB, 2.2, 6);
  if (!lod) for (const s of [1, -1]) for (const [a, b] of [[-25, C.GATE.z - 1.1], [C.GATE.z + 1.1, 17]]) sweep(G, [[s * 5.42, 2.2, a], [s * 5.42, 2.2, b]], 0.05, 0.1, GD);
  const D2 = plan(G, C.D2.hw, C.D2.zb, C.D2.zf, C.D2.rb, C.D2.rf); slab(G, D2, Y2 - SLAB, SLAB - 0.02, W, PAINT, CR); cap(G, plan(G, C.D2.hw - 0.15, C.D2.zb + 0.15, C.D2.zf - 0.15, C.D2.rb, C.D2.rf), Y2, AFT, DECK);
  const D3 = plan(G, C.D3.hw, C.D3.zb, C.D3.zf, C.D3.rb, C.D3.rf); slab(G, D3, Y3 - SLAB, SLAB - 0.02, TEAL, PAINT, CR); cap(G, plan(G, C.D3.hw - 0.2, C.D3.zb + 0.2, C.D3.zf - 0.2, C.D3.rb, C.D3.rf), Y3, [0.36, 0.22, 0.11], DECK);
  // windows of the stern walls, then the doors: a door listed here is opened by the cabin model
  for (const [w, h, y, list] of [[w1, C.H1, Y1, C.DOORS1], [w2, C.H2, Y2, C.DOORS2]]) {
    const side = { 1: 'P', '-1': 'N', 0: 'B' }, L = h.hw - h.rb;
    for (const d of list) { // metres from the start of the side: P runs forward, N aft, the stern wall from -x to +x
      const at = d.side > 0 ? d.at - h.zb - h.rb : d.side < 0 ? h.zf - h.rf - d.at : d.at + L; door(X, w, side[d.side], at - d.w / 2, y, { w: d.w, h: C.HEAD, col: [0.08, 0.11, 0.14], port: false });
    }
    const S = spans(w).B, d = list.find(q => q.side === 0), f = x => S[0] + (x + L) / (2 * L); if (!lod) for (const [a, b] of [[-L + 0.25, d.at - 1.05], [d.at + 1.05, L - 0.25]]) if (b - a > 0.6) pane(X, w, f(a), f(b), y + C.SILL, y + C.HEAD);
  }
  for (const P of C.rails2(edge(D2, 0, 0, D2.length - 1, 0.14).map(p => [p[0], p[2]]))) rail(G, P.map(([x, z]) => [x, Y2, z]), 1.1, W, { step: 1.5, bars: 4 });
  for (const P of C.rails3(edge(D3, 0, 0, D3.length - 1, 0.14).map(p => [p[0], p[2]]))) rail(G, P.map(([x, z]) => [x, Y3, z]), 1.1, W, { step: 1.5, bars: 4 });
  const B = C.BRIDGE, bridge = wheelhouse(G, Y3 - 0.01, B.zb, B.zf, B.hw, 1.95, K, 1.5), yb = Y3 + 1.99; tube(G, [[0, yb + 0.1, 8.0], [0, yb + 0.85, 7.8]], 0.07, W, PAINT, 8);
  if (!lod) {
    radar(G, 0, yb + 0.1, 9.3, 1.5); lamp(G, 0, yb + 0.75, 7.8, BRASS, 0.05); navLights(G, 2.7, yb + 0.1, 10.4); dome(G, 1.5, yb + 0.1, 7.6, 0.3);
    // open top: benches facing the bow, light strings on posts, planters, rafts beside the wheelhouse
    const WD = [0.5, 0.26, 0.1]; for (const { x, z, len } of C.DECK_BENCHES) { block(G, x, Y3 + 0.4, z, len, 0.06, 0.44, WD, DECK); block(G, x, Y3 + 0.52, z - 0.25, len, 0.38, 0.05, WD, DECK); for (const e of [-1.3, 0, 1.3]) block(G, x + e, Y3, z, 0.06, 0.42, 0.42, GR, STEEL); }
    for (const s of [1, -1]) {
      fire(G, s * 4.9, 5.5, -18.6, s); fire(G, s * 5.4, 2.3, -19.6, s);
      for (const z of [-19.6, 2.6]) { block(G, s * 5.0, Y3, z, 0.42, 0.42, 1.3, [0.3, 0.17, 0.08], DECK); for (let k = 0; k < 6; k++) lathe(G, [s * 5.0 + 0.07 * sin(k * 2.1), Y3 + 0.52 + 0.04 * sin(k * 1.3), z - 0.5 + k * 0.2], [[0.001, -0.14], [0.17, -0.03], [0.13, 0.12], [0.001, 0.2]], [0.05 + 0.02 * (k % 2), 0.2 + 0.04 * (k % 3), 0.05], DECK, { n: 6, sharp: false }); }
      const P = [-20.7, -14.4, -8.1, -1.8, 4.5]; P.forEach((z, k) => { tube(G, [[s * 5.35, Y3, z], [s * 5.35, Y3 + 2.35, z]], 0.05, W, PAINT, 8); if (k + 1 < P.length) { const L = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [s * 5.35, Y3 + 2.3 - 2 * t * (1 - t), z + 6.3 * t]; }); tube(G, L, 0.014, K, STEEL, 4); for (let i = 1; i < 10; i++) lathe(G, [L[i][0], L[i][1] - 0.13, L[i][2]], [[0.001, -0.07], [0.06, 0], [0.001, 0.1]], BRASS, LAMP, { n: 5, sharp: false }); } });
      for (const z of [7.4, 9.2, 11]) raft(G, s * 4.6, Y3, z, 'z'); buoy(G, s * 5.47, 2.2, -23.6, 'x', 0.3); buoy(G, s * 5.47, 2.2, 9, 'x', 0.3); bollard(G, s * 5.6, Y1, -31.8, 1.2); bollard(G, s * 2.6, Y1, 27.2, 1.2);
    }
    // stern terrace: small round tables with two seats
    for (const t of C.TABLES) if (t.out) lathe(G, [t.x, t.y, t.z], [[0.24, 0], [0.24, 0.03], [0.04, 0.05], [0.04, t.h - 0.05], [t.r, t.h - 0.03], [t.r, t.h]], W);
    for (const c of C.CHAIRS) if (c.out) { block(G, c.x, c.y, c.z, 0.42, 0.45, 0.42, SEAT, DECK); block(G, c.x + (c.x > 0 ? 1 : -1) * Math.sign(Math.abs(c.x) - 3.7) * 0.2, c.y + 0.45, c.z, 0.05, 0.4, 0.42, SEAT, DECK); }
    for (const t of C.STAIRS) if (!t.room) stair(G, t.x, t.y0, t.z0, t.y1, t.z1, t.w);
    block(G, 0, Y1, 26, 1.3, 0.3, 0.7, GR, STEEL); lathe(G, [0, 2.28, 26], [[0.28, -0.9], [0.28, -0.75], [0.18, -0.7], [0.18, 0.7], [0.28, 0.75], [0.28, 0.9]], [0.05, 0.25, 0.2], PAINT, { axis: 'x' });
  }
  G.on = { H, top, w1, w2, bridge }; return G;
}
