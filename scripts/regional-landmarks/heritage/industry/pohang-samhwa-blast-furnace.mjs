// Blast furnace of the former Samhwa ironworks, Pohang: a small riveted furnace of 1943 on its hearth, with the ring main and tuyeres,
// the gas downcomer and the inclined skip hoist that climbs over its mouth. Shown in the open beside a company museum.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { members, strut } from '../works/parts-steel.mjs';
import { collar, ladder, pipe, plateShell, ringMain, ringRail } from './parts-plate.mjs';
import { block, finish } from './parts-site.mjs';

const { PI, cos, sin } = Math;
const k = new Kit({ seed: 1943, rough: .78 }), SHELL = '#5a5055', DARK = '#3b3435', STEEL = '#54423b', RUST = '#6a4434';

// ---- furnace ------------------------------------------------------------------------------------------------------------
k.cyl(0, 0, -3.5, .3, 3.5, 3.5, 24, '#8f8a80', { cap: true });
plateShell(k, [[.3, 1.95], [1.5, 1.95], [2.7, 2], [3.5, 2.35], [4.6, 2.75]], { hex: '#453d3f', plates: 8, strap: '#383033' }); // hearth and bosh
collar(k, 2, 3.05, 4.6, 4.95, DARK);
plateShell(k, [[4.95, 2.42], [6.7, 2.32], [8.45, 2.21], [10.2, 2.1], [11.95, 1.99], [13.7, 1.88], [15.4, 1.78]], { hex: SHELL, plates: 6 });
// Cast iron staves around the hearth, tap hole with its runner, slag notch to one side.
for (let i = 0; i < 16; i++) { const f = k.at(0, 0, i / 16 * 2 * PI + .2).at(0, 1.95); if (i % 8 !== 7) f.box(-.27, .27, .45, 1.45, 0, .1, '#4b4242', { skip: 'nb', amt: .12 }); }
const tap = k.at(0, 0, -.12); tap.box(-.42, .42, .3, 1.35, 1.8, 2.16, DARK, { skip: 'nb' }); tap.poly([[-.17, .55, 2.17], [.17, .55, 2.17], [.17, .95, 2.17], [-.17, .95, 2.17]], '#120f0e');
for (const s of [-1, 1]) tap.box(s * .4 - .1, s * .4 + .1, .3, .55, 2.16, 3.45, RUST); tap.poly([[-.3, .36, 3.45], [.3, .36, 3.45], [.3, .5, 2.16], [-.3, .5, 2.16]], '#2a2220');

// Ring main on hangers, eight tuyere stocks down to the hearth.
ringMain(k, 3.12, 4.15, .36, '#4a4144');
for (let i = 0; i < 8; i++) {
  const f = k.at(0, 0, (i + .5) / 8 * 2 * PI);
  pipe(f, [[0, 4, 3.15], [0, 3.35, 3.2], [0, 2.75, 2.95], [0, 2.4, 2.1]], .15, STEEL, { sides: 6, flanges: [1] });
  strut(f, [.35, 4.6, 2.95], [.35, 4.2, 3.12], .1, DARK); f.box(-.2, .2, 2.2, 2.62, 1.95, 2.12, RUST, { skip: 'n' });
}
// Blast enters the ring main at the back.
pipe(k, [[.9, .1, -4.6], [.9, 3.2, -4.6], [.9, 4.1, -4.1], [.7, 4.15, -3.2]], .34, '#4a4144', { flanges: [1] });

// Openings and patches in the stack: inspection hatches with bolted covers.
for (const [a, y] of [[.35, 7.5], [-1.3, 11], [2.4, 9.2]]) { const f = k.at(0, 0, a).at(0, 2.42 - (y - 4.95) * .061); f.box(-.24, .24, y, y + .5, -.05, .07, DARK, { skip: 'nb' }); f.poly([[-.15, y + .09, .08], [.15, y + .09, .08], [.15, y + .41, .08], [-.15, y + .41, .08]], '#171413'); }

