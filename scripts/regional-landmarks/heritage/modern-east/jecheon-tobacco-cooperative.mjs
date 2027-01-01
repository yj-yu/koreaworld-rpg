// Former office of the tobacco growers' cooperative, Jecheon, 1918: symmetrical rendered front, a tall centre bay that ends in a round
// parapet with a fan window over the entrance, pairs and threes of sash windows, hipped cement tile roof.
import { flat, outward } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, gutter, hip, pent } from './parts-roofs.mjs';
import { arched, door, sash } from './parts-openings.mjs';
import { core, faces } from './parts-walls.mjs';
import { paving, shrub } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1918, rough: .9 }), { PI, cos, sin } = Math, R = '#b79c70', DARK = '#9a8058', BASE = '#a48d68', FRAME = '#d3d2c6', X = 7.85, Z = 3.6, top = 3.95;
core(k, X, Z, top, R, { plinth: .95, out: .09, base: BASE });
const [[, S], [, E], [, N], [, W]] = faces(k, X, Z);
// Moulding over the plinth, frieze under the eaves, corner piers.
for (const [, f, w] of faces(k, X, Z)) { f.box(-w - .13, w + .13, .93, 1.06, 0, .15, '#c4ab80', { skip: 'n' }); f.box(-w, w, top - .42, top - .3, 0, .08, '#c4ab80', { skip: 'ne' }); for (const s of [-1, 1]) f.box(s * (w - .28) - .28, s * (w - .28) + .28, 1.06, top - .42, 0, .05, '#bfa579', { skip: 'nbt' }); }
// Tall sash windows in shallow recesses.
const win = (f, x, w = .95, lit = false) => { f.poly([[x - w / 2 - .2, 1.06, .006], [x + w / 2 + .2, 1.06, .006], [x + w / 2 + .2, 3.4, .006], [x - w / 2 - .2, 3.4, .006]], DARK); sash(f, x, 1.32, w, 1.85, { cols: 3, rows: 4, hex: FRAME, border: .07, lit, sill: '#c4ab80' }); };
for (const x of [-6.6, -5.05, -3.75]) win(S, x, .9, x === -5.05); for (const x of [4.2, 5.95]) win(S, x, 1.15, x === 4.2);
for (const f of [E, W]) for (const x of [-2.1, 0, 2.1]) win(f, x, 1); for (const x of [-6.2, -4.4, -2.6, 2.4]) win(N, x, 1);
door(N, 5.4, 1.2, 2.3, { y: .3, hex: '#74624a', n: 1, glaze: .55 }); N.box(4.6, 6.2, -1, .3, 0, 1.1, '#a9a294'); pent(N.at(5.4, 0), -.95, .95, 2.85, 3.15, .95, { cover: { ...COVER.tin, lo: '#8a4a38', hi: '#9c5a45' } });

