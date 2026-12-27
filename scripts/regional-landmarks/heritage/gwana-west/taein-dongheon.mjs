// Magistrate's hall of Taein in Jeongeup, repaired 1816: 6 by 4 bays, open floor on the right, heated rooms on the left, an aisle in front and one behind.
// Nothing is mapped at the official point; the heading follows the houses and the school round it.
import { loft } from '../halls-south/parts-brackets.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { bush, slabs } from '../houses/parts-yard.mjs';
import { railFence } from '../civic-west/parts-yard.mjs';
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { publish, quad, start } from './parts-site.mjs';
import { apron } from './parts-base.mjs';
import { headRow } from './parts-heads.mjs';
import { openRoof, rangeHall } from './parts-frame.mjs';

const at = { lat: 35.65376, lon: 126.946097, ry: 0.35 };
const WOOD = '#b07a4e', OLD = '#8f755c', DARK = '#7a5539', CLAY = '#e2d8c2', MINT = '#8fae90';
const { k } = start({ ...at, seed: 75, wood: 'bare', tint: { timber: WOOD, red: '#b57c4b', redDark: '#7d5232', green: '#a8764a', greenHi: '#c99a68', soffit: '#c39d72', board: DARK, stone: '#aeaba3' } });
const Y = 0.42, F = Y + 0.62, B = 2.6, bx = Array(6).fill(B), bz = [1.7, 2.6, 2.6, 1.7], Z0 = -4.3 + bz[0], Z1 = 4.3 - bz[3], X = 3 * B;

// ---- frame: open round the right half and along the whole front aisle; the rear aisle has a high floor in two bays and earth in the others --------
const clay = { t: 'wall', fill: CLAY, wood: WOOD, rails: [0.42, 0.74], posts: 1 }, small = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.4, side: 0.6, top: 0.72, leaf: DARK, wood: WOOD, paper: '#ddd0b0', fill: CLAY };
const h = rangeHall(k, { bx, bz, y: Y, H: 3.4, B: 0.66, r: 0.22, col: WOOD, beam: '#a8774d', plateCol: '#a06f46', zone: CLAY, foot: 0.3, colN: 10, stone: '#a5a29a', inner: [1, 2, 3, 4, 5].flatMap(i => [[i, 1], [i, 3]]), fill: { w: [null, clay, small, null] } },
  { over: 1.85, rise: 3.35, lift: 0.62, double: true, gable: '#b58d63', tiles: 'sew', split: 0.42 });
const pal = { seat: '#a06c42', wing: '#b98558', wing2: '#c4935f', arm: '#a87648', block: '#bf8f5f', beam: '#ab784c' };
headRow(k, h, { pal, sides: 's', between: 1, board: { hex: '#bb8a5b', heart: '#8a5f3c' }, bud: '#c9976a', reach: 0.6 });
headRow(k, h, { pal, sides: 'e', between: 1, board: { hex: '#bb8a5b' }, reach: 0.52, corners: [] });
headRow(k, h, { pal, sides: 'wn', wings: 1, fine: false, corners: [] });
for (const s of 'se') quad(h.S[s].f, -h.S[s].half, h.S[s].half, h.top - 0.3, h.top - 0.05, h.S[s].d + 0.11, MINT); // pale green left on the lintels
signboard(k, B / 2, h.top - 0.05, h.Z + 0.75, { w: 2.5, h: 0.95, n: 3, tilt: 0.32, ground: '#b98a58', ink: '#3c2c1f', frame: '#8f6440' });

// ---- floors: boards at one level in the hall and the front aisle, a step higher at the right end of the rear aisle ---------------------
deck(k, [-X, X], [Z1, 4.3], F, { hex: '#9a7b66', along: 'z', gap: 0.42, edges: '', under: false });
deck(k, [0, X], [Z0, Z1], F, { hex: '#94755f', along: 'x', gap: 0.42, edges: '', under: false });
deck(k, [B, X], [-4.3, Z0], F + 0.34, { hex: '#9a7b66', along: 'x', gap: 0.42, edges: 's', under: false });
for (const s of 'se') apron(h.S[s], Y, F - 0.2, { hex: '#b4b0a7', sill: '#b98660', high: 0.2, holes: 1, proud: 0.08, course: 1.3 });
apron(h.S.w, Y, F - 0.2, { hex: '#b4b0a7', holes: 0, skip: [0] }); apron({ ...h.S.n, P: [-X, -B] }, Y, F + 0.14, { hex: '#b4b0a7', sill: '#b98660', holes: 0 });

