// Ganjeolgot and Ulgi lighthouses.
import { lathe, ribbon, slab, tube, walls, addBox, addPolyFrustum, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { circle, grow, ringWall, ringRail, facet, opening, prism, TAU } from './shared.mjs';
import { lettering } from '../r8-busan-b/jamo.mjs';

const WHITE = 0xd8d6d0, OFF = 0xc9c7c0, GREY = 0x7d8488, TILE = 0x5a6064, OFFS = Math.PI / 8;
const oct = (r, cx = 0, cz = 0) => circle(cx, cz, r, 8, OFFS);
const at = (cx, cz, r, a, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

/** Lantern room: base ring, glass with bars, the lens, ribbed dome and ball. */
function lantern(L, cx, cz, y, r, h, { roof = WHITE, dome = null, bars = 8, lens = .22 } = {}) {
  const { b, d } = L;
  lathe(b, cx, cz, [[r + .06, y], [r + .06, y + h * .22]], WHITE, { sides: 16 });
  // Opaque glass bucket: model the optic as a band between panes, without hidden layers.
  const low = .59 - lens / 2, high = low + lens, steel = 0x414e55;
  const band = (builder, profile, hex, bucket = 0) =>
    lathe(builder, cx, cz, profile.map(([dr, k]) => [r + dr, y + h * k]), hex, { sides: bars * 2, bucket });
  band(b, [[.06, .22], [-.04, .24]], GREY);
  band(b, [[-.04, .24], [-.04, low]], 0x344c59, GLASS);
  band(b, [[-.04, low], [0, low + .035], [0, high - .035], [-.04, high]], 0xf2d8a0, GLOW);
  band(b, [[-.04, high], [-.04, .96]], 0x526b77, GLASS);
  band(b, [[-.04, .96], [.06, .97], [.06, 1]], steel);
  for (const k of [low, high]) band(d, [[-.038, k - .016], [.018, k], [-.038, k + .016]], steel);
  for (const k of [.56, .62]) band(d, [[.002, k - .006], [.015, k], [.002, k + .006]], 0xa68c61);
  for (let i = 0; i < bars; i++) {
    const a = (i + .5) / bars * TAU;
    const post = k => at(cx, cz, r, a, y + h * k);
    tube(b, [post(.22), post(1)], .055, steel, { sides: 4 });
    tube(d, [post(.22), post(.27)], .077, OFF, { sides: 6 });
    tube(d, [post(.93), post(1)], .077, OFF, { sides: 6 });
  }
  const D = dome || [[1.18, 0], [1.2, .1], [1.02, .32], [.72, .62], [.36, .84], [.12, .92]];
  lathe(b, cx, cz, D.map(([k, v]) => [k * r, y + h + v * r]), roof, { sides: 16 });
  slab(b, circle(cx, cz, D[0][0] * r, 16), y + h, OFF, { down: true });
  const top = y + h + D.at(-1)[1] * r;
  lathe(b, cx, cz, [[.12 * r, top - .02], [.2 * r, top + .12 * r], [.2 * r, top + .24 * r], [0, top + .38 * r]], roof, { sides: 8 });
  tube(b, [[cx, top + .3 * r, cz], [cx, top + 1.05 * r, cz]], .03, GREY, { sides: 4 });
  return top + 1.05 * r;
}

/** Run fn, then move everything it added. */
function moved(L, [dx, dy, dz], fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length); fn();
  all.forEach((k, n) => { for (let i = from[n]; i < k.pos.length; i += 3) { k.pos[i] += dx; k.pos[i + 1] += dy; k.pos[i + 2] += dz; } });
}

/** Gallery slab with moulded underside and rail. */
function gallery(L, cx, cz, y, r0, r1, { sides = 8, h = 1.05, hex = WHITE, rail = WHITE, posts = 16, parapet = false } = {}) {
  const off = sides === 8 ? OFFS : 0, C = (r, n = sides) => circle(cx, cz, r, n, off);
  const step = (ra, rb, ya, yb) => { const p = C(ra), q = C(rb); p.forEach((_, i) => { const j = (i + 1) % p.length; L.b.pushQuad(0, [p[i][0], ya, p[i][1]], [q[i][0], yb, q[i][1]], [q[j][0], yb, q[j][1]], [p[j][0], ya, p[j][1]], hex); }); };
  step(r0, r1 - .12, y - .45, y - .16);
  ringWall(L.b, C(r1), y - .16, y + .06, hex); slab(L.b, C(r1), y - .16, hex, { down: true }); slab(L.b, C(r1), y + .06, 0xb4b3ab);
  const deck = y + .06, corners = C(r1 - .1);
  if (parapet) {
    const outer = C(r1 - .025), inner = C(r1 - .18);
    ringWall(L.b, outer, deck, deck + .75, hex);
    ringWall(L.b, inner.slice().reverse(), deck, deck + .75, OFF);
    slab(L.b, outer, deck + .75, hex, { holes: [inner] });
  }
  // Subdivide the actual deck edges. A concentric 16-gon overhangs the octagon.
  const count = posts / sides;
  walls(corners, e => {
    for (let i = 0; i < count; i++) {
      const s = i * e.len / count, foot = deck + (parapet ? .75 : 0);
      tube(i ? L.d : L.b, [e.p(s, foot), e.p(s, deck + h)], .032, rail, { sides: 4 });
      tube(L.d, [e.p(s, foot), e.p(s, foot + .08)], .064, GREY, { sides: 6 });
    }
  });
  for (const k of (parapet ? [1] : [.24, .58, 1])) {
    tube(k === 1 ? L.b : L.d, corners.map(([x, z]) => [x, deck + h * k, z]), k === 1 ? .04 : .021, rail, { sides: 4, closed: true });
  }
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
  // The keepers' hall is one bent block (OSM outline); the tower stands free on a
  // round white base at its east end, the old lantern at the south end of the yard (seen in public aerial views).
  // Local metres from the inner corner of the hall.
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
    if (q === E2) { // flat roof garden behind a white parapet
      const e = grow(q, .35), n = grow(q, -.5); ringWall(b, e, h, h + .75, WHITE); ringWall(b, n.slice().reverse(), h, h + .75, WHITE); slab(b, e, h, OFF, { down: true }); slab(b, e, h + .75, 0xe0ded8, { holes: [n] }); slab(b, n, h + .15, 0xa69b8a);
      const c = [8.3, -5.6], g = grow(q, -.9).map(([x, z]) => [c[0] + (x - c[0]) * .72 - 1, c[1] + (z - c[1]) * .7 + .4]); prism(b, g, h + .15, h + .45, 0x8f8b80, { top: 0x6f7a47 }); continue;
    }
    hipRoof(L, q, h, q === cor ? 2.3 : 1.7, .75);
  }
  // Tower: tapered octagon, 17 m to the lantern top.
  moved(L, [20.8, -1.5, -1.3], () => {
  const tx = 0, tz = 0, prof = [[2.55, -4], [2.5, .6], [2.3, .9], [1.75, 11.2]];
  for (let k = 0; k + 1 < prof.length; k++) addPolyFrustum(b, { cx: tx, cz: tz, y0: prof[k][1], y1: prof[k + 1][1], r0: prof[k][0], r1: prof[k + 1][0], sides: 8, hex: k ? WHITE : 0xb9b6ad, capTop: false });
  for (const y of [4.6, 8]) { const r = 2.3 - (y - .9) / 10.3 * .55 + .05; addPolyFrustum(d, { cx: tx, cz: tz, y0: y, y1: y + .14, r0: r, r1: r - .01, sides: 8, hex: OFF }); }
  lathe(b, tx, tz, [[5.6, -4], [5.6, .45], [5.4, .5], [4.3, .5], [4.3, 1], [4.15, 1.05], [2.4, 1.05]], 0xd2cfc7, { sides: 24 });
  // Interrupt the perimeter rail at the stair and return both handrails to the lower tread.
  const arc = circle(tx, tz, 5.35, 20, Math.PI * .6).slice(0, 19);
  for (const [x, z] of arc) tube(d, [[x, .5, z], [x, 1.5, z]], .034, WHITE, { sides: 4 });
  for (const k of [.5, 1]) {
    tube(d, arc.map(([x, z]) => [x, .5 + k, z]), .034, WHITE, { sides: 4 });
    for (const [x, z] of [arc[0], arc.at(-1)]) {
      const X = Math.sign(x) * 1.29;
      tube(d, [[x, .5 + k, z], [X, .57 + k, 5.15], [X, .85 + k, 4.45]], .034, WHITE, { sides: 4 });
      tube(d, [[X, .57 + k, 5.15], [X, .29 + k, 6.14]], .034, WHITE, { sides: 4 });
      if (k === 1) for (const [Z, Y] of [[4.45, .85], [5.15, .57], [6.14, .29]])
        tube(d, [[X, Y, Z], [X, Y + 1, Z]], .034, WHITE, { sides: 4 });
    }
  }
  // Door to the south and small windows up the shaft.
  const south = facet(oct(2.32, tx, tz), 1);
  opening(L, south, .42, south.len - .42, 1.08, 3, { hex: 0x55707e, bucket: 0, bars: 1 });
  addBox(b, tx - 1.1, tx + 1.1, 3.25, 3.4, tz + 1.9, tz + 3.1, WHITE, 0, { bottom: true });
  for (let i = 0; i < 3; i++) addBox(b, tx - 1.4, tx + 1.4, -3, .85 - i * .28, tz + 4 + i * .7, tz + 4.9 + i * .7, 0xb9b5ab);
  // Circular lights follow the taper, with a recessed gasket and a cast white reveal.
  for (const [i, y] of [[1, 5.9], [5, 7.2], [1, 9.2], [7, 6.4], [3, 6.4]]) {
    const slope = .55 / 10.3, e = facet(oct(2.3 - (y - .9) * slope), i);
    const point = (a, r, depth) => {
      const dy = Math.sin(a) * r;
      return e.p(e.len / 2 + Math.cos(a) * r, y + dy, depth - dy * slope * Math.cos(OFFS));
    };
    for (let n = 0; n < 16; n++) {
      const a = n * TAU / 16, c = (n + 1) * TAU / 16;
      b.pushTri(GLASS, point(0, 0, .016), point(c, .27, .016), point(a, .27, .016), 0x293b45);
      for (const [r0, z0, r1, z1, color] of [[.27, .016, .29, .065, TILE], [.29, .065, .36, .13, OFF], [.36, .13, .415, .12, WHITE], [.415, .12, .44, -.01, OFF]]) {
        d.pushQuad(0, point(a, r0, z0), point(c, r0, z0), point(c, r1, z1), point(a, r1, z1), color);
      }
    }
  }
  gallery(L, tx, tz, 11.6, 1.75, 2.7, { parapet: true });
  addPolyFrustum(b, { cx: tx, cz: tz, y0: 11.62, y1: 12.9, r0: 1.5, r1: 1.5, sides: 8, hex: WHITE });
  gallery(L, tx, tz, 13.1, 1.5, 2.05, { h: .85, posts: 8 });
  // Grey roof with a slight eave curve like a tiled pavilion.
  lantern(L, tx, tz, 13.16, 1.12, 1.75, { roof: 0x6d7478, dome: [[1.5, .04], [1.56, .12], [1.12, .34], [.72, .62], [.38, .95], [.14, 1.18]] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tube(d, [[1.56, .13], [1.12, .36], [.72, .64], [.38, .97], [.14, 1.2]].map(([k, v]) => at(tx, tz, k * 1.12, a, 14.93 + v * 1.12)), .04, 0x545a5e, { sides: 4 }); }

  });

  // Old lantern of 1920, set down on an octagonal base south of the tower.
  const ox = -1.1, oz = 35.8, oy = 0;
  const base = oct(2.9, ox, oz);
  ringWall(b, grow(base, .2), oy - 3, oy + .3, 0xa29e94); slab(b, grow(base, .2), oy + .3, 0xb3afa5);
  ringWall(b, base, oy + .3, oy + 1.9, WHITE);
  for (let i = 0; i < 8; i++) { const e = facet(base, i); if (i === 1) continue; e.bar(d, .35, e.len - .35, oy + .6, oy + 1.6, 0, .05, OFF); }
  gallery(L, ox, oz, oy + 2, 2.9, 3.15, { h: 1 });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: oy + 2, y1: oy + 2.9, r0: 1.35, r1: 1.35, sides: 8, hex: WHITE });
  lantern(L, ox, oz, oy + 2.9, 1.15, 1.7, { roof: WHITE });
  for (let i = 0; i < 6; i++) addBox(b, ox - .8, ox + .8, oy - 2, oy + 2 - i * .32, oz + 2.95 + i * .3, oz + 3.25 + i * .3, 0xb3afa5);
  for (const s of [-.8, .8]) tube(d, [[ox + s, oy + 3, oz + 2.95], [ox + s, oy + 1.4, oz + 4.75]], .035, WHITE, { sides: 4 });

  postbox(L, 59.7, 11.3, -11.8);
}

