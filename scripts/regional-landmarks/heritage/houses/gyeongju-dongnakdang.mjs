// Dongnakdang, Gyeongju: low guest hall of 1516 beside a stream, one heated bay on the left, three bays of floor open to the front.
// Documented: 4 by 2 bays on a low base, round posts, hip and gable roof, open ceiling, the square post left in the middle of the floor from
// a former room, the window of thin slats in the garden wall through which the hall looks at the stream.
// From photographs: red brown posts, ochre plaster in green frames, white papered doors behind the floor, two signboards, green painted
// frames under white rafters, a base of two rough courses, an old tree in the yard.
// Mapped: the outline of 9.6 by 8.5 m next to the official point, parallel to the inner house that touches its left end.
import { wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, start } from './parts-site.mjs';
import { hall, signboard } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { tongue } from '../halls-south/parts-brackets.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { purlins, rafterCeiling, truss, underside } from '../halls2-south/parts-truss.mjs';
import { range } from './parts-range.mjs';
import { deck, hollow } from './parts-floor.mjs';
import { slatWall } from './parts-garden-wall.mjs';
import { bush, oldTree } from './parts-yard.mjs';

const at = { lat: 36.01665, lon: 129.160156, ry: 0.405 };
const { k, ground } = start({ ...at, seed: 413, wood: 'dark', tint: { timber: '#713c2e', timberDark: '#45281f', board: '#6a4a36', red: '#6e4a37', green: '#66664f', soffit: '#cdc3ab' } });
const OCHRE = '#d2b169', GREEN = '#6b6b54', PAPER = '#e9e6dc', B = 2.55, X = 2 * B, Z = 2.7, Y = 0.5, F = Y + 0.36, over = 1.5, rise = 2.45, lift = 0.4;

// ---- hall -----------------------------------------------------------------------------------------------------------
const white = { t: 'door', n: 2, kind: 'straight', foot: 0.2, side: 0.5, sill: 0.2, top: 0.8, paper: PAPER, leaf: '#8d8468', wood: GREEN, fill: OCHRE };
const single = { ...white, n: 1, side: 0.72 };
const window_ = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.36, side: 0.5, top: 0.78, paper: '#a99a7a', leaf: '#6d5038', wood: GREEN, fill: OCHRE, lit: true };
const plaster = { t: 'wall', fill: OCHRE, wood: GREEN, rails: [0.32, 0.74], posts: 1 };
const h = hall(k, { bx: [B, B, B, B], bz: [Z, Z], y: Y, H: 2.72, B: 0.34, r: 0.19, zone: OCHRE, over, foot: 0.1, roofing: null, beam: GREEN, ext: 0.3, fill: { s: [window_, null, null, null], e: [white, white], n: [white, single, white, plaster], w: [plaster, plaster] } });
const main = range(k, { a: -X - over, b: X + over, Z, over, plate: h.plate, eave: h.eave, rise, lift, split: 0.42, rows: 3, rafters: 0.5, gable: '#8a7049' });
eaveTiles(k, { EX: X + over, EZ: main.EZ, eave: main.eave, lift, split: 0.42 }, { sides: 'se', hex: '#a2a4a1' });
for (const F1 of [h.S.s, h.S.e]) for (const x of F1.P) { tongue(F1.f, x, h.top + 0.1, F1.d, 0.5, 0.06, { w: 0.13, h: 0.24, c: GREEN, n: 3 }); F1.f.box(x - 0.3, x + 0.3, h.top + 0.08, h.top + 0.22, F1.d - 0.05, F1.d + 0.1, GREEN, { skip: 'nt' }); }
{
  const xi = -X + B, top = underside(main, 0.32);
  rafterCeiling(k, { x0: xi, x1: X - 0.8, Z, top, plaster: '#eae5d6', wood: '#6d6c50', pitch: 0.62 });
  purlins(k, { x0: xi, x1: X - 0.4, Z, top, wood: '#6b6a4c', size: 0.24 });
  for (const x of [xi + B, xi + 2 * B]) truss(k, x, { Z, H: h.top, top, wood: '#6a6c54', carved: '#8c8559', beam: [0.3, 0.36] });
  const f = k.at(xi, 0, Math.PI / 2);
  for (const s of [1, -1]) panel(f, s > 0 ? 0.12 : -Z + 0.12, s > 0 ? Z - 0.12 : -0.12, F, h.plate, { ...white, top: 0.72, sill: 0.08, side: 0.45, foot: 0.26 });
  k.box(xi + 2 * B - 0.13, xi + 2 * B + 0.13, F, h.top + 0.1, -0.13, 0.13, C.timber, { skip: 'tb' }); // square post in the middle of the floor
  deck(k, [xi, X], [-Z, Z + 0.12], F, { hex: '#8a6b4c' }); hollow(k, xi, X, Y, F, Z - 0.3);
  signboard(k, xi + 0.5 * B + B, h.top - 0.36, Z + 0.12, { w: 1.9, h: 0.56, n: 4, tilt: 0.14, ground: '#d5ceb8', ink: '#25231f' });
  signboard(k, xi + 1.5 * B, h.top - 0.62, -Z + 0.12, { w: 1.25, h: 0.5, n: 3, tilt: 0.08 });
}
deck(k.at(X, 0, Math.PI / 2), [-Z, Z], [0.02, 0.66], F, { along: 'x', hex: '#7e6248', gap: 0.24 }); // narrow floor on the stream side
for (const z of [-Z, 0, Z]) k.cyl(X + 0.55, z, Y, F - 0.16, 0.08, 0.08, 6, C.timber);

