// The coastal passenger ship you can walk about in: the same ship as coastalFerry in ./boat-models.js (46 x 11 m, same outline and colours) with
// its doors open, see-through windows, rooms on four levels and the stairs between them. Loaded on demand for the nearest ship only
// (public/hanriver/port-boats.js); every other ship stays the closed model.
//   lower deck  0.6 m  floor seating cabin, crew cabins, engine room       main deck  3.0 m   seat saloon, shop, toilets, side passage
//   promenade   5.83 m seat saloon, floor seating room, open stern deck    sun deck   8.33 m  benches, wheelhouse
// The layout (seat blocks, a warm floor room to sit or lie down in, a small shop by the doors) is the usual one of Korean coastal
// passenger ships, estimated; it follows no particular vessel. Portholes on the lower deck are lit discs, not see-through (simplified).
import { vesselFor, upperRoom, fittings, bridgeControls } from './vessel-fittings.js';
import { coastalFerry } from './boat-models.js';
import { kit, plan, spans, block, poly, tube, lathe, buoy, rail, PAINT, DECK, STEEL } from './boat-geometry.js';
import { ROOM, GLOSS, TUBE, part, rect, pieces, cut, sheetAt, deckParts, openWalls, partition, leaf, steps, guard, seats, solidBlock, strip, shade } from './boat-cabin.js';

const W = [0.93, 0.94, 0.94], WALL = [0.86, 0.84, 0.77], CEIL = [0.9, 0.9, 0.87], VINYL = [0.42, 0.46, 0.47], WARM = [0.62, 0.42, 0.2], NAVY = [0.08, 0.16, 0.34], RED = [0.72, 0.045, 0.035], K = [0.05, 0.055, 0.065], GR = [0.42, 0.45, 0.47], WOOD = [0.5, 0.32, 0.16], GREEN = [0.02, 0.5, 0.2];
const Y0 = 0.6, Y1 = 3.0, Y2 = 5.83, Y3 = 8.33;
// stair holes [x0, x1, z0, z1]
const H1 = [-0.6, 0.6, -2.0, 0.75], H2 = [-0.6, 0.6, -1.4, 1.25], H3 = [0.4, 1.4, -12.7, -10.85], HS = s => (s > 0 ? [2.7, 3.7, -19.75, -17.85] : [-3.7, -2.7, -19.75, -17.85]);
/** where people come aboard, both sides alike: side and ahead of the middle, top of the coaming above the water, width; the deck inside is at 3.0 m */
export const FERRY_DOOR = { x: 5.42, z: 3.55, y: 3.33, w: 1.6 };

