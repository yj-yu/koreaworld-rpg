// Rooms on board, drawn only near the player: the boat you drive (public/app-ext/fleet-boat.js) and the nearest moored boat
// (public/hanriver/port-boats.js). openBoat() is hull and cabin in one mesh with a real doorway and see-through windows, plus one mesh of glass.
// Layout and fittings are estimates from the usual wheelhouse of a five tonne coastal boat.
import { boatGeo, kit, poly, block, tube, lathe, onWall, spans, slab, plan, PAINT, DECK, STEEL, RUBBER, LAMP } from './boat-geometry.js';
import { fishingBoat, CABIN_DOOR } from './boat-models.js';
const { min, max, ceil, floor, hypot, PI, sin, cos } = Math;

const W = [0.86, 0.87, 0.84], TRIM = [0.36, 0.2, 0.09], K = [0.045, 0.05, 0.06], GR = [0.42, 0.45, 0.47], ST = [0.62, 0.64, 0.66], WOOD = [0.42, 0.25, 0.12], SEAT = [0.05, 0.13, 0.24], ORG = [0.92, 0.27, 0.06], RED = [0.72, 0.045, 0.035], BRASS = [0.95, 0.9, 0.72];
// where things stand, model axes: +x left, +z bow. The helm: seat top, eyes of who steers, place to stand beside it
export const HELM = { seat: [-0.42, 1.5, -2.2], eye: [-0.42, 2.3, -2.08], stand: [0.42, 0.82, -2.0], wheel: [-0.42, 1.72, -1.64] };

/** Lining of a wall between two heights, open at the windows: holes = [[q0, q1], ...] along the outline, from y0 to y1 */
function lining(G, w, from, to, low, high, holes, y0, y1, col, d = -0.06) {
  const f = d < 0 ? 1 : -1; // facing in, or out
  const face = (a, b, p, q) => {
    if (b - a < 1e-4 || q - p < 1e-4) return;
    for (let i = floor(a + 1e-6); i < ceil(b - 1e-6); i++) {
      const s = max(a, i), e = min(b, i + 1); if (e - s < 1e-5) continue;
      const P = [onWall(w, s, p, d), onWall(w, e, p, d), onWall(w, e, q, d), onWall(w, s, q, d)]; poly(G, P, col, PAINT, [(w.c[0] - P[0][0]) * f, 0, (w.c[1] - P[0][2]) * f]);
    }
  };
  face(from, to, low, y0); face(from, to, y1, high);
  let at = from;
  for (const [a, b] of holes) {
    face(at, a, y0, y1); at = b; if (f < 0) continue;
    // reveal: the four sides of the opening, seen from inside
    const mid = onWall(w, (a + b) / 2, (y0 + y1) / 2, 0), strip = (p, q, y, z) => { const P = [onWall(w, p, y, d), onWall(w, q, z, d), onWall(w, q, z, 0.03), onWall(w, p, y, 0.03)]; poly(G, P, K, RUBBER, [mid[0] - P[0][0], mid[1] - P[0][1], mid[2] - P[0][2]]); };
    strip(a, a, y0, y1); strip(b, b, y0, y1);
    for (let i = floor(a + 1e-6); i < ceil(b - 1e-6); i++) for (const y of [y0, y1]) strip(max(a, i), min(b, i + 1), y, y);
  }
  face(at, to, y0, y1);
}

