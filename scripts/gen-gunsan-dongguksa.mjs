// Dongguksa, Gunsan: the main hall of a Japanese temple of about 1913, now a
// Korean one (Registered Heritage 64). A plan of 5 by 5 bays, single eaves, a
// very steep hipped-gable roof with a straight ridge, dark lattice under two rows
// of plaster (photograph on visitkorea.or.kr), no painted colours, and a corridor on the right to the monks' house.
// Hall, altar bay, corridor, monks' house, the small hall and the bell pavilion
// stand on their mapped outlines. Heights, window sizes and colours are estimated.
// One draw. Ground at the pivot is y = 1.8; it rises behind and falls in front.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1913), id = 'gunsan-dongguksa';
const timber = 0x382c25, dark = 0x2b221d, plaster = 0xd6d0bf, stone = 0x928d84, wood = timber, glass = 0x5d6c70, pale = 0x8a7a66;

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = timber, light = false, tip = 0xa98d6c, soffit = 0x54402f }) {
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const hipX = z => !hip || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg)), hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), side = hip && ax > hipX(az) + 1e-6, run = side ? hipZ(ax) : az, t = run / Z;
    const s = hip ? Math.max(0, (run - zg) / (Z - zg)) : t, c = !hip ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * (1.3 * t - .3 * t * t) + lift * s * s * Math.min(1, c) ** 3 + lift * (hip ? .35 * Math.min(1, ax / gx) ** 4 * (1 - t) : .5 * (ax / X) ** 3 * (1 - s));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z), put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex), up = (p, d) => [p[0], p[1] + d, p[2]];
  const slope = (len, top, point, sign) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, HUE.roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (hip || i % 2 === 0) { const e = hip ? u1 : Math.min(len, u1 + w), t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse);
    }
  };
  // Fascia, boarded soffit and rafters.
  const under = (len, edge) => {
    const n = len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, dark); addQuad(b, up(p, -.13), up(edge(u0, inset), -.13), up(edge(u1, inset), -.13), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), p = up(edge(u, .1), -.13), q = up(edge(u, inset), -.13), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k, y) => [o[0] + a[0] * k, o[1] - y, o[2] + a[2] * k];
      addQuad(b, v(p, -1.3, 0), v(q, -1.3, 0), v(q, 0, .14), v(p, 0, .14), rafter); addQuad(b, v(q, 1.3, 0), v(p, 1.3, 0), v(p, 0, .14), v(q, 0, .14), rafter); addTri(b, v(p, -1.3, 0), v(p, 0, .14), v(p, 1.3, 0), tip);
    }
  };
  // Ridges: tiles on a lime joint, with a raised end.
  const course = (v, w, h, end = 0) => {
    const d = Math.hypot(v[1][0] - v[0][0], v[1][2] - v[0][2]) || 1, nx = -(v[1][2] - v[0][2]) / d * w / 2, nz = (v[1][0] - v[0][0]) / d * w / 2, c = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, 0x74797b], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), 0x6a6f72); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), 0x6a6f72);
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(light && X < 9 ? 2 : 4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(light ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}

// Sliding windows: n leaves of glass behind a thin timber grid.
function windows(f, u0, u1, y0, y1, n, rows, d = .02) {
  const w = (u1 - u0) / n;
  rail(f, u0 - .08, u1 + .08, y0 - .1, y0, .14); rail(f, u0 - .08, u1 + .08, y1, y1 + .1, .12);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w;
    panel(b, f, a, c, y0, y1, d, i % 2 ? shade(pale, .95) : pale);
    panel(b, f, a + .06, c - .06, y0 + .06, y1 - .06, d + .012, jitter(b, glass, .12));
    panel(b, f, (a + c) / 2 - .016, (a + c) / 2 + .016, y0 + .06, y1 - .06, d + .024, pale);
    for (let k = 1; k < rows; k++) { const y = y0 + (y1 - y0) * k / rows; panel(b, f, a + .06, c - .06, y - .014, y + .014, d + .026, pale); }
  }
}
// Wall of plaster between dark posts, sill, middle and head rails, boards at the foot.
function wall(f, U, y0, y1, n, foot = .75) {
  panel(b, f, -U, U, y0, y1, 0, plaster);
  for (let i = 0; i < n; i++) panel(b, f, -U + 2 * U * i / n + .1, -U + 2 * U * (i + 1) / n - .1, y0, y0 + foot, .02, jitter(b, 0x4b392d, .1));
  for (const [y, h] of [[y0, .16], [y0 + foot, .12], [y1 - .24, .24]]) rail(f, -U, U, y, y + h, .09);
  for (let i = 0; i <= n; i++) { const u = -U + 2 * U * i / n; bar(b, f, u - .11, u + .11, y0, y1, 0, .12, timber); }
}
function rail(f, u0, u1, y0, y1, d) { panel(b, f, u0, u1, y0, y1, d, timber); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), timber); }
const board = (x0, x1, y0, y1, z0, z1) => stoneBase(b, x0, x1, y0, y1, z0, z1, { course: .8, block: 2.5, hex: stone, cap: .15 });

