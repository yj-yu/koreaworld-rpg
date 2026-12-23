// Namhae Pyeonbaek recreation forest: four log lodges in a row up a stream valley, under hinoki cypress.
// Address (658 Geumam-ro), lodges, 1998 opening: https://www.ktriptips.com/kor/tourspot/126959 .
// Lodge footprints: OpenStreetMap (ODbL). The model stands on the real row of lodges by the forest road.
// Estimated: lodge height, porch, log walls, colours, path and tree places.
import { createLeveled, tube, ribbon, addBox, addStrut, slab, surface, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, win, rail, plate, lamp, gable, steps } from './common.mjs';

const LOG = 0x9c7650, LOG2 = 0x87633f, END = 0xc09a6c, ROOF = 0x5d4a40, STONE = 0x8e887c, DECK = 0x93775a;

/** Lodge about 8.6 by 5.6 m with its porch toward +x, floor at y = 0. */
function lodge(L, lit, down) {
  const { b, d } = L, [x0, x1, z0, z1] = [-4.3, 2.5, -2.75, 2.75], H = 2.6;
  addBox(b, x0 + .1, x1 - .1, -down, 0, z0 + .1, z1 - .1, STONE, 0, { top: false });
  // Log courses: alternating tone in the standard version, round fronts up close.
  const E = [south(x0, x1, z1), north(x0, x1, z0), east(z0, z1, x1), west(z0, z1, x0)];
  for (const e of E) for (let r = 0; r < 10; r++) {
    const y = r * .26, m = y + .13; e.quad(b, 0, e.len, y, y + .26, 0, r % 2 ? LOG : LOG2);
    if (e !== E[3]) d.pushQuad(0, e.p(0, y, .005), e.p(e.len, y, .005), e.p(e.len, m, .07), e.p(0, m, .07), LOG2, [e.dz * -.8, -.6, e.dx * .8].map((v, i) => i === 1 ? v : (e.p(0, 0, 1)[i] - e.p(0, 0, 0)[i]) * .8)), d.pushQuad(0, e.p(0, m, .07), e.p(e.len, m, .07), e.p(e.len, y + .26, .005), e.p(0, y + .26, .005), LOG, [(e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]) * .8, .6, (e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]) * .8]);
  }
  // Crossed log ends at the corners.
  for (const x of [x0, x1]) for (const z of [z0, z1]) { const [sx, sz] = [Math.sign(x - (x0 + x1) / 2), Math.sign(z)]; addBox(b, x - .12, x + .12, 0, H, z, z + sz * .28, LOG2); addBox(b, x, x + sx * .28, 0, H, z - .12, z + .12, LOG); for (let r = 0; r < 10; r++) d.pushQuad(0, [x - .1, r * .26 + .03, z + sz * .285], [x + .1, r * .26 + .03, z + sz * .285], [x + .1, r * .26 + .22, z + sz * .285], [x - .1, r * .26 + .22, z + sz * .285], END, [0, 0, sz]); }
  gable(b, x0, x1 + 1.7, z0, z1, H, 2.05, .55, ROOF, { t: .17, wall: null, soffit: 0x7b6046 });
  for (const [x, n] of [[x0, -1], [x1, 1]]) b.pushTri(0, [x, H, z0], [x, H, z1], [x, H + 2.05, 0], LOG, [n, 0, 0]);
  for (const k of [-1, 1]) for (let i = 1; i < 7; i++) { const t = i / 7; ribbon(d, [[x0 - .55, H + 2.05 * t + .18, k * 2.75 * (1 - t)], [x1 + 2.25, H + 2.05 * t + .18, k * 2.75 * (1 - t)]], .05, 0x47382f, { across: [0, .4, k * .9] }); }
  addBox(b, x0 - .5, x1 + 2.2, H + 2.18, H + 2.3, -.14, .14, 0x4b3b32);
  // Porch: deck on posts, corner logs and a rail with a gap for the steps.
  const X = x1 + 1.75;
  plate(b, x1, X, -.16, 0, z0, z1, DECK);
  for (const z of [z0 + .15, z1 - .15]) { addStrut(b, [X - .12, -down, z], [X - .12, H + .1, z], .11, LOG2); addStrut(d, [X - .12, H - .7, z], [X - .12, H, z - Math.sign(z) * .7], .06, LOG2); }
  addStrut(b, [X - .12, H + .05, z0], [X - .12, H + .05, z1], .1, LOG2);
  rail(L, [[x1 + .1, 0, z0 + .05], [X - .1, 0, z0 + .05], [X - .1, 0, .3]], { h: .95, gap: 1.1, hex: LOG2, mid: 1, wide: .09, post: .09 });
  rail(L, [[X - .1, 0, 1.6], [X - .1, 0, z1 - .05], [x1 + .1, 0, z1 - .05]], { h: .95, gap: 1.1, hex: LOG2, mid: 1, wide: .09, post: .09 });
  for (let i = 0; i < 16; i++) { const [x, y] = [X + i * .27, -.22 * (i + 1)]; b.pushQuad(0, [x, y, .38], [x + .3, y, .38], [x + .3, y, 1.52], [x, y, 1.52], DECK, [0, 1, 0]); b.pushQuad(0, [x + .3, y, .38], [x + .3, y - .07, .38], [x + .3, y - .07, 1.52], [x + .3, y, 1.52], LOG2, [1, 0, 0]); }
  for (const z of [.36, 1.54]) { const s = [X, -.2, z], t = [X + 4.4, -3.8, z]; ribbon(b, [s, t], .26, LOG2); ribbon(b, [[X, .85, z], [X + 4.3, -2.65, z]], .08, LOG2); for (const k of [.33, .66, .98]) { const q = s.map((v, m) => v + (t[m] - v) * k); addStrut(b, [q[0], q[1] - .5, z], [q[0], q[1] + 1.05, z], .045, LOG2); } }
  // Door, windows, porch lamp, blank number plate.
  const f = E[2]; f.bar(b, 1.45, 2.5, 0, 2.12, 0, .1, 0x6a4b33); f.quad(d, 1.65, 2.3, 1.2, 1.9, .11, 0x54666a); f.quad(d, 2.3, 2.38, .95, 1.08, .13, 0xb4a27a);
  win(L, f, 3.4, .9, 1.3, 1.1, { frame: 0x6a4b33, sill: LOG2, glow: lit }); f.quad(b, .75, 1.15, 1.6, 1.85, .09, 0xd0c6ad);
  for (const e of [E[0], E[1]]) { win(L, e, 1, .95, 1.4, 1, { frame: 0x6a4b33, sill: LOG2, glow: lit && e === E[0] }); win(L, e, 4.2, .95, 1.4, 1, { frame: 0x6a4b33, sill: LOG2 }); }
  win(L, E[3], 2.2, 1.2, 1, .7, { frame: 0x6a4b33, sill: LOG2 });
  lamp(b, x1 + .14, 2.3, .1, 0xd6bf8c, .1);
}

