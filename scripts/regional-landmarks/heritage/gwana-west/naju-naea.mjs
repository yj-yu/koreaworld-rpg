// Residence of the magistrate of Naju (Geumhakheon), 19th century: a U of three ranges open to the south, and the gate range of 1892 on the street.
// Mapped: an L of 219 square metres, the rear range with the west wing, and one of 14 by 4 m on the street side, the gate range. The east wing is missing on the map and stands here mirrored, as photographed.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { path, stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { cap } from '../houses/parts-garden-wall.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { oldTree, slabs } from '../houses/parts-yard.mjs';
import { floor, publish, quad, start } from './parts-site.mjs';
import { rangeHall } from './parts-frame.mjs';
import { barredBay, shutterBay } from './parts-openings.mjs';

const at = { lat: 35.03211, lon: 126.71531, ry: 0.1337 };
const WOOD = '#6a4f3b', DARK = '#4f3b2d', WHITE = '#e6e2d8';
const { k } = start({ ...at, seed: 132, wood: 'dark', tint: { timber: WOOD, red: '#75573f', greenHi: '#957555', soffit: '#a3937a', stone: '#aba294', board: DARK } });
const Y = 0.32, F = Y + 0.5, CX = 0.9, ZR = -3.5, over = 1.5, W = 1.9, court = 2.87, XI = 1.5 * court, zf = ZR + 3.18, L = 2.95;
const frame = { y: Y, H: 2.75, B: 0.24, r: 0.16, col: WOOD, beam: '#6f533e', plateCol: '#644a37', zone: WHITE, foot: 0.16, colN: 8, square: true, ext: 0.2 };
const clay = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.36, 0.7], posts: 0 };
const small = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.42, side: 0.4, top: 0.8, leaf: DARK, wood: DARK, paper: '#d9cfb8', fill: WHITE };

// ---- rear range: open floor of two bays between rooms, porch floor along the court ---------------------------------------
const rear = k.at(CX, ZR), M = rangeHall(rear, { ...frame, bx: [W, W, court, court, court, W, W], bz: [2.5, 2.5, 1.36], inner: [2, 3, 4, 5].map(i => [i, 2]), fill: { n: [clay, small, clay, small, small, clay, clay], e: [clay, small, clay], w: [small, clay, clay] } },
  { over, rise: 2.7, lift: 0.35, rows: 2, rafters: 0.95, course: 0.5, rearCourse: 0.9, gable: '#8a7259', tiles: 's' });
const inner = rear.at(0, 3.18 - 1.36);
[[0, { t: 'door', n: 2, kind: 'grid', foot: 0.2, side: 0.5, sill: 0.08, top: 0.78, leaf: DARK, wood: DARK, paper: '#ded3ba', fill: WHITE, lit: true }], [1, { t: 'dark' }], [2, { t: 'dark' }]].forEach(([i, spec]) => panel(inner, -XI + court * i + 0.14, -XI + court * (i + 1) - 0.14, F, M.top - 0.2, spec));
for (const x of [0, court]) for (const u of [-0.55, 0.55]) quad(inner, x + u - 0.36, x + u + 0.36, F + 0.75, F + 1.75, -0.58, '#cfd8c8'); // light of the rear windows
deck(rear, [-XI, XI], [3.18 - 1.36, 3.18 + 0.1], F, { hex: '#7d6049', gap: 0.42, edges: 's', under: false }); hollow(rear.at(0, 3.18), -XI, XI, Y, F - 0.12, -0.25);
for (let i = 0; i < 4; i++) slabs(rear, -XI + court * i + (i ? -court / 2 : court / 2), 3.4, 1, 1, Y - 0.1, F - 0.18, 0.4, { hex: '#a49a8b' });

