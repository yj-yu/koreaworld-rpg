// Myeongnyang victory memorial park at Usuyeong, Haenam, above the Uldolmok
// strait, laid out from the satellite picture: the 2017 exhibition hall of the
// battle, shaped after a panokseon warship (white curved hull round a taller
// block, one basement and three floors), the victory tower on its round court,
// the older hall with a brown two-tier hipped roof and a purple-blue glass
// pyramid, the figures and the stones between them. Plans and roof colours
// follow the picture; heights come from shadow lengths; elevations, tower
// shape, figures and stones are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1597, [.62, .47, .26]), id = 'memorial-haenam-myeongnyang', LIFT = 9.5, RY = -2.533;
const granite = 0x9d978a, glass = 0x3e5964, frame = 0x50575a, bronze = 0x57513f, white = 0xc9c8c2, dark = 0x3a3f44;
const mix = (a, c, t) => a + (c - a) * t;
// Everything is written in metres east (x) and south (z) of the pivot, heights
// over the ground there; a part can be drawn in its own frame and set down here.
const mark = () => b.buckets.map(k => k.pos.length);
function place(from, ang, tx, ty, tz) {
  const c = Math.cos(ang), s = Math.sin(ang);
  b.buckets.forEach((k, i) => { for (const [arr, x, y, z] of [[k.pos, tx, ty, tz], [k.norm, 0, 0, 0]]) for (let j = from[i]; j < arr.length; j += 3) { const u = arr[j], v = arr[j + 2]; arr[j] = u * c + v * s + x; arr[j + 1] += y; arr[j + 2] = -u * s + v * c + z; } });
}
const all = mark();
const both = (q, hex, bucket = 0) => { addQuad(b, ...q, hex, bucket); addQuad(b, ...[...q].reverse(), hex, bucket); };

