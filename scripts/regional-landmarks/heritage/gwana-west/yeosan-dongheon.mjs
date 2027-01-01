// Magistrate's hall of Yeosan in Iksan: 5 by 3 bays on a slope. Round stones of 90 cm carry the columns of the front and the left end, low ones the rear
// and the right end. Nothing is mapped at the official point; the heading follows the lanes round it, front and left to the low side as the record describes.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { loft } from '../halls-south/parts-brackets.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { balustrade } from '../halls-south/parts-hall.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { glazedBay } from '../houses/parts-glazed.mjs';
import { bush, oldTree, stones } from '../houses/parts-yard.mjs';
import { publish, quad, start } from './parts-site.mjs';
import { tallStone, vent } from './parts-base.mjs';
import { openRoof, rangeHall } from './parts-frame.mjs';
import { sash } from './parts-openings.mjs';

const at = { lat: 36.059264, lon: 127.085719, ry: -0.6 };
const WOOD = '#6f6354', DARK = '#3c3129', CLAY = '#ded2b8', LIME = '#cfcabc';
const { k } = start({ ...at, seed: 93, wood: 'dark', tint: { timber: WOOD, red: '#6a5a48', redDark: '#463a2f', greenHi: '#87775f', soffit: '#a4967c', stone: '#a89d8a', stoneHi: '#bdb29e', board: '#5d5043', tile: '#464b4f', tileHi: '#6e757a' } });
const Y = 0.18, S = Y + 0.9, F = S + 0.12, B = 2.75, X = 2.5 * B, bz = [1.45, 3.6, 1.75], Z = 3.4, Z1 = Z - bz[2], Z0 = -Z + bz[0], YR = S - 0.12;

// ---- frame of weathered posts with plain beam ends ------------------------------------------------------------------------
const h = rangeHall(k, { bx: Array(5).fill(B), bz, y: S, H: 2.72, B: 0.26, r: 0.19, stone: null, foot: 0, col: WOOD, beam: '#5d5245', plateCol: '#5f5447', zone: '#8d8371', colN: 9, inner: [0, 1, 2, 3, 4, 5].flatMap(i => [[i, 1], [i, 2]]) },
  { over: 1.45, rise: 2.95, lift: 0.5, gable: '#cdbf9f', tiles: 'sew', split: 0.44 });
for (const x of h.S.s.P) for (const z of [Z, Z1, Z0, -Z]) if (z === Z || x < 0) tallStone(k, x, z, Y, S, { r: z === Z ? 0.29 : 0.25 });
for (const [side, P] of [['s', h.S.s.P], ['w', h.S.w.P], ['e', h.S.e.P]]) for (const x of P) loft(h.S[side].f, x, [[h.S[side].d + 0.1, h.top + 0.05, 0.2, 0.3], [h.S[side].d + 0.45, h.top + 0.04, 0.19, 0.24], [h.S[side].d + 0.58, h.top + 0.1, 0.17, 0.1]], '#75685a');

// ---- floor on the level of the high stones, plastered apron under the front, open space below the right end ------------------
deck(k, [-X, X], [-Z, Z + 0.08], F, { hex: '#84715b', along: 'z', gap: 0.46, edges: 'sew', under: false });
for (let i = 0; i < 4; i++) if (i !== 2) { const a = h.S.s.P[i] + 0.24, b = h.S.s.P[i + 1] - 0.24, c = k.v(LIME, 0.03); quad(k, a, b, Y - 0.2, F - 0.14, Z + 0.02, [c.map(v => v * 0.7), c.map(v => v * 0.7), c, c]); }
quad(k, h.S.s.P[2], h.S.s.P[3], Y - 0.2, F - 0.14, Z - 0.05, LIME); hollow(k.at(0, 0), X - B, X, Y, F - 0.14, Z - 0.7);
{ // fire holes under the rooms on the left end, where a person can stoop below the floor
  const f = h.S.w.f; quad(f, -Z, Z, Y, F - 0.14, X - 0.25, '#8e8271');
  for (const z of [-0.9, 0.9]) { f.box(z - 0.5, z + 0.5, Y, Y + 0.72, X - 0.26, X - 0.12, '#7b7063', { skip: 'nb' }); quad(f, z - 0.24, z + 0.24, Y + 0.05, Y + 0.45, X - 0.1, '#191411'); vent(f, z + 0.4, F - 0.26, X - 0.23, 0.06); }
}

