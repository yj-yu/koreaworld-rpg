// Inside of the large cruise ship: rooms, stairs and the solids you walk on. Measures: ./cruise-plan.js, outside: ./cruise-hull.js.
// The rooms are drawn in blocks, so that only the deck you are on is drawn (./cruise-ship.js):
//   d3       dining room, stair lobbies, arcade, guest services and pub          d45      promenade of shops over two decks, music hall
//   theatre  1,280 seats sloping from deck 4 down to the stage on deck 3         stern    glass lounge over two decks
//   d6       cabins behind the lifeboats                                         cabins   one deck of balcony cabins, the same for decks 7 to 13
//   bridge   wheelhouse and its wings on deck 12                                 top      pool deck, buffet, garden, sports hall
// Rooms face inwards only: from outside the hull covers them, from inside the hull is not drawn, so windows are simply openings.
// The order of the rooms follows public deck lists of this class of ship; sizes of the rooms, furniture and colours are estimates.
import { kit, poly, block, tube, lathe, PAINT, STEEL } from './boat-geometry.js';
import { ROOM, GLOSS, TUBE, part, rect, pieces, sheetAt, deckParts, partition, leaf, steps, guard, solidBlock, strip, shade } from './boat-cabin.js';
import { wall, both } from './cruise-hull.js';
import { Y, STEP, CABINS, CORES, FLIGHT, CASE, DOORS, HB, WING, HOUSE, BLOCK, TOP, PITCH, OPEN, ARM, HUT, HULL_Z, HL, halfAt, railTop, houseAt, frontAt } from './cruise-plan.js';
const { min, max, abs, sin, cos, PI, hypot, round } = Math;

const WH = [0.9, 0.9, 0.88], CREAM = [0.84, 0.79, 0.69], WOOD = [0.46, 0.29, 0.16], DARK = [0.16, 0.12, 0.1], NAVY = [0.08, 0.15, 0.33], TEAL = [0.09, 0.34, 0.38], WINE = [0.36, 0.08, 0.12], GOLD = [0.72, 0.55, 0.24], GR = [0.42, 0.45, 0.47], K = [0.05, 0.055, 0.065], MARBLE = [0.6, 0.53, 0.43], CAR1 = [0.1, 0.14, 0.27], CAR2 = [0.16, 0.2, 0.34], GREEN = [0.12, 0.36, 0.14], CEIL = [0.88, 0.88, 0.86];
const LIT = [0.25, -1], EXIT = [0.03, 0.42, 0.18];
/** the marked way across a boarding lobby, from side door to side door: [across the ship, ahead of the middle of the lobby] */
export const WAY = [[13.6, 0], [8.2, 0], [8.2, -4.3], [-8.2, -4.3], [-8.2, 0], [-13.6, 0]];
const IN = { in: true }, LOW = { in: true, see: true };
const block0 = () => ({ G: { ...kit(0), seats: [], crew: [] }, S: [], glass: [] }); // seats: [x, floor, z, facing x, facing z] ..., crew: places behind the counters
const R4 = (x0, x1, z0, z1) => rect(min(x0, x1), max(x0, x1), z0, z1);
const solid = (S, x0, x1, z0, z1, low, top, o = IN) => { if (abs(x1 - x0) > 1e-3 && z1 - z0 > 1e-3) S.push(part(R4(x0, x1, z0, z1), low, top, o)); };
const hole = c => [-CASE + 0.05, CASE - 0.05, c - FLIGHT, c + FLIGHT];

/** level sheet in two tones, a little darker along the walls as in a real room */
function tiles(G, x0, x1, z0, z1, y, col, m, up, holes, size, tone) {
  const nx = max(1, round((x1 - x0) / size)), nz = max(1, round((z1 - z0) / size)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const e = min(i, nx - 1 - i, k, nz - 1 - k), f = ((i + k) % 2 ? tone : 1) * (e === 0 ? 0.84 : e === 1 ? 0.95 : 1); sheetAt(G, rect(x0 + i * dx, x0 + (i + 1) * dx, z0 + k * dz, z0 + (k + 1) * dz), y, col.map(v => v * f), m, up, holes); }
}
/** floor and ceiling of a room with their solids. holes: stair openings [x0, x1, z0, z1] in the floor (down) and the ceiling (up) */
function room(B, x0, x1, z0, z1, y, h, { floor = CAR1, ceil = CEIL, down = [], up = [], lamps = 0, m = GLOSS, lx = [0], tile = 3.2 } = {}) {
  const P = rect(x0, x1, z0, z1); tiles(B.G, x0, x1, z0, z1, y, floor, m, 1, down, tile, 0.97); B.S.push(...deckParts(P, y - 0.12, y, down));
  if (h) { tiles(B.G, x0, x1, z0, z1, y + h, ceil, ROOM, -1, up, tile * 1.5, 0.98); B.S.push(...deckParts(P, y + h, y + h + 0.12, up)); }
  if (lamps) { const n = max(1, round((z1 - z0) / lamps)); for (let i = 0; i < n; i++) for (const x of lx) { const z = z0 + (z1 - z0) * (i + 0.5) / n; if (!up.some(q => x > q[0] - 0.8 && x < q[1] + 0.8 && z > q[2] - 0.8 && z < q[3] + 0.8)) strip(B.G, x, y + h - 0.015, z, 1.8, 0.11); } }
}
/** wall seen from one side only, facing [fx, fz], with door gaps [from, to] along x or z. dado = [height, colour] */
function side(B, a, b, y, h, face, { col = CREAM, dado = null, gaps = [], head = 2.25, solidT = 0.14 } = {}) {
  const alongZ = abs(b[1] - a[1]) > abs(b[0] - a[0]), at = v => (alongZ ? [a[0], v] : [v, a[1]]), v0 = alongZ ? min(a[1], b[1]) : min(a[0], b[0]), v1 = alongZ ? max(a[1], b[1]) : max(a[0], b[0]);
  const cut = [v0, ...gaps.flat(), v1], fx = face[0], fz = face[1];
  for (let i = 0; i + 1 < cut.length; i++) {
    const p = at(cut[i]), q = at(cut[i + 1]), open = i % 2, base = open ? head : 0; if (cut[i + 1] - cut[i] < 1e-3 || h - base < 1e-3) continue;
    const d = dado || [0.9, col.map(v => v * 0.72)], flute = (hh, c) => ({ h: hh, pitch: 2.2, pier: 0.1, deep: 0.03, col: c.map(v => v * 0.8), m: ROOM, pane: c, pm: ROOM });
    wall(B.G, [p, q], y + base, open ? [{ h: h - base, col, m: ROOM }] : [{ h: 0.12, col: DARK, m: ROOM }, flute(d[0] - 0.12, d[1]), { h: 0.06, col: GOLD, m: ROOM }, flute(h - d[0] - 0.06, col)], { face });
    const s = [min(p[0], p[0] - fx * solidT), max(p[0], p[0] - fx * solidT)], t = [min(p[1], p[1] - fz * solidT), max(p[1], p[1] - fz * solidT)];
    if (alongZ) solid(B.S, s[0], s[1], cut[i], cut[i + 1], y + base, y + h); else B.S.push(part(rect(cut[i], cut[i + 1], t[0], t[1]), y + base, y + h, IN));
  }
}
/** window wall along points P seen from inside: sill, panes you see through, head */
function glazed(B, P, y, h, { sill = 0.6, head = 0.4, pitch = 3, pier = 0.2, col = CREAM, bar = GR, face = null, gaps = [] } = {}) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let n = [b[1] - a[1], -(b[0] - a[0])]; const f = face || [-mx, 0]; if (n[0] * f[0] + n[1] * f[1] < 0) n = [-n[0], -n[1]]; n = [n[0] / L, n[1] / L];
    const along = abs(b[1] - a[1]) > abs(b[0] - a[0]), inGap = (x, z) => gaps.some(([p, q]) => { const v = along ? z : x; return v > p && v < q; });
    wall(B.G, [a, b], y, [{ h: sill, col, m: ROOM }, { h: h - sill - head, pitch, pier, col: bar, m: ROOM }, { h: head, col, m: ROOM }], { face: n, skip: () => true });
    B.glass.push(a[0], y + sill, a[1], b[0], y + sill, b[1], b[0], y + h - head, b[1], a[0], y + sill, a[1], b[0], y + h - head, b[1], a[0], y + h - head, a[1]);
    if (!inGap(mx, mz)) B.S.push(part([a, b, [b[0] - n[0] * 0.2, b[1] - n[1] * 0.2], [a[0] - n[0] * 0.2, a[1] - n[1] * 0.2]], y, y + h, IN));
  }
}
// ── furniture ──
const chair = (G, x, y, z, dx, dz, c) => { G.seats?.push(x, y, z, dx, dz); block(G, x, y + 0.42, z, 0.44, 0.07, 0.44, c, ROOM); block(G, x - dx * 0.2, y + 0.49, z - dz * 0.2, dx ? 0.05 : 0.42, 0.45, dz ? 0.05 : 0.42, c, ROOM); block(G, x, y, z, 0.09, 0.42, 0.09, DARK, ROOM); };
/** round table with chairs; they stop you as one block */
function table(B, x, y, z, { n = 4, c = NAVY, cloth = WH, r = 0.62 } = {}) {
  lathe(B.G, [x, y, z], [[0.28, 0], [0.05, 0.05], [0.05, 0.7]], DARK, ROOM, { n: 6, ends: false }); lathe(B.G, [x, y + 0.7, z], [[r, 0], [r, 0.05]], cloth, GLOSS, { n: 10 });
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, dx = round(-cos(a)), dz = round(-sin(a)); chair(B.G, x + cos(a) * (r + 0.32), y, z + sin(a) * (r + 0.32), dx, dz, c); }
  const q = r + 0.4; solid(B.S, x - q, x + q, n > 2 ? z - q : z - r, n > 2 ? z + q : z + r, y, y + 0.95, LOW);
}
/** sofa along z (or x) facing (dx, dz) */
function sofa(B, x, y, z, len, dx, dz, c) { const sx = dx ? 0.85 : len, sz = dx ? len : 0.85; solidBlock(B.G, B.S, x, y, z, sx, 0.42, sz, c, ROOM, LOW); block(B.G, x - dx * 0.34, y + 0.42, z - dz * 0.34, dx ? 0.18 : len, 0.42, dx ? len : 0.18, c.map(v => v * 1.12), ROOM); }
/** counter with a stone top and stools on its (dx, dz) side */
function bar(B, x, y, z, len, dx, dz, { c = WOOD, stools = true, back = 2.2 } = {}) {
  const sx = dx ? 0.7 : len, sz = dx ? len : 0.7; solidBlock(B.G, B.S, x, y, z, sx, 1.08, sz, c); block(B.G, x, y + 1.08, z, sx + 0.12, 0.06, sz + 0.12, MARBLE, GLOSS);
  if (stools) for (let k = 0; k < Math.floor(len / 1.1); k++) { const u = -len / 2 + 0.6 + k * 1.1, X = x + dx * 0.72 + (dx ? 0 : u), Z = z + dz * 0.72 + (dx ? u : 0); lathe(B.G, [X, y, Z], [[0.2, 0], [0.035, 0.04], [0.035, 0.7], [0.2, 0.72], [0.2, 0.8]], K, GLOSS, { n: 7 }); }
  const X = x - dx * 1.7, Z = z - dz * 1.7; B.G.crew.push(x - dx * 0.95, y, z - dz * 0.95, dx, dz); block(B.G, X, y, Z, dx ? 0.4 : len, back, dx ? len : 0.4, back < 2 ? c : DARK, ROOM); solid(B.S, X - (dx ? 0.2 : len / 2), X + (dx ? 0.2 : len / 2), Z - (dx ? len / 2 : 0.2), Z + (dx ? len / 2 : 0.2), y, y + back);
  if (back > 2) for (let k = 0; k < Math.floor(len / 0.5); k++) for (const h of [1.2, 1.65]) { const u = -len / 2 + 0.3 + k * 0.5; block(B.G, X + dx * 0.24 + (dx ? 0 : u), y + h, Z + dz * 0.24 + (dx ? u : 0), 0.09, 0.28, 0.09, [[0.5, 0.25, 0.05], [0.1, 0.35, 0.15], [0.65, 0.6, 0.5]][(k + (h > 1.5)) % 3], GLOSS); }
}
const plant = (B, x, y, z, h = 1.5) => {
  lathe(B.G, [x, y, z], [[0.24, 0], [0.32, 0.5]], WH, GLOSS, { n: 8 }); tube(B.G, [[x, y + 0.5, z], [x, y + h * 0.8, z]], 0.05, WOOD, ROOM, 4);
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + h, r = 0.55 + 0.2 * (k % 2), y0 = y + h * (0.62 + 0.12 * (k % 3)), c = cos(a), q = sin(a), p = (t, w, u) => [x + c * t - q * w, u, z + q * t + c * w], m = y0 + 0.42, T = [[p(0, -0.03, y0), p(0, 0.03, y0), p(r * 0.6, 0.14, m), p(r * 0.6, -0.14, m)], [p(r * 0.6, -0.14, m), p(r * 0.6, 0.14, m), p(r * 1.25, 0.02, m - 0.12), p(r * 1.25, -0.02, m - 0.12)]]; for (const P of T) for (const f of [1, -1]) poly(B.G, P, GREEN.map(v => v * (f > 0 ? 1.15 : 0.75)), ROOM, [0, f, 0]); }
  solid(B.S, x - 0.3, x + 0.3, z - 0.3, z + 0.3, y, y + 1.2, LOW);
};
const screen = (G, x, y, z, w, h, dx, dz, c = [0.12, 0.32, 0.55]) => { block(G, x, y, z, dx ? 0.1 : w + 0.16, h + 0.16, dx ? w + 0.16 : 0.1, K, ROOM); const P = dx ? [[x + dx * 0.06, y + 0.08, z - w / 2], [x + dx * 0.06, y + 0.08, z + w / 2], [x + dx * 0.06, y + 0.08 + h, z + w / 2], [x + dx * 0.06, y + 0.08 + h, z - w / 2]] : [[x - w / 2, y + 0.08, z + dz * 0.06], [x + w / 2, y + 0.08, z + dz * 0.06], [x + w / 2, y + 0.08 + h, z + dz * 0.06], [x - w / 2, y + 0.08 + h, z + dz * 0.06]]; poly(G, P, c, LIT, [dx, 0, dz]); };
// deck numbers as seven bar figures, facing +-z or +-x
const SEG = { 0: 119, 1: 36, 2: 93, 3: 109, 4: 46, 5: 107, 6: 123, 7: 37, 8: 127, 9: 111 };
function figure(G, n, x, y, z, dx, dz, h = 0.5, col = GOLD) {
  const s = String(n), w = h * 0.5, t = h * 0.13, ux = dz, uz = -dx, W = (s.length - 1) * w * 1.5; // reads left to right for who faces it
  [...s].forEach((ch, i) => { const m = SEG[ch], o = i * w * 1.5 - W / 2, bar = (u, v, a, b) => { const X = x + ux * (o + u), Z = z + uz * (o + u); block(G, X, y + v - b / 2, Z, dx ? 0.03 : a, b, dx ? a : 0.03, col, TUBE); };
    [[1, 0, h, w, t], [2, -w / 2, h * 0.75, t, h / 2], [4, w / 2, h * 0.75, t, h / 2], [8, 0, h / 2, w, t], [16, -w / 2, h * 0.25, t, h / 2], [32, w / 2, h * 0.25, t, h / 2], [64, 0, 0, w, t]].forEach(([b, u, v, a, q]) => { if (m & b) bar(u, v, a, q); }); });
}
/** lifts and stairs of a lobby round (0, c) on the deck at y. rise: height to the deck above, 0 at the top. down: a flight arrives from below */
function core(B, c, y, h, rise, down, n, { col = CREAM } = {}) {
  const { G, S } = B, top = rise ? y + rise : y + 1.05;
  both(s => { partition(G, S, s * (CASE - 0.03), c - FLIGHT, s * (CASE - 0.03), c + FLIGHT, y, rise ? top : y + 1.05, { t: 0.1, col: WOOD, see: !rise });
    if (rise) tube(G, [[s * (CASE - 0.14), y + 0.95, c - FLIGHT], [s * (CASE - 0.14), y + rise + 0.95, c + FLIGHT]], 0.03, GOLD, GLOSS, 5);
    // two lifts in one shaft on each side, doors towards the stair
    const x = s * 5.4; block(G, x, y, c, 2.4, h, 5.6, col, ROOM); solid(S, x - 1.2, x + 1.2, c - 2.8, c + 2.8, y, y + h);
    for (const e of [-1.35, 1.35]) { const X = s * 4.17; block(G, X, y, c + e, 0.05, 2.12, 1.3, GOLD, GLOSS); for (const d of [-0.28, 0.28]) block(G, X - s * 0.03, y + 0.02, c + e + d, 0.05, 2.02, 0.54, [0.66, 0.67, 0.68], GLOSS); block(G, X, y + 2.2, c + e, 0.05, 0.12, 0.5, K, TUBE); }
    block(G, s * 4.16, y + 1.05, c, 0.05, 0.24, 0.12, [0.95, 0.8, 0.4], TUBE);
    if (n) figure(G, n, s * 4.16, y + 1.55, c, -s, 0, 0.42);
  });
  if (rise) steps(G, S, 0, 2 * CASE - 0.16, c - FLIGHT, y, c + FLIGHT, y + rise, { col: [0.3, 0.32, 0.4], nose: GOLD, rails: false, fill: !down });
  else if (down) guard(G, S, [[-CASE, c - FLIGHT], [CASE, c - FLIGHT]], y, 1.05); // the open low end of the last stair well
}

