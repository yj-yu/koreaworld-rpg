// Inje Catholic Church (registered 2019). White front in steps up to a spire between two small ones, a nave of seven bays
// with a gabled side door, and one long roof plane down over the priests' rooms, which share the building.
//   node scripts/regional-landmarks/heritage/churches-east/inje-catholic-church.mjs
import { finish, source } from './parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { block, belt, box, buttress, coping, cornice, disc, fill, pierce, round_, surround } from './parts-walls.mjs';
import { glaze, leaves, louvres, sill } from './parts-openings.mjs';
import { cross, gablet, slope, spire } from './parts-roofs.mjs';
import { board, clipped, flight, handrail, shrub, statue, terrace } from './parts-yard.mjs';

const UP = 2, k = new Kit({ seed: 742, rough: .86 }).at(0, 0, 0, UP), W = '#e4e3de', T = '#f2f1ec', ROOF = '#5f716c', LEAD = '#4d5350', DOOR = '#4f332b', GRAY = '#cfcfca';
const c = 2.55, y0 = .5, BR = -13.3, FR = 13, tone = { frame: '#3d3a37', glass: '#39434b' };
const ridge = 10.7, eaveR = 7.5, xR = 9.35, xL = -10.7, roofL = x => ridge - (c - x) * .54, wallR = 8.8;

// ---- nave: right wall with seven bays, rear gable, low left wall of the rooms --------------------------------------
{
  const f = k.at(wallR, 0, Math.PI / 2), z0 = -9.4, half = (9.4 - BR) / 2, bays = [7.6, 4.6, 1.6, -4.7, -7.8, -10.9].map(z => -z), H = bays.map(u => round_(u, 2.1, 1.15, 3.1));
  pierce(f, [[z0, -4], [-BR, -4], [-BR, eaveR], [z0, eaveR]], H, W, { t: .32 });
  H.forEach((p, i) => { surround(f, p, .2, .06, T); glaze(f, p, { ...tone, nv: 2, nh: 5, lit: i % 2 === 0, glass: i % 2 ? tone.glass : '#6f5a48' }); sill(f, bays[i], 2.1, 1.6, T); });
  for (const u of [-6.1, -3.1, 6.3, 9.4]) f.box(u - .32, u + .32, -1, eaveR - .75, 0, .2, T, { skip: 'nb' });
  f.box(-BR - .75, -BR + .12, -4, eaveR - .75, 0, .28, T, { skip: 'nb' });
  f.box(z0, -BR, y0 - 3, y0 + .85, 0, .12, GRAY, { skip: 'nbw' }); cornice(f, z0, -BR, [[eaveR - .75, eaveR - .45, .24], [eaveR - .45, eaveR - .12, .36]], T, { ends: 'e' });
  // Side door in a gabled porch between the third and the fourth window, with a small cross of stone in the gable.
  const x = [wallR, wallR + 1.9], z = [-3.05, 1.35 - .6], m = (z[0] + z[1]) / 2, g = k.at(x[1], m, Math.PI / 2), h = (z[1] - z[0]) / 2, D = round_(0, y0 + .1, 1.25, 2.9);
  pierce(g, [[-h, -4], [h, -4], [h, 5.1], [0, 6.9], [-h, 5.1]], [D], W, { t: .35 }); surround(g, D, .22, .07, T); leaves(g, 0, y0 + .1, 1.25, 2.1, { n: 1, hex: '#aebbc0', d: .34, panels: [[.08, .5, 'panel'], [.56, .94, 'glass']] }); fill(g, D, -.35, '#39434b', 1);
  for (const s of [-1, 1]) { g.box(s * (h - .28) - .28, s * (h - .28) + .28, -2, 4.75, 0, .14, T, { skip: 'nb' }); const q = g.at(s * h, -.95, s * Math.PI / 2); q.poly([[-.95, -4, 0], [.95, -4, 0], [.95, 5.1, 0], [-.95, 5.1, 0]], W); }
  cornice(g, -h, h, [[4.75, 5.08, .22]], T); coping(g, [[-h - .2, 5.05], [0, 7], [h + .2, 5.05]], .28, -1.9, .22, T);
  g.box(-.07, .07, 5.3, 6.35, 0, .06, '#5d615f', { skip: 'nb' }); g.box(-.28, .28, 5.86, 6, 0, .06, '#5d615f', { skip: 'nb' });
  flight(g, -1, 1, 0, y0 + .1, -1.1, { hex: '#b7b1a5' });
}
{
  const f = k.at(0, BR, Math.PI), R = [round_(-6.2, 2.2, 1.1, 2.8), round_(c * -1, 2.6, 1.3, 3.4), round_(1, 2.2, 1.1, 2.8), box(6.7, 1.7, 1.4, 1.3)];
  pierce(f, [[-wallR, -4], [10.35, -4], [10.35, roofL(-10.35) - .3], [-c, ridge - .25], [-wallR, eaveR - .1]], R, W, { t: .3 }); for (const p of R) { surround(f, p, .18, .05, T); glaze(f, p, tone); }
  const l = k.at(-10.35, 0, -Math.PI / 2), hs = [-10.6, -7.4, -4.2, -1, 2.2, 5.4]; // zigzag of small square windows, estimated
  const Q = hs.map(u => box(u + 1.2, 1.4, 1.5, 1.35)); pierce(l, [[BR, -4], [9.4, -4], [9.4, roofL(-10.35) - .3], [BR, roofL(-10.35) - .3]], Q, W, { t: .22 });
  Q.forEach((p, i) => { glaze(l, p, { ...tone, nv: 2, nh: 1, frame: '#d9dbd8', d: .15, lit: i % 3 === 1, glass: i % 3 === 1 ? '#a08a62' : tone.glass }); sill(l, hs[i] + 1.2, 1.4, 1.8, T); });
  const g = k.at(0, 9.4); g.poly([[-10.35, -4, 0], [c - 7.4, -4, 0], [c - 7.4, roofL(c - 7.4) - .3, 0], [-10.35, roofL(-10.35) - .3, 0]], W); const D = round_(-7.7, y0, 1.1, 2.3); surround(g, D, .16, .05, T); fill(g, D, .02, DOOR);
}
// ---- roof -----------------------------------------------------------------------------------------------------------
const zb = BR - .35, zf = 10.4, o = { hex: ROOF, seam: '#6d807a', pitch: .75, soffit: '#d8d7d1', fascia: '#4e5d59' };
slope(k, [[xR, eaveR, zf], [xR, eaveR, zb], [c, ridge, zb], [c, ridge, zf]], o); slope(k, [[xL, roofL(xL), zb], [xL, roofL(xL), 9.6], [c, ridge, 9.6], [c, ridge, zb]], o);
k.beam([c, ridge + .04, zb], [c, ridge + .04, zf], .3, .12, '#4e5d59', { ends: 'both' });
for (const z of [6.2, .4, -7.4]) gablet(k.at(c, z), 2.2, 1.5, 1.15, x => ridge - x * .47, { hex: LEAD }); for (const z of [2.6, -5]) gablet(k.at(c, z, Math.PI), 2.6, 1.5, 1.2, x => ridge - x * .54, { hex: LEAD });
k.cyl(c, BR + 1, ridge, ridge + .8, .22, .2, 6, LEAD); spire(k, c, BR + 1, ridge + .8, 1.1, .24, { n: 6, hex: LEAD }); cross(k, c, BR + 1, ridge + 1.85, .7);