/** Wish postbox: 5 m high, 2.4 by 2 m. Green body with a red barrel top, red letter recess and white lettering toward the land,
 * by eye after https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=7f26ffeb-6f49-449f-b4ad-18fee17be1eb (nothing stored, postal emblem left out). */
function postbox(L, x, z, y) {
  const { b, d } = L, RED = 0x93262c, GREEN = 0x1f4a3a, H = 5, Y = y + .25, SP = Y + 3.72, INK = 0xdedcd2;
  prism(b, [[x - 2.6, z - 2.6], [x + 2.6, z - 2.6], [x + 2.6, z + 2.6], [x - 2.6, z + 2.6]], y - 5, Y, 0x8f5a50);
  // Local: u to the right seen from the land, o out of the front, so the front looks along -x.
  const h = v => 1.2 + (SP - v) * .02, k = v => 1 + (SP - v) * .03, P = (u, v, o = 0) => [x - k(v) - o, v, z + u], S = (s, u, v, o = 0) => [x + u, v, z + s * (h(v) + o)];
  const front = (B, u0, u1, v0, v1, o, hex) => B.pushQuad(0, P(u0, v0, o), P(u1, v0, o), P(u1, v1, o), P(u0, v1, o), hex, [-1, 0, 0]);
  const a0 = Y + 2.62, a1 = Y + 3.38, W = .88;
  b.pushQuad(0, P(-h(Y), Y), P(h(Y), Y), P(h(a0), a0), P(-h(a0), a0), GREEN, [-1, 0, 0]); front(b, -1.2, 1.2, a1, SP, 0, GREEN); for (const s of [-1, 1]) front(b, s * W, s * h(a0), a0, a1, 0, GREEN);
  // Letter recess: sloping red back, sides, hood.
  b.pushQuad(0, P(-W, a0), P(W, a0), P(W, a1, -.5), P(-W, a1, -.5), 0xa92b2e, [-1, .5, 0]); for (const s of [-1, 1]) b.pushTri(0, P(s * W, a0), P(s * W, a1), P(s * W, a1, -.5), RED); b.pushQuad(0, P(-W, a1), P(W, a1), P(W, a1, -.5), P(-W, a1, -.5), RED, [0, -1, 0]);
  front(b, -1.24, 1.24, a1, a1 + .36, .12, GREEN); b.pushQuad(0, P(-1.24, a1, .12), P(1.24, a1, .12), P(1.24, a1), P(-1.24, a1), GREEN, [0, -1, 0]); b.pushQuad(0, P(-1.24, a1 + .36, .12), P(1.24, a1 + .36, .12), P(1.24, a1 + .36), P(-1.24, a1 + .36), GREEN, [0, 1, 0]);
  b.pushQuad(0, [x + k(Y), Y, z - h(Y)], [x + k(Y), Y, z + h(Y)], [x + 1, SP, z + 1.2], [x + 1, SP, z - 1.2], GREEN, [1, 0, 0]);
  for (const s of [-1, 1]) b.pushQuad(0, S(s, -k(Y), Y), S(s, k(Y), Y), S(s, 1, SP), S(s, -1, SP), GREEN, [0, 0, s]);
  // Barrel top.
  const n = 10, arc = i => { const a = i / n * Math.PI; return [x - Math.cos(a), SP + Math.sin(a) * (H + y - SP)]; };
  for (let i = 0; i < n; i++) { const [p, v] = arc(i), [q, w] = arc(i + 1), m = (i + .5) / n * Math.PI; b.pushQuad(0, [p, v, z - 1.2], [p, v, z + 1.2], [q, w, z + 1.2], [q, w, z - 1.2], RED, [-Math.cos(m), Math.sin(m), 0]); for (const s of [-1, 1]) b.pushTri(0, [p, v, z + s * 1.2], [q, w, z + s * 1.2], [x, SP, z + s * 1.2], 0xa92b2e, [0, 0, s]); }
  lettering(d, '간절곶 소망우체통', .19, (u, v) => P(u, a1 + .08 + v, .14), INK, { weight: .15 }); lettering(b, '우', .26, (u, v) => P(u - .62, Y + 1.5 + v, .02), INK); lettering(b, '편', .26, (u, v) => P(u + .62, Y + 1.5 + v, .02), INK);
  for (const s of [-1, 1]) [...'간절곶소망우체통'].forEach((c, i) => lettering(d, c, .2, (u, v) => S(s, u * s, SP - .55 - i * .27 + v, .02), INK, { weight: .15 }));
  // The word POST on the barrel front.
  const T = [[[0, 0], [0, 1], [.6, 1], [.6, .5], [0, .5]], [[.1, 0], [0, .5], [.1, 1], [.55, 1], [.65, .5], [.55, 0], [.1, 0]], [[0, 0], [.6, 0], [.6, .5], [0, .5], [0, 1], [.6, 1]], [[0, 1], [.7, 1], [.35, 1], [.35, 0]]];
  T.forEach((l, i) => { const at = ([u, v]) => { const g = (v * .28 + .2) / 1.28 * .9; return [x - Math.cos(g) - .02, SP + Math.sin(g) * (H + y - SP), z - .82 + i * .46 + u * .36]; }; for (let q = 0; q + 1 < l.length; q++) { const e = l[q], f = l[q + 1], up = Math.abs(e[0] - f[0]) < .2; ribbon(d, [at(e), at(f)], .04, INK, { across: up ? [0, 0, 1] : [.4, .9, 0] }); } });
}

