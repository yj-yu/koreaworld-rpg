// Seongyojang house, Gangneung. Sources and estimates: contributions/assets/folk-gangneung-seongyojang.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'folk-gangneung-seongyojang', lat: 37.786344, lon: 128.885069, ry: -.735, reach: 80 });
const parts = {}, solids = [], fine = false;
const plain = { ex: 1.05, ez: 1.15, lift: .32 };

// The long front range: servants' rooms and stores, the raised main gate and the low women's gate
const range = (x, z, n, w, cells) => hall(s, {
  x, z, fine, bays: Array(n).fill(w), deep: [2.9], floor: .3, colH: 2.2, colR: .11, crossBeams: false, pod: { h: .3, over: .55 },
  roof: { type: 'matbae', ex: .35, ez: .95, slope: .66, lift: .06, pitch: 1.45, raft: 1.9 }, wall: { f: cells, b: ['wall', 'wall', 'board'], l: ['wall'], r: ['wall'] },
});
const gz = -17.8;
parts.rangeW = range(-46.4, gz, 6, 3.03, ['board', 'win', 'win', 'wall', 'board', 'win']);
parts.rangeM = range(-20.65, gz, 8, 2.925, ['win', 'board', 'win', 'win', 'wall', 'board', 'win', 'win']);
parts.rangeE = range(1.9, gz, 3, 3.45, ['win', 'wall', 'board']);
parts.gate = hall(s, {
  x: -34.8, z: gz, fine, bays: [3.1], deep: [1.6, 1.6], floor: 0, colH: 3.7, colR: .16, crossBeams: false, pod: { h: .22, over: .6, steps: [['f', 0, 2.8], ['b', 0, 2.8]] }, solid: [],
  roof: { type: 'matbae', ex: .75, ez: 1.15, slope: .66, lift: .16, pitch: .9, raft: 1 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']], plaque: [0, 4, 1.8],
});
parts.lowGate = hall(s, {
  x: -6.4, z: gz, fine, bays: [2.6], deep: [1.5, 1.5], floor: 0, colH: 2.5, colR: .13, crossBeams: false, pod: { h: .22, over: .5 }, solid: [],
  roof: { type: 'matbae', ex: .35, ez: .95, slope: .66, lift: .06, pitch: .9, raft: 1.3 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']],
});

// Yeolhwadang, the men's hall of 1815 on a high terrace, with the Russian style canopy added in front
const yeol = parts.yeol = hall(s, {
  x: -54.5, z: -33.4, bays: [2.5, 2.5, 2.5, 2.5], deep: [1.3, 2.5, 2.2], floor: .62, colH: 2.75, colR: .14, bracket: 1, fine, podRows: 4, crossBeams: false,
  pod: { h: 1.15, over: .9, steps: [['f', 0, 2.2]] }, roof: { ex: 1.35, ez: 1.35, lift: .5, pitch: .8, raft: 1, gable: 2.4 }, floors: [[-5, 5, -3, 3, 'maru']],
  wall: { f: ['open'], b: ['wall', 'win'], l: ['open', 'win', 'wall'], r: ['open', 'win', 'wall'] }, partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, '2']], plaque: [1, 3, 1.5], solid: [[-5.1, 5.1, -3.1, 1.7]],
});
{
  const f = yeol.f, copper = '#5b7a6b', post = s.tint('#5d6f62', .04), z0 = 3.35, z1 = 7.6, hw = 5.1, y0 = 3.42, y1 = 2.92, n = 10;
  for (const x of [-hw + .15, -hw / 3, hw / 3, hw - .15]) for (const z of [z0 + .1, z1 - .15]) {
    const g = s.g(...f.xz(x, z)) - yeol.y0, base = Math.max(g, z < z1 - 1 ? -9 : g);
    f.prism(x, z, [[base - .4, .19], [base + .3, .16]], 6, s.tint(C.stone, .06), true); f.prism(x, z, [[base + .3, .085], [y1 - .5, .07], [y1 - .1, .12]], 6, post);
    if (z > z1 - 1) for (const k of [-1, 1]) f.bar([x, y1 - .62, z], [x + k * .55, y1 - .1, z], .05, .07, post);
  }
  for (let i = 0; i < n; i++) { // standing seam copper, sloping to the yard, with a cut valance
    const a = -hw - .25 + (2 * hw + .5) * i / n, b = -hw - .25 + (2 * hw + .5) * (i + 1) / n, m = (a + b) / 2, c = s.tint(copper, .14);
    f.quad([a, y0, z0 - .4], [b, y0, z0 - .4], [b, y1, z1 + .3], [a, y1, z1 + .3], c, [0, 1, .1]); f.quad([a, y0 - .07, z0 - .4], [b, y0 - .07, z0 - .4], [b, y1 - .07, z1 + .3], [a, y1 - .07, z1 + .3], s.tint(C.woodPale, .08, .7), [0, -1, 0]);
    f.poly([[a, y1, z1 + .31], [b, y1, z1 + .31], [b, y1 - .22, z1 + .31], [m, y1 - .42, z1 + .31], [a, y1 - .22, z1 + .31]], s.tint('#d8d2bd', .05), [0, 0, 1]);
    f.bar([a, y0 + .03, z0 - .4], [a, y1 + .03, z1 + .3], .04, .05, s.tint(copper, .05, .8));
  }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const u = z0 - .4 + (z1 - z0 + .7) * i / 4, v = z0 - .4 + (z1 - z0 + .7) * (i + 1) / 4, y = z => y0 + (y1 - y0) * (z - z0 + .4) / (z1 - z0 + .7), x = k * (hw + .25); f.poly([[x, y(u), u], [x, y(v), v], [x, y(v) - .22, v], [x, (y(u) + y(v)) / 2 - .42, (u + v) / 2], [x, y(u) - .22, u]], s.tint('#d8d2bd', .05), [k, 0, 0]); }
}

