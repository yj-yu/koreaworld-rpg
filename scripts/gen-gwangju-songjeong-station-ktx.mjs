// Gwangju Songjeong station (KTX and SRT) on its real plan: a white roof with a
// double-curved edge swells towards the square, two closed footbridges cross the
// tracks to long blue platform roofs. x runs along the tracks (north-east), +z
// faces the square. Heights, facade bays and interior are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, mulberry32, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2015, [.66, .6, .46]), id = 'gwangju-songjeong-station-ktx', rng = mulberry32(9);
const G = 3.4, T = G + 14.2;                 // ground at the pivot, roof edge
const white = 0xc4c9ca, roofHex = 0xb4babb, steel = 0x858d91, stone = 0x8f8b82, dark = 0x474d51, glass = 0x4d646e, blue = 0x5f86b4, peri = 0x8d9ac0, tan = 0xa39684;
const DEM = { x0: -195, z0: -110, s: 15, rows: [[-3.52,-4,-3.27,-2.37,-2.19,-2.75,-2.78,-1.96,-2.01,-1.25,-0.93,-1.03,-1.02,-1.03,-1.08,-0.88,-0.32,-0.35,-0.17,-0.06,-0.5,-0.88,-1.09,-1.81,-1.43,-1.24,-1.19,-1.28,-0.96], [-2.97,-2.72,-1.74,-1.12,-1.05,-1.23,-1.88,-2.03,-2.12,-1.73,-0.93,-1.01,-1.03,-1.17,-1.73,-1.42,-1.62,-1.72,-0.9,-0.88,-1.02,-1.03,-1.11,-1.86,-2.13,-1.97,-2,-2.14,-1.22], [-3.03,-2.34,-2.01,-1.2,-1.07,-1.43,-1.94,-2.03,-2.03,-2.04,-1.26,-0.93,-0.86,-1.56,-2.23,-2.03,-2.18,-2.09,-1.16,-1.03,-1.2,-1.68,-2.18,-2.58,-2.09,-2.02,-2.03,-1.73,-1.44], [-2.94,-2.12,-2.11,-1.88,-1.88,-2.09,-2.07,-2.03,-2.03,-2.09,-1.75,-0.93,-1.04,-1.93,-1.61,-1.84,-1.85,-1.27,-1.05,-1.16,-1.99,-2.1,-2.76,-3.27,-2.52,-1.91,-1.17,-0.95,-1], [-2.02,-1.96,-2.01,-1.97,-1.95,-2.28,-2.34,-2.03,-1.87,-2.1,-2.08,-1.27,-0.86,-1.21,-0.86,-1.14,-0.87,-0.4,-0.82,-0.84,-1.72,-1.78,-2.41,-2.83,-2.34,-1.82,-1.05,-1,-1.07], [-2.02,-2.12,-1.95,-2.28,-2.7,-3.04,-3.07,-3.02,-2.66,-2.94,-2.75,-1.73,-1.03,-1.12,-0.91,-0.5,0.07,0.27,-0.1,-0.49,-1.02,-1.02,-1.23,-1.64,-1.35,-1.03,-0.99,-1.03,-1.03], [-2.13,-1.89,-2.16,-3,-3.14,-3.03,-2.93,-3.07,-3.03,-3.12,-2.75,-1.41,-0.84,-0.45,-0.01,0.49,0.93,0.54,-0.06,-1.06,-1.05,-1.08,-0.98,-1.03,-0.98,-1.03,-1.03,-1.03,-1.03], [-1.37,-1.06,-1.68,-2.64,-2.89,-3.07,-3.12,-3.06,-3.03,-3.02,-2.49,-1.48,-0.71,0.15,0.85,1.13,1.1,0.14,-0.47,-1.15,-1,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03], [-0.97,-0.95,-0.94,-1.37,-1.7,-2.05,-2.6,-2.78,-3.03,-3.21,-2.86,-2.1,-1.2,-0.4,0.71,0.68,0.28,-0.19,-0.69,-1.05,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03,-1.03,-1.06], [-0.71,-0.19,0.43,0.21,-0.47,-1.4,-2.02,-2.03,-2.12,-2.5,-2.16,-1.87,-1.12,-0.67,0,-0.05,-0.05,-0.9,-1.14,-1.03,-1.03,-1.03,-1.03,-1.03,-1.04,-1.13,-1.02,-1.07,-1.01], [0.08,0.83,0.97,0.3,-0.19,-1.53,-2.03,-2.03,-1.97,-1.98,-2.03,-1.94,-1.04,-0.13,0.06,-0.03,0.03,-1.02,-0.96,-1.03,-1.03,-1.03,-1.03,-1.13,-0.96,-0.55,-0.25,-0.71,-0.34], [0.31,1.18,0.87,0.05,-0.62,-1.97,-2.03,-2.03,-2.03,-2.03,-2.04,-2.12,-1.52,-0.64,-0.32,0.06,-0.39,-1.06,-1.03,-1.03,-1.03,-1.03,-1.03,-0.52,-0.08,0.4,0.84,0.91,1.5]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
const along = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
};
const face = (f, u0, u1, y0, y1, d, hex, k = 0) => addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex, k);
const quad = (p, y, hex, k = 0) => addQuad(b, ...p.map(([x, z]) => [x, typeof y === 'function' ? y(x, z) : y, z]), hex, k);

