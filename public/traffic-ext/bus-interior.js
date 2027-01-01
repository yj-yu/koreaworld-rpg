// Inside of the city bus: one drawing of floor, walls, seats, poles and fittings, and the plan a passenger walks and sits by.
// Axes of the bus model (scripts/lib/fleet-bake/buses.js shuttle): +z front, +x left (driver), y from the low floor, 0.40 m above the road.
// Windows, doors and wheels sit where the outside of the bus has them. The arrangement (single seats in front, a wheelchair bay opposite the
// rear door, two steps up to paired seats and a bench of five at the back) was compared by eye with photographs of Korean low floor buses on
// Wikimedia Commons; exact sizes are estimates. No maker, operator or real advertisement is copied.
import { kit, poly, block, lathe, grid } from './boat-geometry.js';
const { min, max, abs, hypot, PI, sin, cos } = Math;

export const FLOOR = 0.40, HALF = 1.165, FRONT = 5.27, BACK = -5.30, TOP = 2.34, REAR = 0.40; // REAR: aisle height behind the two steps
export const DOORS = [{ z0: 3.895, z1: 4.667, id: 'front' }, { z0: -0.685, z1: 0.382, id: 'rear' }];
const POD = 0.55, HEAD = 2.10, W0 = 0.98, W1 = 2.02, STEP1 = -1.05, STEP2 = -1.35;

// Every seat: x, z of the hips, y where the feet stand. All face forward.
const ROWS = [-1.85, -2.65, -3.45], BENCH = -4.66;
export const SEATS = [
  ...[1, -1].map(s => ({ x: s * 0.84, z: 2.98, y: 0.5, kind: 'high' })),
  ...[2.05, 1.25].flatMap(z => [1, -1].map(s => ({ x: s * 0.86, z, y: 0, kind: 'priority' }))),
  ...ROWS.flatMap(z => [0.93, 0.48, -0.48, -0.93].map(x => ({ x, z, y: POD, kind: 'pair' }))),
  ...[0.92, 0.46, 0, -0.46, -0.92].map(x => ({ x, z: BENCH, y: POD, kind: 'bench' })),
].map((s, i) => ({ ...s, i }));
export const DRIVER = { x: 0.62, z: 4.02, y: 0.22 };
// upright poles, x and z
const POLES = [[0.46, 2.42], [-0.46, 2.42], [0.50, 0.80], [-0.50, 0.80], [-0.72, 0.50], [-0.72, -0.80], [0.50, -0.95], [-0.42, 3.78]];

// Where the middle of a walking person may be: [x0, x1, z0, z1]. The areas overlap, so one leads into the next.
const AREAS = [
  [-0.95, -0.02, 3.98, 4.62],   // inside the front door
  [-0.38, 0.0, 2.3, 4.7],       // past the driver
  [-0.36, 0.36, 2.3, 3.55],     // between the wheel boxes
  [-0.38, 0.38, -1.0, 2.6],     // low floor
  [-0.95, 0.38, -0.58, 0.28],   // inside the rear door
  [-0.38, 0.86, -0.72, 0.62],   // wheelchair bay
  [-0.09, 0.09, -4.05, -0.9],   // up the steps between the paired seats
];
const floorOf = (x, z) => z > STEP1 ? 0 : z > STEP2 ? REAR / 2 : REAR;
/** How a passenger moves inside one kind of bus: AREAS where the middle of a person may be, seats, doors, the height of the floor. mid: middle of the aisle */
export function busPlan({ SEATS, AREAS, DOORS, floorAt, mid = 0, thin = 0.09 }) {
  const free = (x, z) => AREAS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
  return { SEATS, DOORS, floorAt, free,
    /** One step of a walk from p {x, z} by dx, dz: slides along what is in the way and is led into the narrow aisle. */
    walk(p, dx, dz) {
      const n = max(1, Math.ceil(hypot(dx, dz) / 0.05));
      for (let i = 0; i < n; i++) {
        const x = p.x + dx / n, z = p.z + dz / n, in1 = p.x - Math.sign(p.x - mid) * min(0.02, abs(p.x - mid));
        if (free(x, z)) { p.x = x; p.z = z; continue; }
        if (free(p.x, z)) p.z = z; else if (free(x, p.z)) p.x = x;
        else if (abs(dz) > abs(dx) && free(in1, p.z)) p.x = in1;
        if (abs(dz) > abs(dx) && p.z === z - dz / n && abs(p.x - mid) > thin && free(p.x - Math.sign(p.x - mid) * 0.02, p.z)) p.x -= Math.sign(p.x - mid) * 0.02;
      }
      return p;
    },
    /** The place in the aisle nearest to a seat, for getting up. */
    standBy(s) {
      let best = null, least = 1e9;
      for (const [a, b, c, d] of AREAS) {
        const x = max(a, min(b, s.x)), z = max(c, min(d, s.z + 0.05)), e = hypot(x - s.x, z - s.z);
        if (e < least) { least = e; best = { x, z }; }
      }
      return best;
    },
    /** Door a person at x, z stands at, or null. */
    doorAt: (x, z) => DOORS.find(d => x < -0.6 && z > d.z0 - 0.05 && z < d.z1 + 0.05) || null,
    /**
     * The free seat the player means: the one closest to the middle of the view among those within reach. eye and look are in bus axes.
     * With none in view the seat right beside the player is taken.
     */
    aimSeat(eye, look, busy = () => false) {
      let best = null, least = 0.62, near = null, beside = 0.95;
      for (const s of SEATS) {
        const dx = s.x - eye.x, dy = s.y + 0.55 - eye.y, dz = s.z - eye.z, flat = hypot(dx, dz), l = hypot(flat, dy);
        if (flat > 2.1 || busy(s)) continue;
        const angle = Math.acos(max(-1, min(1, (dx * look.x + dy * look.y + dz * look.z) / l))), score = angle + 0.07 * flat;
        if (score < least) { least = score; best = s; }
        if (flat < beside) { beside = flat; near = s; }
      }
      return best || near;
    },
  };
}
// places to stand: against the padded wall of the wheelchair bay, looking out
export const STANDS = [[0.74, 0.46], [0.74, 0.06], [0.74, -0.34], [0.74, -0.66]];
const FZ = (DOORS[0].z0 + DOORS[0].z1) / 2, RZ = (DOORS[1].z0 + DOORS[1].z1) / 2;
/** Everything ./bus-cabin.js asks of the city bus. ./coach-interior.js has the same for the coach. */
export const CITY = { ...busPlan({ SEATS, AREAS, DOORS, floorAt: floorOf }), AREAS, STANDS, DRIVER, HALF, FLOOR, start: { x: -0.2, z: 4.2 }, aisle: 0,
  enter: [[-0.7, FZ], [-0.2, FZ - 0.12], [0, 3.3]], leave: [[0, RZ], [-0.62, RZ], [-HALF - 0.3, RZ]], led: [0.62, 2.075, 2.23, 4.945], build: () => busInterior(),
  // folding leaves, t 0 shut .. 1 open: [x, y, z, turn, height, width in halves of a metre]
  leaves: DOORS.flatMap(d => [[d.z0, 0, 1], [d.z1, PI, -1]].map(([z, base, s]) => t => [-HALF - 0.028, 0.01, z, base + s * t * PI / 2 * 0.97, 1, (d.z1 - d.z0) / 2])) };
