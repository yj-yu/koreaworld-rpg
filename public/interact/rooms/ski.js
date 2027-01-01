// The house at the foot of a ski resort: ticket desk, rental counter with boots, skis and boards behind it, registration kiosks, lockers and
// boot benches, and a self-service food court. The order of the desks follows what resorts write about it: buy the lift and rental ticket at
// the ticket office, register height and shoe size, take the gear at the rental counter and hand it back at the same counter
// (sonohotelsresorts.com/skiboard/info, yongpyong.co.kr ski and board rental guide, December 2026).
//   ESTIMATES: the plan, the number of desks, racks, lockers and tables, every colour and all furniture. No resort was surveyed and none is
//   copied; there are no marks of real makers. Three fit-outs, chosen by the name of the resort.
import { createKit, ramp } from '../room-kit.js';
import * as A from '../room-goods.js';
import { local, partition, skirting, door, stool, monitor, keyboard, cardReader, papers, pens, tv, tvArt, clock, clockArt, extinguisher, plant, textPoster, nameSign, CHROME, DARK } from '../room-parts.js';
import { lockers, lockerArt } from '../gym-parts.js';
import { cassette } from './shop-bits.js';
import * as B from './dine-bits.js';
const { PI, sin, cos, min, max, floor, abs, round } = Math, NONE = { cast: false }, FLAT = { cast: false, bevel: 0 };
const words = A.words;

// timber lodge, bright modern hall, an older house with stone tiles
const LOOK = [
  { floor: ['rubber', '#565a5f'], wall: ['panel', '#a88d70'], ceil: ['panel', '#a08b74'], beam: '#66503c', wood: '#ad9070', dark: '#54412f', top: '#d9cdb8', accent: '#a5392b', tile: '#8f877b', frame: '#3b2c21', chair: 'wood', seat: '#a3794f' },
  { floor: ['rubber', '#60656b'], wall: ['paint', '#dfe2e2'], ceil: ['paint', '#c9cdcf'], beam: '#e4e6e6', wood: '#c9ae8a', dark: '#38434e', top: '#eceeed', accent: '#1f6fa3', tile: '#a5a9aa', frame: '#33393f', chair: 'padded', seat: '#2f5a78' },
  { floor: ['rubber', '#575a58'], wall: ['paint', '#d8cfbc'], ceil: ['acoustic', '#ebe8e0'], beam: '#8a6646', wood: '#b9946a', dark: '#4e5a4c', top: '#ddd5c6', accent: '#3d7052', tile: '#9a9184', frame: '#4a3a2c', chair: 'wood', seat: '#96704a' },
];
const SHELL = ['#c8ccd0', '#2e3338', '#8f2f2a', '#2b5b86', '#d9d6cc'], GRADE = { 초급: '#2f9a55', 중급: '#2a6fbb', 상급: '#c23a2e', 최상급: '#23262a' };