// ---- mouth of the furnace -------------------------------------------------------------------------------------------------
collar(k, 1.7, 2.55, 15.4, 15.75, DARK); collar(k, 2.3, 2.62, 15.75, 16.15, '#453b3b');
for (let i = 0; i < 12; i++) { const f = k.at(0, 0, i / 12 * 2 * PI); strut(f, [0, 14.75, 1.82], [0, 15.42, 2.45], .1, DARK); }
ringRail(k, 2.5, 16.15, { h: .95 });
plateShell(k, [[15.75, 1.62], [16.9, 1.62], [17.5, 1.25], [18.4, 1.15]], { sides: 18, plates: 6, hex: '#4b4244' });
collar(k, 1, 1.42, 18.4, 18.6, DARK, 18); k.cyl(0, 0, 18.6, 19.5, 1.05, 1.5, 12, STEEL, { cap: true }); // receiving hopper
// Gas downcomer on the right, elbows and a dust box at its foot.
pipe(k, [[1.2, 16.5, 0], [2.3, 16.9, 0], [2.95, 16.2, 0], [3.1, 14.6, 0], [3.35, 11.6, 0]], .42, SHELL, { flanges: [1, 3] });
k.cyl(3.4, 0, 10.35, 11.6, .4, .62, 10, STEEL, { cap: true }); k.box(2.95, 3.85, 9.85, 10.35, -.4, .4, DARK, { skip: '' });
members(k, [[[2.05, 10.2, .35], [3, 10.1, .35]], [[2.05, 10.2, -.35], [3, 10.1, -.35]], [[2.1, 8.9, 0], [3.1, 9.9, 0]]], .11, STEEL);

// ---- skip hoist: a braced box truss from the loading trestle to the frame over the mouth -----------------------------------
const FOOT = [-17, 4.6], HEAD = [.9, 24.1], len = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]), ux = (HEAD[0] - FOOT[0]) / len, uy = (HEAD[1] - FOOT[1]) / len;
const W = .9, D = 1.75, at = (s, d, z) => [FOOT[0] + ux * s + uy * d, FOOT[1] + uy * s - ux * d, z]; // s along, d below the upper chord
const bays = 14, S = i => len * i / bays;
for (const z of [-W, W]) for (const d of [0, D]) strut(k, at(0, d, z), at(d ? len * .93 : len, d, z), .17, STEEL);
range(bays, i => {
  for (const z of [-W, W]) { if (i < bays - 1) strut(k, at(S(i), i % 2 ? D : 0, z), at(S(i + 1), i % 2 ? 0 : D, z), .1, STEEL); if (i < bays - 1) strut(k, at(S(i), 0, z), at(S(i), D, z), .085, STEEL); }
  strut(k, at(S(i), 0, -W), at(S(i), 0, W), .1, STEEL); strut(k, at(S(i), i < bays - 1 ? D : 0, -W), at(S(i), i < bays - 1 ? D : 0, W), .1, STEEL);
  if (i < bays - 1) strut(k, at(S(i), D, i % 2 ? W : -W), at(S(i + 1), D, i % 2 ? -W : W), .07, STEEL);
});
for (const z of [-.45, .45]) strut(k, at(0, D - .14, z), at(len * .93, D - .14, z), .08, '#7d6a5e'); // rails of the skip
// The skip stands halfway, its rope runs over sheaves at the head.
const skip = (s, d, z) => at(len * .56 + s, d, z), tub = [[-.8, D - .35], [.8, D - .35], [1, D - 1.4], [-.8, D - 1.4]];
for (const z of [-.55, .55]) { const q = tub.map(([s, d]) => skip(s, d, z)); k.poly(z > 0 ? q : q.reverse(), RUST); }
tub.slice(0, 2).concat([tub[3]]).forEach(([s, d], i) => { const [p, q] = [[tub[1], tub[0]], [tub[2], tub[1]], [tub[0], tub[3]]][i]; k.poly([skip(...p, .55), skip(...p, -.55), skip(...q, -.55), skip(...q, .55)].reverse(), k.v(RUST, .1)); });
strut(k, skip(1, D - .8, 0), at(len, .3, 0), .03, '#2b2624');

