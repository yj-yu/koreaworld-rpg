#!/usr/bin/env node
// gen-small-fittings.mjs: the small fittings of the street (meters, rain pipes, wall boxes, parking stops, roof vents ...) in three versions,
//   X.glb standard, X-hi.glb detailed, X-far.glb far (design-principle/static-assets, shared switch: scripts/prop-levels.mjs).
// Shapes and sizes follow the ordinary Korean article of each kind and are estimates, no survey, no maker, no logo.
// Origins stay as the earlier models had them: wall fittings touch the wall at z = 0 and look along +Z, the rest stand on y = 0.
// Where they stand: scripts/place-small-fittings.mjs.
// Usage: node scripts/gen-small-fittings.mjs [--only name] [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { Mesh, hex, shade, arc, word } from './lib/fittings-mesh.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const { PI, sin, cos } = Math, T = PI * 2;
const STEEL = hex('#a9adad'), ZINC = hex('#8e9494'), DARK = hex('#33373a'), BLACK = hex('#1e2022'), IVORY = hex('#d9d5c6'), WHITE = hex('#dcdcd6'), GREY = hex('#7c8182'), PIPE = hex('#6f7678'),
  GAS = hex('#d2a531'), YELLOW = hex('#e3a51c'), ORANGE = hex('#e8761f'), RED = hex('#b3261e'), GREEN = hex('#3f6b55'), BRASS = hex('#94773f'), WOOD = hex('#a06f45'), CONC = hex('#a5a29a'), RUBBER = hex('#2b2c2d'), GLASS = hex('#39444a');
const q = (L, a, b, c) => [a, b, c][L];
const bolt = (m, x, y, z, r = .008, c = STEEL) => m.cyl([x, y, z], [x, y, z + r * .8], r, r * .85, 6, c, { caps: '1', flat: true });

