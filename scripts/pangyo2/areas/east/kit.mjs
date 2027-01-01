// Parts shared by the two I-Square blocks, the hub and the footbridges.
import { along, fin, tube, GLASS, GLOW } from '../../site.mjs';
import { stairs, rail, shopfront } from '../../facades.mjs';

/** Storey levels both I-Square blocks share, so that the footbridges are level. Metres above sea level, estimated. */
export const F1 = 62.6, F2 = 68, F3 = 73.4, F4 = 78.8;
export const STONE = 0x4c4a48, DARK = 0x33373b, WHITE = 0xe9eae7, PAVE = 0xbdbab1;

const S = .17, C = Math.cos(.2362), N = Math.sin(.2362);
/** Published site plan of I-Square (u to the right, v down, .17 m a unit) to world metres. Laid over the mapped outlines, 2 to 3 m off. */
export const W = (u, v) => [10484.4 + S * (C * (u - 60) + N * (v - 900)), 17094.6 + S * (C * (v - 900) - N * (u - 60))];
export const R = pts => pts.map(p => W(...p));
/** Middle and outward direction of a wall edge in plan units. */
export function planOf(a, e) {
  const [x, , z] = e.p(e.len / 2, 0), [x1, , z1] = e.p(e.len / 2, 0, 1), X = x + a.X - 10484.4, Z = z + a.Z - 17094.6, nx = x1 - x, nz = z1 - z;
  return { u: 60 + (C * X - N * Z) / S, v: 900 + (N * X + C * Z) / S, nu: C * nx - N * nz, nv: N * nx + C * nz };
}

/** Stair with a sloping surface to walk on. */
export function climb(a, from, to, y0, y1, width, hex) {
  stairs(a, from, to, y0, y1, width, hex);
  const h = width / 2, run = Math.hypot(to[0] - from[0], to[1] - from[1]);
  // The first edge is the high one, the surface falls away from it.
  a.coll.push({ pts: a.ring([along(from, to, 1, h), along(from, to, 1, -h), along(from, to, 0, -h), along(from, to, 0, h)]).map(p => p.map(v => +v.toFixed(2))), h: +a.up(y1).toFixed(2), low: +a.up(y0 - 1).toFixed(2), fall: [+(y1 - y0).toFixed(2), +run.toFixed(2)] });
}

/** Open deck on columns: floor, soffit, fascia and handrail. `closed` lists edges that touch a building. */
export function gallery(a, ring, top, { closed = [], thick = .95, fascia = 0xc9cbca, floor = PAVE, soffit = 0x6d6f70, handrail = true } = {}) {
  a.slab(ring, top, floor); a.slab(ring, top - thick, soffit, { down: true });
  a.walls(ring, (e, i) => {
    if (closed.includes(i)) return;
    fin(a.b, e, 0, e.len, a.up(top) - thick, a.up(top) + .15, 0, .12, fascia);
    if (handrail && e.len > .4) rail(a, [e.p(.05, a.up(top) + .1, -.1), e.p(e.len - .05, a.up(top) + .1, -.1)], { h: 1.1, gap: 3, bars: 2, hex: 0xb9c0c3 });
  });
}
/** Strip of width w along a line of world points, as one ring. Widths may change: w is a number or one a point. */
export function strip(line, w) {
  const at = i => Array.isArray(w) ? w[i] : w, side = s => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + (b[1] - a[1]) / l * s * at(i) / 2, p[1] - (b[0] - a[0]) / l * s * at(i) / 2];
  });
  return { left: side(1), right: side(-1), ring: [...side(1), ...side(-1).reverse()] };
}
/** Walkable pieces of a strip. */
export const stripMass = (a, { left, right }, low, top) => { for (let i = 0; i + 1 < left.length; i++) a.mass([left[i], left[i + 1], right[i + 1], right[i]], low, top, 0xc9cbca, { box: false, open: true }); };

/** Window wall whose panes shift from storey to storey between folded white panels. */
export function folded(a, e, { y0, floors, h, bay = 3.5, wall = WHITE, shade = 0xc9cbca, glass = 0x3c4f5c, lit = .16, sill = .75, head = .35 }) {
  const n = Math.max(1, Math.round(e.len / bay)), w = e.len / n, D = .5, lo = a.up(y0);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h, y1 = y + sill, y2 = y + h - head;
    e.quad(a.b, 0, e.len, y - head, y1, 0, wall);
    a.b.pushQuad(0, e.p(0, y1, 0), e.p(0, y1, -D), e.p(e.len, y1, -D), e.p(e.len, y1, 0), shade, [0, 1, 0]);
    a.d.pushQuad(0, e.p(0, y2, 0), e.p(0, y2, -D), e.p(e.len, y2, -D), e.p(e.len, y2, 0), shade, [0, -1, 0]);
    for (let c = 0; c < n; c++) {
      const left = (c + f) % 2, s = c * w, g0 = s + (left ? .2 : w * .45), g1 = s + (left ? w * .55 : w - .2), o = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
      const on = a.rnd() < lit; e.quad(a.b, g0, g1, y1, y2, -D, on ? 0x566a73 : glass, on ? GLOW : GLASS);
      // Folded panel from the far side of the pane out to the wall face, and a narrow post on the near side.
      const [p, q] = left ? [g1, s + w] : [g0, s];
      a.b.pushQuad(0, e.p(p, y1, -D), e.p(p, y2, -D), e.p(q, y2, 0), e.p(q, y1, 0), wall, o);
      const [k0, k1] = left ? [s, g0] : [g1, s + w]; e.quad(a.b, k0, k1, y1, y2, 0, wall);
      e.quad(a.d, (g0 + g1) / 2 - .04, (g0 + g1) / 2 + .04, y1, y2, -D + .04, 0x2f3437);
    }
  }
  const t = lo + floors * h; e.quad(a.b, 0, e.len, t - head, t, 0, wall);
}
/** Column that forks in two below a bridge. */
export function fork(a, at, low, top, spread, hex = 0xd4d3ce) {
  const [x, z] = a.at(at), [dx, dz] = spread, mid = a.up(low + (top - low) * .45);
  tube(a.b, [[x, a.up(low), z], [x, mid, z]], .62, hex, { sides: 8 });
  for (const s of [-1, 1]) tube(a.b, [[x, mid - .3, z], [x + dx * s, a.up(top), z + dz * s]], .42, hex, { sides: 6 });
}
/** Irregular flat stone, five or six corners. */
export function flag(a, [x, z], r, y, hex) {
  const n = 5 + Math.floor(a.rnd() * 2), t = a.rnd() * 6, ring = Array.from({ length: n }, (_, i) => { const k = t + (i + a.rnd() * .5) / n * Math.PI * 2, q = r * (.75 + a.rnd() * .35); return [x + Math.cos(k) * q, z + Math.sin(k) * q]; });
  a.slab(ring, y, hex);
}
/** Shop front with lights that stay calm by day. */
export const shops = (a, e, o) => shopfront(a, e, { glow: 0x555c59, ...o });
