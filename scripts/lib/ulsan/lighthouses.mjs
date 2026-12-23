// Ganjeolgot and Ulgi lighthouses.
import { lathe, slab, tube, walls, addBox, addPolyFrustum, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { circle, grow, ringWall, ringRail, facet, opening, prism, TAU } from './shared.mjs';

const WHITE = 0xd8d6d0, OFF = 0xc9c7c0, GREY = 0x7d8488, GL = 0x7f9aa6, TILE = 0x5a6064, OFFS = Math.PI / 8;
const oct = (r, cx = 0, cz = 0) => circle(cx, cz, r, 8, OFFS);
const at = (cx, cz, r, a, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

/** Lantern room: base ring, glass with bars, the lens, ribbed dome and ball. */
function lantern(L, cx, cz, y, r, h, { roof = WHITE, dome = null, bars = 8, lens = .35 } = {}) {
  const { b, d } = L;
  lathe(b, cx, cz, [[r + .06, y], [r + .06, y + h * .22]], WHITE, { sides: 16 });
  lathe(b, cx, cz, [[r - .04, y + h * .22], [r - .04, y + h]], GL, { sides: 16, bucket: GLASS });
  // The lens sits in a dark frame outside the glass colour so it reads by day.
  lathe(b, cx, cz, [[r - .02, y + h * .45], [r - .02, y + h * .72]], 0xf0dda8, { sides: 16, bucket: GLOW });
  for (let i = 0; i < bars; i++) { const a = (i + .5) / bars * TAU; tube(b, [at(cx, cz, r, a, y + h * .22), at(cx, cz, r, a, y + h)], .045 + r * .01, WHITE, { sides: 4 }); }
  for (const k of [.45, .72]) tube(d, circle(cx, cz, r, 16).map(([x, z]) => [x, y + h * k, z]), .035, WHITE, { sides: 4, closed: true });
  const D = dome || [[1.18, 0], [1.2, .1], [1.02, .32], [.72, .62], [.36, .84], [.12, .92]];
  lathe(b, cx, cz, D.map(([k, v]) => [k * r, y + h + v * r]), roof, { sides: 16 });
  slab(b, circle(cx, cz, D[0][0] * r, 16), y + h, OFF, { down: true });
  const top = y + h + D.at(-1)[1] * r;
  lathe(b, cx, cz, [[.12 * r, top - .02], [.2 * r, top + .12 * r], [.2 * r, top + .24 * r], [0, top + .38 * r]], roof, { sides: 8 });
  tube(b, [[cx, top + .3 * r, cz], [cx, top + 1.05 * r, cz]], .03, GREY, { sides: 4 });
  return top + 1.05 * r;
}

/** Gallery slab with moulded underside and rail. */
function gallery(L, cx, cz, y, r0, r1, { sides = 8, h = 1.05, hex = WHITE, rail = WHITE, posts = 16 } = {}) {
  const off = sides === 8 ? OFFS : 0, C = (r, n = sides) => circle(cx, cz, r, n, off);
  const step = (ra, rb, ya, yb) => { const p = C(ra), q = C(rb); p.forEach((_, i) => { const j = (i + 1) % p.length; L.b.pushQuad(0, [p[i][0], ya, p[i][1]], [q[i][0], yb, q[i][1]], [q[j][0], yb, q[j][1]], [p[j][0], ya, p[j][1]], hex); }); };
  step(r0, r1 - .12, y - .45, y - .16);
  ringWall(L.b, C(r1), y - .16, y + .06, hex); slab(L.b, C(r1), y - .16, hex, { down: true }); slab(L.b, C(r1), y + .06, 0xb4b3ab);
  const a = circle(cx, cz, r1 - .1, posts, off);
  for (const k of [.5, 1]) tube(k === 1 ? L.b : L.d, a.map(([x, z]) => [x, y + .06 + h * k, z]), k === 1 ? .04 : .025, rail, { sides: 4, closed: true });
  a.forEach(([x, z], i) => tube(i % 2 ? L.d : L.b, [[x, y + .06, z], [x, y + .06 + h, z]], .032, rail, { sides: 4 }));
}

/** Hip roof over a four corner bay, eaves out by o, ridge along the long side. */
function hipRoof(L, q, y, h, o, hex = TILE) {
  const e = grow(q, o), mid = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  const long = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) > Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]);
  const r = long ? e : [e[1], e[2], e[3], e[0]], wide = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1]) / Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) / 2;
  const m0 = mid(r[0], r[3], .5), m1 = mid(r[1], r[2], .5), a = mid(m0, m1, wide), c = mid(m0, m1, 1 - wide), P = ([x, z], v) => [x, v, z], Y = y + .28;
  ringWall(L.b, e, y, Y, WHITE); slab(L.b, e, y, OFF, { down: true });
  const up = [0, 1, 0];
  L.b.pushQuad(0, P(r[0], Y), P(r[1], Y), P(c, Y + h), P(a, Y + h), hex); L.b.pushQuad(0, P(r[2], Y), P(r[3], Y), P(a, Y + h), P(c, Y + h), hex);
  L.b.pushTri(0, P(r[1], Y), P(r[2], Y), P(c, Y + h), hex); L.b.pushTri(0, P(r[3], Y), P(r[0], Y), P(a, Y + h), hex);
  tube(L.b, [P(a, Y + h), P(c, Y + h)], .16, 0x474d51, { sides: 5 });
  for (const [s, t] of [[r[0], a], [r[1], c], [r[2], c], [r[3], a]]) tube(L.b, [P(s, Y), P(t, Y + h)], .12, 0x474d51, { sides: 5 });
  // Tile ribs, close up only.
  for (const [s, t, u, v] of [[r[0], r[1], a, c], [r[3], r[2], a, c]]) {
    const n = Math.round(Math.hypot(t[0] - s[0], t[1] - s[1]) / .9);
    for (let i = 1; i < n; i++) { const k = i / n, base = mid(s, t, k), kk = Math.min(1, Math.min(k, 1 - k) / wide), f = mid(u, v, Math.min(1, Math.max(0, (k - wide) / (1 - 2 * wide || 1)))); const end = kk < 1 ? mid(base, mid(mid(s, r[0] === s ? r[3] : r[0], .5), mid(t, r[1] === t ? r[2] : r[1], .5), k), kk) : f; tube(L.d, [P(base, Y + .03), P(end, Y + .03 + h * kk)], .045, 0x4e5458, { sides: 4 }); }
  }
}

