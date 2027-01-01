// Block building parts for buildings whose outline was read off aerial views. World axes, x east, z south.
import { slab, walls, edge, ringArea, tube, addBox, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, grow, parapet, circle, facet } from '../ulsan/shared.mjs';
export { ringWall, prism, grow, parapet, circle, facet, slab, walls, edge, ringArea, tube, addBox, ribbon, GLASS, GLOW };

/** Reader for points on a square aerial crop: px size s for 2 * half metres, centre on the model origin minus [dx, dz]. */
export const reader = (s, half, dx = 0, dz = 0) => (x, y) => [(x - s / 2) * 2 * half / s - dx, (y - s / 2) * 2 * half / s - dz];
/** Small steady noise in 0..1. */
export const noise = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
export const shade = (hex, k) => [16, 8, 0].reduce((s, n) => s + (Math.max(0, Math.min(255, Math.round((hex >> n & 255) * k))) << n), 0);
/** Local frame: u along, v across, turned by a (radians, from +x toward +z). */
export const frame = (cx, cz, a) => { const c = Math.cos(a), s = Math.sin(a); return (u, v) => [cx + c * u - s * v, cz + s * u + c * v]; };
export const rect = (F, u0, u1, v0, v1) => [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];

/** Panel wall: slightly uneven panels, joints up close, dirt band at the foot. */
export function panels({ b, d }, e, y0, y1, { hex = 0xc4bfb4, w = 6, h = 4, joint = 0x96917f, foot = true, s0 = 0, s1 = e.len, o = 0 } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), dw = (s1 - s0) / n, dh = (y1 - y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) e.quad(b, s0 + i * dw, s0 + (i + 1) * dw, y0 + j * dh, y0 + (j + 1) * dh, o, shade(hex, .955 + noise(i, j, e.len + y0) * .06));
  const at = (s, y) => e.p(s, y, o + .015);
  for (let i = 1; i < n * 2; i++) ribbon(d, [at(s0 + i * dw / 2, y0), at(s0 + i * dw / 2, y1)], .035, joint, { across: [e.dx, 0, e.dz] });
  for (let j = 1; j < m * 2; j++) ribbon(d, [at(s0, y0 + j * dh / 2), at(s1, y0 + j * dh / 2)], .035, joint);
  if (foot) e.quad(b, s0, s1, y0, y0 + .5, o + .03, shade(hex, .68));
}

/** Curtain wall: glass, floor bands with a real ledge, piers, some lit panes, mullions up close. */
export function curtain({ b, d }, e, y0, y1, { floors = 1, bay = 4, band = .8, pier = .4, out = .25, hex = 0xcfcdc6, pierHex = hex, glass = 0x4c6a7a, lit = .1, warm = 0xb9b39c, fine = 2, s0 = 0, s1 = e.len, top = band, foot = band } = {}) {
  const h = (y1 - y0) / floors, n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(b, s0, s1, y0, y1, 0, glass, GLASS);
  if (band) for (let f = 0; f <= floors; f++) {
    const y = y0 + f * h, a = f ? y - (f === floors ? top : band / 2) : y, c = f === floors ? y : f ? y + band / 2 : y + foot;
    e.quad(b, s0, s1, a, c, out * .6, hex); b.pushQuad(0, e.p(s0, c, 0), e.p(s0, c, out * .6), e.p(s1, c, out * .6), e.p(s1, c, 0), shade(hex, 1.02), [0, 1, 0]);
    if (f) b.pushQuad(0, e.p(s0, a, 0), e.p(s0, a, out * .6), e.p(s1, a, out * .6), e.p(s1, a, 0), shade(hex, .8), [0, -1, 0]);
  }
  if (pier) for (let k = 0; k <= n; k++) { const s = Math.min(s1 - pier / 2, Math.max(s0 + pier / 2, s0 + k * w)); e.bar(b, s - pier / 2, s + pier / 2, y0, y1, 0, out, pierHex); }
  for (let f = 0; f < floors; f++) {
    const a = y0 + f * h + (f ? band / 2 : foot), c = y0 + (f + 1) * h - (f === floors - 1 ? top : band / 2);
    for (let k = 0; k < n; k++) if (noise(k, f, e.len) < lit) e.quad(b, s0 + k * w + pier / 2 + .06, s0 + (k + 1) * w - pier / 2 - .06, a + .06, c - .06, .03, warm, GLOW);
    e.quad(d, s0, s1, a + (c - a) * .32 - .03, a + (c - a) * .32 + .03, .06, 0xb2b8ba);
  }
  for (let k = 0; k < n; k++) for (let m = 1; m < fine; m++) { const s = s0 + (k + m / fine) * w; e.quad(d, s - .035, s + .035, y0, y1, .07, 0xb2b8ba); }
}

