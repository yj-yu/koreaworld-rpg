// Birthplace site of Heo Nanseolheon and Heo Gyun, Chodang, Gangneung. Sources and estimates: contributions/assets/lit-gangneung-heogyun.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'lit-gangneung-heogyun', lat: 37.79189, lon: 128.909733, ry: -1.236, reach: 48 });
const parts = {}, pal = { plaster: '#dcd6c9', skirt: '#d3cabb', wood: '#5b4332', board: '#4a3527' };

// Men's hall at the front of the house, open posts and white leaves along the yard, lattice doors on the end
parts.sarang = hall(s, {
  x: 2.6, z: 11.9, bays: [2.45, 2.45, 2.45, 2.45], deep: [1.3, 3.1], floor: .55, colH: 2.65, colR: .14, podRows: 1, stoneW: 1.8, inner: [], lattice: 'grid', leafW: .5, apron: .5, pal: { ...pal, leaf: '#e9e5da', panel: '#6b4d36' },
  pod: { h: .42, over: 1.05, steps: [['f', 1.2, 1.5]] }, roof: { ex: 1.45, ez: 1.45, slope: .6, lift: .5, flat: true, pitch: .48, n: 2, raft: .85, gable: 2.3 }, floors: [[-4.9, 4.9, -2.2, 2.2, 'maru']],
  wall: { f: ['open'], b: ['win', 'wall', 'wall', 'board'], l: ['open', 'wall'], r: ['open', '4'] }, partitions: [['z', 0, 1, '4'], ['z', 1, 1, 'duo'], ['z', 2, 1, 'duo'], ['z', 3, 1, 'duo']], solid: [[-5, 5, -2.3, .9]],
});
// Inner quarters across the back of the court, wings on both sides and a low range beside the men's hall
const low = { simple: true, fine: false, crossBeams: false, pal, leafW: .5 }, wing = { type: 'matbae', ex: .4, ez: .95, slope: .62, lift: .12, flat: true, pitch: .55, n: 1 };
parts.an = hall(s, {
  ...low, x: -2.8, z: -3, bays: [3.1, 3.1, 3.1, 3.1, 3.1], deep: [1.5, 2.9], floor: .5, colH: 2.5, pod: { h: .5, over: .9, steps: [['f', 0, 1.7]] }, roof: { ex: 1.5, ez: 1.35, slope: .62, lift: .42, flat: true, pitch: .5, n: 1 },
  wall: { f: ['win', 'open', 'open', 'duo', 'board'], b: ['wall', 'win', 'board', 'win', 'wall'], l: ['wall', 'win'], r: ['board'] }, partitions: [['z', 1, 1, 'duo'], ['z', 2, 1, 'duo']],
});
parts.left = hall(s, { ...low, x: -11.3, z: 7, rot: Math.PI / 2, bays: [3.1, 3.1, 3.1, 3.1], deep: [3.6], floor: .35, colH: 2.2, colR: .11, pod: { h: .3, over: .5 }, roof: wing, wall: { f: ['wall', 'plank', 'door', 'win'], b: ['wall', 'win', 'plank', 'wall'], l: ['wall'], r: ['wall'] } });
parts.right = hall(s, { ...low, x: 4.8, z: 4.2, rot: -Math.PI / 2, bays: [3.1, 3.1], deep: [3.6], floor: .35, colH: 2.2, colR: .11, pod: { h: .3, over: .5 }, roof: wing, wall: { f: ['plank', 'plank'], b: ['door', 'win'], l: ['wall'], r: ['wall'] } });
parts.link = hall(s, { ...low, x: -5.9, z: 11.4, bays: [2.9, 3], deep: [2.8], floor: .3, colH: 2.15, colR: .11, pod: { h: .25, over: .4 }, roof: { ...wing, ex: .3 }, wall: { f: ['plank', 'door'], b: ['plank', 'plank'], l: ['wall'], r: ['wall'] } });

