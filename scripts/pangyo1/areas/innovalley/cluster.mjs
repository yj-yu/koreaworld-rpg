// Pangyo Inno Valley Cluster: ten storeys above ground, three below, 151,345 m2, 11,966 m2 of footprint, finished 2011 (Junglim Architecture, POSCO A&C).
// The six footprints add up to that built-up area, the POSCO office included. After the architect's published photographs, looked at only: a silver band runs
// round each front and dips under the raised bridges, glass boxes stand out of the street side, brown louvres and a dark slanted line mark the park side,
// end walls are white metal with round windows. Outlines are mapped (OpenStreetMap, ODbL). Seen in a photograph: blocks A to C. E, F and the POSCO office (Pangyo-ro 255) follow the same pattern.
// Storey height, places of the boxes, the bridge between E and F and the low hall beside the POSCO office are estimates.
import { edge, ringArea, offset, along, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, columns, rail } from '../../../lib/district/facades.mjs';

const H = 4.35, WHITE = 0xe2e5e6, SILVER = 0xc3c9cc, DARK = 0x3b4247, BRONZE = 0x5a5650, STREET = 0x557389, PARK = 0x4b6b84;
const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
/** Straight or slanted flat bar between two points [s, y] of a front. */
const line = (b, e, [s0, y0], [s1, y1], w, o, hex) => { const l = Math.hypot(s1 - s0, y1 - y0), u = -(y1 - y0) / l * w / 2, v = (s1 - s0) / l * w / 2, n = e.p(0, 0, 1).map((c, i) => c - e.p(0, 0, 0)[i]); b.pushQuad(0, e.p(s0 - u, y0 - v, o), e.p(s0 + u, y0 + v, o), e.p(s1 + u, y1 + v, o), e.p(s1 - u, y1 - v, o), hex, n); };

