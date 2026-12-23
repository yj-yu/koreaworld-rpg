// Gyeongsangnam-do provincial office. The Changwon city hall is in ../r8-coast/changwon-hall.mjs.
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
