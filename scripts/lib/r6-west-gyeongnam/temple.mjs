// Painted temple hall with clustered brackets, stone pagoda, lantern and patch helpers.
// Local frames: x along the front, z toward the front, y up.
import { addBox, addPolyFrustum, addStrut } from '../leveled-kit.mjs';
import { C, giwaRoof, body, outEdges, tone } from './timber.mjs';

export const P = { red: 0x7d4031, redDark: 0x5f3227, green: 0x4f7063, green2: 0x7a9488, ochre: 0xb98f4e, white: 0xcdc6b4, wall: 0xb9a888, door: 0x647566, paper: 0xa8a489 };

/** Walkable sloped strip from a (height ya) to c (height yc), in world axes. */
export const ramp = (pts, a, ya, c, yc) => { const dx = c[0] - a[0], dz = c[1] - a[1], k = (yc - ya) / (dx * dx + dz * dz); return { pts, slope: [ya, dz * k, -a[1], dx * k, -a[0]].map(v => +v.toFixed(4)) }; };

/** Bracket sets on one wall edge at the given places s. y foot, H height, out reach. */
export function brackets({ b, d }, e, at, y, H, out, { tiers = 3 } = {}) {
  e.quad(b, 0, e.len, y, y + H, .02, P.wall);
  for (const s of at) {
    const A = [.16, .04], B = [.52, out - .12], p = (q, u, o) => e.p(s + q, u, o), T = y + H;
    b.pushQuad(0, p(-A[0], y, A[1]), p(A[0], y, A[1]), p(B[0], T, B[1]), p(-B[0], T, B[1]), P.green);
    for (const k of [-1, 1]) b.pushTri(0, p(k * A[0], y, A[1]), p(k * B[0], T, B[1]), p(k * B[0], T, 0), tone(P.green, .8));
    for (let t = 0; t < tiers; t++) {
      const u = y + H * (t + .22) / tiers, o = out * (t + .7) / tiers, w = .34 + t * .1, h = H / tiers * .42;
      e.bar(d, s - w, s + w, u, u + h, o - .16, o, t % 2 ? P.green2 : tone(P.green, 1.1));
      e.quad(d, s - w, s + w, u + h * .7, u + h, o + .012, P.white);
      e.bar(d, s - .07, s + .07, u - h * .3, u + h * .75, 0, o + .24, t % 2 ? P.red : P.ochre);
    }
  }
}

/**
 * Hall on columns xs, zs with floor y. top: column top above the floor. X, Z half eave sizes,
 * rise of the roof, H bracket height, out bracket reach, sets per bay between columns.
 */
