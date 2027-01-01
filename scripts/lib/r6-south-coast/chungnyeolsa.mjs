// Chungnyeolsa shrine in Tongyeong, the 1606 shrine of admiral Yi Sun-sin.
// Halls (main shrine, inner, middle and outer gates, side halls, Ganghanru pavilion): https://encykorea.aks.ac.kr/Article/E0058141 ,
//   https://namu.wiki/w/%EC%B6%A9%EB%A0%AC%EC%82%AC(%ED%86%B5%EC%98%81)
// Plan: OpenStreetMap footprints (ODbL) for the main shrine, four side halls, the outer gate and the pavilion; ground from the terrain model.
// Estimated: which outline is which hall, bay counts, all heights, colours, the place of the inner and middle gates and the walls.
// Origin: ground at the outer gate. x east, z south.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { place, tone, lamp } from './parts.mjs';
import { giwa, beams } from './hanok.mjs';
import { faces } from './parts.mjs';
import { gable, bay, terrace, flight, tileWall, post, beam, RED, GREEN, TIMBER, STONE } from './halls.mjs';

// Ground above the origin, from the terrain model.
const G = { main: 8.95, inner: 6.1, middle: 2.4, west: 2.4, east: .35, upper: 3.5, pavilion: -1.75 };

/** Hall with a porch: front looks to local +z. bays = kinds of the inner front wall. */
function hall(L, { X, Z, eX, eZ, eave, ridge, podium, porch = 1.4, bays, skirt = 4, stair = 1, sides = 'stone' }) {
  const { b, d } = L, P = podium, n = bays.length;
  terrace(L, -X - .9, X + .9, -Z - .8, Z + 1.1, P, -skirt, STONE, P + .6);
  if (stair) flight(L, 0, 2.2, Z + 1.1, P, -.15, .3);
  const f = faces(-X, X, -Z, Z - porch), w = 2 * X / n;
  bays.forEach((k, i) => bay(L, f[0], i * w + .12, (i + 1) * w - .12, P + .1, eave + .05, k));
  const deep = 2 * Z - porch;
  for (const e of [f[1], f[3]]) for (let i = 0; i < 2; i++) bay(L, e, deep * i / 2, deep * (i + 1) / 2, P + .1, eave + .1, sides);
  for (let i = 0; i < 2; i++) bay(L, f[2], i * X, (i + 1) * X, P + .1, eave + .1, 'wall');
  addBox(b, -X, X, P, P + .1, -Z, Z - porch, TIMBER);
  if (bays.some(k => k === 'open')) { bays.forEach((k, i) => { if (k === 'open') { addBox(b, -X + i * w, -X + (i + 1) * w, P + .1, P + .5, Z - porch - .02, Z - .2, 0x9a7650); b.pushQuad(0, [-X + i * w, P + .52, Z - porch - 2.2], [-X + (i + 1) * w, P + .52, Z - porch - 2.2], [-X + (i + 1) * w, eave, Z - porch - 2.2], [-X + i * w, eave, Z - porch - 2.2], 0xbfae92, [0, 0, 1]); } }); }
  for (let i = 0; i <= n; i++) { post(b, -X + i * w, Z, P, eave + .1, .17, RED, 6, d); post(b, -X + i * w, Z - porch, P, eave + .1, .16, RED, 4, null); beam(b, -X + i * w - .08, -X + i * w + .08, eave - .4, eave - .16, Z - porch, Z, GREEN); beam(d, -X + i * w - .13, -X + i * w + .13, eave - .2, eave + .04, Z - .2, Z + .55, 0x5d8a78);  }
  beam(b, -X, X, eave - .32, eave - .02, Z - .1, Z + .1, GREEN); beam(b, -X, X, eave - .02, eave + .2, Z - .13, Z + .13, RED); ribbon(d, [[-X, eave - .17, Z + .105], [X, eave - .17, Z + .105]], .07, 0xd8cdb4);
  for (const s of [-1, 1]) { b.pushTri(0, [s * X, eave + .1, -Z], [s * X, eave + .1, Z], [s * X, ridge - .4, 0], 0xcabfa8, [s, 0, 0]); addBox(d, s * X - .05, s * X + .06, eave + .1, eave + .3, -Z, Z, GREEN); }
  gable(L, { X: eX, Z: eZ, cx: X, cz: Z, eave, ridge });
}

