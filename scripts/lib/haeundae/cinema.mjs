// Busan Cinema Center: Big Roof on the Double Cone, Small Roof over the outdoor theatre.
import { createLeveled, surface, tube, lathe, slab, walls, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, shopfront } from './frame.mjs';

// u runs along the 161 m side of the mapped outline, w across it (0..60 Big Roof, 66..131 Small Roof).
const F = frame([-98, -24.6], [.5424, .8402], [.8402, -.5424]);
const METAL = 0xaeb4ba, SOFFIT = 0xc4c8d0, STONE = 0xa9a79f, STONE2 = 0x97958e, DARK = 0x3c454d;
const sin = Math.sin, PI = Math.PI;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CONE = [97, 27];

const rim = (u, w, u0, u1, w0, w1, k = 9) => smooth(0, k, Math.min(u - u0, u1 - u, w - w0, w1 - w));
const bigTop = (u, w) => 37 + 1.5 * sin((u - 20) / 163 * PI * 1.6) - 1.2 * sin(w / 60 * PI);
const bigLow = (u, w) => {
  const wave = 28.5 + 2.6 * sin(u / 27 + w / 34) + 1.5 * sin(w / 11 - u / 41);
  const y = wave + (bigTop(u, w) - 1.7 - wave) * (1 - rim(u, w, 0, 161.5, 0, 60, 13));
  return y - 7 * (1 - smooth(9, 27, Math.hypot(u - CONE[0], w - CONE[1]))); // funnels down onto the cone
};
const smTop = (u, w) => 41.6 + 1.4 * sin((w - 66) / 65 * PI * 1.3 + .6) - (u - 42) * .035;
const smLow = (u, w) => {
  const wave = 34 + 2 * sin(u / 19 + w / 25) + 1.1 * sin(w / 9);
  return wave + (smTop(u, w) - 1.5 - wave) * (1 - rim(u, w, 42, 140, 66, 131, 11));
};

function roof({ b, d }, [u0, u1, w0, w1], top, low, nu, nw, seed) {
  const U = t => u0 + (u1 - u0) * t, W = t => w0 + (w1 - w0) * t;
  surface(b, (s, t) => F.at(U(s), top(U(s), W(t)), W(t)), 18, 7, 0xa4aab0);
  surface(b, (s, t) => F.at(U(s), low(U(s), W(1 - t)), W(1 - t)), nu, nw, SOFFIT);
  // Folded metal edge.
  const side = (f, n) => surface(b, (s, t) => { const [u, w] = f(s); return F.at(u, low(u, w) + (top(u, w) - low(u, w)) * t, w); }, n, 1, METAL);
  side(s => [U(s), w0], 24); side(s => [u1, W(s)], 10); side(s => [U(1 - s), w1], 24); side(s => [u0, W(1 - s)], 10);
  // LED panels follow the waves. The gaps between them run as long flowing bands.
  const cu = Math.round((u1 - u0) / 4), cw = Math.round((w1 - w0) / 3.3);
  for (let j = 1; j < cw - 1; j++) for (let i = 1; i < cu - 1; i++) {
    const m = sin(i * .33 + j * .21 + seed) + sin(i * .13 - j * .47 + seed * 2);
    if (m < .05) continue;
    const a = U((i + .04) / cu), c = U((i + .96) / cu), p = W((j + .14) / cw), q = W((j + (m > .9 ? .82 : .5)) / cw);
    if (Math.hypot(a - CONE[0], p - CONE[1]) < 19) continue;
    const g = (u, w) => F.at(u, low(u, w) - .28, w);
    b.pushQuad(GLOW, g(a, p), g(c, p), g(c, q), g(a, q), m > .9 ? 0xc9d6f2 : 0xaebde6);
  }
  // Seams on the metal roof skin.
  for (let j = 1; j < 9; j++) tube(d, Array.from({ length: 10 }, (_, k) => { const u = U(k / 9), w = W(j / 9); return F.at(u, top(u, w) + .05, w); }), .09, 0x8b9197, { sides: 3 });
  // Ceiling panel joints.
  for (let i = 1; i < 14; i++) tube(d, Array.from({ length: 13 }, (_, k) => { const u = U(i / 14), w = W(k / 12); return F.at(u, low(u, w) - .06, w); }), .07, 0x8f959d, { sides: 3 });
}