export const { free, walk, standBy, doorAt, aimSeat, floorAt } = CITY;

// ---- drawing ----
// surface = [roughness, kind]: 0 plain, 1 floor sheet, 2 metal, 3 lamp, 4 ribbed plastic
const PLAIN = [0.62, 0], SOFT = [0.8, 0], SHEET = [0.86, 1], METAL = [0.34, 2], LAMP = [0.3, 3], RIB = [0.7, 4];
const WALL = [0.60, 0.575, 0.52], CEIL = [0.50, 0.51, 0.51], FRAME = [0.034, 0.036, 0.040], DARK = [0.062, 0.065, 0.072], GREY = [0.20, 0.21, 0.225], SHELL = [0.095, 0.10, 0.11], LIME = [0.46, 0.55, 0.075],
  ORANGE = [0.80, 0.235, 0.02], BLUE = [0.028, 0.05, 0.22], YELLOW = [0.80, 0.50, 0.02], RED = [0.55, 0.012, 0.012], ALU = [0.46, 0.48, 0.49], WHITE = [0.82, 0.83, 0.82], FLOORC = [0.135, 0.14, 0.147];
export const SIGNS = 1024; // side of the picture sheet the signs are cut from

// Round bar with bent corners: hand rails, straps and seat handles are seen from close by, so it has more sides than the bars on the boats.
export function tube(G, P, r, col, m, n = 8) {
  const Q = [P[0]], mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), len = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let k = 1; k + 1 < P.length; k++) {
    const a = mix(P[k], P[k - 1], min(0.45, 0.05 / len(P[k], P[k - 1]))), b = mix(P[k], P[k + 1], min(0.45, 0.05 / len(P[k], P[k + 1])));
    for (const t of P.length > 12 ? [0.5] : [0, 0.5, 1]) Q.push(mix(mix(a, P[k], t), mix(P[k], b, t), t));
  }
  Q.push(P[P.length - 1]);
  const mids = [], unit = v => { const l = hypot(...v) || 1; return v.map(e => e / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let u = null;
  const R = Q.map((p, k) => {
    const a = Q[max(k - 1, 0)], b = Q[min(k + 1, Q.length - 1)], t = unit(b.map((v, e) => v - a[e]));
    // the ring is carried along the bar, so it does not twist at a bend
    if (!u) u = unit(cross(t, abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); else { const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = unit(u.map((v, e) => v - t[e] * d)); }
    const w = cross(t, u); mids.push(p);
    return Array.from({ length: n }, (_, i) => { const c = i / n * 2 * PI; return p.map((v, e) => v + (u[e] * cos(c) + w[e] * sin(c)) * r); });
  });
  grid(G, R, [col, m], q => { let best = mids[0], d = 1e9; for (let k = 0; k + 1 < mids.length; k++) { const a = mids[k], b = mids[k + 1], l = len(a, b) || 1, t = max(0, min(1, a.reduce((h, v, e) => h + (q[e] - v) * (b[e] - v), 0) / (l * l))), c = mix(a, b, t), g = len(q, c); if (g < d) { d = g; best = c; } } return best; }, { loop: true });
}

export function busInterior() {
  const G = kit(0), glass = [], signs = { p: [], uv: [], n: [] };
  const both = f => { f(1); f(-1); };
  const quad = (P, col, m, out) => poly(G, P, col, m, out);
  // upholstered shape: a closed outline in z and y drawn across the bus, with the edges drawn in
  function pad(P, x0, x1, inset, col, m = SOFT) {
    const cz = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
    const ring = (x, d) => P.map(([z, y]) => { const l = hypot(z - cz, y - cy) || 1, k = 1 - d / l; return [x, cy + (y - cy) * k, cz + (z - cz) * k]; });
    const R = [ring(x0, inset), ring(x0 + inset * 0.7, 0), ring(x1 - inset * 0.7, 0), ring(x1, inset)];
    grid(G, R, [col, m], q => [q[0], cy, cz], { loop: true }); quad(R[0], col, m, [-1, 0, 0]); quad(R[3], col, m, [1, 0, 0]);
  }
  const pane = P => { for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...P[j]); };
  /** picture from the sheet: middle c, half axes u (reading direction) and v (up), box in pixels */
  function sign(c, u, v, [sx, sy, sw, sh]) {
    const at = (a, b) => [0, 1, 2].map(k => c[k] + u[k] * a + v[k] * b), P = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], T = [[sx, sy + sh], [sx + sw, sy + sh], [sx + sw, sy], [sx, sy]];
    for (const j of [0, 1, 2, 0, 2, 3]) { signs.p.push(...P[j]); signs.uv.push(T[j][0] / SIGNS, 1 - T[j][1] / SIGNS); }
  }

  // floor, steps, seat platforms
  const flat = (x0, x1, z0, z1, y, col = FLOORC, m = SHEET) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col, m, [0, 1, 0]);
  const riser = (x0, x1, y0, y1, z, col = DARK) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, RIB, [0, 0, 1]);
  const AISLE = 0.25;
  for (let z = STEP1; z < FRONT - 0.01; z += 0.8) for (const [a, b] of [[-HALF, 0], [0, HALF]]) flat(a, b, z, min(FRONT, z + 0.8), 0);
  flat(-HALF, HALF, STEP2, STEP1, REAR / 2); for (let z = BACK; z < STEP2 - 0.01; z += 0.79) flat(-AISLE, AISLE, z, min(STEP2, z + 0.79), REAR);
  riser(-HALF, HALF, 0, REAR / 2, STEP1); riser(-HALF, HALF, REAR / 2, REAR, STEP2);
  for (const [y, z] of [[REAR / 2, STEP1], [REAR, STEP2]]) block(G, 0, y - 0.012, z + 0.004, z === STEP1 ? 2 * HALF : 0.5, 0.018, 0.05, YELLOW, RIB);
  both(s => {
    const x0 = min(s * AISLE, s * HALF), x1 = max(s * AISLE, s * HALF);
    for (let z = BENCH - 0.7; z < STEP2 - 0.01; z += 0.8) flat(x0, x1, max(BACK, z), min(STEP2, z + 0.8), POD);
    riser(x0, x1, REAR, POD, STEP2); quad([[s * AISLE, REAR, BACK], [s * AISLE, REAR, STEP2], [s * AISLE, POD, STEP2], [s * AISLE, POD, BACK]], DARK, RIB, [-s, 0, 0]);
    block(G, s * (AISLE + 0.015), POD - 0.01, (BENCH + STEP2) / 2, 0.03, 0.016, STEP2 - BENCH, YELLOW, RIB);
  });
  // bench platform closes the aisle at the back
  quad([[-AISLE, REAR, BENCH + 0.42], [AISLE, REAR, BENCH + 0.42], [AISLE, POD, BENCH + 0.42], [-AISLE, POD, BENCH + 0.42]], DARK, RIB, [0, 0, 1]); flat(-AISLE, AISLE, BACK, BENCH + 0.42, POD);
  // wheel boxes: seats stand on the front ones, the rear ones are under the platform
  both(s => {
    const x = s * (HALF + 0.60) / 2, w = HALF - 0.60;
    block(G, x, 0, 2.94, w, 0.63, 0.68, SHELL, RIB); block(G, x, 0, 3.47, w, 0.50, 0.42, SHELL, RIB); block(G, x, 0.50, 3.675, w, 0.02, 0.03, YELLOW, RIB); block(G, x, 0, 2.52, w, 0.25, 0.16, SHELL, RIB); block(G, x, 0.252, 2.45, w, 0.008, 0.03, YELLOW, RIB);
  });
  // non slip plates and yellow edges at the doors, wheelchair marks, floor hatches and anchor plates
  for (const d of DOORS) { const m = (d.z0 + d.z1) / 2, w = d.z1 - d.z0; block(G, -HALF + 0.03, 0.001, m, 0.10, 0.006, w, YELLOW, RIB); block(G, -HALF + 0.24, 0.001, m, 0.30, 0.004, w - 0.04, GREY, RIB); }
  { const z = -0.15; for (const [x, a, b] of [[-0.26, 0.05, 0.9], [-0.70, 0.05, 0.9]]) block(G, x, 0.001, z, a, 0.004, b, YELLOW, RIB); for (const q of [-0.44, 0.44]) block(G, -0.48, 0.001, z + q, 0.45, 0.004, 0.07, YELLOW, RIB); }
  for (const [x, z] of [[0.42, 0.45], [0.42, -0.55], [0.95, 0.45], [0.95, -0.55]]) lathe(G, [x, 0.001, z], [[0.055, 0], [0.05, 0.006]], ALU, METAL, { n: 14 });
  for (const z of [1.7, -0.95 + 4.2]) { block(G, 0, 0.001, z, 0.5, 0.003, 0.5, GREY, SHEET); }

  // side walls. Openings of the windows as on the outside, a frame in dark rubber and a sliding upper half
  both(s => {
    const X = s * HALF, OUT = s * (HALF + 0.062), inn = [-s, 0, 0], gaps = s < 0 ? DOORS : [];
    const face = (z0, z1, y0, y1, col, m = PLAIN) => { for (let z = z0; z < z1 - 1e-6;) { const e = min(z1, z + 1.3); quad([[X, y0, z], [X, y0, e], [X, y1, e], [X, y1, z]], col, m, inn); z = e; } };
    const spans = s > 0 ? [[BACK, FRONT]] : [[BACK, DOORS[1].z0], [DOORS[1].z1, DOORS[0].z0], [DOORS[0].z1, FRONT]];
    const glassSpans = s > 0 ? [[-5.1975, 5.1975, 8]] : [[-5.1975, -0.715, 3], [0.412, 3.865, 3], [4.697, 5.1975, 1]];
    for (const [a, b] of spans) {
      face(a, b, 0, W0, WALL); face(a, b, W1, HEAD, FRAME);
      if (b - a > 1) { block(G, X - s * 0.012, 0.0, (max(a, STEP1) + b) / 2, 0.024, 0.13, b - max(a, STEP1) - 0.02, ALU, METAL); block(G, X - s * 0.01, W0 - 0.045, (a + b) / 2, 0.03, 0.045, b - a, FRAME, PLAIN); }
      // joints of the wall panels
      for (let z = Math.ceil(a / 1.3) * 1.3; z < b - 0.1; z += 1.3) if (z > a + 0.1) block(G, X - s * 0.003, 0.14, z, 0.006, W0 - 0.2, 0.014, GREY, PLAIN);
    }
    glassSpans.forEach(([a, b, n], q) => {
      const pitch = (b - a) / n, edge = spans[q];
      const solid = (z0, z1) => { if (z1 - z0 > 0.004) { quad([[X, W0, z0], [X, W0, z1], [X, W1, z1], [X, W1, z0]], FRAME, PLAIN, inn); } };
      solid(edge[0], a + 0.035); solid(b - 0.035, edge[1]);
      for (let i = 0; i < n; i++) {
        const z0 = a + i * pitch + 0.035, z1 = a + (i + 1) * pitch - 0.035; if (i) solid(z0 - 0.07, z0);
        for (const [z, o] of [[z0, 1], [z1, -1]]) quad([[X, W0, z], [X, W1, z], [OUT, W1, z], [OUT, W0, z]], FRAME, PLAIN, [0, 0, o]);
        for (const [y, o] of [[W0, 1], [W1, -1]]) quad([[X, y, z0], [X, y, z1], [OUT, y, z1], [OUT, y, z0]], FRAME, PLAIN, [0, o, 0]);
        pane([[OUT, W0, z0], [OUT, W0, z1], [OUT, W1, z1], [OUT, W1, z0]]);
        if (pitch > 0.9) { // sliding panes above a bar, with their catches
          const y = W0 + (W1 - W0) * 0.62, m = (z0 + z1) / 2; block(G, OUT - s * 0.012, y - 0.014, m, 0.022, 0.028, z1 - z0, FRAME, PLAIN); block(G, OUT - s * 0.014, y, m, 0.022, W1 - y, 0.03, FRAME, PLAIN); block(G, OUT - s * 0.028, y + 0.12, m + 0.05, 0.012, 0.07, 0.022, GREY, PLAIN);
          // folded roller blind above the window
          block(G, X - s * 0.022, W1 + 0.005, m, 0.045, 0.05, z1 - z0 + 0.03, GREY, PLAIN);
        }
      }
    });
    for (const d of gaps) { // door frame: posts and the reveal to the outside
      for (const [z, o] of [[d.z0, 1], [d.z1, -1]]) { quad([[X, 0, z], [X, HEAD, z], [OUT, HEAD, z], [OUT, 0, z]], FRAME, PLAIN, [0, 0, o]); block(G, X - s * 0.02, 0, z - o * 0.02, 0.05, HEAD, 0.05, FRAME, PLAIN); }
      quad([[X, 0, d.z0], [X, 0, d.z1], [OUT, 0, d.z1], [OUT, 0, d.z0]], ALU, METAL, [0, 1, 0]);
    }
    // cove above the windows with air outlets, a lamp channel and the ceiling edge
    const line = [[HALF, HEAD], [1.06, 2.135], [0.80, 2.262], [0.62, 2.318], [0.60, TOP]];
    for (let k = 0; k + 1 < line.length; k++) for (let z = BACK; z < FRONT - 0.01; z += 2.65) { const [a, b] = [line[k], line[k + 1]], e = min(FRONT, z + 2.65); quad([[s * a[0], a[1], z], [s * a[0], a[1], e], [s * b[0], b[1], e], [s * b[0], b[1], z]], k === 0 ? GREY : CEIL, PLAIN, [-s, -0.6, 0]); }
    const slope = (t, d) => [s * (1.06 - 0.26 * t - 0.44 * d), 2.135 + 0.127 * t - 0.9 * d];
    for (let i = 0; i < 9; i++) { const z = -4.7 + i * 1.12, P = (t, w, d) => { const [x, y] = slope(t, d); return [x, y, z + w]; };
      quad([P(0.2, -0.13, 0.004), P(0.2, 0.13, 0.004), P(0.72, 0.13, 0.004), P(0.72, -0.13, 0.004)], SHELL, PLAIN, [-s * 0.4, -1, 0]);
      for (let j = 0; j < 4; j++) { const t = 0.28 + j * 0.11; quad([P(t, -0.11, 0.009), P(t, 0.11, 0.009), P(t + 0.05, 0.11, 0.009), P(t + 0.05, -0.11, 0.009)], GREY, PLAIN, [-s * 0.4, -1, 0]); }
    }
    for (let z = BACK + 0.25; z < FRONT - 0.5; z += 1.3) { quad([[s * 0.50, TOP - 0.012, z], [s * 0.50, TOP - 0.012, z + 1.2], [s * 0.59, TOP - 0.02, z + 1.2], [s * 0.59, TOP - 0.02, z]], WHITE, LAMP, [0, -1, 0]); for (const e of [z - 0.05, z + 1.2]) block(G, s * 0.545, TOP - 0.03, e + 0.025, 0.11, 0.03, 0.05, GREY, PLAIN); }
    block(G, s * 0.485, TOP - 0.028, 0, 0.02, 0.03, FRONT - BACK, ALU, METAL); block(G, s * 0.602, TOP - 0.028, 0, 0.012, 0.03, FRONT - BACK, ALU, METAL);
  });
  // ceiling, two roof hatches with a red handle, return air grilles
  for (let z = BACK; z < FRONT - 0.01; z += 2.65) quad([[-0.6, TOP, z], [0.6, TOP, z], [0.6, TOP, min(FRONT, z + 2.65)], [-0.6, TOP, min(FRONT, z + 2.65)]], CEIL, PLAIN, [0, -1, 0]);
  for (const z of [2.75, -3.1]) { block(G, 0, TOP - 0.022, z, 0.74, 0.02, 0.62, WHITE, PLAIN); quad([[-0.31, TOP - 0.024, z - 0.25], [0.31, TOP - 0.024, z - 0.25], [0.31, TOP - 0.024, z + 0.25], [-0.31, TOP - 0.024, z + 0.25]], CEIL, PLAIN, [0, -1, 0]); tube(G, [[-0.1, TOP - 0.02, z - 0.16], [-0.09, TOP - 0.06, z - 0.16], [0.09, TOP - 0.06, z - 0.16], [0.1, TOP - 0.02, z - 0.16]], 0.011, RED, PLAIN, 5); }
  for (const z of [0.9, -0.9]) { quad([[-0.24, TOP - 0.006, z - 0.33], [0.24, TOP - 0.006, z - 0.33], [0.24, TOP - 0.006, z + 0.33], [-0.24, TOP - 0.006, z + 0.33]], SHELL, PLAIN, [0, -1, 0]); for (let i = 0; i < 12; i++) block(G, 0, TOP - 0.014, z - 0.3 + i * 0.054, 0.46, 0.01, 0.026, GREY, PLAIN); }

  // front: windscreen, dashboard wall, header with the display box
  {
    const z = FRONT, y0 = 0.89, x = 0.93;
    quad([[-HALF, 0, z], [HALF, 0, z], [HALF, y0, z], [-HALF, y0, z]], SHELL, PLAIN, [0, 0, -1]); quad([[-HALF, HEAD - 0.06, z], [HALF, HEAD - 0.06, z], [HALF, TOP, z], [-HALF, TOP, z]], GREY, PLAIN, [0, 0, -1]);
    both(s => { quad([[s * x, y0, z], [s * HALF, y0, z], [s * HALF, HEAD, z], [s * x, HEAD, z]], FRAME, PLAIN, [0, 0, -1]); quad([[s * x, y0, z], [s * x, HEAD, z], [s * x, HEAD, z + 0.11], [s * x, y0, z + 0.17]], FRAME, PLAIN, [-s, 0, 0]); });
    quad([[-x, y0, z], [x, y0, z], [x, y0, z + 0.17], [-x, y0, z + 0.17]], SHELL, PLAIN, [0, 1, 0]); pane([[-x, y0, z + 0.17], [x, y0, z + 0.17], [x, HEAD, z + 0.11], [-x, HEAD, z + 0.11]]);
    block(G, 0, 2.02, 5.10, 1.5, 0.27, 0.30, GREY, PLAIN); block(G, 0.66, 1.90, 5.16, 0.78, 0.13, 0.03, SHELL, PLAIN); // display box, sun shade of the driver
    // dashboard: instrument hood before the driver, tray and ticket machine towards the door
    pad([[4.72, 0.62], [4.70, 0.72], [4.80, 0.86], [4.98, 0.96], [5.24, 0.94], [5.24, 0.5], [4.86, 0.5]], 0.12, 1.12, 0.02, SHELL, PLAIN); pad([[4.86, 0.2], [4.86, 0.66], [4.95, 0.74], [5.24, 0.78], [5.24, 0.2]], -0.86, 0.12, 0.015, SHELL, PLAIN);
    block(G, 0.62, 0, 5.0, 0.98, 0.5, 0.46, SHELL, PLAIN);
    const dash = (px, t, d) => [px, 0.86 + 0.10 * t + 0.87 * d, 4.80 + 0.18 * t - 0.49 * d], plate = (px, t, w, h, d, col, m = PLAIN) => quad([dash(px - w, t - h, d), dash(px + w, t - h, d), dash(px + w, t + h, d), dash(px - w, t + h, d)], col, m, [0, 0.87, -0.49]);
    plate(0.62, 0.5, 0.30, 0.46, 0.004, FRAME); for (const px of [0.50, 0.74]) lathe(G, dash(px, 0.5, 0.006), [[0.075, 0], [0.075, 0.006], [0.066, 0.007]], ALU, METAL, { n: 18 }); for (let i = 0; i < 8; i++) plate(0.33 - (i % 2) * 0.05, 0.12 + (i >> 1) * 0.24, 0.018, 0.08, 0.006, i === 3 ? RED : GREY); for (let i = 0; i < 6; i++) plate(0.97, 0.05 + i * 0.17, 0.05, 0.06, 0.006, i % 3 ? GREY : ALU);
    // steering wheel, column, pedals
    const c = [0.62, 0.90, 4.58], ax = [0, 0.86, -0.51], at = (a, r, h = 0) => [c[0] + r * cos(a), c[1] + r * sin(a) * 0.51 + ax[1] * h, c[2] + r * sin(a) * 0.86 + ax[2] * h];
    tube(G, Array.from({ length: 25 }, (_, i) => at(i / 24 * 2 * PI, 0.225)), 0.016, FRAME, SOFT, 6); for (const a of [0.5, PI - 0.5, PI * 1.5]) tube(G, [at(a, 0.22), at(a, 0.05, -0.03)], 0.014, FRAME, PLAIN, 5); lathe(G, at(0, 0, -0.05), [[0.07, 0], [0.075, 0.03], [0.05, 0.05]], SHELL, PLAIN, { n: 14 }); tube(G, [at(0, 0, -0.04), [0.62, 0.30, 4.86]], 0.045, SHELL, PLAIN, 8);
    for (const px of [0.50, 0.72]) block(G, px, 0.26, 4.72, 0.08, 0.10, 0.03, SHELL, RIB);
    // fare machine and card reader by the front door
    block(G, -0.20, 0, 4.92, 0.30, 0.98, 0.26, ALU, METAL); block(G, -0.20, 0.98, 4.92, 0.26, 0.05, 0.22, SHELL, PLAIN); block(G, -0.20, 1.03, 4.90, 0.18, 0.015, 0.12, FRAME, PLAIN);
    // round mirror to watch the rear door
    tube(G, [[-0.86, 2.06, 4.9], [-0.80, 1.98, 4.82]], 0.012, FRAME, PLAIN, 5); lathe(G, [-0.80, 1.90, 4.80], [[0.001, -0.032], [0.10, -0.02], [0.13, 0]], ALU, [0.08, 2], { axis: 'z', n: 18, sharp: false }); lathe(G, [-0.80, 1.90, 4.80], [[0.132, -0.004], [0.10, 0.03], [0.001, 0.045]], FRAME, PLAIN, { axis: 'z', n: 18, sharp: false });
  }
  // driver: raised floor, seat, half door and a screen behind the seat
  block(G, 0.64, 0, 4.22, 1.04, DRIVER.y, 1.0, SHELL, RIB); block(G, 0.12, 0, 4.26, 0.035, 0.98, 0.90, GREY, PLAIN); tube(G, [[0.12, 1.0, 3.80], [0.12, 1.0, 4.70]], 0.017, LIME, PLAIN, 8);
  block(G, 0.64, 0, 3.74, 1.04, 1.05, 0.035, GREY, PLAIN); tube(G, [[0.12, 0, 3.74], [0.12, TOP, 3.74]], 0.019, LIME, PLAIN, 8); tube(G, [[0.12, 1.95, 3.74], [1.15, 1.95, 3.74]], 0.015, LIME, PLAIN, 6); pane([[0.14, 1.05, 3.74], [1.15, 1.05, 3.74], [1.15, 1.93, 3.74], [0.14, 1.93, 3.74]]); pane([[0.12, 1.02, 3.80], [0.12, 1.02, 4.45], [0.12, 1.62, 4.45], [0.12, 1.62, 3.80]]);
  function seat({ x, y, z }, w, col, { high = false, leg = 'wall', handle = true, belt = false } = {}) {
    const a = x - w / 2, b = x + w / 2, Y = y + 0.36;
    pad([[z - 0.21, Y], [z + 0.19, Y + 0.01], [z + 0.235, Y + 0.045], [z + 0.215, Y + 0.092], [z + 0.12, Y + 0.098], [z - 0.21, Y + 0.075]], a + 0.012, b - 0.012, 0.018, col);
    pad([[z - 0.17, Y + 0.06], [z - 0.145, Y + 0.24], [z - 0.175, Y + 0.44], [z - 0.215, Y + 0.64], [z - 0.255, Y + 0.67], [z - 0.265, Y + 0.6], [z - 0.215, Y + 0.3], [z - 0.215, Y + 0.05]], a + 0.018, b - 0.018, 0.022, col);
    pad([[z - 0.215, Y - 0.02], [z - 0.215, Y + 0.3], [z - 0.258, Y + 0.6], [z - 0.262, Y + 0.7], [z - 0.292, Y + 0.7], [z - 0.292, Y + 0.6], [z - 0.262, Y + 0.3], [z - 0.262, Y - 0.02]], a, b, 0.012, SHELL, PLAIN);
    block(G, x, Y - 0.03, z, w - 0.03, 0.035, 0.42, SHELL, PLAIN);
    if (handle) tube(G, [[a + 0.045, Y + 0.66, z - 0.277], [a + 0.045, Y + 0.765, z - 0.285], [b - 0.045, Y + 0.765, z - 0.285], [b - 0.045, Y + 0.66, z - 0.277]], 0.011, FRAME, PLAIN, 7);
    if (leg === 'post') { block(G, x, y, z - 0.02, 0.09, 0.33, 0.24, SHELL, PLAIN); block(G, x, y, z - 0.02, 0.24, 0.012, 0.34, SHELL, PLAIN); } else if (leg === 'box') block(G, x, y, z - 0.02, w - 0.08, 0.33, 0.30, SHELL, RIB);
    if (belt) block(G, a + 0.02, Y + 0.08, z - 0.12, 0.025, 0.05, 0.05, RED, PLAIN);
  }
  for (const s of SEATS) {
    if (s.kind === 'high') { seat(s, 0.46, GREY, { leg: 'none' }); block(G, s.x, 0.63, s.z - 0.02, 0.38, 0.21, 0.32, SHELL, RIB); } else if (s.kind === 'priority') { seat(s, 0.46, ORANGE, { leg: 'post' }); tube(G, [[s.x - Math.sign(s.x) * 0.235, 0.38, s.z - 0.22], [s.x - Math.sign(s.x) * 0.25, 0.60, s.z - 0.20], [s.x - Math.sign(s.x) * 0.25, 0.66, s.z - 0.10], [s.x - Math.sign(s.x) * 0.25, 0.655, s.z + 0.12]], 0.013, FRAME, PLAIN, 6); }
    else seat(s, 0.44, GREY, { leg: s.kind === 'bench' ? 'box' : abs(s.x) < 0.7 ? 'post' : 'none', handle: s.kind !== 'bench' });
  }
  seat(DRIVER, 0.50, DARK, { leg: 'post', handle: false, belt: true }); pad([[DRIVER.z - 0.29, DRIVER.y + 1.06], [DRIVER.z - 0.22, DRIVER.y + 1.08], [DRIVER.z - 0.23, DRIVER.y + 1.26], [DRIVER.z - 0.30, DRIVER.y + 1.26]], DRIVER.x - 0.13, DRIVER.x + 0.13, 0.02, DARK);
  // shelf over the engine behind the bench, rear window
  block(G, 0, POD, (BACK + BENCH - 0.30) / 2, 2 * HALF, 0.62, BENCH - 0.30 - BACK, SHELL, RIB);
  { const z = BACK, y0 = 1.28, x = 0.80; quad([[-HALF, 1.1, z], [HALF, 1.1, z], [HALF, y0, z], [-HALF, y0, z]], WALL, PLAIN, [0, 0, 1]); quad([[-HALF, HEAD, z], [HALF, HEAD, z], [HALF, TOP, z], [-HALF, TOP, z]], CEIL, PLAIN, [0, 0, 1]); both(s => { quad([[s * x, y0, z], [s * HALF, y0, z], [s * HALF, HEAD, z], [s * x, HEAD, z]], WALL, PLAIN, [0, 0, 1]); quad([[s * x, y0, z], [s * x, HEAD, z], [s * x, HEAD, z - 0.1], [s * x, y0, z - 0.1]], FRAME, PLAIN, [-s, 0, 0]); block(G, s * (x + 0.02), y0, z + 0.008, 0.04, HEAD - y0, 0.016, FRAME, PLAIN); }); for (const [y, o] of [[y0, 1], [HEAD, -1]]) quad([[-x, y, z], [x, y, z], [x, y, z - 0.1], [-x, y, z - 0.1]], FRAME, PLAIN, [0, o, 0]); pane([[-x, y0, z - 0.1], [x, y0, z - 0.1], [x, HEAD, z - 0.1], [-x, HEAD, z - 0.1]]); }

  // wheelchair bay: padded rail along the wall and at both ends, with round red buttons under it
  const rail = (x0, z0, x1, z1) => { const along = abs(z1 - z0) > abs(x1 - x0); if (along) { for (let q = z0; q < z1 - 0.01; q += (z1 - z0) / 2) block(G, x0, 0.72, q + (z1 - z0) / 4, 0.09, 0.25, (z1 - z0) / 2 - 0.012, LIME, SOFT); } else pad([[z0 - 0.045, 0.72], [z0 + 0.045, 0.72], [z0 + 0.05, 0.94], [z0 + 0.02, 0.975], [z0 - 0.02, 0.975], [z0 - 0.05, 0.94]], min(x0, x1), max(x0, x1), 0.02, LIME); };
  rail(HALF - 0.05, -0.90, HALF - 0.05, 0.78); rail(HALF - 0.02, 0.84, 0.50, 0.84); rail(HALF - 0.02, -0.98, 0.50, -0.98); block(G, HALF - 0.1, 0.78, -0.06, 0.012, 0.13, 1.1, ALU, METAL);
  for (const z of [-0.45, 0.30]) lathe(G, [HALF - 0.005, 0.60, z], [[0.042, 0], [0.042, -0.012], [0.032, -0.022], [0.001, -0.026]], RED, [0.3, 0], { axis: 'x', n: 16 });
  // padded screen between the rear door and the steps, and one behind the front door
  rail(-HALF + 0.02, -0.92, -0.72, -0.92); for (const [a, b, z] of [[-HALF, -0.42, 3.78]]) { block(G, (a + b) / 2, 0.52, z, b - a, 0.45, 0.03, GREY, PLAIN); pane([[a, 0.98, z], [b, 0.98, z], [b, 1.9, z], [a, 1.9, z]]); tube(G, [[a, 1.92, z], [b, 1.92, z]], 0.014, LIME, PLAIN, 6); }

  // poles, joints, ceiling rails with hanging straps
  for (const [x, z] of POLES) { tube(G, [[x, 0, z], [x, TOP, z]], 0.018, LIME, PLAIN, 8); lathe(G, [x, 0, z], [[0.045, 0], [0.04, 0.02], [0.022, 0.03]], ALU, METAL, { n: 10 }); lathe(G, [x, 1.90, z], [[0.028, 0], [0.028, 0.05]], GREY, PLAIN, { n: 8 }); }
  both(s => {
    const x = s * 0.40; tube(G, [[x, TOP, 3.62], [x, 2.0, 3.55], [x, 1.93, 3.45], [x, 1.93, -0.98], [x * 0.92, 2.02, -1.2], [x * 0.8, 2.2, -1.45], [x * 0.8, 2.2, -4.3], [x * 0.8, TOP, -4.42]], 0.017, LIME, PLAIN, 8);
    for (const z of [1.6, 0.0]) tube(G, [[x, 1.93, z], [x, TOP, z]], 0.014, LIME, PLAIN, 6);
    for (let i = 0; i < 11; i++) { // straps: webbing and a rounded triangular grip
      const z = 3.2 - i * 0.40, c = [ORANGE, BLUE, [0.05, 0.22, 0.06], RED][i % 4], y = 1.915; if (POLES.some(p => abs(p[1] - z) < 0.07 && p[0] * s > 0)) continue;
      block(G, x, y - 0.17, z, 0.008, 0.19, 0.032, FRAME, SOFT); block(G, x, y - 0.012, z, 0.05, 0.05, 0.045, FRAME, PLAIN);
      tube(G, [[x, y - 0.165, z], [x, y - 0.175, z - 0.02], [x, y - 0.27, z - 0.062], [x, y - 0.27, z + 0.062], [x, y - 0.175, z + 0.02], [x, y - 0.165, z]], 0.0085, c, PLAIN, 6);
    }
    // poles on the paired seats and grab rail along the low windows
    for (const z of [ROWS[0], ROWS[2]]) { const px = s * 0.27, zz = z - 0.30; tube(G, [[px, POD, zz], [px, 1.7, zz], [s * 0.32, 2.2, zz]], 0.017, LIME, PLAIN, 8); }
    for (const [a, b] of s > 0 ? [[-0.95, 2.4]] : [[0.5, 2.4]]) tube(G, [[s * 1.15, 1.06, a], [s * 1.10, 1.06, a + 0.04], [s * 1.10, 1.06, b - 0.04], [s * 1.15, 1.06, b]], 0.014, LIME, PLAIN, 6);
  });
  for (const d of DOORS) for (const [z, o] of [[d.z0, -1], [d.z1, 1]]) if (d.id === 'rear' || o < 0) tube(G, [[-HALF + 0.03, 0.78, z + o * 0.07], [-HALF + 0.10, 0.82, z + o * 0.07], [-HALF + 0.10, 1.42, z + o * 0.07], [-HALF + 0.03, 1.46, z + o * 0.07]], 0.014, LIME, PLAIN, 6);
  // card readers at both doors
  const reader = (x, y, z, turn) => { block(G, x, y, z, 0.17, 0.26, 0.09, SHELL, PLAIN); sign([x, y + 0.155, z + turn * 0.0465], [turn * 0.07, 0, 0], [0, 0.085, 0], [0, 0, 256, 312]); };
  reader(-0.20, 1.10, 4.86, -1); reader(-0.72, 1.06, 0.50 - 0.07, -1); reader(-0.72, 1.06, -0.80 + 0.07, 1);
  // bell buttons on the poles and between the windows
  const bell = (c, u, n) => { const q = [0, 1, 2].map(k => c[k] + n[k] * 0.02); block(G, c[0] + n[0] * 0.009, c[1] - 0.05, c[2] + n[2] * 0.009, n[0] ? 0.018 : 0.075, 0.10, n[0] ? 0.075 : 0.018, FRAME, PLAIN); sign(q, u.map(v => v * 0.034), [0, 0.046, 0], [256, 0, 128, 170]); };
  for (const [x, z] of [[0.46, 2.42], [-0.46, 2.42], [0.50, 0.80], [-0.50, 0.80], [0.50, -0.95]]) { bell([x, 1.32, z - 0.022], [-1, 0, 0], [0, 0, -1]); }
  for (const z of ROWS) both(s => bell([s * HALF, 1.10 + 0.30, -1.299 * Math.round((z - 0.3) / -1.299)], [0, 0, s], [-s, 0, 0]));
  // stickers, route strip and notices. The reading direction on the left wall is forward, on the right wall backward
  const wall = (s, z, y, w, h, box) => sign([s * (HALF - 0.004), y, z], [0, 0, s * w / 2], [0, h / 2, 0], box);
  const cove = (s, z, w, box) => sign([s * (0.93 - 0.003), 2.198 - 0.006, z], [0, 0, s * w / 2], [-s * 0.10, 0.049, 0], box);
  both(s => { for (const z of [2.05, 1.25]) wall(s, z + 0.02, 0.78, 0.30, 0.15, [384, 0, 384, 192]); cove(s, 1.90, 1.10, [0, 320, 1024, 200]); cove(s, -2.55, 1.10, [0, 320, 1024, 200]); cove(s, -0.35, 0.62, [0, 528, 500, 170]); cove(s, 3.95, 0.62, [512, 528, 500, 170]); });
  for (const d of DOORS) { const m = (d.z0 + d.z1) / 2; block(G, -HALF + 0.05, HEAD - 0.10, m, 0.10, 0.12, d.z1 - d.z0, GREY, PLAIN); sign([-HALF + 0.102, HEAD - 0.04, m], [0, 0, -0.30], [0, 0.045, 0], d.id === 'front' ? [0, 704, 500, 76] : [512, 704, 500, 76]); }
  sign([0.64, 0.80, 3.722 - 0.001], [-0.34, 0, 0], [0, 0.17, 0], [0, 790, 500, 230]); sign([HALF - 0.107, 0.845, -0.06], [0, 0, 0.30], [0, 0.055, 0], [512, 790, 500, 92]);
  // fire extinguisher, emergency hammers, waste bin
  lathe(G, [0.30, 0.02, 3.64], [[0.06, 0], [0.062, 0.02], [0.062, 0.34], [0.03, 0.40], [0.02, 0.45]], RED, PLAIN, { n: 12 }); block(G, 0.30, 0.45, 3.64, 0.03, 0.04, 0.10, FRAME, PLAIN);
  both(s => { for (const z of [-2.58, 1.94]) { const q = z - (s < 0 ? 0.3 : 0); block(G, s * (HALF - 0.02), HEAD - 0.02, q, 0.03, 0.05, 0.16, RED, PLAIN); } });
  block(G, -0.30, 0, 3.62, 0.18, 0.34, 0.18, SHELL, PLAIN);
  return { G, glass, signs };
}
/** One leaf of a door, hinge at the origin, closing towards +z, w metres wide: frame in the kit, glass apart. */
export function doorLeaf(w = 1) {
  const G = kit(0), glass = [], h = HEAD - 0.02, f = 0.045;
  for (const [z0, z1, y0, y1] of [[0, f, 0, h], [w - f, w, 0, h], [f, w - f, 0, 0.12], [f, w - f, h - 0.10, h], [f, w - f, 0.76, 0.80]]) block(G, 0, y0, (z0 + z1) / 2, 0.036, y1 - y0, z1 - z0, FRAME, PLAIN);
  tube(G, [[0.02, 0.86, w * 0.75], [0.07, 0.88, w * 0.75], [0.07, 1.36, w * 0.75], [0.02, 1.38, w * 0.75]], 0.013, LIME, PLAIN, 6);
  for (const [a, b] of [[0.12, 0.76], [0.80, h - 0.10]]) for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...[[0, a, f], [0, a, w - f], [0, b, w - f], [0, b, f]][j]);
  return { G, glass };
}

