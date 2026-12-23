// Four wind turbines, the gravel service track and the summit stone on the Seonjaryeong ridge.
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
  const LIFT = 45, BASE = 1147.32, G = ground(37.7225, 128.7455, 330, BASE), root = painted(17, [.8, .12, .06]), b = frame(root, 0, LIFT, 0), rnd = mulberry32(5);

  const T = [[-40, -250, .1], [-130, -90, .75], [72, 85, .4], [40, 250, 1.02]];
  const track = [[-60, -300], [-52, -245], [-100, -170], [-118, -92], [-70, -20], [0, 30], [58, 78], [62, 150], [30, 200], [30, 252], [10, 300]], line = along(track, 9);
  const near = (x, z) => min(...line.map(p => hypot(p[0] - x, p[1] - z)));
  const base = hexToLinear('#86934f'), dry = hexToLinear('#a99e63');
  drape(b, G, (x, z) => abs(z) < 285 && near(x, z) < 46, (x, z) => { const a = .5 + .5 * sin(x * .04 + 2 * sin(z * .031)), k = .88 + rnd() * .24; return base.map((v, i) => (v * (1 - .5 * a) + dry[i] * .5 * a) * k); });
  path3(b, G, line.filter(p => abs(p[1]) < 286), 4.2, '#a79b86');
  for (const [x, z, ph] of T) turbine(frame(b, x, max(G(x, z), G(x + 5, z), G(x - 5, z), G(x, z + 5), G(x, z - 5)) + .25, z), -PI / 2, ph);
  // Summit stone on its plinth, with plain carved strokes only
  const s = frame(b, -72, G(-72, -48) + .2, -48, -2.2); block(s, 0, -2, 0, 3.6, 2.5, 2.4, '#8d897e'); block(s, 0, .5, 0, 2.9, .35, 1.8, '#a19c90');
  const rock = [[.85, 1.15, .62], [2, 1.22, .66], [3.6, 1.05, .56], [4.9, .74, .4], [5.5, .34, .2], [5.6, .02, .02]]; lathe(s, 0, 0, rock, '#a7a59a', 9, { smooth: false, off: .2 });
  for (let i = 0; i < 3; i++) { const y = 4.1 - i * .95; for (const [x, dy, w, h] of [[0, 0, .5, .07], [0, .25, .4, .06], [0, -.22, .52, .07], [0, 0, .07, .56]]) block(s, x, y + dy, .47 + i * .055, w, h, .1, '#3d3f3c'); }
  await save(root, 'pyeongchang-seonjaryeong-wind');
}
