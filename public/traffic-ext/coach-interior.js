// Inside of the coach for express, intercity and airport lines: high deck over the luggage hold, stairs behind the one front door, reclining seats,
// curtains, luggage racks and the driver's place. ./bus-cabin.js draws it and moves people by the plan, as it does with the city bus.
// Axes of the bus model (scripts/lib/fleet-bake/buses.js coach): +z front, +x left (driver), y from the lowest step, 0.42 m above the road.
// Two arrangements: 28 wide seats, two and one abreast (excellent class, express lines), and 45 seats two and two (standard class, the others).
// Windows, door and windscreen sit where the outside has them. Sizes of the fittings and the height of the deck are estimates; no maker or operator is copied.
import { kit, poly, block, lathe, grid } from './boat-geometry.js';
import { busPlan, tube, SIGNS } from './bus-interior.js';
const { min, max, hypot, PI, sin, cos } = Math;

export const FLOOR = 0.42, DECK = 0.88, HALF = 1.165, FRONT = 5.86, BACK = -5.42, TOP = 2.86;
export const DOORS = [{ z0: 4.68, z1: 5.42, id: 'front' }];
const RISE = DECK / 3, W0 = 1.34, W1 = 2.56, EDGE = 4.42; // EDGE: front of the deck
export const DRIVER = { x: 0.62, z: 4.72, y: 0.46 };
const MID = (DOORS[0].z0 + DOORS[0].z1) / 2;

/** height of the floor: three steps up from the door, then the deck */
export const floorAt = (x, z) => z < EDGE + 0.28 ? DECK : x < -0.72 ? 0 : x < -0.40 ? RISE : 2 * RISE;

function seats(wide) {
  const S = [], add = (x, z, w) => S.push({ i: S.length, x, z, y: DECK, w, kind: 'coach' });
  if (wide) { for (let r = 0; r < 8; r++) for (const x of [0.86, 0.29, -0.85]) add(x, 3.42 - r * 1.04, 0.54); for (const x of [0.86, 0.29, -0.28, -0.85]) add(x, -4.92, 0.54); }
  else { for (let r = 0; r < 10; r++) for (const x of [0.92, 0.47, -0.47, -0.92]) add(x, 3.50 - r * 0.84, 0.44); for (const x of [0.92, 0.46, 0, -0.46, -0.92]) add(x, -4.94, 0.44); }
  return S;
}
const plans = [];
/** wide: the excellent class of the express lines, else the standard class */
export function coachPlan(wide) {
  if (plans[+!!wide]) return plans[+!!wide];
  const SEATS = seats(wide), mid = wide ? -0.28 : 0, half = wide ? 0.14 : 0.09, end = -4.94 + 0.62;
  const AREAS = [
    [-0.95, 0.0, 4.90, 5.22],                          // the stairs
    [min(mid - half, -0.36), 0.02, EDGE - 0.12, 5.22], // up beside the driver
    [mid - half, mid + half, end, EDGE],               // the aisle
  ];
  const up = [[mid, EDGE - 0.1], [-0.26, MID]];
  return plans[+!!wide] = { ...busPlan({ SEATS, AREAS, DOORS, floorAt, mid, thin: half }), STANDS: [], DRIVER, HALF, FLOOR, start: { x: -0.2, z: MID }, aisle: mid,
    enter: [[-0.7, MID], [-0.26, MID], [mid, EDGE - 0.1]], leave: [...up, [-0.62, MID], [-HALF - 0.3, MID]], led: [0.60, 2.665, 2.815, 5.02], build: () => coachInterior(SEATS, wide), signs: drawSigns,
    // one plug door: out from the body first, then back along it
    leaves: [t => [-HALF - 0.03 - 0.16 * min(1, t * 3), 0.02, DOORS[0].z0 - 0.80 * max(0, (t - 0.25) / 0.75), 0, 1.2, DOORS[0].z1 - DOORS[0].z0]] };
}

