// The round family rides of Magic Land under their striped canopies, the bumper car hall, the fountain and the arcade roofs.
import { PI, sin, cos, WALL, LIT, builder, groundOf, levelled, tent, bar, lathe, pool, prism, box } from './kit.mjs';

export const id = 'everland-family-rides', lat = 37.2927, lon = 127.1992;
const g = groundOf(lat, lon);
// x, z, radius, panels, eave, rise, canopy colours, ride below
export const TENTS = [
  [13.9, -22.2, 9.6, 24, 4.6, 3.2, ['#e0702f', '#f3cf74'], 'cars'],
  [-19.1, 3.8, 11.8, 28, 5, 3.6, ['#3c78bd', '#b9d5ea'], 'boats'],
  [11.9, 9.8, 7.4, 20, 4.2, 2.7, ['#c8587c', '#f0c3cf'], 'cups'],
  [33.9, 17.8, 6.4, 18, 4, 2.4, ['#6c8f86', '#dfe8e2'], 'planes'],
  [12.9, 75.8, 6.4, 18, 4.2, 2.8, ['#7f9dc4', '#eef1f4'], 'planes'],
];
const CAR = ['#d23b34', '#f2b632', '#3b83c4', '#4f9f5a'];
const POND = [-4.1, 45.8];
function bumperHall(b) {
  const [x0, x1, z0, z1] = [18.9, 40.4, 26, 57], y = Math.max(g(x0, z0), g(x1, z0), g(x0, z1), g(x1, z1), g(30, 41)) + .2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  box(b, x0, x1, y - 13, y, z0, z1, '#b3a892', { roofHex: '#54575c' });
  for (const x of [x0 + .5, cx, x1 - .5]) for (let z = z0 + .5; z <= z1; z += 6) if (x !== cx) bar(b, [x, y, z], [x, y + 4.4, z], .24, '#efe7d6');
  box(b, x0 - .8, x1 + .8, y + 4.4, y + 5.1, z0 - .8, z1 + .8, '#efe9dc');
  for (let z = z0; z < z1 - 2; z += 3) for (const [x, s] of [[x0 - .84, -1], [x1 + .84, 1]]) { const q = [[x, y + 4.5, z], [x, y + 4.5, z + 1.6], [x, y + 5, z + 1.6], [x, y + 5, z]]; b.pushQuad(LIT, ...(s < 0 ? q : q.reverse()), '#f1c66a'); }
  // Raised eight-sided lantern on the flat roof, as the picture shows it.
  const o = k => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * 2 * PI; return [cx + 8 * k * cos(a), cz + 10 * k * sin(a)]; });
  prism(b, o(1), y + 5.1, y + 6.2, '#ddd6c6', { top: false });
  const A = o(1.04), B = o(.12); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.pushQuad(WALL, [A[j][0], y + 6.2, A[j][1]], [A[i][0], y + 6.2, A[i][1]], [B[i][0], y + 8.4, B[i][1]], [B[j][0], y + 8.4, B[j][1]], i % 2 ? '#c9c6bd' : '#e3ded2'); }
  lathe(b, cx, cz, [[1.2, y + 8.3], [1.1, y + 9], [.1, y + 9.8]], ['#efe7d6', '#b7a98e'], { sides: 8 });
  for (let i = 0; i < 14; i++) {
    const x = x0 + 3 + b.rng() * (x1 - x0 - 6), z = z0 + 3 + b.rng() * (z1 - z0 - 6), c = CAR[i % 4];
    lathe(b, x, z, [[.95, y + .12], [1, y + .42], [.7, y + .8], [.45, y + .8]], ['#2b2b2d', c, '#3a3a3c'], { sides: 8 }); bar(b, [x, y + .8, z], [x, y + 4.4, z], .03, '#c9ccce');
  }
  return { x0, x1, z0, z1, y };
}
export function build() {
  const b = builder(1976);
  for (const [x, z, r, panels, eave, rise, colours, kind] of TENTS) { const y = g(x, z) + .1; tent(b, x, z, y, r, { panels, eave, rise, colours, posts: 10 }); }
  bumperHall(b);
  // Fountain pond in the middle of the walk.
  const f = POND, y = g(...f);
  pool(b, Array.from({ length: 20 }, (_, i) => [f[0] + 7.6 * cos(i / 10 * PI), f[1] + 7.6 * sin(i / 10 * PI)]), y + .35, { hex: '#4a8c8a', rim: .28, rimHex: '#c9bda6', w: .7, depth: 4 });
  lathe(b, ...f, [[1.6, y - 1], [1.5, y + 1], [2.6, y + 1.25], [2.4, y + 1.45], [.5, y + 1.3], [.4, y + 2.6], [1.3, y + 2.8], [.1, y + 3.4]], ['#c3b69c', '#d8ccb2', '#d8ccb2', '#4a8c8a', '#d8ccb2', '#d8ccb2', '#c3b69c'], { sides: 14 });
  // Chequered roof of the panel ride and the ribbed arcade shed.
  const p = [-23.6, -26], py = Math.max(g(-32, -34), g(-15, -34), g(-23, -19)) + .2;
  box(b, p[0] - 8.6, p[0] + 8.6, py - 6, py + .1, p[1] - 8, p[1] + 8, '#b3a892');
  for (const x of [-8, 0, 8]) for (const z of [-7.4, 7.4]) bar(b, [p[0] + x, py, p[1] + z], [p[0] + x, py + 4, p[1] + z], .2, '#f2ead8');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(b, p[0] - 8.6 + 4.3 * i, p[0] - 4.3 + 4.3 * i, py + 4, py + 4.6 + ((i + j) % 2) * .4, p[1] - 8 + 8 * j, p[1] + 8 * j, (i + j) % 2 ? '#e3b93c' : '#55a055');
  const s = [-47, -28, 18, 44], sy = Math.max(g(s[0], s[2]), g(s[1], s[2]), g(s[0], s[3])) + .2;
  box(b, s[0], s[1], sy - 9, sy + 4, s[2], s[3], '#c9bfa9');
  for (let i = 0; i < 5; i++) { const a = s[2] + i * 5.2, m = a + 2.6, h = sy + 4, R = [[s[0] - .5, h, a], [s[1] + .5, h, a], [s[1] + .5, h + 1.1, m], [s[0] - .5, h + 1.1, m]], Q = [[s[0] - .5, h + 1.1, m], [s[1] + .5, h + 1.1, m], [s[1] + .5, h, a + 5.2], [s[0] - .5, h, a + 5.2]]; b.pushQuad(WALL, ...R.reverse(), '#7ba292'); b.pushQuad(WALL, ...Q.reverse(), '#6a8f80'); b.pushTri(WALL, [s[1], h, a + 5.2], [s[1], h, a], [s[1], h + 1.1, m], '#c9bfa9'); }
  for (let i = 0; i < 5; i++) { const z = s[2] + 1 + 5.2 * i; b.pushQuad(LIT, [s[1] + .05, sy + .2, z + 3.4], [s[1] + .05, sy + .2, z], [s[1] + .05, sy + 3, z], [s[1] + .05, sy + 3, z + 3.4], '#d9b98a'); }
  return b;
}
const top = (x0, x1, z0, z1, h) => [x0, x1, z0, z1, h];
export const site = () => ({
  id, name: '에버랜드 매직랜드 가족 놀이기구', en: 'Everland Magic Land Family Rides', lat, lon, maxTris: 20000,
  footprint: [[-50, 14], [-34, -36], [26, -34], [42, 8], [43, 60], [22, 84], [6, 84], [-14, 58], [-50, 48]],
  pads: levelled(lat, lon, Array.from({ length: 12 }, (_, i) => [POND[0] + 12 * cos(i / 6 * PI), POND[1] + 12 * sin(i / 6 * PI)]), g(...POND)),
  coll: [
    ...TENTS.map(([x, z, r]) => ({ pts: Array.from({ length: 8 }, (_, i) => [x + r * .22 * cos(i / 4 * PI), z + r * .22 * sin(i / 4 * PI)]), h: g(x, z) + 3.4 })),
    { pts: Array.from({ length: 12 }, (_, i) => [-4.1 + 8.2 * cos(i / 6 * PI), 45.8 + 8.2 * sin(i / 6 * PI)]), h: Math.max(.3, g(-4.1, 45.8) + .7) },
    top(-47, -28, 18, 44, Math.max(g(-47, 18), g(-28, 18), g(-47, 44)) + 4.2),
  ],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/family-tents.mjs. Places, radii and roof outlines: OpenStreetMap contributors (ODbL), ways 614535265 to 614535267, 614543452 to 614543456 and 474531843, set on the satellite picture (Esri World Imagery, viewed only), which also gives the canopy colours, the raised lantern of the bumper car hall, the ribbed arcade roof and the chequered roof. Estimates: all heights, posts, scallops, the vehicles under each canopy (no photograph was matched to a canopy), the fountain and the lights. No characters, logos or lettering.',
});
