// The Han river sightseeing boat you can walk about in: the same boat (./boat-models.js, ./boat-details.js) with its windows and doors open,
// the main hall with stage and snack bar, the upper lounge, and the solid parts of every wall, stair, seat and rail. Loaded only when the
// boat is near (public/hanriver/han-water.js). The layout is ./river-cruiser-plan.js, an estimate of the usual one; no operator or brand.
import * as C from './river-cruiser-plan.js';
import { riverCruiser } from './boat-models.js';
import { openKit, plan, block, lathe, tube, poly, edge, PAINT, STEEL } from './boat-geometry.js';
import { ROOM, GLOSS, TUBE, part, rect, cut, sheetAt, deckParts, openWalls, partition, leaf, steps, guard, solidBlock, strip, shade, pieces } from './boat-cabin.js';
const { sin, cos, PI, min, max, abs } = Math;
const { Y1, Y2, Y3, SLAB, H1, H2, D2, D3, WALL, STAIRS, WELL, TOILET, STORE, STAGE, BENCH } = C;

const OAK = [0.42, 0.26, 0.13], OAKL = [0.55, 0.38, 0.21], NAVY = [0.05, 0.1, 0.2], CREAM = [0.82, 0.78, 0.69], CARPET = [0.13, 0.1, 0.14], LINEN = [0.86, 0.84, 0.79], WOOL = [0.24, 0.3, 0.34], BRASS = [0.62, 0.45, 0.18], BLACK = [0.035, 0.035, 0.04], SILVER = [0.62, 0.64, 0.66], WHITE = [0.88, 0.88, 0.86], STONE = [0.58, 0.57, 0.54];
const line = (P, y) => P.map(([x, z]) => [x, y, z]);
const inner = (G, h, d) => plan(G, h.hw - d, h.zb + d, h.zf - d - 0.3, h.rb, h.rf - d);

