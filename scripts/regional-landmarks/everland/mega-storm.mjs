// Mega Storm of Caribbean Bay: a boat slide with uphill runs around the valley and a steep half-pipe wall at the end.
import { V, PI, sin, cos, LIT, builder, groundOf, smooth, flume, posts, bar, startTower, gabled, pool } from './kit.mjs';
import { sheet } from '../../lib/modern-kit.mjs';

export const id = 'caribbean-bay-mega-storm', lat = 37.29685, lon = 127.1994;
const g = groundOf(lat, lon);
export const TOWER = [25, 46], TOP = g(...TOWER) + 17;
// Plan read off the satellite picture. The boats go down, climb twice on motors and end in the wall.
const K = [[27, 53, TOP + .6], [33, 57.6, TOP - .4], [40, 56, TOP - 2.6], [43.4, 48, TOP - 5.6], [41, 40, TOP - 8], [34, 34, TOP - 10], [24, 29.6, TOP - 12], [10, 22.6, TOP - 15.4], [-4, 17, TOP - 16.6], [-12, 12, TOP - 17], [-17, 4, TOP - 17.4], [-22, -10, TOP - 19.6], [-26.4, -24, TOP - 23], [-28, -32, TOP - 23.8], [-26, -38.6, TOP - 24], [-21, -39.4, TOP - 24], [-16.4, -34, TOP - 23.8], [-10, -21, TOP - 21], [-2, -4, TOP - 18], [4, 7, TOP - 17.4], [11, 14.6, TOP - 18.6], [17.4, 15, TOP - 20.6], [22, 9, TOP - 24], [25.4, 1, TOP - 27.6]];
// The west bend runs just above the slope.
export const line = () => smooth(K.map(([x, z, y]) => [x, Math.max(y, g(x, z) + 2.4), z]), 2);
const FOOT = [K.at(-1)[0], K.at(-1)[1], Math.max(K.at(-1)[2], g(K.at(-1)[0], K.at(-1)[1]) + 2.4)];
const DEEP = '#2f63b4', PALE = '#a9c6ec';

