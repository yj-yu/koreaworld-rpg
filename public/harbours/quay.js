// The quay of a passenger harbour: a concrete deck from the ship's side to the land, an open waiting hall with a ticket counter, a gate and
// a gangway to the ship's door, and a low floating pontoon at one end for small boats. All of it is a generic, ESTIMATED harbour of the
// usual size, not a survey of the real one; the deck follows the terrain the game draws.
// Quay axes: +x from the ship's middle to the land, +z along the ship, y metres above the sea. plan() is pure (tests/harbours.mjs).
import { kit, block, tube, poly, bollard, rail, buoy, lathe, PAINT, DECK, STEEL, RUBBER, GLASS, LAMP } from '../traffic-ext/boat-geometry.js';
const { min, max, sin, cos, hypot, atan2, PI, ceil } = Math;

export const PONTOON = 0.75; // height of the floating pontoon
/** Sizes of a quay by ship: edge = sea edge of the deck from the ship's middle, half = half length of the deck, hx, hz, hh = depth, length and height of the hall */
export const SIZE = { ferry: { edge: 6.6, half: 22, hx: 6.5, hz: 13.5, hh: 3.4 }, cruise: { edge: 22, half: 55, hx: 15, hz: 40, hh: 5.4 } };
const LOW = 1.7, HIGH = 5.6;

/** World place of the quay point (x, z) */
export const world = (q, x, z) => [q.x + q.s * z + q.c * x, q.z + q.c * z - q.s * x];
/** Quay place of a world point */
export const inside = (q, X, Z) => { const dx = X - q.x, dz = Z - q.z; return [dx * q.c - dz * q.s, dx * q.s + dz * q.c]; };

/** Lay the quay out at berth [x, z] with the land on side `yaw` + 90 degrees, or null while there is no shore within reach.
 *  door = { x, z, y } of the ship in the ship's own axes, f = the ship's heading at the berth */
export function plan({ at, f, yaw, door, ship = 'ferry' }, heightAt, coverAt) {
  const { edge: EDGE, half: HALF, hx, hz, hh } = SIZE[ship], big = ship !== 'ferry', reach = EDGE + 55, k = HALF / 22;
  const flip = cos(f - yaw) < 0 ? -1 : 1, dx = Math.abs(door.x); // the door on the quay's side of the ship
  // a big ship's door is far from its middle: there the quay stands off centre along the ship, with the door 14 m from its middle
  const shift = big ? door.z * flip - Math.sign(door.z * flip) * 14 : 0, dz = door.z * flip - shift;
  const q = { x: at[0] + sin(yaw) * shift, z: at[1] + cos(yaw) * shift, yaw, s: sin(yaw), c: cos(yaw) }, h = (x, z) => heightAt(...world(q, x, z)), dry = (x, z) => coverAt(...world(q, x, z)) !== 3 && h(x, z) > (big ? -0.5 : 0.3); // the reclaimed land of Songdo is drawn at 0 m
  const shores = [];
  for (const z of [-18, -12, -6, 0, 6, 12, 18].map(v => v * k)) { let x = EDGE; while (x < reach && !dry(x, z)) x += 1; shores.push(x); }
  const sorted = [...shores].sort((a, b) => a - b), shore = sorted[3]; if (shore >= reach - 2) return null;
  // depth of the deck: room for the hall and a few metres of land under its back edge
  const back = max(EDGE + (big ? 40 : 17.4), min(reach - 15.6, shore + 8));
  let top = 0; for (let x = EDGE; x <= back; x += 3) for (let z = -HALF; z <= HALF; z += 4) if (dry(x, z)) top = max(top, h(x, z));
  const y = max(LOW, min(HIGH, top + 0.12));
  // way down to the ground behind the deck: the place with the smallest step, better not behind the hall
  let ramp = null;
  for (const z of [0, 5, -5, 10, -10, 15, -15, ...(big ? [22, -22, 30, -30, 40, -40] : [])]) {
    let run = 3; for (let k = 0; k < 4; k++) run = max(3, min(16, (y - h(back + run, z)) * 5));
    const g = h(back + run, z); if (coverAt(...world(q, back + run, z)) === 3) continue;
    const cost = Math.abs(y - g) + Math.abs(z) * 0.02 + (z * dz < 0 ? 0.8 : 0); if (!ramp || cost < ramp.cost - 0.15) ramp = { z, run, y: g, cost };
  }
  const drop = Math.abs(door.y - y), foot = EDGE + max(4.4, drop * 2.8), hall = { x0: foot + 3.2, x1: foot + 3.2 + hx, z0: dz > 0 ? 2 - HALF + (big ? 6 : 0) : 6.5, z1: 0 }; if (dz > 0) hall.z1 = big ? hall.z0 + hz : -6.5; else hall.z1 = hall.z0 + hz;
  if (hall.x1 > back - 2.5) { const d = hall.x1 - back + 2.5; hall.x0 -= d; hall.x1 -= d; }
  // pontoon: past one end of the deck, only where it floats on open water
  let pontoon = null;
  if (!big) for (const e of dz > 0 ? [1, -1] : [-1, 1]) {
    const x0 = EDGE + 1.6, x1 = x0 + 3.6, z0 = HALF + 0.2, z1 = HALF + 20; let wet = true;
    for (const x of [x0 - 1, (x0 + x1) / 2, x1 + 1]) for (let z = z0 + 2; z <= z1 + 1; z += 3) if (dry(x, z * e) || coverAt(...world(q, x, z * e)) !== 3) wet = false;
    if (wet) { pontoon = { e, x0, x1, z0, z1 }; break; }
  }
  // a deck higher than the ship's door gets a slot for the gangway, which slopes down to the ship through it
  const w = min(big ? 2.4 : 1.6, door.w || 1.4), slot = y > door.y + 0.1 ? { x1: foot, z0: dz - w / 2 - 0.12, z1: dz + w / 2 + 0.12 } : null;
  return { ...q, ship, edge: EDGE, half: HALF, hh, big, y, back, ramp, hall, pontoon, shore, slot, gang: { z: dz, x0: dx, x1: foot, y0: door.y, y1: y, w } };
}

