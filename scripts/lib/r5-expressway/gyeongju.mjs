// Gyeongju rest area, Busan-bound side of the Gyeongbu Expressway.
// Plan: aerial views (Esri World Imagery, viewed only): a long tiled hall, a 92 m tiled gallery with a
// raised middle in front of it, a square pavilion roof set at 45 degrees at the south end, a flat
// annex at the north end, a blue lean-to behind and pale kiosks at the car park.
// Estimated: heights, wall panels, windows, colours, terrace and stair levels.
import { addBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { newModel, place, glazed, stall, bench, column, planter, lamp, sides, tiled, shell } from './parts.mjs';

export const AZ = Math.atan2(.978, .207);
const PLASTER = 0xd3cfc3, RED = 0x84453a, GREEN = 0x5d7a6c, STONE = 0xb3ada0, TILE = 0x4d535a, ROOF = { tile: TILE, under: 0x6d8475 };
export const FRONT = 18.6, X0 = -53, X1 = 50, LOW = -4.3; // terrace front line and ends, car park level at the stair

/** Wall face divided by timber posts: glass below, plaster panel above. */
function bays(L, e, s0, s1, top, n, { doors = [], solid = [], lit = null } = {}) {
  const w = (s1 - s0) / n, { b, d } = L;
  e.quad(b, s0, s1, 0, top, 0, PLASTER);
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w;
    if (!solid.includes(i)) glazed(L, e, a + .3, a + w - .3, .1, top - 1.15, { cols: 2, rows: 1, o: .05, frame: 0x6b4a3b, sill: doors.includes(i) ? 0 : .5, doors: doors.includes(i) ? [0, 1] : [], lit: lit ? c => lit(i, c) : null });
    else { e.quad(b, a + .3, a + w - .3, .1, .9, .05, 0xa39d90); for (let k = 1; k < 5; k++) e.quad(d, a + .3 + k * (w - .6) / 5 - .03, a + .3 + k * (w - .6) / 5 + .03, 1, top - 1.2, .06, 0x6b4a3b); }
    e.quad(d, a + .3, a + w - .3, top - .62, top - .52, .05, 0x6b4a3b);
  }
  for (let i = 0; i <= n; i++) e.bar(i % 2 ? d : b, Math.max(s0, s0 + i * w - .16), Math.min(s1, s0 + i * w + .16), 0, top, 0, .12, RED);
  e.quad(b, s0, s1, top - .5, top, .13, GREEN);
  e.quad(b, s0, s1, top - 1.1, top - .85, .08, RED);
}

/** Posts of the open gallery with a painted beam above. */
function gallery({ b, d }, x0, x1, z, y, n) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    column(b, x, z, .25, y, .2, RED); addBox(b, x - .34, x + .34, 0, .28, z - .34, z + .34, STONE);
    addBox(d, x - .3, x + .3, y - .25, y + .15, z - .5, z + .5, 0x6f8c7c);
  }
  addBox(b, x0 - .4, x1 + .4, y - .05, y + .4, z - .13, z + .13, GREEN);
  for (const s of [-.14, .14]) ribbon(d, [[x0, y + .06, z + s], [x1, y + .06, z + s]], .07, 0xb98a5a);
}

/** Broad stair from the terrace to the car park, with cheek walls. */
function stair({ b, d }, x0, x1) {
  const n = 26, h = -LOW / n, t = .32;
  for (let i = 0; i < n; i++) {
    const y = -(i + 1) * h, z = FRONT + i * t;
    b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, y, z + t], [x0, y, z + t], 0xbdb7aa, [0, 1, 0]);
    d.pushQuad(0, [x0, y - h, z + t], [x1, y - h, z + t], [x1, y, z + t], [x0, y, z + t], 0x9f998c, [0, 0, 1]);
  }
  b.pushQuad(0, [x0, LOW - .2, FRONT + n * t - .12], [x1, LOW - .2, FRONT + n * t - .12], [x1, -.2, FRONT - .12], [x0, -.2, FRONT - .12], 0x9f998c, [0, .5, 1]);
  const ze = FRONT + n * t;
  for (const x of [x0 - .4, x1 + .4]) {
    for (const o of [-.4, .4]) b.pushQuad(0, [x + o, .1, FRONT], [x + o, LOW + .3, ze], [x + o, LOW - 2, ze], [x + o, LOW - 2, FRONT], STONE, [o, 0, 0]);
    b.pushQuad(0, [x - .4, .1, FRONT], [x + .4, .1, FRONT], [x + .4, LOW + .3, ze], [x - .4, LOW + .3, ze], 0xc4beb1, [0, 1, .4]);
    b.pushQuad(0, [x - .4, LOW - 2, ze], [x + .4, LOW - 2, ze], [x + .4, LOW + .3, ze], [x - .4, LOW + .3, ze], STONE, [0, 0, 1]);
    ribbon(b, [[x, 1, FRONT], [x, LOW + 1.2, ze]], .1, 0x6a5145); for (let i = 0; i < 6; i++) { const k = i / 5.4, y = .1 + (LOW + .2) * k, z = FRONT + (ze - FRONT) * k; ribbon(b, [[x, y, z], [x, y + .9, z]], .08, 0x6a5145, { across: [0, 0, 1] }); }
  }
}

