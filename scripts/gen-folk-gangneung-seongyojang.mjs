// Seongyojang house, Gangneung. Sources and estimates: contributions/assets/folk-gangneung-seongyojang.json
import { C, Site, hall, publish, wallColl } from './gen-gangneung-hanok-kit.mjs';

const s = new Site({ id: 'folk-gangneung-seongyojang', lat: 37.786344, lon: 128.885069, ry: -.735, reach: 80 });
const parts = {}, pal = { plaster: '#e3dfd5', skirt: '#cfc8ba', wood: '#563e2e', board: '#4a3426', leaf: '#ebe8de' };
const low = { simple: true, fine: false, crossBeams: false, pal, bars: [2, 1], podRows: 1, stoneW: 5 }, hip = { ex: 1.15, ez: 1.15, slope: .62, lift: .4, flat: true, pitch: 1.4, n: 1 }, gab = { type: 'matbae', ex: .35, ez: .95, slope: .62, lift: .08, flat: true, pitch: 1.3, n: 1 };

// The long front range: plaster rooms with small high windows, the raised main gate, plank stores beside it
const gz = -18.2, range = (x, n, w, cells) => hall(s, { ...low, far: true, x, z: gz, y: .15, bays: Array(n).fill(w), deep: [3.6], floor: .3, colH: 2.45, colR: .11, pod: { h: .3, over: .5 }, roof: { ...gab, ez: 1.15 }, wall: { f: cells, b: ['plain'], l: ['wall'], r: ['wall'] } });
parts.rangeL = range(-39.6, 10, 3.18, ['hi', 'hi', 'hi', 'hi', 'door', 'hi', 'hi', 'hi', 'hi', 'door']); parts.rangeR = range(-8, 8, 3.1, ['plank', 'hi', 'hi', 'hi', 'hi', 'plank', 'open', 'plank']);
parts.gate = hall(s, {
  x: -22, z: gz, y: .15, fine: false, bays: [3], deep: [1.8, 1.8], floor: 0, colH: 3.45, colR: .16, crossBeams: false, podRows: 1, stoneW: 5, pal, pod: { h: .3, over: .6, steps: [['f', 0, 2.8]] }, solid: [],
  roof: { type: 'matbae', ex: .75, ez: 1.25, slope: .62, lift: .32, flat: true, pitch: .5, n: 1, raft: 2 }, wall: { f: ['open'], b: ['open'], l: ['wall'], r: ['wall'] }, partitions: [['z', 0, 1, 'gate']], plaques: [[0, 4, 1.8]],
});
for (const x of [-49, -36.5, -24.6, -13.6]) { // square stone chimneys standing clear of the eaves
  const y = .1, f = s.frame(x, gz + 3.5, 0, y); for (let i = 0; i < 3; i++) f.box(-.46, .46, i ? i * 1.2 : -.9, i * 1.2 + 1.18, -.46, .46, s.tint(i % 2 ? '#c4bba9' : '#d2cabb', .07), { top: false }); f.box(-.54, .54, 3.56, 3.7, -.54, .54, s.tint('#a9a194')); f.prism(0, 0, [[3.7, .7], [3.98, .1]], 4, s.tint(C.tile));
}

