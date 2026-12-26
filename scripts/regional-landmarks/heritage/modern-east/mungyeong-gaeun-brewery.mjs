// Gaeun brewery, Mungyeong: a rendered two storey office with its gable to the street, a long low store with rows of small square
// openings beside it, and the brewing hall behind with a vent monitor and dormers on the ridge.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, gable, gutter, hip, pent } from './parts-roofs.mjs';
import { door, hatch, louvre, sash } from './parts-openings.mjs';
import { core, faces, triangle } from './parts-walls.mjs';
import { jar } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1706, rough: .9 }), R = '#c6b48f', BASE = '#a1957d', DARK = '#4a4036', half = Math.PI / 2, tile = { ...COVER.tile, lo: '#3a3834', hi: '#625d55', ridge: '#33302c' };
const gables = (f, x, z, y, peak, hex) => { for (const s of [-1, 1]) triangle(f.at(s * x, 0, s * half), z, y - .01, peak, hex); };

// Office: 7.6 x 9.4 m, eaves at 5.6 m, band of windows upstairs, vent in the gable.
const O = k.at(5.7, 3), ox = 3.8, oz = 4.7, ot = 5.6, S = O.at(0, oz), T = O.at(0, 0, half);
core(O, ox, oz, ot, R, { base: BASE });
const or = gable(T, { X: oz, Z: ox, top: ot, pitch: .52, over: .7, end: .6, cover: tile }); gables(T, oz, ox, ot, or.y - .1, R);
for (let i = 0; i < 5; i++) sash(S, -1.95 + i, 3.75, .92, 1.3, { cols: 2, rows: 3, hex: DARK, rail: 0, border: .05, lit: i === 1 });
S.box(-2.6, 2.7, 3.5, 3.64, 0, .16, BASE, { skip: 'n' }); louvre(S, 0, 5.85, 1.15, .5, { hex: '#8b8069' });
sash(S, -2.95, 1.15, 1, 1.05, { cols: 2, rows: 2, hex: DARK, rail: 0 }); door(S, -.95, 1.9, 2.35, { y: .05, hex: '#6d6f69', trim: DARK, glaze: .45, lit: true }); sash(S, 1.05, 1.1, 1.35, 1.15, { cols: 3, rows: 2, hex: DARK, rail: 0 });
door(S, 2.95, 1.05, 2, { y: .02, hex: '#7a5233', n: 1 }); pent(O.at(-.95, oz), -1.35, 1.35, 2.62, 2.78, .75, { cover: { ...COVER.tin, lo: '#77746b', hi: '#8b877d' } });
for (const [f, x] of [[O.at(ox, 0, half), -2.6], [O.at(ox, 0, half), .6], [O.at(0, -oz, Math.PI), -1.6]]) sash(f, x, 3.8, 1.4, 1.1, { cols: 3, rows: 2, hex: DARK });
sash(O.at(-ox, 0, -half), 2.6, 4.1, 1.2, .9, { cols: 2, rows: 2, hex: DARK });
for (const s of [-1, 1]) gutter(O.at(0, 0, s * half), -oz - .5, oz + .5, or.eave, ox + .7, [s * -4.2], { hex: '#7c776c', wall: ox });

// Store along the street and the lane: thick render, hipped at the lane corner, openings high and low.
const L = k.at(-2.45, 3), lx = 4.35, lz = 4.6, lt = 3.15; core(L, lx, lz, lt, R, { base: BASE, plinth: .4 });
const lh = hip(L.at(.6, 0), { X: lx + .6, Z: lz, top: lt, pitch: .46, over: .6, cover: tile });
for (const [s, f, w] of faces(L, lx, lz)) {
  if (s === 'n' || s === 'e') continue;
  for (const u of [-.75, -.25, .25, .75]) { hatch(f, u * w, 2.15, .36, { hex: BASE }); hatch(f, u * w + (u < 0 ? .3 : -.3), .55, .42, { hex: BASE }); }
  f.box(-w, w, 1.62, 1.7, 0, .05, BASE, { skip: 'new' });
}
gutter(L, -lx - .5, lx, lh.eave, lz + .6, [2.4], { hex: '#7c776c', wall: lz });
// Paler patches where the render was repaired.
for (const [x, y, w, h] of [[-3.4, 1, 1, .5], [.8, 1.75, 1.3, .35], [2.9, .5, .8, .8]]) L.poly([[x, y, lz + .008], [x + w, y + .08, lz + .008], [x + w * .9, y + h, lz + .008], [x + .1, y + h * .9, lz + .008]], '#b3a37f');