// The other quarters inside the wall
parts.seo = hall(s, { x: -40.6, z: -38.9, simple: true, bays: [2.7, 2.7, 2.7, 2.7], deep: [1.3, 3], floor: .5, colH: 2.5, pod: { h: .6, over: .9, steps: [['f', 0, 1.6]] }, roof: plain, wall: { f: ['open'], b: ['wall'], l: ['open', 'win'], r: ['open', 'win'] }, partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2'], ['z', 2, 1, '2'], ['z', 3, 1, 'win']], solid: [[-5.5, 5.5, -2.2, .9]] });
parts.yeonji = hall(s, { x: -27.5, z: -30.2, simple: true, bays: [2.5, 2.5, 2.5, 2.5], deep: [3.2], floor: .45, colH: 2.4, crossBeams: false, pod: { h: .5, over: .8, steps: [['f', 0, 1.6]] }, roof: plain, wall: { f: ['2', '2', 'open', 'win'], b: ['wall'], l: ['win'], r: ['wall'] } });
parts.an = hall(s, { x: -14.2, z: -39.6, simple: true, bays: [2.8, 2.8, 2.8, 2.8, 2.8], deep: [2.4, 2.6], floor: .5, colH: 2.55, pod: { h: .65, over: .9, steps: [['f', 0, 1.8]] }, roof: { ...plain, ex: 1.2, ez: 1.25 }, wall: { f: ['board', '2', 'open', 'open', '2'], b: ['wall', 'wall', 'board'], l: ['board'], r: ['win', 'wall'] } });
parts.anW = hall(s, { x: -19.9, z: -31.7, rot: Math.PI / 2, simple: true, bays: [2.6, 2.6, 2.6], deep: [3], floor: .4, colH: 2.3, crossBeams: false, pod: { h: .5, over: .6 }, roof: { ...plain, ex: .8 }, wall: { f: ['2', 'win', 'board'], b: ['wall', 'win'], l: ['wall'], r: ['wall'] } });
parts.dong = hall(s, { x: .6, z: -29.6, simple: true, bays: [2.6, 2.6, 2.6, 2.6], deep: [2.4, 2.4], floor: .5, colH: 2.65, podRows: 2, pod: { h: 1, over: 1, steps: [['f', 0, 1.8]] }, roof: { ...plain, ex: 1.25, ez: 1.25, lift: .42 }, wall: { f: ['2'], b: ['2', 'wall'], l: ['2'], r: ['2'] } });
parts.shrine = hall(s, { x: -41.3, z: -56.4, simple: true, bays: [2.4, 2.4, 2.4], deep: [1.4, 2.6], floor: 0, colH: 2.6, crossBeams: false, pod: { h: .5, over: .8, steps: [['f', 0, 1.6]] }, roof: { type: 'matbae', ex: .75, ez: 1.05, slope: .66, lift: .15 }, wall: { f: ['open'], b: ['wall'], l: ['open', 'wall'], r: ['open', 'wall'] }, partitions: [['z', 0, 1, '2'], ['z', 1, 1, '2'], ['z', 2, 1, '2']] });

// Hwallaejeong: the room wing on the bank, the open floor wing standing on stone posts in the lotus pond
const px = [23.6, 41], pz = [30.6, 44.5], bank = parts.bank = hall(s, {
  x: 31.4, z: 27.2, bays: [2.55, 2.55, 2.55, 2.55], deep: [2.3, 2.3], floor: .55, colH: 2.5, colR: .11, fine, pod: { h: .55, over: .75, steps: [['b', -1.2, 1.6]] }, crossBeams: false,
  roof: { ex: 1.35, ez: 1.35, lift: .55, pitch: .82, raft: 1.05, gable: 2.3 }, wall: { f: ['2'], b: ['2'], l: ['2'], r: ['2'] }, pal: { panel: C.woodPale },
});
const water = s.pond(...px, ...pz, { leaves: 26, islet: [27.4, 39.8, 1.6], keep: (x, z) => !(x > 31 && x < 39.4 && z < 38) });
const lou = parts.lou = hall(s, {
  x: 33.95, z: 32.1, rot: -Math.PI / 2, fine, noPod: true, y: bank.y0 - .01, pod: { h: .01, over: .3, steps: [] }, bays: [2.6, 2.6], deep: [2.55, 2.55], floor: .55, colH: 2.5, colR: .11, crossBeams: false,
  roof: { ex: 1.35, ez: 1.35, lift: .55, pitch: .82, raft: 1.05, gable: 2.2 }, floors: [[-3.2, 3.2, -3.15, 3.15, 'maru']], wall: { f: ['2'], b: ['2'], l: ['open'], r: ['2'] }, plaque: [0, 3, 1.4],
});
for (const z of [31.9, 34.7]) for (const x of [31.4, 33.95, 36.5]) s.frame(x, z).box(x === 0 ? 0 : -.19, .19, water - 1, bank.y0 + .32, -.19, .19, s.tint('#b3aa9a', .08), { top: false });
{ const f = lou.f, y = .55; f.rail([-3.2, 3.15], [3.2, 3.15], y, [0, 1]); f.rail([3.2, 3.15], [3.2, -3.15], y, [1, 0]); f.rail([-3.2, -3.15], [3.2, -3.15], y, [0, -1]); }
s.pine(27.4, 39.8, 5.5, 3);

export const walls = [[[-55.5, -19.3], [-62.5, -19.3], [-62.5, -47], [-49, -62.5], [-33.5, -62.5], [-33.5, -49.5], [-4, -46.5], [13.5, -40], [13.5, -17.8], [7.2, -17.8]]];
for (const w of walls) s.wall(w, { h: 1.6, body: C.earth, seg: 8, tile: 2.7, block: 4 });
for (const [i, [x, z, h]] of [[-52, -51, 14], [-20, -53, 15], [45.5, 33, 10]].entries()) s.pine(x, z, h, i + 11);

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts), L = z => [[-65, z]];
publish(s, r, {
  treeLabel: '양반고택 강릉 선교장',
  name: '강릉 선교장', en: 'Gangneung Seongyojang House', title: 'Seongyojang House, Gangneung (강릉 선교장)',
  outline: [[-64, -13.5], [-64, -64], [15, -64], [15, -24], [46, 20], [46, 60], [17, 60], [17, 5], [4, -13.5]], treeR: 66,
  coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.6), { pts: [[px[0], 38.5], [px[1], 38.5], [px[1], pz[1]], [px[0], pz[1]]], h: +(water + .3).toFixed(2) }],
  podiums: P.filter(p => p !== lou).map(p => p.podium),
  notes: 'Original exterior of the Seongyojang house generated by scripts/gen-folk-gangneung-seongyojang.mjs. https://dh.aks.ac.kr/Edu/wiki/index.php/강릉_선교장 names the inner quarters, Dongbyeoldang on a two tier stone base with door walls, Seobyeoldang, Yeonjidang, the men\'s hall Yeolhwadang of 1815 with its Russian style front canopy, the pavilion Hwallaejeong of 1816 over an artificial pond, the servants\' range and the shrine. The 60 m front range, its 42 degree line and the plots of the halls, the shrine and Hwallaejeong follow the generic map footprints already in the game. Which hall stands on which plot, the bay counts, heights, the two gate positions, the pond size, islet and lotus, the canopy pattern, walls, pines and all colours are estimates (est, approxFacade, approxDims). Podiums step with Terrarium z14 terrain. No image, texture or outside geometry is embedded.',
});
