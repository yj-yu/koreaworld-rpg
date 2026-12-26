// Cheokgok Church, Bonghwa: a village chapel of 1909 or 1910 founded by a Korean believer, three bays square and later longer, and the
// thatched school Myeongdong Seosuk beside its yard. Shown as restored, without the brick porch of 1990.
//   node scripts/regional-landmarks/heritage/churches-east/bonghwa-cheokgok-church.mjs
import { addGinkgoTree } from '../../../lib/heritage-park-kit.mjs';
import { finish, source } from './parts-finish.mjs';
import { Kit, roof } from '../../gangwon/wonju-hanok.mjs';
import { box, fill, rubble } from './parts-walls.mjs';
import { glaze } from './parts-openings.mjs';
import { frame, lattice, lean, mortarTips, thatch } from './parts-hanok.mjs';
import { board, boulders, clipped, flight, shrub, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 257, rough: .93 }), { PI, abs } = Math, PL = '#e9e6de', OAK = '#b07c4a', DARK = '#6a4128', MUD = '#c8965a', POST = '#7c5231';

// ---- chapel -----------------------------------------------------------------------------------------------------------
const X = 3.6, ZB = -5.6, ZF = 4.6, L = (ZF - ZB) / 2, zc = (ZB + ZF) / 2, y0 = .32, y1 = 3.12, EZ = 4.85, eave = 3.2, rise = 2.5;
const top = x => { const s = 1 - abs(x) / EZ; return eave + rise * (.62 * s + .38 * s * s); }, panel = (f, a, b, lo, hi) => fill(f, box((a + b) / 2, lo, b - a, hi - lo), 0, f.v(PL, .015));
const pane = (f, a, b, o) => { const P = box((a + b) / 2, 1.62, b - a - .06, 1.22); fill(f, box((a + b) / 2, 1.56, b - a, 1.34), .015, '#5b5a55'); glaze(f, P, { d: -.03, nv: 4, nh: 1, frame: '#84857f', glass: '#40514e', edge: .05, ...o }); };
const front = back => (f, a, b, i) => {
  panel(f, a, b, y0, 1.5); f.box(a, b, 1.46, 1.56, 0, .08, DARK, { skip: 'n' }); f.box(a, b, y0 + .3, y0 + .39, 0, .06, OAK, { skip: 'n' }); f.cyl((a + b) / 2, .03, y0 + .1, y0 + .2, .06, .06, 6, '#3a342e');
  if (i === 1 && !back) lattice(f, a + .02, b - .02, 1.6, 2.86, { leaves: 2, cols: 4, rows: 4, wood: OAK, paper: '#4b5b52', glass: true, z: .02 }); else if (!back) pane(f, a, b, { lit: i === 2, glass: i === 2 ? '#7f7755' : '#40514e' }); else panel(f, a, b, 1.5, 2.9);
};
for (const [f, back] of [[k.at(0, ZF), false], [k.at(0, ZB, PI), true]]) {
  frame(f, [-X, -1.28, 1.28, X], y0, y1, front(back), { wood: DARK, r: .1 });
  const n = 14, P = [[-X, y1], [X, y1], ...Array.from({ length: n + 1 }, (_, i) => { const x = X - 2 * X * i / n; return [x, top(x) - .16]; })]; fill(f, P, 0, PL); // plastered gable
  f.box(-X, X, 3.62, 3.74, 0, .08, DARK, { skip: 'n' }); for (const x of [-1.42, 1.42]) f.box(x - .08, x + .08, 3.74, top(x) - .2, 0, .08, DARK, { skip: 'nb' }); for (const x of [-1.28, 1.28]) f.box(x - .08, x + .08, y1, 3.62, 0, .08, DARK, { skip: 'nb' }); f.box(-1.5, 1.5, 4.74, 4.88, 0, .09, DARK, { skip: 'n' });
  if (!back) { f.box(-.045, .045, 3.98, 4.86, .09, .15, '#3a2a20', { skip: '' }); f.box(-.25, .25, 4.5, 4.59, .09, .15, '#3a2a20', { skip: '' }); }
}
for (const s of [1, -1]) {
  const f = k.at(s * X, zc, s * PI / 2), xs = [0, 1, 2, 3, 4].map(i => -L + 2 * L * i / 4);
  frame(f, xs, y0, y1, (g, a, b, i) => { panel(g, a, b, y0, y1); if ((s > 0 ? i : 3 - i) === 0) { lattice(g, a + .25, b - .25, y0 + .05, 2.45, { leaves: 2, cols: 3, rows: 6, foot: .3, wood: OAK, z: .03 }); return; } lattice(g, a + .45, b - .45, 1.4, 2.4, { cols: 3, rows: 4, wood: OAK, z: .03, lit: i === 1 }); }, { wood: DARK, r: .1 });
  // Covered walk along the side: posts on low stones, tiled lean-to below the main eave.
  const e = 1.55, A = [-L - .3, 2.34, e], B = [L - .15, 2.34, e]; f.box(-L, L - .3, -1, .24, 0, 1.4, '#a69c89', { skip: 'nb' });
  for (const x of [-L + .1, -L / 3, L / 3, L - .45]) { f.box(x - .08, x + .08, .2, 2.3, 1.1, 1.26, OAK, { skip: 'b' }); f.beam([x, 2.66, 0], [x, 2.36, 1.5], .1, .12, OAK); } f.box(-L, L - .35, 2.2, 2.34, 1.1, 1.26, OAK, { skip: 'b' });
  lean(f, A, B, [L - .15, 2.98, 0], [-L - .3, 2.98, 0], {});
}
const rk = k.at(0, zc, PI / 2), EX = L + .95; roof(rk, { EX, EZ, eave, rise, kind: 'matbae', lift: .22, pitch: .36, rows: 3, plate: y1 - .1, wallX: L, wallZ: X, rafters: .6, lod: 1, rafterCol: OAK, tip: OAK, buried: true });
for (const s of [0, PI]) mortarTips(rk.at(0, 0, s), [-EX, eave - .06, EZ + .02], [EX, eave - .06, EZ + .02], { step: .36, bend: t => .22 * abs(t) ** 5 });
for (const s of [1, -1]) for (const e of [1, -1]) { // light new bargeboards in front of the dark ones, end tiles on the rake
  const z = s > 0 ? ZF + .96 : ZB - .96, Q = [0, .34, .67, 1].map(t => [e * EZ * t, top(EZ * t)]); for (let i = 0; i < 3; i++) { const a = Q[i], b = Q[i + 1]; k.beam([a[0], a[1] - .3, z], [b[0], b[1] - .3 + (i === 2 ? .2 : 0), z], .07, .3, OAK, { ends: 'both' }); }
  for (let i = 1; i < 14; i++) { const x = e * EZ * i / 14; k.box(x - .07, x + .07, top(x) + .02, top(x) + .17, z - .05, z + .08, '#4a5056', { skip: '' }); }
}
terrace(k, [[-X - .2, ZB - .5], [X + .2, ZB - .5], [X + .2, ZF + .6], [-X - .2, ZF + .6]], y0 - .1, { deep: 4, top: '#b1a184', side: '#958c7c', rim: '#a79d8b' });

