// Shared fittings for the expressway rest areas: turning a plan to its true bearing, glass
// fronts, tiled roofs, food stalls, benches. Buildings themselves live in their own files.
import { createLeveled, surface, edge, tube, ribbon, addBox, GLASS, GLOW } from '../leveled-kit.mjs';

export const GLASSES = [0x52697a, 0x4a6070, 0x5a7282, 0x506676];
export const newModel = (seed, matte = {}) => createLeveled({ flat: true, seed, emissive: [1, .84, .6], matte });

/** Local frame facing compass angle az (radians from south toward east): x right, z front. */
export const facing = az => ([x, z]) => [x * Math.cos(az) + z * Math.sin(az), -x * Math.sin(az) + z * Math.cos(az)];

/** Copy a part into the model, turned by az and moved. */
export function place(to, from, x = 0, y = 0, z = 0, az = 0) {
  const turn = facing(az);
  for (const k of ['b', 'd']) from[k].buckets.forEach((s, i) => {
    const t = to[k].buckets[i], n = t.pos.length / 3;
    for (let j = 0; j < s.pos.length; j += 3) {
      const p = turn([s.pos[j], s.pos[j + 2]]), m = turn([s.norm[j], s.norm[j + 2]]);
      t.pos.push(p[0] + x, s.pos[j + 1] + y, p[1] + z);
      t.norm.push(m[0], s.norm[j + 1], m[1]);
    }
    for (const c of s.color) t.color.push(c);
    for (const v of s.idx) t.idx.push(v + n);
  });
  return to;
}

/** Smooth surface whose normals look toward `out`. */
export function surf(b, fn, nu, nv, hex, out = [0, 1, 0], bucket = 0) {
  const p = fn(.5, .5), q = fn(.51, .5), r = fn(.5, .51), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const flip = n.reduce((s, v, k) => s + v * out[k], 0) < 0;
  return surface(b, flip ? (a, c) => fn(1 - a, c) : fn, nu, nv, hex, bucket);
}

/** Bar with square section along points: top and two sides. */
export function ridge(b, pts, w, h, hex) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2;
    const at = (a, s, y) => [a[0] + nx * s, a[1] + y, a[2] + nz * s];
    b.pushQuad(0, at(p, -1, h), at(q, -1, h), at(q, 1, h), at(p, 1, h), hex, [0, 1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, at(p, s, -.15), at(q, s, -.15), at(q, s, h), at(p, s, h), hex, [nx * s / w * 2, 0, nz * s / w * 2]);
  }
  for (const [a, c] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) {
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, nx = -(c[2] - a[2]) / l * w / 2, nz = (c[0] - a[0]) / l * w / 2;
    b.pushQuad(0, [a[0] - nx, a[1] - .15, a[2] - nz], [a[0] - nx, a[1] + h, a[2] - nz], [a[0] + nx, a[1] + h, a[2] + nz], [a[0] + nx, a[1] - .15, a[2] + nz], hex, [(a[0] - c[0]) / l, 0, (a[2] - c[2]) / l]);
  }
}

/**
 * Tiled roof, ridge along x. hx, hz = half size at the eaves. With `hip` the lower part turns the
 * corner under a small gable (paljak), otherwise a plain gable (matbae).
 */
