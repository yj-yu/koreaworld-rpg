// Namwon Hyanggyo, burnt in 1597; shrine rebuilt in 1599, lecture hall in 1609.
// Every building stands on its OpenStreetMap outline: Daeseongjeon (3 by 2 bays,
// gabled, round columns, granite base with steps at the centre and both sides),
// two side shrines, the inner gate, Myeongnyundang (5 bays), an eastern
// dormitory of 5 bays and a western one of 3, the outer gate, and the pavilion
// Jingangnu (6 kan, 3 by 2 bays) beside it. Heights, joinery, colours and which
// outline is Jingangnu are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1599), id = 'hyanggyo-namwon';
const wood = 0x6c4a38, dark = 0x43302a, board = 0x764a38, plaster = 0xd8cfbb, stone = 0x969085, clay = 0xa39577, red = 0x78392c, green = 0x456a5a;

// Ground from public elevation tiles in the model frame, on a 4 m grid (x -24 to 24, z -36 to 36); the pivot is y 4.4.
const DEM = `3.4 3.89 4.39 4.87 5.34 5.68 5.98 6.01 5.96 5.51 4.98 4.29 3.6
2.87 3.3 3.8 4.31 4.82 5.21 5.5 5.56 5.49 5.07 4.53 3.86 3.16
2.39 2.74 3.2 3.68 4.21 4.65 4.94 5.05 4.98 4.63 4.08 3.44 2.78
1.95 2.2 2.61 3.05 3.6 4.04 4.28 4.38 4.27 3.99 3.54 3.02 2.46
1.57 1.8 2.18 2.55 2.99 3.37 3.53 3.61 3.51 3.31 2.96 2.57 2.13
1.19 1.46 1.77 2.1 2.42 2.7 2.76 2.78 2.66 2.51 2.28 2.05 1.77
0.77 1.12 1.45 1.75 1.92 2.01 1.98 1.91 1.79 1.67 1.57 1.48 1.33
0.31 0.77 1.12 1.37 1.42 1.36 1.25 1.12 1.01 0.91 0.86 0.83 0.78
-0.17 0.3 0.65 0.84 0.87 0.73 0.56 0.38 0.24 0.15 0.16 0.2 0.21
-0.65 -0.18 0.18 0.32 0.33 0.16 0 -0.15 -0.25 -0.31 -0.33 -0.32 -0.35
-1.05 -0.67 -0.36 -0.25 -0.21 -0.35 -0.49 -0.61 -0.71 -0.76 -0.77 -0.76 -0.79
-1.41 -1.14 -0.87 -0.76 -0.67 -0.76 -0.85 -0.92 -0.98 -1.01 -1.04 -1.06 -1.11
-1.7 -1.46 -1.21 -1.08 -0.97 -1.06 -1.15 -1.2 -1.23 -1.27 -1.3 -1.34 -1.39
-1.98 -1.77 -1.54 -1.39 -1.27 -1.32 -1.38 -1.43 -1.49 -1.52 -1.56 -1.59 -1.63
-2.27 -2.05 -1.79 -1.63 -1.54 -1.55 -1.59 -1.65 -1.74 -1.79 -1.84 -1.89 -1.94
-2.55 -2.34 -2.08 -1.93 -1.88 -1.89 -1.94 -2.02 -2.1 -2.15 -2.2 -2.25 -2.3
-2.86 -2.7 -2.49 -2.35 -2.3 -2.3 -2.35 -2.41 -2.47 -2.55 -2.63 -2.7 -2.78
-3.17 -3.05 -2.91 -2.81 -2.79 -2.81 -2.88 -2.96 -3.04 -3.11 -3.19 -3.26 -3.34
-3.49 -3.44 -3.38 -3.34 -3.35 -3.37 -3.44 -3.52 -3.59 -3.66 -3.73 -3.8 -3.87`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(12-.001, (x + 24) / 4)), q = Math.max(0, Math.min(18-.001, (z + 36) / 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 13 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v + 4.4;
};
const low = (x0, x1, z0, z1) => Math.max(0, Math.min(ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1)) - .3);

