// Old Dongnae station (1934) on the former Donghae Nambu line: long gabled roof of flat green-grey tiles, a platform roof on posts
// with struts, one steep gable over each long side, a projecting office bay, cream render over a dado with dark boulders.
//   node scripts/regional-landmarks/heritage/stations/busan-old-dongnae-station.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';
import { door, sash } from '../modern-east/parts-openings.mjs';
import { plaque } from '../churches-east/parts-openings.mjs';
import { terrace } from '../churches-east/parts-yard.mjs';
import { boardedGable, crossGable, strutPost } from './parts-station.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 753, rough: .9 }), { PI } = Math, X = 12, ZF = 2.3, ZB = -5.1, ZR = (ZF + ZB) / 2, EAVE = 3.35, P = .84, RIDGE = EAVE + P * (ZF - ZR);
const CREAM = '#ecdcae', DADO = '#dcc07c', TRIM = '#c9b98e', WHITE = '#efece0', BARGE = '#9c6238', STONE = ['#4a4640', '#5b554b', '#3c3936'];
const TILE = { step: .5, rows: 7, round: .06, lo: '#59685f', hi: '#74847a', ridge: '#4b5a52', under: '#cdbf98', edge: '#8a5a38', rw: .24, rh: .16 };
const BAY = { x: 4.3, w: 2.25, z: 4.9 }, GAB = -3.5, FLOOR = .12;

terrace(k, [[-X - .4, ZB - .8], [-X - .4, 5.9], [X + .4, 5.9], [X + .4, ZB - .8]], FLOOR, { deep: 3.2, top: '#a59e90', side: '#8b8578', rim: '#b3ad9f' });
// Wall of the body in a frame: dado with boulders, sill band, battens; keep(u) leaves out battens at openings.
function face(f, u0, u1, top, openings = [], { boulders = 1.7 } = {}) {
  const q = (a, b, c, d, z, hex) => f.poly([[a, c, z], [b, c, z], [b, d, z], [a, d, z]], hex), free = (u, r) => openings.every(([a, w]) => Math.abs(u - a) > w / 2 + r);
  q(u0, u1, -1, 1, .012, DADO); q(u0, u1, 1, top, 0, CREAM); f.box(u0, u1, .98, 1.06, 0, .06, TRIM, { skip: 'nb' });
  range(Math.round((u1 - u0) * boulders), () => {
    const u = u0 + .25 + f.rng() * (u1 - u0 - .5), y = .25 + f.rng() * .6, r = .07 + f.rng() * .09; if (!openings.every(([a, w, lo]) => lo > .5 || Math.abs(u - a) > w / 2 + .3)) return;
    f.poly(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI, s = r * (.75 + f.rng() * .5); return [u + 1.25 * s * Math.cos(a), y + s * Math.sin(a), .026]; }), STONE[f.rng() * 3 | 0]);
  });
  const n = Math.round((u1 - u0) / 1.15); for (let i = 0; i <= n; i++) { const u = u0 + .04 + (u1 - u0 - .08) * i / n; if (free(u, .12)) f.box(u - .04, u + .04, 1.06, top, 0, .04, TRIM, { skip: 'nbt' }); }
}
const win = (f, u, w = .9, o = {}) => sash(f, u, 1.12, w, 1.5, { cols: 2, rows: 3, hex: WHITE, border: .09, ...o });

