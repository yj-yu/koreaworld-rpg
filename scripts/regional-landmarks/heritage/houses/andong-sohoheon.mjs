// Sohoheon, Andong: the study of a scholar of the 1550s. Hall of three floored bays, a raised open floor in the fourth bay, and two heated
// rooms added in front of it, which gives a T plan.
// Documented: bays and rooms, hip and gable roof of the hall, gable roof of the rooms, plain beak brackets, railing round the raised floor and
// behind the rooms, four leaves between hall and raised floor, thin rails in the walls.
// From photographs: grey timber, white plaster, the raised floor on round posts before a fieldstone wall, a finial tile on the gable, brick chimney.
// No mapped outline. The raised floor looks down the slope, which falls to the west here, so the rooms lie to the north.
import { wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, quad, start } from './parts-site.mjs';
import { hall, signboard } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { tongue } from '../halls-south/parts-brackets.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { gableTimbers, range } from './parts-range.mjs';
import { deck, hollow, railing, stilts } from './parts-floor.mjs';

const at = { lat: 36.463785, lon: 128.663732, ry: Math.PI };
const { k, ground } = start({ ...at, seed: 475, wood: 'dark', tint: { timber: '#6f6050', timberDark: '#4b4037', board: '#6a5a4a', red: '#695a4a', soffit: '#a4967c' } });
const WHITE = '#e6e2d8', LEAF = '#6a503c', B = 2.45, X = 2 * B, Z = B, F = 1.12, Y = 0.42, r = 0.17, over = 1.5, rise = 2.35, lift = 0.45;

// ---- hall and raised floor ------------------------------------------------------------------------------------------
const white = { t: 'wall', fill: WHITE, rails: [0.32, 0.66], posts: 1 };
const shut = { t: 'plank', n: 2, sill: 0.42, side: 0.4, top: 0.84, leaf: LEAF, fill: WHITE };
const folded = { t: 'plank', n: 4, sill: 0.5, side: 0.16, top: 0.86, leaf: LEAF, fill: WHITE };
const lattice = { t: 'window', n: 2, kind: 'grid', sill: 0.24, side: 0.55, top: 0.8, foot: 0, paper: '#8b7c66', leaf: LEAF, fill: WHITE };
const h = hall(k, { bx: [B, B, B, B], bz: [B, B], y: F - 0.08, H: 2.72, B: 0.4, r, zone: WHITE, over, foot: 0.09, stone: null, roofing: null, fill: { s: [folded, folded, folded, null], n: [null, shut, shut, shut], w: [lattice, white] } });
const main = range(k, { a: -X - over, b: X + over, Z, over, plate: h.plate, eave: h.eave, rise, lift, split: 0.46, rows: 4, rafters: 0.42, gable: WHITE });
eaveTiles(k, { EX: X + over, EZ: main.EZ, eave: main.eave, lift, split: 0.46 }, { sides: 'snew' });
for (const F1 of Object.values(h.S)) for (const x of F1.P) {
  tongue(F1.f, x, h.top + 0.12, F1.d, 0.55, 0.1, { w: 0.13, h: 0.25, c: C.timber, n: 3 });
  F1.f.box(x - 0.36, x + 0.36, h.top + 0.1, h.top + 0.24, F1.d - 0.05, F1.d + 0.1, C.timber, { skip: 'nt' });
}
for (const s of [1, -1]) { // finial tile on the peak of each gable
  const x = s * (X + over - 0.46 * main.EZ), y = main.ridge + lift * 0.55 + 0.6;
  k.cyl(x, 0, y - 0.05, y + 0.18, 0.13, 0.2, 6, '#50565b'); k.cyl(x, 0, y + 0.18, y + 0.46, 0.2, 0.05, 6, '#5b6167', { cap: true });
}

