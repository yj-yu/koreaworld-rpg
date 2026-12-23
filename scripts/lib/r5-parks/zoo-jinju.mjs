// Jinyangho zoo in Jinju on its real hillside: entrance above the car park, round house, and the long row of
// animal houses with turquoise shade roofs along the upper terrace. Plan read from an aerial view (viewed only,
// nothing stored). Map point 35.17661, 128.03627: https://mom-mom.net/travel/places/6348c290fa6abbe4ceea82a4 .
// Fountain, guide map and tiger seat: https://xn--ok0b236bp0a.com/place/11661 .
// Estimated: every height, the gate design, wall colours, cage bars and what each roof covers.
import { createLeveled, lathe, tube, ribbon, addBox, addStrut, surface, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, win, rail, plate, lamp, gable, letters } from './common.mjs';

const STONE = 0xa39c8e, CON = 0xc2bdb1, GREEN = 0x4c6e55, CREAM = 0xd2c8b2, TIGER = 0xc9873f, DARK = 0x37332e;
const BRICK = 0x94604d, TEAL = 0x5fb3a4, BLUE = 0x4a9bb0;

// Ground heights (m, terrain model) every 6 m from x -36, z -30, before the shift to the pivot.
const G = [
  [111.5, 112.7, 113.6, 114.2, 114.7, 115.0, 115.2, 115.3, 115.6, 116.0, 116.3, 116.7, 116.9, 116.8, 116.6, 116.2, 115.8, 115.2, 114.6, 113.8, 113.0, 112.3, 111.7],
  [111.8, 112.9, 113.7, 114.2, 114.6, 115.0, 115.3, 115.6, 116.0, 116.3, 116.6, 116.8, 116.9, 116.9, 116.8, 116.5, 116.0, 115.3, 114.6, 113.8, 113.1, 112.5, 111.9],
  [111.9, 112.8, 113.6, 114.1, 114.5, 114.9, 115.3, 115.6, 116.0, 116.4, 116.6, 116.6, 116.7, 116.7, 116.6, 116.4, 115.8, 115.1, 114.4, 113.6, 112.9, 112.3, 111.8],
  [111.7, 112.5, 113.3, 113.7, 114.2, 114.5, 114.9, 115.3, 115.6, 115.9, 116.0, 116.0, 116.0, 116.0, 116.0, 115.8, 115.3, 114.7, 114.1, 113.3, 112.6, 111.9, 111.3],
  [111.3, 112.1, 112.9, 113.4, 113.7, 114.1, 114.5, 114.8, 115.0, 115.1, 115.2, 115.2, 115.2, 115.2, 115.2, 115.1, 114.7, 114.2, 113.6, 112.8, 112.1, 111.3, 110.5],
  [111.0, 111.8, 112.5, 113.0, 113.3, 113.5, 113.8, 114.1, 114.2, 114.2, 114.2, 114.3, 114.4, 114.5, 114.5, 114.3, 114.0, 113.6, 113.0, 112.3, 111.4, 110.5, 109.6],
  [110.6, 111.4, 112.1, 112.4, 112.6, 112.7, 112.9, 113.0, 113.0, 113.0, 113.1, 113.3, 113.6, 113.7, 113.7, 113.5, 113.3, 112.9, 112.2, 111.5, 110.6, 109.6, 108.5],
  [110.2, 110.9, 111.6, 111.8, 111.9, 111.9, 112.0, 112.0, 111.9, 111.9, 112.0, 112.2, 112.5, 112.7, 112.7, 112.6, 112.4, 112.0, 111.3, 110.6, 109.7, 108.6, 107.5],
  [109.8, 110.3, 110.9, 111.1, 111.1, 111.1, 111.1, 111.1, 111.0, 110.8, 110.8, 111.0, 111.2, 111.4, 111.6, 111.5, 111.3, 110.9, 110.3, 109.5, 108.6, 107.5, 106.3],
  [109.4, 109.8, 110.2, 110.3, 110.4, 110.3, 110.3, 110.3, 110.1, 109.8, 109.7, 109.7, 109.8, 110.0, 110.3, 110.3, 110.1, 109.7, 109.1, 108.4, 107.5, 106.4, 105.2],
  [109.0, 109.2, 109.5, 109.6, 109.6, 109.5, 109.5, 109.4, 109.2, 108.9, 108.7, 108.5, 108.5, 108.7, 109.0, 109.2, 109.0, 108.6, 108.0, 107.2, 106.3, 105.2, 104.0],
  [108.5, 108.6, 108.8, 108.8, 108.8, 108.7, 108.5, 108.3, 108.1, 108.0, 107.8, 107.6, 107.3, 107.5, 107.8, 108.0, 107.8, 107.4, 106.8, 106.0, 105.1, 104.1, 102.9],
  [108.1, 108.1, 108.2, 108.2, 108.2, 108.0, 107.8, 107.4, 107.2, 107.1, 107.0, 106.7, 106.3, 106.4, 106.7, 106.8, 106.6, 106.2, 105.5, 104.8, 103.9, 102.8, 101.7]
];
const DX = 20, DZ = 4, Y0 = 113.4;
function ground(x, z) {
  const u = Math.max(0, Math.min(21.999, (x + 36) / 6)), v = Math.max(0, Math.min(11.999, (z + 30) / 6)), i = u | 0, j = v | 0, s = u - i, t = v - j;
  return (G[j][i] * (1 - s) + G[j][i + 1] * s) * (1 - t) + (G[j + 1][i] * (1 - s) + G[j + 1][i + 1] * s) * t - Y0;
}

