// Daegwallyeong sheep ranch: open hill pasture laid on the real ground, timber fences, wooden hut, flock, sheep barn and hay shed.
// Also the terrain helpers of the Pyeongchang group. Needs the public elevation tiles (scripts/palaces/sample-dem.mjs).
// node scripts/gen-ranch-pyeongchang-daegwallyeong.mjs && node scripts/regional-landmarks/gangwon/finish.mjs ranch-pyeongchang-daegwallyeong
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hexToLinear, latLonToXZ, mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, tint, save, isMain } from './gen-pyeongchang-woljeongsa-pagoda.mjs';

const { PI, cos, sin, min, max, abs, hypot, round, floor, ceil, atan2 } = Math;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Ground around a site as a function of local x, z, on the 10 m lattice the game terrain uses.
export function ground(lat, lon, r, base) {
  const [X, Z] = latLonToXZ(lat, lon), C = 10, i0 = floor((X - r) / C), j0 = floor((Z - r) / C), n = ceil(2 * r / C) + 3, pts = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i0 + i) * C, (j0 + j) * C]);
  const H = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], { cwd: ROOT, input: JSON.stringify(pts), maxBuffer: 1e8 }));
  if (H.some(v => !Number.isFinite(v))) throw new Error('Elevation tiles are not available');
  const at = (x, z) => { const u = (x + X) / C - i0, v = (z + Z) / C - j0, i = max(0, min(n - 2, floor(u))), j = max(0, min(n - 2, floor(v))), f = u - i, g = v - j;
    return (H[j * n + i] * (1 - f) + H[j * n + i + 1] * f) * (1 - g) + (H[(j + 1) * n + i] * (1 - f) + H[(j + 1) * n + i + 1] * f) * g - base; };
  // Lattice points in local metres
  at.ox = i0 * C - X; at.oz = j0 * C - Z; at.n = n;
  return at;
}

// Ground cover on that lattice where keep(x, z) holds; color(x, z) returns a linear colour.
export function drape(b, G, keep, color, up = .3) {
  const P = [], N = [], C = [], I = [], id = new Map(), v = (i, j) => { const k = i + ',' + j;
    if (!id.has(k)) { const x = G.ox + i * 10, z = G.oz + j * 10; id.set(k, P.length); P.push([x, G(x, z) + up, z]);
      const n = [G(x - 5, z) - G(x + 5, z), 10, G(x, z - 5) - G(x, z + 5)], l = hypot(...n); N.push(n.map(a => a / l)); C.push(color(x, z)); }
    return id.get(k); };
  for (let j = 0; j < G.n - 1; j++) for (let i = 0; i < G.n - 1; i++) if (keep(G.ox + i * 10 + 5, G.oz + j * 10 + 5)) I.push(v(i, j), v(i, j + 1), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)); // same diagonal as the terrain
  b.pushIndexedMesh(0, P, N, C, I);
}

export function along(points, step, closed = false) { // evenly spaced [x, z, heading]
  const p = closed ? [...points, points[0]] : points, out = [];
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), fine = [];
  for (let i = 0; i + 1 < p.length; i++) { const q = k => closed ? p[(k + points.length) % points.length] : p[max(0, min(p.length - 1, k))];
    for (let t = 0; t < 12; t++) fine.push([0, 1].map(a => cr(q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a], t / 12))); }
  fine.push(p.at(-1)); let acc = 0, L = 0; for (let i = 1; i < fine.length; i++) L += hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
  const s = L / round(L / step); out.push([...fine[0], 0]);
  for (let i = 1; i < fine.length; i++) { let [x, z] = fine[i - 1]; const d = hypot(fine[i][0] - x, fine[i][1] - z), ux = (fine[i][0] - x) / d, uz = (fine[i][1] - z) / d; let t = s - acc;
    while (t <= d + 1e-6) { out.push([x + ux * t, z + uz * t, atan2(ux, uz)]); t += s; } acc = d - (t - s); }
  out[0][2] = out[1][2]; return out;
}

export function path3(b, G, pts, w, hex, up = .42) {
  const e = (p, s) => { const x = p[0] + cos(p[2]) * w / 2 * s, z = p[1] - sin(p[2]) * w / 2 * s; return [x, G(x, z) + up, z]; };
  for (let i = 1; i < pts.length; i++) { const a = e(pts[i - 1], -1), c = e(pts[i - 1], 1), d = e(pts[i], 1), f = e(pts[i], -1), dn = p => [p[0], p[1] - .5, p[2]];
    b.pushQuad(0, a, f, d, c, hex); b.pushQuad(0, dn(a), dn(f), f, a, tint(hex, .7)); b.pushQuad(0, dn(d), dn(c), c, d, tint(hex, .7)); }
}