export function build() {
  const b = builder(2015), P = line(), r = 1.75;
  // Straight runs are covered with pale shells, bends are open.
  const turn = P.map((p, i) => { const a = P[Math.max(0, i - 2)], c = P[Math.min(P.length - 1, i + 2)], u = [p[0] - a[0], p[2] - a[2]], w = [c[0] - p[0], c[2] - p[2]]; return Math.abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])); });
  let from = 0; const kind = i => turn[i] < .13 && i > 4 && i < P.length - 6;
  for (let i = 1; i < P.length; i++) if (i === P.length - 1 || kind(i) !== kind(from)) { if (i - from > 2 || i === P.length - 1) { const s = P.slice(from, i + 1); flume(b, s, kind(from) ? { r, wall: .8, hex: PALE, inner: '#dbe8f8', lipHex: DEEP, sides: 10, floorHex: '#5fa9dd' } : { r, wall: .56, hex: DEEP, inner: '#4a80cc', lipHex: '#1f4a90', sides: 8, floorHex: '#5fa9dd' }); from = i; } }
  posts(b, P, g, { gap: 6.4, r: .24, hex: '#d8dde2', drop: 1.7, spread: 1.6, skip: (x, y, z) => Math.abs(x - TOWER[0]) < 8.4 && Math.abs(z - TOWER[1]) < 8 });
  // Half-pipe wall: swings up from the end of the run, widest in the middle, a pointed lip.
  const d = [.2, -.98], q = [.98, .2], W = 6.4, H = 15, wall = off => (u, v) => {
    const t = v * 1.38, R = 11, along = R * sin(t), y = R * (1 - cos(t)) * (H / (R * (1 - cos(1.38)))), w = (.42 + .58 * sin(Math.min(1, v * 1.45) * PI / 2)) * W * Math.sqrt(Math.max(.05, 1 - Math.max(0, v - .55) ** 2 * 4.2)), a = (u - .5) * 2.3, side = Math.sin(a) / Math.sin(1.15) * w, lift = (1 - cos(a)) * w * .62;
    const nx = -sin(t), ny = cos(t); return [FOOT[0] + d[0] * (along + nx * (lift + off) + 1) + q[0] * side, FOOT[2] - r + y + ny * (lift + off), FOOT[1] + d[1] * (along + nx * (lift + off) + 1) + q[1] * side];
  };
  sheet(b, wall(0), 10, 14, (u, v) => (v < .5 ? '#3f78c8' : '#2f63b4')); sheet(b, (u, v) => wall(-.22)(1 - u, v), 10, 14, '#d5dbe2');
  for (const v of [.45, .7, .92]) for (const u of [.2, .5, .8]) { const p = wall(-.3)(u, v), back = [p[0] + d[0] * (3 + v * 4), g(p[0] + d[0] * 4, p[2] + d[1] * 4) - 1.5, p[2] + d[1] * (3 + v * 4)]; bar(b, p, back, .2, '#d8dde2'); }
  for (let i = 0; i < 9; i++) { const u = .06 + .88 * i / 8, a = wall(.05)(u, 1), c = wall(.05)(Math.min(1, u + .06), 1); bar(b, a, c, .12, '#fff1c4', { bucket: LIT }); }
  // Way back from the wall to the landing pool.
  const E = smooth([[FOOT[0] - 1.6, FOOT[2] - .6, FOOT[1] - 3], [20, g(20, -10) + 2.6, -10], [15, g(15, -20) + 2, -20], [9, g(9, -28) + 1.6, -28]], 2);
  flume(b, E, { r: 1.6, wall: .5, hex: DEEP, inner: '#4a80cc', lipHex: '#1f4a90', sides: 6, floorHex: '#5fa9dd' }); posts(b, E, g, { gap: 5, r: .2, hex: '#d8dde2', drop: 1.5 });
  const L = [4, -34], ly = g(...L); pool(b, [[-3, -38], [4, -41], [10, -36], [11, -30], [5, -27.6], [-2, -31]], ly + 1, { hex: '#5cc3d4', rim: .3, rimHex: '#e6d8b8', w: .9, depth: 7 });
  // Conveyor that carries the boats from the landing to the tower.
  const A = V([-5, g(-5, -31) + 2, -31]), B = V([19, TOP + .2, 38]), n = 34, dir = B.clone().sub(A).normalize(), side = V([dir.z, 0, -dir.x]).normalize();
  for (const s of [-1, 1]) { bar(b, A.clone().addScaledVector(side, s * 1.25).toArray(), B.clone().addScaledVector(side, s * 1.25).toArray(), .16, '#4a4f55', { r2: .3 }); bar(b, A.clone().addScaledVector(side, s * 1.4).add(V([0, 1.1, 0])).toArray(), B.clone().addScaledVector(side, s * 1.4).add(V([0, 1.1, 0])).toArray(), .05, '#c9ced2'); }
  for (let i = 0; i <= n; i++) { const c = A.clone().lerp(B, i / n); bar(b, c.clone().addScaledVector(side, -1.2).toArray(), c.clone().addScaledVector(side, 1.2).toArray(), .34, i % 2 ? '#2f3236' : '#3d4146', { r2: .06 }); if (i % 4 === 0 && i) for (const s of [-1, 1]) { const f = c.clone().addScaledVector(side, s * 1.7); bar(b, [f.x, Math.min(g(f.x, f.z), c.y - 1) - 1.2, f.z], c.clone().addScaledVector(side, s * 1.2).toArray(), .15, '#777e85'); } }
  startTower(b, ...TOWER, 13, 11, g(...TOWER) - 1, TOP, { hex: '#9aa1a6', roofHex: '#cfd4d6', deckHex: '#b9b4a6', roofH: 2.2 });
  for (const [x, z, w, dd, t] of [[8, -20, 12, 7, .95], [13, -11, 9, 7, .95], [37, -5, 11, 6, .5]]) gabled(b, x, z, w, dd, g(x, z) + .3, 3.4, { turn: t, roofHex: '#c79a7c', wallHex: '#e2cfae', rise: 1.8, skirt: 6 });
  return b;
}
export const site = () => ({
  id, name: '캐리비안 베이 메가스톰', en: 'Caribbean Bay Mega Storm', lat, lon, lines: true, maxTris: 20000,
  footprint: [[-34, -34], [-30, -41], [-22, -43.5], [-14, -45], [12, -45], [40, -30], [46, -4], [34, 12], [48, 40], [48, 56], [36, 64], [18, 60], [4, 34], [-18, 18], [-28, -8]],
  coll: [{ pts: [[18.5, 40.5], [31.5, 40.5], [31.5, 51.5], [18.5, 51.5]], h: TOP + 3 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/mega-storm.mjs. Plan of the blue channel, its pale covered runs, the pointed wall, the conveyor and the tower follow the satellite picture (Esri World Imagery, viewed only). The name of the slide is matched from its place and shape, because the map only outlines the whole water park (OpenStreetMap way 583891448, ODbL). Estimates: all heights, the order of climbs and drops, supports, landing pool, cabins and lights. No logos or lettering.',
});