// Flat timbers on a wall: only the faces that show.
function rail(f, u0, u1, y0, y1, d, hex = wood) { panel(b, f, u0, u1, y0, y1, d, hex); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), hex); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, .8)); }
function post(f, u, y0, y1, d, w = .1) { panel(b, f, u - w, u + w, y0, y1, d, wood); addQuad(b, f(u - w, y0, 0), f(u - w, y0, d), f(u - w, y1, d), f(u - w, y1, 0), wood); addQuad(b, f(u + w, y0, d), f(u + w, y0, 0), f(u + w, y1, 0), f(u + w, y1, d), wood); }
// Board doors: planks between two ledges.
function boards(f, u0, u1, y0, y1, leaves = 2, n = 2) {
  const w = (u1 - u0) / leaves;
  panel(b, f, u0, u1, y0, y1, .012, dark);
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .02, s = (w - .04) / n;
    for (let k = 0; k < n; k++) panel(b, f, a + k * s + .008, a + (k + 1) * s - .008, y0 + .03, y1 - .03, .028, jitter(b, board, .12));
    for (const y of [.2, .8]) panel(b, f, a, a + w - .04, y0 + (y1 - y0) * y - .04, y0 + (y1 - y0) * y + .04, .045, wood);
  }
}
// Paper leaves behind a light lattice in a timber frame.
function paper(f, u0, u1, y0, y1, leaves = 2, vert = 3, horiz = 5) {
  const w = (u1 - u0) / leaves;
  rail(f, u0 - .07, u1 + .07, y0 - .09, y0, .1); rail(f, u0 - .07, u1 + .07, y1, y1 + .08, .08);
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w, c = a + w;
    panel(b, f, a, c, y0, y1, .02, wood);
    panel(b, f, a + .06, c - .06, y0 + .07, y1 - .06, .034, HUE.paper, GLOW);
    for (let k = 1; k < vert; k++) panel(b, f, a + w * k / vert - .013, a + w * k / vert + .013, y0 + .07, y1 - .06, .046, dark);
    for (let k = 1; k < horiz; k++) { const y = y0 + (y1 - y0) * k / horiz; panel(b, f, a + .06, c - .06, y - .013, y + .013, .048, dark); }
  }
}
// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = wood, light = false, tip = 0xa98d6c, soffit = 0x54402f }) {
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
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, HUE.lime], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), HUE.lime); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), HUE.lime);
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