export function ulgi(L) {
  const { b, d } = L;
  // New tower: round two step base and an octagonal shaft that flares like a candlestick.
  prism(b, circle(0, 0, 5.4, 24), -5, .5, 0xa7a399); prism(b, circle(0, 0, 4.9, 24), .5, 3.9, WHITE, { top: null });
  lathe(b, 0, 0, [[5.25, 3.9], [5.25, 4.25]], WHITE, { sides: 24 }); slab(b, circle(0, 0, 5.25, 24), 3.9, OFF, { down: true }); slab(b, circle(0, 0, 5.25, 24), 4.25, 0xaeada6);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, u = [Math.cos(a), Math.sin(a)], p = k => [u[0] * 4.9 - u[1] * k, u[1] * 4.9 + u[0] * k], e = edge(p(-.55), p(.55), 1), out = e.p(.5, 0, 1);
    const f = Math.hypot(out[0], out[2]) > 4.9 ? e : edge(p(-.55), p(.55), -1);
    if (i !== 9) opening(L, f, .15, .95, 1.5, 2.8, { o: .045, bars: 0, cross: 1 });
  }
  // Recessed north entrance. The barrel springs from the two projecting jambs.
  const portal = edge([-.9, -4.9], [.9, -4.9]);
  opening(L, portal, .23, 1.57, .82, 2.82, { hex: 0x293a42, bucket: 0, frame: GREY });
  for (const sign of [-1, 1]) {
    const x = sign * .925;
    addBox(b, x - .125, x + .125, .8, 2.85, -5.57, -4.72, WHITE);
    addBox(d, x - .16, x + .16, 2.76, 2.85, -5.61, -4.74, OFF);
    const hand = z => [sign * .76, 1.7 + (z + 5.55) * .56, z];
    tube(d, [hand(-5.55), hand(-6.87)], .035, GREY, { sides: 6 });
    for (const z of [-5.55, -6.87]) tube(d, [[sign * .76, z < -6 ? .14 : .8, z], hand(z)], .033, GREY, { sides: 6 });
  }
  const arch = (i, r, z) => [Math.cos(i * Math.PI / 16) * r, 2.85 + Math.sin(i * Math.PI / 16) * r, z];
  for (let i = 0; i < 16; i++) {
    const strip = (r, z, R, Z, color) => b.pushQuad(0, arch(i, r, z), arch(i + 1, r, z), arch(i + 1, R, Z), arch(i, R, Z), color);
    strip(.8, -4.75, .8, -5.57, 0x979892);
    strip(.8, -5.57, 1.05, -5.57, WHITE);
    strip(1.05, -5.57, 1.05, -4.75, OFF);
    b.pushTri(GLASS, [0, 2.85, -4.96], arch(i + 1, .8, -4.96), arch(i, .8, -4.96), 0x364149);
  }
  addBox(b, -1.08, 1.08, -.8, .8, -5.6, -4.8, OFF);
  for (let k = 0; k < 4; k++) {
    const z = -5.6 - k * .34, y = .64 - k * .16;
    addBox(b, -.93, .93, -.8, y, z - .34, z, 0xb2afa7);
    addBox(d, -.94, .94, y - .045, y + .008, z - .36, z - .3, 0x827f78);
  }
  const prof = [[2.7, 4.25], [2.35, 5], [1.95, 8], [1.72, 12], [1.7, 14.6], [1.95, 16.1], [2.5, 17.1]];
  const ring = r => oct(r);
  for (let k = 0; k + 1 < prof.length; k++) addPolyFrustum(b, { y0: prof[k][1], y1: prof[k + 1][1], r0: prof[k][0], r1: prof[k + 1][0], sides: 8, hex: WHITE, capTop: false });
  // Raised ribs on the eight corners carry the candlestick lines.
  for (let i = 0; i < 8; i++) { const a = OFFS + i / 8 * TAU; tube(b, prof.map(([r, y]) => at(0, 0, r + .02, a, y)), .11, 0xe0ded8, { sides: 5 }); }
  for (const [i, y, r] of [[5, 6.6, 2.1], [1, 6.6, 2.1], [5, 9.6, 1.86], [1, 9.6, 1.86], [3, 12.2, 1.74], [7, 12.2, 1.74]]) { const e = facet(ring(r + .04), i); opening(L, e, e.len / 2 - .26, e.len / 2 + .26, y, y + 1.2, { bars: 0, cross: 1 }); }
  gallery(L, 0, 0, 17.4, 2.5, 3.1, { rail: 0x3a3f42 });
  addPolyFrustum(b, { y0: 17.4, y1: 19, r0: 1.7, r1: 1.7, sides: 8, hex: WHITE });
  const door = facet(ring(1.72), 5); opening(L, door, .3, door.len - .3, 17.5, 18.85, { hex: 0x5b6b72, bucket: 0, bars: 0 });
  gallery(L, 0, 0, 19.15, 1.7, 2.25, { h: .9, posts: 8, rail: 0x3a3f42 });
  lantern(L, 0, 0, 19.2, 1.3, 2.05, { roof: WHITE });
  ringRail(d, 0, 0, 5.05, 4.25, 1, { n: 20, bars: 2, hex: WHITE });

  oldTower(L, -45.3, 0, 4.8);
}