function openings() {
  const up = fishingBoat(0).on.house, S = spans(up), [x0, x1] = CABIN_DOOR, n = up.A.length;
  const back = x => { const [a, b] = S.B, p = up.A[a % n][0], q = up.A[b % n][0]; return a + (x - p) / (q - p); };
  const len = (a, b) => hypot(...onWall(up, b - 1e-6, 2.12, 0).map((v, i) => v - onWall(up, a, 2.12, 0)[i]));
  const side = ([a, b]) => { const L = len(a, b), w = (L - 0.4) / 2; return [0, 1].map(k => [a + (0.1 + k * (w + 0.2)) / L, a + (0.1 + k * (w + 0.2) + w) / L]); };
  const F = S.F[0], front = [[F - 0.02, F + 0.32], [F + 0.36, F + 0.64], [F + 0.68, F + 1.02]];
  // q0 to q1: from the left jamb of the door round by the bow to the right jamb
  return { up, q0: back(x1) - n, q1: back(x0), holes: [...side([S.P[0] - n, S.P[1] - n]), ...front, ...side(S.N)] };
}
/** Window panes of the open wheelhouse, for a see-through material */
export function cabinGlass() {
  const G = kit(0), { up, holes } = openings();
  for (const [a, b] of holes) for (let i = floor(a + 1e-6); i < ceil(b - 1e-6); i++) { const s = max(a, i), e = min(b, i + 1), P = [onWall(up, s, 2.12, 0.02), onWall(up, e, 2.12, 0.02), onWall(up, e, 2.78, 0.02), onWall(up, s, 2.78, 0.02)]; poly(G, P, [0.1, 0.15, 0.18], PAINT, [P[0][0] - up.c[0], 0, P[0][2] - up.c[1]]); }
  return G;
}