// One range under a tiled roof. X, Z: half size of the eaves (the footprint);
// rot 1 or -1 turns its front to +x or -x. Wall specs give one letter
// for every bay: w plaster, d paper doors, s small window, b board doors,
// B wide board doors, g plank store, k kitchen door and vent, o open floor, - nothing.
function range({ cx, cz, rot = 0, X, Z, F, P = 2.35, R = 2.2, front = '', back = '', left = '', right = '', hip = true, over = 1.05, end = hip ? over : .75, porch = 0, base = true, pitch = .9, seg = 1, round = false, gx, lift = .3, raise = .42, block = 2.1, raf, light }) {
  const U = X - end, W = Z - over, H = F + P, T = (x, y, z) => rot ? [cx + rot * z, y, cz - rot * x] : [cx + x, y, cz + z];
  const frame = (side, d) => { const f = wallFrame(side, d); return (u, y, e = 0) => T(...f(u, y, e)); };
  const ex = rot ? Z : X, ez = rot ? X : Z;
  if (base) { const p = rot ? W : U, q = rot ? U : W, m = .55; stoneBase(b, cx - p - m, cx + p + m, low(cx - ex, cx + ex, cz - ez, cz + ez), F, cz - q - m, cz + q + m, { course: .6, block, hex: stone, cap: .13, lip: .03 }); }
  const line = F + raise;
  const wall = (side, dist, half, spec, set) => {
    if (!spec) return;
    const f = frame(side, dist - set), n = spec.length, w = 2 * half / n, on = i => -half + i * w;
    for (let i = 0; i < n; i++) {
      const c = spec[i], a = on(i) + .1, e = on(i + 1) - .1, m = (a + e) / 2;
      if (c === '-') continue;
      if (c === 'o') {   // open floor: look through to the rear boards
        const D = Math.min(2.2, (side === 'front' || side === 'back' ? 2 * W : 2 * U) - set - .25), q = (u0, u1, y0, y1, hex) => panel(b, f, u0, u1, y0, y1, -D, hex);
        q(on(i), on(i + 1), line, H, plaster); boards((u, y, d) => f(u, y, d - D), m - .55, m + .55, line + .1, H - .5, 2);
        addQuad(b, f(on(i), line, 0), f(on(i + 1), line, 0), f(on(i + 1), line, -D), f(on(i), line, -D), board);
        addQuad(b, f(on(i), H - .1, -D), f(on(i + 1), H - .1, -D), f(on(i + 1), H - .1, 0), f(on(i), H - .1, 0), dark);
        if (spec[i - 1] !== 'o') addQuad(b, f(on(i), line, 0), f(on(i), line, -D), f(on(i), H, -D), f(on(i), H, 0), plaster);
        if (spec[i + 1] !== 'o') addQuad(b, f(on(i + 1), line, -D), f(on(i + 1), line, 0), f(on(i + 1), H, 0), f(on(i + 1), H, -D), plaster);
        panel(b, f, on(i), on(i + 1), F, line, -.02, dark); bar(b, f, on(i), on(i + 1), line - .16, line, -.02, .05, wood);
        continue;
      }
      panel(b, f, on(i), on(i + 1), F, H, 0, jitter(b, plaster, .03));
      if (c === 'd') { paper(f, m - .62, m + .62, line + .12, H - .5, 2, 3, 4); panel(b, f, a, e, F, line - .04, .014, clay); }
      if (c === 's') { paper(f, m - .32, m + .32, line + .45, H - .62, 1, 3, 4); panel(b, f, a, e, F, line - .04, .014, clay); rail(f, a, e, line + .18, line + .3, .05); }
      if (c === 'w') { panel(b, f, a, e, F, line - .04, .014, clay); rail(f, a, e, F + P * .52, F + P * .52 + .12, .05); }
      if (c === 'b') { boards(f, m - .72, m + .72, F + .16, H - .45); rail(f, a, e, F, F + .16, .1); }
      if (c === 'B') { boards(f, a + .12, e - .12, F + .3, H - .5, 4, 2); rail(f, a, e, F, F + .3, .12); }
      if (c === 'g') { const y0 = F + .3; for (let k = 0; k < 4; k++) panel(b, f, a, e, y0 + k * .4, y0 + k * .4 + .37, .03, jitter(b, board, .12)); boards((u, y, d) => f(u, y, d + .03), m - .42, m + .42, y0 + .1, H - .55, 1, 2); }
      if (c === 'k') { boards(f, m - .62, m + .62, F + .1, F + 1.75); panel(b, f, a + .1, e - .1, F + 1.88, H - .36, .012, dark); for (let k = 0; k < 9; k++) { const u = a + .15 + k * (e - a - .3) / 8; panel(b, f, u - .03, u + .03, F + 1.88, H - .36, .03, wood); } }
    }
    rail(f, -half, half, H - .3, H, .09);
    if (set) {   // veranda under the eaves
      const g = frame(side, dist); bar(b, g, -half, half, line - .13, line, -set, .04, board); panel(b, g, -half, half, F, line - .13, -set * .5, dark);
      bar(b, g, -half, half, H - .3, H, -.1, .09, wood);
      for (let i = 0; i <= n; i++) { const p = g(on(i), 0, 0); if (round) { addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F, y1: F + .2, r0: .26, r1: .2, sides: 6, hex: stone }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F + .18, y1: H, r0: .14, r1: .125, sides: 8, hex: wood, capTop: false }); } else { post(g, on(i), F, H, .06); post((u, y, d) => g(u, y, d - .16), on(i), F, H, 0); } }
      for (const s of BOTH) if (!round) addQuad(b, ...(q => s > 0 ? q : q.reverse())([g(s * half, F, -set), g(s * half, F, 0), g(s * half, line, 0), g(s * half, line, -set)]), board);
    } else for (let i = 0; i <= n; i++) post(f, on(i), F, H, .08);
  };
  wall('front', W, U, front, porch); wall('back', W, U, back, 0); wall('left', U, W, left, 0); wall('right', U, W, right, 0);
  const eave = H - .28, ridge = eave + R;
  roof({ cx, cz, turn: !!rot, X, Z, eave, ridge, hip, gx, lift, pitch, seg, inset: over + .15, raf, light });
  if (!hip) for (const side of ['left', 'right']) {   // plastered gable over the end wall
    const f = frame(side, U), top = ridge - .22, at = u => top - (top - H - .1) * Math.min(1, Math.abs(u) / W);
    for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), plaster);
    bar(b, f, -.09, .09, H, top, 0, .05, wood); bar(b, f, -W * .55, W * .55, H + (top - H) * .42, H + (top - H) * .42 + .12, 0, .06, wood);
  }
  return { F, H, U, W, line, frame, ridge };
}