// ---- long front under the platform roof ----------------------------------------------------------------------------
{
  const f = k.at(0, ZF), W = [-10.9, -8.7, -6.9, -5.1, -.6, .7], open = [...W.map(u => [u, 1.1, 1]), [-2.9, 1.9, 0], [8.1, 1.05, 0], [10.6, 1.2, 1]];
  face(f, -X, X, EAVE + .1, open); W.forEach((u, i) => win(f, u, .95, { lit: i % 3 === 1, bars: i < 4 ? 5 : 0 }));
  door(f, -2.9, 1.9, 2.35, { y: FLOOR, hex: '#2f6a44', trim: '#7c5236', glaze: .55 }); door(f, 8.1, 1.05, 2.3, { y: FLOOR, n: 1, hex: '#75716a', trim: TRIM }); win(f, 10.6, 1.15, { lit: true });
  f.box(-7.95, -7.35, FLOOR, FLOOR + .45, .3, .75, '#6e4a34'); f.box(-10.2, -7.4, FLOOR + .42, FLOOR + .5, .15, .6, '#7d5a3e', { skip: '' }); f.box(-10.1, -9.7, FLOOR, FLOOR + .42, .2, .55, '#5a4130'); // bench
}
// ---- office bay -----------------------------------------------------------------------------------------------------------
{
  const { x, w, z } = BAY, f = k.at(x, z), top = EAVE + .05; face(f, -w, w, top, [[0, 2.9, 1]]);
  for (const u of [-.98, 0, .98]) sash(f, u, 1.12, .82, 1.62, { cols: 2, rows: 4, hex: WHITE, border: .08, rail: .72, lit: u === 0, bars: 4 });
  f.box(-1.6, 1.6, 2.86, 2.98, 0, .16, WHITE, { skip: 'n' }); boardedGable(k.at(x, z, 0, 0), w, top, top + w * 1.02, { hex: CREAM, strip: TRIM, step: .46 });
  for (const s of [-1, 1]) { const g = k.at(x + s * w, (ZF + z) / 2, s * PI / 2), h = (z - ZF) / 2; face(g, -h, h, top, [[0, .8, 1]]); win(g, 0, .75); }
}
// ---- town side ---------------------------------------------------------------------------------------------------------------
{
  const f = k.at(0, ZB, PI), W = [-10.6, -8.4, -6.1, -3.9, -1.3, 6.9, 8.9, 10.9], open = [...W.map(u => [u, 1.1, 1]), [3.5, 2.2, 0]];
  face(f, -X, X, EAVE + .1, open); W.forEach((u, i) => win(f, u, 1, { lit: i % 3 === 0 })); door(f, 3.5, 2.1, 2.35, { y: FLOOR, hex: '#5d4a3a', trim: '#7c5236', glaze: .4, lit: true });
  slope(f, [1.5, 2.75, 1.5], [5.5, 2.75, 1.5], [1.5, 3.3, .02], [5.5, 3.3, .02], TILE, { t: .1 }); for (const u of [1.75, 5.25]) f.beam([u, 2.1, .04], [u, 2.72, 1.3], .1, .12, '#4f3d2e');
}
// ---- gabled ends: rendered relief posts, blind openings, a small vent in the gable ----------------------------------------------------
for (const s of [-1, 1]) {
  const f = k.at(s * X, ZR, s * PI / 2), h = (ZF - ZB) / 2; face(f, -h, h, EAVE, s < 0 ? [[1.5, 1, 0]] : [[-1.8, 1.1, 0], [1.4, 1.1, 0]], { boulders: 1.2 });
  f.poly([[-h, EAVE, 0], [h, EAVE, 0], [0, RIDGE, 0]], CREAM); for (const u of [-2.4, -1.2, 0, 1.2, 2.4]) f.box(u - .04, u + .04, EAVE, RIDGE - P * Math.abs(u) - .1, 0, .04, TRIM, { skip: 'nbt' });
  f.box(-h, h, EAVE - .09, EAVE + .09, 0, .07, TRIM, { skip: 'n' }); f.box(-.3, .3, 5, 5.7, 0, .06, '#b9ab84', { skip: 'n' });
  if (s < 0) door(f, 1.5, 1, 2.35, { y: FLOOR, n: 1, hex: '#7b7468', trim: TRIM }); else for (const u of [-1.8, 1.4]) f.box(u - .5, u + .5, .3, 2.55, 0, .06, '#e2d09d', { skip: 'n' });
}
// ---- roofs ------------------------------------------------------------------------------------------------------------------------
const E = X + .5, yb = EAVE + .1 - P * .55, front = [ZF - .15, EAVE + .1 + P * .15], end = [5.75, 2.72], T = RIDGE + .1;
slope(k, [E, yb, ZB - .55], [-E, yb, ZB - .55], [E, T, ZR], [-E, T, ZR], TILE); slope(k, [-E, front[1], front[0]], [E, front[1], front[0]], [-E, T, ZR], [E, T, ZR], TILE);
const CAN = { ...TILE, rows: 5 }, bay0 = BAY.x - BAY.w - .1; // the platform roof ends at the bay, beyond it the eave is short
slope(k, [-E, end[1], end[0]], [bay0, end[1], end[0]], [-E, front[1], front[0]], [bay0, front[1], front[0]], CAN, { t: .1 });
slope(k, [BAY.x + BAY.w, yb, ZF + .55], [E, yb, ZF + .55], [BAY.x + BAY.w, front[1], front[0]], [E, front[1], front[0]], { ...TILE, rows: 1 }, { t: .1 });
k.beam([-E, T + .05, ZR], [E, T + .05, ZR], .26, .2, TILE.ridge, { ends: 'both', under: false }); for (const s of [-1, 1]) k.box(s * E - .1, s * E + .1, T, T + .34, ZR - .13, ZR + .13, TILE.ridge);
for (const s of [-1, 1]) { k.beam([s * E, T - .1, ZR], [s * E, front[1] - .1, front[0]], .07, .26, BARGE); k.beam([s * E, T - .1, ZR], [s * E, yb - .1, ZB - .55], .07, .26, BARGE); }
k.beam([-E, front[1] - .1, front[0]], [-E, end[1] - .08, end[0]], .07, .2, BARGE);
const toFront = y => ZF - .15 - (y - front[1]) / P, toBack = y => ZB + .15 + (y - front[1]) / P;
crossGable(k, { x: BAY.x, w: BAY.w, zf: BAY.z + .45, eave: EAVE + .12, ridge: EAVE + .12 + BAY.w * 1.02, depth: toFront, cover: TILE, barge: BARGE });
// Gable over the platform roof with the badge, and the one over the entrance on the town side.
const G = { w: 2.75, eave: EAVE + .35, ridge: RIDGE - .06 };
crossGable(k, { x: GAB, ...G, zf: ZF + .6, depth: toFront, cover: TILE, barge: BARGE, over: .25 });
{ const f = k.at(GAB, ZF + .18); boardedGable(f, G.w - .05, G.eave - .55, G.ridge - .1, { hex: WHITE, strip: '#d8d2bd' }); plaque(f, 0, 4.35, 1.5, .62, '#b4ab96', { d: .1, rim: '#8f8774' }); f.poly(Array.from({ length: 8 }, (_, i) => [.42 * Math.cos(i / 8 * 2 * PI), 5.12 + .34 * Math.sin(i / 8 * 2 * PI), .06]), '#a39a86'); }
{ const f = k.at(0, 0, PI), depth = y => toBack(y) * -1; crossGable(f, { x: -GAB, w: 3, eave: EAVE + .12, ridge: RIDGE - .06, zf: -ZB + .5, depth, cover: TILE, barge: BARGE, over: .25 }); boardedGable(k.at(GAB, ZB, PI), 3, EAVE + .1, RIDGE - .1, { hex: WHITE, strip: '#d8d2bd' }); }
// ---- posts of the platform roof, eave beam, gutter pipe, foot of the bay ---------------------------------------------------------------------
for (const x of [-11.8, -8.4, -5, -1.6, 1.2]) strutPost(k, x, 5.25, FLOOR, 2.72, { back: .9 }); k.beam([-E, 2.68, 5.25], [bay0, 2.68, 5.25], .14, .18, '#4a4038', { ends: 'both' });
k.box(X + .05, X + .15, FLOOR, EAVE - .3, ZF - .2, ZF - .1, '#6e6a60', { skip: 'bt' });