function fence(b, G, pts, skip = () => false) {
  const wood = ['#8a7458', '#7b664c', '#94806a'], top = (p, h) => [p[0], G(p[0], p[1]) + .2 + h, p[1]];
  pts.forEach((p, i) => { if (skip(p)) return;
    const f = frame(b, p[0], G(p[0], p[1]) + .2, p[1], p[2]); block(f, 0, -.6, 0, .14, 1.8, .14, wood[i % 3], 0, { top: true });
    const q = pts[i + 1]; if (q && !skip(q)) for (const h of [.38, .72, 1.05]) {
      const A = top(p, h), B = top(q, h), col = wood[(i + round(h * 9)) % 3], o = [cos(p[2]) * .07, -sin(p[2]) * .07], m = (P, k, d) => [P[0] + o[0] * k, P[1] + d, P[2] + o[1] * k];
      b.pushQuad(0, m(A, 1, -.055), m(B, 1, -.055), m(B, 1, .055), m(A, 1, .055), col); if (h > 1) b.pushQuad(0, m(A, -1, .055), m(B, -1, .055), m(B, 1, .055), m(A, 1, .055), tint(col, 1.1)); } });
}

export function ellipsoid(b, c, r, hex, n = 6, m = 4, tilt = 0) { // long axis along z
  const P = [], N = [], C = [], I = [], col = hexToLinear(hex);
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = -PI / 2 + PI * j / m, t = 2 * PI * (i + (j & 1) / 2) / n, v = [cos(a) * cos(t), cos(a) * sin(t), sin(a)];
    const y = v[1] * r[1], z = v[2] * r[2], p = [c[0] + v[0] * r[0], c[1] + y * cos(tilt) - z * sin(tilt), c[2] + z * cos(tilt) + y * sin(tilt)];
    P.push(p); N.push([v[0], v[1] * cos(tilt) - v[2] * sin(tilt), v[2] * cos(tilt) + v[1] * sin(tilt)]); const k = v[1] < -.3 ? .62 : .92 + .12 * abs(sin(i * 5 + j * 3)); C.push(col.map(x => min(1, x * k))); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, d = j * n + (i + 1) % n; I.push(a, d, d + n, a, d + n, a + n); }
  b.pushIndexedMesh(0, P, N, C, I);
}

function sheep(b, x, y, z, ry, s, graze, wool) {
  const f = frame(b, x, y, z, ry), face = '#d8cbb4';
  ellipsoid(f, [0, .68 * s, 0], [.31 * s, .32 * s, .55 * s], wool, 6, 4);
  const hy = (graze ? .3 : .98) * s, hz = (graze ? .74 : .66) * s;
  bar(f, [0, .8 * s, .4 * s], [0, hy + .05 * s, hz - .1 * s], .13 * s, wool);
  ellipsoid(f, [0, hy, hz], [.1 * s, .11 * s, .19 * s], face, 4, 3, graze ? 1.1 : .35);
  for (const q of [-1, 1]) { bar(f, [q * .08 * s, hy + .07 * s, hz - .08 * s], [q * .22 * s, hy + .03 * s, hz - .1 * s], .03 * s, face);
    for (const w of [-.3, .3]) block(f, q * .15 * s, -.15, w * s, .08 * s, .6 * s + .15, .08 * s, '#b9a98e', 0, { top: false }); }
}

function boards(b, w, h, hex, n = round(w / .28), gap = null, tone = 1) { // weathered vertical boards on z = 0
  for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, c = a + w / n - .015; if (gap && a > gap[0] - .1 && c < gap[1] + .1) { b.pushQuad(0, [a, gap[2], 0], [c, gap[2], 0], [c, h, 0], [a, h, 0], tint(hex, .9)); continue; }
    b.pushQuad(0, [a, 0, i % 2 * .015], [c, 0, i % 2 * .015], [c, h, i % 2 * .015], [a, h, i % 2 * .015], tint(hex, tone * (.78 + .4 * abs(sin(i * 4.7))))); }
}

