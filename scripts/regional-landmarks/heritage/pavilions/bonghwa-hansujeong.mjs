// Hansujeong, Bonghwa: T shaped pavilion behind a pond. A floored hall with a room at its far end runs into a higher wing whose gables look
// to the front and to the rear.
// Documented: T plan, hall of four bays in the middle, a room of two bays on either side, the left room (seen from the house) with floors
// before, behind and beside it one step higher than the rest, natural stones, round columns except at the rooms, plain heads without
// wing brackets, pond Waryongyeon on three sides, rock Choyeondae between pond and house.
// From the photographs: board covered front gable, grey timber, ochre plaster, low railing in front and round the wing, short posts on stone
// stands, open hearth holes, rubble wall over the pond, stones in the grass, old trees.
import { hall, signboard } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { boulder } from '../halls-south/parts-rock.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck, stilts } from '../houses/parts-floor.mjs';
import { range as roofRange } from '../houses/parts-range.mjs';
import { oldTree, stones } from '../houses/parts-yard.mjs';
import { C, KHS, finish, open, posts, quad, slab, stair } from './parts-site.mjs';
import { ceiling, frames } from './parts-frame.mjs';
import { boardWall, paperDoors } from './parts-doors.mjs';
import { plainRail } from './parts-railing.mjs';
import { pond } from './parts-pond.mjs';

const at = { lat: 36.938732, lon: 128.91654, ry: 2.1537 };
const { k } = await open({ ...at, seed: 2048, wood: 'dark', tint: { timber: '#776352', timberDark: '#4b3e33', red: '#6d5a49', redDark: '#57473a', green: '#665443', greenHi: '#8f7c66', board: '#6e5a48', soffit: '#9a8a70', tile: '#50534f', tileHi: '#84877f' } });
const OCHRE = '#d9c79f', LEAF = '#6b5644', B = 2.1, T = 1.15, F = T + 0.72, F2 = F + 0.24, r = 0.15, Z = B, xL = -3 * B, G1 = 0.75, SIDE = 1.2, GAL = 1.3;

// ---- terrace over the pond ------------------------------------------------------------------------------------------
const tz = 5.4, tx0 = -9, tx1 = 5.6;
terrace(k, tx0, tx1, -5.2, tz, T - 0.3, { faces: 'se', bottom: s => (s === 's' ? 0 : -0.1), size: 0.62, row: 0.27, hex: '#8d8677', top: '#8a8456', deep: 3, amt: 0.24 });
for (const [x, s] of [[tx0, -1]]) stoneFace(k.at(x, 0.1, s * Math.PI / 2), -5.3, 5.3, 0, T - 0.3, 0.02, { size: 0.62, row: 0.27, hex: '#8d8677', amt: 0.24 });
terrace(k, xL - 0.95, -0.1, -Z - 0.95, Z + 0.95, T, { bottom: T - 0.32, faces: 'swn', size: 0.7, row: 0.3, hex: '#a0957f', top: '#a99a7c', deep: 0.6 });
terrace(k, -0.1, B + SIDE + 0.5, -Z - GAL - 0.45, Z + GAL + 0.45, T, { bottom: T - 0.32, faces: 'sewn', size: 0.7, row: 0.3, hex: '#a0957f', top: '#a99a7c', deep: 0.6 });