export function fishingCabin() {
  const G = kit(0), yd = 0.82, { up, q0, q1, holes } = openings(), low = { ...up, B: up.A, y0: yd, y1: 1.95 }, [x0, x1, head] = CABIN_DOOR;
  lining(G, up, q0, q1, 1.95, 3, holes, 2.12, 2.78, [0.93, 0.94, 0.94], 0);
  lining(G, low, q0, q1, yd, 1.95, [], 1.9, 1.95, W);
  lining(G, up, q0, q1, 1.95, 3, holes, 2.12, 2.78, W);
  poly(G, [[x0, head, -3.5], [x1, head, -3.5], [x1, 3, -3.48], [x0, 3, -3.48]], W, PAINT, [0, 0, 1]);
  for (const x of [x0, x1]) poly(G, [[x, yd, -3.54], [x, yd, -3.6], [x, head, -3.57], [x, head, -3.49]], W, PAINT, [x === x0 ? 1 : -1, 0, 0]);
  // skirting and a wooden rail under the windows
  for (const s of [1, -1]) { block(G, s * 1.045, 2.02, -2.3, 0.04, 0.05, 2.2, TRIM, DECK); block(G, s * 1.06, yd, -2.3, 0.02, 0.1, 2.2, GR, RUBBER); }
  // rubber mat, ceiling lamp, hand rail on the ceiling
  slab(G, plan(G, 0.62, -3.42, -1.72, 0.05), yd + 0.004, 0.014, [0.09, 0.1, 0.11], RUBBER);
  lathe(G, [0.05, 2.995, -2.45], [[0.13, 0], [0.13, -0.03], [0.1, -0.06]], GR, STEEL, { n: 10 }); lathe(G, [0.05, 2.93, -2.45], [[0.1, 0], [0.06, -0.04], [0.001, -0.05]], BRASS, LAMP, { n: 10, sharp: false });
  tube(G, [[0.2, 2.99, -1.6], [0.2, 2.9, -1.65], [0.2, 2.9, -3.1], [0.2, 2.99, -3.15]], 0.014, ST, STEEL, 6);
  // console: cupboard on the starboard side, sloping dash, chart shelf to port
  block(G, -0.5, yd, -1.36, 1.02, 0.82, 0.44, WOOD, DECK); block(G, -0.5, yd, -1.59, 1.0, 0.1, 0.04, K); for (const x of [-0.75, -0.26]) { block(G, x, yd + 0.16, -1.583, 0.44, 0.56, 0.012, TRIM, DECK); block(G, x + 0.17, yd + 0.4, -1.595, 0.02, 0.1, 0.02, ST, STEEL); }
  poly(G, [[-1.02, 1.64, -1.6], [0.02, 1.64, -1.6], [0.02, 1.93, -1.28], [-1.02, 1.93, -1.28]], K, PAINT, [0, 1, -1]); poly(G, [[-1.02, 1.93, -1.28], [0.02, 1.93, -1.28], [0.02, 1.93, -1.08], [-1.02, 1.93, -1.08]], K, PAINT, [0, 1, 0]);
  for (const [x, o] of [[0.02, 1], [-1.02, -1]]) poly(G, [[x, 1.64, -1.6], [x, 1.93, -1.28], [x, 1.93, -1.08], [x, 1.64, -1.08]], WOOD, DECK, [o, 0, 0]);
  block(G, 0.52, 1.62, -1.36, 0.98, 0.05, 0.46, WOOD, DECK); for (const x of [0.12, 0.92]) block(G, x, yd, -1.36, 0.05, 0.8, 0.4, WOOD, DECK); block(G, 0.5, 1.672, -1.36, 0.6, 0.006, 0.36, [0.82, 0.86, 0.84], DECK);
  { // chart on the shelf: coast, depth line, pencil
    const y = 1.68; poly(G, [[0.22, y, -1.52], [0.36, y, -1.52], [0.44, y, -1.4], [0.3, y, -1.3], [0.22, y, -1.32]], [0.78, 0.66, 0.4], DECK, [0, 1, 0]); poly(G, [[0.62, y, -1.24], [0.78, y, -1.24], [0.78, y, -1.36], [0.7, y, -1.34]], [0.78, 0.66, 0.4], DECK, [0, 1, 0]);
    tube(G, [[0.4, y + 0.008, -1.5], [0.68, y + 0.008, -1.26]], 0.005, RED, PAINT, 4);
  }
  // on the dash: gauges, switches, engine levers, compass
  const slope = (x, t, d) => [x, 1.64 + 0.29 * t + 0.74 * d, -1.6 + 0.32 * t - 0.67 * d];
  const dial = (x, t, r, a) => { const c = slope(x, t, 0.004), disc = (R, d, col) => { const P = []; for (let k = 0; k < 14; k++) { const b = k / 14 * 2 * PI, e = slope(x + R * cos(b), t + R * sin(b) / 0.432, d); P.push(e); } poly(G, P, col, PAINT, [0, 0.74, -0.67]); }; disc(r, 0.004, ST); disc(r * 0.86, 0.007, [0.02, 0.022, 0.026]); const p = slope(x, t, 0.012), q = slope(x - r * 0.72 * sin(a), t + r * 0.72 * cos(a) / 0.432, 0.012); tube(G, [p, q], 0.003, ORG, PAINT, 3); return c; };
  for (const [x, a] of [[-0.9, 0.7], [-0.76, -0.6], [-0.08, 0.2]]) dial(x, 0.62, 0.052, a);
  for (let k = 0; k < 6; k++) { const p = slope(-0.95 + k * 0.045, 0.22, 0.008); block(G, p[0], p[1], p[2], 0.022, 0.018, 0.02, k === 1 ? RED : W); }
  block(G, -0.02, 1.7, -1.52, 0.09, 0.1, 0.14, GR, STEEL); for (const [x, z, c] of [[-0.045, -1.47, K], [0.005, -1.5, RED]]) { tube(G, [[x, 1.78, -1.52], [x, 1.93, z]], 0.008, ST, STEEL, 5); lathe(G, [x, 1.94, z], [[0.001, -0.022], [0.022, 0], [0.001, 0.022]], c, PAINT, { n: 8, sharp: false }); }
  lathe(G, [-0.42, 1.93, -1.18], [[0.075, 0], [0.085, 0.03], [0.07, 0.05]], K, PAINT, { n: 12 }); lathe(G, [-0.42, 1.98, -1.18], [[0.066, 0], [0.05, 0.032], [0.001, 0.045]], [0.75, 0.78, 0.76], PAINT, { n: 12, sharp: false });
  // steering wheel
  { const [x, y, z] = HELM.wheel, ax = [0, 0.42, 0.907], R = 0.2, at = a => [x + R * cos(a), y + R * sin(a) * ax[2], z - 0.03 - R * sin(a) * ax[1] * -1];
    for (let k = 0; k < 12; k++) tube(G, [at(k * PI / 6), at((k + 1) * PI / 6)], 0.014, K, RUBBER, 5); for (const k of [1, 5, 9]) tube(G, [[x, y, z - 0.03], at(k * PI / 6)], 0.009, ST, STEEL, 5); lathe(G, [x, y, z - 0.04], [[0.045, 0], [0.045, 0.1]], ST, STEEL, { axis: 'z', n: 10 }); }
  // chart plotter and fish finder over the dash, lit screens; VHF radio by the ceiling
  const screen = (x, w, h, y, z, draw) => { block(G, x, y, z, w, h, 0.07, K); block(G, x, y - 0.04, z, 0.06, 0.05, 0.05, GR, STEEL); const at = (u, v, d = 0.037) => [x + w / 2 * 0.9 - u * w * 0.9, y + 0.02 + v * (h - 0.04), z - d]; draw((P, col, d) => poly(G, P.map(p => at(p[0], p[1], d)), col, [0.3, 0], [0, 0, -1])); };
  screen(-0.76, 0.3, 0.22, 1.97, -1.2, p => { p([[0, 0], [1, 0], [1, 1], [0, 1]], [0.25, 0.55, 0.8]); p([[0, 0], [0.35, 0], [0.28, 0.4], [0.12, 0.7], [0, 0.75]], [0.85, 0.72, 0.4], 0.038); p([[0.7, 1], [1, 0.55], [1, 1]], [0.85, 0.72, 0.4], 0.038); p([[0.5, 0.2], [0.53, 0.2], [0.66, 0.8], [0.63, 0.8]], [0.8, 0.05, 0.05], 0.039); p([[0.47, 0.14], [0.55, 0.14], [0.51, 0.3]], [0.02, 0.02, 0.02], 0.04); });
  screen(-0.14, 0.24, 0.2, 1.97, -1.2, p => { p([[0, 0], [1, 0], [1, 1], [0, 1]], [0.02, 0.05, 0.22]); p([[0, 0], [1, 0], [1, 0.22], [0.7, 0.3], [0.45, 0.2], [0, 0.32]], [0.75, 0.2, 0.05], 0.038); p([[0, 0.32], [0.45, 0.2], [0.7, 0.3], [1, 0.22], [1, 0.27], [0.7, 0.35], [0.45, 0.25], [0, 0.37]].slice(0, 4), [0.95, 0.75, 0.1], 0.039); for (const [u, v] of [[0.3, 0.6], [0.38, 0.56], [0.72, 0.7]]) p([[u, v], [u + 0.09, v], [u + 0.07, v + 0.05], [u + 0.02, v + 0.05]], [0.2, 0.85, 0.35], 0.04); });
  block(G, -0.42, 2.84, -1.42, 0.24, 0.1, 0.18, K); block(G, -0.46, 2.865, -1.515, 0.1, 0.05, 0.01, [0.3, 0.8, 0.5]); lathe(G, [-0.34, 2.89, -1.52], [[0.018, 0], [0.018, -0.02]], ST, STEEL, { axis: 'z', n: 8 }); block(G, -0.24, 2.78, -1.46, 0.05, 0.09, 0.04, K); tube(G, [[-0.24, 2.79, -1.46], [-0.21, 2.66, -1.47], [-0.27, 2.62, -1.46], [-0.31, 2.8, -1.44]], 0.006, K, RUBBER, 4);
  // helm chair on a post
  { const [x, y, z] = HELM.seat; lathe(G, [x, yd, z], [[0.18, 0], [0.18, 0.02], [0.045, 0.03], [0.045, y - yd - 0.1]], GR, STEEL, { n: 12 }); slab(G, plan(G, 0.21, z - 0.2, z + 0.2, 0.07, 0.07, x), y - 0.1, 0.1, SEAT, RUBBER, K); slab(G, plan(G, 0.2, z - 0.27, z - 0.2, 0.03, 0.03, x), y + 0.06, 0.38, SEAT, RUBBER, K); for (const s of [1, -1]) tube(G, [[x + s * 0.17, y - 0.06, z - 0.18], [x + s * 0.17, y + 0.14, z - 0.23]], 0.014, ST, STEEL, 5); }
  for (const s of [1, -1]) tube(G, [[HELM.seat[0] + s * 0.05, 1.0, -2.1], [HELM.seat[0] + s * 0.15, 1.0, -1.9]], 0.012, ST, STEEL, 5); block(G, HELM.seat[0], 1.01, -1.9, 0.38, 0.03, 0.16, GR, STEEL); // foot rest
  // bench with a locker under it, blanket, life jackets and an extinguisher on the back wall
  block(G, 0.83, yd, -2.88, 0.42, 0.36, 1.14, WOOD, DECK); slab(G, plan(G, 0.21, -3.44, -2.32, 0.05, 0.05, 0.83), yd + 0.36, 0.09, SEAT, RUBBER); block(G, 0.83, yd + 0.45, -3.3, 0.34, 0.09, 0.22, [0.5, 0.08, 0.07], RUBBER); for (const z of [-3.15, -2.6]) block(G, 0.612, yd + 0.2, z, 0.012, 0.03, 0.12, ST, STEEL);
  for (const [x, y] of [[-0.62, 2.0], [-0.86, 2.0]]) { block(G, x, y, -3.43, 0.2, 0.42, 0.09, ORG, RUBBER); block(G, x, y + 0.16, -3.38, 0.2, 0.035, 0.012, [0.85, 0.87, 0.85]); tube(G, [[x, y + 0.42, -3.44], [x, y + 0.5, -3.46]], 0.01, K, RUBBER, 4); }
  lathe(G, [-0.95, yd + 0.05, -3.36], [[0.06, 0], [0.065, 0.02], [0.065, 0.36], [0.025, 0.42], [0.025, 0.47]], RED, PAINT, { n: 10 }); tube(G, [[-0.95, yd + 0.5, -3.36], [-0.88, yd + 0.48, -3.33], [-0.87, yd + 0.3, -3.32]], 0.01, K, RUBBER, 4);
  // thermos and cup on the shelf, clock over the door
  lathe(G, [0.86, 1.67, -1.4], [[0.045, 0], [0.045, 0.2], [0.03, 0.23], [0.03, 0.27]], [0.1, 0.32, 0.2], PAINT, { n: 10 }); lathe(G, [0.75, 1.67, -1.5], [[0.03, 0], [0.035, 0.07]], ST, STEEL, { n: 8 });
  lathe(G, [0.05, 2.86, -3.46], [[0.09, 0], [0.09, 0.02], [0.08, 0.025]], K, PAINT, { axis: 'z', n: 14 }); lathe(G, [0.05, 2.86, -3.436], [[0.078, 0], [0.001, 0.002]], [0.9, 0.9, 0.86], PAINT, { axis: 'z', n: 14, ends: false }); tube(G, [[0.05, 2.86, -3.43], [0.05, 2.92, -3.43]], 0.004, K, PAINT, 3); tube(G, [[0.05, 2.86, -3.43], [0.01, 2.84, -3.43]], 0.005, K, PAINT, 3);
  return G;
}

// Fishing boat to walk about in, built once and shared. `fine` is the detailed hull (./boat-details.js) or null.
// openBoat() answers at once; with wait = true it does one part a call and answers null until all is ready, so that no frame is held up.
const parts = {};
const need = (k, make) => (parts[k] ? false : (parts[k] = make(), true));
export function openBoat(THREE, fine, wait = false) {
  const hull = fine ? 'fine' : 'base', whole = hull + 'Geo';
  if (!parts[whole]) {
    if (need('cabin', fishingCabin) && wait) return null;
    if (need('glass', () => boatGeo(THREE, cabinGlass())) && wait) return null;
    if (need(hull, () => (fine || fishingBoat)(...(fine ? [true] : [0, true]))) && wait) return null;
    const a = parts[hull], b = parts.cabin, o = a.p.length / 3; parts[hull] = null;
    parts[whole] = boatGeo(THREE, { p: a.p.concat(b.p), n: a.n.concat(b.n), c: a.c.concat(b.c), s: a.s.concat(b.s), i: a.i.concat(b.i.map(v => v + o)) });
  }
  return { boat: parts[whole], glass: parts.glass };
}
export const glassMaterial = THREE => new THREE.MeshStandardMaterial({ color: 0x24333c, roughness: 0.06, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false });