function hut(b, G, x, z, ry) { // the small wooden hut on the trail
  const g = min(...[[-3, -2.5], [3, -2.5], [3, 2.5], [-3, 2.5], [0, 0]].map(([u, v]) => G(x + u, z + v))) + .95, f = frame(b, x, g, z, ry), W = 4.6, D = 3.4, H = 2.35, c = '#b09a7c';
  block(f, 0, -1.6, 0, W + .5, 1.6, D + .5, '#8a8172'); block(f, 0, -.02, 0, W + .2, .14, D + .2, '#75614a');
  boards(frame(f, 0, .1, D / 2), W, H, c, 16, [-.55, .55, 2.0]); boards(frame(f, 0, .1, -D / 2, PI), W, H, c, 16);
  f.pushQuad(0, [-.6, .1, D / 2 - .5], [.6, .1, D / 2 - .5], [.6, 2.1, D / 2 - .5], [-.6, 2.1, D / 2 - .5], '#2c241c');
  for (const s of [1, -1]) { boards(frame(f, s * W / 2, .1, 0, s * PI / 2), D, H, c, 12); const X = s * (W / 2 + .005);
    const t = [[X, H + .1, -D / 2 * s * -1], [X, H + .1, -D / 2 * s], [X, H + 1.65, 0]]; f.pushTri(0, ...t, tint(c, .85));
    f.pushQuad(0, ...[[.45, 1], [-.45, 1], [-.45, 1.75], [.45, 1.75]].map(([v, y]) => [X + s * .03, y, v * s]), '#332b22'); for (const v of [-.5, 0, .5]) block(f, X + s * .05, .95, v, .07, .86, .07, '#a08b6e');
    for (const v of [1, -1]) block(f, s * W / 2, .05, v * D / 2, .16, H + .1, .16, '#6d5a45'); }
  for (const s of [1, -1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { // shingles
    const at = (u, t, k) => [-W / 2 - .45 + (W + .9) * u, H + 1.78 - 1.78 * t * 1.18 + k, s * (D / 2 + .1) * t * 1.18], u0 = i / 9 + .004, u1 = (i + 1) / 9 - .004, t0 = r / 6, t1 = (r + 1.12) / 6;
    const q = [at(u0, t1, .07), at(u1, t1, .07), at(u1, t0, .02), at(u0, t0, .02)]; f.pushQuad(0, ...(s > 0 ? q : q.reverse()), tint('#7d7162', .75 + .5 * abs(sin(i * 3.3 + r * 7.1)))); }
  bar(f, [-W / 2 - .5, H + 1.85, 0], [W / 2 + .5, H + 1.85, 0], .1, '#5b4c3b');
  for (const s of [1, -1]) block(f, s * 1.5, .1, D / 2 + .5, 1, .42, .32, '#8c775a');
}

const sites = []; // footprint corners and ridge height above the base of each building, for its collider

function shed(b, G, x, z, ry, W, D, H, pitch, { wall = '#8f5d49', roof = '#5d525e', open = false, clear = false, flat = false } = {}) { // brick red farm building with a seamed metal roof
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = u * W / 2, q = v * D / 2; return [x + p * cos(ry) + q * sin(ry), z - p * sin(ry) + q * cos(ry)]; });
  const gs = cs.map(p => G(...p)), g = max(...gs) + .3, dn = g - min(...gs) + 1, f = frame(b, x, g, z, ry), n = max(2, round(W / 4)), w = W / n; sites.push({ pts: cs, h: g + H + pitch + .2 });
  block(f, 0, -dn, 0, W + .4, dn, D + .4, '#8f8b82');
  for (const k of [0, 1]) { const u = frame(f, 0, 0, 0, k * PI);
    if (open && !k) { u.pushQuad(0, [-W / 2, H - .6, D / 2], [W / 2, H - .6, D / 2], [W / 2, H, D / 2], [-W / 2, H, D / 2], wall); u.pushQuad(0, [-W / 2, 0, -D / 2 + .1], [W / 2, 0, -D / 2 + .1], [W / 2, H, -D / 2 + .1], [-W / 2, H, -D / 2 + .1], '#4a372b');
      block(u, 0, .02, D / 2 - .15, W, .75, .16, '#7d6248'); block(u, 0, .02, D / 2 - 2.2, W * .9, .7, .8, '#a08d62'); }
    else for (let i = 0; i < n; i++) { const c = -W / 2 + w * (i + .5), q = (a, d, l, h, o, m, hex) => u.pushQuad(m, [c + a, l, D / 2 + o], [c + d, l, D / 2 + o], [c + d, h, D / 2 + o], [c + a, h, D / 2 + o], hex);
      q(-w / 2, w / 2, 0, H, 0, 0, tint(wall, .94 + .12 * (i & 1))); if (!k && i === (n >> 1)) q(-1.4, 1.4, 0, 2.7, .03, 0, '#d5d1c8'); else { q(-.95, .95, 1.05, 2.25, .03, 0, '#e2dccd'); q(-.8, .8, 1.18, 2.12, .05, 2, '#3a4248'); } }
    for (let i = 0; i <= n; i += open ? 1 : n) block(u, -W / 2 + w * i, 0, D / 2 + .02, .24, H, .24, '#5e4531');
    const e = frame(f, 0, 0, 0, PI / 2 + k * PI); e.pushQuad(0, [-D / 2, 0, W / 2], [D / 2, 0, W / 2], [D / 2, H, W / 2], [-D / 2, H, W / 2], wall);
    if (!flat) e.pushTri(0, [-D / 2, H, W / 2], [D / 2, H, W / 2], [0, H + pitch, W / 2], tint(wall, 1.12));
    e.pushQuad(0, [-1.5, 0, W / 2 + .03], [1.5, 0, W / 2 + .03], [1.5, 2.8, W / 2 + .03], [-1.5, 2.8, W / 2 + .03], k ? '#cfcbc2' : '#4b382c'); }
  if (flat) { block(f, 0, H, 0, W + .8, .3, D + .8, roof); return f; }
  const m = max(4, round(W / 1.6)), o = .75, R = H + pitch; for (const s of [1, -1]) { const at = (i, t, k) => [-W / 2 - o + (W + 2 * o) * i / m, R + .12 - pitch * (1 + 2 * o / D) * t + k, s * (D / 2 + o) * t];
    const q4 = (h, ...q) => f.pushQuad(0, ...(s > 0 ? q : q.reverse()), h);
    for (let i = 0; i < m; i++) { const strip = clear && s > 0 && i % 3 === 1; q4(strip ? '#c9cfd0' : tint(roof, .92 + .16 * (i & 1)), at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 0, 0), at(i, 0, 0)); }
    q4('#4b3b36', at(0, 1, -.22), at(m, 1, -.22), at(m, 1, 0), at(0, 1, 0)); q4('#4b3b36', at(0, 0, -.12), at(m, 0, -.12), at(m, 1, -.12), at(0, 1, -.12)); }
  bar(f, [-W / 2 - o, R + .16, 0], [W / 2 + o, R + .16, 0], .14, tint(roof, .8)); return f;
}

