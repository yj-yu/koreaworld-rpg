// Raised timber view pavilion (nugak) shared by the two Uljin pavilions; every size is a parameter.
// Local frame: x along the front, +z toward the front. Painted beam colours are typical, not copied from a record.
import { addBox, addPolyFrustum, addTaperedBox, slab, walls, edge, ribbon, surface, GLOW } from '../leveled-kit.mjs';
import { paljak, column, gyeja } from './giwa.mjs';

export const RED = 0x7b4639, GREEN = 0x4f7969, BLUE = 0x4d6a8a, CREAM = 0xcfc5ab, WOOD = 0x94765a, WOOD2 = 0x735a45, STONE = 0xb5afa3, STONE2 = 0x99938a;
const span = (h, n) => Array.from({ length: n + 1 }, (_, i) => -h + 2 * h * i / n);

/** Granite steps along +z or -z: from z0 (top, height y1) outward down to y0. */
export function flight(b, d, { x0, x1, z, y0, y1, dir = 1, run = .33, cheek = .38, hex = STONE }) {
  const n = Math.max(1, Math.round((y1 - y0) / .175)), h = (y1 - y0) / n, zz = k => z + dir * run * k;
  for (let k = 0; k < n; k++) {
    const y = y1 - h * k, a = zz(k), c = zz(k + 1);
    b.pushQuad(0, [x0, y, a], [x1, y, a], [x1, y, c], [x0, y, c], k % 2 ? hex : 0xaca69a, [0, 1, 0]);
    b.pushQuad(0, [x0, y, c], [x1, y, c], [x1, y - h, c], [x0, y - h, c], STONE2, [0, 0, dir]);
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const o = x + s * cheek, e = zz(n) + dir * .1, p = [[z, y1 + .12], [e, y0 + .16], [e, y0 - 1], [z, y0 - 1]];
    for (const [q, m] of [[x, -s], [o, s]]) b.pushQuad(0, ...p.map(([w, y]) => [q, y, w]), hex, [m, 0, 0]);
    b.pushQuad(0, [x, y1 + .12, z], [o, y1 + .12, z], [o, y0 + .16, e], [x, y0 + .16, e], 0xc0baae, [0, 1, 0]);
    b.pushQuad(0, [x, y0 + .16, e], [o, y0 + .16, e], [o, y0 - 1, e], [x, y0 - 1, e], hex, [0, 0, dir]);
  }
  return Math.abs(zz(n) - z);
}

/** Coursed stone terrace over a ring. */
export function terrace({ b, d }, ring, y0, y1, hex = STONE2) {
  walls(ring, e => {
    e.quad(b, 0, e.len, y0, y1 - .22, 0, hex); e.bar(b, 0, e.len, y1 - .22, y1, 0, .1, STONE);
    for (let y = y1 - .75, r = 0; y > y1 - 3.6; y -= .55, r++) { e.quad(d, 0, e.len, y, y + .035, .012, 0x77726a); for (let s = .5 + (r % 2) * .55; s < e.len; s += 1.1) e.quad(d, s, s + .03, y, y + .55, .012, 0x77726a); }
  });
  slab(b, ring, y1, 0xb2ab9d);
}