// Roof edge, west to east, smoothed through points read off the plan.
const key = [[-60, -20.6], [-60, -9], [-57.4, 1], [-52.4, 11.6], [-44.6, 18.4], [-36, 22.6], [-25.3, 24.4], [-15, 23.4], [-6, 23], [1, 24], [9, 26.6], [19.4, 30], [28, 30.8], [33.4, 29.2], [37.6, 26], [41.3, 20.4], [43.6, 11.6], [44.3, 0], [44.3, -20.6]];
const edge = [];
for (let i = 1; i < key.length - 2; i++) for (let k = 0; k < 3; k++) {
  const [a, c, d, e] = [key[i - 1], key[i], key[i + 1], key[i + 2]], t = k / 3;
  edge.push([0, 1].map(j => .5 * (2 * c[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * c[j] + 4 * d[j] - e[j]) * t * t + (3 * c[j] - a[j] - 3 * d[j] + e[j]) * t ** 3)));
}
edge.push(key.at(-2));
const N = edge.length, inset = d => edge.map((v, i) => {
  const p = edge[Math.max(0, i - 1)], q = edge[Math.min(N - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [v[0] + (q[1] - p[1]) / l * d, v[1] - (q[0] - p[0]) / l * d];
});
const BACK = -20.6, crown = e => T + 1.35 * Math.min(1, Math.max(0, e) / 9) ** .55;

// Roof skin in strips across the building, with the sunken plant court left open.
const hole = (u0, u1) => u0 > -12.5 && u1 < 18.6;
for (let i = 0; i < N - 1; i++) {
  const [p, q] = [edge[i], edge[i + 1]], open = hole(p[0], q[0]), c = Math.min(p[1], q[1]);
  const lev = v => [0, 1.2, 4, 9].map(e => Math.max(BACK, v - e)), P = lev(p[1]), Q = lev(q[1]);
  const put = (a0, a1, c0, c1, hex) => { if (a0 - a1 > .02 || c0 - c1 > .02) addQuad(b, [p[0], crown(p[1] - a0), a0], [q[0], crown(q[1] - c0), c0], [q[0], crown(q[1] - c1), c1], [p[0], crown(p[1] - a1), a1], jitter(b, hex, .025)); };
  for (let k = 0; k < 3; k++) put(P[k], P[k + 1], Q[k], Q[k + 1], k ? roofHex : white);
  if (open) { put(P[3], 1.4, Q[3], 1.4, roofHex); put(-16.2, BACK, -16.2, BACK, roofHex); }
  else { put(P[3], (P[3] + BACK) / 2, Q[3], (Q[3] + BACK) / 2, roofHex); put((P[3] + BACK) / 2, BACK, (Q[3] + BACK) / 2, BACK, roofHex); }
}
// Rounded white rim, soffit and lamps in it.
const lip = inset(-.55), lipIn = inset(3.6);
for (let i = 0; i < N - 1; i++) {
  const s = (A, B, y0, y1, hex) => addQuad(b, [A[i][0], y0, A[i][1]], [A[i + 1][0], y0, A[i + 1][1]], [B[i + 1][0], y1, B[i + 1][1]], [B[i][0], y1, B[i][1]], hex);
  s(lip, edge, T - .75, T, white); s(edge, lip, T - 1.5, T - .75, shade(white, .92));
  addQuad(b, [lipIn[i][0], T - 1.5, lipIn[i][1]], [lipIn[i + 1][0], T - 1.5, lipIn[i + 1][1]], [edge[i + 1][0], T - 1.5, edge[i + 1][1]], [edge[i][0], T - 1.5, edge[i][1]], shade(white, .8));
  if (i % 3 === 1) { const m = inset(1.8)[i]; quad([[m[0] - .3, m[1] - .3], [m[0] + .3, m[1] - .3], [m[0] + .3, m[1] + .3], [m[0] - .3, m[1] + .3]], T - 1.52, 0xf0e6cc, GLOW); }
}
// Plant court: tan deck, cross beams and the grey cooling block.
{
  const us = edge.map(v => v[0]).filter((u, i) => i < N - 1 && hole(u, edge[i + 1][0]) || i && hole(edge[i - 1][0], u)), u0 = Math.min(...us), u1 = Math.max(...us), y = T - 1.4, top = crown(9);
  quad([[u0, 1.4], [u1, 1.4], [u1, -16.2], [u0, -16.2]], y, tan);
  for (const [p, q] of [[[u0, 1.4], [u0, -16.2]], [[u0, -16.2], [u1, -16.2]], [[u1, -16.2], [u1, 1.4]], [[u1, 1.4], [u0, 1.4]]]) { const a = along(p, q); face(a.f, 0, a.l, y, top, 0, shade(white, .8)); }
  for (let i = 1; i < 5; i++) { const u = u0 + (u1 - u0) * i / 5; addBox(b, u - .25, u + .25, y, top + .1, -16.2, 1.4, 0xbfb8a8); }
  for (let i = 0; i < 4; i++) addBox(b, u0 + 2 + i * 6.6, u0 + 5.4 + i * 6.6, y, y + 1.7, -13 + i % 2 * 4, -8.6 + i % 2 * 4, 0x9ba1a2);
  addBox(b, -23, -10.6, crown(9) - .1, crown(9) + 1.5, -8, 1.6, 0x7d8588);
  for (let i = 0; i < 6; i++) addBox(b, -22.4 + i * 2, -21 + i * 2, crown(9) + 1.5, crown(9) + 1.7, -7.4, 1, 0x666e72);
}
// Dark glass dome and the long roof slot.
for (const [y0, y1, r0, r1] of [[0, .5, 5.2, 5.2], [.5, 1.7, 4.8, 3.9], [1.7, 2.6, 3.9, 2.1], [2.6, 3, 2.1, .1]])
  addPolyFrustum(b, { cx: 27.2, cz: 15, y0: crown(9) + y0 - .05, y1: crown(9) + y1, r0, r1, sides: 14, hex: y0 ? 0x2f4048 : white, altHex: y0 ? 0x3d525b : white, capTop: !y0 });
addBox(b, 1, 17, crown(8), crown(9) + .55, 14.4, 16, 0x5f7077); 
for (let i = 0; i < 8; i++) addBox(b, 1.2 + i * 2, 1.35 + i * 2, crown(9) + .5, crown(9) + .65, 14.3, 16.1, white);

// Curved glass front: stone foot, glazed ground floor, white floor band, tall concourse glass.
const wall = inset(4);
const wing = [[-56, -19.6], ...wall, [40.3, -19.6]];
for (let i = 0; i < wing.length - 1; i++) {
  const { l, f } = along(wing[i], wing[i + 1]), n = Math.max(1, Math.round(l / 3.6)), [mx, , mz] = f(l / 2, 0, 1);
  const foot = ground(mx, mz) + .25, F1 = G + 4.4, F2 = G + 5.4, Y = T - 1.4;
  face(f, 0, l, 0, foot, .12, stone);
  face(f, 0, l, F1, F2, .14, white); addQuad(b, f(0, F2, .14), f(l, F2, .14), f(l, F2, 0), f(0, F2, 0), white); addQuad(b, f(0, F1, 0), f(l, F1, 0), f(l, F1, .14), f(0, F1, .14), shade(white, .6));
  for (let k = 0; k < n; k++) {
    const u0 = k * l / n, u1 = (k + 1) * l / n, m = (F2 + Y) / 2, lit = rng() < .55;
    face(f, u0, u1, foot, F1, 0, lit ? shade(0x7d95a0, .9) : jitter(b, shade(glass, .8), .15), lit ? GLOW : 0);
    for (const [a, c] of [[F2, m], [m, Y]]) { const on = rng() < .3; face(f, u0, u1, a, c, 0, on ? shade(0x7d95a0, .8 + rng() * .3) : jitter(b, glass, .14), on ? GLOW : 0); }
    for (const [u, t, h] of [[u0, .1, 1], [(u0 + u1) / 2, .04, 0]]) { face(f, u - t, u + t, foot, Y, .16, h ? white : steel); for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(u + t, foot, .16), f(u + t, foot, 0), f(u + t, Y, 0), f(u + t, Y, .16)] : [f(u - t, foot, 0), f(u - t, foot, .16), f(u - t, Y, .16), f(u - t, Y, 0)]), steel); }
    face(f, u0, u1, m - .06, m + .06, .1, steel); face(f, u0, u1, foot + 2.7, foot + 2.82, .1, steel);
  }
}
// Track side: metal panels with a glass strip.
{
  const { l, f } = along([44, BACK + .6], [-59.6, BACK + .6]), n = 28;
  for (let i = 0; i < n; i++) for (const [y0, y1, h] of [[0, G + 5, stone], [G + 5, G + 8, white], [G + 8, G + 11, 0], [G + 11, T + 1.35, white]])
    face(f, i * l / n + .02, (i + 1) * l / n - .02, y0, y1, 0, h ? jitter(b, h, .04) : jitter(b, shade(glass, .9), .15), !h && rng() < .3 ? GLOW : 0);
  face(f, 0, l, G + 4.9, G + 5.2, .12, steel); face(f, 0, l, G + 8.05, G + 8.2, .1, steel);
}
for (const [p, q] of [[[-59.6, BACK + .6], [-56, -19.6]], [[40.3, -19.6], [44, BACK + .6]]]) { const a = along(p, q); face(a.f, 0, a.l, 0, T - 1.4, 0, white); }
for (const [p, q] of [[[-60, BACK], [-60, -9]], [[44.3, 0], [44.3, BACK]]]) { const a = along(p, q); face(a.f, 0, a.l, T - 1.5, T + 1.35, 0, white); }
// End soffits close the roof beyond the glass.
quad([[-60, BACK], [-55.8, BACK], [-55.8, -8], [-60, -8]], T - 1.5, shade(white, .8)); quad([[40.2, BACK], [44.3, BACK], [44.3, 0], [40.2, 0]], T - 1.5, shade(white, .8));

