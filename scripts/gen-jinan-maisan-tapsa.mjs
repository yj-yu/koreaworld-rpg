// Tapsa below Maisan, Jinan: dry-stone towers raised by one hermit from the
// late 19th century. At least 80 are left; about 60 are modelled. Laid out along
// the valley as seen from above: a long house at the entrance beside the path, a
// narrow shelter and a hall at the foot of the rock, the court with towers on both
// sides, the main hall above it looking down the valley, and behind it on the
// highest terrace the pair called Cheonjitap (13.5 m, a commonly quoted figure).
// In our smoothed terrain the valley floor lies some 28 m south-east of the real
// one, so the group is moved by that much and drawn closer together. Single towers,
// walls and stairs are estimated. The rock face belongs to the terrain.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, HUE, addBox, addQuad, addTri, bar, column, finishModel, jitter, latticeDoors, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1885), id = 'jinan-maisan-tapsa', rnd = b.rng, mix = (a, c, t) => a + (c - a) * t;
const G = 12, rock = [0x7c766d, 0x8a8277, 0x6b6660, 0x928775, 0x757370, 0x837767], pick = () => rock[Math.floor(rnd() * rock.length)];
// Ground from the elevation tiles in model axes, metres from the pivot: x -20 to 28, z -28 to 64, 4 m grid.
const DEM = `37.2 34.6 30.5 26.0 21.0 15.8 10.8 6.7 2.9 0.5 -1.2 -2.3 -1.9
36.4 32.6 28.5 23.9 18.6 13.4 8.9 4.7 1.5 -0.7 -2.5 -2.6 -2.6
34.5 30.6 26.4 21.3 16.1 11.3 6.8 2.9 0.4 -1.9 -2.9 -3.2 -2.8
32.5 28.5 23.6 18.6 13.7 9.0 4.6 1.6 -1.0 -2.5 -3.3 -3.6 -2.8
30.3 25.5 20.5 15.8 11.2 6.5 3.0 0.1 -2.1 -3.1 -4.0 -3.5 -2.8
27.2 22.2 17.5 12.9 8.3 4.6 1.2 -1.6 -2.9 -4.0 -4.0 -3.6 -2.8
23.7 18.7 14.2 9.8 5.8 2.3 -1.0 -2.6 -4.0 -4.4 -4.2 -3.8 -2.8
20.2 15.5 10.9 6.8 3.4 0.0 -2.2 -3.9 -4.9 -4.9 -4.7 -3.9 -2.9
16.9 12.3 7.8 4.4 1.0 -1.6 -3.6 -5.2 -5.5 -5.6 -5.0 -4.2 -3.2
14.0 9.2 5.6 2.2 -0.8 -3.0 -5.1 -5.9 -6.3 -6.1 -5.4 -4.6 -3.5
11.3 7.2 3.5 0.2 -2.1 -4.4 -5.8 -6.6 -7.0 -6.6 -6.0 -5.1 -4.1
9.1 5.3 1.6 -1.0 -3.5 -5.3 -6.6 -7.5 -7.4 -7.2 -6.5 -5.7 -4.7
7.6 3.6 0.6 -2.1 -4.4 -6.0 -7.2 -7.8 -8.0 -7.6 -7.0 -6.3 -5.6
6.1 2.8 -0.2 -3.0 -4.6 -6.3 -7.5 -7.9 -8.2 -8.1 -7.5 -7.0 -6.6
5.4 2.3 -0.7 -2.8 -4.8 -6.2 -7.2 -8.1 -8.2 -8.1 -8.0 -7.7 -7.3
5.2 2.0 -0.5 -2.7 -4.5 -5.8 -6.9 -7.5 -8.0 -8.2 -8.3 -8.2 -8.2
5.1 2.2 -0.2 -2.5 -4.0 -5.3 -6.4 -7.2 -7.7 -8.3 -8.7 -8.9 -9.1
5.2 2.4 -0.0 -1.9 -3.5 -4.8 -5.8 -6.7 -7.8 -8.5 -9.1 -9.7 -9.9
5.2 2.4 0.2 -1.6 -3.1 -4.4 -5.5 -6.7 -7.9 -8.9 -9.8 -10.5 -10.8
4.7 2.2 0.1 -1.7 -3.1 -4.3 -5.6 -7.0 -8.2 -9.5 -10.6 -11.3 -11.6
3.9 1.6 -0.5 -2.0 -3.4 -4.6 -6.0 -7.4 -9.0 -10.4 -11.4 -12.1 -12.6
2.7 0.6 -1.3 -2.8 -4.0 -5.5 -6.8 -8.2 -9.8 -11.2 -12.2 -12.9 -13.2
1.1 -0.9 -2.5 -4.0 -5.3 -6.4 -7.8 -9.3 -10.8 -12.0 -13.0 -13.6 -13.8
-0.7 -2.4 -4.0 -5.3 -6.6 -7.8 -9.0 -10.4 -11.7 -12.8 -13.7 -14.2 -14.4`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(11.99, (x + 20) / 4)), q = Math.max(0, Math.min(22.99, (z + 28) / 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 13 + m];
  return G + mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v);
};
const lowest = (x0, x1, z0, z1) => { let m = 99; for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, z1]) m = Math.min(m, ground(x, z)); return Math.max(0, m - .5); };