/** The parts of a deck rectangle outside the gangway slot */
const cutSlot = (p, x0, x1, z0, z1) => {
  const c = p.slot; if (!c || z1 <= c.z0 || z0 >= c.z1 || x0 >= c.x1) return [[x0, x1, z0, z1]];
  return [[x0, x1, z0, c.z0], [x0, x1, c.z1, z1], [c.x1, x1, max(z0, c.z0), min(z1, c.z1)]].filter(r => r[1] > r[0] && r[3] > r[2]);
};
const rect = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o });
const GATE_FRONT = 0.1, GATE_BACK = 0.25;

// x is measured from the land end of the gangway. Let passengers exit without
// a return ticket. Closing on their centre can push a slow walker back aboard.
// Keep an open gate clear of the 0.22 m indoor radius until both feet are out.
export function gatePass(open, ticket, closed, x) {
  return open && (ticket || x < (closed ? GATE_FRONT : GATE_BACK + 0.25));
}

/** Solids: main and gate in quay axes, ramp and gang in axes turned a quarter (ahead = +x of the quay, side = -z), for sloping tops */
export function solids(p) {
  const { y, back, hall: H, gang: g, ramp: r, pontoon: t, edge: EDGE, half: HALF, hh } = p, main = cutSlot(p, EDGE, back, -HALF, HALF).map(r => rect(...r, -9, y)), wall = { in: true };
  if (p.slot) for (const z of [p.slot.z0, p.slot.z1]) main.push(rect(EDGE + 0.5, p.slot.x1, z - 0.04, z + 0.04, y, y + 1, { in: true, see: true }));
  const F = y + 0.1, zm = (H.z0 + H.z1) / 2, side = H.z0 < 0 ? H.z0 : H.z1, out = H.z0 < 0 ? 1 : -1;
  main.push(rect(H.x0, H.x1, H.z0, H.z1, y - 0.1, F));
  // back wall with a way through, side walls, counter, roof
  for (const [a, b] of [[H.z0, zm - 1.5], [zm + 1.5, H.z1]]) main.push(rect(H.x1 - 0.12, H.x1, a, b, y, y + hh, wall));
  for (const z of [H.z0, H.z1 - 0.12]) main.push(rect(H.x0 + 1.6, H.x1, z, z + 0.12, y, y + hh, wall));
  main.push(rect(H.x0 + 2, H.x1 - 0.8, min(side + out * 1.5, side + out * 2.1), max(side + out * 1.5, side + out * 2.1), y, F + 1.08, wall));
  for (const b of benches(p)) main.push(rect(b.x - 0.35, b.x + 0.35, b.z - 1.5, b.z + 1.5, y, F + 0.45, { ...wall, see: true }));
  main.push(rect(H.x0 - 1.2, H.x1 + 1.2, H.z0 - 0.8, H.z1 + 0.8, y + hh, y + hh + 0.35));
  if (t) {
    const e = t.e, a = min(t.z0 * e, t.z1 * e), b = max(t.z0 * e, t.z1 * e), run = max(2.4, (y - PONTOON) * 2.2);
    main.push(rect(t.x0, t.x1, a, b, -1, PONTOON), rect(t.x0 + 0.4, t.x0 + 2, min(t.z0 * e - e * 0.4, (t.z0 + run) * e), max(t.z0 * e - e * 0.4, (t.z0 + run) * e), -1, y, { rise: [t.z0 * e, y, (t.z0 + run) * e, PONTOON] }));
  }
  const cross = r && y - r.y > 0.1 ? [rect(-r.z - 4, -r.z + 4, back - 0.4, back + r.run, r.y - 4, y, { rise: [back, y, back + r.run, r.y] })] : [];
  const lift = (x, d) => g.y0 + (g.y1 - g.y0) * (x - g.x0) / (g.x1 - g.x0) + d, topY = max(g.y0, g.y1);
  const gang = [rect(-g.z - g.w / 2, -g.z + g.w / 2, g.x0 - 0.3, g.x1, min(g.y0, g.y1) - 0.25, topY, { rise: [g.x0, g.y0, g.x1, g.y1] })];
  for (const s of [-1, 1]) gang.push(rect(-g.z + s * (g.w / 2 + 0.05) - 0.04, -g.z + s * (g.w / 2 + 0.05) + 0.04, g.x0, g.x1, min(g.y0, g.y1) - 0.2, topY + 1, { rise: [g.x0, lift(g.x0, 1), g.x1, lift(g.x1, 1)], in: true, see: true }));
  // the gate across the foot of the gangway
  const gate = [rect(g.x1 + GATE_FRONT, g.x1 + GATE_BACK, g.z - g.w / 2 - 0.4, g.z + g.w / 2 + 0.4, y, y + 1.5, { in: true, see: true })];
  return { main, cross, gang, gate };
}
export function benches(p) { const { hall: H } = p, out = []; const s = H.z0 < 0 ? 1 : -1, base = H.z0 < 0 ? H.z0 : H.z1; for (const z of p.big ? [6, 10, 14, 25, 29, 33] : [4.75, 9]) for (const x of p.big ? [H.x0 + 2.4, H.x0 + 4.4, H.x0 + 6.4] : [H.x0 + 1.9, H.x0 + 3.5]) out.push({ x, z: base + s * z }); return out; }
/** Where things happen: ticket counter, gate, small boats, a dry place to be put ashore */
export function places(p) {
  const { hall: H, gang: g, pontoon: t, y } = p, s = H.z0 < 0 ? 1 : -1, base = H.z0 < 0 ? H.z0 : H.z1;
  return { counter: [(H.x0 + H.x1) / 2 + 0.6, y + 0.1, base + s * 2.9], gate: [g.x1 + 1.1, y, g.z], ashore: [g.x1 + 2.6, y, g.z], pontoon: t && [(t.x0 + t.x1) / 2, PONTOON, (t.z1 - 5) * t.e] };
}
export const BOARD = [640, 448]; // canvas: sign (0..96), departures (96..352), gate (352..448)