// Columns under the overhang and paving that follows the curve over the ground.
const post = inset(1.1), far = inset(-9);
for (let i = 7; i < N - 5; i += 3) { const [x, z] = post[i]; addPolyFrustum(b, { cx: x, cz: z, y0: ground(x, z) - .5, y1: T - 1.5, r0: .34, r1: .34, sides: 10, hex: white, capTop: false }); }
for (let i = 3; i < N - 3; i++) {
  const A = lipIn, m = inset(-3);
  for (const [a, c] of [[A, m], [m, far]]) quad([a[i], c[i], c[i + 1], a[i + 1]], (x, z) => ground(x, z) + .1, jitter(b, 0x99958c, .07));
}
// Entrance: a pointed glass canopy that runs out to the square, and door blocks.
{
  const y = G + 5.1, p = [[8.4, 27], [20.4, 28.6], [18.4, 41.6], [15.8, 43]];
  quad([p[0], p[3], p[2], p[1]], y + .3, shade(glass, 1.25)); quad([p[0], p[1], p[2], p[3]], y, 0xdad8cc, GLOW);
  for (let i = 0; i < 4; i++) { const a = along(p[(i + 1) % 4], p[i]); if (i) face(a.f, 0, a.l, y - .1, y + .5, .05, white); addBox(b, p[i][0] - .14, p[i][0] + .14, 0, y, p[i][1] - .14, p[i][1] + .14, white); }
  for (let i = 1; i < 5; i++) addStrut(b, [8.4 + i * 1.5, y + .36, 27 + i * 3.2], [20.2 - i * .3, y + .36, 28.6 + i * 2.6], .06, white);
  for (const u of [-28, -8, 14, 27]) {
    let i = wall.findIndex(v => v[0] > u); const { l, f } = along(wall[i - 1], wall[i]), g = ground(u, wall[i][1] + 2) + .1;
    face(f, .3, l - .3, g, g + 2.6, .2, 0x7a8f97); for (let k = 0; k <= 4; k++) face(f, .3 + k * (l - .6) / 4 - .04, .3 + k * (l - .6) / 4 + .04, g, g + 2.6, .22, white);
    face(f, .1, l - .1, g + 2.6, g + 3.1, .9, white); addQuad(b, f(.1, g + 3.1, .9), f(l - .1, g + 3.1, .9), f(l - .1, g + 3.1, 0), f(.1, g + 3.1, 0), white); face(f, .3, l - .3, g + 2.7, g + 3, .91, 0xe8e2cc, GLOW);
  }
}
signText(b, along([-26, 25.2], [2, 25.2]).f, '광주송정역', 14, T + .1, 2.6, { d: 0, hex: 0x2b4a78, gap: .4 });
for (const x of [-20.6, -15, -9, -3.6]) addStrut(b, [x, T - .7, 24], [x, T + .7, 25.15], .06, steel);

