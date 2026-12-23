// Busan Cinema Center: Big Roof on the Double Cone, Small Roof over the outdoor theatre.
import { createLeveled, surface, tube, lathe, ribbon, walls, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, shopfront } from './frame.mjs';

// u runs along the 161 m side of the mapped outline, w across it (0..60 Big Roof, 66..131 Small Roof).
const F = frame([-98, -24.6], [.5424, .8402], [.8402, -.5424]);
const METAL = 0xc0c0bd, STONE = 0xa9a79f, STONE2 = 0x97958e, DARK = 0x3c454d;
const sin = Math.sin, PI = Math.PI;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CONE = [94, 31];

const rim = (u, w, u0, u1, w0, w1, k = 9) => smooth(0, k, Math.min(u - u0, u1 - u, w - w0, w1 - w));
const bigTop = (u, w) => 37 + 1.5 * sin((u - 20) / 163 * PI * 1.6) - 1.2 * sin(w / 60 * PI);
const bigLow = (u, w) => {
  const wave = 29.5 + 2.2 * sin(u / 27 + w / 34) + .7 * sin(w / 11 - u / 41);
  const y = wave + (bigTop(u, w) - 1.7 - wave) * (1 - rim(u, w, 0, 161.5, 0, 60, 13));
  return y - 5 * (1 - smooth(15, 32, Math.hypot(u - CONE[0], w - CONE[1]))); // funnels down onto the cone
};
const smTop = (u, w) => 41.6 + 1.4 * sin((w - 66) / 65 * PI * 1.3 + .6) - (u - 42) * .035;
const smLow = (u, w) => {
  const wave = 34 + 2 * sin(u / 19 + w / 25) + sin(w / 12);
  return wave + (smTop(u, w) - 1.5 - wave) * (1 - rim(u, w, 42, 140, 66, 131, 11));
};

// The real Small Roof is not parallel to the Big Roof: corners read from an aerial view, 41 m of roof lean taken off.
const SR = [[46.9, 59.8], [157, 74.6], [140, 137.6], [46, 125.4]];
const small = (p, y, q) => { const s = (p - 42) / 98, t = (q - 66) / 65, m = k => (SR[0][k] * (1 - s) + SR[1][k] * s) * (1 - t) + (SR[3][k] * (1 - s) + SR[2][k] * s) * t; return F.at(m(0) + 5 * s * s * sin(PI * t), y, m(1)); };
const big = (u, y, w) => F.at(u, y, w), HOLE = 18.6;

// Night pictures of the ceiling: warm flower like patches on blue (own pattern, not the real artwork).
const BLOOMS = [[22, 14, 13], [58, 44, 15], [60, 8, 10], [140, 40, 16], [128, 10, 11], [66, 92, 14], [100, 116, 15], [124, 84, 12]];
const led = (u, w) => { if (Math.hypot(u - CONE[0], w - CONE[1]) < 17) return 0x39464e; let m = 0, c = 0; for (const [a, k, r] of BLOOMS) { const x = Math.hypot(u - a, w - k) / r + .12 * sin(8 * Math.atan2(w - k, u - a)); if (x < 1) { m = 1; c = x; } } return m ? (c < .38 ? 0x5a3a2c : c < .75 ? 0xd9813a : 0xe3b456) : sin(u * .31 + w * .17) > .35 ? 0x5b86d8 : 0x3f68c4; };

