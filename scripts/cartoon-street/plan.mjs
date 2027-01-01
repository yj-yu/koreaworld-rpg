// Places of the cartoon street (강풀만화거리, Cheonho-daero 168ga-gil, Seongnae-dong): walls with a picture, hearts on the brick, stars on the road,
// yellow gates and strings of bulbs. Walls and the middle of the lanes come from the map tiles (OpenStreetMap contributors, ODbL).
// Which wall carries what was read by eye from the road view of June 2026 (Kakao Map, looked at only). Estimates: every size, the small stars apart from the six seen, the strings.
//   node scripts/cartoon-street/plan.mjs [--check]      writes public/visit/cartoon-street-line.js
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';

const root = new URL('../../', import.meta.url), { hypot, atan2, sin, cos, round, max, min, PI } = Math, r2 = v => round(v * 100) / 100;
const tiles = ['26_6', '26_7', '27_6', '27_7'].map(k => [k, decodeChunk(Uint8Array.from(readFileSync(new URL(`public/chunks/c_${k}.bin`, root))).buffer)]);
const walls = [];
for (const [k, d] of tiles) for (const b of d.buildings) { const p = b.pts, n = p.length / 2; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; const [x0, z0, x1, z1] = A > 0 ? [e[2], e[3], e[0], e[1]] : e, L = hypot(x1 - x0, z1 - z0); if (L > .5) walls.push({ x0, z0, x1, z1, L, yaw: atan2(-(z1 - z0), x1 - x0), h: b.h }); } }          // x0 to x1: left to right for somebody who looks at the wall
/** the wall that looks towards `face` degrees (0 north, 90 east) nearest to x, z */
const wall = (x, z, face) => walls.filter(w => { const d = ((w.face ??= (180 - w.yaw * 180 / PI + 720) % 360) - face + 540) % 360 - 180; return Math.abs(d) < 14; }).map(w => { const t = max(0, min(1, ((x - w.x0) * (w.x1 - w.x0) + (z - w.z0) * (w.z1 - w.z0)) / w.L ** 2)); return [hypot(w.x0 + (w.x1 - w.x0) * t - x, w.z0 + (w.z1 - w.z0) * t - z), w]; }).sort((a, b) => a[0] - b[0])[0];
// id, a point near the wall, where it looks, metres left free at the left and right end, foot and height over the ground. A minus width: that many metres from the left end
const PICTURES = [['night', 13392, 3453.5, 8, 0, 0, .15, 6.5], ['burst', 13355, 3431, 303, 0, 0, .1, 6.6], ['rays', 13460, 3463, 276, 0, 0, .6, 5.6], ['birds', 13499, 3426, 283, 0, 0, .05, 2.2], ['pine', 13441, 3458.5, 290, .05, .05, .15, 2.6], ['whale', 13392.5, 3465.5, 97, 3.1, 1.9, .75, 1.66]];
const pictures = PICTURES.map(([id, x, z, f, a, b, up, h]) => { const [d, w] = wall(x, z, f); if (d > 1.5) throw Error(id + ' has no wall'); const ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, W = w.L - a - b; return { id, x: r2(w.x0 + ux * (a + W / 2)), z: r2(w.z0 + uz * (a + W / 2)), yaw: r2(w.yaw * 10) / 10, w: r2(W), h: min(h, w.h - up - .15), up }; });
const [, hw] = wall(13379, 3446.6, 5), hearts = { x0: r2(hw.x0), z0: r2(hw.z0), x1: r2(hw.x1), z1: r2(hw.z1) };
// yellow slatted gates before the houses of the side lanes
const gates = [[13398.3, 3466, 274], [13397.2, 3475, 264], [13390, 3493.6, 73], [13348, 3473.5, 109], [13353, 3480, 303], [13351, 3468.7, 227]].map(([x, z, f]) => { const [d, w] = wall(x, z, f); if (d > 1.5) throw Error('gate ' + x); const t = ((x - w.x0) * (w.x1 - w.x0) + (z - w.z0) * (w.z1 - w.z0)) / w.L ** 2, k = max(1.3 / w.L, min(1 - 1.3 / w.L, t)); return [r2(w.x0 + (w.x1 - w.x0) * k), r2(w.z0 + (w.z1 - w.z0) * k), r2(w.yaw * 10) / 10]; });
// the middle of the main lane, joined from the pieces of road of the map
const road = (k, a, b) => { const q = tiles.find(t => t[0] === k)[1].roads.map(r => [...r.pts]).map(p => typeof p[0] === 'number' ? Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]) : p).find(p => near(p[0], a) && near(p.at(-1), b)); if (!q) throw Error('no road ' + a); return q; };
const near = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < 2.5;
const line = [['26_6', [13352, 3422], [13377, 3440]], ['26_6', [13377, 3440], [13398, 3448]], ['26_6', [13398, 3448], [13440, 3452]], ['26_6', [13440, 3452], [13452, 3456]], ['26_6', [13452, 3456], [13457, 3457]], ['26_6', [13457, 3457], [13476, 3457]], ['26_6', [13476, 3457], [13482, 3457]], ['27_6', [13482, 3457], [13522, 3467]], ['27_6', [13522, 3467], [13608, 3496]]].flatMap((a, i) => road(...a).slice(i ? 1 : 0));
const along = (L, s) => { for (let i = 1; i < L.length; i++) { const l = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (s <= l || i === L.length - 1) { const t = s / l, ux = (L[i][0] - L[i - 1][0]) / l, uz = (L[i][1] - L[i - 1][1]) / l; return [L[i - 1][0] + ux * l * t, L[i - 1][1] + uz * l * t, ux, uz]; } s -= l; } };
const len = line.reduce((a, p, i) => a + (i ? hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
const side = [['26_6', [13395, 3504], [13398, 3448]], ['26_6', [13463, 3420], [13452, 3456]], ['26_6', [13491, 3431], [13476, 3457]], ['26_6', [13433, 3477], [13440, 3452]], ['26_6', [13334, 3482], [13352, 3422]]].map(a => road(...a));
// stars: x, z, half width, turn, kind (1 the large one with the name of the street)
const stars = [[13388.4, 3445.4, 1.75, 1.92, 1]];
const put = (L, s, d, i) => { const [x, z, ux, uz] = along(L, s), X = x - uz * d, Z = z + ux * d; if (stars.every(q => hypot(q[0] - X, q[1] - Z) > 3.2)) stars.push([r2(X), r2(Z), r2(.34 + .1 * ((i * 7) % 4) / 3), r2((i * 2.4) % 6.28), 0]); };
for (let s = 16, i = 0; s < len - 24; s += 9.5, i++) put(line, s, [.9, -.7, .2, -1.1][i % 4], i);
side.forEach((L, k) => { const l = L.reduce((a, p, i) => a + (i ? hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0); for (let i = 0; i < 4; i++) { const s = k === 2 || k === 0 || k === 1 || k === 4 ? l - 5 - i * 6.5 : l - 5 - i * 6.5; if (s > 2) put(L, s, [.5, -.6, .7, -.3][i], i + k); } });
// strings of bulbs from wall to wall: both walls within 7 m of the middle, at least 5 m high
const hit = (x, z, dx, dz) => { let best = null; for (const w of walls) { const ex = w.x1 - w.x0, ez = w.z1 - w.z0, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((w.x0 - x) * ez - (w.z0 - z) * ex) / D, u = ((w.x0 - x) * dz - (w.z0 - z) * dx) / D; if (t > .5 && u > 0 && u < 1 && (!best || t < best[0])) best = [t, w.h]; } return best; };
const strings = []; for (let s = 24; s < min(len, 276); s += 7) { const [x, z, ux, uz] = along(line, s), k = strings.length % 2 ? .35 : -.35, c = cos(k), q = sin(k), dx = -uz * c + ux * q, dz = ux * c + uz * q, a = hit(x, z, dx, dz), b = hit(x, z, -dx, -dz); if (a && b && a[0] < 7 && b[0] < 7 && a[1] >= 5 && b[1] >= 5) strings.push([x + dx * a[0], z + dz * a[0], x - dx * b[0], z - dz * b[0]].map(r2)); }
// Ready-made stair entrances that the baker put on a wall with a picture (chunks/bake.json, scripts/bake-props.mjs) go: the road view shows none there
const files = JSON.parse(readFileSync(new URL('public/data/rooftop-props-meta.json', root))).files, DOOR = files.indexOf('villa-stair-entry'), fronts = [...pictures.map(q => [q.x, q.z, q.yaw, q.w / 2]), [(hearts.x0 + hearts.x1) / 2, (hearts.z0 + hearts.z1) / 2, hw.yaw, hw.L / 2 - .4]];
const before = (x, z) => fronts.some(([a, b, y, h]) => Math.abs((x - a) * cos(y) - (z - b) * sin(y)) < h + .3 && Math.abs((x - a) * sin(y) + (z - b) * cos(y)) < 1.2);
for (const n of ['bake', 'bake_13_3']) { const f = new URL(`public/chunks/${n}.json`, root), old = JSON.parse(readFileSync(f)), now = old.filter(r => r[0] !== DOOR || !before(r[1], r[3])); if (now.length !== old.length) { if (process.argv.includes('--check')) throw Error('an entrance stands before a painted wall: node scripts/cartoon-street/plan.mjs'); writeFileSync(f, JSON.stringify(now)); console.log(n, 'entrances taken off', old.length - now.length); } }
const pole = [13396.1, 3452.6], hump = along(line, 24).map(r2);
// painted walls carry no sign and no awning that the game makes up: recorded as walls where nothing hangs (scripts/street-signs/README.md)
const bare = JSON.stringify({ source: 'painted walls of the cartoon street, scripts/cartoon-street/plan.mjs', walls: pictures.map(q => ({ at: [q.x, q.z], face: round((180 - q.yaw * 180 / PI + 720) % 360), len: q.w, signs: [] })) }).replaceAll('{"at"', '\n {"at"') + '\n', list = new URL('data/street-signs/cartoon/walls.json', root);
const out = `// Written by scripts/cartoon-street/plan.mjs. Do not edit.
//   PICTURES: middle of the wall, where it looks, width, height, foot over the ground. HEARTS: both ends of the brick wall. GATES: x, z, turn. STARS: x, z, half width, turn, large one
//   STRINGS: both ends of a string of bulbs. HUMP: middle and direction of the raised crossing. CELLS of public/textures/cartoon-street.webp (scripts/textures/bake-cartoon-street.py)
export const PICTURES = ${JSON.stringify(pictures)};
export const HEARTS = ${JSON.stringify(hearts)};
export const GATES = ${JSON.stringify(gates)};
export const STARS = ${JSON.stringify(stars)};
export const STRINGS = ${JSON.stringify(strings)};
export const LANE = ${JSON.stringify(line.map(p => p.map(r2)))};
export const POLE = ${JSON.stringify(pole)}, HUMP = ${JSON.stringify(hump)};
export const CELLS = { night: [0, 0, 1000, 1200], burst: [1024, 0, 1000, 1138], rays: [1024, 1150, 860, 890], birds: [0, 1216, 1000, 458], pine: [0, 1686, 440, 360], whale: [448, 1686, 360, 260], words: [816, 1686, 200, 120], brick: [816, 1816, 200, 204] };
`, file = new URL('public/visit/cartoon-street-line.js', root);
if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8') !== out || readFileSync(list, 'utf8') !== bare) throw Error('cartoon-street-line.js is old: node scripts/cartoon-street/plan.mjs'); } else { writeFileSync(file, out); mkdirSync(new URL('.', list), { recursive: true }); writeFileSync(list, bare); }
console.log(pictures.length, 'pictures', gates.length, 'gates', stars.length, 'stars', strings.length, 'strings');