// ---- rooms in the two left bays behind glazed sliding doors, a partition, windows of the later office along the rear -----------
const up = h.top - 0.22, aisle = k.at(0, Z1), clay = { t: 'wall', fill: CLAY, wood: DARK, rails: [0.45], posts: 0 };
for (let i = 0; i < 2; i++) glazedBay(aisle, -X + B * i + 0.18, -X + B * (i + 1) - 0.18, F, up, { n: 2, rows: 3, apron: 0.24, transom: 0.16, wood: DARK, white: CLAY, lit: i === 0 });
const part = k.at(-X + 2 * B, 0, Math.PI / 2); panel(part, -Z1 + 0.15, 0.2, F, up, clay); panel(part, 0.2, -Z0 - 0.1, F, up, { t: 'door', n: 2, kind: 'grid', foot: 0.26, side: 0.2, top: 0.78, leaf: DARK, wood: DARK, paper: '#d6cbb0', fill: CLAY });
const west = h.S.w; // plaster in a timber grid, a small shutter in the middle bay
panel(west.f.at(0, X), -Z + 0.15, Z0 - 0.15, F, up, clay); panel(west.f.at(0, X), Z0 + 0.15, Z1 - 0.15, F, up, { t: 'window', n: 2, kind: 'none', foot: 0, sill: 0.48, side: 1.05, top: 0.86, paper: '#786a58', leaf: DARK, wood: DARK, fill: CLAY });
const back = k.at(0, -Z, Math.PI);
for (let i = 0; i < 5; i++) {
  const a = X - B * (5 - i) + 0.18, b = a + B - 0.36; panel(back, a, b, F, up, { ...clay, rails: [0.42] });
  const m = (a + b) / 2, y = F + (up - F) * 0.45, open = i < 3; // seen from inside as light through the panes
  sash(back, m - 0.85, m + 0.85, y, y + 1.05, { cols: 4, rows: 2, frame: '#56493c', glass: '#6e7a78', z: 0.05 });
  if (open) { const g = k.at(-m, -Z + 0.08); quad(g, -0.95, 0.95, y - 0.06, y + 1.1, 0, '#dfe6d8'); for (const u of [-0.95, -0.32, 0.32, 0.95]) g.box(u - 0.04, u + 0.04, y - 0.06, y + 1.1, 0, 0.05, DARK, { skip: 'ntb' }); quad(g, -B / 2 + 0.2, B / 2 - 0.2, F, y - 0.06, 0, '#5a4c3e'); quad(g, -B / 2 + 0.2, B / 2 - 0.2, y + 1.1, up, 0, CLAY); }
}
for (const x of [X - B, X - 2 * B]) k.beam([x, h.top - 0.1, Z0], [x, h.top - 0.1, Z], 0.2, 0.3, '#5d5245', { ends: '' });
openRoof(k, h, { x0: -X + 2 * B, frames: [X - 2 * B, X - B - 0.4], wood: '#67594a', carved: '#74654f', plaster: CLAY });
balustrade(k, [X - B + 0.2, Z - 0.05], [X - 0.2, Z - 0.05], F, { h: 0.42, low: 0.12, c: WOOD, board: '#6a5c4b', gap: 0.7 }); balustrade(k, [X - 0.05, Z - 0.2], [X - 0.05, Z1 + 0.2], F, { h: 0.42, low: 0.12, c: WOOD, board: '#6a5c4b', gap: 0.7 });