// Closed footbridge: floor beam, window band and a pale ribbed roof on portal legs.
function bridge(p, q, w, y0, y1, h, { legs = 0, from = 0 } = {}) {
  const { l, f } = along(p, q), at = t => y0 + (y1 - y0) * t, n = Math.max(2, Math.round(l / 5)), g = along(q, p).f;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, a = t0 * l, c = t1 * l, A = at(t0), C = at(t1);
    const side = (fn, r, d, lo, hi, hex, k) => { const [x, y, s, e] = r ? [l - c, l - a, C, A] : [a, c, A, C]; addQuad(b, fn(x, s + lo, d), fn(y, e + lo, d), fn(y, e + hi, d), fn(x, s + hi, d), hex, k); };
    for (const r of [0, 1]) { const fn = r ? g : f, d = r ? 0 : w; side(fn, r, d, 0, 1.2, white, 0); side(fn, r, d - .06, 1.2, h - .7, jitter(b, glass, .12), rng() < .3 ? GLOW : 0); side(fn, r, d + .05, h - .7, h, white, 0); }
    addQuad(b, f(a, A + h, w), f(c, C + h, w), f(c, C + h + .35, w / 2), f(a, A + h + .35, w / 2), jitter(b, 0xc2bfb6, .05));
    addQuad(b, f(a, A + h + .35, w / 2), f(c, C + h + .35, w / 2), f(c, C + h, 0), f(a, A + h, 0), jitter(b, 0xb9b6ad, .05));
    addQuad(b, f(a, A, 0), f(c, C, 0), f(c, C, w), f(a, A, w), shade(steel, .7));
  }
  for (const [fn, y] of [[along([f(0, 0, 0)[0], f(0, 0, 0)[2]], [f(0, 0, w)[0], f(0, 0, w)[2]]).f, y0], [along([f(l, 0, w)[0], f(l, 0, w)[2]], [f(l, 0, 0)[0], f(l, 0, 0)[2]]).f, y1]]) face(fn, 0, w, y, y + h, 0, white);
  for (let i = 0; i < legs; i++) for (const d of [.7, w - .7]) { const v = f(l * (i + .5) / legs, 0, d); addBox(b, v[0] - .4, v[0] + .4, 0, at((i + .5) / legs) + .1, v[2] - .4, v[2] + .4, 0x9d9b95); }
}
bridge([26.6, -20.2], [26.6, -96], 9.4, G + 6.8, G + 6.8, 4.2, { legs: 5 });
bridge([-96.3, 6], [-96.3, -112], 5.8, G + 7, G + 7, 3.8, { legs: 7 });
bridge([-90.5, -20.6], [-59, -20.6], 9.4, G + 7, G + 7, 4, { legs: 3 });
bridge([-90.5, -1], [-73.5, 20], 8, G + 7, G + 4.4, 3.8, { legs: 2 });
bridge([-70.5, 36.6], [-44.6, 19.4], 7.4, G - 1.6, G + 6.2, 3.8, { legs: 2 });

