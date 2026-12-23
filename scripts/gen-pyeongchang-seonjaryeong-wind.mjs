// Three wind turbines on their meadow, the service track and the summit stone on the Seonjaryeong ridge.
// node scripts/gen-pyeongchang-seonjaryeong-wind.mjs && node scripts/regional-landmarks/gangwon/finish.mjs pyeongchang-seonjaryeong-wind
import { hexToLinear, mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, save, isMain } from './gen-pyeongchang-woljeongsa-pagoda.mjs';
import { ground, drape, along, path3 } from './gen-ranch-pyeongchang-daegwallyeong.mjs';

const { PI, cos, sin, min, max, abs, hypot } = Math;
const HUB = 60, R = 40; // 80 m rotor; the hub height is an estimate
const WHITE = '#dfe2e2';

function blade(b) { // root at y = 0, tip at y = R - 1.4, thickness along z
  const S = [[0, 1.0, 1.0, 0], [2, 1.05, 1.0, 0], [5, 2.3, .8, .32], [8.5, 3.3, .55, .25], [14, 2.75, .4, .16], [21, 2.0, .28, .09], [29, 1.35, .17, .03], [36, .75, .09, 0], [38.2, .3, .04, -.02], [38.6, .06, .02, -.02]];
  const P = [], N = [], C = [], I = [], n = 8;
  S.forEach(([y, c, t, tw], j) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, u = cos(a) * c / 2 + (j > 1 ? c * .2 : 0), v = sin(a) * t / 2 * (j > 1 ? 1 - .35 * cos(a + PI) * -1 : 1);
    P.push([u * cos(tw) - v * sin(tw), y, u * sin(tw) + v * cos(tw)]); const nx = cos(a) / c, nz = sin(a) / t, l = hypot(nx, nz); N.push([(nx * cos(tw) - nz * sin(tw)) / l, 0, (nx * sin(tw) + nz * cos(tw)) / l]); C.push(hexToLinear(WHITE).map(q => q * (.93 + .05 * (j % 2)))); }
    if (j) for (let i = 0; i < n; i++) { const q = (i + 1) % n, d = (j - 1) * n, e = j * n; I.push(d + q, d + i, e + i, d + q, e + i, e + q); } });
  b.pushIndexedMesh(0, P, N, C, I);
}