/** Outline of a front, a list of [distance in from its end, end 0 or 1, height]: up one end, round the corner, across, down the other. */
function profile(yb, yt, ends, w = 0) {
  const half = ({ lean = 0, square }, end) => {
    const r = square ? 0 : 3.2 - w, at = y => lean * (y - yb) / (yt - yb) + (square ? 0 : w), top = yt - w, pts = [[at(yb), end, yb]];
    if (!r) return [...pts, [at(top), end, top]];
    for (let k = 0; k <= 4; k++) { const t = k / 4, c = at(top); pts.push([at(top - r) * (1 - t) ** 2 + 2 * c * t * (1 - t) + (c + r) * t * t, end, (top - r) * (1 - t) ** 2 + 2 * top * t * (1 - t) + top * t * t]); }
    return pts;
  };
  return [...half(ends[0], 0), ...half(ends[1], 1).reverse()];
}
/** One ten storey block. S and P are its street and park fronts, first ends together. */
export function block(a, { S, P, G, ends, boxes = [], slant, louvres = [], discs = 7 }) {
  const y0 = a.up(G), y1 = y0 + H, yb = y0 + 2 * H, yt = y0 + 10 * H + 1.3, ring = [S[0], S[1], P[1], P[0]], sign = ringArea(ring) > 0 ? 1 : -1;
  const front = { street: edge(a.at(S[0]), a.at(S[1]), sign), park: edge(a.at(P[0]), a.at(P[1]), -sign) }, shape = profile(yb, yt, ends), inner = profile(yb, yt, ends, .95);
  const on = (e, [d, end, y], o) => e.p(end ? e.len - d : d, y, o), C = a.at(along(along(S[0], S[1], .5), along(P[0], P[1], .5), .5)), away = (p, q) => { const m = lerp(p, q, .5); return [m[0] - C[0], 0, m[2] - C[1]]; };
  // White skin over the ends and the roof, silver band round both fronts.
  for (let i = 0; i + 1 < shape.length; i++) {
    const p = shape[i], q = shape[i + 1], [s, t, u, v] = [on(front.street, p, .8), on(front.street, q, .8), on(front.park, q, .8), on(front.park, p, .8)], flat = Math.abs(p[2] - q[2]) < .01 && p[1] !== q[1];
    const end = !flat && (i === 0 || i === shape.length - 2) ? ends[p[1]] : null;
    if (!(end && (end.glass || end.square))) a.b.pushQuad(0, s, t, u, v, flat ? 0xb3b7b7 : WHITE, flat ? [0, 1, 0] : away(s, v).map((c, k) => k === 1 ? .35 * Math.hypot(...away(s, v)) : c));
    if (end?.square) continue;
    for (const e of Object.values(front)) {
      const n = e.p(0, 0, 1).map((c, k) => c - e.p(0, 0, 0)[k]), A = inner[i], B = inner[i + 1], m = lerp(on(e, A, 0), on(e, B, 0), .5), c = e.p(e.len / 2, y0 + 5 * H);
      a.b.pushQuad(0, on(e, p, .8), on(e, q, .8), on(e, B, .8), on(e, A, .8), SILVER, n);
      a.b.pushQuad(0, on(e, A, .8), on(e, B, .8), on(e, B, 0), on(e, A, 0), 0x8c9498, c.map((v, k) => v - m[k]));
    }
  }
  a.slab(ring, G + 2 * H, 0xc9cccb, { down: true });
  // Where a front is cut off at height y, and how high it reaches at s.
  const cut = (e, y) => [0, 1].map(k => { const r = inner.filter(p => p[1] === k), j = r.findIndex((p, i) => i && (p[2] - y) * (r[i - 1][2] - y) <= 0), t = j < 1 ? 0 : (y - r[j - 1][2]) / (r[j][2] - r[j - 1][2] || 1), d = j < 1 ? r[0][0] : r[j - 1][0] + (r[j][0] - r[j - 1][0]) * t; return k ? e.len - d : d; });
  const reach = (e, s) => { let lo = yb, hi = yt - .95; for (let i = 0; i < 12; i++) { const y = (lo + hi) / 2, [l, r] = cut(e, y); if (s >= l && s <= r) lo = y; else hi = y; } return lo; };
  const wall = (e, street) => {
    const low = street ? y1 : yb, pts = inner.map(p => on(e, p, 0)), n = e.p(0, 0, 1).map((c, k) => c - e.p(0, 0, 0)[k]);
    for (let i = 1; i + 1 < pts.length; i++) { const [p, q, r] = [pts[0], pts[i], pts[i + 1]], u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...c) > .01) c[0] * n[0] + c[2] * n[2] > 0 ? a.b.pushTri(GLASS, p, q, r, street ? STREET : PARK) : a.b.pushTri(GLASS, p, r, q, street ? STREET : PARK); }
    if (street) e.quad(a.b, 0, e.len, y1, yb, 0, 0x3f5563, GLASS);
    const N = Math.round(e.len / 1.6), w = e.len / N;
    for (let c = 1; c < N; c++) e.quad(c % 3 ? a.d : a.b, c * w - .045, c * w + .045, low, reach(e, c * w), .05, street ? 0x515c64 : BRONZE);
    for (let f = street ? 1 : 2; f < 10; f++) {
      const y = y0 + f * H, [l, r] = f < 2 ? [0, e.len] : cut(e, y + .4);
      if (street) { e.quad(a.b, l, r, y - .07, y + .07, .06, 0x515c64); e.quad(a.d, l, r, y + .9, y + .98, .05, 0x515c64); e.quad(a.d, l, r, y + 3.2, y + 3.28, .05, 0x515c64); }
      else { e.quad(a.b, l, r, y - .4, y + .4, .03, 0x9db3bc); e.quad(a.d, l, r, y + 1.1, y + 1.18, .06, BRONZE); }
      for (let c = 0; c < N; c++) if (f > 1 && a.rnd() < .09) { const k = Math.min(3, N - c), s = c * w + .1, t = (c + k) * w - .1; if (s > l && t < r && reach(e, t) > y + H && reach(e, s) > y + H) e.quad(a.b, s, t, y + 1, y + 3.1, .02, 0x566a73, GLOW); c += k; }
      if (!street && f < 10) for (const s of louvres) if (reach(e, s * e.len + 2.8) > y + 3.6) { e.quad(a.b, s * e.len, s * e.len + 2.8, y + .75, y + 3.6, .08, 0x5f5143); for (let k = 1; k < 5; k++) e.quad(a.d, s * e.len, s * e.len + 2.8, y + .75 + k * .55, y + .8 + k * .55, .1, 0x3f362d); }
    }
  };
  wall(front.street, true); wall(front.park, false);
  ends.forEach((k, i) => {
    if (k.square) return;
    const e = edge(a.at(i ? S[1] : S[0]), a.at(i ? P[1] : P[0]), i ? sign : -sign), L = k.lean || 0, U = yt - 3.2;
    if (k.glass) { // the folded end of a street front
      e.quad(a.b, 0, e.len, yb, U, .75, STREET, GLASS); e.quad(a.b, 0, e.len, y1, yb, 0, 0x3f5563, GLASS); fin(a.b, e, 0, e.len, yb - .3, yb + .3, 0, .85, SILVER); const N = Math.round(e.len / 1.6);
      for (let c = 0; c <= N; c++) e.quad(c % 3 ? a.d : a.b, Math.max(0, e.len * c / N - .045), Math.min(e.len, e.len * c / N + .045), yb, U, .8, 0x515c64);
      for (let f = 3; f < 10; f++) { e.quad(a.b, 0, e.len, y0 + f * H - .07, y0 + f * H + .07, .82, 0x515c64); e.quad(a.d, 0, e.len, y0 + f * H + .9, y0 + f * H + .98, .81, 0x515c64); }
      for (const [s, f] of [[.25, 7], [.6, 4]]) glassBox(a, e, s * e.len, y0 + f * H + .3, .75, 1);
      return;
    }
    const spot = (s, y, o = .08) => e.p(s, y, o - L * (y - yb) / (yt - yb)), n = e.p(0, L / (yt - yb), 1).map((c, j) => c - e.p(0, 0, 0)[j]);
    for (let j = 0; j < discs; j++) { // round windows
      const s = e.len * (.08 + .84 * ((j * .618 + .2) % 1)), y = yb + 3 + (U - yb - 5) * ((j * .37 + .15) % 1), r = [.8, 1.3, .6][j % 3], p = Array.from({ length: 8 }, (_, q) => spot(s + r * Math.cos(q * Math.PI / 4), y + r * Math.sin(q * Math.PI / 4)));
      a.b.pushQuad(GLASS, p[0], p[1], p[2], p[3], 0x33454f, n); a.b.pushQuad(GLASS, p[0], p[3], p[4], p[7], 0x33454f, n); a.b.pushQuad(GLASS, p[4], p[5], p[6], p[7], 0x33454f, n);
    }
    const m = e.len * .4, band = [[m, yb + 6], [m + 2, yb + 17], [m, yb + 23], [m, U]]; // the crooked strip of light
    for (let j = 0; j < 3; j++) { const [p, q] = [band[j], band[j + 1]]; a.b.pushQuad(GLOW, spot(p[0], p[1]), spot(q[0], q[1]), spot(q[0] + .8, q[1]), spot(p[0] + .8, p[1]), 0x7f95a8, n); }
    a.b.pushQuad(GLASS, spot(e.len * .7, yb + .5), spot(e.len * .7, U), spot(e.len * .7 + 5, U), spot(e.len * .7 + 5, yb + .5), 0x3d566a, n);
    for (let f = 2; f < 10; f++) a.b.pushQuad(0, spot(e.len * .7, y0 + f * H + .5, .12), spot(e.len * .7, y0 + f * H + .8, .12), spot(e.len * .7 + 5, y0 + f * H + .8, .12), spot(e.len * .7 + 5, y0 + f * H + .5, .12), 0x8fa0a8, n);
    for (let y = yb + 1.5; y < U; y += 1.45) a.d.pushQuad(0, spot(0, y, .03), spot(0, y + .05, .03), spot(e.len, y + .05, .03), spot(e.len, y, .03), 0xb4babc, n);
  });
  for (const [s, f, k] of boxes) glassBox(a, front.street, s * front.street.len, y0 + f * H + .3, 0, k);
  if (slant) for (const e of Object.values(front)) { const s = slant * e.len; line(a.b, e, [s, yb], [Math.min(e.len * .97, s + 9), y0 + 9.6 * H], .5, .12, DARK); }
  // Two storeys set back under the block, a white floor edge between them and columns on the park side.
  const lo = a.groundSpan(ring)[0] - 2, back = offset(ring, -1.8);
  a.walls(back, e => shopfront(a, e, { low: lo, top: G + 2 * H, bay: 3.2, lit: .4, wall: WHITE }));
  a.slab(offset(ring, -.1), G + H, 0xc9cccb, { down: true }); a.slab(offset(ring, -.1), G + H + .5, 0xa8a59c); a.walls(offset(ring, -.1), e => { e.quad(a.b, 0, e.len, y1, y1 + .5, 0, WHITE); });
  const post = offset(ring, -.9), k = Math.round(front.park.len / 9); columns(a, Array.from({ length: k + 1 }, (_, i) => along(post[3], post[2], i / k)), lo, G + 2 * H, .4);
  rail(a, [front.park.p(.3, y1 + .5, -.25), front.park.p(front.park.len - .3, y1 + .5, -.25)], { gap: 4 });
  const mid = along(along(S[0], S[1], .5), along(P[0], P[1], .5), .5), core = ring.map(p => lerp(mid, p, .42)), T = G + 10 * H + 1.3;
  a.walls(core, e => { e.quad(a.b, 0, e.len, a.up(T), a.up(T) + 3.6, 0, 0xb9bebf); for (let i = 1; i < 6; i++) e.quad(a.d, 0, e.len, a.up(T) + i * .6, a.up(T) + i * .6 + .07, .02, 0x868d90); });
  a.slab(ring.map(p => lerp(mid, p, .78)), T + .07, 0x72814f); // roof garden round the machines, as in aerial photographs
  a.slab(core, T + 3.6, 0x999c9b); a.mass(core, T, T + 3.6, 0xb0b5b6, { wall: 10, open: true });
  a.mass(ring, lo, T, 0x8fa3b0);
  return T - a.groundSpan(ring)[1];
}
/** Glass box standing out of a front, with a strip of coloured light beside it. */
function glassBox(a, e, s, y, o, k) {
  const w = 6.4, h = 3.5, out = o + 2.3, side = k < 0 ? [s - 9, s - .1] : [s + w + .1, s + w + 9];
  e.quad(a.b, s, s + w, y, y + h, out, 0x86a0a8, GLASS); const p = e.p(0, 0), q = e.p(1, 0), t = q.map((v, i) => v - p[i]);
  for (const [c, g] of [[s, -1], [s + w, 1]]) a.b.pushQuad(GLASS, e.p(c, y, o), e.p(c, y + h, o), e.p(c, y + h, out), e.p(c, y, out), 0x4d6c70, t.map(v => v * g));
  a.b.pushQuad(0, e.p(s, y, o), e.p(s, y, out), e.p(s + w, y, out), e.p(s + w, y, o), 0x2c4a4a, [0, -1, 0]); a.b.pushQuad(0, e.p(s, y + h, o), e.p(s, y + h, out), e.p(s + w, y + h, out), e.p(s + w, y + h, o), 0x8c9596, [0, 1, 0]);
  for (const v of [y, y + h - .16]) e.quad(a.b, s, s + w, v, v + .16, out + .03, DARK);
  for (let c = 0; c <= 6; c++) e.quad(a.d, Math.max(s, s + c * w / 6 - .05), Math.min(s + w, s + c * w / 6 + .05), y, y + h, out + .04, DARK);
  if (side[0] > .5 && side[1] < e.len - .5) e.quad(a.b, ...side, y + .1, y + .55, o + .14, Math.abs(k) === 1 ? 0xe0a13e : 0xcf4a7d);
}
/**
 * Bridge between two blocks, storeys `from` to `to`, open underneath. Corners: street side first end, second end, then the park side.
 * dip: the silver band of the street front runs along its lower edge and glass hangs below it.
 */
