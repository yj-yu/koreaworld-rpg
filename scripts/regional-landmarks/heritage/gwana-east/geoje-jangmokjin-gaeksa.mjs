// Guesthouse of the naval post of Jangmok in Geoje, 1785 and 1802, restored in 1981 and 1982: 4 by 2 bays on a high base of field stones,
// heated rooms at both ends, an open hall of two bays between them. Mapped: 14.5 by 8.5 m, taken as the eaves; the front looks down to the sea.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { openRoof, rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { flight, posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 34.984927, lon: 128.678985, ry: -2.4298 };
const RED = '#6e2f29', DOOR = '#9a4f2c', TEAL = '#4f8f86', WHITE = '#ebe8df';
const { k } = start({ ...at, seed: 189, wood: 'painted', tint: { timber: RED, red: '#5f6a4c', redDark: '#4a211c', green: '#3d6f62', greenHi: '#7fae9c', soffit: '#8d8a68', stone: '#a6a49d', stoneHi: '#c2beb4', board: '#7a3a2b' } });
const Y = 1.05, F = Y + 0.42, bx = [2.95, 2.8, 2.8, 2.95], X = 5.75, bz = [2.75, 2.75], Z = 2.75, zi = Z - 1.05, xr = 2.8, over = 1.5;
const pal = { seat: '#3e6d60', wing: '#4f8a78', wing2: '#7a4a38', arm: '#4a7d6f', block: '#b58d4e', beam: '#5f3a2e' };

const h = rangeHall(k, { bx, bz, y: Y, H: 2.95, B: 0.42, r: 0.2, col: RED, beam: TEAL, plateCol: '#416f63', zone: '#74886a', foot: 0.14, colN: 9 },
  { over, rise: 2.75, lift: 0.52, split: 0.45, gable: '#7d4334', tiles: 'sew', tileHex: '#a3a6a5', course: 0.36 });
headRow(k, h, { pal, sides: 'sewn', wings: 1, reach: 0.5, fine: true });
ridgeEnds(k, { EX: h.L, GX: h.L - 0.45 * h.EZ, eave: h.eave, rise: h.rise, lift: 0.52 }, { size: 0.72 });
for (const s of 'sn') for (let i = 0; i < 4; i++) { const P = h.S[s].P, f = h.S[s].f; f.beam([P[i] + 0.2, h.top - 0.52, Z], [P[i + 1] - 0.2, h.top - 0.52, Z], 0.12, 0.14, RED, { ends: '' }); for (const t of [0.25, 0.5, 0.75]) f.box(P[i] + (P[i + 1] - P[i]) * t - 0.09, P[i] + (P[i + 1] - P[i]) * t + 0.09, h.top - 0.46, h.top - 0.33, Z - 0.05, Z + 0.05, TEAL, { skip: 'tb' }); }