/** Three bay gate with a raised middle. */
function gate(L, { mid, side, Z, eave, up, skirt = 4 }) {
  const { b, d } = L, X = mid / 2 + side;
  terrace(L, -X - .5, X + .5, -Z - .7, Z + .7, .3, -skirt, STONE, .8);
  const f = faces(-X, X, -.12, .12);
  bay(L, f[0], .1, side - .1, .35, eave - .1, 'gate'); bay(L, f[0], side + .1, side + mid - .1, .35, eave + up - .1, 'gate'); bay(L, f[0], side + mid + .1, 2 * X - .1, .35, eave - .1, 'gate');
  f[2].quad(b, 0, side, .3, eave, 0, RED); f[2].quad(b, side, side + mid, .3, eave + up, 0, RED); f[2].quad(b, side + mid, 2 * X, .3, eave, 0, RED);
  for (const x of [-X, -mid / 2, mid / 2, X]) { const h = Math.abs(x) > mid / 2 ? eave : eave + up; for (const z of [-Z, Z]) post(b, x, z, .3, h, .15, RED, 4, z > 0 ? d : null); beam(b, x - .08, x + .08, h - .3, h - .06, -Z, Z, GREEN); }
  for (const s of [-1, 1]) for (const e of faces(-X, X, -Z, Z).slice(1, 2)) { const x = s * X; b.pushQuad(0, [x, .3, -Z], [x, .3, Z], [x, eave, Z], [x, eave, -Z], 0xcabfa8, [s, 0, 0]); b.pushTri(0, [x, eave, -Z], [x, eave, Z], [x, eave + 1.1, 0], 0xcabfa8, [s, 0, 0]); addBox(d, x - .06, x + .06, 1.3, 1.44, -Z, Z, TIMBER); }
  for (const z of [-Z, Z]) { for (const [x0, x1, h] of [[-X, -mid / 2, eave], [mid / 2, X, eave], [-mid / 2, mid / 2, eave + up]]) { beam(b, x0, x1, h - .28, h, z - .09, z + .09, GREEN); beam(b, x0, x1, h, h + .2, z - .12, z + .12, RED); } }
  for (const s of [-1, 1]) gable(L, { X: side / 2 + .3, Z: Z + 1.15, cx: side / 2, cz: Z, eave, ridge: eave + 1.55, x: s * (mid / 2 + side / 2 + .3), lift: .08, boards: null, small: true });
  b.pushQuad(0, [-mid / 2, eave, -Z], [-mid / 2, eave, Z], [-mid / 2, eave + up, Z], [-mid / 2, eave + up, -Z], RED, [-1, 0, 0]); b.pushQuad(0, [mid / 2, eave, -Z], [mid / 2, eave, Z], [mid / 2, eave + up, Z], [mid / 2, eave + up, -Z], RED, [1, 0, 0]);
  gable(L, { X: mid / 2 + .75, Z: Z + 1.3, cx: mid / 2, cz: Z, eave: eave + up, ridge: eave + up + 1.75, lift: .14, small: true, boards: null });
}

