// Tiled roof and rail helpers, taken from scripts/lib/east-sea/giwa.mjs (this repository), with rafter end and verge colours.
import { surface, addBox, addPolyFrustum } from '../leveled-kit.mjs';

const lerp = (a, b, t) => a + (b - a) * t;

/** Raised ridge of stacked tiles along points. */
export function ridge(b, pts, w, h, hex = 0x5b5f63) {
  const up = [0, 1, 0];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    const at = (r, s, y) => [r[0] + nx * s, r[1] + y, r[2] + nz * s];
    for (const s of [-1, 1]) b.pushQuad(0, at(p, s, -.12), at(p, s, h), at(q, s, h), at(q, s, -.12), hex, [nx * s, 0, nz * s]);
    b.pushQuad(0, at(p, -1, h), at(p, 1, h), at(q, 1, h), at(q, -1, h), hex, up);
    if (!i) b.pushQuad(0, at(p, -1, -.12), at(p, 1, -.12), at(p, 1, h), at(p, -1, h), hex, [-dx / l, 0, -dz / l]);
    if (i + 2 === pts.length) b.pushQuad(0, at(q, -1, -.12), at(q, 1, -.12), at(q, 1, h), at(q, -1, h), hex, [dx / l, 0, dz / l]);
  }
}

/**
 * Hipped and gabled tile roof (paljak), ridge along x.
 * ex, ez = eave half sizes, gx = gable half length, vg = slope share where the gable starts,
 * bx, bz, yb = wall plate the soffit runs to.
 */