function turbine(b, yaw, phase) { // rotor faces +z
  const t = frame(b, 0, 0, 0, yaw);
  lathe(b, 0, 0, [[-5, 7.2], [.35, 7.2], [.36, 2.4]], '#a9a69c', 20, { smooth: false });
  lathe(b, 0, 0, [[.3, 2.35], [.75, 2.35], [.76, 2.0]], '#c4c2ba', 20, { smooth: false });
  const rad = h => 2 - .85 * h / (HUB - 1.6);
  for (let k = 0; k < 3; k++) { const y0 = .7 + k * (HUB - 2.4) / 3, y1 = y0 + (HUB - 2.4) / 3; lathe(b, 0, 0, [[y0, rad(y0)], [y1, rad(y1)]], WHITE, 20); if (k) lathe(b, 0, 0, [[y0 - .12, rad(y0) + .035], [y0 + .12, rad(y0) + .035]], '#b9bdbd', 20); }
  // Door, steps and transformer kiosk
  const z = rad(2) - .02; block(t, 0, 1.55, z, 1.05, 2.25, .16, '#7f8a8c'); block(t, 0, 1.62, z + .03, .85, 2.05, .16, '#aeb6b6'); block(t, .3, 2.6, z + .13, .08, .22, .05, '#3d4244');
  for (let i = 0; i < 6; i++) block(t, 0, .3 + i * .2, z + 1.9 - i * .28, 1.2, .06, .3, '#7d8485', 0, { bottom: true });
  block(t, 0, 1.45, z + .3, 1.3, .07, .7, '#7d8485', 0, { bottom: true });
  for (const s of [1, -1]) { bar(t, [s * .62, 1.3, z + 1.95], [s * .62, 2.5, z + .3], .035, '#6a7071'); bar(t, [s * .62, .3, z + 1.95], [s * .62, 1.3, z + 1.95], .035, '#6a7071'); bar(t, [s * .62, .3, z + 1.85], [s * .62, 1.45, z + .3], .05, '#6a7071'); }
  block(t, 5.4, -1, 1, 2.6, 3.2, 2.2, '#8fa08c'); block(t, 5.4, 2.2, 1, 2.8, .16, 2.4, '#6f7f6d'); for (let i = 0; i < 5; i++) block(t, 5.4, .8 + i * .22, 2.1, 1.6, .06, .06, '#63715f');
  // Nacelle, cooler, weather mast and aviation light
  const n = frame(t, 0, HUB, 0); lathe(n, 0, 0, [[-2.2, 1.18], [-1.4, 1.42]], '#c9cdcd', 16);
  const sec = [[-7.4, 1.25, 1.2, -.05], [-6.8, 1.6, 1.62, 0], [-1, 1.72, 1.75, .05], [2.1, 1.62, 1.62, 0], [2.6, 1.3, 1.3, 0]], pt = ([z0, w, h, y], i) => { const a = (i + .5) / 12 * 2 * PI, c = cos(a), s = sin(a), k = 1 / Math.pow(abs(c) ** 5 + abs(s) ** 5, .2); return [c * k * w, y + s * k * h, z0]; };
  for (let j = 1; j < sec.length; j++) for (let i = 0; i < 12; i++) n.pushQuad(0, pt(sec[j - 1], i), pt(sec[j - 1], i + 1), pt(sec[j], i + 1), pt(sec[j], i), WHITE);
  for (let i = 0; i < 12; i++) { n.pushTri(0, pt(sec[0], i + 1), pt(sec[0], i), [0, 0, -7.45], '#c3c8c8'); n.pushTri(0, pt(sec[4], i), pt(sec[4], i + 1), [0, 0, 2.62], '#aab0b0'); }
  block(n, 0, 1.6, -5.6, 2.2, .7, 1.4, '#b4baba'); for (const s of [1, -1]) { bar(n, [s * .8, 1.6, -7], [s * .8, 3.1, -7], .04, '#7e8586'); block(n, s * .8, 3.1, -7, .4, .1, .1, '#7e8586'); }
  lathe(n, 0, -3.4, [[1.6, .22], [1.78, .22], [1.8, .1]], '#6e7475', 8); lathe(n, 0, -3.4, [[1.8, .17], [2.05, .17], [2.15, .02]], '#c8402c', 8, { bk: 2 });
  // Hub and blades, with the slight upward tilt of the shaft left out
  const hub = frame(n, 0, 0, 3.9), ring = [[-1.3, 1.3], [-.4, 1.5], [.6, 1.38], [1.4, .95], [1.95, .4], [2.05, .01]];
  const H = (r, i) => { const a = i / 16 * 2 * PI; return [cos(a) * r[1], sin(a) * r[1], r[0]]; }; for (let j = 1; j < ring.length; j++) for (let i = 0; i < 16; i++) hub.pushQuad(0, H(ring[j - 1], i), H(ring[j - 1], i + 1), H(ring[j], i + 1), H(ring[j], i), WHITE);
  for (let k = 0; k < 3; k++) { const a = phase + k * 2 * PI / 3, c = cos(a), s = sin(a), T = p => [p[0] * c - (p[1] + 1.4) * s, p[0] * s + (p[1] + 1.4) * c, p[2]], Q = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
    blade({ pushIndexedMesh: (bk, P, N, C, I) => hub.pushIndexedMesh(bk, P.map(T), N.map(Q), C, I) }); }
}

