// Rooms of the buses that ./bus-forms.js dresses: the short village bus (the city bus room with two rows taken out) and the double-decker (this
// file draws it). The metropolitan coach uses the standard class of ./coach-interior.js. ./bus-cabin.js draws them and moves people by the plan.
// Axes of the bus model (scripts/lib/fleet-bake/double-deck.js): +z front, +x left (driver), y from the lower floor, 0.36 m above the road.
// Double-decker: 11 seats below and 59 above, head room 1.83 and 1.70 m, are published figures of the Korean electric double-decker.
// Where the stairs and seats stand is an estimate. No maker or operator is copied.
import { kit, poly, block, lathe, grid } from './boat-geometry.js';
import { CITY, busPlan, tube, SIGNS } from './bus-interior.js';
import { coachPlan } from './coach-interior.js';
const { min, max, abs, hypot, PI, sin, cos } = Math;

// ---- village bus ----
// Lengths taken out of the city bus room [from, to]: one row of priority seats and one of paired seats
// The front cut takes 0.975 m, half of what the body lost, so the windscreen and the front door stay in line with it
const CUTS = [[-3.16, -2.19], [0.85, 1.825]];
const drop = z => CUTS.some(([a, b]) => z > a && z < b);
/** Where a place of the city bus ends up in the short one. The rear door keeps its place */
export const short = z => { const [[a0, a1], [b0, b1]] = CUTS; return z >= b1 ? z - (b1 - b0) : z > b0 ? b0 : z >= a1 ? z : z > a0 ? a1 : z + (a1 - a0); };
function shortRoom() {
  const I = CITY.build(), { p, i } = I.G, out = [];
  for (let k = 0; k < i.length; k += 3) if (![0, 1, 2].every(j => drop(p[3 * i[k + j] + 2]))) out.push(i[k], i[k + 1], i[k + 2]);
  for (let k = 2; k < p.length; k += 3) p[k] = short(p[k]);
  const glass = I.glass.map((v, k) => (k % 3 === 2 ? short(v) : v)), S = { p: [], uv: [], n: [] };
  // a picture moves as a whole, so its words keep their shape
  for (let q = 0; q < I.signs.p.length; q += 18) {
    const P = I.signs.p.slice(q, q + 18), Z = P.filter((_, k) => k % 3 === 2), c = (min(...Z) + max(...Z)) / 2; if (drop(c)) continue;
    S.p.push(...P.map((v, k) => (k % 3 === 2 ? v + short(c) - c : v))); S.uv.push(...I.signs.uv.slice(q / 18 * 12, q / 18 * 12 + 12));
  }
  return { G: { ...I.G, i: out }, glass, signs: S };
}
const at = ([x, z]) => [x, short(z)];
let village = null, twin = null;
export function villagePlan() {
  if (village) return village;
  const SEATS = CITY.SEATS.filter(s => !drop(s.z)).map((s, i) => ({ ...s, i, z: short(s.z) })), DOORS = CITY.DOORS.map(d => ({ ...d, z0: short(d.z0), z1: short(d.z1) }));
  const AREAS = CITY.AREAS.map(([a, b, c, d]) => [a, b, short(c), short(d)]);
  return village = { ...CITY, ...busPlan({ SEATS, AREAS, DOORS, floorAt: CITY.floorAt }), STANDS: CITY.STANDS, DRIVER: { ...CITY.DRIVER, z: short(CITY.DRIVER.z) }, start: { x: CITY.start.x, z: short(CITY.start.z) },
    enter: CITY.enter.map(at), leave: CITY.leave.map(at), led: [...CITY.led.slice(0, 3), short(CITY.led[3])], build: shortRoom, leaves: CITY.leaves.map(f => t => { const q = f(t); q[2] = short(q[2]); return q; }) };
}