// ---- base, yard, wall with the slatted window -----------------------------------------------------------------------
const front = Z + 1.35, g = (x, z) => ground(x, z);
terrace(k, -X - 0.7, X + 1.25, -Z - 1.1, front, Y, { bottom: s => (s === 's' ? g(0, front) - 0.1 : 0), faces: 'se', size: 0.72, row: 0.27, hex: '#b1a896', top: '#b9a888', amt: 0.22 });
steps(k.at(B / 2 + B * 0.5, front), 1.3, Y, g(2, front + 0.5) + 0.03, { cheek: '', tread: 0.38, rise: 0.2, hex: '#b9b1a1' });
const wx = X + 3.1, p = z => [wx, z, g(wx, z)], body = '#a48b69';
for (const [a, b] of [[-8.4, -1.35], [1.35, 9.4]]) tiledWall(k, [p(a), p((a + b) / 2), p(b)], { h: 1.95, seg: 1.9, body });
slatWall(k.at(wx, 0, -Math.PI / 2), -1.35, 1.35, { y: g(wx, 0), h: 1.98, body, wood: '#64503d' });
oldTree(k, 4.6, front + 4.6, g(4.6, front + 4.6), { h: 8.4, r: 3, girth: 0.4, seed: 2, shadeHex: '#3f4f2a', midHex: '#656c36', sunHex: '#948a42' });
for (const [x, z, r] of [[-4.2, front + 1.9, 0.85], [-5.6, front + 1.3, 0.62]]) bush(k, x, z, g(x, z), r, { seed: 3 + r * 9, sub: 1 });

await finish(k, {
  id: 'gyeongju-dongnakdang', name: '경주 독락당', en: 'Dongnakdang House, Gyeongju', gu: '경주', enGu: 'Gyeongju', ...at,
  footprint: [[-6.7, -4.6], [6.8, -4.6], [6.8, 5.4], [-6.7, 5.4]],
  coll: [[-X - 0.7, X + 1.2, -Z - 1.1, front, F + 2.6], [wx - 0.3, wx + 0.3, -8.4, 9.4, 2.2]],
  notes: `Hall modelled from the ${KHS('Treasure 413, 12-0004130000000-37')}: 1516, low base, 4 by 2 bays with three open floored bays and one heated bay on the left, round posts, hip and gable roof, ceiling with bare timbers, window of thin slats in the garden wall towards the stream. The square post in the middle of the floor follows the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0015957). Colours, signboards, papered doors, base stones and the tree are read from the official photographs. Position and heading follow the mapped outline next to the official point (9.6 by 8.5 m, taken to be this hall because it touches the right side of the inner house). Estimated: bay widths, heights, rear and left walls, place and size of the slatted window, line of the garden wall and the strokes on the signboards.`,
});
