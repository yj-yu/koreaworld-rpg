// Birthplace site of Heo Nanseolheon and Heo Gyun, Chodang, Gangneung. Sources and estimates: contributions/assets/lit-gangneung-heogyun.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'lit-gangneung-heogyun', lat: 37.79189, lon: 128.909733, ry: .335, reach: 44 });
const parts = {}, ox = -3.6, oz = -2.4, eaves = { ex: 1.15, ez: 1.2, lift: .38 };

// Men's hall in front with an open boarded bay, the inner quarters behind, wings and a store close the court
parts.sarang = hall(s, {
  x: ox - 1.4, z: oz + 6.4, bays: [2.8, 2.8, 2.8, 2.8], deep: [1.35, 2.7], floor: .55, colH: 2.55, colR: .125, podRows: 2, relief: .04, stoneW: .9, inner: [[1, 1], [2, 1], [3, 1]], pod: { h: .5, over: 1, steps: [['f', -1.3, 1.5]] },
  roof: { ...eaves, ex: 1.35, ez: 1.35, pitch: .5, raft: .62, gable: 2.4 }, floors: [[-5.6, 5.6, -2.03, 2.03, 'maru']], wall: { f: ['open'], b: ['win', 'wall', 'wall', 'board'], l: ['open', 'win'], r: ['open', 'board'] },
  partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2'], ['z', 2, 1, '4'], ['x', 2, 1, '2', 1], ['x', 3, 1, 'wall', -1]], solid: [[-5.7, .1, -2.1, .8], [2.7, 5.7, -2.1, .8]],
});
parts.an = hall(s, {
  x: ox, z: oz - 6.8, fine: false, bays: [2.9, 2.9, 2.9, 2.9, 2.9], deep: [2.4, 2.4], floor: .5, colH: 2.5, podRows: 2, pod: { h: .5, over: .9, steps: [['f', 0, 1.7]] },
  roof: { ...eaves, pitch: .7, raft: .95 }, wall: { f: ['2', '2', 'open', '2', 'board'], b: ['wall', 'win', 'board', 'win', 'wall'], l: ['wall', 'win'], r: ['board'] },
});
const wing = (x, w) => hall(s, { x, z: oz - .3, rot: Math.PI / 2, fine: false, bays: [2.7, 2.7, 2.7], deep: [2.8], floor: .35, colH: 2.15, colR: .11, crossBeams: false, pod: { h: .3, over: .45 }, roof: { type: 'matbae', ex: .3, ez: .85, slope: .62, lift: .06, pitch: .8, raft: 1.1 }, wall: w });
parts.west = wing(ox - 8.1, { f: ['board', '2', 'win'], b: ['wall', 'win', 'wall'] }); parts.east = wing(ox + 8.1, { f: ['wall', 'board', 'wall'], b: ['board', 'board', 'wall'] });

