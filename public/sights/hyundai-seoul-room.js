// The great atrium of The Hyundai Seoul as one walkable room: plan (pure numbers, also read by the collision and by tests) and model.
// SOURCED: the middle of the store is one void under three pitched skylights, with balconies on every floor and open green top floors
//   (dezeen.com 2022/06/20 on Rogers Stirk Harbour + Partners); waterfall garden on 1F, water falling 12 m from the 3rd floor, planted platforms on
//   slender white columns over shallow pools (design.co.kr/article/19260, dezeen.com 2022/05/17 on Burdifilek); Sounds Forest on 5F: 3,300 m2 and 23 m
//   high under a glass roof, over 50 trees, planters, 6F balcony above it (design.co.kr); tall smooth white bands with a glass rail behind them, round
//   luminous ceiling discs, polished pale stone (Commons photograph The Hyundai Seoul Yeoui-dong 3.jpg, looked at only). In the winter of 2026 the
//   Christmas village is a street of 13 red brick houses, up to 10 m, open from 10 November (news.bizwatch.co.kr 2026/11/09).
// ESTIMATE: 6 m from floor to floor (12 m of water from 1F to 3F), the outline and size of the void, the place of escalators, lift, trees, shops and
//   cafe, and the last day of the village (31 December). The room is smaller than the real floor (72 by 52 m) and holds 1F, 2F and 5F to walk on;
//   3F and 4F are seen from the void only. Shop fronts, goods and village are made up and carry no brand. No plan of the store was used.
// Metres, x and z about the middle of the void, +z is the side of the door, y 0 is the floor of 1F.
import { kit, span } from '../app-ext/interior-kit.js';
const { sin, cos, PI, hypot, max, min, abs, atan2, floor, round, exp, sqrt } = Math;

export const W = 36, D = 26, RC = 9;                      // half sizes of the room, radius of its corners
export const Y = [0, 6, 12, 18, 24], WALK = [0, 1, 4];    // floors 1F to 5F, and those a visitor can walk on
// places in the 256 px picture drawn by hyundai-seoul.js (u to the right, v up): plain white, a spray of leaves, polished stone, brickwork, four signs
export const WHITE_UV = [.99, .51], LEAFY = [.004, .504, .496, .996], MARBLE = [.504, .754, .94, .992], BRICKS = [.504, .508, .94, .742], SIGNS = [0, 1, 2, 3].map(i => [0, .375 - i * .125, 1, .5 - i * .125]);
export const EAVE = 40, RIDGE = 47;                       // glass roof over 5F: 23 m above its floor at the ridge
export const DOOR = [0, D], LIFT = { x: -19.4, z: 0, r: 1.25, speed: 2.6 };
export const ESC = { x0: 12.6, x1: 23, z: [-1.05, 1.05], hw: .52, y0: 0, y1: 6, speed: .5 }; // lane 0 goes up, lane 1 down
export const POOL = { x: -4, z: 0, a: 12.4, b: 7 };
export const PLATES = [{ x: -8.4, z: -.6, a: 4.6, b: 3.3, y: 12, from: -.35, to: 2.6 }, { x: 2.2, z: .9, a: 4, b: 2.9, y: 8.4, from: .5, to: 3.0 }];
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

const ray = (t, cx, a, b) => { // distance from the middle to an ellipse whose centre is cx along x
  const c = cos(t) / a, s = sin(t) / b, k = cx / a, A = c * c + s * s, B = -2 * c * k; return (-B + sqrt(max(0, B * B - 4 * A * (k * k - 1)))) / (2 * A);
};
const boxRay = (t, x0, x1, hz) => { const c = cos(t), s = abs(sin(t)), X = c > 0 ? x1 : -x0; return min(X / max(1e-6, abs(c)), hz / max(1e-6, s)); };
/** distance from the middle to the edge of the void on floor l (1 to 4) in direction t (0 = +x, PI/2 = +z) */
export function voidR(l, t) {
  const far = c => 20.74 / max(.1, -c), dock = q => (cos(t) < -.9 && q * abs(sin(t)) < 1.05 ? min(q, far(cos(t))) : q); // the floor reaches out to the lift
  if (l === 4) return dock(max(ray(t, -4.4, 16.6, 8.4), 0));
  const r = ray(t, 0, 21 + .5 * sin(l * 2.1), 12.6) * (1 + .035 * sin(2 * t + l * 1.9) * sin(t) ** 2);
  return dock(l === 1 ? max(r, boxRay(t, -1, ESC.x1, 2.2)) : r);
}
export const inVoid = (l, x, z, m = 0) => l > 0 && hypot(x, z) < voidR(l, atan2(z, x)) + m;
/** distance from the wall, inside positive */
export function wallD(x, z) { const qx = abs(x) - (W - RC), qz = abs(z) - (D - RC); return RC - (min(max(qx, qz), 0) + hypot(max(qx, 0), max(qz, 0))); }
/** the Christmas village stands from 10 November to the end of December (the end is an estimate) */
export const xmasAt = (month, day) => month === 12 || month === 11 && day >= 10;