export function tiled(L, { x = 0, z = 0, hx, hz, eave, ridgeY, hip = true, split = .45, gx = hx - hz * .55, lift = .7, tile = 0x4a5057, rib = 0x575d64, under = 0x7a5540, ridgeHex = 0x3b4046, gable = 0xcfc9bb, over = 1.6, nx = 12, ribs = 1.1 }) {
  const { b, d } = L, span = t => !hip ? hx : t < split ? gx : gx + (hx - gx) * (t - split) / (1 - split);
  const Y = (t, s) => eave + (ridgeY - eave) * (1 - t) ** 1.35 + lift * t * s ** 4;
  const front = side => (u, v) => [x + (u * 2 - 1) * span(v), Y(v, Math.abs(u * 2 - 1)), z + side * v * hz];
  // The break in the span needs its own row, so the slope is drawn in two parts.
  const part = (fn, a, c) => (u, v) => fn(u, a + (c - a) * v);
  for (const s of [-1, 1]) {
    if (hip) { surf(b, part(front(s), 0, split), nx, 2, tile); surf(b, part(front(s), split, 1), nx, 3, tile); } else surf(b, front(s), nx, 5, tile);
    const n = Math.round(hx * 2 / ribs);
    for (let i = 1; i < n; i++) {
      const px = -hx + hx * 2 * i / n, t0 = !hip || Math.abs(px) <= gx ? 0 : split + (1 - split) * (Math.abs(px) - gx) / (hx - gx);
      const pts = [0, .33, .66, 1].map(k => { const t = t0 + (1 - t0) * k; return [x + px, Y(t, Math.abs(px) / span(t)) + .05, z + s * t * hz]; });
      ribbon(d, pts, .22, rib, { across: [1, 0, 0] });
    }
    const e = []; for (let i = 0; i <= nx; i++) e.push(front(s)(i / nx, 1));
    skirt(L, e, [0, 0, -s], over, under);
    // Short closed edges at the gable ends.
    if (!hip) for (const g of [-1, 1]) for (let i = 0; i < 5; i++) {
      const p = front(s)((g + 1) / 2, i / 5), q = front(s)((g + 1) / 2, (i + 1) / 5), dn = a => [a[0], a[1] - .45, a[2]];
      b.pushQuad(0, p, q, dn(q), dn(p), 0x6b4a36, [g, 0, 0]);
      const inn = a => [a[0] - g * over, a[1] - .4, a[2]];
      b.pushQuad(0, dn(p), dn(q), inn(q), inn(p), under, [0, -1, 0]);
    }
  }
  const top = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; top.push([x + u * (hip ? gx : hx), Y(0, 0) + .35 * u * u, z]); }
  ridge(b, top, .55, .6, ridgeHex); ridge(d, top.map(p => [p[0], p[1] + .6, p[2]]), .75, .1, 0x8d9195);
  const w = (hip ? split : 1) * hz;
  for (const g of [-1, 1]) {
    const gxx = x + g * (hip ? gx - .25 : hx - over), yb = Y(hip ? split : 1, hip ? 0 : 0) - (hip ? .25 : .45);
    const pts = [0, .25, .5, .75, 1].map(k => [k * w, Y(k * (hip ? split : 1), 0) - .12]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.pushQuad(0, [gxx, yb, z + s * pts[i][0]], [gxx, pts[i][1], z + s * pts[i][0]], [gxx, pts[i + 1][1], z + s * pts[i + 1][0]], [gxx, Math.min(yb, pts[i + 1][1]), z + s * pts[i + 1][0]], gable, [g, 0, 0]);
    if (hip) for (const s of [-1, 1]) ridge(b, [0, .5, 1].map(k => [x + g * (gx - .05), Y(k * split, 1) + .02, z + s * k * w]), .4, .3, ridgeHex);
    if (!hip) { for (const s of [-1, 1]) ridge(b, [0, .5, 1].map(k => [x + g * (hx - .2), Y(k, 1) + .02, z + s * k * hz]), .4, .3, ridgeHex); continue; }
    const side = (u, v) => { const t = split + (1 - split) * v; return [x + g * span(t), Y(t, Math.abs(u * 2 - 1)), z + (u * 2 - 1) * t * hz]; };
    surf(b, side, 8, 3, tile);
    const e = []; for (let i = 0; i <= 8; i++) e.push(side(i / 8, 1));
    skirt(L, e, [-g, 0, 0], over, under);
    const n = Math.round(hz * 2 / ribs);
    for (let i = 1; i < n; i++) { const pz = -hz + 2 * hz * i / n, t0 = Math.max(split, Math.abs(pz) / hz); ribbon(d, [0, .5, 1].map(k => { const t = t0 + (1 - t0) * k; return [x + g * span(t), Y(t, Math.abs(pz) / (t * hz)) + .05, z + pz]; }), .22, rib, { across: [0, 0, 1] }); }
    for (const s of [-1, 1]) ridge(b, [0, .35, .7, .97].map(k => { const t = split + (1 - split) * k; return [x + g * span(t), Y(t, 1) + .03, z + s * t * hz]; }), .45, .34, ridgeHex);
  }
}