/** Geometry in quay axes: { G, gang: [first, end] vertices of the gangway, arm: [first, end] of the gate arm, hinge, board: panels for the changing signs } */
export function build(p, level = 0) {
  const G = kit(level), { y, back, hall: H, gang: g, ramp: r, pontoon: t, edge: EDGE, half: HALF, hh } = p, F = y + 0.1;
  const CON = [0.31, 0.31, 0.295], WALL = [0.24, 0.24, 0.23], YEL = [0.82, 0.5, 0.03], W = [0.84, 0.86, 0.87], NAVY = [0.03, 0.09, 0.2], ST = [0.45, 0.48, 0.5], WOOD = [0.4, 0.24, 0.11], TILE = [0.5, 0.5, 0.48], K = [0.04, 0.04, 0.045], BL = [0.05, 0.22, 0.45];
  const slab = (x0, x1, z0, z1, y0, y1, col, m = DECK) => block(G, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col, m), n = () => G.p.length / 3;
  // deck in bays with joints, sea wall, yellow line, fenders, bollards
  const deck = (x0, x1, z0, z1, ...o) => { for (const r of cutSlot(p, x0, x1, z0, z1)) slab(...r, ...o); };
  deck(EDGE, back, -HALF, HALF, -4, y - 0.02, WALL);
  for (let k = 0; k < HALF / 5.5; k++) deck(EDGE, back, -HALF + k * 11 + 0.02, -HALF + k * 11 + 10.98, y - 0.3, y, CON.map(v => v * (1 + (k % 2 ? 0.035 : -0.02))));
  deck(EDGE + 1.15, EDGE + 1.4, -HALF, HALF, y, y + 0.008, YEL, PAINT);
  deck(EDGE - 0.02, EDGE + 0.22, -HALF, HALF, y - 0.02, y + 0.16, CON.map(v => v * 0.85));
  for (let z = 2 - HALF; z <= HALF - 2; z += p.big ? 10.2 : 8) { bollard(G, EDGE + 0.62, y, z, 1.5, YEL); slab(EDGE - 0.42, EDGE, z - 0.4, z + 0.4, max(0.1, y - 1.9), y - 0.15, K, RUBBER); }
  if (p.slot) for (const z of [p.slot.z0 - 0.05, p.slot.z1 + 0.05]) rail(G, [[EDGE + 0.5, y, z], [p.slot.x1, y, z]], 1.05, W, { step: 1.6, bars: 2 });
  if (r && y - r.y > 0.1) {
    const a = back, b = back + r.run; poly(G, [[a, y, r.z - 4], [a, y, r.z + 4], [b, r.y + 0.02, r.z + 4], [b, r.y + 0.02, r.z - 4]], CON, DECK, [0, 1, 0]);
    for (const s of [-4, 4]) poly(G, [[a, y, r.z + s], [b, r.y + 0.02, r.z + s], [b, r.y - 2, r.z + s], [a, r.y - 2, r.z + s]], WALL, DECK, [0, 0, s]);
  }
  // guard rails at the two ends and the back, open at the ramp and the pontoon stairs
  const fence = (P) => rail(G, P, 1.05, W, { step: 2, bars: 3 });
  for (const e of [-1, 1]) { const z = e * (HALF - 0.15); if (t && t.e === e) fence([[t.x0 + 2.2, y, z], [back - 0.15, y, z]]); else fence([[EDGE + 1.6, y, z], [back - 0.15, y, z]]); }
  if (r) { fence([[back - 0.15, y, -HALF + 0.15], [back - 0.15, y, r.z - 4]]); fence([[back - 0.15, y, r.z + 4], [back - 0.15, y, HALF - 0.15]]); }
  // lamps along the back
  for (const z of p.big ? [-46, -19, 19, 46] : [-19, 19]) { const X = back - 0.7; tube(G, [[X, y, z], [X, y + 5.6, z], [X - 1.4, y + 5.9, z]], 0.07, ST); slab(X - 2.1, X - 1.3, z - 0.14, z + 0.14, y + 5.82, y + 5.92, [0.95, 0.93, 0.86], LAMP); }
  buoy(G, back - 0.35, y + 0.75, 9.2, 'x');

  // waiting hall: open to the sea, glass sides, roof with a deep front edge
  const zm = (H.z0 + H.z1) / 2, s = H.z0 < 0 ? 1 : -1, base = H.z0 < 0 ? H.z0 : H.z1;
  slab(H.x0, H.x1, H.z0, H.z1, y - 0.05, F, TILE);
  for (const x of [H.x0 + 0.12, H.x1 - 0.12]) for (const z of [H.z0 + 0.12, zm - 1.6, zm + 1.6, H.z1 - 0.12]) slab(x - 0.09, x + 0.09, z - 0.09, z + 0.09, y, y + hh, W, PAINT);
  const glaze = (A, B, out) => { // sill, two panes, head
    const at = (f, h) => [A[0] + (B[0] - A[0]) * f, h, A[1] + (B[1] - A[1]) * f], L = hypot(B[0] - A[0], B[1] - A[1]), m = max(1, Math.round(L / 1.6));
    for (const [h0, h1] of [[y, y + 0.75], [y + hh - 0.5, y + hh]]) for (const o of [out, out.map(v => -v)]) poly(G, [at(0, h0), at(1, h0), at(1, h1), at(0, h1)], W, PAINT, o);
    for (let k = 0; k < m; k++) for (const o of [out, out.map(v => -v)]) poly(G, [at((k + 0.03) / m, y + 0.8), at((k + 0.97) / m, y + 0.8), at((k + 0.97) / m, y + hh - 0.55), at((k + 0.03) / m, y + hh - 0.55)], [0.16, 0.24, 0.28], GLASS, o);
    for (let k = 0; k <= m; k++) { const a = at(k / m, 0); slab(a[0] - 0.035, a[0] + 0.035, a[2] - 0.035, a[2] + 0.035, y + 0.75, y + hh - 0.5, ST, STEEL); }
  };
  glaze([H.x1 - 0.06, H.z0], [H.x1 - 0.06, zm - 1.5], [1, 0, 0]); glaze([H.x1 - 0.06, zm + 1.5], [H.x1 - 0.06, H.z1], [1, 0, 0]);
  glaze([H.x0 + 1.6, H.z0 + 0.06], [H.x1, H.z0 + 0.06], [0, 0, -1]); glaze([H.x0 + 1.6, H.z1 - 0.06], [H.x1, H.z1 - 0.06], [0, 0, 1]);
  slab(H.x0 - 1.2, H.x1 + 1.2, H.z0 - 0.8, H.z1 + 0.8, y + hh, y + hh + 0.35, W, PAINT);
  poly(G, [[H.x0 - 1.2, y + hh - 0.005, H.z0 - 0.8], [H.x1 + 1.2, y + hh - 0.005, H.z0 - 0.8], [H.x1 + 1.2, y + hh - 0.005, H.z1 + 0.8], [H.x0 - 1.2, y + hh - 0.005, H.z1 + 0.8]], [0.7, 0.71, 0.7], PAINT, [0, -1, 0]);
  slab(H.x0 - 1.26, H.x1 + 1.26, H.z0 - 0.86, H.z1 + 0.86, y + hh + 0.1, y + hh + 0.22, BL, PAINT);
  for (const x of [H.x0 + 1.5, H.x1 - 1.6]) slab(x - 0.09, x + 0.09, H.z0 + 0.8, H.z1 - 0.8, y + hh - 0.07, y + hh - 0.01, [0.95, 0.93, 0.88], LAMP);
  // ticket counter with its screen, benches, vending machine and bin
  const cz = base + s * 1.8; slab(H.x0 + 2, H.x1 - 0.8, cz - 0.3, cz + 0.3, F, F + 1.0, [0.62, 0.6, 0.55], PAINT); slab(H.x0 + 1.9, H.x1 - 0.7, cz - 0.38, cz + 0.38, F + 1.0, F + 1.06, WOOD, PAINT);
  for (const x of [H.x0 + 2.9, H.x1 - 1.9]) { slab(x - 0.24, x + 0.24, cz - s * 0.12 - 0.03, cz - s * 0.12 + 0.03, F + 1.14, F + 1.46, K, PAINT); slab(x - 0.05, x + 0.05, cz - s * 0.12 - 0.05, cz - s * 0.12 + 0.05, F + 1.06, F + 1.16, K, PAINT); }
  for (const b of benches(p)) { slab(b.x - 0.24, b.x + 0.24, b.z - 1.5, b.z + 1.5, F + 0.4, F + 0.46, BL, PAINT); slab(b.x + 0.2, b.x + 0.26, b.z - 1.5, b.z + 1.5, F + 0.5, F + 0.86, BL, PAINT); for (const k of [-1.2, 1.2]) slab(b.x - 0.2, b.x + 0.24, b.z + k - 0.03, b.z + k + 0.03, F, F + 0.42, ST, STEEL); }
  slab(H.x1 - 1.0, H.x1 - 0.2, zm + s * 5.2 - 0.5, zm + s * 5.2 + 0.5, F, F + 1.83, [0.6, 0.08, 0.07], PAINT); slab(H.x1 - 1.03, H.x1 - 0.99, zm + s * 5.2 - 0.38, zm + s * 5.2 + 0.38, F + 0.75, F + 1.66, [0.85, 0.88, 0.9], [0.2, 0.9]);

  // gate posts and queue rails; the arm and the gangway move
  for (const k of [-1, 1]) { const z = g.z + k * (g.w / 2 + 0.3); slab(g.x1 + 0.02, g.x1 + 0.34, z - 0.12, z + 0.12, y, y + 1.12, NAVY, PAINT); rail(G, [[g.x1 + 0.4, y, z], [g.x1 + 2.6, y, z]], 1.0, ST, { step: 1.1, bars: 2 }); }
  const post = p.big ? 3.4 : 2.85; tube(G, [[g.x1 + 0.2, y, g.z + g.w / 2 + 0.3], [g.x1 + 0.2, y + post, g.z + g.w / 2 + 0.3]], 0.045, ST); tube(G, [[g.x1 + 0.2, y, g.z - g.w / 2 - 0.3], [g.x1 + 0.2, y + post, g.z - g.w / 2 - 0.3]], 0.045, ST);
  const arm0 = n(); slab(g.x1 + 0.14, g.x1 + 0.2, g.z - g.w / 2 - 0.2, g.z + g.w / 2 + 0.25, y + 0.92, y + 1.02, [0.8, 0.06, 0.05], PAINT);
  const arm = [arm0, n()], gang0 = n();
  { // gangway: decking with treads, side beams, hand rails, a roller on the quay end
    const at = f => [g.x0 + (g.x1 - g.x0) * f, g.y0 + (g.y1 - g.y0) * f], a = at(0), b = at(1), w = g.w / 2, X = a[0] - 0.28;
    poly(G, [[X, a[1] + 0.02, g.z - w], [X, a[1] + 0.02, g.z + w], [a[0], a[1] + 0.02, g.z + w], [a[0], a[1] + 0.02, g.z - w]], ST, DECK, [0, 1, 0]);
    poly(G, [[a[0], a[1] + 0.02, g.z - w], [a[0], a[1] + 0.02, g.z + w], [b[0], b[1] + 0.02, g.z + w], [b[0], b[1] + 0.02, g.z - w]], [0.34, 0.36, 0.37], DECK, [0, 1, 0]);
    poly(G, [[X, a[1] - 0.1, g.z - w], [X, a[1] - 0.1, g.z + w], [b[0], b[1] - 0.1, g.z + w], [b[0], b[1] - 0.1, g.z - w]], ST, STEEL, [0, -1, 0]);
    const m = ceil((g.x1 - g.x0) / 0.42); for (let k = 1; k < m; k++) { const c = at(k / m); block(G, c[0], c[1] + 0.02, g.z, 0.05, 0.03, g.w - 0.1, YEL, PAINT); }
    if (p.big) { // the glass boarding bridge of a cruise terminal: frames, windows, a roof with a light strip
      const T = 2.5, L = b[0] - X, e = (x, hh) => [x, a[1] + (b[1] - a[1]) * max(0, (x - a[0]) / (b[0] - a[0])) + hh], N = max(3, Math.round(L / 2.6));
      const strip = (x0, x1, h0, h1, z, col, m, k) => { for (const o of [1, -1]) poly(G, [[...e(x0, h0), z + o * k * 0.02], [...e(x1, h0), z + o * k * 0.02], [...e(x1, h1), z + o * k * 0.02], [...e(x0, h1), z + o * k * 0.02]], col, m, [0, 0, o * k]); };
      for (const k of [-1, 1]) {
        const z = g.z + k * (w + 0.06);
        for (let i = 0; i < N; i++) { const x0 = X + L * i / N, x1 = X + L * (i + 1) / N; strip(x0, x1, 0, 0.55, z, W, PAINT, k); strip(x0 + 0.05, x1 - 0.05, 0.58, 2.1, z, [0.16, 0.24, 0.28], GLASS, k); strip(x0, x1, 2.13, T, z, W, PAINT, k); }
        for (let i = 0; i <= N; i++) { const [x, y0] = e(X + L * i / N, 0); block(G, x, y0, z, 0.09, T, 0.1, ST, STEEL); }
      }
      for (const [h, o, col] of [[T, -1, [0.72, 0.73, 0.72]], [T + 0.16, 1, BL]]) poly(G, [[...e(X, h), g.z - w - 0.16], [...e(X, h), g.z + w + 0.16], [...e(b[0], h), g.z + w + 0.16], [...e(b[0], h), g.z - w - 0.16]], col, PAINT, [0, o, 0]);
      for (const k of [-1, 1]) poly(G, [[...e(X, T), g.z + k * (w + 0.16)], [...e(b[0], T), g.z + k * (w + 0.16)], [...e(b[0], T + 0.16), g.z + k * (w + 0.16)], [...e(X, T + 0.16), g.z + k * (w + 0.16)]], BL, PAINT, [0, 0, k]);
      poly(G, [[...e(X, T - 0.02), g.z - 0.08], [...e(X, T - 0.02), g.z + 0.08], [...e(b[0], T - 0.02), g.z + 0.08], [...e(b[0], T - 0.02), g.z - 0.08]], [0.95, 0.93, 0.88], LAMP, [0, -1, 0]);
    }
    for (const k of [-1, 1]) {
      const z = g.z + k * w; tube(G, [[X, a[1], z], [b[0], b[1], z]], 0.08, W, PAINT);
      for (const h of [0.55, 1.02]) tube(G, [[a[0], a[1] + h, z], [b[0], b[1] + h, z]], 0.03, W);
      for (let f = 0; f <= 1.001; f += 0.25) { const c = at(f); tube(G, [[c[0], c[1], z], [c[0], c[1] + 1.02, z]], 0.028, W); }
    }
    lathe(G, [b[0] - 0.05, b[1] + 0.02, g.z], [[0.07, -w], [0.07, w]], K, RUBBER, { axis: 'z', n: 8 });
  }
  const gang = [gang0, n()];
  // floating pontoon: timber deck, guide piles, fenders, stairs down from the quay
  if (t) {
    const e = t.e, a = min(t.z0 * e, t.z1 * e), b = max(t.z0 * e, t.z1 * e), run = max(2.4, (y - PONTOON) * 2.2);
    slab(t.x0, t.x1, a, b, -0.5, PONTOON - 0.06, [0.25, 0.28, 0.3], PAINT); const m = 26; for (let k = 0; k < m; k++) slab(t.x0, t.x1, a + (b - a) * k / m + 0.012, a + (b - a) * (k + 1) / m - 0.012, PONTOON - 0.06, PONTOON, WOOD.map(v => v * (0.92 + (k * 7 % 5) * 0.04)));
    for (const z of [t.z0 + 3, t.z1 - 2]) { const X = t.x1 + 0.35; lathe(G, [X, -3, z * e], [[0.24, 0], [0.24, 6.4], [0.02, 6.7]], ST, STEEL, { n: 10 }); slab(t.x1, X, z * e - 0.3, z * e + 0.3, PONTOON - 0.3, PONTOON - 0.1, K, STEEL); }
    for (let z = t.z0 + 3; z < t.z1; z += 4) { bollard(G, t.x0 + 0.3, PONTOON, z * e, 0.8); slab(t.x0 - 0.18, t.x0, z * e - 0.9, z * e + 0.9, PONTOON - 0.4, PONTOON - 0.08, K, RUBBER); }
    const st = ceil((y - PONTOON) / 0.18); for (let k = 0; k < st; k++) { const f = (k + 0.5) / st; block(G, t.x0 + 1.2, y + (PONTOON - y) * f - 0.05, (t.z0 + run * f) * e, 1.6, 0.06, run / st * 1.05, ST, STEEL); }
    for (const x of [t.x0 + 0.4, t.x0 + 2]) { tube(G, [[x, y - 0.1, t.z0 * e], [x, PONTOON, (t.z0 + run) * e]], 0.06, ST); tube(G, [[x, y, t.z0 * e], [x, y + 1, t.z0 * e], [x, PONTOON + 1, (t.z0 + run) * e], [x, PONTOON, (t.z0 + run) * e]], 0.03, W); }
  }
  // changing signs: [centre, half width vector along the reading direction, half height, first and last canvas row]
  const board = [
    { c: [H.x1 + 1.3, y + hh + 0.9, zm], u: [0, -3.4], h: 0.51, v: [0, 96] }, { c: [H.x0 - 1.3, y + hh + 0.9, zm], u: [0, 3.4], h: 0.51, v: [0, 96] }, // the harbour's name on the roof, to the land and to the sea
    { c: [(H.x0 + H.x1) / 2 + 0.6, y + 2.3, base + s * 0.2], u: [s * 2.1, 0], h: 0.84, v: [96, 352] }, // departures behind the counter
    { c: [g.x1 + 0.2, y + (p.big ? 3.05 : 2.62), g.z], u: [0, -(g.w / 2 + 0.3)], h: (g.w / 2 + 0.3) * 0.15 * 1.6, v: [352, 448] }, // over the gate
  ];
  for (const q of board.slice(0, 2)) slab(min(q.c[0], q.c[0] - Math.sign(q.c[0] - (H.x0 + H.x1) / 2) * 0.12), max(q.c[0] - 0.005, q.c[0] - Math.sign(q.c[0] - (H.x0 + H.x1) / 2) * 0.12) - (q.c[0] > H.x1 ? 0.01 : 0), q.c[2] - 3.5, q.c[2] + 3.5, q.c[1] - 0.56, q.c[1] + 0.56, NAVY, PAINT);
  return { G, gang, arm, hinge: [g.x1, y], armHinge: [y + 0.97, g.z + g.w / 2 + 0.3], board };
}
/** Quads for the changing signs: positions and uv */
export function boardMesh(list) {
  const p = [], uv = [], ix = [];
  for (const { c, u, h, v } of list) {
    const o = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c[0] + u[0] * a, c[1] + h * b, c[2] + u[1] * a); uv.push((a + 1) / 2, 1 - (b < 0 ? v[1] : v[0]) / BOARD[1]); }
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { p, uv, ix };
}

