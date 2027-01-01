// Railway maintenance shed at Jinju station: red brick hall of about 1925 with two arched doors side by side, a stepped gable with a
// round window, buttresses along the sides against the thrust of the trusses, and a raised monitor on the ridge. The hall is open to look in.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { COVER, pent, slope } from '../modern-east/parts-roofs.mjs';
import { box, buttress, coping, disc, fill, pierce, round_, surround } from '../churches-east/parts-walls.mjs';
import { glaze } from '../churches-east/parts-openings.mjs';
import { door, louvre, sash } from '../modern-east/parts-openings.mjs';
import { RED, bond, corbels, dressed, ringArch, scars } from './parts-brick.mjs';
import { finish, onEdge } from './parts-site.mjs';

const { PI } = Math, k = new Kit({ seed: 202, rough: .88 }), WALL = '#7c463a', CAPPING = '#5b3a32', TIMBER = '#7b6553', TIN = { ...COVER.tin, step: 1.1, round: .3, lo: '#6e6a63', hi: '#837e75', ridge: '#5b5853', under: '#8d7f66', edge: '#55483d' };
const X = 6.45, D = 39.4, T = .55, EAVE = 6.6, IN = X - T; // z 0 is the front, the hall lies behind it

// ---- front: two basket arches, round window, shoulders, raised middle -------------------------------------------------------------------
const arch = { a: 2.1, y: 3.95, c: 1.25 }, at2 = [-2.85, 2.85], mouths = at2.map(u => round_(u, -.02, arch.a * 2, arch.y + arch.c + .02, { n: 17, rise: arch.c }));
const outline = [[-X, -.02], [X, -.02], [X, 6.9], [X - .2, 6.95], [1.9, 8.85], [1.9, 10.15], [-1.9, 10.15], [-1.9, 8.85], [-X + .2, 6.95], [-X, 6.9]];
const eye = disc(0, 7.15, .62, 16);
function gable(f, holes, o) {
  pierce(f, outline, holes, WALL, { t: T, reveal: '#6f3c30' }); bond(f, outline, holes, { h: .3, w: .85, joint: .018, line: '#a68a7a', ...o });
  for (const s of [-1, 1]) { // raking coping, corbelled shoulders
    const L = [[1.9, 8.85], [X + .12, 6.93]].map(([x, y]) => [x * s, y]); coping(f, s > 0 ? L : L.reverse(), .16, -T - .06, .14, CAPPING);
    f.box(s > 0 ? X - .3 : -X - .22, s > 0 ? X + .22 : -X + .3, 6.55, 6.95, -T, .1, RED[2], { skip: 'n' }); f.box(s > 0 ? X - .15 : -X - .12, s > 0 ? X + .12 : -X + .15, 6.25, 6.55, -T, .06, RED[0], { skip: 'n' });
  }
  coping(f, [[-2.02, 10.15], [2.02, 10.15]], .18, -T - .06, .16, CAPPING); f.box(-1.96, 1.96, 9.95, 10.15, 0, .07, RED[3], { skip: 'n' });
}
gable(k, [...mouths, eye]);
pierce(k.at(0, -T, PI), outline.map(([x, y]) => [-x, y]).reverse(), [...at2.map(u => round_(-u, -.02, arch.a * 2, arch.y + arch.c + .02, { n: 17, rise: arch.c })), eye], '#7a4537', { t: 0 });
for (const u of at2) ringArch(k, u, arch.y, arch.a, arch.c, { n: 22 });
const key = at2.flatMap(u => [[u, 5.12, .55, .5], ...[-1, 1].flatMap(s => [[u + s * 2.3, 3.72, .46, .42], [u + s * 2.26, 1.55, .36, .4], [u + s * 2.3, 0, .46, .38]])]);
dressed(k, key); surround(k, eye, .2, .06, '#6d3a2e', { closed: true }); for (const [x, y] of [[0, 8.0], [0, 6.12]]) dressed(k, [[x, y, .3, .24]], { d: .08 });
glaze(k, eye, { d: .3, nv: 2, nh: 2, frame: '#4a3c33', edge: .05 });
k.box(-.13, .13, 2.3, 3.4, 0, .05, '#e4e0d4', { skip: 'n' }); for (const y of range(5, i => 2.42 + i * .19)) k.poly([[-.06, y, .055], [.06, y, .055], [.06, y + .1, .055], [-.06, y + .1, .055]], '#3b3835');
scars(k, -X + .3, X - .3, 5.6, 8.2, 26, [[-.9, .9, 6.2, 8.1]]); scars(k, -X + .2, -5.2, .6, 5, 6); scars(k, 5.3, X - .2, .6, 5, 5);
// Crack that runs up from the crown of the left arch.
for (const [a, b] of [[[-2.3, 5.75], [-2.1, 6.3]], [[-2.1, 6.3], [-2.25, 6.9]], [[-2.25, 6.9], [-2, 7.5]]]) k.poly([[a[0], a[1], .02], [a[0] + .04, a[1], .02], [b[0] + .04, b[1], .02], [b[0], b[1], .02]], '#4d2c25');