function roof({ b, d }, G, [u0, u1, w0, w1], top, low, nu, nw, hex, hole) {
  const U = t => u0 + (u1 - u0) * t, W = t => w0 + (w1 - w0) * t;
  if (!hole) surface(b, (s, t) => G(U(s), top(U(s), W(t)), W(t)), 18, 7, hex);
  else { // the round opening over the cone
    const [cu, cw] = CONE, a = cu - 22, c = cu + 22;
    for (const [p, q, n] of [[u0, a, 10], [c, u1, 5]]) surface(b, (s, t) => { const u = p + (q - p) * s, w = W(t); return G(u, top(u, w), w); }, n, 6, hex);
    const ring = (k, o) => { const t = k / 40 * 2 * PI, x = Math.cos(t), z = sin(t), m = Math.min(Math.abs(x) > 1e-6 ? 22 / Math.abs(x) : 1e9, z > 1e-6 ? (w1 - cw) / z : z < -1e-6 ? (cw - w0) / -z : 1e9), r = o ? m : HOLE; const u = cu + x * r, w = cw + z * r; return G(u, top(u, w), w); };
    for (let k = 0; k < 40; k++) b.pushQuad(0, ring(k, 0), ring(k, 1), ring(k + 1, 1), ring(k + 1, 0), hex, [0, 1, 0]);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = z < 0 ? w0 : w1, at = (u, w) => G(u, top(u, w), w), k0 = Math.atan2(e - cw, 22 * x) / (2 * PI) * 40, kk = [Math.floor(k0), Math.ceil(k0)]; b.pushTri(0, ring(kk[0], 1), at(cu + 22 * x, e), ring(kk[1], 1), hex); }
    const [cx, , cz] = F.at(cu, 0, cw); lathe(b, cx, cz, [[HOLE - .9, 37.4], [HOLE - .9, 38.9], [HOLE, 38.9], [HOLE, 37]], 0xc9c8c3, { sides: 40 });
  }
  surface(b, (s, t) => G(U(s), low(U(s), W(1 - t)), W(1 - t)), nu, nw, (s, t) => { const u = U(s), w = W(1 - t); return led(u, w); }, GLOW);
  // Deep edge clad in pale metal panels.
  const side = (f, n) => surface(b, (s, t) => { const [u, w] = f(s); return G(u, low(u, w) + (top(u, w) - low(u, w)) * t, w); }, n, 1, METAL);
  side(s => [U(s), w0], 24); side(s => [u1, W(s)], 10); side(s => [U(1 - s), w1], 24); side(s => [u0, W(1 - s)], 10);
  // Roof joints and the steel grid that carries the lights.
  for (let j = 1; j < 3; j++) { const u = U(j / 3); if (hole && Math.abs(u - CONE[0]) < 20) continue; ribbon(b, Array.from({ length: 7 }, (_, k) => G(u, top(u, W(k / 6)) + .1, W(k / 6))), .5, 0xe2dccf, { across: [1, 0, .5] }); }
  const free = (u, w) => !hole || Math.hypot(u - CONE[0], w - CONE[1]) > HOLE + 1;
  const gu = Math.round((u1 - u0) / 6), gw = Math.round((w1 - w0) / 6);
  for (let i = 1; i < gu; i++) for (let k = 0; k < 8; k++) { const u = U(i / gu), a = W(k / 8), c = W((k + 1) / 8); if (free(u, a) && free(u, c)) ribbon(d, [G(u, low(u, a) - .4, a), G(u, low(u, c) - .4, c)], .3, 0x5d6066, { across: [.84, 0, -.54] }); }
  for (let j = 1; j < gw; j++) for (let k = 0; k < 16; k++) { const w = W(j / gw), a = U(k / 16), c = U((k + 1) / 16); if (free(a, w) && free(c, w)) ribbon(d, [G(a, low(a, w) - .4, w), G(c, low(c, w) - .4, w)], .3, 0x5d6066, { across: [.54, 0, .84] }); }
}

