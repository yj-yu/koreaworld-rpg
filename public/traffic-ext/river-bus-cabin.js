// The Han river bus you can ride: the boat of ./boat-models.js (or ./boat-details.js) with its cabin opened and furnished, and the solid parts of
// walls, seats and rails. Loaded only when a boat is near (public/hanriver/bus-aboard.js).
// Known: one passenger deck for 199 people with 190 seats, wide windows round it, a view ahead (city of Seoul). The arrangement is an ESTIMATE:
// 168 seats in rows of 3, 4 and 3, doors amidships, toilet and snack counter aft, an open deck at the stern. No operator, brand or name.
import { riverBus, fitRiverBus, livery, HULL } from './boat-models.js';
import { openKit, kit, plan, walls, block, tube, sweep, poly, PAINT, STEEL } from './boat-geometry.js';
import { ROOM, GLOSS, TUBE, part, rect, sheetAt, openWalls, partition, leaf, guard, solidBlock, strip, shade, pieces, seats } from './boat-cabin.js';
const { max, min, abs, hypot } = Math;

export const KX = 9.5 / 9.94, KZ = 35 / 33.5; // builders work in the size the hull is drawn in, everything is set to 35 x 9.5 m at the end
const Y = 1.6, TOP = 4.2, CEIL = 4.12, T = 0.1, DOOR = [-3.65, -1.25], HEAD = 3.8, PITCH = 0.52, AFT = -9.75;
export const FLOOR = Y;
/** where people come aboard, both sides alike: side, ahead, width */
export const BUS_DOOR = { x: 4.4 * KX, z: (DOOR[0] + DOOR[1]) / 2 * KZ, w: (DOOR[1] - DOOR[0]) * KZ };
const ROWS = [...Array.from({ length: 10 }, (_, k) => 0.05 + k * 0.8), ...Array.from({ length: 7 }, (_, k) => -4.4 - k * 0.8)], BLOCKS = [[-3.42, 3], [0, 4], [3.42, 3]];
// the first rows are narrower, the cabin rounds in there
const block3 = (x, n, z) => (n === 3 && z > 6.9 ? [x - Math.sign(x) * PITCH / 2, 2] : [x, n]);
export const BUS_SEATS = ROWS.flatMap(z => BLOCKS.flatMap(([x0, n0]) => { const [x, n] = block3(x0, n0, z); return Array.from({ length: n }, (_, k) => ({ at: [(x + (k - (n - 1) / 2) * PITCH) * KX, Y, z * KZ], yaw: 0 })); }));
/** places for people who stand: by the front windows, on the open deck, at the counter */
export const BUS_STAND = [[-1.9, 8.9, 0.1], [1.7, 8.7, -0.2], [0.3, 9.1, 0], [-1.7, -14.3, 3.0], [1.9, -14.5, 2.6], [0.2, -14.9, 3.2]].map(([x, z, yaw]) => ({ at: [x * KX, Y, z * KZ], yaw }));
export const BUS_CREW = [{ at: [3.55 * KX, Y, -11.9 * KZ], yaw: -Math.PI / 2 }];

const BLUE = [0.012, 0.13, 0.56], INSIDE = [0.84, 0.85, 0.84], DARK = [0.1, 0.11, 0.12], FLOORING = [0.27, 0.3, 0.33], AISLE = [0.2, 0.23, 0.27], SEAT = [0.05, 0.14, 0.34], WHITE = [0.88, 0.89, 0.88], OAK = [0.48, 0.34, 0.2], GREY = [0.55, 0.57, 0.58], YEL = [0.82, 0.55, 0.04];