/** The surf attribute comes packed: roughness * 255, kind. Lit by its own lamps and the sky; the sun does not reach through the roof. userData.lit: 0 day, 1 night. */
export function interiorMaterial(THREE) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), lit = { value: 0 }; m.userData.lit = lit;
  m.onBeforeCompile = s => {
    s.uniforms.busLit = lit;
    s.vertexShader = 'attribute vec4 surf;\nvarying vec2 vSurf;\nvarying vec3 vIn;\nvarying vec3 vInN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = vec2(surf.x / 255., surf.y); vIn = position; vInN = normal;');
    s.fragmentShader = `uniform float busLit;
varying vec2 vSurf; varying vec3 vIn; varying vec3 vInN;
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(41.3, 289.1))) * 43758.5453); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float kind = floor(vSurf.y + .5), floorLike = step(.8, vInN.y);
if (kind == 1.) { vec2 p = vIn.xz / .006; float fade = clamp(1.4 - length(fwidth(p)) * .7, 0., 1.); diffuseColor.rgb *= 1. + (grain(p) - .5) * .55 * fade; }
if (kind == 4.) { float r = floorLike > .5 ? vIn.x : vIn.y; float w = fwidth(r / .022); diffuseColor.rgb *= 1. - .30 * smoothstep(.62, .8, abs(fract(r / .022) - .5) * 2.) * clamp(1. - w, 0., 1.); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vSurf.x;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
// daylight comes in level through the windows and the lamps shine down from the ceiling, so surfaces near the floor and under the seats are darker
float high = smoothstep(-.1, 1.15, vIn.y), side = abs(vInN.x), up = max(vInN.y, 0.), down = max(-vInN.y, 0.);
float day = (.60 + .30 * side + .42 * up + .22 * down + .20 * abs(vInN.z)) * mix(.55, 1., high);
float lamps = (.34 + .42 * up + .22 * side + .20 * abs(vInN.z) + .16 * down) * mix(.55, 1., high);
reflectedLight.directDiffuse *= 0.; reflectedLight.directSpecular *= 0.; reflectedLight.indirectDiffuse *= .45; reflectedLight.indirectSpecular *= .35;
totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(day) * vec3(1., 1.02, 1.05), vec3(lamps) * vec3(1.02, 1., .93), busLit) * (kind == 2. ? 1.3 : 1.);
if (kind == 3.) totalEmissiveRadiance += vec3(.95, .97, .92) * mix(.35, 1.7, busLit);`);
  };
  m.customProgramCacheKey = () => 'bus-interior'; return m;
}