// ---- sides: ten bays with segment headed windows between buttresses -----------------------------------------------------------------------
const bays = 10, step = (D - T) / bays;
for (const s of [-1, 1]) {
  const f = k.at(s * X, -(D + T) / 2, s * PI / 2), half = (D - T) / 2, P = box(0, 0, half * 2, EAVE), wins = [];
  range(bays, i => { const u = -half + (i + .5) * step, z = s > 0 ? -u : u; if (s > 0 && z < 1.5) return; wins.push(round_(u, 1.7, 1.35, 2.5, { n: 7, rise: .22 })); });
  pierce(f, P, wins, WALL, { t: .3 }); bond(f, P, wins, { h: .6, w: 2.7 }); corbels(f, -half, half, EAVE, { step: .8 });
  wins.forEach((w, i) => { glaze(f, w, { d: .24, nv: 2, nh: 4, frame: '#c9c6b9', edge: .06, lit: i % 4 === 1 }); const u = (w[0][0] + w[1][0]) / 2; ringArch(f, u, 3.98, .68, .22, { t: .28, n: 8 }); f.box(u - .85, u + .85, 1.55, 1.7, 0, .13, '#b9b0a0', { skip: 'n' }); });
  for (const i of range(bays + 1, n => n)) buttress(f, Math.max(-half + .3, Math.min(half - .3, -half + i * step)), .6, [[-3, 1.1, .62], [1.4, 4.9, .45]], RED[1], { slope: .7, cap: '#9a8f80' });
  scars(f, -half, half, .8, 6, 14, wins.map(w => [w[0][0], w[1][0], 1.7, 4.2]));
  k.poly(s > 0 ? [[IN, 0, -D], [IN, 0, -T], [IN, EAVE, -T], [IN, EAVE, -D]] : [[-IN, 0, -T], [-IN, 0, -D], [-IN, EAVE, -D], [-IN, EAVE, -T]], '#6d5148'); // inner face
}
k.box(-X - .1, X + .1, -3, -.02, -D - .05, .05, '#8a857b', { skip: 'b' });
// Rear gable with two tall windows on the lines of the tracks.
const R = k.at(0, -D, PI), rear = at2.map(u => round_(u, 1.2, 2.6, 3.9, { n: 11, rise: .8 })); gable(R, [...rear, eye], { h: .5, w: 2.2, joint: 0 });
rear.forEach((w, i) => { glaze(R, w, { d: .3, nv: 4, nh: 5, frame: '#c9c6b9', lit: !i }); ringArch(R, at2[i], 4.3, 1.3, .8, { n: 12 }); }); glaze(R, eye, { d: .3, nv: 2, nh: 2, frame: '#4a3c33' }); k.poly([[-IN, 0, -D + T], [IN, 0, -D + T], [IN, 8, -D + T], [-IN, 8, -D + T]], '#5f463e');

