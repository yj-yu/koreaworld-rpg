// Yeongam Gurim village: tiled houses, pavilions and clay-and-stone walls. The
// tourism office address point 34.7608 N, 126.6276 E is a U-shaped house and a
// store, both standing on their mapped outlines here; the walled yard, the gate
// and a three by three bay pavilion in the manner of Hoesajeong, the meeting
// place of the village compact, are placed beside them as a representative
// group. Bays, heights, joinery and the pavilion's position are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1565), id = 'folk-yeongam-gurim-village';
const wood = 0x71503a, dark = 0x41302a, board = 0x7a543c, plaster = 0xd6ccb6, stone = 0x928b7f, clay = 0x91836e, green = wood;
const PIVOT = 2.6;
// Ground from public elevation tiles in the model frame, 4 m grid (x -28 to 28, z -16 to 28), metres from the pivot.
const DEM = `3.6 3.5 3.4 3.2 3.1 2.9 2.9 2.8 2.8 2.8 2.7 2.6 2.4 2.3 2.1
2.7 2.7 2.6 2.4 2.2 1.9 1.9 1.8 1.8 1.8 1.6 1.5 1.2 1.1 1.0
1.9 1.9 1.8 1.7 1.5 1.3 1.2 1.2 1.2 1.1 0.9 0.7 0.5 0.3 0.2
1.1 1.1 1.0 0.9 0.8 0.6 0.6 0.5 0.5 0.5 0.3 0.0 -0.2 -0.4 -0.5
0.3 0.3 0.3 0.2 0.1 0.1 0.0 0.0 0.0 -0.0 -0.3 -0.5 -0.7 -0.9 -1.0
-0.4 -0.4 -0.4 -0.4 -0.4 -0.5 -0.5 -0.5 -0.5 -0.5 -0.7 -0.9 -1.2 -1.4 -1.4
-0.8 -0.8 -0.8 -0.8 -0.8 -0.8 -0.8 -0.8 -0.8 -0.9 -1.0 -1.2 -1.4 -1.6 -1.6
-1.2 -1.2 -1.2 -1.2 -1.2 -1.2 -1.2 -1.2 -1.2 -1.2 -1.3 -1.4 -1.6 -1.8 -1.8
-1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.5 -1.6 -1.7 -1.8 -1.8
-1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.7 -1.7 -1.8 -1.8 -1.8
-1.8 -1.8 -1.7 -1.7 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.6 -1.7
-1.8 -1.8 -1.8 -1.7 -1.6 -1.5 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.4 -1.5 -1.5`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(14 - .001, (x + 28) / 4)), q = Math.max(0, Math.min(11 - .001, (z + 16) / 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 15 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v + PIVOT;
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
function wall(x0, z0, x1, z1, h = 1.7, rows = 4, stones = 5.2) {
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


// The U-shaped house: main range with an open floor, and two wings to the yard.
const F = 3.15;
range({ cx: 2.3, cz: -2.3, X: 10.7, Z: 3.3, F, P: 2.45, R: 2.35, front: 'dkoodd', back: 'swbbws', left: 'ws', right: 'sw', porch: 1.05, over: .95, end: .95, gx: 8.2, lift: .32, pitch: .62, seg: 2, raf: .9 });
for (const [cx, front, back] of [[-6.05, 'dd', 'ws'], [10.75, 'bd', 'sw']]) range({ cx, cz: 1.1, rot: cx < 0 ? 1 : -1, X: 3.4, Z: 2.35, F, P: 2.3, R: 1.75, hip: false, front, back, left: 'w', right: 's', over: .75, end: .6, raf: 1.1, pitch: .8, lift: .22 });
for (const u of [.6, 3.9]) { const g = ground(u, 2); steps(b, { u, w: 1.5, edge: .62, y0: g, y1: F, n: 2, base: g - .5, tread: .34, cheek: false, hex: stone }); }
// Store on the east of the yard.
range({ cx: 10.4, cz: 14.1, rot: -1, X: 4.5, Z: 3, F: PIVOT - .75, P: 2.3, R: 1.95, hip: false, front: 'gBk', back: 'wsw', left: 'w', right: 'w', over: .85, end: .7, raf: 1.3, pitch: .85, lift: .22, raise: .3 });

// Pavilion: round posts on dressed stones, a raised timber floor open on every
// side behind a low rail, and a wide hipped-gable roof.
{
  const cx = -19, cz = 8.5, X = 4.1, Z = 3.8, G = PIVOT + .05, Y = G + .72, H = Y + 2.85, xs = [-X, -1.45, 1.45, X], zs = [-Z, -1.3, 1.3, Z];
  stoneBase(b, cx - X - 1.05, cx + X + 1.05, 0, G, cz - Z - 1.05, cz + Z + 1.05, { course: .42, block: 1.15, hex: stone, cap: .16 });
  for (const x of xs) for (const z of zs) {
    addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G - .02, y1: G + .34, r0: .36, r1: .27, sides: 8, hex: 0x9a9386 });
    if (Math.abs(x) > 2 || Math.abs(z) > 2) addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G + .3, y1: H, r0: .185, r1: .165, sides: 8, hex: wood, capTop: false });
  }
  const n = 9; for (let i = 0; i < n; i++) { const x0 = -X - .32 + i * (2 * X + .64) / n; addBox(b, cx + x0 + .01, cx + x0 + (2 * X + .64) / n - .01, Y - .1, Y, cz - Z - .32, cz + Z + .32, jitter(b, board, .1), 0, { bottom: true }); }
  for (const [side, D, U, B] of [['front', Z, X, xs], ['back', Z, X, xs], ['left', X, Z, zs], ['right', X, Z, zs]]) {
    const f = wallFrame(side, D, cx, cz), L = U + .32;
    rail((u, y, d) => f(u, y, d + .3), -L, L, Y - .28, Y - .02, .06);
    // Low rail with short balusters, left open at the front steps.
    const gap = side === 'front' ? [[-L, -1.4], [1.4, L]] : [[-L, L]];
    for (const [a, c] of gap) { for (const y of [Y + .1, Y + .46]) { bar(b, f, a, c, y, y + .07, .2, .28, wood); addQuad(b, f(c, y, .2), f(a, y, .2), f(a, y + .07, .2), f(c, y + .07, .2), wood); } const m = Math.round((c - a) / .62); for (let i = 0; i <= m; i++) { const u = a + .04 + (c - a - .08) * i / m; bar(b, f, u - .035, u + .035, Y, Y + .5, .2, .27, wood); addQuad(b, f(u + .035, Y, .2), f(u - .035, Y, .2), f(u - .035, Y + .5, .2), f(u + .035, Y + .5, .2), wood); } }
    // Tie beam, plaster frieze and wing brackets.
    bar(b, f, -U - .25, U + .25, H - .28, H, -.1, .11, wood); addQuad(b, f(U, H - .28, -.1), f(-U, H - .28, -.1), f(-U, H, -.1), f(U, H, -.1), dark);
    panel(b, f, -U, U, H, H + .32, .02, plaster); addQuad(b, f(U, H, -.02), f(-U, H, -.02), f(-U, H + .32, -.02), f(U, H + .32, -.02), plaster);
    for (const u of B) { bar(b, f, u - .07, u + .07, H - .02, H + .22, 0, .5, wood); addTri(b, f(u - .07, H - .02, .5), f(u + .07, H - .02, .5), f(u, H + .16, .72), 0xa98d6c); }
    bar(b, f, -U - .5, U + .5, H + .24, H + .38, .02, .2, wood);
  }
  addQuad(b, [cx - X, H + .3, cz - Z], [cx + X, H + .3, cz - Z], [cx + X, H + .3, cz + Z], [cx - X, H + .3, cz + Z], 0x5a4030);
  for (const x of [-1.45, 1.45]) addBox(b, cx + x - .11, cx + x + .11, H - .2, H + .06, cz - Z, cz + Z, wood, 0, { bottom: true });
  roof({ cx, cz, X: 5.75, Z: 5.4, eave: H + .28, ridge: H + 3.15, gx: 2.9, zg: 2.2, lift: .5, pitch: .72, seg: 2, inset: 1.7, raf: .7, rh: .42 });
  const f = wallFrame('front', Z, cx, cz);
  const g = ground(cx, cz + Z + 2); steps(b, { u: cx, w: 2.4, edge: cz + Z + 1.1, y0: g, y1: G, n: 3, base: g - .5, tread: .34, hex: stone }); addBox(b, cx - 1, cx + 1, G, G + .34, cz + Z + .4, cz + Z + .85, 0x9a9386);
}