export function ganjeolgot(L) {
  const { b, d } = L;
  // The keepers' hall is one bent block (OSM outline); the tower stands in its elbow.
  // Local metres from the tower foot.
  const cor = [[-13.7, 1.3], [2, -12.1], [.4, -2.4], [-7.2, 1.9]];
  const E2 = [[2, -12.1], [17.6, -7.0], [13.4, .7], [.4, -2.4]];
  const west = [[-13.7, 1.3], [-7.2, 1.9], [-7.4, 13.6], [-14.7, 11.4]];
  for (const [q, h] of [[west, 4.2], [E2, 4.2], [cor, 6.6]]) {
    ringWall(b, grow(q, .12), -4, .35, 0x9b978d); ringWall(b, q, .35, h, WHITE);
    walls(q, (e, i) => {
      const inner = q === west ? i === 0 : q === E2 ? i === 3 : i === 1 || i === 3;
      if (inner) return;
      const n = Math.max(1, Math.round(e.len / 3.1)), w = e.len / n;
      for (let k = 0; k < n; k++) for (const y of h > 5 ? [1.15, 4.3] : [1.15]) {
        if (q === cor && i === 2 && y < 2 && k === (n >> 1)) { opening(L, e, k * w + .5, k * w + w - .5, .4, 2.7, { bars: 1 }); continue; }
        opening(L, e, k * w + w * .25, k * w + w * .75, y, y + 1.4, { bars: 1 });
      }
      e.bar(d, 0, e.len, h - .35, h - .2, 0, .06, OFF);
    });
    hipRoof(L, q, h, q === cor ? 2.3 : 1.7, .75);
  }
  // Tower: tapered octagon, 17 m to the lantern top.
  const tx = 0, tz = 0, prof = [[2.55, -4], [2.5, .6], [2.3, .9], [1.75, 11.2]];
  for (let k = 0; k + 1 < prof.length; k++) addPolyFrustum(b, { cx: tx, cz: tz, y0: prof[k][1], y1: prof[k + 1][1], r0: prof[k][0], r1: prof[k + 1][0], sides: 8, hex: k ? WHITE : 0xb9b6ad, capTop: false });
  for (const y of [4.6, 8]) { const r = 2.3 - (y - .9) / 10.3 * .55 + .05; addPolyFrustum(d, { cx: tx, cz: tz, y0: y, y1: y + .14, r0: r, r1: r - .01, sides: 8, hex: OFF }); }
  // Door to the south and small windows up the shaft.
  const south = facet(oct(2.32, tx, tz), 1);
  opening(L, south, .42, south.len - .42, .55, 2.7, { hex: 0x55707e, bucket: 0, bars: 1 });
  addBox(b, -1.1, 1.1, 2.95, 3.1, 1.9, 3.1, WHITE, 0, { bottom: true });
  addBox(b, -1.3, 1.3, -3, .3, 1.9, 3.4, 0xa9a59b); addBox(b, -1.6, 1.6, -3, .15, 3.4, 3.8, 0xa9a59b);
  for (const [i, y] of [[1, 5.6], [5, 7.2], [1, 9], [7, 6.4], [3, 6.4]]) { const r = 2.3 - (y + .5 - .9) / 10.3 * .55 + .04, e = facet(oct(r, tx, tz), i); opening(L, e, e.len / 2 - .28, e.len / 2 + .28, y, y + 1.1, { bars: 0, cross: 1 }); }
  gallery(L, tx, tz, 11.6, 1.75, 2.7);
  addPolyFrustum(b, { cx: tx, cz: tz, y0: 11.62, y1: 12.9, r0: 1.5, r1: 1.5, sides: 8, hex: WHITE });
  gallery(L, tx, tz, 13.1, 1.5, 2.05, { h: .85, posts: 8 });
  // Grey roof with a slight eave curve like a tiled pavilion.
  lantern(L, tx, tz, 13.16, 1.12, 1.75, { roof: 0x6d7478, dome: [[1.5, .04], [1.56, .12], [1.12, .34], [.72, .62], [.38, .95], [.14, 1.18]] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tube(d, [[1.56, .13], [1.12, .36], [.72, .64], [.38, .97], [.14, 1.2]].map(([k, v]) => at(tx, tz, k * 1.12, a, 14.93 + v * 1.12)), .04, 0x545a5e, { sides: 4 }); }

  // Old lantern of 1920, set down on an octagonal base south of the tower.
  const ox = 13.5, oz = 15.5, oy = -.9;
  const base = oct(2.9, ox, oz);
  ringWall(b, grow(base, .2), oy - 3, oy + .3, 0xa29e94); slab(b, grow(base, .2), oy + .3, 0xb3afa5);
  ringWall(b, base, oy + .3, oy + 1.9, WHITE);
  for (let i = 0; i < 8; i++) { const e = facet(base, i); if (i === 1) continue; e.bar(d, .35, e.len - .35, oy + .6, oy + 1.6, 0, .05, OFF); }
  gallery(L, ox, oz, oy + 2, 2.9, 3.15, { h: 1 });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: oy + 2, y1: oy + 2.9, r0: 1.35, r1: 1.35, sides: 8, hex: WHITE });
  lantern(L, ox, oz, oy + 2.9, 1.15, 1.7, { roof: WHITE });
  for (let i = 0; i < 6; i++) addBox(b, ox - .8, ox + .8, oy - 2, oy + 2 - i * .32, oz + 2.95 + i * .3, oz + 3.25 + i * .3, 0xb3afa5);
  for (const s of [-.8, .8]) tube(d, [[ox + s, oy + 3, oz + 2.95], [ox + s, oy + 1.4, oz + 4.75]], .035, WHITE, { sides: 4 });

  postbox(L, 54, 15, -11.1);
}

