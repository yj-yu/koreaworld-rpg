// Mireuksan cable car, lower station (Tongyeong). x east, z south.
// Plan from an aerial view (viewed only): stepped white terraces on the west, a round glass front in the middle, the yellow roofed
// boarding hall behind it and a low wing on the east. Height about 17.5 m from OpenStreetMap (ODbL). Two ropes with 8 seat cabins.
// Storey heights, facades, openings and rope fittings are estimated.
import { createLeveled, addBox, addStrut, tube, lathe, slab, railing, walls, plate, cabin, steps, lamp, placedL, block, arc, seams, rect, GLASS, GLOW, TAU } from '../r7-a0/kit.mjs';

const WHITE = 0xd8d6d0, PALE = 0xc9cccb, STONE = 0xa39c90, STEEL = 0xb4babd, BLUE = 0x5b8399, PINK = 0xc89a86, YELLOW = 0xd2a548, TILE = 0xa9785e;

export function tongyeongCablecar() {
  const L = createLeveled({ seed: 21, emissive: [1, .84, .58] }), { b, d } = L;
  // Paved forecourt edge and stone base that takes up the slope.
  addBox(b, -19.5, 7, -6.5, -.3, 2.8, 9.4, STONE); addBox(b, -19.6, 7, -.3, -.02, 2.8, 9.5, TILE); for (let k = 1; k < 7; k++) addBox(d, -19.5 + k * 3.8, -19.35 + k * 3.8, -.02, -.005, 2.9, 9.4, 0xc4a68e); addBox(d, -19.5, 7, -.02, -.004, 6, 6.14, 0xc4a68e);
  steps(b, { x: -13, y: -1.2, z: 11.8, n: 8, rise: .15, run: .29, w: 12, foot: -6, hex: 0xb4ada0 });
  // West block: four storeys, each set back behind a planted ledge.
  const F = 3.5, back = -14, tiers = [[-34.5, 3], [-32.5, 1.2], [-31, -.6], [-30, -2.4]];
  tiers.forEach(([x0, z1], f) => {
    const y = f * F, ring = [[x0, back], [-6, back], [-6, z1], [x0, z1]];
    block(L, ring, { y0: y, floors: 1, h: F, low: f ? y : -6.5, par: .55, wall: WHITE, bay: 3.4, band: f ? .95 : .35, pierW: .5, skip: f ? [1] : [1], glass: 0x46626e, seed: f, mull: 2, base: STONE });
    if (f) for (let k = 0; k < 7; k++) { const x = x0 + 2 + k * (-9 - x0) / 7, z = z1 + .95, w = 1.3; addBox(b, x, x + w * 1.8, y + .02, y + .55, z - .3, z + .3, 0xbdb8ac); addBox(k % 2 ? d : b, x + .1, x + w * 1.8 - .1, y + .55, y + .95, z - .24, z + .24, k % 3 ? 0x76805a : 0x868a5e); }
  });
  const T = 4 * F;
  addBox(b, -17.5, -11, T, T + 3.4, -14.2, -8.4, WHITE); addBox(b, -17.8, -10.7, T + 3.4, T + 3.7, -14.5, -8.1, PALE);
  for (const x of [-16.4, -14.2, -12]) { lathe(b, x, -11.2, [[.8, T + 3.7], [.8, T + 4.3], [.2, T + 4.4]], 0x7f8789, { sides: 12 }); }
  for (const x of [-28, -25.2, -22.4]) { addBox(b, x - 1.1, x + 1.1, T, T + 1.5, -12.6, -11, 0xb3b6b3); for (let k = 1; k < 5; k++) addBox(d, x - 1.13, x + 1.13, T + k * .3, T + k * .3 + .05, -12.63, -10.97, 0x868b89, 0, { top: false }); }
  railing(d, [[-6.4, T + .5, -2.6], [-29.8, T + .5, -2.6], [-29.8, T + .5, -13.6]], { h: .7, gap: 2.4, bars: 2 });
  // Round front: glass storeys between white rings, wider toward the ground, open oval roof light on top.
  const cx = -1, cz = -2.2, N = 26, a0 = -.35, a1 = Math.PI + .35;
  const ringAt = (r, y0, y1, o0, o1, hex) => lathe(b, cx, cz, [[r + o0, y0], [r + o1, y0 + .06], [r + o1, y1 - .06], [r + o0, y1]], hex, { sides: N, from: a0, to: a1 });
  lathe(b, cx, cz, [[8.9, -5], [8.9, .05], [0, .06]], STONE, { sides: 32 });
  [8.7, 8.45, 8.2, 8].forEach((r, f) => { const y = f * F;
    for (let i = 0; i < N; i++) { const p = a0 + (a1 - a0) * i / N, q = p + (a1 - a0) / N, P = (a, s, h) => [cx + Math.cos(a) * s, h, cz + Math.sin(a) * s], m = (p + q) / 2, lit = (i * 5 + f * 3) % 7 === 0, nn = [Math.cos(m), 0, Math.sin(m)];
      b.pushQuad(lit ? GLOW : GLASS, P(p, r - .12, y + .1), P(q, r - .12, y + .1), P(q, r - .12, y + F), P(p, r - .12, y + F), lit ? 0xe8d3a6 : 0x567c8d, nn);
      addStrut(i % 2 ? d : b, P(p, r - .05, y + .1), P(p, r - .05, y + F - .5), .055, 0xd6d8d6); }
    lathe(d, cx, cz, [[r - .02, y + 1.0], [r + .02, y + 1.08]], 0xd6d8d6, { sides: N, from: a0, to: a1 });
    ringAt(r, y + F - .85, y + F + .25, -.12, f ? .3 : 1.5, f ? WHITE : PINK); });
  lathe(b, cx, cz, [[8.3, T], [8.3, T + .7], [7.9, T + .7], [7.9, T + .1], [4.4, T + .1]], WHITE, { sides: 36 });
  lathe(b, cx, cz, [[4.4, T + .1], [4.4, T + .75], [4.1, T + .8], [2, T + 1.5], [0, T + 1.75]], 0x4f6f7c, { sides: 24, bucket: GLASS }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; tube(b, [[4.25, .82], [2, 1.55], [.1, 1.8]].map(([r, y]) => [cx + Math.cos(a) * r, T + y, cz + Math.sin(a) * r]), .06, WHITE, { sides: 4 }); }
  // Entrance under the pink ring: doors and a blank sign.
  for (const s of [-2, 0, 2]) { addBox(d, cx + s - .04, cx + s + .04, .1, 2.6, cz + 8.62, cz + 8.78, 0x3d464b); } addBox(b, cx - 3.4, cx + 3.4, 3.0, 3.6, cz + 10.05, cz + 10.22, 0x3e5f73);
  for (const s of [-4, 0, 4]) lamp(L, cx + s, 2.58, cz + 9.0, .7, .08, .25);
  // East wing: two storeys with a roof light, stair ramp toward the neighbour.
  const east = [[6.5, -8], [20, -8], [20, 3.4], [6.5, 3.4]]; block(L, east, { floors: 2, h: 3.9, low: -4, par: .7, wall: WHITE, bay: 3.4, band: 1.2, pierW: .5, skip: [3], seed: 4, base: STONE });
  addBox(b, 10.5, 13, 7.8, 8.7, -5.6, 1, WHITE); addBox(b, 10.7, 12.8, 8.7, 8.8, -5.4, .8, 0x4f6f7c, GLASS); for (let k = 1; k < 5; k++) addBox(d, 10.6, 12.9, 8.78, 8.86, -5.5 + k * 1.3, -5.42 + k * 1.3, WHITE); for (const z of [-5, -2, 1]) addBox(b, 16, 17.2, 7.8, 8.8, z, z + 1.2, 0xb3b6b3);
  // Boarding hall behind, on the upper level: white walls, open mouth to the south, long yellow roof.
  const x0 = -4.5, x1 = 17.5, z0 = -22, z1 = -7.6, fy = 11, hall = rect(x0, x1, z0, z1);
  walls(hall, (e, i) => { if (i === 2) { e.quad(b, 0, e.len, 7, fy, 0, WHITE); return; } e.quad(b, 0, e.len, -3, fy + 2.2, 0, i === 0 ? PALE : WHITE); e.quad(b, 0, e.len, fy + 2.2, fy + 5.4, -.1, 0x55717c, GLASS); e.bar(b, 0, e.len, fy + 5.2, fy + 5.7, -.1, .15, WHITE);
    const n = Math.round(e.len / 2.4); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .12, Math.max(.12, e.len * k / n)); e.bar(b, s - .1, s + .1, fy + 2.2, fy + 5.4, -.1, .06, WHITE); } for (let y = 1; y < fy; y += 2.6) e.quad(d, 0, e.len, y, y + .05, .02, 0xaaa79e);
    if (i !== 2) for (let k = 0; k < 3; k++) { const s = e.len * (k + .5) / 3; e.quad(b, s - 1.4, s + 1.4, 2.2, 3.6, .03, 0x46626e, GLASS); e.bar(d, s - 1.5, s + 1.5, 2.08, 2.2, 0, .12, STEEL); } });
  slab(b, hall, fy, 0x9d9a92); addBox(b, x0, x1, fy - .4, fy + .05, z1, z1 + 1.6, WHITE, 0, { bottom: true });
  const roof = (u, v) => [x0 - .9 + (x1 - x0 + 1.8) * u, fy + 5.8 + 2.3 * Math.sin(Math.PI * (.12 + .7 * v)), z1 + 2.2 - (z1 - z0 + 3.2) * v];
  plate(b, roof, 1, 12, YELLOW, 0xc9c6bd, .4); seams(d, roof, 20, 6, 0xb98f3c, .035);
  for (const s of [x0, x1]) { const q = Array.from({ length: 9 }, (_, k) => { const v = .14 + .78 * k / 8, p = roof(.5, v); return [s, p[1] - .4, p[2]]; }); for (let k = 0; k < 8; k++) b.pushQuad(0, [s, fy + 5.6, q[k][2]], [s, fy + 5.6, q[k + 1][2]], q[k + 1], q[k], WHITE, [Math.sign(s - 5), 0, 0]); }
  for (const x of [x0 + .3, 2.5, 10.2, x1 - .3]) { tube(b, [[x, fy, z1 + .9], [x, roof(.5, .07)[1] - .4, z1 + .9]], .2, WHITE, { sides: 7 }); }
  for (let k = 0; k < 4; k++) for (const x of [1, 12]) addBox(b, x - .1, x + .1, fy + 5.6, fy + 5.7, -20 + k * 3, -18.4 + k * 3, 0xffe6b8, GLOW, { bottom: true });
  // Drive wheel, ropes toward the mountain (south south west) and cabins.
  const R = placedL(L, { x: 6.6, z: -13.2, y: fy, ry: -.5 }), ry = 4.35;
  lathe(R.b, 0, -3.4, [[2.3, 4.0], [2.45, 4.12], [2.45, 4.28], [2.3, 4.4]], 0xb88a2c, { sides: 20 }); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; addStrut(R.b, [0, 4.2, -3.4], [Math.cos(a) * 2.35, 4.2, -3.4 + Math.sin(a) * 2.35], .09, 0x6b747a); }
  addBox(R.b, -1, 1, 0, 3.9, -4.6, -2.2, 0x7f888d); addBox(R.b, -1.4, 1.4, 4.5, 5.1, -5.4, -1.4, 0x5d666c, 0, { bottom: true });
  for (const s of [-1, 1]) { addBox(R.b, s * 3.1 - .35, s * 3.1 + .35, 4.55, 5.0, -2, 7, PALE, 0, { bottom: true }); for (let k = 0; k < 9; k++) addBox(R.d, s * 3.1 - .45, s * 3.1 - .33, 4.3, 4.75, -1.6 + k, -1.2 + k, 0x2c3034);
    for (const z of [-1, 6]) addStrut(R.b, [s * 3.1, 5, z], [s * 3.1, 6.6, z], .09, 0x7f888d); for (const o of [0, .45]) tube(R.b, [[s * 3.1 + o, 4.5 + o * .8, 7], [s * 3.1 + o, 5.9 + o * .8, 24]], .04, 0x3c4348, { sides: 4 }); }
  const loop = arc(0, -3.4, 3.1, Math.PI, TAU, 10).map(([x, z]) => [x, ry, z]); tube(R.b, [[-3.1, ry, 7], ...loop, [3.1, ry, 7]], .08, 0x5d666c, { sides: 4 });
  cabin(R, { x: -3.1, y: ry - .05, z: 5.2, hex: 0xb8403a }); cabin(R, { x: 3.1, y: ry - .05, z: 1.4, hex: BLUE }); cabin(R, { x: -3.1, y: ry - .05, z: -.8, hex: 0xc9a23a }); cabin(R, { x: 3.1, y: 5.1, z: 16, hex: 0x4f8a5c });
  railing(d, [[x0 + .4, fy, z1 + 1.4], [3, fy, z1 + 1.4]], { h: 1.1, gap: 1.8 }); railing(d, [[11, fy, z1 + 1.4], [x1 - .4, fy, z1 + 1.4]], { h: 1.1, gap: 1.8 });
  return L;
}