export function hall(L, { xs, zs, y, top, r = .26, X, Z, rise, H = 1.2, out = 1, per = 2, sides, g = .48, kind = 'paljak', lift = .6, ridgeLift = .3, gap = .8, rafters = .8, nu = 8, opt = {}, board = null, ridgeH = .6, lime = false, wood = P.red, round = 8, tile, rib, tiers = 3, transom = .7 }) {
  const { b, d } = L, wt = y + top, x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), by = wt + .18;
  body(L, { xs, zs, y0: y, y1: wt, r, wood, round, head: .46, base: .22, sides, opt: { wood: P.door, plaster: 0xc4b592, paper: P.paper, leaves: 4, bars: 2, ...opt } });
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const cut = i % 2 ? zs : xs, c = cut.map(v => Math.abs(v - (i === 1 || i === 2 ? cut.at(-1) : cut[0])));
    // Painted beam: green field with banded ends at each column, then the red plate beam.
    e.quad(b, -.1, e.len + .1, wt - .44, wt - .03, .115, P.green);
    for (const s of c) for (const [o, w, hex] of [[.42, .1, P.white], [.58, .13, 0x9a4634], [.76, .08, P.ochre]]) for (const q of [-1, 1]) { const m = s + q * o; if (m > 0 && m < e.len) e.quad(d, m - w / 2, m + w / 2, wt - .43, wt - .04, .125, hex); }
    // Transom beam above the door leaves.
    if (transom) e.quad(b, 0, e.len, y + top * transom, y + top * transom + .2, .01, tone(P.door, .92));
    e.bar(b, -.35, e.len + .35, wt, by, -.24, .3, tone(P.red, 1.05));
    const at = []; c.sort((p, q) => p - q).forEach((s, k) => { at.push(s); if (k + 1 < c.length) for (let j = 1; j <= per; j++) at.push(s + (c[k + 1] - s) * j / (per + 1)); });
    if (H > .5) { brackets(L, e, at, by, H, out, { tiers }); e.bar(b, -out, e.len + out, by + H - .06, by + H + .14, out - .16, out + .02, P.green); } else e.quad(b, 0, e.len, by, by + H, .02, P.wall);
  });
  const wx = x1 + out, wz = z1 + out, f = t => .6 * t + .4 * t * t, t0 = Math.min(Z - wz, kind === 'matbae' ? Z : X - wx) / Z, ye = by + H + .4 - rise * f(t0);
  const roof = giwaRoof(L, { X, Z, y: ye, h: rise, g, kind, lift, ridgeLift, wx, wz, nu, gap, rafters, rafterR: .09, flat: true, soffit: tone(P.green2, .95), rafter: P.green, gable: 0x8c5140, lime, ridgeH, ridgeW: .42, ornament: .6, ribW: .12, ...(tile ? { tile } : {}), ...(rib ? { rib } : {}) });
  if (board) { const [w, h] = board, u = wt - .2, z = z1 + out * .55 + .3;
    b.pushQuad(0, [-w / 2, u, z], [w / 2, u, z], [w / 2, u + h, z + .28], [-w / 2, u + h, z + .28], 0x23211f, [0, -.2, 1]);
    d.pushQuad(0, [-w / 2 + .1, u + .1, z + .05], [w / 2 - .1, u + .1, z + .05], [w / 2 - .1, u + h - .1, z + .27], [-w / 2 + .1, u + h - .1, z + .27], 0x33302b, [0, -.2, 1]);
    for (const [a, c] of [[u - .02, u + .09], [u + h - .09, u + h + .02]]) d.pushQuad(0, [-w / 2 - .1, a, z + .06], [w / 2 + .1, a, z + .06], [w / 2 + .1, c, z + .29], [-w / 2 - .1, c, z + .29], P.ochre, [0, -.2, 1]); }
  return { ...roof, ye, by, wt };
}

