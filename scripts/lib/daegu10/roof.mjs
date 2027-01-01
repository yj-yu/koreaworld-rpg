// Korean hip and gable roof with a hanging curve, raised corners, tile rows and capped ridges.
import { surface, ribbon, tube } from '../leveled-kit.mjs';
import { lerp } from './util.mjs';

/**
 * ex, ez half eaves; rx half ridge; tg how far up the slope the gable starts; eave, ridge heights at mid span;
 * lift rise of the corners; sag 0..1 depth of the hanging curve; rows tile rows on the long side.
 */
export function paljak({ b, d }, { cx = 0, cz = 0, ex, ez, rx, tg = .66, eave, ridge, lift = 1.3, ridgeLift = .4, sag = .3, rows = 30, spans = 3, tile, row, cap, edge: rim, under, gable, wallX, wallZ, wallY, band = null, rafters = 26, thick = .28, capR = .17 }) {
  const f = t => (1 - sag) * t + sag * t * t, P = 2.6;
  const main = s => (u, t) => {            // long slopes, t from the eaves to the ridge
    const half = t < tg ? lerp(ex, rx, t / tg) : rx, e = eave + lift * Math.abs(u) ** P * Math.max(0, 1 - t / tg) ** .8, r = ridge + ridgeLift * u * u;
    const out = .35 * Math.abs(u) ** 3 * Math.max(0, 1 - t / tg);
    return [cx + u * half, lerp(e, r, f(t)), cz + s * (ez * (1 - t) + out)];
  };
  const F = main(1), side = s => (w, q) => { // short slopes up to the foot of the gable
    const [hx, hy, hz] = F(1, q * tg), out = .35 * (1 - q) * (1 - Math.abs(w) ** 3);
    return [cx + s * (hx - cx - out), hy - lift * (1 - q) ** 1.6 * (1 - Math.abs(w) ** P), cz + w * (hz - cz)];
  };
  const up = (p, h) => [p[0], p[1] + h, p[2]];
  const strip = (k, pts, w, across, hex) => ribbon(k, pts, w, hex, { across });
  for (const s of [1, -1]) {
    const m = main(s), g = side(s);
    surface(b, (u, v) => m((u * 2 - 1) * s, v), 8, 4, tile); surface(b, (u, v) => g((1 - u * 2) * s, v), 8, 2, tile);
    for (let i = 0; i < rows; i++) {
      const x = ((i + .5) / rows * 2 - 1) * ex, start = Math.abs(x) <= rx ? 1 : tg * (ex - Math.abs(x)) / (ex - rx), pts = [];
      for (let k = 0; k <= spans; k++) { const t = start * k / spans, half = t < tg ? lerp(ex, rx, t / tg) : rx; pts.push(up(m(Math.max(-1, Math.min(1, x / half)), t), .07)); }
      strip(b, pts, ex / rows * .95, [1, 0, 0], row);
    }
    const n = Math.round(rows * ez / ex);
    for (let i = 0; i < n; i++) {
      const z = ((i + .5) / n * 2 - 1) * ez, zt = ez * (1 - tg), start = Math.abs(z) <= zt ? 1 : (ez - Math.abs(z)) / (ez - zt), pts = [];
      for (let k = 0; k <= 2; k++) { const q = start * k / 2; pts.push(up(g(Math.max(-1, Math.min(1, z / lerp(ez, zt, q))), q), .07)); }
      strip(b, pts, ez / n * .95, [0, 0, 1], row);
    }
    // Edge of the eaves and the painted underside back to the wall line.
    for (const [fn, wall, flip] of [[u => m(u, 0), u => [cx + u * wallX, wallY, cz + s * wallZ], 0], [w => g(w, 0), w => [cx + s * wallX, wallY, cz + w * wallZ], 1]]) {
      for (let i = 0; i < 12; i++) { const a = i / 6 - 1, c = (i + 1) / 6 - 1, p = fn(a), q = fn(c); b.pushQuad(0, up(p, -thick), up(q, -thick), up(q, .05), up(p, .05), rim, flip ? [s, 0, 0] : [0, 0, s]);
        const lo = band == null ? p : [p[0] - (flip ? s * .22 : 0), p[1] - .2, p[2] - (flip ? 0 : s * .22)], hi = band == null ? q : [q[0] - (flip ? s * .22 : 0), q[1] - .2, q[2] - (flip ? 0 : s * .22)];
        if (band != null) b.pushQuad(0, up(lo, -thick), up(hi, -thick), up(q, -thick), up(p, -thick), band, flip ? [s, -.6, 0] : [0, -.6, s]);
        b.pushQuad(0, up(lo, -thick), up(hi, -thick), wall(c), wall(a), under, [0, -1, 0]); }
      const k = flip ? Math.round(rafters * ez / ex) : rafters;
      for (let i = 0; i < k; i++) { const u = (i + .5) / k * 2 - 1, p = up(fn(u), -thick - .05), w = wall(u); ribbon(d, [p, [w[0], w[1] - .05, w[2]]], .13, row, { across: flip ? [0, 0, 1] : [1, 0, 0] }); }
    }
    // Gable board under the ridge end.
    const x = cx + s * (rx - .25), N = 4, pr = (t, z) => [x, F(1, t)[1] - .1, cz + z * (F(1, t)[2] - cz)];
    for (let i = 0; i < N; i++) { const t0 = lerp(tg, 1, i / N), t1 = lerp(tg, 1, (i + 1) / N); b.pushQuad(0, pr(t0, 1), pr(t0, -1), pr(t1, -1), pr(t1, 1), gable, [s, 0, 0]); }
    for (const z of [1, -1]) {
      const mm = main(z), R = [1, .85, tg].map(t => up(mm(s, t), .16)), H = [tg, tg * .6, tg * .25, 0].map(t => up(mm(s, t), .14)); H.push([H[3][0] + s * .18, H[3][1] + .16, H[3][2] + z * .18]);
      tube(b, R, capR, cap, { sides: 4 }); tube(b, H, capR, cap, { sides: 4 });
      ribbon(b, R.map(p => [p[0] + s * .19, p[1] - .22, p[2]]), .42, rim);
    }
  }
  tube(b, [-1, -.6, 0, .6, 1].map(u => up(F(u, 1), .22)), capR * 1.5, cap, { sides: 4 });
  return { corner: F(1, 0), ridgeEnd: F(1, 1), at: main, side };
}

/** Curled ridge end, `s` -1 or 1 for its side. */
export function ridgeEnd(b, [x, y, z], s, h, hex, w = .3) {
  const o = [[-.55, 0], [.35, 0], [.42, .5], [.2, .62], [.5, .95], [.12, 1], [-.2, .72], [-.62, .5]].map(([p, q]) => [x + s * p * h, y + q * h]);
  for (const k of [w / 2, -w / 2]) for (const [i, j, l] of [[0, 1, 2], [0, 2, 3], [0, 3, 6], [0, 6, 7], [3, 4, 5], [3, 5, 6]]) b.pushTri(0, [...o[i], z + k], [...o[j], z + k], [...o[l], z + k], hex);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; if (i) b.pushQuad(0, [...p, z - w / 2], [...q, z - w / 2], [...q, z + w / 2], [...p, z + w / 2], hex); });
}
