// Tower Raft and Tower Boomerang-go of Caribbean Bay: one tall start tower, an orange raft channel to the north and yellow ones around it.
import { V, PI, sin, cos, builder, groundOf, smooth, flume, posts, bar, startTower, gabled, pool } from './kit.mjs';

export const id = 'caribbean-bay-tower-slides', lat = 37.29845, lon = 127.19925;
const g = groundOf(lat, lon);
export const TOWER = [-9, 0], TOP = g(...TOWER) + 16;
export const RAFT = g(-7, -22.6) + 2.4; // end of the raft channel, on the slope beside the hall
const S = (hex, inner, lipHex) => ({ hex, inner, lipHex });
// [x, z, height]: plan read off the satellite picture.
export const SLIDES = {
  orange: [[-6, -4.6], [-6, -9], [-4.6, -15], [0, -20.4], [5.6, -19.4], [10, -15.4], [15, -14], [19.6, -17], [20.4, -22.4], [16, -26.4], [8, -25.6], [-1, -23.8], [-7, -22.6]].map(([x, z], i) => [x, z, TOP + .7 - (TOP + .7 - RAFT) * (i / 12) ** .9]),
  yellowEast: [[-5, 4, TOP + .7], [-3, 7, TOP - .6], [.4, 11.6, TOP - 2.6], [4.6, 15.4, TOP - 4.2], [9, 14.2, TOP - 5.6], [12.4, 10, TOP - 7], [17, 8.4, TOP - 8.6], [22.6, 11, TOP - 10.6], [27.4, 16, TOP - 13], [28, 21.6, TOP - 15.4], [24.6, 26, TOP - 17.4], [19.6, 27.8, TOP - 19], [15.4, 25.4, TOP - 20.2], [13.4, 21, TOP - 21]],
  yellowWest: [[-13.6, -1, TOP + .7], [-16.6, -4.4, TOP - .8], [-20.4, -8, TOP - 2.4], [-25.6, -6.4, TOP - 3.8], [-30, -1.6, TOP - 5], [-33, 5, TOP - 6.2], [-30.4, 11.4, TOP - 7.2], [-24.6, 11.6, TOP - 8], [-18.6, 8.4, TOP - 8.8], [-12.6, 9, TOP - 9.8], [-8.4, 14, TOP - 11.4], [-5, 19.6, TOP - 13.4], [-2.4, 25, g(-2.4, 25) + 1.9]],
};
const COLOUR = { orange: S('#d9683f', '#ec8f66', '#b04e2b'), yellowEast: S('#dcae35', '#efd06a', '#b48a22'), yellowWest: S('#dcae35', '#efd06a', '#b48a22') };
export const line = k => smooth(SLIDES[k].map(([x, z, y]) => [x, y, z]), 1.8);

export function build() {
  const b = builder(1998);
  for (const k of Object.keys(SLIDES)) {
    const P = line(k); flume(b, P, { r: 1.3, wall: .54, sides: 8, floorHex: '#8fd3dc', ...COLOUR[k] });
    posts(b, P, g, { gap: 6, r: .19, hex: '#8f8a80', drop: 1.2, spread: 1.5, skip: (x, y, z) => Math.abs(x - TOWER[0]) < 6 && Math.abs(z - TOWER[1]) < 5 });
    // Collars where two shells meet.
    for (let i = 4; i < P.length - 2; i += 4) { const t = V(P[i + 1]).sub(V(P[i - 1])).normalize(), n = t.clone().cross(V([0, 1, 0])).normalize(), u = n.clone().cross(t); let q = null; for (let j = 0; j <= 6; j++) { const a = -1.7 + 3.4 * j / 6, p = V(P[i]).addScaledVector(n, 1.38 * sin(a)).addScaledVector(u, -1.38 * cos(a)).toArray(); if (q) bar(b, q, p, .07, COLOUR[k].lipHex); q = p; } }
  }
  startTower(b, ...TOWER, 10.4, 7.6, g(...TOWER) - 1, TOP, { hex: '#7f7468', roofHex: '#e3cfc0', deckHex: '#cdbb9b', roofH: 3 });
  // Raft lift from the plaza to the deck.
  const A = V([10, g(10, 3) + .8, 3]), B = V([-4, TOP - .1, 1]), side = V([0, 0, 1]);
  for (const s of [-1, 1]) bar(b, A.clone().addScaledVector(side, s).toArray(), B.clone().addScaledVector(side, s).toArray(), .12, '#5d5a55', { r2: .24 });
  for (let i = 0; i <= 16; i++) { const c = A.clone().lerp(B, i / 16); bar(b, [c.x, c.y, c.z - 1], [c.x, c.y, c.z + 1], .3, i % 2 ? '#35373a' : '#45484c', { r2: .05 }); if (i % 5 === 2) bar(b, [c.x, g(c.x, c.z) - 1, c.z], c.toArray(), .16, '#7f7468'); }
  // Landing pools.
  for (const [x, z, r] of [[12.6, 17.4, 3.6], [-1, 28.8, 3.6]]) { const y = g(x, z); pool(b, Array.from({ length: 12 }, (_, i) => [x + r * 1.15 * cos(i / 6 * PI), z + r * sin(i / 6 * PI)]), y + .8, { hex: '#5cc3d4', rim: .3, rimHex: '#e6d8b8', w: .8, depth: 5 }); }
  // Boarding hall at the end of the raft channel and the shops at the foot of the hill.
  const y = g(-22, -15); gabled(b, -22, -15.4, 24, 10.6, Math.max(y, g(-14, -15), g(-32, -15)) + .3, 4.6, { roofHex: '#d79a8c', wallHex: '#ead6b8', rise: 2.6, skirt: 9 });
  pool(b, [[-10.6, -25.4], [-5.4, -25.4], [-5.4, -19.6], [-10.6, -19.6]], RAFT - .7, { hex: '#5cc3d4', rim: .5, rimHex: '#d9c8a4', w: .4, depth: 6 });
  for (const [x, z, w, d, t] of [[32, 6, 17, 6, -.22], [36.6, 15.6, 16, 6.4, -.22]]) gabled(b, x, z, w, d, g(x, z) + .4, 3.6, { turn: t, roofHex: '#b9705c', wallHex: '#ead6b8', rise: 1.8, skirt: 7 });
  return b;
}
export const site = () => ({
  id, name: '캐리비안 베이 타워 래프트와 타워 부메랑고', en: 'Caribbean Bay Tower Raft and Tower Boomerang-go', lat, lon, lines: true, maxTris: 20000,
  footprint: [[-38, -22], [-6, -30], [18, -31], [25, -24], [24, -8], [42, -2], [47, 14], [32, 24], [20, 32], [-4, 35], [-14, 22], [-36, 16]],
  coll: [{ pts: [[-14, -3.6], [-4, -3.6], [-4, 3.6], [-14, 3.6]], h: TOP + 3 }, [-34, -10, -20.7, -10.1, Math.max(g(-22, -15), g(-14, -15), g(-32, -15)) + 4.6]],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/tower-slides.mjs. The pale tower, the orange channel to the north, the yellow channels to the east and west, the pink roofed hall and the shops follow the satellite picture (Esri World Imagery, viewed only). The names are matched from the shared tower, whose height of five floors and sharp bends are described at https://www.insight.co.kr/news/157388; the map gives no name. Estimates: all heights, which yellow channel continues where they cross, supports, raft lift, pools and lights. No logos or lettering.',
});
