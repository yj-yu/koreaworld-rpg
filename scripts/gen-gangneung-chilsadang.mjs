// Gangneung Daedohobu government office: Chilsadang, the magistrate's hall, the outer gate and the Imyeonggwan guest halls.
// Sources and estimates: contributions/assets/gangneung-chilsadang.json. The Imyeonggwan gate itself is a separate model.
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'gangneung-chilsadang', lat: 37.7527, lon: 128.8908, ry: .47, reach: 136 });
const parts = {}, ochre = { wood: '#6d3526', beam: '#5f4430', rafter: '#8a6a49', barge: '#6d3526' };
const paint = { wood: C.red, beam: C.green, purlin: C.blue, rafter: C.green, end: '#c9b58a', bracket: C.green, barge: C.red, sof: '#96705a', fascia: C.red, door: '#3b5a4b', panel: C.red };

const vivid = { ...paint, door: '#6f9f58', panel: '#6f9f58', plaster: '#d9b45c', skirt: C.red, fascia: '#2b6a58', rafter: '#2f7360', end: '#d5cdb2', dab: 1 };

// Chilsadang: a seven bay office whose left end turns forward into a wing with a raised open floor, one L in plan
const cx = -12.6, cz = 18.6, main = parts.main = hall(s, {
  x: cx, z: cz, bays: Array(7).fill(2.4), deep: [1.4, 4.6], floor: .55, colH: 2.75, colR: .14, bracket: 0, simple: true, fine: false, bars: [1, 1], stoneW: 4, podRows: 1, pal: ochre, crossBeams: false,
  pod: { h: .55, over: 1.1, steps: [['f', 0, 1.8], ['f', 4.8, 1.5]] }, roof: { ex: 1.45, ez: 1.45, slope: .62, lift: .5, flat: true, pitch: 1.2, n: 1, raft: 3.4, gable: 2.7 }, floors: [[-8.4, 8.4, -3, 3, 'maru']],
  wall: { f: ['open'], b: ['plain', 'plain', 'plank', 'plank', 'plain'], l: ['open', 'wall'], r: ['open', 'wall'] },
  partitions: [['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, '4'], ['z', 4, 1, '4'], ['z', 5, 1, '2'], ['z', 6, 1, 'win']], plaques: [[3, 3, 1.7]], solid: [[-8.5, 8.5, -3.1, 1.6]],
});
const lx = -23.6, lz = 20.4, lou = parts.lou = hall(s, {
  x: lx, z: lz, rot: -Math.PI / 2, noPod: true, simple: true, fine: false, stilts: true, bars: [2, 2], y: main.y0 - .01, pod: { h: .01, over: .3, steps: [] }, bays: [2.6, 2.6, 2.6, 2.6], deep: [2.5, 2.5], floor: 1.05, colH: 2.35, colR: .14, pal: ochre, crossBeams: false,
  roof: { ex: 1.4, ez: 1.4, slope: .62, lift: .5, flat: true, pitch: 1.2, n: 1, raft: 3.4, gable: 2.2 }, floors: [[-5.6, 5.6, -2.9, 2.9, 'maru']], wall: { f: ['wall', '2', 'open', 'open'], b: ['wall', '2', 'open', 'open'], l: ['wall'], r: ['open'] }, solid: [[-5.3, 0, -2.6, 2.6]], partitions: [['x', 2, 0, '2'], ['x', 2, 1, '2']],
});
{ const f = lou.f, g = s.g(lx, lz) - lou.y0; for (const [a, b, n] of [[[0, 2.9], [5.6, 2.9], [0, 1]], [[0, -2.9], [5.6, -2.9], [0, -1]], [[5.6, -2.9], [5.6, 2.9], [1, 0]]]) f.rail(a, b, 1.05, n, '#6d3526'); for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) for (const z of [-2.5, 2.5]) f.box(x - .2, x + .2, g - 1.6, .3, z - .2, z + .2, s.tint(C.stone, .1), { top: false }); }
s.count('chilsadang');

// Magistrate's hall: red posts and light green door leaves right along the front, yellow panels at the ends, a lower wing on the left
parts.dong = hall(s, {
  x: 24, z: 2, simple: true, fine: false, bays: [2.4, 2.9, 3, 3, 3, 2.9, 2.4], deep: [3.9, 3.9], floor: .5, colH: 3.1, colR: .17, round: false, bars: [3, 1], podRows: 1, stoneW: 4, pal: vivid, crossBeams: false,
  pod: { h: .7, over: 1.3, steps: [['f', 0, 3]] }, roof: { ex: 1.7, ez: 1.7, slope: .6, lift: .65, flat: true, pitch: 1.2, n: 1, raft: 1.9, gable: 3 },
  wall: { f: ['win', '4', '4', '4', '4', '4', 'win'], b: ['plain', '2', 'plain', '2', 'plain', '2', 'plain'], l: ['2', 'wall'], r: ['2', 'wall'] }, plaques: [[3, 2, 1.9, '#17181a', '#efe9da']],
});
parts.wing = hall(s, { x: 9.4, z: 3.4, simple: true, fine: false, bays: [2.6, 2.6, 2.6], deep: [4], floor: .3, colH: 2.35, bars: [3, 1], podRows: 1, stoneW: 4, pal: vivid, crossBeams: false, pod: { h: .5, over: .7 }, roof: { ex: 1, ez: 1.1, slope: .6, lift: .35, flat: true, pitch: 1.35, n: 1 }, wall: { f: ['2', '4', '2'], b: ['wall'], l: ['wall'], r: ['wall'] } });
s.count('dongheon');

// Outer gatehouse of two storeys: red plank doors below on tall white stone feet, an open railed floor above
const gate = parts.gate = hall(s, {
  x: 24, z: 20.5, simple: true, fine: false, stilts: true, bays: [3.2, 3.6, 3.2], deep: [2.3, 2.3], floor: 3.1, colH: 2.55, colR: .2, round: false, podRows: 1, stoneW: 3, pal: vivid, crossBeams: false, pod: { h: .3, over: 1 },
  roof: { ex: 1.8, ez: 1.8, slope: .6, lift: .75, flat: true, pitch: .9, n: 1, raft: 1.7, gable: 2.6 }, floors: [[-5.7, 5.7, -3, 3, 'maru']], wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, plaques: [[1, 6, 2.8, '#17181a', '#efe9da']], solid: [[-5.2, -1.9, -.3, .3], [1.9, 5.2, -.3, .3]],
});
{
  const f = gate.f; for (const [a, b, n] of [[[-5.7, 3], [5.7, 3], [0, 1]], [[-5.7, -3], [5.7, -3], [0, -1]], [[-5.7, -3], [-5.7, 3], [-1, 0]], [[5.7, -3], [5.7, 3], [1, 0]]]) { f.rail(a, b, 3.1, n, C.red, .7); f.quad([a[0], 2.7, a[1]], [b[0], 2.7, b[1]], [b[0], 3.12, b[1]], [a[0], 3.12, a[1]], s.tint(C.red, .03), [n[0], 0, n[1]]); }
  for (const x of gate.xs) for (const z of [-2.3, 0, 2.3]) f.prism(x, z, [[0, .42], [1.25, .3]], 4, s.tint('#d8d4ca', .04));
  for (const [x0, x1] of [[-5, -1.8], [1.8, 5]]) for (let i = 0; i < 4; i++) f.box(x0 + (x1 - x0) * i / 4 + .02, x0 + (x1 - x0) * (i + 1) / 4 - .02, .05, 2.75, -.08, .08, s.tint('#7c2a22', .1), { top: false, ends: false });
  for (const k of [-1, 1]) f.box(Math.min(k * 1.66, k * 1.78), Math.max(k * 1.66, k * 1.78), .05, 2.75, -1.75, 0, s.tint('#7c2a22', .08), { top: false });
}
for (const k of [-1, 1]) parts['range' + k] = hall(s, { x: 24 + k * 9.6, z: 20.5, simple: true, fine: false, bays: [3.3, 3.3], deep: [3], floor: 0, colH: 2.5, podRows: 1, stoneW: 4, pal: { ...vivid, board: '#7c2a22' }, crossBeams: false, pod: { h: .3, over: .5 }, roof: { type: 'matbae', ex: .5, ez: 1.1, slope: .6, lift: .1, flat: true, pitch: 1.35, n: 1 }, wall: { f: ['board', 'wall'], b: ['wall', 'board'], l: ['wall'], r: ['wall'] } });
s.count('gate');

// Uiunru, the open pavilion on red posts above rubble terraces
const uiun = parts.uiun = hall(s, {
  x: 50, z: -10, simple: true, fine: false, stilts: true, bays: [2.7, 2.7, 2.7], deep: [2.6, 2.6], floor: 1.5, colH: 2.6, colR: .19, round: false, podRows: 1, stoneW: 2.4, pal: vivid, crossBeams: false, pod: { h: .5, over: .8 }, roof: { ex: 1.7, ez: 1.7, slope: .6, lift: .7, flat: true, pitch: 1.2, n: 1, raft: 2.3, gable: 2.6 },
  floors: [[-4.5, 4.5, -3.1, 3.1, 'maru']], wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, plaques: [[1, 3, 1.6, '#17181a', '#efe9da']], solid: [],
});
for (const [a, b, n] of [[[-4.5, 3.1], [4.5, 3.1], [0, 1]], [[-4.5, -3.1], [4.5, -3.1], [0, -1]], [[-4.5, -3.1], [-4.5, 3.1], [-1, 0]], [[4.5, 1], [4.5, 3.1], [1, 0]]]) uiun.f.rail(a, b, 1.5, n, C.red);
for (let i = 0; i < 6; i++) uiun.f.box(4.5 + i * .3, 4.82 + i * .3, .6 - i * .4, 1.2 - i * .24, -1.4, .4, s.tint(C.stone, .06));
s.count('uiunru');

// Imyeonggwan guest halls behind the old gate: the tall central shrine hall, a lower wing on each side and the hall in front
const r0 = -.128, at = (u, v) => [106.4 + u * Math.cos(r0) + v * Math.sin(r0), -22 - u * Math.sin(r0) + v * Math.cos(r0)], put = (u, v, o) => { const [x, z] = at(u, v); return hall(s, { x, z, rot: r0, simple: true, fine: false, round: false, bracket: 0, bars: [2, 2], stoneW: 4, pal: { ...paint, fascia: '#2b6a58' }, crossBeams: false, y: IY, ...o }); };
const grounds = [[-20, 0], [0, 0], [20, 0], [0, 20]].map(p => s.g(...at(...p))), IY = Math.min(...grounds) + (Math.max(...grounds) - Math.min(...grounds)) * .5;
parts.jeon = put(0, 0, { far: true, bays: [3.4, 3.8, 3.4], deep: [4.5, 4.5], floor: 0, colH: 4.4, colR: .23, podRows: 1, pod: { h: .8, over: 1.3, steps: [] }, roof: { type: 'matbae', ex: 1.3, ez: 1.8, slope: .64, lift: .3, flat: true, pitch: 1.65, n: 1 }, wall: { f: ['4'], b: ['wall'], l: ['wall'], r: ['wall'] }, plaques: [[1, 3, 2.2]] });
parts.east = put(13.4, .4, { far: true, bays: [2.9, 2.9, 2.9, 2.9], deep: [4.05, 4.05], floor: .55, colH: 3.1, colR: .19, podRows: 1, pod: { h: .6, over: 1.2, steps: [['f', 0, 2.4]] }, roof: { ex: 1.5, ez: 1.6, slope: .62, lift: .5, flat: true, pitch: 1.65, n: 1, gable: 2.9 }, floors: [[-5.8, 5.8, -4.05, 4.05, 'maru']], wall: { f: ['open', 'open', 'open', '2'], b: ['board'], l: ['wall'], r: ['open', 'wall', 'wall'] }, solid: [[2.9, 5.9, -4.1, 4.1], [-5.9, 2.9, -4.1, -3.7]] });
parts.west = put(-12.4, .4, { far: true, bays: [2.9, 2.9, 2.9], deep: [4.05, 4.05], floor: .55, colH: 3.1, colR: .19, podRows: 1, pod: { h: .6, over: 1.2, steps: [['f', 0, 2.4]] }, roof: { ex: 1.5, ez: 1.6, slope: .62, lift: .5, flat: true, pitch: 1.65, n: 1, gable: 2.9 }, floors: [[-4.35, 4.35, -4.05, 4.05, 'maru']], wall: { f: ['2', 'open', 'open'], b: ['board'], l: ['wall'], r: ['wall'] }, solid: [[-4.45, -1.4, -4.1, 4.1], [-1.4, 4.45, -4.1, -3.7]] });
parts.jung = put(-.5, 17.5, { bays: [3.1, 3.6, 3.1], deep: [4.2, 4.2], floor: 0, colH: 3.6, colR: .21, podRows: 1, pod: { h: .5, over: 1.2, steps: [['f', 0, 3]] }, roof: { type: 'matbae', ex: 1.2, ez: 1.6, slope: .64, lift: .3, flat: true, pitch: 1.65, n: 1 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, plaques: [[1, 3, 1.9]], solid: [[-5, -4.7, -4.2, 4.2], [4.7, 5, -4.2, 4.2]] });
parts.link = put(-.3, 9, { simple: true, rot: r0 + Math.PI / 2, bays: [2.8, 2.8], deep: [3], floor: 0, colH: 2.9, colR: .16, bracket: 0, pod: { h: .45, over: .5 }, roof: { type: 'matbae', ex: .1, ez: 1, slope: .62, lift: .04, flat: true, pitch: 1.3, n: 1 }, wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, solid: [] });

export const walls = [
  [[10.8, 20.5], [4, 23], [0, 32.5], [-31, 32.5], [-31, 8], [-14, -14], [-10, -26], [60, -27], [60, 20], [37.2, 20.5]], [[83, 20], [79, 20], [79, -33], [130, -39], [130, 12], [114, 14]],
];
const W = { h: 1.8, body: '#cfc8b9', base: '#a39b8d', seg: 16, tile: 16, block: 16 };
for (const w of walls) s.wall(w, W);
s.tree(-3, 29.5, 7, { stems: 3, spread: .6, bark: '#6d5b4a', pads: 3, seed: 6 });

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  name: '강릉대도호부 관아 칠사당', title: 'Chilsadang and the Gangneung Daedohobu Government Office (강릉대도호부 관아 칠사당)',
  outline: [[-32, 7], [-15, -15], [-11, -27], [79, -34], [131, -41], [131, 10], [113, 14], [78, 12], [61, 21], [36, 25], [12, 25], [1, 33.5], [-32, 33.5]], treeR: 130, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.8)], podiums: P.filter(p => p !== lou).map(p => p.podium),
  notes: 'Original exteriors of the government office of Gangneung Daedohobu, generated by scripts/gen-gangneung-chilsadang.mjs: Chilsadang, the magistrate\'s hall, the outer gate, the pavilion Uiunru and, behind the existing separate model of the Imyeonggwan gate, the guest halls of Imyeonggwan. Compared by eye with satellite pictures (World Imagery, viewed only), the generic map footprints and photographs on korean.visitkorea.or.kr. The L shaped plot of Chilsadang, about 30 by 18 m, and the T shaped plan of the guest halls follow the footprints, and the pictures agree with them apart from an offset of about 7 m that is common to all footprints and roads here, so the footprint frame is kept. The pictures still show the former annex buildings on the ground of the rebuilt office, so the places of the magistrate\'s hall, its wing, the gate, Uiunru and the wall lines are estimates. The photographs give the magistrate\'s hall with red posts, light green door leaves and yellow end panels, the two storey gatehouse with red plank doors, white stone feet and an open railed floor, and Uiunru with its red rail above a rubble terrace. No photograph of Chilsadang itself was found: its form follows the text of the heritage record used before, seven bays, a narrow front veranda and a raised floor wing at the front left. Bay widths, heights, the guest hall details, trees and the lettering strokes are estimates (est, approxFacade, approxDims). Every base steps with Terrarium z14 terrain, which rises several metres across the site. No image, texture or outside geometry is embedded.',
});