const low = (x, z) => Math.min(ground(x, z), Y), nX = X + 0.62;
deck(k, [-X, X], [-Z, Z], F, { hex: '#8a7156' });
deck(k, [B, nX], [-Z - 0.6, -Z], F, { hex: '#7d664e' }); deck(k, [X, nX], [-Z, 3 * Z], F, { along: 'x', hex: '#7d664e' });
stilts(k, [[X, -Z], [X, 0], [X, Z], [B, -Z]], F - 0.1, ground, { r: 0.18 });
stilts(k, [-X, -B, 0].flatMap(x => [[x, Z], [x, -Z]]).concat([[-X, 0], [B, Z]]), F - 0.05, () => Y, { r: 0.17 });
for (const z of [-Z, 0, Z, 2 * Z, 3 * Z - 0.1]) k.beam([X - 0.4, F - 0.24, z], [nX + 0.08, F - 0.24, z], 0.16, 0.17, C.timber); // joists that carry the gallery
for (const x of [B + 0.1, X]) k.beam([x, F - 0.24, -Z + 0.4], [x, F - 0.24, -Z - 0.68], 0.16, 0.17, C.timber);
railing(k, [[nX - 0.06, 3 * Z], [nX - 0.06, -Z - 0.54], [B, -Z - 0.54]], F, { h: 0.52, gap: 0.62, c: '#7c6853', board: '#6f5b47' });
{ // partition behind the raised floor: four leaves between plastered panels cut by thin rails
  const f = k.at(B, 0, Math.PI / 2);
  for (const s of [1, -1]) panel(f, s > 0 ? 0.12 : -Z + 0.1, s > 0 ? Z - 0.1 : -0.12, F, h.top - 0.1, { t: 'door', n: 2, kind: 'straight', foot: 0.26, side: s > 0 ? 0.55 : 0.7, top: 0.84, sill: 0.08, paper: '#d9cfb6', leaf: LEAF, fill: WHITE });
  k.cyl(B, 0, F, h.top, 0.17, 0.16, 8, C.timber); k.beam([B, h.top - 0.17, -Z], [B, h.top - 0.17, Z], 0.2, 0.34, C.timber, { ends: '' });
  k.beam([B, h.top - 0.1, 0], [X, h.top - 0.1, 0], 0.22, 0.32, C.timber, { ends: '' });
  signboard(f, -1.25, h.top - 0.78, 0.12, { w: 1.5, h: 0.55, n: 3, tilt: 0.1, ground: '#3a342d' });
}

// ---- two heated rooms in front of the raised floor, ridge along z ---------------------------------------------------
// Local x of this frame runs back towards the hall, local z to the outer side of the rooms.
const w = k.at(1.5 * B, Z + B, Math.PI / 2), HW = 2.32, WZ = B / 2;
const small = { t: 'window', n: 2, kind: 'grid', sill: 0.3, side: 0.72, top: 0.74, foot: 0, paper: '#ded3ba', leaf: LEAF, fill: WHITE };
const door = { t: 'plank', n: 1, sill: 0.2, side: 0.75, top: 0.78, leaf: LEAF, fill: WHITE };
const g = hall(w, { bx: [B, B], bz: [B], y: F - 0.08, H: HW, B: 0.16, r: 0.13, zone: WHITE, over: 1, foot: 0, stone: null, square: true, roofing: null, skipCol: i => i === 2, ext: 0.1, fill: { s: [{ ...small, lit: true }, small], n: [door, small], w: [white] } });
const under = main.at;
range(w, { a: -B - 0.95, b: B + 1.6, ends: ['gable', 'joint'], Z: WZ, over: 1, end: 0.95, plate: g.plate, rise: 1.45, lift: 0.22, rows: 3, rafters: 0.46, gable: WHITE, clip: (x, y) => x < B - 0.8 || y > under(Z + B - x) - 0.1 });
{
  const f = w.at(-B, 0, -Math.PI / 2), ridge = g.plate + 0.28 + 1.45;
  gableTimbers(f.at(0, 0.64), { Z: WZ, plate: g.plate + 0.1, ridge: ridge + 0.05, out: 0.3, hex: C.timber, size: 0.17 });
}
// Fieldstone under the rooms and behind the posts of the raised floor.
stoneFace(k.at(X, 2 * Z, Math.PI / 2), -Z, Z, -0.75, F - 0.17, -0.08, { size: 0.5, row: 0.28, hex: '#8b8172', amt: 0.26 });
stoneFace(k.at(X - 1.2, 0, Math.PI / 2), -Z, Z - 0.05, -0.7, F - 0.17, 0, { size: 0.5, row: 0.28, hex: '#8b8172', amt: 0.26 });
stoneFace(k.at(1.5 * B, 3 * Z), -WZ, WZ, -0.55, F - 0.09, -0.06, { size: 0.45, row: 0.28, hex: '#8b8172' });
stoneFace(k.at(B, 2 * Z, -Math.PI / 2), -Z, Z, Y - 0.6, F - 0.09, -0.06, { size: 0.45, row: 0.28, hex: '#8b8172' });