// ---- school: four bays of clay walls under thatch, its front turned to the yard ------------------------------------------
{
  const g = k.at(-8.6, 10.4, PI / 2), H = 4.7, D = 2.15, b = .78, t = 2.92, xs = [-H, -2.2, .2, 2.55, H];
  for (const [w, d, y, lo] of [[H + 1.15, D + 1.15, .4, -3], [H + .75, D + .75, b - .06, .4]]) for (const [r, h, q] of [[0, w, d], [PI / 2, d, w], [PI, w, d], [-PI / 2, d, w]]) { const f = g.at(0, 0, r).at(0, q), P = box(0, lo, h * 2, y - lo); fill(f, P, 0, '#6d665a'); rubble(f, P, [], { h: .22, w: .62, tones: ['#8c8475', '#a0978a', '#776f62', '#948a76'], y0: Math.max(lo, -.25), d: .05 }); f.box(-h - .03, h + .03, y - .05, y, -1.25, .07, '#a89e8c', { skip: 'nb' }); }
  g.box(-H, H, b - .1, b, -D, D, '#9b8d76');
  const wall = (f, lo, hi, a, c) => fill(f, box((a + c) / 2, lo, c - a, hi - lo), 0, f.v(MUD, .03));
  frame(g.at(0, D), xs, b, t, (f, a, c, i) => {
    f.box(a, c, 2.3, 2.42, 0, .08, POST, { skip: 'n' }); f.box(a, c, b + .22, b + .32, 0, .07, POST, { skip: 'n' }); wall(f, 2.36, t, a, c); wall(f, b, b + .25, a, c);
    if (i === 3) { wall(f, b, 2.36, a, c); f.box(a + .45, c - .45, 1.14, 2.32, 0, .06, POST, { skip: 'n' }); fill(f, box((a + c) / 2, 1.2, c - a - 1.02, 1.05), .065, '#4a4238'); for (let j = 0; j < 7; j++) { const u = a + .58 + j * (c - a - 1.16) / 6; f.box(u - .02, u + .02, 1.2, 2.25, .065, .1, '#a99b86', { skip: 'nbt' }); } return; }
    // Paper doors standing open to both sides of a dark room, or closed in the third bay.
    const p = a + .32, q = c - .32; wall(f, b, 2.36, a, p); wall(f, b, 2.36, q, c); fill(f, box((p + q) / 2, b + .3, q - p, 1.24), -.02, i === 2 ? '#6b5636' : '#2d2722', i === 2 ? 2 : 0);
    for (const s of [-1, 1]) { const l = (q - p) / 2, h = f.at(s < 0 ? p : q, .03, i === 0 && s < 0 ? .35 : s * -.12); const o = s < 0 ? [-l, 0] : [0, l]; h.box(...o, b + .32, 2.28, 0, .045, '#ece9e2', { skip: '' }); h.box(o[0], o[1], b + .32, b + .38, .045, .055, '#cfc9bd', { skip: 'n' }); h.box((o[0] + o[1]) / 2 - .015, (o[0] + o[1]) / 2 + .015, b + .32, 2.28, .045, .055, '#cfc9bd', { skip: 'n' }); }
  }, { wood: POST, r: .09 });
  frame(g.at(0, -D, PI), xs.map(v => -v).reverse(), b, t, (f, a, c, i) => { wall(f, b, t, a, c); f.box(a, c, 1.75, 1.85, 0, .07, POST, { skip: 'n' }); if (i % 2) lattice(f, (a + c) / 2 - .35, (a + c) / 2 + .35, 1.3, 1.72, { leaves: 1, cols: 4, rows: 2, z: .02 }); }, { wood: POST, r: .09 });
  for (const s of [1, -1]) frame(g.at(s * H, 0, s * PI / 2), [-D, 0, D], b, t, (f, a, c) => { wall(f, b, t, a, c); f.box(a, c, 1.85, 1.95, 0, .07, POST, { skip: 'n' }); }, { wood: POST, r: .09 });
  thatch(g, { hx: H + 1.15, hz: D + 1.15, r: 2.9, y: t + .3, h: 1.45, wx: H, wz: D }); flight(g, -1.2, 1.2, D + 1.15, .4, -.25, { hex: '#a19888', rise: .2, deep: 1.5 });
}
// ---- yard ---------------------------------------------------------------------------------------------------------------
clipped(k, 3.9, 9.8, 0, 2.1, { seed: 3, pads: 4, r: .85 }); addGinkgoTree(k.b, { x: 7.6, y: 0, z: 2.4, scale: .8, autumn: true, seed: 8, detail: 'low' }); board(k, -4, 16.6, 0, .2, { w: 1.3, h: 1.5, foot: .9, face: '#e2e2dd' });
boulders(k, [[-6.6, 17.4, 0], [-1.8, 17.8, 0]], { h: .35, size: .8 }); shrub(k, -5.3, 17, 0, .75, { h: .8, seed: 14 });

