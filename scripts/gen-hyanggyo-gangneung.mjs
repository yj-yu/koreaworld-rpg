// Gangneung Hyanggyo. Sources and estimates: contributions/assets/hyanggyo-gangneung.json
import { addBlob } from './lib/heritage-park-kit.mjs';
import { C, Site, hall, publish, terrace, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'hyanggyo-gangneung', lat: 37.7634, lon: 128.895253, ry: -.323, reach: 52 });
const parts = {}, cx = -1;
const paint = { wood: '#7e2c23', beam: '#7e2c23', purlin: '#2f7360', rafter: '#2f7360', end: '#d5cdb2', plaster: '#d08c70', skirt: '#b9b0a2', door: '#3d7660', panel: '#7e2c23', board: '#7e2c23', sof: '#7f9a86', fascia: '#2b6a58', bracket: '#2f7a66', bracket2: '#a8583a', barge: '#7e2c23' };

// Daeseongjeon: five by three bays, the front row an open porch, swelling round posts with a white foot and a black band,
// brackets on the posts only, plastered ridges and red wind boards on the gables
const shrine = parts.shrine = hall(s, {
  x: cx, z: -17.6, y: 2.9, fine: false, bays: [2.4, 2.4, 2.8, 2.4, 2.4], deep: [2.7, 2.9, 2.7], floor: 0, colH: 3.35, colR: .24, round: true, bracket: 2, podRows: 2, stoneW: 2, crossBeams: false, lattice: 'grid', leafW: .6,
  inner: [], pod: { h: 1.15, over: 1.5, steps: [['f', -4.4, 1.7], ['f', 4.4, 1.7]] }, pal: { ...paint, plaster: '#c77562', ridgeSide: '#c9c4b6', windBoard: '#8a3329' },
  roof: { type: 'matbae', ex: 1.45, ez: 1.75, slope: .64, lift: .4, flat: true, pitch: .45, n: 2, raft: 1.15, ridge: .5 }, wall: { f: ['open'], b: ['wall'], l: ['open', 'wall', 'wall'], r: ['open', 'wall', 'wall'] },
  partitions: [['z', 0, 1, 'wall'], ['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, '2'], ['z', 4, 1, 'wall']], solid: [[-6.3, 6.3, -4.3, 1.5]], plaques: [[2, 3, 2.1, '#17181a', '#d9ab3c']],
});
{ const f = shrine.f; for (const [x, z] of [...shrine.xs.map(x => [x, shrine.D]), [-shrine.W, 1.45], [shrine.W, 1.45]]) { f.prism(x, z, [[.1, .285], [1, .285]], 8, s.tint('#e4e0d5', .03)); f.prism(x, z, [[1, .28], [1.42, .278]], 8, s.tint('#1f1d1c', .03)); } }
s.count('shrine');

// Side ranges: the store rooms beside the shrine yard and the dormitories below them
const range = (x, z, rot, n, w, wall, o = {}) => hall(s, { x, z, rot, simple: true, fine: false, bays: Array(n).fill(w), deep: [5.6], floor: .1, colH: 2.6, colR: .14, crossBeams: false, pal: paint, podRows: 1, stoneW: 6, pod: { h: .4, over: .9 }, roof: { type: 'matbae', ex: .5, ez: 1.3, slope: .56, lift: .12, flat: true, pitch: 1, n: 1 }, bars: [3, 1], wall: { b: ['wall'], l: ['wall'], r: ['wall'], ...wall }, ...o });
for (const [k, up, down] of [[1, 'dongmu', 'dongjae'], [-1, 'seomu', 'seojae']]) {
  parts[up] = range(cx + k * 14.4, -13.2, -k * Math.PI / 2, 4, 4, { f: ['wall', '2', '2', 'wall'] });
  parts[down] = range(cx + k * 14.4, 6, -k * Math.PI / 2, 5, 3.84, { f: ['2', '2', 'wall', '2', '2'] }, { floor: .5 });
}
s.count('ranges');

// Corridor with the raised middle gate on a bank above the lawn
const Y = 1.95, deck = terrace(s, [cx - 11, cx + 11, -12.3, .1], Y, { sides: 'f', stoneW: 3, grid: 6, hex: '#a79f92' });
const row = x => hall(s, { x, z: -2.4, y: Y - .15, bars: [3, 1], simple: true, noPod: true, fine: false, bays: [2.7, 2.7, 2.7], deep: [3], floor: 0, colH: 2.35, colR: .13, crossBeams: false, pal: paint, pod: { h: .15, over: .5 }, roof: { type: 'matbae', ex: .2, ez: 1, slope: .6, lift: .04, flat: true, pitch: .8, n: 1 }, wall: { f: ['wall'], b: ['open'], l: ['open'], r: ['open'] }, solid: [[-4.1, 4.1, 1.3, 1.7]] });
parts.corrW = row(cx - 6.3); parts.corrE = row(cx + 6.3);
/** Two halves turning into each other on a round field. */
const disc = (f, x, y, z, r) => {
  const arc = (a, b, n, cx0, q) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + cx0 + Math.cos(t) * q, y + Math.sin(t) * q, z]; });
  f.poly(arc(0, Math.PI, 9, 0, r), s.tint('#b3332c', .01), [0, 0, 1]); f.poly(arc(Math.PI, 2 * Math.PI, 9, 0, r), s.tint('#2b4f93', .01), [0, 0, 1]);
  f.poly(arc(Math.PI, 2 * Math.PI, 6, -r / 2, r / 2).map(p => [p[0], p[1], z + .01]), s.tint('#b3332c', .01), [0, 0, 1]); f.poly(arc(0, Math.PI, 6, r / 2, r / 2).map(p => [p[0], p[1], z + .01]), s.tint('#2b4f93', .01), [0, 0, 1]);
};
const leaves = (f, w, y1, r) => { for (const k of [-1, 1]) for (let i = 0; i < 3; i++) f.box(Math.min(k * w * i / 3, k * w * (i + 1) / 3) + .01, Math.max(k * w * i / 3, k * w * (i + 1) / 3) - .01, .1, y1, -.05, .05, s.tint('#93312a', .07), { top: false, ends: false }); disc(f, 0, (y1 + .1) * .5, .07, r); };
const gate = (x, z, y, w, colH, steps) => hall(s, { x, z, y: y - .12, simple: true, fine: false, noPod: true, bays: [w], deep: [1.1, 1.1], floor: 0, colH, colR: .17, round: true, crossBeams: false, pal: paint, pod: { h: .12, over: .6, steps: [['f', 0, steps]] }, roof: { type: 'matbae', ex: .85, ez: 1.15, slope: .62, lift: .34, flat: true, pitch: .4, n: 1, raft: .9 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] } });
parts.gate = gate(cx, -2.2, Y, 2.8, 3.1, 2.2); leaves(parts.gate.f, 1.3, 2.35, .55);
s.count('corridor');