// ---- roof with the raised monitor, trusses ------------------------------------------------------------------------------------------------
const mx = 1.75, my = 8.62, mt = 9.25, top = 9.85;
for (const s of [-1, 1]) {
  const e = s * (X + .5), z0 = -T - .02, z1 = -D + T + .02, [a, b] = s > 0 ? [z0, z1] : [z1, z0];
  slope(k, [e, EAVE + .02, a], [e, EAVE + .02, b], [s * mx, my, a], [s * mx, my, b], TIN); slope(k, [s * (mx + .45), mt - .12, a], [s * (mx + .45), mt - .12, b], [0, top, a], [0, top, b], TIN);
  const f = k.at(s * mx, -D / 2, s * PI / 2), l = D / 2 - T; f.box(-l, l, my - .15, mt + .02, -.08, 0, '#5d4c3e', { skip: 'b' }); range(bays, i => louvre(f, -l + (i + .5) * 2 * l / bays, my + .1, 2 * l / bays - .35, .42, { hex: '#7a6856' }));
}
k.beam([0, top + .06, -T], [0, top + .06, -D + T], .32, .1, TIN.ridge, { ends: 'both' });
range(9, i => { // tie beam, principal rafters, twin posts under the monitor, cross braces
  const z = -T - (i + 1) * (D - 2 * T) / 10, y = EAVE - .15, B = (p, q, w) => strut(k, [...p, z], [...q, z], w, TIMBER);
  B([-IN, y], [IN, y], .3); for (const s of [-1, 1]) { B([s * IN, y + .1], [s * mx, my - .3], .24); B([s * mx, y], [s * mx, mt], .22); B([s * mx, y + .2], [s * 3.9, y + .95], .16); B([-s * mx, y + 1.2], [s * mx, my + .3], .12); B([s * 2.6, y - .02], [s * IN, y - 1.1], .16); }
  B([-mx, my + .35], [mx, my + .35], .16);
});

// ---- floor, tracks, a railcar at rest behind the right arch, lamps ------------------------------------------------------------------------
k.poly([[-IN, .02, 0], [IN, .02, 0], [IN, .02, -D + T], [-IN, .02, -D + T]], '#7f7b72'); k.box(-X - .8, X + .8, -1.5, .03, .05, 5.6, '#a5a196', { skip: 'b' });
for (const u of at2) for (const s of [-.72, .72]) { k.box(u + s - .035, u + s + .035, .02, .1, -D + 1.5, 5.6, '#6b5a4e', { skip: 'b' }); k.poly([[u + s - .12 * Math.sign(s) - .05, .034, 5.6], [u + s - .12 * Math.sign(s) + .05, .034, 5.6], [u + s - .12 * Math.sign(s) + .05, .034, -D + 1.5], [u + s - .12 * Math.sign(s) - .05, .034, -D + 1.5]], '#3f3c38'); }
const C = k.at(at2[1], -9), body = '#dedfd9', blue = '#3f6a94'; C.box(-1.42, 1.42, 1, 3.35, -19, 0, body, { skip: 'b', amt: .01 }); C.box(-1.3, 1.3, .45, 1, -18.6, -.25, '#3a3a3a', { skip: 'b' }); C.poly([[-1.42, 3.35, 0], [1.42, 3.35, 0], [1.05, 3.75, 0], [-1.05, 3.75, 0]], body); C.poly([[1.42, 3.35, 0], [1.42, 3.35, -19], [1.05, 3.75, -19], [1.05, 3.75, 0]], '#b9bcb8'); C.poly([[-1.42, 3.35, -19], [-1.42, 3.35, 0], [-1.05, 3.75, 0], [-1.05, 3.75, -19]], '#b9bcb8'); C.poly([[-1.05, 3.75, 0], [1.05, 3.75, 0], [1.05, 3.75, -19], [-1.05, 3.75, -19]], '#a3a6a2');
fill(C, box(0, 1, 2.84, .32), .012, blue); fill(C, box(0, 1.35, .85, 1.95), .012, '#c5c8c3'); for (const x of [-.95, .95]) { fill(C, box(x, 2.1, .72, .85), .014, '#26323a', 1); C.box(x - .16, x + .16, 1.45, 1.62, 0, .05, '#e8e0c0', { skip: 'n' }); } fill(C, box(0, 2.2, .5, .8), .016, '#26323a', 1); C.box(-.2, .2, .7, .95, 0, .5, '#33312f', { skip: 'n' });
for (const s of [-1, 1]) { const f = k.at(at2[1] + s * 1.42, -18.5, s * PI / 2); fill(f, box(0, 1, 19, .32), .012, blue); range(9, i => fill(f, box(-8 + i * 2, 2.05, 1.25, .8), .012, '#26323a', 1)); }
for (const x of at2) for (const z of [-4, -14, -26]) { k.box(x - .3, x + .3, EAVE - .75, EAVE - .6, z - .3, z + .3, '#4b4d4c'); k.poly([[x - .26, EAVE - .755, z - .26], [x + .26, EAVE - .755, z - .26], [x + .26, EAVE - .755, z + .26], [x - .26, EAVE - .755, z + .26]], '#e6dcc0', 2); }