await finish(k, {
  id: 'bonghwa-cheokgok-church', name: '봉화 척곡교회', en: 'Cheokgok Church, Bonghwa', gu: '봉화', enGu: 'Bonghwa', lat: 36.894562, lon: 128.892692, ry: 1.446, near: 1000, night: .7, town: false,
  yard: { level: 357, outline: [[-12.5, -8], [7, -8], [7, 17], [-12.5, 17]], edge: 2, reach: 12 },
  footprint: [[-6, -7.5], [6, -7.5], [6, 6.6], [-5, 6.6], [-5, 16.6], [-12.2, 16.6], [-12.2, 4.2], [-6, 4.2]], coll: [[-X, X, ZB, ZF, 4.5], [-10.75, -6.45, 5.7, 15.1, 4], [-11.9, -5.3, 4.55, 16.25, .5]],
  notes: source(257, '79/0002570000000/37') + ': chapel of 1910 founded by a Korean believer, first three bays square, lengthened in 1990, 72.8 m2, and the school Myeongdong Seosuk, 40.6 m2. The mapped outline of 9.5 x 14.5 m gives place and heading of the chapel. Fronts, roofs, the three window bays, the walks along the sides, clay walls, paper doors and stone platform follow the official photographs after the restoration. The spot of the school (left of the yard, front to the yard), the sides and backs, and the level of the yard at 357 m are estimated.',
});
