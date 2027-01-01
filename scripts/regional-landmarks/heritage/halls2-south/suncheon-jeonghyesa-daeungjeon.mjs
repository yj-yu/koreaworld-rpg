// Daeungjeon of Jeonghyesa in Suncheon: bare tawny timber, walls of planks, thick bracket tongues and eaves twice as wide as the hall.
// Run: node scripts/regional-landmarks/heritage/halls2-south/suncheon-jeonghyesa-daeungjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { BARE, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from './parts-names.mjs';
import { ogee } from './parts-paint.mjs';
import { eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { fill, planks } from './parts-walls.mjs';

const at = { lat: 35.062003, lon: 127.514294, ry: -.6504, seed: 804 }, { k, G, up } = open(at);
const Y = 1.5, f = up(Y);
const p = { ...BARE, column: '#84603f', beam: '#96704a', lintel: '#a67f52', panel: '#8a6b4c', bands: ['#a98b5c', '#8d6a48', '#9a8a66'], tongue: ['#b98a55', '#a97c4a', '#c09562'], arms: ['#b3844f', '#a0764a', '#bd9160'], lip: '#cda470', under: '#7d5a38', block: '#c39a66', infill: '#c98f4e', rafter: '#a8733f', tip: '#c7935a', barge: '#6b4a30', gable: '#8f633d', soffit: '#b98d5c' };
const door = (side, n = 2) => fill({ t: 'door', n, kind: 'diag', side, sill: .3, top: .9, foot: .2, wood: p.beam, leaf: '#6f5640', paper: '#a4957c', fill: '#8a6b4c', over: '#8a6b4c' });
const hall = timberHall(f, {
  bx: [2.75, 3.05, 2.75], bz: [3.25, 3.25], colH: 2.95, kind: 'paljak', over: [3.45, 3.2], rise: 3.65, r: .23, p, split: .5, lift: .72, pitch: .52, rafters: .52, props: true,
  set: { steps: 3, out: .33, h: .29, tongues: ['up', 'up', 'up', 'blunt'], half: .46 }, between: { s: [1, 1, 1], n: [1, 1, 1], e: [1, 1], w: [1, 1] },
  faces: { s: [door(.42), door(.55), door(.42)], n: [planks(), planks({ posts: [-.34, .34] }), planks()], e: [door(.95, 1), planks({ rails: [.36, .72] })], w: [planks({ rails: [.36, .72] }), door(.95, 1)] },
});
eaveTiles(f, hall, { sides: 'sew', pitch: .52, hex: '#77797a' }); ridgeEnds(f, hall);

// Plaster between the sets, swelling up in the middle under the cross arms, each with a faint flower.
for (const [turn, half, d, n] of [[0, hall.X, hall.Z, 6], [Math.PI / 2, hall.Z, hall.X, 4], [-Math.PI / 2, hall.Z, hall.X, 4]]) for (let i = 0; i < n; i++) {
  ogee(f.at(0, 0, turn).at(half * (2 * (i + .5) / n - 1), d - .015), hall.y1 + .02, half / n - .22, .72, '#dcae6b', turn ? null : '#b9875a');
}
nameBoard(f, '大雄殿', { y: hall.y1 + .02, z: hall.Z + .92, size: .42, ink: '#eee9dc', ground: '#1d1b19', rim: '#b4652f', edge: .09, lean: .3 });
for (const x of [-hall.X, -1.525, 1.525, hall.X]) {
  verse(f, x, hall.Z + .33, .5, 2.6, { ground: '#201e1c', ink: '#ece8dc', w: .25 });
  f.poly([[x - .13, 2.6, hall.Z + .33], [x + .13, 2.6, hall.Z + .33], [x + .08, 2.78, hall.Z + .33], [x, 2.84, hall.Z + .33], [x - .08, 2.78, hall.Z + .33]], '#5f8272'); // lotus leaf on top of each board
}

// Field stone terrace on a steep slope, a lower one before it with the two lanterns of the yard.
const W = 8, zf = 5.6, W2 = 9.4, zf2 = 10.2, y2 = -.75, L = { tone: STONES.warm, w: .8, h: .42, floorHex: '#b3a183' };
terrace(k, block(W, zf, -5), Y, G, { ...L, to: y2 - .1, skip: [1, 2, 3] });
for (const s of [-1, 1]) terrace(k, s > 0 ? [[W, zf], [W, -5], [W - .5, -5], [W - .5, zf]] : [[-W + .5, zf], [-W + .5, -5], [-W, -5], [-W, zf]], Y - .01, G, { ...L, skip: s > 0 ? [1, 2, 3] : [0, 1, 3] });
terrace(k, block(W2, zf2, zf - .2), y2, G, { ...L, w: .95, h: .48, skip: [2] });
flight(k, 0, zf, 2.6, Y, y2, { rise: .22, tread: .32, hex: '#b7a88c', cheek: '#a39478' });
flight(k, 0, zf2, 2.8, y2, G(0, zf2 + 4.6), { rise: .22, tread: .32, hex: '#b7a88c', cheek: '#a39478' });
for (const s of [-1, 1]) addStoneLantern(k.b, { x: s * 3.4, z: 8.9, y: y2, scale: .8 });

await close(k, at, {
  id: 'suncheon-jeonghyesa-daeungjeon', name: '순천 정혜사 대웅전', en: 'Daeungjeon Hall of Jeonghyesa Temple, Suncheon', gu: '순천', enGu: 'Suncheon', code: '12|0008040000000|36',
  footprint: block(9.6, 14.6, -6.6), coll: [[-W, W, -5, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: a hall of the Joseon period (17th century), three bays by two, hip and gable roof, bracket sets on and between the columns with thick tongues that turn up as in early Joseon, outer walls of planks, faded paint. Place, heading and the 15.5 by 13 m eaves follow the mapped outline. From the photographs by eye: tawny bare timber, narrow diagonal lattice doors between boards, ochre plaster swelling up between the sets, dark verse boards with a leaf on top, a board with an orange frame, props under the hips, field stone terrace, two stone lanterns. Estimated: bay widths, heights, the number of sets between the columns, side and rear walls. The elevation data falls 4 m under the front of the yard, so the terrace is drawn in two steps where the photographs show a flat yard.',
});