export const PROPS = {
  // 공중전화 부스: dark frame, open front, stainless phone on the back panel, light box with the handset sign
  t(m, L) {
    const F = hex('#2f3b42'), B = [.53, .63, .61], S = hex('#b9bfc0');
    m.box(0, .04, 0, .88, .08, .84, hex('#5d6163'), { skip: 'y' });
    if (L) m.box(0, .083, .02, .74, .006, .7, hex('#3b3e40'), { skip: 'y' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * .41, 1.0, z * .39, .05, 1.86, .05, F, { skip: 'yY' });
    m.box(0, 2.07, 0, .88, .24, .84, F, { bev: L ? .02 : 0, skip: '' });
    m.box(0, 2.195, 0, .8, .01, .76, shade(F, .8), { skip: 'y' });
    for (const s of [-1, 1]) m.face(s > 0 ? [[-.36, 1.99, .424], [.36, 1.99, .424], [.36, 2.15, .424], [-.36, 2.15, .424]] : [[.36, 1.99, -.424], [-.36, 1.99, -.424], [-.36, 2.15, -.424], [.36, 2.15, -.424]], B);
    // back panel, side rails
    m.box(0, 1.0, -.39, .77, 1.86, .018, hex('#54656d'), { skip: 'yYxX' });
    for (const x of [-.41, .41]) for (const y of L ? [.14, .92, 1.9] : [.92]) m.box(x, y, 0, .035, .05, .74, F, { skip: 'zZ' });
    if (L) for (const x of [-.41, .41]) m.box(x, .5, 0, .012, .7, .74, hex('#61747c'), { skip: 'zZ' }); // lower side panes
    // phone
    m.box(0, 1.3, -.3, .3, .5, .16, S, { bev: L ? .012 : 0, skip: 'z' });
    if (L) {
      m.box(-.085, 1.33, -.205, .055, .23, .04, BLACK, { bev: .01, skip: 'z' }); // handset
      for (const y of [1.24, 1.42]) m.box(-.085, y, -.19, .065, .05, .05, BLACK, { skip: 'z' });
      m.box(.055, 1.47, -.218, .14, .06, .008, hex('#26383a'), { skip: 'z' });
      m.box(.055, 1.31, -.218, .13, .17, .008, hex('#777d80'), { skip: 'z' });
      m.box(.1, 1.13, -.215, .06, .05, .012, BLACK, { skip: 'z' });
      m.box(0, 1.0, -.27, .5, .03, .22, S, { skip: 'z' });
      m.tube([[-.085, 1.22, -.18], [-.12, 1.1, -.16], [-.06, 1.03, -.16], [.02, 1.1, -.2]], .007, q(L, 3, 4, 6), DARK);
      m.strokes(word('공중전화', -.225, 2.02, .1), .4262, .012, F);
    }
    if (L > 1) {
      for (let i = 0; i < 12; i++) m.box(.015 + i % 3 * .04, 1.37 - (i / 3 | 0) * .04, -.211, .028, .027, .01, IVORY, { skip: 'z' });
      for (const z of [-.39, .39]) for (const x of [-.41, .41]) m.box(x, .1, z, .085, .04, .085, shade(F, .7), { skip: 'y' });
      m.box(0, 1.62, -.375, .44, .1, .008, hex('#c9cfce'), { skip: 'z' });
      m.strokes([[-.18, 1.64, .18, 1.64], [-.18, 1.6, .08, 1.6]], -.3705, .012, DARK);
      for (const x of [-.12, .12]) for (const y of [1.08, 1.52]) bolt(m, x, y, -.22, .008, GREY);
      for (const x of [-.385, .385]) m.box(x, 1.4, .0, .008, .9, .02, STEEL);
      m.tube([[.36, .6, .41], [.36, .6, .44], [.36, 1.3, .44], [.36, 1.3, .41]].map(([x, y, z]) => [x, y, z - .025]), .012, 8, STEEL, { caps: '01' });
    }
  },
  // 제설함
  g(m, L) {
    const O = hex('#ee7d1f'), D = shade(O, .72), W = L ? .02 : 0;
    const b = (y, w, z, zc = 0) => [[-w, y, zc + z], [w, y, zc + z], [w, y, zc - z], [-w, y, zc - z]], lo = b(.06, .41, .25), hi = b(.52, .475, .315);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.face([lo[i], lo[j], hi[j], hi[i]], O); }
    m.face([...lo].reverse(), D);
    for (const x of [-.29, .29]) m.box(x, .03, 0, .12, .06, .44, DARK, { skip: 'Yy' });
    m.box(0, .53, 0, 1.0, .05, .69, shade(O, .9), { bev: W * .5 });
    // lid slopes forward
    m.at(0, 0, 0, k => k.prism([[-.345, .555], [.345, .555], [.345, .585], [.25, .605], [-.2, .685], [-.31, .685], [-.345, .65]].map(([z, y]) => [-z, y]), -.5, .5, O, { ends: '' }), { ry: PI / 2 });
    const side = [[.345, .555], [.345, .585], [.25, .605], [-.2, .685], [-.31, .685], [-.345, .65], [-.345, .555]];
    for (const s of [-1, 1]) m.face((s > 0 ? [...side].reverse() : side).map(([z, y]) => [s * .5, y, z]), O);
    // white plate with the name
    m.at(0, .33, .2885, k => { k.box(0, 0, 0, .56, .18, .012, WHITE, { skip: 'z' }); if (L) k.strokes(word('제설함', -.215, -.062, .125), .0068, .014, hex('#1f2a44')); if (L > 1) for (const x of [-.262, .262]) for (const y of [-.072, .072]) bolt(k, x, y, .006, .007, GREY); }, { rx: .14 });
    if (L) {
      m.box(0, .545, .35, .16, .05, .02, DARK, { skip: 'z' });
      for (const x of [-.4, .4]) m.face([[x - .025, .09, .2585], [x + .025, .09, .2585], [x + .025, .49, .314], [x - .025, .49, .314]], D);
    }
    if (L > 1) {
      for (const x of [-.32, .32]) { m.cyl([x - .06, .57, -.35], [x + .06, .57, -.35], .016, .016, 8, DARK); m.box(x, .5, -.33, .07, .12, .012, DARK); }
      for (const s of [-1, 1]) { m.box(s * .485, .4, 0, .04, .03, .2, DARK, { bev: .006 }); for (const z of [-.12, .12]) m.face([[s * .4425, .12, z - .02], [s * .4425, .12, z + .02], [s * .476, .48, z + .02], [s * .476, .48, z - .02]][s > 0 ? 'reverse' : 'slice'](), D); }
      for (const x of [-.25, 0, .25]) m.box(x, .6485, .03, .05, .012, .36, D, { skip: 'yz' });
      m.box(.0, .52, .362, .05, .07, .012, STEEL, { bev: .003 });
      m.box(-.29, .1, .262, .08, .02, .01, DARK); m.box(.29, .1, .262, .08, .02, .01, DARK);
    }
  },
  // 가스 계량기: yellow riser from the ground, valve, meter, pipe back into the wall
  a(m, L) {
    const B = hex('#c9cbc2'), n = q(L, 4, 6, 10);
    const bend = (x0, x1, y, r) => [...arc(r, PI, PI / 2, q(L, 1, 2, 4), (c, s) => [x0 + (x0 < x1 ? r : -r) + (x0 < x1 ? c : -c), y - r + s, .07])];
    m.tube([[-.2, -1.42, .07], ...bend(-.2, -.055, .33, .05), ...bend(-.055, -.2, .33, .05).reverse(), [-.055, .16, .07]], .014, n, GAS);
    m.tube([[.055, .16, .07], [.055, .29, .07], ...(L ? [[.055, .315, .055]] : []), [.055, .325, 0]], .014, n, GAS);
    m.box(0, .0, .075, .22, .2, .13, B, { bev: q(L, 0, .018, .02) });
    if (!L) { m.box(0, .035, .1405, .12, .04, .003, BLACK, { skip: 'z' }); return; }
    m.box(0, .0, .075, .232, .012, .142, shade(B, .7));
    for (const x of [-.055, .055]) { m.cyl([x, .1, .07], [x, .125, .07], .024, .024, q(L, 6, 6, 12), shade(B, .8), { caps: '' }); m.cyl([x, .125, .07], [x, .16, .07], .026, .026, 6, BRASS, { caps: '1', flat: true }); }
    m.box(0, .045, .1395, .15, .055, .006, BLACK, { skip: 'z' });
    m.box(-.02, .045, .1435, .09, .026, .002, hex('#d8d8cf'), { skip: 'z' }); m.box(.045, .045, .1435, .03, .026, .002, hex('#b5372c'), { skip: 'z' });
    // valve on the riser
    m.cyl([-.2, -.62, .07], [-.2, -.55, .07], .022, .022, q(L, 6, 6, 10), BRASS); m.box(-.2, -.585, .112, .018, .1, .012, hex('#c22f22'), { bev: L > 1 ? .003 : 0 }); m.cyl([-.2, -.585, .09], [-.2, -.585, .108], .009, .009, 6, BRASS, { caps: '' });
    for (const y of [-1.1, -.2]) { m.box(-.2, y, .035, .045, .02, .07, ZINC, { skip: 'z' }); }
    if (L > 1) {
      for (let i = 0; i < 5; i++) m.strokes([[-.055 + i * .0175, .036, -.055 + i * .0175, .054]], .1452, .007, i < 5 ? BLACK : RED);
      m.box(0, -.045, .1395, .12, .05, .003, WHITE, { skip: 'z' }); m.strokes([[-.045, -.035, .045, -.035], [-.045, -.048, .02, -.048], [-.045, -.06, .035, -.06]], .1415, .004, DARK);
      for (const y of [-1.1, -.2]) { m.cyl([-.2, y - .012, .07], [-.2, y + .012, .07], .019, .019, 10, ZINC); for (const x of [-.232, -.168]) bolt(m, x, y, 0.001, .007); m.box(-.2, y, .003, .09, .024, .005, ZINC, { skip: 'z' }); }
      m.cyl([.055, .325, 0], [.055, .325, .008], .03, .03, 12, hex('#b9b4a6'), { caps: '1' });
      m.box(-.095, -.075, .1405, .018, .022, .006, hex('#c22f22'), { skip: 'z' });
    }
  },
  // 보행자 방호 난간
  r(m, L) {
    const C = hex('#4a5054'), D = hex('#3a3f42'), hl = STEEL;
    for (const x of [-.98, 0, .98]) m.box(x, .3, 0, .06, 1.2, .06, C, { skip: L ? 'yY' : 'yYxX', bev: 0 });
    m.box(0, .86, 0, 1.92, .05, .05, C, { skip: 'xX' }); m.box(0, .14, 0, 1.92, .04, .035, C, { skip: 'xX' });
    const N = q(L, 10, 14, 14);
    for (let i = 0; i < N; i++) { const s = i < N / 2 ? -1 : 1, k = i % (N / 2), x = s * (.98 * (k + 1) / (N / 2 + 1)); if (L) m.box(x, .5, 0, .018, .7, .018, D, { skip: 'yY' }); else { m.face([[x - .012, .16, 0], [x + .012, .16, 0], [x + .012, .84, 0], [x - .012, .84, 0]], D); m.face([[x + .012, .16, 0], [x - .012, .16, 0], [x - .012, .84, 0], [x + .012, .84, 0]], D); } }
    if (L) for (const x of [-.98, 0, .98]) {
      m.box(x, .92, 0, .07, .03, .07, D, { bev: .008, skip: 'y' });
      m.box(x, .012, 0, .12, .024, .12, D, { skip: 'y' });
      for (const s of [-1, 1]) m.box(x, .74, s * .031, .04, .05, .002, hex('#d9b13a'), { skip: s > 0 ? 'z' : 'Z' });
    }
    if (L > 1) for (const x of [-.98, 0, .98]) {
      for (const a of [-.045, .045]) for (const b of [-.045, .045]) m.cyl([x + a, .024, b], [x + a, .036, b], .009, .008, 6, hl, { caps: '1', flat: true });
      for (const s of [-1, 1]) if (Math.abs(x + s * .05) < .98) { m.box(x + s * .042, .86, 0, .024, .062, .062, D, { bev: .004 }); m.box(x + s * .042, .14, 0, .024, .052, .048, D); }
    }
  },
  // 벽 기댐대: timber slats on two steel arms
  h(m, L) {
    const W = [hex('#a8774d'), hex('#9c6d45'), hex('#b07f54')];
    for (let i = 0; i < 3; i++) m.at(0, .752 - i * .034, .045 + i * .068, k => k.box(0, 0, 0, 1.18, .03, .07, W[i], { bev: q(L, 0, .006, .008) }), { rx: .42 });
    for (const x of [-.4, .4]) {
      m.box(x, .665, .006, .09, .23, .012, DARK, { skip: 'z' });
      m.at(x, .7, .1, k => k.box(0, 0, 0, .035, .014, .2, DARK), { rx: .46 });
      m.tube([[x, .575, .012], [x, .59, .1], [x, .66, .185]], q(L, .014, .014, .014), q(L, 3, 4, 8), DARK, { caps: '1' });
      if (L) for (const y of [.58, .75]) bolt(m, x + .03, y, .012, .01);
      if (L > 1) { for (const y of [.58, .75]) bolt(m, x - .03, y, .012, .01); for (let i = 0; i < 3; i++) m.at(x, .752 - i * .034, .045 + i * .068, k => k.cyl([0, .015, 0], [0, .019, 0], .012, .011, 8, STEEL, { caps: '1' }), { rx: .42 }); }
    }
  },
  // 에어컨 실외기
  x(m, L) {
    const B = hex('#d5d2c5'), D = shade(B, .82), G = BLACK, n = q(L, 10, 18, 28), R = .19, X = -.1, Y = .3, Z = .16;
    m.box(0, .3, 0, .76, .48, .32, B, { bev: q(L, 0, .012, .014), skip: L ? '' : 'yz' });
    for (const x of [-.27, .27]) m.box(x, .03, 0, .06, .06, .38, DARK, { skip: 'y' });
    // fan: dark well, blades, guard
    m.at(X, Y, Z + .001, k => {
      k.lathe([[R, 0], [0, 0]], n, G);
      if (L) k.lathe([[R + .012, 0], [R + .012, .012], [R - .004, .012], [R - .004, 0]], n, D);
      if (L) for (let i = 0; i < 3; i++) { const a = i * T / 3; k.face([[.04, a - .3], [.16, a - .55], [.17, a + .15], [.05, a + .4]].map(([r, t]) => [r * sin(t), .003 + .004 * (t > a), r * cos(t)]), hex('#4a4f52')); }
      const rings = q(L, 0, 3, 6), sp = q(L, 4, 8, 12);
      for (let i = 0; i < rings; i++) { const r = R * (i + 1) / (rings + .4); k.lathe([[r + .0035, .012], [r - .0035, .012]], n, STEEL); }
      for (let i = 0; i < sp; i++) { const a = i * T / sp, c = cos(a), s = sin(a), w = q(L, .006, .0035, .003); k.face([[.02 * s - w * c, .013, .02 * c + w * s], [.02 * s + w * c, .013, .02 * c - w * s], [R * s + w * c, .013, R * c - w * s], [R * s - w * c, .013, R * c + w * s]], STEEL); }
      k.cyl([0, .008, 0], [0, .02, 0], .035, .03, q(L, 6, 10, 14), D, { caps: '1' });
    }, { rx: PI / 2 });
    // service side with valves and pipe
    m.box(.255, .3, .1605, .19, .4, .003, shade(B, .92), { skip: 'z' });
    if (!L) { m.box(.4, .13, .02, .052, .24, .1, shade(B, .9), { skip: 'x' }); return; }
    for (let i = 0; i < q(L, 0, 5, 9); i++) m.box(.255, .2 + i * q(L, 0, .05, .028), .163, .14, q(L, 0, .014, .009), .004, shade(B, .55), { skip: 'z' });
    m.box(.255, .15, .163, .1, .03, .003, WHITE, { skip: 'z' });
    m.box(.385, .2, .02, .03, .16, .12, D, { bev: .006, skip: 'x' });
    for (const [z, r] of [[-.01, .009], [.05, .014]]) m.tube([[.395, .2, z], [.415, .19, z], [.42, .1, z], [.41, .03, z - .05], [.36, .02, -.19]], r, q(L, 4, 5, 8), WHITE);
    if (L > 1) {
      for (let i = 0; i < 9; i++) m.box(-.381, .14 + i * .038, 0, .004, .014, .24, shade(B, .5), { skip: 'X' });
      for (const x of [-.36, .36]) for (const y of [.09, .51]) bolt(m, x, y, .16, .006, GREY);
      m.box(0, .543, 0, .7, .006, .26, shade(B, 1.05), { skip: 'y' });
      m.strokes([[.215, .15, .295, .15]], .1655, .008, DARK);
      for (const x of [-.27, .27]) for (const z of [-.175, .175]) m.cyl([x, .06, z], [x, .072, z], .009, .008, 6, STEEL, { caps: '1', flat: true });
    }
  },
  // 골목 벽등
  i(m, L) {
    const B = hex('#5b6567'), E = hex('#d8cfae');
    m.box(0, 0, .008, .2, .2, .016, shade(B, .85), { skip: 'z', bev: q(L, 0, 0, .004) });
    const P = [[.012, .085], [.13, .055], [.14, .035], [.14, .02], [.05, -.085], [.012, -.085]]; // hood seen from the side (z, y)
    for (const s of [-1, 1]) m.edge(...[0, 1, 2].map(i => [s * .135, P[i][1], P[i][0]]), null, B, [s, 0, 0]), m.edge([s * .135, P[0][1], P[0][0]], [s * .135, P[2][1], P[2][0]], [s * .135, P[3][1], P[3][0]], [s * .135, P[5][1], P[5][0]], B, [s, 0, 0]), m.edge([s * .135, P[3][1], P[3][0]], [s * .135, P[4][1], P[4][0]], [s * .135, P[5][1], P[5][0]], null, B, [s, 0, 0]);
    for (const [i, c] of [[0, B], [1, B], [2, B], [3, shade(B, .5)], [4, shade(B, .7)]]) m.edge([-.135, P[i][1], P[i][0]], [.135, P[i][1], P[i][0]], [.135, P[i + 1][1], P[i + 1][0]], [-.135, P[i + 1][1], P[i + 1][0]], c, [0, i < 3 ? 1 : -1, i < 4 ? 1 : -.2]);
    // lens on the sloping underside
    m.at(0, -.032, .0965, k => { k.box(0, 0, 0, .22, .1, .012, E, { skip: 'z', bev: q(L, 0, .004, .005) }); if (L) for (let i = 0; i < q(L, 0, 3, 7); i++) k.box(-.09 + .18 * (i + .5) / q(L, 1, 3, 7), 0, .008, .006, .1, .008, shade(B, .8), { skip: 'z' }); if (L > 1) for (const y of [-.055, .055]) k.box(0, y, .004, .24, .012, .014, shade(B, .8), { skip: 'z' }); }, { rx: .71 });
    if (L) for (const x of [-.085, .085]) for (const y of L > 1 ? [-.093, .093] : [.093]) bolt(m, x, y * .97, .016, .008);
    if (L > 1) { m.cyl([0, .1, .02], [0, .13, .02], .012, .012, 10, ZINC); for (const x of [-.137, .137]) for (const z of [.03, .1]) m.cyl([x * .985, 0.03, z], [x * 1.02, 0.03, z], .006, .006, 6, STEEL); }
  },
  // 우산꽂이
  m(m, L) {
    const C = hex('#59686a'), t = .016;
    for (const x of [-.235, .235]) for (const z of [-.115, .125]) m.box(x, .27, z, t, .52, t, C, { skip: 'yY' });
    for (const y of L ? [.53, .1] : [.53]) { for (const z of [-.115, .125]) m.box(0, y, z, .486, t, t, C); for (const x of [-.235, .235]) m.box(x, y, .005, t, t, .23, C, { skip: 'zZ' }); }
    for (let i = 1; i < q(L, 2, 6, 6); i++) m.box(-.235 + .47 * i / q(L, 2, 6, 6), .53, .005, .01, .01, .23, C, { skip: 'zZ' });
    m.box(0, .53, .005, .47, .01, .01, C, { skip: 'xX' });
    // drip tray
    const D = hex('#2f3436'); m.box(0, .03, .005, .47, .012, .24, shade(D, .7), { skip: 'y' });
    if (L) { for (const z of [-.115, .125]) m.box(0, .045, z, .48, .04, .008, D); for (const x of [-.235, .235]) m.box(x, .045, .005, .008, .04, .24, D, { skip: 'zZ' }); }
    // two umbrellas left behind
    const U = [[-.12, hex('#27406b')], [.16, hex('#8a2d33')]];
    for (const [x, c] of U.slice(0, L ? 2 : 1)) { m.at(x, .045, .06, k => { k.lathe([[.004, 0], [.03, .1], [.034, .42], [.012, .56], [.006, .58]], q(L, 4, 7, 10), c); k.tube([[0, .57, 0], [0, .72, 0], ...(L ? arc(.022, PI, 0, q(L, 2, 3, 6), (a, b) => [.022 + a, .72 + b, 0]) : [])], .006, q(L, 3, 4, 7), hex('#6b4a2c')); }, { rz: .04 }); }
    if (L > 1) { for (const x of [-.235, .235]) for (const z of [-.115, .125]) m.box(x, .008, z, .026, .016, .026, BLACK, { bev: .003 }); m.box(0, .47, .134, .2, .05, .004, IVORY); m.strokes([[-.07, .47, .07, .47]], .1365, .012, DARK); }
  },
  // 자전거 공기주입기
  z(m, L) {
    const G = hex('#2f7a66'), n = q(L, 5, 10, 16);
    m.box(0, .012, 0, .2, .024, .2, DARK, { bev: q(L, 0, .004, .006), skip: 'y' });
    m.lathe(L ? [[.06, .024], [.045, .08], [.038, .1]] : [[.06, .024], [.038, .1]], n, DARK);
    m.cyl([0, .1, 0], [0, .84, 0], .034, .034, n, G, { caps: '' });
    m.lathe([[.034, .84], [.042, .845], [.042, .885], [.02, .905], [0, .905]], n, DARK);
    m.cyl([0, .9, 0], [0, 1.0, 0], .01, .01, q(L, 4, 6, 10), STEEL, { caps: '' });
    m.tube(L ? [[-.15, 1.01, 0], [0, 1.0, 0], [.15, 1.01, 0]] : [[-.15, 1.01, 0], [.15, 1.01, 0]], .013, q(L, 3, 6, 10), STEEL, { caps: '01' });
    if (L) for (const s of [-1, 1]) m.cyl([s * .065, 1.004, 0], [s * .15, 1.01, 0], .018, .02, q(L, 0, 7, 12), BLACK);
    // gauge and hose
    m.at(0, .62, .034, k => { k.cyl([0, 0, 0], [0, 0, .03], .045, .045, q(L, 6, 12, 18), DARK, { caps: '1', cap: hex('#d6d6ce') }); if (L) k.strokes([[0, 0, .018, .02]], .0312, .005, RED); if (L > 1) for (let i = 0; i < 7; i++) { const a = -.6 + i * .73; k.strokes([[.03 * cos(a), .03 * sin(a), .038 * cos(a), .038 * sin(a)]], .0312, .004, BLACK); } });
    m.tube([[-.03, .14, 0], [-.12, .13, 0], ...(L ? [[-.2, .22, 0], [-.215, .42, 0], [-.18, .6, 0]] : [[-.21, .35, 0]]), [-.1, .73, 0], [-.045, .7, 0]], .009, q(L, 3, 5, 8), BLACK);
    m.box(-.05, .7, 0, .05, .06, .024, YELLOW, { bev: L > 1 ? .004 : 0 });
    if (L > 1) { for (const x of [-.08, .08]) for (const z of [-.08, .08]) m.cyl([x, .024, z], [x, .036, z], .011, .01, 6, STEEL, { caps: '1', flat: true }); m.box(0, .3, .034, .05, .12, .004, WHITE); m.strokes([[-.015, .33, .015, .33], [-.015, .31, .015, .31], [-.015, .29, .005, .29]], .0365, .006, DARK); for (const y of [.2, .46]) m.lathe([[.036, y], [.036, y + .012]], 16, STEEL); }
  },
  // 빗물관 한 도막 (y .12 to 2.5), sections are stacked up to the roof
  F(m, L) {
    const n = q(L, 6, 12, 20);
    m.cyl([0, .12, .07], [0, 2.5, .07], .045, .045, n, PIPE, { caps: '' });
    m.at(0, 0, .07, k => k.lathe([[.045, 2.38], [.052, 2.385], [.052, 2.5], [.045, 2.5]], n, shade(PIPE, .9)));
    for (const y of L ? [.45, 1.25, 2.05] : [1.25]) {
      m.at(0, y, .07, k => k.lathe([[.047, -.014], [.051, -.014], [.051, .014], [.047, .014]], n, ZINC));
      if (L) for (const s of [-1, 1]) m.box(s * .055, y, .04, .02, .028, .08, ZINC, { skip: 'z' });
      if (L > 1) { for (const s of [-1, 1]) { m.box(s * .066, y, .003, .045, .028, .006, ZINC, { skip: 'z' }); bolt(m, s * .076, y, .006, .007); m.cyl([s * .058, y, .08], [s * .072, y, .08], .006, .006, 6, STEEL); } }
    }
  },
  // 벽 배전함
  S(m, L) {
    const B = hex('#a9ada0');
    m.box(0, -.005, .075, .34, .42, .15, B, { skip: 'z', bev: q(L, 0, .006, .008) });
    m.box(0, -.005, .1525, .31, .39, .012, shade(B, 1.08), { skip: 'z', bev: L ? .003 : 0 });
    m.face([[-.18, .205, .175], [.18, .205, .175], [.18, .225, 0], [-.18, .225, 0]], shade(B, .9)); m.box(0, .2, .0875, .36, .012, .175, shade(B, .8), { skip: 'zY' });
    m.prism([[-.03, -.01], [.03, -.01], [0, .045]].map(([x, y]) => [x, y + .06]), .159, .1605, YELLOW, { ends: '1' });
    if (!L) return;
    m.strokes([[.004, .088, -.005, .072], [-.005, .072, .006, .072], [.006, .072, -.003, .055]], .1615, .005, BLACK);
    m.box(.125, -.01, .162, .025, .07, .012, DARK, { skip: 'z' }); m.box(.125, .0, .172, .012, .05, .012, STEEL, { bev: L > 1 ? .002 : 0 });
    for (const y of [-.14, .13]) m.cyl([-.165, y - .025, .155], [-.165, y + .025, .155], .008, .008, q(L, 0, 6, 10), GREY);
    for (const x of [-.08, .02]) m.cyl([x, -.215, .07], [x, -.24, .07], .014, .014, q(L, 0, 7, 12), PIPE, { caps: '1' });
    if (L > 1) {
      for (let i = 0; i < 6; i++) m.box(0, -.16 + i * .013, .16, .14, .006, .005, shade(B, .5), { skip: 'z' });
      m.box(-.06, .14, .159, .12, .04, .002, WHITE, { skip: 'z' }); m.strokes([[-.105, .146, -.015, .146], [-.105, .134, -.04, .134]], .1605, .005, DARK);
      for (const x of [-.145, .145]) for (const y of [-.185, .175]) bolt(m, x, y, .1585, .006, GREY);
      for (const s of [-1, 1]) { m.box(s * .18, -.19, .004, .03, .03, .008, shade(B, .8), { skip: 'z' }); bolt(m, s * .184, -.19, .008, .007); }
      m.cyl([-.08, -.216, .07], [-.08, -.228, .07], .022, .022, 6, ZINC, { flat: true }); m.cyl([.02, -.216, .07], [.02, -.228, .07], .022, .022, 6, ZINC, { flat: true });
    }
  },
  // 전선관: rises from a box or meter and turns into the wall
  K(m, L) {
    const n = q(L, 4, 8, 12), e = q(L, 1, 4, 7);
    for (const [x, top, r] of [[0, .9, .014], [.045, .72, .011]]) {
      m.tube([[x, -.26, .035], ...arc(.05, 0, PI / 2, e, (c, s) => [x, top + s, c - .015]), [x, top + .05, 0]], r, n, ZINC);
      if (L) for (const y of [-.05, .45]) { m.box(x, y, .012, r * 3.4, .018, .024, STEEL, { skip: 'z' }); m.cyl([x, y - .009, .035], [x, y + .009, .035], r * 1.25, r * 1.25, n, STEEL); }
      if (L) m.cyl([x, -.26, .035], [x, -.235, .035], r * 1.6, r * 1.6, 6, STEEL, { flat: true });
      if (L > 1) { m.cyl([x, top + .05, 0], [x, top + .05, .006], r * 2.2, r * 2.2, 12, CONC, { caps: '1' }); m.cyl([x, .2, .035], [x, .26, .035], r * 1.25, r * 1.25, 12, shade(ZINC, .85)); for (const y of [-.05, .45]) for (const s of [-1, 1]) bolt(m, x + s * r * 1.35, y, .024, .005); }
    }
  },
  // 외부 수도꼭지
  H(m, L) {
    const n = q(L, 5, 8, 14);
    m.cyl([0, 0, 0], [0, 0, .006], .026, .026, n, STEEL, { caps: '1' });
    m.cyl([0, 0, .006], [0, 0, .07], .012, .012, n, BRASS, { caps: '1' });
    m.tube([[0, 0, .062], ...(L ? [[0, -.002, .08], [0, -.014, .092]] : [[0, 0, .088]]), [0, -.05, .096]], .011, n, BRASS, { caps: '1' });
    m.cyl([0, .008, .06], [0, .034, .06], .009, .007, n, BRASS, { caps: '' });
    m.box(0, .04, .06, .066, .01, .014, hex('#2f62a3'), { bev: q(L, 0, .002, .003) });
    if (L) { m.cyl([0, -.05, .096], [0, -.034, .0935], .0135, .0135, n, shade(BRASS, .8)); m.cyl([0, 0, .036], [0, 0, .05], .017, .017, 6, BRASS, { flat: true }); m.cyl([0, .014, .06], [0, .024, .06], .013, .013, 6, BRASS, { flat: true }); }
    if (L > 1) { for (const y of [-.048, -.043, -.038]) m.cyl([0, y, .0955], [0, y + .002, .0955], .0148, .0148, 14, shade(BRASS, .7)); for (const s of [-1, 1]) m.cyl([s * .018, 0, .006], [s * .018, 0, .009], .004, .004, 6, GREY, { caps: '1' }); m.cyl([0, .045, .06], [0, .049, .06], .006, .005, 8, STEEL, { caps: '1' }); m.box(0, .04, .06, .02, .012, .02, hex('#2f62a3'), { bev: .002 }); }
  },
  // 호스 릴
  R(m, L) {
    const n = q(L, 8, 12, 16), G = hex('#4e8b3a'), D = hex('#3b5a4c');
    m.box(.11, 0, .006, .1, .3, .012, DARK, { skip: 'z' });
    m.tube([[.11, .1, .01], [.11, .02, .12], [.11, 0, .19]], .012, q(L, 3, 4, 8), DARK); if (L) m.tube([[.11, -.1, .01], [.11, -.02, .12], [.11, 0, .19]], .012, q(L, 3, 4, 8), DARK);
    m.at(0, 0, .19, k => {
      for (const s of [-1, 1]) { k.at(s * .1, 0, 0, d => d.lathe([[L ? .115 : .1, -.004], [.168, -.004], [.168, .004], ...(L > 1 ? [[.05, .006]] : []), [0, .006]], n, D), { rz: -s * PI / 2 }); }
      const w = q(L, 1, 4, 6); // hose windings
      if (L) for (let i = 0; i < w; i++) { const x = -.098 + .196 * (i + .5) / w, h = .098 / w; k.at(x, 0, 0, d => d.lathe([[.118, -h], [.133, 0], [.118, h]], n, i % 2 ? G : shade(G, .88)), { rz: PI / 2 }); }
      else k.cyl([-.1, 0, 0], [.1, 0, 0], .13, .13, n, G, { caps: '' });
    });
    m.tube([[-.05, .02, .315], [-.05, -.12, .33], [-.055, -.2, .325]], .011, q(L, 3, 5, 8), G); m.cyl([-.055, -.2, .325], [-.057, -.235, .322], .014, .008, q(L, 4, 6, 10), BRASS);
    if (!L) m.box(-.125, .11, .19, .05, .02, .02, BLACK, { skip: 'Xy' });
    if (L) { m.cyl([-.12, 0, .19], [-.105, 0, .19], .02, .02, 8, STEEL); m.tube([[-.108, .11, .19], [-.15, .11, .19]], .01, q(L, 3, 5, 8), BLACK, { caps: '01' }); }
    if (L > 1) { for (const y of [-.13, .13]) for (const x of [.08, .14]) bolt(m, x, y, .012, .009); for (let i = 0; i < 5; i++) { const a = i * T / 5; for (const s of [-1]) m.box(s * .1085, .1 * cos(a), .19 + .1 * sin(a), .004, .03, .03, shade(D, .6)); } }
  },
  // 주차 금지대
  P(m, L) {
    const n = q(L, 5, 8, 12), e = q(L, 1, 3, 5), Y = hex('#dc9b1a');
    m.tube([[-.38, .03, 0], ...arc(.08, PI, PI / 2, e, (c, s) => [-.3 + c, .44 + s, 0]), ...arc(.08, PI / 2, 0, e, (c, s) => [.3 + c, .44 + s, 0]), [.38, .03, 0]], .024, n, Y);
    for (const x of [-.38, .38]) {
      m.box(x, .008, 0, .1, .016, .14, DARK, { skip: 'y' });
      if (L) { for (const s of [-1, 1]) m.box(x + s * .03, .045, 0, .006, .06, .05, DARK, { skip: 'y' }); m.cyl([x - .04, .05, 0], [x + .04, .05, 0], .009, .009, 6, STEEL, { flat: true }); m.cyl([x, .2, 0], [x, .26, 0], .0255, .0255, n, BLACK, { caps: '' }); }
      if (L > 1) for (const z of [-.05, .05]) for (const a of [-.028, .028]) m.cyl([x + a, .016, z], [x + a, .026, z], .009, .008, 6, STEEL, { caps: '1', flat: true });
    }
    if (L) for (const x of [-.16, .16]) m.cyl([x - .04, .52, 0], [x + .04, .52, 0], .0255, .0255, n, BLACK, { caps: '' });
    // plate: no parking
    const k = q(L, 8, 14, 20);
    for (const s of [-1, 1]) m.at(0, .37, 0, d => { d.at(0, 0, 0, f => { f.lathe([[.088, .004], [.066, .005]], k, RED); f.lathe([[.066, .005], [0, .005]], k, hex('#2b4f94')); f.at(0, .0056, 0, g => g.face([[-.055, 0, .037], [-.037, 0, .055], [.055, 0, -.037], [.037, 0, -.055]], RED)); }, { rx: PI / 2 }); }, { ry: s > 0 ? 0 : PI });
    m.at(0, .37, 0, d => d.at(0, 0, 0, f => f.lathe([[.088, -.004], [.088, .004]], k, STEEL), { rx: PI / 2 }));
    m.box(0, .475, 0, .03, .05, .01, STEEL, { skip: 'yY' });
    if (L > 1) { m.box(0, .505, 0, .036, .012, .054, STEEL, { bev: .003 }); m.cyl([-.0, .475, .005], [0, .475, .011], .008, .007, 6, STEEL, { caps: '1', flat: true }); m.box(.38, .09, .034, .035, .045, .022, BRASS, { bev: .004 }); m.tube(arc(.012, 0, PI, 6, (c, s) => [.38 + c, .112 + s, .034]), .003, 6, STEEL); }
  },
  // 모서리 보호대
  G(m, L) {
    const w = .08, t = .02, H = .8, N = q(L, 4, 6, 6);
    // two rubber leaves, black and yellow bands
    for (let i = 0; i < N; i++) {
      const y0 = i * H / N, y1 = y0 + H / N, c = i % 2 ? hex('#d99a18') : RUBBER, y = (y0 + y1) / 2, h = y1 - y0, sk = (i ? 'y' : '') + (i < N - 1 ? 'Y' : '');
      const P = L ? [[0, 0], [w, 0], [w, t * .6], [w - .012, t], [-t * .4, t], [-t, t * .4], [-t, -w + .012], [-t * .6, -w], [0, -w]] : [[0, 0], [w, 0], [w, t], [-t, t], [-t, -w], [0, -w]];
      m.at(0, 0, 0, k => k.prism(P.map(([x, z]) => [x, -z]), y0, y1, c, { ends: (i ? '' : '0') + (i < N - 1 ? '' : '1'), skip: [0, P.length - 1] }), { rx: -PI / 2 });
    }
    if (L) for (const y of [.1, .4, .7]) { m.cyl([.045, y, t], [.045, y, t + .003], .008, .007, 6, STEEL, { caps: '1' }); m.cyl([-t, y, -.045], [-t - .003, y, -.045], .008, .007, 6, STEEL, { caps: '1' }); }
    if (L > 1) for (const y of [.1, .4, .7]) { m.at(.045, y, t, k => k.lathe([[.014, 0], [.014, .0015], [.008, .0015]], 12, GREY), { rx: PI / 2 }); m.at(-t, y, -.045, k => k.lathe([[.014, 0], [.014, .0015], [.008, .0015]], 12, GREY), { rz: PI / 2 }); }
    if (L > 1) for (let i = 0; i < 3; i++) m.box(.04, .8 * (2 * i + 1.5) / 6, t + .0008, .05, .035, .0016, hex('#e6c04a'), { skip: 'z' });
  },
  // 고무 바퀴 멈춤턱
  W(m, L) {
    const P = [[-.08, 0], [.08, 0], [.075, .03], [.045, .092], [.03, .1], [-.03, .1], [-.045, .092], [-.075, .03]];
    const p = L ? P : [P[0], P[1], P[3], P[6]];
    m.at(0, 0, 0, k => k.prism(p.map(([z, y]) => [-z, y]), -.34, .34, RUBBER, { ends: '', skip: [0] }), { ry: PI / 2 });
    for (const s of [-1, 1]) { const E = p.map(([z, y]) => [s * (.38 - y * .3), y, z]), A = p.map(([z, y]) => [s * .34, y, z]); for (let i = 1; i < p.length; i++) { const j = (i + 1) % p.length; m.edge(A[i], A[j], E[j], E[i], RUBBER, [0, p[i][1] + p[j][1] > .15 ? 1 : .3, p[i][0] + p[j][0]]); } m.face(s > 0 ? [...E].reverse() : E, RUBBER); }
    // yellow reflectors across the slopes
    for (const x of [-.2, .2]) for (const s of [-1, 1]) { const a = [s * .0755, .031], b = [s * .0463, .0915]; m.edge([x - .05, a[1], a[0]], [x + .05, a[1], a[0]], [x + .05, b[1], b[0]], [x - .05, b[1], b[0]], YELLOW, [0, .5, s]); }
    if (L) for (const x of [-.2, .2]) { m.box(x, .1008, 0, .1, .0016, .058, YELLOW, { skip: 'y' }); }
    if (L) for (const x of [-.3, 0, .3]) m.at(x, .0995, 0, k => k.lathe([[.018, .001], [.012, .0012], [0, .0012]], q(L, 6, 10, 16), BLACK));
    if (L > 1) { for (const x of [-.3, 0, .3]) m.cyl([x, .1, 0], [x, .106, 0], .009, .008, 6, STEEL, { caps: '1', flat: true }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = -.12 + i * .03; m.edge([x - .004, .036, s * .0735], [x + .004, .036, s * .0735], [x + .004, .088, s * .0482], [x - .004, .088, s * .0482], shade(RUBBER, 1.8), [0, .5, s]); } }
  },
  // 빗물받이 깔때기: its back is at z = 0, it hangs towards -z
  A(m, L) {
    const C = shade(PIPE, .95), n = q(L, 6, 10, 18), R = (y, a, b, z) => [[-a, y, 0 - .002], [-a, y, -b], [a, y, -b], [a, y, 0 - .002]];
    const band = (A, B, c) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, o = [[-1, 0, 0], [0, 0, -1], [1, 0, 0], [0, 0, 1]][i]; m.edge(A[i], A[j], B[j], B[i], c, o); } };
    const lo = R(.1, .06, .13), mid = R(.17, .16, .2), top = R(.27, .16, .2);
    band(lo, mid, shade(C, .85)); band(mid, top, C); m.edge(...lo, C, [0, -1, 0]);
    m.edge(...R(.262, .16, .2), shade(C, .35), [0, 1, 0]);
    m.cyl([0, 0, -.07], [0, .11, -.07], .05, .05, n, C, { caps: '' });
    if (!L) return;
    m.box(0, .272, -.205, .35, .02, .012, C); for (const s of [-1, 1]) m.box(s * .169, .272, -.1, .012, .02, .2, C);
    for (const s of [-1, 1]) { m.box(s * .165, .215, -.004, .03, .05, .008, ZINC); m.cyl([s * .168, .215, -.008], [s * .168, .215, -.014], .008, .007, 6, STEEL, { flat: true }); }
    if (L > 1) { m.at(0, 0, -.07, k => k.lathe([[.05, .012], [.056, .014], [.056, .03], [.05, .032]], 18, ZINC)); for (const x of [-.08, 0, .08]) m.box(x, .22, -.2015, .012, .1, .004, shade(C, .85)); m.box(0, .262, -.1, .3, .006, .012, STEEL); for (const x of [-.1, -.05, .05, .1]) m.box(x, .262, -.1, .005, .006, .19, STEEL); }
  },
  // 빗물 받침돌
  Z(m, L) {
    const C = CONC, D = shade(C, .82), st = q(L, 1, 4, 7);
    const row = i => { const t = i / st, z = .58 * t, h = .08 - .045 * t, w = .14; return { z, o: [[-w, 0], [-w, h], [-w + .025, h], [-.07, h * .45], [.07, h * .45], [w - .025, h], [w, h], [w, 0]] }; };
    for (let i = 0; i < st; i++) { const a = row(i), b = row(i + 1); for (let j = 0; j < 7; j++) m.edge([a.o[j][0], a.o[j][1], a.z], [b.o[j][0], b.o[j][1], b.z], [b.o[j + 1][0], b.o[j + 1][1], b.z], [a.o[j + 1][0], a.o[j + 1][1], a.z], j === 3 ? shade(C, .7) : j === 2 || j === 4 ? D : C, j === 0 ? [-1, 0, 0] : j === 6 ? [1, 0, 0] : [0, 1, 0]); }
    const e = row(st), s = row(0); for (const [r, d] of [[e, 1], [s, -1]]) for (const [a, b, c, g] of [[0, 1, 2, 3], [4, 5, 6, 7]]) m.edge(...[a, b, c, g].map(i => [r.o[i][0], r.o[i][1], r.z]), C, [0, 0, d]); for (const [r, d] of [[e, 1], [s, -1]]) m.edge(...[0, 3, 4, 7].map(i => [r.o[i][0], r.o[i][1], r.z]), D, [0, 0, d]);
  },
  // 전기 계량기함: three meters under a hood
  E6(m, L) {
    const B = hex('#a7aba2'), M = hex('#cfd2cc');
    m.box(0, -.005, .01, .52, .32, .02, B, { skip: 'z' });
    m.box(0, .16, .06, .54, .012, .12, shade(B, .9), { skip: 'z', bev: L > 1 ? .003 : 0 });
    if (L) for (const s of [-1, 1]) m.edge([s * .262, .155, .02], [s * .262, .155, .11], [s * .262, .1, .02], null, shade(B, .8), [s, 0, 0]);
    for (const x of [-.17, 0, .17]) {
      if (L) m.at(x, .03, .02, k => k.lathe([[.062, 0], [.062, .035], [.055, .06], [.05, .066], [0, .066]], q(L, 6, 12, 16), hex('#8fa0a3')), { rx: PI / 2 });
      if (!L) m.box(x, .03, .045, .11, .11, .05, hex('#8fa0a3'), { skip: 'zy' });
      m.box(x, -.075, .045, .13, .08, .05, M, { skip: 'z', bev: q(L, 0, .005, .007) });
      m.box(x, .035, L ? .087 : .071, .062, .03, .003, BLACK, { skip: 'z' });
      if (L) { m.box(x, .035, .0888, .05, .02, .001, hex('#a7b59a'), { skip: 'z' }); m.cyl([x, -.115, .045], [x, -.175, .045], .014, .014, q(L, 0, 6, 10), PIPE); bolt(m, x, -.075, .07, .008, GREY); }
      if (L > 1) { for (let i = 0; i < 4; i++) m.strokes([[x - .017 + i * .0115, .029, x - .017 + i * .0115, .041]], .0897, .004, BLACK); m.strokes([[x - .03, .008, x + .03, .008]], .0866, .008, WHITE); bolt(m, x - .05, -.05, .07, .005, GREY); bolt(m, x + .05, -.05, .07, .005, GREY); }
    }
    if (L > 1) for (const x of [-.24, .24]) for (const y of [-.14, .12]) bolt(m, x, y, .02, .008);
  },
  // 외벽 세면대: stainless trough on brackets, splash back and tap
  W6(m, L) {
    const S = hex('#b4b9ba'), I = hex('#8b9192'), n = q(L, 4, 7, 12), a = .28, y0 = .68, y1 = .86;
    m.box(0, .965, .006, .56, .21, .012, S, { skip: 'z' });
    const o = [[-a, 0], [a, 0], [a, .42], [-a, .42]], lo = [[-a + .06, .03], [a - .06, .03], [a - .06, .34], [-a + .06, .34]], N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (i) m.edge([o[i][0], y1, o[i][1]], [o[j][0], y1, o[j][1]], [lo[j][0], y0, lo[j][1]], [lo[i][0], y0, lo[i][1]], S, N[i]); const k = (p, y, f) => [p[0] * f, y, .19 + (p[1] - .19) * f]; m.edge(k(o[i], y1, .92), k(o[j], y1, .92), k(lo[j], y0 + .02, .92), k(lo[i], y0 + .02, .92), I, N[i].map(v => -v)); m.edge([o[i][0], y1, o[i][1]], [o[j][0], y1, o[j][1]], k(o[j], y1, .92), k(o[i], y1, .92), shade(S, 1.15), [0, 1, 0]); }
    m.edge(...lo.map(p => [p[0] * .92, y0 + .02, .19 + (p[1] - .19) * .92]), shade(I, .85), [0, 1, 0]); m.edge(...lo.map(p => [p[0], y0, p[1]]), I, [0, -1, 0]);
    // tap and waste
    m.tube([[0, .99, .012], [0, .99, .06], ...(L ? arc(.05, PI / 2, 0, q(L, 1, 3, 5), (c, s) => [0, .945 + s, .1 + c]) : [[0, .98, .15]]), [0, .92, .15]], .011, n, STEEL, { caps: '1' });
    m.tube([[0, .69, .19], [0, .645, .19], ...(L ? [[0, .632, .17]] : []), [0, .635, 0]], .02, n, WHITE);
    if (!L) return;
    m.cyl([0, .99, .012], [0, .99, .02], .026, .026, n + 3, STEEL, { caps: '1' }); m.box(0, 1.012, .06, .06, .01, .016, STEEL, { bev: .003 }); m.cyl([0, .99, .06], [0, 1.01, .06], .01, .01, n, STEEL, { caps: '' });
    for (const x of [-.2, .2]) { m.box(x, .66, .15, .025, .035, .3, DARK, { skip: 'z' }); m.box(x, .7, .006, .04, .13, .012, DARK, { skip: 'z' }); }
    m.at(0, y0 + .021, .19, k => k.lathe([[.03, .001], [.022, .002], [0, .0015]], q(L, 0, 10, 16), DARK));
    if (L > 1) { m.box(.2, .874, .06, .09, .025, .05, hex('#cfe0d6'), { bev: .008 }); for (const x of [-.25, .25]) for (const y of [.9, 1.04]) bolt(m, x, y, .012, .007); for (const x of [-.2, .2]) bolt(m, x, .74, .012, .008); m.at(0, .645, .19, k => k.lathe([[.026, -.012], [.026, .012]], 12, shade(WHITE, .85))); m.box(0, .861, .425, .56, .014, .008, shade(S, 1.1), { bev: .002 }); }
  },
  // 가로수 지지대: three stakes leaning on the trunk, tied with a band (trunk radius about .2 at .95 m)
  T6(m, L) {
    const n = q(L, 5, 8, 12);
    for (let i = 0; i < 3; i++) {
      const a = i * T / 3 + PI / 6, c = cos(a), s = sin(a);
      m.cyl([.5 * c, -.1, .5 * s], [.2 * c, 1.04, .2 * s], .036, .032, n, i % 2 ? WOOD : shade(WOOD, .9), { caps: '1', cap: hex('#c79a68') });
      const b = a + T / 3, p = [.262 * c, .8, .262 * s], r = [.262 * cos(b), .8, .262 * sin(b)], k = 1.14;
      m.cyl(p.map((v, j) => j === 1 ? v : v * k - (r[j] - p[j]) * .1), r.map((v, j) => j === 1 ? v : v * k + (r[j] - p[j]) * .1), .024, .024, q(L, 4, 7, 10), shade(WOOD, 1.1), { caps: '01', cap: hex('#c79a68') });
      if (L) { m.at(.232 * c, .925, .232 * s, k => k.lathe([[.045, -.03], [.045, .03]], q(L, 0, 8, 12), hex('#3b4a35')), {}); m.cyl([.5 * c, -.02, .5 * s], [.493 * c, .02, .493 * s], .041, .041, n, hex('#5d4a34'), { caps: '1' }); }
      if (L > 1) { m.cyl([.33 * c, .8, .33 * s], [.35 * c, .8, .35 * s], .011, .01, 6, STEEL, { flat: true }); m.at(.232 * c, .97, .232 * s, k => k.lathe([[.038, -.006], [.044, 0], [.038, .006]], 12, IVORY)); }
    }
    if (L) m.lathe([[.235, .895], [.24, .9], [.24, .95], [.235, .955]], q(L, 8, 16, 26), hex('#3b4a35'));
    if (L > 1) m.lathe([[.237, .86], [.243, .866], [.237, .872]], 26, IVORY);
  },
  // 소화전 표지
  M7(m, L) {
    const n = q(L, 5, 8, 14);
    m.cyl([0, .01, 0], [0, 1.02, 0], .019, .019, n, ZINC, { caps: '' });
    m.box(0, .006, 0, .09, .012, .09, DARK, { skip: 'y', bev: L > 1 ? .003 : 0 });
    m.box(0, 1.14, 0, .32, .24, .008, WHITE);
    for (const s of [-1, 1]) m.at(0, 1.14, 0, k => { k.face([[-.148, -.108, .0046], [.148, -.108, .0046], [.148, .108, .0046], [-.148, .108, .0046]], RED); if (L) k.strokes(word('소화전', -.125, .0, .07), .0052, .0095, WHITE); if (L) k.strokes([[-.12, -.03, .12, -.03], [-.06, -.055, .06, -.055]], .0052, .011, hex('#e9d9d0')); if (L > 1) { k.strokes([[-.143, -.103, .143, -.103], [-.143, .103, .143, .103], [-.143, -.103, -.143, .103], [.143, -.103, .143, .103]], .0052, .004, WHITE); k.strokes([[-.03, -.085, .03, -.085], [.018, -.075, .032, -.085], [.032, -.085, .018, -.095]], .0052, .005, WHITE); } }, { ry: s > 0 ? 0 : PI });
    if (L) { for (const y of [1.06, 1.2]) { m.box(0, y, -.014, .06, .018, .012, STEEL); } m.cyl([0, 1.02, -.018], [0, 1.24, -.018], .014, .014, n, STEEL); m.cyl([0, 1.0, 0], [0, 1.03, -.012], .02, .016, n, STEEL); }
    if (L > 1) { for (const x of [-.032, .032]) for (const z of [-.032, .032]) m.cyl([x, .012, z], [x, .022, z], .008, .007, 6, STEEL, { caps: '1', flat: true }); for (const y of [1.06, 1.2]) bolt(m, 0, y, .0052, .006); }
  },
  // 콘크리트 바퀴 멈춤턱
  C8(m, L) {
    const p = [[.09, 0], [.088, .055], [.062, .1], [-.062, .1], [-.088, .055], [-.09, 0]], U = L ? p : [p[0], p[2], p[3], p[5]];
    const seg = (x0, x1, c, k = 0) => { for (let i = 0; i + 1 < U.length; i++) { const f = ([z, y]) => [z + Math.sign(z) * k, y + (y ? k : 0)]; const [a, b] = [f(U[i]), f(U[i + 1])]; m.edge([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], c, [0, i === (U.length >> 1) - 1 ? 1 : .2, a[0] + b[0]]); } };
    const Y = hex('#d2a02c'); let x = -.365; for (const [w, c] of [[.1, CONC], [.12, Y], [.29, shade(CONC, 1.05)], [.12, Y], [.1, CONC]]) { seg(x, x + w, c); x += w; }
    for (const s of [-1, 1]) { const A = U.map(([z, y]) => [s * .365, y, z]), E = U.map(([z, y]) => [s * .38, y * .86, z * .86]); for (let i = 0; i + 1 < U.length; i++) m.edge(A[i], A[i + 1], E[i + 1], E[i], CONC, [s * .4, i === (U.length >> 1) - 1 ? 1 : .2, U[i][0] + U[i + 1][0]]); m.face(s > 0 ? [...E].reverse() : E, shade(CONC, .85)); }
    if (L) for (const c of [-.3, .3]) { m.at(c, .1, 0, k => { k.lathe([[.024, .0008], [0, .0006]], q(L, 0, 10, 16), shade(CONC, .4)); k.cyl([0, 0, 0], [0, .005, 0], .01, .009, 6, STEEL, { caps: '1', flat: true }); }); }
    if (L > 1) { for (const [a, b, w, d] of [[-.07, .03, .05, .006], [.06, -.02, .07, .005], [-.02, -.035, .04, .004]]) m.at(a, .1006, b, k => k.face([[-w / 2, 0, d], [w / 2, 0, d * .4], [w / 2, 0, -d], [-w / 2, 0, -d * .6]], shade(CONC, .7))); for (const s of [-1, 1]) for (const c of [-.12, .1]) m.edge([c, .008, s * .0905], [c + .05, .006, s * .0905], [c + .04, .026, s * .0903], [c + .01, .03, s * .0903], shade(CONC, .66), [0, 0, s]); }
  },
  // 빗물관 보호대: folded steel shield round the pipe foot
  G8(m, L) {
    const C = hex('#8a8f8f'), Y = hex('#d2a02c'), P = L ? [[-.14, 0], [-.095, 0], [-.095, .1], [-.06, .135], [.06, .135], [.095, .1], [.095, 0], [.14, 0]] : [[-.14, 0], [-.095, 0], [-.075, .13], [.075, .13], [.095, 0], [.14, 0]];
    const t = .004, N = 4;
    for (let j = 0; j < N; j++) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], y0 = .76 * j / N, y1 = .76 * (j + 1) / N, c = i && i < P.length - 2 && j % 2 ? Y : C, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), o = [-dz / l, 0, dx / l]; m.edge([a[0], y0, a[1] + t], [b[0], y0, b[1] + t], [b[0], y1, b[1] + t], [a[0], y1, a[1] + t], c, o); if (L) m.edge([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], shade(C, .5), o.map(v => -v)); }
    for (let i = 0; i + 1 < P.length; i++) for (const [y, s] of [[.76, 1], [0, -1]]) m.edge([P[i][0], y, P[i][1]], [P[i + 1][0], y, P[i + 1][1]], [P[i + 1][0], y, P[i + 1][1] + t], [P[i][0], y, P[i][1] + t], STEEL, [0, s, 0]);
    if (L) for (const x of [-.118, .118]) for (const y of [.08, .38, .68]) bolt(m, x, y, t, .008);
    if (L > 1) for (const x of [-.118, .118]) for (const y of [.08, .38, .68]) m.at(x, y, t, k => k.lathe([[.015, .0002], [.015, .002], [.008, .002]], 12, STEEL), { rx: PI / 2 });
  },
  // 빗물관 끝
  S8(m, L) {
    const n = q(L, 6, 12, 18), e = q(L, 1, 4, 7);
    m.tube([[0, .2, .07], ...arc(.05, PI, PI * 1.33, e, (c, s) => [0, .1 + s, .12 + c]), [0, .035, .135]], .045, n, PIPE, { caps: '1', cap: BLACK }); m.at(0, .16, .07, k => k.lathe([[.045, 0], [0, 0]], n, BLACK));
    m.at(0, 0, .07, k => k.lathe([[.045, .15], [.052, .152], [.052, .2], [.046, .2]], n, shade(PIPE, .9)));
    if (L) m.at(0, .035, .135, k => k.lathe([[.045, -.014], [.05, -.012], [.05, 0], [.045, .001]], n, shade(PIPE, .85)), { rx: 2.07 });
    if (L > 1) { m.box(0, .13, .012, .13, .03, .024, ZINC, { skip: 'z' }); for (const s of [-1, 1]) bolt(m, s * .055, .13, .024, .007); m.at(0, .13, .07, k => k.lathe([[.05, -.012], [.0525, -.01], [.0525, .01], [.05, .012]], 18, ZINC)); }
  },
  // 옥상 빨랫줄
  L8(m, L) {
    const n = q(L, 4, 7, 10), W = hex('#d6d3c4'), B = hex('#4f8c99'), K = hex('#b9695a');
    for (const s of [-1, 1]) {
      m.box(s * 1.12, .06, 0, .22, .12, .3, CONC, { skip: 'y', bev: q(L, 0, .012, .015) });
      m.cyl([s * 1.12, .12, 0], [s * 1.12, 1.6, 0], .02, .02, n, ZINC, { caps: '1' });
      m.box(s * 1.12, 1.55, 0, .03, .03, .5, ZINC, { bev: 0 });
      if (L) for (const z of [-1, 1]) m.tube([[s * 1.12, 1.38, 0], [s * 1.12, 1.54, z * .18]], .009, 4, ZINC);
    }
    const sag = x => 1.565 - .07 * (1 - (x / 1.12) ** 2), lines = L ? [-.22, 0, .22] : [-.22, .22];
    for (const z of lines) { const k = q(L, 2, 6, 10), p = Array.from({ length: k + 1 }, (_, i) => { const x = -1.12 + 2.24 * i / k; return [x, sag(x), z]; }); m.tube(p, .004, 3, hex('#8a9a78')); }
    // washing: thin sheets with soft folds
    const cloth = (x, z, w, h, c) => {
      const k = q(L, 1, 4, 7), v = q(L, 1, 2, 3), f = (i, j) => [x + w * (i / k - .5), sag(x + w * (i / k - .5)) - h * j / v, z + .02 * sin(i * 2.1 + x * 9) * j / v * (L ? 1 : 0)];
      for (let i = 0; i < k; i++) for (let j = 0; j < v; j++) { const a = f(i, j), b = f(i + 1, j), d = f(i + 1, j + 1), e = f(i, j + 1); m.edge(a, b, d, e, i % 2 && L ? shade(c, .93) : c, [0, 0, 1]); m.edge(a, b, d, e, shade(c, .85), [0, 0, -1]); }
      if (L) for (const s of [-.38, .38]) m.box(x + s * w, sag(x + s * w) + .005, z, .014, .05, .014, hex('#c08a3e'), { bev: 0 });
    };
    cloth(-.55, -.22, .62, .75, W); cloth(.45, .22, .42, .6, B); if (L) { cloth(.3, -.22, .3, .42, K); cloth(-.25, .22, .34, .5, hex('#a9b4b8')); }
    if (L > 1) { for (const s of [-1, 1]) { for (const z of [-.22, 0, .22]) m.tube(arc(.012, 0, T * .8, 7, (c, k) => [s * 1.105 + c, 1.565 + k, z]), .003, 4, STEEL); m.cyl([s * 1.12, .12, 0], [s * 1.12, .15, 0], .03, .026, 10, shade(CONC, .8), { caps: '1' }); } for (const x of [.62, .7, .78]) m.box(x, sag(x) + .003, 0, .012, .05, .012, [hex('#c94f4f'), hex('#3f6fae'), hex('#d9b13a')][Math.round((x - .62) / .08)]); }
  },
  // 옥상 배수구: dome strainer
  R8(m, L) {
    const n = q(L, 8, 16, 24), C = hex('#6c7272');
    m.lathe([[.15, 0], [.148, .008], [.11, .014], [.1, .012]], n, C); m.lathe([[.1, .011], [0, .009]], n, BLACK);
    const ribs = q(L, 6, 10, 14), st = q(L, 1, 3, 4);
    for (let i = 0; i < ribs; i++) { const a = i * T / ribs, w = q(L, .016, .009, .008), P = Array.from({ length: st + 1 }, (_, j) => { const t = j / st * PI / 2 * .8; return [.095 * cos(t), .012 + .1 * sin(t)]; }); if (!L) P[1] = [.035, .11];
      for (let j = 0; j < st; j++) { const [r, y] = P[j], [r1, y1] = P[j + 1], c = cos(a), s = sin(a); m.edge([r * s - w * c, y, r * c + w * s], [r * s + w * c, y, r * c - w * s], [r1 * s + w * c * .7, y1, r1 * c - w * s * .7], [r1 * s - w * c * .7, y1, r1 * c + w * s * .7], C, [s, .3, c]); m.edge([r * s - w * c, y, r * c + w * s], [r * s + w * c, y, r * c - w * s], [r1 * s + w * c * .7, y1, r1 * c - w * s * .7], [r1 * s - w * c * .7, y1, r1 * c + w * s * .7], shade(C, .5), [-s, -.3, -c]); } }
    m.lathe([[.042, .104], [.04, .114], [.028, .12], [0, .121]], q(L, 6, 12, 18), C);
    if (L > 1) { for (let i = 0; i < 4; i++) { const a = i * T / 4 + .4; m.cyl([.13 * sin(a), .01, .13 * cos(a)], [.13 * sin(a), .018, .13 * cos(a)], .009, .008, 6, STEEL, { caps: '1', flat: true }); } m.lathe([[.0885, .05], [.092, .055], [.0885, .06]], 24, C); }
  },
  // 옥상 출입 해치
  H9(m, L) {
    const C = hex('#7f8d84'), b = q(L, 0, .008, .012);
    m.box(0, .015, 0, 1.0, .03, 1.1, shade(hex('#5f6664'), 1), { skip: 'y' });
    m.box(0, .15, 0, .84, .26, .94, CONC, { skip: 'yY' });
    m.box(0, .315, .0, .92, .07, 1.02, C, { bev: b });
    if (!L) return;
    m.box(0, .353, 0, .78, .012, .88, shade(C, 1.1), { skip: 'y' });
    m.tube([[-.1, .355, .38], [-.1, .366, .38], [.1, .366, .38], [.1, .355, .38]], .008, q(L, 0, 5, 8), STEEL);
    for (const x of [-.28, .28]) { m.cyl([x - .07, .335, -.517], [x + .07, .335, -.517], .014, .014, q(L, 0, 6, 10), DARK); m.box(x, .27, -.49, .12, .1, .04, DARK); }
    m.box(0, .27, .497, .06, .08, .03, DARK); m.box(0, .245, .52, .04, .05, .02, BRASS, { bev: L > 1 ? .004 : 0 });
    for (const s of [-1, 1]) m.box(s * .43, .27, 0, .02, .02, .98, shade(C, .7));
    if (L > 1) {
      for (const x of [-.44, .44]) for (const z of [-.45, -.15, .15, .45]) m.cyl([x + Math.sign(x) * .03, .03, z], [x + Math.sign(x) * .03, .04, z], .012, .01, 6, STEEL, { caps: '1', flat: true });
      m.tube(arc(.018, 0, PI, 6, (c, s) => [c, .268 + s, .52]), .004, 6, STEEL);
      for (const [x0, z0, x1, z1] of [[-.36, -.41, .36, -.38], [-.36, .4, .36, .41]]) m.box((x0 + x1) / 2, .3595, (z0 + z1) / 2, x1 - x0, .003, z1 - z0 + .01, shade(C, .85), { skip: 'y' });
      for (const s of [-1, 1]) for (const z of [-.42, .42]) m.box(s * .455, .315, z, .012, .05, .05, STEEL, { bev: .003 });
      m.box(.22, .3605, 0, .24, .004, .12, YELLOW, { skip: 'y' }); m.at(.22, .3632, 0, k => k.face([[-.09, 0, .01], [.09, 0, .01], [.09, 0, -.01], [-.09, 0, -.01]], BLACK));
    }
  },
  // 무동력 환기 터빈
  T9(m, L) {
    const S = hex('#b3b9bb'), n = q(L, 9, 12, 16), v = q(L, 0, 14, 18), st = q(L, 2, 4, 6);
    m.box(0, .012, 0, .52, .024, .52, hex('#6b7070'), { skip: 'y' });
    m.lathe(L ? [[.17, .024], [.14, .05], [.13, .06], [.13, .17], [.15, .175], [.15, .19]] : [[.14, .024], [.13, .19]], n, S);
    // vanes: leaning strips on a ball, dark core behind them
    const R = y => .115 + .105 * Math.sqrt(Math.max(0, 1 - ((y - .3) / .135) ** 2)), Y = i => .195 + .225 * i / st;
    m.lathe(L ? [[.115, .19], [.15, .24], [.165, .3], [.15, .37], [.1, .425]] : [[.13, .19], [.215, .27], [.215, .34], [.13, .42]], n, L ? hex('#3b4042') : shade(S, .72));
    if (L) for (let i = 0; i < v; i++) for (let j = 0; j < st; j++) {
      const f = (jj, w) => { const y = Y(jj), r = R(y), a = i * T / v + w + .5 * jj / st; return [(r - (w ? .03 : 0)) * sin(a), y, (r - (w ? .03 : 0)) * cos(a)]; }, w = T / v * .78, a = i * T / v + .5 * j / st;
      m.edge(f(j, 0), f(j + 1, 0), f(j + 1, w), f(j, w), (i + 0) % 2 ? S : shade(S, .9), [sin(a), 0, cos(a)]);
    }
    m.lathe(L ? [[.125, .418], [.12, .432], [.06, .455], [.0, .465]] : [[.125, .418], [0, .465]], n, S);
    if (L) { m.lathe([[.155, .186], [.16, .19], [.155, .2]], n, shade(S, .8)); m.lathe([[.02, .46], [.018, .472], [0, .474]], 8, DARK); }
    if (L > 1) { for (const x of [-.22, .22]) for (const z of [-.22, 0, .22]) m.cyl([x, .024, z], [x, .034, z], .01, .009, 6, STEEL, { caps: '1', flat: true }); m.lathe([[.132, .1], [.137, .104], [.137, .116], [.132, .12]], 18, shade(S, .85)); for (let i = 0; i < 6; i++) { const a = i * T / 6; m.box(.09 * sin(a), .449, .09 * cos(a), .012, .006, .012, STEEL); } }
  },
  // 옥상 환기 굽은관
  G9(m, L) {
    const S = hex('#a7adae'), n = q(L, 7, 12, 16), e = q(L, 3, 6, 9);
    m.box(0, .01, 0, .36, .02, .34, hex('#6b7070'), { skip: 'y', bev: 0 });
    m.lathe([[.13, .02], [.098, .05], [.092, .055]], n, shade(S, .85));
    m.tube([[0, .04, 0], ...arc(.15, PI, 0, e, (c, s) => [.15 + c, .2 + s, 0]), [.3, .16, 0]], .088, n, S);
    m.at(.3, .16, 0, k => { k.cyl([0, .002, 0], [0, 0, 0], .086, .086, n, BLACK, { caps: '1' }); if (L) k.lathe([[.088, -.004], [.098, 0], [.098, .02], [.088, .024]], n, shade(S, .85)); });
    if (L) { m.lathe([[.09, .12], [.096, .124], [.096, .136], [.09, .14]], n, shade(S, .85)); for (let i = -2; i <= 2; i++) { const w = Math.sqrt(.084 ** 2 - (i * .03) ** 2); m.box(.3 + i * .03, .157, 0, .004, .004, w * 2, STEEL); } }
    if (L > 1) { for (let i = -2; i <= 2; i++) { const w = Math.sqrt(.084 ** 2 - (i * .03) ** 2); m.box(.3, .1565, i * .03, w * 2, .004, .004, STEEL); } for (const x of [-.15, .15]) for (const z of [-.14, .14]) m.cyl([x, .02, z], [x, .03, z], .01, .009, 6, STEEL, { caps: '1', flat: true }); m.at(.15, .35, 0, k => k.lathe([[.0885, -.006], [.093, 0], [.0885, .006]], 18, shade(S, .85)), { rz: PI / 2 }); m.box(0, .08, .09, .03, .05, .02, ZINC); }
  },
  // 옥상 배수 홈통구: flange on the wall face, short spout
  S2(m, L) {
    const C = hex('#8b9191'), D = shade(C, .3);
    const fr = (x0, y0, x1, y1, z0, z1, c) => m.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, { skip: 'z' });
    fr(-.14, .1, .14, .14, 0, .012, C); fr(-.14, -.03, .14, 0, 0, .012, C); fr(-.14, 0, -.1, .1, 0, .012, C); fr(.1, 0, .14, .1, 0, .012, C);
    m.face([[-.1, 0, .003], [.1, 0, .003], [.1, .1, .003], [-.1, .1, .003]], D);
    m.box(0, .004, .04, .2, .008, .06, C, { skip: 'z' }); for (const s of [-1, 1]) m.box(s * .097, .04, .04, .006, .07, .06, C, { skip: 'z' });
    if (L) { m.box(0, .097, .025, .2, .006, .026, C, { skip: 'z' }); for (const x of [-.12, .12]) for (const y of [-.015, .12]) bolt(m, x, y, .012, .008); m.box(0, .012, .052, .17, .004, .034, shade(C, .5), { skip: 'y' }); m.strokes([[-.03, -.03, -.03, -.0], [.04, -.03, .04, -.005]], .0125, .02, shade(C, .6)); }
    if (L > 1) { for (let i = 0; i < 7; i++) m.box(-.075 + i * .025, .05, .014, .006, .096, .006, ZINC); m.box(0, .05, .014, .19, .006, .007, ZINC); for (const x of [-.12, .12]) bolt(m, x, .05, .012, .008); m.box(0, .144, .008, .29, .008, .016, shade(C, .7), { bev: .002 }); }
  },
  // 측량 기준점
  M2(m, L) {
    const n = q(L, 10, 20, 32);
    m.lathe([[.045, -.012], [.045, .0], [.043, .002], [.034, .002], [.032, .0012], [0, .0012]], n, BRASS);
    if (L) { m.at(0, .0014, 0, k => { for (const a of [0, PI / 2]) k.at(0, 0, 0, d => d.face([[-.02, 0, .0012], [.02, 0, .0012], [.02, 0, -.0012], [-.02, 0, -.0012]], shade(BRASS, .4)), { ry: a }); k.lathe([[.0065, .0004], [.0045, .001], [0, .001]], q(L, 0, 10, 16), RED); }); }
    if (L > 1) { m.lathe([[.026, .0018], [.0245, .0018]], 32, shade(BRASS, .45)); for (let i = 0; i < 12; i++) { const a = i * T / 12; if (i % 3) m.at(.029 * sin(a), .0018, .029 * cos(a), k => k.face([[-.0016, 0, .0022], [.0016, 0, .0022], [.0016, 0, -.0022], [-.0016, 0, -.0022]], shade(BRASS, .4)), { ry: a }); } }
  },
};
export const LEVELS = [['-far', 0], ['', 1], ['-hi', 2]];
const ORDINARY = new Set(['t', 'g', 'r', 'x', 'L8']);
export const NO_HI = new Set(['Z']); // nothing more to show up close
export const LIMIT = k => ORDINARY.has(k) ? [300, 1200, 2000] : [150, 600, 1000];

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'), 'utf8')), out = arg('--out') || path.join(ROOT, 'public/models'), only = arg('--only'); let bad = 0;
  for (const [k, make] of Object.entries(PROPS)) {
    if (only && only !== k) continue;
    const slot = 43 + meta.ck.indexOf(k), name = meta.files[slot], row = [];
    for (const [suffix, L] of LEVELS) { if (L > 1 && NO_HI.has(k)) continue; const m = new Mesh(); make(m, L); m.write(path.join(out, name + suffix + '.glb'), name + suffix, 'gen-small-fittings.mjs'); row.push(m.tris); if (m.tris > LIMIT(k)[L]) { bad++; row.push('OVER'); } if (L === 1) row.b = m.bounds().map(v => v.map(x => x.toFixed(2)).join()).join(' | '); }
    console.log(slot, k, row.join(' / '), row.b, name);
  }
  if (bad) { console.error(`[small-fittings] ${bad} versions over budget`); process.exitCode = 1; }
}
