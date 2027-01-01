// Daeungjeon of Unsusa in Busan: a small gable hall of 1655 with brackets on the columns only and stone lower halves under its corner columns.
// Run: node scripts/regional-landmarks/heritage/halls2-south/busan-unsusa-daeungjeon.mjs
import { quad, bar } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight } from '../halls-chungcheong/parts-yard.mjs';
import { nameBoard } from './parts-names.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { stonePost } from './parts-stone.mjs';

const at = { lat: 35.183582, lon: 129.012698, ry: -1.8531, seed: 1896 }, { k, G, up } = open(at);
const Y = 2, f = up(Y), CREAM = ['#cdbb97', '#d6c6a4', '#bfac88', '#d9ccb0', '#c5b596'];
const p = { ...DANCHEONG, column: '#8c3626', beam: '#7f2f22', plaster: '#d9ae6c', transom: '#7f2f22', door: '#3f8a74', lattice: '#3f8a74', paper: '#b2c9b6', panel: '#4c9a83', motif: '#b7753f', gable: '#a8301c', gableWall: '#c9a67a', barge: '#7d2417', infill: '#c79f63', bud: '#c86a58', tip: '#58a48b' };
const S = 2.2, M = 2.9, teal = { t: 'door', leaves: 2, lattice: 'grid', step: .17, foot: .22, head: .06 }, ochre = { t: 'wall', rails: [.3] };
const hall = timberHall(f, {
  bx: [S, M, S], bz: [2.05, 2.5, 2.1], colH: 2.65, over: [1.6, 1.95], rise: 2.75, r: .2, p, lift: .34, rafters: .5, pitch: .4,
  set: { steps: 2, out: .32, h: .29, tongues: ['bud', 'bud', 'bud'], half: .6 }, between: { s: [0, 0, 0], n: [0, 0, 0] },
  faces: { s: [teal, { ...teal, open: [0, 1], swing: 1.5 }, teal], n: [ochre, ochre, ochre], e: [{ ...teal, leaves: 1, open: [0], back: '#e8e2d0' }, { ...ochre, posts: [0] }, ochre], w: [ochre, { ...ochre, posts: [0] }, { ...teal, leaves: 1 }] },
});
for (const sx of [-1, 1]) for (const sz of [-1, 1]) stonePost(f, sx * hall.X, sz * hall.Z, { r: .255, h: 1.35 });
eaveTiles(f, hall, { sides: 'sn', pitch: .4 }); ridgeEnds(f, hall); eaveBoards(f, hall, p.gable);

// Painted plaster between the bracket sets: a pale field with bamboo, over it a small lotus board that props the purlin.
for (const [x, w] of [[-(M + S) / 2, S], [0, M], [(M + S) / 2, S]]) {
  const y = hall.y1 + .1, h = hall.plate - y - .06, a = w / 2 - .52, z = hall.Z - .012, g = f.at(x, z);
  quad(g, -a, a, y, y + h, 0, '#e0c48e');
  for (const s of [-1, 1]) { bar(g, s * a * .55, y + .06, s * a * .72, y + h - .08, .03, .008, '#4b5a48'); for (let i = 0; i < 4; i++) bar(g, s * a * (.6 + .03 * i), y + h * (.35 + .15 * i), s * a * (.6 + (i % 2 ? .3 : -.22)), y + h * (.22 + .17 * i), .045, .012, '#5d6f55'); }
  for (const [r, d, c] of [[.3, .1, '#3d7a66'], [.21, .13, '#b7603f'], [.12, .16, '#d8bd7c']]) g.poly([[-r * .6, y, d], [r * .6, y, d], [r, y + h * .55, d], [r * .5, y + h * .8 * (r + .7), d], [0, y + h * .62, d], [-r * .5, y + h * .8 * (r + .7), d], [-r, y + h * .55, d]], c);
}
nameBoard(f, '大雄殿', { y: hall.y1 + .06, z: hall.Z + .5, size: .44, ink: '#d8a63e', rim: '#7c3424', ground: '#221c18', lean: .3 });

// Cream ashlar: a wide lower terrace, the low base of the hall on it, the broad flight in the middle and two at the sides.
const W = 8.6, zf = 7.2, y0 = Y - .42;
terrace(k, block(5, 4.55, -4.5), Y, G, { kind: 'ashlar', w: 1.4, h: .42, tone: CREAM, floorHex: '#b9aa8c', to: y0, cap: .2 });
terrace(k, block(W, zf, -5.2), y0, G, { kind: 'ashlar', w: 1.15, h: .5, tone: CREAM, floorHex: '#b8a78a', cap: .24, skip: [2] });
flight(k, 0, 4.55, 2, Y, y0, { hex: '#d6c9aa' });
flight(k, 0, zf, 2.9, y0, G(0, zf + 4.2), { rise: .2, tread: .34, hex: '#d9ccae', cheek: '#c9b995' });
flight(k, -W, 5.4, 1.7, y0, G(-W - 4.5, 5.4), { turn: -Math.PI / 2, rise: .22, tread: .3, hex: '#cfc0a0', cheek: '#bfae8b' });

await close(k, at, {
  id: 'busan-unsusa-daeungjeon', name: '부산 운수사 대웅전', en: 'Daeungjeon Hall of Unsusa Temple, Busan', gu: '부산 사상구', enGu: 'Sasang-gu, Busan', code: '12|0018960000000|21',
  footprint: block(8.8, 11.4, -5.6), coll: [[-W, W, -5.2, zf, y0], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: built 1647 to 1655, three bays by three, gable roof, bracket sets on the columns only, richer in front than behind, corner columns standing on round stone posts for about half their height, 48.6 m2. Place, heading and the 10.5 m square of the eaves follow the mapped outline; the front is taken to the west, where two small halls flank it from behind as in the photographs. From the photographs by eye: turquoise lattice doors, ochre side walls, red wind boards, gilt letters on a dark board, two tiers of cream ashlar with a broad flight. Estimated: bay widths, heights, bracket carving, the bamboo on the panels between the sets, depth of the terrace, the flight on the left. The slope of the elevation data is steeper than the terraced yard, so the wall stands higher at its left end.',
});
