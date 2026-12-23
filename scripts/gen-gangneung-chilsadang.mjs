// Gangneung Daedohobu government office: Chilsadang, the magistrate's hall, the outer gate and the Imyeonggwan guest halls.
// Sources and estimates: contributions/assets/gangneung-chilsadang.json. The Imyeonggwan gate itself is a separate model.
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'gangneung-chilsadang', lat: 37.7527, lon: 128.8908, ry: .47, reach: 136 });
const parts = {}, ochre = { wood: '#6d3526', beam: '#5f4430', rafter: '#8a6a49', barge: '#6d3526' };
const paint = { wood: C.red, beam: C.green, purlin: C.blue, rafter: C.green, end: '#c9b58a', bracket: C.green, barge: C.red, sof: '#96705a', fascia: C.red, door: '#3b5a4b', panel: C.red };

// Chilsadang: a seven bay office with a raised corner pavilion standing forward at its left end
const cx = -15, cz = 17, main = parts.main = hall(s, {
  x: cx, z: cz, bays: Array(7).fill(2.4), deep: [1.4, 2.3, 2.3], floor: .55, colH: 2.75, colR: .14, bracket: 1, fine: false, stoneW: 1.3, podRows: 2, pal: ochre, crossBeams: false,
  pod: { h: .55, over: 1.1, steps: [['f', 0, 1.8], ['f', 4.8, 1.5]] }, roof: { ex: 1.45, ez: 1.45, lift: .5, pitch: .74, raft: 1.1, gable: 2.7 }, floors: [[-8.4, 8.4, -3, 3, 'maru']],
  wall: { f: ['open'], b: ['wall', 'wall', 'board', 'board', 'win', 'wall', 'wall'], l: ['open', 'win', 'wall'], r: ['open', 'win', 'wall'] },
  partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, '4'], ['z', 4, 1, '4'], ['z', 5, 1, '2'], ['z', 6, 1, 'win']], plaque: [3, 3, 1.7], solid: [[-8.5, 8.5, -3.1, 1.6]],
});
const lou = parts.lou = hall(s, {
  x: cx - 6, z: cz + 5.3, rot: -Math.PI / 2, noPod: true, fine: false, y: main.y0 - .01, pod: { h: .01, over: .3, steps: [] }, bays: [2.3, 2.3], deep: [2.4, 2.4], floor: 1.05, colH: 2.3, colR: .14, bracket: 1, pal: ochre, crossBeams: false,
  roof: { ex: 1.4, ez: 1.4, lift: .5, pitch: .75, raft: .95, gable: 2.1 }, floors: [[-2.75, 2.75, -2.85, 2.85, 'maru']], wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, solid: [],
});
{ const f = lou.f, g = s.g(cx - 6, cz + 6) - lou.y0; for (const [a, b, n] of [[[-2.75, 2.85], [2.75, 2.85], [0, 1]], [[-2.75, -2.85], [2.75, -2.85], [0, -1]], [[-2.75, -2.85], [-2.75, 2.85], [-1, 0]]]) f.rail(a, b, 1.05, n, '#6d3526'); for (const x of [-2.3, 0, 2.3]) for (const z of [-2.4, 0, 2.4]) f.box(x - .2, x + .2, g - 1.6, .3, z - .2, z + .2, s.tint(C.stone, .1)); }

// Magistrate's hall
parts.dong = hall(s, {
  x: 24, z: 2, fine: false, bays: [2.6, 2.8, 3, 3, 3, 2.8, 2.6], deep: [3.9, 3.9], floor: .5, colH: 3.1, colR: .17, round: true, bracket: 1, podRows: 2, pal: paint, crossBeams: false,
  pod: { h: .7, over: 1.3, steps: [['f', 0, 3]] }, roof: { ex: 1.7, ez: 1.7, lift: .6, pitch: 1, raft: 1.7, gable: 3 }, floors: [[-9.9, 9.9, -3.9, 3.9, 'maru']],
  wall: { f: ['2', '2', 'open', 'open', 'open', '2', '2'], b: ['wall', 'win', 'board', 'board', 'board', 'win', 'wall'], l: ['2', 'wall'], r: ['2', 'wall'] }, plaque: [3, 2, 1.7], solid: [[-10, -4.4, -4, 4], [4.4, 10, -4, 4], [-4.4, 4.4, -4, -3.6]],
});