// Yeolhwadang, the men's hall of 1815: lattice doors behind a porch, a gabled end room on stone posts at the right
// and the copper canopy on slender timber posts in front
const yeol = parts.yeol = hall(s, {
  x: -36.2, z: -43, y: 2.1, bays: [2.8, 2.8, 2.8], deep: [1.3, 3.2], floor: .5, colH: 2.75, colR: .14, simple: true, fine: false, podRows: 2, stoneW: 2.6, crossBeams: false, pal, bars: [3, 3],
  pod: { h: 1.15, over: .9, steps: [['f', -2.8, 1.8]] }, roof: { ...hip, ex: 1.2, ez: 1.35, lift: .5, pitch: .85, n: 1, raft: 2.6, gable: 2 }, floors: [[-4.2, 4.2, -2.25, 2.25, 'maru']],
  wall: { f: ['open'], b: ['plain'], l: ['open', 'wall'], r: ['plain'] }, partitions: [['z', 0, 1, '4'], ['z', 1, 1, '4'], ['z', 2, 1, '4']], plaques: [[1, 3, 1.5]], solid: [[-4.3, 4.3, -2.3, 1]],
});
parts.yeolWing = hall(s, { ...low, x: -29.9, z: -41.8, y: 2.1, rot: -Math.PI / 2, stilts: true, bars: [3, 2], bays: [2.6, 2.6, 2.4], deep: [3.8], floor: .95, colH: 2.75, colR: .16, pod: { h: .5, over: .5 }, roof: { ...hip, lift: .5, pitch: .9, gable: 2.1 }, wall: { f: ['win', 'plain'], b: ['plain'], l: ['4'], r: ['4'] } });
{
  const f = yeol.f, copper = '#8db3a2', post = s.tint('#8a7a62', .04), z0 = 2.7, z1 = 6.1, hw = 4.4, y0 = 3.55, y1 = 2.95, n = 6;
  for (const x of [-hw + .15, 0, hw - .15]) {
    const z = z1 - .15, g = s.g(...f.xz(x, z)) - yeol.y0;
    f.prism(x, z, [[g - .4, .24], [g + .55, .18]], 4, s.tint(C.stone, .06), true); f.prism(x, z, [[g + .55, .12], [y1 - .1, .1]], 4, post);
    for (const k of [-1, 1]) f.poly([[x, y1 - 1, z], [x + k * .3, y1 - .55, z], [x + k * .62, y1 - .1, z], [x, y1 - .1, z]], post, [0, 0, 1]);
  }
  f.box(-hw - .2, hw + .2, y1 - .16, y1 + .02, z1 - .24, z1 - .06, post, { bottom: true });
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
    const a = -hw - .3 + (2 * hw + .6) * i / n, b = -hw - .3 + (2 * hw + .6) * (i + 1) / n, Z = t => z0 - .4 + (z1 - z0 + .8) * t / 2, Y = t => y0 + (y1 - y0) * t / 2; f.quad([a, Y(j), Z(j)], [b, Y(j), Z(j)], [b, Y(j + 1), Z(j + 1)], [a, Y(j + 1), Z(j + 1)], s.tint(copper, .1), [0, 1, .1]);
  }
  f.quad([-hw - .3, y0 - .08, z0 - .4], [hw + .3, y0 - .08, z0 - .4], [hw + .3, y1 - .08, z1 + .4], [-hw - .3, y1 - .08, z1 + .4], s.tint(C.woodPale, .08, .7), [0, -1, 0]); f.quad([-hw - .3, y1 - .1, z1 + .41], [hw + .3, y1 - .1, z1 + .41], [hw + .3, y1 + .01, z1 + .41], [-hw - .3, y1 + .01, z1 + .41], s.tint(copper, .03, .8), [0, 0, 1]);
  f.rail([-1.8, 2.25], [4.2, 2.25], .5, [0, 1], '#8a6a49', .55);
}

