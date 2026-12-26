// Punggak township office, Cheongdo (1930s): a long timber hall in cream weatherboards under a red metal roof, a brown gable on two
// square posts over the entrance, stepped slat lights high in the end gables and a survey benchmark in the yard.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { flagpole, letters } from '../../../lib/modern-kit.mjs';
import { sash, weatherboards } from '../works/parts-timber.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { cone, plaque } from '../modern-west/parts-yard.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { benchmark, eavePipe, slatLight } from './parts-fittings.mjs';
import { cutGable, gableField } from './parts-roofs.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(30), b = k.b, X = 9.7, Z = 5.7, FLOOR = .5, TOP = 3.7, HEAD = 3.02, CREAM = ['#d8ccb0', '#d2c5a7', '#dfd4bb', '#cbbd9e'], GREY = 0x8e958f, DARK = '#2f3437';
const EARTH = 0x7c6a4e, TIN = { ...COVER.tin, step: .42, rows: 2, round: .55, lo: '#a94e33', hi: '#c0643f', ridge: '#9a452d', under: '#8d8168', edge: '#4d4a42' };
const S = sides(-X, X, -Z, Z), K = { front: k.at(0, Z), back: k.at(0, -Z, Math.PI), right: k.at(X, 0, Math.PI / 2), left: k.at(-X, 0, -Math.PI / 2) };

/** Boarded wall: concrete foot, lapped boards, tall sashes under a grey frieze with small blocks. */
function wall(side, L, windows, doors = []) {
  const f = S[side], q = K[side], holes = [...windows, ...doors].map(o => [o.u - o.w / 2 - .1, o.u + o.w / 2 + .1, o.y - .08, o.y + o.h + .06]);
  weatherboards(q, -L, L, FLOOR, HEAD + .1, { row: .27, tones: CREAM, holes, board: 40 });
  bar(b, f, -L - .06, L + .06, -3.4, FLOOR - .06, 0, .06, 0x9c9d95); bar(b, f, -L - .08, L + .08, FLOOR - .06, FLOOR + .06, 0, .1, 0xcfc3a5);
  for (const o of windows) {
    sash(q, o.u - o.w / 2, o.u + o.w / 2, o.y, o.y + o.h, { leaves: o.leaves ?? 2, grid: [1, 3], bar: o.white ? '#e2e2dc' : '#54605f', frame: o.white ? '#e2e2dc' : DARK, lit: b.rng() < .3 });
  }
  bar(b, f, -L, L, HEAD + .1, TOP, 0, .05, GREY); bar(b, f, -L, L, HEAD + .1, HEAD + .19, 0, .1, shade(GREY, .8));
  for (let i = 0, n = Math.round(L / .3); i < n; i++) { const u = -L + (i + .5) * 2 * L / n; panel(b, f, u - .14, u + .14, HEAD + .28, HEAD + .46, .06, shade(0x596a78, .95 + (i % 2) * .15)); }
  for (const u of [-L, L]) bar(b, f, u - .07, u + .07, FLOOR, TOP, 0, .08, 0xd8ccb0);
}
const w = (u, o) => ({ u, w: 1.35, y: 1.15, h: 1.85, ...o });
wall('front', X, [...[-8.3, -6.2, -4.1], ...[4.1, 6.2, 8.3]].map(u => w(u)), [{ u: 0, w: 5.2, y: FLOOR, h: 2.6 }]);
wall('back', X, [-8.2, -6, -3.8, -1.6, .6, 2.8].map(u => w(u)), [{ u: 6.6, w: 2.1, y: FLOOR, h: 2.45 }]);
for (const s of ['left', 'right']) wall(s, Z, [-4.5, -2.3, -.1, 2.1, 4.3].map(u => w(u, { w: .95, leaves: 1, white: true })));

// ---- roof, brown gables with slat lights stepping up to the ridge ----
const main = cutGable(k, { X, Z, top: TOP, pitch: .43, over: .62, end: .45, cover: TIN, board: '#5a5648' });
for (const s of ['left', 'right']) {
  const f = S[s]; face(b, f, gableField(main.line, TOP), 0, EARTH);
  bar(b, f, -Z - .1, Z + .1, TOP - .08, TOP + .06, 0, .12, shade(EARTH, .75));
  slatLight(b, f, -.95, .95, TOP + 1.12, TOP + 1.52); for (const e of [-1, 1]) slatLight(b, f, e * 1.95 - .85, e * 1.95 + .85, TOP + .4, TOP + .8);
  bar(b, f, -.03, .03, TOP + .06, TOP + 1.0, 0, .05, shade(EARTH, .8));
}
for (const f of [S.front, S.back]) for (const u of [-X + .2, X - .2]) eavePipe(b, f, u, main.eave, .62, .1, 0xa9aba4);