export function build() {
  const L = newModel(12), { b, d } = L;
  // Stone terrace with a balustrade; two stairs lead down to the car park.
  addBox(b, X0, X1, -7, 0, -16, FRONT, STONE); const gaps = [[-6.8, 8.4], [28, 34]], parts = [[X0, -7.6], [9.2, 27.2], [34.8, X1]];
  for (const [p, q] of parts) {
    addBox(b, p, q, -.25, .02, FRONT - .05, FRONT + .3, 0xc4beb1); for (let y = -1; y > -4.5; y -= .75) ribbon(d, [[p, y, FRONT + .03], [q, y, FRONT + .03]], .05, 0x8d877a);
    const n = Math.round((q - p) / 3.6); addBox(b, p, q, .72, .88, FRONT - .5, FRONT - .3, 0xc4beb1); ribbon(d, [[p, .35, FRONT - .4], [q, .35, FRONT - .4]], .1, 0xbdb7aa);
    for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; addBox(i % 2 ? d : b, x - .12, x + .12, 0, 1.08, FRONT - .52, FRONT - .28, 0xbdb7aa); }
  }
  for (const [p, q] of gaps) stair(L, p, q);

  // Main hall: long tiled gable roof; the shop front stands forward under a flat roof.
  const h = sides(-21.4, 23, -12, 5.6), s = sides(-21.4, 23, 5.6, 10.6);
  bays(L, h.back, 0, 44.4, 5.2, 9, { solid: [0, 1, 3, 4, 6, 8] }); for (const e of [h.left, h.right]) { e.quad(b, 0, e.len, 0, 5.2, 0, PLASTER); e.quad(b, 0, e.len, 4.7, 5.2, .1, GREEN); for (let i = 0; i <= 4; i++) e.bar(b, Math.max(0, i * e.len / 4 - .16), Math.min(e.len, i * e.len / 4 + .16), 0, 5.2, 0, .12, RED); for (const u of [3, 8, 13]) e.quad(b, u - 1, u + 1, 1.8, 3.6, .06, 0x52697a); }
  b.pushQuad(0, [-21.4, 4, 5.6], [23, 4, 5.6], [23, 6, 5.6], [-21.4, 6, 5.6], PLASTER, [0, 0, 1]);
  tiled(L, { x: .8, z: -3.2, hx: 23.2, hz: 10.2, eave: 5.3, ridgeY: 10.4, hip: false, lift: .5, ...ROOF, over: 1.6, nx: 8, ribs: 2.6, gable: PLASTER });
  bays(L, s.front, 0, 44.4, 3.9, 11, { doors: [1, 4, 6, 9], lit: i => i % 3 === 1 }); for (const e of [s.left, s.right]) e.quad(b, 0, e.len, 0, 4.2, 0, PLASTER);
  addBox(b, -21.7, 23.3, 3.9, 4.25, 5.6, 10.9, 0xc2beb2, 0, { bottom: true }); for (const x of [-17, -9, 9.5, 18]) { addBox(b, x - .8, x + .8, 4.25, 5.1, 6.4, 7.6, 0x9da2a3); for (let k = 0; k < 3; k++) addBox(d, x - .7, x + .7, 4.4 + k * .22, 4.48 + k * .22, 7.6, 7.65, 0x5b6063); }

  // Gallery: two low lengths and the raised middle over the entrance.
  for (const [x0, x1, n] of [[-43, -11.4, 9], [12.9, 48.6, 10]]) {
    for (const z of [11.4, 16.6]) for (let i = 0; i <= n; i++) { const x = x0 + .8 + (x1 - x0 - 1.6) * i / n; column(b, x, z, .2, 3.6, .17, RED, 5); addBox(d, x - .3, x + .3, 0, .22, z - .3, z + .3, STONE); }
    for (const z of [11.4, 16.6]) { addBox(b, x0 + .4, x1 - .4, 3.55, 3.9, z - .12, z + .12, GREEN); ribbon(d, [[x0 + .4, 3.7, z + .14], [x1 - .4, 3.7, z + .14]], .07, 0xb98a5a); }
    tiled(L, { x: (x0 + x1) / 2, z: 14, hx: (x1 - x0) / 2, hz: 3.5, eave: 3.95, ridgeY: 5.7, hip: false, lift: .15, ...ROOF, over: .8, nx: 4, ribs: 2.6, gable: PLASTER });
  }
  for (const z of [10.9, 17.2]) gallery(L, -9.9, 11.4, z, 5, 4);
  for (const x of [-9.9, 11.4]) addBox(b, x - .13, x + .13, 4.95, 5.4, 10.9, 17.2, GREEN);
  tiled(L, { x: .75, z: 14, hx: 12.2, hz: 5, gx: 8.6, eave: 5.5, ridgeY: 9, lift: .6, ...ROOF, over: 1.6, nx: 8, ribs: 2.6 });
  addBox(b, -1.7, 3.2, 4.1, 5.05, 17.36, 17.5, 0x3f2f28); ribbon(b, [[-1.4, 4.57, 17.53], [2.9, 4.57, 17.53]], .6, 0xd9d3c0);
  for (const [i, c] of [0xa8553c, 0x6f8c7c, 0xc39a4a, 0x7c8a5a].entries()) stall(L, [-17.4, -13, 15.5, 20][i], 10.75, 3.6, c);

  // South pavilion: square hipped roof turned by 45 degrees.
  { const p = newModel(12), w = sides(-6.9, 6.9, -6.9, 6.9);
    for (const [i, e] of [w.front, w.back, w.left, w.right].entries()) bays(p, e, 0, 13.8, 4.4, 4, i % 2 ? { solid: [0, 2] } : { doors: [1], lit: i ? null : k => k === 2 });
    tiled(p, { hx: 9.1, hz: 9.1, gx: 2.6, split: .3, eave: 4.6, ridgeY: 9.6, lift: .7, ...ROOF, over: 2.1, nx: 8, ribs: 2.6, gable: PLASTER });
    place(L, p, -38.6, 0, -2, Math.PI / 4); }

  // North annex: restrooms and store with flat roofs, blue lean-to along the back of the hall.
  shell(b, 33, 46, -7, 6, -2, 4.9, PLASTER, 0x50585c); shell(b, 25, 31.5, 2.6, 8, -1, 3.6, 0xb9c4c0, 0x3f7d7a, .2);
  const r = sides(33, 46, -7, 6); r.front.quad(b, 0, 13, 0, .9, .05, 0xa39d90); for (const u of [2.6, 10.4]) { r.front.quad(b, u - 1.1, u + 1.1, 0, 2.7, .08, 0x38434a); r.front.quad(b, u - 1.1, u + 1.1, 2.85, 3.5, .08, 0xe5dcc4, GLOW); } r.front.quad(b, 0, 13, 4.3, 4.9, .08, GREEN); for (const e of [r.left, r.right, r.back]) for (let i = 0; i < 3; i++) e.quad(b, (i + .25) * 13 / 3, (i + .75) * 13 / 3, 2.4, 3.5, .06, 0x52697a);
  for (const [x0, x1] of [[-37, -23], [-20, -2], [4, 22]]) { b.pushQuad(0, [x0, 5.3, -14.6], [x1, 5.3, -14.6], [x1, 4.7, -17.4], [x0, 4.7, -17.4], 0x3f669b, [0, 1, 0]); for (const x of [x0 + .2, x1 - .2]) for (const z of [-14.8, -17.2]) column(b, x, z, 1, 4.8, .07, 0x7d8588, 4); }

  // Kiosks at the car park, with pale awning roofs.
  for (const [x, z, w, y, c] of [[39.3, 27, 11, -3.9, 0xa9c3cf], [22, 27, 6.6, -5.2, 0xa9c3cf], [13.2, 28, 5.6, -5.3, 0xb4c8cf]]) {
    addBox(b, x - w / 2 + .4, x + w / 2 - .4, y - 1.6, y + 2.6, z - 1.8, z + .6, 0xc9c7be); addBox(b, x - w / 2, x + w / 2, y + 2.7, y + 2.9, z - 2.4, z + 2.4, c, 0, { bottom: true }); for (const s of [-1, 1]) column(b, x + s * (w / 2 - .25), z + 2.1, y - 1.6, y + 2.7, .06, 0x8a8f91, 4);
    for (let k = 0; k < Math.floor(w / 5); k++) stall(L, x - w / 2 + 1.9 + k * 3.3, z + .65, 2.9, [0xa8553c, 0x6f8c7c, 0xc39a4a][k % 3], y);
  }
  for (const x of [-30, -20, 20, 40]) bench(L, x, 17.4, 2); planter(L, -31, -24, 6, 9); planter(L, X0 + .6, X0 + 3, -4, 12);
  for (const x of [-46, 26.4]) lamp(L, x, 17.6, 6.5);
  return place(newModel(12), L, 0, 0, 0, AZ);
}