// Outer gate, two storeys high in outline: three open doors under one gabled roof
parts.gate = hall(s, {
  x: 24, z: 20.5, fine: false, bays: [3, 3.4, 3], deep: [2, 2], floor: 0, colH: 3.7, colR: .19, round: true, bracket: 1, pal: paint, pod: { h: .3, over: .9, steps: [['f', 0, 6], ['b', 0, 6]] },
  roof: { type: 'matbae', ex: 1, ez: 1.5, slope: .64, lift: .3, pitch: .85, raft: 1.5 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate'], ['z', 1, 1, 'gate'], ['z', 2, 1, 'gate']], plaque: [1, 5, 2.1], solid: [[-4.9, -4.5, -2, 2], [4.5, 4.9, -2, 2]],
});
// Uiunru, the open pavilion on posts
const uiun = parts.uiun = hall(s, {
  x: 53, z: -10, fine: false, bays: [2.6, 2.6, 2.6], deep: [2.5, 2.5], floor: 2.3, colH: 2.7, colR: .17, round: true, bracket: 0, pal: paint, pod: { h: .3, over: .7 }, roof: { ex: 1.6, ez: 1.6, lift: .6, pitch: .95, raft: 1.3, gable: 2.6 },
  floors: [[-4.3, 4.3, -2.9, 2.9, 'maru']], wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, plaque: [1, 3, 1.5], solid: [],
});
for (const [a, b, n] of [[[-4.3, 2.9], [4.3, 2.9], [0, 1]], [[-4.3, -2.9], [4.3, -2.9], [0, -1]], [[-4.3, -2.9], [-4.3, 2.9], [-1, 0]], [[4.3, -2.9], [4.3, 2.9], [1, 0]]]) uiun.f.rail(a, b, 2.3, n, C.red);
for (let i = 0; i < 7; i++) uiun.f.box(4.3 + i * .3, 4.62 + i * .3, 1.95 - i * .28, 2.05 - i * .28, -.7, .7, s.tint(C.maru, .08), { bottom: true });

// Imyeonggwan guest halls behind the old gate: the tall central shrine hall, a lower wing on each side and the hall in front
const r0 = -.128, at = (u, v) => [106.4 + u * Math.cos(r0) + v * Math.sin(r0), -22 - u * Math.sin(r0) + v * Math.cos(r0)], put = (u, v, o) => { const [x, z] = at(u, v); return hall(s, { x, z, rot: r0, fine: false, round: true, bracket: 1, pal: paint, crossBeams: false, y: IY, ...o }); };
const grounds = [[-20, 0], [0, 0], [20, 0], [0, 20]].map(p => s.g(...at(...p))), IY = Math.min(...grounds) + (Math.max(...grounds) - Math.min(...grounds)) * .5;
parts.jeon = put(0, 0, { bays: [3.4, 3.8, 3.4], deep: [4.5, 4.5], floor: 0, colH: 4.4, colR: .23, podRows: 2, pod: { h: .8, over: 1.3, steps: [] }, roof: { type: 'matbae', ex: 1.3, ez: 1.8, slope: .64, lift: .3, pitch: 1, raft: 1.7 }, wall: { f: ['4'], b: ['wall'], l: ['wall'], r: ['wall'] }, plaque: [1, 3, 2.2] });
parts.east = put(13.4, .4, { simple: true, bays: [2.9, 2.9, 2.9, 2.9], deep: [4.05, 4.05], floor: .55, colH: 3.1, colR: .19, podRows: 2, pod: { h: .6, over: 1.2, steps: [['f', 0, 2.4]] }, roof: { ex: 1.5, ez: 1.6, lift: .5, pitch: .95, n: 2, raft: 1.6, gable: 2.9 }, floors: [[-5.8, 5.8, -4.05, 4.05, 'maru']], wall: { f: ['open', 'open', 'open', '2'], b: ['board'], l: ['wall'], r: ['open', 'wall', 'wall'] }, solid: [[2.9, 5.9, -4.1, 4.1], [-5.9, 2.9, -4.1, -3.7]] });
parts.west = put(-12.4, .4, { simple: true, bays: [2.9, 2.9, 2.9], deep: [4.05, 4.05], floor: .55, colH: 3.1, colR: .19, podRows: 2, pod: { h: .6, over: 1.2, steps: [['f', 0, 2.4]] }, roof: { ex: 1.5, ez: 1.6, lift: .5, pitch: .95, n: 2, raft: 1.6, gable: 2.9 }, floors: [[-4.35, 4.35, -4.05, 4.05, 'maru']], wall: { f: ['2', 'open', 'open'], b: ['board'], l: ['wall'], r: ['wall'] }, solid: [[-4.45, -1.4, -4.1, 4.1], [-1.4, 4.45, -4.1, -3.7]] });
parts.jung = put(-.5, 17.5, { bays: [3.1, 3.6, 3.1], deep: [4.2, 4.2], floor: 0, colH: 3.6, colR: .21, podRows: 2, pod: { h: .5, over: 1.2, steps: [['f', 0, 3]] }, roof: { type: 'matbae', ex: 1.2, ez: 1.6, slope: .64, lift: .3, pitch: 1, raft: 1.7 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, plaque: [1, 3, 1.9], solid: [[-5, -4.7, -4.2, 4.2], [4.7, 5, -4.2, 4.2]] });
parts.link = put(-.3, 9, { simple: true, rot: r0 + Math.PI / 2, bays: [2.8, 2.8], deep: [3], floor: 0, colH: 2.9, colR: .16, bracket: 0, pod: { h: .45, over: .5 }, roof: { type: 'matbae', ex: .1, ez: 1, slope: .62, lift: .04 }, wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, solid: [] });

export const walls = [
  [[19, 20.5], [-3, 32], [-14, 36], [-30, 37], [-30, -17], [-16, -26], [62, -27], [62, 20], [29, 20.5]], [[83, 20], [79, 20], [79, -33], [130, -39], [130, 12], [114, 14]],
];
const W = { h: 1.8, body: C.plaster, seg: 13, tile: 4.5, block: 6.6 };
for (const w of walls) s.wall(w, W);
for (const [i, [x, z, h]] of [[-25, 31, 9], [55, 13, 9], [12, -19, 10], [121, 0, 9]].entries()) s.pine(x, z, h, i + 31);
s.tree(-1, 25, 7.5, { stems: 3, spread: .6, bark: '#6d5b4a', pads: 6, seed: 6 });

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  name: '강릉대도호부 관아 칠사당', en: 'Chilsadang and Gangneung Daedohobu Government Office', title: 'Chilsadang and the Gangneung Daedohobu Government Office (강릉대도호부 관아 칠사당)',
  outline: [[-31, -17.5], [-16.5, -27], [79, -34], [131, -41], [131, 10], [113, 14], [78, 12], [63, 21], [29, 25], [19, 25], [-3, 34], [-14, 37], [-31, 38]], treeR: 130, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.8)], podiums: P.filter(p => p !== lou).map(p => p.podium),
  notes: 'Original exteriors of the government office of Gangneung Daedohobu, generated by scripts/gen-gangneung-chilsadang.mjs: Chilsadang, the magistrate\'s hall, the outer gate, the pavilion Uiunru and, behind the existing separate model of the Imyeonggwan gate, the guest halls of Imyeonggwan. The 30 by 18 m plot and 27 degree turn of Chilsadang and the T shaped plan of the guest halls, a 46 by 15 m bar with a stem towards the gate, follow the generic map footprints already in the game. https://dh.aks.ac.kr/~heritage/wiki/index.php/강릉_칠사당 gives Chilsadang an L shaped plan, seven bays across and three deep, with a boarded hall between a boarded room and a heated room, a narrow front veranda, plastered walls and a raised floor wing at the front left. The bay projecting at the back right is left out. No plan of the rest was opened, so the other bay counts, the places of the magistrate\'s hall, the gate and Uiunru, wall lines (kept clear of the roads in the game map), heights, painted colours, trees and the lettering strokes on the boards are estimates from general knowledge (est, approxFacade, approxDims). Every base steps with Terrarium z14 terrain, which rises several metres across the site. No image, texture or outside geometry is embedded.',
});