export function bridge(a, { S, P, G, from, to, dip = false }) {
  const ring = [S[0], S[1], P[1], P[0]], sign = ringArea(ring) > 0 ? 1 : -1, y = f => a.up(G) + f * H, e = edge(a.at(S[0]), a.at(S[1]), sign), r = edge(a.at(P[0]), a.at(P[1]), -sign), top = to === 10 ? G + 10 * H + 1.3 : G + to * H, low = dip ? 1 : from;
  a.slab(ring, top, 0xa9adac); a.slab(ring, G + low * H, 0xa98457, { down: true });
  if (dip) {
    e.quad(a.b, 0, e.len, y(from), y(to), 0, 0x9d9a8e); // small openings, every second one, over the band
    const n = Math.round(e.len / 2.2), w = e.len / n;
    for (let f = 0; f < (to - from) * 2; f++) for (let c = f % 2; c < n; c += 2) e.quad(a.b, c * w + .5, c * w + 1.7, y(from) + f * H / 2 + .25, y(from) + (f + 1) * H / 2 - .1, .04, 0x36434a, GLASS);
    fin(a.b, e, 0, e.len, y(from) - .5, y(from) + .45, 0, .8, SILVER);
    e.quad(a.b, 0, e.len, y(1), y(from) - .5, 0, 0x3f5563, GLASS); for (let c = 0; c <= n; c++) e.quad(a.b, Math.max(0, c * w - .045), Math.min(e.len, c * w + .045), y(1), y(from) - .5, .05, 0x515c64);
    e.quad(a.b, 0, e.len, y(2) - .07, y(2) + .07, .06, 0x515c64); e.quad(a.b, 0, e.len, y(1), y(1) + .4, .07, WHITE);
  } else {
    e.quad(a.b, 0, e.len, y(from), a.up(top) - .95, 0, STREET, GLASS); fin(a.b, e, 0, e.len, a.up(top) - .95, a.up(top), 0, .8, SILVER); fin(a.b, e, 0, e.len, y(from) - .2, y(from) + .35, 0, .3, DARK);
    for (let f = from + 1; f < to; f++) e.quad(a.b, 0, e.len, y(f) - .07, y(f) + .07, .06, 0x515c64);
    const n = Math.round(e.len / 1.6); for (let c = 0; c <= n; c++) e.quad(a.b, Math.max(0, e.len * c / n - .045), Math.min(e.len, e.len * c / n + .045), y(from), a.up(top) - .95, .05, 0x515c64);
  }
  // Park side: hanging garden behind an open steel and glass front, timber edge.
  r.quad(a.b, 0, r.len, y(low), a.up(top), 0, 0x53717f, GLASS); fin(a.b, r, 0, r.len, y(from) - .5, y(from) + .5, 0, .35, dip ? WHITE : 0xa98457); fin(a.b, r, 0, r.len, a.up(top) - .5, a.up(top) + .1, 0, .7, SILVER);
  for (let f = low + 1; f < to; f++) if (f !== from) r.quad(a.b, 0, r.len, y(f) - .1, y(f) + .1, .06, BRONZE);
  const n = Math.max(2, Math.round(r.len / 2.4)); for (let c = 0; c <= n; c++) r.quad(a.b, Math.max(0, r.len * c / n - .08), Math.min(r.len, r.len * c / n + .08), y(low), a.up(top) - .5, .05, BRONZE);
  a.mass(ring, G + low * H, top, 0x93a4ab, { open: true });
}
/** One storey glass hall. */
export function hall(a, ring, G, h = 5.2) {
  const lo = a.groundSpan(ring)[0] - 2; a.walls(ring, e => { if (e.len > 1) shopfront(a, e, { low: lo, top: G + h, bay: 3, lit: .6, wall: WHITE }); });
  a.slab(ring, G + h, 0x7c8c66);
}

