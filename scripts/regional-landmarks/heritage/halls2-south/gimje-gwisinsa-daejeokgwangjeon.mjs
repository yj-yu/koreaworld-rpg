// Daejeokgwangjeon of Gwisinsa in Gimje: a tall unpainted gable hall whose five bays are only as wide as two door leaves each.
// Run: node scripts/regional-landmarks/heritage/halls2-south/gimje-gwisinsa-daejeokgwangjeon.mjs
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { BARE, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { nameBoard } from './parts-names.mjs';
import { ogee } from './parts-paint.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';

const at = { lat: 35.745317, lon: 127.046956, ry: .3, seed: 826 }, { k, G, up } = open(at);
const Y = .75, f = up(Y), bx = [2.1, 2.4, 2.7, 2.4, 2.1];
const p = { ...BARE, column: '#6b4934', beam: '#5e402e', lintel: '#70503a', plaster: '#eae6da', bands: ['#7a5a42', '#6b4a36', '#7a5a42'], tongue: ['#6e4d38', '#7a563e', '#654633'], arms: ['#7d5a42', '#6a4a37', '#83604a'], lip: '#94705a', under: '#4a3326', block: '#87644c', infill: '#4c3529', rafter: '#5f4332', tip: '#8a6a52', barge: '#4b3425', gable: '#76695c', gableWall: '#e2dccd', soffit: '#7a6350' };
// Two diagonal lattice leaves in each bay, over a white plinth band with a vent under every leaf.
const door = side => ({ draw(b, w, y0, y1) {
  const h = .42; quad(b, -w / 2, w / 2, y0, y0 + h, 0, b.v('#e4dfd2', .04));
  for (const s of [-1, 1]) b.poly(Array.from({ length: 6 }, (_, i) => [s * w * .24 + .075 * Math.cos(i * Math.PI / 3), y0 + .2 + .075 * Math.sin(i * Math.PI / 3), .01]), '#2b2622');
  panel(b, -w / 2, w / 2, y0 + h, y1, { t: 'door', n: 2, kind: 'diag', side, sill: .16, top: .9, foot: .13, wood: '#5e402e', leaf: '#5a3e2d', paper: '#b9ab91', fill: '#5a4031', over: '#5a4031' });
} });
const white = { t: 'wall', rails: [.08, .8], posts: [-.36, .36] };
const hall = timberHall(f, {
  bx, bz: [2.6, 2.75, 2.6], colH: 3.6, over: [1.2, 2.25], rise: 3.6, r: .25, p, lift: .34, rafters: .56, pitch: .46,
  set: { steps: 3, out: .29, h: .25, tongues: ['up', 'up', 'up', 'blunt'], half: .38 }, between: { s: [1, 1, 1, 1, 1], n: [1, 1, 1, 1, 1] },
  faces: { s: [door(.24), door(.36), door(.44), door(.36), door(.24)], n: [white, white, { t: 'door', leaves: 2, lattice: 'slat', foot: .3 }, white, white], e: [white, { ...white, posts: [-.4, 0, .4] }, white], w: [white, { ...white, posts: [-.4, 0, .4] }, { t: 'door', leaves: 1, lattice: 'slat', foot: .25 }] },
});
eaveTiles(f, hall, { sides: 'sn', pitch: .46, hex: '#c9c6bc' }); ridgeEnds(f, hall, { size: .5 }); eaveBoards(f, hall, p.gable);
let x = -hall.X;
for (const w of bx) { for (const u of [.25, .75]) for (const [turn, sign] of [[0, 1], [Math.PI, -1]]) ogee(f.at(0, 0, turn).at(sign * (x + w * u), hall.Z - .015), hall.y1 + .02, w / 4 - .16, .5, '#e6e0d0'); x += w; }
nameBoard(f, '大寂光殿', { y: hall.y1 + .06, z: hall.Z + .98, size: .37, rows: 2, ink: '#efece2', ground: '#33281f', rim: '#5a4030', edge: .07, lean: .3 });

// Old terrace of upright slabs under capstones with a kerb on top, four worn steps, planting along its foot.
const W = 7.6, zf = 6, L = { kind: 'ashlar', w: 1.9, h: .72, cap: .2, floorHex: '#c0ab8c', tone: ['#a99c86', '#b8ab94', '#988c79', '#b0a288'] };
terrace(k, block(W, zf, -5.3), Y, G, L);
terrace(k, block(8.9, 8.4, zf - .2), -.42, G, { tone: STONES.warm, w: .75, h: .34, floorHex: '#8f8a5e', skip: [2] });
flight(k, 0, zf, 2.1, Y, G(0, 8.6) + .1, { rise: .24, tread: .5, hex: '#c2b8a4' });
for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, u = 1.7 + Math.floor(i / 2) * .86 + k.rng() * .2; shrub(k, s * u, zf + .85 + k.rng() * .8, -.42, .32 + k.rng() * .26, ['#4f7a35', '#6d8f3f', '#3f6a34', '#86993f'][i % 4]); }
// Crape myrtle in flower beside the terrace: several smooth leaning stems under rose coloured heads.
const tree = k.at(-10.2, 7.2, 0, G(-10.2, 7.2));
for (const [x, z, h, r] of [[-1.1, .2, 2.7, 1.15], [.2, .9, 3, 1.2], [1.1, -.2, 2.8, 1.1], [-.2, -.9, 3.3, 1.2], [.1, .1, 4.1, 1.25]]) {
  tree.beam([x * .12, -.4, z * .12], [x * .7, h - .4, z * .7], .11, .11, '#a08a74', { ends: '' });
  const q = tree.w([x, h, z]); addBlob(k.b, { x: q[0], y: q[1], z: q[2], rx: r, ry: r * .72, rz: r, hex: k.rng() > .4 ? '#a5506c' : '#8f4660', jit: .28, sub: 1, seed: 7 + h * 10 });
}
// Ladder that leans on the side wall under the wind boards.
const wall = f.at(hall.X, .3, Math.PI / 2);
for (const s of [-.24, .24]) wall.beam([s, 0, .85], [s, 2.7, .22], .06, .08, '#6e543f', { ends: 'both' });
for (let i = 1; i < 9; i++) wall.box(-.24, .24, i * .3 - .025, i * .3 + .025, .85 - i * .07 - .02, .85 - i * .07 + .02, '#7a5f48', { skip: 'ewb' });

await close(k, at, {
  id: 'gimje-gwisinsa-daejeokgwangjeon', name: '김제 귀신사 대적광전', en: 'Daejeokgwangjeon Hall of Gwisinsa Temple, Gimje', gu: '김제', enGu: 'Gimje', code: '12|0008260000000|35',
  footprint: block(9.2, 8.7, -6), coll: [[-W, W, -5.3, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7]],
  notes: 'Documented: about 17th century, five bays by three, gable roof, bracket sets on and between the columns, diagonal lattice doors. Also documented (https://encykorea.aks.ac.kr/Article/E0007208): bays that shrink by about a foot from the middle outwards and hold just two leaves each, a tall outline, wind boards close to the side walls, natural base stones, an old terrace of face slabs under capstones. The record calls the outer bays walls, the photographs show lattice in them, which is followed here. The map has no outline of the hall: the official point is taken as its centre and the front is turned down the slope to the south, both estimated. From the photographs by eye: dark bare timber, white plaster between the sets and on the sides, vents in the white plinth, a small board with two columns of letters, a ladder on the side wall, planting and a pink flowering tree. Estimated: bay widths, heights, bracket carving, rear wall.',
});