// ---- low annexe on the mapped strip along the rear of the right side -------------------------------------------------------------------------
const A = k.at(X, -28, PI / 2), w = 11.3, d = 3.9; A.box(-w, w, -3, 2.7, 0, d, '#b9ad97', { skip: 'btn' }); A.box(-w - .05, w + .05, -3, .4, 0, d + .05, '#8a857b', { skip: 'btn' });
pent(A, -w - .3, w + .3, 3.75, 2.72, d + .45, { cover: TIN }); for (const s of [-1, 1]) { const q = [[s * w, 2.7, .05], [s * w, 2.7, d], [s * w, 3.62, .05]]; A.poly(s < 0 ? q : q.reverse(), '#b9ad97'); }
const F = A.at(0, d); for (const u of [-9, -6.4, -1.2, 1.4, 6.6, 9.2]) sash(F, u, 1, 1.5, 1.2, { cols: 4, rows: 2, hex: '#e2dfd5', lit: u === 1.4 }); for (const u of [-3.8, 4]) door(F, u, 1.5, 2.2, { y: .05, hex: '#5f6f78', glaze: .45 });

const place = onEdge(35.17874, 128.087973, [1.4, 24.1], [14.8, 19.1]);
await finish(k, { id: 'jinju-rail-depot', name: '진주역 차량정비고', en: 'Jinju Station Rail Depot', gu: '진주', lat: place.lat, lon: place.lon, ry: place.ry, code: '79-202, Jinju',
  footprint: [[-7.4, 5.8], [-7.4, -40.4], [11.6, -40.4], [11.6, -14.6], [7.5, -14.6], [7.5, 5.8]], near: 1700,
  coll: [[-X, -X + T, -D, 0, 6.6], [X - T, X, -D, 0, 6.6], [-X, X, -D, -D + T, 9], ...[[-X, -4.95], [-.75, .75], [4.95, X]].map(([a, b]) => [a, b, -T, 0, 7]), [at2[1] - 1.42, at2[1] + 1.42, -28, -9, 3.7], [X, X + d, -28 - w, -28 + w, 3]],
  known: 'brick shed of about 1925 for the Jinju line, one storey, 688.9 m2 surveyed, two arched doors side by side, round window, buttresses that take the thrust of the trusses, ridge raised on altered king post trusses, bullet scars of the Korean War. White stones on the arches, stepped gable and the railcar inside follow the photographs. A newspaper on the railway park (knnews.co.kr) gives about 11.7 m by 40 m.',
  guess: 'plan from the mapped outline (655 m2), which also holds a lean-to on the east side, drawn plainly. That the doors face south, the heights, the number of bays and the rear gable are estimates.' });