// 1. The 2017 hall. Outline read from the picture, clockwise from the west.
const pic = ([x, z]) => [(x - 550) * .0818 - 11.5, (z - 550) * .0818 - 45.3], F = -4, BASE = -9.5;
const sea = [[365, 1060], [340, 960], [312, 860], [285, 760], [262, 660], [247, 560], [254, 510], [275, 468], [302, 436], [335, 408], [368, 388], [404, 370], [445, 356], [490, 347], [540, 343], [590, 344], [640, 351], [690, 361], [735, 372], [775, 385]].map(pic);
const land = [[775, 385], [757, 440], [740, 500], [720, 590], [700, 680], [682, 765], [665, 840], [657, 930], [650, 1020], [557, 1047], [470, 1065], [417, 1064], [365, 1060]].map(pic);
const top = k => mix(9.4, 13.2, Math.min(1, k / 13) ** 1.3); // the gunwale rises to the bow
{
  const n = sea.length - 1, norm = i => { const p = sea[Math.max(0, i - 1)], q = sea[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
  const at = (k, y, d = 0) => { const i = Math.min(n - 1, Math.floor(k)), t = k - i, A = norm(i), B = norm(i + 1); return [mix(sea[i][0], sea[i + 1][0], t) + mix(A[0], B[0], t) * d, y, mix(sea[i][1], sea[i + 1][1], t) + mix(A[1], B[1], t) * d]; };
  const strip = (k0, k1, y0, y1, d0, d1, hex, bucket) => addQuad(b, at(k1, y0(k1), d0), at(k0, y0(k0), d0), at(k0, y1(k0), d1), at(k1, y1(k1), d1), hex, bucket);
  const R = 8, hull = r => k => mix(F + 4.3, F + top(k), r / R), fl = r => -1.1 + 1.5 * (r / R) ** .8, C = y => () => y;
  for (let k = 0; k < n; k++) {
    strip(k, k + 1, C(BASE), C(F + .3), -.9, -.9, 0x716d65);
    const door = k === 9 || k === 10, W = 2;
    for (let j = 0; j < W; j++) { const a = k + j / W, e = k + (j + 1) / W, lit = b.rng() < .55; strip(a, e, C(F + .3), C(F + 4.3), -1.3, -1.3, lit ? shade(HUE.glassPale, .75 + b.rng() * .2) : jitter(b, glass, .15), lit ? GLOW : 0); strip(a, a + .05, C(F + .3), C(F + 4.3), -1.24, -1.24, frame); strip(a, e, C(F + 2.8), C(F + 2.92), -1.22, -1.22, frame); }
    if (door) strip(k + .15, k + .85, C(F + .1), C(F + 2.7), -1.1, -1.1, 0x8ea2a6, GLOW);
    addQuad(b, at(k, F + .3, -1.4), at(k + 1, F + .3, -1.4), at(k + 1, F + .3, -.9), at(k, F + .3, -.9), 0x8a857b);
    const [x, , z] = at(k, 0, -.75); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 4.35, r0: .26, r1: .26, sides: 6, hex: white });
    addQuad(b, at(k + 1, F + 4.3, -1.4), at(k, F + 4.3, -1.4), at(k, F + 4.3, fl(0)), at(k + 1, F + 4.3, fl(0)), 0x8b8a86);
    for (let r = 0; r < R; r++) {
      const port = r === 5 && k > 0; // the row of oar and gun ports under the gunwale
      const y0 = q => hull(r)(q) + .06, y1 = q => hull(r + 1)(q), c = r === 7 ? white : r < 3 ? jitter(b, 0x9a8468, .08) : jitter(b, 0xb5b0a5, .05);
      if (!port) strip(k, k + 1, y0, y1, fl(r), fl(r + 1), c);
      else { strip(k, k + 1, y0, y1, fl(r) - .3, fl(r + 1) - .3, b.rng() < .5 ? 0x7e8a86 : 0x43555d, b.rng() < .5 ? GLOW : 0); for (let j = 0; j < 3; j++) strip(k + j / 3, k + j / 3 + .13, y0, y1, fl(r), fl(r + 1), 0x9a8468); strip(k, k + 1, q => y0(q) - .1, q => y0(q) + .12, fl(r) + .02, fl(r) + .02, white); }
      if (!port) strip(k, k + 1, q => y0(q) - .08, y0, fl(r) - .02, fl(r) - .02, dark);
    }
    // White gunwale: a crescent roof between the hull and the sunken deck.
    const wide = q => q < 12 ? 7.2 * Math.sin(Math.min(1, Math.max(0, q) / 12) * Math.PI) ** .8 + .7 : .7, up = q => F + top(q), I = q => at(q, up(q) - .05, .4 - wide(q));
    for (const [o0, o1, hex] of [[0, .5, 0xd2d2cd], [.5, 1, 0xc3c5c3]]) { const E = (q, t) => { const A = at(q, up(q), fl(R)), B = I(q); return A.map((v, i) => mix(v, B[i], t)); }; addQuad(b, E(k + 1, o0), E(k, o0), E(k, o1), E(k + 1, o1), hex); }
    const A = I(k), B = I(k + 1); addQuad(b, B, A, [A[0], F + 8, A[2]], [B[0], F + 8, B[2]], 0x9fa09c);
  }
  // Straight land side: plain panels, slit windows, a white parapet.
  for (let i = 1; i < land.length; i++) {
    const [p, q] = [land[i], land[i - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d], H = F + mix(12.6, 9.4, Math.min(1, i / 9)), south = i > 8;
    panel(b, f, 0, l, BASE, H, 0, 0xaeaaa0); bar(b, f, 0, l, H - .7, H + .4, -.35, .12, white); panel(b, (u, y, d) => f(l - u, y, -.35 - d), 0, l, F + 8, H + .4, 0, white);
    for (let y = F + 1.2; y < H - .8; y += 1.5) panel(b, f, 0, l, y, y + .06, .015, 0x86837b);
    const m = Math.max(1, Math.round(l / 2.6)); for (let j = 0; j < m; j++) { const u = (j + .5) * l / m; for (const y of south ? [F + .6, F + 4.6] : [F + 5.6, F + 8.6]) { if (y + 2.2 > H - .8) continue; const on = b.rng() < .5, w = south ? .95 : .45; panel(b, f, u - w - .08, u + w + .08, y - .08, y + 2.28, .03, frame); panel(b, f, u - w, u + w, y, y + 2.2, .05, on ? 0x93a19b : 0x40535c, on ? GLOW : 0); } }
  }
  // Sunken deck, then the taller block with its two banks of louvred roof.
  const ring = [...sea, ...land.slice(1, -1)], D = F + 8.1; let cx = -11, cz = -34;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; addTri(b, [cx, D, cz], [q[0], D, q[1]], [p[0], D, p[1]], 0x6b7378); }
  const from = mark(), hx = 12.2, hz = 14, T = F + 17.4; // the block, 15 degrees off the grid
  for (const [s, d, U] of [['front', hz, hx], ['back', hz, hx], ['left', hx, hz], ['right', hx, hz]]) { const f = wallFrame(s, d), n = Math.round(U / 1.5); panel(b, f, -U, U, D, T, 0, 0xbcb8ae); for (let y = D + 1; y < T - 1; y += 1.35) panel(b, f, -U, U, y, y + .07, .015, 0x8f8b82);
    bar(b, f, -U - .15, U + .15, T - .75, T + .35, -.4, .15, white); panel(b, (u, y, e) => f(-u, y, -.4 - e), -U, U, T - .5, T + .35, 0, white);
    if (s !== 'right') for (let i = 0; i < n; i++) { const u = -U + (i + .5) * 2 * U / n, on = b.rng() < .6; panel(b, f, u - 1.15, u + 1.15, D + 4.2, D + 7.2, .02, on ? 0x93a5a6 : 0x40555f, on ? GLOW : 0); for (const o of [-1.15, 0, 1.15]) bar(b, f, u + o - .05, u + o + .05, D + 4.1, D + 7.3, 0, .12, frame); } }
  addQuad(b, [-hx, T - .45, hz], [hx, T - .45, hz], [hx, T - .45, -hz], [-hx, T - .45, -hz], 0xb9ae98);
  for (const [z, x0, x1] of [[-9.4, -11, 5.2], [7.2, -5.5, 11]]) { const N = 10, w = (x1 - x0) / N; for (let i = 0; i < N; i++) { const a = x0 + i * w, c = a + w; addQuad(b, [a, T - .1, z + 3], [c - .12, T - .1, z + 3], [c - .12, T + 1.3, z - 2.4], [a, T + 1.3, z - 2.4], jitter(b, 0x737a7e, .06)); addQuad(b, [c - .12, T, z + 3], [c, T, z + 3], [c, T + 1.42, z - 2.4], [c - .12, T + 1.42, z - 2.4], 0xa3a9ab); } addQuad(b, [x1, T - .5, z - 2.4], [x0, T - .5, z - 2.4], [x0, T + 1.3, z - 2.4], [x1, T + 1.3, z - 2.4], 0x8c9092); for (const x of [x0, x1]) { const q = [[x, T - .5, z + 3], [x, T - .1, z + 3], [x, T + 1.3, z - 2.4], [x, T - .5, z - 2.4]]; both(q, 0x8c9092); } }
  for (const [x, z] of [[7.4, -9], [10, -9], [7.4, -5.4], [10, -5.4], [7.4, -1.8], [10, -1.8], [-9, 5], [-9, 8]]) { addBox(b, x - 1.05, x + 1.05, T - .5, T + .75, z - 1.1, z + 1.1, 0x9b9d9b); addQuad(b, [x - .85, T + .77, z + .9], [x + .85, T + .77, z + .9], [x + .85, T + .77, z - .9], [x - .85, T + .77, z - .9], 0x4a5053); }
  place(from, -.262, -12, 0, -42);
  // Stern: folded glass lantern over the south court and a small plant roof.
  const S = F + 8.2; for (const [x, z, w, d, h] of [[-13.2, -24.2, 4.4, 8.4, 2.2], [-7, -25.8, 9.2, 3.4, 1.7]]) addBox(b, x - w / 2, x + w / 2, S - .2, S + h, z - d / 2, z + d / 2, w > 5 ? 0x8f7468 : 0xc6c6c0);
  const V = [[-19.5, -12.6], [-13.5, -14.6], [-3.9, -16.6], [-3.6, -7.6], [-11, -5.4], [-19.2, -4.4]], ap = [[-12, S + 3.2, -13.6], [-7.6, S + 3.2, -9]]; for (let i = 0; i < 6; i++) { const p = V[i], q = V[(i + 1) % 6], a = ap[i < 3 ? 0 : 1], h = 1.3; addQuad(b, [q[0], S - .2, q[1]], [p[0], S - .2, p[1]], [p[0], S + h, p[1]], [q[0], S + h, q[1]], white); addTri(b, [q[0], S + h, q[1]], [p[0], S + h, p[1]], a, i % 2 ? 0xd0cbb9 : 0xa8a28f, i % 2 ? GLOW : 0); if (i === 2 || i === 5) addTri(b, [q[0], S + h, q[1]], a, ap[i < 3 ? 1 : 0], 0xc8c3b3); }
}
{ // Name on a free-standing wall by the north-west doors.
  const from = mark(), f = wallFrame('front', .3); addBox(b, -6.2, 6.2, -2.5, 2.1, -.3, .3, 0xa59f92); signText(b, f, '명량대첩 해전사 기념전시관', 0, .75, .72, { d: .02, hex: 0x34383a, gap: .16, w: .12 }); place(from, -2.36, -36, -3.4, -66); }