// ---- double-decker ----
export const FLOOR = 0.36, HALF = 1.165, UP = 1.875, LOW_TOP = 1.83, TOP = UP + 1.70, FRONT = 6.10, BACK = -6.20;
const DOORS = [{ z0: 4.80, z1: 5.905, id: 'front' }, { z0: -0.43, z1: 0.835, id: 'rear' }];
const DRIVER = { x: 0.62, z: 5.06, y: 0.26 };
/** The stairs climb backwards behind the driver: foot z, head z, sides */
export const STAIRS = { z0: 3.95, z1: 2.15, x0: 0.44, x1: 1.10 };
const ROWS = 15, ROW0 = 5.30, PITCH = 0.71, MACHINE = -1.62, SX = (STAIRS.x0 + STAIRS.x1) / 2, MF = 5.35, MR = 0.2; // MACHINE: the wall in front of the rear axles
const SEATS = [
  ...[2.95, 2.13, 1.31].flatMap(z => [-0.48, -0.93].map(x => [x, z, 0])), ...[-1.12].flatMap(z => [0.93, 0.48, -0.48, -0.93].map(x => [x, z, 0])), [0.93, -0.32, 0],
  // above: fifteen rows on the kerb side, three fewer on the driver's side where the stairs come up, five across the back
  ...Array.from({ length: ROWS }, (_, r) => ROW0 - r * PITCH).flatMap(z => [[-0.47, z, UP], [-0.92, z, UP], ...(z > STAIRS.z0 + 0.35 || z < STAIRS.z1 - 0.15 ? [[0.47, z, UP], [0.92, z, UP]] : [])]),
  ...[0.92, 0.46, 0, -0.46, -0.92].map(x => [x, -5.62, UP]),
].map(([x, z, y], i) => ({ i, x, z, y, w: 0.44, kind: 'coach', deck: y ? 2 : 0 }));
// Where the middle of a walking person may be on each part of the way: 0 below, 1 on the stairs, 2 above
const S = 0.13;
const WAY = [
  [[-0.95, 0.10, 4.95, 5.75], [-0.20, 0.10, 3.95, 5.75], [-0.2, 0.92, 3.90, 4.20], [-0.14, 0.14, -0.80, 4.2], [-0.95, 0.30, -0.28, 0.68]],
  [[SX - S, SX + S, 2.05, 4.0]],
  [[-0.09, 0.09, -5.0, 5.5], [-0.09, SX + S, 1.98, 2.14]],
];
const climb = z => UP * max(0, min(1, (STAIRS.z0 - z) / (STAIRS.z0 - STAIRS.z1)));
const inside = (k, x, z) => WAY[k].some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
/** the part of the way a step from deck k to x, z ends on, or -1 */
function part(k, x, z) {
  if (k === 1) return inside(1, x, z) && z < STAIRS.z0 && z > STAIRS.z1 - 0.05 ? 1 : z >= STAIRS.z0 - 0.05 ? (inside(0, x, z) ? 0 : -1) : inside(2, x, z) ? 2 : inside(1, x, z) ? 1 : -1;
  return inside(k, x, z) ? k : inside(1, x, z) && abs(x - SX) <= S ? 1 : -1;
}
export function doublePlan() {
  if (twin) return twin;
  const base = busPlan({ SEATS, AREAS: WAY[0], DOORS, floorAt: () => 0 });
  const down = [[0, 2.06, 2], [SX, 2.10, 2], [SX, 2.6, 1], [SX, 3.97, 1], [0, 4.05, 0]], out = [[0, MR, 0], [-0.62, MR, 0], [-HALF - 0.3, MR, 0]];
  return twin = { ...base, STANDS: [], DRIVER, HALF, FLOOR, start: { x: -0.2, z: MF }, aisle: 0, led: [0.55, 1.62, 1.77, 4.62], build: doubleRoom, signs: undefined,
    floorAt: (x, z, p) => ((p?.deck | 0) === 2 ? UP : p?.deck === 1 ? climb(z) : 0),
    free: (x, z, k = 0) => part(k, x, z) >= 0,
    walk(p, dx, dz) {
      const n = max(1, Math.ceil(hypot(dx, dz) / 0.04)), go = (x, z) => { const k = part(p.deck | 0, x, z); if (k < 0) return false; p.x = x; p.z = z; p.deck = k; return true; };
      for (let i = 0; i < n; i++) {
        const x = p.x + dx / n, z = p.z + dz / n; if (go(x, z)) continue;
        if (!(abs(dz) > abs(dx) ? go(p.x, z) || go(x, p.z) : go(x, p.z) || go(p.x, z)) || abs(dz) > abs(dx)) {
          // led into the narrow aisle or onto the stairs, whichever is beside
          if (abs(dz) > abs(dx)) { const m = p.deck === 1 || p.deck !== 1 && abs(p.x - SX) < 0.3 ? SX : 0, s = Math.sign(m - p.x) * min(0.02, abs(m - p.x)); if (p.z !== z && s) go(p.x + s, p.z); }
        }
      }
      return p;
    },
    standBy: s => ({ x: 0, z: max(s.deck ? -4.98 : -0.78, min(s.deck ? 5.48 : 4.1, s.z + 0.05)), deck: s.deck }),
    doorAt: (x, z, p) => (p?.deck ? null : base.doorAt(x, z)),
    enter: [[-0.7, MF, 0], [-0.1, MF, 0], [0, 4.6, 0]],
    /** the whole way of a passenger from the door to a seat, or from a seat to the rear door */
    way: (s, off) => { const a = [0, max(s.deck ? -4.98 : -0.78, s.z), s.deck]; return off ? [a, ...(s.deck ? down : []), ...out] : [[-0.7, MF, 0], [-0.1, MF, 0], [0, 4.6, 0], ...(s.deck ? down.map(q => [...q]).reverse().map(([x, z, k], i, A) => [x, z, A[i - 1]?.[2] === 0 && k === 1 ? 0 : k]) : []), a]; },
    leave: out,
    leaves: DOORS.flatMap(d => [[d.z0, 0, 1], [d.z1, PI, -1]].map(([z, turn, s]) => t => [-HALF - 0.028, 0.01, z, turn + s * t * PI / 2 * 0.97, 0.83, (d.z1 - d.z0) / 2])) };
}