// Low service wing south of the hall: tan roof, plant and a strip of windows.
{
  const Y = G + 6.4, box = [[-136.4, 21.6], [-86, 21.6], [-86, 7.4], [-136.4, 7.4]];
  box.forEach((p, i) => {
    const { l, f } = along(p, box[(i + 1) % 4]), n = Math.round(l / 4.2);
    face(f, 0, l, 0, Y, 0, 0xa7a59d);
    for (let k = 0; k < n; k++) for (const y of [G - .4, G + 3]) face(f, (k + .16) * l / n, (k + .84) * l / n, y, y + 1.8, .04, jitter(b, glass, .15), rng() < .25 ? GLOW : 0);
    face(f, -.1, l + .1, Y - .1, Y + .6, .12, white);
  });
  quad(box, Y, tan);
  for (const [x, w, d, h, c] of [[-94, 7, 5, 2.2, 0x9ba1a2], [-104, 5, 4, 1.3, 0x4c5356], [-122, 9, 6, 2.6, white]]) addBox(b, x - w / 2, x + w / 2, Y, Y + h, 14 - d / 2, 14 + d / 2, c);
}

// Platforms with long ribbed roofs; bare ends show the red paving.
function platform(u0, u1, v, w, hex, { roof = true, cells = false } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / 26)), d = (u1 - u0) / n, h = G + 4.6;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * d, c = a + d, y = ground(a + d / 2, v) + 1;
    addBox(b, a, c, Math.max(0, y - 2.6), y, v - w * .42, v + w * .42, roof ? 0x8b8983 : jitter(b, 0x74463d, .06));
    for (const s of BOTH) quad(s > 0 ? [[a, v + w * .37], [c, v + w * .37], [c, v + w * .34], [a, v + w * .34]] : [[a, v - w * .34], [c, v - w * .34], [c, v - w * .37], [a, v - w * .37]], y + .02, 0xb39a48);
    if (!roof) continue;
    for (const x of [a + d * .25, a + d * .75]) { addBox(b, x - .2, x + .2, y, h, v - .2, v + .2, white); addStrut(b, [x, h - .9, v], [x, h + .3, v - w * .42], .1, white); addStrut(b, [x, h - .9, v], [x, h + .3, v + w * .42], .1, white); }
    for (let k = 0; k < 2; k++) for (const s of BOTH) {
      const p = a + k * d / 2, q = p + d / 2, e = v + s * w / 2, pts = [[p, h + .4, e], [q, h + .4, e], [q, h + 1.1, v], [p, h + 1.1, v]];
      addQuad(b, ...(s > 0 ? pts : pts.reverse()), jitter(b, hex, .06));
      if (cells && s > 0 && p > -70 && q < 0) addQuad(b, [p + 2, h + .55, v + w * .42], [q - 2, h + .55, v + w * .42], [q - 2, h + 1.08, v + .7], [p + 2, h + 1.08, v + .7], 0x2c3a4d);
    }
    quad([[a, v - w / 2], [c, v - w / 2], [c, v + w / 2], [a, v + w / 2]], h + .1, 0x9aa0a3);
    for (const s of BOTH) { const f = s > 0 ? (u, y, o = 0) => [u, y, v + w / 2 + o] : (u, y, o = 0) => [-u, y, v - w / 2 - o]; face(f, s > 0 ? a : -c, s > 0 ? c : -a, h + .1, h + .45, 0, shade(hex, .8)); }
  }
  if (roof) for (const [x, s] of [[u0, -1], [u1, 1]]) { const q = [[x, h + .1, v - w / 2], [x, h + .1, v + w / 2], [x, h + .4, v + w / 2], [x, h + 1.1, v], [x, h + .4, v - w / 2]]; for (let k = 1; k < 4; k++) addTri(b, ...(s < 0 ? [q[0], q[k], q[k + 1]] : [q[0], q[k + 1], q[k]]), shade(hex, .8)); }
}
platform(-176, 208, -90.8, 9.6, blue, { cells: true });
platform(-182, 211, -64.6, 9.6, peri);
platform(-72, 112, -48, 8, blue); platform(112, 216, -49, 7, 0, { roof: false }); platform(-150, -72, -46, 7, 0, { roof: false });
platform(-73, 113, -31.6, 7.6, blue); platform(-140, -73, -29, 6.6, 0, { roof: false });
platform(46, 78, -15, 6.4, peri); platform(80, 166, -14.8, 6.4, 0, { roof: false });
await finishModel(b, id, { quantum: .0075, fine: 1 });
