// Old Hagosari station (1966) on the Yeongdong line, built by the villagers themselves: an L shaped hut of 36 m2 with lapped
// white boards on a concrete sill, a sheet roof on open rafters, blue door and windows, between the track and a boulder bank.
//   node scripts/regional-landmarks/heritage/stations/samcheok-hagosari-station.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { weatherboards } from '../works/parts-timber.mjs';
import { leaves, plaque } from '../churches-east/parts-openings.mjs';
import { boulders, terrace } from '../churches-east/parts-yard.mjs';
import { slatFence } from './parts-station.mjs';
import { willow } from './parts-willow.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 336, rough: .94 }), { PI, abs, max, min } = Math;
// Body X x Z (half sizes); the rear part is wider by W towards +x, under the same slope drawn further down.
const X = 1.8, Z = 4.2, W = 1.05, ZW = -.3, FL = .34, RIDGE = 3.72, P = .45, OVER = .45, END = .5, under = x => RIDGE - .16 - P * abs(x);
const WHITE = ['#c9c5b8', '#b8b3a4', '#d4d0c4', '#a19c8f', '#c4c0b3', '#aea999'], TRIM = '#e4e1d7', BLUE = '#2f5f78', SILL = '#d5d0c1';
const SHEET = { step: .72, rows: 2, round: .12, lo: '#c4c8c9', hi: '#d9dcdc', ridge: '#aeb4b6', under: '#b9b19f', edge: '#4b4740', rw: .3, rh: .07 };