// ---- raised floor along the front, the open hall behind it --------------------------------------------------------------------------------
deck(k, [-X, X], [-Z + 0.05, Z + 0.06], F, { hex: '#83593f', along: 'z', gap: 0.42, edges: 's', under: false });
hollow(k.at(0, Z), -X, X, Y, F - 0.14, -0.3); for (const x of [-4.3, -1.4, 1.4, 4.3]) k.box(x - 0.09, x + 0.09, Y - 0.05, F - 0.14, Z - 0.22, Z - 0.02, '#8c8a80', { skip: 'ntb' });
const up = h.top - 0.22, clay = { t: 'wall', fill: WHITE, wood: RED, rails: [0.42], posts: 0 };
for (const s of [-1, 1]) {
  const a = s > 0 ? xr : -X, b = s > 0 ? X : -xr, room = k.at(0, zi);
  // two broad panelled leaves with a papered roundel each, then a narrow white strip towards the hall
  panel(room, a + (s > 0 ? 0.75 : 0.1), b - (s > 0 ? 0.1 : 0.75), F, up, { t: 'door', n: 2, kind: 'grid', foot: 0.46, sill: 0.1, top: 0.84, leaf: DOOR, wood: RED, paper: '#d9c9a6', board: DOOR, fill: WHITE, over: '#7f3a2c', roundel: ['#c9a266', '#7f3a2c'], lit: s < 0 });
  const p = s > 0 ? [a + 0.1, a + 0.75] : [b - 0.75, b - 0.1]; quad(room, p[0], p[1], F, up, 0, WHITE); room.box(p[0], p[1], F + 0.72, F + 0.84, 0, 0.06, RED, { skip: 'new' });
  for (const u of p) room.box(u - 0.06, u + 0.06, F, up, -0.02, 0.07, RED, { skip: 'nbt' });
  const inner = k.at(s * xr, 0, -s * Math.PI / 2), q = z => (s > 0 ? z : -z), span = (z0, z1, o) => panel(inner, Math.min(q(z0), q(z1)), Math.max(q(z0), q(z1)), F, up, o); // side of the room towards the hall
  span(zi, 0.1, clay); span(0.1, -Z + 0.2, { t: 'door', n: 2, kind: 'straight', foot: 0.24, side: 0.35, top: 0.82, leaf: DOOR, wood: RED, paper: '#ddd2b6', fill: WHITE });
  const W = h.S[s > 0 ? 'e' : 'w'], g = W.f.at(0, X - 0.02); panel(g, -Z + 0.17, -0.17, Y + 0.05, h.top - 0.34, { ...clay, rails: [0.18, 0.55] }); // outer end: plaster, a high window in the front bay
  panel(g, 0.17, Z - 0.17, Y + 0.05, h.top - 0.34, { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.42, side: 0.62, top: 0.82, leaf: '#4d7a6e', wood: RED, paper: '#d6cbb1', fill: WHITE });
  panel(k.at(0, -Z, Math.PI), s > 0 ? -X + 0.17 : xr + 0.17, s > 0 ? -xr - 0.17 : X - 0.17, Y + 0.05, h.top - 0.34, { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.46, side: 0.75, top: 0.8, leaf: '#4d7a6e', wood: RED, paper: '#d6cbb1', fill: WHITE });
  for (const z of [zi]) k.cyl(s * xr, z, Y, h.plate, 0.18, 0.16, 8, RED);
}
{ // rear of the hall: a low white wall with two openings a bay, seen through from the front
  const lo = F + 0.5, hi = F + 1.78;
  for (const [turn, z] of [[0, -Z + 0.06], [Math.PI, Z + 0.02]]) {
    const f = k.at(0, 0, turn).at(0, z);
    for (const a of [-xr, 0]) {
      quad(f, a + 0.17, a + xr - 0.17, turn ? Y : F, lo, 0, WHITE); quad(f, a + 0.17, a + xr - 0.17, hi, h.top - 0.3, 0, WHITE);
      for (const u of [a + 0.17, a + 1.22, a + xr - 0.41]) { quad(f, u, u + (u === a + 1.22 ? 0.36 : 0.24), lo, hi, 0, WHITE); }
      for (const v of [lo, hi]) f.box(a + 0.17, a + xr - 0.17, v - 0.06, v + 0.06, 0, 0.07, RED, { skip: 'new' });
      for (const u of [a + 0.41, a + 1.22, a + 1.58, a + xr - 0.41]) f.box(u - 0.045, u + 0.045, lo, hi, 0, 0.07, '#5b8f7f', { skip: 'nbt' });
    }
  }
}
openRoof(k, h, { x0: -xr, x1: xr, frames: [0], wood: '#6d5a42', carved: '#4f8a78', plaster: '#d8d2c0' });