// Tile-capped stone and clay walls that step down the slope.
function wall(x0, z0, x1, z1, h = 1.7, rows = 3, stones = 1.15) {
  const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(len / 12), Math.ceil(Math.abs(ground(x0, z0) - ground(x1, z1)) / .75)), L = len / n / 2 + .02;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, C = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], e = ax ? [L, 0] : [0, L], g = [ground(C[0] - e[0], C[1] - e[1]), ground(C[0] + e[0], C[1] + e[1])], top = Math.max(...g) + h, lo = Math.max(0, Math.min(...g) - .3);
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const f = wallFrame(s, .22, ...C); panel(b, f, -L, L, lo, top, 0, clay);
      // Field stones set in clay, denser where people walk up to the wall.
      const n3 = Math.round(L * 2 * stones / rows); for (let r = 0; r < rows; r++) for (let k = 0; k < n3; k++) { const c = 2 * L / n3, m = Math.min(c * .46, .26 + b.rng() * .3), u = -L + (k + .5) * c + (b.rng() - .5) * (c - 2 * m), t = (top - lo > h + .6 ? h + .3 : h) / rows, y = top - .1 - (r + 1) * t + b.rng() * .1; panel(b, f, u - m, u + m, y, y + t * (.6 + b.rng() * .22), .014, jitter(b, 0x8a8172, .16)); }
      addQuad(b, f(-L, top - .04, .22), f(L, top - .04, .22), f(L, top + .22, -.12), f(-L, top + .22, -.12), jitter(b, HUE.tile, .1));
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, L, ...C), -.22, .22, Math.max(lo, top - 1), top + .1, 0, clay);
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) { const f = wallFrame(s, 0, ...C); addQuad(b, f(-L, top + .16, .13), f(L, top + .16, .13), f(L, top + .38, .03), f(-L, top + .38, .03), HUE.ridge); }
  }
}

// Three-door gate. The middle leaves stand open so people can walk through.
function gateHall(cx, cz, X, Z, F, P, tall = 0) {
  const U = X - .75, D = Z - .95, m = U * .4, H = F + P;
  stoneBase(b, cx - U - .45, cx + U + .45, low(cx - U, cx + U, cz - 2, cz + 2), F, cz - D - .5, cz + D + .5, { course: .35, block: 1.6, hex: stone, cap: .13, lip: .03 });
  for (const s of ['front', 'back']) {
    const f = wallFrame(s, D, cx, cz), q = wallFrame(s, .04, cx, cz);
    for (const [a, c, up] of [[-U, -m, 0], [-m, m, tall], [m, U, 0]]) {
      if (a !== -m) { boards(q, a + .16, c - .16, F + .16, H + up - .5, 2, 2); rail(q, a, c, F, F + .16, .1); }
      panel(b, q, a, c, H + up - .5, H + up + .5, 0, plaster); rail(q, a, c, H + up - .56, H + up - .42, .08); rail(f, a, c, H + up - .26, H + up, .1, green);
    }
    for (const u of [-U, -m, m, U]) { const up = Math.abs(u) === m ? tall : 0; addPolyFrustum(b, { cx: s === 'front' ? cx + u : cx - u, cz: cz + (s === 'front' ? D : -D), y0: F, y1: H + up, r0: .15, r1: .13, sides: 6, hex: red, capTop: false }); post(q, u, F, H + up, .1, .14); }
    const z = cz + (s === 'front' ? 1 : -1) * (D + .56), g = ground(cx, z + (s === 'front' ? .6 : -.6)), n = Math.max(1, Math.round((F - g) / .24));
    if (F - g > .12) steps(b, { u: cx, w: 2 * U, edge: z, dir: s === 'front' ? 'z+' : 'z-', y0: g, y1: F, n, base: g - .5, tread: .32, cheek: false, hex: stone });
  }
  for (const s of BOTH) for (const side of ['left', 'right']) boards(wallFrame(side, .035, cx + s * (m - .2), cz - D * .5 - .1), -D * .5, D * .5, F + .05, H + tall - .5, 1, 3);
  const r = 1.3 * Z / 2, o = { cz, Z, hip: false, pitch: .72, lift: .2, inset: 1.05, rh: .32, raf: 1.1, rafter: green };
  if (!tall) return roof({ ...o, cx, X, eave: H - .1, ridge: H - .1 + r });
  for (const s of BOTH) roof({ ...o, cx: cx + s * (X + m - .1) / 2, X: (X - m + .1) / 2, eave: H - .1, ridge: H - .1 + r, lift: .1 });
  roof({ ...o, cx, X: m + .75, eave: H + tall - .1, ridge: H + tall - .1 + r });
}