// ---- sill, dark core, boarded walls ------------------------------------------------------------------------------------
for (const [x0, x1, z0, z1] of [[-X, X, -Z, Z], [X, X + W, -Z, ZW]]) { k.box(x0 - .1, x1 + .1, -2.6, FL, z0 - .1, z1 + .1, SILL, { low: .8 }); k.box(x0 + .02, x1 - .02, FL, under(x1 > X ? x1 : X), z0 + .02, z1 - .02, '#8d897d', { skip: 'bt' }); }
const boards = (f, u0, u1, top, o = {}) => { weatherboards(f, u0, u1, FL, top, { row: .165, tones: WHITE, board: 2.9, ...o }); };
const post = (f, u, top) => f.box(u - .06, u + .06, FL, top, 0, .075, TRIM, { skip: 'nbt' });
const pane = (f, u, y, w, h, o = {}) => { sash(f, u, y, w, h, { cols: 2, rows: 2, hex: BLUE, border: .07, depth: .1, rail: 0, sill: TRIM, ...o }); };
const hole = (u, y, w, h) => [u - w / 2 - .06, u + w / 2 + .06, y - .06, y + h + .06];
const rake = (lo, hi, m = 1) => y => { const r = (RIDGE - .2 - y) / P; return m > 0 ? [max(lo, -r), min(hi, r)] : [max(-hi, -r), min(-lo, r)]; };
{ // south gable with the door
  const f = k.at(0, Z); f.poly([[-X, FL, .008], [X, FL, .008], [X, under(X), .008], [0, under(0), .008], [-X, under(X), .008]], '#8d897d');
  boards(f, -X, X, RIDGE - .22, { span: rake(-X, X), holes: [[-.53, .53, FL, 2.46]] }); for (const s of [-1, 1]) post(f, s * (X - .06), under(X) + .02);
  leaves(f, 0, FL, .92, 2.05, { d: -.03, n: 1, hex: BLUE, panels: [[.05, .2, 'panel'], [.24, .5, 'panel'], [.56, .93, 'glass']], handle: '#c8c4b4', stile: .13 });
  for (const s of [-1, 1]) f.box(s * .5 - .05, s * .5 + .05, FL, 2.46, 0, .09, BLUE, { skip: 'nb' }); f.box(-.55, .55, 2.39, 2.48, 0, .09, BLUE, { skip: 'n' });
  f.box(-.95, .95, 2.56, 2.62, 0, .5, '#c9c5b8', { skip: 'n' }); f.box(-.95, .95, 2.62, 2.65, 0, .53, '#6d675c', { skip: 'n' }); plaque(f, .95, 1.02, .34, .24, '#7a5c3a', { d: .06, rim: '#5d4630' });
  k.box(-.75, .75, -1.5, .16, Z + .1, Z + .75, '#b5b0a2');
}
{ // blank north gable, wider on the side of the rear part
  const f = k.at(0, -Z, PI); f.poly([[-X - W, FL, .008], [X, FL, .008], [X, under(X), .008], [0, under(0), .008], [-X - W, under(X + W), .008]], '#8d897d');
  boards(f, -X - W, X, RIDGE - .22, { span: rake(-X, X + W, -1) }); post(f, X - .06, under(X)); post(f, -X - W + .06, under(X + W));
}
{ // side of the track: ticket window, two more
  const f = k.at(-X, 0, -PI / 2), H = [hole(-2.9, 1.25, .8, .95), hole(-.2, 1.2, .95, 1), hole(2.2, 1.2, .95, 1)]; boards(f, -Z, Z, under(X), { holes: H });
  pane(f, -2.9, 1.25, .8, .95); pane(f, -.2, 1.2, .95, 1, { lit: true }); pane(f, 2.2, 1.2, .95, 1); for (const s of [-1, 1]) post(f, s * (Z - .06), under(X));
}
{ // valley side: front part, step in the wall, rear part under the low eave
  const f = k.at(X, 0, PI / 2), H = [hole(-2.2, 1.2, 1, 1)]; boards(f, -Z, -ZW, under(X), { holes: H }); pane(f, -2.2, 1.2, 1, 1, { lit: true }); post(f, -Z + .06, under(X));
  const g = k.at(X + W, 0, PI / 2), G = [hole(.95, 1.35, .75, .7), hole(3, 1.5, .5, .5)]; boards(g, -ZW, Z, under(X + W), { holes: G }); pane(g, .95, 1.35, .75, .7); pane(g, 3, 1.5, .5, .5); post(g, -ZW + .06, under(X + W)); post(g, Z - .06, under(X + W));
  const s = k.at(0, ZW); s.poly([[X, FL, .008], [X + W, FL, .008], [X + W, under(X + W), .008], [X, under(X), .008]], '#8d897d'); boards(s, X, X + W, under(X), { span: rake(X, X + W) });
}
// ---- roof: two slopes, the right one drawn down over the rear part; rafter ends, purlin ends, white barge boards --------------------------
const y = x => RIDGE - P * x, e = X + OVER, r = X + W + .38, z1 = Z + END, z0 = -Z - END;
slope(k, [-e, y(e), z0], [-e, y(e), z1], [0, RIDGE, z0], [0, RIDGE, z1], SHEET, { t: .07 }); slope(k, [e, y(e), z1], [e, y(e), z0], [0, RIDGE, z1], [0, RIDGE, z0], SHEET, { t: .07 });
slope(k, [r, y(r), ZW + .3], [r, y(r), z0], [e, y(e), ZW + .3], [e, y(e), z0], { ...SHEET, rows: 1 }, { t: .07 }); k.beam([0, RIDGE + .02, z0], [0, RIDGE + .02, z1], .34, .06, SHEET.ridge, { ends: 'both' });
for (const [s, z, q] of [[-1, z1, e], [1, z1, e], [-1, z0, e], [1, z0, r], [1, ZW + .3, r]]) k.beam([z === ZW + .3 ? e : 0, y(z === ZW + .3 ? e : 0) - .16, z - .03 * Math.sign(z)], [s * q, y(q) - .16, z - .03 * Math.sign(z)], .05, .17, TRIM, { ends: 'both' });
for (const z of [Z + .24, -Z - .24]) for (const x of [-X, 0, X]) k.box(x - .07, x + .07, under(x) - .14, under(x) + .02, z - .24, z + .24, '#d9d5c8', { skip: '' });
range(12, i => { const z = -Z + .1 + i * (2 * Z - .2) / 11, wide = z < ZW; for (const [s, a, b] of [[-1, X, e], [1, wide ? X + W : X, wide ? r : e]]) k.beam([s * (a - .02), y(a) - .15, z], [s * (b - .04), y(b - .04) - .15, z], .07, .11, '#cfcabc', { top: false }); });
// ---- platform strip with the green fence, white pickets over the boulder bank, lamp post, willow -------------------------------------------------
terrace(k, [[-2.75, -9], [-2.75, 7.1], [4.3, 7.1], [4.3, -9]], .02, { deep: 2.6, top: '#8b8566', side: '#7b7565', rim: '#918b6d' });
k.box(-2.7, -X - .1, 0, .06, -8.8, 7, '#a8a294', { skip: 'b' }); k.box(-X - .1, 1.7, 0, .05, Z + .7, 7, '#a19b8a', { skip: 'b' });
slatFence(k, [[-2.6, 7.1], [-2.6, -8.9]], .06, { h: 1.35, step: .17, w: .1, hex: '#79d64f', post: 2.4, point: 0 }); slatFence(k, [[3.75, 7.1], [3.75, -8.9]], .02, { h: .95, step: .2, w: .11, hex: '#ecebe4', post: 2.2 });
boulders(k, [[4.3, 7.1, -.42], [4.3, 0, -.42], [4.3, -9, -.42]], { h: .5, size: .62, tones: ['#6f675c', '#5e574d', '#7d7467', '#514b43'] });
k.cyl(-2.1, 6.9, -1, 4.6, .06, .045, 6, '#e6e6e0'); k.beam([-2.1, 4.55, 6.9], [-1.25, 4.8, 6.9], .06, .06, '#d8d8d2'); k.box(-1.6, -1.05, 4.72, 4.84, 6.8, 7, '#d8d8d2', { skip: '' }); k.poly([[-1.58, 4.715, 6.82], [-1.07, 4.715, 6.82], [-1.07, 4.715, 6.98], [-1.58, 4.715, 6.98]], '#efe6c4', 2);
willow(k, 6.6, 14, 0, 10.5, 4.4);

await publish(k, {
  id: 'samcheok-hagosari-station', name: '삼척 구 하고사리역사', en: 'Old Hagosari Station', gu: '삼척', enGu: 'Samcheok', lat: 37.279735, lon: 129.062642, ry: -.159, town: false, near: 1200,
  footprint: [[-2.75, -9], [5.2, -9], [5.2, 9], [-2.75, 9]],
  coll: [block(X + .1, Z + .1, 3), [X, X + W + .1, -Z - .1, ZW, 2.4], [-2.7, -2.5, -8.9, 7.1, 1.4], [3.65, 3.85, -8.9, 7.1, 1], [-2.75, 4.3, -9, 7.1, .05], block(.4, .4, 4, 6.6, 14)],
  code: '79/0003360000000/32',
  documented: 'one storey, 36 m2, timber frame with a gabled roof and boarded walls, built by the villagers in 1966, a halt of the Yeongdong line from 1967. The lapped white boards, blue door and windows, the low roof over the wider rear part, the green fence along the track, the white pickets over the boulder bank and the willow follow the official photographs.',
  estimated: 'the map has no outline, so the plan (3.6 m wide, 8.4 m long, rear part 1 m wider) is laid out from the area and the photographs; heading and place come from the mapped track, 4.7 m from its axis. The slope below the bank is flat in the elevation data, so only its top row of boulders shows. Heights, the exact window spacing and the place of the willow are read by eye. The ceiling of the waiting room is not modelled.',
});