/** Eave edge with tile ends, soffit going back to the wall, and rafter ends up close. */
function skirt({ b, d }, e, back, over, under) {
  const down = (p, h) => [p[0], p[1] - h, p[2]], away = (p, o, h) => [p[0] + back[0] * o, p[1] - h, p[2] + back[2] * o], out = back.map(v => -v);
  for (let i = 0; i + 1 < e.length; i++) {
    const p = e[i], q = e[i + 1];
    b.pushQuad(0, p, q, down(q, .2), down(p, .2), 0x9a9c9a, out);
    b.pushQuad(0, down(p, .2), down(q, .2), down(q, .42), down(p, .42), 0x6b4a36, out);
    b.pushQuad(0, down(p, .42), down(q, .42), away(q, over + .3, .3), away(p, over + .3, .3), under, [0, -1, 0]);
    const n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.05);
    for (let k = 0; k < n; k++) {
      const m = p.map((v, j) => v + (q[j] - v) * (k + .5) / n), ax = back[0] ? 0 : .09, az = back[0] ? .09 : 0, f = [m[0] - back[0] * .02, m[1], m[2] - back[2] * .02];
      d.pushQuad(0, [f[0] - ax, f[1] - .4, f[2] - az], [f[0] - ax, f[1] - .24, f[2] - az], [f[0] + ax, f[1] - .24, f[2] + az], [f[0] + ax, f[1] - .4, f[2] + az], 0xc9b48c, out);
    }
  }
}

/**
 * Glazed bays on an edge: one pane per bay and row in both versions, posts and rails up close.
 * `lit(col, row)` picks panes that shine at night (estimated).
 */
export function glazed({ b, d }, e, s0, s1, y0, y1, { cols, rows = 1, o = 0, frame = 0xb9bdbf, lit = null, glow = 0x77868c, sill = 0, doors = [], post = .09 }) {
  const w = (s1 - s0) / cols, h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const on = lit?.(c, r), a = s0 + c * w, y = y0 + r * h;
    e.quad(b, a, a + w, y, y + h, o, on ? glow : GLASSES[(c * 7 + r * 5) % 4], on ? GLOW : GLASS);
  }
  for (let c = 0; c <= cols; c++) { const s = s0 + c * w; e.bar(d, s - post, s + post, y0, y1, o, o + .09, frame); }
  for (let r = 1; r < rows; r++) e.quad(b, s0, s1, y0 + r * h - .12, y0 + r * h + .12, o + .1, frame);
  e.quad(b, s0, s1, y1 - .14, y1, o + .1, frame);
  if (sill) e.quad(b, s0, s1, y0, y0 + sill, o + .1, frame);
  for (const c of doors) {
    const a = s0 + c * w, m = a + w / 2, t = Math.min(y0 + 2.5, y1 - .2);
    e.bar(d, a + .1, a + w - .1, t, t + .16, o, o + .2, frame);
    for (const s of [a + .1, m, a + w - .18]) e.quad(d, s - .05, s + .06, y0, t, o + .12, 0x6d7478);
    for (const s of [m - .16, m + .16]) e.quad(d, s - .025, s + .025, y0 + .8, y0 + 1.5, o + .16, 0xd5d7d6);
  }
}

/** Food stall under a canopy: counter, lit menu band, awning. Local frame: front +z. */
export function stall(L, x, z, w, hex, y = 0) {
  const { b, d } = L, e = edge([x - w / 2, z], [x + w / 2, z], -1), dir = e.p(0, 0, 1)[2] > z ? 1 : -1, o = v => v * dir;
  e.quad(b, 0, w, y + 1.05, y + 2.25, o(.02), 0x3f464b);
  e.quad(b, .1, w - .1, y + 2.3, y + 2.85, o(.06), 0xe6cf9c, GLOW);
  addBox(b, x - w / 2 + .05, x + w / 2 - .05, y, y + 1.05, z + .02, z + .75, 0xb9b4a8);
  addBox(d, x - w / 2, x + w / 2, y + 1.05, y + 1.11, z, z + .85, 0x8a8e90);
  b.pushQuad(0, [x - w / 2, y + 3, z + .05], [x + w / 2, y + 3, z + .05], [x + w / 2, y + 2.55, z + 1.35], [x - w / 2, y + 2.55, z + 1.35], hex, [0, 1, 0]);
  for (let i = 0; i < 3; i++) addBox(d, x - w / 2 + .3 + i * w / 3, x - w / 2 + .75 + i * w / 3, y + 1.11, y + 1.45, z + .15, z + .5, [0xc9c4b6, 0xa8553c, 0x7c8588][i]);
}