// Gate with two board leaves standing open.
{
  const cx = -1, cz = 20.5, g = ground(cx, cz), H = g + 2.75, f = wallFrame('front', .1, cx, cz), r = wallFrame('back', .1, cx, cz);
  addBox(b, cx - 2.2, cx + 2.2, 0, g + .14, cz - .9, cz + .9, stone);
  for (const q of [f, r]) for (const s of BOTH) { panel(b, q, s > 0 ? 1.35 : -2, s > 0 ? 2 : -1.35, g + .1, H, 0, clay); for (let k = 0; k < 5; k++) panel(b, q, s > 0 ? 1.5 : -1.88, s > 0 ? 1.88 : -1.5, g + .2 + k * .36, g + .45 + k * .36, .014, jitter(b, 0x8a8172, .14)); }
  for (const s of BOTH) { addBox(b, cx + s * 1.35 - .12, cx + s * 1.35 + .12, g + .1, H, cz - .2, cz + .2, wood); addBox(b, cx + s * 2.05 - .1, cx + s * 2.05 + .1, g + .1, H, cz - .18, cz + .18, wood); for (const side of ['left', 'right']) boards(wallFrame(side, .03, cx + s * 1.2, cz - .85), -.6, .6, g + .2, H - .35, 1, 3); }
  addBox(b, cx - 2.3, cx + 2.3, H - .2, H + .06, cz - .16, cz + .16, wood, 0, { bottom: true });
  roof({ cx, cz, X: 2.75, Z: 1.35, eave: H - .02, ridge: H + .92, hip: false, lift: .14, pitch: .62, inset: 1.05, raf: .7, rh: .3 });
}
// Yard walls, jar stand, stepping slabs and the village name stone.
wall(-11.6, 20.5, -3.1, 20.5, 1.6, 5, 6.5); wall(1.1, 20.5, 14.6, 20.5, 1.6, 5, 6.5); wall(-11.6, -7, -11.6, 20.5, 1.6); wall(14.6, -7, 14.6, 20.5, 1.6, 4, 4); wall(-11.6, -7, 14.6, -7, 1.5, 3, 1.6);
for (let i = 0; i < 9; i++) { const z = 19 - i * 1.7, x = -1 + i * .28 + (i % 2 ? .12 : -.12), y = ground(x, z) + .07; addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y, r0: .55, r1: .5, sides: 7, hex: jitter(b, 0x8f887c, .1) }); }
{ const y = PIVOT - .75; addBox(b, -10.9, -7.7, 0, y, 6.2, 9.4, stone); for (let i = 0; i < 9; i++) { const x = -10.3 + (i % 3) * 1, z = 6.8 + (i / 3 | 0) * 1, r = .42 - (i / 3 | 0) * .06, h = r * 2.1, c = jitter(b, 0x54382d, .16); for (const [a, e, p, q] of [[0, .5, .6, 1], [.5, .85, 1, .72], [.85, .93, .62, .64], [.93, 1.05, .72, .3]]) addPolyFrustum(b, { cx: x, cz: z, y0: y + a * h, y1: y + e * h, r0: r * p, r1: r * q, sides: 8, hex: c, capTop: a > .9 }); } }
{ const x = -9.2, z = 23.4, y = ground(x, z); addBox(b, x - 1.9, x + 1.9, 0, y + .22, z - .5, z + .5, 0x857e72); addBox(b, x - 1.55, x + 1.55, y + .2, y + 1.45, z - .22, z + .22, 0x9f988b); signText(b, wallFrame('front', .22, x, z), '구림마을', 0, y + .56, .5, { d: .014, hex: 0x38342f, gap: .2 }); }
await finishModel(b, id, { quantum: .001, fine: 1 });