// Head frame: four legs from the platform, tie beams, sheave and the small landing beside it.
const legs = [[-1.35, -1.25], [1.35, -1.25], [1.35, 1.25], [-1.35, 1.25]], top = y => lerp(1, .55, (y - 15.75) / 9.25), L = (i, y) => [legs[i % 4][0] * top(y), y, legs[i % 4][1] * lerp(1, .72, (y - 15.75) / 9.25)];
const lv = [15.75, 18.2, 20.6, 22.8, 25];
for (let i = 0; i < 4; i++) {
  strut(k, L(i, 15.75), L(i, 25), .15, STEEL);
  for (let j = 0; j < 4; j++) { strut(k, L(i, lv[j + 1]), L(i + 1, lv[j + 1]), .11, STEEL); strut(k, L(i + j % 2, lv[j]), L(i + 1 - j % 2, lv[j + 1]), .08, STEEL); }
}
k.box(-1.5, 1.5, 22.75, 22.83, -1.35, 1.35, DARK, { skip: '' });
for (const z of [-.4, .4]) { const f = k.at(.35, z, PI / 2, 24.1); range(10, i => { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI; strut(f, [0, .55 * sin(a), .55 * cos(a)], [0, .55 * sin(b), .55 * cos(b)], .09, DARK); if (i % 2) strut(f, [0, 0, 0], [0, .55 * sin(a), .55 * cos(a)], .05, DARK); }); }
strut(k, [.35, 24.1, -.9], [.35, 24.1, .9], .1, DARK);
// Ladders: ground to platform on the front left, platform to the sheaves.
ladder(k, [-1.6, .3, 3.1], [-1.35, 15.9, 2.3], [.8, .6]); ladder(k, [1.25, 16.2, 1.3], [.9, 24.6, 1], [1, 0], { w: .42 });
members(k, [[[-1.5, 6.5, 2.75], [-1.2, 6.5, 2]], [[-1.45, 11, 2.52], [-1.05, 11, 1.7]]], .07, STEEL);

// Loading trestle under the foot of the truss: bents, deck on brackets, hopper, winch on the ground.
for (const x of [-17.6, -14.4]) {
  const y = x < -16 ? 4.2 : 6.1;
  for (const z of [-1.05, 1.05]) { strut(k, [x, -1.5, z * 1.35], [x, y, z], .18, STEEL); k.box(x - .35, x + .35, -3, .22, z * 1.35 - .35, z * 1.35 + .35, '#9a958a'); }
  members(k, [[[x, .4, -1.4], [x, y - .3, 1.05]], [[x, .4, 1.4], [x, y - .3, -1.05]], [[x, y, -1.2], [x, y, 1.2]]], .1, STEEL);
}
members(k, [[[-17.6, .5, 1.38], [-14.4, 5.6, 1.08]], [[-17.6, .5, -1.38], [-14.4, 5.6, -1.08]]], .09, STEEL);
k.box(-20.2, -16.2, 4.2, 4.32, -1.2, 1.2, DARK, { skip: '' });
for (const z of [-1.15, 1.15]) { strut(k, [-20.1, 4.2, z], [-17.6, 2.9, z], .1, STEEL); for (const x of [-20.1, -18.8, -17.5]) strut(k, [x, 4.3, z], [x, 5.3, z], .06, STEEL); strut(k, [-20.1, 5.3, z], [-17.5, 5.3, z], .06, STEEL); }
const w = k.at(-15.9, 3.5); // hoisting winch: bed, drum between gear wheels, motor box
w.box(-1.4, 1.4, -2, .3, -.9, .9, '#8f8a80'); w.box(-1.2, 1.2, .3, .5, -.7, .7, DARK);
for (const x of [-.75, .75]) { const g = w.at(x, 0, PI / 2, 1.05); collarWheel(g); for (const z of [-.45, .45]) strut(w, [x * 1.25, .5, z], [x * 1.25, 1.1, 0], .12, STEEL); }
pipe(w, [[-.9, 1.05, 0], [.9, 1.05, 0]], .36, RUST); w.box(-.5, .5, .5, 1, .55, 1, '#4a3b38');
function collarWheel(g) { // toothed wheel standing upright, both faces drawn
  const n = 14, P = (i, r, x) => { const a = i / n * 2 * PI; return [x, r * sin(a), r * cos(a)]; }, c = k.v(RUST, .1);
  for (let i = 0; i < n; i++) { const r = i % 2 ? .72 : .64; g.at(0, 0, -PI / 2).poly([[0, 0, .06], [r * cos(i / n * 2 * PI), r * sin(i / n * 2 * PI), .06], [r * cos((i + 1) / n * 2 * PI), r * sin((i + 1) / n * 2 * PI), .06]], c); g.at(0, 0, PI / 2).poly([[0, 0, .06], [r * cos(i / n * 2 * PI), r * sin(i / n * 2 * PI), .06], [r * cos((i + 1) / n * 2 * PI), r * sin((i + 1) / n * 2 * PI), .06]], c); const q = [P(i, r, -.06), P(i + 1, r, -.06), P(i + 1, r, .06), P(i, r, .06)]; g.poly(q, c); }
}

