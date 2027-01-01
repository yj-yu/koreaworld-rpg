// Main hall of Jeongsusa on Ganghwa, 1423: gable roof, brackets on the columns only, an open wooden porch added in front, flower vases carved into the middle doors.
// Run: node scripts/regional-landmarks/heritage/halls2-east/ganghwa-jeongsusa-main-hall.mjs
import { bay, quad } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, timberHall, trunk } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, shrub, stoneFace } from '../halls-chungcheong/parts-yard.mjs';
import { flowerBoard } from '../halls-yeongnam/parts-brackets.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from '../halls2-south/parts-names.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { LIT } from '../../../lib/modern-kit.mjs';
import { vaseLeaf } from './parts-blossoms.mjs';
import { lines, middles, setRows, shutEaves } from './parts-eaves.mjs';

const at = { lat: 37.607823, lon: 126.445354, ry: .2189, seed: 161 }, { k, G, up } = open(at);
const Y = 1.75, H = 2.75, FLOOR = .42, PORCH = 1.7, bx = [2.75, 3.1, 2.75], bz = [2.1, 2.1, 2.1, PORCH], f = up(Y), RED = '#7d3027', WHITE = '#e2ddcf';
const p = { ...DANCHEONG, column: RED, beam: '#74291f', plaster: WHITE, lintel: '#4d7f5c', bands: ['#c9a04a', '#a04434', '#3f6c94'], tongue: ['#5b8a62', '#98905c', '#4c7a58'], arms: ['#6a9468', '#4f8060', '#a0523f'], lip: '#d6c890', under: '#5f4030', block: '#bd934f', infill: '#8a9474', rafter: '#6f8a55', tip: '#a8b06a', barge: '#74281f', gable: '#7a2c23', gableWall: WHITE, soffit: '#a39a62', stone: '#b9ae98' };
const hole = { t: 'open' }, white = { t: 'wall', rails: [.52], posts: [0] };
const hall = timberHall(f, {
  bx, bz, colH: H, over: [1.9, 2.05], rise: 3.6, r: .23, p, lift: .5, pitch: .5, rafters: .5, bracketSides: '', set: { steps: 2, out: .32, h: .29 },
  faces: { s: [hole, hole, hole], n: [white, { t: 'door', leaves: 2, lattice: 'slat', foot: .3 }, white], e: [hole, white, white, white], w: [white, white, white, hole] },
});
// Front sets with curled tongues; the rear keeps the plain older kind.
setRows(f, hall, p, { steps: 2, out: .32, h: .29, tongues: ['up', 'up', 'up'], half: .5 }, { s: lines(bx) }, { corners: false });
setRows(f, hall, { ...p, tongue: ['#8d8660', '#7a7a58'], arms: ['#8d7d58', '#7f8462'] }, { steps: 2, out: .32, h: .29, tongues: ['down', 'blunt'], half: .5 }, { n: lines(bx) }, { corners: false });
eaveTiles(f, hall, { sides: 's', pitch: .5 }); ridgeEnds(f, hall, { size: .5, hex: '#c9c8c2' }); eaveBoards(f, hall, p.gable); shutEaves(f, hall, p.infill, 'sn');
for (const x of [-1, 1]) f.box(x * (hall.EX - .06) - .2, x * (hall.EX - .06) + .2, hall.eave + hall.lift - .04, hall.eave + hall.lift + .4, hall.EZ - .18, hall.EZ + .16, '#dcdad2', { skip: '' }); // white mortar on the front ends of the gable ridges
middles(bx).forEach(x => flowerBoard(f, x, hall.Z, hall.y1, .62, { hex: '#6f9870', core: '#d3b9a0', w: 1.15 }));

