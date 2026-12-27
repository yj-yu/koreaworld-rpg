// Magistrate's hall of Goesan, restored in 1996: 4 by 2 bays of bare timber, two rooms on the left, two open bays on the right, in a walled yard with a
// small tiled gate. Mapped: 12.4 by 7.5 m, taken as the eaves. A lane runs 11 m in front, the yard ends before it.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { vent } from '../gwana-west/parts-base.mjs';
import { openRoof, rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { postGate } from '../houses/parts-garden-wall.mjs';
import { floor, posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 36.810346, lon: 127.792416, ry: -0.4172 };
const WOOD = '#94613d', DARK = '#6d4029', WHITE = '#ebe8df', LIME = '#dcd6c6';
const { k } = start({ ...at, seed: 163, wood: 'bare', tint: { timber: WOOD, red: '#8b5d3c', redDark: '#5c3d28', greenHi: '#a97c55', soffit: '#a8906d', tile: '#454a4d', tileHi: '#797d7e', board: '#77513a' } });
const Y = 0.24, B = 2.5, X = 2 * B, D = 2.55, Z = D, F = Y + 0.62, zi = Z - 1.25, over = 1.2;

const h = rangeHall(k, { bx: [B, B, B, B], bz: [D, D], y: Y, H: 2.72, B: 0.22, r: 0.17, col: WOOD, beam: '#835536', plateCol: '#7a4f33', zone: '#9b7c5a', foot: 0.2, stone: '#b5a58e', colN: 9, inner: [[2, 1]] },
  { over, rise: 2.5, lift: 0.5, split: 0.42, gable: '#cfc6b2', tiles: 'sew', tileHex: '#b9bab5', course: 0.36, rafters: 0.44 });

// ---- floor over a limewashed apron with air holes, stepping stones before the bays ---------------------------------------------------------
deck(k, [-X, X], [-Z + 0.05, Z - 0.12], F, { hex: '#8d5b38', along: 'z', gap: 0.38, edges: 's', under: false });
k.beam([-X, F - 0.13, Z - 0.1], [X, F - 0.13, Z - 0.1], 0.14, 0.26, '#85502f', { ends: 'both' });
quad(k, -X, X, Y - 0.05, F - 0.25, Z - 0.16, LIME); for (let i = 0; i < 4; i++) for (const u of [0.28, 0.72]) vent(k, -X + B * (i + u), Y + 0.2, Z - 0.154, 0.06);
for (const i of [1, 2, 3]) { const x = -X + B * (i + 0.5); k.box(x - 0.5, x + 0.5, Y - 0.05, Y + 0.24, Z - 0.02, Z + 0.36, '#c0ad93', { amt: 0.1, low: 0.75 }); }

// ---- two rooms: white wall behind the porch floor, a pair of lattice leaves in dark frames in each bay -------------------------------------------
const up = h.top - 0.2, room = k.at(0, zi), clay = { t: 'wall', fill: WHITE, wood: DARK, rails: [], posts: 0 };
for (const i of [0, 1]) {
  const a = -X + B * i + 0.1, b = a + B - 0.2;
  panel(room, a, b, F, up, { t: 'window', n: 2, kind: 'grid', foot: 0.2, sill: 0.16, side: 0.55, top: 0.88, leaf: '#6f3524', wood: DARK, paper: '#e0d8c4', fill: WHITE, lit: i === 1 });
  k.cyl(-X + B * i, zi, F, h.plate, 0.13, 0.12, 7, WOOD);
}
k.cyl(0, zi, F, h.plate, 0.14, 0.13, 8, WOOD);
const part = k.at(0, 0, Math.PI / 2); // partition towards the open bays, seen from the right: two doors that fold up
panel(part, -zi + 0.1, 0.1, F, up, clay); panel(part, 0.1, Z - 0.15, F, up, { t: 'door', n: 2, kind: 'grid', foot: 0.24, side: 0.2, top: 0.84, leaf: '#6f3524', wood: DARK, paper: '#d9cfb8', fill: WHITE });

// ---- open bays: boarded rear wall with shutters, plaster on the right end and on the rooms -----------------------------------------------------------
const back = k.at(0, -Z, Math.PI), inside = k.at(0, -Z + 0.06), plank = { t: 'plank', n: 2, side: 0.4, sill: 0.4, top: 0.82, wood: DARK, leaf: '#7d5439', fill: '#80583c', over: '#80583c', rails: [0.14, 0.5, 0.86] };
for (const i of [0, 1]) {
  panel(back, -X + B * i + 0.14, -X + B * (i + 1) - 0.14, Y + 0.05, h.top - 0.3, plank); panel(inside, B * i + 0.14, B * (i + 1) - 0.14, F, up, { ...plank, sill: 0.2 });
  panel(back, B * i + 0.14, B * (i + 1) - 0.14, Y + 0.05, h.top - 0.3, { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.46, side: 0.7, top: 0.78, leaf: '#6f3524', wood: DARK, paper: '#dcd2bc', fill: WHITE });
}
for (const [s, F2] of [['w', h.S.w], ['e', h.S.e]]) for (const j of [0, 1]) {
  const g = F2.f.at(0, X - 0.03), front = (s === 'w') === (j === 1), a = F2.P[j] + (front && s === 'e' ? Z - zi : 0.14), b = F2.P[j + 1] - (front && s === 'w' ? Z - zi : 0.14);
  panel(g, a, b, Y + 0.05, h.top - 0.3, { ...clay, rails: [0.24, 0.62] });
  if (s === 'e') quad(k.at(X - 0.06, 0, -Math.PI / 2), front ? -zi : D * -1 + 0.14 + (j ? D : 0), front ? 0 : D - 0.14, F, up, 0, k.v(WHITE).map(v => v * 0.75));
}
openRoof(k, h, { x0: 0, x1: h.inner[1], frames: [B], wood: '#7b5636', carved: '#8d6846', plaster: '#ddd3bd' });

// ---- kerbed base, yard with rows of young turf, flags to the gate ----------------------------------------------------------------------------------------
const EX = X + 0.75, EZ = Z + 0.75, W = 9.1, zr = -5.7, zf = 8.1, xg = 1.9;
k.box(-EX, EX, -3.2, Y, -EZ, EZ, '#cfc7b6', { low: 0.7 }); for (const x of [-3.8, -1.3, 1.3, 3.8]) quad(k, x - 0.01, x + 0.01, 0, Y, EZ + 0.004, '#8d8676');
const c = '#7f8a4f';
for (let z = EZ + 0.45; z < zf - 0.5; z += 0.46) for (const [a, b] of z < zf ? [[-W + 0.4, -0.35], [1.35, W - 0.4]] : []) floor(k, a + k.rng() * 0.5, b - k.rng() * 0.5, z, z + 0.15, 0.03, k.v(c, 0.2));
for (const s of [-1, 1]) for (let z = -4.6; z < EZ; z += 0.5) floor(k, s > 0 ? EX + 0.3 : -W + 0.4, s > 0 ? W - 0.4 : -EX - 0.3, z, z + 0.15, 0.03, k.v(c, 0.2));
path(k, 0.5, 1.3, EZ + 0.1, zf - 1.1, 0.035, { irregular: true, step: 0.7, cols: 2, hex: '#c3bba6' });

// ---- wall of stone and earth with a tiled cap, gate right of the middle -----------------------------------------------------------------------------------
wall(k, [[xg - 1.05, zf, 0], [-W, zf, 0], [-W, zr, 0], [W, zr, 0], [W, zf, 0], [xg + 1.05, zf, 0]], { h: 1.65, seg: 2.9, body: '#b49a78' });
postGate(k.at(xg, zf), { w: 1.7, d: 1, h: 2.05, rise: 0.7, over: 0.6, leaf: '#7d5439', open: 1.25, gable: '#77513a' });

const gate = s => [xg + s * 0.85 - 0.15, xg + s * 0.85 + 0.15, zf - 0.6, zf + 0.6, 2];
await publish(k, {
  id: 'goesan-dongheon', name: '괴산동헌', en: 'Magistrate Hall of Goesan', gu: '괴산', enGu: 'Goesan', ...at, code: '21-0001630000000-33', level: 116.1,
  footprint: [[-W - 0.4, zr - 0.4], [W + 0.4, zr - 0.4], [W + 0.4, zf + 0.7], [-W - 0.4, zf + 0.7]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X, X, -Z, Z - 0.05, F], [-X - 0.12, 0.05, -Z - 0.12, zi + 0.08, h.top], [0, X, -Z - 0.12, -Z + 0.12, h.top], [X - 0.12, X + 0.12, -Z, zi, h.top], ...posts(h.S.s.P.map(x => [x, Z]), h.top, 0.18), ...[1, 2, 3].map(i => [-X + B * (i + 0.5) - 0.5, -X + B * (i + 0.5) + 0.5, Z - 0.02, Z + 0.36, Y + 0.24]),
    [-W - 0.25, xg - 1, zf - 0.25, zf + 0.25, 1.65], [xg + 1, W + 0.25, zf - 0.25, zf + 0.25, 1.65], [-W - 0.25, W + 0.25, zr - 0.25, zr + 0.25, 1.65], ...[-1, 1].map(s => [s * W - 0.25, s * W + 0.25, zr, zf, 1.65]), gate(-1), gate(1)],
  notes: {
    documented: 'a timber hall of 4 by 2 bays under a hip and gable roof, restored as a magistrate hall in 1996 after it had served as a house of the tobacco growers.',
    seen: 'bare brown posts on pale stones, two rooms with white walls and lattice leaves on the left, two open bays on the right, a porch floor along the front over a limewashed apron with round holes, stepping stones, rows of young turf, a yard wall and a small tiled gate right of the middle.',
    estimated: 'bay widths from the mapped outline read as the eaves, heights, the rear, the ends and the partition, the line of the yard wall (fitted between the mapped lane and the neighbours).',
    left: 'the street wall in the foreground of the photograph.',
  },
});
