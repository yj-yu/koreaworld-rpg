// Eoeun mission station of Jinan Catholic Church, about 1909: timber church with cut-in corners under a roof of stone slates.
// Run: node scripts/regional-landmarks/heritage/churches-west/jinan-eoeun-mission-station.mjs
import { finishSite, lathe, prism, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { boulders, flight, GRANITE, statue, yard } from './parts-stone.mjs';
import { cell, frameWall, gabledHip } from './parts-timber.mjs';

const k = new Kit({ seed: 1909, rough: .88, emissive: [.8, .58, .3] }), b = k.b, side = Math.PI / 2;
const WOOD = '#582a25', WHITE = '#e8e5de', BAR = '#3f1f1c', PLANK = '#6d4230', SLATE = ['#7a7175', '#867d80', '#6c6468', '#918a88', '#7d726c', '#635c60'];
const L = 2.6, F = L + .5, X = 7.75, Z = 4.45, N = 1.35, H = 2.55, Y1 = F + H;

// ---- cement platform and the yard held by boulders ------------------------------------------------------------------------
prism(b, rect(-X - .75, X + .75, -Z - .7, Z + .9), -5, L, '#9b978d', { roofHex: '#aaa498' });
yard(b, [[-10.6, 10.6], [10.8, 10.6], [10.8, Z + .5], [-10.6, Z + .5]], L - .5, 8, '#a89a7e'); yard(b, [[-10.6, Z + .5], [-X - .7, Z + .5], [-X - .7, -7], [-10.6, -7]], L - .5, 8, '#a3957a');
boulders(b, [[-10.9, -7, -3.2], [-10.9, 2, -4], [-10.7, 10.9, -5.2], [-4, 11.1, -4], [3, 11.1, -2.4]], 0, L - .35, { size: 1.55, tones: GRANITE, lean: .16 }); boulders(b, [[5.2, 11.1, -1.8], [11, 10.8, -.6]], 0, L - .3, { size: 1.3, tones: GRANITE, lean: .16 });
flight(b, 4.1, 10.7, 2, L - .5, -2.2, { n: 13, tread: .34, hex: '#a59d8c', deep: 3 });
flight(b, 0, Z + .9, 2.2, L, L - .5, { n: 2, tread: .36, deep: .3 });

// ---- plan with the four corners cut in: the outer bays stand back behind a free corner post ---------------------------------
const xs = [-X, -5.2, -2.6, 0, 2.6, 5.2, X], opt = { wood: WOOD, hex: WHITE, post: .2, plate: .22, bar: BAR };
prism(b, rect(-5.1, 5.1, -Z + .1, Z - .1), L - .1, Y1, '#352a25', { top: false }); prism(b, rect(-X + .1, X - .1, -Z + N + .1, Z - N - .1), L - .1, Y1, '#352a25', { top: false });
const heads = [0, 1, 2].map(i => [i / 3, (i + 1) / 3, 2.02, H, 'panel']);
const pane = (a, c) => [[a, c, .05, 1, 'panel'], [a, c, 1, 2.02, 'panel']];
const latticeBay = lit => [...heads, ...pane(0, .17), ...pane(.83, 1), ...[[.17, .5], [.5, .83]].flatMap(([a, c]) => [[a, c, .05, .72, 'door', { hex: PLANK, cols: 1 }], [a, c, .72, 2.02, 'lattice', { cols: 4, rows: 5, lit }]])];
const boardBay = [...heads, ...pane(0, .16), ...pane(.84, 1), [.16, .84, .05, 2.02, 'door', { hex: PLANK, cols: 2, bar: '#4d2c22' }]];
const nook = lit => [[0, .58, .05, .7, 'door', { hex: PLANK, cols: 2 }], [0, .58, .7, 2.02, 'lattice', { cols: 6, rows: 5, lit }], ...pane(.58, 1), [0, .5, 2.02, H, 'panel'], [.5, 1, 2.02, H, 'panel']];
for (const [r, bays] of [[0, [latticeBay(true), latticeBay(false), latticeBay(true), latticeBay(false)]], [Math.PI, [boardBay, latticeBay(false), boardBay, boardBay]]]) {
  const f = k.at(0, 0, r); frameWall(f.at(0, Z), xs.slice(1, 6), F, Y1, bays, opt);
  for (const s of [-1, 1]) { // cut-in corner: set-back wall, its cheek, floor boards, sill and post
    const a = [s * X, s * 5.2].sort((p, q) => p - q); frameWall(f.at(0, Z - N), a, F, Y1, [nook(s < 0)], { ...opt, ends: [s < 0, s > 0] });
    const g = f.at(s * 5.2, Z - N / 2, s * side); cell(g, -N / 2, N / 2, F + .05, F + 1.05, 'panel', opt); cell(g, -N / 2, N / 2, F + 1.05, Y1, 'panel', opt);
    for (let i = 0; i < 5; i++) f.box(a[0], a[1], F - .14, F, Z - N + i * N / 5 + .01, Z - N + (i + 1) * N / 5 - .01, PLANK, { skip: 'n' });
    f.box(s * X - .1, s * X + .1, L, Y1, Z - .1, Z + .1, WOOD); f.box(a[0], a[1], Y1 - .02, Y1 + .22, Z - .1, Z + .12, WOOD, { skip: '' }); f.box(Math.min(s * X, s * X - s * .2), Math.max(s * X, s * X - s * .2), Y1 - .02, Y1 + .22, Z - N, Z, WOOD, { skip: '' });
    f.box(s * X - .22, s * X + .22, L - .1, L + .16, Z - .22, Z + .22, '#8d877a');
  }
  // gable end: white panels below, long lattice lights above, foot of white plaster with vents
  const e = k.at(0, 0, r + side), z0 = Z - N, long = [[0, .13, 1.3, 2.05, 'panel'], [.13, .87, 1.3, 2.05, 'lattice', { cols: 14, rows: 5, lit: r > 0 }], [.87, 1, 1.3, 2.05, 'panel'], [0, 1, 2.05, H, 'panel'], ...[0, 1, 2].map(i => [i / 3, (i + 1) / 3, .05, 1.3, 'panel'])];
  frameWall(e.at(0, X), [-z0, 0, z0], F, Y1, [long, long], opt); e.box(-z0, z0, L, F + .02, X - .1, X + .02, WHITE, { skip: 'nb' });
  for (const u of [-2.4, -.9, .9, 2.4]) e.box(u - .07, u + .07, L + .16, L + .3, X + .02, X + .03, '#2c2926', { skip: 'nb' });
  f.box(-5.2, 5.2, L, F + .02, Z - .1, Z + .02, '#8b8577', { skip: 'nb' }); for (const x of xs.slice(1, 6)) f.box(x - .2, x + .2, L - .05, L + .3, Z - .15, Z + .22, '#958f82');
}

// ---- roof of split stone with tiled ridges, open yellow timber under the verge ----------------------------------------------
gabledHip(k, { EX: X + 1.25, EZ: Z + 1.3, eave: Y1 + .02, rise: 2.75, split: .44, lift: .14, sag: .16, skin: 'slate', tones: SLATE, wallX: X, wallZ: Z, plate: Y1 - .02, soffit: '#8d6b3f', rafter: '#a87f45', tip: '#d8b67d', step: .62, inset: .75, gable: WHITE, barge: '#b58a48',
  ridge: { hex: '#454b4f', cap: '#d3d0c8', w: .3, h: .22 }, slate: .6 });

// ---- Our Lady on her boulder, the stump beside her, bare persimmon trees -----------------------------------------------------
lathe(b, -1.6, 8.9, [[1.1, L - 1], [1.15, L - .1], [1, L + .35], [.6, L + .45], [0, L + .46]], '#a0937c', { sides: 9, smooth: false, sz: .75 }); statue(b, -1.6, L + .45, 8.9, 1.75, { hex: '#eceae2', sash: '#5d95a8' });
lathe(b, -3.5, 8.8, [[.62, L - 1], [.5, L], [.42, L + .7], [.5, L + .95], [.3, L + 1.25], [0, L + 1.3]], '#7d7466', { sides: 7, smooth: false });
const branch = (p, d, len, w, depth) => {
  const q = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; k.beam(p, q, w, w, '#5d5146', { ends: '' }); if (!depth) return;
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + k.rng() * 1.6, s = .55 + k.rng() * .25, v = [d[0] * .55 + Math.cos(a) * s, d[1] * .75 + .15, d[2] * .55 + Math.sin(a) * s], l = Math.hypot(...v); branch(q, v.map(c => c / l), len * .72, w * .58, depth - 1); }
};
for (const [x, z, h] of [[3.1, 9.2, 1.9], [7.4, 9.4, 1.7]]) branch([x, L - .8, z], [.03, .999, .02], h + .6, .3, 3);

await finishSite(b, { id: 'jinan-eoeun-mission-station', name: '진안성당 어은공소', en: 'Eoeun Mission Station, Jinan Catholic Church', gu: '진안', enGu: 'Jinan', lat: 35.747133, lon: 127.483368, ry: 2.0865, night: .9, town: false,
  footprint: [[-11.2, -7.2], [9.4, -7.2], [11.2, 0], [11.2, 11.4], [-11.2, 11.4]], coll: [[-X, X, -Z, Z, 8], [-10.8, 10.8, Z, 10.8, L - .4]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0000280000000: timber church of 1910 on a plan like the character for "sub" with cut-in corners, six bays wide and two deep, nave and aisles, 132.77 m2. Place and heading from the mapped outline of 18 x 11.5 m, taken as the eaves. Slate roof, openings, colours, boulder wall and statue after the official photographs. Estimated: heights, the back, the height of the terrace on ground that rises 4 m across the site.' });
