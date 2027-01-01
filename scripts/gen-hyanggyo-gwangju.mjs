// Gwangju Hyanggyo, moved to Gu-dong in 1488 and rebuilt in 1600. The school
// climbs a hillside: Myeongnyundang (lecture hall) at the foot with the gate to
// its right, two dormitories behind it, an inner gate, two side shrines and
// Daeseongjeon at the top. The two main halls follow the OpenStreetMap
// outlines; the smaller buildings, heights, joinery and colours are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1488), id = 'hyanggyo-gwangju';
const wood = 0x73493a, dark = 0x43302a, board = 0x7b4b3a, plaster = 0xd6cdb9, stone = 0x928c81, clay = 0xa29578, red = 0x74382c, green = 0x476858;

// Ground from public elevation tiles in the model frame, on a 4 m grid (x -28 to 28, z -32 to 32); the pivot is y 4.2.
const DEM = `6.52 6.56 6.5 6.49 6.57 6.74 6.99 7.28 7.43 7.52 7.49 7.41 7.21 6.92 6.62
6.15 6.11 6.05 6.06 6.09 6.21 6.42 6.63 6.73 6.79 6.66 6.55 6.22 5.9 5.51
5.7 5.59 5.49 5.44 5.46 5.62 5.82 5.9 5.98 5.92 5.78 5.54 5.2 4.83 4.4
5 4.88 4.8 4.76 4.75 4.85 5.01 5.1 5.14 4.97 4.82 4.52 4.19 3.8 3.38
4.23 4.11 3.94 3.85 3.88 4 4.04 4.09 4.08 3.97 3.8 3.54 3.22 2.84 2.43
3.31 3.16 2.99 2.85 2.83 2.88 2.97 3.04 2.98 2.89 2.77 2.58 2.32 1.98 1.66
2.35 2.15 1.96 1.83 1.73 1.73 1.81 1.88 1.88 1.85 1.78 1.66 1.49 1.22 0.92
1.35 1.14 0.93 0.82 0.73 0.76 0.75 0.78 0.83 0.89 0.87 0.85 0.76 0.52 0.23
0.36 0.17 0.07 -0.05 -0.15 -0.12 -0.05 0 0 0.02 0.08 0.1 0.04 -0.17 -0.43
-0.39 -0.63 -0.71 -0.75 -0.72 -0.75 -0.71 -0.64 -0.55 -0.51 -0.56 -0.61 -0.72 -0.91 -1.19
-1.06 -1.17 -1.24 -1.26 -1.23 -1.13 -1.01 -0.98 -0.99 -0.98 -1.04 -1.13 -1.37 -1.64 -1.97
-1.48 -1.63 -1.74 -1.67 -1.63 -1.45 -1.24 -1.21 -1.22 -1.34 -1.49 -1.68 -1.91 -2.22 -2.62
-1.78 -1.93 -2.03 -2.04 -1.96 -1.79 -1.63 -1.54 -1.5 -1.67 -1.84 -2.08 -2.36 -2.75 -3.12
-2.01 -2.21 -2.32 -2.36 -2.31 -2.17 -2.04 -1.96 -1.98 -2.07 -2.21 -2.41 -2.67 -3.03 -3.4
-2.18 -2.38 -2.56 -2.71 -2.74 -2.66 -2.54 -2.42 -2.41 -2.47 -2.58 -2.72 -2.92 -3.19 -3.49
-2.32 -2.58 -2.8 -2.97 -3.11 -3.13 -3.05 -2.92 -2.85 -2.85 -2.9 -3.03 -3.21 -3.4 -3.62
-2.47 -2.7 -2.98 -3.29 -3.43 -3.44 -3.42 -3.33 -3.24 -3.21 -3.23 -3.36 -3.47 -3.65 -3.86`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(14-.001, (x + 28) / 4)), q = Math.max(0, Math.min(16-.001, (z + 32) / 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 15 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v + 4.2;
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


shrine({ cx: -.1, cz: -19.6, U: 5.45, W: 4, X: 7, Z: 5.8, F: 9.5, P: 3.3, R: 3.55, deep: 3, porch: 2.1, stairs: [[-3.6, 1.7], [3.6, 1.7]] });
range({ cx: -11.6, cz: -7.6, rot: 1, X: 5.2, Z: 2.5, F: 6.9, P: 2.35, R: 1.7, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', over: .95, end: .65, raf: 1.2, pitch: .75 });
range({ cx: 11.4, cz: -7.6, rot: -1, X: 5.2, Z: 2.5, F: 6.9, P: 2.35, R: 1.7, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', over: .95, end: .65, raf: 1.2, pitch: .75 });
gateHall(-.1, 0, 3.9, 2, 4.65, 2.65, .5);
// Dormitories behind the lecture hall.
range({ cx: -11, cz: 8.6, rot: 1, X: 5.9, Z: 2.9, F: 3.95, P: 2.35, R: 1.9, hip: false, front: 'ddod', back: 'wsws', left: 'ww', right: 'ww', porch: 1.05, over: 1.05, end: .75, raf: 1.2, pitch: .8 });
range({ cx: 10.4, cz: 8.6, rot: -1, X: 5.9, Z: 2.9, F: 3.95, P: 2.35, R: 1.9, hip: false, front: 'dodd', back: 'swsw', left: 'ww', right: 'ww', porch: 1.05, over: 1.05, end: .75, raf: 1.2, pitch: .8 });
// Myeongnyundang.
range({ cx: -1.8, cz: 22.15, X: 11, Z: 3.9, F: 2.75, P: 2.95, R: 2.75, front: 'ddooodd', back: 'wbwbwbw', left: 'ww', right: 'ww', porch: 1.1, round: true, over: 1.3, end: 1.35, gx: 8.6, lift: .45, raise: .5, raf: .8, pitch: .66, seg: 2 });
for (const u of [-6, -1.8, 2.4]) { const g = ground(u, 26.4); steps(b, { u, w: 1.7, edge: 25.33, y0: g, y1: 2.75, n: 4, base: g - .4, tread: .32, cheek: false, hex: stone }); }
{ const f = wallFrame('front', 2.6, -1.8, 22.15), y = 5.02; bar(b, f, -.95, .95, y, y + .55, .12, .2, dark); panel(b, f, -.84, .84, y + .08, y + .47, .21, 0x5a5447); signText(b, f, '명륜당', 0, y + .13, .29, { d: .22, hex: 0xd0c4a4, gap: .3 }); }
// Main gate to the right of the hall, and the stele pavilion beside it.
gateHall(13.3, 23.1, 3.35, 2, 1.75, 2.75, .55);
addBox(b, 11, 15.6, 0, 1.2, 21.8, 24.4, 0x857f74, 0, { bottom: true });   // footing down to y 0
nameStone(17.6, 26, '광주향교');
{
  const cx = 14, cz = 16.6, X = 3.4, Z = 1.75, F = 3.05, H = F + 2.35;
  stoneBase(b, cx - 2.9, cx + 2.9, low(cx - 3, cx + 3, cz - 1.4, cz + 1.4), F, cz - 1.25, cz + 1.25, { course: .4, block: 1.4, hex: stone, cap: .13, lip: .03 });
  for (const x of [-2.6, 0, 2.6]) for (const z of BOTH) addPolyFrustum(b, { cx: cx + x, cz: cz + z * .95, y0: F, y1: H, r0: .13, r1: .12, sides: 6, hex: red, capTop: false });
  for (const s of ['front', 'back']) { const f = wallFrame(s, .95, cx, cz); bar(b, f, -2.75, 2.75, H - .24, H, -.08, .1, green); for (let i = 0; i < 26; i++) if (i % 13) panel(b, f, -2.6 + i * .2 - .03, -2.6 + i * .2 + .03, F + .1, F + .95, 0, red); rail(f, -2.6, 2.6, F + .95, F + 1.03, .04, red); }
  // Nine steles in a row.
  for (let i = 0; i < 9; i++) { const x = cx - 2.3 + i * .575, h = 1.35 + b.rng() * .35, hex = jitter(b, 0x77736a, .14); addBox(b, x - .24, x + .24, F, F + .16, cz - .2, cz + .2, 0x8f897c); addBox(b, x - .19, x + .19, F + .16, F + h, cz - .07, cz + .07, hex); addPolyFrustum(b, { cx: x, cz, y0: F + h, y1: F + h + .16, r0: .25, r1: .12, sides: 6, hex }); }
  roof({ cx, cz, X, Z, eave: H - .05, ridge: H + 1.15, hip: false, pitch: .7, lift: .2, inset: .85, rh: .3, raf: 1, rafter: green });
}
// Walls: a shrine court on the slope and a lower lecture yard.
wall(-15.6, 0, -3.7, 0); wall(3.5, 0, 15.4, 0); wall(-15.6, 0, -15.6, -28); wall(15.4, 0, 15.4, -28); wall(-15.6, -28, 15.4, -28, 1.5, 2, .5);
wall(-15.6, 23.1, -12.4, 23.1); wall(-15.6, 0, -15.6, 23.1); wall(17.6, 0, 17.6, 23.1); wall(15.4, 0, 17.6, 0); wall(16.1, 23.1, 17.6, 23.1);
path(-.1, -11.6, -2.6, 1.2); path(-.1, 2.6, 17, 1.2); path(-1.8, 27, 29.6, 1.4); path(13.3, 25.4, 28, 1.3);
lamp(-5.6, -11.6); lamp(5.4, -11.6);
// Old trees around the halls are the game's own (meta treePts).
await finishModel(b, id, { quantum: .002 });