// Myeongnyundang: the long lecture hall raised on posts, lattice windows all round above a red balcony
const lec = parts.lec = hall(s, {
  x: cx, z: 20, fine: false, stilts: true, bays: Array(11).fill(3.15), deep: [2.8, 2.8], bars: [4, 1], floor: 2.3, colH: 2.35, colR: .18, crossBeams: false, pal: paint, podRows: 1, stoneW: 6, pod: { h: .35, over: 1, steps: [['f', 0, 3.4]] },
  floors: [[-18.1, 18.1, -3.6, 3.6, 'maru']], roof: { type: 'matbae', ex: 1, ez: 1.6, slope: .6, lift: .3, flat: true, pitch: .75, n: 1, raft: 2.4 }, wall: { f: ['2'], b: ['2'], l: ['wall'], r: ['wall'] }, plaqueY: -.3, plaques: [[5, 3, 2.4, '#17181a', '#e8e0cb']], solid: [[-17.5, -17.1, -2.9, 2.9], [17.1, 17.5, -2.9, 2.9]],
});
{ const f = lec.f; for (const z of [-3.6, 3.6]) { const k = Math.sign(z), n = 6; f.box(-18.1, 18.1, 2.8, 2.9, z - .05, z + .05, s.tint('#8a3228', .04), { ends: false }); f.box(-18.1, 18.1, 2.36, 2.62, z - .03, z + .03, s.tint('#7e2c23', .04), { ends: false, top: false }); for (let i = 0; i <= n; i++) { const x = -18 + 36 * i / n; f.quad([x - .06, 1.95, z + k * .06], [x + .06, 1.95, z + k * .06], [x + .06, 2.9, z + k * .06], [x - .06, 2.9, z + k * .06], s.tint('#7e2c23', .05), [0, 0, k]); } } }
s.count('lecture');