// The front range with the raised gate
const gz = 16.6, rng = (x, n, cells) => hall(s, { x, z: gz, fine: false, bays: Array(n).fill(2.5), deep: [2.5], floor: .3, colH: 2.1, colR: .11, crossBeams: false, pod: { h: .25, over: .5 }, roof: { type: 'matbae', ex: .35, ez: .9, slope: .64, lift: .06, pitch: .8, raft: 1.1 }, wall: { f: cells, b: ['board', 'wall'], l: ['wall'], r: ['wall'] } });
parts.rangeW = rng(-5.2, 2, ['win', 'board']); parts.rangeE = rng(3.6, 2, ['board', 'win']);
parts.gate = hall(s, {
  x: -.8, z: gz, fine: false, bays: [2.8], deep: [1.45, 1.45], floor: 0, colH: 3.3, colR: .15, crossBeams: false, pod: { h: .2, over: .55 }, solid: [],
  roof: { type: 'matbae', ex: .65, ez: 1.05, slope: .66, lift: .15, pitch: .55, raft: .7 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']],
});
export const walls = [
  [[-7.9, gz], [-15.6, gz], [-15.6, -14.6], [9.4, -14.6], [9.4, gz], [6.4, gz]], [[-15.6, 8.2], [-11.6, 8.2]], [[1.8, 7.6], [3.4, 7.6]], [[6, 7.6], [9.4, 7.6]],
];
for (const w of walls) s.wall(w, { h: 1.55, body: C.earth, seg: 3.8, tile: 1, block: 1.1 });
s.stones(Array.from({ length: 6 }, (_, i) => [-1 - i * .55, 13.8 - i * .95]), { r: .42, h: .05 });

// Well, jar stand and the red pines around the walls
{ const f = s.frame(-13, -9.5, 0, s.g(-13, -9.5)); for (let i = 0; i < 4; i++) f.box(-1.6 + i * .8, -.85 + i * .8, -.5, .2, -1.2, 1.2, s.tint(C.stone, .12)); for (let i = 0; i < 9; i++) { const k = .8 + (i * 7 % 5) * .11, x = -1.2 + (i % 5) * .62, z = i < 5 ? -.6 : .35; f.prism(x, z, [[.2, .16 * k], [.2 + .3 * k, .29 * k], [.2 + .55 * k, .2 * k], [.2 + .6 * k, .24 * k]], 7, s.tint('#4b3428', .15), true); } }
{ const f = s.frame(7.7, 5.4, 0, s.g(7.7, 5.4)); f.prism(0, 0, [[-.5, .8], [.75, .75]], 8, s.tint(C.stone, .1)); f.prism(0, 0, [[.6, .55]], 8, s.tint('#20302c'), true); }
const pines = [[-20, 12, 15], [-19, 3.5, 17], [-20.5, -5, 14], [-19, -13, 16], [-14, -19, 17], [-6.5, -18.5, 15], [1.5, -20, 18], [9, -18.5, 16], [14, -12, 17], [13.5, -3.5, 14], [15.5, 6, 16], [13, 14, 15], [18.5, -17.5, 14], [-10, 22.5, 15], [8, 23.5, 16]];
for (const [i, [x, z, h]] of pines.entries()) s.pine(x, z, h, i + 21);
s.tree(-12.4, 11.6, 4.6, { stems: 4, spread: .6, bark: '#b08a6c', shade: '#8a4a63', mid: '#c9688a', sun: '#efa9bf', pads: 7, seed: 4 });
for (const [i, [x, z]] of [[-9, 13.4], [4.5, 12.8], [-14.4, 9.4], [7.8, -12.8]].entries()) s.shrub(x, z, .6, i + 5);

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  treeLabel: '문학관 강릉 허균허난설헌기념관',
  name: '강릉 허균허난설헌기념관', en: 'Heo Gyun and Heo Nanseolheon Birthplace, Gangneung', title: 'Heo Gyun and Heo Nanseolheon Birthplace, Gangneung (강릉 허균 허난설헌 생가터)',
  outline: [[-17, -16], [11, -16], [11, 19], [-17, 19]], treeR: 30, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.55), ...pines.map(([x, z]) => ({ pts: [[x - .35, z - .35], [x + .35, z - .35], [x + .35, z + .35], [x - .35, z + .35]], h: +(s.g(x, z) + 3).toFixed(2) }))], podiums: P.map(p => p.podium),
  notes: 'Original exterior of the traditional house at the birthplace site of Heo Nanseolheon and Heo Gyun in Chodang-dong, generated by scripts/gen-lit-gangneung-heogyun.mjs. https://dh.aks.ac.kr/Edu/wiki/index.php/%EA%B0%95%EB%A6%89_%ED%97%88%EA%B7%A0%C2%B7%ED%97%88%EB%82%9C%EC%84%A4%ED%97%8C_%EC%83%9D%EA%B0%80 places the house at 37.7919, 128.9097, about 110 m north of the earlier marker, where the generic map footprints form a square of wings around a court. The model takes the centre and 19 degree turn of that group, and the exhibition hall at the earlier marker is left to the map data. The arrangement as a front range with a raised gate, a men\'s hall with an open boarded bay, inner quarters behind a small court, earth walls with tiled copings and a grove of tall red pines is drawn from general knowledge of the site. That page describes no bays or walls and no plan was consulted, so the bay counts, dimensions, room pattern, wall lines, well, jar stand, tree positions and all colours are estimates (est, approxFacade, approxDims). The base steps with Terrarium z14 terrain. No image, texture or outside geometry is embedded.',
});