await publish(k, {
  id: 'busan-old-dongnae-station', name: '부산 구 동래역사', en: 'Old Dongnae Station', gu: '부산 동래구', enGu: 'Dongnae-gu, Busan', lat: 35.197803, lon: 129.090035, ry: -.2935,
  yard: { level: 5.8, outline: [[-12.4, -5.9], [12.4, -5.9], [12.4, 6], [-12.4, 6]], edge: 5, reach: 16 },
  footprint: [[-12.6, -6.2], [12.6, -6.2], [12.6, 6], [-12.6, 6]],
  coll: [block(X, (ZF - ZB) / 2, 5, 0, ZR), block(BAY.w, (BAY.z - ZF) / 2, 5, BAY.x, (BAY.z + ZF) / 2), [-X - .4, X + .4, ZB - .8, 5.9, FLOOR]],
  code: '79/0007530000000/21',
  documented: 'station of 1934, the first one finished on the Donghae Nambu line, 269 m2. The long gabled roof with a steep gable on each long side, the platform roof on posts with struts, the projecting office bay, the cream walls over a band with dark boulders and the green doors follow the official photographs.',
  estimated: 'plan of 25 x 11 m and heading come from the mapped outline, the side of the platform from the railway viaduct behind it; heights, roof pitch, the windows of the town side and of the far end, which the photographs show only from above or not at all, are read by eye. The badge on the gable is a plain plate.',
});