// ── cabins ──
function cabinDeck(B, y, { outer = BLOCK.wall, z0 = BLOCK.z0 + 1, z1 = 103, open = OPEN, h = 2.35, rise = STEP, balcony = true, seed = 0 } = {}) {
  const { G, S } = B, a = 10.6, b = 12.0, cross = CORES.filter(c => c > z0 && c < z1).map(c => [c - 6.5, c + 6.5]).sort((p, q) => p[0] - q[0]), ends = [[z0, z0 + 3], ...cross, [z1 - 3.4, z1]];
  // corridors: carpet in three bands, lamps in the ceiling
  both(s => {
    const Z = []; for (let z = z0; z < z1 - 0.1; z += 6.4) Z.push(z); Z.push(z1);
    for (let i = 0; i + 1 < Z.length; i++) { const f = (u, v, c, Y1, m, up) => sheetAt(G, R4(s * u, s * v, Z[i], Z[i + 1]), Y1, c, m, up); f(a, a + 0.25, NAVY, y, ROOM, 1); f(a + 0.25, b - 0.25, i % 2 ? CAR1 : CAR2, y, ROOM, 1); f(b - 0.25, b, NAVY, y, ROOM, 1); f(a, b, CEIL, y + h, ROOM, -1); strip(G, s * (a + b) / 2, y + h - 0.012, (Z[i] + Z[i + 1]) / 2, 0.3, 1.2); }
    const skipZ = open.filter(o => o[0] === s).map(o => o[1]).sort((p, q) => p - q), door = { h: 2.05, pitch: PITCH, pier: PITCH - 0.86, col: CREAM, m: ROOM, pane: WOOD, pm: GLOSS }, over = { h: h - 2.05, col: CREAM, m: ROOM };
    // outer wall with a door for every cabin, gaps where a cabin is open
    let z = z0; for (const c of [...skipZ, null]) { const e = c === null ? z1 : c - PITCH / 2; wall(G, [[s * b, z], [s * b, e]], y, [door, over], { face: [-s, 0] }); if (c !== null) z = c + PITCH / 2; }
    const X = [ends[0][1], ...cross.flat(), ends.at(-1)[0]]; for (let i = 0; i < X.length; i += 2) wall(G, [[s * a, X[i]], [s * a, X[i + 1]]], y, [door, over], { face: [s, 0] });
    for (let q = z0 + PITCH / 2; q < z1; q += PITCH) { const d = 0.72, p = (x, f) => poly(G, [[x, y + 1.45, q + d - 0.1], [x, y + 1.45, q + d + 0.1], [x, y + 1.6, q + d + 0.1], [x, y + 1.6, q + d - 0.1]], GOLD, GLOSS, [f, 0, 0]); if (!skipZ.some(c => abs(c - q) < 1.7)) p(s * (b - 0.015), -s); if (!ends.some(e => q > e[0] - 1 && q < e[1] + 1)) p(s * (a + 0.015), s); }
    // solids: the closed cabins are blocks
    z = z0; for (const c of [...skipZ, null]) { const e = c === null ? z1 : c - PITCH / 2; solid(S, s * b, s * outer, z, e, y - 0.3, y + rise - 0.25, {}); if (balcony) solid(S, s * outer, s * BLOCK.hw, z, e, y - 0.25, y + rise - 0.25, {}); if (c !== null) z = c + PITCH / 2; }
  });
  { const X = [ends[0][1], ...cross.flat(), ends.at(-1)[0]]; for (let i = 0; i < X.length; i += 2) solid(S, -a, a, X[i], X[i + 1], y - 0.3, y + rise - 0.25, {}); }
  // plates under the corridors and passages
  const P = rect(-b, b, z0, z1), wells = cross.map(q => hole((q[0] + q[1]) / 2)); S.push(...deckParts(P, y - 0.12, y, wells), ...deckParts(P, y + h, y + h + 0.12, wells)); solid(S, -b, b, z0 - 0.3, z0, y, y + rise - 0.25);
  // passages across the ship
  for (const [i, [p, q]] of ends.entries()) {
    const lob = i > 0 && i < ends.length - 1, w = lob ? [hole((p + q) / 2)] : []; sheetAt(G, rect(-a, a, p, q), y, lob ? MARBLE : CAR1, lob ? GLOSS : ROOM, 1, w); sheetAt(G, rect(-a, a, p, q), y + h, CEIL, ROOM, -1, w);
    for (const x of lob ? [-8.6, -2.7, 2.7, 8.6] : [-6, 0, 6]) for (const z of lob ? [p + 1.6, q - 1.6] : [(p + q) / 2]) strip(G, x, y + h - 0.012, z, 1.2, 0.3);
    for (const [z, f] of [[p, 1], [q, -1]]) { const outerEnd = i === 0 && f > 0 || i === ends.length - 1 && f < 0, W = outerEnd ? b : a; if (i === ends.length - 1 && f < 0) { wall(G, [[-W, z], [-0.6, z]], y, [{ h, col: CREAM, m: ROOM }], { face: [0, f] }); wall(G, [[0.6, z], [W, z]], y, [{ h, col: CREAM, m: ROOM }], { face: [0, f] }); wall(G, [[-0.6, z], [0.6, z]], y + 2.1, [{ h: h - 2.1, col: CREAM, m: ROOM }], { face: [0, f] }); solid(S, -b, -0.6, z, z + 0.2, y, y + h); solid(S, 0.6, b, z, z + 0.2, y, y + h); solid(S, -0.6, 0.6, z, z + 0.2, y + 2.1, y + h); } else wall(G, [[-W, z], [W, z]], y, [{ h, col: lob ? WOOD : CREAM, m: ROOM }], { face: [0, f] }); }
    if (lob) { const c = (p + q) / 2; core(B, c, y, h, rise, true, 0); both(s => { sofa(B, s * 8.4, y, q - 0.55, 2.4, 0, -1, TEAL); plant(B, s * 9.9, y, p + 0.7, 1.2); block(G, s * 8.4, y + 1.2, p + 0.03, 2.2, 0.9, 0.05, i % 2 ? [0.2, 0.4, 0.5] : [0.6, 0.4, 0.25], ROOM); }); }
  }
  // cabins you can enter
  for (const [s, c] of open) {
    const x = u => s * u, z0c = c - PITCH / 2, z1c = c + PITCH / 2, e = outer; const F = R4(x(b), x(e), z0c, z1c);
    sheetAt(G, F, y, CAR2, ROOM); sheetAt(G, F, y + h, CEIL, ROOM, -1); S.push(part(F, y - 0.12, y), part(F, y + h, y + h + 0.12)); strip(G, x(13.2), y + h - 0.012, c + 0.75, 0.3, 0.5); strip(G, x(16.8), y + h - 0.012, c, 0.3, 1);
    for (const [z, f] of [[z0c, 1], [z1c, -1]]) { wall(G, [[x(b), z], [x(e), z]], y, [{ h, col: CREAM, m: ROOM }], { face: [0, f] }); solid(S, x(b), x(e), f > 0 ? z - 0.05 : z, f > 0 ? z : z + 0.05, y, y + h); }
    // corridor wall with the open door, seen from both sides
    partition(G, S, x(b + 0.04), z0c, x(b + 0.04), z1c, y, y + h, { t: 0.08, col: CREAM, gap: [1.95, 2.85], h: 2.05 }); block(G, x(b + 0.5), y, z1c - 0.24, 0.84, 2.03, 0.05, WOOD, GLOSS);
    // bathroom
    partition(G, S, x(b + 0.1), c - 0.02, x(b + 2.15), c - 0.02, y, y + h, { col: CREAM }); partition(G, S, x(b + 2.15), z0c, x(b + 2.15), c, y, y + h, { col: CREAM, gap: [0.7, 1.45], h: 2.0 });
    sheetAt(G, R4(x(b + 0.1), x(b + 2.1), z0c, c - 0.05), y + 0.012, [0.4, 0.45, 0.46], GLOSS); lathe(G, [x(b + 0.65), y, c - 0.42], [[0.17, 0], [0.13, 0.2], [0.23, 0.4], [0.2, 0.42]], WH, GLOSS, { n: 9 }); solidBlock(G, S, x(b + 1.35), y, c - 0.28, 0.6, 0.85, 0.42, WH, GLOSS, LOW); block(G, x(b + 1.35), y + 1.2, c - 0.06, 0.6, 0.8, 0.02, [0.65, 0.75, 0.8], [0.1, -0.7]);
    // bed, desk, sofa, screen
    solidBlock(G, S, x(17.3), y, z0c + 0.95, 1.9, 0.5, 1.8, WH, ROOM, LOW); block(G, x(17.3), y + 0.5, z0c + 0.95, 1.9, 0.08, 1.3, NAVY, ROOM); for (const k of [-0.45, 0.45]) block(G, x(17.3) + k, y + 0.5, z0c + 0.28, 0.7, 0.14, 0.4, WH, ROOM); block(G, x(17.3), y, z0c + 0.05, 2.0, 1.15, 0.08, WOOD, ROOM);
    solidBlock(G, S, x(15.8), y, z1c - 0.27, 1.5, 0.74, 0.46, WOOD, ROOM, LOW); chair(G, x(15.6), y, z1c - 0.75, 0, 1, TEAL); block(G, x(15.8), y + 1.0, z1c - 0.02, 1.0, 0.8, 0.02, [0.65, 0.75, 0.8], [0.1, -0.7]); screen(G, x(17.6), y + 1.05, z1c - 0.05, 1.1, 0.62, 0, -1); solidBlock(G, S, x(14.75), y, z0c + 0.3, 0.9, 2.0, 0.55, WOOD, ROOM); lathe(G, [x(16.1), y + 0.5, z0c + 0.25], [[0.13, 0], [0.09, 0.22]], [1, 0.85, 0.55], TUBE, { n: 7 });
    // window with its sliding door open
    const g0 = c - PITCH / 2 + 0.45, g1 = c + PITCH / 2 - 0.45, X = x(e); wall(G, [[X, z0c], [X, g0]], y, [{ h, col: CREAM, m: ROOM }], { face: [-s, 0] }); wall(G, [[X, g1], [X, z1c]], y, [{ h, col: CREAM, m: ROOM }], { face: [-s, 0] }); wall(G, [[X, g0], [X, g1]], y + 2.12, [{ h: h - 2.12, col: CREAM, m: ROOM }], { face: [-s, 0] });
    solid(S, X, X + s * 0.1, z0c, g0, y, y + rise - 0.25); solid(S, X, X + s * 0.1, g1, z1c, y, y + rise - 0.25); solid(S, X, X + s * 0.1, g0, g1, y + 2.12, y + rise - 0.25);
    const mid = c + 0.02; for (const z of [g0, mid, g1]) block(G, X, y, z, 0.07, 2.12, 0.06, GR, STEEL); B.glass.push(X, y, g0, X, y, mid, X, y + 2.1, mid, X, y, g0, X, y + 2.1, mid, X, y + 2.1, g0); solid(S, X - 0.04, X + 0.04, g0, mid, y, y + 2.12);
    for (const k of [0, 1, 2, 3]) for (const z of [g0 - 0.05, g1 + 0.05]) block(G, X - s * (0.12 + (k % 2) * 0.05), y + 0.05, z + (z < c ? -1 : 1) * k * 0.09, 0.05, h - 0.12, 0.09, TEAL.map(v => v * (k % 2 ? 1.5 : 1.9)), ROOM);
    if (balcony) { const O = s * BLOCK.hw; S.push(part(R4(X, O, z0c, z1c), y - 0.25, y)); solid(S, O - s * 0.12, O, z0c, z1c, y - 0.2, y + 1.14, { in: true, see: true, guard: 0.5 }); solid(S, X, O, z0c - 0.05, z0c + 0.04, y, y + 2.5); solid(S, X, O, z1c - 0.04, z1c + 0.05, y, y + 2.5); chair(G, x(e + 0.45), y, g0 + 0.1, 0, 1, GR); chair(G, x(e + 0.45), y, g1 - 0.1, 0, -1, GR); solid(S, X + s * 0.2, X + s * 0.7, g0 - 0.12, g0 + 0.32, y, y + 0.94, LOW); solid(S, X + s * 0.2, X + s * 0.7, g1 - 0.32, g1 + 0.12, y, y + 0.94, LOW); }
  }
}

