// Daeungjeon of Bonghwangsa in Andong: five bays wide, facing north down its slope, strongly swelling front columns, and a different bracket row on every side.
// Run: node scripts/regional-landmarks/heritage/halls3/andong-bonghwangsa-daeungjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, block, flight, shrub, terrace } from '../halls-chungcheong/parts-yard.mjs';
import { sideDoor } from '../halls-yeongnam/parts-doors.mjs';
import { nameBoard, verse } from '../halls-yeongnam/parts-boards.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { setRows, shutEaves } from '../halls2-east/parts-eaves.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { field } from './parts-doors.mjs';
import { EVEN, lines, open, publish, spread, treads, walls } from './parts-site.mjs';

const at = { lat: 36.546651, lon: 128.93268, ry: -2.8348 }, { k, sea, ground } = await open({ ...at, seed: 2068, wood: 'painted' });
const Y = 1.95, Y2 = 0.55, f = k.at(0, 0, 0, Y), bx = [2.95, 3.05, 3.3, 3.05, 2.95], bz = [2.9, 2.95, 2.9], RED = '#83402f', OCHRE = '#dcb06a';
const p = { ...DANCHEONG, column: RED, beam: '#7b3a2c', plaster: OCHRE, transom: '#6d4a3a', door: '#7fa19b', lattice: '#8fb0aa', paper: '#c3cfca', panel: '#7d9f97', motif: '#93b1a8', lintel: '#6d7a62', bands: ['#a88a56', '#8c5040', '#5b7280'], tongue: ['#6f8067', '#97875d', '#5f7868'], arms: ['#73866e', '#8a5a45', '#64796a'], lip: '#b7a97e', block: '#a07a50', infill: '#57604c', rafter: '#74402f', tip: '#7f9a80', soffit: '#6d6a52', gable: '#7a3a2e', barge: '#54281f' };
const BARE = { ...p, tongue: ['#7a654b', '#836d52'], arms: ['#806a50', '#735e46'], lip: '#97805f', under: '#574534', block: '#8b7355', infill: '#8d7a56' };

// Entasis: the front columns are thickest a third of the way up, those at the rear are plain and thinner.
const front = bz.reduce((a, v) => a + v) / 2, bend = (x, z, t) => (z > front - 0.1 ? [0, 0, t < 0.2 ? 1.02 : t < 0.8 ? 1.2 : 0.8] : [0, 0, 0.92 - 0.08 * t]);
const leafy = { t: 'door', leaves: 4, lattice: 'slat', step: 0.22, foot: 0.24, head: 0.07, swing: 1.62 }, clay = field({ posts: [0.5], rails: [0.36, 0.72], wood: RED, tone: OCHRE }), side = { draw: sideDoor({ dw: 0.95, dh: 1.95, at: 0, wood: RED, panel: '#8b9a94', tone: OCHRE, rails: [0.36, 0.72] }) };
const set = { steps: 2, out: 0.31, h: 0.3, half: 0.44 };
const hall = timberHall(f, {
  bx, bz, colH: 3.05, kind: 'paljak', over: [2.65, 2.65], rise: 4.6, r: 0.27, p, bend, sides: 9, split: 0.5, lift: 0.75, pitch: 0.72, rows: 2, rafters: 1.1, set, bracketSides: ' ', props: true,
  faces: { s: [leafy, { ...leafy, open: [3] }, { ...leafy, open: [1, 2] }, { ...leafy, open: [0, 1] }, leafy], n: [clay, clay, clay, clay, clay], e: [clay, side, clay], w: [clay, side, clay] },
});
// Front: curled beaks on and between the columns. Ends: drooping ones on the columns. Rear: cut arms left without paint.
setRows(f, hall, p, { ...set, tongues: ['up', 'up', 'blunt'] }, { s: spread(bx, [1, 1, 2, 1, 1]) }, { corners: false });
setRows(f, hall, p, { ...set, tongues: ['down', 'blunt'] }, { e: spread(bz, [0, 0, 0]), w: spread(bz, [0, 0, 0]) }, { corners: false, fine: '' });
setRows(f, hall, BARE, { ...set, tongues: ['blunt'] }, { n: spread(bx, [0, 0, 0, 0, 0]) }, { fine: '', purlin: '#7a6248' });
shutEaves(f, hall, p.infill); eaveTiles(f, hall, { sides: 'sew', pitch: 0.72, hex: '#c9cac6', r: 0.08 }); ridgeEnds(f, hall, { size: 0.8 });
for (const x of lines(bx).slice(1, -1)) verse(f, x, hall.Z + 0.37, 0.6, 2.7, { ground: '#d8d4c6', ink: '#2b2825', w: 0.23 });
nameBoard(f, '大雄殿', { y: hall.y1 + 0.02, z: hall.Z + 0.86, size: 0.5, ground: '#26211d', ink: '#eee9da', frame: '#3b322a' });