// Brewing hall behind, ridge parallel to the street, gable with small windows to the garden on the right.
const H = k.at(2.4, -6.2), hx = 7.3, hz = 4.5, ht = 3.5, pale = '#d8d2c2'; core(H, hx, hz, ht, R, { base: BASE });
const hr = gable(H, { X: hx, Z: hz, top: ht, pitch: .52, over: .65, end: .5, cover: tile }); gables(H, hx, hz, ht, hr.y - .1, R);
const HE = H.at(hx, 0, half), HN = H.at(0, -hz, Math.PI), HW = H.at(-hx, 0, -half);
for (const x of [-3, -1, 1, 3]) sash(HE, x, 1.75, .6, .8, { cols: 2, rows: 2, hex: pale, rail: 0, lit: x === 1 }); sash(HE, 0, 3.9, .7, .7, { cols: 2, rows: 2, hex: pale, rail: 0 });
for (const x of [-1.8, 1.8]) sash(HW, x, 1.6, .8, .8, { cols: 2, rows: 2, hex: DARK }); for (const x of [2.4, 5]) sash(HN, x, 1.4, 1.1, 1, { cols: 3, rows: 2, hex: DARK });
// Monitor on the ridge: louvres on both sides under its own tiles, and two smaller vent dormers on the rear slope.
const mt = hr.y + .75, M = H.at(-.6, 0), VENT = '#7d6d59'; M.box(-2.9, 2.9, hr.y - .9, mt, -1.15, 1.15, '#6a5b4a', { skip: 'b' });
for (const r of [0, Math.PI]) for (const x of [-2.1, -.7, .7, 2.1]) louvre(M.at(0, r ? -1.15 : 1.15, r), x, hr.y - .3, 1.15, .8, { hex: VENT });
gables(M, 2.9, 1.15, mt, gable(M, { X: 2.9, Z: 1.15, top: mt, pitch: .48, over: .5, end: .4, cover: tile }).y - .08, VENT);
for (const x of [-4.8, 3.9]) {
  const D = H.at(x, -1.9, Math.PI), y = hr.y - .55; D.box(-.8, .8, y - 1.35, y, -.7, .7, VENT, { skip: 'b' }); louvre(D.at(0, .7), 0, y - .7, 1.2, .55, { hex: '#6a5b4a' });
  gables(D, .8, .7, y, gable(D, { X: .8, Z: .7, top: y, pitch: .45, over: .3, end: .25, cover: tile }).y - .08, VENT);
}

// Low annex at the back with its own flat gable, brick chimney of the boiler, jars.
const A = k.at(6, -12.35), at = 2.75, AR = '#cbbd9d'; core(A, 3.9, 1.7, at, AR, { base: BASE });
gables(A, 3.9, 1.7, at, gable(A, { X: 3.9, Z: 1.7, top: at, pitch: .4, over: .5, end: .4, cover: tile }).y - .1, AR);
const AN = A.at(0, -1.7, Math.PI); door(AN, 1.6, 1.8, 2.1, { hex: '#7e827c', trim: DARK }); sash(AN, -1.6, 1.2, 1.1, .9, { cols: 3, rows: 2, hex: DARK }); sash(A.at(3.9, 0, half), 0, 1.3, .9, .8, { cols: 2, rows: 2, hex: pale });
k.box(-3.4, -2.75, -1, 7.4, -9.9, -9.25, '#8a5a45'); k.box(-3.48, -2.67, 7.25, 7.45, -9.98, -9.17, '#6f4a3a', { skip: '' });
for (const [x, z, s] of [[-.4, -11.6, .85], [.6, -11.7, .75], [1.3, -12.1, .8]]) jar(k, x, z, s);

await finish(k, { id: 'mungyeong-gaeun-brewery', name: '문경 가은양조장', en: 'Gaeun Brewery, Mungyeong', gu: '문경', lat: 36.64352, lon: 128.06515, ry: .4208, code: '79-706, Mungyeong',
  footprint: [[-7.9, -2.2], [-5.6, -13.9], [10.3, -14.3], [10.3, 8.3], [-7.9, 8.3]], coll: [block(ox, oz, or.y, 5.7, 3), block(lx, lz, 5, -2.45, 3), block(hx, hz, hr.y, 2.4, -6.2), block(3.9, 1.7, 3.5, 6, -12.35)],
  known: 'brewery of the coal town of Gaeun with an unusual two storey office and a production part, surveyed area 468 m2. Office front, store with small openings, vent monitor and annex follow the photographs from the street, the lane and the garden.',
  guess: 'the office stands on the unmapped corner right of the mapped outline (274 m2), so its width and depth are estimates, as are all heights, the interior division, the chimney and the jars.' });