// ---- hall with the room at its left end ---------------------------------------------------------------------------------
const mk = k.at(xL / 2, 0), over = 1.15, rise = 2.05, lift = 0.42, split = 0.44, joint = i => i === 3;
const latt = { t: 'window', n: 2, kind: 'grid', sill: 0.27, side: 0.5, top: 0.78, foot: 0, paper: '#a69a80', leaf: LEAF, fill: OCHRE }, blank = { t: 'wall', fill: OCHRE, rails: [0.3, 0.72], posts: 1 };
const h = hall(mk, { bx: [B, B, B], bz: [B, B], y: F - 0.06, H: 2.4, B: 0.3, r, zone: OCHRE, over, foot: 0.06, stone: null, inner: [[2, 1], [1, 1]], skipCol: joint, roofing: null, fill: { s: [latt, null, null], n: [null, null, { ...latt, lit: true }], w: [blank, { t: 'plank', n: 2, sill: 0.14, side: 0.4, top: 0.76, leaf: LEAF, fill: OCHRE }] } });
const wingX = (B + SIDE) / 2, wk = k.at(wingX, 0, Math.PI / 2), wZ = wingX, wL = Z + GAL;
const wh = hall(wk, { bx: [GAL, B, B, GAL], bz: [B, SIDE], y: F2 - 0.06, H: 2.62, B: 0.34, r, zone: OCHRE, over: 1, foot: 0.06, stone: null, inner: [[1, 1], [2, 1], [3, 1]], roofing: null });
const wrise = 1.95, wing = roofRange(wk, { a: -wL - 1.15, b: wL + 1.15, ends: ['gable', 'gable'], Z: wZ, over: 1.05, end: 1.15, plate: wh.plate, rise: wrise, lift: 0.34, rows: 3, rafters: 0.5, course: 0.42, gable: '#75604c' });
const main = roofRange(mk, { a: xL / 2 - over, b: -xL / 2 + 1.7, ends: ['hip', 'joint'], Z, over, plate: h.plate, eave: h.eave, rise, lift, split, rows: 3, rafters: 0.5, gable: OCHRE, clip: (x, y) => x < -xL / 2 - 1 || y > wing.at(x + xL / 2 - wingX) - 0.12 });
eaveTiles(mk, { EX: -xL / 2 + over, EZ: main.EZ, eave: main.eave, lift, split }, { sides: 'w', hex: '#9da099', pitch: 0.42 });
const crossing = ceiling(mk, h, { rise, span: [-B / 2, 1.5 * B], wood: '#5e4e40', plaster: '#cdbf9f' });
frames(mk, h, [B / 2], crossing, { wood: '#715e4d', carved: '#7f6b57' });
ceiling(wk, wh, { rise: wrise, span: [-wL, wL], wood: '#5e4e40', plaster: '#cdbf9f', pitch: 0.55 });
for (const s of [1, -1]) { // boards that close the front and the rear gable down to the beam, with battens over the joints
  const f = k.at(wingX, s * wL, s > 0 ? 0 : Math.PI), g = f.at(0, 0.88), y0 = wh.plate + 0.05, n = 11, w = wZ + 0.62;
  for (let i = 0; i <= n; i++) { const x = -w + 2 * w * i / n, y1 = wing.at(x) - 0.42; if (y1 > y0 + 0.1) g.box(x - 0.03, x + 0.03, y0, y1, 0, 0.05, '#5f4e3e', { skip: 'nbt' }); }
  g.beam([-w - 0.1, y0 - 0.02, 0.02], [w + 0.1, y0 - 0.02, 0.02], 0.1, 0.16, C.timber, { ends: 'both' });
  for (const x of [-wZ, 0, wZ]) f.beam([x, wh.plate + (x ? 0.1 : wrise * 0.8), 0], [x, wh.plate + (x ? 0.1 : wrise * 0.8), 0.95], 0.18, 0.2, C.timber);
}
// Partition between the left room and the hall: folding doors with a close grid, as in the inside view.
for (const z of [-1, 1]) paperDoors(mk.at(-B / 2, z * B / 2, Math.PI / 2), -B / 2 + 0.16, B / 2 - 0.16, F, h.top - 0.12, { n: 2, top: 1.95, kind: 'grid', foot: 0.22, paper: '#8d7d66', wood: LEAF, over: '#7c6a57' });