// Terrace with a leaning wall of field stones. Only the open sides are built.
function terrace(x0, x1, z0, z1, top, back = false) {
  const lo = lowest(x0, x1, z1, z1 + .8), lean = .1;
  addQuad(b, [x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0], 0x8f8577);
  for (const [len, pt, from] of [[x1 - x0, (u, y, d) => [x0 + u, y, z1 + (top - y) * lean + d], () => lo],
    [z1 - z0, (u, y, d) => [x1 + (top - y) * lean + d, y, z1 - u], u => lowest(x1, x1 + .8, z1 - u - 1, z1 - u)], [z1 - z0, (u, y, d) => [x0 - (top - y) * lean - d, y, z0 + u], u => lowest(x0 - .8, x0, z0 + u, z0 + u + 1)],
    ...(back ? [[x1 - x0, (u, y, d) => [x1 - u, y, z0 - (top - y) * lean - d], u => lowest(x1 - u - 1.5, x1 - u, z0 - .8, z0)]] : [])]) {
    addQuad(b, pt(0, lo, -.05), pt(len, lo, -.05), pt(len, top, -.05), pt(0, top, -.05), 0x4c463f);
    for (let y = top; y > lo + .2;) {
      const h = Math.min(y - lo, .75 + rnd() * .5);
      for (let u = 0; u < len - .1;) {
        const w = Math.min(len - u, 1.3 + rnd() * 1.9), o = rnd() * .07;
        if (y > from(u)) addQuad(b, pt(u + .03, y - h + .03, o), pt(u + w - .03, y - h + .05 * rnd(), o), pt(u + w - .04, y - .02, o), pt(u + .03, y - .04, o), jitter(b, pick(), .1));
        u += w;
      }
      y -= h;
    }
  }
}
// Rubble cone: rough rings that lean and wobble, with loose stones on the tip.
function cone(x, z, y1, h, r, rings = 6, sides = 8, tip = 2) {
  const y0 = Math.max(0, Math.min(y1, lowest(x - r * .7, x + r * .7, z - r * .7, z + r * .7) )), lift = (y1 - y0) / h, pts = [], turn = rnd() * 6;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, k = j === 0 ? 1 + lift * .3 : (1 - t) ** .86 * .9 + .1, y = j === 0 ? y0 : y1 + h * t;
    pts.push(Array.from({ length: sides }, (_, i) => { const a = turn + i / sides * 2 * Math.PI, q = r * k * (1 + (rnd() - .5) * .16); return [x + Math.cos(a) * q, y + (j && j < rings ? (rnd() - .5) * h / rings * .35 : 0), z + Math.sin(a) * q]; }));
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides, hex = jitter(b, pick(), .2), other = jitter(b, pick(), .2), [a, c, d, e] = [pts[j][i], pts[j][n], pts[j + 1][n], pts[j + 1][i]];
    addTri(b, a, e, d, hex); addTri(b, a, d, c, rnd() < .3 ? hex : other);
  }
  for (let i = 1; i < sides - 1; i++) addTri(b, pts[rings][0], pts[rings][i + 1], pts[rings][i], pick());
  slabs(x, z, y1 + h - .05, tip, r * .17 + .06, .16);
}
// Flat stones set one on another, a little narrower towards the top.
function slabs(x, z, y, n, r, t) {
  for (let i = 0; i < n; i++) {
    const h = t * (.7 + rnd() * .6), q = r * (1 - i / n * .6) * (.78 + rnd() * .42), a = rnd() * 3, hex = jitter(b, pick(), .18);
    const p = [0, 1, 2, 3].map(k => { const v = a + k * 1.5708, s = q * (.85 + rnd() * .35); return [x + Math.cos(v) * s, z + Math.sin(v) * s]; });
    for (let k = 0; k < 4; k++) { const [c, d] = [p[k], p[(k + 1) % 4]]; addQuad(b, [d[0], y, d[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [d[0], y + h, d[1]], hex); }
    addQuad(b, ...[3, 2, 1, 0].map(k => [p[k][0], y + h, p[k][1]]), shade(rock[1], 1.05));
    x += (rnd() - .5) * r * .2; z += (rnd() - .5) * r * .2; y += h;
  }
}
function stack(x, z, h, r = .42, y0 = null) { const y = y0 ?? ground(x, z), n = Math.max(4, Math.round(h / .56)); slabs(x, z, y - .25, n, r, (h + .25) / n); }

// Terraces: main hall, the great pair, mountain shrine, hall by the rock, shelter.
const HALL = G + 1, TOP = G + 7, SHRINE = G + 2.2, ROCK = G - 1.5, SHELF = G + .2, HOUSE = G - 6.9;
terrace(-1, 12, -3, 8.6, HALL, true);
terrace(0, 11.4, -20.5, -9.4, TOP, true);
terrace(-9, -2.8, 5.4, 12.2, SHRINE);
terrace(-11.4, -4.6, 21.4, 32.6, ROCK);
terrace(-13.4, -9.4, 35.4, 58.6, SHELF);
terrace(18.6, 27.2, 26, 48, HOUSE);

// Halls: gabled or hipped tile roofs, red posts, lattice leaves.
const wallFrameOf = { 0: { front: 'front', back: 'back', left: 'left', right: 'right' }, 1: { front: 'right', right: 'back', back: 'left', left: 'front' }, '-1': { front: 'left', right: 'front', back: 'right', left: 'back' } };
function hall(cx, cz, y, X, Z, H, { turn = 0, bays = 3, hip = true, name = null, plain = false, over = 1.25, pitch = 1.15 }) {
  const top = y + H, wood = plain ? 0x6f5742 : 0x74402f, green = plain ? 0x6f5742 : 0x486d5c, plaster = 0xc4b493;
  // turn 1 looks towards +x, -1 towards -x.
  const at = (x, z) => turn ? [cx + turn * z, cz - turn * x] : [cx + x, cz + z], side = k => wallFrameOf[turn][k];
  if (turn) addBox(b, cx - Z - .6, cx + Z + .6, y - .6, y + .3, cz - X - .7, cz + X + .7, 0x918a7e); else addBox(b, cx - X - .7, cx + X + .7, y - .6, y + .3, cz - Z - .5, cz + Z + .7, 0x918a7e);
  const F = y + .3, xs = Array.from({ length: bays + 1 }, (_, i) => -X + 2 * X * i / bays), f = wallFrame(side('front'), Z, cx, cz);
  for (const x of xs) for (const s of BOTH) if (s > 0 || Math.abs(x) === X) column(b, ...at(x, s * Z), F, top, .16, { hex: wood, sides: 6, footH: .12 });
  xs.slice(1).forEach((x1, i) => {
    if (plain) { const m = (xs[i] + x1) / 2; panel(b, f, xs[i] + .17, x1 - .17, F, F + .9, .02, shade(wood, .8)); panel(b, f, xs[i] + .17, x1 - .17, F + .9, top - .62, .02, 0x9d9a8c); for (const u of [m - .8, m, m + .8]) panel(b, f, u - .05, u + .05, F + .9, top - .62, .06, wood); panel(b, f, xs[i] + .17, x1 - .17, F + 1.5, F + 1.58, .06, wood); } else latticeDoors(b, f, xs[i] + .17, x1 - .17, F + .12, top - .62, { leaves: plain || !hip ? 1 : 2, vert: 3, horiz: 4, frame: green, lat: 0x3c4f45, lit: false });
    panel(b, f, xs[i], x1, top - .62, top, 0, plaster); panel(b, f, xs[i], x1, F, F + .12, .02, wood);
  });
  bar(b, f, -X - .2, X + .2, top - .36, top - .04, 0, .12, green); bar(b, f, -X - .3, X + .3, top - .04, top + .2, -.1, .2, wood);
  for (const [k, U, d] of [['left', Z, X], ['right', Z, X], ['back', X, Z]]) {
    const w = wallFrame(side(k), d, cx, cz);
    panel(b, w, -U, U, F, top + .2, 0, plaster);
    for (const q of [F + .05, F + 1.1, top - .3]) bar(b, w, -U, U, q, q + .15, 0, .08, wood);
    if (k !== 'back') bar(b, w, -.09, .09, F, top, 0, .09, wood);
  }
  const RX = X + over, RZ = Z + over, eave = top + .28, ridge = eave + RZ * .72;
  const { high } = tiledRoof(b, { X: RX, Z: RZ, eave, ridge, gx: hip ? RX - RZ * .62 : RX, cx, cz, turn: !!turn, lift: hip ? .42 : .2, pitch, seg: 2, rollR: .11, ridgeH: .4, ridgeW: .3, rafters: plain || !hip ? null : { step: 3.4, r: .1, hex: green, inset: over * .85, flying: false, tip: 0xb5a88b } });
  if (!hip) for (const s of BOTH) { const w = wallFrame(side(s > 0 ? 'right' : 'left'), X, cx, cz); for (const k of BOTH) { const q = [w(0, top, 0), w(k * Z, top, 0), w(k * Z, high(X, Z) - .15, 0), w(0, high(X, 0) - .15, 0)]; addQuad(b, ...(k > 0 ? q : q.reverse()), plaster); } }
  if (name) { const o = .34, w = name.length * .25 + .15; bar(b, f, -w, w, top - .5, top + .16, o - .08, o, wood); panel(b, f, -w + .07, w - .07, top - .43, top + .09, o + .01, 0x211e1b); signText(b, f, name, 0, top - .35, .36, { d: o + .025, hex: 0xd8d1c0, gap: .2 }); }
}
hall(6, 2.6, HALL, 4.5, 3.1, 3, { name: '대웅전' });
hall(-5.9, 8.4, SHRINE, 1.9, 1.5, 2.3, { bays: 1, hip: false, name: '산신각', over: .9, pitch: 1.5 });
hall(-8.2, 27, ROCK, 3.9, 1.7, 2.5, { turn: 1, bays: 3, hip: false, name: '영신각', over: .9, pitch: 1.6 });
hall(22.9, 37, HOUSE, 10, 3.1, 2.7, { turn: -1, bays: 5, plain: true, over: .95, pitch: 2.7 });
// Narrow shelter along the foot of the rock with a row of red offering lanterns.
{
  const x0 = -12.6, x1 = -10.3, z0 = 36.2, z1 = 57.8, y = SHELF + 2.5;
  for (let i = 0; i < 9; i++) { const z = mix(z0 + .3, z1 - .3, i / 8); column(b, x1 - .3, z, SHELF, y, .09, { hex: 0x6f5742, sides: 5, footH: .08 }); if (i < 8) { panel(b, wallFrame('right', x0 + .5, 0, z + 1.31), -1.2, 1.2, SHELF + .75, SHELF + 1.05, .7, 0x7d6a56); for (let k = 0; k < 3; k++) { const q = z + .65 + k * .66; addBox(b, x1 - .55, x1 - .29, y - .48, y - .1, q - .13, q + .13, jitter(b, 0x8f3b2c, .12)); } } }
  panel(b, wallFrame('right', x0 + .1), -z1, -z0, SHELF - .3, y, 0, 0x857c70); addBox(b, x0 + .1, x0 + 1.15, SHELF, SHELF + .75, z0 + .2, z1 - .2, 0x90887b);
  const lo = y + .05, hi = y + .75; for (let i = 0; i < 12; i++) { const a = mix(z0 - .3, z1 + .3, i / 12), c = mix(z0 - .3, z1 + .3, (i + 1) / 12); addQuad(b, [x1 + .2, lo, c], [x1 + .2, lo, a], [x0 - .1, hi, a], [x0 - .1, hi, c], jitter(b, i > 1 && i < 9 ? 0x73584e : HUE.tile, .06)); addQuad(b, [x1 + .2, lo - .12, a], [x1 + .2, lo - .12, c], [x0, hi - .12, c], [x0, hi - .12, a], 0x5b4a3c); }
  bar(b, wallFrame('right', x1 + .16), -z1 - .3, -z0 + .3, lo - .16, lo + .03, 0, .06, 0x4e443b); for (const [z, k] of [[z0 - .3, 'back'], [z1 + .3, 'front']]) { const q = [[x0, lo - .15, z], [x1 + .2, lo - .15, z], [x1 + .2, lo, z], [x0, hi, z]]; addQuad(b, ...(k === 'front' ? q : q.reverse()), 0x4e443b); }
}

// Stairs from the path to the hall, and on to the top terrace.
function flight(u, w, z, y1, n, tread, rise) {
  const x0 = u - w / 2, x1 = u + w / 2, zn = z + n * tread, yn = y1 - n * rise;
  for (let i = 0; i < n; i++) {
    const y = y1 - i * rise, q = z + i * tread, hex = jitter(b, 0x8f8678, .1);
    addQuad(b, [x0, y - rise, q], [x1, y - rise, q], [x1, y, q], [x0, y, q], hex);
    addQuad(b, [x0, y - rise, q + tread], [x1, y - rise, q + tread], [x1, y - rise, q], [x0, y - rise, q], shade(0x9a9183, 1.05));
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) for (const [a, c, k] of [[x + s * .3, s, 0], [x, -s, 1]]) {
    const low = ground(x, zn) - .5, v = [[a, Math.min(low, yn - .3), zn], [a, Math.max(0, ground(x, z) - 1), z], [a, y1 + .16, z], [a, yn + .16, zn]];
    addQuad(b, ...(c > 0 ? v : v.reverse()), 0x847b6e);
    if (k) { const [p, q] = s > 0 ? [x, x + .3] : [x - .3, x]; addQuad(b, [p, yn + .16, zn], [q, yn + .16, zn], [q, y1 + .16, z], [p, y1 + .16, z], 0x9a9183); addQuad(b, [p, yn - .6, zn], [q, yn - .6, zn], [q, yn + .16, zn], [p, yn + .16, zn], 0x847b6e); }
  }
}
flight(5.4, 2.4, 8.6, HALL, 34, .3, (HALL - ground(5.4, 18.8)) / 34);
flight(10.2, 1.5, -9.4, TOP, 24, .26, (TOP - HALL) / 24);

// Cheonjitap, the pair on the highest terrace, and the five Obang towers.
cone(3.5, -14.6, TOP, 12.9, 2.7, 12, 9, 2); cone(8.5, -15, TOP, 12.6, 2.6, 12, 9, 2);
[[1.3, -10.6, 4.2], [5.9, -10.8, 3.4], [10.4, -18.9, 4.4], [5.9, -19.2, 5.4], [1.4, -18.6, 5]].forEach(([x, z, h]) => cone(x, z, TOP, h, h * .23, 4, 6, 1));
// Larger cones beside the stairs and on both sides of the court.
[[-.9, 15.4, 6.8, 1.6], [9.7, 12.4, 6.4, 1.5], [8.6, 18.4, 5.2, 1.3], [1, 21, 5.4, 1.35], [-3.4, 18.4, 4.6, 1.2], [9.1, 24.6, 4.8, 1.25], [-1.8, 25.4, 5.6, 1.4], [8.2, 31.2, 4.2, 1.1], [-2.6, 32.4, 4.8, 1.2], [8, 38.2, 4.4, 1.15],
  [-5.6, 38.4, 4.6, 1.2], [-6.6, 46.4, 3.9, 1.05], [6.4, 45.6, 3.7, 1], [-5.4, -2.4, 5, 1.3], [-10.4, 1.4, 4.4, 1.15], [-4, -9.6, 4.6, 1.2], [-13.6, 12.6, 4.4, 1.15], [-13.4, 21.8, 4, 1.05]]
  .forEach(([x, z, h, r]) => cone(x, z, ground(x, z), h, r, 5, 6, 1));
// Single columns of flat stones on the walls, along the stairs and in the court.
for (const [x, z] of [[-.3, 7.9], [.9, 8], [8.6, 8], [9.9, 7.9], [11.2, 7.9]]) stack(x, z, 1.3 + rnd() * 1.1, .3, HALL + .25);
for (const x of [.8, 7.6]) stack(x, -9.9, 1.3 + rnd(), .3, TOP + .25);
for (const [x, z] of [[3.2, 13.2], [7.6, 15], [3, 17], [6.6, 27.6], [.8, 29], [5.8, 34.6], [-7.8, 34.6], [9, 42], [-7.6, 51.4], [-8.4, 17.4], [-8.4, -3.8]]) stack(x, z, 1.6 + rnd() * 1.5, .4);
await finishModel(b, id, { fine: 1, slack: .022, quantum: .002 });