// Keep just the moving vertices at rest. The static hull, hall and
// pontoon already live in the renderer's typed geometry attributes.
export function movingParts(pos, { arm, gang, hinge, armHinge }) {
  const start = arm[0] * 3;
  const rest = pos.array.slice(start, gang[1] * 3);
  return { pos, start, rest, arm, gang, hinge, armHinge, lift: -1, opening: -1 };
}

const ease = t => t * t * (3 - 2 * t);
function turn(part, range, axis, x, y, angle) {
  const a = part.pos.array, r = part.rest, s = sin(angle), c = cos(angle);
  for (let i = range[0] * 3; i < range[1] * 3; i += 3) {
    const j = i - part.start, u = r[j + axis] - x, v = r[j + 1] - y;
    a[i + axis] = r[j + axis] + u * (c - 1) + v * s;
    a[i + 1] = r[j + 1] - u * s + v * (c - 1);
  }
}

export function poseQuay(part, lift, opening) {
  const { pos, arm, gang, hinge, armHinge } = part;
  const bridge = part.lift !== lift, gate = part.opening !== opening;
  if (!bridge && !gate) return;
  if (bridge) turn(part, gang, 0, hinge[0], hinge[1], ease(lift) * .62);
  if (gate) turn(part, arm, 2, armHinge[1], armHinge[0], ease(opening) * 1.45);
  part.lift = lift;
  part.opening = opening;
  // The mesh may be off camera. Merge pending changes until Three uploads
  // them, keeping one range even if nobody looks at this berth for hours.
  const start = (gate ? arm : gang)[0] * 3, end = (bridge ? gang : arm)[1] * 3;
  const pending = pos.updateRanges?.[0];
  if (pending) {
    const next = min(start, pending.start);
    pending.count = max(end, pending.start + pending.count) - next;
    pending.start = next;
  } else pos.addUpdateRange?.(start, end - start);
  pos.needsUpdate = true;
}