// ---- room of the wing, its walls set back behind the floors on three sides --------------------------------------------------
const hi = wh.top - 0.12, wall = { fill: OCHRE, wood: C.timber };
panel(k.at(B / 2, Z), -B / 2 + r, B / 2 - r, F2, hi, { ...latt, ...wall, side: 0.42, lit: true }); panel(k.at(B / 2, -Z, Math.PI), -B / 2 + r, B / 2 - r, F2, hi, { ...latt, ...wall, side: 0.42 });
for (const z of [-1, 1]) {
  panel(k.at(B, z * B / 2, Math.PI / 2), -B / 2 + r, B / 2 - r, F2, hi, z > 0 ? { t: 'plank', n: 2, sill: 0.12, side: 0.38, top: 0.78, leaf: LEAF, ...wall } : { ...latt, ...wall });
  paperDoors(k.at(0, z * B / 2, -Math.PI / 2), -B / 2 + 0.16, B / 2 - 0.16, F2, hi, { n: 3, top: 1.85, kind: 'grid', foot: 0.22, paper: '#8d7d66', wood: LEAF, over: '#7c6a57' });
}
for (const s of [1, -1]) boardWall(k.at(0, s * (Z + GAL / 2), -Math.PI / 2), -GAL / 2 + 0.12, GAL / 2 - 0.12, F2, F2 + 0.5, { hex: '#6e5a48', rails: [0.96] });

// ---- floors on short posts, hearth holes, railing ---------------------------------------------------------------------------
const board = '#8d7d6a', e = 0.14;
deck(k, [xL, 0], [-Z, Z], F, { hex: board, gap: 0.45 }); deck(k, [xL - G1, 0], [Z, Z + G1], F - 0.02, { hex: board, gap: 0.45 }); deck(k, [xL - G1, xL], [-Z, Z], F - 0.02, { hex: board, along: 'x', gap: 0.45 });
deck(k, [-e, B + SIDE + e], [Z, wL + e], F2, { hex: board, gap: 0.45 }); deck(k, [-e, B + SIDE + e], [-wL - e, -Z], F2, { hex: board, gap: 0.45 }); deck(k, [B, B + SIDE + e], [-Z, Z], F2, { hex: board, along: 'x', gap: 0.45 });
const level = () => T, stand = [[0, wL], [B, wL], [B + SIDE, wL], [B + SIDE, Z], [B + SIDE, 0], [B + SIDE, -Z], [B + SIDE, -wL], [B, -wL], [0, -wL]];
for (const [x, z] of stand) { k.cyl(x, z, T - 0.05, T + 0.5, 0.27, 0.21, 7, '#a0967f', { cap: true, low: 0.75 }); k.cyl(x, z, T + 0.49, F2, 0.17, 0.16, 8, C.timber, { low: 0.75 }); }
stilts(k, [xL, -2 * B, -B, 0].flatMap(x => [[x, Z], [x, -Z]]).concat([[-B, 0]]), F - 0.05, level, { r: 0.15 });
stilts(k, [xL - G1 + 0.1, xL + 0.9, -2 * B, -B].map(x => [x, Z + G1 - 0.12]).concat([[xL - G1 + 0.1, 0], [xL - G1 + 0.1, -Z + 0.1]]), F - 0.1, level, { r: 0.085, square: true });
for (const [f, a, b, m] of [[k.at(0, Z - 0.05), xL, -2 * B, -5.1], [k.at(0, Z - 0.05), 0, B, 1.1], [k.at(0, -Z + 0.05, Math.PI), -B, 0, -0.9]]) { // clay and stones under the heated rooms
  stoneFace(f, a, b, T - 0.1, (a >= 0 ? F2 : F) - 0.16, 0, { size: 0.5, row: 0.27, hex: '#a08f74', joint: '#8f7c5f', deep: 0 }); quad(f, m - 0.24, m + 0.24, T, T + 0.4, 0.06, '#1b1613');
}
stoneFace(k.at(xL + 0.04, 0, -Math.PI / 2), -Z, Z, T - 0.1, F - 0.16, 0, { size: 0.5, row: 0.27, hex: '#a08f74', joint: '#8f7c5f', deep: 0 }); stoneFace(k.at(B - 0.04, 0, Math.PI / 2), -Z, Z, T - 0.1, F2 - 0.16, 0, { size: 0.5, row: 0.27, hex: '#a08f74', joint: '#8f7c5f', deep: 0 });
const rail = { c: '#6e5b4b', gap: 0.95 }, R = B + SIDE + e - 0.05, S = wL + e - 0.05;
plainRail(k, [[xL - G1 + 0.05, -Z], [xL - G1 + 0.05, Z + G1 - 0.05], [-0.15, Z + G1 - 0.05]], F, rail); plainRail(k, [[0, S], [R, S], [R, -S], [0, -S]], F2, rail);
plainRail(k, [[-B + 0.1, -Z + 0.06], [-2 * B + 0.1, -Z + 0.06]], F, { ...rail, gap: 0.7 });
signboard(k, wingX - 0.55, wh.top - 0.22, wL + 0.24, { w: 1.5, h: 0.55, n: 3, tilt: 0.14, ground: '#3a322a' });
const back = stair(k, { x: -B * 0.5, z: -Z - 0.08, turn: Math.PI, w: 1.3, y1: F - 0.3, y0: T, rise: 0.21, tread: 0.34, hex: '#9c927e' }), rise2 = stair(k, { x: -B * 0.5, z: -5.2, turn: Math.PI, w: 1.8, y1: T - 0.5, y0: 0, rise: 0.2, tread: 0.36, hex: '#9c927e' });