// Upper bank of coursed field stone, flight in its middle, a strip of earth and a low bank before the gravel yard, slabs of the path in pairs.
const W = 10.6, zf = 7.0, zb = -7.1, z2 = 9.6, tone = STONES.warm, soil = '#a89a72';
terrace(k, block(W, zf, zb), Y, EVEN, { tone, w: 1.5, h: 0.36, cap: 0.16, deep: 6, floorHex: '#b5a78b' });
terrace(k, block(W + 1.2, z2, zf - 0.05), Y2, EVEN, { tone: STONES.rubble, w: 1.6, h: 0.27, cap: 0.12, deep: 5, floorHex: soil });
flight(k, 0, zf, 3, Y, Y2, { rise: 0.2, tread: 0.34, hex: '#b9a98a' }); flight(k, 0, z2, 3.2, Y2, 0, { rise: 0.18, tread: 0.36, hex: '#b9a98a' });
flight(k, -8.4, zf, 1.7, Y, Y2, { rise: 0.2, tread: 0.34, hex: '#a99a80' }); flight(k, -8.4, z2, 1.9, Y2, 0, { rise: 0.18, tread: 0.36, hex: '#a99a80' });
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.cyl(s * 0.5, z2 + 1.7 + i * 0.95, -0.15, 0.05, 0.44, 0.42, 7, '#c9c1ae', { cap: true });
{ // incense shelter and a small seated figure of stone on the lower strip
  const g = k.at(4.1, 8.5, 0, Y2); for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) g.box(s * 0.95 - 0.04, s * 0.95 + 0.04, -0.3, 1.35, z - 0.04, z + 0.04, '#4d4a48', { skip: 'tb' });
  g.box(-0.95, 0.95, 0.6, 0.68, -0.4, 0.4, '#5a5350'); for (const s of [-1, 1]) g.poly([[-1.15 * s, 1.3, 0.6 * s], [1.15 * s, 1.3, 0.6 * s], [1.15 * s, 1.62, 0], [-1.15 * s, 1.62, 0]], '#55595c');
  g.poly([[-1.15, 1.29, -0.6], [1.15, 1.29, -0.6], [1.15, 1.29, 0.6], [-1.15, 1.29, 0.6]], '#3c3a38');
  const b = k.at(6.2, 8.4, 0, Y2); b.cyl(0, 0, -0.3, 0.3, 0.42, 0.36, 8, '#aaa497', { cap: true }); b.cyl(0, 0, 0.3, 0.52, 0.38, 0.32, 8, '#b4aea2', { cap: true }); b.cyl(0, 0, 0.5, 0.92, 0.27, 0.17, 8, '#b4aea2', { cap: true }); b.cyl(0, 0, 0.92, 1.2, 0.12, 0.1, 7, '#b9b3a7', { cap: true });
}
oldTree(k, -9.9, 8.1, Y2, { h: 3.6, r: 1.2, girth: 0.16, seed: 4, sunHex: '#8a9a45' });
for (const [x, z, r] of [[-5.6, 8.2, 0.35], [-3.2, 8.4, 0.3], [2.4, 8.2, 0.32], [8.3, 8.3, 0.45]]) shrub(k, x, z, Y2, r, '#6d8440');

await publish(k, {
  id: 'andong-bonghwangsa-daeungjeon', name: '안동 봉황사 대웅전', en: 'Daeungjeon Hall of Bonghwangsa Temple, Andong', gu: '안동', enGu: 'Andong', ...at, code: '12-0020680000000-37', level: sea + ground(0, 11),
  footprint: [[-W - 1.4, zb - 0.6], [W + 1.4, zb - 0.6], [W + 1.4, z2 + 1.2], [2, z2 + 1.2], [2, 16.6], [-2, 16.6], [-2, z2 + 1.2], [-W - 1.4, z2 + 1.2]],
  coll: [[-W, W, zb, zf, Y], [-W - 1.2, W + 1.2, zf, z2, Y2], walls(hall, Y), ...[0, -8.4].flatMap(x => [...treads(x, zf, x ? 1.7 : 3, Y, Y2, { rise: 0.2, tread: 0.34 }), ...treads(x, z2, x ? 1.9 : 3.2, Y2, 0, { tread: 0.36 })]), [-1.1, 1.1, z2 + 1.2, 16.5, 0.05], [3, 5.2, 8, 9, Y2 + 1.6], [5.8, 6.6, 8, 8.8, Y2 + 1.2]],
  notes: {
    documented: 'front of five bays, bracket sets that differ between the front, the ends and the rear, hall of the late seventeenth century repaired in the nineteenth. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0024071) adds three bays in depth, hip and gable roof with flying rafters, front columns with a strong swelling, a high base of field stone, white porcelain knobs on the eave tiles (drawn as pale round tile ends) and the front to the north. That the rear is left without paint is told in the Heritage Wiki of the Academy of Korean Studies.',
    seen: 'pale lattice doors with some leaves standing open, ochre plaster in red timbers at the ends and the rear, props under the corners, board in white letters, two banks with the flight in the middle, slabs of the path in pairs, incense shelter, small stone figure.',
    estimated: 'bay widths and heights, the exact form of each bracket row, number of sets between the columns, strokes on the verse boards. Place, heading and the 20.5 by 14 m of the eaves follow the mapped outline. The yard is levelled.',
    left: 'painted beams on the rear should be bare too, only its brackets are; the painted coffers and phoenixes of the ceiling, the shrine to the right.',
  },
});