function doubleCone(L) {
  const { b, d } = L, [cu, cw] = CONE, [cx, , cz] = F.at(cu, 0, cw);
  const R = y => y < 9 ? 10.5 - 4.2 * Math.pow(y / 9, .8) : 6.3 + 9.2 * Math.pow((y - 9) / 14.5, 1.15);
  const ys = [0, 4.5, 9, 13.5, 18, 23.5], n = 18;
  lathe(b, cx, cz, [[R(0) - 1, -3], ...ys.map(y => [R(y) - .75, y])], 0x51697a, { sides: 24, bucket: GLASS });
  lathe(b, cx, cz, [[R(0) + .5, -3], [R(0) + .5, .35], [R(0) - .9, .35]], 0x8d8b86, { sides: 24 });
  const P = (k, j) => { const a = (j + k * .5) / n * 2 * PI; return [cx + Math.cos(a) * R(ys[k]), ys[k], cz + sin(a) * R(ys[k])]; };
  for (let k = 0; k < ys.length; k++) {
    tube(b, Array.from({ length: n }, (_, j) => P(k, j)), k === 0 || k === 5 ? .26 : .17, 0xc3c7ca, { sides: 4, closed: true });
    if (k < ys.length - 1) for (let j = 0; j < n; j++) for (const m of [j, j + 1]) tube(b, [P(k, m), P(k + 1, j)], .16, 0xc3c7ca, { sides: 3 });
  }
  // Lit cafe and restaurant floors inside.
  for (const y of [4.3, 13.3, 18]) lathe(b, cx, cz, [[R(y) - .6, y - .5], [R(y) - .6, y]], 0xf0d9ae, { sides: 24, bucket: GLOW });
  // Ramp winding once around the cone, then a bridge to BIFF Hill.
  const turn = 1.18 * 2 * PI, a0 = -.35, steps = 32, Q = (t, r, y = 0) => { const a = a0 + turn * t; return [cx + Math.cos(a) * r, .1 + 13.4 * t + y, cz + sin(a) * r]; };
  surface(b, (s, t) => Q(s, 14.2 + 3.2 * (1 - t)), steps, 1, 0xb3afa6);
  surface(b, (s, t) => Q(s, 14.2 + 3.2 * t, -.55), steps, 1, 0x8d8f90);
  for (const r of [14.2, 17.4]) {
    surface(b, (s, t) => Q(s, r, -.55 + .6 * t), steps, 1, 0xc3c7ca);
    surface(b, (s, t) => Q(s, r, .05 + .95 * t), steps, 1, 0x7f98a4, GLASS);
    tube(b, Array.from({ length: steps + 1 }, (_, i) => Q(i / steps, r, 1.05)), .05, 0xd0d2d2, { sides: 4 });
  }
  for (let i = 1; i < 11; i++) { const t = i / 11 * .98, p = Q(t, 15.8, -.5), y = p[1]; if (y > 2) tube(b, [p, [cx + (p[0] - cx) * .55, Math.max(.3, y - 4.5), cz + (p[2] - cz) * .55]], .14, 0xc3c7ca, { sides: 5 }); }
  return { end: Q(1, 15.8) };
}

/** Stone volume with leaning faceted walls, joints and slit windows. */
function rock({ b, d }, ring, y1, lean, hex, { slits = 0, seed = 1, y0 = -3, from = 9 } = {}) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
  const top = ring.map(([u, w]) => { const l = Math.hypot(u - c[0], w - c[1]); return [u + (u - c[0]) / l * lean, w + (w - c[1]) / l * lean]; });
  const y = typeof y1 === 'function' ? y1 : () => y1;
  F.prism(b, ring, y0, y1, hex, { topRing: F.flat(top), top: 0x8c8e8c });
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
  const L = createLeveled({ emissive: [.4, .5, .95], matte: { rough: .6, metal: .08 }, seed: 11 }), { b, d } = L;
  roof(L, [0, 161.5, 0, 60], bigTop, bigLow, 40, 16, .4);
  roof(L, [42, 140, 66, 131], smTop, smLow, 26, 16, 1.7);
  const { end } = doubleCone(L);
  // Cinemountain: the tall stone block that carries the Small Roof on the north side.
  const mountain = [[44, 72], [73, 68], [80, 78], [80, 122], [71, 130], [46, 129]];
  rock(L, mountain, 35, 1.5, STONE, { slits: 1.5, seed: 3 });
  walls(F.flat(mountain), (e, i) => { if (i === 0 || i === 1 || i === 5) shopfront(L, e, { s0: 1.5, s1: e.len - 1.5, y0: .1, y1: 6, bay: 3, o: .25, lit: k => k % 3 === 1, rails: 2 }); });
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
  const hill = [[uB, 70], [uB, 128], [139.5, 128], [143.5, 114], [156, 84], [158.8, 73], [158.8, 63], [130, 63]];
  rock(L, hill, i => [18.5, 18.5, 18.5, 17.5, 16, 16, 18, 18.5][i], .8, STONE2, { slits: 1.3, seed: 8, from: 9 });
  walls(F.flat(hill), (e, i) => { if (i >= 2 && i <= 5) for (const [y0, y1] of [[.1, 4.6], [6, 8.6]]) shopfront(L, e, { s0: 1, s1: e.len - 1, y0, y1, bay: 2.8, o: .22, lit: k => (k + i) % 4 === 0 }); });
  for (const [u, w] of [[133, 76], [133, 100], [133, 122]]) F.line(b, [[u, 17, w], [u + 1.5, Math.min(smLow(Math.min(u, 138), w), 36) + .8, w]], .45, METAL, { sides: 8 });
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
  return { L, coll: [[circle, 24], [mountain, 35], [hill, 18], [hall, 31], [tribune, 10], [[[94.5, 71], [111, 71], [111, 127], [94.5, 127]], 3]].map(([r, h]) => ({ pts: F.flat(r).map(p => p.map(v => +v.toFixed(1))), h })) };
}
