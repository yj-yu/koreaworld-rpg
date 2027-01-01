// Daeungjeon of Ansimsa in Cheongju: once a hipped hall of three bays by three, cut down to two bays deep; it kept its brackets on all four sides under a gable roof.
// Run: node scripts/regional-landmarks/heritage/halls2-east/cheongju-ansimsa-daeungjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { nameBoard } from '../halls2-south/parts-names.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { planks } from '../halls2-south/parts-walls.mjs';
import { lines, middles, setRows, shutEaves } from './parts-eaves.mjs';

const at = { lat: 36.552562, lon: 127.413276, ry: -1.12, seed: 664 }, { k, G, up } = open(at);
const Y = 1.2, bx = [2.6, 3.3, 2.6], bz = [2.7, 2.7], f = up(Y);
const p = { ...DANCHEONG, column: '#84372d', beam: '#78332a', plaster: '#78332a', transom: '#78332a', door: '#4f9a80', lattice: '#4f9a80', paper: '#c3d2c4', panel: '#5aa38b', motif: '#5aa38b', lintel: '#4d9682', bands: ['#c99b52', '#a2443a', '#35678c'], tongue: ['#458a72', '#6da28a', '#3a7a66'], arms: ['#4d957e', '#3f8068', '#a0523e'], lip: '#d3bd8c', under: '#7c3a2e', block: '#c49a5c', infill: '#27493f', bud: '#c9705c', rafter: '#8a3d30', tip: '#5fa48c', barge: '#8f382c', gable: '#9f3e2e', gableWall: '#27493f', soffit: '#4f7a68', stone: '#aca28e' };
const door = (leaves, foot = .16) => ({ t: 'door', leaves, lattice: 'diag', step: .21, foot, head: .08 });
const boards = planks({ hex: '#96412f', rails: [], posts: [-.36, .36], wood: '#84372d' });
const hall = timberHall(f, {
  bx, bz, colH: 2.65, over: [2, 2.1], rise: 3.15, r: .24, p, lift: .4, pitch: .5, rafters: .62, bracketSides: '', // no plate beam: the sets stand on the narrow lintel
  set: { steps: 3, out: .3, h: .3 },
  faces: { s: [door(3), { ...door(4), lit: [1, 2] }, door(3)], n: [boards, planks({ hex: '#96412f', posts: [0], wood: '#84372d' }), boards], e: [{ ...door(2, .3), head: .1 }, boards], w: [boards, { ...door(2, .3), head: .1 }] },
});
// Three steps of tongues, the fourth with a lotus bud; two sets in the middle bay, one in the others and in each side bay.
const x = lines(bx), z = lines(bz), along = [...x.slice(1, -1), ...middles(bx).filter(v => v), -.55, .55], side = [...z.slice(1, -1), ...middles(bz)];
setRows(f, hall, p, { steps: 3, out: .3, h: .3, tongues: ['up', 'up', 'up', 'bud'], half: .4 }, { s: along, e: side, w: side, n: [...x.slice(1, -1), ...middles(bx)] });
eaveTiles(f, hall, { sides: 's', pitch: .5 }); ridgeEnds(f, hall, { size: .5 }); eaveBoards(f, hall, p.gable); shutEaves(f, hall, p.infill, 'sn');
nameBoard(f, '大雄殿', { y: hall.y1 + .22, z: hall.Z + 1, size: .52, ink: '#211d1b', ground: '#eceade', rim: '#7a3a2e', edge: .1, lean: .32, weight: .15 });

// Field stones: the base of the hall, a planted bank before it, rough steps between clipped bushes.
const W = 5.7, zf = 4.3, z2 = 7.2, y2 = Y - .75, FIELD = { tone: STONES.rubble, w: .7, h: .3, floorHex: '#c0b296' };
terrace(k, block(W, zf, -3.8), Y, G, { ...FIELD, skip: [2] });
terrace(k, block(W + .9, z2, zf - .1), y2, G, { ...FIELD, floorHex: '#9c8f63' });
flight(k, 0, zf, 2.6, Y, y2, { rise: .19, tread: .36, hex: '#8d8576' }); flight(k, 0, z2, 2.8, y2, G(0, z2 + 2.4), { rise: .22, tread: .36, hex: '#8d8576' });
// A low spreading pine on the left, round bushes on the right.
const pine = (x, z, r, h, c) => { const a = k.rng() * 3; k.cyl(x, z, y2 - .2, y2 + h, .13, .08, 6, '#5d4735'); for (const [u, v, q, s] of [[0, 0, .12, 1], [-.75, .2, 0, .7], [.8, -.1, .02, .74], [.1, .7, -.1, .62]]) shrub(k, x + r * u, z + r * v * Math.cos(a * .2), y2 + h + q, r * s, c); };
pine(-4.1, 5.9, .95, .85, '#4f6f34');
for (const [u, v, r, c] of [[2.5, 5.7, .8, '#54772f'], [3.9, 6.1, .7, '#a3943c'], [4.9, 5.4, .85, '#8f8a3a'], [5.6, 6.3, .6, '#5c7a3a'], [-2.3, 6.3, .45, '#9a9240'], [-5.9, 6.3, .5, '#8c8c42']]) shrub(k, u, v, y2, r, c);
for (const s of [-1, 1]) {
  addStoneLantern(k.b, { x: s * 6.1, z: z2 + 1, y: G(s * 6.1, z2 + 1), scale: .85 });
  const u = s * 4.6, v = z2 + .9, y = G(u, v); k.box(u - .3, u + .3, y - .8, y + .62, v - .16, v + .16, '#b9b7af'); k.poly([[u - .19, y + .12, v + .166], [u + .19, y + .12, v + .166], [u + .12, y + .44, v + .166], [u, y + .54, v + .166], [u - .12, y + .44, v + .166]], '#83827c'); // small carved stones
}

await close(k, at, {
  id: 'cheongju-ansimsa-daeungjeon', name: '청주 안심사 대웅전', en: 'Daeungjeon Hall of Ansimsa Temple, Cheongju', gu: '청주', enGu: 'Cheongju', code: '12|0006640000000|33',
  footprint: [[-6.8, 8.6], [6.8, 8.6], [6.8, -5], [-6.8, -5]], coll: [[-W, W, -3.8, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: three bays by two under a gable roof, probably larger and roofed otherwise before several repairs, bracket sets on and between the columns. Also documented (https://encykorea.aks.ac.kr/Article/E0034855): base of field stones, natural foundation stones, no plate beam under the brackets, three bracket steps, three tongues that turn up under a fourth with a lotus bud; brackets on the sides too, which is rare for a gable roof (https://dh.aks.ac.kr, 청주 안심사 대웅전). The map has no outline of the hall: it stands on the official point and faces down the slope to the west south west, an inference from the elevation data and from the bank that rises behind it in the photographs. From the photographs by eye: vermilion wind boards, columns and side planks, green diagonal lattice, white board with black letters, clipped pine and bushes, two lanterns, two small carved stones, rough steps. Estimated: all dimensions, number of sets between the columns, the rear wall.',
});