if (isMain(import.meta.url)) {
  const LIFT = 45, BASE = 1147.32, G = ground(37.7225, 128.7455, 520, BASE), root = painted(17, [.8, .12, .06]), b = frame(root, 0, LIFT, 0), rnd = mulberry32(5);

  // Standing points of three real machines south of the summit, read from satellite pictures
  const T = [[20, 226.5, .1], [-60.5, 424, .75], [-307, 317, .4]];
  const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, d] = P[i], [u, v] = P[j]; if ((d > z) !== (v > z) && x < (u - a) * (z - d) / (v - d) + a) c = !c; } return c; };
  const meadow = [[78, 97], [68, 180], [58, 240], [36, 316], [18, 370], [-15, 440], [-52, 447], [-108, 388], [-112, 320], [-128, 262], [-118, 216], [-80, 208], [-28, 214], [-24, 160], [8, 108]];
  const base = hexToLinear('#8c8f55'), dry = hexToLinear('#b39e70');
  drape(b, G, (x, z) => inside(meadow, x, z), (x, z) => { const a = .5 + .5 * sin(x * .06 + 2 * sin(z * .02)), k = .88 + rnd() * .24; return base.map((v, i) => (v * (1 - .7 * a) + dry[i] * .7 * a) * k); });
  // Service track down from the western road to the first machine, and the trodden path up to the summit
  path3(b, G, along([[-255, 178], [-200, 168], [-150, 180], [-122, 166], [-95, 164], [-52, 164], [-34, 178], [-28, 208], [8, 226]], 9), 4, '#b3a68e');
  path3(b, G, along([[-36, 14], [-34, 32], [-18, 46], [8, 66], [36, 92], [54, 112]], 7), 1.6, '#a8977c');
  for (const [x, z, ph] of T) turbine(frame(b, x, max(G(x, z), G(x + 5, z), G(x - 5, z), G(x, z + 5), G(x, z - 5)) + .25, z), -PI / 2, ph);
  // Summit clearing: flat stone paving with a kerb around the tall stone, the smaller round topped stone beside it
  const sx = -36, sz = 3, gy = max(...[[0, 0], [6, 0], [-6, 0], [0, 8], [0, -8]].map(([u, v]) => G(sx + u, sz + v))) + .12, stone = ['#c3bba9', '#b2a995', '#a59c88', '#cbc4b4'];
  const s = frame(b, sx, gy, sz, .1);
  for (let i = -4; i < 4; i++) for (let j = -5; j < 8; j++) { const w = (u, v) => [u * 1.6 + .32 * sin(u * 5.1 + v * 3.3), .02 * sin(u * 3 + v * 7), v * 1.5 + .3 * sin(u * 2.7 + v * 4.9)], q = [w(i, j + 1), w(i + 1, j + 1), w(i + 1, j), w(i, j)]; const m = [0, 2].map(k => (q[0][k] + q[2][k]) / 2); s.pushQuad(0, ...q.map(p => [m[0] + (p[0] - m[0]) * .94, p[1], m[1] + (p[2] - m[1]) * .94]), stone[(i * 3 + j * 5 + 60) % 4]); }
  block(s, 0, -3, 2.2, 13, 2.96, 20, '#8f8468');
  for (const [x, z, w, d] of [[0, 2.7, 5.4, .4], [0, -2.7, 5.4, .4], [2.7, 0, .4, 5], [-2.7, 0, .4, 5]]) block(s, x, 0, z, w, .3, d, '#b9b3a5');
  lathe(s, 0, 0, [[-.2, 1.75, 1.2], [.5, 1.7, 1.15], [1, 1.45, .95], [1.15, 1, .6]], '#cfcabd', 9, { smooth: false, off: .2 });
  lathe(s, 0, 0, [[1.05, .82, .4], [2.4, .88, .42], [3.3, .78, .4], [4.4, .84, .4], [5.4, .72, .36], [5.9, .4, .25], [6, .02, .02]], '#d9d5ca', 9, { smooth: false, off: .35 });
  for (let i = 0; i < 6; i++) { const y = 5 - i * .62; for (const [x, dy, w, h] of [[-.06, 0, .3, .05], [-.06, .16, .26, .05], [-.06, -.16, .34, .05], [.17, 0, .05, .4]]) block(s, x, y + dy, .42, w, h, .06, '#3d3f3c'); }
  lathe(s, 5, 1.4, [[-.2, .7, .3], [1.6, .72, .3], [2.2, .55, .25], [2.4, .05, .05]], '#c4c0b4', 8, { smooth: false }); for (let i = 0; i < 3; i++) block(s, 5, 1.7 - i * .5, 1.66, .3, .06, .1, '#3d3f3c');
  for (const [x, w] of [[-4.6, 2.1], [-7, 1.5]]) { for (const q of [-1, 1]) block(s, x + q * w / 2, -1, -4, .12, 3, .12, '#6d4a30'); block(s, x, .75, -4, w, 1.15, .1, '#7f5a3c', 0, { bottom: true }); s.pushQuad(0, [x - w * .42, .85, -3.93], [x + w * .42, .85, -3.93], [x + w * .42, 1.8, -3.93], [x - w * .42, 1.8, -3.93], '#cfd2c6'); }
  await save(root, 'pyeongchang-seonjaryeong-wind');
}
