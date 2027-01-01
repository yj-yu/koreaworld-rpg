// Busan International Finance Center landmark tower, Munhyeon-dong (2014).
// Facts: 289 m, 63 floors, architect HAUD, concrete and glass
//   https://en.wikipedia.org/wiki/Busan_International_Finance_Center
// Plan: OpenStreetMap outline, 44 x 45 m with cut corners, plus the low north and east blocks.
// Estimated: taper, sloped glass crown, fins, belt floors, podium heights, lit panes.
// Two draws: stone and metal share the glossy curtain wall batch with the glass.
import { createLeveled, GLASS as G, GLOW, addBox, addStrut, slab, edge, walls } from '../leveled-kit.mjs';
import { blend, hash, mix, rect, roof } from './common.mjs';

const GLASS_A = 0x5f8297, GLASS_B = 0x86a5b4, WHITE = 0xd3d6d6, STONE = 0xc4c1b8, DARK = 0x33424d;
export function build() {
  const L = createLeveled({ glass: { rough: .24, metal: .3 }, emissive: [1, .86, .64] }), { b, d } = L;
  // Model ground is y 1.5: the first 1.5 m stand below the street (yOff -1.5).
  const Y = 1.5, LOBBY = Y + 12, TOP = 271, FL = 60, fh = (TOP - LOBBY) / FL;
  const ringAt = y => {
    const t = Math.max(0, Math.min(1, (y - LOBBY) / (290.4 - LOBBY))), s = t * t * .75 + t * .25;
    const h = mix(22, 17.4, s), c = mix(4.6, 8.4, s), k = h - c;
    return [[-k, -h], [k, -h], [h, -k], [h, k], [k, h], [-k, h], [-h, k], [-h, -k]];
  };
  const crown = (x, z) => 284.4 + 6 * (x - z) / 34.8;                  // sloped cut
  const quad = (B, p0, p1, q0, q1, y0, y1, u0, u1, o, hex, bucket) => { // piece of one tower face
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz), nx = dz / l * o, nz = -dx / l * o;
    const at = (a, c, u, y) => [mix(a[0], c[0], u) + nx, y, mix(a[1], c[1], u) + nz];
    B.pushQuad(bucket, at(p0, p1, u0, y0), at(q0, q1, u0, y1), at(q0, q1, u1, y1), at(p0, p1, u1, y0), hex, [nx || dz / l, 0, nz || -dx / l]);
  };
  const belts = new Set([18, 19, 39, 40]);
  for (let f = 0; f < FL; f++) {
    const y0 = LOBBY + f * fh, y1 = y0 + fh, ym = y0 + 1.05, A = ringAt(y0), M = ringAt(ym), B = ringAt(y1), belt = belts.has(f);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, main = i % 2 === 0, n = main ? 5 : 1;
      quad(b, A[i], A[j], M[i], M[j], y0, ym, 0, 1, .12, belt ? DARK : main ? 0x9fb2ba : WHITE, G);
      for (let k = 0; k < n; k++) {
        const r = hash(f, i, k), on = !belt && r < .1;
        const hex = belt ? 0x4a5a64 : on ? 0x86a0ab : blend(main ? GLASS_A : 0x4c6b7f, GLASS_B, .15 + .5 * hash(k, f, i));
        quad(b, M[i], M[j], B[i], B[j], ym, y1, k / n, (k + 1) / n, 0, hex, on ? GLOW : G);
      }
    }
  }
  // Fins run the full height; four belts and the crown tie them.
  const cuts = [LOBBY, 60, 110, 160, 210, 245, TOP];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, main = i % 2 === 0, n = main ? 10 : 2;
    for (let s = 0; s + 1 < cuts.length; s++) {
      const A = ringAt(cuts[s]), B = ringAt(cuts[s + 1]);
      const la = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]);
      for (let k = 0; k <= n; k++) {
        const heavy = main ? k === 0 || k === n || k === 3 || k === 7 : k === 1, B0 = heavy ? b : d, w = (heavy ? .34 : .12) / la, o = heavy ? .62 : .38, u = k / n;
        if (!main && k !== 1) continue;
        const u0 = Math.max(0, u - w), u1 = Math.min(1, u + w), dx = (A[j][0] - A[i][0]) / la, dz = (A[j][1] - A[i][1]) / la, nx = dz, nz = -dx;
        quad(B0, A[i], A[j], B[i], B[j], cuts[s], cuts[s + 1], u0, u1, o, WHITE, G);
        for (const [q, m] of [[u0, -1], [u1, 1]]) {
          const a = [mix(A[i][0], A[j][0], q), mix(A[i][1], A[j][1], q)], c = [mix(B[i][0], B[j][0], q), mix(B[i][1], B[j][1], q)];
          B0.pushQuad(G, [a[0], cuts[s], a[1]], [c[0], cuts[s + 1], c[1]], [c[0] + nx * o, cuts[s + 1], c[1] + nz * o], [a[0] + nx * o, cuts[s], a[1] + nz * o], WHITE, [dx * m, 0, dz * m]);
        }
      }
    }
  }
  // Crown: open glass screens cut on a slope, with a lit edge.
  const R = ringAt(TOP), T = ringAt(290.4);
  slab(b, R, TOP, 0x8b9194, { bucket: G });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, n = i % 2 ? 3 : 8, ya = crown(...T[i]), yb = crown(...T[j]);
    const top = (u, o = 0) => { const a = R[i], c = R[j], l = Math.hypot(c[0] - a[0], c[1] - a[1]), y = mix(ya, yb, u), t = (y - TOP) / (290.4 - TOP);
      return [mix(mix(a[0], c[0], u), mix(T[i][0], T[j][0], u), t) + (c[1] - a[1]) / l * o, y, mix(mix(a[1], c[1], u), mix(T[i][1], T[j][1], u), t) - (c[0] - a[0]) / l * o]; };
    const bot = (u, o = 0) => { const a = R[i], c = R[j], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [mix(a[0], c[0], u) + (c[1] - a[1]) / l * o, TOP, mix(a[1], c[1], u) - (c[0] - a[0]) / l * o]; };
    for (let k = 0; k < n; k++) b.pushQuad(G, bot(k / n), top(k / n), top((k + 1) / n), bot((k + 1) / n), blend(GLASS_A, GLASS_B, .3 + .5 * hash(i, k)));
    for (let k = 0; k < n; k++) addStrut(k % 2 || !k ? b : d, bot(k / n, .2), top(k / n, .2), .22, WHITE, G);
    for (let m = 1; m < 4; m++) addStrut(d, bot(0, .15).map((v, q) => mix(v, top(0, .15)[q], m / 4)), bot(1, .15).map((v, q) => mix(v, top(1, .15)[q], m / 4)), .1, WHITE, G);
    addStrut(b, top(0, .1), top(1, .1), .42, WHITE, G);
    addStrut(b, [top(0, .65)[0], top(0)[1] - .9, top(0, .65)[2]], [top(1, .65)[0], top(1)[1] - .9, top(1, .65)[2]], .14, 0xfff0d2, GLOW);
  }
  addBox(b, -10, 9, TOP, TOP + 8, -9, 9, 0xa9b0b3, G); addBox(d, -6, 1, TOP + 8, TOP + 10.5, -5, 4, 0x8d9498, G);
  // Tall lobby: round piers in front of set back glass, stone corners.
  const P = ringAt(LOBBY), In = P.map(([x, z]) => [x * .9, z * .9]);
  slab(b, P, LOBBY, 0xb9bdbd, { bucket: G, down: true });
  walls(In, (e, i) => {
    e.quad(b, 0, e.len, 0, Y + .5, 0, 0x7e7f7b, G);
    const n = i % 2 ? 1 : 4;
    for (let k = 0; k < n; k++) for (let r = 0; r < 3; r++) {
      const on = r < 1 || hash(i, k, r) < .3;
      e.quad(b, k * e.len / n, (k + 1) * e.len / n, Y + .5 + r * 3.85, Y + .5 + (r + 1) * 3.85, 0, on ? 0x8ea6ae : 0x587485, on ? GLOW : G);
    }
    const m = i % 2 ? 4 : 16;
    for (let k = 0; k <= m; k++) e.bar(d, Math.max(0, k * e.len / m - .06), Math.min(e.len, k * e.len / m + .06), Y + .5, LOBBY, 0, .16, 0x9aa3a7, G);
    for (let r = 1; r < 3; r++) e.bar(d, 0, e.len, Y + .4 + r * 3.85, Y + .6 + r * 3.85, 0, .12, 0x9aa3a7, G);
  });
  walls(P, (e, i) => {
    e.quad(b, 0, e.len, LOBBY - .9, LOBBY, .2, WHITE, G);
    const n = i % 2 ? 1 : 4;
    for (let k = 0; k < n; k++) { const p = e.p((k + (i % 2 ? 0 : .02)) * e.len / n + .2, 0, -.9); addBox(b, p[0] - .75, p[0] + .75, 0, LOBBY, p[2] - .75, p[2] + .75, STONE, G); }
  });
  slab(b, ringAt(LOBBY).map(([x, z]) => [x * 1.04, z * 1.04]), Y + .16, 0xb3b1aa, { bucket: G });
  walls(ringAt(LOBBY).map(([x, z]) => [x * 1.04, z * 1.04]), e => e.quad(b, 0, e.len, 0, Y + .16, 0, 0x9d9b95, G));
  // South entrance canopy and doors.
  addBox(b, -8, 8, Y + 4.6, Y + 5, 19.8, 27.5, WHITE, G, { bottom: true });
  for (const x of [-7, 7]) addStrut(b, [x, Y + 5, 27], [x, Y + 9.5, 20], .1, 0x8f979b, G);
  addBox(b, -7.4, 7.4, Y + 4.52, Y + 4.58, 26.6, 27, 0xfff0d2, GLOW, { bottom: true });
  for (let k = -2; k <= 2; k++) { addBox(d, k * 2.4 - 1, k * 2.4 + 1, Y + .16, Y + 3, 19.85, 20.1, 0x3f525d, G); for (const s of [-.12, .12]) addBox(d, k * 2.4 + s - .025, k * 2.4 + s + .025, Y + 1, Y + 2, 20.1, 20.2, 0xb9bfc2, G); }
  // Low blocks from the map outline: north hall and east wing.
  const low = (ring, floors, skip, seed) => {
    const h = 4.7, top = Y + floors * h;
    walls(ring, (e, i) => {
      if (skip.includes(i)) return;
      const n = Math.max(2, Math.round(e.len / 7)), w = e.len / n;
      for (let f = 0; f < floors; f++) {
        const y = f ? Y + f * h : 0, a = Y + f * h + (f ? 1.2 : .45);
        e.quad(b, 0, e.len, y, a, .1, f ? STONE : 0x8b8a84, G);
        for (let k = 0; k < n; k++) { const on = hash(seed, i, f, k) < (f ? .16 : .45); e.quad(b, k * w, (k + 1) * w, a, Y + (f + 1) * h, -.25, on ? 0x86a0ab : blend(0x55707f, GLASS_B, hash(f, k, i) * .5), on ? GLOW : G); }
        for (let k = 0; k <= n; k++) e.bar(k % 2 ? d : b, Math.max(0, k * w - .3), Math.min(e.len, k * w + .3), a, Y + (f + 1) * h, -.25, .1, STONE, G);
        for (let k = 0; k < n; k++) for (const u of [.33, .66]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, a, Y + (f + 1) * h, -.18, 0x9aa3a7, G);
      }
    });
    walls(ring, (e, i) => { if (!skip.includes(i)) e.bar(b, 0, e.len, top, top + 1.1, -.4, .1, STONE, G); });
    slab(b, ring, top + .3, 0x969a98, { bucket: G });
  };
  low([[-34.6, -53.4], [43, -53.6], [41.6, -40.3], [31.2, -21.9], [-21.5, -22.5], [-32.7, -22.7]], 4, [], 5);
  low([[22, -20], [33.6, -20], [33.5, 9.1], [22, 9.1]], 3, [0, 3], 9);
  addBox(d, -20, -8, Y + 19.1, Y + 22, -45, -36, 0xaeb3b3, G); addBox(d, 6, 20, Y + 19.1, Y + 21.5, -46, -34, 0xaeb3b3, G);
  // Glass link between tower and hall.
  addBox(b, -7, 7, Y + 5, Y + 9, -22.6, -20.5, 0x6d8896, G, { bottom: true });
  return L;
}