// ---- rooms on the left: lattice doors to the aisle, folding doors towards the hall, plaster and a fire hole behind --------------------------
const up = h.top - 0.25, aisle = k.at(0, Z1), side = k.at(0, 0, Math.PI / 2), back = k.at(0, Z0, Math.PI);
const leaf = { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.06, top: 0.68, side: 0.28, leaf: '#8c6040', wood: WOOD, paper: '#e4d6b2', board: '#8a6143', fill: CLAY };
for (let i = 0; i < 3; i++) panel(aisle, -X + B * i + 0.2, -X + B * (i + 1) - 0.2, F, up, { ...leaf, n: i === 1 ? 4 : 2, side: i === 1 ? 0 : 0.28, lit: i === 1 });
for (const z of [-Z1, 0]) panel(side, z + 0.12, z + bz[1] - 0.12, F, up, { ...leaf, n: 4, side: 0, kind: 'straight', foot: 0.26, lit: z < 0 });
for (let i = 0; i < 6; i++) panel(back, -X + B * i + 0.2, -X + B * (i + 1) - 0.2, i < 3 ? F + 0.34 : Y, up, i < 3 ? { t: 'plank', n: 2, sill: 0.35, top: 0.76, leaf: '#8f6647', wood: WOOD, fill: '#94704f', over: CLAY } : i === 4 ? { ...leaf, foot: 0, t: 'window', sill: 0.42 } : clay);
quad(back, X - B - 0.45, X - B + 0.05, Y + 0.05, Y + 0.5, 0.03, '#1c1613');
panel(k.at(-X + 0.02, 0, -Math.PI / 2), Z1 + 0.15, 4.3 - 0.15, F, F + 0.9, { t: 'plank', n: 1, sill: 0.05, top: 1, leaf: '#9a704e', wood: WOOD });

// ---- timbers over the open floor -------------------------------------------------------------------------------------
openRoof(k, h, { x0: 0.1, frames: [B, 2 * B - 0.6], wood: '#a5764c', carved: '#b58358', plaster: '#ddd0b5', beam: [0.36, 0.46], pitch: 0.5 });
openRoof(k, h, { x1: -0.1, wood: '#9d7049', plaster: '#d6c8ab', frames: [], pitch: 0.75 });
for (let i = 1; i < 6; i++) { const x = -X + B * i; k.beam([x, h.top + 0.05, Z1], [x, h.top + 0.05, h.Z], 0.22, 0.32, '#a8774d', { ends: '' }); if (i > 2) loft(k, x, [[Z1 + 0.15, h.top - 0.3, 0.16, 0.34], [Z1 + 0.75, h.top - 0.16, 0.14, 0.1]], '#b98558'); }

// ---- stone base with a drain, steps, dark picket fence, yard wall --------------------------------------------------------
const EX = X + 1.5, EZ = h.Z + 1.5;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sew', size: 1.3, row: 0.42, dressed: true, cope: 0.14, hex: '#aca79c', top: '#b7ab97', amt: 0.14 });
steps(k.at(B / 2, EZ), 2.2, Y, 0, { cheek: '', tread: 0.36, rise: 0.2 }); slabs(k, B / 2, h.Z + 0.3, 1.5, 2, Y, F - 0.1, 0.32, { hex: '#c08e78' });
railFence(k.b, [[-EX - 0.9, EZ + 2.4], [-1.2, EZ + 2.4]], { h: 0.95, hex: 0x4c4a48, step: 1.6 }); railFence(k.b, [[3.8, EZ + 2.4], [EX + 0.9, EZ + 2.4], [EX + 0.9, -EZ]], { h: 0.95, hex: 0x4c4a48, step: 1.6 });
wall(k, [[EX + 0.9, -EZ - 0.6, 0.2], [-EX - 0.9, -EZ - 0.6, 0.3], [-EX - 0.9, EZ + 2.2, 0]], { h: 1.6, seg: 3, body: '#b49c78' });
bush(k, -EX - 0.1, EZ + 1.4, 0, 0.7, { h: 0.8, seed: 7 }); bush(k, EX, EZ + 1.4, 0, 0.75, { h: 0.8, seed: 9 });

await publish(k, {
  id: 'jeongeup-taein-dongheon', name: '태인동헌', en: 'Magistrate Hall of Taein, Jeongeup', gu: '정읍', enGu: 'Jeongeup', ...at, code: '21-0000750000000-35', level: 26.6,
  footprint: [[-EX - 1.3, -EZ - 1], [EX + 1.3, -EZ - 1], [EX + 1.3, EZ + 2.7], [-EX - 1.3, EZ + 2.7]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X, X, -h.Z, h.Z, F], [-X, 0, Z0, Z1, h.top], [0, X, Z0 - 0.1, Z0 + 0.1, h.top], [B, X, -h.Z, Z0, F + 0.34], [B / 2 - 0.75, B / 2 + 0.75, h.Z, h.Z + 0.95, Y + 0.3], ...h.S.s.P.map(x => [x - 0.22, x + 0.22, h.Z - 0.22, h.Z + 0.22, h.top]), [-EX - 1.15, -EX - 0.65, -EZ - 0.8, EZ + 2.2, 1.6], [-EX - 0.9, EX + 0.9, -EZ - 0.85, -EZ - 0.35, 1.8]],
  notes: {
    documented: 'a hall of 6 by 4 bays with a hip and gable roof, repaired in 1816: open floor on the right, heated rooms on the left, aisles in front and behind, a raised floor in the two right bays of the rear aisle and earth in the others.',
    seen: 'bare orange timber with remains of pale green on the lintels, carved double tongues with buds, rounded corner columns, the plum coloured floor over a stone apron with air holes, lattice doors, a tilted pale signboard, a picket fence.',
    estimated: 'place and heading (no outline is mapped, the heading follows the buildings round the point), bay widths, heights, how the 6 bays divide between hall and rooms (3 and 3), rear doors, roof frame, yard wall and the strokes on the signboard.',
  },
});