// ---- high base of field stones, broad steps left of the middle as photographed, terrace walls and a tiled yard wall --------------------------------
const EX = X + 1.25, EZ = Z + 1.3, rock = { size: 0.5, row: 0.3, hex: '#97938a', joint: '#bbb6aa', amt: 0.32 };
terrace(k, -EX, EX, -EZ, EZ, Y, { ...rock, faces: 'sewn', top: '#c0b9ab', cope: 0.12, copeHex: '#c9c4b8' });
steps(k.at(-1.1, EZ), 2.5, Y, 0, { cheek: '', rise: 0.21, tread: 0.32, hex: '#a9a79f' });
steps(k.at(0, Z + 0.06), 1.5, F, Y, { cheek: '', rise: 0.21, tread: 0.3, hex: '#b7b1a5' });
const zb = -EZ - 1.7, side = EX + 2.6;
terrace(k, -side - 1.5, -EX - 0.02, zb, EZ - 0.8, 0.62, { ...rock, faces: 'sw', top: '#76874a', bottom: 0 });
terrace(k, EX + 0.02, side + 1.5, zb, EZ - 2.6, 0.62, { ...rock, faces: 'se', top: '#76874a', bottom: 0 });
terrace(k, -EX - 0.02, EX + 0.02, zb, -EZ + 0.02, 0.62, { faces: '', top: '#76874a' });
wall(k, [[-side - 1.3, EZ - 1.2, 0.6], [-side - 1.3, zb, 0.6], [side + 1.3, zb, 0.6], [side + 1.3, EZ - 3, 0.6]], { h: 1.75, seg: 3.1, body: '#a99a86' });
oldTree(k, side - 0.2, -EZ - 0.2, 0.6, { h: 7.5, r: 2, seed: 8, shadeHex: '#5b4a22', midHex: '#9a6a2c', sunHex: '#c08a3c' });

await publish(k, {
  id: 'geoje-jangmokjin-gaeksa', name: '거제 장목진 객사', en: 'Jangmokjin Guesthouse, Geoje', gu: '거제', enGu: 'Geoje', ...at, code: '21-0001890000000-38', level: 14.5,
  footprint: [[-side - 1.7, zb - 0.4], [side + 1.7, zb - 0.4], [side + 1.7, EZ + 1.9], [-side - 1.7, EZ + 1.9]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X, X, -Z, Z, F], ...flight(-1.1, 2.5, EZ, Y, 0, 5, 0.32), [-0.75, 0.75, Z + 0.06, Z + 0.66, Y + 0.21], [-side - 1.5, -EX, zb, EZ - 0.8, 0.62], [EX, side + 1.5, zb, EZ - 2.6, 0.62], [-EX, EX, zb, -EZ, 0.62],
    [-X - 0.15, -xr, -Z - 0.15, zi + 0.1, h.top], [xr, X + 0.15, -Z - 0.15, zi + 0.1, h.top], [-xr, xr, -Z - 0.15, -Z + 0.15, F + 1], ...posts(h.S.s.P.map(x => [x, Z]), h.top),
    [-side - 1.55, side + 1.55, zb - 0.25, zb + 0.25, 2.3], ...[[-1, EZ - 1.2], [1, EZ - 3]].map(([s, z]) => [s * (side + 1.3) - 0.25, s * (side + 1.3) + 0.25, zb, z, 2.3])],
  notes: {
    documented: 'a hall of 4 by 2 bays under a hip and gable roof, rooms at both ends and a wide open hall in the middle, moved here in 1785, rebuilt in 1802, restored in 1981 and 1982.',
    seen: 'red columns, blue green beams and bracket tongues, a high base of field stones in pale mortar with a flight of steps left of the middle, orange brown panelled doors with roundels, white strips, openings in the rear wall of the hall, stone terraces and a yard wall with tiles.',
    estimated: 'the front side (towards the lower ground and the sea), bay widths from the mapped outline read as the eaves, heights, the sides and the rear, partitions, the course of the yard wall, the painted patterns (plain colours here).',
    left: 'the painted ornament and the gate of the yard.',
  },
});