/** Wish postbox: 5 m high, 2.4 by 2 m, after an old street postbox. */
function postbox(L, x, z, y) {
  const { b, d } = L, RED = 0xa03a30, GREEN = 0x2f5b45, H = 5;
  const R = (hx, hz, c) => [[x - hx + c, z - hz], [x + hx - c, z - hz], [x + hx, z - hz + c], [x + hx, z + hz - c], [x + hx - c, z + hz], [x - hx + c, z + hz], [x - hx, z + hz - c], [x - hx, z - hz + c]];
  prism(b, R(2.6, 2.4, .3), y - 5, y + .25, 0x9f9b91); prism(b, R(1.35, 1.15, .12), y + .25, y + .6, 0x6d6d68);
  prism(b, R(1.1, .9, .2), y + .6, y + 1.75, GREEN, { top: null });
  prism(b, R(1.12, .92, .2), y + 1.75, y + H - .75, RED, { top: null });
  prism(b, R(1.2, 1, .2), y + H - .75, y + H - .55, RED, { under: true });
  // Rounded cap.
  for (const [a, c, u, v] of [[1.2, 1, 0, .22], [1.02, .82, .22, .42], [.62, .42, .42, .55]]) {
    const p = R(a, c, .2), q = R(a === 1.2 ? 1.02 : a === 1.02 ? .62 : .01, c === 1 ? .82 : c === .82 ? .42 : .01, a === .62 ? 0 : .2);
    p.forEach((_, i) => { const j = (i + 1) % 8; b.pushQuad(0, [p[i][0], y + H - .55 + u, p[i][1]], [q[i][0], y + H - .55 + v, q[i][1]], [q[j][0], y + H - .55 + v, q[j][1]], [p[j][0], y + H - .55 + u, p[j][1]], RED); });
  }
  // Slot with a hood facing the sea, a door on the land side, blank plates.
  const sea = edge([x + 1.12, z - .7], [x + 1.12, z + .7], 1), land = edge([x - 1.12, z - .7], [x - 1.12, z + .7], -1);
  sea.quad(b, .2, 1.2, y + 3.25, y + 3.5, .02, 0x22201e); sea.bar(b, .1, 1.3, y + 3.5, y + 3.62, 0, .22, RED);
  sea.quad(b, .25, 1.15, y + 2.1, y + 2.9, .03, 0xd4d0c4); sea.bar(d, .2, 1.2, y + 2.05, y + 2.1, 0, .07, 0x8b332b);
  land.quad(b, .2, 1.2, y + .7, y + 2.6, .03, 0x7c5a43); land.quad(b, .25, 1.15, y + 2.95, y + 3.6, .03, 0xd4d0c4);
  tube(d, [land.p(1.05, y + 1.5, .03), land.p(1.05, y + 1.5, .12), land.p(1.05, y + 1.8, .12)], .03, 0xb9b2a2, { sides: 4 });
}