const S = 47, N = 45.8, dip = { lean: 5.5 }, up = {}, cut = { square: true };
const A = { S: [[10771, 18153.3], [10793.7, 18144.6]], P: [[10746.6, 18128.2], [10782.3, 18113.5]] };
const B = { S: [[10810.2, 18138.3], [10865.7, 18116.9]], P: [[10799.5, 18107], [10853.4, 18085.9]] };
const C = { S: [[10893.3, 18106.7], [10945.3, 18092.5]], P: [[10880.9, 18074.8], [10931.2, 18055.2]] };
const D = { S: [[11041.7, 18020.3], [11069, 18076.3]], P: [[10996.1, 18037.5], [11015.6, 18085.1]] };
const E = { S: [[10972, 17960], [11017, 17994.6]], P: [[10951.3, 17989], [10992.4, 18018.1]] };
const F = { S: [[10932.2, 17931.3], [10956.7, 17949.2]], P: [[10912, 17960], [10936.2, 17977.9]] };
const lot = (b, m = 3) => offset([b.S[0], b.S[1], b.P[1], b.P[0]], m);
export const lots = { a: lot(A), b: lot(B), c: lot(C), posco: offset([[11041.7, 18020.3], [11049.1, 18029], [11062.9, 18048.5], [11069.6, 18063], [11069, 18076.3], [11015.6, 18085.1], [10996.1, 18037.5]], 3), e: offset([[10972, 17960], [11017, 17994.6], [11041.7, 18020.3], [11026, 18025.7], [11006.2, 18005.7], [10992.4, 18018.1], [10951.3, 17989]], 3), f: offset([[10932.2, 17931.3], [10972, 17960], [10951.3, 17989], [10912, 17960]], 3) };
export const build = {
  a: a => ({ h: block(a, { ...A, G: S, ends: [{ glass: true }, cut], boxes: [[.45, 3, 2]], louvres: [.2, .6], discs: 0 }) }),
  b(a) {
    bridge(a, { S: [A.S[1], B.S[0]], P: [[10789.3, 18132.3], [10805.9, 18126.1]], G: S, from: 6, to: 10 });
    bridge(a, { S: [B.S[1], C.S[0]], P: [[10859, 18100.2], [10886.5, 18089.6]], G: S, from: 3, to: 5, dip: true });
    return { h: block(a, { ...B, G: S, ends: [cut, up], boxes: [[.08, 5, 1], [.3, 4, -1], [.34, 6, 1], [.55, 4, -1], [.7, 8, -2], [.8, 3, -1]], slant: .08, louvres: [.52, .72] }) };
  },
  c: a => ({ h: block(a, { ...C, G: S, ends: [dip, up], boxes: [[.24, 7, 1], [.13, 4, 2], [.76, 6, -1]], slant: .6, louvres: [.28, .4, .74] }) }),
  posco(a) {
    hall(a, [[11017, 17994.6], [11041.7, 18020.3], [11026, 18025.7], [11006.2, 18005.7]], N); a.mass([[11017, 17994.6], [11041.7, 18020.3], [11026, 18025.7], [11006.2, 18005.7]], N - 3, N + 5.2, 0x8c9b86);
    const bow = [[11041.7, 18020.3], [11049.1, 18029], [11062.9, 18048.5], [11069.6, 18063], [11064.3, 18065.7]]; hall(a, bow, N - 1); a.mass(bow, N - 4, N + 4.2, 0x8c9b86);
    return { h: block(a, { ...D, G: 45.6, ends: [dip, { glass: true }], boxes: [[.2, 6, 1], [.5, 4, 2], [.72, 7, -1]], slant: .55, louvres: [.2, .34, .7], discs: 9 }) };
  },
  e(a) {
    bridge(a, { S: [F.S[1], E.S[0]], P: [[10948.7, 17960.4], [10963.9, 17971.5]], G: N, from: 3, to: 5, dip: true });
    return { h: block(a, { ...E, G: N, ends: [dip, up], boxes: [[.25, 7, 1], [.42, 4, 2], [.7, 6, -1]], slant: .55, louvres: [.3, .44, .74] }) };
  },
  f: a => ({ h: block(a, { ...F, G: N, ends: [up, up], boxes: [[.14, 6, 1], [.55, 4, -2]], slant: .4, louvres: [.2, .7] }) }),
};
