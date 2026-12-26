// Yeongsanjeon of Magoksa in Gongju, 1651: long low hall of the thousand Buddhas, brackets on the columns only, lotus struts between them, bare gables with crooked posts.
// Run: node scripts/regional-landmarks/heritage/halls2-east/gongju-magoksa-yeongsanjeon.mjs
import { C, roof } from '../../gangwon/wonju-hanok.mjs';
import { bay, quad } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, trunk } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { gablePlaster, purlins, rafterCeiling, underside } from '../halls2-south/parts-truss.mjs';
import { lines, middles, setRows, shutEaves, strut } from './parts-eaves.mjs';
import { charBoard } from './parts-names.mjs';

const at = { lat: 36.557776, lon: 127.011693, ry: 1.354, seed: 800 }, { k, G, up } = open(at);
const Y = 1.35, H = 2.85, f = up(Y), { PI } = Math, bx = Array(5).fill(3.05), bz = [2.6, 2.6, 2.6], X = 7.625, Z = 3.9;
const p = { ...DANCHEONG, column: '#603236', beam: '#5d3034', transom: '#4b3a48', door: '#45a093', lattice: '#45a093', paper: '#7fb7aa', panel: '#54ab9c', motif: '#8fc4b4', lintel: '#3d6f62', bands: ['#c08c3e', '#9c3f35', '#3c5a88'], tongue: ['#477a66', '#a8804a', '#3b6b5a'], arms: ['#4a7f6a', '#8a4638', '#5a8f78'], lip: '#cdb684', block: '#b98a4c', infill: '#7a5a38' };
const WOOD = '#6b3a34', OCHRE = '#cca75c', RED = '#a03a2a';
Object.assign(C, { red: '#7a3a2e', redDark: RED, greenHi: '#6f9a80', soffit: '#6f7a5c', green: p.lintel, board: OCHRE });

// Roof without wind boards. Its underside is open to view at both ends.
const set = { steps: 2, out: .3, h: .27 }, reach = .6, y1 = H + .13, plate = y1 + .16 + 3 * .27, EX = 9.2, EZ = 5.95, seat = plate + .02 + .28 * reach, eave = plate + .36 - .28 * (EZ - Z - reach), rise = 3.35, lift = .42;
roof(f, { EX, EZ, eave, rise, kind: 'matbae', lift, pitch: .5, rows: 3, rafters: .62, double: true, plate: seat - .12, wallX: X, wallZ: Z, rafterCol: '#7a3a2e', tip: '#6f9a80', buried: true });
const h = { X, Z, y1, plate, reach, EX, EZ, eave, rise, lift, GX: EX }, top = underside({ eave, rise, EZ });
eaveTiles(f, h, { sides: 's', pitch: .5 }); ridgeEnds(f, h, { size: .5 });
f.box(.15 - EX, EX - .15, eave + rise - .25, eave + rise + lift * .55 + .04, -.14, .14, C.ridge, { skip: 'b' }); // tiles packed under the lifted ridge ends
for (const s of [-1, 1]) { const a = s * (X - .1), b = s * (EX - .2); rafterCeiling(f, { x0: Math.min(a, b), x1: Math.max(a, b), Z, top, plaster: '#9aa07c', wood: '#7a3a2e', pitch: .55 }); }
purlins(f, { x0: -EX + .4, x1: EX - .4, Z, top, wood: '#7a4a3a', size: .22 });

// Front and rear: carved work in front, plain cut arms and struts behind.
const xs = lines(bx), zs = lines(bz), door = { t: 'door', leaves: 4, lattice: 'grid', step: .17, foot: .2, head: .07 }, wall = { t: 'wall', rails: [.4, .76], posts: [0] };
for (const [turn, front] of [[0, true], [PI, false]]) {
  const g = f.at(0, 0, turn);
  for (const x of xs) { trunk(g, [[x, .1, Z, .24], [x, 1.2, Z, .25], [x, H, Z, .21]], p.column, 8); g.box(x - .36, x + .36, -.1, .14, Z - .3, Z + .34, '#a59d8e', { amt: .12 }); }
  middles(bx).forEach((x, i) => {
    const b = g.at(x, Z), w = bx[i] - .36, mid = i === 2;
    bay(b, w, .06, H - .33, front && mid ? { ...p, paper: '#edf0ea' } : { ...p, plaster: OCHRE }, front ? { ...door, ...(mid && { open: [1, 2] }), ...(i === 3 && { lit: [1, 2] }) } : mid ? { t: 'door', leaves: 2, lattice: 'slat', foot: .3 } : wall);
    if (front) for (const u of [-.8, 0, .8]) g.at(x + u, Z).poly([[-.05, .1, .118], [.05, .1, .118], [.05, .2, .118], [-.05, .2, .118]], '#2a2426'); // vents in the sill
    strut(b.at(0, 0), y1 - .04, .68, front ? { hex: '#96713f', petals: ['#c98f86', '#dcb9a4', '#b9685c'], block: p.block } : { hex: '#8a6a48', block: '#8a6a48', w: .5 });
    for (const [u, q] of [[-w / 2 + .1, 1], [w / 2 - .1, -1]]) if (front) p.bands.forEach((c, m) => { const e = u + q * m * .15; quad(b, Math.min(e, e + q * .11), Math.max(e, e + q * .11), H - .31, H - .02, .122, c); });
  });
  g.beam([-X - .3, H - .17, Z], [X + .3, H - .17, Z], .23, .33, p.lintel, { ends: 'both', top: false }); g.beam([-X - .35, H + .06, Z], [X + .35, H + .06, Z], .3, .15, p.beam, { ends: 'both' });
}
setRows(f, h, p, { ...set, tongues: ['up', 'down', 'blunt'], half: .46 }, { s: xs }, { corners: false });
setRows(f, h, { ...p, tongue: ['#7a6448'], arms: ['#7d5a40', '#6c5a40'] }, { ...set, tongues: ['blunt'], half: .46 }, { n: xs }, { corners: false });
shutEaves(f, h, p.infill, 'sn');