export function ulgi(L) {
  const { b, d } = L;
  // New tower: round two step base and an octagonal shaft that flares like a candlestick.
  prism(b, circle(0, 0, 5.4, 24), -5, .5, 0xa7a399); prism(b, circle(0, 0, 4.9, 24), .5, 3.9, WHITE, { top: null });
  lathe(b, 0, 0, [[5.25, 3.9], [5.25, 4.25]], WHITE, { sides: 24 }); slab(b, circle(0, 0, 5.25, 24), 3.9, OFF, { down: true }); slab(b, circle(0, 0, 5.25, 24), 4.25, 0xaeada6);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, u = [Math.cos(a), Math.sin(a)], p = k => [u[0] * 4.9 - u[1] * k, u[1] * 4.9 + u[0] * k], e = edge(p(-.55), p(.55), 1), out = e.p(.5, 0, 1);
    const f = Math.hypot(out[0], out[2]) > 4.9 ? e : edge(p(-.55), p(.55), -1);
    if (i === 9) opening(L, f, 0, 1.1, .55, 2.75, { hex: 0x4a5e68, o: .12 }); else opening(L, f, .15, .95, 1.5, 2.8, { o: .12, bars: 0, cross: 1 });
  }
  const prof = [[2.7, 4.25], [2.35, 5], [1.95, 8], [1.72, 12], [1.7, 14.6], [1.95, 16.1], [2.5, 17.1]];
  const ring = r => oct(r);
  for (let k = 0; k + 1 < prof.length; k++) addPolyFrustum(b, { y0: prof[k][1], y1: prof[k + 1][1], r0: prof[k][0], r1: prof[k + 1][0], sides: 8, hex: WHITE, capTop: false });
  // Raised ribs on the eight corners carry the candlestick lines.
  for (let i = 0; i < 8; i++) { const a = OFFS + i / 8 * TAU; tube(b, prof.map(([r, y]) => at(0, 0, r + .02, a, y)), .11, 0xe0ded8, { sides: 5 }); }
  for (const [i, y, r] of [[5, 6.6, 2.1], [1, 6.6, 2.1], [5, 9.6, 1.86], [1, 9.6, 1.86], [3, 12.2, 1.74], [7, 12.2, 1.74]]) { const e = facet(ring(r + .04), i); opening(L, e, e.len / 2 - .26, e.len / 2 + .26, y, y + 1.2, { bars: 0, cross: 1 }); }
  gallery(L, 0, 0, 17.4, 2.5, 3.1);
  addPolyFrustum(b, { y0: 17.4, y1: 19, r0: 1.7, r1: 1.7, sides: 8, hex: WHITE });
  const door = facet(ring(1.72), 5); opening(L, door, .3, door.len - .3, 17.5, 18.85, { hex: 0x5b6b72, bucket: 0, bars: 0 });
  gallery(L, 0, 0, 19.15, 1.7, 2.25, { h: .9, posts: 8 });
  lantern(L, 0, 0, 19.2, 1.3, 2.05, { roof: WHITE });
  ringRail(d, 0, 0, 5.05, 4.25, 1, { n: 20, bars: 2, hex: WHITE });

  // Old tower of 1906: porch, two stage octagon, double gallery and a dome.
  const cx = -45.3, cz = 0, y = 4.8;
  prism(b, oct(2.75, cx, cz), y - 5, y + .3, 0xa39e93);
  const q = oct(2.1, cx, cz);
  addPolyFrustum(b, { cx, cz, y0: y + .3, y1: y + .62, r0: 2.32, r1: 2.32, sides: 8, hex: OFF });
  addPolyFrustum(b, { cx, cz, y0: y + .62, y1: y + 3, r0: 2.1, r1: 1.95, sides: 8, hex: WHITE, capTop: false });
  for (const i of [1, 3, 7]) { const e = facet(q, i); opening(L, e, e.len / 2 - .33, e.len / 2 + .33, y + 1.1, y + 2.3, { bars: 1, cross: 1 }); }
  for (let i = 0; i < 8; i++) { const a = OFFS + i / 8 * TAU; tube(d, [at(cx, cz, 2.1, a, y + .62), at(cx, cz, 1.95, a, y + 3)], .07, 0xe0ded8, { sides: 4 }); }
  gallery(L, cx, cz, y + 3.3, 1.95, 2.4, { h: .8 });
  addPolyFrustum(b, { cx, cz, y0: y + 3.3, y1: y + 4.5, r0: 1.4, r1: 1.32, sides: 8, hex: WHITE, capTop: false });
  gallery(L, cx, cz, y + 4.7, 1.32, 1.75, { h: .7, posts: 8 });
  lantern(L, cx, cz, y + 4.75, .92, 1.15, { roof: WHITE });
  // Entrance porch on the south, the downhill side, with a small gable and steps.
  const px = 1.15, z0 = cz + 3.4, z1 = cz + 1.8;
  addBox(b, cx - px, cx + px, y - 3, y + .3, z1, z0 + .2, 0xa39e93); addBox(b, cx - px, cx + px, y + .3, y + 2.6, z1, z0, WHITE, 0, { top: false });
  b.pushTri(0, [cx - px, y + 2.6, z0], [cx + px, y + 2.6, z0], [cx, y + 3.25, z0], WHITE);
  for (const s of [-1, 1]) b.pushQuad(0, [cx + s * (px + .15), y + 2.52, z0 + .18], [cx, y + 3.3, z0 + .18], [cx, y + 3.3, z1], [cx + s * (px + .15), y + 2.52, z1], 0xc4c2ba, [s * .5, .85, 0]);
  opening(L, edge([cx - px, z0], [cx + px, z0], -1), .62, 1.68, y + .35, y + 2.2, { hex: 0x4d5a50, bucket: 0, bars: 1 });
  for (let i = 0; i < 6; i++) addBox(b, cx - 1, cx + 1, y - 3, y + .15 - i * .17, z0 + .2 + i * .3, z0 + .5 + i * .3, 0xb0aca2);
  // Low white yard wall around the old tower, gate gap to the south.
  // Each side follows the slope of the hill top.
  const seg = (p, q, h) => {
    const P = v => [cx + v[0], cz + v[1]], e = edge(P(p), P(q), 1), top = y + 1 + h;
    for (const w of [e, edge(P(p), P(q), -1)]) w.quad(b, 0, w.len, y - 5, top, .12, 0xcbc8c0);
    e.bar(b, -.2, e.len + .2, top, top + .14, -.2, .2, 0x8e8f8c); e.quad(b, -.2, e.len + .2, top, top + .14, -.2, 0x8e8f8c);
  };
  seg([-6.6, -6.6], [6.6, -6.6], 1.4); seg([6.6, -6.6], [6.6, 6.6], .6); seg([6.6, 6.6], [1.6, 6.6], -.4); seg([-1.6, 6.6], [-6.6, 6.6], 0); seg([-6.6, 6.6], [-6.6, -6.6], 1.2);
  for (const s of [-1.6, 1.6]) addBox(b, cx + s - .28, cx + s + .28, y - 4, y + 1.3, cz + 6.32, cz + 6.88, WHITE);
}
