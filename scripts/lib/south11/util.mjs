// Shapes shared by the south11 places. Only faces that can be seen are drawn.
import { edge, ringArea, slab, ribbon } from '../leveled-kit.mjs';

/** Colour shade: every channel varied by up to a. */
export const toner = rnd => (h, a = .05) => { const k = 1 - a + rnd() * a * 2; return [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((h >> n & 255) * k)) << n, 0); };

/** Plan frame: (u, v) in metres along two square axes to world [x, z]. */
export const frame = (ox, oz, dx, dz) => { const l = Math.hypot(dx, dz), a = dx / l, b = dz / l; return (u, v) => [ox + u * a + v * b, oz + u * b - v * a]; };

/** Edge from plan point p to q whose outside faces away from plan point c. */
export function face(p, q, c) {
  const e = edge(p, q, 1), m = e.p(e.len / 2, 0, 1), k = e.p(e.len / 2, 0, -1);
  return Math.hypot(m[0] - c[0], m[2] - c[1]) > Math.hypot(k[0] - c[0], k[2] - c[1]) ? e : edge(p, q, -1);
}

/** Wall cut into cladding boards or panels w by h, with rectangular holes [s0, s1, y0, y1]. */
export function panels(b, e, { s0 = 0, s1 = e.len, y0, y1, w = 4, h = 1.6, o = 0, hex, tone, a = .05, holes = [], stagger = false }) {
  const cut = (from, to, step, k) => { const n = Math.max(1, Math.round((to - from) / step)); return [...Array(n + 1)].map((_, i) => from + (to - from) * i / n).concat(holes.flatMap(q => [q[k], q[k + 1]]).filter(x => x > from + .01 && x < to - .01)).sort((p, q) => p - q).filter((x, i, l) => !i || x - l[i - 1] > .02); };
  const S = cut(s0, s1, w, 0), Y = cut(y0, y1, h, 2);
  for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < S.length; i++) {
    const cs = (S[i] + S[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2;
    if (holes.some(q => cs > q[0] && cs < q[1] && cy > q[2] && cy < q[3])) continue;
    e.quad(b, S[i], S[i + 1], Y[j], Y[j + 1], o, tone(hex, a));
  }
}

/** Fine joint lines every w and h metres, left out over the holes. */
export function joints(d, e, { s0 = 0, s1 = e.len, y0, y1, w, h, hex, o = .012, t = .03, holes = [] }) {
  const parts = (from, to, hit) => { let r = [[from, to]]; for (const [a, c] of hit) r = r.flatMap(([p, q]) => c <= p || a >= q ? [[p, q]] : [[p, a], [c, q]].filter(x => x[1] - x[0] > .05)); return r; };
  if (h) for (let y = y0 + h; y < y1 - .1; y += h) for (const [p, q] of parts(s0, s1, holes.filter(k => y > k[2] && y < k[3]))) e.quad(d, p, q, y - t / 2, y + t / 2, o, hex);
  if (w) for (let s = s0 + w; s < s1 - .1; s += w) for (const [p, q] of parts(y0, y1, holes.filter(k => s > k[0] && s < k[1]).map(k => [k[2], k[3]]))) e.quad(d, s - t / 2, s + t / 2, p, q, o, hex);
}

/** Opening set back from the wall: four sides and the pane. */
export function recess(b, e, s0, s1, y0, y1, depth, { side, pane, o = 0, bucket = 0, floor = true }) {
  const i = o - depth, q = (a, c, d, f, n) => b.pushQuad(0, a, c, d, f, side, n);
  const out = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  if (pane != null) b.pushQuad(bucket, e.p(s0, y0, i), e.p(s0, y1, i), e.p(s1, y1, i), e.p(s1, y0, i), pane, out);
  q(e.p(s0, y0, o), e.p(s0, y1, o), e.p(s0, y1, i), e.p(s0, y0, i), [e.dx, 0, e.dz]);
  q(e.p(s1, y0, o), e.p(s1, y1, o), e.p(s1, y1, i), e.p(s1, y0, i), [-e.dx, 0, -e.dz]);
  q(e.p(s0, y1, o), e.p(s1, y1, o), e.p(s1, y1, i), e.p(s0, y1, i), [0, -1, 0]);
  if (floor) q(e.p(s0, y0, o), e.p(s1, y0, o), e.p(s1, y0, i), e.p(s0, y0, i), [0, 1, 0]);
}

/** Bars over a pane: nx upright and ny level divisions, flat strips just in front. */
export function bars(b, e, s0, s1, y0, y1, o, nx, ny, hex, t = .06) {
  for (let i = 0; i <= nx; i++) { const s = s0 + (s1 - s0) * i / nx; e.quad(b, Math.max(s0, s - t / 2), Math.min(s1, s + t / 2), y0, y1, o, hex); }
  for (let j = 0; j <= ny; j++) { const y = y0 + (y1 - y0) * j / ny; e.quad(b, s0, s1, Math.max(y0, y - t / 2), Math.min(y1, y + t / 2), o + .01, hex); }
}

/** Walls of a plan ring; each(edge, i) gets outward facing edges. */
export function around(ring, each) {
  const out = ringArea(ring) > 0 ? 1 : -1;
  ring.forEach((p, i) => each(edge(p, ring[(i + 1) % ring.length], out), i));
}

/** Coping on a flat roof edge: top strip and inner face down to the roof. */
export function coping(b, ring, y, roofY, w, hex) {
  around(ring, e => {
    b.pushQuad(0, e.p(0, y, .04), e.p(e.len, y, .04), e.p(e.len, y, -w), e.p(0, y, -w), hex, [0, 1, 0]);
    b.pushQuad(0, e.p(0, roofY, -w), e.p(0, y, -w), e.p(e.len, y, -w), e.p(e.len, roofY, -w), hex, [e.dz, 0, -e.dx]);
  });
}

/** Round post, n sides, no ends. */
export function post(b, [x, z], y0, y1, r, hex, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2, m = (a + c) / 2;
    b.pushQuad(0, [x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r], [x + Math.cos(c) * r, y1, z + Math.sin(c) * r], [x + Math.cos(c) * r, y0, z + Math.sin(c) * r], hex, [Math.cos(m), 0, Math.sin(m)]);
  }
}

/** Box over plan points: sides (skip lists edge numbers left out) and top. */
export function prism(b, ring, y0, y1, hex, { skip = [], top = hex, down = false } = {}) {
  around(ring, (e, i) => skip.includes(i) || e.quad(b, 0, e.len, y0, y1, 0, hex));
  if (top != null) slab(b, ring, y1, top);
  if (down) slab(b, ring, y0, hex, { down: true });
}

export { edge, slab, ribbon };