// 2. The older hall: white walls, dark red posts, brown tiles in two tiers.
{
  const from = mark(), X = 11.7, Z = 12.8, w = 10.2, d = 11.2, E = 4.1, x = 6.9, z = 7.1, U = 6.5, tile = 0x76605a, ridge = 0x927a71, wall = 0xc9c1ae, post = 0x6e3429;
  addBox(b, -w - .9, w + .9, -4.6, -.02, -d - .9, d + .9, 0x8a8478); for (let i = 0; i < 6; i++) addBox(b, -3.4, 3.4, -4.4, -.1 - i * .16, d + .9 + i * .34, d + 1.24 + i * .34, shade(granite, 1 - i * .02));
  for (const [s, D, L, n] of [['front', d, w, 7], ['back', d, w, 7], ['left', w, d, 7], ['right', w, d, 7]]) { const f = wallFrame(s, D), q = 2 * L / n; panel(b, f, -L, L, 0, E + .3, 0, wall); bar(b, f, -L, L, 0, .5, 0, .1, 0x8f887c); bar(b, f, -L - .2, L + .2, E - .35, E - .05, 0, .3, 0x4c6a5c); bar(b, f, -L - .2, L + .2, E - .05, E + .15, 0, .4, post);
    for (let i = 0; i <= n; i++) { const u = -L + i * q; bar(b, f, u - .17, u + .17, 0, E - .35, 0, .24, post); if (i === n) break; const m = u + q / 2, door = s === 'front' && i === 3, on = b.rng() < .55; if (door) { panel(b, f, m - 1.2, m + 1.2, .05, 2.9, .06, 0x7f979d, GLOW); for (const o of [-1.2, 0, 1.2]) bar(b, f, m + o - .05, m + o + .05, .05, 2.9, .05, .14, frame); continue; } if (s === 'back' && i > 2) continue;
      panel(b, f, m - .95, m + .95, 1.1, 2.95, .03, 0x5a3a2c); panel(b, f, m - .85, m + .85, 1.2, 2.85, .05, on ? 0xc9b98f : 0x51626a, on ? GLOW : 0); for (let k = 1; k < 6; k++) panel(b, f, m - .85 + k * .283 - .025, m - .85 + k * .283 + .025, 1.2, 2.85, .07, 0x5a3a2c); panel(b, f, m - .85, m + .85, 2, 2.06, .07, 0x5a3a2c); } }
  const at = (p, q, t, s) => p.map((v, i) => mix(v, q[i], t) - (i === 1 ? s * 4 * t * (1 - t) : 0));
  // One slope between an eave and an upper line, with rolls and a slight sag.
  const slope = (a, c, e, g, n, sag, lift = 0, k0 = 0) => { const pt = (u, t) => { const p = at([mix(a[0], c[0], u), mix(a[1], c[1], u) + lift * Math.abs(2 * u - 1) ** 3, mix(a[2], c[2], u)], [mix(e[0], g[0], u), mix(e[1], g[1], u), mix(e[2], g[2], u)], t, sag); return p; };
    for (let i = k0; i < n; i++) for (let j = 0; j < 3; j++) { const u0 = i / n, u1 = (i + 1) / n, t0 = j / 3, t1 = (j + 1) / 3; addQuad(b, pt(u0, t0), pt(u1, t0), pt(u1, t1), pt(u0, t1), jitter(b, tile, .07)); const o = (u, t, h) => { const p = pt(u, t); p[1] += h; return p; }, m = (u0 + u1) / 2, r = .2 / n; addQuad(b, o(m - r, t0, .02), o(m, t0, .14), o(m, t1, .14), o(m - r, t1, .02), ridge); addQuad(b, o(m, t0, .14), o(m + r, t0, .02), o(m + r, t1, .02), o(m, t1, .14), shade(tile, .85)); }
    const lo = (u, h) => { const p = pt(u, 0); p[1] -= h; return p; }; for (let i = Math.floor(k0 / n * 6); i < 6; i++) { addQuad(b, lo(i / 6, .3), lo((i + 1) / 6, .3), lo((i + 1) / 6, 0), lo(i / 6, 0), 0x4b2e27); const p = lo(i / 6, .3), q = lo((i + 1) / 6, .3); addQuad(b, [p[0] * .86, E + .15 + (p[1] > E + 2 ? 3.6 : 0), p[2] * .86], [q[0] * .86, E + .15 + (q[1] > E + 2 ? 3.6 : 0), q[2] * .86], q, p, 0x6e4f42); }
    const hip = [0, 1, 2, 3].map(j => pt(1, j / 3)); if (!k0 || k0 < n) for (let j = 0; j < 3; j++) addStrut(b, [hip[j][0], hip[j][1] + .1, hip[j][2]], [hip[j + 1][0], hip[j + 1][1] + .1, hip[j + 1][2]], .2, ridge); };
  const lower = E + .4, up = E + 2.9, R1 = [[-X, lower, Z], [X, lower, Z], [X, lower, -Z], [-X, lower, -Z]], R2 = [[-x, up, z], [x, up, z], [x, up, -z], [-x, up, -z]];
  slope(R1[0], R1[1], R2[0], R2[1], 20, .22, .35); slope(R1[1], R1[2], R2[1], R2[2], 22, .22, .35); slope(R1[3], R1[0], R2[3], R2[0], 22, .22, .35);
  { // South-east side: tiles near the south corner, then the open pale terrace.
    const c = 2.4; const q = (px, t) => [px, mix(lower, up, t), mix(-Z, -z, t)]; for (let i = 0; i < 9; i++) { const p0 = X - i * (X - c) / 9, p1 = X - (i + 1) * (X - c) / 9, k = p => Math.max(c, Math.min(p, x)); addQuad(b, q(p0, 0), q(p1, 0), q(k(p1), 1), q(k(p0), 1), jitter(b, tile, .08)); addStrut(b, q((p0 + p1) / 2, .02), q(k((p0 + p1) / 2), .98), .06, ridge); }
    const yT = lower + .1; addBox(b, -X, c, yT - .35, yT, -Z, -z, 0xb8ad9f); addQuad(b, [c, yT, -z], [c, yT, -Z], [c, lower + .2, -Z], [c, up, -z], wall); addQuad(b, [-X + .5, yT, -Z + .05], [-X + .5, yT, -z], [-x + .3, up - .35, -z], [-X + .5, lower + .12, -Z + .05], wall);
    for (let i = 0; i <= 8; i++) addStrut(b, [mix(-X, c, i / 8), yT, -Z + .1], [mix(-X, c, i / 8), yT + 1, -Z + .1], .04, frame); for (const h of [.5, 1]) addStrut(b, [-X, yT + h, -Z + .1], [c, yT + h, -Z + .1], .04, frame); addBox(b, -2.2, -1.2, yT, yT + .7, -Z + 2, -Z + 3, 0x6d6a62); }
  const e2 = U + 1.2; for (const [s, D, L] of [['front', U, U], ['back', U, U], ['left', U, U], ['right', U, U]]) { const f = wallFrame(s, D), n = 6, q = 2 * L / n; const y0 = s === 'back' ? lower : up - .2; panel(b, f, -L, L, y0, up + 1.35, 0, wall); for (let i = 0; i < n; i++) { const u = -L + i * q; bar(b, f, u - .12, u + .12, y0, up + 1.3, 0, .15, post); const on = b.rng() < .6; panel(b, f, u + .3, u + q - .3, up + .15, up + 1.05, .03, on ? 0xc9b98f : 0x51626a, on ? GLOW : 0); } }
  const y2 = up + 1.3, y3 = y2 + 2.35, a = 2.75, Q1 = [[-e2, y2, e2], [e2, y2, e2], [e2, y2, -e2], [-e2, y2, -e2]], Q2 = [[-a, y3, a], [a, y3, a], [a, y3, -a], [-a, y3, -a]];
  for (let i = 0; i < 4; i++) slope(Q1[i], Q1[(i + 1) % 4], Q2[i], Q2[(i + 1) % 4], 13, .16, .3);
  for (const s of ['front', 'back', 'left', 'right']) { const f = wallFrame(s, a); bar(b, f, -a - .12, a + .12, y3 - .15, y3 + .4, 0, .14, 0x5d4a45); const ap = [0, y3 + 2.5, 0], n = 5, P = (u, t) => { const p = f(u, y3 + .4, 0); return p.map((v, i) => mix(v, ap[i], t)); };
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const t0 = j / 3, t1 = (j + 1) / 3, u0 = -a + i * 2 * a / n, u1 = u0 + 2 * a / n; addQuad(b, P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1), jitter(b, 0x57508a, .16)); } for (let i = 1; i < n; i++) addStrut(b, P(-a + i * 2 * a / n, 0), P(-a + i * 2 * a / n, .97), .03, 0x9a97a8); addStrut(b, P(-a, 0), ap, .08, 0x9a97a8); }
  // Shed annex behind, with its red edge.
  { const x0 = -14, x1 = 0, z0 = -19.5, z1 = -12.95; addBox(b, x0 + .5, x1 - .5, -4.6, 2.75, z0 + .5, z1, 0xb9b09f); const N = 22; for (let i = 0; i < N; i++) { const p = mix(x0, x1, i / N), q = mix(x0, x1, (i + 1) / N); addQuad(b, [q, 2.7, z0], [p, 2.7, z0], [p, 4.1, z1], [q, 4.1, z1], jitter(b, 0x6a6467, .06)); addStrut(b, [p, 2.74, z0], [p, 4.14, z1], .05, 0x857d7f); } both([[x0, 2.6, z1], [x1, 2.6, z1], [x1, 4.1, z1], [x0, 4.1, z1]], 0xb0a896); addBox(b, x0 - .05, x1 + .05, 4, 4.4, z1 - .1, z1 + .25, 0x7c2f2c); for (const q of [x0 + .5, x1 - .5]) both([[q, 2.7, z0 + .5], [q, 2.7, z1], [q, 4.05, z1]].concat([[q, 2.8, z0 + .5]]), 0xb9b09f); const f = wallFrame('back', -z0 - .5, (x0 + x1) / 2); for (let i = 0; i < 4; i++) { const u = -5 + i * 3.3; panel(b, f, u - .9, u + .9, .8, 2.1, .03, 0x4e5f66); } }
  { const f = wallFrame('front', d + .3); bar(b, f, -2.6, 2.6, E - 1.05, E - .2, 0, .12, 0x33302b); signText(b, f, '우수영 전시관', 0, E - .87, .5, { d: .14, hex: 0xd8ccab, gap: .16 }); }
  place(from, RY, 21.2, -4.3, 46.8);
}