// Gables: ochre plaster between posts and beams left as crooked as they grew, a small door beside the front corner.
for (const s of [-1, 1]) {
  const g = f.at(0, 0, s * PI / 2), front = -s * Z, post = (u, y, r, bend) => trunk(g, [[u, .1, X, r], [u + bend, y * .45, X, r * 1.05], [u, y, X, r * .85]], WOOD, 6);
  gablePlaster(f, s * X, s, { Z, y0: -.05, top, hex: OCHRE, inner: false });
  zs.slice(1, -1).forEach((z, i) => { post(-s * z, top(z) - .1, .19, i ? .12 : -.09); g.box(-s * z - .3, -s * z + .3, -.1, .14, X - .2, X + .34, '#a59d8e', { amt: .12 }); });
  for (const [a, b, y, sag] of [[-Z, zs[1], .16, 0], [zs[1], zs[2], .16, 0], [zs[2], Z, .16, 0], [-Z, zs[1], H - .16, .03], [zs[1], zs[2], 1.75, .1], [zs[2], Z, H - .16, .02], [...(s > 0 ? [zs[2], Z] : [-Z, zs[1]]), 1.5, -.05], [zs[1], zs[2], H + .75, .16]]) { // each beam in two lengths with a sag in the middle
    const m = (a + b) / 2; g.beam([a, y, X + .02], [m, y + sag, X + .02], .2, .2, WOOD, { ends: '' }); g.beam([m, y + sag, X + .02], [b, y, X + .02], .2, .2, WOOD, { ends: '' });
  }
  const d = g.at((front + -s * zs[2]) / 2, X + .03); bay(d, 1.15, .22, 2.35, { ...p, beam: WOOD, paper: s < 0 ? '#dfe9e4' : p.paper }, { t: 'door', leaves: 1, lattice: 'grid', foot: .22, head: .05, ...(s < 0 && { open: [0] }) });
}
charBoard(f, '靈山殿', { y: y1 + .06, z: Z + .78, size: .6, ink: '#ece8dc', ground: '#1d1b1c', rim: '#4f3a34', edge: .1, lean: .3, weight: .12 });
for (const x of xs) verse(f, x, Z + .32, .5, 2.5, { ground: '#1b1c22', ink: '#e9e6dc', w: .33 });

// Two banks of field stone with plants on the lower one, rough stairs through both.
const W = 8.9, zf = 5.7, z2 = 8.3, y2 = Y - .85, FIELD = { tone: STONES.rubble, w: .9, h: .4, floorHex: '#b6a88c' };
terrace(k, block(W, zf, -5.2), Y, G, { ...FIELD, skip: [2] }); terrace(k, block(W + .5, z2, zf - .1), y2, G, { ...FIELD, floorHex: '#8f8a5a' });
flight(k, 0, zf, 2.7, Y, y2, { rise: .21, tread: .34, hex: '#a39b8c' }); flight(k, 0, z2, 3.4, y2, G(0, z2 + 2.4), { rise: .22, tread: .36, hex: '#a39b8c' });
for (const [x, z, r, c] of [[-8.2, 7.4, .95, '#8d6438'], [-7.3, 7.7, .7, '#8f7a3a'], [-2.6, 7.2, .4, '#7f9a3e'], [-3.3, 7.4, .32, '#c2a23a'], [2.5, 7.1, .42, '#8aa040'], [5.2, 7.4, .3, '#b08a40'], [6.6, 7.3, .34, '#6f8a3c'], [8, 7.3, .4, '#a8923a']]) shrub(k, x, z, y2, r, c);
for (const x of [3.1, 5.1]) { const y = G(x, z2 + .7); k.box(x - .28, x + .28, y - .6, y + .85, z2 + .5, z2 + .68, '#b7b9ba'); } // name stones

await close(k, at, {
  id: 'gongju-magoksa-yeongsanjeon', name: '공주 마곡사 영산전', en: 'Yeongsanjeon Hall of Magoksa Temple, Gongju', gu: '충남 공주시', enGu: 'Gongju, Chungnam', code: '12|0008000000000|34',
  footprint: [[-9.6, 8.8], [9.6, 8.8], [9.6, -6.6], [-9.6, -6.6]], coll: [[-W, W, -5.2, zf, Y], [-X, X, -Z, Z, Y + 6]],
  notes: 'Documented: repaired in 1651 and the oldest building of the temple, five bays by three, gable roof, brackets on the columns only. Also documented (https://encykorea.aks.ac.kr/Article/E0017289): base of field stones, two bracket steps outside, one strut in every bay, a trapezoid carved as a lotus in front and plain behind, front tongues curled up or down and cut arms behind, posts and beams of naturally bent timber. Place and heading follow the mapped outline of 19 by 13.5 m, which is a little deeper than the eaves drawn here and seems to take in part of the bank. From the photographs by eye: turquoise lattice doors, the middle bay open, ochre gables without wind boards, red barge boards, a side door by the front corner, dark verse boards, two planted banks with rough stairs, name stones. The strokes on the name board are simplified. Estimated: bay widths, heights, rear wall, the second gable, how each timber bends, the height of the banks.',
});
