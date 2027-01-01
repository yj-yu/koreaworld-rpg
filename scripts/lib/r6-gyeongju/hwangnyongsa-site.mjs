// Hwangnyongsa site: base of the nine-storey wooden pagoda and of the main golden hall behind it.
// Published: pagoda 7 by 7 bays, eight stones a side about 1 m across with a covered core stone in the
// middle, golden hall 9 by 4 bays with the pedestals of three great images, hall north of the pagoda
// (encykorea.aks.ac.kr E0065126, E0065131). Pagoda side 22.2 m from published surveys.
// Place, spacing of the two bases (49 m), terrace sizes, the pairs of front stairs and the narrow outer
// ring of stones at the hall were checked against an aerial view (view only).
// Estimated: terrace heights (about 1 m), single stones, paths, boards, lamps.
import { createLeveled, addBox, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';
import { TURF, stone } from './parts.mjs';

const G = [0xa8a193, 0x9b9485, 0xb2ab9d, 0x918a7c, 0xa39b8a];
// Ground of the site in cm above the origin, every 6 m from x -42, z -72 (public elevation data). The low
// terraces follow it, about 1 m high all round, as the real ones lie on the field.
const GROUND = [[279,294,318,347,364,330,242,156,83,25,-36,-99,-144,-165,-162],
[303,300,317,350,381,363,278,189,106,34,-42,-121,-181,-212,-208],
[318,303,308,336,371,363,292,205,121,47,-42,-139,-216,-258,-253],
[326,305,299,312,332,324,270,201,128,53,-48,-163,-255,-303,-291],
[307,305,301,302,306,292,255,198,127,46,-68,-191,-284,-331,-324],
[275,294,303,305,299,284,253,196,116,20,-99,-216,-300,-341,-334],
[238,272,300,311,303,287,257,192,98,-17,-134,-233,-301,-330,-321],
[208,247,281,298,295,279,249,180,77,-47,-158,-234,-282,-299,-291],
[200,221,245,259,256,241,204,138,46,-60,-153,-211,-243,-253,-246],
[198,196,204,211,212,196,154,96,23,-57,-131,-178,-204,-212,-205],
[198,172,161,163,169,153,105,55,7,-39,-92,-136,-165,-176,-169],
[196,150,123,120,129,113,62,19,-5,-14,-44,-88,-125,-143,-136],
[180,134,99,84,82,66,27,0,-6,3,-14,-46,-78,-101,-103],
[145,119,89,62,41,20,6,-2,-1,7,-4,-19,-39,-55,-59],
[111,109,88,57,24,0,-2,-2,0,3,-1,-3,-11,-20,-22],
[88,102,93,67,34,10,2,-2,-4,-4,-2,5,3,-2,-1],
[88,96,98,91,73,49,19,-2,-12,-11,-3,5,3,-2,-1],
[103,99,98,99,98,80,44,12,-4,-4,-2,0,-1,-2,-2]];
export const ground = (x, z) => { const u = Math.max(0, Math.min(13.999, (x + 42) / 6)), v = Math.max(0, Math.min(16.999, (z + 72) / 6)), i = u | 0, j = v | 0, p = u - i, q = v - j, R = GROUND; return ((R[j][i] * (1 - p) + R[j][i + 1] * p) * (1 - q) + (R[j + 1][i] * (1 - p) + R[j + 1][i + 1] * p) * q) / 100; };
export const T = { pagoda: { x: 0, z: 0, X: 14.1, Z: 13.6, up: .95 }, hall: { x: .95, z: -46.9, X: 26.6, Z: 13.9, up: 1.05 } };

/** Turf terrace: grass top, a row of face stones, earth slope outside. */
function terrace({ b, d }, { x: ox, z, X, Z, up }, r) {
  const H = (x, w) => ground(x, w) + up, step = 5, n = Math.round(2 * X / step), m = Math.round(2 * Z / step), K = Array.from({ length: (n + 1) * (m + 1) }, () => .97 + r() * .06);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (u, v) => { const x = ox - X + 2 * X * u / n, w = z - Z + 2 * Z * v / m; return [x, H(x, w), w]; }; b.pushQuad(0, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), tone((i * 7 + j * 3) % 4 ? TURF : 0x8d8a5e, K[i * m + j]), [0, 1, 0]); }
  const c = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
  c.forEach(([x, w], i) => { const [u, v] = c[(i + 1) % 4], L = Math.hypot(u - x, v - w), dx = (u - x) / L, dz = (v - w) / L, nx = dz, nz = -dx, g = Math.round(L / step);
    const at = (t, f = 0) => [ox + x + dx * t + nx * f, z + w + dz * t + nz * f], hh = t => H(...at(t)), P = (t, y, f) => { const [a, e] = at(t, f); return [a, y, e]; };
    for (let s = 0; s < g; s++) { const p = L * s / g, q = L * (s + 1) / g, o = t => { const k = t < .01 ? -.95 : t > L - .01 ? .95 : 0, [a, e] = at(t + k, .95); return [a, ground(a, e) - .25, e]; };
      b.pushQuad(0, P(p, hh(p) - .42, 0), P(q, hh(q) - .42, 0), o(q), o(p), tone(TURF, .86), [nx, 1.2, nz]); b.pushQuad(0, P(p, hh(p) - .5, 0), P(q, hh(q) - .5, 0), P(q, hh(q), 0), P(p, hh(p), 0), 0x77754e, [nx, 0, nz]); }
    const k = Math.round(L / 1.9);
    for (let s = 0; s < k; s++) { if (r() < .07) continue; const a = L * (s + .04 + r() * .05) / k, q = L * (s + .97 - r() * .05) / k, j = r() * .1 - .04, f = .12 + r() * .16, hex = G[Math.floor(r() * 5)], ya = hh(a), yq = hh(q);
      b.pushQuad(0, P(a, ya - .6, f + .05), P(q, yq - .6, f + .05), P(q, yq + j, f), P(a, ya + j, f), hex, [nx, 0, nz]); b.pushQuad(0, P(a, ya + j, f), P(q, yq + j, f), P(q, yq + j, -.42), P(a, ya + j, -.42), tone(hex, 1.08), [0, 1, 0]);
      for (const [t, y] of [[a, ya], [q, yq]]) d.pushQuad(0, P(t, y - .6, f), P(t, y + j, f), P(t, y + j, -.42), P(t, y - .6, -.42), tone(hex, .8)); }
  });
}
/** Steps left in the middle of a side; dir +1 south, -1 north. */
function steps(b, { x: ox, z, Z, up }, x, w, dir, r) { const n = 5; for (let i = 0; i < n; i++) { const q = z + dir * (Z + .2 + i * .36), t = z + dir * Z, h = ground(x, t) + (up - .12) * (1 - i / n) + (ground(x, q) - ground(x, t)) * i / n; addBox(b, x - w, x + w, h - .45, h, Math.min(q, q + dir * .38), Math.max(q, q + dir * .38), tone(G[i % 5], .96 + r() * .08)); } }

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .82, .56], matte: { rough: .95, metal: 0 } }), { b, d } = L, r = mulberry32(645), pick = () => G[Math.floor(r() * 5)];
  const pg = T.pagoda, gh = T.hall;
  terrace(L, pg, r); terrace(L, gh, r);
  for (const x of [-6.1, 6.1]) { steps(b, pg, x, 1, 1, r); steps(b, pg, x, 1, -1, r); steps(b, gh, x - .8, 1.1, 1, r); }
  const hp = (x, z) => ground(x, z) + pg.up, hh = (x, z) => ground(x, z) + gh.up, C0 = hp(0, 0);
  // 64 pagoda stones on a 3.17 m grid, large flat-topped boulders of uneven shape.
  let k = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { k++; if (k === 12 || k === 50) continue; const x = (i - 3.5) * 3.17 + (r() - .5) * .16, z = (j - 3.5) * 3.17 + (r() - .5) * .16; if (Math.abs(x) < 2 && Math.abs(z) < 2) { stone(b, x, z, hp(x, z) - .2, hp(x, z) + .16, .55, .5, pick(), { sides: 6, seed: k }); continue; } const R = .62 + r() * .26; stone(b, x, z, hp(x, z) - .25, hp(x, z) + .2 + r() * .16, R, R * (.8 + r() * .3), pick(), { sides: 6, seed: k, turn: r() * 3 }); }
  // Core stone and the big stone laid over it.
  stone(b, 0, 0, C0 - .1, C0 + .62, 2.25, 1.65, 0x9c9586, { sides: 9, seed: 91, jit: .12, taper: .93 }); stone(b, .1, -.05, C0 + .6, C0 + 1.5, 1.5, 1.2, 0xada595, { sides: 8, seed: 92, jit: .2, taper: .74 });
  for (const [x, z] of [[-1.6, .3], [1.65, -.35]]) d.pushQuad(0, [x - .16, C0 + .68, z - .12], [x - .16, C0 + .68, z + .12], [x + .16, C0 + .68, z + .12], [x + .16, C0 + .68, z - .12], 0x5e584e, [0, 1, 0]);
  // Golden hall: 10 by 5 column stones and the pedestal row behind the middle.
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { k++; const x = (i - 4.5) * 5.03 - .8, z = -49.3 + (j - 2) * 4.95; if (j === 2 && i > 1 && i < 8 || r() < .05) continue; const R = .68 + r() * .24; stone(b, x + (r() - .5) * .2, z + (r() - .5) * .2, hh(x, z) - .25, hh(x, z) + .18 + r() * .16, R, R * (.82 + r() * .3), pick(), { sides: 6, seed: k, turn: r() * 3 }); }
  // Narrow outer ring, mostly half sunk.
  for (const [n, f] of [[11, i => [(i - 5) * 4.95 - .4, -35.4]], [6, i => [-25.2, -59 + i * 4.8]], [6, i => [24.4, -59 + i * 4.8]]]) for (let i = 0; i < n; i++) { k++; if (r() < .12) continue; const [x, z] = f(i); stone(b, x, z, hh(x, z) - .2, hh(x, z) + .1 + r() * .1, .5, .44, pick(), { sides: 5, seed: k, turn: r() * 3 }); }
  const HX = -.8, HZ = -51.4, Y = x => hh(HX + x, HZ);
  const sock = (x, z, w, l, y) => { d.pushQuad(0, [x - w, y, z - l], [x - w, y, z + l], [x + w, y, z + l], [x + w, y, z - l], 0x4f4a41, [0, 1, 0]); };
  for (const [x, rx, rz, h, s] of [[0, 2.15, 1.75, 1.15, 201], [-6, 1.8, 1.45, .95, 202], [6, 1.85, 1.5, 1, 203]]) { stone(b, HX + x, HZ - .6, Y(x) - .35, Y(x) + h, rx, rz, 0xa69e8e, { sides: 9, seed: s, jit: .13, taper: .86 }); for (const q of [-.42, .42]) sock(HX + x + q * rx, HZ - .4, .2, .34, Y(x) + h * 1.075); sock(HX + x, HZ - .4 - rz * .5, .28, .16, Y(x) + h * 1.07); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k++; stone(b, HX + s * (9.4 + i * 1.75), HZ - 1.3 + (i % 2) * 1.5, Y(s * (9.4 + i * 1.75)) - .25, Y(s * (9.4 + i * 1.75)) + .42 + r() * .2, .72, .6, pick(), { sides: 6, seed: k }); sock(HX + s * (9.4 + i * 1.75), HZ - 1.3 + (i % 2) * 1.5, .11, .11, Y(s * (9.4 + i * 1.75)) + .66); }
  // Low kerb lines that lead from both stairs to the south, as laid on the site.
  for (const x of [-6.1, 6.1]) for (let i = 0; i < 6; i++) addBox(b, x - .14, x + .14, ground(x, 17 + i * 1.1) - .3, ground(x, 17 + i * 1.1) + .1, 16.6 + i * 1.1, 17.62 + i * 1.1, tone(G[i % 5], .95));
  addBox(b, -10.4, 6.4, -.6, .08, 17.0, 17.2, G[1]);
  // Site board at the south, small board at the hall, low lamps.
  const board = (x, z, y, w) => { for (const s of [-1, 1]) addBox(b, x + s * w - .06, x + s * w + .06, y - 1.2, y + 1.5, z - .06, z + .06, 0x5b4c3c); addBox(b, x - w, x + w, y + .7, y + 1.45, z - .07, z + .07, 0x6d5c4a); b.pushQuad(0, [x - w + .1, y + .77, z + .08], [x + w - .1, y + .77, z + .08], [x + w - .1, y + 1.38, z + .08], [x - w + .1, y + 1.38, z + .08], 0xd3cdbe, [0, 0, 1]);
    for (let i = 0; i < 4; i++) d.pushQuad(0, [x + .1, y + 1.26 - i * .12, z + .09], [x + w - .25 - (i % 2) * .2, y + 1.26 - i * .12, z + .09], [x + w - .25 - (i % 2) * .2, y + 1.3 - i * .12, z + .09], [x + .1, y + 1.3 - i * .12, z + .09], 0x6b655b, [0, 0, 1]); d.pushQuad(0, [x - w + .2, y + .85, z + .09], [x - .1, y + .85, z + .09], [x - .1, y + 1.3, z + .09], [x - w + .2, y + 1.3, z + .09], 0x9aa08a, [0, 0, 1]); };
  board(10.4, 20.4, .1, 1.3);
  for (const [x, z] of [[-8, 20], [8, 20], [-18, 17.2], [17.6, 17.2], [17.8, 2]]) { const y = ground(x, z); addBox(b, x - .1, x + .1, y - .7, y + .55, z - .1, z + .1, 0x4e4f4b); addBox(b, x - .08, x + .08, y + .55, y + .68, z - .08, z + .08, 0xe9d7ae, GLOW); }
  // Rope line along the south side of the pagoda base.
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const x = s * (8 + i * 1.6); addBox(b, x - .05, x + .05, -.8, .6, 18.1, 18.2, 0x6b5a46); } ribbon(b, Array.from({ length: 9 }, (_, i) => [s * (8 + i * .8), i % 2 ? .46 : .53, 18.15]), .045, 0x8f7f64); }
  return L;
}
const boxP = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], A = T.pagoda, B = T.hall;
const box = (t, e = 0) => boxP(t.x - t.X, t.x + t.X, t.z - t.Z, t.z + t.Z + e), run = (x, w, z0, z1) => boxP(x - w, x + w, Math.min(z0, z1), Math.max(z0, z1));
export const plat = [
  { pts: box(A), d: A.up }, { pts: box(B), d: B.up },
  // Stairs: two halves of the rise, laid on the ground.
  ...[-6.1, 6.1].flatMap(x => [[x, 1, A.z + A.Z, 1, A.up], [x, 1, A.z - A.Z, -1, A.up], [x - .8, 1.1, B.z + B.Z, 1, B.up]].flatMap(([c, w, z, s, h]) => [{ pts: run(c, w, z, z + s), d: +(h * .72).toFixed(2) }, { pts: run(c, w, z + s, z + s * 2), d: +(h * .34).toFixed(2) }])),
];
const up = (x, z, h) => +(ground(x, z) + h).toFixed(2);
export const coll = [
  { pts: boxP(-2.1, 2.1, -1.5, 1.5), h: up(0, 0, A.up + .65) }, { pts: boxP(-1.2, 1.3, -1, 1), h: up(0, 0, A.up + 1.5) },
  ...[[0, 2, 1.15], [-6, 1.6, .95], [6, 1.7, 1]].map(([x, w, h]) => ({ pts: boxP(x - .8 - w, x - .8 + w, -53.4, -50.7), h: up(x - .8, -51.4, B.up + h) })),
  { pts: boxP(9, 11.8, 20.3, 20.5), h: 1.5 },
];