export function bench({ d }, x, z, w = 1.8, y = 0) {
  for (let i = 0; i < 3; i++) addBox(d, x - w / 2, x + w / 2, y + .42, y + .48, z - .24 + i * .17, z - .1 + i * .17, 0x9a7350);
  for (const s of [-1, 1]) addBox(d, x + s * w * .36 - .05, x + s * w * .36 + .05, y, y + .42, z - .2, z + .2, 0x6b7074);
}

export function column(b, x, z, y0, y1, r, hex, sides = 6) { tube(b, [[x, y0, z], [x, y1, z]], r, hex, { sides }); }

/** Low planter with clipped shrubs. */
export function planter({ b }, x0, x1, z0, z1, y = 0) {
  addBox(b, x0, x1, y - .5, y + .45, z0, z1, 0xa9a59b);
  addBox(b, x0 + .15, x1 - .15, y + .45, y + .85, z0 + .15, z1 - .15, 0x5f6b45);
}

/** Pole with a lamp head on both sides. */
export function lamp({ b }, x, z, h = 7, y = 0) {
  tube(b, [[x, y - 1, z], [x, y + h, z]], .08, 0x7d8588, { sides: 5 });
  addBox(b, x - .9, x + .9, y + h, y + h + .1, z - .12, z + .12, 0x7d8588);
  for (const s of [-1, 1]) b.pushQuad(GLOW, [x + s * .85, y + h - .01, z - .1], [x + s * .35, y + h - .01, z - .1], [x + s * .35, y + h - .01, z + .1], [x + s * .85, y + h - .01, z + .1], 0xf2e2bd, [0, -1, 0]);
}

/** Closed box building without a bottom, walls only plus roof with parapet. */
export function shell(b, x0, x1, z0, z1, y0, y1, wall, roof, para = .5) {
  addBox(b, x0, x1, y0, y1, z0, z1, wall, 0, { top: false, bottom: false });
  b.pushQuad(0, [x0, y1 - para, z0], [x1, y1 - para, z0], [x1, y1 - para, z1], [x0, y1 - para, z1], roof, [0, 1, 0]);
  const t = .25;
  for (const [a, c, p, q] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) {
    b.pushQuad(0, [a, y1, p], [c, y1, p], [c, y1, q], [a, y1, q], 0xc4c3bd, [0, 1, 0]);
  }
  b.pushQuad(0, [x0 + t, y1 - para, z0 + t], [x1 - t, y1 - para, z0 + t], [x1 - t, y1, z0 + t], [x0 + t, y1, z0 + t], wall, [0, 0, 1]);
  b.pushQuad(0, [x0 + t, y1 - para, z1 - t], [x1 - t, y1 - para, z1 - t], [x1 - t, y1, z1 - t], [x0 + t, y1, z1 - t], wall, [0, 0, -1]);
  b.pushQuad(0, [x0 + t, y1 - para, z0 + t], [x0 + t, y1 - para, z1 - t], [x0 + t, y1, z1 - t], [x0 + t, y1, z0 + t], wall, [1, 0, 0]);
  b.pushQuad(0, [x1 - t, y1 - para, z0 + t], [x1 - t, y1 - para, z1 - t], [x1 - t, y1, z1 - t], [x1 - t, y1, z0 + t], wall, [-1, 0, 0]);
}

/** Wall edges in a local frame: front (+z), back, left, right, each with outward offsets. */
export const sides = (x0, x1, z0, z1) => ({
  front: edge([x0, z1], [x1, z1], -1), back: edge([x1, z0], [x0, z0], -1),
  left: edge([x0, z0], [x0, z1], -1), right: edge([x1, z1], [x1, z0], -1),
});