// Daeseongjeon: a gabled shrine three bays wide on a coursed granite base.
// U, W: half size at the columns; X, Z: half size at the eaves; deep: bays
// in depth; porch: depth of the open front bay, 0 for doors on the front line.
function shrine({ cx, cz, U, W, X, Z, F, P, R, deep, porch, stairs }) {
  const H = F + P, xs = [-U, -U * .35, U * .35, U], zs = Array.from({ length: deep + 1 }, (_, i) => mix(-W, W, i / deep)), edge = cz + W + 1.25;
  stoneBase(b, cx - U - 1.15, cx + U + 1.15, low(cx - U, cx + U, cz - W, edge), F, cz - W - 1, edge, { course: .4, block: 1.5, hex: 0x9b9588, cap: .2 });
  for (const [u, w] of stairs) { const g = ground(cx + u, edge + 1.2), n = Math.round((F - g) / .2); steps(b, { u: cx + u, w, edge: edge + .06, y0: g, y1: F, n, base: g - .5, tread: .3, cheek: true, hex: stone }); }
  const col = (x, z, near) => {
    addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .22, r0: .44, r1: .34, sides: near ? 8 : 6, hex: 0xa8a294, altHex: 0x8d8779 });
    for (const [y0, y1, r0, r1] of near ? [[.2, 1.4, .24, .275], [1.4, P, .275, .21]] : [[.2, P, .26, .21]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + y0, y1: F + y1, r0, r1, sides: near ? 10 : 6, hex: red, capTop: false });
  };
  for (const x of xs) { col(cx + x, cz + W, true); col(cx + x, cz - W); }
  for (const s of BOTH) for (const z of zs.slice(1, -1)) col(cx + s * U, cz + z);
  // Front wall: heavy board doors in every bay, set back behind the columns.
  const inner = wallFrame('front', W - (porch || .05), cx, cz);
  panel(b, inner, -U, U, F, H, 0, plaster);
  for (let i = 0; i < 3; i++) {
    const a = xs[i] + .32, c = xs[i + 1] - .32, m = (a + c) / 2, h = Math.min(1.25, (c - a) / 2 - .05);
    rail(inner, a - .1, c + .1, F, F + .26, .16); boards(inner, m - h, m + h, F + .26, H - .82, 2, 3);
    for (const s of BOTH) { rail(inner, m + s * (h + .08) - .08, m + s * (h + .08) + .08, F + .26, H - .7, .09, red); panel(b, inner, m + s * .14 - .05, m + s * .14 + .05, F + 1.35, F + 1.55, .055, 0x35332f); }
    rail(inner, a - .1, c + .1, H - .82, H - .64, .12, red);
  }
  if (porch) {
    for (const x of xs) post(inner, x, F, H, .12, .2);
    addQuad(b, [cx - U, H - .02, cz + W - porch], [cx + U, H - .02, cz + W - porch], [cx + U, H - .02, cz + W], [cx - U, H - .02, cz + W], 0x5a3a2f);
    for (const x of xs) { const q = wallFrame('right', .1, cx + x, cz), r = wallFrame('left', .1, cx + x, cz); bar(b, q, -W, -W + porch, H - .5, H - .22, -.1, 0, green); bar(b, r, W - porch, W, H - .5, H - .22, -.1, 0, green); }
  }
  for (const s of ['left', 'right']) {
    const f = wallFrame(s, U - .04, cx, cz), k = s === 'right' ? 1 : -1, a = Math.min(-(W - porch) * k, W * k), c = Math.max(-(W - porch) * k, W * k);
    panel(b, f, a, c, F, H, 0, plaster); panel(b, f, a, c, F + .02, F + 1.05, .02, clay);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const w = (c - a) / 6, u = a + (i + .5) * w; panel(b, f, u - w * .42, u + w * .42, F + .1 + r * .31, F + .36 + r * .31, .03, jitter(b, 0x8d8779, .14)); }
    for (const y of [1.08, 2.3]) rail(f, a, c, F + y, F + y + .16, .07, red);
    // Gable: plaster and tie beams, then hanging wind boards at the verge.
    const top = H + .5 + R - .3, at = u => top - (top - H - .75) * Math.abs(u) / W;
    for (const e of BOTH) addQuad(b, ...(e > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), shade(plaster, .95));
    for (const [y, w] of [[.9, .72], [1.75, .4]]) rail(f, -W * w, W * w, H + y, H + y + .2, .09, green);
    const g = wallFrame(s, X - .28, cx, cz), n = 14, hw = W * 1.02;
    for (let i = 0; i < n; i++) {
      const p = mix(-hw, hw, i / n) + .012, q = mix(-hw, hw, (i + 1) / n) - .012, lo = H + .02, y = u => H + .42 + R * (1 - Math.abs(u) / Z) ** 1.12;
      addQuad(b, g(p, lo, 0), g(q, lo, 0), g(q, y(q), 0), g(p, y(p), 0), jitter(b, 0x6b4133, .13)); addQuad(b, g(q, lo, -.04), g(p, lo, -.04), g(p, y(p), -.04), g(q, y(q), -.04), 0x4c3026);
    }
    rail(g, -hw, hw, H + .3, H + .42, .04, dark);
  }
  const rear = wallFrame('back', W - .04, cx, cz); panel(b, rear, -U, U, F, H, 0, plaster); panel(b, rear, -U, U, F, F + 1.05, .02, clay); for (const y of [1.08, 2.3]) rail(rear, -U, U, F + y, F + y + .16, .07, red);
  // Painted beams and wing brackets over the columns, a flower block between.
  for (const side of ['front', 'back']) {
    const f = wallFrame(side, W, cx, cz), near = side === 'front';
    bar(b, f, -U - .25, U + .25, H - .38, H - .04, -.14, .13, green); bar(b, f, -U - .6, U + .6, H - .04, H + .1, -.2, .23, red);
    panel(b, f, -U - .3, U + .3, H + .1, H + .95, 0, shade(plaster, .92));
    if (near) for (let i = 0; i < 3; i++) for (const s of BOTH) for (const [k, hex] of [[.42, 0xa98a55], [.55, 0x7c3a2e], [.68, 0x3d5a63], [.79, 0xc9bfa8]]) { const u = (xs[i] + xs[i + 1]) / 2 + s * ((xs[i + 1] - xs[i]) / 2 - k); panel(b, f, u - .045, u + .045, H - .35, H - .07, .138, hex); }
    for (const u of xs) for (const [y, d, w] of near ? [[-.22, .55, 0], [.1, .85, .42], [.38, .62, .6]] : [[.1, .8, .5]]) {
      bar(b, f, u - .085, u + .085, H + y, H + y + .22, .02, d, green); addTri(b, f(u - .085, H + y, d), f(u + .085, H + y, d), f(u, H + y + .2, d + .3), 0xa98a55);
      if (w) bar(b, f, u - w, u + w, H + y + .17, H + y + .29, .02, .15, red);
    }
    bar(b, f, -U - 1, U + 1, H + .52, H + .7, .5, .68, green);
    if (near) for (let i = 0; i < 3; i++) for (const k of [-.25, .25]) { const u = (xs[i] + xs[i + 1]) / 2 + k * (xs[i + 1] - xs[i]); panel(b, f, u - .26, u + .26, H + .14, H + .48, .02, green); panel(b, f, u - .13, u + .13, H + .2, H + .42, .035, 0xa98a55); }
  }
  roof({ cx, cz, X, Z, eave: H + .42, ridge: H + .42 + R, hip: false, lift: .42, pitch: .66, seg: 3, inset: Z - W + .1, r: .1, raf: .72, rh: .52, rafter: green, tip: 0xb79a6a, soffit: 0x5c3429 });
  const n = wallFrame('front', W, cx, cz); addQuad(b, n(-1.05, H - .02, .72), n(1.05, H - .02, .72), n(1.05, H + .68, .95), n(-1.05, H + .68, .95), 0x2f2a26); addQuad(b, n(-.92, H + .08, .775), n(.92, H + .08, .775), n(.92, H + .58, .94), n(-.92, H + .58, .94), 0x4d5a54);
  signText(b, (u, y, d) => n(u, y, .775 + (y - H - .08) * .33 + d), '대성전', 0, H + .16, .34, { d: .02, hex: 0xc9b98c, gap: .3 });
}

