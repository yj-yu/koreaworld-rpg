// Shared pieces for this set: painted timber halls, bracket rows, pent roofs, rails, stone.
import { addBox, addPolyFrustum, mulberry32, surface, edge, GLOW } from '../leveled-kit.mjs';
import { C, strip, tone, outEdges } from './hanok.mjs';

/** Dancheong colours, faded by weather. */
export const P = { red: 0x8a4032, redDark: 0x6b3228, teal: 0x4f7f6e, tealDark: 0x3b6156, ochre: 0xc79a55, cream: 0xd6cdb8, white: 0xd4cfc2, granite: 0xb0aa9f, graniteDark: 0x8d877c, joint: 0x635f58 };
export const TURF = 0x8a8a5c;

/** Pent roof around a storey: eave X, Z at y, meeting the wall tx, tz at y + h. */
export function skirt(L, { X, Z, tx, tz, y, h, lift = .5, nu = 6, tile = C.tile, rib = C.rib, soffit = P.teal, gap = 1 }) {
  const { b, d } = L, bend = t => .7 * t + .3 * t * t;
  const Y = (u, t) => y + h * bend(t) + lift * Math.abs(u) ** 3 * (1 - t) ** 1.4;
  for (let k = 0; k < 4; k++) {
    const turn = p => k === 0 ? p : k === 2 ? [-p[0], p[1], -p[2]] : k === 1 ? [p[2], p[1], -p[0]] : [-p[2], p[1], p[0]];
    const [a, c, ia, ic] = k % 2 ? [Z, X, tz, tx] : [X, Z, tx, tz], n = k % 2 ? 4 : nu;
    const at = (u, t) => turn([u * (a + (ia - a) * t), Y(u, t), c + (ic - c) * t]);
    surface(b, (u, v) => at(u * 2 - 1, v), n, 2, tile);
    for (let i = 0; i < n; i++) {
      const [u, w] = [i, i + 1].map(j => j / n * 2 - 1), E = (q, o, s = 0) => { const p = [q * a, Y(q, 0) + o, c - s]; return turn(p); };
      b.pushQuad(0, E(u, -.14), E(w, -.14), E(w, .03), E(u, .03), rib);
      b.pushQuad(0, E(u, -.34, .08), E(w, -.34, .08), E(w, -.14, .08), E(u, -.14, .08), P.redDark);
      b.pushQuad(0, E(u, -.34, .08), E(w, -.34, .08), turn([w * ia, y + h * .25, ic]), turn([u * ia, y + h * .25, ic]), soffit, [0, -1, 0]);
    }
    const m = Math.round(2 * a / gap);
    for (let i = 0; i < m; i++) {
      const x = -a + (i + .5) * 2 * a / m, end = Math.min(1, (a - Math.abs(x)) / Math.max(.01, a - ia)), pts = [0, end / 2, end];
      for (let j = 0; j < 2; j++) { const q = t => { const H = a + (ia - a) * t; return [x, Y(Math.max(-1, Math.min(1, x / H)), t) + .1, c + (ic - c) * t]; }, [e, f] = [q(pts[j]), q(pts[j + 1])];
        d.pushQuad(0, turn([e[0] - .1, e[1], e[2]]), turn([e[0] + .1, e[1], e[2]]), turn([f[0] + .1, f[1], f[2]]), turn([f[0] - .1, f[1], f[2]]), rib); }
    }
  }
  for (const s of [-1, 1]) for (const q of [-1, 1]) strip(b, [0, .5, 1].map(t => [s * (X + (tx - X) * t), Y(1, t) - .04, q * (Z + (tz - Z) * t)]), .28, .32, C.tileDark);
}

/** Bracket row along wall edges: painted board always, stepped blocks up close. */
export function brackets({ b, d }, x0, x1, z0, z1, y0, y1, { gap = 1.7, out = .7, board = P.tealDark, arm = P.teal, tip = P.ochre, plate = P.red, near = true } = {}) {
  for (const e of outEdges(x0, x1, z0, z1)) {
    const o = [e.dz * 0, 0, 0]; o[0] = e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]; o[2] = e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2];
    e.quad(b, 0, e.len, y0, y1, .04, board); e.bar(b, -.15, e.len + .15, y0, y0 + .14, -.1, .2, plate);
    const n = Math.max(2, Math.round(e.len / gap)), h = (y1 - y0 - .14) / 3, y = y0 + .14;
    // One wedge a set always; up close three stepped arms with pale blocks and beaks.
    for (let i = 0; i <= n; i++) { const s = e.len * i / n;
      b.pushQuad(0, e.p(s - .12, y, .14), e.p(s + .12, y, .14), e.p(s + .3, y1, out), e.p(s - .3, y1, out), arm, [o[0], -.6, o[2]]);
      b.pushTri(0, e.p(s - .12, y, .04), e.p(s - .3, y1, .04), e.p(s - .3, y1, out), arm); b.pushTri(0, e.p(s + .12, y, .04), e.p(s + .3, y1, .04), e.p(s + .3, y1, out), arm);
      if (near) for (let k = 0; k < 3; k++) { const v = y + k * h, w = .2 + k * .11, q = .2 + (out - .1) * (k + .8) / 3;
        e.bar(d, s - w, s + w, v + h * .5, v + h * .82, q - .1, q + .05, k % 2 ? tone(arm, 1.12) : tone(arm, .92)); e.quad(d, s - .06, s + .06, v + h * .1, v + h * .66, q + .12, tip); } }
  }
}