// ---- wings: white foot, boarded shutters above, hipped gables towards the yard ------------------------------------------------
for (const s of [-1, 1]) {
  const x = CX + s * (XI + W), f = k.at(x, zf + L, -Math.PI / 2); // local x runs to the south, +z to the west
  const door = { t: 'door', n: 2, kind: 'straight', foot: 0.24, sill: 0.16, side: 0.35, top: 0.86, leaf: DARK, wood: DARK, paper: '#cdbf9f', board: DARK, fill: WHITE };
  const w = rangeHall(f, { ...frame, bx: [L, L], bz: [W, W], skipCol: i => !i, fill: { [s < 0 ? 's' : 'n']: [small, clay], [s < 0 ? 'n' : 's']: s < 0 ? [door, small] : [small, door] } },
    { ends: ['joint', 'hip'], out: [2.7, over], over, rise: 2.15, lift: 0.4, rows: 2, rafters: 0.9, course: 0.52, rear: -s, rearCourse: 0.95, gable: '#8a7259', tiles: s < 0 ? 'ne' : 'se', clip: (u, y) => u + L + 3.18 > M.EZ || y > M.at(u + L + 3.18) - 0.04 });
  const end = k.at(x, zf + 2 * L); // the end that looks over the yard
  shutterBay(end, -W + 0.15, -0.15, Y + 0.35, w.top - 0.3, { wood: WOOD, white: WHITE, board: '#5d4636', bars: s < 0 });
  shutterBay(end, 0.15, W - 0.15, Y + 0.35, w.top - 0.3, { wood: WOOD, white: WHITE, board: '#5d4636', bars: s > 0 });
  quad(end, -W, W, Y - 0.1, Y + 0.32, -0.02, '#b3aa9b');
}

// ---- kerbed base round the court ------------------------------------------------------------------------------------------
const kerb = { faces: 'sewn', size: 0.8, row: 0.32, hex: '#a0937f', top: '#b5ab99', amt: 0.2 }, X0 = CX - XI - 2 * W - 1, X1 = CX + XI + 2 * W + 1, zc = zf + 1.1, z1 = zf + 2 * L + 1;
terrace(k, X0, X1, ZR - 4.2, zc, Y, { ...kerb, faces: 'ewn' });
for (const s of [-1, 1]) { const a = CX + s * (XI - 0.9), b = s < 0 ? X0 : X1; terrace(k, Math.min(a, b), Math.max(a, b), zc - 0.02, z1, Y, kerb); }
terrace(k, CX - XI + 0.9, CX + XI - 0.9, zc - 0.5, zc + 0.01, Y - 0.005, { ...kerb, faces: 's' });