// chair at (x, y, z) facing yaw (0 = +z): legs, seat, back
function chair(G, S, { x, y, z, yaw, arm }) {
  const c = cos(yaw), s = sin(yaw), at = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c], dir = (u, h, v) => [u * c + v * s, h, -u * s + v * c];
  const box = (u, v, h0, h1, w, d, col, m = ROOM, faces = 'xyz') => {
    const p = (i, j, k) => at(u + i * w / 2, j ? h1 : h0, v + k * d / 2);
    if (faces.includes('y')) poly(G, [p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)], col, m, [0, 1, 0]);
    for (const i of [-1, 1]) if (faces.includes('x')) poly(G, [p(i, 0, -1), p(i, 1, -1), p(i, 1, 1), p(i, 0, 1)], col, m, dir(i, 0, 0));
    for (const k of [-1, 1]) if (faces.includes('z')) poly(G, [p(-1, 0, k), p(1, 0, k), p(1, 1, k), p(-1, 1, k)], col, m, dir(0, 0, k));
  };
  if (arm) { // tub chair
    box(0, 0.03, 0.12, 0.42, 0.56, 0.52, WOOL); box(0, -0.27, 0.12, 0.8, 0.68, 0.12, WOOL); for (const i of [-1, 1]) { box(i * 0.31, 0.02, 0.12, 0.6, 0.1, 0.54, WOOL); }
    box(0, 0, 0, 0.12, 0.4, 0.4, BLACK, ROOM, 'xz');
  } else {
    box(0, 0, 0.41, 0.46, 0.43, 0.42, NAVY); box(0, -0.2, 0.46, 0.92, 0.41, 0.045, NAVY);
    for (const i of [-1, 1]) for (const k of [-1, 1]) box(i * 0.18, k * 0.18, 0, 0.41, 0.028, 0.028, BRASS, GLOSS, 'xz');
  }
  const r = arm ? 0.31 : 0.21; S.push(part([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y, y + 0.46, { in: true, see: true }));
}
function table(G, S, { x, y, z, r, h }, cloth) {
  if (cloth) { lathe(G, [x, y, z], [[r * 0.93, 0.3], [r, h - 0.02], [r, h]], LINEN, ROOM, { n: 14 }); lathe(G, [x, y, z], [[0.3, 0], [0.3, 0.03], [0.05, 0.05], [0.05, 0.35]], BLACK, ROOM, { n: 8, ends: false }); lathe(G, [x, y + h, z], [[0.05, 0], [0.045, 0.1], [0.03, 0.105]], [1, 0.82, 0.5], TUBE, { n: 6 }); }
  else lathe(G, [x, y, z], [[r * 0.6, 0], [r * 0.6, 0.03], [0.04, 0.04], [0.04, h - 0.04], [r, h - 0.03], [r, h]], OAK, GLOSS, { n: 10 });
  S.push(part(Array.from({ length: 8 }, (_, i) => [x + r * cos(i * PI / 4), z + r * sin(i * PI / 4)]), y, y + h, { in: true, see: true }));
}
// snack bar along the -x windows: back counter with coffee machine, fridge and cups, front counter with a till and a glass case
function bar(G, S, { x, y, z0, z1 }) {
  const L = z1 - z0, m = (z0 + z1) / 2, fx = x + 1.65;
  solidBlock(G, S, x + 0.24, y, m, 0.46, 0.68, L, OAK); block(G, x + 0.24, y + 0.68, m, 0.5, 0.04, L, STONE, GLOSS);
  solidBlock(G, S, fx, y, m, 0.56, 1.0, L, OAK, ROOM, { see: true }); block(G, fx, y + 1.0, m, 0.7, 0.045, L + 0.1, STONE, GLOSS);
  for (let k = 0; k < Math.round(L / 0.6); k++) block(G, fx + 0.29, y + 0.12, z0 + 0.3 + k * 0.6, 0.02, 0.76, 0.5, OAKL, ROOM);
  solidBlock(G, S, x + 0.95, y, z1 - 0.03, 0.9, 1.0, 0.06, OAK, ROOM, { see: true });
  solidBlock(G, S, x + 0.32, y, z0 + 0.45, 0.62, 1.95, 0.8, SILVER, GLOSS); block(G, x + 0.64, y + 0.25, z0 + 0.45, 0.02, 1.55, 0.68, [0.1, 0.16, 0.2], GLOSS); for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) block(G, x + 0.652, y + 0.34 + k * 0.38, z0 + 0.2 + i * 0.125, 0.01, 0.2, 0.07, [[0.7, 0.2, 0.12], [0.75, 0.6, 0.15], [0.2, 0.45, 0.25], [0.8, 0.8, 0.78], [0.15, 0.3, 0.55]][(i + k) % 5], TUBE.map((v, j) => (j ? -0.6 : v)));
  block(G, x + 0.26, y + 0.72, z1 - 1.2, 0.42, 0.42, 0.75, SILVER, GLOSS); block(G, x + 0.48, y + 0.9, z1 - 1.2, 0.03, 0.05, 0.6, BLACK, GLOSS); block(G, x + 0.26, y + 0.72, z1 - 0.5, 0.3, 0.3, 0.24, BLACK, GLOSS); // coffee machine, grinder
  for (let i = 0; i < 6; i++) lathe(G, [x + 0.22 + (i % 2) * 0.1, y + 0.72, z1 - 2.0 - i * 0.11], [[0.035, 0], [0.045, 0.24]], WHITE, ROOM, { n: 6 });
  block(G, fx - 0.05, y + 1.045, m + 0.5, 0.05, 0.24, 0.34, BLACK, GLOSS); block(G, fx - 0.05, y + 1.045, m + 0.5, 0.2, 0.02, 0.2, BLACK, GLOSS); // till
  block(G, fx, y + 1.045, m - 0.9, 0.46, 0.3, 1.0, [0.55, 0.62, 0.63], GLOSS); block(G, fx, y + 1.345, m - 0.9, 0.5, 0.03, 1.04, SILVER, GLOSS); for (let i = 0; i < 6; i++) block(G, fx + 0.235, y + 1.09, m - 1.28 + i * 0.15, 0.01, 0.12, 0.11, [0.62, 0.36, 0.14], ROOM);
  // menu boards over the back counter, left blank of names and prices
  for (const z of [m - 1.1, m + 0.6]) block(G, x + 0.1, y + 1.75, z, 0.04, 0.5, 1.3, [0.07, 0.08, 0.08], ROOM);
}
function piano(G, S, x, y, z) {
  const P = [[-0.72, -0.75], [0.72, -0.75], [0.72, 0.1], [0.45, 0.55], [0.1, 0.8], [-0.3, 1.0], [-0.72, 1.0]].map(([u, v]) => [x + u, z - v]), side = P.map((b, i) => [P.at(i - 1), b]);
  for (const [a, b] of side) poly(G, [[a[0], y + 0.66, a[1]], [b[0], y + 0.66, b[1]], [b[0], y + 0.98, b[1]], [a[0], y + 0.98, a[1]]], BLACK, GLOSS, [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z + 0.1]);
  poly(G, line(P, y + 0.98), BLACK, GLOSS, [0, 1, 0]); block(G, x, y + 0.7, z + 0.82, 1.3, 0.03, 0.2, WHITE, GLOSS); for (let i = 0; i < 18; i++) block(G, x - 0.6 + i * 0.07, y + 0.73, z + 0.79, 0.03, 0.01, 0.12, BLACK, GLOSS);
  for (const [u, v] of [[-0.6, 0.6], [0.6, 0.6], [-0.35, -0.75]]) block(G, x + u, y, z + v, 0.09, 0.66, 0.09, BLACK, GLOSS); solidBlock(G, S, x, y, z + 1.35, 0.8, 0.48, 0.34, BLACK, ROOM, { see: true });
  S.push(part(P, y, y + 0.98, { in: true, see: true }));
}