// Low hall and garden on the west of the yard, the plaster wing on its east, the inner quarters beyond
parts.west = hall(s, { ...low, far: true, x: -50.6, z: -29.6, rot: Math.PI / 2, bays: Array(5).fill(3), deep: [4.4], floor: .45, colH: 2.45, pod: { h: .45, over: .9 }, roof: hip, wall: { f: ['2', 'door', 'wall', 'door', '2'], b: ['plain'], l: ['wall'], r: ['wall'] }, plaques: [[0, 3, 1.3, '#d8cfb6', '#1d1a18']] });
parts.seo = hall(s, { ...low, far: true, x: -27.6, z: -30.6, rot: -Math.PI / 2, bays: Array(4).fill(2.7), deep: [4.2], floor: .4, colH: 2.45, pod: { h: .5, over: .6 }, roof: { ...hip, ex: .9 }, wall: { f: ['hi'], b: ['2', 'wall', '2', 'wall'], l: ['wall'], r: ['wall'] } });
parts.yeonji = hall(s, { ...low, far: true, x: -21.6, z: -45.8, bays: Array(4).fill(2.9), deep: [4.6], floor: .5, colH: 2.5, pod: { h: .5, over: .8 }, roof: hip, wall: { f: ['2', '2', 'win', 'wall'], b: ['plain'], l: ['plain'], r: ['wall'] } });
parts.an = hall(s, { ...low, far: true, x: -4.6, z: -38.4, bays: Array(5).fill(2.75), deep: [1.4, 3.4], floor: .5, colH: 2.55, pod: { h: .6, over: .9 }, roof: { ...hip, ez: 1.2 }, wall: { f: ['win', 'open', 'open', 'open', 'win'], b: ['plain'], l: ['plain'], r: ['wall'] }, partitions: [['z', 1, 1, '4'], ['z', 2, 1, '2'], ['z', 3, 1, '2']] });
parts.anW = hall(s, { ...low, far: true, x: -13.7, z: -31.6, rot: Math.PI / 2, bays: Array(4).fill(3.1), deep: [4], floor: .4, colH: 2.35, pod: { h: .45, over: .6 }, roof: hip, wall: { f: ['2', 'plank', 'wall', '2'], b: ['plain'], l: ['wall'], r: ['wall'] } });
parts.dong = hall(s, { ...low, x: 5.4, z: -27.4, bays: [2.7, 2.7, 2.7, 2.7], deep: [2.4, 3], floor: .5, colH: 2.8, colR: .13, pod: { h: 1.1, over: .9 }, roof: { ...hip, ex: 1.3, ez: 1.35, lift: .5, pitch: 1.05, gable: 2.4 }, wall: { f: ['2'], b: ['plain'], l: ['2'], r: ['2'] } });
parts.end = hall(s, { ...low, x: 8.9, z: -12.6, rot: -Math.PI / 2, bays: Array(4).fill(2.7), deep: [4.8], floor: .3, colH: 2.7, pod: { h: .5, over: .7 }, roof: { ...hip, lift: .5, gable: 2.3 }, wall: { f: ['wall', 'door', 'wall', 'wall'], b: ['wall', 'plain'], l: ['wall'], r: ['wall'] } });

// Hwallaejeong, turned to its own bank: the room wing on a stone base, the open wing on stone posts in the lotus pond
const rot = -.55, F = s.frame(32.7, 27.15, rot), at = (u, v) => F.xz(u, v), W = { simple: true, fine: false, crossBeams: false, pal: { ...pal, wood: '#4d3627', panel: '#4d3627' }, colR: .12, floor: .5, colH: 2.5, leafW: .5, apron: .1 };
const roofW = { ex: 1.35, ez: 1.35, slope: .62, lift: .55, flat: true, pitch: .9, n: 1, raft: 2.6, gable: 2.1 };
const [bx, bz] = at(-1.3, 0), bank = parts.bank = hall(s, { ...W, x: bx, z: bz, rot, podRows: 1, stoneW: 2.6, bays: [2.55, 2.55, 2.55], deep: [4.4], pod: { h: .6, over: .6, steps: [['b', -1.3, 1.4]] }, roof: roofW, wall: { f: ['duo'], b: ['duo', 'wall', 'duo'], l: ['duo'], r: ['plain'] } });
const pondAxes = Object.create(s); pondAxes.poly = (p, col, hint, b) => s.poly(p.map(q => F.p(q)), col, F.v(hint), b); pondAxes.g = (u, v) => s.g(...at(u, v));
const water = pondAxes.pond(-9.6, 8.6, 3.1, 22, { leaves: 10, islet: [2, 13, 2], keep: (x, z) => !(x > .2 && x < 7 && z < 7.6) });
const [lx, lz] = at(3.6, 3), lou = parts.lou = hall(s, { ...W, x: lx, z: lz, rot: rot - Math.PI / 2, noPod: true, stilts: true, y: bank.y0 - .01, pod: { h: .01, over: .3 }, bays: [2.45, 2.45, 2.7], deep: [2.4, 2.4], roof: roofW, floors: [[-4.4, 4.3, -3, 3, 'maru']], wall: { f: ['duo'], b: ['plain', 'plain', 'duo'].reverse(), l: ['duo'], r: ['duo'] } });
for (const v of [4.4, 6.7]) for (const u of [1.2, 3.6, 6]) F.box(u - .2, u + .2, water - .4, bank.y0 + .3, v - .2, v + .2, s.tint('#b3aa9a', .08), { top: false });
{ const f = s.frame(...at(3.6, 7), rot, 0), y = bank.y0 + 2.35; f.quad([-.75, y, .35], [.75, y, .35], [.75, y + .5, .5], [-.75, y + .5, .5], s.tint('#2c4a3c', .02), [0, 0, 1]); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const u = -.55 + i * .4, v = y + .1 + j * .12; f.quad([u, v, .39 + j * .036], [u + .28, v, .39 + j * .036], [u + .28, v + .045, .405 + j * .036], [u, v + .045, .405 + j * .036], s.tint('#e8e0cb', .02), [0, 0, 1]); } }
{ const [x, z] = at(2, 13), y = water + .6; s.log([x, y, z], [x + .5, y + 2.6, z + .3], .16, .1, '#6d4c39'); }
s.pine(...at(2, 13), 5.2, 3);