function doubleCone(L) {
  const { b, d } = L, [cu, cw] = CONE, [cx, , cz] = F.at(cu, 0, cw);
  const R = y => y < 9 ? 10.5 - 4.2 * Math.pow(y / 9, .8) : 6.3 + 9.2 * Math.pow((y - 9) / 14.5, 1.15);
  const ys = [0, 4.5, 9, 13.5, 18, 23.5], n = 16, STEEL = 0x8b8c8b;
  lathe(b, cx, cz, [[R(0) - 1, -3], ...ys.map(y => [R(y) - .75, y]), [HOLE, 37]], 0x51697a, { sides: 32, bucket: GLASS });
  lathe(b, cx, cz, [[0, 12.2], [R(12) - .8, 12.2]], 0x3d4a52, { sides: 16, bucket: GLASS });
  lathe(b, cx, cz, [[R(0) + 1.2, -3], [R(0) + .9, 1.5], [R(0) - .9, 1.5]], 0x8d8b86, { sides: 24 });
  const P = (k, j) => { const a = (j + k * .5) / n * 2 * PI, y = k === 6 ? 36 : ys[k], r = k === 6 ? HOLE + .5 : R(y); return [cx + Math.cos(a) * r, y, cz + sin(a) * r]; };
  for (let k = 0; k < 7; k++) {
    tube(b, Array.from({ length: n }, (_, j) => P(k, j)), k === 0 || k === 5 ? .3 : .2, STEEL, { sides: 4, closed: true });
    if (k < 6) for (let j = 0; j < n; j++) for (const m of [j, j + 1]) tube(b, [P(k, m), P(k + 1, j)], k > 3 ? .3 : .18, STEEL, { sides: 3 });
  }
  // Lit cafe and restaurant floors inside.
  for (const y of [4.3, 13.3, 18]) lathe(b, cx, cz, [[R(y) - .6, y - .5], [R(y) - .6, y]], 0xdfb878, { sides: 24, bucket: GLOW });
  // Broad ramp clad in pale metal, once around the cone, then a bridge to the hill.
  const turn = 1.18 * 2 * PI, a0 = -.35, steps = 36, Q = (t, r, y = 0) => { const a = a0 + turn * t; return [cx + Math.cos(a) * r, .1 + 13.4 * t + y, cz + sin(a) * r]; };
  const sec = [[13.6, 1.1], [13.6, -.3], [14.6, -1.35], [16.6, -1.5], [18.2, -.6], [18.9, 1.2]]; // inner rail, belly, outer rail
  surface(b, (s, t) => { const x = t * 5, i = Math.min(4, Math.floor(x)), f = x - i, p = sec[i], q = sec[i + 1], y = p[1] + (q[1] - p[1]) * f; return Q(s, p[0] + (q[0] - p[0]) * f, s < .1 ? Math.max(y, y * s * 10 - .1) : y); }, steps, 5, 0xc3bfb7);
  surface(b, (s, t) => Q(s, 13.7 + 5 * (1 - t)), steps, 1, 0xa39f97);
  for (let i = 1; i < steps; i++) ribbon(d, sec.slice(2).map(([r, y]) => Q(i / steps, r + .03, y - .03)), .07, 0x8f8c86, { across: [.7, 0, .7] });
  for (let i = 2; i < 12; i++) { const t = i / 12 * .98, p = Q(t, 16, -1.4), y = p[1]; if (y > 2) tube(b, [p, [cx + (p[0] - cx) * .55, Math.max(.3, y - 4.5), cz + (p[2] - cz) * .55]], .16, STEEL, { sides: 5 }); }
  for (let i = 6; i < 36; i += 6) { const p = Q(i / 36, 18.9, 1.2), u = F.uw(p[0], p[2]); if (u[1] > 1 && u[1] < 59) tube(d, [p, [p[0], 32, p[2]]], .05, STEEL, { sides: 3 }); }
  return { end: Q(1, 16.2) };
}

/** Stone volume with leaning faceted walls, joints and slit windows. */
function rock({ b, d }, ring, y1, lean, hex, { slits = 0, seed = 1, y0 = -3, from = 9 } = {}) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
  const top = ring.map(([u, w]) => { const l = Math.hypot(u - c[0], w - c[1]); return [u + (u - c[0]) / l * lean, w + (w - c[1]) / l * lean]; });
  const y = typeof y1 === 'function' ? y1 : () => y1;
  F.prism(b, ring, y0, y1, hex, { topRing: F.flat(top), top: 0xc9c7c1 });
  const rng = i => { const v = sin(i * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v); };
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len], area = ring.reduce((s, r, k) => { const v = ring[(k + 1) % ring.length]; return s + r[0] * v[1] - v[0] * r[1]; }, 0), sg = area > 0 ? 1 : -1;
    const at = (s, h, o) => { const yy = y0 + (y(i) * (1 - s) + y(j) * s - y0) * h, k = (u, v) => u + (v - u) * h;
      const uu = k(p[0], top[i][0]) * (1 - s) + k(q[0], top[j][0]) * s, ww = k(p[1], top[i][1]) * (1 - s) + k(q[1], top[j][1]) * s; return F.at(uu + n[0] * o * sg, yy, ww + n[1] * o * sg); };
    const H = Math.max(y(i), y(j)) - y0;
    for (let h = 4.4; h < H - 2; h += 2.8) tube(d, [at(0, h / H, .02), at(1, h / H, .02)], .035, 0x7d7b75, { sides: 3 });
    for (let k = 0; k < Math.round(slits * len / 10); k++) {
      const s = .06 + .78 * rng(i * 31 + k), wd = (2 + 5 * rng(k + i * 7)) / len, h = (from + (H - from - 5) * rng(k * 3 + i)) / H, t = (.7 + .7 * rng(k * 5 + i)) / H, on = rng(k * 11 + i * 3) < .45;
      b.pushQuad(on ? GLOW : GLASS, at(s, h, .07), at(Math.min(.97, s + wd), h, .07), at(Math.min(.97, s + wd), h + t, .07), at(s, h + t, .07), on ? 0xeed9b0 : 0x3f5665);
    }
  });
}

