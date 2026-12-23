// Haeunjeong, Gangneung. Sources and estimates: contributions/assets/pavilion-gangneung-haeunjeong.json
import { C, Site, hall, publish, terrace, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'pavilion-gangneung-haeunjeong', lat: 37.7862, lon: 128.891155, ry: .868, reach: 34 });
const parts = {}, X = 2.9, Z = -1.4;
const pal = { wood: '#6e4f36', beam: '#6a4b33', rafter: '#9a7650', end: '#b9936a', bracket: '#7d5c3f', plaster: '#ddd6c6', door: '#4a3324', maru: '#8a6a4c' };

// Two planted rubble terraces with the hall kerb on top
const decks = [terrace(s, [X - 6.5, X + 6.6, -5.6, 5.6], .2, { sides: 'flr', stoneW: .85, hex: '#aa9f8c', top: '#8f8a60' }), terrace(s, [X - 5.9, X + 5.7, -5.4, 4.1], .72, { sides: 'flr', stoneW: 1.2, hex: '#a89e8f', top: '#a99a7e' })];

// The detached study: plastered room bay, hall bay with white leaves folded back, four lattice leaves, plain weathered frame
const main = parts.main = hall(s, {
  x: X, z: Z, y: .72, bays: [2.75, 2.75, 2.75], deep: [2.35, 2.35], floor: .46, colH: 2.6, colR: .14, bracket: 1, podRows: 1, stoneW: 1.1, pal,
  pod: { h: .36, over: 1.05, steps: [], }, roof: { ex: 1.75, ez: 1.75, slope: .62, lift: .5, pitch: .37, n: 2, raft: .42, gable: 2.6 },
  floors: [[-4.13, 4.13, -2.35, 2.35, 'maru']], wall: { f: ['tall', 'duo', '4'], b: ['board', 'win', 'wall'], l: ['wall', 'wall'], r: ['2', 'win'] }, plaques: [[1, 3, 1.75, '#2a2420', '#d9d2bd']], leafW: .6, apron: .36,
});
{ // boarded band with pierced lozenges over the doors, verse boards on the posts, the porch board and its stones
  const f = main.f, y = main.ct;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const u = -4.13 + 2.75 * i + .55 + j * .55; f.box(u - .24, u + .24, y - .62, y - .33, 2.35, 2.45, s.tint('#7d5c40', .1), { ends: false, top: false }); f.poly([[u - .13, y - .47, 2.46], [u, y - .42, 2.46], [u + .13, y - .47, 2.46], [u, y - .52, 2.46]], s.tint('#c9b792', .05), [0, 0, 1]); }
  for (const x of [-4.13, -1.38, 1.38, 4.13]) { f.box(x - .1, x + .1, 1.1, 2.75, 2.5, 2.55, s.tint('#2a2623', .05), { top: false }); for (let k = 0; k < 6; k++) f.quad([x - .055, 1.2 + k * .26, 2.556], [x + .055, 1.24 + k * .26, 2.556], [x + .045, 1.35 + k * .26, 2.556], [x - .05, 1.33 + k * .26, 2.556], s.tint('#d5cfc0', .06), [0, 0, 1]); }
  for (let i = 0; i < 6; i++) f.box(-4.4 + i * 1.467, -4.4 + (i + 1) * 1.467, .3, .42, 2.45, 3.05, s.tint(pal.maru, .12), { ends: false });
  f.box(-.9, .9, -.02, .24, 3.05, 3.5, s.tint(C.stone, .05)); for (const x of [-3.2, 3]) f.box(x - .55, x + .55, -.02, .16, 3.05, 3.4, s.tint(C.stone, .08));
  // brick and tile chimney at the back of the room bay
  f.box(-5.3, -4.6, -.9, 1.3, -3.9, -3.2, s.tint('#a58a6a', .06)); f.box(-5.4, -4.5, 1.3, 1.42, -4, -3.1, s.tint(C.tile, .06)); f.box(-5.1, -4.8, 1.42, 1.7, -3.7, -3.4, s.tint(C.earth, .06));
}
const steps = (x, w, y, z, n, rise, rough = 0) => { const f = s.frame(x, 0); for (let i = 0; i < n; i++) f.box(-w / 2 - (rough && i % 2 ? .12 : 0), w / 2 + (rough && i % 3 ? .1 : 0), y - rise * (i + 1) - .5, y - rise * (i + 1), z + i * .32, z + i * .32 + .36, s.tint(C.stone, .1), { skip: [0, -1] }); };
steps(X, 1.4, .72, 4.1, 3, .17); steps(X, 1.4, .37, 5.06, 8, .17); steps(X + 6, 1.3, .3, 4.4, 7, .2, 1);

