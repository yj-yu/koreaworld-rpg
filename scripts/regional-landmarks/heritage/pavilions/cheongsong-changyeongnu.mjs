// Changyeongnu, Cheongsong: government pavilion of four bays by four on natural rock, its gable side with the name board to the river.
// Documented: 4 by 4 bays, hip and gable roof, built on uncut bedrock, heated room of two bays in the middle of the north side, floor in the
// other fourteen bays, projecting floor with railing on the three open sides, board doors with steps at both ends of the north side, two
// tiered wing brackets, round columns, none on the middle line, painted anew in 2008.
// From the photograph: gable over the side with the name board, red posts of unequal length on the rock, red apron under the railing, green eaves.
import { hall } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { boulder } from '../halls-south/parts-rock.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck, stilts } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { KHS, finish, floor, lines, open, posts, slab, stair } from './parts-site.mjs';
import { blocks, ceiling, frames, wings } from './parts-frame.mjs';
import { paperDoors } from './parts-doors.mjs';
import { gyeja } from './parts-railing.mjs';
import { nameBoard } from './parts-names.mjs';

const at = { lat: 36.433145, lon: 129.055526, ry: -0.6136 };
const RED = '#a33d29', GREEN = '#2f7a62', { k, ground } = await open({ ...at, seed: 2049, wood: 'painted', tint: { timber: RED, timberDark: '#6d2a1d', red: '#2f6f58', redDark: '#7a2e20', green: '#2f6f58', greenHi: '#d9cfae', board: '#8e3a29', soffit: '#6f8a72' } });
const W = [2.5, 2.5, 2.5, 2.5], D = [3.1, 3.1, 3.1, 3.1], X = 5, Z = 6.2, GAL = 0.95, F = 1.75, r = 0.19, rise = 3.1, split = 0.5, lift = 0.7, WHITE = '#e2ddcf';
const cols = lines(W).flatMap((x, i) => lines(D).map((z, j) => [x, z, i, j])).filter(([, , i, j]) => !(i === 2 && j && j < 4)); // the middle line stays free

// ---- bedrock and lower posts ------------------------------------------------------------------------------------------
const rock = '#9b8a72', lump = [[-3.4, -4.6, 2, 0.8, 1.6], [0.5, -4.9, 2.6, 0.95, 1.5], [3.9, -3.6, 1.7, 0.7, 2], [-1.2, -1.6, 2.2, 0.5, 1.5], [3.2, 1.6, 1.8, 0.45, 1.6], [-2.6, 4.9, 2, 0.35, 1.2]];
lump.forEach(([x, z, a, b, c], i) => boulder(k, x, ground(x, z) - 0.05, z, a, b, c, rock, 10 + i, { nu: 7, nv: 3 }));
boulder(k, 1.2, ground(1.2, 9.6) + 0.1, 9.7, 2.3, 1.25, 1.2, '#a08a6e', 31, { nu: 9, nv: 5 }); boulder(k, -6.6, ground(-6.6, -4) + 0.1, -4.2, 1.1, 0.7, 1.4, rock, 33);
stilts(k, cols.map(c => c.slice(0, 2)), F - 0.2, (x, z) => ground(x, z) + 0.12, { r: 0.2, hex: RED, stone: '#a39c8c', high: 0.1 });
const gal = [[X + GAL - 0.12, X], [-X - GAL + 0.12, -X]]; // short posts under the projecting floor
stilts(k, gal.flatMap(([x]) => [-Z, -3.1, 0, 3.1, Z].map(z => [x, z])).concat(lines(W).map(x => [x, Z + GAL - 0.12])), F - 0.3, (x, z) => ground(x, z) + 0.06, { r: 0.12, hex: RED, stone: '#a39c8c' });