// Path slabs laid on the slope, a stone lantern stand, and a name stone.
function path(x, z0, z1, w) {
  const n = Math.max(2, Math.round((z1 - z0) / 1.5)), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + i * d + .03, c = a + d - .06, y = z => Math.max(ground(x - w, z), ground(x + w, z), ground(x, z)) + .05; for (const s of BOTH) addQuad(b, [s > 0 ? x + .02 : x - w, y(c), c], [s > 0 ? x + w : x - .02, y(c), c], [s > 0 ? x + w : x - .02, y(a), a], [s > 0 ? x + .02 : x - w, y(a), a], jitter(b, stone, .1)); }
}
function lamp(x, z) { const y = ground(x, z); addBox(b, x - .32, x + .32, y - .5, y + .22, z - .32, z + .32, 0x9b9588); addBox(b, x - .14, x + .14, y + .22, y + 1.05, z - .14, z + .14, 0x9b9588); addBox(b, x - .22, x + .22, y + 1.05, y + 1.4, z - .22, z + .22, 0xd9c48f, GLOW); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.4, y1: y + 1.72, r0: .46, r1: .1, sides: 4, hex: 0x8f897c }); }
function nameStone(x, z, text) {
  const y = ground(x, z), f = wallFrame('front', .19, x, z);
  addBox(b, x - 1.25, x + 1.25, y - .5, y + .22, z - .42, z + .42, 0x8f897c); addBox(b, x - 1, x + 1, y + .2, y + 1.05, z - .18, z + .18, 0xa39d90);
  signText(b, f, text, 0, y + .62, .38, { d: .012, hex: 0x3b3833, gap: .16 });
}