/** Paved path along a line, following the ground, with a low kerb face. */
function path(b, pts, w, hex) {
  const at = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5);
    for (let k = 0; k < n; k++) at.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  }
  at.push(pts.at(-1));
  const side = at.map(([x, z], i) => {
    const p = at[Math.max(0, i - 1)], q = at[Math.min(at.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2;
    return [-1, 1].map(k => [x + nx * k, ground(x + nx * k, z + nz * k) + .2, z + nz * k]);
  });
  for (let i = 0; i + 1 < side.length; i++) {
    const [a, c] = side[i], [e, f] = side[i + 1], low = p => [p[0], p[1] - .7, p[2]];
    b.pushQuad(0, a, e, f, c, i % 2 ? hex : hex - 0x040303, [0, 1, 0]);
    b.pushQuad(0, a, low(a), low(e), e, 0x8d877b); b.pushQuad(0, c, low(c), low(f), f, 0x8d877b);
  }
}

/** Barred enclosure x0..x1, z0 (back) .. z1 (front, toward the path), floor y. Bars on the front and open sides. */
function bars({ b, d }, x0, x1, z0, z1, y, h, { step = .55, hex = GREEN, roof = true, sides = [1, 1] } = {}) {
  const run = (p, q, n) => {
    for (const v of [.55, h * .55, h]) ribbon(b, [[p[0], y + v, p[1]], [q[0], y + v, q[1]]], .08, hex);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ax = [(q[0] - p[0]) / l, 0, (q[1] - p[1]) / l];
    for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; ribbon(i % 3 ? d : b, [[x, y + .5, z], [x, y + h, z]], i % 6 ? .04 : .1, hex, { across: ax }); }
  };
  run([x0, z1], [x1, z1], Math.round((x1 - x0) / step));
  if (sides[0]) run([x0, z0], [x0, z1], Math.round((z1 - z0) / 1.1));
  if (sides[1]) run([x1, z0], [x1, z1], Math.round((z1 - z0) / 1.1));
  if (roof) for (let i = 0; i <= 4; i++) { const z = z0 + (z1 - z0) * i / 4; ribbon(b, [[x0, y + h, z], [x1, y + h, z]], .08, hex, { across: [0, 0, 1] }); }
  addBox(b, x0, x1, y - 1.2, y + .55, z1 - .12, z1 + .12, CON);
}

/** Sloping shade roof of coloured sheet on posts, high at the back. */
function shade({ b, d }, x0, x1, z0, z1, y, hi, lo, hex) {
  const n = Math.max(2, Math.round((x1 - x0) / 2.6));
  for (let i = 0; i < n; i++) {
    const p = x0 + (x1 - x0) * i / n, q = x0 + (x1 - x0) * (i + 1) / n, c = i % 3 === 1 ? hex + 0x060606 : hex;
    b.pushQuad(0, [p, y + hi, z0], [q, y + hi, z0], [q, y + lo, z1], [p, y + lo, z1], c, [0, 1, .3]);
    ribbon(d, [[p, y + hi + .05, z0], [p, y + lo + .05, z1]], .09, 0xd3d6d0, { across: [1, 0, 0] });
  }
  ribbon(b, [[x0, y + lo - .06, z1 + .02], [x1, y + lo - .06, z1 + .02]], .2, 0xdad7cc); ribbon(b, [[x0, y + hi - .06, z0], [x1, y + hi - .06, z0]], .2, 0xdad7cc);
  for (const x of [x0 + .1, x1 - .1]) ribbon(b, [[x, y + hi - .08, z0], [x, y + lo - .08, z1]], .18, 0xdad7cc);
  for (let i = 0; i <= Math.ceil(n / 2); i++) { const x = x0 + .15 + (x1 - x0 - .3) * i / Math.ceil(n / 2); addStrut(b, [x, y - 1, z1 - .25], [x, y + lo - .1, z1 - .25], .06, 0x7d8a86); }
}