// Centre bay: 3.7 m wide, .95 m out, straight to 4.25 m, half circle above, its coping standing out.
const bw = 1.85, spring = 4.25, z1 = Z + .95, M = 14, arc = (r, y = spring) => Array.from({ length: M + 1 }, (_, i) => [r * cos(PI * i / M), y + r * sin(PI * i / M)]), A = arc(bw), O = arc(bw + .1), B = k.at(0, z1);
k.box(-bw, bw, .95, spring, 0, z1, R, { skip: 'bt', amt: .02 }); k.box(-bw - .09, bw + .09, -3, .95, Z, z1 + .09, BASE);
B.poly(A.map(p => [...p, 0]), k.v(R, .02)); k.at(0, 1.3, PI).poly(A.map(p => [...p, 0]), k.v(R, .05));
for (let i = 0; i < M; i++) { const [a, b, c, d] = [O[i], O[i + 1], A[i], A[i + 1]]; k.poly([[...a, z1 + .08], [...a, 1.3], [...b, 1.3], [...b, z1 + .08]], k.v('#8d7a5b', .06)); B.poly([[...c, .08], [...a, .08], [...b, .08], [...d, .08]], '#c4ab80'); B.poly([[...d, 0], [...c, 0], [...c, .08], [...d, .08]].reverse(), DARK); }
for (const s of [-1, 1]) B.box(s * bw - .18, s * bw + .18, spring - .12, spring + .06, -.6, .1, '#c4ab80', { skip: 'n' });
arched(B, 0, 3.55, 2, .95, { cols: 4, rows: 2, spokes: 3, hex: FRAME, lit: true });
// Entrance under a red sheet metal hood on brackets, two granite steps.
door(B, 0, 1.9, 2.15, { y: .34, hex: '#6d5136', trim: '#594028', glaze: .5, lit: true }); pent(B, -1.45, 1.45, 2.72, 3.2, 1.05, { cover: { ...COVER.tin, lo: '#8f4632', hi: '#a5563f', edge: '#6f3526', step: .4 }, side: '#7b3c2b' });
for (const s of [-1, 1]) { B.beam([s * 1.25, 2.1, .06], [s * 1.25, 2.68, .9], .08, .1, '#594028'); B.beam([s * 1.25, 2.72, 0], [s * 1.25, 2.68, .98], .08, .1, '#594028'); }
B.box(-1.3, 1.3, -1, .32, 0, .75, '#b1ab9f'); B.box(-1.6, 1.6, -1, .16, .75, 1.15, '#a8a295');
// Narrow round headed windows beside the bay.
for (const s of [-1, 1]) arched(S, s * 2.52, 1.5, .6, 1.5, { cols: 2, rows: 4, spokes: 1, n: 8, hex: FRAME, border: .07 });

const r = hip(k, { X, Z, top, pitch: .48, over: .62, cover: COVER.cement });
gutter(S, -X - .6, -bw - .1, r.eave, .62, [-X + .1], { wall: 0 }); gutter(S, bw + .1, X + .6, r.eave, .62, [X - .1], { wall: 0 }); for (const [f, w] of [[E, Z], [N, X], [W, Z]]) gutter(f, -w - .6, w + .6, r.eave, .62, [w - .1], { wall: 0 });
// Forecourt strip with shrubs under the windows.
paving(k, -1.5, 1.5, z1 + 1.1, 7.2, .05, { step: .75 }); flat(k.b, outward([[-8.4, 3.7], [-1.9, 3.7], [-1.9, 5.2], [-8.4, 5.2]]), .04, '#8a7a5e'); flat(k.b, outward([[1.9, 3.7], [8.4, 3.7], [8.4, 5.2], [1.9, 5.2]]), .04, '#8a7a5e');
[[-7.4, .5], [-5.8, .6], [-3.2, .5], [3.2, .55], [5.1, .5], [7.2, .65]].forEach(([x, s], i) => shrub(k, x, 4.55, s, { seed: i + 2, hex: i % 2 ? '#56703a' : '#6a7f45' }));

await finish(k, { id: 'jecheon-tobacco-cooperative', name: '제천 엽연초생산조합 구 사옥', en: 'Former Tobacco Growers Cooperative Office, Jecheon', gu: '제천', lat: 37.136377, lon: 128.206938, ry: .9081, code: '79-65, Jecheon',
  footprint: [[-9, -4.7], [9, -4.7], [9, 5.4], [1.8, 7.3], [-1.8, 7.3], [-9, 5.4]], coll: [block(X, Z, 5.6), [-bw, bw, Z, z1, 6.1]],
  known: 'timber office of 1918 with an arched entrance front, building area 112.99 m2 (the walls here are 15.7 x 7.2 m inside the mapped outline of 18 x 9 m). Centre bay, fan window, red hood, window groups, plinth and tiled hip roof follow the photographs.',
  guess: 'the direction of the front (towards the open yard and the street in the south-east), all heights, the rear, the second narrow window left of the bay and the planting.' });
