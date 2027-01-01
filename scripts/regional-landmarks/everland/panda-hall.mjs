// Panda World: the glasshouse with its saw-tooth roof on the slope, the planted roof terrace and the entrance block.
import { PI, sin, cos, WALL, LIT, GLASS, builder, groundOf, bar, prism, flat, lathe } from './kit.mjs';
import { windows, parapet, outward } from '../../lib/modern-kit.mjs';

export const id = 'everland-panda-world', lat = 37.29306, lon = 127.2028;
const g = groundOf(lat, lon);
// u runs along the roof ridges towards the north-east, v across them towards the south-east. Read off the satellite picture.
const O = [-32, 15.5], U = [.68, -.733], W = [.7, .714], LEN = 26.6, WIDE = 35.6;
const at = (u, v) => [O[0] + U[0] * u + W[0] * v, O[1] + U[1] * u + W[1] * v], P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
const quad = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
export const FLOOR = -1.2, EAVE = 7.2;

function bamboo(b, x, y, z, h) {
  for (let k = 0; k < 4; k++) {
    const a = b.rng() * 6.3, dx = cos(a) * .5, dz = sin(a) * .5, t = [x + dx * 2.2, y + h * (.85 + b.rng() * .2), z + dz * 2.2];
    bar(b, [x + dx, y, z + dz], t, .05, '#7f9a4a');
    for (let i = 0; i < 4; i++) { const q = .45 + i * .16, c = [x + dx + (t[0] - x - dx) * q, y + (t[1] - y) * q, z + dz + (t[2] - z - dz) * q], r = b.rng() * 6.3, L = .9; b.pushTri(WALL, c, [c[0] + L * cos(r), c[1] - .3, c[2] + L * sin(r)], [c[0] + L * cos(r + .7), c[1] + .1, c[2] + L * sin(r + .7)], i % 2 ? '#5f8f3f' : '#79a84f'); b.pushTri(WALL, c, [c[0] + L * cos(r + .7), c[1] + .1, c[2] + L * sin(r + .7)], [c[0] + L * cos(r), c[1] - .3, c[2] + L * sin(r)], '#5f8f3f'); }
  }
}
export function build() {
  const b = builder(2016), hall = outward(quad(0, LEN, 0, WIDE));
  const low = Math.min(...quad(0, LEN, 0, WIDE).map(p => g(...p)), ...quad(LEN, LEN + 36, 6, 34).map(p => g(...p))) - 2;
  prism(b, hall, low, EAVE, '#cfc8ba', { top: false });
  hall.forEach((p, i) => windows(b, p, hall[(i + 1) % 4], { y0: FLOOR, floors: 2, fh: 4, bay: 2.6, style: 'curtain', glass: '#5d7d86', frame: '#eef0ee', fin: .14, lit: .35 }));
  // Four glazed teeth, steep to the north-west, with white ribs.
  const n = 4, w = WIDE / n;
  for (let k = 0; k < n; k++) {
    const v0 = k * w, v1 = v0 + w * .36, v2 = v0 + w, h = EAVE + 3.4, q = (u, y, v) => P(u, y, v);
    b.pushQuad(GLASS, q(LEN + .5, h, v1), q(-.5, h, v1), q(-.5, EAVE, v0), q(LEN + .5, EAVE, v0), '#9fb6bb');
    b.pushQuad(WALL, q(LEN + .5, EAVE, v2), q(-.5, EAVE, v2), q(-.5, h, v1), q(LEN + .5, h, v1), '#e4e8e8');
    b.pushTri(WALL, q(0, EAVE, v2), q(0, EAVE, v0), q(0, h, v1), '#d5dadb'); b.pushTri(WALL, q(LEN, EAVE, v0), q(LEN, EAVE, v2), q(LEN, h, v1), '#d5dadb');
    for (let i = 0; i <= 10; i++) { const u = LEN * i / 10; bar(b, q(u, EAVE + .06, v0), q(u, h + .06, v1), .07, '#f3f4f2'); bar(b, q(u, h + .06, v1), q(u, EAVE + .06, v2), .06, '#c9d0d1'); }
    bar(b, q(-.5, h + .1, v1), q(LEN + .5, h + .1, v1), .16, '#f3f4f2'); bar(b, q(-.5, EAVE + .05, v2), q(LEN + .5, EAVE + .05, v2), .22, '#aeb6b8');
    b.pushQuad(LIT, q(LEN - 1, h - .5, v1 - .2), q(1, h - .5, v1 - .2), q(1, h - .9, v1 - .42), q(LEN - 1, h - .9, v1 - .42), '#ffe9bd');
  }
  // Entrance block, its roof terrace with timber deck, skylight, plant beds and the tiled light well.
  const T = [[LEN, 4], [LEN + 30, 4], [LEN + 30, 30], [LEN + 8, 34], [LEN, 34]].map(p => at(...p)), D = outward(T), top = 5.4;
  prism(b, D, low, top, '#c4b7a1', { roofHex: '#a39a86' }); parapet(b, D, top, 1, '#d8cdb8', { t: .35, copeHex: '#efe8da' });
  D.forEach((p, i) => { const q = D[(i + 1) % D.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 12) windows(b, p, q, { y0: FLOOR, floors: 1, fh: 5, bay: 3.2, style: 'ribbon', sill: .8, glass: '#4d646b', frame: '#efe8da', lit: .5 }); });
  for (let i = 0; i < 13; i++) bar(b, P(LEN + 2, top + .07, 5.5 + i * 1.1), P(LEN + 28, top + .07, 5.5 + i * 1.1), .42, i % 2 ? '#a2927a' : '#b3a389', { r2: .05 });
  const sky = quad(LEN + 11, LEN + 21, 21, 29); prism(b, sky, top, top + .7, '#eceae4', { top: false }); flat(b, sky, top + .7, '#3f5f69', { bucket: GLASS });
  for (let i = 1; i < 5; i++) bar(b, P(LEN + 11 + i * 2, top + .74, 21), P(LEN + 11 + i * 2, top + .74, 29), .06, '#eceae4');
  const tiles = quad(LEN + 3, LEN + 8, 25.5, 31); prism(b, tiles, top, top + 1.4, '#efe4d2', { roofHex: '#f1d9c4' });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) flat(b, quad(LEN + 3 + i, LEN + 4 + i, 25.5 + j * 1.1, 26.6 + j * 1.1), top + 1.43, '#d98f7c');
  for (const [u, v, s] of [[LEN + 25, 18, 2.4], [LEN + 5, 21, 1.8], [LEN + 26, 27, 2]]) { const [x, z] = at(u, v); lathe(b, x, z, [[s, top], [s, top + .7], [s * .86, top + .7], [s * .86, top + .6], [0, top + .62]], ['#c9bda6', '#e4dac6', '#c9bda6', '#5d6b3b'], { sides: 14 }); for (let i = 0; i < 4; i++) bamboo(b, x + (b.rng() - .5) * s, top + .6, z + (b.rng() - .5) * s, 3 + b.rng()); }
  // Covered way in from the walk on the north-east side: curved canopy on round posts.
  const e = LEN + 30, y = g(...at(e + 5, 14));
  for (let k = 0; k < 6; k++) { const a0 = PI * k / 6, a1 = PI * (k + 1) / 6, q = (u, a) => P(u, y + 3 + 1.5 * sin(a), 14 - 3.4 * cos(a)); b.pushQuad(WALL, q(e, a0), q(e + 7, a0), q(e + 7, a1), q(e, a1), k % 2 ? '#7f9c58' : '#94b069'); b.pushQuad(WALL, q(e, a1), q(e + 7, a1), q(e + 7, a0), q(e, a0), '#dfe5d2'); }
  for (const u of [e + .4, e + 3.6, e + 6.7]) for (const v of [10.8, 17.2]) { const [x, z] = at(u, v); lathe(b, x, z, [[.2, y - 4], [.2, y + 3.1]], '#efe8da', { sides: 8 }); }
  const door = [P(e + .06, FLOOR, 16.4), P(e + .06, FLOOR, 11.6), P(e + .06, FLOOR + 3.4, 11.6), P(e + .06, FLOOR + 3.4, 16.4)]; b.pushQuad(LIT, ...door, '#cdb98c'); b.pushQuad(LIT, ...[...door].reverse(), '#cdb98c');
  // Bamboo along the foot of the glasshouse.
  for (let i = 0; i < 16; i++) { const s = i % 2, [x, z] = s ? at(-1.8 - b.rng() * 2, 2 + i * 2.1) : at(2 + i * 1.5, WIDE + 1.6 + b.rng() * 2); bamboo(b, x, g(x, z) - .2, z, 4.4 + b.rng() * 2); }
  return b;
}
export const site = () => ({
  id, name: '에버랜드 판다월드', en: 'Everland Panda World', lat, lon,
  footprint: [at(-5, -3), at(LEN + 38, 0), at(LEN + 38, 24), at(LEN + 30, 37), at(LEN, 40), at(-3, 41)],
  coll: [{ pts: quad(0, LEN, 0, WIDE), h: EAVE }, { pts: [[LEN, 4], [LEN + 30, 4], [LEN + 30, 30], [LEN + 8, 34], [LEN, 34]].map(p => at(...p)), h: 6.4 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/panda-hall.mjs. Outline and name: OpenStreetMap contributors (ODbL), way 1216937090. The four roof teeth, their direction, the terrace with a dark skylight, chequered tiles and plant beds follow the satellite picture (Esri World Imagery, viewed only). Estimates: all heights, the glazing, the entrance canopy, planting and lights, because no photograph of the fronts was available. No characters, logos or lettering.',
});