/** make = the outside to start from: undefined for the normal model, or the detailed coastalFerry of ./boat-details.js. Returns { G, glass, parts, spots } */
export function ferryCabin(make, route) {
  const vessel = vesselFor(route);
  const G = make ? make(true, vessel) : coastalFerry(0, true, vessel), { H, top, w1, w2, b0, bridge: b1, h } = G.on, glass = [], S = [], R = kit(0), both = f => { f(1); f(-1); };
  if (vessel) fittings(G, S, vessel);
  // the door of the wheelhouse goes on up through the window band
  for (const d of h.holes.filter(d => d.W === b0 && d.door)) { d.y1 = b0.y1; h.holes.push({ ...d, W: b1, y0: b1.y0, y1: 10.2 }); }
  S.push(...openWalls(G, glass, h, w1, { inside: WALL, dado: [3.85, [0.45, 0.5, 0.54]], curtain: [0.16, 0.3, 0.46] }), ...openWalls(G, glass, h, w2, { inside: WALL, dado: [6.55, [0.5, 0.36, 0.22]], curtain: [0.62, 0.52, 0.36] }), ...openWalls(G, glass, h, b0, { inside: WALL }), ...openWalls(G, glass, h, b1, { inside: WALL }));
  // stair holes through the decks. The top treads of the outside stairs lie in the same height and are put back
  cut(G, H1, 2.95, 3.05); both(s => cut(G, HS(s), 5.6, 5.85)); cut(G, H2, 5.6, 5.85); cut(G, H3, 8.12, 8.36);
  both(s => block(G, s * 3.2, 5.78, -18.0, 0.9, 0.05, 0.22, [0.7, 0.72, 0.74], STEEL)); block(G, 0.9, 8.28, -11.0, 0.9, 0.05, 0.23, [0.7, 0.72, 0.74], STEEL);
  const edge = ([x0, x1, z0, z1], y0, y1) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], c = [(x0 + x1) / 2, (z0 + z1) / 2]; q.forEach((p, i) => { const n = q[(i + 1) % 4], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; poly(R, [[p[0], y0, p[1]], [n[0], y0, n[1]], [n[0], y1, n[1]], [p[0], y1, p[1]]], W, PAINT, [c[0] - m[0], 0, c[1] - m[1]]); }); };
  edge(H1, 2.8, 3.0); edge(H2, 5.45, Y2); edge(H3, 8.05, Y3); both(s => edge(HS(s), 5.62, Y2));

  // ── solid decks and sides ──
  const T = [0, 0.2, 0.4, 0.55, 0.66, 0.72, 0.78, 0.84, 0.9, 0.95, 0.985], half = y => T.map(t => { const p = H.at(t, y); return [p[0], p[2]]; });
  const main = half(3.0), low = half(0.6), side = (L, s, d) => L.map(([x, z]) => [s * Math.max(0.02, x + d), z]);
  for (let i = 0; i + 1 < T.length; i++) {
    const [a, b] = [main[i], main[i + 1]], q = [[-a[0], a[1]], [a[0], a[1]], [b[0], b[1]], [-b[0], b[1]]]; S.push(...deckParts(q, 2.86, Y1, [H1]));
    both(s => { // plating with the bulwark
      const o = side(main, s, 0.02), n = side(main, s, -0.2), y = Math.max(top(T[i]), top(T[i + 1])) + 0.08; S.push(part([o[i], o[i + 1], n[i + 1], n[i]], -9, y, { see: true }));
    });
  }
  { const a = main[0], z = a[1] + 0.12; S.push(part(rect(-a[0], a[0], a[1], a[1] + 0.2), -9, 3.33, { see: true })); guard(R, S, [[-a[0] + 0.1, z], [a[0] - 0.1, z]], 3.3, 0.8); }
  S.push(part(rect(-1.2, 1.2, 20.6, 21.6), Y1, 5.1, { see: true }));
  const D2 = plan(G, 5.35, -20.4, 13.3, 0.6, 2.4), D3 = plan(G, 4.45, -13.4, 11.2, 0.6, 2.0);
  S.push(...deckParts(D2, 5.62, Y2, [HS(1), HS(-1), H2]), ...deckParts(D3, 8.15, Y3, [H3]), part(plan(kit(1), 4.0, 5.55, 11.2, 0.5, 1.3), 10.35, 10.51));
  // funnel with its base, bridge wings, rescue boat, rafts: solid
  S.push(part(rect(-1.7, 1.7, -9.8, -4.7), Y3, 8.63), part(rect(-1.12, 1.12, -9.3, -5.4), Y3, 11.96), part(rect(-3.0, 0.7, -12.75, -11.15), Y3 + 0.05, 9.6, { see: true }));
  both(s => { S.push(part(s > 0 ? rect(3.72, 5.25, 8.15, 9.85) : rect(-5.25, -3.72, 8.15, 9.85), Y3 - 0.2, 9.7, { see: true })); S.push(part(s > 0 ? rect(3.2, 3.9, -3.3, 1.3) : rect(-3.9, -3.2, -3.3, 1.3), Y3, 9.1, { in: true, see: true })); });
  both(s => { for (const z of [-2.8, -1.4, 0, 1.4]) S.push(part(rect(s > 0 ? 0.25 : -1.75, s > 0 ? 1.75 : -0.25, z - 0.28, z - 0.2), Y3, 9.15, { in: true, see: true })); for (const z of [-15.6, -14.2]) S.push(part(rect(s > 0 ? 1.1 : -3.7, s > 0 ? 3.7 : -1.1, z + 0.2, z + 0.28), Y2, 6.65, { in: true, see: true })); });
  // rails you cannot fall through: the decks above have theirs drawn already, the side passage gets one with a gap where people come aboard
  const ring = (P, d) => P.concat([P[0]]).map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [x - x / l * d, z - z / l * d]; });
  guard(R, S, ring(D2, 0.14), Y2, 1.05, { draw: false }); guard(R, S, ring(D3, 0.14), Y3, 1.05, { draw: false });
  both(s => {
    const line = (z0, z1) => { const n = Math.max(1, Math.round((z1 - z0) / 4)), P = []; for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; let t = 0.5; for (let j = 0; j < 12; j++) t += (z - H.at(t, 3.2)[2]) / 45; P.push([s * (H.at(t, 3.2)[0] - 0.08), z]); } return P; };
    guard(R, S, line(-22.75, FERRY_DOOR.z - FERRY_DOOR.w / 2), 3.3, 0.8); guard(R, S, line(FERRY_DOOR.z + FERRY_DOOR.w / 2, 13.5), 3.3, 0.8);
    block(R, s * 5.2, 3.0, FERRY_DOOR.z, 0.36, 0.18, 1.5, [0.82, 0.62, 0.05], DECK); // step inside the gate
    // rails round the open stair heads
    const [x0, x1, z0, z1] = HS(s); guard(R, S, [[x0, z1], [x0, z0], [x1, z0], [x1, z1]], Y2);
    steps(kit(0), S, s * 3.2, 0.9, -20.3, Y1, -17.9, Y2, { fill: true }); // drawn by the outside model
  });
  { const [x0, x1, z0, z1] = H3; guard(R, S, [[x0, z1], [x0, z0], [x1, z0], [x1, z1]], Y3); steps(kit(0), S, 0.9, 0.9, -13.2, Y2, -10.9, Y3, { fill: true }); }

  // ── the rooms' own floors and ceilings ──
  const in1 = plan(G, 4.45, -17.1, 13.05, 0.45, 1.4), in2 = plan(G, 3.85, -10.4, 10.5, 0.45, 1.3), inB = plan(G, 3.62, 5.98, 10.25, 0.35, 0.95);
  sheetAt(R, in1, 3.012, VINYL, GLOSS, 1, [H1]); sheetAt(R, in1, 5.45, CEIL, ROOM, -1, [H2]);
  sheetAt(R, in2, 5.845, VINYL, GLOSS, 1, [H2]); sheetAt(R, in2, 8.05, CEIL, ROOM, -1);
  sheetAt(R, inB, 8.352, [0.2, 0.24, 0.28], ROOM, 1); sheetAt(R, inB, 10.3, CEIL, ROOM, -1);
  // ceiling linings hang below the decks: heads and the camera stop at them
  S.push(...deckParts(in1, 5.43, 5.62, [H2]), ...deckParts(in2, 8.03, 8.15, [], { room: true }), ...deckParts(inB, 10.28, 10.35, [], { room: true }));
  for (const [y, zs, xs] of [[5.44, [-15.5, -12.5, -9.7, -6.9, -4.1, 2.9, 5.6, 8.4, 11], [-2.05, 2.05]], [8.04, [-8.8, -6, -3.2, 2.4, 5, 7.8], [-2.4, 2.4]]]) for (const z of zs) for (const x of xs) strip(R, x, y, z, 0.26, 1.35);
  strip(R, 0, 5.44, 3.6, 1.3, 0.26); strip(R, 0, 10.29, 7.6, 0.8, 0.2);

  // ── stairs in the middle of the ship: main deck up to the promenade, and underneath it down to the lower deck ──
  steps(R, S, 0, 1.2, 2.0, Y1, -1.4, Y2, { rails: false }); steps(R, S, 0, 1.2, 1.2, Y0, -2.0, Y1, { rails: false });
  both(s => {
    partition(R, S, s * 0.64, -2.0, s * 0.64, 1.3, Y1, 5.62); partition(R, S, s * 0.64, 1.3, s * 0.64, 2.0, Y1, 3.95); // casing
    tube(R, [[s * 0.55, 3.95, 2.0], [s * 0.55, 6.6, -1.2]], 0.024, [0.75, 0.76, 0.78], STEEL); tube(R, [[s * 0.55, 1.5, 1.2], [s * 0.55, 3.8, -1.9]], 0.024, [0.75, 0.76, 0.78], STEEL);
    partition(R, S, s * 0.64, -2.0, s * 0.64, 1.2, Y0, 2.86);
  });
  partition(R, S, -0.64, -2.05, 0.64, -2.05, Y0, 2.86); // closed below the stair head
  guard(R, S, [[0.64, -1.4], [0.64, 1.29], [-0.64, 1.29], [-0.64, -1.4]], Y2, 1.0);

  // ── main deck: saloon with seats fore and aft, lobby and shop by the side doors, toilets aft ──
  for (let k = 0; k < 6; k++) { const z = 5.7 + k * 0.95; seats(R, S, 0, Y1, z, 5, 1, { col: vessel?.cloth ?? NAVY }); both(s => seats(R, S, s * 3.575, Y1, z, 3, 1, { col: vessel?.cloth ?? NAVY })); }
  // Leave room for a baggage rack on services with a second seating or sleeping cabin.
  // Fewer rows also keep detailed models within the 16-bit index budget.
  const rows = !vessel || vessel.room === 'floor' ? 9 : vessel.room === 'saloon' ? 6 : 7;
  if (rows < 9) both(s => {
    solidBlock(R, S, s * 3.58, Y1, -11.93, 1.56, 0.57, 0.65, vessel.band);
    for (const x of [-0.74, 0.74]) block(R, s * 3.58 + x, Y1 + 0.57, -11.93, 0.07, 0.86, 0.65, GR, STEEL);
    block(R, s * 3.58, Y1 + 1.43, -11.93, 1.56, 0.06, 0.65, GR, STEEL);
    for (const x of [-0.45, 0, 0.45]) block(R, s * 3.58 + x, Y1 + 0.57, -11.92, 0.4, x ? 0.61 : 0.73, 0.48, x ? NAVY : vessel.trim, ROOM);
  });
  for (let k = 0; k < rows; k++) {
    const z = -4.3 - k * (rows === 9 ? 0.95 : 6.3 / (rows - 1));
    seats(R, S, 0, Y1, z, 5, 1, { col: vessel?.cloth ?? NAVY });
    both(s => seats(R, S, s * 3.575, Y1, z, 3, 1, { col: vessel?.cloth ?? NAVY }));
  }
  // screen and life jacket lockers at the front
  solidBlock(R, S, 0, Y1, 12.6, 3.6, 0.95, 0.5, [0.8, 0.8, 0.76]); block(R, 0, 4.3, 12.82, 1.7, 0.95, 0.07, K, GLOSS); poly(R, [[-0.8, 4.36, 12.78], [0.8, 4.36, 12.78], [0.8, 5.2, 12.78], [-0.8, 5.2, 12.78]], [0.1, 0.3, 0.5], TUBE, [0, 0, -1]);
  for (const x of [-1.2, 0, 1.2]) block(R, x, 3.25, 12.34, 0.95, 0.5, 0.02, [0.92, 0.27, 0.06], ROOM);
  // shop: counter, shelves, drinks fridge on the +x side between the aft seats and the door
  solidBlock(R, S, 2.75, Y1, -1.0, 0.5, 1.05, 2.6, WOOD); block(R, 2.75, 4.05, -1.0, 0.6, 0.05, 2.7, [0.85, 0.83, 0.78], GLOSS); solidBlock(R, S, 3.6, Y1, 0.75, 1.65, 1.05, 0.4, WOOD); block(R, 3.6, 4.05, 0.75, 1.7, 0.05, 0.5, [0.85, 0.83, 0.78], GLOSS);
  solidBlock(R, S, 3.95, Y1, -2.55, 0.9, 1.95, 0.7, [0.75, 0.77, 0.8]); poly(R, [[3.56, 3.35, -2.19], [4.34, 3.35, -2.19], [4.34, 4.8, -2.19], [3.56, 4.8, -2.19]], [0.55, 0.75, 0.85], [0.1, -1.1], [0, 0, 1]);
  const goods = [[0.8, 0.12, 0.08], [0.95, 0.7, 0.1], [0.1, 0.4, 0.7], [0.1, 0.55, 0.25], [0.9, 0.45, 0.1], [0.85, 0.85, 0.8]];
  S.push(part(rect(4.15, 4.45, -2.1, 0.5), Y1, 4.0, { in: true, see: true }));
  for (const [j, y] of [3.35, 3.65].entries()) { block(R, 4.3, y - 0.03, -0.8, 0.28, 0.03, 2.5, [0.7, 0.7, 0.68], ROOM); for (let k = 0; k < 11; k++) block(R, 4.28, y, -1.92 + k * 0.225, 0.2, 0.14 + 0.05 * ((k * 7 + j) % 3), 0.17, goods[(k + j * 2) % 6], ROOM); }
  block(R, 2.75, 4.1, -1.6, 0.3, 0.22, 0.28, K, GLOSS); for (let k = 0; k < 5; k++) block(R, 2.75, 4.1, -0.9 + k * 0.24, 0.3, 0.12, 0.18, goods[k], ROOM);
  // information desk side: notice board, bin, water cooler on the -x side
  block(R, -4.4, 3.95, 0.6, 0.04, 1.0, 1.6, [0.15, 0.3, 0.42], ROOM); for (const [y, z] of [[4.05, 0.05], [4.05, 0.6], [4.5, 0.3], [4.45, 0.95]]) block(R, -4.36, y, z, 0.02, 0.38, 0.3, [0.92, 0.92, 0.86], ROOM);
  solidBlock(R, S, -4.2, Y1, -2.4, 0.4, 1.25, 0.4, [0.88, 0.89, 0.9]); lathe(R, [-4.2, 4.25, -2.4], [[0.13, 0], [0.15, 0.06], [0.15, 0.34], [0.06, 0.4]], [0.35, 0.6, 0.8], GLOSS); solidBlock(R, S, -4.22, Y1, -1.7, 0.36, 0.75, 0.36, GR);
  for (let k = 0; k < 3; k++) block(R, -4.15, Y1, -0.6 + k * 0.62, 0.42, 0.42, 0.5, [0.3, 0.32, 0.36], ROOM); S.push(part(rect(-4.4, -3.92, -0.9, 0.95), Y1, 3.45, { in: true, see: true }));
  // toilets in the aft corners with a vestibule between them
  both(s => { partition(R, S, s * 2.55, -17.1, s * 2.55, -13.0, Y1, 5.45, { col: [0.8, 0.82, 0.8], gap: [2.6, 3.35] }); partition(R, S, s * 2.55, -13.0, s * 4.45, -13.0, Y1, 5.45, { col: [0.8, 0.82, 0.8] });
    sheetAt(R, s > 0 ? rect(2.6, 4.44, -16.6, -13.05) : rect(-4.44, -2.6, -16.6, -13.05), 3.02, [0.35, 0.5, 0.52], GLOSS); partition(R, S, s * 3.35, -15.4, s * 4.45, -15.4, Y1, 5.0, { t: 0.04, col: [0.6, 0.72, 0.74] });
    lathe(R, [s * 3.95, Y1, -16.2], [[0.17, 0], [0.13, 0.2], [0.24, 0.4], [0.2, 0.42]], W, GLOSS); solidBlock(R, S, s * 4.2, Y1 + 0.2, -16.2, 0.2, 0.7, 0.42, W, GLOSS); block(R, s * 4.2, Y1 + 0.75, -14.2, 0.42, 0.14, 0.7, W, GLOSS); S.push(part(s > 0 ? rect(3.99, 4.45, -14.55, -13.85) : rect(-4.45, -3.99, -14.55, -13.85), Y1, 3.9, { in: true, see: true })); block(R, s * 4.42, 4.2, -14.2, 0.02, 0.7, 0.6, [0.65, 0.75, 0.8], [0.1, -0.7]); strip(R, s * 3.5, 5.44, -14.9, 0.2, 1.2);
    block(R, s * 2.5, 5.05, -14.12, 0.03, 0.26, 0.26, s > 0 ? [0.75, 0.12, 0.15] : [0.08, 0.2, 0.55], TUBE);
    solidBlock(R, S, s * 2.25, Y1, -15.9, 0.45, 0.9, 1.6, [0.75, 0.78, 0.78]); // luggage shelf
  });
  // green exit lamps over the doors, extinguishers
  both(s => { block(R, s * 4.42, 5.12, 3.55, 0.05, 0.2, 0.5, GREEN, TUBE); block(R, s * 0.86, 5.12, -17.05, 0.5, 0.2, 0.05, GREEN, TUBE); block(R, s * 3.82, 7.8, 6.33, 0.05, 0.18, 0.45, GREEN, TUBE); });
  for (const [x, y, z] of [[-4.32, Y1, 2.5], [4.32, Y1, -3.15], [-3.72, Y2, -2.4], [3.72, Y2, 5.55], [3.45, Y3, 6.25]]) lathe(R, [x, y + 0.05, z], [[0.075, 0], [0.08, 0.36], [0.04, 0.42], [0.03, 0.5]], RED, GLOSS, { n: 8 });

  // ── promenade deck: seats forward, warm floor room aft ──
  for (const z of [2.4, 3.35, 4.3, 7.8, 8.75]) { seats(R, S, 0, Y2, z, 4, 1, { col: [0.32, 0.1, 0.12] }); if (z < 8.5) both(s => seats(R, S, s * 3.27, Y2, z, 2, 1, { col: [0.32, 0.1, 0.12] })); }
  both(s => {
    if (upperRoom(R, S, vessel, s, Y2)) return;
    const x0 = 0.75, x1 = 3.85, P = s > 0 ? rect(x0, x1, -9.9, -3.1) : rect(-x1, -x0, -9.9, -3.1); block(R, s * 2.3, Y2, -6.5, 3.1, 0.2, 6.8, WOOD, ROOM); sheetAt(R, P, Y2 + 0.205, WARM, GLOSS); S.push(part(P, Y2, Y2 + 0.205));
    partition(R, S, s * x0, -9.9, s * x0, -3.1, Y2 + 0.2, Y2 + 0.75, { col: WOOD, gap: [2.8, 4.0], h: 0, see: true }); partition(R, S, s * x0, -3.1, s * x1, -3.1, Y2, Y2 + 1.3, { col: WOOD, see: true });
    for (let k = 0; k < 7; k++) { block(R, s * (3.45 - 0.1 * (k % 2)), Y2 + 0.21, -9.4 + k * 0.92, 0.3, 0.12, 0.46, k % 3 ? [0.75, 0.72, 0.6] : [0.45, 0.2, 0.22], ROOM); } // pillows
    for (const [k, c] of [[0.35, 0.3], [0.2, 0.16], [0.42, 0.2]].entries()) block(R, s * 3.4, Y2 + 0.21 + k * 0.1, -3.5, 0.7, 0.1, 0.45, [c[0], c[1], 0.3], ROOM); // folded blankets
    solidBlock(R, S, s * 1.0, Y2, -2.75, 0.5, 0.8, 0.3, [0.7, 0.55, 0.35]); for (let k = 0; k < 3; k++) for (const y of [0.12, 0.42]) block(R, s * 1.0 - 0.16 + k * 0.16, Y2 + y, -2.58, 0.1, 0.08, 0.05, [k % 2 ? 0.1 : 0.5, 0.12, 0.12], ROOM); // shoe shelf
  });
  block(R, 0, 6.9, 10.42, 1.3, 0.05, 0.05, K, ROOM);

  // ── wheelhouse ──
  solidBlock(R, S, 0, Y3, 9.55, 4.6, 0.85, 0.7, [0.22, 0.27, 0.3]); block(R, 0, 9.18, 9.5, 4.7, 0.06, 0.8, K, GLOSS);
  for (const [x, c] of [[-1.7, [0.05, 0.35, 0.2]], [-0.95, [0.05, 0.2, 0.4]], [0.95, [0.05, 0.2, 0.4]], [1.7, [0.3, 0.22, 0.05]]]) { block(R, x, 9.24, 9.62, 0.6, 0.42, 0.12, K, GLOSS); poly(R, [[x - 0.26, 9.29, 9.555], [x + 0.26, 9.29, 9.555], [x + 0.26, 9.62, 9.555], [x - 0.26, 9.62, 9.555]], c, TUBE, [0, 0, -1]); }
  for (let k = 0; k < 14; k++) block(R, -0.45 + (k % 7) * 0.15, 9.24, 9.28 + (k > 6 ? 0.14 : 0), 0.05, 0.03, 0.05, k % 4 ? [0.6, 0.62, 0.64] : [0.8, 0.1, 0.05], TUBE);
  bridgeControls(R);
  both(s => { const x = s * 1.3, z = 8.15; lathe(R, [x, Y3, z], [[0.28, 0], [0.28, 0.04], [0.06, 0.06], [0.06, 0.5]], GR, GLOSS, { n: 10 }); block(R, x, 8.85, z, 0.55, 0.12, 0.52, K, ROOM); block(R, x, 8.95, z - 0.26, 0.52, 0.72, 0.1, K, ROOM); S.push(part(rect(x - 0.28, x + 0.28, z - 0.32, z + 0.26), Y3, 9.65, { in: true, see: true })); });
  solidBlock(R, S, 2.75, Y3, 6.75, 1.5, 0.9, 0.9, WOOD); block(R, 2.75, 9.24, 6.75, 1.1, 0.01, 0.75, [0.75, 0.85, 0.88], ROOM); solidBlock(R, S, 0.4, Y3, 6.2, 1.2, 1.7, 0.36, [0.6, 0.63, 0.65]); // chart table, radio and flag cabinet

  // ── lower deck ──
  const hold = side(low, 1, -0.16), z9 = [-17.2, 9.0], L = []; for (let i = 0; i + 1 < T.length; i++) { const [a, b] = [hold[i], hold[i + 1]]; for (const z of [z9[0], ...(i ? [a[1]] : []), z9[1]]) if (z >= z9[0] && z <= z9[1] && z >= a[1] && z <= b[1] && !L.some(p => Math.abs(p[1] - z) < 0.01)) L.push([a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z]); }
  L.sort((a, b) => a[1] - b[1]); const F0 = [...L.map(([x, z]) => [x, z]), ...[...L].reverse().map(([x, z]) => [-x, z])];
  S.push(part(F0, -0.9, Y0)); const iE = -8.0;
  for (const [z0, z1, c, m] of [[-18, iE, [0.2, 0.22, 0.23], GLOSS], [iE, 10, [0.36, 0.38, 0.4], GLOSS]]) for (const q of pieces(F0, [rect(-9, 9, -40, z0), rect(-9, 9, z1, 40)].map(r => [r[0][0], r[1][0], r[0][1], r[2][1]]))) { sheetAt(R, q, Y0, c, m); S.push(...deckParts(q, 2.82, 2.86, [H1])); sheetAt(R, q, 2.84, z1 === iE ? [0.7, 0.72, 0.7] : CEIL, ROOM, -1, [H1]); }
  both(s => {
    for (let i = 0; i + 1 < L.length; i++) { const [x0, za] = L[i], [x1, zb] = L[i + 1]; poly(R, [[s * x0, Y0, za], [s * x1, Y0, zb], [s * x1, 2.84, zb], [s * x0, 2.84, za]], zb <= iE + 0.1 ? [0.72, 0.75, 0.72] : WALL, ROOM, [-s, 0, 0]); S.push(part([[s * x0, za], [s * x1, zb], [s * (x1 + 0.25), zb], [s * (x0 + 0.25), za]], Y0, 2.86, { in: true })); }
    for (let k = 0; k < 11; k++) { const p = H.at(0.13 + k * 0.052, 2.15), i = Math.max(0, L.findIndex(q => q[1] > p[2]) - 1), f = (p[2] - L[i][1]) / ((L[i + 1]?.[1] ?? 9) - L[i][1]), x = L[i][0] + ((L[i + 1]?.[0] ?? 4) - L[i][0]) * f - 0.02; if (p[2] > z9[1]) continue;
      lathe(R, [s * x, 2.12, p[2]], [[0.25, 0], [0.19, -0.04 * s]], [0.7, 0.72, 0.73], GLOSS, { axis: 'x', n: 12, ends: false }); lathe(R, [s * x, 2.12, p[2]], [[0.001, -0.03 * s], [0.19, -0.03 * s]], [0.55, 0.72, 0.82], [0.1, -1.1], { axis: 'x', n: 12, ends: false }); }
  });
  for (const [z, d] of [[z9[0], 1], [z9[1], -1]]) { const x = d > 0 ? L[0][0] : L[L.length - 1][0]; partition(R, S, -x, z, x, z, Y0, 2.86, { col: WALL }); }
  for (const z of [-15, -12, -9.2, -6.4, -3.6, 2.6, 5.4, 7.8]) strip(R, 0, 2.83, z, z > 1.5 ? 0.9 : 0.24, z > 1.5 ? 0.24 : 1.2);
  // floor seating cabin forward: two raised floors with an aisle
  both(s => { const P = pieces(F0, [[s > 0 ? -9 : -0.8, s > 0 ? 0.8 : 9, -40, 40], [-9, 9, -40, 2.4], [-9, 9, 8.6, 40]])[0]; if (!P) return; S.push(part(P, Y0, Y0 + 0.2)); sheetAt(R, P, Y0 + 0.2, WARM, GLOSS); block(R, s * 0.8, Y0, 5.5, 0.06, 0.2, 6.2, WOOD, ROOM); block(R, s * 2.8, Y0, 2.4, 4.0, 0.2, 0.06, WOOD, ROOM);
    for (let k = 0; k < 5; k++) block(R, s * 3.9, Y0 + 0.21, 3.0 + k * 1.0, 0.3, 0.12, 0.46, k % 2 ? [0.75, 0.72, 0.6] : [0.2, 0.3, 0.45], ROOM);
    // passage aft with the crew cabins
    partition(R, S, s * 1.55, iE, s * 1.55, 1.2, Y0, 2.86); partition(R, S, s * 1.55, 1.2, s * 4.6, 1.2, Y0, 2.86); for (const z of [-6.6, -3.8]) leaf(R, s * 1.5, Y0, z, -s, 0);
    block(R, s * 2.3, 1.0, 1.26, 0.7, 0.9, 0.03, [0.92, 0.27, 0.06], ROOM); });
  // engine room: two main engines with gearboxes, generator, switchboard, pipes
  partition(R, S, -4.6, iE, 4.6, iE, Y0, 2.86, { col: [0.72, 0.75, 0.72], gap: [4.2, 5.0], h: 1.95 });
  both(s => {
    const x = s * 1.75, EN = [0.2, 0.38, 0.32]; solidBlock(R, S, x, Y0, -12.2, 1.2, 0.35, 4.2, GR, ROOM); solidBlock(R, S, x, Y0 + 0.35, -12, 0.85, 0.75, 3.2, EN, GLOSS); block(R, x, 1.7, -12, 0.6, 0.25, 3.0, [0.7, 0.72, 0.7], GLOSS);
    for (let k = 0; k < 6; k++) { block(R, x, 1.95, -13.25 + k * 0.5, 0.42, 0.14, 0.36, EN, GLOSS); tube(R, [[x + s * 0.3, 1.75, -13.25 + k * 0.5], [x + s * 0.55, 1.95, -13.25 + k * 0.5]], 0.05, GR, GLOSS); }
    tube(R, [[x + s * 0.55, 1.95, -13.4], [x + s * 0.55, 1.95, -10.6], [x + s * 0.55, 2.8, -10.2]], 0.11, [0.65, 0.66, 0.66], GLOSS, 8); lathe(R, [x, 1.2, -13.9], [[0.38, -0.55], [0.42, 0], [0.42, 0.3]], EN, GLOSS, { axis: 'z', n: 12 }); tube(R, [[x, 0.95, -14.4], [x, 0.85, -17.1]], 0.1, [0.75, 0.76, 0.76], GLOSS, 8);
    S.push(part(rect(x - 0.4, x + 0.4, -17.1, -14.0), Y0, 1.6, { in: true, see: true }));
    guard(R, S, [[s * 0.95, -14.6], [s * 0.95, -9.9]], Y0, 1.0, { col: [0.85, 0.62, 0.04] });
    for (const [y, c, o] of [[2.55, [0.1, 0.45, 0.2], 0.15], [2.4, [0.1, 0.25, 0.6], 0.32], [2.62, [0.75, 0.6, 0.08], 0.5]]) tube(R, [[s * (4.3 - o), y, -17], [s * (4.3 - o), y, -8.3]], 0.05, c, GLOSS, 6);
  });
  solidBlock(R, S, 3.9, Y0, -9.4, 0.5, 1.8, 2.0, [0.62, 0.66, 0.66]); for (let k = 0; k < 4; k++) { block(R, 3.63, 1.75, -10.1 + k * 0.45, 0.03, 0.25, 0.3, [0.9, 0.9, 0.85], TUBE); block(R, 3.63, 1.2, -10.1 + k * 0.45, 0.04, 0.1, 0.1, k % 2 ? RED : GREEN, TUBE); }
  solidBlock(R, S, -3.8, Y0, -9.6, 0.7, 0.9, 1.7, [0.75, 0.6, 0.1], GLOSS); solidBlock(R, S, 0, Y0, -16.4, 1.0, 1.1, 0.6, [0.5, 0.15, 0.1], GLOSS);

  // rooms join the outside in one geometry
  shade(R); const n0 = G.p.length / 3; for (const k of ['p', 'n', 'c', 's']) for (const v of R[k]) G[k].push(v); for (const i of R.i) G.i.push(i + n0);
  return { G, glass, parts: S };
}
/** a kit as small typed arrays for the graphics card */
export function pack(G) {
  const count = G.p.length / 3;
  const map = new Uint32Array(count);
  // A bucket holds the first matching corner plus one. Compare every rounded
  // attribute on collision so seams in paint, shading and normals stay split.
  let capacity = 1;
  while (capacity < count * 2) capacity *= 2;
  const slots = new Uint32Array(capacity), mask = capacity - 1;
  const p = [], n = [], c = [], s = [];
  const quantize = (v, scale) => Math.round(Math.max(-1, Math.min(1, v)) * scale);
  const pos = v => Math.round(v * 2000);
  for (let i = 0; i < count; i++) {
    const j = 3 * i, t = 2 * i;
    const x = pos(G.p[j]), y = pos(G.p[j + 1]), z = pos(G.p[j + 2]);
    const nx = quantize(G.n[j], 127), ny = quantize(G.n[j + 1], 127), nz = quantize(G.n[j + 2], 127);
    const r = quantize(G.c[j], 255), g = quantize(G.c[j + 1], 255), b = quantize(G.c[j + 2], 255);
    const u = quantize(G.s[t], 32767), v = quantize(G.s[t + 1], 32767);
    let slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask;
    while (slots[slot]) {
      const k = slots[slot] - 1, a = 3 * k;
      if (pos(p[a]) === x && pos(p[a + 1]) === y && pos(p[a + 2]) === z &&
          n[4 * k] === nx && n[4 * k + 1] === ny && n[4 * k + 2] === nz &&
          c[a] === r && c[a + 1] === g && c[a + 2] === b &&
          s[2 * k] === u && s[2 * k + 1] === v) break;
      slot = (slot + 1) & mask;
    }
    if (!slots[slot]) {
      slots[slot] = p.length / 3 + 1;
      p.push(G.p[j], G.p[j + 1], G.p[j + 2]);
      n.push(nx, ny, nz, 0);
      c.push(r, g, b);
      s.push(u, v);
    }
    map[i] = slots[slot] - 1;
  }
  const indices = p.length / 3 < 65536 ? new Uint16Array(G.i.length) : new Uint32Array(G.i.length);
  for (let i = 0; i < G.i.length; i++) indices[i] = map[G.i[i]];
  return { p: new Float32Array(p), n: new Int8Array(n), c: new Uint8Array(c), s: new Int16Array(s), i: indices };
}
/** the model as plain arrays, built off the main thread (./coastal-ferry-worker.js) so that walking up to the ship does not stall a frame */
export function packed(make, route) { const { G, glass, parts } = ferryCabin(make, route); return { ...pack(G), glass: new Float32Array(glass), parts }; }
export function loadCabin(fine, signal, route) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const worker = new Worker(new URL('./coastal-ferry-worker.js', import.meta.url), { type: 'module' });
    function finish(settle, value) {
      signal?.removeEventListener('abort', abort);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
      settle(value);
    }
    const abort = () => finish(reject, signal.reason);
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = event => finish(resolve, event.data);
    worker.onerror = worker.onmessageerror = error => finish(reject, error);
    try { worker.postMessage(route ? { fine: !!fine, route } : !!fine); }
    catch (error) { finish(reject, error); }
  });
}
export function cabinGeo(THREE, D) {
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', D.p, 3], ['normal', D.n, 4], ['color', D.c, 3], ['surf', D.s, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n, k !== 'position'));
  g.setIndex(new THREE.BufferAttribute(D.i, 1)); g.computeBoundingSphere(); return g;
}
/** see-through panes: positions only, drawn on both sides */
export const glassGeo = (THREE, P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.computeBoundingSphere(); return g; };
