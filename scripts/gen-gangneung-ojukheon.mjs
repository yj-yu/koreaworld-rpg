// Ojukheon precinct, Gangneung. Sources and estimates: contributions/assets/gangneung-ojukheon.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'gangneung-ojukheon', lat: 37.77914, lon: 128.87942, ry: .44, reach: 48 });

// The annex hall: two boarded bays on the left, the birth room on the right, two-tier bracket arms.
const main = hall(s, {
  x: -12.7, z: -20.5, bays: [2.95, 2.95, 2.95], deep: [2.6, 2.6], floor: .55, colH: 2.65, colR: .15, bracket: 2, inner: [[1, 1], [2, 1]],
  pod: { h: .5, over: 1.35, steps: [['f', -2.9, 1.7], ['f', 2.9, 1.5]] }, roof: { ex: 1.75, ez: 1.75, slope: .6, lift: .55, pitch: .46, n: 3, raft: .58, gable: 2.7 },
  floors: [[-4.43, 1.48, -2.6, 2.6, 'maru'], [1.48, 4.43, -2.6, 2.6, 'room']], wall: { f: ['open', 'open', '2'], b: ['board', 'board', 'win'], l: ['board', 'board'], r: ['wall', 'win'] },
  solid: [[1.48, 4.6, -2.75, 2.75]],
  partitions: [['x', 2, 0, '2', -1], ['x', 2, 1, '2', -1]], plaque: [1, 3, 1.7],
});
export const parts = { main };

// Munseongsa, the 1975 portrait shrine, painted green and red on a taller podium
const shrine = parts.shrine = hall(s, {
  x: -28.5, z: -21.5, fine: false, podRows: 2, bays: [2.5, 3, 2.5], deep: [2.6, 2.6], floor: 0, colH: 3.1, colR: .17, round: true, bracket: 1, lattice: 'grid',
  pod: { h: .95, over: 1.5, steps: [['f', 0, 3]] }, roof: { ex: 1.7, ez: 1.7, slope: .62, lift: .6, pitch: .66, raft: .95, gable: 2.5 },
  wall: { f: ['open'], b: ['wall'], l: ['open', 'wall'], r: ['open', 'wall'] }, partitions: [['z', 0, 1, '4'], ['z', 1, 1, '4'], ['z', 2, 1, '4']], inner: [[1, 1], [2, 1]], solid: [[-4.1, 4.1, -2.7, 0]],
  pal: { wood: C.red, beam: C.green, purlin: C.blue, rafter: C.green, end: '#c9b58a', bracket: C.green, bracket2: '#a85c37', barge: C.red, door: '#34594a', sof: '#8f5b45', fascia: C.red, panel: C.red },
  plaque: [1, 3, 1.6],
});

// Inner gate and the wall around the yard
const gate = parts.gate = hall(s, {
  x: -21, z: 6, fine: false, bays: [1.9, 2.5, 1.9], deep: [1.6, 1.6], floor: 0, colH: 2.9, colR: .15, round: true, crossBeams: true,
  pod: { h: .3, over: .7, steps: [['f', 0, 3.2], ['b', 0, 3.2]] }, roof: { type: 'matbae', ex: .8, ez: 1.15, slope: .62, lift: .22 },
  wall: { f: ['open'], b: ['wall', 'open', 'wall'], l: ['wall'], r: ['wall'] }, solid: [[-3.25, -1.25, -1.7, 0], [1.25, 3.25, -1.7, 0]], partitions: [['z', 1, 1, 'gate'], ['z', 0, 1, 'wall'], ['z', 2, 1, 'wall']], pal: { wood: C.red, beam: C.green, rafter: C.green, barge: C.red }, plaque: [1, 3, 1.4],
});

// Main house around its small court: outer quarters in front, inner quarters behind
const outer = parts.outer = hall(s, {
  x: 3.6, z: 8.4, fine: false, bays: [2.5, 2.5, 2.5, 2.5], deep: [2.2, 1.4], floor: .5, colH: 2.45, pod: { h: .5, over: .9, steps: [['f', 1.2, 1.5]] },
  roof: { ex: 1.2, ez: 1.25, lift: .4 }, wall: { f: ['2', '2', '2', 'win'], b: ['wall', 'win', 'wall'], l: ['win', 'wall'], r: ['wall', 'win'] },
});
const inner = parts.inner = hall(s, {
  x: 3.6, z: -4.2, fine: false, bays: [2.6, 2.6, 2.6, 2.6, 2.6], deep: [2.4, 2.4], floor: .5, colH: 2.5, pod: { h: .55, over: .9, steps: [['f', 0, 1.6]] },
  roof: { ex: 1.2, ez: 1.25, lift: .4 }, floors: [[-6.5, 6.5, -2.4, 2.4, 'maru']], wall: { f: ['2', 'open', 'open', '2', 'board'], b: ['wall', 'board', 'board', 'wall'], l: ['wall', 'win'], r: ['board'] },
});
const wing = (x, w) => hall(s, { x, z: 2.1, fine: false, rot: Math.PI / 2, bays: [3.15, 3.15], deep: [2.6], floor: .35, colH: 2.1, colR: .11, pod: { h: .3, over: .4 }, crossBeams: false, roof: { type: 'matbae', ex: .3, ez: .7, slope: .6, lift: .1, raft: 0 }, wall: w });
parts.wingW = wing(-1.9 - 2.6, { f: ['2', 'board'], b: ['win', 'wall'] }); parts.wingE = wing(9.2, { f: ['wall', 'win'], b: ['board', '2'] });