// ---- plan: things that stand on the floors. [level, x, z, radius or half sizes, top]
export const BEDS = [ // planted beds of the 5F forest: ellipses with a white kerb to sit on. trees: how many
  { x: -28, z: -14, a: 5.2, b: 4.2, trees: 3 }, { x: -29, z: 11, a: 4.6, b: 6, trees: 4 }, { x: -14, z: -17.5, a: 6, b: 3.6, trees: 3 }, { x: -13, z: 17, a: 6.6, b: 3.6, trees: 4 },
  { x: 2.5, z: -17.5, a: 6, b: 3.7, trees: 3 }, { x: 5.5, z: 17.6, a: 5.6, b: 3.5, trees: 3 }, { x: 17.5, z: -7.4, a: 2.2, b: 2.4, trees: 1 }, { x: 17.5, z: 8.4, a: 2.2, b: 2.4, trees: 1 },
];
export const TREE = { x: 25.5, z: .4, r: 2.5, h: 9.2 };     // the big Christmas tree, a round flower bed with a tree in the other months
export const HOUSES = [ // x, z, width, depth, height, yaw of the front, colour
  [30.6, -13.6, 6.4, 5, 8.6, -PI / 4, 0], [23.2, -18.6, 6, 5, 7.2, 0, 1], [32.6, -4.9, 5.4, 4.4, 9.6, -PI / 2, 2], [32.6, 4.4, 5.4, 4.4, 7.6, -PI / 2, 1], [30.4, 13.4, 6.4, 5, 9.2, -PI * 3 / 4, 0], [22.9, 18.8, 6, 5, 6.8, PI, 2],
];
export const CAFE = { l: 4, x: -29.4, z: -1.2, w: 2.2, d: 4.6 };
export const PHOTO = { l: 4, x: 20.2, z: .4 };
export const STANDS = [[-24, 14.5], [-13, 20], [13, 20.4], [25, 13.5], [27.4, -12], [12, -19.4], [-12, -19.4], [-26, -13]];
// seats: level, x, z, yaw they look along, height
export const SEATS = (() => {
  const o = [];
  for (const [x, z, yaw] of [[-9, 10.4, PI], [-7.2, 10.4, PI], [0, 10.4, PI], [1.8, 10.4, PI], [-9, -10.4, 0], [-7.2, -10.4, 0]]) o.push({ l: 0, x, z, yaw, h: .45, bench: 1 });
  for (const [x, z, yaw] of [[-6, 16.6, PI], [6, 16.6, PI], [-6, -16.6, 0], [6, -16.6, 0]]) o.push({ l: 1, x, z, yaw, h: .45, bench: 1 });
  for (const [i, t] of [[0, 1.2], [1, -1.2], [1, -.4], [2, 1.2], [2, 1.9], [3, -1.2], [3, -1.9], [4, 1.3], [4, 1.9], [5, -1.3], [5, -1.9]]) { const b = BEDS[i], c = cos(t), s = sin(t); o.push({ l: 4, x: b.x + c * (b.a + .02), z: b.z + s * (b.b + .02), yaw: atan2(c / b.a, s / b.b), h: .47 }); }
  return o;
})();
const round_ = (l, x, z, a, b, top) => ({ l, x, z, a, b, top });
export function solids(xmas) {
  const o = [round_(0, POOL.x, POOL.z, POOL.a, POOL.b, .5), round_(0, LIFT.x, LIFT.z, 1.35, 1.35, 5), round_(1, LIFT.x, LIFT.z, 1.35, 1.35, 5)];
  for (const [x, z] of STANDS) o.push({ l: 0, x, z, a: 1.6, b: .75, box: 1, top: 1.1 });
  o.push({ l: 0, x: (ESC.x0 + ESC.x1) / 2 + .35, z: 0, a: (ESC.x1 - ESC.x0) / 2 - .1, b: 1.75, box: 1, top: 2.4 });
  for (const s of SEATS) if (s.bench) o.push({ l: s.l, x: s.x, z: s.z, a: .85, b: .26, box: 1, top: .46 });
  for (const b of BEDS) o.push(round_(4, b.x, b.z, b.a, b.b, .5));
  o.push({ l: 4, x: CAFE.x, z: CAFE.z, a: CAFE.w / 2, b: CAFE.d / 2, box: 1, top: 1.15 });
  o.push(round_(4, TREE.x, TREE.z, TREE.r, TREE.r, xmas ? 8 : 1));
  if (xmas) for (const [x, z, w, d, h, yaw] of HOUSES) o.push({ l: 4, x, z, a: w / 2, b: d / 2, box: 1, yaw, top: h });
  return o;
}
export function hits(list, l, x, z, r = 0, y = 0) {
  for (const s of list) {
    if (s.l !== l || y > s.top) continue; let u = x - s.x, v = z - s.z;
    if (s.yaw) { const c = cos(s.yaw), n = sin(s.yaw), q = u * c - v * n; v = u * n + v * c; u = q; }
    if (s.box ? abs(u) < s.a + r && abs(v) < s.b + r : (u / (s.a + r)) ** 2 + (v / (s.b + r)) ** 2 < 1) return true;
  }
  return false;
}
/** can a person of radius r stand at x, z on floor l */
export const free = (list, l, x, z, r = .28) => wallD(x, z) > r + .5 && !inVoid(l, x, z, r + .22) && !hits(list, l, x, z, r);
/** can the camera be there: inside, not in a slab, a parapet or a solid */
export function open(list, x, y, z) {
  if (wallD(x, z) < .35 || y < .15 || y > EAVE) return false;
  for (let l = 1; l < 5; l++) if (y > Y[l] - 1.55 && y < Y[l] + .5 && !inVoid(l, x, z, -.35)) return false;
  let l = 0; while (l < 4 && y > Y[l + 1] - .5) l++;
  return !hits(list, l, x, z, .15, y - Y[l]);
}
/** height of the escalator steps at x */
export const escY = x => ESC.y0 + (ESC.y1 - ESC.y0) * max(0, min(1, (x - ESC.x0) / (ESC.x1 - ESC.x0)));