// The long front range with its raised gate, plaster rooms on the left and plank stores on the right
const rng = (x, cells) => hall(s, { ...low, x, z: 27.2, bays: [3.35, 3.35, 3.35], deep: [2.9], floor: .3, colH: 2.45, colR: .12, pod: { h: .2, over: .55 }, podRows: 1, roof: { ...wing, ex: .75, ez: 1.05, lift: .2, pitch: .42 }, wall: { f: cells, b: ['door', 'plank', 'wall'], l: ['wall'], r: ['wall'] } });
parts.rangeL = rng(3.9, ['wall', 'door', 'win']); parts.rangeR = rng(17.1, ['plank']);
parts.gate = hall(s, {
  x: 10.5, z: 27.2, fine: false, bays: [3.1], deep: [1.55, 1.55], floor: 0, colH: 3.35, colR: .17, crossBeams: false, pod: { h: .16, over: .55 }, podRows: 1, solid: [], pal,
  roof: { type: 'matbae', ex: .8, ez: 1.3, slope: .62, lift: .32, flat: true, pitch: .4, n: 2, raft: .7 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']],
});
{ // tile and rubble chimney in front of the rooms
  const f = s.frame(6.1, 29.7, 0, s.g(6.1, 29.7)); for (let i = 0; i < 7; i++) f.box(-.42 + (i % 2) * .02, .42 - (i % 2) * .02, i ? i * .27 : -.5, i * .27 + .22, -.42, .42, s.tint(i % 2 ? '#a89a82' : '#c1b39a', .08));
  f.box(-.34, .34, 1.8, 2.05, -.34, .34, s.tint('#6f665a')); f.prism(0, 0, [[2.05, .62], [2.35, .12]], 4, s.tint(C.tile, .05), true);
}
// Small tiled gate in the ochre wall beside the range
const gate = (x, z, rot) => hall(s, { ...low, x, z, rot, noPod: true, bays: [2.1], deep: [.8], floor: 0, colH: 2.35, colR: .13, pod: { h: .08, over: .3 }, roof: { type: 'matbae', ex: .5, ez: .85, slope: .62, lift: .16, flat: true, pitch: .3, n: 1 }, wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, solid: [] });
parts.side = gate(-7.4, 27.2, 0);
const ochre = '#cf7a41', wallOpt = { h: 1.5, seg: 5.5, tile: 1.1, block: 5.5 };
export const orange = [[[-1.7, 27.2], [-6.3, 27.2]], [[-8.5, 27.2], [-19, 27.2]], [[-3.2, 14.6], [-3.6, 19.4], [2.4, 20.2]]];
export const earth = [[[-19, 27.2], [-19, -11.4], [15.2, -11.4], [15.9, 25.6]]];
for (const w of orange) s.wall(w, { ...wallOpt, body: ochre }); for (const w of earth) s.wall(w, { ...wallOpt, body: '#c2ab88', tile: 1.75, seg: 7, block: 7 });
{ const f = s.frame(11.6, 20.6, .2, s.g(11.6, 20.6)); for (const k of [-1, 1]) { f.box(-.8, .8, -.4, .55, k * .66 - .14, k * .66 + .14, s.tint(C.stone, .08)); f.box(k * .66 - .14, k * .66 + .14, -.4, .55, -.52, .52, s.tint(C.stone, .08)); } f.quad([-.52, .3, -.52], [.52, .3, -.52], [.52, .3, .52], [-.52, .3, .52], s.tint('#20302c'), [0, 1, 0]); }

// Clipped garden pines in the yard and the red pine grove round the walls
for (const [i, [x, z]] of [[-1.2, 18.4], [11.8, 13.2]].entries()) s.tree(x, z, 2.7, { stems: 2, spread: .75, bark: '#7a5a45', shade: '#1d3420', mid: '#355934', sun: '#557844', r: .035, pads: 4, seed: i + 31 });
const pines = [[-22, 14, 16], [-15, -14.5, 16], [-3, -15, 18], [19, -4, 17], [19.5, 11, 15]];
for (const [i, [x, z, h]] of pines.entries()) s.pine(x, z, h, i + 21);
s.tree(-6, 5.5, 2.4, { stems: 3, spread: .6, pads: 3, seed: 4 });
for (const [i, [x, z]] of [[-12, 25.3], [9, 24.2], [14, 23.6], [-16.5, 17]].entries()) s.shrub(x, z, .7, i + 5);

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts), walls = [...orange, ...earth];
publish(s, r, {
  treeLabel: '문학관 강릉 허균허난설헌기념관', name: '강릉 허균허난설헌기념관', title: 'Heo Gyun and Heo Nanseolheon Birthplace, Gangneung (강릉 허균 허난설헌 생가터)',
  outline: [[-20, -12.5], [17, -12.5], [17, 24], [24.5, 24], [24.5, 31], [-20, 31]], treeR: 33, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.5), ...pines.map(([x, z]) => ({ pts: [[x - .35, z - .35], [x + .35, z - .35], [x + .35, z + .35], [x - .35, z + .35]], h: +(s.g(x, z) + 3).toFixed(2) }))], podiums: P.filter(p => p !== parts.side).map(p => p.podium),
  notes: 'Original exterior of the traditional house at the birthplace site of Heo Nanseolheon and Heo Gyun in Chodang-dong, generated by scripts/gen-lit-gangneung-heogyun.mjs. Compared with satellite pictures (World Imagery, viewed only): a house of wings around one court, a long narrow range about 25 m by 5 m along its west side and a sand yard between them, so the site faces west south west and not south as the earlier model did. The pictures lie about 6 m west of the generic map footprints here and the model keeps the footprint frame. Photographs on korean.visitkorea.or.kr give the front range with its raised gate, plaster rooms on the left, plank stores on the right and the rubble chimney, the men\'s hall with open posts, white leaves and lattice doors on the end, the ochre walls, the small tiled gate, the garden pines and the well. The exhibition hall to the south stays with the map data. Heights, bay widths, room pattern, the exact line of the outer walls and each tree position are estimates (est, approxDims). The base steps with Terrarium z14 terrain. No image, texture or outside geometry is embedded.',
  meta: { approxFacade: null },
});