shrine({ cx: 0, cz: -16.8, U: 6, W: 3.85, X: 7.5, Z: 5.75, F: 8.7, P: 3.35, R: 3.5, deep: 2, porch: 0, stairs: [[-4.1, 1.5], [0, 2], [4.1, 1.5]] });
range({ cx: -10, cz: -10.8, rot: 1, X: 4.5, Z: 2.25, F: 7.1, P: 2.2, R: 1.6, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', over: .85, end: .6, raf: 1.6, pitch: .8 });
range({ cx: 9.8, cz: -10.7, rot: -1, X: 4.6, Z: 2.25, F: 7, P: 2.2, R: 1.6, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', over: .85, end: .6, raf: 1.6, pitch: .8 });
gateHall(.15, -3.3, 2.9, 1.85, 5.45, 2.45);
// Myeongnyundang.
range({ cx: .3, cz: 16, X: 9.5, Z: 5.5, F: 3.8, P: 3.15, R: 3.65, front: 'doood', back: 'wbbbw', left: 'wsw', right: 'wsw', porch: 1.4, round: true, over: 1.65, end: 1.7, gx: 5.7, lift: .55, raise: .5, raf: .85, pitch: .76, seg: 2 });
for (const u of [-3, .3, 3.6]) { const g = ground(u, 21.6); steps(b, { u, w: 1.7, edge: 20.43, y0: g, y1: 3.8, n: 4, base: g - .4, tread: .32, cheek: false, hex: stone }); }
{ const f = wallFrame('front', 3.85, .3, 16), y = 6.2; bar(b, f, -1.05, 1.05, y, y + .62, .12, .2, dark); panel(b, f, -.93, .93, y + .08, y + .54, .21, 0x5a5447); signText(b, f, '명륜당', 0, y + .14, .34, { d: .22, hex: 0xd0c4a4, gap: .3 }); }
// Dormitories: three bays on the west, five on the east.
range({ cx: -15.3, cz: 4.5, rot: 1, X: 5.5, Z: 2.5, F: 5, P: 2.3, R: 1.75, hip: false, front: 'dod', back: 'wsw', left: 'w', right: 'w', porch: .95, over: .95, end: .75, raf: 1.5, pitch: .85 });
range({ cx: 16.8, cz: 4.3, rot: -1, X: 6.5, Z: 3.5, F: 4.75, P: 2.45, R: 2.15, hip: false, front: 'ddodd', back: 'wswsw', left: 'ww', right: 'ww', porch: 1.2, over: 1.15, end: .8, raf: 1.5, pitch: .85 });
// Outer gate.
gateHall(2.6, 31.55, 3, 2.25, 1.75, 2.6, .5);
nameStone(7.8, 33.4, '남원향교');
// Jingangnu: an open floor on tall posts.
{
  const cx = -7.65, cz = 31.4, X = 4.95, Z = 3.6, G = 1.7, F = G + 2.35, H = F + 2.5, xs = [-X, -1.75, 1.75, X], zs = [-Z, 0, Z];
  stoneBase(b, cx - X - .8, cx + X + .8, 0, G, cz - Z - .8, cz + Z + .8, { course: .4, block: 1.9, hex: stone, cap: .15 });
  for (const x of xs) for (const z of zs) {
    addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G - .02, y1: G + .34, r0: .4, r1: .3, sides: 6, hex: 0x8d8779 }); addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G + .3, y1: F - .2, r0: .25, r1: .23, sides: 8, hex: wood, capTop: false });
    if (z || Math.abs(x) > 2) addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: F, y1: H, r0: .19, r1: .17, sides: 8, hex: wood, capTop: false });
  }
  addBox(b, cx - X - .5, cx + X + .5, F - .14, F, cz - Z - .5, cz + Z + .5, 0x81583c, 0, { bottom: true });
  for (const z of zs) addBox(b, cx - X - .3, cx + X + .3, F - .46, F - .14, cz + z - .14, cz + z + .14, wood, 0, { bottom: true });
  for (const x of xs) addBox(b, cx + x - .12, cx + x + .12, F - .4, F - .14, cz - Z - .3, cz + Z + .3, wood, 0, { bottom: true });
  for (const [side, D, U, n] of [['front', Z, X, 3], ['back', Z, X, 3], ['left', X, Z, 2], ['right', X, Z, 2]]) {
    const f = wallFrame(side, D, cx, cz), O = .46, L = U + O;
    // Balustrade: floor beam, panels with a pierced slot, bent posts and a rail.
    panel(b, f, -L, L, F + .06, F + .38, O - .05, 0x7b5239); addQuad(b, f(L, F + .06, O - .07), f(-L, F + .06, O - .07), f(-L, F + .38, O - .07), f(L, F + .38, O - .07), 0x6d4934);
    rail((u, y, d) => f(u, y, d + O - .08), -L, L, F + .38, F + .45, .08); rail((u, y, d) => f(u, y, d + O), -L - .06, L + .06, F + .76, F + .84, .08); rail((u, y, d) => f(-u, y, O - d), -L, L, F + .76, F + .84, 0);
    const k = n * 3; for (let i = 0; i <= k; i++) { const u = -L + 2 * L * i / k; bar(b, f, u - .035, u + .035, F, F + .78, O - .07, O + .03, wood); if (i < k) panel(b, f, u + L / k - .2, u + L / k + .2, F + .17, F + .27, O - .04, dark); }
    bar(b, f, -U - .2, U + .2, H - .3, H, -.12, .14, green);
    panel(b, f, -U, U, H, H + .3, 0, plaster); panel(b, f, U, -U, H, H + .3, -.01, plaster);
    for (let i = 0; i <= n * 2; i++) { const u = -U + i * U / n; if (side !== 'front' || i !== n) bar(b, f, u - .08, u + .08, H - .04, H + .24, 0, .62, i % 2 ? wood : green); }
  }
  addQuad(b, [cx - X, H + .28, cz - Z], [cx + X, H + .28, cz - Z], [cx + X, H + .28, cz + Z], [cx - X, H + .28, cz + Z], 0x5a4030);
  // Steep stair to the floor on the yard side.
  for (let i = 0; i < 9; i++) { const y = G + (F - G) * (i + 1) / 10, z = cz - Z - .55 - (9 - i) * .24; addBox(b, cx + 2.6, cx + 3.9, y - .07, y, z, z + .28, 0x81583c, 0, { bottom: true }); }
  for (const x of [2.55, 3.95]) addStrut(b, [cx + x, G - .05, cz - Z - 2.7], [cx + x, F - .1, cz - Z - .45], .09, wood);
  const e = wallFrame('front', Z, cx, cz); bar(b, e, -1.15, 1.15, H - .12, H + .5, .5, .58, 0x2f2a26); panel(b, e, -1.02, 1.02, H - .03, H + .41, .59, 0x5a5447); signText(b, e, '진강루', 0, H + .03, .33, { d: .6, hex: 0xd0c4a4, gap: .34 });
  roof({ cx, cz, X: 7, Z: 5.5, eave: H + .22, ridge: H + 3.1, gx: 3.9, lift: .6, pitch: .8, seg: 2, inset: 1.95, raf: .85, rh: .42, rafter: green, tip: 0xb79a6a });
}
// Enclosures.
wall(-13.6, -3.3, -2.4, -3.3); wall(2.7, -3.3, 13.4, -3.3); wall(-13.6, -3.3, -13.6, -25); wall(13.4, -3.3, 13.4, -25); wall(-13.6, -25, 13.4, -25, 1.5, 2, .5);
wall(-19.2, -3.3, -13.6, -3.3); wall(13.4, -3.3, 21.4, -3.3); wall(-19.2, -3.3, -19.2, 31.5); wall(21.4, -3.3, 21.4, 11.6); wall(-19.2, 31.5, -13.5, 31.5); wall(5.1, 31.5, 12.5, 31.5); wall(12.5, 31.5, 12.5, 20.2);
path(.1, -8.6, -5.5, 1.1); path(.2, -1, 10, 1.2); path(1.6, 22.4, 29, 1.2); path(2.6, 34, 36, 1.3);
lamp(-5.7, -8.2); lamp(5.7, -8.2);
await finishModel(b, id, { quantum: .002 });