export function pavilion(L, { nx, nz, hx, hz, base = .45, F, T, ex, ez, y0, y1, gx, lower = 'wood', stair = 0, stairW = 1.7, vg = .42, lift = .55, r = .19, plaque = 2.2 }) {
  const { b, d } = L, xs = span(hx, nx), zs = span(hz, nz), out = .75;
  // Stone base with a cap course.
  addBox(b, -hx - 1.05, hx + 1.05, 0, base - .14, -hz - 1.05, hz + 1.05, STONE2); addBox(b, -hx - 1.15, hx + 1.15, base - .14, base, -hz - 1.15, hz + 1.15, STONE);
  for (let x = -hx - .4; x < hx + 1; x += 1.25) for (const s of [-1, 1]) d.pushQuad(0, [x, 0, s * (hz + 1.056)], [x + .03, 0, s * (hz + 1.056)], [x + .03, base - .14, s * (hz + 1.056)], [x, base - .14, s * (hz + 1.056)], 0x77726a, [0, 0, s]);
  // Posts below the floor on base stones, then round columns to the roof.
  const rim = (i, k) => i === 0 || k === 0 || i === nx || k === nz;
  xs.forEach((x, i) => zs.forEach((z, k) => {
    addBox(b, x - .34, x + .34, base, base + .16, z - .34, z + .34, STONE);
    if (lower === 'stone') { addPolyFrustum(b, { cx: x, cz: z, y0: base + .16, y1: F - .42, r0: r * 1.45, r1: r * 1.25, sides: 8, hex: 0xbbb5a9, capTop: false }); }
    else column(b, x, z, base + .16, F - .42, r * 1.12, RED);
    if (rim(i, k)) column(b, x, z, F, T, r, RED);
  }));
  // Floor frame, boards and a narrow veranda.
  for (const z of zs) addBox(b, -hx - .5, hx + .5, F - .46, F - .16, z - .13, z + .13, GREEN, 0, { bottom: true });
  for (const x of xs) addBox(b, x - .12, x + .12, F - .4, F - .16, -hz - out + .06, hz + out - .06, RED, 0, { bottom: true });
  addBox(b, -hx - out, hx + out, F - .16, F, -hz - out, hz + out, WOOD, 0, { bottom: true });
  for (const s of [-1, 1]) { b.pushQuad(0, [-hx - out, F - .3, s * (hz + out)], [hx + out, F - .3, s * (hz + out)], [hx + out, F - .15, s * (hz + out)], [-hx - out, F - .15, s * (hz + out)], RED, [0, 0, s]); b.pushQuad(0, [s * (hx + out), F - .3, -hz - out], [s * (hx + out), F - .3, hz + out], [s * (hx + out), F - .15, hz + out], [s * (hx + out), F - .15, -hz - out], RED, [s, 0, 0]); }
  for (let z = -hz - out + .3; z < hz + out - .1; z += .32) d.pushQuad(0, [-hx - out + .02, F + .008, z], [-hx - out + .02, F + .008, z + .025], [hx + out - .02, F + .008, z + .025], [hx + out - .02, F + .008, z], WOOD2, [0, 1, 0]);
  // Rail with a gap for the stair.
  const X = hx + out - .1, Z = hz + out - .1, g = stairW / 2 + .1, zf = Z, w = (F - base);
  gyeja(L, [[g + stair, zf], [X, zf], [X, -Z], [-X, -Z], [-X, zf], [-g + stair, zf]], F, { h: .92, hex: 0x835243 });
  { // Timber stair to the front, open under the treads.
    const n = Math.round(w / .19), rr = .27, z0 = hz + out;
    for (let k = 1; k < n; k++) addBox(b, stair - g + .08, stair + g - .08, F - w * k / n - .06, F - w * k / n, z0 + rr * (k - 1), z0 + rr * k + .04, WOOD, 0, { bottom: true });
    for (const s of [-1, 1]) { const x = stair + s * (g - .04), e = z0 + rr * n; for (const q of [-.045, .045]) b.pushQuad(0, [x + q, F - .02, z0], [x + q, F - .36, z0], [x + q, base, e - .35], [x + q, base, e], RED, [Math.sign(q), 0, 0]); b.pushQuad(0, [x - .045, F - .02, z0], [x + .045, F - .02, z0], [x + .045, base, e], [x - .045, base, e], RED, [0, 1, 0]);
      ribbon(b, [[x, F + .85, z0 - .05], [x, base + .9, e - .1]], .1, RED); ribbon(b, [[x, F + .85, z0 - .05], [x, base + .9, e - .1]], .09, RED, { across: [1, 0, 0] }); for (const t of [.35, .68, 1]) { const y = F + (base - F) * t; addBox(b, x - .045, x + .045, y - .05, y + .9, z0 + (e - .1 - z0) * t - .045, z0 + (e - .1 - z0) * t + .045, RED); } }
  }
  // Painted beams: green lintel, pale panel, red plate, with brackets on every column.
  const t1 = T + .34, t2 = T + .62, t3 = T + .84;
  for (const s of [-1, 1]) {
    for (const [a, c, k, hex] of [[T - .02, t1, .12, GREEN], [t1, t2, .035, CREAM], [t2, t3, .15, RED]]) { addBox(b, -hx, hx, a, c, s * hz - k, s * hz + k, hex, 0, { bottom: k > .1 }); addBox(b, s * hx - k, s * hx + k, a, c, -hz, hz, hex, 0, { bottom: k > .1 }); }
    const mark = (q, face) => { for (const [o, m, hex] of [[.36, .045, 0xd4ccb8], [.46, .045, 0xa24a35], [.56, .045, BLUE]]) for (const v of [-1, 1]) d.pushQuad(0, ...[[-m, T + .02], [m, T + .02], [m, t1 - .03], [-m, t1 - .03]].map(([u, y]) => face(q + v * o + u, y)), hex, face === fz ? [0, 0, s] : [s, 0, 0]); };
    const fz = (u, y) => [u, y, s * (hz + .126)], fx = (u, y) => [s * (hx + .126), y, u];
    xs.forEach((x, i) => { mark(x + (i === 0 ? .1 : i === nx ? -.1 : 0), fz); bracket(b, x, s * hz, 0, s); if (i) for (const f of [1, 2]) d.pushQuad(0, ...[[-.13, t1], [.13, t1], [.2, t2], [-.2, t2]].map(([u, y]) => [xs[i - 1] + (x - xs[i - 1]) * f / 3 + u, y, s * (hz + .05)]), f % 2 ? BLUE : GREEN, [0, 0, s]); });
    zs.forEach((z, i) => { mark(z + (i === 0 ? .1 : i === nz ? -.1 : 0), fx); bracket(b, s * hx, z, s, 0); if (i) d.pushQuad(0, ...[[-.13, t1], [.13, t1], [.2, t2], [-.2, t2]].map(([u, y]) => [s * (hx + .05), y, (z + zs[i - 1]) / 2 + u]), BLUE, [s, 0, 0]); });
  }
  function bracket(k, x, z, ox, oz) { for (const [l, a, c, m, hex] of [[.55, T + .06, T + .3, .09, BLUE], [.82, T + .36, t2, .08, GREEN]]) { const A = [ox ? Math.min(0, ox * l) : -m, ox ? Math.max(0, ox * l) : m], C = [oz ? Math.min(0, oz * l) : -m, oz ? Math.max(0, oz * l) : m]; addBox(k, x + A[0], x + A[1], a, c, z + C[0], z + C[1], hex, 0, { bottom: true }); } }
  // Cross beams and a boarded ceiling seen from the floor.
  for (const x of xs.slice(1, -1)) addBox(b, x - .15, x + .15, T + .1, T + .5, -hz, hz, GREEN, 0, { bottom: true });
  b.pushQuad(0, [-hx, t3 - .05, -hz], [-hx, t3 - .05, hz], [hx, t3 - .05, hz], [hx, t3 - .05, -hz], 0x7d5442, [0, -1, 0]);
  paljak(L, { ex, ez, gx, vg, y0, y1, lift, bx: hx + .1, bz: hz + .1, yb: t3 - .02, step: .42, nu: 10, ridgeW: .34, ridgeH: .42, gable: 0x866553 });
  // Dark name board with pale strokes, tilted out under the front eave.
  { const p = plaque / 2, z = hz + .3, y = T - .34, v = (x, q) => [stair * 0 + x, y + q * .8, z + q * .22]; b.pushQuad(0, v(-p, 0), v(p, 0), v(p, 1), v(-p, 1), 0x2f3431, [0, -.2, 1]); b.pushQuad(0, ...[[-p, 0], [p, 0], [p, 1], [-p, 1]].map(([x, q]) => { const c = v(x, q); c[2] -= .08; return c; }), WOOD2, [0, 0, -1]);
    for (const [a, c, m, n] of [[-p - .07, p + .07, -.08, .06], [-p - .07, p + .07, .94, 1.08], [-p - .07, -p + .05, 0, 1], [p - .05, p + .07, 0, 1]]) b.pushQuad(0, ...[[a, m], [c, m], [c, n], [a, n]].map(([x, q]) => { const k = v(x, q); k[2] += .03; return k; }), 0x9a4a37, [0, -.2, 1]);
    for (let i = 0; i < 3; i++) for (const [a, c, m, n] of [[-.2, .2, .7, .77], [-.03, .04, .2, .85], [-.17, .17, .44, .5], [-.22, -.15, .2, .62], [.14, .21, .2, .62], [-.2, .2, .18, .24]]) d.pushQuad(0, ...[[a, m], [c, m], [c, n], [a, n]].map(([x, q]) => { const k = v(x + (i - 1) * plaque * .3, q); k[2] += .02; return k; }), 0xd9d5c6, [0, -.2, 1]); }
  // Small lamps under the beams.
  for (const x of xs.slice(1).map((q, i) => (q + xs[i]) / 2)) addBox(b, x - .1, x + .1, t3 - .2, t3 - .06, -.1, .1, 0xc9bc98, GLOW, { bottom: true });
}