/** Old tower of 1906, raised in 1972: battered octagon, moulded gallery, slimmer upper stage, dark rails and a
 * barrel roofed porch to the south-west. Proportions from a visitor photo (Korea Tourism Organization, not stored):
 * https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=3a402a2b-0784-4804-84f4-21d4dd7218c2 */
function oldTower(L, cx, cz, y) {
  const { b, d } = L, RAIL = 0x2b2e30, SHADE = 0xcdcac2, DOOR = 0xc3c1b9;
  const ring = r => oct(r, cx, cz), tier = (y0, y1, r0, r1, hex = WHITE) => addPolyFrustum(b, { cx, cz, y0: y + y0, y1: y + y1, r0, r1, sides: 8, hex, capTop: false });
  // Round lawn with a brick edge and a grass bank that meets the slope.
  lathe(b, cx, cz, [[7.4, y - 2.2], [4.75, y + .06]], 0x7f7d57, { sides: 32 }); lathe(b, cx, cz, [[4.75, y + .06], [4.3, y + .08]], 0x9c6a5b, { sides: 32 }); slab(b, circle(cx, cz, 4.3, 32), y + .08, 0x7c7c55);
  tier(-3, .42, 1.9, 1.88); tier(.42, .5, 1.88, 1.74); tier(.5, 3.62, 1.74, 1.56); tier(3.62, 3.7, 1.62, 1.62, SHADE); tier(3.7, 3.98, 1.62, 1.8); tier(3.98, 4.04, 1.85, 1.85, SHADE);
  const deck = (h, r0, r1, posts) => {
    tier(h - .42, h - .16, r0, r1 - .03); tier(h - .16, h, r1, r1); slab(b, ring(r1), y + h, 0xb7b5ad);
    const q = ring(r1 - .1);
    for (let i = 0; i < 8; i++) {
      const p = q[i], c = q[(i + 1) % 8], on = (t, u) => [p[0] + (c[0] - p[0]) * t, y + h + u, p[1] + (c[1] - p[1]) * t], side = [(c[0] - p[0]), 0, (c[1] - p[1])].map(v => v / Math.hypot(c[0] - p[0], c[1] - p[1]));
      tube(b, [on(0, .95), on(1, .95)], .022, RAIL, { sides: 4 }); tube(d, [on(0, .1), on(1, .1)], .014, RAIL, { sides: 4 });
      for (let k = 0; k < posts; k++) { const main = k % (posts / 2) === 0; if (main) tube(b, [on(k / posts, 0), on(k / posts, 1)], .024, RAIL, { sides: 4 }); else d.pushQuad(0, ...[[-1, 0], [-1, .95], [1, .95], [1, 0]].map(([m, u]) => on(k / posts, u).map((v, n) => v + side[n] * m * .011)), RAIL); }
    }
  };
  deck(4.45, 1.8, 2.12, 8); tier(4.45, 6.37, 1.24, 1.2); deck(6.78, 1.2, 1.62, 6);
  for (const [i, u0, u1, h0, h1] of [[3, .32, .75, 4.5, 5.35], [3, .5, .66, 5.75, 6], [6, .4, .56, 5.75, 6]]) { const e = facet(ring(1.225), i); opening(L, e, u0 * e.len, u1 * e.len, y + h0, y + h1, { hex: 0x33393c, bucket: 0, frame: WHITE, t: .04, o: .03, bars: 0 }); }
  // Lantern: low white wall, tall dark panes, a deep plain cornice, shallow dome, pierced ball and a wind vane.
  lathe(b, cx, cz, [[.76, y + 6.78], [.76, y + 7.14]], WHITE, { sides: 16 }); lathe(b, cx, cz, [[.74, y + 7.14], [.74, y + 7.86]], 0x55666e, { sides: 16, bucket: GLASS });
  lathe(b, cx, cz, [[.46, y + 7.2], [.46, y + 7.72]], 0xf0dda8, { sides: 12, bucket: GLOW });
  for (let i = 0; i < 8; i++) tube(b, [at(cx, cz, .75, i / 8 * TAU, y + 7.14), at(cx, cz, .75, i / 8 * TAU, y + 7.86)], .022, WHITE, { sides: 4 });
  { const q = circle(cx, cz, .775, 16); b.pushQuad(0, ...[[9, 6.82], [9, 7.42], [10, 7.42], [10, 6.82]].map(([i, h]) => [q[i][0], y + h, q[i][1]]), 0x2f3537); }
  lathe(b, cx, cz, [[.78, y + 7.84], [.86, y + 7.88], [.86, y + 8.06], [.82, y + 8.1], [.7, y + 8.24], [.44, y + 8.38], [.19, y + 8.45], [.17, y + 8.56]], WHITE, { sides: 20 });
  lathe(b, cx, cz, [[.17, y + 8.56], [.205, y + 8.66], [.17, y + 8.79], [.06, y + 8.86], [0, y + 8.87]], OFF, { sides: 10 });
  for (let i = 0; i < 10; i++) { const p = at(cx, cz, .2, i / 10 * TAU, y + 8.62), k = .02, t = [-Math.sin(i / 10 * TAU) * k, 0, Math.cos(i / 10 * TAU) * k]; d.pushQuad(0, ...[[-1, -k], [-1, k], [1, k], [1, -k]].map(([m, h]) => [p[0] + t[0] * m, p[1] + h, p[2] + t[2] * m]), 0x3a3f41); }
  tube(b, [[cx, y + 8.8, cz], [cx, y + 9.5, cz]], .018, GREY, { sides: 4 }); for (const a of [0, Math.PI / 2]) tube(d, [at(cx, cz, .26, a, y + 9.1), at(cx, cz, -.26, a, y + 9.1)], .012, GREY, { sides: 4 });

  // Porch. u runs outward to the south-west, v to the side.
  const c = Math.SQRT1_2, P = (u, h, v) => [cx + (-u - v) * c, y + h, cz + (u - v) * c], box = (B, u0, u1, h0, h1, v0, v1, hex) => {
    for (const [v, n] of [[v0, -1], [v1, 1]]) B.pushQuad(0, P(u0, h0, v), P(u0, h1, v), P(u1, h1, v), P(u1, h0, v), hex, [-n * c, 0, -n * c]);
    B.pushQuad(0, P(u1, h0, v0), P(u1, h1, v0), P(u1, h1, v1), P(u1, h0, v1), hex, [-c, 0, c]); B.pushQuad(0, P(u0, h1, v0), P(u1, h1, v0), P(u1, h1, v1), P(u0, h1, v1), hex, [0, 1, 0]);
  };
  const U = 3.05, W = .84, S = 2.02, face = (B, u, h0, h1, v0, v1, hex) => B.pushQuad(0, P(u, h0, v0), P(u, h1, v0), P(u, h1, v1), P(u, h0, v1), hex, [-c, 0, c]);
  box(b, 1.4, U + .06, -2, .3, -W - .06, W + .06, WHITE); box(b, 1.4, U - .16, .3, S, -W, W, WHITE);
  box(b, 1.4, U + .05, S - .1, S, -W - .05, W + .05, WHITE); for (const s of [-1, 1]) box(b, U - .16, U, .3, S - .1, s > 0 ? W - .27 : -W, s > 0 ? W : -W + .27, WHITE);
  // Doorway: two leaves, frieze over it, then the recessed arch with a dark plate.
  face(b, U - .13, .14, 1.72, -W + .27, W - .27, DOOR); face(b, U - .1, 1.72, S - .1, -W + .27, W - .27, OFF); face(b, U - .12, .3, 1.72, -.012, .012, 0x8f8d86);
  for (const s of [-1, 1]) { face(d, U - .115, .4, .9, s * .3 - .19, s * .3 + .19, WHITE); face(d, U - .115, 1, 1.64, s * .3 - .19, s * .3 + .19, WHITE); face(d, U + .012, .45, 1.78, s * (W - .135) - .07, s * (W - .135) + .07, 0xc9c6be); }
  face(b, U - .13, S, S + .04, -.6, .6, SHADE); face(b, U - .09, S + .22, S + .42, -.15, .15, 0x2d3130); face(d, U + .06, 1.66, 1.8, .6, .82, 0x2d3130);
  const M = 14, arc = (r, k) => { const a = k / M * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let k = 0; k < M; k++) {
    const q = (u, r, i) => { const [v, h] = arc(r, i); return P(u, S + h, v); }, mid = arc(1, k + .5), n = [-mid[0] * c, mid[1], -mid[0] * c];
    b.pushQuad(0, q(1.25, W + .02, k), q(U + .05, W + .02, k), q(U + .05, W + .02, k + 1), q(1.25, W + .02, k + 1), WHITE, n);
    b.pushQuad(0, q(U + .05, .56, k), q(U + .05, W + .02, k), q(U + .05, W + .02, k + 1), q(U + .05, .56, k + 1), WHITE, [-c, 0, c]);
    b.pushQuad(0, q(U + .05, .56, k), q(U - .12, .56, k), q(U - .12, .56, k + 1), q(U + .05, .56, k + 1), SHADE, n.map(v => -v));
    b.pushTri(0, P(U - .12, S, 0), q(U - .12, .56, k), q(U - .12, .56, k + 1), OFF, [-c, 0, c]);
    for (const r of [.61, .79]) if (k > 0 && k < M - 1) d.pushQuad(0, q(U + .062, r, k), q(U + .062, r + .015, k), q(U + .062, r + .015, k + 1), q(U + .062, r, k + 1), 0xaeaba3, [-c, 0, c]);
  }
  face(d, U + .08, S + .62, S + .79, -.09, .09, WHITE);
  // Sash window on each side of the porch.
  for (const s of [-1, 1]) {
    const w = (B, u0, u1, h0, h1, o, hex, k = 0) => B.pushQuad(k, P(u0, h0, s * (W + o)), P(u0, h1, s * (W + o)), P(u1, h1, s * (W + o)), P(u1, h0, s * (W + o)), hex, [-s * c, 0, -s * c]);
    w(b, 2.12, 2.62, .7, 1.68, .008, WHITE); w(b, 2.17, 2.57, .76, 1.62, .015, 0x4b5a60, GLASS); for (const h of [.97, 1.18, 1.4]) w(d, 2.17, 2.57, h, h + .025, .022, WHITE); w(d, 2.36, 2.385, .76, 1.62, .022, WHITE); box(d, 2.08, 2.66, .64, .7, s > 0 ? W : -W - .06, s > 0 ? W + .06 : -W, WHITE);
  }
  for (const [u, h] of [[3.2, .16], [3.5, 0]]) box(b, 2.9, u + .3, -.6, h, -W, W, 0xb0aca2);
  // Red bench on the lawn, as in the photo.
  { const Q = (u, v) => [u, v]; for (const [u, h0, h1] of [[2.7, .42, .47], [2.66, .55, .95]]) box(b, u, u + (h0 < .5 ? .42 : .04), h0, h1, ...Q(1.55, 2.95), 0x9c4c43); for (const v of [1.6, 2.86]) box(d, 2.7, 3.1, .06, .42, v, v + .05, RAIL); }
}