// Main hall: roof x -8.5 to 8, z -8.7 to 8.7; walls half a bay inside.
{
  const cx = -.25, F = 3.05, X = 6.75, Z = 7.1, H = F + 3.7, q = 2 * X / 5;
  board(cx - 7.4, cx + 7.4, .4, F, -7.6, 7.75);
  steps(b, { u: cx, w: 5.2, edge: 7.81, y0: 1.05, y1: F, n: 6, tread: .33, base: 0, hex: stone, cheek: true });
  // Bays from a photograph: two narrow ones on both sides of a wide middle bay.
  // Dark lattice below, two rows of plaster above it.
  for (const [side, U, dist] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
    const f = wallFrame(side, dist, cx, 0), k = side === 'front' || side === 'back' ? 2.42 : 1.42, w = (U - k) / 2, us = [-U, -U + w, -k, k, k + w, U];
    panel(b, f, -U, U, F, H, 0, plaster);
    for (let i = 0; i < 5; i++) {
      const a = us[i] + .13, c = us[i + 1] - .13, mid = side === 'front' && i === 2, n = mid ? 4 : 2, y0 = F + .16, y1 = F + (mid ? 1.95 : 1.68), l = (c - a) / n;
      panel(b, f, a, c, F, y1 + .1, .02, dark);
      for (let q = 0; q < n; q++) {
        const u0 = a + q * l + .05, u1 = u0 + l - .1; if (mid && q === 2) { panel(b, f, u0 - .05, u1 + .05, y0, y1, .03, 0x17130f); continue; }
        panel(b, f, u0, u1, y0, y1, .035, jitter(b, 0x54402f, .08)); const m = side === 'front' ? 6 : 3;
        for (let e = 1; e < m; e++) { const u = u0 + (u1 - u0) * e / m; panel(b, f, u - .022, u + .022, y0, y1, .05, dark); }
        for (const y of side === 'front' ? [.42, .84, 1.26] : [.6, 1.1]) panel(b, f, u0, u1, y0 + y - .02, y0 + y + .02, .055, dark);
      }
    }
    for (const [y, h, d] of [[F, .16, .1], [F + 1.7, .15, .11], [F + 2.66, .13, .09], [H - .2, .2, .1]]) { if (side === 'front' && y === F + 1.7) { rail(f, -U, -k, y, y + h, d); rail(f, k, U, y, y + h, d); } else rail(f, -U, U, y, y + h, d); }
    for (const u of us) { bar(b, f, u - .13, u + .13, F, H, 0, .14, timber); bar(b, f, u - .1, u + .1, H - .1, H + .16, 0, 1.1, timber); }
    bar(b, f, -U - .1, U + .1, H, H + .75, -.1, .06, plaster);
    if (side !== 'front') continue;
    // Over the door: a heavy beam under a small hood, with pale carved scrolls at its ends.
    bar(b, f, -k, k, F + 1.95, F + 2.2, 0, .3, timber); bar(b, f, -1.5, 1.5, F + 2.2, F + 2.28, 0, .75, dark); panel(b, f, -k + .13, k - .13, F + 2.28, F + 2.66, .04, dark);
    for (const e of BOTH) for (let q = 0; q < 4; q++) panel(b, f, e * (1.72 + q * .15) - .09, e * (1.72 + q * .15) + .09, F + 2.32 + (q % 2) * .07, F + 2.42 + (q % 2) * .07 + q * .02, .32, 0xb9b2a2);
    // Black verse boards with white writing on the six posts.
    for (const u of us) { bar(b, f, u - .15, u + .15, F + .55, F + 3.3, .14, .18, 0x1f1c1a); for (let q = 0; q < 7; q++) { const y = F + .7 + q * .37, x = (b.rng() - .5) * .1; panel(b, f, u + x - .015, u + x + .015, y, y + .25, .19, 0xc9c4b6); for (const [h, m] of [[.03, .09], [.12, .06], [.2, .08]]) { const l = m * (.5 + b.rng() * .6), r = m * (.5 + b.rng() * .6), k = h + b.rng() * .04; panel(b, f, u - l, u + r, y + k, y + k + .024, .19, 0xc9c4b6); } } }
  }
  roof({ cx, X: 8.25, Z: 8.7, gx: 6.35, zg: 5.3, eave: H + .3, ridge: 15, lift: .3, pitch: .72, inset: 1.7, raf: .8, rh: .75, r: .09, gable: 0xd9d4c6, soffit: 0x43352b, tip: 0x5f4d3e, rafter: 0x3d3028 });
  // Gable: white plaster between red-brown bargeboards that follow the roof.
  for (const s of BOTH) {
    const f = wallFrame(s < 0 ? 'left' : 'right', 6.05, cx, 0), hy = z => 15 - (15 - H - .3) * (1.3 * z / 8.7 - .3 * (z / 8.7) ** 2);
    for (const e of BOTH) for (let q = 0; q < 4; q++) { const [z0, z1] = [q, q + 1].map(v => .02 + v * 5.3 / 4), v = (z, y, d) => f(e * z, hy(z) - y, d), o = (...p) => addQuad(b, ...(e > 0 ? p : p.reverse()), 0x8c4c37); o(v(z0, .72, .42), v(z1, .72, .42), v(z1, .02, .42), v(z0, .02, .42)); o(v(z1, .72, 0), v(z1, .72, .42), v(z0, .72, .42), v(z0, .72, 0)); }
    bar(b, f, -.24, .24, 13.2, 14.6, .42, .5, 0x6f3b2b); bar(b, f, -4.3, 4.3, hy(4.4) - .1, hy(4.4) + .14, 0, .12, timber);
    const x = cx + s * 6.3; addBox(b, x - .16, x + .16, 15.1, 16.15, -.34, .34, 0x54483f);
  }
  for (const y of [15.24, 15.5]) for (const s of BOTH) bar(b, wallFrame(s < 0 ? 'back' : 'front', .12, cx, 0), -6.1, 6.1, y, y + .1, 0, .08, 0xa8aaa6);
  // Altar bay behind, under its own lean-to roof.
  for (const [side, U, dist] of [['back', 5.2, 11], ['left', 1.95, 5.2], ['right', 1.95, 5.2]]) { const f = wallFrame(side, dist, cx, side === 'back' ? 0 : -9.05); wall(f, U, F, F + 2.9, side === 'back' ? 4 : 1, .9); }
  board(cx - 5.5, cx + 5.5, 1.4, F, -11.3, -7.4);
  const top = [cx - 5.9, H + .1, -7.2], n = 14;
  for (let i = 0; i < n; i++) {
    const x0 = cx + 5.9 - 11.8 * i / n, x1 = x0 - 11.8 / n, m = (x0 + x1) / 2, y = F + 2.75;
    addQuad(b, [x0, y, -11.7], [x1, y, -11.7], [x1, top[1], top[2]], [x0, top[1], top[2]], jitter(b, HUE.tile, .1));
    addQuad(b, [m + .09, y + .1, -11.72], [m - .09, y + .1, -11.72], [m - .09, top[1] + .1, top[2]], [m + .09, top[1] + .1, top[2]], HUE.roll);
  }
  addQuad(b, [cx - 5.9, F + 2.6, -11.7], [cx - 5.9, F + 2.75, -11.7], [cx + 5.9, F + 2.75, -11.7], [cx + 5.9, F + 2.6, -11.7], dark);
  addQuad(b, [cx - 5.9, F + 2.6, -11.7], [cx + 5.9, F + 2.6, -11.7], [cx + 5.9, H - .1, -7.2], [cx - 5.9, H - .1, -7.2], 0x54402f);
  // Name board over the doors, white on dark wood.
  const p = wallFrame('front', Z, cx, 0), d = (u, y, e = 0) => p(u, y, e + .5 + (y - H) * .14);
  bar(b, d, -1.5, 1.5, H - .9, H + .14, 0, .09, timber); panel(b, d, -1.4, 1.4, H - .82, H + .06, .1, 0x1f1c1a);
  const G = ['332DH327D32667199719FG33CC815371K723B414ID223G14JJ22IA31ED136H13AH132I13DJ31F3217721D9127B21AB217F21AF21HF21II125J12CK215711A711CA115B11DD115F11FF117H119H114K11LK11CL11',
    'C52HG62E521B7A164B166E169G2362153F15D222H3227641I641IJ412631B713IA31IF312I13E621A9128A12EA219E12EF215I127I21EJ21I211D411H5114J11AJ11', 'B22A3881D881DA14AB148F22FF226H22HH22JI223J41EC133K21BC119E11FE117G11HG118H11GH115I11'];
  G.forEach((g, i) => { for (let k = 0; k < g.length; k += 4) { const [x, y, w, h] = [...g.slice(k, k + 4)].map(v => parseInt(v, 26)), s = .032, u = (i - 1) * .88 - 12 * s; panel(b, d, u + x * s, u + (x + w) * s, H + .02 - (y + h) * s, H + .02 - y * s, .11, 0xd8d2c2); } });
}

