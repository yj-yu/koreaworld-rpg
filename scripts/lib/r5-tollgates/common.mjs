// Shared parts of the five toll plazas. Built in a local frame: x across the
// lanes, z along the road. finish() turns the frame to true east and south.
import { addBox, ribbon, surface, slab, lathe, GLOW } from '../leveled-kit.mjs';

export const C = { concrete: 0xb4b3ac, pave: 0x8f8f8a, white: 0xd8d6d0, panel: 0xc9ccca, blue: 0x3f6d99, yellow: 0xcfa632, dark: 0x3a3f43, glass: 0x4b6272, lamp: 0xf3ead2, steel: 0x9aa1a4 };

/** Ground rows: heights at z = -10, 0, 10 for x = -60..60 in 10 m steps (m above sea). */
export function ground(rows, base) {
  return (x, z) => {
    const u = Math.max(0, Math.min(11.999, (x + 60) / 10)), i = Math.floor(u), f = u - i;
    const w = Math.max(0, Math.min(1.999, (z + 10) / 10)), j = Math.floor(w), g = w - j;
    const at = r => rows[r][i] * (1 - f) + rows[r][i + 1] * f;
    return at(j) * (1 - g) + at(j + 1) * g - base;
  };
}

/** Concrete lane strip that follows the ground, only between the mapped roads. */
export function paving({ b, d }, gy, x0, x1, half = 13) {
  const n = Math.max(1, Math.round((x1 - x0) / 7));
  surface(b, (u, v) => { const x = x0 + (x1 - x0) * u, z = half - 2 * half * v; return [x, gy(x, z) + .1, z]; }, n, 2, C.pave);
  for (const z of [-half, half]) for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n;
    b.pushQuad(0, [a, gy(a, z) - .7, z], [c, gy(c, z) - .7, z], [c, gy(c, z) + .1, z], [a, gy(a, z) + .1, z], C.concrete, [0, 0, Math.sign(z)]);
  }
}