export function paljak({ b, d }, { cx = 0, cz = 0, ex, ez, gx, vg = .42, y0, y1, lift = .7, bx, bz, yb, tile = 0x565b61, rib = 0x6b7076, soffit = 0x6f463a, rafter = 0x5d8573, gable = 0x9b7460, step = .62, nu = 12, ribs = true, rafters = true, ridgeW = .42, ridgeH = .55, verge = 0x7a3a2c, tip = 0xd8cdb0, capTile = 0, lime = 0x5b5f63 }) {
  const yv = v => lerp(y0, y1, .66 * v + .34 * v * v);
  const w = v => v < vg ? lerp(ex, gx, v / vg) : gx, zz = v => ez * (1 - v);
  const Y = (t, v) => yv(v) + lift * Math.abs(t) ** 3 * (1 - v) ** 2;
  for (const s of [1, -1]) {
    const front = (a, c) => (u, k) => { const v = lerp(a, c, k), t = 2 * u - 1; return [cx + s * t * w(v), Y(t, v), cz + s * zz(v)]; };
    surface(b, front(0, vg), nu, 2, tile); surface(b, front(vg, 1), nu, 2, tile);
    surface(b, (u, k) => { const v = k * vg, t = 2 * u - 1; return [cx + s * w(v), Y(t, v), cz - s * t * zz(v)]; }, nu >> 1, 2, tile);
    // Eave edge and soffit on both sides.
    const edgeF = (u, dy) => { const t = 2 * u - 1; return [cx + s * t * ex, Y(t, 0) + dy, cz + s * ez]; };
    const edgeS = (u, dy) => { const t = 2 * u - 1; return [cx + s * ex, Y(t, 0) + dy, cz - s * t * ez]; };
    const inF = u => [cx + s * (2 * u - 1) * bx, yb, cz + s * bz], inS = u => [cx + s * bx, yb, cz - s * (2 * u - 1) * bz];
    const mix = (p, q, k) => p.map((x, i) => lerp(x, q[i], k));
    surface(b, (u, k) => edgeF(u, lerp(-.2, 0, k)), nu, 1, 0x8f9294); surface(b, (u, k) => edgeS(u, lerp(-.2, 0, k)), nu >> 1, 1, 0x8f9294);
    surface(b, (u, k) => mix(inF(u), edgeF(u, -.2), k), nu, 1, soffit); surface(b, (u, k) => mix(inS(u), edgeS(u, -.2), k), nu >> 1, 1, soffit);
    if (rafters) for (const [half, E, I] of [[ex, edgeF, inF], [ez, edgeS, inS]]) {
      const n = Math.round(half * 2 / step);
      for (let i = 1; i < n; i++) {
        const u = i / n, p = mix(I(u), E(u, -.2), .97), q = I(u), along = half === ex ? [.07, 0, 0] : [0, 0, .07];
        const o = (r, k, y) => [r[0] + along[0] * k, r[1] + y, r[2] + along[2] * k], n0 = half === ex ? [0, 0, s] : [s, 0, 0];
        d.pushQuad(0, o(p, -1, -.15), o(p, 1, -.15), o(q, 1, -.15), o(q, -1, -.15), rafter, [0, -1, 0]);
        for (const k of [-1, 1]) d.pushQuad(0, o(p, k, -.15), o(p, k, .02), o(q, k, .02), o(q, k, -.15), rafter, along.map(x => x * k));
        d.pushQuad(0, o(p, -1, -.15), o(p, 1, -.15), o(p, 1, .02), o(p, -1, .02), tip, n0);
      }
    }
    // Gable wall set back under the verge, then the verge board.
    const n = 5, base = yv(vg) - .1;
    for (let i = 0; i < n; i++) for (const m of [-1, 1]) {
      const v0 = lerp(vg, 1, i / n), v1 = lerp(vg, 1, (i + 1) / n), X = cx + s * (gx - .5), G = cx + s * (gx + .03);
      b.pushQuad(0, [X, base, cz + m * zz(v0)], [X, yv(v0), cz + m * zz(v0)], [X, yv(v1), cz + m * zz(v1)], [X, base, cz + m * zz(v1)], gable, [s, 0, 0]);
      b.pushQuad(0, [G, yv(v0) - .42, cz + m * zz(v0)], [G, yv(v0) + .02, cz + m * zz(v0)], [G, yv(v1) + .02, cz + m * zz(v1)], [G, yv(v1) - .42, cz + m * zz(v1)], verge, [s, 0, 0]);
    }
    // Gable ridge down the verge and hip ridge out to the corner.
    for (const m of [-1, 1]) {
      const v = [1, .8, .6, vg].filter(x => x >= vg), k = [1, .66, .33, .04];
      ridge(b, v.map(x => [cx + s * (gx - .25), yv(x), cz + m * zz(x)]), ridgeW * .75, ridgeH * .6, lime);
      ridge(b, k.map(x => [cx + s * w(vg * x), Y(1, vg * x), cz + m * zz(vg * x)]), ridgeW * .7, ridgeH * .55, lime);
    }
    // Pale end tiles where the gable ridges stop.
    if (capTile) for (const m of [-1, 1]) addBox(b, cx + s * (gx - .25) - .2, cx + s * (gx - .25) + .2, yv(vg) - .05, yv(vg) + ridgeH * .6 + .22, cz + m * (zz(vg) + .02) - .12, cz + m * (zz(vg) + .02) + .12, capTile);
    // Round cover tiles as raised lines.
    if (ribs) {
      const line = (P, seg, side) => { for (let i = 0; i < seg; i++) { const p = P(i / seg), q = P((i + 1) / seg), o = (r, m, y) => [r[0] + side[0] * m, r[1] + y, r[2] + side[1] * m];
        for (const m of [-1, 1]) d.pushQuad(0, o(p, m, .01), o(q, m, .01), o(q, 0, .11), o(p, 0, .11), rib, [side[0] * m, .8, side[1] * m]); } };
      const nx = Math.floor(ex / step);
      for (let i = -nx; i <= nx; i++) { const x = i * step, m = Math.abs(x) > gx ? vg * (ex - Math.abs(x)) / (ex - gx) : 1; if (m > .05) line(k => { const v = k * m; return [cx + x, Y(x / w(v), v), cz + s * zz(v)]; }, m > .5 ? 3 : 1, [.1, 0]); }
      const nz = Math.floor(ez / step);
      for (let i = -nz; i <= nz; i++) { const z = i * step, m = Math.min(vg, 1 - Math.abs(z) / ez); if (m > .03) line(k => { const v = k * m; return [cx + s * w(v), Y(z / zz(v), v), cz + z]; }, 2, [0, .1]); }
    }
  }
  const top = [-1, -.6, 0, .6, 1].map(t => [cx + t * gx, y1 + .3 * t * t, cz]);
  ridge(b, top, ridgeW, ridgeH, lime);
  for (const s of [-1, 1]) addBox(b, cx + s * gx - .28, cx + s * gx + .28, y1 + .2, y1 + ridgeH + .5, cz - ridgeW * .55, cz + ridgeW * .55, 0x5b5f63);
}

/** Round timber column. */
export const column = (b, x, z, y0, y1, r, hex, sides = 8) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .94, sides, hex, capTop: false });

/** Turned rail with posts and pierced panels round a veranda edge. Points [[x, z], ...] at floor height y. */
export function gyeja({ b, d }, pts, y, { h = .95, hex = 0x8a4a38, closed = false } = {}) {
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
    const bar = (k, s0, s1, a, c, t) => {
      const p = (s, o) => [x0 + ux * s - uz * o, z0 + uz * s + ux * o];
      for (const m of [-1, 1]) { const u = p(s0, m * t), v = p(s1, m * t); k.pushQuad(0, [u[0], a, u[1]], [u[0], c, u[1]], [v[0], c, v[1]], [v[0], a, v[1]], hex, [-uz * m, 0, ux * m]); }
      const q = [p(s0, -t), p(s0, t), p(s1, t), p(s1, -t)]; k.pushQuad(0, ...q.map(([x, z]) => [x, c, z]), hex, [0, 1, 0]);
    };
    bar(b, 0, l, y + h - .1, y + h, .06); bar(b, 0, l, y, y + .4, .04);
    const m = Math.max(1, Math.round(l / 1.1)); for (let j = 0; j <= m; j++) { const s = Math.min(l - .05, Math.max(.05, j * l / m)); bar(d, s - .05, s + .05, y + .4, y + h - .1, .05); }
  }
}

