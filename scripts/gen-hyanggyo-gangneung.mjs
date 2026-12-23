// Gangneung Hyanggyo. Sources and estimates: contributions/assets/hyanggyo-gangneung.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'hyanggyo-gangneung', lat: 37.7634, lon: 128.895253, ry: -.323, reach: 52 });
const parts = {}, cx = -1, plain = { wood: '#6b3527', beam: '#5b4a3a', rafter: '#80664a', barge: '#6b3527', door: '#4a3426', panel: '#6b3527' };

// Daeseongjeon: five by three bays, the front row an open porch, swelling round posts, brackets on the posts only,
// plastered ridges and wind boards on the gables
const shrine = parts.shrine = hall(s, {
  x: cx, z: -18.6, bays: [2.4, 2.4, 2.8, 2.4, 2.4], deep: [2.7, 2.9, 2.7], floor: 0, colH: 3.35, colR: .23, round: true, bracket: 2, podRows: 3, stoneW: 1.4, relief: .04, lattice: 'grid', crossBeams: true,
  inner: [[1, 1], [2, 1], [3, 1], [4, 1]], pod: { h: 1.15, over: 1.5, steps: [['f', -4.4, 1.7], ['f', 4.4, 1.7]] }, pal: { ...plain, ridgeSide: '#c9c4b6', windBoard: '#6f3b2b', bracket: '#7a5b3f', bracket2: '#94704a' },
  roof: { type: 'matbae', ex: 1.45, ez: 1.75, slope: .64, lift: .32, pitch: .5, n: 4, raft: .55, ridge: .5 }, wall: { f: ['open'], b: ['wall'], l: ['open', 'wall', 'wall'], r: ['open', 'wall', 'wall'] },
  partitions: [['z', 0, 1, 'win'], ['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, '2'], ['z', 4, 1, 'win']], solid: [[-6.3, 6.3, -4.3, 1.5]],
});

// The long side ranges and the front corridor that close the shrine yard
const range = (x, z, rot, bays, o = {}) => hall(s, { x, z, rot, fine: false, bays, deep: [3.6], floor: .1, colH: 2.35, colR: .13, round: true, crossBeams: false, pal: plain, pod: { h: .35, over: .6 }, roof: { type: 'matbae', ex: .55, ez: 1, slope: .62, lift: .08, pitch: 1, raft: 1.2 }, wall: { f: ['board', '2'], b: ['wall'], l: ['wall'], r: ['wall'] }, ...o });
const side = Array(6).fill(2.7);
parts.dongmu = range(cx + 14.4, -13.6, -Math.PI / 2, side, { wall: { f: ['open', '2', 'board', 'board', '2', 'open'], b: ['wall'], l: ['wall'], r: ['wall'] } });
parts.seomu = range(cx - 14.4, -13.6, Math.PI / 2, side, { wall: { f: ['open', '2', 'board', 'board', '2', 'open'], b: ['wall'], l: ['wall'], r: ['wall'] } });
const row = (x, n) => range(x, -2.4, 0, Array(n).fill(2.45), { solid: [], wall: { f: ['wall'], b: ['open'], l: ['open'], r: ['open'] } });
parts.corrW = row(cx - 7.2, 3); parts.corrE = row(cx + 7.2, 3);
parts.gate = hall(s, { x: cx, z: -2.4, fine: false, bays: [2, 2.6, 2], deep: [1.7, 1.7], floor: 0, colH: 2.95, colR: .16, round: true, crossBeams: false, pal: plain, pod: { h: .35, over: .7, steps: [['f', 0, 5.4], ['b', 0, 5.4]] }, solid: [], roof: { type: 'matbae', ex: .5, ez: 1.15, slope: .62, lift: .12, pitch: .7, raft: .85 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate'], ['z', 1, 1, 'gate'], ['z', 2, 1, 'gate']] });

// Dormitories and the long lecture hall raised over an open ground storey
const dorm = (x, rot) => range(x, 5.2, rot, [2.9, 2.9, 2.9, 2.9, 2.9], { floor: .5, roof: { ex: .95, ez: 1.05, lift: .3, pitch: 1, raft: 1.2 }, wall: { f: ['2', '2', 'open', 'open', '2'], b: ['wall', 'win'], l: ['wall'], r: ['wall'] } });
parts.dongjae = dorm(cx + 14.4, -Math.PI / 2); parts.seojae = dorm(cx - 14.4, Math.PI / 2);
const lec = parts.lec = hall(s, {
  x: cx, z: 21, fine: false, bays: Array(11).fill(2.7), deep: [2.7, 2.7], floor: 2.35, colH: 2.55, colR: .17, round: true, bracket: 0, crossBeams: false, pal: plain, podRows: 1, pod: { h: .3, over: .8 },
  floors: [[-15.1, 15.1, -3, 3, 'maru']], roof: { type: 'matbae', ex: 1.05, ez: 1.4, slope: .62, lift: .28, pitch: .95, raft: 1.15 },
  wall: { f: ['open'], b: ['open'], l: ['open'], r: ['open'] }, plaque: [5, 3, 1.9], solid: [[-15, -14.6, -2.8, 2.8], [14.6, 15, -2.8, 2.8]],
});
{ // upper storey: plank shutters around the hall with open bays at the middle, the porch board in front and stairs behind
  const f = lec.f, y0 = 2.35, y1 = lec.ct - .28;
  for (let i = 0; i < 11; i++) {
    const a = -14.85 + i * 2.7 + .17, b = a + 2.36, open = i > 3 && i < 7;
    for (const [z, k] of [[2.7, 1], [-2.7, -1]]) if (!open) for (let j = 0; j < 4; j++) { const u = a + (b - a) * j / 4, v = a + (b - a) * (j + 1) / 4 - .03, c = s.tint('#6d4b35', .14); f.quad([u, y0 + .1, z], [v, y0 + .1, z], [v, y1, z], [u, y1, z], [c, c, c.map(q => q * .7), c.map(q => q * .7)], [0, 0, k]); }
  }
  for (const k of [-1, 1]) f.quad([k * 14.88, y0, -2.6], [k * 14.88, y0, 2.6], [k * 14.88, y1, 2.6], [k * 14.88, y1, -2.6], s.tint(C.plaster, .04, .85), [k, 0, 0]);
  f.rail([-15.1, 3], [15.1, 3], y0, [0, 1], '#6b3527');
  for (const x of [-7, 7]) for (let i = 0; i < 8; i++) f.box(x - .75, x + .75, y0 - .32 - i * .28, y0 - .2 - i * .28, -3.36 - i * .3, -3.02 - i * .3, s.tint(C.maru, .1), { bottom: true });
}

export const walls = [
  [[cx - 15.5, 21], [cx - 19.6, 21], [cx - 19.6, -27.5], [cx + 19.6, -27.5], [cx + 19.6, 21], [cx + 15.5, 21]],
];
for (const w of walls) s.wall(w, { h: 1.65, body: C.earth, seg: 5, tile: 2, block: 2.8 });
s.tree(cx - 7.5, 8.5, 8.5, { stems: 3, spread: .55, bark: '#6d5b4a', pads: 7, seed: 5 }); s.pine(cx + 11, -31, 11, 3);

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts);
publish(s, r, {
  treeLabel: '지방향교 강릉향교',
  name: '강릉향교', en: 'Gangneung Hyanggyo Confucian School', title: 'Gangneung Hyanggyo (강릉향교)',
  outline: [[-21.5, -29], [20, -29], [20, 25.5], [-21.5, 25.5]], treeR: 34, coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.65)], podiums: P.map(p => p.podium),
  notes: 'Original exterior of Gangneung Hyanggyo generated by scripts/gen-hyanggyo-gangneung.mjs. https://encykorea.aks.ac.kr/Article/E0001090 gives Daeseongjeon (Treasure): five by three bays, a gabled roof with a single eave, an open front bay, round swelling posts on rough plinth stones over a dressed stone base, brackets only on the posts, wind boards on the gables and a plastered ridge. https://dh.aks.ac.kr/Edu/wiki/index.php/강릉향교 gives the coordinates 37.7634, 128.8948, the lecture hall Myeongnyundang of eleven by two bays, two dormitories of five by two bays, the side shrines, the corridor and the site against a hill with a retaining wall. The earlier marker stood about 770 m to the west. The hall, the two 36 m side ranges, the corridor between them and the 18.5 degree turn follow the H shaped group of generic map footprints there. The position of the lecture hall below them, its open ground storey, heights, colours, door patterns, walls, trees and lettering strokes are estimates (est, approxFacade, approxDims). Bases step with Terrarium z14 terrain, which falls about 8 m from the shrine to the lecture hall. No image, texture or outside geometry is embedded.',
});