// Corridor to the right, then the monks' house with its ridge along the slope.
{
  const F = 3.05, H = F + 2.6;
  board(6.4, 17.8, .6, F, -3.2, 2.1);
  for (const [side, z] of [['front', 2.0], ['back', 3.1]]) { const f = wallFrame(side, z, 12, 0); wall(f, 5.5, F, H, 4, .7); for (let i = 0; i < 4; i++) windows(f, -5.5 + 2.75 * i + .28, -5.5 + 2.75 * (i + 1) - .28, F + .95, F + 2.1, 2, 3); }
  roof({ cx: 12.2, cz: -.55, X: 5.6, Z: 3.35, hip: false, eave: H + .05, ridge: H + 2.1, lift: 0, pitch: .85, seg: 1, inset: .8, raf: 0, rh: .3 });
  const cx = 21.55, U = 7.1, W = 3.45, T = F + 3.1;
  board(cx - W - .4, cx + W + .4, .5, F, -U - .9, U - .1);
  for (const [side, V, d, n] of [['front', W, U - .5, 3], ['back', W, U + .5, 3], ['left', U, W, 5], ['right', U, W, 5]]) {
    const f = wallFrame(side, d, cx, side === 'left' || side === 'right' ? -.5 : 0), w = 2 * V / n; wall(f, V, F, T, n, .7);
    for (let i = 0; i < n; i++) {
      const m = -V + (i + .5) * w, k = w / 2 - .22;
      if (side === 'front' && i === 1) { bar(b, f, m - k - .1, m + k + .1, F + 2.3, F + 2.42, 0, .9, dark); windows(f, m - k, m + k, F + .12, F + 2.2, 2, 5); }
      else if (!(side === 'left' && i > 1 && i < 4) && !(side === 'back' && i === 1)) windows(f, m - k, m + k, F + .95, F + 2.35, 2, 2);
    }
  }
  steps(b, { u: cx, w: 2, edge: 7.05, y0: 1.2, y1: F, n: 5, tread: .3, base: .2, hex: stone, cheek: false });
  roof({ cx, cz: -.5, turn: true, X: 7.9, Z: 4.25, gx: 5.4, zg: 2.2, eave: T + .1, ridge: T + 4.3, lift: .12, pitch: .95, inset: .8, raf: 0, rh: .45, gable: 0xcac2b2 });
}

