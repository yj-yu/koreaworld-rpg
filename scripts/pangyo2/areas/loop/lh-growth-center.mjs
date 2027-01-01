// LH Pangyo Growth Center, 54 Changeop-ro: 9 storeys above ground, 2 below, 53,053 m2, finished 2019.
// Plan: mapped outline (OpenStreetMap, ODbL). Grey louvre storeys over two white lattice blocks, the truss gate, the columns at the crossing
// and the raised plaza follow the architect's photographs (looked at, not copied). Storey heights and levels are estimated.
import { roundCorner, offset, along, groundSpan, parapet, fin, tube } from '../../site.mjs';
import { lattice, louvres, shopfront, prism, deck, stairs, columns, solar, planter, plant } from '../../facades.mjs';

const P = 88, GRID = 88.7, H = 4.15, RECESS = GRID + 5 * H, TIER = RECESS + 3.6, FLOOR = 4.4, ROOF = TIER + 3 * FLOOR, WHITE = 0xe4e5e2, SOFFIT = 0x7b9479;
const W = [10165.7, 17171.9], N = [10192, 17137.1], B = [10240.6, 17178.4], C = [10236, 17216.2], D = [10251.3, 17228.6], E = [10289.7, 17234.5], S = [10286.5, 17260.9], T = [10244.5, 17254.2], U = [10208.2, 17222.6], V = [10211.8, 17188.4], X = [10196.1, 17174.7], Y = [10186.4, 17187.6];
export const lot = [W, N, B, [10246, 17180], [10258.2, 17184.8], [10275.8, 17198], [10289.7, 17219], E, S, T, U, [10200, 17205], Y];

