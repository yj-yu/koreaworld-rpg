// Eonyang rest area, Seoul-bound side of the Gyeongbu Expressway (35.59786, 129.14217).
// Mapped (OSM, ODbL): the 3,480 m2 plan with its narrow waist, the forked south end and the wing
// to the north-east, as well as the ramps in the west. The 26 m in the map is a guess and too much
// for a two-storey hall. Estimated: 8 to 11 m high roof that rises toward both ends, facades,
// colours, roof light and fittings.
import { edge, walls, slab, addBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { ShapeUtils, Vector2 } from 'three';
import { newModel, glazed, stall, bench, column, planter, lamp, place, surf } from './parts.mjs';

export const RING = [[-38, 37], [-29.4, 53.8], [-15.2, 41.7], [-9, 53.8], [7.3, 46.1], [7.3, -4.8], [42.7, -28.4], [38.9, -50], [17.5, -44.5], [12.4, -59.3], [-7.2, -52.2], [-6.1, -11.4], [-19.2, 19.5]];
const roofY = (x, z) => 7.9 + 3 * ((z + 4) / 55) ** 2 + 1.1 * Math.max(0, (x - 8) / 34) ** 2;
const METAL = 0xb9bdbd, EDGE = 0x4f6675, WOOD = 0x9c7650, PANEL = 0xc9c8c1, STONE = 0x99948a;

/** Ring moved inward by o metres (every edge shifted, corners cut again). */
function inset(ring, o) {
  const n = ring.length, area = ring.reduce((s, [x, z], i) => s + x * ring[(i + 1) % n][1] - z * ring[(i + 1) % n][0], 0), k = Math.sign(area);
  const line = i => { const [a, c] = [ring[(i + n) % n], ring[(i + 1 + n) % n]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return [a[0] - d[1] * o * k, a[1] + d[0] * o * k, ...d]; };
  return ring.map((_, i) => { const [ax, az, ux, uz] = line(i - 1), [bx, bz, vx, vz] = line(i), t = ((bx - ax) * vz - (bz - az) * vx) / (ux * vz - uz * vx); return [ax + ux * t, az + uz * t]; });
}

export function build() {
  const L = newModel(13), { b, d } = L;
  // Roof skin and timber soffit over the mapped outline, cut fine enough to bend.
  const v = RING.map(p => new Vector2(...p));
  const cut = (p, q, r, n) => {
    if (n) { const m = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], pq = m(p, q), qr = m(q, r), rp = m(r, p); for (const t of [[p, pq, rp], [pq, q, qr], [rp, qr, r], [pq, qr, rp]]) cut(...t, n - 1); return; }
    const at = (a, o) => [a[0], roofY(...a) - o, a[1]];
    const grad = a => [-(roofY(a[0] + .1, a[1]) - roofY(a[0], a[1])) * 10, 1, -(roofY(a[0], a[1] + .1) - roofY(a[0], a[1])) * 10];
    b.pushTri(0, at(p, 0), at(q, 0), at(r, 0), METAL, grad([(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3]));
    b.pushTri(0, at(p, .75), at(q, .75), at(r, .75), WOOD, [0, -1, 0]);
  };
  for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) cut(RING[i], RING[j], RING[k], 2);
  walls(RING, e => {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const s = e.len * i / n, t = e.len * (i + 1) / n, y = q => roofY(e.p(q, 0)[0], e.p(q, 0)[2]), o = e.p(0, 0, 1).map((c, k) => c - e.p(0, 0)[k]);
      b.pushQuad(0, e.p(s, y(s) - .75), e.p(s, y(s) - .1), e.p(t, y(t) - .1), e.p(t, y(t) - .75), EDGE, o);
      b.pushQuad(0, e.p(s, y(s) - .1, .12), e.p(s, y(s) + .12, .12), e.p(t, y(t) + .12, .12), e.p(t, y(t) - .1, .12), 0xd0d1cd, o);
      b.pushQuad(0, e.p(s, y(s) + .12, .12), e.p(s, y(s) + .12, -.3), e.p(t, y(t) + .12, -.3), e.p(t, y(t) + .12, .12), 0xd0d1cd, [0, 1, 0]);
      // Soffit boards run out to the edge.
      for (let q = 0; q < e.len / n; q += 1.4) ribbon(d, [0, 1].map(k => { const p = e.p(s + q, 0, -.1 - k * 2.3); return [p[0], roofY(p[0], p[2]) - .78, p[2]]; }), .06, 0x77583a, { across: [e.dx, 0, e.dz] });
    }
  });

  // Walls stand 2.6 m inside the roof edge.
  const W = inset(RING, 2.6), FRONT = new Set([9, 10, 11, 12]);
  slab(b, inset(RING, -1.2), .06, 0xa9a69d);
  walls(inset(RING, -1.2), e => e.quad(b, 0, e.len, -5, .06, 0, STONE));
  walls(W, (e, i) => {
    const y = s => { const p = e.p(s, 0); return roofY(p[0], p[2]) - .7; }, n = Math.max(2, Math.round(e.len / 3.4)), w = e.len / n;
    const front = FRONT.has(i), flat = Math.min(y(0), y(e.len / 2), y(e.len)) - .15, o = e.p(0, 0, 1).map((c, k) => c - e.p(0, 0)[k]);
    for (let k = 0; k < 4; k++) { const s = e.len * k / 4, t = e.len * (k + 1) / 4; b.pushQuad(0, e.p(s, 0), e.p(s, y(s)), e.p(t, y(t)), e.p(t, 0), front ? EDGE : PANEL, o); }
    if (front) {
      glazed(L, e, .3, e.len - .3, .1, 4.1, { cols: n, o: .06, doors: n > 5 ? [2, n - 3] : [], lit: c => c % 5 === 1 });
      glazed(L, e, .3, e.len - .3, 4.75, flat, { cols: n, o: .06, lit: c => c % 3 === 1 });
      e.bar(b, 0, e.len, 4.1, 4.75, 0, .35, 0xd0d1cd);
      // Timber fins before the upper floor.
      for (let k = 0; k < n * 2; k++) { const s = (k + .5) * w / 2; b.pushQuad(0, e.p(s, 4.75, .1), e.p(s, flat, .1), e.p(s, flat, .75), e.p(s, 4.75, .75), WOOD, [e.dx, 0, e.dz]); d.pushQuad(0, e.p(s - .06, 4.75, .75), e.p(s - .06, flat, .75), e.p(s + .06, flat, .75), e.p(s + .06, 4.75, .75), WOOD, o); }
      for (let k = 0; k <= n; k += 2) { const p = e.p(Math.min(e.len - .4, k * w + .4), 0, 1.7); column(b, p[0], p[2], 0, roofY(p[0], p[2]) - .72, .14, 0xc3c5c2); }
    } else {
      e.quad(b, 0, e.len, 0, 1.1, .06, STONE);
      for (let k = 0; k < n; k++) {
        const s = k * w;
        if (k % 4 !== 3) e.quad(b, s + .5, s + w - .5, 2, 3.7, .05, 0x546a78);
        else { e.quad(b, s + .6, s + w - .6, .05, 2.7, .09, 0x798186); e.bar(d, s + .3, s + w - .3, 2.8, 2.95, 0, 1, EDGE); }
        e.quad(b, s + .5, s + w - .5, 5.4, 6.8, .05, k % 4 === 1 ? 0x77868c : 0x546a78, k % 4 === 1 ? GLOW : 0);
        for (const h of [2, 5.4]) e.bar(d, s + .4, s + w - .4, h - .1, h, 0, .12, 0xdad9d3);
        e.quad(d, s - .02, s + .02, 1.1, 7, .04, 0xa5a49d);
      }
      e.quad(b, 0, e.len, 4.3, 4.55, .07, EDGE);
    }
  });

  // Long roof light over the spine, a slim lens from fork to north end.
  const spine = t => [-13 + 22 * t + 7 * Math.sin(Math.PI * t), 40 - 88 * t];
  const wide = t => 2.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** .6 + .05, lens = (t, k, h) => { const p = spine(t); return [p[0] + k * wide(t), roofY(p[0] + k * wide(t), p[1]) + h, p[1] + k * wide(t) * .25]; };
  for (const s of [-1, 1]) {
    surf(b, (u, q) => { const m = lens(u, s * q, 0); return [m[0], roofY(...spine(u)) + .02 + 1.5 * Math.sin(Math.PI * u) ** .5 * (1 - q * q * .55), m[2]]; }, 20, 3, 0xa3abae);
    surf(b, (u, q) => { const m = lens(u, s, 0); return [m[0], m[1] - .1 + q * (.12 + roofY(...spine(u)) + 1.5 * Math.sin(Math.PI * u) ** .5 * .45 - m[1]), m[2]]; }, 20, 1, 0x52697a, [s, 0, 0]);
    for (let i = 1; i < 20; i++) { const m = lens(i / 20, s * 1.01, 0), y = roofY(...spine(i / 20)) + 1.5 * Math.sin(Math.PI * i / 20) ** .5 * .45; ribbon(d, [m, [m[0], y, m[2]]], .1, 0xc3c5c2, { across: [0, 0, 1] }); }
  }
  // Standing seams across the roof.
  for (let z = -56; z < 53; z += 3) {
    const xs = []; RING.forEach(([ax, az], i) => { const [cx, cz] = RING[(i + 1) % RING.length]; if ((az > z) !== (cz > z)) xs.push(ax + (cx - ax) * (z - az) / (cz - az)); });
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) { const n = Math.ceil((xs[i + 1] - xs[i]) / 9); ribbon(d, Array.from({ length: n + 1 }, (_, k) => { const x = xs[i] + (xs[i + 1] - xs[i]) * k / n; return [x, roofY(x, z) + .09, z]; }), .09, 0x9da3a4, { across: [0, 0, 1] }); }
  }
  // Vents beside it and on the north-east wing.
  for (const [x, z] of [[24, -34], [29, -37], [34, -40], [-3, -44]]) { const y = roofY(x, z); addBox(b, x - 1.1, x + 1.1, y - .2, y + 1.2, z - .9, z + .9, 0xa9adab); addBox(d, x - .8, x + .8, y + 1.2, y + 1.25, z - .6, z + .6, 0x596064); }

  // Forecourt toward the parking lot: stalls, seats, board.
  const e = edge([-11.8, -13], [-12.6, -50], -1), az = Math.atan2(-1, -.02);
  const row = newModel(1); [0xa8553c, 0x7d8f6a, 0xc39a4a, 0x5f7f95].forEach((c, i) => stall(row, -15 + i * 4.6, 0, 3.8, c));
  addBox(row.b, -17.4, 1.2, 3.35, 3.6, -2.4, 2, 0xd0d1cd, 0, { bottom: true }); addBox(row.b, -17.2, 1, 0, 3.35, -2.3, -.02, PANEL);
  for (const x of [-17, -8, .8]) column(row.b, x, 1.7, 0, 3.4, .08, 0x8b9296);
  place(L, row, -12.8, .06, -36, az);
  for (let i = 0; i < 4; i++) { const p = e.p(2 + i * 4, 0); addBox(d, p[0] - .25, p[0] + .1, .48, .54, p[2] - .9, p[2] + .9, WOOD); addBox(d, p[0] - .2, p[0] + .05, .06, .48, p[2] - .7, p[2] - .5, 0x6b7074); addBox(d, p[0] - .2, p[0] + .05, .06, .48, p[2] + .5, p[2] + .7, 0x6b7074); }
  slab(b, [[-14.6, -55], [-7, -55], [-7.5, -10.7], [-20.6, 20], [-37, 33], [-42, 33], [-24, 16]], .05, 0xa9a69d);
  walls([[-14.6, -55], [-7, -55], [-7.5, -10.7], [-20.6, 20], [-37, 33], [-42, 33], [-24, 16]], (q, i) => { if (i > 3 || !i) q.quad(b, 0, q.len, -4, .05, 0, STONE); });
  planter(L, -15.4, -14, -14, -4); lamp(L, -17.5, -2, 7); lamp(L, -31, 25.5, 7);
  addBox(b, -21.8, -21.5, 0, 3, 8, 10.6, EDGE); addBox(b, -21.86, -21.8, .9, 2.7, 8.3, 10.3, 0xd9d4c4);
  // Sign band over the main doors.
  const f = edge(W[10], W[11], 1), out = f.p(0, 0, 1)[0] < f.p(0, 0)[0] ? 1 : -1;
  f.quad(b, 13, 25, 4.25, 4.65, .37 * out, 0xe0dac8, GLOW);
  return L;
}