/** Square stone pagoda. tiers: [[body half width, body height, roof half width, roof height], ...]. */
export function squarePagoda({ b, d }, cx, cz, y, { base = [[1.35, .3], [1.05, .75], [1.2, .16], [.82, .75], [.95, .16]], tiers, hex = 0xa7a195, finial = 1.1, skirt = 1 }) {
  let u = y; base.forEach(([w, h], i) => { addBox(b, cx - w, cx + w, u - (i ? 0 : skirt), u + h, cz - w, cz + w, tone(hex, i % 2 ? .97 : 1.05)); if (i % 2 && h > .4) for (const k of [-1, 0, 1]) for (const s of [-1, 1]) { const o = w * .9 * k; addBox(d, cx + o - .07, cx + o + .07, u, u + h, cz + s * w - .03, cz + s * w + .03, tone(hex, 1.08)); addBox(d, cx + s * w - .03, cx + s * w + .03, u, u + h, cz + o - .07, cz + o + .07, tone(hex, 1.08)); } u += h; });
  for (const [w, h, R, rh] of tiers) {
    addBox(b, cx - w, cx + w, u, u + h, cz - w, cz + w, hex); for (const s of [-1, 1]) for (const q of [-1, 1]) addBox(d, cx + s * w - .06 - (s > 0 ? .05 : -.05), cx + s * w + .06 - (s > 0 ? .05 : -.05), u, u + h, cz + q * w - .02, cz + q * w + .02, tone(hex, 1.1)); u += h;
    const n = 3, ch = rh * .4; for (let i = 0; i < n; i++) { const m = w + (R * .86 - w) * (i + 1) / n; addBox(b, cx - m, cx + m, u + ch * i / n, u + ch * (i + 1) / n, cz - m, cz + m, tone(hex, .84 + i * .05), 0, { bottom: true }); } u += ch;
    const e = rh * .16, top = w * .78, rows = [[R, e, .1 * R], [R * .66 + top * .34, e + rh * .2, .03 * R], [top, rh * .6, 0]];
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, pt = (q, r, v, lf) => { const lx = q * r, lz = r; return [cx + lx * Math.cos(a) + lz * Math.sin(a), u + v + Math.abs(q) * lf, cz - lx * Math.sin(a) + lz * Math.cos(a)]; };
      for (const [q0, q1] of [[-1, 0], [0, 1]]) { b.pushQuad(0, pt(q0, R, 0, .1 * R), pt(q1, R, 0, .1 * R), pt(q1, R, e, .1 * R), pt(q0, R, e, .1 * R), tone(hex, 1.04)); b.pushQuad(0, pt(q0, R * .86, 0, 0), pt(q1, R * .86, 0, 0), pt(q1, R, 0, .1 * R), pt(q0, R, 0, .1 * R), tone(hex, .75));
        for (let i = 0; i < 2; i++) b.pushQuad(0, pt(q0, rows[i][0], rows[i][1], rows[i][2]), pt(q1, rows[i][0], rows[i][1], rows[i][2]), pt(q1, rows[i + 1][0], rows[i + 1][1], rows[i + 1][2]), pt(q0, rows[i + 1][0], rows[i + 1][1], rows[i + 1][2]), tone(hex, 1.1 - i * .06)); } }
    u += rh * .6; addBox(b, cx - top, cx + top, u - .06, u, cz - top, cz + top, hex);
  }
  if (finial) { addBox(b, cx - .3, cx + .3, u, u + .22, cz - .3, cz + .3, hex); addPolyFrustum(b, { cx, cz, y0: u + .22, y1: u + .42, r0: .26, r1: .14, sides: 8, hex }); for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx, cz, y0: u + .45 + i * finial * .2, y1: u + .55 + i * finial * .2, r0: .2 - i * .03, r1: .2 - i * .03, sides: 8, hex: tone(hex, .92) }); addPolyFrustum(b, { cx, cz, y0: u + .4, y1: u + .4 + finial, r0: .06, r1: .02, sides: 5, hex: 0x5a5650 }); }
  return u;
}

/** Eight sided stone lantern, h metres tall. */
export function lantern({ b, d }, cx, cz, y, h = 3, hex = 0xa7a195, sides = 8, skirt = .6) {
  const k = h / 3, f = (a, c, r0, r1, q = hex, m = b) => addPolyFrustum(m, { cx, cz, y0: y + a * k, y1: y + c * k, r0: r0 * k, r1: r1 * k, sides, hex: q });
  addBox(b, cx - .62 * k, cx + .62 * k, y - skirt, y + .16 * k, cz - .62 * k, cz + .62 * k, tone(hex, .95)); f(.16, .4, .52, .28); f(.4, 1.42, .17, .15); f(1.42, 1.64, .2, .48); f(1.64, 2.16, .31, .31, tone(hex, .95)); f(2.16, 2.24, .6, .66, tone(hex, .85)); f(2.24, 2.62, .66, .16); f(2.62, 3, .13, .05);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 8 * (sides === 8 ? 1 : 0), R = .31 * k * Math.cos(Math.PI / sides) + .012, c = Math.cos(a), s = Math.sin(a), w = .1 * k, p = (o, v) => [cx + c * R - s * o, y + v * k, cz + s * R + c * o]; d.pushQuad(0, p(-w, 1.72), p(w, 1.72), p(w, 2.08), p(-w, 2.08), 0x2a2825, [c, 0, s]); }
}

/** Corner prop: a slim post under the hip rafter on a tall stone foot. */
export function cornerProps({ b }, x, z, y0, y1, hex = P.red, r = .11) { for (const s of [-1, 1]) for (const q of [-1, 1]) { addPolyFrustum(b, { cx: s * x, cz: q * z, y0: y0 - .3, y1: y0 + .7, r0: .24, r1: .16, sides: 6, hex: C.granite }); addStrut(b, [s * x, y0 + .6, q * z], [s * x, y1, q * z], r, hex); } }
