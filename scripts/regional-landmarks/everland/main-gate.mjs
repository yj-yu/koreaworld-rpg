// Main gate of Everland: the curved row of ticket booths, the long gate house with a towered pavilion at each end, kiosks and planters.
import { EVERLAND, world } from './grounds.mjs';
import { PI, sin, cos, hypot, WALL, LIT, GLASS, builder, groundOf, bar, box, prism, flat, lathe, smooth } from './kit.mjs';

export const id = 'everland-main-gate', lat = 37.29505, lon = 127.2045;
const g = groundOf(lat, lon);
export const A = [-28.4, -40.5], B = [11.4, 30.6]; // ends of the gate house, read off the satellite picture
const L = hypot(B[0] - A[0], B[1] - A[1]), DX = (B[0] - A[0]) / L, DZ = (B[1] - A[1]) / L;
const at = (u, w) => [A[0] + DX * u - DZ * w, A[1] + DZ * u + DX * w], P = (u, y, w) => { const [x, z] = at(u, w); return [x, y, z]; };
const quad = (u0, u1, w0, w1) => [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
const CREAM = '#efe3c8', PINK = '#d9a08f', GOLD = '#d6a94a', SLATE = '#4d6b78', TRIM = '#fbf6e8';
export const PIERS = Array.from({ length: 12 }, (_, i) => 15.4 + i * 4.6);
export const Y = .9; // the gate stands level, its piers reach down to the ground

function spire(b, u, w, r, y0, y1, h, sides = 8) {
  const [x, z] = at(u, w), lo = g(x, z) - 1.5;
  lathe(b, x, z, [[r, lo], [r, y1], [r * 1.16, y1 + .2], [r * 1.16, y1 + .6]], [CREAM, TRIM, GOLD], { sides, smooth: false });
  lathe(b, x, z, [[r * 1.2, y1 + .6], [r * .86, y1 + h * .3], [r * .4, y1 + h * .68], [.08, y1 + h]], (k, i) => (i % 2 ? SLATE : '#5f8290'), { sides, smooth: false });
  lathe(b, x, z, [[.05, y1 + h - .1], [.22, y1 + h + .25], [.04, y1 + h + .6], [.02, y1 + h + 1.3]], GOLD, { sides: 6 });
  for (let i = 0; i < sides; i += 2) { const a = (i + .5) / sides * 2 * PI, k = r * cos(PI / sides) + .04, t = [-sin(a), cos(a)], c = [x + k * cos(a), z + k * sin(a)], q = (s, y) => [c[0] + t[0] * s, y, c[1] + t[1] * s]; for (const y of [y0 + 1.4, y1 - 2]) b.pushQuad(LIT, q(.36, y), q(-.36, y), q(-.36, y + 1.3), q(.36, y + 1.3), '#e8c887'); }
}
// Arch between two piers: a flat soffit with a curved lower edge on both faces.
function arch(b, u0, u1, w, top, spring, hex) {
  const n = 7, m = (u0 + u1) / 2, r = (u1 - u0) / 2;
  for (let i = 0; i < n; i++) {
    const a0 = PI * i / n, a1 = PI * (i + 1) / n, p = [m - r * cos(a0), spring + r * .8 * sin(a0)], q = [m - r * cos(a1), spring + r * .8 * sin(a1)];
    b.pushQuad(WALL, P(q[0], q[1], w), P(p[0], p[1], w), P(p[0], top, w), P(q[0], top, w), hex); b.pushQuad(WALL, P(p[0], p[1], w), P(q[0], q[1], w), P(q[0], top, w), P(p[0], top, w), hex);
  }
}
function pavilion(b, u0, u1) {
  const Q = quad(u0, u1, -3.6, 3.6), lo = Math.min(...Q.map(p => g(...p))) - 1.5, y = Y + 7, m = (u0 + u1) / 2;
  prism(b, Q, lo, y, PINK, { roofHex: '#8d9aa0' });
  prism(b, quad(u0 - .3, u1 + .3, -3.9, 3.9), y, y + .6, TRIM); prism(b, quad(u0 - .2, u1 + .2, -3.8, 3.8), Y + 3.7, Y + 4, TRIM);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const u = u0 + (u1 - u0) * (k + .5) / 3; for (const [y0, h, w] of [[Y, 2.8, 1.05], [Y + 4.6, 1.7, .8]]) { const q = [P(u - w, y0, s * 3.66), P(u + w, y0, s * 3.66), P(u + w, y0 + h, s * 3.66), P(u - w, y0 + h, s * 3.66)]; b.pushQuad(k === 1 || y0 > Y ? LIT : GLASS, ...(s > 0 ? q : q.reverse()), y0 > Y ? '#dcbf85' : '#6d5842'); bar(b, P(u - w - .15, y0 + h + .1, s * 3.7), P(u + w + .15, y0 + h + .1, s * 3.7), .14, TRIM); } }
    // Mansard slopes with gilded ribs.
    const e = [P(u0 - .2, y + .6, s * 3.8), P(u1 + .2, y + .6, s * 3.8), P(u1 - 1.4, y + 3.6, s * 1.6), P(u0 + 1.4, y + 3.6, s * 1.6)]; b.pushQuad(WALL, ...(s > 0 ? e : e.reverse()), SLATE);
    for (let k = 0; k <= 5; k++) { const t = k / 5; bar(b, P(u0 - .2 + (u1 - u0 + .4) * t, y + .65, s * 3.82), P(u0 + 1.4 + (u1 - u0 - 2.8) * t, y + 3.65, s * 1.62), .07, GOLD); }
    const f = s > 0 ? [P(u1 + .2, y + .6, 3.8), P(u1 + .2, y + .6, -3.8), P(u1 - 1.4, y + 3.6, -1.6), P(u1 - 1.4, y + 3.6, 1.6)] : [P(u0 - .2, y + .6, -3.8), P(u0 - .2, y + .6, 3.8), P(u0 + 1.4, y + 3.6, 1.6), P(u0 + 1.4, y + 3.6, -1.6)]; b.pushQuad(WALL, ...f, '#5f8290');
  }
  flat(b, quad(u0 + 1.4, u1 - 1.4, -1.6, 1.6), y + 3.6, '#3f5964');
  spire(b, m, 0, 1.5, y + 2, y + 5.6, 5); for (const [u, w] of [[u0, -3.5], [u1, -3.5], [u0, 3.5], [u1, 3.5]]) spire(b, u, w, .95, Y, y + 1.4, 3.6);
}
export function build() {
  const b = builder(1996);
  pavilion(b, 1, 13); pavilion(b, L - 13, L - 1);
  // Arcade with the turnstiles between the pavilions.
  const u0 = PIERS[0], u1 = PIERS.at(-1), top = Y + 5.2;
  for (const u of PIERS) for (const w of [-2.4, 2.4]) { const [x, z] = at(u, w); prism(b, quad(u - .42, u + .42, w - .42, w + .42), g(x, z) - 1.2, Y + 2.9, CREAM); prism(b, quad(u - .55, u + .55, w - .55, w + .55), Y + 2.7, Y + 2.95, TRIM); }
  for (let i = 0; i + 1 < PIERS.length; i++) for (const w of [-2.75, 2.75]) arch(b, PIERS[i] + .42, PIERS[i + 1] - .42, w, top, Y + 2.95, i % 2 ? CREAM : '#e9d5b4');
  for (const u of PIERS) for (const w of [-2.75, 2.75]) { const q = [P(u + .42, Y + 2.95, w), P(u - .42, Y + 2.95, w), P(u - .42, top, w), P(u + .42, top, w)]; b.pushQuad(WALL, ...q, TRIM); b.pushQuad(WALL, ...[...q].reverse(), TRIM); }
  prism(b, quad(13, L - 13, -3.1, 3.1), top, top + .7, TRIM, { bottom: true, roofHex: '#ece9e1' });
  for (let i = 0; i < PIERS.length - 1; i++) {
    const m = (PIERS[i] + PIERS[i + 1]) / 2;
    if (i % 2 === 0) { const q = quad(m - 2, m + 2, -2.4, 2.4), a = 2.2, r = P(m, top + .7 + a, 0); q.forEach((p, k) => { const c = q[(k + 1) % 4]; b.pushTri(WALL, [c[0], top + .7, c[1]], [p[0], top + .7, p[1]], r, k % 2 ? '#f6f4ee' : '#dfe3e4'); }); bar(b, r, [r[0], r[1] + 1, r[2]], .07, GOLD); }
    const [x, z] = at(m, 0); for (const w of [-.9, .9]) prism(b, quad(m - .16 + w * 1.2, m + .16 + w * 1.2, -.9, .9), g(x, z) - .6, Math.max(g(x, z), g(...at(m, 1))) + 1.05, '#9aa2a6');
    bar(b, P(m - 1.5, top - .1, 0), P(m + 1.5, top - .1, 0), .16, '#ffe7b4', { bucket: LIT });
  }
  // Curved row of booths facing the car park.
  const C = smooth([[2.6, -50], [3.8, -43], [6, -34.5], [9.4, -26], [14.4, -17.4], [20.8, -9.2], [28.4, -2]].map(([x, z]) => [x, 0, z]), 4.4), booth = (i, t, w) => { const p = C[i], q = C[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], l = hypot(dx, dz); return [p[0] + dx * t + dz / l * w, p[2] + dz * t - dx / l * w]; };
  for (let i = 0; i + 1 < C.length; i++) {
    const q = (t0, t1, w0, w1) => [booth(i, t0, w0), booth(i, t1, w0), booth(i, t1, w1), booth(i, t0, w1)], y = Math.max(...q(0, 1, -2, 2).map(p => g(...p))) + .1;
    prism(b, q(.12, .88, -1.2, 1.2), y - 2.4, y + 2.7, i % 2 ? '#c9dbe2' : '#efe3c8');
    prism(b, q(-.02, 1.02, -2.1, 2.1), y + 2.7, y + 3.15, i % 2 ? '#3f4a50' : '#f4f3ee', { bottom: true });
    for (const s of [-1, 1]) { const c = [booth(i, .25, s * 1.24), booth(i, .75, s * 1.24)], f = [[c[0][0], y + 1, c[0][1]], [c[1][0], y + 1, c[1][1]], [c[1][0], y + 2.3, c[1][1]], [c[0][0], y + 2.3, c[0][1]]]; b.pushQuad(LIT, ...(s < 0 ? f : [...f].reverse()), '#e4cf9c'); }
  }
  // Square kiosks and round planters on the inner square.
  for (const [x, z] of [[-14.4, 16.6], [-3.2, 25.4]]) { const y = g(x, z), r = 1.9; box(b, x - r, x + r, y - 1.5, y + 2.6, z - r, z + r, '#6f5d80'); const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [x + a * 2.8, y + 2.6, z + c * 2.8]); E.forEach((p, k) => b.pushTri(WALL, E[(k + 1) % 4], p, [x, y + 4.4, z], k % 2 ? '#f3f1ea' : '#dcd6e4')); b.pushQuad(WALL, ...E, '#efe9dc'); b.pushQuad(LIT, [x + r + .03, y + 1, z + 1.3], [x + r + .03, y + 1, z - 1.3], [x + r + .03, y + 2.2, z - 1.3], [x + r + .03, y + 2.2, z + 1.3], '#eed59b'); }
  for (const [x, z, r] of [[-12, -34.6, 4.4], [-33, -7, 5.4], [1.4, -15.6, 3.6]]) { const y = g(x, z); lathe(b, x, z, [[r, y - 1.6], [r, y + .55], [r * .9, y + .55], [r * .9, y + .45], [0, y + .7]], ['#b9ad98', '#ded3bd', '#b9ad98', '#6f7f45'], { sides: 20 }); for (let k = 0; k < 14; k++) { const a = b.rng() * 6.3, q = b.rng() * r * .8; lathe(b, x + q * cos(a), z + q * sin(a), [[.5, y + .5], [.62, y + .9], [.1, y + 1.4]], ['#d9674f', '#e3b13f', '#c65b86', '#7d9a4a'][k % 4], { sides: 5, smooth: false }); } }
  return b;
}
export const site = () => ({
  id, name: '에버랜드 정문', en: 'Everland Main Gate', lat, lon, maxTris: 20000,
  footprint: [[-33, -44], [-22, -49], [0, -54], [6, -54], [12, -30], [32, -4], [28, 1], [22, 0], [18, 33], [8, 36], [-10, 28], [-20, 16]],
  yards: [world(EVERLAND)],
  coll: [
    ...[[1, 13], [L - 13, L - 1]].map(([u0, u1]) => ({ pts: quad(u0, u1, -3.6, 3.6), h: Y + 7 })),
    ...PIERS.flatMap(u => [-2.4, 2.4].map(w => ({ pts: quad(u - .42, u + .42, w - .42, w + .42), h: Y + 2.9 }))),
    { pts: Array.from({ length: 10 }, (_, i) => [-12 + 4.4 * cos(i / 5 * PI), -34.6 + 4.4 * sin(i / 5 * PI)]), h: g(-12, -34.6) + .6 },
  ],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/main-gate.mjs. Place, length and direction of the gate house, the dark pavilions at both ends, the pale roofs between them, the curved row of booths, the square kiosks and the planters follow the satellite picture (Esri World Imagery, viewed only). Everything seen from the front is an estimate, because no photograph was matched: heights, arches, towers, colours, turnstiles and lights. The name of the park is not written on the model. No characters, logos or lettering.',
});