/** Keeper house: plastered box with flat roof slab, doors to the yard. */
function house(L, x0, x1, z0, z1, y, h, wall, roof) {
  const { b } = L, f = south(x0, x1, z1), w = x1 - x0, n = Math.max(1, Math.round(w / 3.4));
  addBox(b, x0, x1, y - 1.5, y + h, z0, z1, wall, 0, { top: false });
  plate(b, x0 - .35, x1 + .35, y + h, y + h + .22, z0 - .3, z1 + .5, roof);
  for (const e of [f, north(x0, x1, z0), east(z0, z1, x1), west(z0, z1, x0)]) e.quad(b, 0, e.len, y - .4, y + .8, .015, 0x8f9a86);
  for (let i = 0; i < n; i++) {
    const s = w * (i + .5) / n;
    f.quad(b, s - 1.15, s - .25, y + .02, y + 1.9, .03, 0x4d4f4a); f.quad(L.d, s - 1.08, s - .32, y + .1, y + 1.82, .045, 0x5d6660);
    win(L, f, s + .25, y + 1.2, 1, .8, { glow: i === 1 });
  }
}

/** Log platform and climbing trunk inside a yard. */
function perch(b, x, z, y) {
  tube(b, [[x, y, z], [x + .6, y + 1.5, z - .3], [x + 1.9, y + 2.4, z + .2]], t => .13 - .07 * t, 0x7d6a55, { sides: 5 });
  plate(b, x + 1.4, x + 3, y + 1, y + 1.12, z - .8, z + .3, 0x8f7452);
  for (const q of [x + 1.5, x + 2.9]) for (const w of [z - .7, z + .2]) addStrut(b, [q, y, w], [q, y + 1, w], .05, 0x6f5a45);
}

export function zooJinju() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 }, emissive: [1, .84, .58] }), { b, d } = L;
  place(L, { x: -DX, z: -DZ }, () => site(L, b, d));
  return L;
}