/** Hinoki: straight red-brown trunk, narrow layered crown with drooping skirts. */
function hinoki({ b, d }, x, y, z, h, r, seed) {
  const rnd = mulberry32(seed), lean = (rnd() - .5) * .5, X = t => x + lean * t;
  tube(b, [[x, y - 1.5, z], [X(.3), y + h * .3, z], [X(.8), y + h * .8, z]], t => .27 - .2 * t, 0x7c5843, { sides: 5 });
  const n = 5, S = 7, tones = [0x43553b, 0x4a5d3f, 0x50654a];
  for (let i = 0; i < n; i++) {
    const t = i / n, y0 = y + h * (.26 + .7 * t * .86), y1 = y0 + h * (.33 - .025 * i), R = r * (1.04 - t * .74), tw = rnd() * 6, hex = tones[(i + seed) % 3];
    const rim = Array.from({ length: S }, (_, k) => { const a = tw + k / S * 6.283, q = R * (.82 + rnd() * .36); return [X(t) + Math.cos(a) * q, y0 - rnd() * h * .035, z + Math.sin(a) * q]; });
    for (let k = 0; k < S; k++) { const p = rim[k], q = rim[(k + 1) % S], mid = [(p[0] + q[0]) / 2 - X(t), .55 * R, (p[2] + q[2]) / 2 - z], l = Math.hypot(...mid); b.pushTri(0, p, q, [X(t), y1, z], hex, mid.map(v => v / l)); b.pushTri(0, p, q, [X(t), y0 + h * .05, z], 0x2f432f, [0, -1, 0]); }
  }
}

