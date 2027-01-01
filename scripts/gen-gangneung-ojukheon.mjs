// Ojukheon precinct, Gangneung. Sources and estimates: contributions/assets/gangneung-ojukheon.json
import { C, Site, hall, publish, terrace, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'gangneung-ojukheon', lat: 37.7793, lon: 128.8775, ry: -.577, reach: 48 });
export const parts = {};
const house = { skirt: '#d8d3c8', plaster: '#dcd7cb', wood: '#5a3f2c', rafter: '#93663f', end: '#b98a58' };
const paint = { wood: '#8a2f26', beam: C.green, purlin: '#2d7a68', rafter: '#2b7263', end: '#d8cfae', bracket: '#2d7a68', bracket2: '#a85c37', barge: C.red, door: '#2f7566', panel: '#2f7566', sof: '#6f8f7c', fascia: '#2b7263' };

// Two yards cut into the slope above the brick plaza, and the higher terrace of the shrine
const Y = .15, decks = [
  terrace(s, [-1, 26, -.5, 17.6], Y, { sides: 'fr', stoneW: 3.4 }), terrace(s, [-27, -1, -4.6, 17.6], Y, { sides: 'fl', grid: 5, stoneW: 3 }), terrace(s, [10.6, 24.6, -11, -.5], 1.55, { sides: 'flr', stoneW: 3 }),
];

s.count('decks');
// Ojukheon: three by two bays on a low kerb, plastered walls with a doorway and two white leaves in each bay, double bearing brackets
parts.main = hall(s, {
  x: 6.4, z: 8.8, rot: 1.663, y: Y, bays: [2.95, 2.95, 2.95], deep: [2.6, 2.6], floor: .42, colH: 2.55, colR: .145, bracket: 1, podRows: 1, stoneW: 2.2, inner: [], pal: { ...house, bracket: '#6b4a32' },
  pod: { h: .34, over: 1.35, steps: [] }, roof: { ex: 1.8, ez: 1.8, slope: .62, lift: .5, flat: true, pitch: .39, n: 2, raft: 1.05, gable: 2.7 },
  floors: [[-4.43, 4.43, -2.6, 2.6, 'room']], wall: { f: ['duo'], b: ['duo', 'duo', 'win'], l: ['wall', 'duo'], r: ['wall', 'win'] },
  plaques: [[1, 3, 1.5, '#d8cfb6', '#1d1a18'], [2, 3, 1, '#241d1a', '#e8e0cb']],
});
{ const f = parts.main.f; for (const x of [-2.9, .2]) f.box(x - .5, x + .5, -.34, -.12, 4.1, 4.45, s.tint(C.stone, .05)); f.box(-.9, .1, 0, .1, 2.9, 3.4, s.tint(C.stoneDark, .05)); }

// Munseongsa, the painted portrait shrine of 1975 above two flights of steps
parts.shrine = hall(s, {
  x: 17.5, z: -5.7, rot: .03, y: 1.55, fine: false, crossBeams: false, podRows: 1, stoneW: 2.4, bays: [2.4, 3, 2.4], deep: [2.1, 3.1], floor: 0, colH: 2.95, colR: .19, round: true, bracket: 1, lattice: 'grid', leafW: .62, pal: { ...paint, leaf: '#e6e3da' },
  pod: { h: .75, over: 1.25, steps: [['f', 0, 3.2]], ground: 1.55 }, roof: { ex: 1.6, ez: 1.7, slope: .6, lift: .7, flat: true, pitch: .53, raft: 1.6, gable: 2.4 },
  wall: { f: ['open'], b: ['wall'], l: ['open', 'wall'], r: ['open', 'wall'] }, partitions: [['z', 0, 1, '4'], ['z', 1, 1, 'duo'], ['z', 2, 1, '4']], solid: [[-4, 4, -2.7, .5]], plaques: [[1, 3, 1.6, '#1c211e', '#efe9da']],
});
{ // lower flight down to the yard with sloping cheeks
  const n = 8, z0 = -.5; for (let i = 0; i < n; i++) s.frame(17.5, 0).box(-1.9, 1.9, Y - .1, 1.55 - .165 * (i + 1), z0 + i * .3, z0 + i * .3 + .34, s.tint('#c4beb2', .06), { skip: [0, -1] });
  for (const k of [-1, 1]) s.frame(17.5 + k * 2.08, 0).poly([[0, Y - .1, z0], [0, 1.7, z0], [0, Y + .2, z0 + 2.7], [0, Y - .1, z0 + 2.7]], s.tint('#bdb6a9', .04), [k, 0, 0]);
  for (const k of [-1, 1]) { const f = s.frame(17.5 + k * 2.08, 0); f.quad([-.18, 1.7, z0], [.18, 1.7, z0], [.18, Y + .2, z0 + 2.7], [-.18, Y + .2, z0 + 2.7], s.tint('#cdc6ba', .04), [0, 1, .3]); f.box(-.18, .18, Y - .1, Y + .2, z0 + 2.6, z0 + 2.72, s.tint('#bdb6a9', .04)); }
}