const PLAIN = [0.62, 0], SOFT = [0.8, 0], SHEET = [0.86, 1], METAL = [0.34, 2], LAMP = [0.3, 3], RIB = [0.7, 4];
const WALL = [0.44, 0.43, 0.41], CEIL = [0.52, 0.52, 0.51], FRAME = [0.034, 0.036, 0.040], GREY = [0.20, 0.21, 0.225], SHELL = [0.085, 0.09, 0.10], MAT = [0.10, 0.105, 0.115],
  CLOTH = [0.045, 0.08, 0.17], LEATHER = [0.10, 0.10, 0.11], WHITE = [0.82, 0.83, 0.82], YELLOW = [0.80, 0.50, 0.02], RED = [0.55, 0.012, 0.012], ALU = [0.46, 0.48, 0.49], LIGHT = [0.9, 0.9, 0.86];

export function doubleRoom() {
  const G = kit(0), glass = [], signs = { p: [], uv: [], n: [] }, both = f => { f(1); f(-1); };
  const quad = (P, col, m, out) => poly(G, P, col, m, out), pane = P => { for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...P[j]); };
  function sign(c, u, v, [sx, sy, sw, sh]) {
    const q = (a, b) => [0, 1, 2].map(k => c[k] + u[k] * a + v[k] * b), P = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], T = [[sx, sy + sh], [sx + sw, sy + sh], [sx + sw, sy], [sx, sy]];
    for (const j of [0, 1, 2, 0, 2, 3]) { signs.p.push(...P[j]); signs.uv.push(T[j][0] / SIGNS, 1 - T[j][1] / SIGNS); }
  }
  function pad(P, x0, x1, inset, col, m = SOFT) { // closed outline in z and y drawn across the bus with softened edges
    const cz = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
    const ring = (x, d) => P.map(([z, y]) => { const k = 1 - d / (hypot(z - cz, y - cy) || 1); return [x, cy + (y - cy) * k, cz + (z - cz) * k]; });
    const R = [ring(x0, inset), ring(x0 + inset * 0.7, 0), ring(x1 - inset * 0.7, 0), ring(x1, inset)];
    grid(G, R, [col, m], q => [q[0], cy, cz], { loop: true }); quad(R[0], col, m, [-1, 0, 0]); quad(R[3], col, m, [1, 0, 0]);
  }
  const level = (x0, x1, z0, z1, y, col, m, up = 1) => { for (let z = z0; z < z1 - 1e-6;) { const e = min(z1, z + 1.2); quad([[x0, y, z], [x1, y, z], [x1, y, e], [x0, y, e]], col, m, [0, up, 0]); z = e; } };
  const across = (x0, x1, y0, y1, z, col, m, o) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, m, [0, 0, o]);
  const side = (x, z0, z1, y0, y1, col, m, o) => { for (let z = z0; z < z1 - 1e-6;) { const e = min(z1, z + 1.4); quad([[x, y0, z], [x, y0, e], [x, y1, e], [x, y1, z]], col, m, [o, 0, 0]); z = e; } };
  const { z0: SF, z1: SH, x0: SA, x1: SB } = STAIRS;

  // floors and the ceiling between them, open above the stairs
  level(-HALF, HALF, MACHINE, FRONT, 0, MAT, SHEET);
  for (const [y, col, m, up] of [[UP, MAT, SHEET, 1], [LOW_TOP, CEIL, PLAIN, -1]]) { const z1 = up > 0 ? BACK : MACHINE; level(-HALF, SA - 0.04, z1, FRONT, y, col, m, up); level(SA - 0.04, HALF, z1, SH, y, col, m, up); level(SA - 0.04, HALF, SF, FRONT, y, col, m, up); }
  quad([[SA - 0.04, LOW_TOP, SH], [SA - 0.04, LOW_TOP, SF], [SA - 0.04, UP, SF], [SA - 0.04, UP, SH]], GREY, PLAIN, [1, 0, 0]); across(SA - 0.04, HALF, LOW_TOP, UP, SF, GREY, PLAIN, -1);
  level(-HALF, HALF, BACK, FRONT - 0.25, TOP, CEIL, PLAIN, -1);
  // eight steps with a yellow edge, a closed string to the aisle, hand rails, the well guarded above
  { const n = 8, h = UP / n, d = (SF - SH) / n;
    for (let i = 0; i < n; i++) { const z = SF - i * d, y = i * h; across(SA, SB, y, y + h, z, GREY, PLAIN, 1); if (i < n - 1) { level(SA, SB, z - d, z, y + h, MAT, RIB); quad([[SA - 0.02, 0, z - d], [SA - 0.02, 0, z], [SA - 0.02, y + h, z], [SA - 0.02, y + h, z - d]], WALL, PLAIN, [-1, 0, 0]); } else quad([[SA - 0.02, 0, z - d], [SA - 0.02, 0, z], [SA - 0.02, LOW_TOP, z], [SA - 0.02, LOW_TOP, z - d]], WALL, PLAIN, [-1, 0, 0]); block(G, SX, y + h - 0.014, z - 0.02, SB - SA, 0.018, 0.045, YELLOW, RIB); }
    across(SA - 0.02, HALF, 0, LOW_TOP, SH - 0.01, WALL, PLAIN, -1);
    tube(G, [[SA + 0.02, 0, SF], [SA + 0.02, 0.92, SF], [SA + 0.02, UP - 0.12, SF - 1.0]], 0.017, YELLOW, PLAIN, 8); tube(G, [[SB - 0.02, 0.85, SF - 0.05], [SB - 0.02, UP + 0.85, SH]], 0.017, YELLOW, PLAIN, 8);
    tube(G, [[SA - 0.04, UP, SH + 0.05], [SA - 0.04, UP + 0.95, SH + 0.05], [SA - 0.04, UP + 0.95, SF], [HALF - 0.03, UP + 0.95, SF]], 0.017, YELLOW, PLAIN, 8); block(G, SA - 0.04, UP, (SH + SF) / 2 + 0.03, 0.02, 0.78, SF - SH - 0.06, GREY, PLAIN); block(G, (SA + HALF) / 2, UP, SF, HALF - SA, 0.78, 0.02, GREY, PLAIN); }

  // side walls of both decks. Window bands as on the outside, bars in step with the window pitch
  const a = -5.3, k = 1.3886;
  both(s => {
    const X = s * HALF, OUT = s * (HALF + 0.06), o = -s;
    const band = (z0, z1, y0, y1) => {
      const cut = [z0]; for (let z = a; z < z1 - 0.2; z += k) if (z > z0 + 0.2) cut.push(z); cut.push(z1);
      for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i] + 0.02, q = cut[i + 1] - 0.02; pane([[OUT, y0, p], [OUT, y0, q], [OUT, y1, q], [OUT, y1, p]]); if (i) side(X, cut[i] - 0.02, cut[i] + 0.02, y0, y1, FRAME, PLAIN, o); for (const [z, e] of [[p, 1], [q, -1]]) quad([[X, y0, z], [X, y1, z], [OUT, y1, z], [OUT, y0, z]], FRAME, PLAIN, [0, 0, e]); }
      for (const [y, e] of [[y0, 1], [y1, -1]]) quad([[X, y, z0], [X, y, z1], [OUT, y, z1], [OUT, y, z0]], FRAME, PLAIN, [0, e, 0]);
    };
    // upper deck
    const U0 = 2.66 - FLOOR, U1 = 3.62 - FLOOR; side(X, BACK, FRONT, UP, U0, WALL, PLAIN, o); side(X, BACK, FRONT, U1, TOP, CEIL, PLAIN, o); side(X, BACK, BACK + 0.1, U0, U1, FRAME, PLAIN, o); side(X, FRONT - 0.12, FRONT, U0, U1, FRAME, PLAIN, o); band(BACK + 0.1, FRONT - 0.12, U0, U1);
    block(G, X - s * 0.02, U0 - 0.03, (BACK + FRONT) / 2, 0.05, 0.04, FRONT - BACK, SHELL, PLAIN); block(G, X - s * 0.03, UP, (BACK + 5.3) / 2, 0.06, 0.12, 5.3 - BACK, GREY, METAL);
    for (let z = BACK + 0.2; z < FRONT - 0.6; z += 1.3) quad([[s * 0.34, TOP - 0.012, z], [s * 0.34, TOP - 0.012, z + 1.2], [s * 0.44, TOP - 0.012, z + 1.2], [s * 0.44, TOP - 0.012, z]], LIGHT, LAMP, [0, -1, 0]);
    for (let z = BACK; z < FRONT - 0.4; z += 1.6) quad([[X, TOP - 0.17, z], [X, TOP - 0.17, min(FRONT - 0.3, z + 1.6)], [s * 0.86, TOP - 0.03, min(FRONT - 0.3, z + 1.6)], [s * 0.86, TOP - 0.03, z]], GREY, PLAIN, [-s, -1, 0]); // air duct
    for (let r = 0; r < ROWS; r++) for (const q of [-0.05, 0.05]) lathe(G, [s * 0.99, TOP - 0.105, ROW0 + 0.15 - r * PITCH + q], [[0.026, 0], [0.022, -0.012], [0.008, -0.014]], SHELL, PLAIN, { n: 8 });
    // lower deck
    const L0 = 1.08 - FLOOR, L1 = 2.06 - FLOOR, gaps = s < 0 ? DOORS : [], spans = s < 0 ? [[MACHINE, DOORS[1].z0], [DOORS[1].z1, DOORS[0].z0], [DOORS[0].z1, FRONT]] : [[MACHINE, 4.66], [4.66, FRONT]];
    for (const [p, q] of spans) { side(X, p, q, 0, L0, WALL, PLAIN, o); side(X, p, q, L1, LOW_TOP, FRAME, PLAIN, o); if (q - p < 0.6) { side(X, p, q, L0, L1, FRAME, PLAIN, o); continue; } side(X, p, p + 0.06, L0, L1, FRAME, PLAIN, o); side(X, q - 0.06, q, L0, L1, FRAME, PLAIN, o); band(p + 0.06, q - 0.06, L0, L1); }
    for (const d of gaps) { for (const [z, e] of [[d.z0, 1], [d.z1, -1]]) { quad([[X, 0, z], [X, LOW_TOP, z], [OUT, LOW_TOP, z], [OUT, 0, z]], FRAME, PLAIN, [0, 0, e]); block(G, X - s * 0.02, 0, z - e * 0.02, 0.05, LOW_TOP, 0.05, FRAME, PLAIN); tube(G, [[X + 0.03, 0.75, z - e * 0.07], [X + 0.11, 0.8, z - e * 0.07], [X + 0.11, 1.35, z - e * 0.07], [X + 0.03, 1.4, z - e * 0.07]], 0.014, YELLOW, PLAIN, 6); }
      side(X, d.z0, d.z1, 1.76, LOW_TOP, FRAME, PLAIN, o); quad([[X, 0, d.z0], [X, 0, d.z1], [OUT, 0, d.z1], [OUT, 0, d.z0]], ALU, METAL, [0, 1, 0]); block(G, X + 0.05, 0.001, (d.z0 + d.z1) / 2, 0.10, 0.006, d.z1 - d.z0, YELLOW, RIB); }
    for (let z = MACHINE + 0.15; z < 4.3; z += 1.3) if (s < 0 || z < SH - 1.2) quad([[s * 0.36, LOW_TOP - 0.01, z], [s * 0.36, LOW_TOP - 0.01, z + 1.1], [s * 0.45, LOW_TOP - 0.01, z + 1.1], [s * 0.45, LOW_TOP - 0.01, z]], LIGHT, LAMP, [0, -1, 0]);
  });
  // wheel boxes of the front axle, the wall before the machine room
  both(s => block(G, s * 0.90, 0, 3.80, 0.53, s < 0 ? 0.62 : 0.0001, 1.10, SHELL, RIB)); across(-HALF, HALF, 0, LOW_TOP, MACHINE, WALL, PLAIN, 1); block(G, 0, 0.55, MACHINE + 0.02, 0.7, 0.9, 0.02, GREY, PLAIN);

  // rear window above
  { const z = BACK, y0 = 2.72 - FLOOR, y1 = 3.50 - FLOOR, x = 0.80; across(-HALF, HALF, UP, y0, z, WALL, PLAIN, 1); across(-HALF, HALF, y1, TOP, z, CEIL, PLAIN, 1); both(s => across(min(s * x, s * HALF), max(s * x, s * HALF), y0, y1, z, WALL, PLAIN, 1)); pane([[-x, y0, z - 0.1], [x, y0, z - 0.1], [x, y1, z - 0.1], [-x, y1, z - 0.1]]); }
  // front window above: the whole width, a rail before the first row, a shelf
  { const z = q => FRONT + 0.10 - 0.06 * max(0, q - UP), y0 = 2.62 - FLOOR, y1 = 3.62 - FLOOR, x = 1.0; across(-HALF, HALF, UP, y0, FRONT, WALL, PLAIN, -1); quad([[-HALF, y0, FRONT], [HALF, y0, FRONT], [HALF, y0, z(y0)], [-HALF, y0, z(y0)]], SHELL, PLAIN, [0, 1, 0]); across(-HALF, HALF, y1, TOP + 0.02, FRONT - 0.02, CEIL, PLAIN, -1); level(-HALF, HALF, FRONT - 0.25, FRONT, TOP, CEIL, PLAIN, -1);
    both(s => across(min(s * x, s * HALF), max(s * x, s * HALF), y0, y1, FRONT, FRAME, PLAIN, -1)); pane([[-x, y0, z(y0)], [0, y0, z(y0)], [0, y1, z(y1)], [-x, y1, z(y1)]]); pane([[0, y0, z(y0)], [x, y0, z(y0)], [x, y1, z(y1)], [0, y1, z(y1)]]); block(G, 0, y0, z(y0) - 0.03, 0.03, y1 - y0, 0.03, FRAME, PLAIN);
    tube(G, [[-1.12, y0 + 0.02, FRONT - 0.18], [-1.12, y0 + 0.22, FRONT - 0.18], [1.12, y0 + 0.22, FRONT - 0.18], [1.12, y0 + 0.02, FRONT - 0.18]], 0.018, YELLOW, PLAIN, 8); }

  // driver's place and the front below
  { const y0 = 1.10 - FLOOR, y1 = 1.70, x = 1.0, z = FRONT; across(-HALF, HALF, 0, y0, z, SHELL, PLAIN, -1); quad([[-HALF, y0, z], [HALF, y0, z], [HALF, y0, z + 0.22], [-HALF, y0, z + 0.22]], SHELL, PLAIN, [0, 1, 0]); across(-HALF, HALF, y1, LOW_TOP, z, GREY, PLAIN, -1); both(s => across(min(s * x, s * HALF), max(s * x, s * HALF), y0, y1, z, FRAME, PLAIN, -1)); pane([[-x, y0, z + 0.2], [x, y0, z + 0.2], [x, y1, z + 0.14], [-x, y1, z + 0.14]]);
    block(G, 0.64, 0, 5.18, 1.04, DRIVER.y, 1.20, SHELL, RIB); pad([[5.66, 0.60], [5.60, 0.84], [5.68, 0.98], [5.86, 1.02], [6.08, 0.96], [6.08, 0.4], [5.80, 0.4]], 0.12, 1.14, 0.02, SHELL, PLAIN); pad([[5.84, 0.25], [5.84, 0.66], [5.94, 0.76], [6.08, 0.78], [6.08, 0.25]], -1.12, 0.12, 0.015, SHELL, PLAIN);
    const c = [DRIVER.x, 0.95, 5.58], ax = [0, 0.86, -0.51], q = (t, r, h = 0) => [c[0] + r * cos(t), c[1] + r * sin(t) * 0.51 + ax[1] * h, c[2] + r * sin(t) * 0.86 + ax[2] * h]; tube(G, Array.from({ length: 25 }, (_, i) => q(i / 24 * 2 * PI, 0.225)), 0.016, FRAME, SOFT, 6); for (const t of [0.5, PI - 0.5, PI * 1.5]) tube(G, [q(t, 0.22), q(t, 0.05, -0.03)], 0.014, FRAME, PLAIN, 5); lathe(G, q(0, 0, -0.05), [[0.07, 0], [0.075, 0.03], [0.05, 0.05]], SHELL, PLAIN, { n: 14 }); tube(G, [q(0, 0, -0.04), [DRIVER.x, 0.36, 5.82]], 0.045, SHELL, PLAIN, 8);
    const p = (px, t, d) => [px, 0.93 + 0.09 * t + 0.6 * d, 5.63 + 0.055 * t - 0.8 * d]; quad([p(0.36, 0, 0.012), p(0.88, 0, 0.012), p(0.88, 1, 0.012), p(0.36, 1, 0.012)], FRAME, PLAIN, [0, 0.6, -0.8]); for (const e of [0.50, 0.74]) lathe(G, p(e, 0.5, 0.016), [[0.045, 0], [0.04, -0.004], [0.001, -0.004]], ALU, METAL, { axis: 'z', n: 14 });
    block(G, 0.12, 0, 5.25, 0.035, 0.95, 0.90, GREY, PLAIN); tube(G, [[0.12, 0.97, 4.80], [0.12, 0.97, 5.70]], 0.017, YELLOW, PLAIN, 8); block(G, 0.64, 0, 4.56, 1.04, 1.05, 0.035, GREY, PLAIN); tube(G, [[0.12, 0, 4.56], [0.12, LOW_TOP, 4.56]], 0.019, YELLOW, PLAIN, 8); pane([[0.14, 1.05, 4.56], [1.15, 1.05, 4.56], [1.15, 1.70, 4.56], [0.14, 1.70, 4.56]]);
    block(G, 0, 1.60, 4.70, 1.24, 0.20, 0.14, GREY, PLAIN); // display box
    block(G, -0.02, 0, 5.72, 0.24, 0.86, 0.20, ALU, METAL); block(G, -0.02, 0.98, 5.62, 0.17, 0.26, 0.09, SHELL, PLAIN); sign([-0.02, 1.135, 5.572], [-0.07, 0, 0], [0, 0.085, 0], [0, 0, 256, 312]); block(G, -0.72, 0.92, 0.94, 0.17, 0.26, 0.09, SHELL, PLAIN); sign([-0.72, 1.075, 0.892], [-0.07, 0, 0], [0, 0.085, 0], [0, 0, 256, 312]);
    block(G, -0.80, 0, 4.66, 0.66, 0.95, 0.03, GREY, PLAIN); tube(G, [[-0.46, 0, 4.66], [-0.46, LOW_TOP, 4.66]], 0.018, YELLOW, PLAIN, 8); }

  function seat({ x, y, z, w }, col, crew = false) {
    const A = x - w / 2, B = x + w / 2, Y = y + 0.34, lean = 0.13, back = (h, f) => [z - 0.20 - lean * h + f, Y + h];
    pad([[z - 0.20, Y], [z + 0.21, Y + 0.012], [z + 0.24, Y + 0.07], [z + 0.21, Y + 0.115], [z - 0.20, Y + 0.09]], A + 0.012, B - 0.012, 0.02, col);
    pad([back(0.06, 0.05), back(0.24, 0.07), back(0.50, 0.045), back(0.78, 0.05), back(0.83, 0.005), back(0.80, -0.045), back(0.5, -0.05), back(0.06, -0.04)], A + 0.012, B - 0.012, 0.025, col);
    if (!crew) { quad([[A + 0.05, back(0.60, 0.056)[1], back(0.60, 0.056)[0]], [B - 0.05, back(0.60, 0.056)[1], back(0.60, 0.056)[0]], [B - 0.05, back(0.79, 0.054)[1], back(0.79, 0.054)[0]], [A + 0.05, back(0.79, 0.054)[1], back(0.79, 0.054)[0]]], WHITE, SOFT, [0, 0.2, 1]); block(G, x, Y + 0.66, back(0.66, -0.064)[0], w - 0.10, 0.03, 0.025, SHELL, PLAIN); block(G, x, y + 0.02, z - 0.04, w - 0.08, 0.32, 0.05, GREY, METAL); if (abs(x) < 0.7) block(G, x - Math.sign(x) * (w / 2 - 0.02), Y + 0.18, z + 0.0, 0.04, 0.04, 0.30, SHELL, SOFT); }
    else block(G, x, y, z - 0.02, 0.3, 0.34, 0.3, SHELL, PLAIN);
    block(G, B - 0.04, Y + 0.09, z - 0.12, 0.03, 0.05, 0.05, RED, PLAIN);
  }
  for (const s of SEATS) seat(s, CLOTH); seat({ ...DRIVER, w: 0.50 }, LEATHER, true);
  // rails below, notices, stop buttons, hammers, extinguisher
  for (const [x, z] of [[-0.24, 3.42], [-0.24, 0.98], [0.24, 0.98], [-0.24, -0.62], [0.24, -0.72]]) tube(G, [[x, 0, z], [x, LOW_TOP, z]], 0.017, YELLOW, PLAIN, 8);
  for (const [x, z] of [[-0.24, 3.42], [-0.24, 0.98], [0.24, 0.98]]) { block(G, x, 1.20, z - 0.025, 0.075, 0.10, 0.018, FRAME, PLAIN); sign([x, 1.25, z - 0.036], [-0.034, 0, 0], [0, 0.046, 0], [256, 0, 128, 170]); }
  both(s => { for (let r = 1; r < ROWS; r += 2) { const z = ROW0 + 0.15 - r * PITCH; if (s > 0 && z < SF && z > SH) continue; block(G, s * (HALF - 0.01), UP + 0.34, z, 0.018, 0.10, 0.075, FRAME, PLAIN); sign([s * (HALF - 0.021), UP + 0.39, z], [0, 0, s * 0.034], [0, 0.046, 0], [256, 0, 128, 170]); } for (const z of [-3.6, 0.4, 4.3]) block(G, s * (HALF - 0.02), TOP - 0.24, z, 0.03, 0.05, 0.16, RED, PLAIN); });
  sign([0.70, 0.72, 4.54], [-0.36, 0, 0], [0, 0.166, 0], [0, 790, 500, 230]); sign([0.70, UP + 0.45, SF + 0.013], [0.28, 0, 0], [0, 0.095, 0], [0, 528, 500, 170]); sign([-0.80, 0.62, 4.643], [-0.26, 0, 0], [0, 0.088, 0], [0, 528, 500, 170]);
  lathe(G, [1.02, 0, 0.35], [[0.06, 0], [0.062, 0.02], [0.062, 0.34], [0.03, 0.40], [0.02, 0.45]], RED, PLAIN, { n: 12 });
  return { G, glass, signs };
}
let metro = null;
/** the plan of a bus by its shape (./bus-forms.js FORMS name), null for the city bus */
export const planOf = F => (!F ? null : F.name === 'villageBus' ? villagePlan() : F.name === 'doublecoach' ? doublePlan() : metro ||= { ...coachPlan(false), signs: undefined });