// ---- the front: porches, shoulders, two flank towers and the tower --------------------------------------------------
{ // lowest stage with the two doors
  const w = 7.6, zz = [9.3, FR], D = [-5.35, 5.35].map(u => round_(u, y0, 1.95, 3.45)), S = [round_(0, y0 + .2, 1.5, 2.9)];
  const F = block(k, [c - w, c + w], zz, [-4, 5], W, { holes: { s: D, e: S }, t: .5 }), f = F.s;
  D.forEach((p, i) => { surround(f, p, .24, .08, T); fill(f, p, -.5, '#3a2620'); leaves(f, i ? 5.35 : -5.35, y0, 1.95, 2.45, { d: .46, hex: DOOR, panels: [[.05, .3, 'panel'], [.35, .62, 'panel'], [.67, .95, 'panel']] }); f.box((i ? 5.35 : -5.35) - .97, (i ? 5.35 : -5.35) + .97, y0 + 2.42, y0 + 2.56, -.48, -.36, '#6b4a3e', { skip: 'nb' }); });
  surround(F.e, S[0], .2, .06, T); glaze(F.e, S[0], { ...tone, d: .4 });
  for (const s of [-1, 1]) for (const [u, d] of [[7.2, .2], [3.85, .16]]) f.box(s * u - .4, s * u + .4, -2, 4.4, 0, d, T, { skip: 'nb' });
  for (const g of [F.e, F.w]) for (const u of [-g.half + .4, g.half - .4]) g.box(u - .4, u + .4, -2, 4.4, 0, .16, T, { skip: 'nb' });
  belt(k, [c - w, c + w], zz, [[4.4, 4.62, .18], [4.62, 4.82, .32], [4.82, 5.05, .46]], T);
}
{ // shoulders with round windows
  const w = 6.55, y = [5, 7.75], O = [-5, 5].map(u => disc(u, 6.35, .55, 16)), F = block(k, [c - w, c + w], [9.4, 12.3], y, W, { holes: { s: O, e: [disc(0, 6.35, .5, 14)] } });
  for (const p of O) { surround(F.s, p, .16, .07, T, { closed: true }); glaze(F.s, p, { ...tone, nv: 2, nh: 2, edge: 0 }); } surround(F.e, disc(0, 6.35, .5, 14), .16, .07, T, { closed: true }); glaze(F.e, disc(0, 6.35, .5, 14), { ...tone, nh: 2, edge: 0 });
  for (const s of [-1, 1]) F.s.box(s * 6.2 - .35, s * 6.2 + .35, 5, 7.75, 0, .14, T, { skip: 'nb' }); belt(k, [c - w, c + w], [9.4, 12.3], [[7.75, 8, .16]], T);
}
{ // flank towers: one body, slit windows in three rows
  const w = 3.8, S = [-1, 1].flatMap(s => [round_(s * 2.5, 2, .72, 1.75), round_(s * 2.5, 5.45, .62, 1.55), round_(s * 2.5, 7.75, .55, 1.95)]), F = block(k, [c - w, c + w], [9.2, 13.25], [0, 9.85], W, { holes: { s: S, e: [round_(0, 8, .7, 1.4)], w: [round_(0, 8, .7, 1.4)] } });
  S.forEach((p, i) => { surround(F.s, p, .13, .05, T); glaze(F.s, p, { ...tone, nv: 2, nh: 4, edge: .05, lit: i % 3 === 1, glass: i % 3 === 1 ? '#6f5a48' : tone.glass }); }); for (const g of [F.e, F.w]) { louvres(g, round_(0, 8, .7, 1.4)); surround(g, round_(0, 8, .7, 1.4), .13, .05, T); }
  for (const s of [-1, 1]) { F.s.box(s * 3.45 - .3, s * 3.45 + .3, 0, 9.4, 0, .15, T, { skip: 'nb' }); for (const y of [4.75, 7.35]) F.s.box(s * 2.5 - .62, s * 2.5 + .62, y, y + .16, 0, .1, T, { skip: 'n' }); }
  belt(k, [c - w, c + w], [9.2, 13.25], [[9.4, 9.6, .16], [9.6, 9.82, .3], [9.82, 10.05, .44]], T);
  for (const s of [-1, 1]) { const x = c + s * 2.85; k.box(x - .62, x + .62, 10.05, 10.5, 11.2, 12.5, W); spire(k, x, 11.85, 10.5, 2.5, .62, { n: 8, hex: LEAD, bands: 4 }); cross(k, x, 11.85, 12.95, 1.05, '#3a3c3d', { ball: .08 }); }
}
{ // tower
  const w = 1.85, zz = [9.9, 13.75], A = y => [round_(-.55, y, .62, 1.6), round_(.55, y, .62, 1.6)], up = [...A(11), disc(0, 13.35, .5, 16)], F = block(k, [c - w, c + w], zz, [0, 14.35], W, { holes: { s: [round_(0, 2, .95, 2.1), round_(0, 5.35, 1, 1.9), disc(0, 8.5, .55, 16), ...up], e: up, w: up, n: up } });
  for (const [g, L] of [[F.s, [round_(0, 2, .95, 2.1), round_(0, 5.35, 1, 1.9)]]]) L.forEach((p, i) => { surround(g, p, .16, .06, T); glaze(g, p, { ...tone, nv: 2, nh: 4, lit: true, glass: ['#6f5a48', '#75614c'][i] }); });
  surround(F.s, disc(0, 8.5, .55, 16), .17, .07, T, { closed: true }); glaze(F.s, disc(0, 8.5, .55, 16), { ...tone, nh: 2, edge: 0 });
  for (const g of Object.values(F)) { for (const p of up.slice(0, 2)) { louvres(g, p, { hex: '#5b5f60' }); surround(g, p, .12, .05, T); } surround(g, up[2], .15, .06, T, { closed: true }); fill(g, up[2], -.25, '#24282b'); for (const s of [-1, 1]) g.box(s * (g.half - .28) - .28, s * (g.half - .28) + .28, g === F.s ? 0 : 10.1, 13.95, 0, .14, T, { skip: 'nb' }); }
  belt(k, [c - w, c + w], zz, [[10, 10.2, .2], [10.2, 10.42, .34], [13.95, 14.15, .2], [14.15, 14.38, .36]], T);
  const zc = (zz[0] + zz[1]) / 2; spire(k, c, zc, 14.38, 5, 1.5, { n: 8, hex: LEAD, flare: 1.12, bands: 9 }); cross(k, c, zc, 19.35, 1.75, '#33302d', { ball: .13, clover: true });
  F.s.box(-.75, .75, 4.95, 5.2, 0, .5, T, { skip: 'n' }); for (const u of [-.55, .55]) F.s.box(u - .09, u + .09, 4.6, 4.95, 0, .34, T, { skip: 'n' });
}
// ---- the terrace over the hillside, two flights of brick steps with a planted bank between them ----------------------
const yt = .42, z1 = 20.6, yb = -2, brick = '#8d6353';
terrace(k, [[-12.4, -15], [-12.4, FR - 3.8], [12.4, FR - 3.8], [12.4, -15]], .18, { deep: 7, top: '#76854a', side: '#8b8478' }); // the lawn along both sides
terrace(k, [[-10, FR - 3.8], [-10, z1], [10.4, z1], [10.4, FR - 3.8]], yt, { deep: 5, top: '#b09a87', side: '#8b8478' });
for (const s of [-1, 1]) {
  const x = c + s * 5.45, e = flight(k, x - 2.6, x + 2.6, z1, yt, yb, { hex: brick, nose: '#b58d78', cheek: .3, cheekHex: '#bdb7aa', deep: 3 });
  for (const u of [-2.4, 2.4]) handrail(k, [[x + u, yt, z1 - .4], [x + u, yb, e]], { step: 1.4 });
}
k.poly([[c - 2.55, yb, 25.4], [c + 2.55, yb, 25.4], [c + 2.55, yt, z1], [c - 2.55, yt, z1]], '#8c9152');
for (let i = 0; i < 11; i++) { const t = i / 10, s = i % 2 ? 1 : -1; shrub(k, c + s * (2.1 - .3 * (i % 3)), z1 + .4 + t * 4.4, yt - (yt - yb) * (.4 + t * 4.4) / 4.8, .36, { seed: 11 + i }); }
shrub(k, c, z1 - .2, yt, .85, { h: .75, seed: 7 }); for (const s of [-1, 1]) shrub(k, c + s * 3.4, z1 - .9, yt, .5, { seed: 8 + s });
statue(k, c, 23.4, -.95, { h: 1.3, base: .5, w: .9 }); statue(k, c, 16.6, yt, { h: 1.9, base: 1.75, w: 1.1, robe: '#f1f0eb', stone: '#e7e6e0' });
clipped(k, -8.6, 14.6, yt, 4.2, { seed: 4, pads: 4 }); clipped(k, -7.4, 18.4, yt, 2.6, { seed: 9 }); board(k, 9.2, 18.6, yt, -.35);
for (const z of [12.2, -13.1]) k.box(wallR + .03, wallR + .16, 0, 7.2, z - .06, z + .06, '#59605f', { skip: 'b' });
buttress(k.at(0, BR, Math.PI), 9.9, .8, [[-4, 2.6, .5]], T);