// The two gates on the plaza side at the head of broad granite stairs
const gate = (x, z, stairs) => hall(s, {
  x, z, y: Y - .1, simple: true, fine: false, bays: [1.75, 2.3, 1.75], deep: [1.45, 1.45], floor: 0, colH: 2.8, colR: .17, round: true, crossBeams: false, noPod: true, leafW: .5,
  pod: { h: .12, over: .8, steps: [['f', 0, stairs]] }, roof: { type: 'matbae', ex: .85, ez: 1.25, slope: .62, lift: .3, flat: true, pitch: .43, n: 1, raft: 1.3 },
  wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, solid: [[-3.05, -2.7, -1.5, 1.5], [2.7, 3.05, -1.5, 1.5]], partitions: [['z', 1, 1, 'gate']], pal: { ...paint, plaster: '#8a2f26', door: '#8a2f26' }, plaques: x > 0 ? [[1, 3, 1.1, '#1c211e', '#e8e0cb']] : [],
});
parts.gateA = gate(-8.9, 18.9, 4); parts.gateB = gate(18, 18.9, 5.6);
for (const g of [parts.gateA, parts.gateB]) g.f.quad([-3.5, 0, -2], [3.5, 0, -2], [3.5, 0, 2.25], [-3.5, 0, 2.25], s.tint('#bdb6a9', .03), [0, 1, 0]);

// Main house rebuilt in 1995: the outer quarters in front, the inner quarters behind, a wing on the left
const low = { simple: true, fine: false, pal: house, crossBeams: false, leafW: .5, apron: .3 };
parts.outer = hall(s, {
  ...low, x: -16.2, z: 1.2, rot: -.1, y: Y, bays: Array(5).fill(3.3), deep: [1.4, 2.4], floor: .5, inner: [], colH: 2.4, pod: { h: .42, over: .75, steps: [] }, roof: { ex: 1.1, ez: 1.15, lift: .4, flat: true, pitch: .5, n: 1 },
  wall: { f: ['duo', 'open', 'open', 'duo', 'win'], b: ['wall', 'win'], l: ['wall'], r: ['duo', 'wall'] }, partitions: [['z', 1, 1, 'duo'], ['z', 2, 1, 'wall']],
});
parts.inner = hall(s, {
  ...low, x: -13.6, z: -11.8, rot: -.1, bays: Array(4).fill(3.56), deep: [1.5, 3], floor: .5, colH: 2.45, pod: { h: .5, over: .8, steps: [['f', 0, 1.8]] }, roof: { ex: 1.2, ez: 1.2, lift: .4, flat: true, pitch: .55, n: 1 },
  wall: { f: ['wall', 'open', 'open', 'win'], b: ['wall'], l: ['wall'], r: ['win'] }, partitions: [['z', 1, 1, '4'], ['z', 2, 1, 'board']],
});
parts.wing = hall(s, { ...low, x: -23.7, z: -5.2, rot: Math.PI / 2 - .1, y: .5, bays: [4.05, 4.05], deep: [3], floor: .3, colH: 2.1, colR: .11, pod: { h: .25, over: .4 }, roof: { type: 'matbae', ex: .2, ez: .8, slope: .6, lift: .05 }, wall: { f: ['board', 'win', 'board'], b: ['wall'], l: ['wall'], r: ['wall'] } });

