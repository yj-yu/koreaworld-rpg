// Mireuksan cable car, lower station (Tongyeong). x along the hall, z south, turned to the map outline.
import { createLeveled, addBox, addStrut, tube, lathe, slab, edge, walls, windowGrid, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, plate, cabin, steps, lamp } from './kit.mjs';

const WALL = 0xcfcdc6, GREY = 0x8d959a, DARK = 0x4a5157, BLUE = 0x3f7396, STONE = 0xa39c90, STEEL = 0xb4babd;

export function tongyeongCablecar() {
  const R = createLeveled({ seed: 21 }), L = placedL(R, { ry: .105 }), { b, d } = L;
  // Ground hall and first floor, 46.5 by 19 m.
  const X = 23.2, Z = 9.4, ring = [[-X, -Z], [-3, -Z], [-3, -Z + 6], [2, -Z + 6], [2, -Z], [X, -Z], [X, Z - .6], [14.5, Z], [11, Z + 4.4], [5.5, Z + 6.6], [2, Z + 4.4], [.8, Z], [-X, Z]];
  walls(ring, (e, i) => {
    e.quad(b, 0, e.len, -5, .5, .06, STONE);
    e.quad(b, 0, e.len, .5, 4.7, 0, i >= 7 && i <= 10 ? DARK : WALL);
    if (i === 0 || i === 4) { // service side: high windows and a roller door
      for (let s = 1.6; s < e.len - 6; s += 3.2) { e.quad(b, s, s + 2, 2.6, 3.9, .04, 0x3d5566, GLASS); e.bar(b, s - .1, s + 2.1, 2.45, 2.6, 0, .14, GREY); e.bar(d, s + .96, s + 1.04, 2.6, 3.9, .04, .1, 0xd2d2ce); }
      e.bar(b, e.len - 4.6, e.len - 1.2, .02, 3.3, 0, .06, 0x9aa2a6); for (let y = .4; y < 3.2; y += .35) e.bar(d, e.len - 4.55, e.len - 1.25, y, y + .04, .06, .09, 0x7f888d);
    } else if (e.len > 2.4) { // shop and ticket hall glazing
      const n = Math.round(e.len / 3);
      for (let k = 0; k < n; k++) {
        const s = e.len / n * k + .22, t = e.len / n * (k + 1) - .22;
        e.quad(b, s, t, .55, 4.1, .05, k % 3 === 1 ? 0xffe2ae : 0x3d5566, k % 3 === 1 ? GLOW : GLASS);
        e.bar(d, (s + t) / 2 - .035, (s + t) / 2 + .035, .55, 4.1, .05, .13, 0xd2d2ce);
        e.bar(d, s, t, 2.75, 2.83, .05, .12, 0xd2d2ce);
        e.bar(d, s, t, .5, .62, .05, .16, 0xd2d2ce);
      }
    }
    e.bar(b, 0, e.len, 4.7, 5.2, 0, .35, GREY);
    if (e.len > 2.4) windowGrid(L, e, { s0: .25, s1: e.len - .25, y0: 5.2, y1: 9.1, rows: 1, cols: Math.max(1, Math.round(e.len / 2.6)), wall: WALL, spandrel: .3, pierW: .14, lit: c => (c * 7 + i) % 5 === 0 });
    e.quad(b, 0, .25, 5.2, 9.1, 0, WALL); e.quad(b, e.len - .25, e.len, 5.2, 9.1, 0, WALL);
    if (e.len <= 2.4) e.quad(b, .25, e.len - .25, 5.2, 9.1, 0, WALL);
    e.bar(b, 0, e.len, 9.1, 9.6, 0, .25, GREY);
    for (let s = 1.3; s < e.len - .5; s += 1.3) e.bar(d, s - .012, s + .012, 9.12, 9.58, .25, .27, 0x6e767b);
  });
  slab(b, ring, 9.6, 0x9a9890);
  // Entrance canopy, doors and the wide front stairs on the plaza side (south).
  const cz = Z;
  addBox(b, -17.5, -6.5, 4.0, 4.35, cz, cz + 4.4, 0xc6c9c8, 0, { bottom: true });
  addBox(b, -17.5, -6.5, 3.55, 4.0, cz + 4.2, cz + 4.4, BLUE);
  addBox(b, -15.8, -8.2, 4.35, 5.6, cz + 3.9, cz + 4.1, 0x2f5f85); // blank sign
  for (const x of [-17, -7]) tube(b, [[x, -1, cz + 3.9], [x, 4, cz + 3.9]], .16, STEEL, { sides: 8 });
  for (let k = 0; k < 4; k++) lamp(L, -15.6 + k * 2.4, 3.9, cz + 2.2, .9, .08, .3);
  for (const x of [-13.1, -11.9]) addBox(d, x - .03, x + .03, .9, 1.7, cz + .12, cz + .2, 0x30363a); // door pulls
  steps(b, { x: -12, y: -.45, z: cz + 6, n: 3, rise: .15, run: .4, w: 12, foot: -2 });
  addBox(b, -18, -6, -4, 0, cz, cz + 4.8, 0xb4b0a6);
  // Boarding deck on the roof: open hall, bull wheels, cabins. The rope leaves to the south-south-west.
  const T = placedL(L, { x: 4, z: 1.5, y: 9.6, ry: -.36 });
  addBox(T.b, -7.8, 7.8, -.3, .35, -12.4, 13.6, 0xaaa79f, 0, { bottom: true });
  addBox(T.d, -7.8, -4.9, .35, .37, -12, 13.5, 0xc9a93c); addBox(T.d, 4.9, 7.8, .35, .37, -12, 13.5, 0xc9a93c);
  for (const x of [-7.3, 7.3]) for (let k = 0; k < 5; k++) {
    const z = -11.4 + k * 5.8;
    tube(T.b, [[x, 0, z], [x * 1.02, 5.2, z]], .19, 0xd0d2d0, { sides: 7 });
    addStrut(T.b, [x, 3.6, z], [x * .72, 6.2, z], .1, 0xd0d2d0);
    if (k < 4) { // glass side screens
      T.b.pushQuad(GLASS, [x, .5, z + .2], [x, .5, z + 5.6], [x, 3.3, z + 5.6], [x, 3.3, z + .2], 0x6f94a6);
      for (let q = 1; q < 4; q++) addBox(T.d, x - .04, x + .04, .4, 3.35, z + q * 1.45 - .03, z + q * 1.45 + .03, 0xd2d4d2);
      addBox(T.b, x - .07, x + .07, 3.3, 3.42, z, z + 5.8, 0xd2d4d2);
    }
  }
  // One long roof, bent like a wave, higher to the open mouth.
  const roofY = t => 5.4 + 1.9 * t * t + .5 * Math.sin(t * 5);
  plate(T.b, (u, v) => { const x = -9.6 + 19.2 * u, t = 1 - v; return [x, roofY(t) + 1.55 * Math.cos((u - .5) * Math.PI * .92), -14.5 + 32 * t]; }, 12, 12, 0x9fb3bd, 0xd2d1cb, .32);
  for (let k = 0; k <= 16; k++) { const u = k / 16, x = -9.6 + 19.2 * u, y = t => roofY(t) + 1.55 * Math.cos((u - .5) * Math.PI * .92) + .03; // standing seams
    tube(T.d, [0, .25, .5, .75, 1].map(t => [x, y(t), -14.5 + 32 * t]), .035, 0x8ba0ab, { sides: 3 }); }
  for (let k = 0; k < 6; k++) for (const x of [-5.4, 5.4]) addBox(T.b, x - .1, x + .1, 5.75 + .3 * k / 6, 5.83 + .3 * k / 6, -11 + k * 4.4, -8.6 + k * 4.4, 0xffe6b8, GLOW, { bottom: true });
  // Drive: bull wheel, rails and tyre conveyors.
  lathe(T.b, 0, -7.2, [[2.3, 4.0], [2.45, 4.12], [2.45, 4.28], [2.3, 4.4]], 0xb88a2c, { sides: 24 });
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; addStrut(T.b, [0, 4.2, -7.2], [Math.cos(a) * 2.35, 4.2, -7.2 + Math.sin(a) * 2.35], .09, 0x6b747a); }
  addBox(T.b, -1.1, 1.1, .35, 3.9, -8.4, -6, 0x7f888d); addBox(T.b, -1.5, 1.5, 4.5, 5.2, -9.6, -4.8, 0x5d666c, 0, { bottom: true });
  const loop = []; for (let k = 0; k <= 12; k++) { const a = Math.PI + k * Math.PI / 12; loop.push([Math.cos(a) * 3.1, 4.35, -7.2 + Math.sin(a) * 3.1]); }
  tube(T.b, [[-3.1, 4.35, 14], ...loop, [3.1, 4.35, 14]], .09, 0x5d666c, { sides: 4 });
  for (const s of [-1, 1]) {
    addBox(T.b, s * 3.1 - .35, s * 3.1 + .35, 4.55, 5.0, -5, 13, 0xc6c9c8, 0, { bottom: true });
    for (let k = 0; k < 14; k++) addBox(T.d, s * 3.1 - .45, s * 3.1 - .33, 4.3, 4.75, -4.6 + k * 1.25, -4.1 + k * 1.25, 0x2c3034);
    for (const z of [-3, 5, 12]) { addStrut(T.b, [s * 3.1, 5, z], [s * 3.1, 7.4, z], .09, 0x7f888d); }
    // Two carrying ropes and one hauling rope to the mountain, cut short.
    for (const o of [0, .45]) tube(T.b, [[s * 3.1 + o, 4.5 + o * .8, 13], [s * 3.1 + o, 5.2 + o * .8, 21]], .035, 0x3c4348, { sides: 4 });
  }
  cabin(T, { x: -3.1, y: 4.25, z: 9.5, hex: 0xb8403a }); cabin(T, { x: -3.1, y: 4.25, z: 3, hex: 0xc9a23a });
  cabin(T, { x: 3.1, y: 4.25, z: 6, hex: 0x3f7396 }); cabin(T, { x: 3.1, y: 4.25, z: -1, hex: 0xcfcdc6 }); cabin(T, { x: -3.1, y: 4.25, z: -3.4, hex: 0x4f8a5c });
  // Glass front rail at the mouth.
  for (const s of [-1, 1]) { const x0 = s * 4.6, x1 = s * 7.6; T.b.pushQuad(GLASS, [x0, .35, 13.5], [x1, .35, 13.5], [x1, 1.5, 13.5], [x0, 1.5, 13.5], 0x7fa0ae); addBox(T.b, x0, x1, 1.48, 1.56, 13.45, 13.55, STEEL); }
  // Viewing terrace on the west half, lift and stair core on the north-east.
  railing(d, [[-3.2, 9.6, 9], [-22.9, 9.6, 9], [-22.9, 9.6, -9], [-3.4, 9.6, -9]], { h: 1.2, gap: 2.2 });
  walls(ring, (e, i) => { if (i === 12 || i === 11 || i === 0) e.bar(b, i === 0 ? 0 : .3, e.len, 9.6, 9.85, -.2, .02, GREY); });
  addBox(b, 15.5, 22.6, 9.6, 13.4, -8.8, -1.8, WALL); addBox(b, 15.2, 22.9, 13.4, 13.75, -9.1, -1.5, GREY);
  addBox(b, 17.4, 20.2, 13.75, 15.4, -7.6, -3.4, 0xb7b6b0); 
  const c = edge([22.6, -1.8], [15.5, -1.8], -1);
  for (const s of [.8, 3.9]) { c.quad(b, s, s + 2.4, 10.6, 12.8, .04, 0x3d5566, GLASS); c.bar(d, s, s + 2.4, 10.5, 10.62, .04, .12, 0xd2d2ce); c.bar(d, s + 1.16, s + 1.24, 10.6, 12.8, .04, .1, 0xd2d2ce); }
  for (const [x, z] of [[-19, -5], [-16.4, -5], [-13.8, -5]]) { addBox(b, x - 1, x + 1, 9.75, 11, z - .75, z + .75, 0xb7b9b7); lathe(d, x, z, [[.6, 11.02], [.6, 11.12], [.1, 11.12]], 0x50575c, { sides: 10 }); }
  for (const [x, z] of [[-20, 4], [-15, 5.5], [-10, 4]]) { // terrace parasols and tables
    tube(d, [[x, 9.6, z], [x, 12, z]], .04, 0xd2d2ce, { sides: 5 }); lathe(d, x, z, [[1.5, 11.6], [.05, 12.2]], 0xc8c2b2, { sides: 8, hard: true }); lathe(d, x, z, [[.6, 10.35], [.6, 10.4], [0, 10.4]], 0x9b7a55, { sides: 8 });
  }
  return R;
}