const PLAIN = [0.62, 0], SOFT = [0.8, 0], SHEET = [0.86, 1], METAL = [0.34, 2], LAMP = [0.3, 3], RIB = [0.7, 4];
const WALL = [0.42, 0.40, 0.37], CEIL = [0.52, 0.51, 0.49], FRAME = [0.034, 0.036, 0.040], GREY = [0.20, 0.21, 0.225], SHELL = [0.085, 0.09, 0.10], CARPET = [0.045, 0.05, 0.075], STEP = [0.10, 0.105, 0.115],
  CLOTH = [0.052, 0.075, 0.15], LEATHER = [0.13, 0.085, 0.055], WHITE = [0.82, 0.83, 0.82], CURTAIN = [0.30, 0.17, 0.10], YELLOW = [0.80, 0.50, 0.02], RED = [0.55, 0.012, 0.012], ALU = [0.46, 0.48, 0.49], LIGHT = [0.9, 0.9, 0.86];

export function coachInterior(SEATS, wide) {
  const G = kit(0), glass = [], signs = { p: [], uv: [], n: [] }, both = f => { f(1); f(-1); };
  const quad = (P, col, m, out) => poly(G, P, col, m, out), pane = P => { for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...P[j]); };
  function sign(c, u, v, [sx, sy, sw, sh]) {
    const at = (a, b) => [0, 1, 2].map(k => c[k] + u[k] * a + v[k] * b), P = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], T = [[sx, sy + sh], [sx + sw, sy + sh], [sx + sw, sy], [sx, sy]];
    for (const j of [0, 1, 2, 0, 2, 3]) { signs.p.push(...P[j]); signs.uv.push(T[j][0] / SIGNS, 1 - T[j][1] / SIGNS); }
  }
  // closed outline in z and y drawn across the bus with softened edges
  function pad(P, x0, x1, inset, col, m = SOFT) {
    const cz = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
    const ring = (x, d) => P.map(([z, y]) => { const k = 1 - d / (hypot(z - cz, y - cy) || 1); return [x, cy + (y - cy) * k, cz + (z - cz) * k]; });
    const R = [ring(x0, inset), ring(x0 + inset * 0.7, 0), ring(x1 - inset * 0.7, 0), ring(x1, inset)];
    grid(G, R, [col, m], q => [q[0], cy, cz], { loop: true }); quad(R[0], col, m, [-1, 0, 0]); quad(R[3], col, m, [1, 0, 0]);
  }
  const flat = (x0, x1, z0, z1, y, col, m = SHEET) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col, m, [0, 1, 0]);

  // deck, stairs and the driver's floor
  for (let z = BACK; z < EDGE - 0.01; z += 0.985) flat(-HALF, HALF, z, min(EDGE, z + 0.985), DECK, CARPET);
  { const e = EDGE + 0.28, z1 = 5.44, steps = [[-HALF, -0.72, 0], [-0.72, -0.40, RISE], [-0.40, 0.10, 2 * RISE]];
    flat(-HALF, HALF, EDGE, e, DECK, CARPET);
    for (const [a, b, y] of steps) { flat(a, b, e, z1, y, STEP, RIB); quad([[a, y, e], [b, y, e], [b, DECK, e], [a, DECK, e]], GREY, PLAIN, [0, 0, 1]); block(G, b - 0.02, y + RISE - 0.012, (e + z1) / 2, 0.05, 0.016, z1 - e, y < 0.5 ? YELLOW : GREY, RIB); quad([[b, y, e], [b, y, z1], [b, y + RISE, z1], [b, y + RISE, e]], GREY, PLAIN, [-1, 0, 0]); quad([[a, y, z1], [b, y, z1], [b, 1.05, z1], [a, 1.05, z1]], SHELL, PLAIN, [0, 0, -1]); }
    block(G, 0, DECK - 0.012, e, 2 * HALF, 0.016, 0.05, YELLOW, RIB);
    flat(0.10, HALF, e, FRONT - 0.1, DRIVER.y, STEP, RIB); quad([[0.10, DRIVER.y, e], [HALF, DRIVER.y, e], [HALF, DECK, e], [0.10, DECK, e]], GREY, PLAIN, [0, 0, 1]); }
  // side walls with the row of windows, curtains between them, rack, lamps
  const n = 7, a0 = -5.30, pitch = (4.42 + 5.30) / n;
  both(s => {
    const X = s * HALF, OUT = s * (HALF + 0.06), inn = [-s, 0, 0], front = s < 0 ? DOORS[0].z0 : FRONT - 0.42;
    const face = (z0, z1, y0, y1, col, m = PLAIN) => { for (let z = z0; z < z1 - 1e-6;) { const e = min(z1, z + 1.4); quad([[X, y0, z], [X, y0, e], [X, y1, e], [X, y1, z]], col, m, inn); z = e; } };
    face(BACK, s < 0 ? front : EDGE + 0.28, DECK, W0, WALL); face(BACK, front, W1, TOP, CEIL); if (s > 0) { face(EDGE + 0.28, FRONT - 0.1, DRIVER.y, 1.02, SHELL); face(4.44, 4.52, 1.02, W1, FRAME); face(5.36, FRONT - 0.42, 1.02, W1, FRAME); pane([[OUT, 1.02, 4.52], [OUT, 1.02, 5.36], [OUT, W1 - 0.1, 5.36], [OUT, W1, 4.52]]); face(EDGE + 0.28, 4.71, 1.02, W0, WALL); }
    block(G, X - s * 0.02, W0 - 0.03, (BACK + 4.40) / 2, 0.05, 0.05, 4.40 - BACK, SHELL, PLAIN); block(G, X - s * 0.03, DECK, (BACK + EDGE) / 2, 0.06, 0.13, EDGE - BACK, GREY, METAL);
    if (s < 0) face(4.42, front, W0, W1, FRAME);
    face(BACK, a0, W0, W1, FRAME);
    for (let i = 0; i < n; i++) {
      const z0 = a0 + i * pitch, z1 = z0 + pitch; pane([[OUT, W0, z0 + 0.03], [OUT, W0, z1 - 0.03], [OUT, W1, z1 - 0.03], [OUT, W1, z0 + 0.03]]);
      face(z0 - 0.03, z0 + 0.03, W0, W1, FRAME); if (i === n - 1) face(z1 - 0.03, z1 + 0.03, W0, W1, FRAME);
      for (const [y, o] of [[W0, 1], [W1, -1]]) quad([[X, y, z0], [X, y, z1], [OUT, y, z1], [OUT, y, z0]], FRAME, PLAIN, [0, o, 0]);
      for (const [z, o] of [[z0 + 0.03, 1], [z1 - 0.03, -1]]) quad([[X, W0, z], [X, W1, z], [OUT, W1, z], [OUT, W0, z]], FRAME, PLAIN, [0, 0, o]);
      // gathered curtain on the pillar, held by a band
      const c = z0 + 0.02, R = [[W1 - 0.02, 0.15], [2.1, 0.13], [1.75, 0.075], [W0 + 0.04, 0.11]].map(([y, w]) => Array.from({ length: 9 }, (_, k) => [X - s * (0.035 + 0.022 * (k % 2)), y, c + (k / 4 - 1) * w])); grid(G, R, [CURTAIN, SOFT], q => [X, q[1], q[2]]); block(G, X - s * 0.045, 1.735, c, 0.035, 0.03, 0.17, CURTAIN, SOFT);
    }
    tube(G, [[X - s * 0.03, W1 - 0.03, BACK + 0.1], [X - s * 0.03, W1 - 0.03, 4.38]], 0.010, ALU, METAL, 5);
    // rack: floor, rounded lip, brackets; panel of lamps and air outlets underneath over every row
    const r0 = X - s * 0.02, r1 = s * 0.66, za = BACK + 0.02, zb = 4.05;
    for (const [P, col, out] of [[[[r0, 2.50], [r1, 2.45]], GREY, [0, -1, 0]], [[[r0, 2.525], [r1, 2.475]], SHELL, [0, 1, 0]], [[[r1, 2.45], [r1 - s * 0.03, 2.50]], WHITE, [-s, -0.4, 0]], [[[r1 - s * 0.03, 2.50], [r1 - s * 0.02, 2.58]], WHITE, [-s, 0.2, 0]]]) for (let z = za; z < zb - 0.01; z += 1.9) { const e = min(zb, z + 1.9), [p, q] = P; quad([[p[0], p[1], z], [p[0], p[1], e], [q[0], q[1], e], [q[0], q[1], z]], col, PLAIN, out); }
    tube(G, [[r1 - s * 0.02, 2.60, za], [r1 - s * 0.02, 2.60, zb]], 0.012, ALU, METAL, 6);
    for (let z = za + 0.4; z < zb; z += 1.39) block(G, r1 - s * 0.012, 2.58, z, 0.02, TOP - 2.58, 0.05, ALU, METAL);
    quad([[r0, 2.45, zb], [r1, 2.45, zb], [r1, TOP, zb], [r0, TOP, zb]], GREY, PLAIN, [0, 0, 1]);
    for (let r = 0, k = wide ? 9 : 11, p = wide ? 1.04 : 0.84; r < k; r++) { const z = (wide ? 3.55 : 3.62) - r * p, x = s * 0.86, y = 2.478 - 0.012; block(G, x, y - 0.012, z, 0.24, 0.02, 0.30, SHELL, PLAIN); for (const q of [-0.05, 0.05]) { lathe(G, [x + q, y - 0.012, z + 0.07], [[0.030, 0], [0.026, -0.014], [0.010, -0.016]], GREY, PLAIN, { n: 8 }); lathe(G, [x + q, y - 0.013, z - 0.07], [[0.022, 0], [0.018, -0.006], [0.001, -0.007]], LIGHT, LAMP, { n: 8 }); } }
    // ceiling edge with a line of light
    for (let z = BACK; z < 4.9; z += 1.72) { const e = min(4.9, z + 1.68); quad([[s * 0.50, TOP - 0.02, z], [s * 0.50, TOP - 0.02, e], [s * 0.60, TOP - 0.035, e], [s * 0.60, TOP - 0.035, z]], LIGHT, LAMP, [0, -1, 0]); }
  });
  for (let z = BACK; z < 5.30; z += 1.8) quad([[-HALF, TOP, z], [HALF, TOP, z], [HALF, TOP, min(5.34, z + 1.8)], [-HALF, TOP, min(5.34, z + 1.8)]], CEIL, PLAIN, [0, -1, 0]);
  for (const z of [2.6, -4.3]) { block(G, 0, TOP - 0.022, z, 0.72, 0.02, 0.62, WHITE, PLAIN); tube(G, [[-0.1, TOP - 0.02, z - 0.16], [-0.09, TOP - 0.06, z - 0.16], [0.09, TOP - 0.06, z - 0.16], [0.1, TOP - 0.02, z - 0.16]], 0.011, RED, PLAIN, 5); }

  // rear: wall, window, shelf
  { const z = BACK, y0 = 1.62, y1 = 2.48, x = 0.80, w = [0, 0, 1]; quad([[-HALF, DECK, z], [HALF, DECK, z], [HALF, y0, z], [-HALF, y0, z]], WALL, PLAIN, w); quad([[-HALF, y1, z], [HALF, y1, z], [HALF, TOP, z], [-HALF, TOP, z]], CEIL, PLAIN, w); both(s => quad([[s * x, y0, z], [s * HALF, y0, z], [s * HALF, y1, z], [s * x, y1, z]], WALL, PLAIN, w)); both(s => quad([[s * x, y0, z], [s * x, y1, z], [s * x, y1, z - 0.3], [s * x, y0, z - 0.3]], FRAME, PLAIN, [-s, 0, 0])); for (const [y, o] of [[y0, 1], [y1, -1]]) quad([[-x, y, z], [x, y, z], [x, y, z - 0.3], [-x, y, z - 0.3]], FRAME, PLAIN, [0, o, 0]); pane([[-x, y0, z - 0.3], [x, y0, z - 0.3], [x, y1, z - 0.3], [-x, y1, z - 0.3]]); }

  // front: raked windscreen, header with the display, dashboard, wheel, driver's seat, rail and screen
  { const zAt = y => 5.80 - 0.50 * max(0, (y - 0.9) / 1.8) ** 1.25, y0 = 0.92, y1 = 2.62, x = 1.06;
    pane([[-x, y0, zAt(y0)], [x, y0, zAt(y0)], [x, 1.8, zAt(1.8)], [-x, 1.8, zAt(1.8)]]); pane([[-x, 1.8, zAt(1.8)], [x, 1.8, zAt(1.8)], [x, y1, zAt(y1)], [-x, y1, zAt(y1)]]);
    both(s => quad([[s * x, y0, zAt(y0)], [s * HALF, y0, zAt(y0) - 0.1], [s * HALF, y1, zAt(y1) - 0.1], [s * x, y1, zAt(y1)]], FRAME, PLAIN, [0, 0, -1]));
    quad([[-HALF, y1, zAt(y1) - 0.02], [HALF, y1, zAt(y1) - 0.02], [HALF, TOP, 5.24], [-HALF, TOP, 5.24]], GREY, PLAIN, [0, 0, -1]); quad([[-HALF, 0, 5.80], [HALF, 0, 5.80], [HALF, y0, 5.80], [-HALF, y0, 5.80]], SHELL, PLAIN, [0, 0, -1]);
    block(G, 0, 2.60, 5.15, 1.42, 0.25, 0.22, GREY, PLAIN); block(G, 0.62, 2.40, 5.36, 0.86, 0.20, 0.02, SHELL, PLAIN);
    // dashboard across the bus, hood and dials before the driver
    pad([[5.42, 0.50], [5.36, 0.86], [5.46, 0.98], [5.78, 0.96], [5.78, 0.50]], -HALF + 0.02, 0.14, 0.02, SHELL, PLAIN); pad([[5.40, 0.50], [5.26, 0.98], [5.32, 1.12], [5.50, 1.16], [5.78, 1.0], [5.78, 0.50]], 0.10, HALF - 0.02, 0.02, SHELL, PLAIN);
    const p = (px, t, d) => [px, 1.0 + 0.11 * t + 0.6 * d, 5.262 + 0.055 * t - 0.8 * d]; quad([p(0.34, 0, 0.006), p(0.90, 0, 0.006), p(0.90, 1, 0.006), p(0.34, 1, 0.006)], FRAME, PLAIN, [0, 0.6, -0.8]); for (const q of [0.50, 0.74]) lathe(G, p(q, 0.5, 0.009), [[0.05, 0], [0.046, -0.004], [0.001, -0.004]], ALU, METAL, { axis: 'z', n: 14 });
    const c = [DRIVER.x, 1.12, 5.10], ax = [0, 0.86, -0.51], at = (a, r, h = 0) => [c[0] + r * cos(a), c[1] + r * sin(a) * 0.51 + ax[1] * h, c[2] + r * sin(a) * 0.86 + ax[2] * h];
    tube(G, Array.from({ length: 25 }, (_, i) => at(i / 24 * 2 * PI, 0.225)), 0.016, FRAME, SOFT, 6); for (const a of [0.5, PI - 0.5, PI * 1.5]) tube(G, [at(a, 0.22), at(a, 0.05, -0.03)], 0.014, FRAME, PLAIN, 5); lathe(G, at(0, 0, -0.05), [[0.07, 0], [0.075, 0.03], [0.05, 0.05]], SHELL, PLAIN, { n: 14 }); tube(G, [at(0, 0, -0.04), [DRIVER.x, 0.60, 5.38]], 0.045, SHELL, PLAIN, 8); for (const px of [0.50, 0.72]) block(G, px, 0.52, 5.30, 0.08, 0.10, 0.03, SHELL, RIB);
    // half wall and rail between the driver and the stairs, screen behind the driver
    block(G, 0.12, 2 * RISE, 4.98, 0.035, 0.62, 0.58, GREY, PLAIN); tube(G, [[0.12, DECK, 4.50], [0.12, 1.86, 4.56], [0.12, 1.30, 5.22], [0.12, 1.20, 5.28]], 0.017, ALU, METAL, 8); block(G, 0.66, DECK, 4.30, 0.98, 0.66, 0.03, GREY, PLAIN); pane([[0.18, 1.54, 4.30], [1.15, 1.54, 4.30], [1.15, 2.40, 4.30], [0.18, 2.40, 4.30]]); tube(G, [[0.17, DECK, 4.30], [0.17, 2.42, 4.30], [1.15, 2.42, 4.30]], 0.015, ALU, METAL, 6);
    // grab rail at the door, screen between the door and the first seat
    tube(G, [[-1.10, 0.75, 4.64], [-1.02, 0.95, 4.64], [-0.62, 1.72, 4.60], [-0.58, DECK, 4.58]], 0.016, ALU, METAL, 7); block(G, -0.88, DECK, 4.30, 0.54, 0.66, 0.03, GREY, PLAIN); tube(G, [[-0.61, DECK, 4.30], [-0.61, 1.62, 4.30], [-1.15, 1.62, 4.30]], 0.015, ALU, METAL, 6);
    quad([[-HALF, 0, 5.42], [-HALF, 2.52, 5.42], [-HALF, 2.52, 5.80], [-HALF, 0, 5.80]], FRAME, PLAIN, [1, 0, 0]);
    // card reader on the half wall
    block(G, 0.09, 1.28, 4.86, 0.10, 0.26, 0.17, SHELL, PLAIN); sign([0.036, 1.41, 4.86], [0, 0, 0.07], [0, 0.085, 0], [0, 0, 256, 312]);
  }

  // seats: cushion, reclined back, head rest with a white cover, arms, foot rest; a wide seat also has a leg rest
  function seat({ x, y, z, w }, col, crewSeat = false) {
    const a = x - w / 2, b = x + w / 2, Y = y + 0.34, k = 0.16;
    pad([[z - 0.20, Y], [z + 0.24, Y + 0.015], [z + 0.275, Y + 0.075], [z + 0.24, Y + 0.12], [z - 0.20, Y + 0.095]], a + 0.03, b - 0.03, 0.02, col);
    const back = (h, f) => [z - 0.20 - k * h + f, Y + h]; pad([back(0.06, 0.05), back(0.24, 0.075), back(0.50, 0.05), back(0.60, 0.06), back(0.80, 0.055), back(0.86, 0.01), back(0.84, -0.055), back(0.5, -0.06), back(0.06, -0.05)], a + 0.03, b - 0.03, 0.03, col);
    if (!crewSeat) { quad([[a + 0.07, back(0.62, 0.066)[1], back(0.62, 0.066)[0]], [b - 0.07, back(0.62, 0.066)[1], back(0.62, 0.066)[0]], [b - 0.07, back(0.835, 0.06)[1], back(0.835, 0.06)[0]], [a + 0.07, back(0.835, 0.06)[1], back(0.835, 0.06)[0]]], WHITE, SOFT, [0, 0.2, 1]);
      // back shell with the net and grip for the person behind
      quad([[a + 0.05, Y + 0.10, back(0.10, -0.062)[0]], [b - 0.05, Y + 0.10, back(0.10, -0.062)[0]], [b - 0.05, Y + 0.42, back(0.42, -0.066)[0]], [a + 0.05, Y + 0.42, back(0.42, -0.066)[0]]], SHELL, PLAIN, [0, 0, -1]); block(G, x, Y + 0.70, back(0.70, -0.075)[0], w - 0.16, 0.03, 0.03, SHELL, PLAIN); }
    for (const e of [a + 0.02, b - 0.02]) { block(G, e, Y + 0.19, z + 0.02, 0.05, 0.045, 0.36, SHELL, SOFT); block(G, e, y, z - 0.02, 0.03, 0.53, 0.05, GREY, METAL); }
    block(G, x, y + 0.02, z - 0.04, w - 0.06, 0.05, 0.05, GREY, METAL); if (wide && !crewSeat) pad([[z + 0.27, Y + 0.06], [z + 0.30, Y + 0.06], [z + 0.36, Y - 0.20], [z + 0.32, Y - 0.20]], a + 0.05, b - 0.05, 0.01, col);
    block(G, b - 0.045, Y + 0.10, z - 0.13, 0.03, 0.05, 0.05, RED, PLAIN);
  }
  for (const s of SEATS) seat(s, wide ? LEATHER : CLOTH);
  seat({ ...DRIVER, w: 0.52 }, SHELL, true);

  // notices: belt sign on the header, the two boards on the screens, emergency hammers and extinguisher
  sign([-0.88, 1.38, 4.283], [-0.24, 0, 0], [0, 0.082, 0], [0, 528, 500, 170]); sign([0.66, 1.36, 4.283], [-0.30, 0, 0], [0, 0.138, 0], [0, 790, 500, 230]);
  both(s => { for (const z of [-3.1, 1.05]) block(G, s * (HALF - 0.02), W1 - 0.10, z + 0.45, 0.03, 0.05, 0.16, RED, PLAIN); for (const z of [2.9, -0.8, -4.3]) sign([s * (0.66 + 0.004) - s * 0.012, 2.545, z], [0, 0, s * 0.30], [0, 0.033, 0], [512, 528, 500, 55]); });
  lathe(G, [-1.0, DECK, 4.18], [[0.06, 0], [0.062, 0.02], [0.062, 0.34], [0.03, 0.40], [0.02, 0.45]], RED, PLAIN, { n: 12 });
  return { G, glass, signs };
}