/** Wall with rows of separate windows, each with sill and dark reveal. rows = [[y0, y1], ...] */
export function punched({ b, d }, e, y0, y1, rows, { hex = 0xc4bfb4, bay = 3.6, win = 1.8, glass = 0x48616f, lit = .1, warm = 0xb9b39c, s0 = 0, s1 = e.len, w = 7, h = 4 } = {}) {
  panels({ b, d }, e, y0, y1, { hex, s0, s1, w, h });
  const n = Math.max(1, Math.round((s1 - s0) / bay)), k = (s1 - s0) / n;
  for (const [i, [a, c]] of rows.entries()) for (let j = 0; j < n; j++) {
    const s = s0 + (j + .5) * k - win / 2, on = noise(j, i, e.len * 3) < lit;
    e.quad(b, s, s + win, a, c, .035, on ? warm : glass, on ? GLOW : GLASS); e.bar(b, s - .1, s + win + .1, a - .14, a, 0, .16, shade(hex, .86));
    for (const [q0, q1, r0, r1] of [[s - .08, s, a, c], [s + win, s + win + .08, a, c], [s - .08, s + win + .08, c, c + .08]]) e.quad(d, q0, q1, r0, r1, .08, 0xa8adae);
    e.quad(d, s + win / 2 - .03, s + win / 2 + .03, a, c, .06, 0xa8adae); if (c - a > 1.8) e.quad(d, s, s + win, a + .6, a + .66, .06, 0xa8adae);
  }
}

/** Flat roof tray with parapet, sheet joints and a drain gutter up close. */
export function roof(L, ring, y, { h = 1, w = .35, cap = 0xc9c7c0, hex = 0xb9b8b1 } = {}) { parapet(L.b, ring, y, h, w, cap, hex); }

/** Air handling box on the roof with louvres and feet. F is a frame. */
export function plant({ b, d }, F, u, v, w, l, y, h, hex = 0xb3b5b2) {
  const r = rect(F, u - w / 2, u + w / 2, v - l / 2, v + l / 2);
  prism(b, r, y + .25, y + h, hex); walls(r, e => { for (let k = .45; k < h - .25; k += .22) e.quad(d, .15, e.len - .15, y + k, y + k + .1, .02, shade(hex, .66)); });
}
/** Solar rows on a frame, tilted a little to the south side v+. */
export function solar({ b, d }, F, u0, u1, v0, v1, y, rows, hex = 0x3a4757) {
  const s = (v1 - v0) / rows;
  for (let i = 0; i < rows; i++) {
    const a = v0 + i * s, c = a + s * .78, p = (u, v, t) => { const [x, z] = F(u, v); return [x, t, z]; };
    b.pushQuad(0, p(u0, a, y + .75), p(u1, a, y + .75), p(u1, c, y + .3), p(u0, c, y + .3), hex, [0, 1, 0]);
    for (let u = u0 + 2; u < u1; u += 2) ribbon(d, [p(u, a, y + .77), p(u, c, y + .32)], .06, 0x8f979d, { across: [F(1, 0)[0] - F(0, 0)[0], 0, F(1, 0)[1] - F(0, 0)[1]] });
  }
}