export const walls = [[[-52, -38.2], [-57.5, -38.2], [-57.5, -20.2]], [[13, -36], [13.4, -19.6]]];
for (const w of walls) s.wall(w, { h: 1.6, body: '#cbbfa6', seg: 10, tile: 5, block: 10 });
s.shrub(-42.5, -28, 1.7, 5, '#5d7a3c'); for (const x of [-30, -17, -10]) s.shrub(x, -14.6, .55, x + 60, '#5a5232');
for (const [i, [x, z, h]] of [[-47, -50, 15]].entries()) s.pine(x, z, h, i + 11);

if (process.env.PREVIEW) { await s.write(); process.exit(); }
const r = await s.write(), P = Object.values(parts), n2 = v => +v.toFixed(2);
publish(s, r, {
  treeLabel: '양반고택 강릉 선교장', name: '강릉 선교장', title: 'Seongyojang House, Gangneung (강릉 선교장)',
  outline: [[-61, -13], [-61, -50.5], [14.5, -50.5], [26, -23.5], [26, -5], [28, 16], [44, 29], [36, 40], [28, 54], [8, 41], [20, 20], [4, -5]], treeR: 66,
  coll: [...P.flatMap(p => p.solid), ...wallColl(s, walls, 1.6), { pts: [[-9.6, 8], [8.6, 8], [8.6, 22], [-9.6, 22]].map(q => at(...q).map(n2)), h: n2(water + .3) }], podiums: P.filter(p => p !== lou).map(p => p.podium),
  notes: 'Original exterior of the Seongyojang house generated by scripts/gen-folk-gangneung-seongyojang.mjs. Compared with satellite pictures (World Imagery, viewed only), the generic map footprints and photographs on korean.visitkorea.or.kr. The 60 m front range keeps its line, its raised gate now stands in the middle where the ridge breaks, with four square stone chimneys in front. Yeolhwadang of 1815 faces the yard from the north with its pale green copper canopy, porch rail and gabled end room on stone posts, a low hall closes the yard on the west and a plaster wing on the east. Hwallaejeong of 1816 is turned about 30 degrees to its own bank, with white door leaves and stone posts in a lotus pond of about 18 m by 19 m with a small islet. The pictures lie about 7 m from the footprints here and the model keeps the footprint frame. Room patterns and bays of the inner quarters, heights, walls, planting, water level and the lettering strokes are estimates (est, approxDims). The family shrine behind the hall stays with the map data. The pond stands level above the falling terrain on a turfed bank. Bases step with Terrarium z14 terrain. No image, texture or outside geometry is embedded.',
  meta: { approxFacade: null },
});