// Eojegak, the pavilion for the royal preface
const eoje = parts.eoje = hall(s, {
  x: 21.5, z: 4.5, fine: false, bays: [2.4, 2.4], deep: [2.1, 1.5], floor: .5, colH: 2.5, colR: .13, round: true, bracket: 1, pod: { h: .6, over: .9, steps: [['f', 0, 1.6]] },
  roof: { ex: 1.25, ez: 1.25, lift: .45 }, floors: [[-2.4, 2.4, -1.8, 1.8, 'maru']], wall: { f: ['open'], b: ['wall'], l: ['open', 'wall'], r: ['open', 'wall'] }, solid: [[-2.5, 2.5, -1.9, -.2]], partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2']],
  pal: { wood: C.red, beam: C.green, rafter: C.green, bracket: C.green, barge: C.red },
});

const W = { h: 1.7, body: C.earth };
export const walls = [
  [[-24.9, 6], [-37, 6], [-37, -29.5], [-3.6, -29.5], [-3.6, -14.8]], [[-17.1, 6], [-6.4, 6], [-6.4, -10.5], [-4.8, -11.8]],
  [[-3.6, -12], [13.5, -12], [13.5, -3]], [[13.5, 0], [13.5, 12.5], [9.8, 12.5]], [[13.5, -3.5], [28.5, -3.5], [28.5, 12.5], [23.3, 12.5]], [[19.7, 12.5], [13.5, 12.5]],
];
for (const w of walls) s.wall(w, W);

// Black bamboo behind and beside the annex, the old crape myrtle and the plum in the yard
for (const [i, [x, z, n]] of [[-17, -26.4, 7], [-13.4, -26.8, 7], [-9.6, -26.5, 7]].entries()) s.ojuk(x, z, { n, h: 4.1, seed: i + 1 });
s.tree(-19.8, -12.2, 5.2, { stems: 5, spread: .62, bark: '#b08a6c', r: .024, pads: 6, shade: '#8a4a63', mid: '#c9688a', sun: '#efa9bf', seed: 8 });
s.tree(-6.6, -18.2 + 9.5, 4.2, { stems: 3, spread: .5, bark: '#5a4a40', pads: 5, seed: 4 });
s.pine(-34, -9, 11, 2); s.pine(17.5, -8.5, 10.5, 7);
for (const [i, [x, z]] of [[-33, -14], [-9.5, 3.6], [-31, 3.5], [26, 10]].entries()) s.shrub(x, z, .65, i + 3);
s.stones(Array.from({ length: 11 }, (_, i) => [-20.6 + i * .42 + Math.sin(i) * .15, 2.2 - i * 1.5]).filter(p => p[1] > -15), { r: .42, h: .05 });

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  name: '강릉 오죽헌', en: 'Gangneung Ojukheon', title: 'Ojukheon Precinct, Gangneung (강릉 오죽헌)',
  outline: [[-40, -32], [30, -32], [30, 16], [-40, 16]], treeR: 40, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls)], podiums: P.map(p => p.podium),
  notes: 'Original exterior of the Ojukheon precinct (Treasure) generated by scripts/gen-gangneung-ojukheon.mjs. https://dh.aks.ac.kr/~heritage/wiki/index.php/강릉_오죽헌 gives the three by two bay annex hall with a hip and gable roof, two boarded bays on the left and the heated birth room on the right, the main house of outer and inner quarters around a square court, Eojegak of 1788, the portrait shrine Munseongsa of 1975 sharing the yard of the annex, and the black bamboo. Building positions and the 25 degree turn follow the generic map footprints already in the game: the 15.5 by 9.5 m plot for the annex, the 23 by 16 m plot for the main house and the 7.4 by 6.5 m plot for Eojegak. The places of the shrine, the inner gate, the walls and the trees, all heights, bay widths, colours, door patterns and the lettering strokes on the boards are estimates (est, approxFacade, approxDims). Podiums and walls step with Terrarium z14 terrain, 14.0 m at the origin. No image, texture or outside geometry is embedded.',
});