// outline of a deck house with corners at the jambs of the doors, the same on every height, so that the doorways stand upright
function outline(hw, zf, rf) {
  const P = plan(kit(0), hw, -13, zf, 0.45, rf), n = P.length / 4, s = P.slice(n, 2 * n), a = P.slice(2 * n, 3 * n), b = P.slice(3 * n);
  return { P: [...P.slice(0, n), ...s, [-hw, 6.4], [-hw, DOOR[1]], [-hw, DOOR[0]], ...a, [-1.2, -13], [1.2, -13], ...b, [hw, DOOR[0]], [hw, DOOR[1]], [hw, 6.4]], n };
}
/**
 * make(open): builder of the outside. Returns G (geometry kit) and glass (positions), both with the leaves of the +x doors first and of the -x doors
 * last: sides[s] = how many index entries and glass numbers they take; solids, and leaves[s] = the solid part of the closed door at side s
 */
export function busAboard(make = open => riverBus(0, open), hull = null) {
  const G = make(true), K = openKit(0), S = [], glass = []; G.lod = 0; const both = f => { f(1); f(-1); };
  const o0 = outline(4.4, 11.7, 2.7), o1 = outline(4.4, 11.5, 2.7), o2 = outline(4.32, 10.1, 2.7), low = walls(K, o0.P, 1.58, o1.P, 2.2, HULL), w = walls(K, o1.P, 2.2, o2.P, TOP, HULL), n = o0.n, N = o0.P.length;
  // points of the outline: 0..n-1 front corner at +x, ..2n-1 front corner at -x, 2n = z 6.4, 2n+1 and 2n+2 the jambs at -x, stern corner, 3n+3, 3n+4 the stern doors, stern corner, 4n+5, 4n+6 the jambs at +x, 4n+7
  const hole = (W, q0, q1, y0, y1, door) => K.holes.push({ W, q0, q1, y0, y1, ...(door && { door }) }), bar = (q, bw = 0.12, col = HULL) => K.bars.push([w, q, 2.32, 3.8, bw, col]);
  for (const W of [low, w]) { hole(W, 2 * n + 1, 2 * n + 2, 1.58, HEAD, true); hole(W, 4 * n + 5, 4 * n + 6, 1.58, HEAD, true); hole(W, 3 * n + 3, 3 * n + 4, 1.58, HEAD, true); }
  hole(w, 4 * n + 6, N + 2 * n + 1, 2.34, 3.78); // +x side ahead of the door, front and -x side in one band
  hole(w, 2 * n + 2, 2 * n + 3, 2.34, 3.78); hole(w, 4 * n + 4, 4 * n + 5, 2.34, 3.78); hole(w, 3 * n + 2.2, 3 * n + 2.85, 2.4, 3.7); hole(w, 3 * n + 4.15, 3 * n + 4.8, 2.4, 3.7);
  for (let k = 0; k <= 4; k++) { bar(4 * n + 6 + k / 4); bar(2 * n + k / 4); bar(2 * n + 2 + k / 4); bar(4 * n + 4 + k / 4); } for (let k = 0; k <= 5; k++) bar(n - 1 + k / 5, 0.07, DARK); bar(0, 0.12); bar(2 * n - 1, 0.12);
  const look = { out: HULL, inside: INSIDE, t: T }; S.push(...openWalls(G, glass, K, low, look), ...openWalls(G, glass, K, w, look));
  both(s => { sweep(G, [[s * 4.42, 1.98, -12.4], [s * 4.42, 1.98, DOOR[0] - 0.1]], 0.05, 0.1, BLUE); sweep(G, [[s * 4.42, 1.98, DOOR[1] + 0.1], [s * 4.42, 1.98, 8.6]], 0.05, 0.1, BLUE); block(G, s * 4.44, HEAD, (DOOR[0] + DOOR[1]) / 2, 0.12, 0.14, 2.6, BLUE); });
  livery(G);

  // floor, ceiling with light strips and hand rails, roof over it
  if (hull) S.push(hull); const inner = plan(kit(0), 4.3, -12.9, 10.4, 0.4, 2.6), roof = plan({ lod: 1 }, 4.78, -13.6, 11.1, 0.6, 3.0);
  sheetAt(G, inner, Y, FLOORING); for (const x of [-1.72, 1.72]) sheetAt(G, rect(x - 0.6, x + 0.6, AFT, 8.2), Y + 0.006, AISLE); sheetAt(G, rect(-4.2, 4.2, DOOR[0] + 0.05, DOOR[1] - 0.05), Y + 0.01, AISLE); both(s => sheetAt(G, rect(min(s * 4.0, s * 4.4), max(s * 4.0, s * 4.4), DOOR[0], DOOR[1]), Y + 0.014, YEL));
  sheetAt(G, plan(kit(0), 4.26, -12.9, 10.0, 0.4, 2.6), CEIL, WHITE, ROOM, -1); S.push(part(roof, CEIL, TOP + 0.24, { room: true }));
  for (let z = -11.4; z < 9; z += 2.3) for (const x of [-1.72, 1.72]) strip(G, x, CEIL - 0.01, z, 0.16, 1.7);
  both(s => { for (const z of [-3.9, -1.0]) { tube(G, [[s * 2.62, Y, z], [s * 2.62, CEIL, z]], 0.022, YEL, GLOSS, 6); S.push(part(rect(s * 2.62 - 0.03, s * 2.62 + 0.03, z - 0.03, z + 0.03), Y, CEIL, { in: true, see: true })); } });

  // seats
  for (const z of ROWS) for (const [x0, n0] of BLOCKS) { const [x, c] = block3(x0, n0, z); seats(G, S, x, Y, z, c, 1, { col: SEAT, pitch: PITCH }); }
  // screens over the front windows and by the doors: left blank of names
  both(s => { block(G, s * 1.3, 3.72, 8.05, 1.15, 0.36, 0.06, DARK, GLOSS); block(G, s * 1.3, 3.75, 8.015, 1.05, 0.28, 0.01, [0.12, 0.3, 0.5], TUBE.map((v, i) => (i ? -0.7 : v))); });

  // aft: toilet to port, snack counter to starboard, the passage to the stern doors between them
  partition(G, S, 1.35, -12.88, 1.35, AFT, Y, CEIL); partition(G, S, 1.35, AFT, 4.28, AFT, Y, CEIL); leaf(G, 1.31, Y, -11.2, -1, 0); block(G, 1.3, Y + 1.55, -10.5, 0.02, 0.24, 0.24, [0.1, 0.25, 0.5], GLOSS);
  partition(G, S, -4.28, AFT, -2.95, AFT, Y, CEIL, { see: true });
  solidBlock(G, S, -2.1, Y, -11.3, 0.5, 1.02, 2.5, OAK, ROOM, { see: true }); block(G, -2.1, Y + 1.02, -11.3, 0.62, 0.04, 2.6, GREY, GLOSS); solidBlock(G, S, -4.0, Y, -11.3, 0.5, 0.9, 2.9, WHITE); block(G, -4.0, Y + 0.9, -11.3, 0.54, 0.04, 2.9, GREY, GLOSS);
  block(G, -4.0, Y + 0.94, -10.7, 0.4, 0.42, 0.6, DARK, GLOSS); solidBlock(G, S, -3.96, Y, -12.55, 0.6, 1.9, 0.6, GREY, GLOSS); block(G, -2.05, Y + 1.06, -10.7, 0.05, 0.22, 0.32, DARK, GLOSS); block(G, -2.1, Y + 1.06, -12.0, 0.4, 0.26, 0.7, [0.5, 0.57, 0.58], GLOSS); S.push(part(rect(-2.4, -1.85, -12.9, -12.5), Y, Y + 1.0, { in: true, see: true }));
  // cabinets in the round front corners, under the windows
  both(s => { const P = [0, 1, 2, 3, 4, 5, 6].map(k => { const a = 0.06 + k / 6 * 1.42; return [s * (1.7 + 2.66 * Math.cos(a)), 8.9 + 2.66 * Math.sin(a)]; }), [a, b] = [P[0], P[6]]; sheetAt(G, s > 0 ? P : [...P].reverse(), Y + 0.58, WHITE); poly(G, [[a[0], Y, a[1]], [b[0], Y, b[1]], [b[0], Y + 0.58, b[1]], [a[0], Y + 0.58, a[1]]], OAK, ROOM, [-s, 0, -1]); S.push(part(P, Y, Y + 0.6, { in: true, see: true, guard: 0.7 })); });
  // life jackets under the front windows, extinguisher
  solidBlock(G, S, 0, Y, 9.85, 3.2, 0.42, 0.4, [0.75, 0.3, 0.06], ROOM, { see: true }); block(G, 0, Y + 0.42, 9.85, 3.3, 0.03, 0.44, WHITE, ROOM); block(G, 1.28, Y + 0.3, -10.1, 0.14, 0.5, 0.16, [0.7, 0.05, 0.03], GLOSS);
  // the open deck at the stern: its rails are drawn with the hull
  guard(G, S, [[4.6, -13.1], [4.6, -15.45], [-4.6, -15.45], [-4.6, -13.1]], 1.59, 1.1, { draw: false });
  shade(G);

  // closed doors: two glazed leaves at each side
  const base = G.i.length, gBase = glass.length, sides = {}, leaves = {}, shut = s => { const i0 = G.i.length, g0 = glass.length, x = s * 4.36, m = (DOOR[0] + DOOR[1]) / 2;
    for (const e of [-1, 1]) { const z = m + e * 0.6; for (const k of [-1, 1]) block(G, x, Y, z + k * 0.555, 0.06, HEAD - Y, 0.09, BLUE, PAINT); for (const [y, h] of [[Y, 0.16], [Y + 1.0, 0.08], [HEAD - 0.12, 0.12]]) block(G, x, y, z, 0.06, h, 1.02, BLUE, PAINT); tube(G, [[x, Y + 0.95, z - e * 0.45], [x, Y + 1.35, z - e * 0.45]], 0.03, WHITE, STEEL, 5); const g = [[x, Y + 0.16, z - 0.51], [x, Y + 0.16, z + 0.51], [x, HEAD - 0.12, z + 0.51], [x, HEAD - 0.12, z - 0.51]]; for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...g[j]); }
    leaves[s] = part(rect(x - 0.05, x + 0.05, ...DOOR), Y - 0.05, HEAD, { in: true }); sides[s] = { index: G.i.length - i0, glass: glass.length - g0 }; };
  shut(-1); shut(1); const cut = base + sides[-1].index, gCut = gBase + sides[-1].glass;
  G.i = [...G.i.slice(cut), ...G.i.slice(0, cut)]; const gl = [...glass.slice(gCut), ...glass.slice(0, gCut)];
  fitRiverBus(G); for (let i = 0; i < gl.length; i += 3) { gl[i] *= KX; gl[i + 2] *= KZ; }
  const fit = p => (p === hull ? p : { ...p, pts: p.pts.map(([x, z]) => [x * KX, z * KZ]), ...(p.rise && { rise: [p.rise[0] * KZ, p.rise[1], p.rise[2] * KZ, p.rise[3]] }) });
  return { G, glass: gl, solids: S.map(fit), leaves: { 1: fit(leaves[1]), [-1]: fit(leaves[-1]) }, sides };
}
/** Which part of the index (or glass) list to draw, and what is solid, with the doors in o = { 1: open?, -1: open? } */
export const busRange = (A, total, key, o) => { const a = o[1] ? A.sides[1][key] : 0; return [a, total - a - (o[-1] ? A.sides[-1][key] : 0)]; };
export const busParts = (A, o) => [...A.solids, ...[1, -1].filter(s => !o[s]).map(s => A.leaves[s])];
