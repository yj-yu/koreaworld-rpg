// Former Busanjin Ilsin Girls' School (1905), Busan: ground floor of yellow squared rubble, upper floor of red brick, a verandah of
// tall brick piers with an iron stair behind them, and a low hipped roof of grey shingles, on a terrace above the lane.
import { addBox, addStrut, bar, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { plaque } from '../modern-west/parts-yard.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { hip } from '../schools-west/parts-roofs.mjs';
import { banded, slab, spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { barRailing, brickPier, brickStrip, forkedTree, ironBars, ironFlight, ledge, lowArch } from './parts-verandah.mjs';

const b = start(1905), k = kitOf(b), STONE = 0xae976b, BRICK = 0xab5236, FRAME = 0x9aa4a3, SHINGLE = 0x969189, IRON = 0xb7b0a6, CONCRETE = 0x9c978b;
const X = 5.15, ZF = 3.5, ZB = -5.4, ZP = 5.05, F2 = 3.2, EAVE = 6.35, OVER = .55;
const stone = { hex: STONE, warm: 0x86704c, row: .3, len: .55, rough: .05, amount: .16, tint: .35 }, brick = { hex: BRICK, row: .24, run: 1.15, amount: .09 };
const win = u => lowArch(u, .85, 1.05, 1.85, { brick: BRICK, frame: FRAME }), door = u => lowArch(u, .04, 1.15, 2.55, { brick: BRICK, frame: FRAME, door: 0x6f7f80 });
const up = (u, y = 3.95) => ({ u, y, w: .85, h: 1.95, cols: 2, rows: 4, frame: FRAME, depth: .16, lit: .3 });

/** One side of the house: stone below with brick corners, a brick course, brick above with stone sills. */
function side(f, u0, u1, low, high) {
  rockWall(b, f, u0, u1, 0, F2 - .16, low, stone); for (const o of low) if (!o.arch.door) { ironBars(b, f, o); ledge(b, f, o.u - o.w / 2 - .1, o.u + o.w / 2 + .1, o.y, 0x9d9382); }
  brickStrip(b, f, u0, u0 + .42, 0, F2 - .16, BRICK, 1); brickStrip(b, f, u1 - .42, u1, 0, F2 - .16, BRICK, -1);
  slab(b, f, u0, u1, F2 - .16, F2, .05, shade(BRICK, .82)); banded(b, f, u0, u1, F2, EAVE, high, brick);
  for (const o of high) if (o.y > 3.5) { ledge(b, f, o.u - .55, o.u + .55, o.y, 0x8f8272); panel(b, f, o.u - .55, o.u + .55, o.y + o.h, o.y + o.h + .2, .02, shade(BRICK, .85)); }
  bar(b, f, u0, u1, -4.5, .02, -.3, .07, shade(STONE, .7));
}
const wall = (s, d) => wallFrame(s, d), long = [-3.55, -1.15, .75, 3.15];
side(wall('right', X), -ZF, -ZB, long.map(v => win(v + .95)), long.map(v => up(v + .95)));
side(wall('left', X), ZB, ZF, long.map(v => win(-v - .95)), long.map(v => up(-v - .95)));
side(wall('front', ZF), -X, X, [win(-3.85), door(-1.35), door(1.35), win(3.85)], [up(-3.85), { ...up(-1.35, F2 + .1), h: 2.7, w: 1, meet: .3 }, up(1.35), up(3.85)]);
side(wall('back', -ZB), -X, X, spread(-X, X, 3).map(win), spread(-X, X, 4).map(u => up(u)));

// Verandah: five brick piers from the terrace to the eaves, a deck from the left end to the head of the stair, and the stair.
for (const x of [-X + .28, -2.45, 0, 2.45, X - .28]) { brickPier(b, x, ZP, .56, .62, .22, EAVE, BRICK); addBox(b, x - .38, x + .38, -.6, .22, ZP - .42, ZP + .42, 0xa9a294); }
bar(b, wall('front', ZP), -X, X, EAVE - .22, EAVE, -.3, .3, 0x6b5a4c);
addBox(b, -X, .45, F2 - .16, F2, ZF, ZP + .1, 0x8d877d, 0, { bottom: true }); bar(b, wall('front', ZP + .1), -X, .45, F2 - .2, F2 + .02, 0, .05, IRON);
barRailing(b, [-X, F2, ZP + .06], [.45, F2, ZP + .06], { hex: IRON }); barRailing(b, [-X + .02, F2, ZF], [-X + .02, F2, ZP], { hex: IRON }); barRailing(b, [.45, F2, ZF + .08], [.45, F2, ZP - 1.12], { hex: IRON });
ironFlight(b, 4.05, .45, 0, F2, ZP - 1.05, ZP - .1, IRON); barRailing(b, [4.05, .16, ZP - .08], [.45, F2 + .1, ZP - .08], { hex: IRON, h: .85, step: .26 });
b.pushQuad(0, [-X, EAVE - .04, ZF], [X, EAVE - .04, ZF], [X, EAVE - .04, ZP], [-X, EAVE - .04, ZP], 0xa39a88); // boarded ceiling
for (const s of [-1, 1]) { addStrut(b, [s * (X + .12), .1, ZP + .1], [s * (X + .12), EAVE - .15, ZP + .1], .05, 0xd9c5b4); addStrut(b, [s * (X + .1), .4, ZB + .15], [s * (X + .1), EAVE - .15, ZB + .15], .05, 0xd9c5b4); }

// Roof over house and verandah alike: courses of shingles in patches of grey, with rusted iron on the hips.
hip(b, -X, X, ZB, ZP + .3, EAVE + .14, 2.95, { hex: SHINGLE, step: 9, rib: 0, over: OVER, fascia: .14, fasciaHex: 0x4d4a48, amount: .02, ridgeR: .02 });
{
  const hx = X + OVER, z0 = ZB - OVER, z1 = ZP + .3 + OVER, c = (z0 + z1) / 2, hz = (z1 - z0) / 2, k0 = 2.95 / hx, n = 10, y0 = EAVE + .155, tops = [];
  for (let i = 0; i < n; i++) for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const t0 = i / n, t1 = (i + 1) / n - .012, H = ax ? hz : hx, D = ax ? hx : hz, m = 6;
    for (let j = 0; j < m; j++) {
      if (b.rng() < .35) continue; // patches where the ground tone of the roof shows
      const P = (e, t) => { const w = H - hx * t, a = -w + 2 * w * e, d = D - hx * t; return ax ? [ax * d, y0 + k0 * hx * t, c - ax * a] : [az * a, y0 + k0 * hx * t, c + az * d]; };
      b.pushQuad(0, P(j / m, t0), P((j + 1) / m, t0), P((j + 1) / m, t1), P(j / m, t1), jitter(b, b.rng() < .12 ? 0xb3aca0 : SHINGLE, .09));
    }
  }
  for (const s of [-1, 1]) { const r = [0, y0 + 2.96, c + s * (hz - hx)]; tops.push(r); for (const q of [-1, 1]) addStrut(b, [q * hx, y0, c + s * hz], r, .07, 0x8a5a45); } addStrut(b, ...tops, .08, 0x8a5a45);
}

// Terrace above the lane: rendered parapet on a rubble foot, steps at the right end, and the railing that climbs with the lane.
const T = 6.7; addBox(b, -X + .1, X + .5, -5, 0, ZF, T, CONCRETE);
{
  const f = wall('front', T); rockWall(b, f, -X + .1, X + .5, -2.2, -.35, [], { ...stone, hex: 0x877d6b, warm: 0x9b8452, row: .42, len: .6, rough: .12 }); bar(b, f, -X + .1, X - 1.1, -.35, .75, -.28, .06, CONCRETE); bar(b, f, X - 1.1, X + .5, -.35, 0, -.28, .06, CONCRETE);
  steps(b, { u: X - .3, w: 1.5, edge: T + .06, y0: -2.3, y1: 0, n: 12, tread: .28, hex: CONCRETE, cheek: false, base: -5 });
}
barRailing(b, [-X + .15, .02, ZP + .4], [-X + .15, .02, T - .2], { hex: IRON, h: 1 });
const lane = z => -.35 - .17 * z; for (const [z0, z1] of [[T - .1, .6], [.6, ZB]]) barRailing(b, [X + 1, lane(z0), z0], [X + 1, lane(z1), z1], { hex: 0xc3c0b8, h: .95, step: .3 });
for (const z of [T - .1, 3.8, .6, -2.4, ZB]) addBox(b, X + .93, X + 1.07, -5, lane(z), z - .07, z + .07, 0xc3c0b8);
forkedTree(b, -1.3, -1.7, T + .7, [[2.95, 2.4, 6.2], [.15, 2.7, 6.9], [1.4, .5, 7.7]], { leaf: 0x8ea73d, crown: 1.3, seed: 4, fork: 1.5 });
shrub(k, -4.3, 6, .55, { seed: 3, sub: 0 }); shrub(k, -3.4, 6, .45, { seed: 5, sub: 0 }); plaque(b, 2, 6);

await publish(b, {
  id: 'busan-ilsin-girls-school', record: '23-0000550000000-21', name: '부산진일신여학교', en: 'Busanjin Ilsin Girls\' School', gu: '부산 동구', enGu: 'Dong-gu, Busan',
  ...placeAt([35.134796, 129.052899], 0, [-11.75, 2.6]), ry: 1.12, yOff: .5,
  footprint: [[-X - .7, ZB - .5], [X + 1.1, ZB - .5], [X + 1.1, T + .5], [-X - .7, T + .5]],
  coll: [[-X, X, ZB, ZF, EAVE], [-X + .1, X + .5, ZF, T, 0], [-X + .1, X - 1.1, T - .28, T + .06, .75], ...[-X + .28, -2.45, 0, 2.45, X - .28].map(x => [x - .3, x + .3, ZP - .33, ZP + .33, EAVE]), [.45, 4.05, ZP - 1.05, ZP - .05, 1.4], ...[0, 1, 2, 3, 4, 5].map(i => [X - 1.05, X + .45, T + i * .56, T + (i + 1) * .56, -.354 * (i + 1)])],
  documented: 'School of the Australian Presbyterian mission built in 1905 in the western manner, the first for girls in Busan and South Gyeongsang; two storeys, 208.32 m2.',
  estimated: 'which mapped outline is the school (the one of 10.5 by 11 m about 12 m west of the official point, the only one of the right size on that slope), heights, the left side and the rear (not photographed), the doors behind the verandah, partly hidden by a tree. Stone below, brick above, piers, stair, railings and the tree follow older photographs of the record.',
});