// ---- base of the hall, step boards, chimney, wall along the edge of the terrace -------------------------------------
terrace(k, -X - 0.95, X - 1.22, -Z - 1, Z + 0.95, Y, { bottom: s => (s === 'e' ? -0.7 : s === 'w' ? 0.2 : -0.35), faces: 'snw', size: 0.7, row: 0.24, hex: '#9a917f', top: '#a99a80' });
for (const [f, a, b] of [[k.at(0, Z), -X, B], [k.at(0, -Z, Math.PI), -B, X], [k.at(-X, 0, -Math.PI / 2), -Z, Z]]) { hollow(f, a, b, Y, F, -0.12); deck(f, [a, b], [0.06, 0.62], F - 0.3, { t: 0.1, along: 'x', gap: 0.28, hex: '#7d664e' }); for (let x = a + 0.25; x < b; x += 1.15) f.box(x - 0.07, x + 0.07, Y - 0.05, F - 0.4, 0.42, 0.56, C.timberDark, { skip: 'nbt' }); }
{
  const x = B - 1.05, z = 3 * Z - 0.7, y = ground(x, z);
  for (let i = 0; i < 9; i++) k.box(x - 0.36, x + 0.36, y + i * 0.17 - (i ? 0 : 0.5), y + (i + 1) * 0.17 - 0.03, z - 0.3, z + 0.3, i % 2 ? '#5b5d5c' : '#6b6a65', { skip: 'b', amt: 0.12 });
  k.box(x - 0.44, x + 0.44, y + 1.53, y + 1.6, z - 0.38, z + 0.38, C.tile, { skip: '' });
  quad(k, x - 0.14, x + 0.14, y + 1.02, y + 1.3, z + 0.305, '#1c1a18');
}
const p = (x, z) => [x, z, ground(x, z)];
tiledWall(k, [p(3.3, 3 * Z + 0.7), p(3.3, 10.5), p(3.3, 13.4)], { h: 1.55, seg: 2.1, body: '#978a74' });
tiledWall(k, [p(3.3, -9.4), p(3.3, -6.4), p(3.3, -3.7)], { h: 1.55, seg: 2.1, body: '#978a74' });

await finish(k, {
  id: 'andong-sohoheon', name: '안동 소호헌', en: 'Sohoheon House, Andong', gu: '안동', enGu: 'Andong', ...at,
  footprint: [[-6.9, -4.4], [2.6, -4.4], [2.6, -9.6], [4, -9.6], [6.6, -4.4], [6.6, 8.6], [4, 13.6], [2.6, 13.6], [1, 8.6], [-6.9, 4.4]],
  coll: [[-X - 0.95, X, -Z, Z, F + 2.6], [B, X, Z, 3 * Z, F + 2.3], [3, 3.6, 3 * Z + 0.6, 13.4, 1.6], [3, 3.6, -9.4, -3.7, 1.6]],
  notes: `House modelled from the ${KHS('Treasure 475, 12-0004750000000-37')}: study of the 1550s, 4 by 2 bays with three floored bays and one raised open floor, two heated rooms in front, T plan, hip and gable roof over the hall and gable roof over the rooms, plain brackets, railing round the raised floor and behind the rooms. The four leaves between hall and raised floor follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0034631). Grey timber, plaster, stone wall under the raised floor, gable finials, chimney and garden wall are read from the official photographs. The map has no outline here: the model stands on the official point, and its heading (raised floor to the west) is inferred from the fall of the ground and the photographs. Estimated: bay widths (2.45 m), heights, doors of the rear side, length of the wall and the strokes on the signboard.`,
});