// ---- ground: low edge of the front, bank of field stones behind and to the right, rough steps ----------------------------------
const EX = X + 1.35, EZ = Z + 1.45, rock = { size: 0.75, row: 0.3, hex: '#a3917a', joint: '#6e6353', amt: 0.24 };
terrace(k, -EX, EX, -Z, EZ, Y, { faces: 'sew', size: 1.1, row: 0.24, dressed: true, hex: '#b0a48f', top: '#c2ae8a', amt: 0.18 });
terrace(k, -EX - 1.2, EX + 1.4, -Z - 2.3, Z0 - 0.35, YR, { ...rock, bottom: 0, faces: 'sew', top: '#9c9367' });
terrace(k, X + 0.28, EX + 1.4, Z0 - 0.4, Z1 - 0.9, YR, { ...rock, bottom: 0, faces: 'sew', top: '#9c9367' });
steps(k.at(0, Z + 0.12), 1.55, F, Y, { cheek: '', tread: 0.3, rise: 0.21, hex: '#a5957d' });
stones(k, [[-EX, EZ + 0.15, 0], [EX, EZ + 0.15, 0]], { size: 0.55, h: 0.16, hex: '#ada08a' });
wall(k, [[-EX - 1.6, -Z - 2.7, 0.7], [EX + 1.9, -Z - 2.7, 0.8], [EX + 1.9, EZ + 1.6, 0.1]], { h: 1.6, seg: 3, body: '#b59f7d' });
k.box(-2, -1.1, -0.3, 0.42, EZ + 1.6, EZ + 2.2, '#5d5850'); // mounting stone in the yard
oldTree(k, -EX - 1.6, EZ + 0.9, 0, { h: 8.5, r: 2.4, seed: 5, sunHex: '#8fa350' }); bush(k, EX + 0.9, EZ - 0.8, 0, 0.8, { h: 1, seed: 14 });

await publish(k, {
  id: 'iksan-yeosan-dongheon', name: '여산동헌', en: 'Magistrate Hall of Yeosan, Iksan', gu: '익산', enGu: 'Iksan', ...at, code: '21-0000930000000-35', level: 37.1,
  footprint: [[-EX - 1.9, -Z - 3.1], [EX + 2.3, -Z - 3.1], [EX + 2.3, EZ + 2], [-EX - 1.9, EZ + 2]],
  coll: [[-EX, EX, -Z, EZ, Y], [-X, X, -Z, Z, F], [-EX - 1.2, EX + 1.4, -Z - 2.3, Z0 - 0.35, YR], [X + 0.28, EX + 1.4, Z0 - 0.4, Z1 - 0.9, YR], [-X - 0.2, -X + 2 * B, -Z - 0.15, Z1 + 0.1, h.top], [-X, X, -Z - 0.15, -Z + 0.15, h.top], ...[0, 1, 2, 3].map(i => [-0.78, 0.78, Z, Z + 0.12 + 0.3 * (i + 1), F - 0.204 * (i + 1)]),
    ...h.S.s.P.map(x => [x - 0.2, x + 0.2, Z - 0.2, Z + 0.2, h.top]), [-2, -1.1, EZ + 1.6, EZ + 2.2, 0.42], [-EX - 1.6, EX + 1.9, -Z - 2.95, -Z - 2.45, 2.3], [EX + 1.65, EX + 2.15, -Z - 2.7, EZ + 1.6, 2]],
  notes: {
    documented: 'a hall of 5 by 3 bays with a hip and gable roof and no brackets, round stones about 90 cm high under the front and the left end, low ones on the slope at the rear and the right end, aisles in front and behind, two heated rooms and an open floor, room to stoop below the floor at the rooms, walls and doors changed to glazed windows.',
    seen: 'weathered grey posts, the plastered apron, rough steps in the third bay, dark glazed doors of the rooms on the left as seen from the yard, the open right bays with a low rail, light plaster in dark frames at the left end, a stone block in the yard.',
    estimated: 'place and heading (no outline is mapped, both follow the lanes and the slope), which end holds the rooms (the record says the right, the photograph shows the end on the left of a visitor), bay widths, heights, rear windows, fire holes, bank and yard wall.',
  },
});