export function cypressLodges() {
  const L = createLeveled({ flat: true, matte: { rough: .88, metal: 0 }, emissive: [1, .8, .5] }), { b, d } = L;
  // Lodges at their mapped places, floor heights following the slope (y = 0 is 151 m).
  const at = [[-2.7, -21.4, 1.6, .17], [-1.1, -11.9, 2.2, .17], [2.8, 6.9, 2.3, .2], [6.8, 22.9, 2, .2]];
  at.forEach(([x, z, y, ry], i) => place(L, { x, y, z, ry }, () => lodge(L, i % 2 === 0, 5)));
  // Stepping path along the porches with wooden lamps.
  const path = [[6.6, -2.3, -25], [8, -1.65, -12], [11.5, -1.6, 0], [12.2, -1.65, 8], [16.2, -1.75, 24]];
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < 9; k++) {
    const t = (k + .5) / 9, [p, q] = [path[i], path[i + 1]], c = p.map((v, m) => v + (q[m] - v) * t), o = (k % 2 - .5) * .3;
    place(L, { x: c[0] + o, y: c[1], z: c[2], ry: k * 1.3 }, () => addBox(b, -.42, .42, -1, .16, -.34, .34, k % 3 ? 0x8f897e : 0x9c968b));
  }
  for (const [x, y, z] of [[8.8, -2, -17], [10.6, -1.7, -6], [13.4, -1.7, 4], [16.4, -1.7, 17]]) { addBox(b, x - .1, x + .1, y - .8, y + 1.1, z - .1, z + .1, LOG2); lamp(b, x, y + 1.18, z, 0xd6bf8c, .1); plate(b, x - .16, x + .16, y + 1.28, y + 1.34, z - .16, z + .16, ROOF); }
  // Picnic table between the lodges.
  place(L, { x: 6.4, y: -.5, z: -2.4, ry: .3 }, () => { plate(b, -.9, .9, .7, .78, -.4, .4, DECK); for (const z of [-.75, .75]) plate(b, -.9, .9, .4, .46, z - .14, z + .14, DECK); for (const x of [-.6, .6]) { addStrut(b, [x, -.5, -.8], [x, .72, -.2], .05, LOG2); addStrut(b, [x, -.5, .8], [x, .72, .2], .05, LOG2); } });
  // Cypress stand between and behind the lodges. Trunk feet follow the slope down to the east.
  const T = [[-8.6, -26, 1.6], [-9.4, -17, 2.8], [-8, -7, 3], [-6, -1.6, 2.7], [-6.6, 4, 3.3], [-3.8, 12.6, 3.1], [-1.6, 17.5, 2.6], [-.6, 25, 2.8], [2.6, 15, 1.3], [7.6, 14.2, -.2], [2.2, -3.6, .4], [3.6, -27, -1.8], [13.4, -20, -3.4], [15, -8, -3], [17.6, 2.5, -2.7], [19.6, 12, -2.6], [8, 29.5, .4], [-9.8, 14, 4.2]];
  T.forEach(([x, z, y], i) => hinoki(L, x, y - .2, z, 15 + (i * 7 % 5) * 1.1, 2.1 + (i * 3 % 4) * .16, i + 3));
  return L;
}