export function cinema() {
  const L = createLeveled({ emissive: [.75, .8, .95], matte: { rough: .6, metal: .08 }, seed: 11 }), { b, d } = L;
  roof(L, big, [0, 161.5, 0, 60], bigTop, bigLow, 42, 16, 0xb7b2a6, true);
  roof(L, small, [42, 140, 66, 131], smTop, smLow, 26, 16, 0xddd3c2);
  // Glass strips let into the Big Roof, and dark solar rows on the Small Roof (plain, no letters).
  const lay = (G, top, u0, u1, w0, w1, n, hex, k) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + (k ? 1 : .86)) / n, g = (u, w) => G(u, top(u, w) + .22, w); b.pushQuad(k, g(a, w0), g(c, w0), g(c, w1), g(a, w1), hex, [0, 1, 0]); } };
  for (let i = 0; i < 10; i++) { const at = u => [F.at(u, 38.1, 57.5), F.at(u, 40.2, 60.6 + (u - 46.9) / 110 * 14.8)], [p, q] = at(64 + i * 6.9), [r, s] = at(64 + i * 6.9 + 6.6); b.pushQuad(GLASS, p, r, s, q, 0x6f8c93, [0, 1, 0]); }
  lay(big, bigTop, 115, 142, 33, 42, 5, 0x6f8c93, GLASS);
  for (let i = 0; i < 14; i++) { const w = 66 + 65 * (.07 + i / 14 * .86); lay(small, smTop, 47, 66, w, w + 2.5, 3, 0x5c5b57, 0); }
  const { end } = doubleCone(L);
  // Cinemountain: the tall stone block that carries the Small Roof on the north side.
  const mountain = [[46, 72], [73, 68], [80, 78], [80, 122], [71, 128], [46, 124]], front = [[23, 62], [46, 62], [46, 126], [23, 125]];
  rock(L, front, 28, .6, STONE, { slits: 1.4, seed: 6 }); F.prism(b, [[25.5, 64.5], [46, 64.5], [46, 123], [25.5, 122.5]], 28, 28.06, 0x9c9d9b);
  walls(F.flat(front), (e, i) => { if (i !== 1) shopfront(L, e, { s0: 1.5, s1: e.len - 1.5, y0: .1, y1: 6, bay: 3, o: .25, lit: k => k % 3 === 1, rails: 2 }); });
  rock(L, mountain, 35, 1.5, STONE, { slits: 1.5, seed: 3 });
  walls(F.flat(mountain), (e, i) => { if (i === 0 || i === 1) shopfront(L, e, { s0: 1.5, s1: e.len - 1.5, y0: .1, y1: 6, bay: 3, o: .25, lit: k => k % 3 === 1, rails: 2 }); });
  // Screen and stage of the outdoor theatre.
  F.box(b, 80.5, 87, -1, 1.2, 84, 116, 0x6d6a66);
  F.box(b, 81.6, 82.6, 4.5, 20.5, 86, 114, DARK);
  F.quad(b, [82.72, 5.2, 87], [82.72, 5.2, 113], [82.72, 19.8, 113], [82.72, 19.8, 87], 0xd2d3d0);
  // Tribune on the back of BIFF Hill, and the four storey hill building behind it.
  const rows = 17, uA = 95, rise = .82;
  for (let r = 0; r < rows; r++) {
    const u = uA + r * 1.95, y = .4 + r * rise;
    F.quad(b, [u, y - rise, 71], [u, y - rise, 127], [u, y, 127], [u, y, 71], 0x8b8a86);
    F.quad(b, [u, y, 71], [u, y, 127], [u + 1.95, y, 127], [u + 1.95, y, 71], 0x9b9a95);
    for (const [w0, w1] of [[72, 88.5], [90, 108], [109.5, 126]]) F.quad(b, [u + .55, y + .45, w0], [u + .55, y + .45, w1], [u + 1, y + .45, w1], [u + 1, y + .45, w0], 0x58636f), F.quad(d, [u + 1, y + .45, w0], [u + 1, y + .45, w1], [u + 1.1, y + .85, w1], [u + 1.1, y + .85, w0], 0x4e5964);
  }
  const uB = uA + rows * 1.95, yB = .4 + (rows - 1) * rise;
  for (const w of [70.4, 127.6]) F.prism(b, [[uA - 1, w - .4], [uB, w - .4], [uB, w + .4], [uA - 1, w + .4]], -3, i => i === 1 || i === 2 ? yB + 1.1 : 1.2, STONE2);
  const hill = [[uB, 70], [uB, 128], [141, 130], [160, 124], [164, 112], [164, 74], [160, 63], [130, 63]];
  rock(L, hill, i => [18.5, 18.5, 18.5, 17.5, 16, 16, 18, 18.5][i], .8, STONE2, { slits: 1.3, seed: 8, from: 9 });
  walls(F.flat(hill), (e, i) => { if (i >= 2 && i <= 5) for (const [y0, y1] of [[.1, 4.6], [6, 8.6]]) shopfront(L, e, { s0: 1, s1: e.len - 1, y0, y1, bay: 2.8, o: .22, lit: k => (k + i) % 4 === 0 }); });
  for (const [u, w] of [[133, 76], [133, 100], [133, 122]]) F.line(b, [[u, 17, w], [u + 1.5, Math.min(smLow(Math.min(u - 8, 130), w + 1), 36) + .8, w]], .45, METAL, { sides: 8 });
  // Entry hall under the back span: the roof is tied down here.
  const hall = [[131, 38], [157, 36], [159, 62.5], [130.5, 62.5]];
  rock(L, hall, 31, .4, STONE, { slits: 1, seed: 5 });
  walls(F.flat(hall), (e, i) => { if (i < 2 || i === 3) shopfront(L, e, { s0: 1, s1: e.len - 1, y0: .1, y1: 5.4, bay: 2.8, o: .22, lit: k => k % 3 === 0 }); });
  // Bridge from the ramp to the hill.
  const [eu, ew] = F.uw(end[0], end[2]), to = [131, 13.5, 48], dir = Math.hypot(to[0] - eu, to[2] - ew), nx = -(to[2] - ew) / dir * 1.6, nw = (to[0] - eu) / dir * 1.6;
  const br = [[eu - nx, ew - nw], [to[0] - nx, to[2] - nw], [to[0] + nx, to[2] + nw], [eu + nx, ew + nw]];
  F.prism(b, br, 12.95, 13.5, METAL, { top: 0xb3afa6, bottom: 0x8d8f90 });
  for (const [p, q] of [[br[0], br[1]], [br[3], br[2]]]) railing(b, [F.at(p[0], 13.5, p[1]), F.at(q[0], 13.5, q[1])], { gap: 2.4, bars: 2 });
  // Rows of ground lights along the free edge of the square (estimated).
  for (let u = 8; u < 84; u += 9.5) for (const w of [6, 54]) { F.box(d, u - .16, u + .16, -.1, .9, w - .16, w + .16, 0x70767a); F.box(d, u - .14, u + .14, .7, .86, w - .175, w + .175, 0xf3e2bd, GLOW); }
  const circle = Array.from({ length: 12 }, (_, i) => [CONE[0] + 11 * Math.cos(i / 6 * PI), CONE[1] + 11 * sin(i / 6 * PI)]);
  const tribune = [[111, 71], [uB, 71], [uB, 127], [111, 127]];
  return { L, coll: [[circle, 24], [mountain, 35], [front, 28], [hill, 18], [hall, 31], [tribune, 10], [[[94.5, 71], [111, 71], [111, 127], [94.5, 127]], 3]].map(([r, h]) => ({ pts: F.flat(r).map(p => p.map(v => +v.toFixed(1))), h })) };
}