// Side gate between the yards, and the tiled walls of pale granite blocks along the terrace edge
parts.side = hall(s, { x: -1, z: 0, rot: Math.PI / 2, y: Y - .1, simple: true, noPod: true, bays: [1.7], deep: [.9], floor: 0, colH: 2.3, colR: .11, crossBeams: false, pod: { h: .1, over: .3 }, roof: { type: 'matbae', ex: .4, ez: .8, slope: .66, lift: .1 }, wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, pal: house, solid: [] });
const block = { h: 1.45, body: '#b9b2a5', base: '#aca497', block: 2.8, tile: 2.8, seg: 11, level: Y };
export const walls = [[[-26.7, 17.3], [-12.1, 17.3]], [[-5.7, 17.3], [14.8, 17.3]], [[21.2, 17.3], [25.7, 17.3], [25.7, -.4]], [[-1, 17.1], [-1, 1]], [[-1, -1], [-1, -4.4]], [[-26.7, 17.3], [-26.7, 5]]];
s.count('halls');
for (const w of walls) s.wall(w, block);
export const back = [[[-26.7, 5], [-27.8, -17], [-4, -18.6], [-1, -4.4]], [[25.7, -.4], [25.9, -12.6], [10, -13.6]]];
for (const w of back) s.wall(w, { ...block, level: null, seg: 11, tile: 5.5, block: 5.5 });

s.count('walls');
// Black bamboo behind the hall and beside the shrine, crape myrtles on the bank, clipped shrubs by the stairs
for (const [i, [x, z, n]] of [[.7, 6, 4], [.8, 11.6, 4]].entries()) s.ojuk(x, z, { n, r: .9, h: 3.6, seed: i + 1 });
s.count('bamboo');
for (const [i, [x, z]] of [[10.5, 20.8]].entries()) s.tree(x, z, 3.8, { stems: 4, spread: .6, bark: '#a98a70', r: .02, pads: 3, shade: '#8a3a52', mid: '#c2587a', sun: '#e58fa9', seed: 8 + i });
for (const [i, [x, z, r]] of [[13.2, 23, 1.2], [-5.4, 21, .9]].entries()) s.shrub(x, z, r, i + 3, '#4f6a34');
s.count('trees'); s.pine(2.5, -6, 11, 7);

s.count('pines');
if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
const stair = [['gateA', 2], ['gateB', 2.8]].flatMap(([k, w]) => Array.from({ length: 5 }, (_, i) => { const g = parts[k], z = 2.25 + i * 1.02; return { pts: [[-w, z], [w, z], [w, z + 1.02], [-w, z + 1.02]].map(q => g.f.xz(...q)), h: +(g.y0 - .3 - i * .575).toFixed(2) }; }));
publish(s, r, {
  name: '강릉 오죽헌', title: 'Ojukheon Precinct, Gangneung (강릉 오죽헌)',
  outline: [[-30, -21], [27, -21], [27, 26], [-30, 26]], treeR: 40, coll: [...P.flatMap(p => p.solid), ...walls.flatMap(w => wallColl(s, [w], 1.45, Y)), ...wallColl(s, back, 1.45)],
  podiums: [...decks, ...P.filter(p => p !== parts.side).map(p => p.podium), ...stair, ...[0, 1].map(i => ({ pts: [[15.6, -.5 + i * 1.2], [19.4, -.5 + i * 1.2], [19.4, .7 + i * 1.2], [15.6, .7 + i * 1.2]], h: +(1.15 - i * .65).toFixed(2) }))],
  notes: 'Original exterior of the Ojukheon precinct (Treasure) generated by scripts/gen-gangneung-ojukheon.mjs. Moved about 170 m west of the earlier marker, which stood on another old house: satellite pictures (World Imagery, viewed only) show the walled precinct on the slope above the brick plaza, and the generic map footprints there agree with the roofs to about 1 m. The hall, the shrine Munseongsa, the main house and the two gates stand on those footprints with their bearings. https://encykorea.aks.ac.kr/Article/E0001111 gives three by two bays, a double eave hip and gable roof, a hall facing south east unlike the main house, and the main house rebuilt in 1995. Compared by eye with photographs on korean.visitkorea.or.kr: the low kerb, plastered bays with a doorway and two folded white leaves, the two name boards, the lime dabbed tile ends, the painted shrine above two flights of steps, the red gates over broad stairs and the granite block walls. Heights, bay widths, the rear walls, the side wing, room pattern, planting and the lettering strokes are estimates (est, approxDims). Eojegak is not modelled. The yards are level terraces over Terrarium z14 terrain, 23.1 m at the origin. No image, texture or outside geometry is embedded.',
  meta: { approxFacade: null },
});