// ---- model
const WHITE = 0xf1efea, STONE = 0xe4dfd6, PALE = 0xd9d3c8, STEEL = 0x9ea3a6, DARK = 0x2a2c2e, WOOD = 0x9a7450, LEAF = [0x4f7a3a, 0x5f8a44, 0x3f6a34, 0x6e9650], RED = 0xc4261d;
const BRICK = [0xa8674f, 0x965642, 0xb47a5e];
/** Builds the room. Generator: yields between parts. Result: { solid, glass, bulbs, steps, cabin, paint(day, lamp) } for hyundai-seoul.js */
export function* model({ xmas = false, month = 6, low = false } = {}) {
  const lights = [], uv = [], dots = [[], [], [], [], []]; let lit = 0, roomy = 1, next = [];
  // light falling on a point, split in day (through the roof) and lamps; colours are mixed later, so that dusk needs no new geometry
  function shade(p, n, k) {
    const q0 = next.shift() || WHITE_UV; uv.push(q0[0], q0[1]);
    const [x, y, z] = p; let l = 0; while (l < 4 && y > Y[l + 1] - .55) l++;
    const r = hypot(x, z), t = atan2(z, x), out = l < 4 ? r - voidR(l + 1, t) : 0, wall = wallD(x, z), h = y - Y[l];
    let day, lamp;
    if (l === 4) { // forest: bright, with the shadows of the ribs lying across everything
      const u = x * .82 + z * .57 + h * .55, rib = .5 + .5 * sin(u * 1.25), beam = .5 + .5 * sin(u * .31 + 1);
      day = (.3 + .32 * max(0, n[1]) + .2 * max(0, n[0] * .5 + n[2] * .6)) * (.74 + .22 * min(1, rib * 1.6) + .5 * beam * beam * max(0, n[1])) * (.82 + .18 * min(1, max(0, wall) / 5));
      if (n[1] < -.5) day *= .72; let near = 0; for (const s of warm) near += s[2] * exp(-((x - s[0]) ** 2 + (z - s[1]) ** 2 + (h > 3 ? (h - 3) ** 2 : 0)) / s[3]); lamp = min(.75, near) + .2 + .08 * max(0, n[1]) + .2 * exp(-max(0, wall) / 3);
    } else {
      const S = out <= 0 ? 1 : exp(-out / 4.2), depth = .42 + .16 * l;
      day = S * depth * (.42 + .58 * max(0, n[1])) + .03; if (out <= 0 && abs(n[1]) < .5) day *= .7 + .3 * min(1, h / 4.5);
      lamp = .34 + .1 * max(0, n[1]) + .42 * exp(-max(0, wall) / 2.4) - (out <= 0 ? .14 * exp(out / 3) : 0); if (n[1] < -.5) { day = .1 * depth * exp(-out / 3); lamp = .4 + .3 * exp(-abs(wall - 4) / 2.6); }
    }
    if (abs(n[1]) < .5 && h < 1.4 && roomy) { const q = .74 + .26 * h / 1.4; day *= q; lamp *= q; }
    if (n[1] > .5 && h < .3) { let q = wall < 1.6 ? .78 + .14 * max(0, wall) : 1; for (const s of dots[l]) { const d = hypot((x - s[0]) / s[2], (z - s[1]) / s[3]); if (d < 1.7) q *= 1 - s[4] * (d < 1 ? 1 : (1.7 - d) / .7); } day *= q; lamp *= q; }
    if (lit) { day = lit * .55; lamp = lit; }
    lights.push(day, lamp); return k;
  }
  const S = kit(shade), G = [], Gc = []; // G, Gc: clear parts, corners of triangles with colour and opacity
  const pane = (a, b, c, d, col, al) => { const A = Array.isArray(al) ? al : [al, al, al, al]; for (const i of [0, 1, 2, 0, 2, 3]) { G.push(...[a, b, c, d][i]); Gc.push(...col, A[i]); } };
  const glow = (v, f) => { lit = v; f(); lit = 0; };
  const pond = (x, y, z, r, al, n = 12) => { for (let i = 0; i < n; i++) { const q = (k, m) => [x + cos(k / n * 2 * PI) * r * m, y, z + sin(k / n * 2 * PI) * r * m]; pane(q(i, .1), q(i + 1, .1), q(i + 1, 1), q(i, 1), [1, .93, .8], [al, al, 0, 0]); } }; // light of a lamp mirrored in the polished stone
  const cir = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * 2 * PI));
  const mix = (a, b, t) => { const q = s => round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return q(16) | q(8) | q(0); };
  // discs: a flat round face; blob: rough ball of leaves
  const disc = (x, y, z, r, hex, up = 1, n = 20, rz = r) => S.patch([cir(n, t => [x + cos(t) * r, y, z + sin(t) * rz]), cir(n, t => [x + cos(t) * r * .01, y, z + sin(t) * rz * .01])], hex, () => [0, up, 0]);
  const fan = (x, y, z, r, hex, up, n) => { const c = S.vertex([x, y, z], [0, up, 0], hex), i = Array.from({ length: n }, (_, k) => S.vertex([x + cos(k / n * 2 * PI) * r, y, z + sin(k / n * 2 * PI) * r], [0, up, 0], hex)); i.forEach((a, k) => { const b = i[(k + 1) % n]; S.idx.push(c, ...up > 0 ? [b, a] : [a, b]); }); };
  const cyl = (x, y, z, r, h, hex, n = 14, r2 = r) => S.patch([cir(n, t => [x + cos(t) * r, y, z + sin(t) * r]), cir(n, t => [x + cos(t) * r2, y + h, z + sin(t) * r2])], hex, p => [p[0] - x, .001, p[2] - z]);

  // warm lights of the forest floor: x, z, strength, reach squared
  const LAMPS = [[21.4, -5.2], [21.4, 6], [27.6, -8.4], [27.6, 9]], warm = xmas ? [[TREE.x, TREE.z, .34, 22], ...LAMPS.map(([x, z]) => [x, z, .4, 7]), ...HOUSES.map(([x, z, w, d, h, yaw]) => [x + sin(yaw) * (d / 2 + .8), z + cos(yaw) * (d / 2 + .8), .45, 6])] : [[TREE.x, TREE.z, .3, 20]]; for (const b of BEDS) warm.push([b.x, b.z, .16, 30]); warm.push([CAFE.x + 1, CAFE.z, .4, 8]);
  // occluders first: floors read them
  for (const s of solids(xmas)) dots[s.l].push([s.x, s.z, s.a + .25, s.b + .25, s.top > 1 ? .4 : .26]);
  for (const p of PLATES) dots[0].push([p.x, p.z, p.a, p.b, .2]);

  // ---- floors: slabs of pale stone, each a little different, cut off at the void by the band
  const tile = 2, later = []; // later: what only the lower floors see
  for (const l of [0, 1, 2, 3, 4]) {
    const y = Y[l], q = l === 2 || l === 3 ? 4 : tile;
    for (let x = -W; x < W; x += q) for (let z = -D; z < D; z += q) {
      const c = [[x, z], [x, z + q], [x + q, z + q], [x + q, z]]; if (c.every(([a, b]) => wallD(a, b) < 0) || l && c.every(([a, b]) => inVoid(l, a, b, .1))) continue;
      const P = c.map(([a, b]) => { if (!l || !inVoid(l, a, b, .1)) return [a, y, b]; const t = atan2(b, a), r = voidR(l, t) + .1; return [cos(t) * r, y, sin(t) * r]; });
      const i = round(x / q), j = round(z / q), k = rnd(i * 31 + j * 57 + l * 7), wood = l === 4 && x > 15, hex = wood ? (xmas ? mix(0x7f7b77, 0x96918b, k) : mix(0xb8a48a, 0xa8927a, k)) : l === 4 ? mix(0xd8d2c6, 0xc6bfb1, k) : mix(0xebe5db, 0xddd5c9, k * k);
      { const [a, b, c, d] = wood ? BRICKS : MARBLE, turn = wood ? 0 : floor(k * 40) % 4, Q = [[a, b], [a, d], [c, d], [c, b]]; next = [0, 1, 2, 3].map(i => Q[(i + turn) % 4]); }
      S.face(...P, hex, [0, 1, 0]);
    }
    yield S.triangles;
  }
  // ---- white bands round the void, the ceilings behind them with luminous discs, glass rails
  const ring = low ? 56 : 76;
  for (const l of [1, 2, 3, 4]) {
    const T = cir(ring, t => t); for (const t of [.0478, .0508]) T.push(PI - t, PI + t); if (l === 1) for (const t of [.095, .0958, -.095, -.0958]) T.push(t < 0 ? t + 2 * PI : t); T.sort((a, b) => a - b);
    const at = (d, y) => T.map(t => { const r = voidR(l, t) + d; return [cos(t) * r, y, sin(t) * r]; }), y = Y[l], inw = p => [-p[0], 0, -p[2]];
    S.patch([at(.3, y - 1.5), at(0, y - 1.2), at(0, y + .22), at(.3, y + .34)], WHITE, inw);
    S.patch([at(.3, y + .34), at(.32, y)], WHITE, p => [p[0], 0, p[2]]);
    glow(.95, () => S.patch([at(.9, y - 1.485), at(1.05, y - 1.485)], 0xfff1d8, () => [0, -1, 0]));
    // ceiling: from the void to the wall in five rows
    S.patch([0, .2, .55, 1].map(k => T.map(t => { const r0 = voidR(l, t) + .35, c = cos(t), s = sin(t); let r1 = r0; while (wallD(c * r1, s * r1) > .02 && r1 < 60) r1 += .5; const r = r0 + (r1 - r0) * k; return [c * r, y - 1.5, s * r]; })), WHITE, () => [0, -1, 0]);
    for (let i = 0; i < T.length - 1; i++) { // rail: clear glass and a steel handrail; open where the escalators and the lift arrive
      const m = (T[i] + T[i + 1]) / 2, x = cos(m) * voidR(l, m), z = sin(m) * voidR(l, m); if (l === 1 && x > 20 && abs(z) < 2 || abs(z) < 1 && x < -17) continue;
      const a = at(.18, 0)[i], b = at(.18, 0)[i + 1]; pane([a[0], y + .34, a[2]], [b[0], y + .34, b[2]], [b[0], y + 1.12, b[2]], [a[0], y + 1.12, a[2]], [.74, .84, .84], .17);
      S.tube([[a[0], y + 1.14, a[2]], [b[0], y + 1.14, b[2]]],   .03, STEEL, 3, false);
    }
    later.push(() => glow(1.35, () => { for (const [d, n, k] of [[1.9, 46, 0], [3.7, 44, .5]]) for (let i = 0; i < n; i++) { const t = (i + k) / n * 2 * PI, q = voidR(l, t) + d, x = cos(t) * q, z = sin(t) * q; if (wallD(x, z) > 1) S.face([x - .07, y - 1.51, z - .07], [x + .07, y - 1.51, z - .07], [x + .07, y - 1.51, z + .07], [x - .07, y - 1.51, z + .07], 0xfff4e0, [0, -1, 0]); } }));
    yield S.triangles;
    for (const [x, z, r] of [[-27, -12, 1.9], [-28, 6, 2.2], [-20, 18, 2], [-8, 20, 1.6], [6, 20, 2.1], [19, 18, 1.8], [28, 9, 2.2], [28, -9, 1.9], [19, -18, 2], [5, -20, 1.7], [-9, -20, 2.1], [-20, -18.4, 1.6]]) {
      later.push(() => { cyl(x, y - 1.72, z, r, .22, WHITE, 16); glow(1.25, () => fan(x, y - 1.725, z, r * .95, 0xfff4e2, -1, 16)); }); pond(x, Y[l - 1] + .015, z, r * 1.5, .3);
    }
  }
  yield S.triangles;
  // ---- walls: bays of shops on 1F to 4F, a calm white wall with a balcony on 5F
  const edge = []; { const P = []; for (const [cx, cz, a] of [[W - RC, D - RC, 0], [-(W - RC), D - RC, PI / 2], [-(W - RC), -(D - RC), PI], [W - RC, -(D - RC), PI * 1.5]]) for (let i = 0; i <= 6; i++) { const t = a + i / 6 * PI / 2; P.push([cx + cos(t) * RC, cz + sin(t) * RC]); } P.push(P[0]);
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P.slice(i, i + 2), L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / 6.4)); for (let j = 0; j < n; j++) edge.push([a, b, j / n, (j + 1) / n].slice(0, 2).map((_, e) => { const k = (j + e) / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; })); } }
  const GOODS = [0xb8453a, 0x3c5a7a, 0xe6d9b8, 0x6b7a4e, 0xd8a7a0, 0x2f2f34, 0xc9a24b, 0x8fa8b5];
  edge.forEach(([a, b], i) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, inn = nx * a[0] + nz * a[1] > 0 ? -1 : 1, N = [nx * inn, 0, nz * inn], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const p = (u, y, d) => [a[0] + ux * u + N[0] * d, y, a[1] + uz * u + N[2] * d], F = (u0, u1, y0, y1, d, hex, d1 = d) => S.face(p(u0, y0, d), p(u1, y0, d), p(u1, y1, d1), p(u0, y1, d1), hex, N), big = L > 3.4;
    for (let l = 0; l < 4; l++) {
      const y = Y[l], door = l === 0 && abs(mx) < 4.5 && mz > 20, m = big ? .55 : .12, H = 3.5;
      F(0, L, y + H, y + 4.5, .3, WHITE); F(0, m, y, y + H, .3, WHITE); F(L - m, L, y, y + H, .3, WHITE); S.face(p(0, y + H, .3), p(L, y + H, .3), p(L, y + H, -.4), p(0, y + H, -.4), PALE, [0, -1, 0]);
      if (door) { // the glass doors to the street: light from outside
        glow(.8, () => F(m, L - m, y, y + H, -.35, 0xcfe0ec)); for (const u of span(m, L - m, 4)) S.box(p(u, 0, .1)[0], y, p(u, 0, .1)[2], .09, 2.6, .09, STEEL, 'b'); F(m, L - m, y + 2.6, y + 2.78, .12, STEEL); continue;
      }
      const tone = i + l * 5, back = [0xf6e3c4, 0xeef0ee, 0xf2dcc8, 0xe8e2f0, 0xfbeccf][tone % 5];
      glow(.62 + .25 * rnd(tone), () => F(m, L - m, y + .05, y + H, -.38, back)); // the lit shop behind the glass
      for (const u of [m, L - m]) { const s = u === m ? 1 : -1; S.face(p(u, y, .3), p(u, y + H, .3), p(u, y + H, -.38), p(u, y, -.38), PALE, [ux * s, 0, uz * s]); }
      if (!big) continue;
      if (tone % 3 === 0) { F(m, L - m, y + 2.75, y + 3.5, -.02, DARK); glow(.9, () => F(L * .32, L * .68, y + 3.03, y + 3.17, 0, 0xf6efe0)); } else glow(.9, () => F(L * .36, L * .64, y + 3.85, y + 3.97, .32, 0xfff2d8));
      const n = l < 1 ? 4 : l < 2 ? 3 : 1; later.push(() => { for (let j = 0; j < n; j++) { const u = m + .5 + (L - 2 * m - 1) * (j + .5) / n, g = GOODS[floor(rnd(tone * 13 + j) * 8)], q = p(u, 0, -.16), kind = (tone + j) % 3, yaw = atan2(N[0], N[2]);
        const bx = (x0, y0, z0, w, h, d, hex) => { const c = cos(yaw), s = sin(yaw); S.box(0, y0, 0, w, h, d, hex, 'b', v => { const X = v[0] + x0, Z = v[2] + z0; return [q[0] + c * X + s * Z, v[1], q[2] - s * X + c * Z]; }); };
        if (kind === 0) { bx(0, y + .1, 0, .34, .5, .2, DARK); bx(0, y + .9, 0, .42, .62, .2, g); bx(0, y + .55, 0, .3, .4, .17, mix(g, DARK, .5)); bx(0, y + 1.58, 0, .15, .2, .15, WHITE); } // figure in clothes
        else if (kind === 1) { for (let r = 0; r < 2; r++) { bx(0, y + .5 + r * .62, 0, .95, .03, .28, WOOD); bx(-.25, y + .53 + r * .62, 0, .2, .24, .14, GOODS[floor(rnd(tone + j * 3 + r) * 8)]); bx(.2, y + .53 + r * .62, 0, .26, .17, .14, GOODS[floor(rnd(tone * 3 + j + r) * 8)]); } }
        else { bx(0, y + .05, 0, .6, .75, .3, WHITE); bx(0, y + .8, 0, .3, .3, .16, g); } } });
      const c = [p(m, y + .05, .22), p(L - m, y + .05, .22), p(L - m, y + H, .22), p(m, y + H, .22)]; pane(...c, [.86, .92, .95], [.05, .05, .16, .1]);
    }
    // 5F: wall, slot windows, balcony of 6F with green over its edge
    F(0, L, Y[4], EAVE, .3, WHITE);
    if (big) { glow(.7, () => F(.7, L - .7, 25, 28, .32, tone5(i))); F(.6, L - .6, 28, 28.2, .5, STEEL, .32); glow(.62, () => F(.9, L - .9, 31.6, 34.4, .32, 0xf3dfc0)); }
    S.face(p(0, 29.2, .3), p(L, 29.2, .3), p(L, 29.2, 2.6), p(0, 29.2, 2.6), WHITE, [0, -1, 0]); F(0, L, 29.2, 30.5, 2.6, WHITE); S.face(p(0, 30.5, 2.6), p(L, 30.5, 2.6), p(L, 30.5, 2.1), p(0, 30.5, 2.1), WHITE, [0, 1, 0]);
    for (let j = 0, n = round(L / 1.1); j < n; j++) leaves(...p((j + .5) * L / n, 30.45 + .15 * rnd(i * 9 + j), 2.42), .62, .46, .42, LEAF[(i + j) % 4], 5, i * 40 + j);
  });
  function tone5(i) { return [0xf4e4c8, 0xdfe8e6, 0xf0dcc8][i % 3]; }
  // a heap of leaves: small two sided faces that look outwards, lit by their direction
  function leaves(x, y, z, rx, ry, rz, hex, n, seed) {
    for (let i = 0; i < n; i++) {
      const v = 1 - 2 * (i + .5) / n, a = i * 2.39996 + seed, q = sqrt(1 - v * v), N = [cos(a) * q, v, sin(a) * q], k = .72 + .28 * rnd(seed * 3 + i), c = [x + N[0] * rx * k, y + v * ry * k, z + N[2] * rz * k];
      const s = min(rx, rz) * (.62 + .3 * rnd(seed + i * 7)) * (n > 30 ? 1 : 1.5), t = rnd(seed + i) * 6.28, up = [N[0] * .5, .5 + .5 * N[1], N[2] * .5], u = [cos(t), .3 * sin(t * 3), sin(t)], w = [-sin(t) * (.4 + .6 * abs(N[1])), .75 - .5 * abs(N[1]), cos(t) * (.4 + .6 * abs(N[1]))];
      const P = [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]].map(([e, f]) => c.map((o, m) => o + (u[m] * e + w[m] * f) * s)), col = mix(hex, v > 0 ? 0xb9cf80 : 0x24401e, abs(v) * (v > 0 ? .45 : .5)); next = [[LEAFY[0], LEAFY[1]], [LEAFY[2], LEAFY[1]], [LEAFY[2], LEAFY[3]], [LEAFY[0], LEAFY[3]]]; const i0 = P.map(o => S.vertex(o, up, col));
      S.idx.push(i0[0], i0[1], i0[2], i0[0], i0[2], i0[3]);
    }
  }
  function tree(x, y, z, h, seed, n = low ? 26 : 46) {
    const lean = (rnd(seed) - .5) * .5, top = [x + lean, y + h * .55, z + (rnd(seed + 1) - .5) * .5], bark = mix(0x6d5a48, 0x8a7866, rnd(seed + 2));
    S.tube([[x, y - .1, z], [x + lean * .3, y + h * .3, z], top], t => .05 * h * (1 - .55 * t) * .5 + .02, bark, 6, false);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed, R = h * (.16 + .06 * rnd(seed + i)), q = [top[0] + cos(a) * R * .95, y + h * (.62 + .09 * i), top[2] + sin(a) * R * .95]; S.tube([[x + lean * .5, y + h * (.36 + .05 * i), z], q], t => .022 * h * (1 - t) * .5 + .012, bark, 4, false); leaves(...q, R * 1.25, R * .92, R * 1.25, LEAF[(seed + i) % 4], round(n / 4) + 2, seed * 17 + i * 5); }
  }
  yield S.triangles;

  // ---- waterfall garden
  const el = (P, k, y, n = 30) => cir(n, t => [P.x + cos(t) * P.a * k, y, P.z + sin(t) * P.b * k]), outw = P => p => [p[0] - P.x, .01, p[2] - P.z];
  S.patch([el(POOL, 1.035, 0, 42), el(POOL, 1.035, .44, 42)], WHITE, outw(POOL)); S.patch([el(POOL, 1.035, .44, 42), el(POOL, .985, .44, 42)], WHITE, () => [0, 1, 0]); S.patch([el(POOL, .985, .44, 42), el(POOL, .985, .1, 42)], PALE, p => [POOL.x - p[0], 0, POOL.z - p[2]]);
  S.patch([1, .8, .55, .3, .02].map(k => el(POOL, .985 * k, .12, 42)), [0x54787a, 0x4a7072, 0x456a6e, 0x4a7072, 0x4a7072], () => [0, 1, 0]);
  for (let i = 0; i < 18; i++) { const t = rnd(i) * 6.28, r = .5 + .45 * rnd(i + 50); leaves(POOL.x + cos(t) * POOL.a * r, .42, POOL.z + sin(t) * POOL.b * r, .5, .4, .5, LEAF[i % 4], 9, i + 900); }
  const pool0 = G.length / 3;
  { const n = 40, k = [.985, .7, .4, .02]; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const P = (e, j) => { const t = j / n * 2 * PI; return [POOL.x + cos(t) * POOL.a * k[e], .36, POOL.z + sin(t) * POOL.b * k[e]]; }; pane(P(r, i), P(r, i + 1), P(r + 1, i + 1), P(r + 1, i), [.62, .78, .8], .32); } }
  const pool1 = G.length / 3, falls = [];
  for (const P of PLATES) {
    const y = P.y, up = outw(P);
    S.patch([el(P, .82, y - .7), el(P, .97, y - .55), el(P, 1, y - .3), el(P, 1, y + .02), el(P, .97, y + .06), el(P, .9, y + .06), el(P, .89, y - .1)], WHITE, p => { const d = hypot((p[0] - P.x) / P.a, (p[2] - P.z) / P.b); return d < .895 ? [P.x - p[0], .2, P.z - p[2]] : up(p); });
    S.patch([el(P, .82, y - .7), el(P, .4, y - .7), el(P, .01, y - .7)], WHITE, () => [0, -1, 0]); S.patch([el(P, .89, y - .05), el(P, .5, y + .25), el(P, .01, y + .4)], [0x5d7c42, 0x4d6c38, 0x55743c], () => [0, 1, 0]);
    for (let i = 0; i < 5; i++) { const t = i * 1.257 + .4; cyl(P.x + cos(t) * P.a * .62, .1, P.z + sin(t) * P.b * .62, .11, y - .75, WHITE, 10); }
    for (let i = 0; i < 3; i++) { const t = i * 2.1 + P.x; tree(P.x + cos(t) * P.a * .5, y + .2, P.z + sin(t) * P.b * .45, 4.4 + 1.3 * rnd(i + P.x), 31 + i + round(P.x)); }
    for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * PI; leaves(P.x + cos(t) * P.a * .84, y + .12, P.z + sin(t) * P.b * .84, .5, .34, .5, LEAF[i % 4], 8, i + 700); }
    // the falling sheet: thin strips, each moment repainted by hyundai-seoul.js
    const n = low ? 26 : 44, rows = round(P.y / .8), start = G.length / 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const f = (u, v) => { const t = P.from + (P.to - P.from) * u / n, d = 1.01 + .05 * sqrt(v / rows), w = .03 * sin(u * 2.3); return [P.x + cos(t) * P.a * (d + w * v / rows), P.y - (P.y - .36) * v / rows, P.z + sin(t) * P.b * (d + w * v / rows)]; }; pane(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), [.93, .97, 1], .3); }
    falls.push({ start, n, rows });
    for (let i = 0; i < n; i++) { const f = (k, m) => { const t = P.from + (P.to - P.from) * k / n, e = m === 1 ? .1 * sin(k * 2.3) : 0; return [P.x + cos(t) * P.a * (1.07 + (m - 1) * .13 + e * .3), .385, P.z + sin(t) * P.b * (1.07 + (m - 1) * .13 + e * .3)]; }; for (const [m, q, a, b] of [[0, 1, 0, .6], [1, 2.2, .6, 0]]) pane(f(i, m), f(i + 1, m), f(i + 1, q), f(i, q), [1, 1, 1], [a, a, b, b]); }
  }
  yield S.triangles;
  // ---- escalators
  { const { x0, x1, y1, hw } = ESC;
    for (const z of ESC.z) for (const e of [-1, 1]) { const zz = z + e * (hw + .08), a = (x, d, w) => [x, escY(x) + d, zz + w];
      for (const w of [-.08, .08]) S.face(a(x0 - .9, -.75, w).map((v, i) => i === 1 ? max(0, v) : v), a(x1 + .7, -.75, w), a(x1 + .7, .22, w), a(x0 - .9, .22, w), WHITE, [0, 0, w]); S.face(a(x0 - .9, .22, -.08), a(x1 + .7, .22, -.08), a(x1 + .7, .22, .08), a(x0 - .9, .22, .08), STEEL, [0, 1, 0]);
      pane(a(x0 - .9, .22, 0), a(x0, .22, 0), a(x0, .92, 0), a(x0 - .9, .92, 0), [.75, .86, .86], .2); pane(a(x0, .22, 0), a(x1, .22, 0), a(x1, .92, 0), a(x0, .92, 0), [.75, .86, .86], .2); pane(a(x1, .22, 0), a(x1 + .7, .22, 0), a(x1 + .7, .92, 0), a(x1, .92, 0), [.75, .86, .86], .2);
      S.tube([a(x0 - 1, .6, 0), a(x0 - .9, .93, 0), a(x0, .95, 0), a(x1, .95, 0), a(x1 + .7, .95, 0), a(x1 + .8, .6, 0)], .045, DARK, 6); }
    S.face([x0, 0, -1.75], [x1, y1 - .8, -1.75], [x1, y1 - .8, 1.75], [x0, 0, 1.75], WHITE, [0, -1, 0]); for (const [x, y] of [[x0 - .5, .02], [x1 + .35, y1 + .02]]) for (const z of ESC.z) S.box(x, y - .02, z, .9, .03, hw * 2, STEEL, 'b'); }
  const step0 = S.pos.length / 3, NS = 34; // steps: only the tread and the riser, moved by hyundai-seoul.js
  for (const z of ESC.z) for (let i = 0; i < NS; i++) { const x = ESC.x0 + (ESC.x1 - ESC.x0) * i / NS, d = (ESC.x1 - ESC.x0) / NS, y = escY(x); S.face([x, y + .01, z - ESC.hw], [x, y + .01, z + ESC.hw], [x + d, y + .01, z + ESC.hw], [x + d, y + .01, z - ESC.hw], i % 2 ? 0x6d7174 : 0x7b8083, [0, 1, 0]); S.face([x, y + .01, z - ESC.hw], [x, y + .01, z + ESC.hw], [x, y - .19, z + ESC.hw], [x, y - .19, z - ESC.hw], 0x4a4d50, [-1, 0, 0]); }
  const step1 = S.pos.length / 3;
  // ---- signs: light letters on dark boards. front: yaw of the reader's side
  const sign = (i, x, y, z, w, yaw) => { const h = w / 8, c = cos(yaw), n = sin(yaw), P = (u, v, d) => [x + u * c + d * n, y + v, z - u * n + d * c], [a, b, e, f] = SIGNS[i]; S.box(0, 0, 0, w + .1, h + .1, .06, DARK, '', v => P(v[0], v[1] - .05, v[2] - .035)); for (const s of [1, -1]) { next = [[a, b], [e, b], [e, f], [a, f]]; glow(1.1, () => S.face(P(-w / 2 * s, 0, .035 * s), P(w / 2 * s, 0, .035 * s), P(w / 2 * s, h, .035 * s), P(-w / 2 * s, h, .035 * s), 0xffffff, [n * s, 0, c * s])); } };
  sign(0, 0, 3.7, 15.4, 3.2, 0); sign(1, -23.4, Y[4] + 3.3, 0, 3.2, -PI / 2); sign(2, CAFE.x + 1.05, Y[4] + 2.45, CAFE.z, 2.4, PI / 2); sign(3, -23.4, 3.5, 0, 2.6, -PI / 2); sign(3, -23.4, Y[1] + 3.5, 0, 2.6, -PI / 2);
  // ---- lift: glass shaft with thin posts, and the cabin
  { const { x, z, r } = LIFT; for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI + PI / 6; cyl(x + cos(t) * (r + .12), 0, z + sin(t) * (r + .12), .05, 29.4, WHITE, 6); }
    for (const y of [...Y, 3, 9, 15, 21, 27, 29.4]) S.tube(cir(18, t => [x + cos(t) * (r + .12), y ? y - .02 : .03, z + sin(t) * (r + .12)]), .05, STEEL, 4, false);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, b = (i + 1) / 18 * 2 * PI, P = (t, y) => [x + cos(t) * (r + .1), y, z + sin(t) * (r + .1)]; if (abs(cos((a + b) / 2) + 1) < .1) continue; pane(P(a, 0), P(b, 0), P(b, 29.4), P(a, 29.4), [.72, .85, .87], .1); } }
  const cab0 = S.pos.length / 3; roomy = 0; { const { x, z, r } = LIFT; cyl(x, -.08, z, r - .04, .1, STEEL, 18); disc(x, .02, z, r - .04, 0xb9b2a6, 1, 18); cyl(x, 2.45, z, r - .04, .16, WHITE, 18); disc(x, 2.61, z, r - .04, WHITE, 1, 18); glow(1.3, () => disc(x, 2.445, z, r - .1, 0xfff2dc, -1, 18)); S.tube(cir(12, t => [x + cos((t / 6.2832 - .5) * 4) * (r - .1), 1, z + sin((t / 6.2832 - .5) * 4) * (r - .1)]), .025, STEEL, 5, false); } roomy = 1;
  const cab1 = S.pos.length / 3; yield S.triangles;

  // ---- glass roof: three pitched skylights on white steel, sky behind; the red masts of Parc1 stand above it
  for (let g = 0; g < 3; g++) { const x0 = -W + g * 24, xm = x0 + 12, x1 = x0 + 24, bar = (a, b, r, hex = WHITE, s = 4) => S.tube([a, b], r, hex, s, false);
    for (const z of span(-D, D, 8)) { bar([x0, EAVE, z], [xm, RIDGE, z], .13); bar([xm, RIDGE, z], [x1, EAVE, z], .13); bar([x0, EAVE, z], [x1, EAVE, z], .07); bar([xm, RIDGE, z], [xm, EAVE, z], .05); }
    for (const k of span(0, 1, 4)) for (const s of [-1, 1]) bar([xm + s * 12 * (1 - k), EAVE + 7 * k, -D], [xm + s * 12 * (1 - k), EAVE + 7 * k, D], .07);
    for (const s of [-1, 1]) pane([xm, RIDGE, -D], [xm, RIDGE, D], [xm + s * 12, EAVE, D], [xm + s * 12, EAVE, -D], [.8, .88, .95], .12);
    for (const z of [-D, D]) S.face([x0, EAVE, z], [x1, EAVE, z], [xm, RIDGE, z], [xm, RIDGE, z], WHITE, [0, 0, -z]); }
  roomy = 0; for (const [x, z] of [[-30, -34], [-10, -34], [10, -34], [30, -34], [-30, 34], [-10, 34], [10, 34], [30, 34]]) { S.tube([[x, 38, z], [x, 74, z]], .55, RED, 8, false); S.tube([[x, 72, z], [x * .9, 48, z * .3]], .12, RED, 4, false); S.tube([[x, 72, z], [x * 1.1 + 6, 46, z * .75]], .12, RED, 4, false); }
  yield S.triangles;
  const mid = S.idx.length;
  // ---- 5F: beds, trees, lawn, cafe
  for (const [i, b] of BEDS.entries()) {
    S.patch([el(b, 1.03, Y[4], 32), el(b, 1.03, Y[4] + .47, 32)], WHITE, outw(b)); S.patch([el(b, 1.03, Y[4] + .47, 32), el(b, 1 - .5 / min(b.a, b.b), Y[4] + .47, 32)], 0xb08a62, () => [0, 1, 0]);
    const m = 1 - .5 / min(b.a, b.b), hill = .5 + .3 * rnd(i); S.patch([1, .8, .55, .3, .01].map((k, j) => el(b, m * k, Y[4] + .42 + hill * [0, .4, .75, .95, 1][j], 32)), [0x5d8040, 0x6b9148, 0x739a4e, 0x6b9148, 0x73994c], () => [0, 1, 0]);
    for (let j = 0; j < 14; j++) { const t = rnd(i * 20 + j) * 6.28, k = m * (.55 + .4 * rnd(i * 9 + j)); leaves(b.x + cos(t) * b.a * k, Y[4] + .72, b.z + sin(t) * b.b * k, .42, .34, .42, j % 5 === 2 ? [0xd9b5c0, 0xe8dca8, 0xc98fa8][i % 3] : LEAF[j % 4], 7, i * 60 + j); }
    for (let j = 0; j < b.trees; j++) { const t = j / b.trees * 2 * PI + i, k = b.trees > 1 ? .52 : 0; tree(b.x + cos(t) * b.a * k, Y[4] + .8, b.z + sin(t) * b.b * k, 6.2 + 3 * rnd(i * 7 + j), i * 11 + j + 3); }
    yield S.triangles;
  }
  { const y = Y[4], c = CAFE; S.soft(c.x, y, c.z, c.w, 1.08, c.d, .05, 0xb98f64); S.box(c.x, y + 1.08, c.z, c.w + .16, .05, c.d + .16, WHITE); const X = c.x - .2;
    S.box(X, y + 1.13, c.z - 1.1, .55, .5, .8, STEEL); S.box(X, y + 1.63, c.z - 1.1, .5, .05, .75, DARK); S.box(X + .3, y + 1.2, c.z - 1.1, .06, .18, .6, DARK); glow(1, () => S.box(X, y + 1.13, c.z + 1, .7, .45, 1.2, 0xfbe9c8)); for (let i = 0; i < 9; i++) S.box(X + .1 + .16 * (i % 3), y + 1.6, c.z + .6 + .3 * (i / 3 | 0), .1, .12, .1, [0xc98b4a, 0x7a4a2c, 0xe7c77e][i % 3]);
    for (let i = 0; i < 8; i++) cyl(X + .5, y + 1.13 + .0, c.z - .35 + .11 * (i % 4), .042, .11, WHITE, 8, .05); for (const e of [-1, 1]) S.box(c.x - .7, y, c.z + e * (c.d / 2 + .1), .1, 2.9, .1, WHITE); S.box(c.x - .3, y + 2.9, c.z, 1.9, .12, c.d + .7, 0xb98f64); glow(1.3, () => S.box(c.x - .3, y + 2.88, c.z, .12, .03, c.d, 0xfff0d0, 't')); }
  const bulbs = []; const bulb = (x, y, z, hex, r = .06) => { const v0 = S.pos.length / 3; glow(1.6, () => { const i = [[0, r, 0], [r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r], [0, -r, 0]].map(q => S.vertex([x + q[0], y + q[1], z + q[2]], [0, 1, 0], hex)); for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 1]]) S.idx.push(i[0], i[b], i[a], i[5], i[a], i[b]); }); bulbs.push(v0); };
  const ball = (x, y, z, r, hex) => { const n = 6, i = [[0, r, 0], ...Array.from({ length: n }, (_, k) => [cos(k * PI / 3) * r, 0, sin(k * PI / 3) * r]), [0, -r, 0]].map(q => S.vertex([x + q[0], y + q[1], z + q[2]], [q[0] / r, q[1] / r, q[2] / r], q[1] > 0 ? mix(hex, 0xffffff, .5) : q[1] < 0 ? mix(hex, 0, .4) : hex)); for (let k = 1; k <= n; k++) { const b = k % n + 1; S.idx.push(i[0], i[b], i[k], i[7], i[k], i[b]); } };
  const wire = (a, b, sag, n, hex) => { S.tube(span(0, 1, 6).map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]), .012, DARK, 3, false); for (let i = 1; i < n; i++) { const k = i / n; bulb(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k) - .07, a[2] + (b[2] - a[2]) * k, hex, .07); } };
  const y5 = Y[4];
  if (xmas) {
    { const { x, z, r, h } = TREE; cyl(x, y5, z, r, .5, 0x8d3a2c, 28); S.patch([cir(28, t => [x + cos(t) * r, y5 + .5, z + sin(t) * r]), cir(28, t => [x + cos(t) * .3, y5 + .75, z + sin(t) * .3])], 0xf4f4f2, () => [0, 1, 0]); cyl(x, y5 + .5, z, .2, 1.2, 0x5d4632, 8);
      const tiers = 9; for (let i = 0; i < tiers; i++) { const k = i / tiers, R = (r - .35) * (1 - k) + .22, y = y5 + 1.35 + (h - 2) * k; const n = 22; S.patch([cir(n, t => { const q = R * (1 + .1 * cos(t * 9 + i * 2)); return [x + cos(t) * q, y - .12 * cos(t * 9 + i * 2), z + sin(t) * q]; }), cir(n, t => [x + cos(t) * R * .62, y + .55, z + sin(t) * R * .62]), cir(n, t => [x + cos(t) * R * .22, y + 1.15, z + sin(t) * R * .22])], [0x3f6a3c, 0x2c5230, 0x234628], p => [p[0] - x, .5, p[2] - z]); S.patch([cir(n, t => { const q = R * (1 + .1 * cos(t * 9 + i * 2)); return [x + cos(t) * q, y - .12 * cos(t * 9 + i * 2), z + sin(t) * q]; }), cir(n, t => [x + cos(t) * .2, y + .2, z + sin(t) * .2])], 0x1b3520, () => [0, -1, 0]);
        const m = round(5 + R * 6); for (let j = 0; j < m; j++) { const t = j / m * 2 * PI + i * .7; bulb(x + cos(t) * R * .93, y + .16, z + sin(t) * R * .93, [0xffe2a0, 0xffd27a, 0xffefc8][j % 3], .055); if (j % 2) { const q = t + .2; roomy = 0; ball(x + cos(q) * R * .92, y + .18, z + sin(q) * R * .92, .11, [RED, 0xd6a63a, 0xe9e4da][(i + j) % 3]); roomy = 1; } } }
      glow(1.7, () => { for (const a of [0, PI / 3, 2 * PI / 3]) S.box(x, y5 + h - .32, z, .09, .75, .09, 0xffe39a, '', v => { const u = v[1] - (y5 + h + .05), q = v[0] - x; return [x + q * cos(a) - u * sin(a), y5 + h + .05 + q * sin(a) + u * cos(a), v[2]]; }); }); }
    for (const [i, [hx, hz, w, d, h, yaw, c]] of HOUSES.entries()) { // brick houses: cornice, windows with warm light, a shop below with an awning, snow on the roof
      const cs = cos(yaw), sn = sin(yaw), T = v => [hx + cs * v[0] + sn * v[2], y5 + v[1], hz - sn * v[0] + cs * v[2]], B = (x, y, z, sx, sy, sz, hex, open = 'b') => S.box(x, y, z, sx, sy, sz, hex, open, T), br = BRICK[c], f = d / 2;
      for (let r = 0; r < h / .75 - .01; r++) { const hh = min(.75, h - r * .75); const [ua, va, ub, vb] = BRICKS, vt = va + (vb - va) * hh / .75, wallOf = (x0, z0, x1, z1, out) => { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 1.6)); for (let q = 0; q < n; q++) { const f = k => [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n], [ax, az] = f(q), [bx, bz] = f(q + 1); next = [[ua, va], [ub, va], [ub, vt], [ua, vt]]; S.face(T([ax, r * .75, az]), T([bx, r * .75, bz]), T([bx, r * .75 + hh, bz]), T([ax, r * .75 + hh, az]), mix(br, 0xb07860, .25 * rnd(i * 99 + r * 7 + q)), [cs * out[0] + sn * out[1], 0, -sn * out[0] + cs * out[1]]); } };
        wallOf(-w / 2, f, w / 2, f, [0, 1]); wallOf(w / 2, f, w / 2, -f, [1, 0]); wallOf(-w / 2, -f, -w / 2, f, [-1, 0]); }
      B(0, h, 0, w + .5, .3, d + .5, 0xe9e2d4); B(0, h - .32, 0, w + .2, .32, d + .2, mix(br, 0x3a1a14, .35)); B(0, h + .3, 0, w + .42, .14, d + .42, 0xfafbfc);
      const cols = w > 6.2 ? 4 : 3, floors = floor((h - 3.2) / 1.95);
      for (let q = 0; q < floors; q++) for (let e = 0; e < cols; e++) { const x = (e - (cols - 1) / 2) * (w - .8) / cols, y = 3.5 + q * 1.95, on = rnd(i * 31 + q * 7 + e) > .22; B(x, y - .08, f, 1.02, 1.5, .07, 0xefe8da); if (on) lit = 1.15; B(x, y, f + .03, .8, 1.3, .06, on ? 0xffd48a : 0x3a4650); lit = 0; B(x, y, f + .07, .05, 1.3, .03, 0xefe8da); B(x, y + .62, f + .07, .8, .05, .03, 0xefe8da); B(x, y - .16, f + .06, 1.1, .09, .2, 0xfafbfc); }
      B(0, 0, f, w - .3, 2.9, .1, [0x24463a, 0x5a2420, 0x26364c][i % 3]); lit = 1.1; B(-w * .16, .55, f + .06, w * .5, 1.75, .06, 0xffdfa4); lit = .85; B(w * .28, .1, f + .06, .85, 2.15, .06, 0xe9bd78); lit = 0; for (const x of [-w * .32, -w * .16, 0]) B(x, .55, f + .1, .05, 1.75, .04, 0xefe8da);
      for (let j = 0; j < 5; j++) B(-w * .36 + j * w * .1, .56, f + .11, .22, .2 + .16 * rnd(i + j), .1, [RED, 0x2f6a44, 0xd6a63a][j % 3]);
      { const n = 8, a = (w - .5) / n; for (let j = 0; j < n; j++) { const x = -(w - .5) / 2 + j * a, col = j % 2 ? 0xf2ede2 : [0x2f6a4c, RED, 0x3a567a][i % 3], P = [[x, 2.85, f + .06], [x + a, 2.85, f + .06], [x + a, 2.35, f + .95], [x, 2.35, f + .95]].map(T); S.face(...P, col, [0, 1, 0]); S.face(...P, col, [0, -1, 0]); S.face(...[[x, 2.35, f + .95], [x + a, 2.35, f + .95], [x + a, 2.17, f + .95], [x, 2.17, f + .95]].map(T), col, [sn, 0, cs]); } }
      for (let j = 0; j < 9; j++) bulb(...T([-(w / 2) + w * j / 8, h - .4 - .22 * sin(j / 8 * PI * 2) ** 2, f + .2]), 0xffdf9c, .06);
      { const R0 = T([w * .28, 1.55, f + .12]); for (let j = 0; j < 10; j++) { const t = j / 10 * 2 * PI, P = T([w * .28 + cos(t) * .24, 1.55 + sin(t) * .24, f + .14]); leaves(...P, .1, .1, .1, 0x2f5a30, 3, j + i * 10); } bulb(R0[0], R0[1] - .25, R0[2], 0xff5a48, .06); }
      yield S.triangles;
    }
    for (const [x, z] of LAMPS) { pond(x, y5 + .015, z, 2.4, .2); cyl(x, y5, z, .16, .3, DARK, 8, .08); cyl(x, y5 + .3, z, .05, 2.7, DARK, 6); glow(1.6, () => cyl(x, y5 + 3, z, .12, .34, 0xffe6b0, 8, .17)); cyl(x, y5 + 3.34, z, .2, .16, DARK, 8, .03); for (let j = 0; j < 7; j++) leaves(x + cos(j) * .14, y5 + 2.5, z + sin(j) * .14, .12, .12, .12, 0x2f5a30, 3, j); }
    for (let i = 0; i < 9; i++) { const t = i * .7 + 2.1, x = TREE.x + cos(t) * 2.05, z = TREE.z + sin(t) * 2.05, s = .34 + .26 * rnd(i), c = [RED, 0x2f6a44, 0xe9e2d4, 0x3a567a][i % 4], u = [0xe9e2d4, 0xd6a63a, RED][i % 3]; S.box(x, y5 + .52, z, s, s, s, c, 'b'); S.box(x, y5 + .52, z, s * 1.02, s * 1.02, s * .16, u, 'b'); S.box(x, y5 + .52, z, s * .16, s * 1.02, s * 1.02, u, 'b'); }
    for (const [a, b] of [[[20.2, 6.2, -16.2], [29.5, 7, 10.5]], [[20.3, 6, 16.4], [30.4, 7, -2.8]], [[25.5, 8.4, .4], [21, 5.4, -16]], [[25.5, 8.4, .4], [21, 5.4, 16.2]], [[30.2, 7, -5], [21, 5.6, 16.2]]]) wire([a[0], y5 + a[1], a[2]], [b[0], y5 + b[1], b[2]], 1, 15, 0xffe0a2);
  } else {
    const b = { x: TREE.x, z: TREE.z, a: TREE.r, b: TREE.r }; S.patch([el(b, 1, y5, 28), el(b, 1, y5 + .47, 28)], WHITE, outw(b)); S.patch([el(b, 1, y5 + .47, 28), el(b, .8, y5 + .47, 28)], 0xb08a62, () => [0, 1, 0]); S.patch([el(b, .8, y5 + .42, 28), el(b, .4, y5 + .8, 28), el(b, .01, y5 + .9, 28)], [0x5d8040, 0x6b9148, 0x73994c], () => [0, 1, 0]);
    tree(TREE.x, y5 + .8, TREE.z, 9.5, 77, 80); for (let j = 0; j < 22; j++) { const t = j / 22 * 2 * PI; leaves(b.x + cos(t) * 1.6, y5 + .75, b.z + sin(t) * 1.6, .36, .3, .36, [0xe39ab0, 0xf0e2a4, 0xc7a0d0, LEAF[1]][(j + month) % 4], 8, j + 300); }
    for (const [x, z] of [[30, -13], [30, 13]]) { for (const [a, c] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]]) cyl(x + a, y5, z + c, .08, 3, WHITE, 8); for (let i = 0; i < 11; i++) S.box(x - 2.7 + i * .54, y5 + 3, z, .09, .16, 4.8, 0xc9a878); for (const e of [-2, 2]) S.box(x, y5 + 2.86, z + e, 5.6, .16, .1, 0xb8946a); for (let i = 0; i < 14; i++) leaves(x - 2.4 + 4.8 * rnd(i + x), y5 + 3.2, z - 2 + 4 * rnd(i + 40 + z), .6, .3, .6, LEAF[i % 4], 7, i + 500); }
  }
  yield S.triangles;
  const end = S.idx.length;
  // ---- what stands on 1F and 2F
  for (const s of SEATS) if (s.bench) { const y = Y[s.l]; S.soft(s.x, y + .36, s.z, 1.7, .1, .52, .05, WOOD); for (const e of [-.6, .6]) S.box(s.x + e, y, s.z, .12, .36, .42, WHITE, 'b'); }
  for (const [i, [x, z]] of STANDS.entries()) { // counters with lit tops and small goods
    S.soft(x, 0, z, 3.1, .95, 1.4, .06, [0x5b3a2a, WHITE, 0xcfc48f, 0x44525c][i % 4]); glow(1.05, () => S.box(x, .95, z, 2.9, .05, 1.2, 0xfff3dd, 'b')); glow(.8, () => S.box(x, .25, z, 3.14, .45, 1.44, 0xdfeaf0, 'bt'));
    for (let j = 0; j < 10; j++) { const hx = GOODS[floor(rnd(i * 50 + j) * 8)], a = x - 1.2 + (j % 5) * .6 + .1 * rnd(j), b = z + (j < 5 ? -.32 : .32); S.box(a, 1, b, .09, .12 + .16 * rnd(j + i), .09, hx, 'b'); }
    pond(x, .015, z, 2.6, .22); cyl(x, 1, z, .12, 3.3, WHITE, 10); cyl(x, 4.12, z, 1.5, .16, WHITE, 18); glow(1.3, () => fan(x, 4.115, z, 1.42, 0xfff3de, -1, 18));
  }
  for (const [l, y0] of [[0, 0], [1, 6]]) for (const [x, z] of [[-24, 19.6], [24, 19.6], [-24, -19.6], [24, -19.6], [-10, 22], [11, 22], [-10, -22], [11, -22]]) { cyl(x, y0, z, .5, 4.5, WHITE, 12); cyl(x, y0, z, .54, .12, STEEL, 12); if (l) { cyl(x + 1.2, y0, z, .3, .5, WHITE, 12, .36); leaves(x + 1.2, y0 + 1.2, z, .5, .7, .5, LEAF[(x + z) & 3], 18, round(x * 3 + z)); } }
  for (const f of later) f();
  // index order: goods of the lower floors, what is always drawn, the forest. A visitor below needs the first two, one above the last two
  const A = S.idx.slice(end), order = [...A, ...S.idx.slice(0, end)], part = [A.length, mid, end - mid];
  return { S, order, part, uv, lights, G, Gc, bulbs, falls, pool: [pool0, pool1], steps: [step0, step1, NS], cabin: [cab0, cab1], edge };
}
