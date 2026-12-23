// Small shapes shared by these six places: rounded stones, pines, paving arcs.
import { hexToLinear, tube, ribbon } from '../leveled-kit.mjs';
import { TAU } from './parts.mjs';

/** Rounded body with outward normals. wob shifts the surface a little so it looks natural. */
export function blob(b, [cx, cy, cz], [rx, ry, rz], hex, { nu = 8, nv = 5, turn = 0, wob = 0, seed = 1, bucket = 0, shade = null } = {}) {
  const at = [], nor = [], col = [], idx = [], c = Math.cos(turn), s = Math.sin(turn), base = hexToLinear(hex), low = shade == null ? base : hexToLinear(shade);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = i % nu / nu * TAU, t = -Math.PI / 2 + Math.PI * j / nv, k = 1 + wob * Math.sin(a * 2 + seed * 2.3 + j) * Math.cos(t * 2 + seed);
    const u = [Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)], p = [u[0] * rx * k, u[1] * ry * k, u[2] * rz * k], n = [u[0] / rx, u[1] / ry, u[2] / rz], l = Math.hypot(...n);
    at.push([cx + p[0] * c + p[2] * s, cy + p[1], cz - p[0] * s + p[2] * c]); nor.push([(n[0] * c + n[2] * s) / l, n[1] / l, (-n[0] * s + n[2] * c) / l]);
    const m = j / nv; col.push(base.map((v, q) => low[q] + (v - low[q]) * m));
    if (i < nu && j < nv) { const e = j * (nu + 1) + i, f = e + nu + 1; if (j > 0) idx.push(e, f + 1, e + 1); if (j < nv - 1) idx.push(e, f, f + 1); }
  }
  b.pushIndexedMesh(bucket, at, nor, col, idx);
}

/** Beach pine: leaning red-brown trunk and flat clouds of needles. */
export function pine(L, x, z, h, seed, y = 0) {
  const r = k => { const v = Math.sin(seed * 91.7 + k * 47.3) * 9173.1; return v - Math.floor(v); }, a = r(1) * TAU, lean = h * (.05 + .1 * r(2));
  const top = [x + Math.cos(a) * lean, y + h * .82, z + Math.sin(a) * lean], mid = [x + Math.cos(a) * lean * .3 + (r(3) - .5) * .6, y + h * .42, z + Math.sin(a) * lean * .3];
  tube(L.b, [[x, y - 1.2, z], [x, y + h * .12, z], mid, top], t => .24 - .15 * t, 0x7d5c48, { sides: 5 });
  for (let k = 0; k < 4; k++) {
    const b = a + k * 2.2 + r(k + 5), o = k === 3 ? .2 : 1.1 + r(k + 9) * .9, yy = y + h * [.66, .76, .84, .92][k], w = h * (.16 + .05 * r(k + 13)) * (k === 3 ? .8 : 1), c = [top[0] + Math.cos(b) * o, yy, top[2] + Math.sin(b) * o];
    blob(L.b, c, [w, h * .092, w * .88], 0x66734f, { nu: 7, nv: 4, wob: .2, seed: seed + k, turn: b, shade: 0x38432f });
    if (k < 3) tube(L.d, [[mid[0] + (top[0] - mid[0]) * (.3 + k * .25), y + h * (.54 + k * .1), mid[2] + (top[2] - mid[2]) * (.3 + k * .25)], [c[0], yy - .2, c[2]]], .06, 0x6d5140, { sides: 3 });
  }
}

/** Flat ring sector at height y, angles measured from +x toward +z. */
export function sector(b, cx, cz, r0, r1, a0, a1, y, hex, n = 12) {
  for (let i = 0; i < n; i++) {
    const p = (k, r) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
    const h = typeof hex === 'function' ? hex(i) : hex;
    if (r0 < .01) b.pushTri(0, p(i, 0), p(i, r1), p(i + 1, r1), h, [0, 1, 0]); else b.pushQuad(0, p(i, r0), p(i, r1), p(i + 1, r1), p(i + 1, r0), h, [0, 1, 0]);
  }
}

/** Upright band on an arc, for kerbs and curved seats. side +1 looks away from the centre. */
export function band(b, cx, cz, r, a0, a1, y0, y1, hex, side = 1, n = 12) {
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n, m = (a + c) / 2, p = (t, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; b.pushQuad(0, p(a, y0), p(c, y0), p(c, y1), p(a, y1), hex, [Math.cos(m) * side, 0, Math.sin(m) * side]); }
}
export { ribbon };