// ---- pond before the house and along the wing, rock, trees ----------------------------------------------------------------
pond(k, [[tx0, tz], [tx1 + 3.1, tz], [tx1 + 3.1, tz + 6.2], [tx0, tz + 6.2]], { water: 0.14, bank: [1, 2, 3], leaves: 26, hex: '#4f6047' });
pond(k, [[tx1, -4.6], [tx1 + 3.1, -4.6], [tx1 + 3.1, tz], [tx1, tz]], { water: 0.14, bank: [0, 1], hex: '#4f6047' });
boulder(k, -6.4, T - 0.35, 4.3, 1.5, 0.55, 0.75, '#8d8778', 5, { nu: 9, nv: 5 }); boulder(k, -3.9, T - 0.35, 4.55, 0.9, 0.4, 0.6, '#97907f', 8); // Choyeondae
stones(k, [[tx0 + 0.4, tz - 0.3, T - 0.42], [-7.4, tz - 0.3, T - 0.42]], { size: 0.6, h: 0.3 });
oldTree(k, -8.4, -4.1, T - 0.4, { h: 8.5, r: 2.7, girth: 0.33, seed: 2, shadeHex: '#8a5a22', midHex: '#c08a30', sunHex: '#e0b04a' });

await finish(k, {
  id: 'bonghwa-hansujeong', name: '봉화 한수정', en: 'Hansujeong Pavilion, Bonghwa', gu: '봉화', enGu: 'Bonghwa', ...at,
  footprint: [[tx0 - 0.9, -6.6], [tx1 + 4, -6.6], [tx1 + 4, 12.4], [tx0 - 0.9, 12.4]],
  coll: [[tx0, tx1, -5.2, tz, T - 0.3], [xL - 0.95, -0.1, -Z - 0.95, Z + 0.95, T], [-0.1, B + SIDE + 0.5, -wL - 0.45, wL + 0.45, T],
    slab([xL - G1, 0], [-Z, Z + G1], F, 0.72), slab([-e, B + SIDE + e], [-wL - e, wL + e], F2, 0.96), [xL, -2 * B, -Z, Z, h.top], [0, B, -Z, Z, wh.top],
    ...posts([[-B, Z], [-B, 0], [-B, -Z]], h.top, 0.16), ...posts(stand, wh.top, 0.16), ...back, ...rise2],
  notes: `Pavilion modelled from the ${KHS('Treasure 2048, 12-0020480000000-37')}, its text and four official photographs: pavilion of the Andong Gwon family with the pond Waryongyeon and the rock Choyeondae, parts of different rank in plan and frame. T plan, hall of four bays between two rooms of two bays, the higher left room with floors on three sides, natural stones, round columns and plain column heads follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0024062). Board gables, plaster, windows, railing, stone stands, hearth holes, rubble wall and the pond edge are read from the photographs. Place and heading follow the mapped T outline, whose arms fit this plan with the front to the east north east. Estimated: bay width of 2.1 m, heights, side views, strokes on the board, shape and size of the pond (shown on two sides only), the tree. The game's ground cannot be dug, so terrace and water stand higher than they do in reality.`,
});