/** One toll island: kerb, striped nose, posts and booth. `cols` holds the column places. */
export function island({ b, d }, gy, x, { half = 7.5, w = 1.0, booth = true, cols = [], top = 7, colHex = C.white, colR = .24, round = false, bz = 0, wall = C.white, roof = C.panel, closed = false, lit = false } = {}) {
  const h = w / 2, zs = [-half, 0, half], y = z => gy(x, z) + .3;
  for (let i = 0; i < 2; i++) {
    const p = zs[i], q = zs[i + 1];
    b.pushQuad(0, [x - h, y(p), p], [x - h, y(q), q], [x + h, y(q), q], [x + h, y(p), p], C.concrete, [0, 1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, [x + s * h, y(p) - 1.5, p], [x + s * h, y(p), p], [x + s * h, y(q), q], [x + s * h, y(q) - 1.5, q], C.concrete, [s, 0, 0]);
  }
  for (const s of [-1, 1]) {
    // Crash block with slanted yellow and black bands.
    const z0 = s * (half - .02), z1 = s * (half - 1.5), g = y(s * half);
    addBox(b, x - h * .84, x + h * .84, g - 1.8, g + .85, Math.min(z0, z1), Math.max(z0, z1), C.yellow);
    const f = z0 + s * .025;
    for (let k = 0; k < 3; k++) { const t = g + .02 + k * .28; b.pushQuad(0, [x - h * .84, t, f], [x + h * .84, t + .12, f], [x + h * .84, t + .26, f], [x - h * .84, t + .14, f], C.dark, [0, 0, s]); }
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const a = s * (half - .2 - k * .45); d.pushQuad(0, [x + e * (h * .84 + .02), g, a], [x + e * (h * .84 + .02), g + .84, a - s * .2], [x + e * (h * .84 + .02), g + .84, a - s * .4], [x + e * (h * .84 + .02), g, a - s * .2], C.dark, [e, 0, 0]); }
    // Hoop guard and a slim card or antenna post.
    const hz = s * (half - 2.1), hy = y(hz);
    ribbon(d, [[x - .34, hy, hz], [x - .34, hy + .9, hz], [x + .34, hy + .9, hz], [x + .34, hy, hz]], .07, C.yellow, { across: [0, 0, 1] });
  }
  if (booth) {
    const g = y(bz) - .1, k = h * .88, L = 1.45;
    addBox(b, x - k, x + k, g, g + 1.05, bz - L, bz + L, wall);
    addBox(b, x - k + .05, x + k - .05, g + 1.05, g + 2.25, bz - L + .05, bz + L - .05, C.glass, 0, { top: false });
    addBox(b, x - k - .14, x + k + .14, g + 2.25, g + 2.5, bz - L - .2, bz + L + .2, roof, 0, { bottom: true });
    for (const e of [-1, 1]) for (const c of [-L + .06, -.4, .45, L - .06]) addBox(d, x + e * k - .04, x + e * k + .04, g + 1.05, g + 2.25, bz + c - .04, bz + c + .04, wall, 0, { top: false });
    for (const e of [-1, 1]) {
      addBox(d, x + e * k - .05, x + e * k + .05, g + .92, g + 1.0, bz - .5, bz + .5, C.steel);
      d.pushQuad(0, [x + e * (k + .015), g + .3, bz - L], [x + e * (k + .015), g + .3, bz + L], [x + e * (k + .015), g + .5, bz + L], [x + e * (k + .015), g + .5, bz - L], C.blue, [e, 0, 0]);
    }
    if (lit) for (const e of [-1, 1]) b.pushQuad(GLOW, [x - k + .14, g + 1.15, bz + e * (L - .03)], [x + k - .14, g + 1.15, bz + e * (L - .03)], [x + k - .14, g + 2.15, bz + e * (L - .03)], [x - k + .14, g + 2.15, bz + e * (L - .03)], 0x8b9a9c, [0, 0, e]);
    // Card machine beside the booth.
    addBox(d, x - .2, x + .2, y(bz + 2.6), y(bz + 2.6) + 1.45, bz + 2.4, bz + 2.85, C.steel);
    addBox(d, x - .24, x + .24, y(bz - 2.6), y(bz - 2.6) + 1.2, bz - 2.8, bz - 2.45, C.panel);
  }
  if (closed) for (const s of [-1, 1]) { // Raised barrier arm on its box.
    const z = s * 3.4, g = y(z);
    addBox(d, x - .16, x + .16, g, g + 1, z - .16, z + .16, C.yellow);
  }
  for (const z of cols) {
    const g = y(z) - .1;
    if (round) { lathe(b, x, z, [[colR, g], [colR * .94, top]], colHex, { sides: 8 }); lathe(b, x, z, [[colR * 1.6, g - .05], [colR * 1.35, g + .3], [0, g + .3]], C.concrete, { sides: 8 }); }
    else { addBox(b, x - colR, x + colR, g, top, z - colR, z + colR, colHex, 0, { top: false }); addBox(d, x - colR - .06, x + colR + .06, g, g + 1.1, z - colR - .06, z + colR + .06, C.yellow); }
  }
}