export function build(a) {
  let plan = [W, N, B, C, D, E, S, T, U, V, X, Y];
  for (const [p, r, n] of [[U, 9, 5], [B, 7, 5], [T, 14, 3], [V, 10, 3], [D, 16, 3], [C, 10, 4]]) plan = roundCorner(plan, plan.indexOf(p), r, n);
  // Three louvred storeys share one plan and hang over the blocks below.
  a.walls(offset(plan, .5), e => louvres(a, e, { y0: TIER, floors: 3, h: FLOOR, lit: .14 }));
  a.slab(offset(plan, .5), TIER, SOFFIT, { down: true });
  parapet(a.b, a.ring(offset(plan, .95)), a.up(ROOF), 1.1, 0xb9bdbf, 0x9b9a94);

  // White lattice blocks. The gap between them is the gate to the hill side.
  const a1 = along(B, C, .24), a2 = along(B, C, .92), b1 = along(V, U, .1), b2 = along(V, U, .78);
  const north = offset([W, N, B, a1, b1, V, X, Y], -.7), south = offset([a2, C, D, E, S, T, U, b2], -.7);
  const block = (ring, glassEdges) => a.walls(ring, (e, i) => {
    if (e.len < 1.5) return e.quad(a.b, 0, e.len, a.up(GRID - 3), a.up(RECESS), 0, WHITE);
    if (glassEdges.includes(i)) return louvreless(a, e);
    lattice(a, e, { y0: GRID, floors: 5, h: H, bay: 2, major: 2, wide: .62, lit: .14 });
    e.quad(a.b, 0, e.len, a.up(GRID - .9), a.up(GRID), .12, WHITE);
  });
  block(north, [2, 3]); block(south, [0, 1, 7]);
  for (const r of [north, south]) {
    a.walls(offset(r, -1.1), e => { e.quad(a.b, 0, e.len, a.up(RECESS), a.up(TIER), 0, 0x41586a, 1); for (let s = 2.4; s < e.len - 1; s += 2.4) e.quad(a.d, s - .05, s + .05, a.up(RECESS), a.up(TIER), .04, 0xc6caca); });
    a.slab(r, RECESS, 0xcfd0cc);
    a.slab(r, GRID - .9, SOFFIT, { down: true });
  }
  a.skirt(offset(north, -.3), GRID - .9, 0xb9bab5);
  // Trusses over the gate.
  const gate = (p, q, inset) => {
    const u = along(p, q, 0, inset), v = along(p, q, 1, inset), at = (t, y) => { const [x, z] = a.at(along(u, v, t)); return [x, a.up(y), z]; }, n = 6, lo = RECESS + .35, hi = TIER - .3;
    for (const y of [lo, hi]) tube(a.b, [at(0, y), at(1, y)], .33, WHITE, { sides: 4 });
    for (let i = 0; i < n; i++) { tube(a.b, [at(i / n, i % 2 ? hi : lo), at((i + 1) / n, i % 2 ? lo : hi)], .24, WHITE, { sides: 4 }); tube(a.b, [at((i + .5) / n, lo), at((i + .5) / n, hi)], .15, WHITE, { sides: 4 }); }
  };
  gate(a1, a2, 1); gate(b1, b2, -1);

  // Street storey under the south block: columns, a glass lobby set back, soffit above.
  const core = offset(south, -4.5);
  a.walls(core, e => shopfront(a, e, { low: 80, top: GRID - .9, bay: 2.6, lit: .6 }));
  const posts = []; a.walls(offset(south, -1.1), e => { for (let s = 0; s < e.len - 4; s += 8.6) { const p = e.p(s + .8, 0); posts.push([p[0] + a.X, p[2] + a.Z]); } });
  columns(a, posts, 78, GRID - .9, .62);

  // Raised plaza on the street side and a lower wooden terrace beside it.
  const plaza = [[10243.1, 17181.2], [10250.2, 17186.5], [10252.5, 17211.3], [10254.2, 17215.1], [10259.7, 17217.9], [10278.4, 17221.3], [10287.1, 17219.3], [10285.1, 17233.9], [10251.3, 17228.6], [10236.4, 17216.3], [10236.4, 17213], [10239, 17186]];
  deck(a, plaza, P, { gaps: [[10286.6, 17226.2, 4.4], [10282.7, 17220.3, 4.4]], skip: [7, 8, 9, 10, 11] });
  a.slab([B, a2, b2, b1], P + .02, 0xb4b1a8); a.floor([B, a2, b2, b1], P);
  const wood = [[10251.5, 17187.5], [10258.2, 17184.8], [10274.5, 17196.9], [10270.6, 17198.7], [10263, 17210.3], [10264.9, 17213.6], [10260, 17217], [10254.6, 17214.6], [10253, 17211]];
  deck(a, wood, 84.6, { floor: 0x9a6f49, front: false, skip: [6, 7, 8], thick: .5 });
  for (const t of [.2, .5, .8]) planter(a, along([10259, 17187.5], [10271, 17196.5], t), along([10259, 17187.5], [10271, 17196.5], t + .13), 84.7);
  for (const [p, q] of [[[10242, 17190], [10240.5, 17202]], [[10258, 17222.5], [10272, 17225]], [[10247.5, 17190], [10249, 17204]]]) planter(a, p, q, P + .1, { w: 1.8 });
  stairs(a, [10284.6, 17211.5], [10282.7, 17220.3], a.ground(10284.6, 17211.5) - .6, P, 4.4);

  // Roof: solar rows, machines, a brown deck.
  solar(a, [10199, 17146.5], [10229, 17171.5], ROOF, { rows: 4 }); solar(a, [10257, 17232.5], [10281, 17236.4], ROOF, { rows: 3 });
  a.slab([[10172, 17172], [10180, 17161.5], [10192, 17170.5], [10184, 17181]], ROOF + .06, 0x8a5b3c);
  for (const [x, z, w, l, h] of [[10203, 17170, 9, 6, 2.6], [10222, 17196, 6, 11, 3], [10272, 17249, 14, 6, 2.6], [10250, 17243, 6, 6, 2.2]]) { const [u, v] = a.at([x, z]); plant(a.L, u, v, a.up(ROOF), w, l, h); }

  a.mass([W, N, B, along(V, U, .1), Y], groundSpan([W, N])[0] - 4, RECESS, 0xd3d5d3);
  a.mass([a2, C, U, b2], P - 6, RECESS, 0x6f8391); a.mass([C, D, T, U], P - 6, RECESS, 0xd3d5d3); a.mass([D, E, S, T], P - 8, RECESS, 0xd3d5d3);
  const top = offset(plan, .5);
  a.mass([W, N, B, V, Y], TIER, ROOF + 1.1, 0x9ea5a9, { open: true }); a.mass([B, C, U, V], TIER, ROOF + 1.1, 0x9ea5a9, { open: true }); a.mass([C, D, T, U], TIER, ROOF + 1.1, 0x9ea5a9, { open: true }); a.mass([D, E, S, T], TIER, ROOF + 1.1, 0x9ea5a9, { open: true });
  a.mass([[10240, 17186], [10250.2, 17186.5], [10252.5, 17211.3], [10237, 17213]], P - 8, P, 0xb9b7b0, { box: false }); a.mass([[10237, 17213], [10252.5, 17211.3], [10259.7, 17217.9], [10251.3, 17228.6]], P - 8, P, 0xb9b7b0, { box: false }); a.mass([[10259.7, 17217.9], [10287.1, 17219.3], [10285.1, 17233.9], [10251.3, 17228.6]], P - 8, P, 0xb9b7b0, { box: false });
  a.mass([[10251.5, 17187.5], [10258.2, 17184.8], [10274.5, 17196.9], [10263, 17210.3], [10253, 17211]], 78, 84.6, 0x9a6f49, { box: false });
  return { h: ROOF - 82 + 1.1 };
}
/** Tall clear glazing beside the gate. */
function louvreless(a, e) {
  e.quad(a.b, 0, e.len, a.up(P), a.up(RECESS), -.1, 0x38505f, 1);
  for (let s = 0; s <= e.len; s += 1.9) fin(a.b, e, Math.max(0, s - .05), Math.min(e.len, s + .05), a.up(P), a.up(RECESS), -.1, .06, 0xbfc5c7);
  for (let y = P + 4.15; y < RECESS; y += 4.15) fin(a.b, e, 0, e.len, a.up(y) - .12, a.up(y) + .12, -.1, .02, 0x8f999d);
}