// ---- floor and railing ------------------------------------------------------------------------------------------------
const x0 = X + GAL, z0 = Z + GAL;
deck(k, [-x0, x0], [-Z - 0.1, z0], F, { hex: '#8f6d4c', t: 0.2, gap: 0.85 });
for (const z of lines(D)) k.beam([-x0 - 0.04, F - 0.32, z], [x0 + 0.04, F - 0.32, z], 0.2, 0.24, RED, { ends: 'both' });
for (const x of lines(W)) k.beam([x, F - 0.33, -Z], [x, F - 0.33, z0 + 0.04], 0.18, 0.22, RED, { ends: 'both' });
gyeja(k, [[-x0, -Z - 0.1], [-x0, z0], [x0, z0], [x0, -Z - 0.1]], F, { c: RED, board: '#94392a', hole: '#e0c08a', gap: 0.9, apron: 0.42 });
deck(k, [-2.4, 2.4], [-3.1, 0], F + 0.07, { hex: '#9a7853', t: 0.08, along: 'x', gap: 0.55, under: false }); // the two bays before the room are 7 cm higher

// ---- frame. The ridge runs from the river to the hill: in this frame +x is the hill side, +z the east ---------------------
const q = k.at(0, 0, Math.PI / 2);
const h = hall(q, { bx: D, bz: W, y: F - 0.05, H: 2.75, B: 0.6, r, beam: GREEN, zone: '#b5563c', plateCol: RED, over: 2.2, end: 2.45, rise, foot: 0.05, stone: null, inner: [[1, 1], [1, 3], [2, 1], [2, 3], [3, 1], [3, 3]], roofing: { split, lift, rows: 3, rafters: 0.7, double: 'all', gable: WHITE, pitch: 0.5 } });
eaveTiles(q, { EX: h.EX, EZ: h.EZ, eave: h.eave, lift, split }, { sides: 'snew', hex: '#8e908c', pitch: 0.5 });
wings(h, h.top, { n: 2, L: 0.46, c: '#2f7a62', tip: '#e6d9b0', block: '#b5563c' });
blocks(h, h.top + 0.02, 0.54, { c: '#3f8d74', w: 0.7 });
for (const F1 of Object.values(h.S)) F1.f.box(-F1.half, F1.half, h.top - 0.2, h.top - 0.14, F1.d + 0.1, F1.d + 0.106, '#d9a441', { skip: 'newtb' }); // ochre line on the tie beams
const top = ceiling(q, h, { rise, split, wood: '#3c705d', plaster: '#d5d2bf', gable: '#8a4a36', pitch: 0.75 });
frames(q, h, [-3.1, 0, 3.1], top, { wood: '#34705c', carved: '#4d9079' });

// ---- room and the closed bays of the north side ---------------------------------------------------------------------------
const zR = -3.1, hi = h.top - 0.1, papered = { n: 4, top: 2.05, kind: 'straight', foot: 0.24, paper: '#e6dfca', wood: '#4d7f6c', over: WHITE };
paperDoors(k.at(0, zR), -2.3, -0.08, F + 0.07, hi, papered); paperDoors(k.at(0, zR), 0.08, 2.3, F + 0.07, hi, { ...papered, lit: true });
k.beam([-2.5, hi, zR], [2.5, hi, zR], 0.18, 0.26, GREEN, { ends: '' });
for (const s of [1, -1]) panel(k.at(s * 2.5, 0, s * Math.PI / 2), s > 0 ? 3.2 : -Z + 0.15, s > 0 ? Z - 0.15 : zR - 0.1, F, hi, { t: 'window', n: 2, kind: 'straight', side: 0.75, sill: 0.25, top: 0.76, foot: 0, fill: '#c9694e', wood: RED });
const rear = k.at(0, -Z, Math.PI);
lines(W).slice(1).forEach((x, i) => {
  const a = x - 2.5 + 0.17, b = x - 0.17;
  if (i === 0 || i === 3) panel(rear, a, b, F, hi, { t: 'plank', n: 2, sill: 0.1, side: 0.35, top: 0.8, leaf: '#3f7f6b', fill: '#c9694e', wood: RED });
  else panel(rear, a, b, F, hi, { t: 'window', n: 2, kind: 'straight', side: 0.55, sill: 0.3, top: 0.76, foot: 0, fill: '#c9694e', wood: RED });
});
nameBoard(k, '讚慶樓', { y: h.top - 0.42, z: Z + 0.72, size: 0.62, lean: 0.32, ground: '#e9e5d8', ink: '#1f1c1a', rim: '#3a5a4d', weight: 0.09 });