// Small hall on the left, facing the yard.
{
  const cx = -16.8, cz = -5.6, F = 3.4, H = F + 2.6, X = 4.9, Z = 1.95;
  board(cx - 2.4, cx + 2.4, 1.2, F, cz - 5.3, cz + 5.3);
  for (const [side, U, d, n] of [['right', X, Z, 4], ['left', X, Z, 4], ['front', Z, X, 2], ['back', Z, X, 2]]) {
    const f = wallFrame(side, d, cx, cz), w = 2 * U / n; wall(f, U, F, H, n, .7);
    if (side === 'right') for (let i = 0; i < n; i++) windows(f, -U + i * w + .24, -U + (i + 1) * w - .24, F + .14, F + 2.1, 2, 5);
    if (d === X) for (const k of BOTH) { const o = [f(0, H, 0), f(k * U, H, 0), f(k * U, H + .3, 0), f(0, H + 1.7, 0)]; addQuad(b, ...(k > 0 ? o : o.reverse()), plaster); }
  }
  roof({ cx, cz, turn: true, X: 5.6, Z: 2.75, hip: false, eave: H, ridge: H + 2, lift: 0, pitch: .85, seg: 1, inset: .7, raf: 0, rh: .32 });
}

// Bell pavilion: four leaning posts, a steep little roof, a low bell, stone figures round it.
{
  const cx = -25.4, cz = 14.6, F = 1.55, H = F + 2.9;
  board(cx - 2.3, cx + 2.3, 0, F, cz - 2.3, cz + 2.3);
  for (const s of BOTH) for (const k of BOTH) addPolyFrustum(b, { cx: cx + s * 1.5, cz: cz + k * 1.5, y0: F, y1: H, r0: .19, r1: .15, sides: 6, hex: timber, capTop: false });
  for (const [side] of [['front'], ['back'], ['left'], ['right']]) { const f = wallFrame(side, 1.5, cx, cz); bar(b, f, -1.8, 1.8, H - .7, H - .5, -.06, .08, timber); bar(b, f, -1.8, 1.8, H - .16, H + .12, -.1, .12, timber); panel(b, f, -1.5, 1.5, H - .5, H - .16, 0, plaster); }
  roof({ cx, cz, X: 2.95, Z: 2.95, gx: 1.5, zg: 1.3, eave: H + .1, ridge: H + 3.1, lift: .2, pitch: .74, inset: 1, raf: 0, rh: .34, r: .07, gable: 0xcac2b2 });
  for (const [y0, y1, r0, r1] of [[1.0, 1.12, .46, .47], [1.12, 1.95, .45, .38], [1.95, 2.15, .38, .2]]) addPolyFrustum(b, { cx, cz, y0: F + y0, y1: F + y1, r0, r1, sides: 10, hex: 0x4f5a50 });
  addBox(b, cx - .05, cx + .05, F + 2.1, H, cz - .05, cz + .05, dark);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (i + .5) / 6, x = cx + Math.sin(a) * 3.35, z = cz + Math.cos(a) * 3.35, h = .55 + b.rng() * .15;
    addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: 1.25, r0: .3, r1: .27, sides: 4, hex: jitter(b, stone, .1) });
    addPolyFrustum(b, { cx: x, cz: z, y0: 1.25, y1: 1.25 + h, r0: .2, r1: .13, sides: 5, hex: jitter(b, 0xa7a196, .1) });
    addPolyFrustum(b, { cx: x, cz: z, y0: 1.25 + h, y1: 1.5 + h, r0: .11, r1: .08, sides: 5, hex: 0xa7a196 });
  }
}
await finishModel(b, id, { fine: 1 });