/**
 * The boat with its rooms. make(open): builder of the outside (the normal model, or the detailed one).
 * Returns G (geometry kit; the index entries from G.gate on are the closed gates), glass (positions), solids and gates (parts of moving-solids.js).
 */
export function cruiserAboard(make = open => riverCruiser(0, open), hull = null) {
  const K = openKit(0), G = make(K), S = [], glass = [], { w1, w2 } = G.on;
  G.lod = 0;
  // bars of the window band do not stand in the doorways
  const n = w1.A.length, mod = q => ((q % n) + n) % n; K.bars = K.bars.filter(([w, q]) => !K.holes.some(h => h.door && h.W === w && mod(q - h.q0) < h.q1 - h.q0));
  const look = { out: [0.93, 0.94, 0.94], inside: CREAM, t: WALL };
  S.push(...openWalls(G, glass, K, w1, look), ...openWalls(G, glass, K, w2, look));
  // decks: the hull and the plates above, with the opening of the indoor stair
  const well = [WELL.x0, WELL.x1, WELL.z0, WELL.z1]; cut(G, well, Y2 - SLAB - 0.05, Y2 + 0.05);
  if (hull) S.push(hull);
  S.push(...deckParts(plan({ lod: 1 }, D2.hw, D2.zb, D2.zf, D2.rb, D2.rf), Y2 - SLAB, Y2, [well]), part(plan({ lod: 1 }, D3.hw, D3.zb, D3.zf, D3.rb, D3.rf), Y3 - SLAB, Y3));
  const f1 = inner(G, H1, WALL), f2 = inner(G, H2, WALL), c1 = Y2 - SLAB - 0.03, c2 = Y3 - SLAB - 0.03;
  const aft = pieces(f1, [[-9, 9, C.PARTITION.z, 99]])[0], fore = pieces(f1, [[-9, 9, -99, C.PARTITION.z]])[0];
  sheetAt(G, aft, Y1 + 0.012, STONE, GLOSS); sheetAt(G, fore, Y1 + 0.012, CARPET); sheetAt(G, [[-4.2, 7.2], [4.2, 7.2], [4.2, STAGE.z], [-4.2, STAGE.z]], Y1 + 0.02, OAKL, GLOSS); // foyer, hall, dance floor
  sheetAt(G, f2, Y2 + 0.012, OAKL, ROOM, 1, [well]); sheetAt(G, [[-1.9, -10.5], [1.9, -10.5], [1.9, 9.2], [-1.9, 9.2]], Y2 + 0.02, WOOL.map(v => v * 0.7));
  sheetAt(G, f1, c1, WHITE, ROOM, -1, [well]); sheetAt(G, f2, c2, WHITE, ROOM, -1);
  for (const [x0, x1, z0, z1, nx, nz] of [[WELL.x0, WELL.x0, WELL.z0, WELL.z1, 1, 0], [WELL.x0, WELL.x1, WELL.z0, WELL.z0, 0, 1], [WELL.x0, WELL.x1, WELL.z1, WELL.z1, 0, -1]]) poly(G, [[x0, c1, z0], [x1, c1, z1], [x1, Y2 + 0.012, z1], [x0, Y2 + 0.012, z0]], WHITE, ROOM, [nx, 0, nz]);
  // lamps: strips in the foyer and lounge, rings of light over the hall
  for (let z = -23; z < -13; z += 3) for (const x of [-1.6, 1.6]) strip(G, x, c1 - 0.01, z, 0.18, 1.5);
  for (const t of C.TABLES) if (!t.out && t.y === Y1) { lathe(G, [t.x, c1 - 0.3, t.z], [[0.5, 0], [0.5, 0.05]], [1, 0.9, 0.72], TUBE, { n: 12, ends: false }); lathe(G, [t.x, c1 - 0.3, t.z], [[0.44, 0.05], [0.44, 0]], [1, 0.9, 0.72], TUBE, { n: 12, ends: false }); for (const a of [0, 2.1, 4.2]) tube(G, [[t.x + 0.47 * cos(a), c1 - 0.26, t.z + 0.47 * sin(a)], [t.x, c1, t.z]], 0.008, BRASS, ROOM, 3); }
  for (let z = -17.5; z < 15; z += 3.1) for (const x of [-3.4, 0, 3.4]) if (!(x > 3 && z < WELL.z1)) strip(G, x, c2 - 0.01, z, 0.16, 1.3);

  // stairs and rails
  for (const t of STAIRS) steps(t.room ? G : { ...openKit(0), lod: 1 }, S, t.x, t.w, t.z0, t.y0, t.z1, t.y1);
  guard(G, S, [[WELL.x0 - 0.05, WELL.z1], [WELL.x0 - 0.05, WELL.z0 - 0.05], [WELL.x1, WELL.z0 - 0.05]], Y2, 1.08, { col: BRASS });
  const none = { draw: false }, ring = (d, dd) => edge(plan({ lod: 1 }, d.hw, d.zb, d.zf, d.rb, d.rf), 0, 0, 11, dd).map(p => [p[0], p[2]]);
  for (const s of [1, -1]) { const r = C.sideRail(s); guard(G, S, r.aft, Y1, 1.05, none); guard(G, S, r.fore, Y1, 1.05, none); }
  { const [x, z] = C.sideRail(1).fore.at(-1); guard(G, S, [[-x, z], [x, z]], Y1, 1.05, none); } // bulwark across the stem
  guard(G, S, [[-6.3, -32.6], [6.3, -32.6]], Y1, 1.05, none); for (const P of C.rails2(ring(D2, 0.14))) guard(G, S, P, Y2, 1.1, none); for (const P of C.rails3(ring(D3, 0.14))) guard(G, S, P, Y3, 1.1, none);
  const B = C.BRIDGE; S.push(part(rect(-B.hw, B.hw, B.zb, B.zf), Y3, Y3 + 2.1));

  // ── main deck: foyer, toilets, store, snack bar, hall and stage ──
  for (const [r, doors] of [[TOILET, [-4.3, -2.6]], [STORE, [4.3]]]) {
    partition(G, S, r.x0, r.z1 - 0.04, r.x1, r.z1 - 0.04, Y1, c1); const e = r.x0 < 0 ? r.x1 : r.x0; partition(G, S, e, r.z0, e, r.z1, Y1, c1);
    for (const x of doors) { leaf(G, x, Y1, r.z1 + 0.02, 0, 1); block(G, x + 0.62, Y1 + 1.5, r.z1 + 0.01, 0.22, 0.22, 0.02, r.x0 < 0 ? [0.1, 0.25, 0.5] : [0.75, 0.2, 0.05], GLOSS); }
  }
  for (const b of C.BARS) bar(G, S, b);
  { const z = C.PARTITION.z, g = C.PARTITION.gap / 2, w = H1.hw - WALL; for (const s of [1, -1]) partition(G, S, min(s * g, s * w), z, max(s * g, s * w), z, Y1, c1, { t: 0.14, col: OAK }); block(G, 0, Y1 + C.HEAD, z, 2 * g, c1 - Y1 - C.HEAD, 0.14, OAK, ROOM); }
  // life jacket lockers and the route map by the stair
  solidBlock(G, S, 3.1, Y1, -17.2, 0.5, 1.0, 2.6, [0.75, 0.3, 0.06]); block(G, 1.4 + 1.75, Y1 + 1.02, -17.2, 0.36, 0.02, 2.5, OAKL, ROOM);
  for (const t of C.TABLES) if (!t.out) table(G, S, t, t.y === Y1); for (const c of C.CHAIRS) if (!c.out) chair(G, S, c);
  for (const c of C.CHAIRS) if (c.out) S.push(part(rect(c.x - 0.21, c.x + 0.21, c.z - 0.21, c.z + 0.21), c.y, c.y + 0.46, { in: true, see: true })); for (const t of C.TABLES) if (t.out) S.push(part(rect(t.x - 0.3, t.x + 0.3, t.z - 0.3, t.z + 0.3), t.y, t.y + t.h, { in: true, see: true }));
  // stage in the bow, open to the river behind the players
  const ys = Y1 + STAGE.h, st = pieces(inner(G, H1, WALL + 0.02), [[-9, 9, -99, STAGE.z]])[0]; sheetAt(G, st, ys, OAK, GLOSS); block(G, 0, Y1, STAGE.z + 0.01, 2 * (H1.hw - WALL), STAGE.h - 0.002, 0.02, BLACK, ROOM); S.push(part(st, Y1, ys, { in: true, see: true }));
  for (const s of [1, -1]) solidBlock(G, S, s * 3.4, Y1, STAGE.z - 0.17, 1.2, 0.2, 0.32, OAKL, ROOM, { see: true });
  piano(G, S, -2.6, ys, 15.4);
  for (const s of [1, -1]) { solidBlock(G, S, s * 4.4, ys, 13, 0.55, 1.25, 0.5, BLACK); lathe(G, [s * 4.4, ys + 0.4, 12.74], [[0.2, 0], [0.17, 0.02], [0.05, 0.05]], [0.12, 0.12, 0.13], ROOM, { axis: 'z', n: 10 }); lathe(G, [s * 4.4, ys + 0.95, 12.74], [[0.1, 0], [0.03, 0.03]], [0.12, 0.12, 0.13], ROOM, { axis: 'z', n: 8 }); block(G, s * 1.7, ys, 12.4, 0.6, 0.26, 0.35, BLACK, ROOM); }
  for (const [x, z] of [[0.4, 13.4], [2.2, 14.4]]) { tube(G, [[x, ys, z], [x, ys + 1.45, z], [x, ys + 1.52, z - 0.2]], 0.014, SILVER, ROOM, 5); lathe(G, [x, ys, z], [[0.16, 0], [0.16, 0.02], [0.02, 0.04]], BLACK, ROOM, { n: 8 }); lathe(G, [x, ys + 1.5, z - 0.24], [[0.02, 0], [0.032, 0.06], [0.02, 0.09]], BLACK, ROOM, { n: 6 }); }
  solidBlock(G, S, 2.2, ys, 15.4, 0.42, 0.62, 0.42, BLACK, ROOM, { see: true }); // stool of a guitarist
  for (const x of [-3.6, -1.2, 1.2, 3.6]) { block(G, x, c1 - 0.32, STAGE.z - 0.2, 0.2, 0.24, 0.26, BLACK, ROOM); } tube(G, [[-4.6, c1 - 0.12, STAGE.z - 0.2], [4.6, c1 - 0.12, STAGE.z - 0.2]], 0.03, BLACK, ROOM, 5);

  // ── upper lounge: booths along the windows ──
  for (const { s, z } of C.BOOTHS) {
    const x = s * BENCH.x, L = BENCH.len;
    for (const e of [1, -1]) { const zz = z + e * BENCH.off; solidBlock(G, S, x, Y2, zz, L, 0.45, BENCH.d, WOOL, ROOM, { see: true }); block(G, x, Y2 + 0.45, zz + e * 0.21, L, 0.62, 0.1, WOOL.map(v => v * 1.15), ROOM); }
    block(G, x + s * 0.05, Y2 + 0.7, z, 1.6, 0.04, 0.62, OAK, GLOSS); block(G, x + s * 0.3, Y2, z, 0.08, 0.7, 0.4, BLACK, ROOM); S.push(part(rect(x + s * 0.05 - 0.8, x + s * 0.05 + 0.8, z - 0.31, z + 0.31), Y2, Y2 + 0.74, { in: true, see: true }));
    lathe(G, [x + s * 0.6, Y2 + 0.74, z], [[0.05, 0], [0.05, 0.12], [0.03, 0.13]], [1, 0.82, 0.5], TUBE, { n: 6 });
  }
  for (const b of C.DECK_BENCHES) S.push(part(rect(b.x - b.len / 2, b.x + b.len / 2, b.z - 0.27, b.z + 0.22), Y3, Y3 + 0.46, { in: true, see: true }));
  shade(G);
  // gates of the main rail last, so that leaving them out opens them
  G.gate = G.i.length; const gates = [];
  for (const s of [1, -1]) guard(G, gates, C.sideRail(s).gate, Y1, 1.08, { col: [0.86, 0.6, 0.03], step: 0.9 });
  return { G, glass, solids: S, gates };
}