/** Round painted posts with a stone foot. */
export function posts({ b, d }, list, y0, y1, r, { hex = P.red, sides = 6, foot = P.granite } = {}) {
  for (const [x, z] of list) {
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .92, sides, hex, capTop: false });
    addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .02, y1: y0 + .18, r0: r * 1.7, r1: r * 1.5, sides: 4, hex: foot, capTop: false });
  }
}

/** Painted rail with posts, closed low panel and a hand bar. */
export function rail({ b, d }, p, q, y, { h = 1, gap = 1.6, hex = P.red, panel = P.teal } = {}) {
  const e = edge(p, q), n = Math.max(1, Math.round(e.len / gap));
  for (const o of [-.05, .05]) e.quad(b, 0, e.len, y + h - .1, y + h, o, hex); b.pushQuad(0, e.p(0, y + h, -.05), e.p(0, y + h, .05), e.p(e.len, y + h, .05), e.p(e.len, y + h, -.05), hex, [0, 1, 0]);
  e.quad(b, 0, e.len, y + .08, y + h * .48, 0, panel); for (const o of [-.04, .04]) e.quad(d, 0, e.len, y + h * .48, y + h * .58, o, hex);
  for (let k = 0; k <= n; k++) for (const o of [-.055, .055]) e.quad(k % 2 ? d : b, e.len * k / n - .055, e.len * k / n + .055, y, y + h - .1, o, hex);
}

/** Lattice window or door leaves over a wall bay on edge e. */
export function lattice({ b, d }, e, s0, s1, y0, y1, { leaves = 2, frame = P.red, paper = P.cream, bar = P.teal, bars = 4, rows = 3, o = 0, lit = false, hip = 0 } = {}) {
  e.quad(b, s0, s1, y0 + hip, y1, o, paper, lit ? GLOW : 0);
  if (hip) e.quad(b, s0, s1, y0, y0 + hip, o + .01, bar);
  const w = (s1 - s0) / leaves;
  for (let i = 0; i <= leaves; i++) e.quad(i === 0 || i === leaves || i * 2 === leaves ? b : d, Math.max(s0, s0 + w * i - .07), Math.min(s1, s0 + w * i + .07), y0, y1, o + .05, frame);
  for (let i = 0; i < leaves; i++) for (let k = 1; k < bars; k++) { const s = s0 + w * (i + k / bars); e.quad(d, s - .018, s + .018, y0 + hip, y1, o + .025, bar); }
  for (let k = 1; k < rows; k++) { const y = y0 + hip + (y1 - y0 - hip) * k / rows; e.quad(d, s0, s1, y - .018, y + .018, o + .03, bar); }
}

/** Large irregular stone laid as a low many sided block. */
export function stone(b, x, z, y0, y1, rx, rz, hex, { sides = 7, seed = 1, turn = 0, jit = .16, taper = .9 } = {}) {
  const r = mulberry32(seed * 7919 + 13), ring = [];
  for (let i = 0; i < sides; i++) { const a = (i + (r() - .5) * .5) / sides * Math.PI * 2, k = 1 + (r() - .5) * 2 * jit, u = Math.cos(a) * rx * k, w = Math.sin(a) * rz * k; ring.push([x + u * Math.cos(turn) + w * Math.sin(turn), z - u * Math.sin(turn) + w * Math.cos(turn)]); }
  const top = ring.map(([u, w]) => [x + (u - x) * taper, y1 + (r() - .5) * (y1 - y0) * .12, z + (w - z) * taper]);
  const c = [x, y1 + (y1 - y0) * .06, z];
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides;
    b.pushQuad(0, [ring[i][0], y0, ring[i][1]], [ring[j][0], y0, ring[j][1]], top[j], top[i], tone(hex, .86 + r() * .12));
    b.pushTri(0, c, top[j], top[i], hex); }
}
export { addBox };