// ---- gate range on the street, walls of field stones with tiled caps -------------------------------------------------------
const zg = 16.8, xg = -2.9, D = 1.05, gate = k.at(xg, zg), bx = [2.42, 2.42, 2.3, 2.42, 2.42], GX = 5.99, GD = 1.15; // GX, GD: half width of the range and of the passage
const g = rangeHall(gate, { ...frame, y: 0.12, H: 2.55, bx, bz: [2 * D], r: 0.13, fill: { n: [small, clay, null, clay, small], e: [clay], w: [clay] } }, { over: 0.98, rise: 1.5, lift: 0.36, rafters: 0.95, course: 0.5, rearCourse: 0.9, gable: WHITE, tiles: 's', rows: 2 });
[0, 1, 3, 4].forEach(i => barredBay(gate.at(0, D), g.S.s.P[i] + 0.12, g.S.s.P[i + 1] - 0.12, 0.42, g.top - 0.2, { wood: DARK, white: '#ece9e1', lit: i === 4 }));
quad(gate.at(0, D), -GX, -GD, -0.2, 0.44, 0.03, '#b9b0a2'); quad(gate.at(0, D), GD, GX, -0.2, 0.44, 0.03, '#b9b0a2');
for (const s of [-1, 1]) { const f = gate.at(s * GD, 0, -s * Math.PI / 2); quad(f, -D, D, 0, g.plate, 0.01, WHITE); const d = gate.at(s * (GD - 0.13), 0.4, s > 0 ? Math.PI - 1.3 : 1.3); d.box(0, 0.98, 0.16, 2.2, -0.03, 0.03, DARK, { skip: 'b' }); for (const y of [0.5, 1.75]) d.box(0.04, 0.94, y, y + 0.1, -0.07, 0.07, WOOD, { skip: 'b' }); }
floor(gate, -GD, GD, -D - 0.6, D + 0.5, 0.1, '#a89d8c'); terrace(gate, -6.7, 6.7, D - 0.1, D + 0.7, 0.12, { faces: 's', size: 0.9, row: 0.2, hex: '#a39a8b', top: '#aea595' });
const xw = -11.1, xe = 13.4, top = 1.9;
wall(k, [[xw, zg, 0], [xw, -9.6, 0], [xe, -9.6, 0], [xe, zg, 0]], { h: top, seg: 6.2, body: '#bcb09b' });
for (const [a, b] of [[xw, xg - GX], [xg + GX, xe]]) { // street side: rubble in pale mortar from the foot to the cap
  const f = k.at(0, zg); stoneFace(f, a, b, 0, top - 0.34, 0.25, { size: 0.5, row: 0.31, hex: '#93806a', joint: '#cdc6b8', amt: 0.3 });
  stoneFace(k.at(0, zg, Math.PI), -b, -a, 0, top - 0.34, 0.25, { size: 1.6, row: 0.78, hex: '#93806a', joint: '#cdc6b8', amt: 0.24 }); cap(f, a, b, top - 0.34, { step: 0.5 });
}
path(k, xg + 1.2, 2, z1 + 1.2, zg - 2, 0.03, { step: 2.4, irregular: true, cols: 2, hex: '#b1a797' });
oldTree(k, 10.4, 12.6, 0, { h: 9, r: 2.5, seed: 4 });

const box = (x0, x1, a, b, h) => [Math.min(x0, x1), Math.max(x0, x1), a, b, h];
await publish(k, {
  id: 'naju-magistrate-residence', name: '나주목사내아', en: 'Magistrate Residence of Naju', gu: '나주', enGu: 'Naju', ...at, code: '31-0001320000000-36',
  footprint: [[xw - 0.4, -10], [xe + 0.4, -10], [xe + 0.4, zg + 2.1], [xw - 0.4, zg + 2.1]],
  coll: [[X0, X1, ZR - 4.2, zc, Y], ...[-1, 1].map(s => box(CX + s * (XI - 0.9), s < 0 ? X0 : X1, zc, z1, Y)), [CX - XI - 2 * W, CX + XI + 2 * W, ZR - 3.2, zf - 1.36, M.top], [CX - XI, CX + XI, zf - 1.36, zf + 0.1, F], ...[-1, 1].map(s => box(CX + s * XI, CX + s * (XI + 2 * W), zf - 1.4, zf + 2 * L, M.top)),
    ...[-1, 1].map(i => box(xg + i * GD, xg + i * GX, zg - D, zg + D, g.top)), ...[xw, xe].map(x => [x - 0.25, x + 0.25, -9.6, zg + 0.25, top]), [xw, xe, -9.85, -9.35, top], [xw, xg - GX, zg - 0.25, zg + 0.25, top], [xg + GX, xe, zg - 0.25, zg + 0.25, top]],
  notes: {
    documented: 'a U shaped house with a front of 3 bays and a front aisle, hip and gable roofs, and the gate range beside the gate, built in 1892; both survive.',
    seen: 'the wings with white feet and dark boarded shutters under hipped gables, the open floor between them with rear windows, the porch floor, the gate range of 5 bays with barred windows and white plaster, walls of field stones with tiled caps.',
    estimated: 'the east wing as a mirror of the mapped west wing, bay widths, heights, partitions, rear side, the course of the walls, trees and paving.',
    left: 'interior rooms and the changes made while it was the house of the county head.',
  },
});