// 3. Tower, figures and stones, each set on the ground where the picture shows it.
const G = 0; let from = mark();
// Victory tower: three tapering stone blades round a bronze flame of waves.
const tx = 0, tz = 0;
for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: tx, cz: tz, y0: G + i * .3 - (i ? .02 : 3), y1: G + (i + 1) * .3, r0: 4.5 - i * .5, r1: 4.5 - i * .5, sides: 24, hex: shade(granite, 1 - i * .04), altHex: 0x969083 });
for (let k = 0; k < 3; k++) {
  const a = k * Math.PI * 2 / 3 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (r, w, y) => [tx + c * r - s * w, y, tz + s * r + c * w], S = 9, top = G + 14.2;
  const o = t => [mix(2.5, .5, t ** .8), mix(1.35, .22, t), mix(.8, .24, t)]; // outer radius, inner radius, half thickness
  for (let j = 0; j < S; j++) { const t = j / S, v = (j + 1) / S, [A, B, W] = o(t), [C, D, V] = o(v), y = mix(G + .85, top, t), z = mix(G + .85, top, v) - .04, h = jitter(b, 0xaaa496, .06);
    addQuad(b, P(A, -W, y), P(A, W, y), P(C, V, z), P(C, -V, z), h); addQuad(b, P(A, W, y), P(B, W, y), P(D, V, z), P(C, V, z), shade(h === 0 ? 0 : 0xa09a8c, .95 + b.rng() * .08)); addQuad(b, P(B, -W, y), P(A, -W, y), P(C, -V, z), P(D, -V, z), shade(0xa09a8c, .95 + b.rng() * .08)); addQuad(b, P(B, W, y), P(B, -W, y), P(D, -V, z), P(D, V, z), 0x7f7a6f);
    addQuad(b, P(A + .004, -W, y - .04), P(A + .004, W, y - .04), P(A + .004, W, y), P(A + .004, -W, y), 0x6b665b); }
}
for (let j = 0; j < 7; j++) addPolyFrustum(b, { cx: tx, cz: tz, y0: G + .9 + j * 1.3, y1: G + 2.1 + j * 1.3, r0: 1.15 - j * .13, r1: .85 - j * .1, sides: 9, hex: jitter(b, bronze, .15), angleOff: j * .35, capTop: true });
for (const s of BOTH) addBox(b, tx + s * 3.3 - .16, tx + s * 3.3 + .16, G + .58, G + .8, tz + 2.2, tz + 2.5, 0xe9d9ae, GLOW);
{ const f = wallFrame('front', 3.46, tx, tz); addBox(b, tx - 1.7, tx + 1.7, G + .3, G + 1.15, tz + 3.1, tz + 3.6, 0x77715f); signText(b, (u, y, d) => f(u, y, .15 + d), '명량대첩탑', 0, G + .52, .46, { d: .012, hex: 0xd6cba9, gap: .2 }); }