export function cruiseRooms() {
  const out = {};
  const lobbyOpts = { floor: MARBLE };

  // ── deck 3 ──
  { const B = out.d3 = block0(), { G, S } = B, y = Y[3], h = 2.8, rise = Y[4] - y, X = 19.6;
    // main dining room
    room(B, -18.6, 18.6, -164, -91, y, h, { floor: WINE, lamps: 6, lx: [-14.5, -9, -3.2, 3.2, 9, 14.5], m: ROOM });
    both(s => { glazed(B, [[s * 18.6, -164], [s * 18.6, -91]], y, h, { sill: 1.05, head: 0.45, pitch: 3.5, pier: 1.7, bar: CREAM }); });
    side(B, [-18.6, -164], [18.6, -164], y, h, [0, 1], { col: WOOD }); side(B, [-18.6, -91], [18.6, -91], y, h, [0, -1], { col: WOOD, gaps: [[-7, -3.5], [3.5, 7]] });
    for (let i = 0; i < 11; i++) for (const [k, x] of [-15.6, -11.6, -7.4, 7.4, 11.6, 15.6].entries()) { const z = -160 + i * 6; table(B, x + (i % 2 ? 0.5 : -0.3), y, z, { n: (i + k) % 3 ? 4 : 2, c: i % 2 ? WINE : GOLD }); }
    for (const z of [-152, -138, -124, -108]) both(s => { block(G, s * 4.6, y, z, 0.7, h, 0.7, GOLD, GLOSS); solid(S, s * 4.25, s * 4.95, z - 0.35, z + 0.35, y, y + h); });
    for (const z of [-145, -131, -116]) { lathe(G, [0, y, z], [[1.5, 0], [1.5, 0.8], [1.6, 0.86]], WOOD, GLOSS, { n: 12 }); solid(S, -1.5, 1.5, z - 1.5, z + 1.5, y, y + 0.9, LOW); for (const [r, q] of [[0.9, 0], [0.6, 0.22], [0.3, 0.44]]) lathe(G, [0, y + 0.86 + q, z], [[r, 0], [r, 0.2]], [[0.8, 0.5, 0.2], [0.85, 0.75, 0.55], [0.7, 0.2, 0.2]][round(q / 0.22)], ROOM, { n: 10 }); for (let k = 0; k < 3; k++) lathe(G, [0, y + h - 0.16 - k * 0.14, z], [[2.2 - k * 0.6, 0], [2.2 - k * 0.6, 0.08]], [1, 0.85, 0.55], TUBE, { n: 14 }); }
    // lobbies with the boarding doors in the ship's sides
    for (const c of CORES) {
      const a = c - 11, b = c + (c > 0 ? 12 : 13); room(B, -HB, HB, a, b, y, h, { ...lobbyOpts, up: [hole(c)], lamps: 4, lx: [-16.5, -11, -8.4, 8.4, 11, 16.5] }); core(B, c, y, h, rise, false, 3);
      both(s => {
        const d = DOORS[0].w / 2; side(B, [s * (HB - 0.02), a], [s * (HB - 0.02), b], y, h, [-s, 0], { col: CREAM, dado: [1, WOOD], gaps: [[c - d, c + d]], head: 2.3, solidT: -0.0 });
        solid(S, s * HB, s * (HB - 0.25), a, c - d, y, y + 3.2); solid(S, s * HB, s * (HB - 0.25), c + d, b, y, y + 3.2); solid(S, s * HB, s * (HB - 0.25), c - d, c + d, y + 2.3, y + 3.2);
        for (const e of [-1, 1]) { block(G, s * (HB - 0.14), y, c + e * (d + 0.03), 0.26, 2.3, 0.08, GR, STEEL); block(G, s * (HB - 0.35), y, c + e * (d + 1.15), 0.12, 2.25, 2.2, [0.72, 0.75, 0.78], GLOSS); }
        // security: two gates and scanners between door and lobby
        for (const e of [-3.4, 3.4]) { solidBlock(G, S, s * 16.2, y, c + e, 2.6, 0.9, 0.8, GR, GLOSS, LOW); block(G, s * 16.2, y + 0.9, c + e, 1.2, 0.6, 0.85, [0.82, 0.84, 0.86], GLOSS); } for (const e of [-1.0, 1.0]) { block(G, s * 14.6, y, c + e * 0.62, 0.5, 2.2, 0.14, [0.82, 0.84, 0.86], GLOSS); solid(S, s * 14.35, s * 14.85, c + e * 0.62 - 0.07, c + e * 0.62 + 0.07, y, y + 2.2); } block(G, s * 14.6, y + 2.2, c, 0.5, 0.14, 1.4, [0.82, 0.84, 0.86], GLOSS);
        sofa(B, s * 11, y, a + 0.6, 3, 0, 1, TEAL); plant(B, s * 13.6, y, a + 0.7); block(G, s * (HB - 0.06), y + 2.42, c, 0.05, 0.2, 0.6, [0.02, 0.5, 0.2], TUBE);
      });
      // way out: the pier may be on either side, so a green line runs from door to door round the lifts, with lit arrows over it
      WAY.slice(1).forEach(([x1, d1], i) => { const [x0, d0] = WAY[i], w = 0.09; sheetAt(G, rect(min(x0, x1) - w, max(x0, x1) + w, c + min(d0, d1) - w, c + max(d0, d1) + w), y + 0.006, EXIT, GLOSS); });
      both(s => {
        for (const x of [8.2, 11.5]) for (const e of [-1, 1]) { const t = [s * (x + 0.45), c], q = s * (x - 0.05); poly(G, [[t[0], y + 0.008, t[1]], [q, y + 0.008, c + e * 0.42], [q - s * 0.28, y + 0.008, c + e * 0.42], [t[0] - s * 0.28, y + 0.008, t[1]]], EXIT, GLOSS, [0, 1, 0]); }
        block(G, s * 9, y + 2.32, c - 4.3, 1.5, 0.36, 0.08, [0.02, 0.2, 0.09], GLOSS); for (const e of [-0.35, 0.35]) block(G, s * 9 + e, y + 2.68, c - 4.3, 0.03, h - 2.68, 0.03, GR, STEEL);
        for (const f of [1, -1]) for (const o of [-0.4, 0, 0.4]) for (const e of [-1, 1]) { const X = s * (9 + o), Z = c - 4.3 + f * 0.045, m = y + 2.5; poly(G, [[X + s * 0.14, m, Z], [X - s * 0.02, m + e * 0.13, Z], [X - s * 0.13, m + e * 0.13, Z], [X + s * 0.03, m, Z]], [0.75, 1, 0.8], TUBE, [0, 0, f]); }
      });
    }
    side(B, [-HB, 62], [HB, 62], y, h, [0, -1], { col: WOOD }); figure(G, 3, 0, y + 1.5, 61.9, 0, -1, 0.7);
    side(B, [-HB, -91], [HB, -91], y, h, [0, 1], { col: WOOD, gaps: [[-7, -3.5], [3.5, 7]] });
    // arcade aft of the middle, then guest services and a pub
    const A0 = -67, A1 = -14, C1 = 39; room(B, -X, X, A0, A1, y, h, { floor: [0.16, 0.08, 0.26], ceil: [0.2, 0.18, 0.26], m: ROOM, lamps: 7, lx: [-13, -4, 4, 13] }); room(B, -X, X, A1, C1, y, h, { floor: MARBLE, lamps: 5, lx: [-15, -9, -3, 3, 9, 15] });
    both(s => { glazed(B, [[s * X, A1], [s * X, C1]], y, h, { sill: 1.05, head: 0.45, pitch: 3.5, pier: 1.7, bar: CREAM }); side(B, [s * X, A0], [s * X, A1], y, h, [-s, 0], { col: [0.22, 0.14, 0.34] }); for (const z of [A0, C1]) for (const f of [1, -1]) side(B, [s * 13, z], [s * (f === (z === A0 ? -1 : 1) ? HB : X), z], y, h, [0, f], { col: WOOD }); });
    for (const z of [A0 + 0.02]) both(s => block(G, s * 13, y, z, 0.3, h, 0.3, GOLD, GLOSS));
    both(s => side(B, [s * 7, A1], [s * X, A1], y, h, [0, -1], { col: [0.22, 0.14, 0.34] })); both(s => side(B, [s * 7, A1], [s * X, A1], y, h, [0, 1], { col: WOOD }));
    const neon = [[0.1, 0.8, 0.9], [0.95, 0.2, 0.6], [0.95, 0.75, 0.1], [0.3, 0.9, 0.3]];
    for (let i = 0; i < 9; i++) for (const [k, x] of [-16.5, -11.5, -6.5, 6.5, 11.5, 16.5].entries()) { const z = -63 + i * 5.2, f = k % 2 ? 1 : -1, c = neon[(i + k) % 4]; for (const e of [-0.5, 0.5]) { block(G, x + e, y, z, 0.8, 1.9, 0.75, K, GLOSS); poly(G, [[x + e - 0.33, y + 1.02, z + f * 0.385], [x + e + 0.33, y + 1.02, z + f * 0.385], [x + e + 0.33, y + 1.6, z + f * 0.385], [x + e - 0.33, y + 1.6, z + f * 0.385]], c.map(v => v * 0.8), LIT, [0, 0, f]); block(G, x + e, y + 0.9, z + f * 0.45, 0.7, 0.08, 0.3, c.map(v => v * 0.6), GLOSS); block(G, x + e, y + 1.9, z, 0.8, 0.22, 0.6, c, LIT); } solid(S, x - 0.95, x + 0.95, z - 0.45, z + 0.45, y, y + 1.95); }
    for (const z of [-58, -45, -32, -20]) { solidBlock(G, S, 0, y, z, 1.5, 0.82, 2.7, [0.1, 0.25, 0.4], GLOSS, LOW); block(G, 0, y + 0.82, z, 1.3, 0.02, 2.5, [0.85, 0.9, 0.95], TUBE); } // air hockey
    bar(B, -14.5, y, 6, 9, 1, 0); for (const z of [-8, -3.5, 17, 21.5, 26]) for (const x of [-15, -10.5]) table(B, x, y, z, { n: 4, c: WOOD, cloth: DARK });
    solidBlock(G, S, 14, y, 8, 0.8, 1.08, 14, MARBLE, GLOSS); block(G, 14, y + 1.08, 8, 0.95, 0.05, 14.1, WOOD, GLOSS); for (const z of [3, 8, 13]) block(G, 14, y + 1.13, z, 0.1, 0.38, 0.5, K, GLOSS); side(B, [17.4, -1], [17.4, 17], y, h, [-1, 0], { col: NAVY }); for (const z of [2, 8, 14]) screen(G, 17.3, y + 1.35, z, 2.4, 0.9, -1, 0, [0.7, 0.75, 0.7]);
    for (const z of [-6, 26]) { sofa(B, 9, y, z, 4, 1, 0, TEAL); sofa(B, 12.6, y, z, 4, -1, 0, TEAL); solidBlock(G, S, 10.8, y, z, 0.8, 0.42, 1.6, WOOD, GLOSS, LOW); } for (const z of [-11, 35]) both(s => plant(B, s * 6, y, z));
    lathe(G, [0, y, 12], [[2.6, 0], [2.6, 0.45], [2.35, 0.45], [2.35, 0.3]], WOOD, GLOSS, { n: 16, ends: false }); lathe(G, [0, y, 12], [[2.4, 0.2], [2.4, 0.32]], GREEN, ROOM, { n: 16 }); plant(B, 0, y + 0.3, 12, 2.4); solid(S, -2.3, 2.3, 9.7, 14.3, y, y + 0.9, LOW);
  }

  // ── decks 4 and 5: promenade of shops ──
  { const B = out.d45 = block0(), { G, S } = B, y = Y[4], y5 = Y[5], h = 2.8, X = 14.6;
    for (const c of CORES) {
      const a = c - (c > 0 ? 7 : 11), b = c + (c > 0 ? 12 : 13); room(B, -19.8, 19.8, a, b, y, h, { ...lobbyOpts, down: [hole(c)], up: [hole(c)], lamps: 4, lx: [-16.5, -11, -8.4, 8.4, 11, 16.5] }); core(B, c, y, h, 3.2, true, 4);
      both(s => { glazed(B, [[s * 19.8, a], [s * 19.8, b]], y, h, { sill: 0.8, head: 0.4, pitch: 4.2, pier: 0.7, bar: CREAM }); sofa(B, s * 17.6, y, c, 6, s, 0, TEAL); plant(B, s * 18.8, y, a + 1.2); plant(B, s * 18.8, y, b - 1.2); });
      // deck 5 lobby with the doors to the open promenade
      const g = [c + 3.6, c + 5.4]; room(B, -16.1, 16.1, a, b, y5, h, { ...lobbyOpts, down: [hole(c)], up: [hole(c)], lamps: 4, lx: [-13.5, -8.4, 8.4, 13.5] }); core(B, c, y5, h, Y[6] - y5, true, 5);
      both(s => { glazed(B, [[s * 16.1, a], [s * 16.1, g[0]]], y5, h, { sill: 0.6, head: 0.2, pitch: 4, pier: 0.5, bar: CREAM }); glazed(B, [[s * 16.1, g[1]], [s * 16.1, b]], y5, h, { sill: 0.6, head: 0.2, pitch: 4, pier: 0.5, bar: CREAM }); wall(G, [[s * 16.1, g[0]], [s * 16.1, g[1]]], y5 + 2.3, [{ h: 0.5, col: CREAM, m: ROOM }], { face: [-s, 0] }); solid(S, s * 15.9, s * 16.2, g[0], g[1], y5 + 2.3, Y[6]); for (const z of g) block(G, s * 16.15, y5, z, 0.2, 2.3, 0.08, GR, STEEL); block(G, s * 16.0, y5 + 2.42, (g[0] + g[1]) / 2, 0.05, 0.2, 0.6, [0.02, 0.5, 0.2], TUBE); });
    }
    // ends of the lobbies
    side(B, [-19.8, 62], [19.8, 62], y, h, [0, -1], { col: WINE, gaps: [[-9, -6], [6, 9]] }); side(B, [-16.1, 62], [16.1, 62], y5, h, [0, -1], { col: WINE }); both(s => screen(G, s * 7.5, y5 + 0.8, 61.9, 4, 1.4, 0, -1, [0.5, 0.12, 0.2]));
    side(B, [-19.8, -91], [19.8, -91], y, h, [0, 1], { col: WOOD, gaps: [[-7, -3.5], [3.5, 7]] }); side(B, [-16.1, -91], [16.1, -91], y5, h, [0, 1], { col: TEAL, gaps: [[-7, -3.5], [3.5, 7]] });
    // street: shops on both sides of deck 4, galleries on deck 5 round an opening
    const z0 = -67, z1 = 43, v0 = -61, v1 = 37, vx = 6, br = [-12, -8.6]; room(B, -X, X, z0, z1, y, 0, { floor: MARBLE });
    for (let z = z0 + 5; z < z1; z += 10) { sheetAt(G, rect(-1.6, 1.6, z - 2.6, z + 2.6), y + 0.012, NAVY, GLOSS); } // inlaid floor
    const wellP = [[-vx, vx, v0, br[0]], [-vx, vx, br[1], v1]]; { const P = rect(-16.1, 16.1, z0, z1); sheetAt(G, P, y5, CAR1, ROOM, 1, wellP); S.push(...deckParts(P, y5 - 0.12, y5, wellP)); sheetAt(G, rect(-X, X, z0, z1), y + h, CEIL, ROOM, -1, wellP); S.push(...deckParts(P, y + h, y5 - 0.12, wellP)); sheetAt(G, P, y5 + h, [0.72, 0.75, 0.8], ROOM, -1); S.push(...deckParts(P, y5 + h, y5 + h + 0.12)); }
    for (const [a, b] of [[v0, br[0]], [br[1], v1]]) { for (const [p, q, f] of [[[-vx, a], [-vx, b], [1, 0]], [[vx, a], [vx, b], [-1, 0]], [[-vx, a], [vx, a], [0, 1]], [[-vx, b], [vx, b], [0, -1]]]) wall(G, [p, q], y + h, [{ h: 0.4, col: GOLD, m: ROOM }], { face: f }); both(s => guard(G, S, [[s * vx, a], [s * vx, b]], y5, 1.05, { step: 3, col: GOLD })); }
    guard(G, S, [[-vx, v0], [vx, v0]], y5, 1.05, { step: 3, col: GOLD }); guard(G, S, [[-vx, v1], [vx, v1]], y5, 1.05, { step: 3, col: GOLD }); guard(G, S, [[-vx, br[1]], [vx, br[1]]], y5, 1.05, { step: 3, col: GOLD }); both(s => guard(G, S, [[s * 1.5, br[0]], [s * vx, br[0]]], y5, 1.05, { step: 3, col: GOLD }));
    steps(G, S, 0, 2.8, -18.5, y, br[0], y5, { col: MARBLE, nose: GOLD, fill: true }); // open stair up to the bridge
    for (let z = v0 + 4; z < v1; z += 7) for (const x of [-3, 3]) strip(G, x, y5 + h - 0.015, z, 1.2, 3.4); for (let z = z0 + 3; z < z1; z += 5.2) both(s => { strip(G, s * 9.5, y + h - 0.015, z, 1.4, 0.35); strip(G, s * 11, y5 + h - 0.015, z, 1.4, 0.35); });
    for (const z of [-48, 14]) for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.8 + (k % 3) * 0.7; tube(G, [[r * cos(a), y5 + h, z + r * sin(a)], [r * cos(a), y5 + 1.2 - (k % 4) * 0.4, z + r * sin(a)]], 0.012, GOLD, GLOSS, 3); lathe(G, [r * cos(a), y5 + 1.0 - (k % 4) * 0.4, z + r * sin(a)], [[0.02, 0], [0.16, 0.12], [0.02, 0.26]], [1, 0.86, 0.6], TUBE, { n: 6, ends: false }); }
    // shops: 11 m each, open fronts
    const goods = [[0.75, 0.16, 0.2], [0.9, 0.7, 0.2], [0.15, 0.4, 0.65], [0.2, 0.55, 0.35], [0.88, 0.86, 0.8], [0.55, 0.3, 0.55]], sign = [[0.95, 0.6, 0.2], [0.4, 0.8, 0.95], [0.95, 0.4, 0.5], [0.6, 0.9, 0.5], [0.95, 0.9, 0.7]];
    for (let i = 0; i < 10; i++) both(s => {
      const a = z0 + i * 11, b = a + 11, m = (a + b) / 2, t = (i * 2 + (s > 0 ? 1 : 0)) % 5, x = u => s * u, wallc = [CREAM, NAVY, WH, TEAL, WINE][t];
      partition(G, S, x(vx + 1.1), b, x(X), b, y, y + h, { col: wallc, t: 0.12 }); side(B, [x(X), a], [x(X), b], y, h, [-s, 0], { col: wallc });
      if (i === 0) side(B, [x(vx + 1.1), a], [x(X), a], y, h, [0, 1], { col: wallc });
      block(G, x(vx + 1.1), y + 2.3, m, 0.18, 0.5, 10.9, DARK, ROOM); block(G, x(vx + 0.98), y + 2.4, m, 0.06, 0.28, 3.4, sign[t], TUBE); for (const e of [a + 0.15, b - 0.15]) { block(G, x(vx + 1.1), y, e, 0.35, h, 0.3, GOLD, GLOSS); solid(S, x(vx + 0.9), x(vx + 1.3), e - 0.15, e + 0.15, y, y + h); }
      for (const [p, q] of [[a + 0.3, a + 3], [b - 3, b - 0.3]]) { B.glass.push(x(vx + 1.1), y, p, x(vx + 1.1), y, q, x(vx + 1.1), y + 2.3, q, x(vx + 1.1), y, p, x(vx + 1.1), y + 2.3, q, x(vx + 1.1), y + 2.3, p); solid(S, x(vx + 1.06), x(vx + 1.14), p, q, y, y + 2.3); if (t !== 4 && t !== 0) { block(G, x(vx + 1.6), y, (p + q) / 2, 0.6, 0.6, 1.9, WOOD, ROOM); for (let k = 0; k < 3; k++) block(G, x(vx + 1.6), y + 0.6, (p + q) / 2 - 0.6 + k * 0.6, 0.26, 0.4 + 0.2 * (k % 2), 0.26, goods[(k + i) % 6], GLOSS); solid(S, x(vx + 1.3), x(vx + 1.9), p, q, y, y + 1.2); } }
      if (t === 0) { bar(B, x(12), y, m, 7, -s, 0); for (const z of [a + 2, b - 2]) table(B, x(9), y, z, { n: 3, c: WOOD, cloth: MARBLE, r: 0.45 }); } // cafe
      else if (t === 4) { bar(B, x(12), y, m, 7, -s, 0, { stools: false }); for (const z of [a + 1.9, b - 1.9]) table(B, x(9), y, z, { n: 4, c: WINE }); screen(G, x(X - 0.1), y + 1.6, m, 3, 0.7, -s, 0, [0.8, 0.45, 0.15]); } // pizza
      else { for (const z of [a + 1.6, m, b - 1.6]) { block(G, x(X - 0.3), y, z, 0.5, 2.2, 2.4, WOOD, ROOM); solid(S, x(X - 0.55), x(X), z - 1.2, z + 1.2, y, y + 2.2); for (let k = 0; k < 10; k++) block(G, x(X - 0.62), y + 0.5 + 0.55 * (k % 3), z - 1 + (k % 5) * 0.5, 0.16, 0.3, 0.3, goods[(k + i + t) % 6], GLOSS); } solidBlock(G, S, x(10.6), y, m, 1.1, 0.9, 3, t === 1 ? MARBLE : WOOD, GLOSS, LOW); for (let k = 0; k < 5; k++) block(G, x(10.6), y + 0.9, m - 1.2 + k * 0.6, 0.35, 0.12 + 0.08 * (k % 3), 0.35, goods[(k + i * 2) % 6], GLOSS); }
      // deck 5: restaurants and a library along the windows
      glazed(B, [[x(16.1), a], [x(16.1), b]], y5, h, { sill: 0.6, head: 0.2, pitch: 4, pier: 0.5, bar: CREAM });
      if (i === 0 || i === 9) return; if (i % 3 === 0) { partition(G, S, x(11), b - 0.06, x(16.1), b - 0.06, y5, y5 + h, { col: WOOD }); for (const z of [a + 2, a + 6]) { sofa(B, x(14.9), y5, z, 2.4, -s, 0, TEAL); solidBlock(G, S, x(13.6), y5, z, 0.7, 0.42, 1.2, WOOD, GLOSS, LOW); } for (let k = 0; k < 8; k++) for (const u of [0.4, 0.95, 1.5]) block(G, x(12 + k * 0.5), y5 + u, b - 0.24, 0.42, 0.34, 0.2, goods[(k + round(u * 2)) % 6], ROOM); }
      else for (const z of [a + 2.2, a + 5.5, a + 8.8]) { table(B, x(14), y5, z, { n: 4, c: i % 3 === 1 ? GOLD : NAVY }); if (z < a + 6) table(B, x(10.4), y5, z + 1.6, { n: 2, c: i % 3 === 1 ? GOLD : NAVY }); }
    });
    for (const z of [-52, -38, -26, 2, 16, 30]) { both(s => plant(B, s * 4.6, y, z, 1.9)); sofa(B, 0, y, z, 2.2, 0, z > -20 ? 1 : -1, TEAL); }
    // the narrow strips at the ends of the street
    for (const [z, f, w0] of [[z0, 1, X], [z1, -1, X]]) both(s => { side(B, [s * w0, z], [s * 19.8, z], y, h, [0, -f], { col: WOOD }); });
    // music hall aft on deck 4
    room(B, -18.8, 18.8, -164, -91, y, h, { floor: [0.2, 0.1, 0.16], ceil: [0.24, 0.2, 0.26], m: ROOM, lamps: 7, lx: [-14, -8, 8, 14] }); both(s => glazed(B, [[s * 18.8, -164], [s * 18.8, -91]], y, h, { sill: 0.8, head: 0.4, pitch: 4.2, pier: 0.7, bar: WINE, col: WINE })); side(B, [-18.8, -164], [18.8, -164], y, h, [0, 1], { col: WINE }); side(B, [-18.8, -91], [18.8, -91], y, h, [0, -1], { col: WINE, gaps: [[-7, -3.5], [3.5, 7]] });
    solidBlock(G, S, 0, y, -159, 14, 0.4, 7, WOOD, GLOSS); for (const x of [-4.5, 4.5]) { solidBlock(G, S, x, y + 0.4, -161, 1, 1.6, 0.8, K, ROOM); } for (let k = 0; k < 4; k++) lathe(G, [-1.2 + k * 0.8, y + 0.4, -160.5 + (k % 2) * 0.7], [[0.32, 0], [0.32, 0.4]], [0.6, 0.1, 0.12], GLOSS, { n: 9 }); solidBlock(G, S, -4, y + 0.4, -158, 1.5, 0.95, 1.6, K, GLOSS, LOW); screen(G, 0, y + 1.0, -163.8, 7, 1.5, 0, 1, [0.4, 0.12, 0.5]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) sheetAt(G, rect(-6 + i * 2, -4 + i * 2, -152 + j * 2, -150 + j * 2), y + 0.02, (i + j) % 2 ? [0.95, 0.4, 0.7] : [0.3, 0.6, 0.95], [0.2, -0.9]); for (let k = 0; k < 8; k++) lathe(G, [-7 + k * 2, y + h - 0.3, -154], [[0.1, 0], [0.14, 0.28]], sign[k % 5], TUBE, { n: 7 });
    for (let i = 0; i < 7; i++) both(s => { const z = -150 + i * 7.4; table(B, s * 10.5, y, z, { n: 3, c: WINE, cloth: DARK, r: 0.5 }); sofa(B, s * 16.6, y, z, 3, -s, 0, WINE); solidBlock(G, S, s * 15.1, y, z, 0.6, 0.5, 1.2, DARK, GLOSS, LOW); }); bar(B, 0, y, -112, 10, 0, -1, { back: 1.1 });
  }

  // ── theatre ──
  { const B = out.theatre = block0(), { G, S } = B, y0 = Y[4], y1 = Y[3], za = 65, zb = 98, zs = 103, ze = 113, X = 15.4, slope = z => y0 + (y1 - y0) * max(0, min(1, (z - za) / (zb - za))), top = 12.7;
    const floor = (z0, z1, c) => { poly(G, [[-X, slope(z0), z0], [X, slope(z0), z0], [X, slope(z1), z1], [-X, slope(z1), z1]], c, ROOM, [0, 1, 0]); };
    floor(62, za, [0.24, 0.06, 0.1]); floor(za, zb, [0.24, 0.06, 0.1]); floor(zb, zs, [0.24, 0.06, 0.1]); S.push(part(rect(-X, X, 62, za), y0 - 3, y0), part(rect(-X, X, zb, ze + 1), y1 - 0.5, y1)); for (let z = za; z < zb - 0.1; z += 3) S.push(part(rect(-X, X, z, z + 3), y1 - 0.5, slope(z), { rise: [z, slope(z), z + 3, slope(z + 3)] }));
    const wallR = [{ h: 2.2, col: WOOD, m: ROOM }, { h: top - y1 - 2.2, col: [0.3, 0.09, 0.13], m: ROOM }]; both(s => { wall(G, [[s * X, 62], [s * X, ze]], y1, wallR, { face: [-s, 0] }); solid(S, s * X, s * (X + 0.3), 62, ze, y1, 16); for (let z = 68; z < 98; z += 6) { block(G, s * (X - 0.12), slope(z) + 1.6, z, 0.16, 1.1, 0.5, [1, 0.8, 0.5], TUBE); } });
    side(B, [-X, 62.1], [X, 62.1], y0, top - y0, [0, 1], { col: WINE, gaps: [[-9, -6], [6, 9]] }); sheetAt(G, rect(-X, X, 62, ze), top, [0.12, 0.09, 0.13], ROOM, -1); S.push(part(rect(-X, X, 62, ze), top, top + 0.3)); for (let z = 66; z < 96; z += 5) for (const x of [-10, -5, 0, 5, 10]) lathe(G, [x, top - 0.12, z], [[0.16, 0], [0.16, 0.1]], [1, 0.9, 0.7], TUBE, { n: 6 });
    // rows of seats in three blocks, two aisles
    let n = 0; for (let z = za + 1; z < zb + 1.5; z += 1.17) { const y = slope(z); for (const [x0, k] of [[-14.8, 12], [-6.2, 20], [7.36, 12]]) { const w = k * 0.62, xm = x0 + w / 2; n += k; block(G, xm, y + 0.18, z, w, 0.24, 0.44, [0.42, 0.06, 0.09], ROOM); for (let i = 0; i < k; i++) { const x = x0 + (i + 0.5) * 0.62, a = 0.27, b = z - 0.25; G.seats.push(x, y - 0.04, z, 0, 1); poly(G, [[x - a, y + 0.4, b], [x + a, y + 0.4, b], [x + a, y + 0.98, b - 0.08], [x - a, y + 0.98, b - 0.08]], [0.5, 0.08, 0.11], ROOM, [0, 0, 1]); poly(G, [[x - a, y + 0.1, b - 0.02], [x + a, y + 0.1, b - 0.02], [x + a, y + 0.98, b - 0.1], [x - a, y + 0.98, b - 0.1]], [0.3, 0.05, 0.08], ROOM, [0, 0, -1]); } solid(S, x0, x0 + w, z - 0.36, z + 0.2, y - 0.3, y + 1, LOW); } } B.seats = n;
    // stage, curtains, wings
    solidBlock(G, S, 0, y1, (zs + ze) / 2, 2 * X, 0.95, ze - zs, WOOD, GLOSS); both(s => { steps(G, S, s * 12.6, 1.6, 100.6, y1, zs, y1 + 0.95, { col: DARK, rails: false, fill: true }); for (let k = 0; k < 7; k++) block(G, s * (X - 0.25 - k * 0.5), y1 + 0.95, zs + 0.6 + (k % 2) * 0.12, 0.5, top - y1 - 0.95, 0.25, [k % 2 ? 0.5 : 0.62, 0.05, 0.09], ROOM); solid(S, s * (X - 3.6), s * X, zs + 0.4, zs + 0.9, y1, top); });
    block(G, 0, top - 1.1, zs + 0.5, 2 * X, 1.1, 0.5, [0.55, 0.05, 0.09], ROOM); wall(G, [[-X, ze], [X, ze]], y1 + 0.95, [{ h: top - y1 - 0.95, col: [0.08, 0.1, 0.2], m: ROOM }], { face: [0, -1] }); solid(S, -X, X, ze, ze + 0.3, y1, top); screen(G, 0, y1 + 1.6, ze - 0.4, 16, 3, 0, -1, [0.2, 0.3, 0.65]); for (let k = 0; k < 10; k++) lathe(G, [-9 + k * 2, top - 0.55, zs + 1.6], [[0.12, 0], [0.18, 0.35]], [[1, 0.5, 0.5], [0.5, 0.7, 1], [1, 0.9, 0.6]][k % 3], TUBE, { n: 7 });
  }

  // ── glass lounge at the stern, two decks high ──
  { const B = out.stern = block0(), { G, S } = B, y = Y[5], h = 5.9, X = 16.05, z0 = HOUSE.z0 + 0.15, z1 = -91; room(B, -X, X, z0, z1, y, h, { floor: CAR1, ceil: [0.3, 0.34, 0.42], m: ROOM, lamps: 8, lx: [-12, -6, 0, 6, 12] });
    both(s => { glazed(B, [[s * X, z0], [s * X, -112]], y, h, { sill: 0.25, head: 0.65, pitch: 2.9, pier: 0.16, bar: WH }); side(B, [s * X, -112], [s * X, z1], y, h, [-s, 0], { col: TEAL }); }); glazed(B, [[-X, z0], [X, z0]], y, h, { sill: 0.25, head: 0.65, pitch: 2.7, pier: 0.16, bar: WH, face: [0, 1] });
    side(B, [-X, z1 - 0.02], [X, z1 - 0.02], y, h, [0, -1], { col: TEAL, gaps: [[-7, -3.5], [3.5, 7]] });
    lathe(G, [0, y, -148], [[5.2, 0], [5.2, 0.35]], WOOD, GLOSS, { n: 24 }); S.push(part(Array.from({ length: 12 }, (_, i) => [5.2 * cos(i / 6 * PI), -148 + 5.2 * sin(i / 6 * PI)]), y, y + 0.35));
    for (let k = 0; k < 6; k++) { const x = -10 + k * 4; tube(G, [[x, y + h, -158], [x, y + 4.4, -158]], 0.05, GR, STEEL, 4); screen(G, x, y + 2.7, -158, 3, 1.75, 0, 1, [[0.15, 0.4, 0.6], [0.2, 0.5, 0.45], [0.45, 0.3, 0.55]][k % 3]); block(G, x, y + 2.7, -158.06, 3.1, 1.85, 0.04, K, ROOM); }
    for (const r of [8.2, 10.6, 13]) for (let a = -7; a <= 7; a++) { const t = a / 7 * 1.25, x = r * sin(t), z = -148 + r * cos(t); if (abs(a) === 2 || abs(x) > 14.8) continue; chair(G, x, y, z, 0, -1, a % 2 ? TEAL : NAVY); block(G, x, y + 0.42, z, 0.62, 0.1, 0.6, a % 2 ? TEAL : NAVY, ROOM); solid(S, x - 0.32, x + 0.32, z - 0.32, z + 0.32, y, y + 0.95, LOW); }
    both(s => { for (let z = -166; z < -114; z += 5.4) { if (abs(z + 148) < 4) continue; sofa(B, s * 14.6, y, z, 2.6, -s, 0, TEAL); solidBlock(G, S, s * 13.3, y, z, 0.6, 0.45, 1, WOOD, GLOSS, LOW); } plant(B, s * 8.5, y, -167, 2.4); plant(B, s * 11, y, -94, 2.2); }); bar(B, 0, y, -118, 12, 0, -1, { back: 1.1 }); for (const x of [-9.5, 9.5]) for (const z of [-124, -118, -106]) table(B, x, y, z, { n: 4, c: GOLD, cloth: DARK });
    figure(G, 5, 0, y + 3.2, z1 - 0.1, 0, -1, 0.8);
  }

  // ── cabins ──
  { const B = out.d6 = block0(); cabinDeck(B, Y[6], { outer: 16.0, z0: -90.5, z1: 87, open: [[1, -60.9], [-1, 34.7]].map(([s, c]) => [s, c]), h: 2.5, rise: Y[7] - Y[6], balcony: false }); side(B, [-0.6, 87.1], [0.6, 87.1], Y[6], 2.1, [0, -1], { col: WOOD }); figure(B.G, 6, 0, Y[6] + 1.5, 87.05, 0, -1, 0.3); }
  { const B = out.cabins = block0(); cabinDeck(B, 0); }

  // ── bridge ──
  { const B = out.bridge = block0(), { G, S } = B, y = Y[12], k = 5, h = 2.4, zc = [103.2, 104.8, 106.4, 107.6, 108.8, 109.8, 110.8, 111.8, 112.6, 113.1], w = z => frontAt(z, k) - 0.15, z0 = 105.4, z1 = 109.6, WX = WING - 0.2;
    const fl = [0.2, 0.24, 0.3], strips = (Z, f) => { for (let i = 0; i + 1 < Z.length; i++) f(Z[i], Z[i + 1], w(Z[i]), w(Z[i + 1])); };
    strips(zc, (a, b, p, q) => { const P = [[-p, a], [p, a], [q, b], [-q, b]]; sheetAt(G, P, y, fl, ROOM); sheetAt(G, P, y + h, CEIL, ROOM, -1); S.push(part(P, y - 0.25, y), part(P, y + h, y + h + 0.2)); });
    both(s => { // wings: floor, windows on three sides
      const P = [[s * w(z0), z0], [s * WX, z0], [s * WX, z1], [s * w(z1), z1]]; sheetAt(G, P, y, fl, ROOM); sheetAt(G, P, y + h, CEIL, ROOM, -1); S.push(part(P, y - 0.25, y), part(P, y + h, y + h + 0.2)); const o = { sill: 1.0, head: 0.0, pitch: 1.5, pier: 0.14, bar: GR };
      glazed(B, [[s * WX, z0], [s * WX, z1]], y, h, o); glazed(B, [[s * w(z1), z1], [s * WX, z1]], y, h, { ...o, face: [0, -1] }); glazed(B, [[s * w(z0), z0], [s * WX, z0]], y, h, { ...o, face: [0, 1] });
      const F = [z1, ...zc.filter(z => z > z1)].map(z => [s * w(z), z]); F.push([0, 113.25]); glazed(B, F, y, h, { ...o, face: [-s * 0.4, -1] }); const A = [[s * w(103.2), 103.2], [s * w(104.8), 104.8], [s * w(z0), z0]]; for (let i = 0; i < 2; i++) { wall(G, [A[i], A[i + 1]], y, [{ h, col: CREAM, m: ROOM }], { face: [-s, 0] }); S.push(part([A[i], A[i + 1], [A[i + 1][0] + s * 0.2, A[i + 1][1]], [A[i][0] + s * 0.2, A[i][1]]], y, y + h, IN)); }
      solidBlock(G, S, s * (WX - 0.8), y, 107.5, 0.7, 0.95, 2, [0.22, 0.27, 0.3], GLOSS, LOW); poly(G, [[s * (WX - 1.1), y + 0.97, 106.8], [s * (WX - 0.55), y + 0.97, 106.8], [s * (WX - 0.55), y + 0.97, 108.2], [s * (WX - 1.1), y + 0.97, 108.2]], [0.1, 0.5, 0.4], TUBE, [0, 1, 0]);
      strip(G, s * 18, y + h - 0.012, 107.5, 1.2, 0.25); strip(G, s * 6, y + h - 0.012, 106, 1.2, 0.25);
      for (let i = 0; i < 3; i++) { const x = s * (1.9 + i * 1.75); solidBlock(G, S, x, y, 110.2 - i * 0.25, 1.6, 0.9, 0.8, [0.22, 0.27, 0.3], GLOSS, LOW); block(G, x, y + 0.9, 110.4 - i * 0.25, 1.4, 0.45, 0.1, K, GLOSS); poly(G, [[x - 0.62, y + 0.95, 110.34 - i * 0.25], [x + 0.62, y + 0.95, 110.34 - i * 0.25], [x + 0.62, y + 1.3, 110.34 - i * 0.25], [x - 0.62, y + 1.3, 110.34 - i * 0.25]], [[0.05, 0.35, 0.2], [0.05, 0.25, 0.5], [0.4, 0.3, 0.05]][i], TUBE, [0, 0, -1]); }
      lathe(G, [s * 1.9, y, 109], [[0.28, 0], [0.28, 0.05], [0.06, 0.07], [0.06, 0.5]], GR, GLOSS, { n: 10 }); block(G, s * 1.9, y + 0.5, 109, 0.55, 0.12, 0.52, K, ROOM); block(G, s * 1.9, y + 0.6, 108.75, 0.52, 0.72, 0.1, K, ROOM); solid(S, s * 1.62, s * 2.18, 108.7, 109.26, y, y + 1.3, LOW); solidBlock(G, S, s * 6.2, y, 105.2, 2.2, 0.92, 1.1, WOOD, ROOM, LOW); block(G, s * 6.2, y + 0.92, 105.2, 1.7, 0.01, 0.85, [0.75, 0.85, 0.88], ROOM);
      wall(G, [[s * 0.6, 103.2], [s * w(103.2), 103.2]], y, [{ h, col: CREAM, m: ROOM }], { face: [0, 1] }); });
    wall(G, [[-0.6, 103.2], [0.6, 103.2]], y + 2.1, [{ h: h - 2.1, col: CREAM, m: ROOM }], { face: [0, 1] }); sheetAt(G, rect(-0.6, 0.6, 102.9, 103.3), y + 0.004, fl, ROOM); S.push(part(rect(-0.7, 0.7, 102.9, 103.3), y - 0.2, y)); both(s => poly(G, [[s * 0.6, y, 103], [s * 0.6, y, 103.2], [s * 0.6, y + 2.1, 103.2], [s * 0.6, y + 2.1, 103]], WOOD, ROOM, [-s, 0, 0]));
    solidBlock(G, S, 0, y, 110.4, 1.2, 1.0, 0.7, [0.22, 0.27, 0.3], GLOSS, LOW); lathe(G, [0, y + 1.0, 109.98], [[0.18, -0.02], [0.2, 0], [0.18, 0.02]], K, GLOSS, { axis: 'z', n: 14 });
    // closed suite doors at the same place on the other decks, and the front of the block as solids
    for (const [i, d] of CABINS.entries()) { if (d !== 12) { side(B, [-0.6, 103.06], [0.6, 103.06], Y[d], 2.1, [0, -1], { col: WOOD }); figure(G, d, 0, Y[d] + 1.45, 103.0, 0, -1, 0.26); const f = BLOCK.front - BLOCK.rake * i, Z = [103.2, 106, 109, 112, f]; for (let j = 0; j + 1 < Z.length; j++) { const p = frontAt(Z[j], i), q = max(0.05, frontAt(Z[j + 1] - 0.001, i)); if (Z[j + 1] > Z[j]) S.push(part([[-p, Z[j]], [p, Z[j]], [q, Z[j + 1]], [-q, Z[j + 1]]], Y[d] - 0.25, Y[d] + STEP - 0.25)); } }
      for (const c of CORES) both(s => figure(G, d, s * 4.13, Y[d] + 1.55, c, -s, 0, 0.42)); }
  }

  // ── pool deck and sports deck ──
  { const B = out.top = block0(), { G, S } = B, y = Y[14], y5 = Y[15], X = 17.5, h = y5 - y - 0.42;
    const hall = (z0, z1, c, o = {}) => room(B, -X, X, z0, z1, y, h, { floor: o.floor || MARBLE, up: [hole(c)], down: [hole(c)], lamps: 5, lx: [-14, -9, 9, 14] });
    hall(TOP.fore[0], TOP.fore[1], CORES[0]); hall(TOP.buffet[0], TOP.aftCore[1], CORES[1], { floor: [0.5, 0.42, 0.33] }); for (const c of CORES) core(B, c, y, h, y5 - y, true, 14);
    { const P = rect(-X, X, TOP.indoor[0], TOP.indoor[1]); sheetAt(G, P, y + 0.012, [0.6, 0.62, 0.6], GLOSS); }
    const windowsZ = (z0, z1, gate) => both(s => { const Z = gate ? [z0, gate - 0.95, gate + 0.95, z1] : [z0, z1]; for (let i = 0; i + 1 < Z.length; i++) if (i % 2) { wall(G, [[s * X, Z[i]], [s * X, Z[i + 1]]], y + 2.3, [{ h: h - 2.3, col: WH, m: ROOM }], { face: [-s, 0] }); solid(S, s * X, s * (X + 0.2), Z[i], Z[i + 1], y + 2.3, y5); } else glazed(B, [[s * X, Z[i]], [s * X, Z[i + 1]]], y, h, { sill: 0.45, head: 0.3, pitch: 2.6, pier: 0.18, bar: WH }); });
    windowsZ(TOP.indoor[0], TOP.fore[1], CORES[0] + 4.5); windowsZ(TOP.buffet[0], TOP.aftCore[1], CORES[1] + 4.5);
    for (const [z, f] of [[TOP.indoor[0], 1], [TOP.buffet[0], 1], [TOP.aftCore[1], -1]]) for (const [a, b] of [[-X, -1.4], [1.4, X]]) { glazed(B, [[a, z + f * 0.1], [b, z + f * 0.1]], y, h, { sill: 0.45, head: 0.3, pitch: 2.6, pier: 0.18, bar: WH, face: [0, f] }); } for (const z of [TOP.indoor[0], TOP.buffet[0], TOP.aftCore[1]]) S.push(part(rect(-1.4, 1.4, z - 0.15, z + 0.15), y + 2.3, y5, IN));
    for (const s of [-1, 1]) { sofa(B, s * 12, y, 41, 5, 0, 1, TEAL); sofa(B, s * 12, y, 63.5, 5, 0, -1, TEAL); plant(B, s * 16, y, 41, 2); plant(B, s * 16, y, 64, 2); }
    // garden under the glass front
    { const Z = [66, 84, 92, 97, 100], w = z => TOP.dome[2] * (z <= 84 ? 1 : max(0.35, 1 - ((z - 84) / 22) ** 2.4)); for (let i = 0; i + 1 < Z.length; i++) both(s => { const a = w(Z[i]), b = w(Z[i + 1]); S.push(part([[s * a, Z[i]], [s * b, Z[i + 1]], [s * (b + 0.2), Z[i + 1]], [s * (a + 0.2), Z[i]]], y, y + 3, IN)); }); S.push(part(rect(-w(100), w(100), 100, 100.2), y, y + 5, IN)); for (const z of [70, 76, 82, 88, 94]) both(s => { plant(B, s * (w(z) - 1.2), y, z, 2.6); if (z < 90) plant(B, s * 11.6, y, z + 2, 2); }); bar(B, 0, y, 71, 7, 0, 1, { back: 1.1 }); }
    // buffet: islands of food, tables by the windows
    const food = [[0.75, 0.3, 0.12], [0.3, 0.5, 0.15], [0.9, 0.75, 0.35], [0.7, 0.15, 0.15], [0.85, 0.82, 0.7]];
    for (const z of [-104, -116, -128, -140]) { for (const x of [-3.6, 3.6]) { solidBlock(G, S, x, y, z, 2, 0.9, 7, WOOD, ROOM, LOW); block(G, x, y + 0.9, z, 2.15, 0.05, 7.1, MARBLE, GLOSS); for (let k = 0; k < 8; k++) for (const e of [-0.5, 0.5]) { block(G, x + e, y + 0.95, z - 3 + k * 0.86, 0.7, 0.06, 0.6, [0.7, 0.72, 0.74], GLOSS); block(G, x + e, y + 1.01, z - 3 + k * 0.86, 0.56, 0.08, 0.46, food[(k * 2 + (e > 0) + round(z)) % 5 < 0 ? 0 : (k * 2 + (e > 0) + abs(round(z))) % 5], ROOM); } block(G, x, y + 1.45, z, 1.2, 0.05, 7, [0.75, 0.85, 0.9], GLOSS); for (const e of [-3.2, 3.2]) block(G, x, y + 0.95, z + e, 0.06, 0.5, 0.06, GR, GLOSS); block(G, x, y + h - 0.7, z, 1, 0.08, 6.4, [1, 0.85, 0.6], TUBE); } }
    for (let i = 0; i < 13; i++) both(s => { const z = -153 + i * 4.6; table(B, s * 15, y, z, { n: 4, c: i % 2 ? TEAL : WOOD, cloth: WH }); table(B, s * 10.4, y, z + 2, { n: 4, c: i % 2 ? WOOD : TEAL, cloth: WH }); });
    // deck 15: stair houses and the sports hall
    for (const c of CORES) { const z0 = c - 3.5, z1 = c + HUT, w = 7.5; sheetAt(G, rect(-w, w, z0, z1), y5 + 0.012, MARBLE, GLOSS, 1, [hole(c)]); sheetAt(G, rect(-w, w, z0, z1), y5 + 2.8, CEIL, ROOM, -1); S.push(part(rect(-7.9, 7.9, c - 3.9, z1 + 0.6), y5 + 2.8, y5 + 3)); core(B, c, y5, 2.8, 0, true, 15); both(s => glazed(B, [[s * w, z0], [s * w, z1]], y5, 2.8, { sill: 0.4, head: 0.4, pitch: 2.4, pier: 0.4, bar: WH })); side(B, [-w, z0], [w, z0], y5, 2.8, [0, 1], { col: WOOD }); for (const [a, b] of [[-w, -1.4], [1.4, w]]) glazed(B, [[a, z1 - 0.1], [b, z1 - 0.1]], y5, 2.8, { sill: 0.4, head: 0.4, pitch: 2.4, pier: 0.4, bar: WH, face: [0, -1] }); wall(G, [[-1.4, z1 - 0.1], [1.4, z1 - 0.1]], y5 + 2.3, [{ h: 0.5, col: WH, m: ROOM }], { face: [0, -1] }); strip(G, 0, y5 + 2.785, c + 4.4, 1.6, 0.3); for (const x of [-2.7, 2.7]) strip(G, x, y5 + 2.785, c, 0.3, 1.6); }
    { const [a, b, w0] = TOP.court, w = w0 - 0.15, H = 7.6; sheetAt(G, rect(-w, w, a + 0.1, b - 0.1), y5 + 0.012, [0.62, 0.42, 0.22], GLOSS); sheetAt(G, rect(-w, w, a, b), y5 + H, [0.7, 0.74, 0.78], ROOM, -1); S.push(part(rect(-w, w, a, b), y5 + H, y5 + H + 1.4));
      both(s => glazed(B, [[s * w, a], [s * w, b]], y5, H, { sill: 0.5, head: 4.5, pitch: 2.5, pier: 0.25, bar: WH, col: SKYB })); glazed(B, [[-w, a + 0.1], [w, a + 0.1]], y5, H, { sill: 0.5, head: 4.5, pitch: 2.5, pier: 0.25, bar: WH, col: SKYB, face: [0, 1] }); side(B, [-w, b - 0.1], [w, b - 0.1], y5, H, [0, -1], { col: SKYB, gaps: [[-1.4, 1.4]], head: 2.3 });
      const line = (x0, x1, z0, z1) => sheetAt(G, rect(x0, x1, z0, z1), y5 + 0.03, WH, GLOSS); for (const x of [-7.5, 7.5]) line(x - 0.05, x + 0.05, -128, -100); for (const z of [-128, -114, -100]) line(-7.5, 7.5, z - 0.05, z + 0.05); for (const [z, f] of [[-129.2, 1], [-98.8, -1]]) { tube(G, [[0, y5, z], [0, y5 + 3, z], [0, y5 + 3.4, z + f * 1.2]], 0.1, GR, GLOSS, 6); block(G, 0, y5 + 2.9, z + f * 1.25, 1.8, 1.05, 0.05, WH, GLOSS); lathe(G, [0, y5 + 3.05, z + f * 1.55], [[0.23, 0], [0.23, 0.03]], [0.9, 0.3, 0.05], GLOSS, { n: 10, ends: false }); solid(S, -0.15, 0.15, z - 0.15, z + 0.15, y5, y5 + 2.9); }
      for (const [x, z, c] of [[-10.5, -126, [0.8, 0.1, 0.1]], [-10.5, -121, [0.1, 0.3, 0.8]], [-10.5, -116, [0.9, 0.7, 0.1]], [-10.5, -111, [0.1, 0.55, 0.2]]]) { solidBlock(G, S, x, y5, z, 1.4, 0.35, 1.9, K, GLOSS, LOW); block(G, x, y5 + 0.35, z, 1.2, 0.35, 1.7, c, GLOSS); block(G, x, y5 + 0.7, z - 0.5, 0.9, 0.5, 0.2, DARK, ROOM); } for (let k = 0; k < 7; k++) { block(G, 12.6, y5, -126 + k * 4, 0.9, 0.42, 3.6, k % 2 ? NAVY : TEAL, ROOM); } solid(S, 12.1, 13.1, -128, -100, y5, y5 + 0.9, LOW); for (let k = 0; k < 6; k++) strip(G, k % 2 ? 6 : -6, y5 + H - 0.02, -130 + k * 6.5, 3, 0.5); }
  }

  // ── solids of the outside ──
  const S = []; {
    const y5 = Y[5], y14 = Y[14], y15 = Y[15];
    for (let i = 0; i + 1 < HULL_Z.length; i++) { const [z0, z1] = [HULL_Z[i], HULL_Z[i + 1]], q = y => { const a = halfAt(y, z0), b = max(0.05, halfAt(y, z1)); return [[-a, z0], [a, z0], [b, z1], [-b, z1]]; }; S.push(part(q(6), -9, Y[3] - 0.12));
      both(s => { const w = halfAt(8, z0), v = max(0.1, halfAt(8, z1)), W = halfAt(13, z0), V = max(0.1, halfAt(13, z1)); const cuts = z0 === -150 ? DOORS.map(d => d.z).sort((a, b) => a - b) : []; let a = z0; for (const c of [...cuts, null]) { const e = c === null ? z1 : c - 1.2; S.push(part([[s * w, a], [s * v, e], [s * (v - 0.25), e], [s * (w - 0.25), a]], Y[3] - 0.2, Y[4])); if (c !== null) { S.push(part(R4(s * HB, s * (HB - 0.25), c - 1.2, c + 1.2), Y[3] + 2.3, Y[4])); a = c + 1.2; } }
        S.push(part([[s * W, z0], [s * V, z1], [s * (V - 0.25), z1], [s * max(0, W - 0.25), z0]], Y[4], y5)); if (railTop(z1) > y5 + 0.3) S.push(part([[s * W, z0], [s * V, z1], [s * max(0, V - 0.3), z1 - 0.1], [s * (W - 0.3), z0 - 0.1]], y5 - 0.2, y5 + 1.25, { in: true, see: true, guard: 0.5 })); }); }
    // deck 5 outside the house; inside it the rooms bring their floors
    { const Z = [-173.5, HOUSE.z0, -150, 60, 72, 84, 92, 100, 106, 112, 116, 119.9, 128, 140, 151, 160, 167, 173]; for (let i = 0; i + 1 < Z.length; i++) { const [a, c] = [Z[i], Z[i + 1]], p = halfAt(13, a), q = max(0.05, halfAt(13, c)); if (c <= HOUSE.z0 || a >= 119) S.push(part([[-p, a], [p, a], [q, c], [-q, c]], y5 - 0.3, y5)); else both(s => S.push(part([[s * (houseAt(a) - 0.1), a], [s * p, a], [s * q, c], [s * max(0, houseAt(c) - 0.1), c]], y5 - 0.3, y5))); } }
    // the bow beyond the rooms is closed
    S.push(part([[-15.3, 113.4], [15.3, 113.4], [9, 140], [-9, 140]], Y[3] - 0.1, y5 - 0.2));
    // house on decks 5 and 6
    both(s => { const g = CORES.map(z => [z + 3.6, z + 5.4]).sort((a, b) => a[0] - b[0]), Z = [HOUSE.z0, ...g.flat(), 84]; for (let i = 0; i + 1 < Z.length; i++) solid(S, s * HOUSE.hw, s * (HOUSE.hw - 0.12), Z[i], Z[i + 1], i % 2 ? y5 + 2.3 : y5, Y[7] - 0.25); const C = [62, 84, 92, 100, 106, 112, 116, 119.9]; for (let i = 0; i + 1 < C.length; i++) { const a = houseAt(C[i]), b = houseAt(C[i + 1]); S.push(part([[0, C[i]], [s * a, C[i]], [s * b, C[i + 1]], [0, C[i + 1]]], y5, y5 + 2.9), part([[0, max(87.2, C[i])], [s * houseAt(max(87.2, C[i])), max(87.2, C[i])], [s * max(b, 0.1), max(87.3, C[i + 1])], [0, max(87.3, C[i + 1])]], Y[6] - 0.2, Y[7] - 0.25)); } });
    solid(S, -HOUSE.hw, HOUSE.hw, HOUSE.z0, HOUSE.z0 + 0.12, y5, Y[7] - 0.25); S.push(part(rect(-HOUSE.hw, HOUSE.hw, HOUSE.z0, -90.6), Y[7] - 0.3, Y[7]));
    both(s => S.push(part(R4(s * HOUSE.hw, s * BLOCK.hw, BLOCK.z0, BLOCK.z1), 18.9, 18.95))); for (const d of CABINS) S.push(part(rect(-BLOCK.hw, BLOCK.hw, BLOCK.z0 - 1.8, BLOCK.z0 + 0.7), Y[d] - 0.25, Y[d] + STEP - 0.25));
    for (let i = 0; i < 9; i++) both(s => { const z = -128 + i * 26 + (i > 4 ? 4 : 0); solid(S, s * 17.2, s * 21.2, z - 7, z + 7, 15.7, 18.9); for (const e of [-5, 5]) solid(S, s * 16.2, s * 16.8, z + e - 0.25, z + e + 0.25, y5, 18.9); });
    S.push(part(Array.from({ length: 12 }, (_, i) => [9.4 * cos(i / 6 * PI), 143 + 9.4 * sin(i / 6 * PI)]), y5, y5 + 0.75)); both(s => { solid(S, s * 1.7, s * 4.7, 157, 159, y5, y5 + 1.7, LOW); solid(S, s * 7.1, s * 7.9, 153, 155, y5, y5 + 0.9, LOW); solid(S, s * 4.6, s * 5.4, 163, 165, y5, y5 + 0.9, LOW); });
    // deck 14: plate, screens round the edge
    const F = [BLOCK.z1, 101, 105, 108, 110.4], wells = CORES.map(hole); S.push(...deckParts(rect(-BLOCK.hw, BLOCK.hw, BLOCK.z0, BLOCK.z1), y14 - 0.25, y14, wells)); both(s => solid(S, s * BLOCK.hw, s * (BLOCK.hw - 0.1), BLOCK.z0, BLOCK.z1, y14 - 0.2, y14 + 1.5, { in: true, see: true, guard: 0.3 })); solid(S, -BLOCK.hw, BLOCK.hw, BLOCK.z0, BLOCK.z0 + 0.1, y14 - 0.2, y14 + 1.5, { in: true, see: true, guard: 0.3 });
    for (let i = 0; i + 1 < F.length; i++) { const a = frontAt(F[i], 7), b = max(0.05, frontAt(F[i + 1], 7)); S.push(part([[-a, F[i]], [a, F[i]], [b, F[i + 1]], [-b, F[i + 1]]], y14 - 0.25, y14)); both(s => S.push(part([[s * a, F[i]], [s * b, F[i + 1]], [s * max(0, b - 0.15), F[i + 1] - 0.1], [s * (a - 0.15), F[i] - 0.1]], y14 - 0.2, y14 + 1.5, { in: true, see: true, guard: 0.3 }))); }
    solid(S, -1.2, 1.2, 109.7, 110.5, y14 - 0.2, y14 + 1.5, { in: true, see: true, guard: 0.3 }); // the point of the bow screen
    // deck 15: open over the pools and the garden
    const ends = rect(-20.6, 20.6, TOP.buffet[0], TOP.fore[1]); S.push(...deckParts(ends, y15 - 0.4, y15, [...wells, [-TOP.ring, TOP.ring, TOP.aftCore[1], TOP.indoor[0]], [-14, 14, TOP.indoor[0], TOP.indoor[1]]]));
    const rim = { in: true, see: true, guard: 0.3 }; both(s => { solid(S, s * 20.6, s * 20.5, TOP.buffet[0], TOP.fore[1], y15 - 0.2, y15 + 1.25, rim); for (let z = TOP.buffet[0] + 6; z < TOP.fore[1]; z += 9) solid(S, s * 20.02, s * 20.38, z - 0.18, z + 0.18, y14, y15 - 0.4); S.push(part([[0, TOP.indoor[0]], [s * 14, TOP.indoor[0]], [s * 14, TOP.indoor[1]], [0, TOP.indoor[1]]], y15 + 0.4, y15 + 2.4)); solid(S, s * 13.9, s * 14.1, TOP.indoor[0], TOP.indoor[1], y15 - 0.4, y15 + 0.6); }); for (const [a, b] of [[TOP.buffet[0], TOP.buffet[0] + 0.1], [TOP.fore[1] - 0.1, TOP.fore[1]]]) solid(S, -20.6, 20.6, a, b, y15 - 0.2, y15 + 1.25, rim);
    // funnel, screen, tower of the arm, mast, domes, slope, wind tunnel, pools
    const [f0, f1, fw] = TOP.funnel; solid(S, -fw, fw, f0 - 3, f1, y14, 60, {}); solid(S, -6.3, 6.3, -46, -45.2, y15 + 0.2, y15 + 7.2, {}); both(s => solid(S, s * 4.6, s * 5.4, -46, -45.2, y14, y15 + 0.2)); solid(S, -2.3, 2.3, ARM.z - 3.7, ARM.z + 0.5, y14, ARM.y - 0.3, {}); solid(S, -0.6, 0.6, 61.6, 63.6, y15, y15 + 14, {});
    for (const [x, z, r] of [[-13, 60, 1.6], [13, 60, 1.6], [-9.5, -70, 1.4], [9.5, -70, 1.4]]) solid(S, x - r, x + r, z - r, z + r, y15, y15 + 3.6, {}); S.push(part(rect(-14.6, -3.4, -155, -137.4), y15, y15 + 0.6, { rise: [-155, y15 + 0.5, -137.4, y15 + 3.7] }), part(rect(5.6, 12.4, -150.4, -143.6), y15, y15 + 12)); 
    const pool = (x, z, w, l) => S.push(part(rect(x - w / 2 - 0.5, x + w / 2 + 0.5, z - l / 2 - 0.5, z + l / 2 + 0.5), y14, y14 + 0.45, { in: true, see: true, guard: 1 })); pool(0, -22, 9, 15); pool(0, 24, 7, 13); pool(0, 82, 8, 9); both(s => pool(s * 8.2, -36, 3.4, 3.4));
  }
  out.outside = { G: null, S, glass: [] };
  for (const k in out) if (out[k].G) shade(out[k].G);
  return out;
}
const SKYB = [0.5, 0.62, 0.7];
/** all solids of the ship as one list; the cabins repeat on every deck */
export function cruiseParts(R, gear = []) {
  const L = [...gear]; for (const k in R) { if (k !== 'cabins') L.push(...R[k].S); else for (const d of CABINS) for (const p of R[k].S) { const y = Y[d]; L.push({ ...p, low: p.low + y, top: p.top + y, ...(p.rise && { rise: [p.rise[0], p.rise[1] + y, p.rise[2], p.rise[3] + y] }) }); } }
  return L;
}
export { HL };