await finish(k, {
  id: 'inje-catholic-church', name: '인제성당', en: 'Inje Catholic Church', gu: '인제', enGu: 'Inje', lat: 38.071803, lon: 128.174072, ry: .796, near: 1600, night: 1, clear: 4,
  yard: { level: 230, outline: [[-12.4, -15], [12.4, -15], [12.4, 26], [-12.4, 26]], edge: 3, reach: 16 },
  footprint: [[-12.5, -15.1], [12.5, -15.1], [12.5, 25.6], [-12.5, 25.6]], coll: [[-12.4, 12.4, -15, 9.2, .18], [-10, 10.4, 9.2, z1, yt], [-10.4, wallR, BR, 9.4, 9], [c - 7.6, c + 7.6, 9.3, FR, 8], [c - 1.85, c + 1.85, FR, 13.75, 14], [wallR, wallR + 1.9, -3.05, .75, 6], [c - .7, c + .7, 15.9, 17.3, 3.8]].map(q => [...q.slice(0, 4), q[4] + UP]).concat([[c - 2.5, c + 2.5, z1, 25.2, UP - .2]]),
  notes: source(742, '79/0007420000000/32') + ': church and priests\' house built as one body on the concrete footings left by the war, registered area 525 m2. Plan 21 x 26.5 m from the regional map. The stepped front, spires, seven bays, side porch, long roof plane and steps follow the official photographs. Heights are read off those photographs with the doors as scale, the rear, the windows of the low side and the 2 m bank under the church are estimated (the elevation data shows no step where the photographs show fifteen stairs).',
});