// Gatehouse: raised passage between two low rooms
const gz = 26.6, row = { simple: true, z: gz, pal, crossBeams: false, floor: .3, colR: .11, pod: { h: .18, over: .4 }, deep: [2.6] };
for (const [k, x] of [['gateL', X - 2.35], ['gateR', X + 2.35]]) parts[k] = hall(s, { ...row, x, bays: [2.2], colH: 2, roof: { type: 'matbae', ex: .45, ez: .8, slope: .62, lift: .12, flat: true, pitch: .37, n: 1, raft: 1 }, wall: { f: ['win'], b: ['win'], l: ['wall'], r: ['wall'] } });
parts.gate = hall(s, { ...row, x: X, bays: [2.5], floor: 0, colH: 2.95, colR: .14, pod: { h: .2, over: .3, steps: [['f', 0, 2]] }, roof: { type: 'matbae', ex: .55, ez: 1, slope: .62, lift: .2, flat: true, pitch: .37, n: 2, raft: .7 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']], solid: [] });

// Rubble walls with tiled copings, climbing beside the hall on the right
export const walls = [[[X - 3.5, gz], [X - 7, gz], [X - 7, -5.8]], [[X + 3.5, gz], [X + 7, gz], [X + 7, -7]]];
for (const w of walls) s.wall(w, { h: 1.55, body: '#b09a7a', base: '#9c8f7b', seg: 3.6, tile: 1.8, block: 3.6, stones: 7 });
for (const [i, [u, h, w]] of [[1.35, .8, .17], [2.65, .95, .19], [4.5, .7, .18]].entries()) { const x = X + u, z = 6.7, f = s.frame(x, z, 0, s.g(x, z)); f.prism(0, 0, [[-.4, w * 1.25], [h - .08, w * 1.2], [h, w * .85]], i === 1 ? 6 : 4, s.tint('#a79c88', .08), true); }

for (const [i, [x, z, h]] of [[X + 9.4, -5, 14], [X - 4, -9.5, 13], [X + 2.5, -10.5, 14]].entries()) s.pine(x, z, h, i + 4);
s.tree(X - 5.3, 7.5, 4.6, { stems: 3, bark: '#6d5b4a', pads: 6, seed: 5 });
for (const [i, [x, z, r]] of [[-4.2, 4.8, .7], [-2.4, 4.8, .55], [1.8, 4.9, .55], [3.4, 4.8, .6]].entries()) s.shrub(X + x, z, r, i + 2, '#5d7038');

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts), g = v => +v.toFixed(2);
const flight = [[4.1, 5.06, .4], [5.06, 6.1, -.05], [6.1, 7.6, -.6]].map(([a, b, h]) => ({ pts: [[X - .8, a], [X + .8, a], [X + .8, b], [X - .8, b]], h: g(h) }));
publish(s, r, {
  treeLabel: '해안정자 강릉 해운정', title: 'Haeunjeong, Gangneung (강릉 해운정)',
  outline: [[X - 7.4, -7.5], [X + 7.4, -7.5], [X + 7.4, gz + 2], [X - 7.4, gz + 2]], treeR: 30, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.55)], podiums: [...decks, ...flight, ...P.map(p => p.podium)],
  notes: 'Original exterior of Haeunjeong (Treasure, 1530) generated by scripts/gen-pavilion-gangneung-haeunjeong.mjs. https://encykorea.aks.ac.kr/Article/E0001126 gives the detached study of three by two bays, single-wing brackets, a hip and gable roof and an undecorated frame. Compared by eye with twelve photographs on korean.visitkorea.or.kr: a plastered bay with a lattice window, a middle bay with white leaves folded back, four lattice leaves on the right, the boarded band with lozenges, verse boards on the posts, the two rubble terraces with a narrow flight of steps, three small stone markers, the rough steps and climbing wall on the right, the rubble walls with tiled copings and the gatehouse with a raised passage between two plastered rooms. The 50 degree turn, the yard about 14 m wide and 28 m from gate to hall follow satellite pictures (World Imagery, viewed only), shifted to the generic map footprint of the neighbouring house, which lies about 9 m from the same house in the pictures. The roof itself is hidden by trees there, so the place is good to about 3 m. Bay widths, heights, the back walls, chimney, trees and lettering strokes are estimates (est, approxDims). The yard follows Terrarium z14 terrain. No image, texture or outside geometry is embedded.',
  meta: { approxFacade: null },
});
