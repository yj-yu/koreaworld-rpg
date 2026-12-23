// Gyeongsangnam-do provincial office and Changwon city hall.
import { addBox, slab, edge, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { bands, panels, fin, parapet, plant, steps, poles, curtain, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd1cec5, BAND = 0xc6c2b7, STONE = 0xb3aca0;

/** Long seven storey slab with a raised middle, rear offices round a hall, link between them. */
export function gyeongnam(L) {
  const { b, d } = L, h = 3.9, y0 = 1.1, F = 21.6, lit = (c, f) => (c * 7 + f * 11 + c * f) % 9 === 0;
  // Slab in three parts: wings of six storeys, middle of seven.
  const M0 = -20, M1 = 31, X0 = -78.5, X1 = 89.5;
  for (const [p, q, n] of [[[M0, F], [X0, F], 6], [[X1, F], [M1, F], 6], [[X0, 0], [M0, 0], 6], [[M1, 0], [X1, 0], 6]]) bands(L, edge(p, q, 1), { y0, floors: n, h, bay: 4.2, low: -4, wall: BAND, pier: WHITE, lit });
  for (const [p, q] of [[[M1 + .1, F + 2.2], [M0 - .1, F + 2.2]], [[M0, -1.2], [M1, -1.2]]]) bands(L, edge(p, q, 1), { y0, floors: 7, h, bay: 3.65, band: 1.1, pierW: .7, out: .75, low: -4, wall: 0xb9b3a5, pier: WHITE, lit });
  const top6 = y0 + 6 * h, top7 = y0 + 7 * h;
  for (const [x, s] of [[X0, -1], [X1, 1]]) { const e = edge([x, s > 0 ? 0 : F], [x, s > 0 ? F : 0], 1); panels(L, e, 0, e.len, -4, top6, WHITE, { w: 3.6, h: 1.3 }); for (let f = 0; f < 6; f++) { e.quad(b, 9.4, 12.2, y0 + f * h + 1.2, y0 + f * h + 3.2, .04, 0x5f7680, GLASS); fin(d, e, 10.75, 10.85, y0 + f * h + 1.2, y0 + f * h + 3.2, .04, .1, 0xb9bdbd); } }
  for (const [x, s] of [[M0, -1], [M1, 1]]) for (const [z0, z1, y] of [[-1.2, F + 2.2, top6], [F - .3, F + 2.2, -4], [-1.2, 0, -4]]) b.pushQuad(0, [x, y, z0], [x, top7 + .01, z0], [x, top7 + .01, z1], [x, y, z1], WHITE, [s, 0, 0]);
  parapet(b, rect(X0, M0, 0, F), top6, 1.2, WHITE); parapet(b, rect(M1, X1, 0, F), top6, 1.2, WHITE); parapet(b, rect(M0 - .3, M1 + .3, -1.5, F + 2.6), top7, 2, WHITE);
  addBox(b, -8, 19, top7, top7 + 4.2, 4, 17, BAND); for (const z of [3.94, 17.06]) for (let i = 0; i < 9; i++) addBox(d, -7 + i * 2.9, -5 + i * 2.9, top7 + 1.2, top7 + 3.4, z - .06, z + .06, 0x7d8482);
  for (const x of [-62, -44, 48, 68]) { addBox(b, x - 4, x + 4, top6, top6 + 3, 7, 15, BAND); plant(L, x + 8, 11, top6, 4, 5, 2); }
  // Porch: tall columns, deep canopy, wide stair and side ramps.
  const c = 5.5, P = F + 2.2;
  addBox(b, c - 17, c + 17, -4, y0, P - .2, P + 9, STONE); steps(b, c - 13, c + 13, P + 9, y0, 7, 1); addBox(b, c - 16, c + 16, 6.1, 7.5, P, P + 8.6, WHITE, 0, { bottom: true });
  for (const x of [-14.5, -8.7, -2.9, 2.9, 8.7, 14.5]) addBox(b, c + x - .5, c + x + .5, y0, 6.1, P + 6.6, P + 7.6, WHITE);
  for (const x of [-11, -5, 0, 5, 11]) addBox(b, c + x - .4, c + x + .4, 6.02, 6.08, P + 3, P + 3.8, 0xe6e2d2, GLOW, { bottom: true });
  const door = edge([c + 13, P + .3], [c - 13, P + .3], 1); curtain(L, door, 0, 26, y0, 6.1, { step: 2.2, rows: 2, depth: 0, lit: (i, r) => r === 0 && i % 3 === 1 }); b.pushQuad(0, [c - 13, 6.1, P], [c + 13, 6.1, P], [c + 13, 6.1, P + .4], [c - 13, 6.1, P + .4], WHITE, [0, 1, 0]);
  for (const s of [-1, 1]) { b.pushQuad(0, [c + s * 13, y0, P], [c + s * 13, 6.1, P], [c + s * 13, 6.1, P + .3], [c + s * 13, y0, P + .3], WHITE, [s, 0, 0]); for (let i = 0; i < 6; i++) b.pushQuad(0, [c + s * (17 + i * 2.5), y0 - i * .2, P + 2], [c + s * (19.5 + i * 2.5), y0 - (i + 1) * .2, P + 2], [c + s * (19.5 + i * 2.5), y0 - (i + 1) * .2, P + 7], [c + s * (17 + i * 2.5), y0 - i * .2, P + 7], 0xa7a298, [0, 1, 0]);
    addBox(b, c + s * 17, c + s * 32, -4, y0 - .2, P + 7, P + 7.4, STONE); addBox(d, c + s * 17, c + s * 32, y0 - .2, y0 + .5, P + 7.1, P + 7.3, 0xc2bdb1); }
  // Side entrances at the two smaller forecourts on the plan.
  for (const x of [-45, 58]) { addBox(b, x - 6, x + 6, -4, y0 - .2, F, F + 6, STONE); steps(b, x - 5, x + 5, F + 6, y0 - .2, 5, 1); addBox(b, x - 6, x + 6, 4.3, 4.9, F, F + 5.4, WHITE, 0, { bottom: true }); for (const s of [-5, 5]) addBox(b, x + s - .3, x + s + .3, y0 - .2, 4.3, F + 4.4, F + 5, WHITE); addBox(b, x - .5, x + .5, 4.24, 4.29, F + 2, F + 3, 0xe6e2d2, GLOW, { bottom: true }); addBox(b, x - 3, x + 3, y0 - .2, 3.6, F + .1, F + .5, 0x4e646f, GLASS); for (let i = -2; i <= 2; i++) addBox(d, x + i * 1.4 - .05, x + i * 1.4 + .05, y0 - .2, 3.6, F + .5, F + .58, 0xb9bdbd); }
  poles(L, [-6, -2, 2].map(x => c + x - 24), P + 14, 12);
  // Rear offices.
  const ring = [[52.4, -12], [52.4, -53], [55, -59.7], [55, -75.8], [48, -75.8], [48, -105], [11.5, -105], [11.5, -88.8], [-27.3, -88.8], [-26, -27.8], [34.7, -27.8], [43, -19.5], [43, -12]];
  walls(ring, e => { if (e.len > 12) bands(L, e, { y0: .8, floors: 5, h: 3.8, bay: 5, low: -5, wall: BAND, pier: WHITE, lit, mull: 3 }); else { panels(L, e, 0, e.len, -5, 19.8, WHITE, { w: 2.4, h: 1.9 }); } });
  parapet(b, ring, 19.8, 1.1, WHITE);
  addBox(b, -8, 32, 19.8, 22.6, -78, -42, 0x7d939c, GLASS); addBox(b, -9, 33, 19.8, 20.6, -79, -41, WHITE); for (let i = 0; i <= 10; i++) addBox(d, -8.1 + i * 4, -7.9 + i * 4, 22.5, 22.72, -78.1, -41.9, 0xc4c8c8); for (let i = 0; i <= 9; i++) addBox(d, -8.1, 32.1, 22.5, 22.72, -78.1 + i * 4, -77.9 + i * 4, 0xc4c8c8);
  for (const [x, z] of [[45, -40], [45, -62], [30, -97], [-18, -60]]) plant(L, x, z, 19.8, 6, 8, 2.8);
  // Glazed link.
  addBox(b, 44, 51, -4, 9, -12.2, .2, 0x647b86, GLASS); addBox(b, 43.6, 51.4, 8.6, 9.3, -12.2, .1, WHITE); for (let i = 0; i < 6; i++) for (const x of [43.95, 51.05]) addBox(d, x - .08, x + .08, 0, 8.6, -11.5 + i * 2, -11.4 + i * 2, 0xc4c8c8);
  turn(L, 36.2);
}

/** City hall: long middle block with two wings swept forward round the forecourt. */
export function changwon(L) {
  const { b, d } = L, h = 3.8, y0 = 1.2, F = 3.2, B = -18, low = -4, top = y0 + 6 * h, lit = (c, f) => (c * 5 + f * 7 + c * f) % 8 === 0;
  const o = { y0, h, low, wall: 0xc4c2bb, pier: 0xd4d2cb, glass: 0x647d8a, lit };
  // Middle: tall white piers every bay, a glazed centre with the lobby.
  const M = 13.5; bands(L, edge([-M, F], [-45.1, F], 1), { ...o, floors: 6, bay: 3.95, band: 1.2, pierW: .75, out: .95 }); bands(L, edge([53.9, F], [M + 8.8, F], 1), { ...o, floors: 6, bay: 3.95, band: 1.2, pierW: .75, out: .95 });
  bands(L, edge([-52.8, B], [57.8, B], 1), { ...o, floors: 6, bay: 4.6, band: 1.3 });
  // Swept wings, five storeys.
  const W = [[-52.8, B], [-79.4, 6.9], [-65.6, 22.5], [-45.1, F]], E = [[53.9, F], [71.3, 22.2], [84.2, 9.7], [57.8, B]], t5 = y0 + 5 * h;
  for (const [p, q, end] of [[W[1], W[0]], [W[2], W[1], 1], [W[3], W[2]], [E[1], E[0]], [E[2], E[1], 1], [E[3], E[2]]]) {
    const e = edge(p, q, 1); if (!end) { bands(L, e, { ...o, floors: 5, bay: 4.1, band: 1.25 }); continue; }
    panels(L, e, 0, e.len, low, t5, 0xcfcdc5, { w: 3, h: 1.27 }); for (let f = 0; f < 5; f++) { e.quad(b, e.len / 2 - 1.2, e.len / 2 + 1.2, y0 + f * h + 1.2, y0 + f * h + 3.2, .04, 0x647d8a, GLASS); fin(d, e, e.len / 2 - .05, e.len / 2 + .05, y0 + f * h + 1.2, y0 + f * h + 3.2, .04, .1, 0xc3c7c7); }
  }
  parapet(b, W, t5, 1.1, 0xd1cfc8); parapet(b, E, t5, 1.1, 0xd1cfc8);
  // Middle block sides over the wings, roof and set back top storey.
  for (const [p, q] of [[[-45.1, F], [-52.8, B]], [[57.8, B], [53.9, F]]]) { const e = edge(p, q, 1); e.quad(b, 0, e.len, t5 - .2, top, .02, 0xcfcdc5); }
  parapet(b, [[-52.8, B], [57.8, B], [53.9, F], [-45.1, F]], top, 1.4, 0xd4d2cb);
  const c = 4.4; addBox(b, c - 24, c + 24, top, top + 4, -14.5, -1.5, 0xc4c2bb); addBox(b, c - 25, c + 25, top + 4, top + 4.5, -15.5, -.4, 0xd4d2cb, 0, { bottom: true });
  for (const z of [-1.46, -14.54]) { addBox(b, c - 22.5, c + 22.5, top + 1, top + 3.3, z - .04, z + .04, 0x647d8a, GLASS); for (let i = 0; i <= 18; i++) addBox(i % 3 ? d : b, c - 22.5 + i * 2.5 - .12, c - 22.5 + i * 2.5 + .12, top + .8, top + 3.6, z - .16, z + .16, 0xd4d2cb); }
  for (const x of [-38, -28, 38, 46]) plant(L, x, -8, top, 5, 6, 2.6); for (const [x, z] of [[-62, 5], [69, 5]]) plant(L, x, z, t5, 6, 6, 2.6);
  // Lobby front.
  const e = edge([M + 8.8, F + 1], [-M, F + 1], 1); e.quad(b, 0, e.len, low, y0, .02, 0x8d8b85); curtain(L, e, 0, e.len, y0, top - 1, { step: 1.9, rows: 11, depth: 0, major: 3, glass: 0x7e979f, lit: (i, r) => (i * 5 + r * 3) % 11 < 2 || r === 0 && i % 2 === 0 });
  fin(b, e, 0, e.len, top - 1, top + 1.41, -1, .5, 0xd4d2cb); for (const s of [-1, 1]) { const x = c + s * (M + 4.4); b.pushQuad(0, [x, low, F], [x, top + 1.4, F], [x, top + 1.4, F + 1.5], [x, low, F + 1.5], 0xd4d2cb, [s, 0, 0]); }
  for (const x of [-12, -4, 4, 12]) { addBox(b, c + x - .75, c + x + .75, low, top + .4, F + 1.2, F + 3, 0xd4d2cb); addBox(d, c + x - .77, c + x + .77, y0 + .02, y0 + .5, F + 1.18, F + 3.04, 0xa8a59d); }
  addBox(b, c - 14, c + 14, top + .4, top + 1.4, F + 1, F + 3.6, 0xd4d2cb, 0, { bottom: true });
  // Canopy, terrace, stair, ramps, lamps and flag poles.
  addBox(b, c - 11, c + 11, 5.4, 6.1, F + 1, F + 11.5, 0xd1cfc8, 0, { bottom: true }); for (const x of [-9.6, 9.6]) for (const z of [F + 6, F + 10.6]) addBox(b, c + x - .4, c + x + .4, y0, 5.4, z - .4, z + .4, 0xc4c2bb); for (const x of [-7, -2.4, 2.4, 7]) addBox(b, c + x - .35, c + x + .35, 5.33, 5.38, F + 6, F + 6.7, 0xeee6d2, GLOW, { bottom: true });
  addBox(b, c - 16, c + 16, low, y0, F, F + 13, 0xb3aca0); steps(b, c - 12, c + 12, F + 13, y0, 8, 1, 0xb8b2a7); for (let i = 1; i < 8; i++) addBox(d, c - 16 + i * 4 - .03, c - 16 + i * 4 + .03, y0, y0 + .012, F + 3.6, F + 13, 0x918b80);
  for (const s of [-1, 1]) { addBox(b, c + s * 12, c + s * 16, low, y0 + .5, F + 12.6, F + 13, 0xc2bcb0); for (let i = 0; i < 5; i++) b.pushQuad(0, [c + s * (16 + i * 3), y0 - i * .24, F + 8], [c + s * (19 + i * 3), y0 - (i + 1) * .24, F + 8], [c + s * (19 + i * 3), y0 - (i + 1) * .24, F + 12.6], [c + s * (16 + i * 3), y0 - i * .24, F + 12.6], 0xa9a499, [0, 1, 0]); addBox(b, c + s * 16, c + s * 31, low, .05, F + 8, F + 12.6, 0xa9a499);
    for (const x of [18, 30]) { addBox(b, c + s * x - .08, c + s * x + .08, -1, 4.4, F + 16, F + 16.16, 0x6c7072); addBox(b, c + s * x - .3, c + s * x + .3, 4.4, 4.8, F + 15.8, F + 16.4, 0xeee6d2, GLOW); } }
  poles(L, [22, 25, 28, 31].map(x => c + x), F + 20, 12);
  addBox(b, c - 31, c - 21, -2, 1.7, F + 20, F + 20.7, 0xb3aca0); addBox(b, c - 30.4, c - 21.6, .5, 1.45, F + 20.68, F + 20.74, 0x5c5a55);
  turn(L, -10);
}