// ---- steps behind, wall and planting in front -------------------------------------------------------------------------------
const up = [-3.75, 3.75].flatMap(x => stair(k, { x, z: -Z - 0.15, turn: Math.PI, w: 1.7, y1: F - 0.2, y0: ground(x, -Z - 1.6), rise: 0.2, tread: 0.32, hex: '#b1a895' }));
const wT = ground(5, 8) + 0.05, wall = [2.9, 8.6, 8.4, 10.2];
stoneFace(k.at(0, wall[3]), wall[0], wall[1], ground(5, 10.4) - 0.2, wT, 0, { size: 0.55, row: 0.3, hex: '#c9b893', amt: 0.14, joint: '#8a7c62' });
for (const [x, s] of [[wall[0], -1], [wall[1], 1]]) stoneFace(k.at(x, (wall[2] + wall[3]) / 2, s * Math.PI / 2), -0.9, 0.9, ground(x, 10) - 0.2, wT, 0, { size: 0.55, row: 0.3, hex: '#c9b893', joint: '#8a7c62' });
floor(k, wall[0], wall[1], wall[2], wall[3], wT, '#8a8f5c');
const hedge = (x, z, a, b, i) => bush(k, x, z, ground(x, z), a, { h: b, seed: i, sub: 1, shadeHex: '#3a5a26', midHex: '#56803a', sunHex: '#7fa24a' });
[[-4.8, 8.9, 1.4, 0.45], [-2.6, 9.1, 1.3, 0.5], [-0.8, 8.7, 1.1, 0.42], [-5.4, 10.8, 1.2, 0.85]].forEach((v, i) => hedge(...v, i + 1));

await finish(k, {
  id: 'cheongsong-changyeongnu', name: '청송 찬경루', en: 'Changyeongnu Pavilion, Cheongsong', gu: '청송', enGu: 'Cheongsong', ...at,
  footprint: [[-7.6, -9], [7.6, -9], [8.9, 10.5], [-7.6, 10.5]],
  coll: [...posts(cols, F - 0.3, 0.2), slab([-x0, x0], [-Z - 0.1, z0], F), [-2.5, 2.5, -Z, zR, h.top, null, F - 0.35], ...posts(cols, h.top, 0.18).map(c => [...c, null, F]), ...up, [...wall, wT], [-0.6, 3, 9, 10.5, ground(1.2, 9.6) + 1], ...lump.slice(0, 3).map(([x, z, a, b, c]) => [x - a * 0.7, x + a * 0.7, z - c * 0.7, z + c * 0.7, ground(x, z) + b * 0.7])],
  notes: `Pavilion modelled from the ${KHS('Treasure 2049, 12-0020490000000-37')}: government pavilion on uncut bedrock with a heated room, inner columns, late Joseon frame. Four by four bays, hip and gable roof, room of two bays in the middle of the north side with a floor in front of it that lies 7 cm higher, projecting floor with railing on three sides, board doors and steps at both ends of the north side, two tiered brackets and no columns on the middle line follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0055212). The gable above the side with the name board, red posts, apron and green eaves, rocks, stone wall and hedges are read from the one official photograph. Centre, heading and the 14.5 by 17.5 m of the eaves follow the mapped outline. Estimated: that the board side faces the river to the south west, bay widths, floor height, single rocks, doors of the room, painted patterns (plain colours only) and the strokes on the board. The enclosing walls and the gate are left out.`,
});