place(from, -Math.PI / 2, 32.9, 6.9, 2.2);

// Bronze militia and soldiers, plain working clothes and felt hats, on a rock base.
function limb(p, q, r0, r1, hex, n = 6) { const d = [0, 1, 2].map(j => q[j] - p[j]), l = Math.hypot(...d), t = d.map(v => v / l), u = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], c = (m, o) => [m[1] * o[2] - m[2] * o[1], m[2] * o[0] - m[0] * o[2], m[0] * o[1] - m[1] * o[0]]; let s = c(t, u); const k = Math.hypot(...s); s = s.map(v => v / k); const w = c(t, s), P = (o, r, i) => { const a = i / n * 6.2832; return [0, 1, 2].map(j => o[j] + (s[j] * Math.cos(a) + w[j] * Math.sin(a)) * r); };
  for (let i = 0; i < n; i++) addQuad(b, P(p, r0, i), P(p, r0, i + 1), P(q, r1, i + 1), P(q, r1, i), jitter(b, hex, .1)); }
function fighter(x, y, z, a, { lean = .25, tool = 0, k = 1.18 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), m = (u, h, v) => [x + (u * c + v * s) * k, y + h * k, z + (-u * s + v * c) * k], L = lean, hip = m(0, .92, 0), chest = m(0, 1.42, L * .8), neck = m(0, 1.55, L);
  for (const [g, v] of [[-.18, .42], [.18, -.4]]) { const knee = m(g, .5, v * .75 + .06), foot = m(g * 1.1, .08, v); limb(m(g * .7, .95, 0), knee, .15, .1, bronze); limb(knee, foot, .1, .07, bronze); limb(m(g * 1.1, .06, v - .06), m(g * 1.1, .05, v + .22), .075, .05, bronze, 5); }
  limb(m(0, .72, -.04), hip, .3, .22, bronze, 7); limb(hip, chest, .2, .25, bronze, 7); limb(chest, neck, .25, .08, bronze, 7); limb(neck, m(0, 1.86, L * 1.15), .12, .1, 0x5e5744, 7); limb(m(0, 1.76, L * 1.1), m(0, 1.8, L * 1.1), .27, .25, bronze, 8); limb(m(0, 1.8, L * 1.1), m(0, 1.98, L * 1.1), .25, .06, bronze, 8);
  const h1 = tool ? m(.2, 1.55, L + .5) : m(.12, 1.25, L + .48), h2 = tool ? m(-.28, 1.95, L + .1) : m(-.3, 1.1, L - .12);
  for (const [g, h] of [[.25, h1], [-.25, h2]]) { const e = m(g * 1.5, 1.2 + (tool && g < 0 ? .35 : 0), L + (g > 0 ? .2 : -.05)); limb(m(g, 1.42, L * .8), e, .09, .075, bronze, 5); limb(e, h, .075, .05, bronze, 5); }
  if (tool) limb(m(-.36, 1.7, L - .2), m(-.1, 2.75, L + .7), .03, .045, 0x4a4538, 4); else { limb(m(-.5, .95, L - .9), m(.4, 1.42, L + 1.6), .028, .028, 0x4a4538, 4); limb(m(.4, 1.42, L + 1.6), m(.47, 1.47, L + 1.95), .07, .005, 0x6d675a, 4); }
}
const rock = (x, z, r, h, i, y = G) => addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y + h, r0: r, r1: r * .82, sides: 7, hex: jitter(b, 0x827b6c, .1), altHex: 0x8d8676, angleOff: i });
from = mark(); addPolyFrustum(b, { cx: 3.2, cz: 20.6, y0: -2.5, y1: .1, r0: 4.6, r1: 4.6, sides: 16, hex: 0xb5ad9f });
rock(3.2, 20.4, 2.9, .55, .2); rock(5.6, 20.6, 1.8, .8, 1); rock(1.2, 21, 1.6, .75, .6);
fighter(5.5, G + .8, 20.8, .2, { tool: 1, lean: .2 }); fighter(3.7, G + .54, 21.4, .1); fighter(2.2, G + .54, 19.6, -.25, { lean: .35 }); fighter(1.1, G + .74, 21.2, -.3, { tool: 1 });