// ---- entrance: gable with cut tip on two square posts ----
{
  const W = 2.7, D = 1.75, z = Z + D, f = sides(-W, W, -z, z).front, F = S.front, WHITE = 0xe3e0d6;
  const g = cutGable(k.at(0, z / 2, -Math.PI / 2), { X: z / 2, Z: W, top: TOP + .1, pitch: .62, over: .5, end: .4, cut: .45, hipPitch: 1.1, cover: TIN, board: '#77705c', ends: 'r', ridgeScale: .8 });
  face(b, f, gableField(g.line, TOP), 0, EARTH);
  slatLight(b, f, -.75, .75, TOP + .55, TOP + .95, { frame: 0x9a8f74 });
  bar(b, f, -W - .45, W + .45, TOP - .1, TOP + .12, -D, .34, 0x6d6652); bar(b, f, -W - .1, W + .1, TOP - .42, TOP - .1, -D, .06, 0xb8b2a0);
  addBox(b, -W - .1, W + .1, TOP - .44, TOP - .42, Z, z, 0x8c8572, 0, { bottom: true });
  for (const s of [-1, 1]) {
    const x = s * 1.75;
    addBox(b, x - .19, x + .19, FLOOR, TOP - .42, z - .42, z - .04, WHITE); addBox(b, x - .27, x + .27, FLOOR - .1, FLOOR + .3, z - .5, z + .04, shade(WHITE, .85)); addBox(b, x - .27, x + .27, TOP - .62, TOP - .42, z - .5, z + .04, shade(WHITE, .92));
    // Boarded walls of the lobby either side of the doors.
    for (let i = 0; i < 9; i++) bar(b, F, s < 0 ? -2.6 : 1.1, s < 0 ? -1.1 : 2.6, FLOOR + i * .29, FLOOR + i * .29 + .275, 0, .05, jitter(b, 0xd6caae, .05));
  }
  sash(K.front, -1.05, 1.05, FLOOR, 2.65, { leaves: 4, grid: [1, 3], bar: '#4d3a2c', frame: '#3f3128', panel: .22, lit: true });
  bar(b, F, -1.1, 1.1, 2.72, HEAD + .1, 0, .06, 0xcabd9f);
  // The public counter's board, as photographed.
  bar(b, f, -1.35, 1.35, 2.72, 3.2, -.3, -.2, 0x2c4a6a); letters(b, '민원봉사실', { y: 2.82, z: z - .2, h: .3, hex: '#eef0ee', depth: .02, weight: .13, track: .28 });
  steps(b, { u: 0, w: 4.4, edge: z + .15, y0: 0, y1: FLOOR, n: 3, tread: .34, hex: 0xa29d92 }); addBox(b, -W, W, -3.2, FLOOR, Z, z + .15, 0xa29d92);
  panel(b, (u, y, d) => [u, TOP - .46, Z + .9 - y], -.3, .3, -.3, .3, 0, 0xf0e6cc, 2);
}

// ---- side entrance of the rear front under its own small gable ----
{
  const u = 6.6, q = K.back.at(u, .55), f = (a, y, d) => S.back(u + a, y, d), r = cutGable(q.at(0, 0, -Math.PI / 2), { X: .55, Z: 1.2, top: 3.0, pitch: .62, over: .3, end: .22, cover: TIN, board: '#8b938e', ends: 'r', ridgeScale: .6 });
  face(b, (a, y, d) => f(a, y, 1.1 + d), gableField(r.line, 2.95), 0, 0xcfc6ae);
  for (const s of [-1, 1]) { bar(b, f, s * 1.12 - .09, s * 1.12 + .09, FLOOR, 3.02, .9, 1.08, 0xd9cfb6); bar(b, f, s * 1.12 - .05, s * 1.12 + .05, 2.86, 3.02, 0, .95, 0xb9b09a); }
  bar(b, f, -1.2, 1.2, 2.84, 3.04, .92, 1.1, 0xb9b09a);
  sash(K.back, u - .95, u + .95, FLOOR, 2.85, { leaves: 2, grid: [1, 2], bar: '#8d9695', frame: '#8d9695', lit: true });
  addBox(b, -u - 1.3, -u + 1.3, -3.2, FLOOR - .02, -Z - 1.2, -Z, 0x9f9b91); steps(b, { u: -u, w: 2.2, edge: -Z - 1.2, y0: 0, y1: FLOOR, n: 2, tread: .32, dir: 'z-', hex: 0xa29d92, cheek: false });
}

// ---- yard: benchmark, flag poles, clipped cedars, information stone ----
benchmark(b, 7.4, Z + 3.4);
for (const [i, x] of [-7.6, -6.6, -5.6].entries()) flagpole(b, x, Z + 3.2, i === 1 ? 8 : 7.2, null);
addBox(b, -8.2, -5, -1.4, .3, Z + 2.8, Z + 3.6, 0xa7a399);
for (const x of [-3.9, 3.9]) { addStrut(b, [x, -.5, Z + 1.7], [x, .7, Z + 1.7], .07, 0x5d4a3a); cone(b, x, Z + 1.7, .72, 2.3, .45, 0x4d6034); cone(b, x, Z + 1.7, .5, 1.6, 1.5, 0x57693a); }
plaque(b, 5.4, Z + 3.5);

const MAP = -2.9575;
await publish(k, {
  id: 'cheongdo-punggak-office', town: 'cheongdo', record: '79-0002560000000-37', name: '청도 구 풍각면사무소', en: 'Former Punggak Township Office',
  ...anchor([35.642145, 128.6178], MAP, [0, 0], MAP + Math.PI),
  footprint: [[-10.7, -7.1], [10.7, -7.1], [10.7, 9.6], [-10.7, 9.6]],
  coll: [[-X, X, -Z, Z, 6.3], [-2, -1.5, 7, 7.45, 4], [1.5, 2, 7, 7.45, 4], [-8.2, -5, Z + 2.8, Z + 3.6, .3]],
  documented: 'Timber township office of the 1930s with a long rectangular plan, one storey, 219.8 m2, and a survey benchmark in its yard, which is part of the registration. Outline and heading from the regional map.',
  estimated: 'the front to the south (the open yard), heights, the number of windows, which end the small rear entrance stands at, the place and shape of the benchmark, planting. The metal roof is the state of the photographs.',
});