export function chungnyeolsa() {
  const L = createLeveled({ flat: true, matte: { rough: .82 }, emissive: [1, .82, .55], seed: 16 }), { b, d } = L;
  // Main shrine, 3 bays under a gable roof.
  place(L, { x: 2.5, y: G.main, z: -46, ry: -.02 }, () => hall(L, { X: 3.7, Z: 3, eX: 4.9, eZ: 4.55, eave: 4.2, ridge: 7.1, podium: 1.05, porch: 1.5, bays: ['door', 'door', 'door'] }));
  place(L, { x: 1.4, y: G.inner, z: -32.5, ry: -.05 }, () => gate(L, { mid: 2.4, side: 2, Z: 1.25, eave: 2.7, up: .75 }));
  place(L, { x: .4, y: G.middle, z: -19, ry: -.08 }, () => gate(L, { mid: 2.3, side: 1.9, Z: 1.2, eave: 2.6, up: .7 }));
  place(L, { x: 0, y: .1, z: 0, ry: -.124 }, () => gate(L, { mid: 3, side: 2.6, Z: 1.7, eave: 3.1, up: 1 }));
  // Side halls: fronts look into the court.
  place(L, { x: -17, y: G.west, z: -12, ry: Math.PI / 2 - .138 }, () => hall(L, { X: 5.6, Z: 2.7, eX: 6.75, eZ: 4, eave: 3.35, ridge: 5.7, podium: .55, bays: ['door', 'open', 'open', 'door'], sides: 'wall' }));
  place(L, { x: 19.5, y: G.east, z: -7, ry: -Math.PI / 2 - .06 }, () => hall(L, { X: 5.6, Z: 2.8, eX: 6.75, eZ: 4.1, eave: 3.35, ridge: 5.75, podium: .7, bays: ['door', 'open', 'open', 'door'], sides: 'wall' }));
  place(L, { x: 16.2, y: G.upper, z: -26, ry: -Math.PI / 2 - .035 }, () => hall(L, { X: 5.1, Z: 2, eX: 6.2, eZ: 3, eave: 3, ridge: 4.9, podium: .5, porch: 1, bays: ['door', 'door'], sides: 'wall' }));
  // Ganghanru: two storeys, open below, railed floor above, hip and gable roof.
  place(L, { x: -3, y: G.pavilion, z: 16.4, ry: -.137 }, () => {
    const X = 3.95, Z = 3.1, xs = [-X, -1.35, 1.35, X], zs = [-Z, 0, Z], F = 2.75, E = 5.35;
    terrace(L, -X - .7, X + .7, -Z - .7, Z + .7, .4, -4, STONE, 1.2);
    for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < X && 0) continue; addBox(b, x - .24, x + .24, .4, 1.1, z - .24, z + .24, 0xb5afa2); post(b, x, z, 1.05, F - .1, .19, RED, 6, null); if (z || Math.abs(x) === X) post(b, x, z, F, E, .15, RED, 6, null); }
    addBox(b, -X - .55, X + .55, F - .18, F, -Z - .55, Z + .55, 0x9a7650, 0, { bottom: true }); for (const z of zs) addBox(b, -X - .5, X + .5, F - .42, F - .18, z - .12, z + .12, TIMBER, 0, { bottom: true });
    for (let i = 1; i < 8; i++) ribbon(d, [[-X - .55 + i * (2 * X + 1.1) / 8, F + .012, -Z - .5], [-X - .55 + i * (2 * X + 1.1) / 8, F + .012, Z + .5]], .025, 0x6d5136, { across: [1, 0, 0] });
    for (const e of faces(-X - .45, X + .45, -Z - .45, Z + .45)) { // cloud legged railing
      e.bar(b, 0, e.len, F + .78, F + .86, -.05, .05, RED); e.quad(b, 0, e.len, F + .5, F + .56, 0, RED);
      const n = Math.round(e.len / 1.35); for (let i = 0; i <= n; i++) { const s = e.len * i / n; e.quad(b, Math.max(0, s - .05), Math.min(e.len, s + .05), F, F + .82, .01, RED); if (i < n) { e.quad(d, s + .05, s + e.len / n - .05, F + .1, F + .5, 0, 0x8a6a4c); for (const q of [.5]) e.quad(d, s + e.len / n * q - .16, s + e.len / n * q + .16, F + .22, F + .38, .012, 0x3e2d22); } } }
    beams(L, { X, Z, xs, zs: [0], y0: E - .5, y1: E + .25 });
    giwa(L, { eaveX: X + 1.4, eaveZ: Z + 1.4, ridgeX: 3.1, eaveH: E + .25, ridgeH: E + 2.75, colX: X, colZ: Z, lift: .5, roll: 1.5 });
    addBox(b, -.95, .95, E - .75, E - .18, Z + .16, Z + .24, 0x2f3430, 0, { bottom: true }); addBox(d, -.86, .86, E - .68, E - .25, Z + .24, Z + .255, 0x4a5049, 0, { bottom: true }); // blank name board
    // Wooden stair at the back.
    for (let i = 0; i < 9; i++) addBox(b, 1.7, 2.9, .4 + i * .26, .47 + i * .26, -Z - 3.1 + i * .29, -Z - 2.78 + i * .29, 0x8a6a4a, 0, { bottom: true }); for (const x of [1.66, 2.94]) addStrut(b, [x, .35, -Z - 3.1], [x, F - .1, -Z - .5], .07, TIMBER);
  });
  // Flights between the terraces and the paved walk on the axis.
  flight(L, 2.3, 3, -40.3, G.main + .05, 7.35, .34); flight(L, 1.1, 3, -31.1, G.inner + .28, 3.15, .36); flight(L, .2, 2.8, -17.1, G.middle + .28, 1.55, .36); flight(L, -.4, 3, 2.4, .35, -.85, .38); flight(L, -5, 3, 21, -1.4, -3.1, .4);
  const walk = [[2.2, -38.2, 7.35], [1.7, -34.6, 6.25]], walk2 = [[1, -24.6, 3.2], [.6, -21, 2.6]], walk3 = [[.2, -14.7, 1.55], [0, -2.4, .3]], walk4 = [[-.8, 5.1, -.85], [-2.2, 11.6, -1.5]];
  for (const w of [walk, walk2, walk3, walk4]) { const [[x0, z0, y0], [x1, z1, y1]] = w, k = 1.3, n = Math.max(1, Math.round((z1 - z0) / 2)); const p = (t, s, o = 0) => [x0 + (x1 - x0) * t + s, y0 + (y1 - y0) * t + .1 + o, z0 + (z1 - z0) * t];
    b.pushQuad(0, p(0, -k), p(1, -k), p(1, k), p(0, k), 0xa79f90, [0, 1, 0]); for (const s of [-k, k]) b.pushQuad(0, p(0, s, -.9), p(1, s, -.9), p(1, s), p(0, s), 0x8f887a, [s, 0, 0]);
    for (let i = 0; i <= n; i++) ribbon(d, [p(i / n, -k, .01), p(i / n, k, .01)], .035, 0x7d7668, { across: [0, 0, 1] }); }
  // Precinct walls. Heights at the ends follow the ground.
  const W = (x0, z0, y0, x1, z1, y1) => tileWall(L, [x0, y0, z0], [x1, y1, z1]);
  W(-4.7, .5, .1, -24, -2, .2); W(4.7, .6, .1, 26, 2.4, -.1); W(-24, -2, .2, -24, -31, 5.6); W(26, 2.4, -.1, 25, -31, 4);
  W(-24, -31, 5.6, -2.2, -32.6, 6.1); W(5, -32.4, 6, 25, -31, 4); W(-12, -32.5, 6, -11, -57, 11.2); W(16, -32, 5, 15.5, -56, 10.7); W(-11, -57, 11.2, 15.5, -56, 10.7);
  W(-3.1, -19.3, 2.4, -10, -20, 3); W(3.9, -18.8, 2.3, 11.2, -18.2, 1.8);
  for (const [x, z, y] of [[-3.4, -7, .9], [4, -6.5, .7]]) lamp(L, x, z, y, 2.6);
  return L;
}