export function ski({ THREE, name, fit, opt, menu }) {
  const W = 22, D = 15, H = 4.2, low = opt.low, site = opt.shop?.ski || {}, hrs = site.hours || { a: '8:30', b: '16:30', c: '18:00', d: '22:00' }, S = LOOK[/용평|하이원|무주|알펜시아/.test(name) ? 0 : /곤지암|휘닉스|비발디|오크/.test(name) ? 1 : fit.seed % 3];
  const K = createKit(THREE, { W, D, H, low, seed: fit.seed, hour: opt.hour, grid: low ? .9 : .7, wide: low ? .9 : .6, floor: S.floor, wall: S.wall, ceil: S.ceil, level: 1.14, bounceTint: '#fff6ea' });
  const { box, glow, print, tube, rnd } = K, solid = [], seats = [], seatTables = [], bench = new Set(), spare = new Set(), cast = [];
  const C = (x, y, w = 1, h = 1) => [x, y, w, h], c = { runs: C(0, 2, 4, 2), price: C(4, 2, 2, 2), rent: C(6, 2, 2, 2), menu: C(0, 4, 3, 1.5), ticket: C(3, 4, 2, .5), rental: C(3, 4.5, 2, .5), food: C(3, 5, 2, .5), lock: C(5, 4, 2, .5), back: C(5, 4.5, 2, .5), aid: C(5, 5, 1, .5), exit: C(6, 5, 1, .5), kiosk: C(7, 4, 1, 1.5), name: C(0, 5.5, 4, .5), locker: C(4, 5.5, 2, 1), screen: C(6, 5.5), clock: C(7, 5.5), tv: C(0, 6, 2, 1), helmet: C(2, 6, 1, 1.5), manner: C(3, 6, 1, 1.5), top: C(4, 6.5, 2, 1), ski: [C(6, 6.5, .5, 1.5), C(6.5, 6.5, .5, 1.5)], deck: [C(7, 6.5, .5, 1.5), C(7.5, 6.5, .5, 1.5)], vend: [C(0, 7, .5, 1), C(.5, 7, .5, 1)], sizes: C(1, 7, 1, .25), nums: C(1, 7.25, 1, .25), soup: C(1, 7.5, .5, .5), lane: C(1.5, 7.5, .5, .5), dish: [0, 1, 2, 3].map(i => C(4 + i / 2, 7.5, .5, .5)) };
  K.front({ dw: 2.4, dh: 2.35, sill: .3, head: 3.1, frame: S.frame, tag: S.chair === 'wood' ? 'wood' : 'metal' }); skirting(K, '#4a4846', .14);

  // ---- floor: tiles where people eat, coarse mats inside the door
  box(7.62, .004, .02, 6.72, .008, 8.8, S.tile, 'tile', FLAT); box(7.62, .004, 5.9, 6.72, .008, 3.1, S.tile, 'tile', FLAT);
  box(0, .006, 5.3, 3.4, .012, 3.6, '#2d2f32', 'mesh', FLAT); for (const x of [-1.72, 1.72]) box(x, .008, 5.3, .05, .016, 3.6, '#8a8e92', 'metal', FLAT);

  // ---- posts, beams, ducts and lamps
  for (const x of [-4.2, 4.2]) for (const z of [-1.9, 3.2]) { box(x, H / 2, z, .3, H, .3, S.beam, 'wood', { bevel: .015 }); box(x, .12, z, .36, .24, .36, '#3b3d40', 'metal', NONE); for (const s of [-1, 1]) tube([[x + s * .14, H - 1, z], [x + s * .95, H - .3, z]], .07, S.beam, 'wood', 6); solid.push([x - .18, z - .18, x + .18, z + .18]); }
  for (const z of [-4.4, -1.9, .65, 3.2, 5.8]) box(0, H - .17, z, W - .04, .3, .2, S.beam, 'wood', { cast: false, bevel: .012 });
  for (const x of [-5.6, 5.7]) { const P = []; for (let i = 0; i < 13; i++) { const q = i * 14.6 / 13; P.push([.2, q], [.212, q + .02], [.2, q + .04]); } P.push([.2, 14.6]); K.lathe(x, H - .55, -7.4, P, '#c3c8ca', 'plastic', { dir: 'z', seg: low ? 10 : 16 }); } for (const x of [-5.6, 5.7]) for (const z of [-3.2, 1.9, 4.5]) box(x, H - .77, z, .5, .05, .22, '#8f9599', 'mesh', FLAT);
  const lamp = (x, z, y = 3.35, power = 1.5) => { box(x, y + .035, z, .1, .05, 1.9, '#2b2e31', 'metal', NONE); glow(x, y, z, .075, .02, 1.84, '#fff6e4', power); for (const e of [-.8, .8]) tube([[x, y + .05, z + e], [x, H, z + e]], .003, '#2b2e31', 'plastic', 3); };
  for (const x of [-9.2, -2.2, 2.2, 7.1, 9.9]) for (const z of [-2.9, 1.9, 5.3]) lamp(x, z); lamp(-6.2, .4); lamp(-6.6, 5.3); for (const x of [-9.4, -5.6, 0, 7.8]) lamp(x, -6.4, 3.1, 1.9);
  for (const [x, z] of [[0, .7], [-8, 4.4], [7.8, 3.4]]) cassette({ ...K, H: H - .02 }, x, z);

  // ---- a counter with a boarded front. L stands on the middle of its customer side, which looks along +b
  const desk = (L, w, d, h = 1.04, foot = '#2b2d30') => {
    L.box(0, h / 2, -d / 2, w, h - .04, d - .1, S.dark, 'wood2'); L.box(0, .07, -.03, w, .14, .05, foot, 'metal', NONE); const n = round(w / (low ? .34 : .2)); for (let i = 0; i < n; i++) L.box((i + .5) * w / n - w / 2, h / 2 + .05, -.032, w / n - .02, h - .2, .03, S.wood, 'wood', { ...FLAT, open: 'Z' });
    B.board(L, 0, h + .02, -d / 2 + .02, w + .02, .045, d + .06, S.top, 'stone', { r: .02 }); L.glow(0, h - .06, .004, w - .1, .012, .008, '#ffe3b4', 0);
  };
  // screens over a desk: [cell, middle, width, height]
  const above = (L, y, list) => { for (const [cell, a, w, h] of list) { L.box(a, y, -.05, w + .05, h + .05, .06, '#1b1d20', 'plastic', NONE); L.print(a, y, -.018, w, h, cell, { lit: true, col: '#d6d8d8' }); for (const s of [-1, 1]) L.tube([[a + s * w * .36, y + h / 2, -.05], [a + s * w * .36, H, -.05]], .012, '#2b2e31', 'metal', 5); } };
  const place = (L, a, b = -.55) => { monitor(L, a - .1, 1.06, b, c.screen, { ry: PI, w: .46, h: .28 }); keyboard(L, a - .1, 1.06, b - .24, PI); L.box(a + .38, 1.115, b + .06, .14, .11, .17, '#33373b', 'plastic', NONE); L.box(a + .38, 1.175, b + .06, .08, .012, .03, '#f6f4ec', 'paper', FLAT); cardReader(L, a + .36, 1.06, -.13, 0); };

  // ---- tickets, in the middle of the back
  const TZ = -5.1, T = local(K, 0, TZ, 0); desk(T, 8.36, .75); solid.push([-4.2, TZ - .75, 4.2, TZ]); for (const x of [-4.2, 4.2]) partition(K, solid, 'z', x, -7.5, TZ + (x > 0 ? .7 : 0), { y1: 2.7, col: S.wall[1], cap: S.beam });
  const WINDOWS = [-2.7, 0, 2.7]; for (const a of WINDOWS) { place(T, a); T.glass(a - .02, 1.36, -.2, 1.0, .5); for (const s of [-.52, .48]) T.box(a + s, 1.34, -.2, .02, .56, .03, CHROME, 'chrome', NONE); T.box(a + .78, 1.12, -.14, .18, .13, .1, '#eef0f0', 'plastic', NONE); papers(T, a + .8, 1.06, -.36, { n: 3, w: .1, d: .21 }); } pens(T, 1.35, 1.065, -.2); pens(T, -1.35, 1.065, -.2);
  above(T, 2.62, [[c.price, -2.75, 1.3, 1.3], [c.runs, 0, 2.6, 1.3], [c.helmet, 2.42, .86, 1.29], [c.manner, 3.42, .86, 1.29]]); T.box(0, 3.62, -.05, 3.2, .44, .08, S.dark, 'wood2', NONE); T.print(0, 3.62, -.008, 1.7, .42, c.ticket, { lit: true, col: '#e2e2de' });
  box(-2.6, .5, -7.27, 2.8, 1, .42, S.wood, 'wood2'); box(2.6, .5, -7.27, 2.8, 1, .42, S.wood, 'wood2'); for (let i = 0; i < 7; i++) box(-3.7 + i * .36, 1.13, -7.3, .3, .25, .26, ['#d9dde0', S.accent, '#8b9298'][i % 3], 'plastic', NONE);
  { const L = local(K, 0, -7.49, 0); door(L, { col: S.wood, frame: S.dark }); }
  cast.push({ x: -2.8, z: -6.42, yaw: 0, m: 'staff', top: S.accent, y0: 0, role: 'ski-desk' }, { x: 2.6, z: -6.42, yaw: 0, m: 'staff', top: S.accent, y0: 0, role: 'ski-desk' });
  // belts that keep the lines apart
  for (const x of [-1.35, 1.35]) { for (const z of [-4.35, -3.55, -2.75]) { K.lathe(x, 0, z, [[.16, 0], [.165, .015], [.03, .035], [.022, .05], [.022, .92], [.034, .93], [.034, .98]], '#3a3d41', 'metal', { seg: 12 }); } for (const z of [-3.95, -3.15]) box(x, .92, z, .006, .05, .76, S.accent, 'cloth', FLAT); solid.push([x - .06, -4.4, x + .06, -2.7]); }

  // ---- rental along the left side: the counter, a person's width of floor for the staff, then boots, skis, boards and helmets
  const RX = -6.85, R = local(K, RX, -2.3, PI / 2); desk(R, 10.36, .75); solid.push([RX - .75, -7.5, RX, 2.9]); partition(K, solid, 'x', 2.9, -11, RX, { y1: 2.7, col: S.wall[1], cap: S.beam });
  const RENT = [1.4, -.2, -1.8, -3.4], BACK = -6.1; for (const z of [.6, -2.6]) place(R, -2.3 - z); place(R, -2.3 - BACK + .9);
  // rubber mats on the counter where boots are tried and bindings are set
  for (const z of RENT) R.box(-2.3 - z, 1.075, -.36, .9, .01, .5, '#33363a', 'mesh', FLAT); R.box(-2.3 - BACK - .5, 1.075, -.36, 1.2, .01, .5, '#33363a', 'mesh', FLAT);
  above(R, 2.62, [[c.rent, 1.4, 1.3, 1.3]]); for (const [cell, a] of [[c.rental, -1.6], [c.back, 3.75]]) { R.box(a, 2.75, -.05, 1.9, .5, .07, S.dark, 'wood2', NONE); R.print(a, 2.75, -.012, 1.76, .44, cell, { lit: true, col: '#e2e2de' }); for (const s of [-.8, .8]) R.tube([[a + s, 3, -.05], [a + s, H, -.05]], .01, '#2b2e31', 'metal', 5); }
  cast.push({ x: -8.05, z: .9, yaw: PI / 2, m: 'staff', top: S.accent, y0: 0, role: 'ski-rent' }, { x: -8.05, z: -2.4, yaw: PI / 2, m: 'staff', top: S.accent, y0: 0, role: 'ski-rent' }, { x: -8.05, z: -5.6, yaw: PI / 2, m: 'staff', top: S.accent, y0: 0, role: 'ski-rent' });

  // a hard boot, 31 cm long: the shell, the cuff that leans forward, buckles over the instep. near: seen from close by
  const boot = (L, a, y, b, col, near) => {
    B.slab(L, (p, q, s) => [a + p, y + q, b + s], .1, .3, near ? [[.004, 0], [0, .03], [.004, .07], [.03, .115], [.05, .125]] : [[0, 0], [.004, .07], [.05, .12]], col, 'gloss', { r: .044, k: near ? 2 : 1 });
    const seg = near ? 9 : 6; L.sheet((u, v) => { const t = -u * PI * 2, r = .05 + .006 * sin(v * 3) + (v > .9 ? .004 : 0); return [a + sin(t) * r, y + .085 + v * .235, b - .055 + v * .045 + cos(t) * r * 1.28]; }, seg, near ? 3 : 1, col, 'gloss'); L.sheet((u, v) => { const t = u * PI * 2; return [a + sin(t) * .054 * v, y + .318, b - .012 + cos(t) * .068 * v]; }, seg, 1, '#17191c', 'cloth');
    for (const [h, f] of near ? [[.1, .052], [.165, .046], [.235, .058]] : [[.19, .052]]) L.box(a, y + h, b + f - .012, .108, .014, .03, '#c9ced2', 'metal', FLAT);
  };
  const plate = (L, a, y0, b, long, wide, cell, lean = .06) => L.sheet((u, v) => { const t = v * 2 - 1, w = wide * (.86 + .14 * t * t) * (v > .94 ? Math.sqrt(max(0, 1 - ((v - .94) / .06) ** 2)) * .96 + .04 : 1); return [a + (u - .5) * w, y0 + v * long, b - lean * v + (v > .9 ? (v - .9) * .9 : 0) + .012 * sin(v * PI)]; }, 1, 9, '#ffffff', 'gloss', { cell, both: true, uv: (u, v) => [u, v] });
  // boots on five shelves, by size
  { const w = 5.6, L = local(K, -10.98, -4.5, PI / 2); L.box(0, 1.15, .02, w, 2.3, .03, S.dark, 'wood2', NONE); for (const a of [-w / 2, -w / 6, w / 6, w / 2]) L.box(a, 1.15, .22, .035, 2.3, .42, '#7d848a', 'metal'); for (let t = 0; t < 5; t++) { const y = .16 + t * .43; L.box(0, y - .012, .22, w, .022, .42, '#9aa1a6', 'metal', NONE); for (let j = 0; j < 3; j++) L.print((j - 1) * w / 3, y - .012, .434, w / 3 - .1, .045, [c.sizes[0], c.sizes[1], 1, .25]); const n = low ? 9 : 17; for (let i = 0; i < n; i++) if (rnd() > .13) { const a = (i + .5) * w / n - w / 2, col = SHELL[(floor(i / 3) + t) % 5]; for (const s of low ? [0] : [-.06, .06]) boot(L, a + s, y, .24, col, false); } }
    L.box(0, 2.42, .2, w, .22, .4, S.wood, 'wood2', NONE); solid.push([-11, -7.4, -10.5, -1.7]); }
  // skis and boards upright in a rack with a number under each
  { const L = local(K, -10.98, .55, PI / 2), w = 4.2; L.box(0, 1.1, .02, w, 2.2, .03, S.dark, 'wood2', NONE); L.box(0, .1, .24, w, .1, .44, '#5c6166', 'metal'); for (const y of [.62, 1.42]) L.box(0, y, .3, w, .05, .05, '#7d848a', 'metal', NONE); for (const a of [-w / 2, 0, w / 2]) L.box(a, 1, .24, .05, 1.9, .44, '#7d848a', 'metal', NONE); for (let j = 0; j < 3; j++) L.print((j - 1) * w / 3, .1, .466, w / 3 - .06, .07, c.nums);
    const n = low ? 12 : 21; for (let i = 0; i < n; i++) if (rnd() > .1) { const a = -w / 2 + .1 + (i + .5) * 2.6 / n, long = 1.45 + (i % 6) * .055, cell = c.ski[floor(i / 4) % 2]; for (const s of [0, .035]) plate(L, a, .15, .36 + s, long, .078, cell); L.box(a, .78, .425, .05, .035, .06, '#22252a', 'plastic', FLAT); L.box(a, 1.0, .415, .05, .03, .08, '#22252a', 'plastic', FLAT); }
    for (let i = 0; i < (low ? 4 : 6); i++) { const a = .72 + (i + .5) * 1.34 / (low ? 4 : 6); plate(L, a, .15, .4, 1.4 + (i % 3) * .05, .2, c.deck[i % 2]); for (const y of [.62, 1.06]) { L.box(a, y, .43, .15, .13, .05, '#1f2226', 'plastic', NONE); L.box(a, y + .02, .47, .12, .04, .03, '#44494f', 'plastic', FLAT); } } solid.push([-11, -1.6, -10.5, 2.85]); }
  // poles in two bins, helmets on a rail behind the counter
  for (const [q, z] of [[0, -1.25], [1, 2.5]]) { box(-9.55, .3, z, .5, .6, .3, '#4a4f54', 'metal', { open: 'y' }); for (let i = 0; i < (low ? 7 : 14); i++) { const x = -9.74 + (i % 7) * .063, zz = z - .07 + floor(i / 7) * .13, h = 1.05 + (i % 4) * .05; tube([[x, .05, zz], [x + .01, h, zz]], .008, ['#c9ced2', S.accent, '#2c3036'][(i + q) % 3], 'metal', 5); K.lathe(x + .01, h, zz, [[.012, 0], [.017, .02], [.015, .12], [.02, .13]], '#1c1e21', 'plastic', { seg: 6 }); } solid.push([-9.82, z - .17, -9.28, z + .17]); }
  const helmet = (L, a, y, b, col) => { L.lathe(a, y, b, [[.105, 0], [.118, .03], [.122, .08], [.1, .135], [.055, .163], [0, .17]], col, 'gloss', { seg: low ? 9 : 12, sq: 1.18, cap: false }); L.box(a, y + .015, b + .12, .19, .03, .05, '#1d2024', 'plastic', FLAT); L.box(a, y + .075, b + .146, .16, .012, .01, '#5a6066', 'metal', FLAT); };
  { const L = local(K, -9.0, 2.83, PI); L.box(0, 1.52, .16, 3.2, .025, .32, '#9aa1a6', 'metal', NONE); L.box(0, 1.92, .16, 3.2, .025, .32, '#9aa1a6', 'metal', NONE); for (const a of [-1.5, 0, 1.5]) L.box(a, 1.68, .02, .04, .8, .04, '#7d848a', 'metal', NONE); for (let i = 0; i < (low ? 12 : 22); i++) helmet(L, -1.42 + (i % 11) * .284, i < 11 ? 1.535 : 1.935, .16, SHELL[(i * 3 + floor(i / 5)) % 5]); }
  // some gear waiting on the counter, a pair of boots on the bench beside it
  for (const [z, col] of [[1.4, SHELL[1]], [-3.4, SHELL[3]]]) for (const s of [-.07, .07]) boot(R, -2.3 - z + s, 1.082, -.36, col, true); for (const s of [0, .035]) { const cell = c.ski[1]; box(RX - .3 - s * 2.4, 1.1, -6.55, .075, .014, 1.55, '#fff', 'gloss', { ...FLAT, cell, on: 'y' }); }
  { const L = local(K, -5.5, -7.49, 0); door(L, { col: '#d9dcdc', tag: 'gloss', frame: S.dark, sign: c.aid }); extinguisher(local(K, -4.6, -7.2, 0), 0, 0); }

  // ---- registration: height, weight and shoe size go into one of three standing screens
  for (const z of [-.95, .1, 1.15]) B.kiosk(local(K, -3.85, z, PI / 2), c.kiosk); solid.push([-4.1, -1.25, -3.6, 1.45]); cast.push({ x: -3.2, z: 2.1, yaw: PI * .6, m: 'staff', top: S.accent, y0: 0, role: 'ski-guide' });

  // ---- lockers and benches at the left of the door
  { const L = local(K, -8.95, 3.18, 0), M = local(K, -10.76, 5.45, PI / 2), F = q => ({ ...q, print: (a, y, b, w, h, yaw, cell, o) => q.print(a, y, b, w, h, cell, o) }); lockers(F(L), 12, c.locker, '#8b9399', 1.9, 3); lockers(F(M), 12, c.locker, '#8b9399', 1.9, 3); solid.push([-10.8, 2.9, -7.1, 3.42], [-11, 3.6, -10.5, 7.3]); L.box(0, 2.3, -.1, 1.9, .5, .06, S.dark, 'wood2', NONE); L.print(0, 2.3, -.066, 1.76, .44, c.lock, { lit: true, col: '#e2e2de' }); }
  // a bench without a back, people sit on both long sides
  const longBench = (x, z, n, yaw) => {
    const L = local(K, x, z, yaw), w = n * .7; for (const b of [-.19, .19]) B.board(L, 0, .45, b, w, .045, .3, S.wood, 'wood', { r: .02 }); for (let i = 0, m = max(2, round(w / 1.4)) + 1; i < m; i++) { const a = -w / 2 + .15 + i * (w - .3) / (m - 1); for (const b of [-.24, .24]) L.box(a, .2, b, .05, .41, .05, '#3a3d41', 'metal', NONE); L.box(a, .385, 0, .05, .04, .62, '#3a3d41', 'metal', NONE); } L.box(0, .06, 0, w - .3, .025, .34, '#5c6166', 'metal', NONE);
    for (let i = 0; i < n; i++) if (i % 2) for (const s of [-.07, .07]) boot(L, (i - (n - 1) / 2) * .7 + s, .073, .02, SHELL[(i + n) % 5], !low);
    for (const f of [1, -1]) { let id = seats.length; for (let i = 0; i < n; i++) { const [p, q] = L.P((i - (n - 1) / 2) * .7, f * .2); if (i % 2 === 0) id = seats.length; bench.add(seats.length); if ((i >> 1) % 2 === (f > 0 ? 1 : 0)) spare.add(seats.length); seatTables.push(id); seats.push([p, q, Math.atan2(sin(yaw + (f > 0 ? 0 : PI)), cos(yaw + (f > 0 ? 0 : PI))), .45]); } } solid.push(L.area(-w / 2, -.34, w / 2, .34));
  };
  longBench(-7.9, 5.45, 5, 0); longBench(1.5, .6, 4, PI / 2);

  // ---- food court on the right: order and collect at one counter, sit where there is room
  const FX = 7.6, FZ = -4.4, Q = local(K, FX, FZ, 0), trim = S.dark; desk(Q, 6.76, .8, 1.02); solid.push([4.2, FZ - .8, 11, FZ], [4.2, -7.5, 11, -6.78]);
  above(Q, 2.62, [[c.menu, -1.0, 2.5, 1.25]]); c.dish.forEach((q, i) => above(Q, 2.62 + (i % 2 ? -.32 : .32), [[q, .72 + (i >> 1) * .66, .6, .6]])); Q.box(-.2, 3.62, -.05, 3.2, .44, .08, S.dark, 'wood2', NONE); Q.print(-.2, 3.62, -.008, 1.7, .42, c.food, { lit: true, col: '#e2e2de' });
  { const L = local(K, FX, -7.5, 0), steel = '#c4c9cd'; L.box(0, 1.35, .012, 6.7, 2.7, .02, '#e9ebe8', 'tile', NONE); L.box(0, .45, .36, 6.7, .84, .64, '#b9bec2', 'gloss'); B.board(L, 0, .9, .36, 6.74, .04, .72, '#d3d7da', 'gloss', { r: .015 }); for (let i = 0; i < 8; i++) { L.box(-2.95 + i * .84, .5, .686, .78, .62, .012, '#c9ced1', 'gloss', NONE); L.box(-2.95 + i * .84, .74, .7, .4, .02, .02, '#7d8387', 'gloss', FLAT); }
    // soup kettles, a fryer with baskets, a flat top, the hood over them
    for (const a of [-1.7, -1.1]) { L.lathe(a, .92, .36, [[.21, 0], [.22, .02], [.22, .3], [.23, .31], [.21, .31]], steel, 'gloss', { seg: 16, cap: false }); L.lathe(a, 1.2, .36, [[.21, 0], [.21, .001]], '#fff', 'gloss', { seg: 14, cell: c.soup }); }
    L.box(-.35, .98, .36, .7, .13, .56, '#aab0b4', 'gloss', NONE); L.box(-.35, 1.046, .36, .6, .004, .42, '#8a5a1c', 'gloss', FLAT); for (const a of [-.5, -.2]) { L.box(a, 1.08, .34, .2, .09, .32, '#8d9499', 'mesh', { ...FLAT, open: 'y' }); tube([[FX + a, 1.12, -7.0], [FX + a, 1.2, -6.76]], .01, '#2a2d30', 'plastic', 5); } L.box(.6, .97, .36, .9, .1, .58, '#54595d', 'gloss', NONE);
    L.box(-.5, 2.3, .5, 3.6, .42, .95, steel, 'gloss', NONE); L.box(-.5, 2.085, .5, 3.4, .012, .8, '#6d7377', 'mesh', FLAT); L.box(-.5, 3.2, .3, .6, 1.5, .5, steel, 'gloss', NONE);
    B.fridge(local(K, 10.4, -7.48, 0), c, [], { w: .9, h: 1.95, d: .62, col: '#c9ced2' }); for (let i = 0; i < 10; i++) L.lathe(1.35 + (i % 5) * .13, .922, .3 + floor(i / 5) * .16, [[.05, 0], [.06, .05], [.055, .05]], '#f2efe6', 'gloss', { seg: 8, cap: false }); }
  // on the counter: the till, a pile of trays, cutlery, cups, the tap for hot chocolate
  const cx = 5.9, till = { x: cx + .5, y: 1.045, z: FZ - .2, yaw: 0 }, counter = [cx, FZ + .48]; A.register(K, cx + .42, 1.045, FZ - .42, PI, c.screen); cardReader(Q, cx - FX - .1, 1.045, -.14, 0);
  for (let i = 0; i < (low ? 6 : 12); i++) B.board(Q, .3, 1.058 + i * .016, -.36, .42, .013, .31, i % 2 ? '#7a4a34' : '#86543c', 'plastic', { r: .03, k: 1 }); for (let i = 0; i < 3; i++) { Q.lathe(.85 + i * .13, 1.045, -.3, [[.045, 0], [.05, .13]], '#c9ced2', 'chrome', { seg: 9, cap: false }); for (let j = 0; j < 4; j++) Q.tube([[.83 + i * .13 + j * .012, 1.06, -.3], [.82 + i * .13 + j * .02, 1.24 + j * .008, -.3 + (j % 2) * .02]], .004, '#d9dde0', 'chrome', 4); }
  Q.box(1.75, 1.3, -.42, .34, .5, .4, '#2a2d31', 'plastic'); Q.print(1.75, 1.4, -.217, .28, .2, c.dish[3], { lit: true }); Q.box(1.75, 1.055, -.3, .3, .02, .26, '#7d8387', 'mesh', FLAT); for (let i = 0; i < 6; i++) Q.lathe(2.2 + (i % 3) * .1, 1.045, -.3 - floor(i / 3) * .12, [[.028, 0], [.038, .09]], '#f3efe6', 'paper', { seg: 9 }); Q.glass(2.75, 1.25, -.12, 1.1, .4); Q.box(2.75, 1.46, -.3, 1.14, .02, .4, CHROME, 'metal', NONE); for (let i = 0; i < 6; i++) { B.board(Q, 2.35 + i * .16, 1.075, -.32, .13, .03, .2, ['#d9a05a', '#e9d9b6', '#a8602c'][i % 3], '', { r: .03 }); }
  cast.push({ x: cx, z: FZ - 1.25, yaw: 0, m: 'staff', top: S.accent, y0: 0, role: 'staff' }, { x: 7.0, z: -6.42, yaw: PI, m: 'staff', top: '#f4f4f4', y0: 0, role: 'cook' });
  for (const z of [-.7, 2.0, 4.7]) for (const x of [6.35, 9.35]) {
    const L = local(K, x, z, 0), id = seats.length; B.table(L, { cell: c.top, top: '#ffffff', edge: trim, frame: S.frame, base: 'pedestal' }); B.board(L, .52, .82, .27, .1, .07, .1, '#e9e6df', 'plastic', { r: .014 }); L.lathe(.52, .75, -.27, [[.024, 0], [.026, .09], [.014, .11]], '#6f4a30', 'gloss', { seg: 8 }); solid.push([x - .7, z - .45, x + .7, z + .45]);
    for (const s of [-1, 1]) for (const u of [-.35, .35]) { const px = x + u, pz = z + s * .65, yaw = s > 0 ? PI : 0; seatTables.push(id); seats.push([px, pz, yaw, .47]); B.CHAIRS[S.chair](local(K, px, pz, yaw), .47, { col: S.seat, frame: S.chair === 'wood' ? S.dark : '#2c2e31' }); K.shadow(px - .17, .41, pz - .17, px + .17, .46, pz + .17); }
  }
  // a low screen with plants between the hall and the tables, the place for used trays, drinks machines
  { box(4.2, .5, .65, .3, 1, 4.7, S.wood, 'wood2'); box(4.2, 1.01, .65, .34, .04, 4.74, S.dark, 'wood', NONE); for (let i = 0; i < 4; i++) plant({ ...local(K, 4.2, -1.1 + i * 1.15, 0, .7), K }, 0, 0, { h: .82, kind: 1, r: .11 }); solid.push([4.03, -1.75, 4.37, 3.05]); }
  { const L = local(K, 4.42, 5.9, PI / 2); L.box(0, .55, .22, 1.3, 1.1, .44, S.wood, 'wood2'); B.board(L, 0, 1.13, .22, 1.34, .04, .48, S.top, 'stone', { r: .015 }); for (const a of [-.36, .3]) L.box(a, .8, .442, .4, .2, .006, '#1f2225', '', FLAT); for (let i = 0; i < 5; i++) B.board(L, -.35, 1.15 + i * .016, .22, .42, .013, .31, '#7a4a34', 'plastic', { r: .03, k: 1 }); solid.push([4.4, 5.2, 4.9, 6.6]); }
  for (const a of [0, 1]) { const L = local(K, 10.98, 6.9 - a * .98, -PI / 2); L.box(0, .92, .4, .94, 1.84, .76, a ? '#2f3e52' : '#8e2f2a', 'plastic'); L.print(0, 1.02, .782, .84, 1.5, c.vend[a], { lit: true, col: '#d2d6d8' }); L.box(0, .22, .785, .7, .14, .02, '#17191c', 'plastic', NONE); } solid.push([10.18, 5.4, 11, 7.45]);

  // ---- walls: television, clock, exit
  tv(local(K, 10.99, 2.0, -PI / 2), 0, 2.35, 1.7, c.tv); { const L = local(K, 0, 7.44, PI); L.box(0, 3.4, .03, .7, .24, .05, '#e6e8e6', 'plastic', NONE); L.print(0, 3.4, .0565, .66, .2, c.exit, { lit: true, col: '#dff5e6' }); } clock(local(K, 4.27, -5.6, PI / 2), 0, 2.35, c.clock, .19); clock(local(K, -10.98, 5.45, PI / 2), 0, 2.6, c.clock, .19);
  for (const [z, q] of [[-.9, c.manner], [.0, c.helmet]]) { const L = local(K, 10.99, z - 1.2, -PI / 2); L.box(0, 1.8, .01, .66, .96, .02, S.dark, 'wood', NONE); L.print(0, 1.8, .022, .6, .9, q); }
  plant(local(K, -4.6, 6.9, 0), 0, 0, { h: 1.6, r: .2 }); solid.push([-4.85, 6.65, -4.35, 7.2]);

  // ---- pictures
  const plain = name.replace(/\s*스키\s*하우스$/, ''), won = n => Number(n || 0).toLocaleString('ko-KR') + '원', items = (menu || []).map(q => [q[0], q[1]]), runs = (site.runs || []).slice(0, 12);
  const art = (at, r) => {
    const put = (q, f) => at(...q, f), fill = (g, w, h, col) => { g.fillStyle = col; g.fillRect(0, 0, w, h); };
    const table = (title, head, rows, note) => (g, w, h) => { fill(g, w, h, '#f4f6f5'); g.fillStyle = head; g.fillRect(0, 0, w, h * .17); words(g, title, w / 2, h * .09, w * .9, h * .1, '#fff'); rows.forEach(([a, b], i) => { const y = h * (.27 + i * .125); if (i % 2 === 0) { g.fillStyle = '#e4eaea'; g.fillRect(w * .03, y - h * .06, w * .94, h * .12); } words(g, a, w * .06, y, w * .56, h * .066, '#22292e', { align: 'left' }); if (b) words(g, b, w * .94, y, w * .36, h * .066, head, { align: 'right' }); }); words(g, note, w / 2, h * .955, w * .94, h * .042, '#5b656b', { weight: 600 }); };
    put(c.price, table('리프트권', S.accent, [['4시간권', won(site.pass)], ['주간', hrs.a + '~' + hrs.b], ['야간', hrs.c + '~' + hrs.d], ['정설 시간', hrs.b + '~' + hrs.c], ['리프트', (site.lifts || 0) + '기']], '카드와 현금 모두 됩니다'));
    put(c.rent, table('장비 대여', S.accent, [['스키 세트', won(site.rent)], ['보드 세트', won(site.rent)], ['헬멧', '함께 드림'], ['부츠 크기', '220~300'], ['반납', '당일 야간까지']], '부츠를 신어 보고 받으세요'));
    put(c.runs, (g, w, h) => {
      g.fillStyle = ramp(g, h, '#7fb0d6', '#dcebf5'); g.fillRect(0, 0, w, h); const hill = (y, a, col, p) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * y); for (let i = 0; i <= 16; i++) g.lineTo(i * w / 16, h * (y - a * abs(sin(i * .55 + p)) - (i % 2) * .02)); g.lineTo(w, h); g.fill(); }; hill(.46, .26, '#b9cddd', .7); hill(.62, .3, '#eef4f8', 0); for (let i = 0; i < 260; i++) { const x = r() * w, y = h * (.5 + r() * .5); g.fillStyle = ['#2f5b46', '#3c6b50', '#274c3b'][i % 3]; g.beginPath(); g.moveTo(x - 3.4, y + 6); g.lineTo(x, y - 6); g.lineTo(x + 3.4, y + 6); g.fill(); }
      const cols = Object.values(GRADE); for (let i = 0; i < max(4, runs.length); i++) { const x = w * (.1 + .8 * i / max(3, runs.length - 1)); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); g.moveTo(w * (.3 + .4 * (i % 3) / 2), h * .3); g.bezierCurveTo(x - 24, h * .5, x + 26, h * .62, x, h * .8); g.stroke(); g.strokeStyle = GRADE[runs[i]?.[1]] || cols[i % 3]; g.lineWidth = 2.6; g.stroke(); }
      g.fillStyle = 'rgba(18,34,52,.86)'; g.fillRect(0, 0, w, h * .15); words(g, plain + ' 슬로프 안내', w / 2, h * .08, w * .7, h * .09, '#fff'); g.fillStyle = 'rgba(18,34,52,.84)'; g.fillRect(0, h * .8, w, h * .2); const n = max(1, Math.ceil(runs.length / 2)); runs.forEach(([t, l], i) => { const x = w * ((i % n) + .5) / n, y = h * (.855 + .09 * floor(i / n)); g.fillStyle = GRADE[l] || '#2a6fbb'; g.beginPath(); g.arc(x - w * .43 / n, y, h * .018, 0, 7); g.fill(); words(g, t, x + w * .03 / n, y, w * .82 / n, h * .05, '#fff', { weight: 600 }); });
    });
    put(c.menu, B.menuArt(items.slice(0, 6), ['#1f2a2c', '#f6efdf', '#a9896a', '#ffd98a'], '게임 속 메뉴와 가격은 추정치입니다')); const sg = (t, col = '#1e2a33') => nameSign(t, col, '#ffffff', S.accent);
    put(c.ticket, sg('매표소')); put(c.rental, sg('스키, 보드 대여')); put(c.food, sg('푸드코트')); put(c.lock, sg('물품 보관함')); put(c.back, sg('장비 반납')); put(c.aid, A.sign('의무실', '#f6f7f6', '#c3352b')); put(c.exit, B.exitArt); put(c.name, (g, w, h) => { fill(g, w, h, S.dark); words(g, plain + ' 스키하우스', w / 2, h * .53, w * .92, h * .6, '#f7efe0'); });
    put(c.kiosk, (g, w, h) => { fill(g, w, h, '#f6f8f9'); g.fillStyle = S.accent; g.fillRect(0, 0, w, h * .13); words(g, '대여 정보 입력', w / 2, h * .07, w * .8, h * .06, '#fff'); [['키', '172 cm'], ['몸무게', '65 kg'], ['발 크기', '265 mm'], ['장비', '스키']].forEach(([a, b], i) => { const y = h * (.23 + i * .15); g.fillStyle = '#e2e8ea'; g.fillRect(w * .07, y - h * .055, w * .86, h * .11); words(g, a, w * .12, y, w * .3, h * .045, '#56626a', { align: 'left' }); words(g, b, w * .88, y, w * .4, h * .055, '#1d262c', { align: 'right' }); }); g.fillStyle = S.accent; g.fillRect(w * .07, h * .85, w * .86, h * .1); words(g, '다음', w / 2, h * .902, w * .3, h * .05, '#fff'); });
    put(c.locker, lockerArt('#8b9399', '#3a4046')); put(c.screen, A.screenArt); put(c.clock, clockArt); put(c.tv, tvArt('오늘의 설질과 슬로프 날씨', '날씨', ['#9cc4e2', '#f2f7fb'])); put(c.top, S.chair === 'wood' ? B.topArt(r, S.wood, S.dark) : B.stoneArt(r, '#e6e4de', ['rgba(120,110,100,.3)', 'rgba(255,255,255,.6)', 'rgba(150,140,130,.3)']));
    put(c.helmet, textPoster('헬멧을 꼭 쓰세요', ['스키와 보드 모두 착용', '턱끈을 조여 고정', '대여소에서 빌려 드림', '넘어지면 가장자리로'], { head: S.accent })); put(c.manner, textPoster('슬로프 안전 수칙', ['앞사람이 먼저입니다', '실력에 맞는 슬로프로', '멈출 때는 가장자리에', '사고가 나면 의무실로', '부츠 신고 미끄럼 주의'], { head: '#2c4a66' }));
    const stripes = (a, b, d, text) => (g, w, h) => { fill(g, w, h, a); g.fillStyle = b; g.beginPath(); g.moveTo(0, h * .15); g.lineTo(w, h * .3); g.lineTo(w, h * .48); g.lineTo(0, h * .33); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .77); g.lineTo(w, h * .82); g.lineTo(0, h * .67); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(w * .06, 0, w * .06, h); g.save(); g.translate(w / 2, h * .54); g.rotate(-PI / 2); words(g, text, 0, 0, h * .2, w * .4, '#fff'); g.restore(); };
    put(c.ski[0], stripes('#b3322a', '#f1f1ee', '#22252a', '대여')); put(c.ski[1], stripes('#24507c', '#d9dfe3', '#e0a52c', '대여')); put(c.deck[0], stripes('#22262b', '#3d8f8a', '#e8e4da', '대여')); put(c.deck[1], stripes('#d8d3c6', '#7a3f6b', '#22262b', ''));
    c.vend.forEach((q, i) => put(q, (g, w, h) => { fill(g, w, h, '#eef3f5'); const cols = ['#b8241c', '#3d86c6', '#6a4a2c', '#3c8a55', '#e0a52c', '#7a4a8c']; for (let y = 0; y < 5; y++) { for (let x = 0; x < 6; x++) { g.fillStyle = cols[(x + y * 2 + i) % 6]; g.fillRect(w * (.07 + x * .148), h * (.05 + y * .15), w * .1, h * .1); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(w * (.08 + x * .148), h * (.05 + y * .15), w * .02, h * .1); } g.fillStyle = '#8b9499'; g.fillRect(w * .04, h * (.153 + y * .15), w * .92, h * .012); g.fillStyle = y > 2 ? '#d8432f' : '#3872b0'; g.fillRect(w * .04, h * (.167 + y * .15), w * .92, h * .012); } fillBar(g, w, h); }));
    function fillBar(g, w, h) { g.fillStyle = '#2b3036'; g.fillRect(0, h * .82, w, h * .18); g.fillStyle = '#9fe0b0'; g.fillRect(w * .62, h * .86, w * .28, h * .05); }
    const strip = (from, step, n) => (g, w, h) => { fill(g, w, h, '#f4f2ea'); for (let i = 0; i < n; i++) words(g, String(from + i * step), w * (i + .5) / n, h * .54, w / n * .8, h * .7, '#1d2328'); }; put(c.sizes, strip(230, 10, 6)); put(c.nums, strip(101, 1, 7)); put(c.lane, B.labelArt('', '#fff', S.accent)); put(c.soup, B.soupArt(r)); const names = items.map(q => q[0]); c.dish.forEach((q, i) => put(q, B.dishArt(B.dishOf(names[i] || ''), r, names[i] || '')));
  };
  // where customers of the house go: tickets, screens, gear, lockers. The fourth word says what they carry off
  const shelves = [...WINDOWS.map(x => [x, TZ + .5, PI, 'ticket']), ...[-.95, .1, 1.15].map(z => [-3.1, z, -PI / 2, 'form']), ...RENT.map(z => [RX + .5, z, -PI / 2, 'gear']), [RX + .5, BACK, -PI / 2, 'back'], [-9.9, 3.95, PI, 'locker'], [-8.4, 3.95, PI, 'locker']];
  return { kit: K, W, D, H, c1: S.accent, solid, seats, seatTables, spots: [], counter, cast, till, art, shelves, machine: { x: 8.3, z: -6.38, yaw: PI, y: .92 }, eats: 'rest', bench, spare, stove: [6.2, .7], dish: items[0]?.[0],
    desks: { ticket: WINDOWS.map(x => [x, TZ + .5]), info: [[-3.1, .1]], ski: RENT.slice(0, 2).map(z => [RX + .5, z]), board: RENT.slice(2).map(z => [RX + .5, z]), back: [[RX + .5, BACK]] } };
}