if (isMain(import.meta.url)) {
  const LAT = 37.6885, LON = 128.7525, BASE = 858.05, LIFT = 5, G = ground(LAT, LON, 345, BASE), root = painted(31), b = frame(root, 0, LIFT, 0), rnd = mulberry32(12);
  // Concrete walk round the pasture and the farm lanes, traced from the air
  const loop = [[-11, 27], [-52, -19], [-87, -82], [-83, -135], [-86, -181], [-77, -222], [-58, -263], [-32, -281], [-7, -297], [20, -321], [44, -333], [76, -324], [98, -315], [118, -296], [134, -296], [160, -276], [178, -262], [202, -229], [239, -185], [200, -166], [164, -150], [120, -145], [104, -142], [85, -110], [49, -76], [14, -79], [-1, -66], [-18, -46], [-18, -16], [-11, 27]];
  const lanes = [[[-11, 27], [10, 38], [33, 66], [38, 84], [27, 94], [19, 115], [21, 150], [28, 180], [33, 192]], [[-83, -134], [-60, -134], [-36, -133]], [[14, -79], [9, -105], [3, -138], [-20, -141]], [[-18, -46], [-26, -62], [-28, -72]]];
  const poly = [...loop.slice(0, -1)], west = [[-60, -25], [-90, -82], [-86, -181], [-125, -165], [-140, -130], [-130, -110], [-175, -95], [-225, -75], [-205, -25], [-165, 30], [-130, 25], [-105, 10], [-96, 60], [-85, 88], [-52, 95], [-58, 20]];
  const east = [[49, -76], [104, -140], [164, -148], [239, -183], [255, -130], [240, -60], [195, 60], [130, 45], [110, 20], [95, -60], [60, -40], [40, -15], [50, 45], [33, 62], [-6, 24], [-16, -45]], yard = [[20, 100], [60, 130], [68, 150], [26, 166]];
  const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, d] = P[i], [e, f] = P[j]; if (d > z !== f > z && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; };
  const woods = [[-34, -200, 20, 46], [62, -250, 14, 34], [80, -228, 18, 14], [34, -183, 26, 32], [147, -166, 34, 13], [88, 5, 18, 46], [-32, -10, 13, 52]], wood = (x, z, k = 1) => woods.some(([a, c, r, q]) => ((x - a) / r) ** 2 + ((z - c) / q) ** 2 < k);
  const base = hexToLinear('#6f8a44'), dry = hexToLinear('#969056'), deep = hexToLinear('#566f38');
  drape(b, G, (x, z) => [poly, west, east, yard].some(P => inside(P, x, z)) && !wood(x, z, .8), (x, z) => { const a = .5 + .5 * sin(x * .031 + 2 * sin(z * .023)), c = .5 + .5 * sin(z * .057 - x * .02), k = .9 + rnd() * .2; return base.map((v, i) => (v * (1 - .35 * a) + dry[i] * .35 * a) * (1 - .3 * c) * k + deep[i] * .3 * c * k); });
  const road = '#c9bfae', runs = along(loop, 9); path3(b, G, runs, 3.6, road); for (const l of lanes) path3(b, G, along(l, 8), 3.4, road, .45);
  for (const [x, z, w, d] of [[-24, -120, 12, 26], [-1, -88, 12, 16]]) { const e = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([u, v]) => [x + u, G(x + u, z + v) + .4, z + v]); b.pushQuad(0, ...e, road); } // farm yard
  const side = d => along(loop, 6).map(p => [p[0] + cos(p[2]) * d, p[1] - sin(p[2]) * d, p[2]]), gaps = [[-83, -134], [14, -79], [-18, -46], [-11, 27], [104, -142]], gate = p => gaps.some(([x, z]) => hypot(p[0] - x, p[1] - z) < 6.5);
  const near = p => p[0] < -50 && p[1] < -80 && p[1] > -225 || p[0] > 45 && p[0] < 110 && p[1] > -150 && p[1] < -70;
  fence(b, G, side(-2.4), gate); fence(b, G, side(2.4), p => gate(p) || !near(p));
  hut(b, G, -89, -146, PI / 2);
  // Lower barns and the upper farm yard
  shed(b, G, 50.5, 115.4, -.735, 20, 13, 4.2, 3.2, { clear: true }); shed(b, G, 68.4, 99.8, -.76, 19, 9.6, 3.6, 1.9, { open: true, wall: '#a08058' }); shed(b, G, 55, 81, -.74, 11, 9, 3.2, 1.8, { roof: '#8d8a86' });
  shed(b, G, -13, -81.5, .11, 28, 10.5, 3.6, 2.4, { open: true, clear: true }); shed(b, G, -10.6, -106.3, .1, 19.5, 13, 4, 2.8); shed(b, G, -12.8, -130, .1, 17, 10, 4, 2.4); shed(b, G, -35.8, -98, .1, 7.5, 21, 3.4, .3, { roof: '#cfc6b8', flat: true }); shed(b, G, 18.7, -69.5, .07, 12.5, 7.5, 3.2, 2, { roof: '#8b4f42' });
  // Thickets left standing between the meadows
  for (const [a, c, r, q] of woods) for (let i = 0, n = max(3, round(r * q / 210)); i < n; i++) { const t = i * 2.4, d = Math.sqrt((i + .5) / n) * .85, x = a + cos(t) * r * d, z = c + sin(t) * q * d, k = 3.4 + rnd() * 1.8, y = G(x, z); bar(b, [x, y - .5, z], [x, y + k, z], .3, '#5c4c3c'); ellipsoid(b, [x, y + k * 1.25, z], [k, k * .85, k], ['#3f5a2e', '#48652f', '#38502c'][i % 3], 6, 4); }
  // Flock in loose groups inside the fence
  const herd = [[125, -90, 11, 15], [70, -300, 7, 12], [-62, -200, 6, 11]];
  for (const [cx, cz, n, r] of herd) for (let i = 0; i < n; i++) { const a = rnd() * 7, d = r * Math.sqrt(rnd()), x = cx + cos(a) * d * 1.3, z = cz + sin(a) * d; if (wood(x, z, 1.2)) continue;
    sheep(b, x, G(x, z) + .2, z, rnd() * 6.3, .92 + rnd() * .3, rnd() < .65, ['#d9cfb8', '#cfc3a8', '#e2dac7'][i % 3]); }
  // Signpost at the lower fork
  const s = frame(b, 27, G(27, 70) + .2, 70, .5); block(s, 0, -.5, 0, .16, 2.9, .16, '#6d543a'); block(s, .1, 1.7, .1, 1.7, .32, .06, '#c7ab7b'); block(s, -.1, 1.25, .1, 1.5, .32, .06, '#b99b6a');
  if (process.argv.includes('--sites')) console.log(JSON.stringify(sites.map(q => ({ pts: q.pts.map(p => p.map(v => +v.toFixed(1))), h: +q.h.toFixed(1) }))));
  await save(root, 'ranch-pyeongchang-daegwallyeong');
}