// Porch: boarded floor clear of the ground on stones, tie beams, ceiling, and the wall behind it on its own columns.
const zi = hall.Z - PORCH, inner = f.at(0, zi), xs = lines(bx), top = H + .1;
for (let i = 0; i < 12; i++) { const a = -hall.X + 2 * hall.X * i / 12, b = a + hall.X / 6 - .012; f.poly([[a, FLOOR, hall.Z + .1], [b, FLOOR, hall.Z + .1], [b, FLOOR, zi], [a, FLOOR, zi]], f.v('#8a6248', .1)); }
f.beam([-hall.X - .15, FLOOR - .1, hall.Z + .12], [hall.X + .15, FLOOR - .1, hall.Z + .12], .2, .24, p.beam, { ends: 'both' }); quad(f, -hall.X, hall.X, -.1, FLOOR - .2, hall.Z - .35, '#251c17');
for (const s of [-1, 1]) f.beam([s * hall.X, FLOOR - .1, zi], [s * hall.X, FLOOR - .1, hall.Z], .2, .24, p.beam, { ends: '' });
f.poly([[-hall.X, top + .5, zi], [hall.X, top + .5, zi], [hall.X, top + .72, hall.Z], [-hall.X, top + .72, hall.Z]].reverse(), '#7f8a58');
for (const x of xs) {
  if (Math.abs(x) < hall.X - .1) trunk(inner, [[x, 0, 0, .23], [x, top + .5, 0, .2]], RED, 8);
  f.beam([x, H - .3, hall.Z], [x, H - .3, zi], .2, .3, '#5a8a62', { ends: '' }); verse(f, x, hall.Z + .3, .62, 2.4, { ground: '#1f1e1f', ink: '#e9e6dc', w: .25 });
}
quad(inner, -hall.X, hall.X, H - .3, top + .52, .01, WHITE); inner.box(-hall.X, hall.X, H - .38, H - .16, -.05, .1, p.beam, { skip: 'new' });
middles(bx).forEach((x, i) => {
  const g = inner.at(x, .02), w = bx[i] - .42, y0 = FLOOR + .16, y1 = H - .4;
  g.box(-w / 2 - .02, w / 2 + .02, FLOOR, y0, -.05, .1, p.beam, { skip: 'new' });
  if (i === 1) { for (let j = 0; j < 4; j++) vaseLeaf(g, -w / 2 + w * j / 4 + .012, -w / 2 + w * (j + 1) / 4 - .012, y0, y1, { side: j % 2 ? 1 : -1 }); return; }
  // Side bays: a lattice leaf towards the middle, the opening, then the paper side of the leaf that is folded out.
  const m = i ? -1 : 1, X = (a, b) => [Math.min(a * m, b * m) * w / 2, Math.max(a * m, b * m) * w / 2], [a, b] = X(-1, -.34), [c, d] = X(-.34, .3), [e, h] = X(.3, 1);
  quad(g, c, d, y0, y1, -.02, '#17130f'); quad(g, c + .16, d - .16, y0 + .62, y0 + 1, -.01, '#a9762f', LIT);
  g.box(a, b, y0, y1, .02, .08, '#6a8a6c', { skip: 'n' }); quad(g, a + .06, b - .06, y0 + .42, y1 - .06, .085, '#e6e2d4'); quad(g, a + .06, b - .06, y0 + .06, y0 + .36, .085, '#5b8a6a');
  bay(g.at((e + h) / 2, .02), h - e, y0 - .2, y1, { ...p, door: '#8f7a54', lattice: '#8f7a54', panel: '#5b8a6a', motif: '#5b8a6a', paper: '#cfc4a4' }, { t: 'door', leaves: 1, lattice: 'grid', step: .15, foot: .22, head: .02 });
});
nameBoard(f, '大雄寶殿', { y: hall.y1 + .04, z: hall.Z + .78, size: .46, ink: '#ece9dd', ground: '#1f1c1b', rim: '#a5432f', edge: .1, lean: .3 });

// Tall base of large hewn granite, a flight at its left end, below it a bank of field stone that follows the steep ground.
const W = 5.6, zf = 5.35, z2 = 7.9, y2 = Y - 1.25, HEWN = { kind: 'ashlar', w: 1.9, h: .42, cap: .3, tone: ['#b7ac97', '#a99e89', '#c4baa6', '#b0a28a'], floorHex: '#b8ab92' };
terrace(k, block(W, zf, -4.7), Y, G, { ...HEWN, to: y2 - .05, skip: [1, 2, 3] });
for (const [a, b] of [[[W, zf], [W, -4.7]], [[-W, -4.7], [-W, zf]]]) stoneFace(k, a, b, Y, G, HEWN);
flight(k, -W - .95, zf - 2.3, 1.5, Y - .02, y2, { rise: .2, tread: .34, hex: '#bdb5a4', cheek: '#c8c1b1' }); k.box(-W - 1.85, -W, -3, Y - .02, zf - 3.6, zf - 2.3, '#b5aa95', { amt: .04 });
terrace(k, block(7.6, z2, zf - .1), y2, G, { tone: STONES.warm, w: 1.1, h: .55, cap: .26, floorHex: '#b0a488' });
flight(k, 5.6, z2, 2, y2, G(5.6, z2 + 2.2), { rise: .24, tread: .34, hex: '#b9b0a0', cheek: '#c2baa9' });
for (const [x, z, r, c] of [[-4.6, 6, .42, '#7a7440'], [-3.4, 6.1, .5, '#8f6a45'], [-2, 6, .4, '#5a7a42'], [-.4, 6.1, .46, '#8a7c48'], [1.2, 6, .42, '#7d5f3f'], [2.7, 6.1, .5, '#66803f'], [4.2, 6, .4, '#8f6a45']]) shrub(k, x, z, y2, r, c);
// Granite outcrop behind the left corner.
for (const [x, z, r] of [[-7.6, -2.6, 1.3], [-8.4, -.9, .9]]) shrub(k, x, z, G(x, z) - .2, r, '#9d9990');

await close(k, at, {
  id: 'ganghwa-jeongsusa-main-hall', name: '강화 정수사 법당', en: 'Main Hall of Jeongsusa Temple, Ganghwa', gu: '강화', enGu: 'Ganghwa', code: '12|0001610000000|23',
  footprint: [[-7.9, 8.2], [7.9, 8.2], [7.9, 5.1], [6.6, 5.1], [6.6, -6.2], [-6.6, -6.2], [-7.9, 1.6]], coll: [[-W, W, -4.7, zf, Y], [-hall.X, hall.X, -hall.Z, zi, Y + 6]],
  notes: 'Documented: hall of 1423 repaired in 1689, three bays by four, gable roof, brackets on the columns only and different in front and behind, because the front row with the porch was added later, middle doors carved with flowers in vases. Also documented (https://encykorea.aks.ac.kr/Article/E0050456): base of long stones in courses, natural foundation stones, grid lattice doors in the side bays. Place, heading and the 12.5 by 12 m of the roof follow the mapped outline, which is almost square; the front is taken to be the side that looks down the slope to the south. From the photographs by eye: red wind boards, white side walls, dark verse boards, side bays with one leaf folded out, porch floor on stones, white mortar at the ridge ends, tall base of hewn granite with a flight at its left end, a flight on the right below, rock behind. The flowers are a free drawing, not a copy of the carving. Estimated: bay widths, heights, depth of the porch, rear wall, the bank below the base.',
});