function site(L, b, d) {
  // Brick paths: entrance slope, row front, and the lower way back.
  path(b, [[-27, 33], [-20, 24.5], [-10, 15.5], [0, 6.5], [6, 0], [12, -4.5]], 6.5, BRICK);
  path(b, [[4, -6.6], [40, -7.6], [63, -10], [93, -11.6]], 3.4, 0x9c8a78);
  path(b, [[9, -2.5], [24, 4], [46, 9], [60, 19.5], [76, 13], [89, 3], [92, -8]], 3, 0x8f6a58);

  // Gate, ticket office, turnstiles: front faces the car park to the south west.
  place(L, { x: -27, y: ground(-27, 33) + .1, z: 33, ry: Math.atan2(.8, -.6) }, () => place(L, { z: 10.6 }, () => {
  // Entrance: two stone clad piers and a curved sign beam, letters in relief.
  for (const x of [-6.4, 4.2]) {
    addBox(b, x, x + 2.2, -1, 4.6, -11.6, -9.6, STONE);
    for (let r = 0; r < 9; r++) for (const e of [north(x, x + 2.2, -11.6), south(x, x + 2.2, -9.6), east(-11.6, -9.6, x + 2.2), west(-11.6, -9.6, x)])
      for (let c = 0; c < 3; c++) { const s = c * .74 + (r % 2 ? .1 : .02), q = [0x8f887a, 0xb1aa9b, 0x9a8f7c, 0xa8a59b][(r * 5 + c * 3) % 4]; if (s + .62 < e.len + .01) e.quad(c + r & 1 ? b : d, s, s + .62, r * .5 + .1, r * .5 + .53, .015, q); }
    plate(b, x - .15, x + 2.35, 4.6, 4.85, -11.75, -9.45, CON);
  }
  const arc = t => 5.35 + 1.3 * Math.sin(Math.PI * t), N = 14, X = t => -6.9 + 13.8 * t;
  for (let i = 0; i < N; i++) {
    const [p, q] = [i / N, (i + 1) / N];
    for (const [z, n] of [[-11.1, -1], [-10.1, 1]]) b.pushQuad(0, [X(p), 4.85, z], [X(q), 4.85, z], [X(q), arc(q), z], [X(p), arc(p), z], GREEN, [0, 0, n]);
    b.pushQuad(0, [X(p), arc(p), -11.2], [X(q), arc(q), -11.2], [X(q), arc(q), -10], [X(p), arc(p), -10], CREAM, [0, 1, 0]);
    for (const z of [-11.21, -9.99]) b.pushQuad(0, [X(p), arc(p) - .22, z], [X(q), arc(q) - .22, z], [X(q), arc(q), z], [X(p), arc(p), z], CREAM, [0, 0, Math.sign(z + 10.6)]);
  }
  b.pushQuad(0, [-6.9, 4.86, -11.1], [6.9, 4.86, -11.1], [6.9, 4.86, -10.1], [-6.9, 4.86, -10.1], CREAM, [0, -1, 0]);
  for (const x of [-6.9, 6.9]) b.pushQuad(0, [x, 4.85, -11.1], [x, 5.35, -11.1], [x, 5.35, -10.1], [x, 4.85, -10.1], GREEN, [Math.sign(x), 0, 0]);
  letters(b, north(-6.9, 6.9, -11.1), '동물원', 6.9, 5.08, 1.15, 0xdad5c6, .05);
  letters(b, south(-6.9, 6.9, -10.1), '동물원', 6.9, 5.08, 1.15, 0xdad5c6, .05);
  for (const x of [-3, 0, 3]) lamp(b, x, 4.78, -10.6, 0xd8c69c, .13);
  // Turnstile rails in the opening.
  for (const x of [-2.4, 0, 2.4]) { addBox(b, x - .12, x + .12, 0, 1, -11.4, -9.8, 0x8d9699); ribbon(d, [[x + .12, .85, -10.6], [x + .8, .85, -10.6]], .05, 0xb4babb); }

  // Ticket office beside the gate.
  addBox(b, 7.2, 11.6, -1, 3, -11.8, -8.4, CREAM, 0, { top: false });
  for (const e of [north(7.2, 11.6, -11.8), south(7.2, 11.6, -8.4), east(-11.8, -8.4, 11.6), west(-11.8, -8.4, 7.2)]) e.quad(b, 0, e.len, 0, .7, .02, 0x8b6f56);
  gable(b, 7.2, 11.6, -11.8, -8.4, 3, 1.15, .5, 0x5c6a62, { wall: CREAM });
  const t = north(7.2, 11.6, -11.8);
  win(L, t, .5, 1.05, 1.4, 1.1, { glow: true }); win(L, t, 2.5, 1.05, 1.4, 1.1);
  t.bar(b, .3, 4.1, .92, 1.02, 0, .35, CON);
  win(L, east(-11.8, -8.4, 11.6), 1, 1.1, 1.3, 1); south(7.2, 11.6, -8.4).quad(b, 1.6, 2.5, .06, 2.1, .03, 0x6b5a48); win(L, west(-11.8, -8.4, 7.2), 1, 1.1, 1.3, 1);

  }));
  place(L, { x: -26.3, y: ground(-25, 22) + .05, z: 12.6, ry: Math.atan2(.8, -.6) }, () => {
  // Guide map board and the tiger on its bench (both in visitor notes).
  for (const x of [-13, -10.4]) addStrut(b, [x, 0, -10.5], [x, 2.5, -10.5], .07, 0x6f5a45);
  gable(b, -13.1, -10.3, -10.8, -10.2, 2.5, .3, .15, 0x5b4c3d, { t: .06 });
  plate(b, -12.95, -10.45, .9, 2.35, -10.56, -10.44, 0x6f5a45);
  for (const e of [north(-12.85, -10.55, -10.56), south(-12.85, -10.55, -10.44)]) { e.quad(b, 0, 2.3, 1, 2.25, .01, 0xb9c4a2); e.quad(d, .3, 2, 1.3, 1.36, .02, 0xd9d3c0); e.quad(d, .9, .96, 1.1, 2.1, .02, 0xd9d3c0); e.quad(d, 1.2, 1.8, 1.55, 1.95, .02, 0x7f9aa0); e.quad(d, .3, .7, 1.6, 2, .02, 0x7b9464); }
  place(L, { x: -10.5, y: .06, z: -5.4, ry: 2.8 }, () => {
    plate(b, -1.3, 1.3, .4, .48, -.25, .3, 0x8a6a48); plate(b, -1.3, 1.3, .6, .95, -.36, -.3, 0x8a6a48);
    for (const x of [-1.1, 1.1]) addBox(b, x - .05, x + .05, 0, .9, -.34, .25, 0x55585a);
    const ball = (x, y, z, r, k, hex, s = 9, q = b) => surface(q, (u, v) => { const a = u * 2 * Math.PI, p = (v - .5) * Math.PI; return [x + r * Math.cos(p) * Math.cos(a), y + r * k * Math.sin(p), z - r * Math.cos(p) * Math.sin(a)]; }, s, 6, hex);
    ball(.45, .95, .02, .36, 1.35, TIGER); ball(.45, 1.6, .08, .29, .95, TIGER);
    ball(.45, 1.5, .33, .12, .8, 0xd8d2c4, 6); ball(.45, .92, .16, .27, 1.5, 0xd8d2c4, 7);
    for (const k of [-1, 1]) { ball(.45 + k * .2, 1.85, .05, .09, 1, TIGER, 6); tube(b, [[.45 + k * .3, 1.2, .1], [.45 + k * .42, .8, .3], [.45 + k * .3, .55, .45]], .1, TIGER, { sides: 6 }); tube(b, [[.45 + k * .18, .58, .2], [.45 + k * .2, .55, .6], [.45 + k * .2, .08, .62]], .13, TIGER, { sides: 6 }); ball(.45 + k * .1, 1.66, .34, .035, 1, DARK, 5, d); for (let i = 0; i < 3; i++) ribbon(d, [[.45 + k * .1, 1.75 + i * .05, .33 - i * .04], [.45 + k * .22, 1.72 + i * .05, .26 - i * .04]], .02, DARK); }
    // Stripes round the back and sides.
    for (const [y, r] of [[.72, .3], [.92, .375], [1.12, .335], [1.52, .3], [1.68, .29]]) ribbon(b, Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (.93 + i * .228); return [.45 + Math.cos(a) * r, y + (i % 2) * .03, (y > 1.4 ? .08 : .02) + Math.sin(a) * r]; }), .05, DARK);
    ball(.45, 1.56, .44, .035, 1, DARK, 5, d);
  });

  });

  // House with a red tiled gable roof beside the entrance slope.
  const rx = 3.4, rz = 14.4, ry0 = ground(rx, rz) + .3;
  place(L, { x: rx, y: ry0, z: rz, ry: .52 }, () => {
    addBox(b, -4.2, 4.2, -2.2, 2.9, -2.6, 2.6, CREAM, 0, { top: false });
    gable(b, -4.2, 4.2, -2.6, 2.6, 2.9, 1.7, .7, 0xa8604f, { wall: CREAM });
    for (let i = 0; i < 24; i++) for (const k of [-1, 1]) { const x = -4.8 + i * .418, s = 1.7 / 2.6; ribbon(d, [[x, 2.9 - s * .7 + .2, k * 3.3], [x, 4.8, 0]], .09, i % 3 ? 0x96523f : 0xb87160, { across: [1, 0, 0] }); }
    ribbon(b, [[-4.9, 4.83, 0], [4.9, 4.83, 0]], .3, 0x7d4436, { across: [0, 0, 1] });
    for (const e of [north(-4.2, 4.2, -2.6), south(-4.2, 4.2, 2.6), east(-2.6, 2.6, 4.2), west(-2.6, 2.6, -4.2)]) { e.quad(b, 0, e.len, -.5, .6, .02, 0x8b6f56); win(L, e, .7, 1, 1.5, 1.2, { glow: e.len > 6 }); win(L, e, e.len - 2.2, 1, 1.5, 1.2); }
    for (const e of [north(-4.2, 4.2, -2.6)]) { e.quad(b, 3.5, 4.9, 0, 2.2, .03, 0x5a4a3c); e.quad(d, 3.6, 4.15, .5, 2.1, .045, 0x4b6272); e.quad(d, 4.25, 4.8, .5, 2.1, .045, 0x4b6272); }
  });

  // Round house: slate cone on a ring of posts, a pale crescent canopy round its upper side.
  const cx = 3.5, cz = 27.5, cy = ground(cx, cz - 3) + .2, S = 20;
  lathe(b, cx, cz, [[5.6, cy - 3], [5.6, cy + .15], [0, cy + .15]], STONE, { sides: S, hard: true });
  lathe(b, cx, cz, [[4, cy + .1], [4, cy + 3]], CREAM, { sides: S, hard: true });
  for (let i = 0; i < S; i++) {
    const a = i / S * 2 * Math.PI, m = a + Math.PI / S, c = [0x55585a, 0x5d6062, 0x505355][i % 3], r = (q, k) => [cx + Math.cos(q) * k, cz + Math.sin(q) * k], [e, f] = [a, a + 2 * Math.PI / S];
    const pt = (q, k, y) => { const [x, z] = r(q, k); return [x, cy + y, z]; };
    b.pushQuad(0, pt(e, 6.2, 2.9), pt(f, 6.2, 2.9), pt(f, 3, 4.6), pt(e, 3, 4.6), c, [Math.cos(m), 1.5, Math.sin(m)]);
    b.pushTri(0, pt(e, 3, 4.6), pt(f, 3, 4.6), pt(m, 0, 6.1), c, [Math.cos(m), 1.5, Math.sin(m)]);
    b.pushQuad(0, pt(e, 6.2, 2.7), pt(f, 6.2, 2.7), pt(f, 6.2, 2.9), pt(e, 6.2, 2.9), 0x7d5f48, [Math.cos(m), 0, Math.sin(m)]);
    b.pushQuad(0, pt(e, 6.2, 2.7), pt(f, 6.2, 2.7), pt(f, 4, 3), pt(e, 4, 3), 0x8a6a4e, [0, -1, 0]);
    ribbon(d, [pt(e, 6.2, 2.95), pt(e, 3, 4.65), pt(e, .1, 6.14)], .12, 0x43474a, { across: [-Math.sin(e), 0, Math.cos(e)] });
    if (i % 2 === 0) { const [x, z] = r(a, 5.3); addStrut(b, [x, cy, z], [x, cy + 2.75, z], .1, 0x7d5f48); }
    if (i % 4 !== 1) { b.pushQuad(0, pt(e + .05, 4.03, 1), pt(f - .05, 4.03, 1), pt(f - .05, 4.03, 2.4), pt(e + .05, 4.03, 2.4), 0x44565f, [Math.cos(m), 0, Math.sin(m)]); ribbon(d, [pt(m, 4.06, 1), pt(m, 4.06, 2.4)], .06, 0xc9cbc8, { across: [-Math.sin(m), 0, Math.cos(m)] }); }
    else b.pushQuad(0, pt(e + .05, 4.03, .15), pt(f - .05, 4.03, .15), pt(f - .05, 4.03, 2.3), pt(e + .05, 4.03, 2.3), 0x5a4a3c, [Math.cos(m), 0, Math.sin(m)]);
  }
  lathe(b, cx, cz, [[.3, cy + 6], [.2, cy + 6.4], [0, cy + 6.7]], 0x43474a, { sides: 8 });
  const N = 12, ang = i => Math.PI * (.95 + .8 * i / N);
  for (let i = 0; i < N; i++) {
    const w = k => 8.6 - 1.9 * Math.sin(Math.PI * k / N) ** .5, P = (k, r, y) => [cx + Math.cos(ang(k)) * r, cy + y, cz + Math.sin(ang(k)) * r];
    b.pushQuad(0, P(i, 8.6, 3.5), P(i + 1, 8.6, 3.5), P(i + 1, w(i + 1), 3.2), P(i, w(i), 3.2), 0xc6cdca, [0, 1, 0]);
    b.pushQuad(0, P(i, 8.6, 3.3), P(i + 1, 8.6, 3.3), P(i + 1, 8.6, 3.55), P(i, 8.6, 3.55), 0x9fa8a6, [Math.cos(ang(i)), 0, Math.sin(ang(i))]);
    if (i % 3 === 0 || i === N - 1) { const p = P(i + .3, 8.2, 0); addStrut(b, [p[0], ground(p[0], p[2]) - .4, p[2]], [p[0], cy + 3.4, p[2]], .06, 0x8d9699); }
  }

  // Timber pavilion with eight sides and the red parasol on the slope.
  const gz = ground(-20.5, 5);
  lathe(b, -20.5, 5, [[3.2, gz - 1.2], [3.2, gz + .35], [0, gz + .35]], STONE, { sides: 8, hard: true });
  lathe(b, -20.5, 5, [[3.7, gz + 2.85], [3.7, gz + 3], [1.9, gz + 3.9], [0, gz + 5.1]], 0x4e5052, { sides: 8, hard: true });
  lathe(b, -20.5, 5, [[0, gz + 3.05], [3.7, gz + 2.85]], 0x7d5f48, { sides: 8, hard: true });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = -20.5 + Math.cos(a) * 2.8, z = 5 + Math.sin(a) * 2.8; addStrut(b, [x, gz + .3, z], [x, gz + 2.95, z], .1, 0x7d4f3c); if (i !== 1) { const c = a + Math.PI / 4; ribbon(b, [[x, gz + .9, z], [-20.5 + Math.cos(c) * 2.8, gz + .9, 5 + Math.sin(c) * 2.8]], .12, 0x7d4f3c); } }
  const uy = ground(.5, 1.5); addStrut(b, [.5, uy, 1.5], [.5, uy + 2.7, 1.5], .05, 0x8d9699); lathe(b, .5, 1.5, [[1.8, uy + 2.2], [.9, uy + 2.6], [0, uy + 2.85]], 0xb4473a, { sides: 8, hard: true });

  // Fountain where the entrance slope meets the row.
  const fx = 14, fz = 1.5, fy = ground(fx, fz) + .1;
  lathe(b, fx, fz, [[2.6, fy - 1], [2.6, fy + .55], [2.3, fy + .6], [2.2, fy + .4], [0, fy + .4]], CON, { sides: 16 });
  lathe(b, fx, fz, [[2.2, fy + .43], [0, fy + .43]], 0x6f8b90, { sides: 16 });
  lathe(b, fx, fz, [[.35, fy + .3], [.2, fy + 1.2], [.95, fy + 1.45], [.1, fy + 1.4], [0, fy + 2]], CON, { sides: 10 });

  // Upper terrace: one floor for the houses, held by a wall along the path.
  const F = 115.5 - Y0, E = 114.6 - Y0;
  const front = (x0, x1, z0, z1, y) => { plate(b, x0, x1, y - 3, y, z0, z1, 0x978c7b); south(x0, x1, z1).quad(b, 0, x1 - x0, y - 3, y + .02, .02, STONE); for (let s = 1; s < x1 - x0; s += 2.4) south(x0, x1, z1).quad(d, s, s + .05, y - 1.5, y, .035, 0x857e71); };
  front(5, 62, -23.5, -9.6, F); front(62, 93, -22.5, -13.4, E);
  // West: open mesh yards, then the white roofed house.
  bars(L, 5, 14.6, -22, -10, F, 3.6); perch(b, 7, -16, F); perch(b, 10.6, -13.6, F);
  house(L, 15.6, 21.2, -23, -18.6, F, 2.9, CREAM, 0xcfcdc5); bars(L, 14.6, 28, -18.5, -10, F, 3.2, { sides: [0, 0] }); perch(b, 17, -13, F);
  // Middle: blue and brown roofs behind the turquoise shade roofs.
  house(L, 28.6, 38.4, -22.8, -17.6, F, 3, 0xbfc3b8, 0x5b6a9a); house(L, 38.9, 44.4, -22.8, -18, F, 2.8, CREAM, 0x7a4b3e);
  plate(b, 38.45, 38.85, F, F + 3.6, -23, -17.4, 0xd6d3c9);
  shade(L, 28.4, 44.4, -17.2, -11.4, F, 3.4, 2.5, TEAL); bars(L, 28.4, 44.4, -17, -10.2, F, 2.3, { sides: [1, 1], roof: false }); perch(b, 31, -14, F); perch(b, 38, -14, F);
  house(L, 45.4, 61.4, -23, -19.2, F, 3, 0xb9b6aa, 0x8c7a6c);
  shade(L, 45, 53.4, -18.8, -11.8, F, 3.7, 2.6, BLUE); shade(L, 53.6, 61.6, -18.4, -12.6, F, 3.3, 2.5, TEAL - 0x080808); bars(L, 45, 61.6, -18, -10.2, F, 2.3, { sides: [1, 1], roof: false }); perch(b, 48, -14.4, F); perch(b, 56, -14.4, F);
  // East: white pergola, red netted pyramid, pale dome, last yard.
  for (let i = 0; i < 6; i++) { const x = 64.6 + i * 1.6; plate(b, x, x + .5, E + 2.6, E + 2.8, -18, -14.2, 0xd6d3c9); }
  for (const z of [-17.6, -14.6]) { ribbon(b, [[64.4, E + 2.5, z], [73.4, E + 2.5, z]], .2, 0xc9c6bc); for (const x of [64.8, 69, 73]) addStrut(b, [x, E, z], [x, E + 2.6, z], .09, 0xd0cdc4); }
  bars(L, 74, 81.4, -20.6, -14.2, E, 2.8, { hex: 0x9a4a3c, roof: false });
  const apex = [77.7, E + 5, -17.4], rim = [[74, -20.6], [81.4, -20.6], [81.4, -14.2], [74, -14.2]];
  rim.forEach(([x, z], i) => { const [u, w] = rim[(i + 1) % 4]; ribbon(b, [[x, E + 2.8, z], apex], .14, 0x9a4a3c, { across: [Math.abs(z - w) > 1 ? 0 : .7, 0, .7] }); ribbon(b, [[x, E + 2.8, z], [u, E + 2.8, w]], .14, 0x9a4a3c); for (let k = 1; k < 8; k++) { const p = [x + (u - x) * k / 8, E + 2.8, z + (w - z) * k / 8]; ribbon(k % 2 ? d : b, [p, apex], .05, 0xae6353, { across: [Math.abs(u - x) > 1 ? 1 : 0, 0, Math.abs(u - x) > 1 ? 0 : 1] }); } });
  perch(b, 76, -17, E);
  addBox(b, 82, 86.4, E - 1, E + 2.2, -21.6, -17.4, CREAM); lathe(b, 84.2, -19.5, [[2.3, E + 2.2], [2.1, E + 3], [1.5, E + 3.8], [.8, E + 4.2], [0, E + 4.4]], 0xa9c6cb, { sides: 14 });
  win(L, south(82, 86.4, -17.4), .5, E + .9, 1.2, 1); south(82, 86.4, -17.4).quad(b, 2.6, 3.6, E, E + 2, .03, 0x5a4a3c);
  house(L, 87, 92.4, -22.3, -18.6, E, 2.6, 0xb9b6aa, 0xa19d93); bars(L, 81.6, 92.6, -17.2, -14, E, 2.4, { sides: [1, 1], roof: false });

  // Lower garden: pale blue shed, round bird cage, white frame.
  const by = ground(34.5, 22) + .1; addBox(b, 31.6, 37.4, by - 2, by + 2.7, 19.6, 24.6, 0xb9b6aa, 0, { top: false }); gable(b, 31.6, 37.4, 19.6, 24.6, by + 2.7, 1.1, .5, 0x8fb4c2, { wall: 0xb9b6aa });
  const sh = south(31.6, 37.4, 24.6); sh.quad(b, 2, 3.8, by, by + 2.2, .03, 0x6f7a7c); win(L, north(31.6, 37.4, 19.6), 1, by + 1, 1.4, 1); win(L, east(19.6, 24.6, 37.4), 1.6, by + 1, 1.4, 1);
  place(L, { x: 73.6, y: ground(73.6, -1.5), z: -1.5 }, () => {
  // Round bird aviary.
  const cx = 0, cz = 0, R = 2.6, S = 10;
  lathe(b, cx, cz, [[R + .12, -.5], [R + .12, .6], [R - .1, .6]], STONE, { sides: S, hard: true });
  const prof = [[R, .6], [R, 3], [R * .82, 4], [R * .45, 4.7], [.3, 5]];
  for (let i = 0; i < S; i++) {
    const a = i / S * 2 * Math.PI, m = a + Math.PI / S, w = a + 2 * Math.PI / S, at = (q, f) => prof.map(([r, y]) => [cx + Math.cos(q) * r * f, y, cz + Math.sin(q) * r * f]);
    ribbon(b, at(a, 1), .1, GREEN, { across: [-Math.sin(a), 0, Math.cos(a)] });
    ribbon(d, at(m, Math.cos(Math.PI / S)), .035, GREEN, { across: [-Math.sin(m), 0, Math.cos(m)] });
    for (const [r, y] of [[R, 1.7], [R, 2.4], [R, 3], [R * .82, 4], [R * .45, 4.7]]) ribbon(y === 1.7 || y === 2.4 ? d : b, [[cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx + Math.cos(w) * r, y, cz + Math.sin(w) * r]], .07, GREEN);
  }
  lathe(b, cx, cz, [[.4, 4.95], [.3, 5.1], [0, 5.5]], GREEN, { sides: 8 });
  tube(b, [[cx, 0, cz], [cx + .2, 1.8, cz - .2], [cx - .3, 3.4, cz]], t => .14 - .08 * t, 0x7d6a55, { sides: 6 });
  for (const [u, v] of [[1.1, .8], [-1, .7]]) tube(b, [[cx + .1, 1.8, cz], [cx + u, 2.8, cz + v]], .05, 0x7d6a55, { sides: 4 });

  });
  const wy = ground(82.6, 6.5); for (const x of [81, 84.2]) for (const z of [5, 8]) addStrut(b, [x, wy - .5, z], [x, wy + 2.5, z], .07, 0xd6d3c9); for (const z of [5, 8]) plate(b, 80.7, 84.5, wy + 2.5, wy + 2.66, z - .1, z + .1, 0xd6d3c9); for (const x of [81, 84.2]) plate(b, x - .1, x + .1, wy + 2.5, wy + 2.66, 4.7, 8.3, 0xd6d3c9);

  // Rail along the terrace path, lamps and benches.
  for (const [x, z] of [[-14, 14], [22, -5.4], [46, -5.6], [70, -8]]) { const y = ground(x, z); addStrut(b, [x, y - .3, z], [x, y + 3.5, z], .06, 0x4a4f4c); lamp(b, x, y + 3.6, z, 0xdccfa9, .17); plate(b, x - .28, x + .28, y + 3.78, y + 3.84, z - .28, z + .28, 0x4a4f4c); }
  for (const [x, z] of [[26, -5.2], [50, -5.6], [-12.5, 10.5]]) { const y = ground(x, z) + .1; plate(b, x - .9, x + .9, y + .42, y + .5, z - .25, z + .25, 0x8a6a48); for (const k of [-.7, .7]) addBox(b, x + k - .05, x + k + .05, y - .3, y + .42, z - .2, z + .2, 0x55585a); }
}