function drawSigns(c) {
  const F = (n, w = 700) => { c.font = `${w} ${n}px "Pretendard","Noto Sans KR",sans-serif`; };
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, text = (t, x, y, col, most) => { c.fillStyle = col; c.fillText(t, x, y, most); };
  c.textBaseline = 'middle'; c.textAlign = 'center';
  box(0, 0, 256, 312, '#15181d'); box(18, 18, 220, 150, '#0a3f7d'); F(30); text('승차권을', 128, 70, '#fff'); text('대 주세요', 128, 112, '#fff'); c.strokeStyle = '#8fd0ff'; c.lineWidth = 9; for (const r of [22, 42, 62]) { c.beginPath(); c.arc(100, 238, r, -.8, .8); c.stroke(); } box(56, 212, 34, 52, '#8fd0ff');
  box(0, 528, 500, 170, '#f4f4ef'); F(40, 800); text('안전벨트를 매 주세요', 250, 584, '#a3201a', 460); F(25, 600); text('전 좌석 안전벨트 착용', 250, 642, '#333', 460);
  box(512, 528, 500, 55, '#e9e6da'); F(27, 700); text('짐은 선반 안쪽에 넣어 주세요', 762, 557, '#3a3a3a', 480);
  box(0, 790, 500, 230, '#fff'); box(0, 790, 500, 50, '#33506e'); F(30, 800); text('승객 안내', 250, 816, '#fff'); F(24, 600); ['운전 중 기사에게 말을 걸지 마세요', '차 안에서는 담배를 피울 수 없습니다', '비상시 망치로 창을 깨고 탈출하세요'].forEach((t, i) => text(t, 250, 874 + i * 50, '#333', 470));
}
