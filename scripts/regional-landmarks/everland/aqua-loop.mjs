// Aqua Loop of Caribbean Bay: launch tower on the slope, looping pipes and the straight speed lanes beside them.
import { V, LIT, builder, groundOf, smooth, flume, posts, bar, box, startTower } from './kit.mjs';
import { tube } from '../../lib/modern-kit.mjs';

export const id = 'caribbean-bay-aqua-loop', lat = 37.29737, lon = 127.1995;
const g = groundOf(lat, lon);
export const TOWER = [-31.5, 7], TOP = g(...TOWER) + 13;
const END = [44, -6.4];
// Two pipes that drop away and swing around a leaning loop each. The satellite picture shows them as white waves across the lanes.
export const PIPES = [
  [[-29, 9.6, TOP + .9], [-28.4, 6, TOP - 2.4], [-27.4, 1.4, TOP - 4.2], [-24.6, -.8, TOP - 3.4], [-21, .6, TOP - 1.9], [-17, 4, TOP - 1.6], [-11, 6, TOP - 3.6], [-7.4, 3, TOP - 6.4], [-6.6, -2, TOP - 7.8], [-3, -5.6, TOP - 9.4], [3, -6, TOP - 10.6], [8.4, -3.6, TOP - 12], [13, 1.4, TOP - 14], [18, 4.8, TOP - 15.2], [24, 4, TOP - 16.6], [30, 0, TOP - 18.2], [37, -2.8, TOP - 19.4], [44, -3.4, g(44, -3.4) + 1.7]],
];
export const LANES = [0, 1, 2].map(i => [[-28.6, 4.4 + i * 1.7, TOP + .7], [-24, 4.2 + i * 1.6, TOP - .6], [-12, 3 + i * 1.5, TOP - 6.6], [2, .8 + i * 1.4, TOP - 12.6], [16, -2.6 + i * 1.35, TOP - 17], [26, -5 + i * 1.35, TOP - 19.6], [34, -6.8 + i * 1.35, g(34, -6) + 1.5], [52, -9.6 + i * 1.35, g(50, -8) + 1.3]]);
const lift = K => smooth(K.map(([x, z, y]) => [x, y, z]), 1.6);

export function build() {
  const b = builder(2012);
  LANES.forEach((K, i) => { const P = lift(K); flume(b, P, { r: .62, wall: .5, hex: i === 1 ? '#e8e2d6' : '#e0603c', inner: i === 1 ? '#f5f1e8' : '#ee8a62', lipHex: '#b9472a', sides: 6, floorHex: '#8fd0dc' }); });
  // Truss under the three lanes.
  const M = lift(LANES[1]);
  for (let i = 0; i + 3 < M.length; i += 3) { const a = M[i], c = M[i + 3], low = p => [p[0], p[1] - 2.1, p[2]]; for (const s of [-1.9, 1.9]) bar(b, [a[0], a[1] - .8, a[2] + s], [c[0], c[1] - .8, c[2] + s], .12, '#c9512f'); bar(b, low(a), low(c), .14, '#c9512f'); bar(b, [a[0], a[1] - .8, a[2] - 1.9], low(c), .08, '#c9512f'); bar(b, [a[0], a[1] - .8, a[2] + 1.9], low(c), .08, '#c9512f'); }
  posts(b, M.map(p => [p[0], p[1] - 1.8, p[2]]), g, { gap: 9, r: .24, hex: '#a8adb0', drop: .2, spread: 1.8 });
  for (const K of PIPES) {
    const P = lift(K); tube(b, P, .62, '#f3f4f2', { sides: 9 });
    for (let i = 2; i < P.length - 1; i += 3) { const t = V(P[i + 1]).sub(V(P[i - 1])).normalize().multiplyScalar(.12); tube(b, [V(P[i]).sub(t).toArray(), V(P[i]).add(t).toArray()], .74, '#d9dddc', { sides: 9 }); }
    posts(b, P, g, { gap: 7, r: .17, hex: '#a8adb0', drop: .7, spread: 1.4, skip: (x, y, z) => M.some(q => Math.hypot(q[0] - x, q[2] - z) < 2.8 && q[1] < y) });
  }
  startTower(b, ...TOWER, 8, 9, g(...TOWER) - 1, TOP, { hex: '#9a5a44', roofHex: '#d08a72', deckHex: '#cbb795', roofH: 2.8 });
  // Launch capsules on the deck.
  for (let i = 0; i < 4; i++) { const z = 4.4 + i * 1.7; box(b, -30.4, -29, TOP, TOP + 2.3, z - .55, z + .55, i % 2 ? '#e0603c' : '#f3f4f2'); b.pushQuad(LIT, [-30.44, TOP + .5, z - .35], [-30.44, TOP + .5, z + .35], [-30.44, TOP + 2, z + .35], [-30.44, TOP + 2, z - .35], '#bfe6ee'); }
  // Run-out with its shade roof over the river.
  const y = Math.max(g(36, -8), g(52, -8)) + .4; box(b, 34, 53, y - 5, y, -12.6, -3.4, '#d9c8a4'); for (const x of [35, 41, 47, 52.4]) bar(b, [x, y, -12.2], [x, y + 3.2, -12.2], .15, '#8a6a50');
  for (const x of [35, 41, 47, 52.4]) bar(b, [x, y, -10.4], [x, y + 3.2, -10.4], .12, '#8a6a50');
  box(b, 34.4, 53, y + 3.2, y + 3.45, -13, -9.8, '#f2ead6'); bar(b, [35, y + 3.1, -11.2], [52, y + 3.1, -11.2], .1, '#ffe2a6', { bucket: LIT });
  return b;
}
export const site = () => ({
  id, name: '캐리비안 베이 아쿠아루프', en: 'Caribbean Bay Aqua Loop', lat, lon, lines: true,
  footprint: [[-37, 0], [-28, -5], [2, -9], [20, -9], [34, -14], [55, -14], [55, -2], [40, 1], [20, 8], [-14, 8.5], [-26, 11.8], [-37, 12]],
  coll: [{ pts: [[-35.5, 2.5], [-27.5, 2.5], [-27.5, 11.5], [-35.5, 11.5]], h: TOP + 3 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/aqua-loop.mjs. The tower on the west slope, the red lanes, the white pipe that swings across them and the shade roof over the run-out follow the satellite picture (Esri World Imagery, viewed only); the name is matched from place and shape, as the map gives none. A drop of 18 m from a trapdoor start is described at https://www.insight.co.kr/news/158637. Estimates: all heights, number of lanes, how far the loop leans, truss, capsules and lights. No logos or lettering.',
});