// Strokes of the letters used on the name boards, in a unit cell (x right, y up).
const S = {
  부: [[.2, .95, .2, .55], [.8, .95, .8, .55], [.2, .76, .8, .76], [.2, .55, .8, .55], [.05, .36, .95, .36], [.5, .36, .5, .02]],
  산: [[.32, .95, .08, .5], [.3, .78, .56, .5], [.76, .98, .76, .36], [.76, .68, .97, .68], [.2, .32, .2, .06], [.2, .06, .85, .06]],
  울: ['o.5,.84,.17,.13', [.05, .58, .95, .58], [.5, .58, .5, .44], [.2, .38, .8, .38], [.8, .38, .8, .21], [.8, .21, .2, .21], [.2, .21, .2, .04], [.2, .04, .85, .04]],
  경: [[.1, .9, .52, .9], [.52, .9, .14, .45], [.82, .98, .82, .4], [.55, .8, .82, .8], [.52, .6, .82, .6], 'o.55,.18,.28,.15'],
  주: [[.15, .94, .85, .94], [.5, .94, .16, .58], [.5, .8, .84, .58], [.05, .4, .95, .4], [.5, .4, .5, .02]],
  서: [[.35, .9, .06, .15], [.28, .62, .58, .15], [.84, .98, .84, .02], [.58, .58, .84, .58]],
  안: ['o.32,.72,.24,.21', [.76, .98, .76, .36], [.76, .68, .97, .68], [.2, .32, .2, .06], [.2, .06, .85, .06]],
  동: [[.2, .95, .82, .95], [.2, .95, .2, .68], [.2, .68, .82, .68], [.5, .66, .5, .48], [.05, .46, .95, .46], 'o.5,.17,.27,.15'],
  북: [[.2, .97, .2, .66], [.8, .97, .8, .66], [.2, .82, .8, .82], [.2, .66, .8, .66], [.05, .5, .95, .5], [.5, .5, .5, .34], [.18, .3, .82, .3], [.82, .3, .82, .02]],
  대: [[.08, .85, .46, .85], [.08, .85, .08, .22], [.08, .22, .5, .22], [.64, .96, .64, .04], [.9, .98, .9, .02], [.64, .52, .9, .52]],
  구: [[.2, .92, .8, .92], [.8, .92, .74, .52], [.05, .38, .95, .38], [.5, .38, .5, .02]],
};
/** Letters on a plane z = const that faces `s` (+1 or -1). */
export function letters(b, text, cx, y, z, size, s, hex, { gap = .22, t = .11, bucket = 0 } = {}) {
  const n = text.length, W = n * size + (n - 1) * gap * size;
  [...text].forEach((ch, i) => {
    const o = -W / 2 + i * size * (1 + gap), P = (u, v) => [cx + s * (o + u * size), y + v * size, z];
    const bar = (x0, y0, x1, y1) => {
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, k = t / 2;
      const a = [x0 - ux * k, y0 - uy * k], c = [x1 + ux * k, y1 + uy * k], nx = -uy * k, ny = ux * k;
      b.pushQuad(bucket, P(a[0] - nx, a[1] - ny), P(c[0] - nx, c[1] - ny), P(c[0] + nx, c[1] + ny), P(a[0] + nx, a[1] + ny), hex, [0, 0, s]);
    };
    for (const k of S[ch]) {
      if (typeof k !== 'string') { bar(...k); continue; }
      const [ox, oy, rx, ry] = k.slice(1).split(',').map(Number), m = 10;
      for (let j = 0; j < m; j++) {
        const e = [j, j + 1].map(q => [Math.cos(q / m * Math.PI * 2), Math.sin(q / m * Math.PI * 2)]), h = t / 2;
        b.pushQuad(bucket, P(ox + e[0][0] * (rx - h), oy + e[0][1] * (ry - h)), P(ox + e[0][0] * (rx + h), oy + e[0][1] * (ry + h)), P(ox + e[1][0] * (rx + h), oy + e[1][1] * (ry + h)), P(ox + e[1][0] * (rx - h), oy + e[1][1] * (ry - h)), hex, [0, 0, s]);
      }
    }
  });
}

/** Signal box over a lane: dark case, one lit mark on each side. */
export function signal({ b, d }, x, y, z, s, { w = 1.5, h = .55, open = true } = {}) {
  addBox(b, x - w / 2, x + w / 2, y, y + h, Math.min(z, z - s * .18), Math.max(z, z - s * .18), C.dark, 0, { bottom: true });
  const f = z + s * .02, m = y + h / 2, q = (a, c) => b.pushQuad(GLOW, [x + a[0], m + a[1], f], [x + a[2], m + a[3], f], [x + c[0], m + c[1], f], [x + c[2], m + c[3], f], 0x9fd8a8, [0, 0, s]);
  if (open) q([-.05, .2, .05, .2], [.05, -.2, -.05, -.2]);
  else for (const k of [-1, 1]) q([-.2 * k, .16, -.12 * k, .2], [.2 * k, -.16, .12 * k, -.2]);
  if (open) q([-.2, -.02, 0, -.2], [.2, -.02, 0, -.1]);
}

/** Row of ceiling lamps. */
export function lamps(b, xs, y, zs, { w = 1.4, l = .24 } = {}) {
  for (const x of xs) for (const z of zs) b.pushQuad(GLOW, [x - w / 2, y, z - l / 2], [x + w / 2, y, z - l / 2], [x + w / 2, y, z + l / 2], [x - w / 2, y, z + l / 2], C.lamp, [0, -1, 0]);
}

/** Turn the finished parts from the lane frame to east and south. */
export function finish(L, a) {
  const c = Math.cos(a), s = Math.sin(a);
  for (const k of [L.b, L.d]) for (const m of k.buckets) for (const arr of [m.pos, m.norm]) for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i], z = arr[i + 2]; arr[i] = x * c + z * s; arr[i + 2] = -x * s + z * c;
  }
  return L;
}
export { addBox, ribbon, surface, slab, lathe, GLOW };