place(from, -2.2, 34.5, 4.2, -10.5);

// Memorial tablet on its base with a tiled cap, and the stone with the words.
from = mark(); addBox(b, 7.8, 13.6, -2.5, .06, 12.8, 22.2, 0xa8a092);
{ const x = 9.7, z = 20.8; addBox(b, x - 1.15, x + 1.15, G, G + .5, z - .65, z + .65, 0x89836f); addBox(b, x - .75, x + .75, G + .48, G + .75, z - .4, z + .4, granite); addBox(b, x - .55, x + .55, G + .74, G + 3.1, z - .16, z + .16, 0x5b5a55);
  addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.1, y1: G + 3.24, r0: 1.1, r1: 1.1, sides: 4, hex: granite, angleOff: Math.PI / 4 }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.24, y1: G + 3.72, r0: 1.08, r1: .12, sides: 4, hex: 0x938d7f, angleOff: Math.PI / 4 });
  const f = wallFrame('front', .165, x, z); [...'명량대첩비'].forEach((c, i) => signText(b, f, c, 0, G + 2.6 - i * .42, .36, { d: .012, hex: 0xc9c2ae })); }
{ const x = 11.3, z = 14.6, f = wallFrame('front', .45, x, z); rock(x, z - .1, 1.9, .3, .4); const o = [[-1.35, .2], [1.4, .2], [1.5, 1.4], [.9, 2.35], [-.5, 2.6], [-1.45, 1.7]]; o.forEach((p, i) => { const q = o[(i + 1) % 6]; addTri(b, f(0, G + 1.35, .05), f(p[0], G + p[1], 0), f(q[0], G + q[1], 0), 0x8f897b); addQuad(b, f(q[0], G + q[1], 0), f(p[0], G + p[1], 0), f(p[0] * .9, G + p[1] * .97, -.75), f(q[0] * .9, G + q[1] * .97, -.75), jitter(b, 0x7d7769, .08)); const r = [f(0, G + 1.3, -.8), f(q[0] * .9, G + q[1] * .97, -.75), f(p[0] * .9, G + p[1] * .97, -.75)]; addTri(b, ...r, 0x767062); });
  signText(b, f, '필사즉생', 0, G + 1.42, .46, { d: .07, hex: 0x37342e, gap: .14 }); signText(b, f, '필생즉사', 0, G + .82, .46, { d: .07, hex: 0x37342e, gap: .14 }); }
place(from, RY, 32, -.2, 30);
place(all, -RY, 0, LIFT, 0);
await finishModel(b, id, { quantum: .004, fine: 1 });