// Low iron fence with an information board, two ground lights.
const fence = [[-22.5, -5.6], [6.4, -5.6], [6.4, 6.6], [-22.5, 6.6]];
fence.forEach((a, i) => {
  const c = fence[(i + 1) % 4], n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.4), P = (t, y) => [lerp(a[0], c[0], t), y, lerp(a[1], c[1], t)];
  range(n, j => { strut(k, P(j / n, -2), P(j / n, 1.05), .1, '#2f2b2a'); if (i !== 2 || j !== 4) for (const y of [.25, .9]) strut(k, P(j / n, y), P((j + 1) / n, y), .05, '#2f2b2a'); });
});
k.box(2.6, 4.4, .75, 1.35, 7.2, 7.32, '#5b4a40', { skip: '' }); k.poly([[2.7, .8, 7.33], [4.3, .8, 7.33], [4.3, 1.3, 7.33], [2.7, 1.3, 7.33]], '#cfcabd'); for (const x of [2.8, 4.2]) k.box(x - .05, x + .05, -1, .75, 7.2, 7.3, '#5b4a40');
for (const x of [-4.2, 4.6]) { k.box(x - .22, x + .22, -1, .3, 4.6, 4.95, '#3a3836'); k.poly([[x - .17, .31, 4.9], [x + .17, .31, 4.9], [x + .17, .31, 4.65], [x - .17, .31, 4.65]], '#d8cfb4', 2); }

await finish(k, { id: 'pohang-samhwa-blast-furnace', name: '포항 구 삼화제철소 고로', en: 'Former Samhwa Ironworks Blast Furnace, Pohang', gu: '포항', lat: 35.996665, lon: 129.388844, ry: -PI / 2, code: '79-217, Pohang',
  footprint: rect(-23, 7, -6.2, 7.6), coll: [{ pts: range(8, i => [2.9 * cos(i / 4 * PI), 2.9 * sin(i / 4 * PI)]), h: 18 }, block(1.7, 1.5, 6, -16, 0), block(1.4, .95, 1.4, -15.9, 3.5)], lines: true, near: 1800, h: 25,
  known: 'one of eight small furnaces set up about 1943 by an ironworks at Samcheok, restored and shown here since 2003, 25 m high, 3 m in diameter. Riveted stack, ring main, downcomer, skip hoist truss, trestle and winch follow the photographs.',
  guess: 'the map has no outline, so the model stands on the official point with the hoist running north, where the ground is level and free of buildings. Levels of the platforms, shell radii outside the lining, bracing pattern, tuyere count and fence line are read by eye.' });