// Outer gate over broad stone steps in a wall of plastered rubble
const gz = 28.4, gy = s.g(cx, gz) + .95; parts.outer = gate(cx, gz, gy, 4, 3.3, 4.2); leaves(parts.outer.f, 1.9, 2.6, .72);
export const front = [[[-21, 21], [-21, gz], [cx - 2.2, gz]], [[cx + 2.2, gz], [18.8, gz], [18.8, 21]]];
for (const w of front) s.wall(w, { h: 1.9, body: '#cfc7b8', base: '#968d80', seg: 8.3, tile: 2.8, block: 4.2, stones: 6 });
export const back = [[[-18.6, -21.4], [-18.6, -26], [16.6, -26], [16.6, -21.4]]]; for (const w of back) s.wall(w, { h: 1.6, body: '#cfc7b8', seg: 9, tile: 9, block: 9 });
s.count('gate and walls');

// Clipped round shrubs on the bank and two tiered pines on the lawn
for (const [i, [x, z, r]] of [[-4.6, 1.9, 1.3], [2.8, 2, 1.3], [-7.8, 2.4, 1.7], [6.2, 2.4, 1.6], [-5.8, 30.3, 1], [4.4, 30.3, 1.1]].entries()) s.shrub(x, z, r, i + 3, i % 3 ? '#48683a' : '#5c5a3a');
for (const [i, [x, z]] of [[-6.4, 5], [2.9, 4.9]].entries()) { const y = s.g(x, z); s.log([x, y - .3, z], [x, y + 2.8, z], .12, .05, '#6d5140'); for (let k = 0; k < 3; k++) addBlob(s.b, { x, y: y + .9 + k * .95, z, rx: 1.35 - k * .35, ry: .42, rz: 1.35 - k * .35, shadeHex: '#1d3420', midHex: '#355934', sunHex: '#557844', jit: .1, sub: 0, flattenBottom: .6, seed: i * 5 + k }); }
s.count('plants');

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  treeLabel: '지방향교 강릉향교', name: '강릉향교', title: 'Gangneung Hyanggyo (강릉향교)',
  outline: [[-22, -27], [19.8, -27], [19.8, 31], [-22, 31]], treeR: 34, coll: [...P.flatMap(p => p.solid), ...wallColl(s, front, 1.9), ...wallColl(s, back, 1.6)], podiums: [deck, ...P.filter(p => ![parts.outer, parts.gate, parts.corrW, parts.corrE].includes(p)).map(p => p.podium)],
  notes: 'Original exterior of Gangneung Hyanggyo generated by scripts/gen-hyanggyo-gangneung.mjs. https://encykorea.aks.ac.kr/Article/E0001090 gives Daeseongjeon (Treasure): five by three bays, a gabled roof with a single eave, an open front bay, round swelling posts, brackets only on the posts, wind boards on the gables and a plastered ridge, and a lecture hall of eleven bays. Satellite pictures (World Imagery, viewed only) and the generic map footprints show the shrine, the corridor with the middle gate, the two side ranges that run on to the long lecture hall in one U, and the outer gate in front of it. The pictures lie about 7 m from the footprints here and the model keeps the footprint frame. Compared by eye with photographs on korean.visitkorea.or.kr: salmon plaster, dark red posts, green rafters and lattice doors, the white and black feet of the shrine posts, the gold name board, red gate leaves with the two colour disc, the lecture hall closed with lattice windows over an open ground storey, the rubble front wall and the clipped shrubs. Heights, bay widths, door positions, yard levels, plants and the lettering strokes are estimates (est, approxDims). The hanging boards on the lecture hall posts are left out. Bases step with Terrarium z14 terrain, which falls about 7 m from the shrine to the outer gate. No image, texture or outside geometry is embedded.',
  meta: { approxFacade: null },
});
