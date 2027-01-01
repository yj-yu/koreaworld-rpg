// Nogudang, head house of the Haenam Yun family, after an aerial picture and the
// published plan. A straight sarangchae carries a second, lower roof on round
// posts along its front; behind it the U-shaped anchae closes an inner court,
// with a raised vent roof over the kitchen of its right wing. A second house with
// a rust-brown front slope stands at the left, a store range and a gate range
// close the front court, and the raised gate looks out at the side, to the old
// ginkgo. Heights, joinery, colours, walls, the pond's outline and the ranges'
// inner use are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1668), id = 'folk-haenam-nogudang';
const wood = 0x6a5443, dark = 0x41352c, board = 0x786049, plaster = 0xdad3c2, stone = 0x8b867c, clay = 0x9f9176;

// Ground from public elevation tiles, 78.3 m = y 0, on an 8 m grid (x -32 to 32, z -32 to 40).
const DEM = `88.82 88.74 88.45 88.05 87.51 86.59 85.73 85.07 84.43 87.63 87.42 87.03 86.68 86.19 85.47 84.76 84.12 83.48
86.31 86.01 85.69 85.43 85.03 84.45 83.81 83.17 82.53 84.98 84.59 84.44 84.37 84.08 83.5 82.86 82.22 81.64
83.49 83.31 83.25 83.24 82.96 82.47 81.91 81.27 80.78 82.02 82.03 82.08 81.94 81.59 81.2 80.75 80.29 79.84
80.76 80.85 80.87 80.72 80.36 79.82 79.4 79.1 78.75 79.62 79.68 79.7 79.64 79.29 78.69 78.22 77.91 77.73
78.37 78.51 78.57 78.58 78.29 77.74 77.23 76.97 76.85 77.13 77.41 77.47 77.38 77.23 76.83 76.28 75.88 75.92`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, (x + 32) / 8)), q = Math.max(0, Math.min(8.999, (z + 32) / 8)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 9 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v - 78.3;
};
const low = (x0, x1, z0, z1) => Math.max(0, Math.min(ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1)) - .3);

// Flat timbers on a wall: only the faces that show.
function rail(f, u0, u1, y0, y1, d, hex = wood) { panel(b, f, u0, u1, y0, y1, d, hex); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), hex); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, .8)); }
function post(f, u, y0, y1, d, w = .1) { panel(b, f, u - w, u + w, y0, y1, d, wood); addQuad(b, f(u - w, y0, 0), f(u - w, y0, d), f(u - w, y1, d), f(u - w, y1, 0), wood); addQuad(b, f(u + w, y0, d), f(u + w, y0, 0), f(u + w, y1, 0), f(u + w, y1, d), wood); }
// Board doors: planks between two ledges.
function boards(f, u0, u1, y0, y1, leaves = 2, n = 3) {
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
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = wood, tip = 0xa98d6c, soffit = 0x54402f, flat = false, frontTile = HUE.tile }) {
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const hipX = z => !hip || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg)), hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), side = hip && ax > hipX(az) + 1e-6, run = side ? hipZ(ax) : az, t = run / Z;
    const s = hip ? Math.max(0, (run - zg) / (Z - zg)) : t, c = !hip ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * (1.3 * t - .3 * t * t) + lift * s * s * Math.min(1, c) ** 3 + lift * (hip ? .35 * Math.min(1, ax / gx) ** 4 * (1 - t) : .5 * (ax / X) ** 3 * (1 - s));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z), put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex), up = (p, d) => [p[0], p[1] + d, p[2]];
  const slope = (len, top, point, sign, base = HUE.tile) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, base === HUE.tile ? HUE.roll : shade(base, 1.12), .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        put(sign, jitter(b, base, .1), point(u0, a0, f), point(u0, a0, g), point(u1, a1, g), point(u1, a1, f));
        if (am > .95) continue;
        if (flat) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse);
    }
  };
  // Fascia, boarded soffit and rafters.
  const under = (len, edge) => {
    const n = 3, m = Math.round(2 * len / raf);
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
  course(line(flat ? 2 : 4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s, s > 0 ? frontTile : HUE.tile);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(flat ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}

// One range under a tiled roof. X, Z: half size of the eaves (the footprint);
// rot 1 turns it so that its front looks along +x. Wall specs give one letter
// for every bay: w plaster, d paper doors, D four lattice leaves, h dark hall door between lattice leaves, s small window, b board doors,
// g plank store, k kitchen door and vent, o open floor, - nothing.
function range({ cx, cz, rot = 0, X, Z, F, P = 2.35, R = 2.2, front = '', back = '', left = '', right = '', hip = true, over = 1.05, end = hip ? over : .75, porch = 0, base = true, pitch = 1.12, seg = 1, round = false, gx, lift = .3, raise = .42, block = 3, flat = true, frontTile, dado = clay, raf = 0 }) {
  const U = X - end, W = Z - over, H = F + P, T = (x, y, z) => rot ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const frame = (side, d) => { const f = wallFrame(side, d); return (u, y, e = 0) => T(...f(u, y, e)); };
  const box = (x0, x1, y0, y1, z0, z1, hex) => rot ? addBox(b, cx + z0, cx + z1, y0, y1, cz - x1, cz - x0, hex) : addBox(b, cx + x0, cx + x1, y0, y1, cz + z0, cz + z1, hex);
  const ex = rot ? Z : X, ez = rot ? X : Z;
  if (base) { const p = rot ? W : U, q = rot ? U : W, m = .55; stoneBase(b, cx - p - m, cx + p + m, low(cx - ex, cx + ex, cz - ez, cz + ez), F, cz - q - m, cz + q + m, { course: .62, block, hex: stone, cap: .13, lip: .03 }); }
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
      if (c === 'd') { paper(f, m - .62, m + .62, line + .12, H - .5, 2, 3, 4); panel(b, f, a, e, F, line - .04, .014, dado); }
      if (c === 'D') { paper(f, a + .06, e - .06, line + .06, H - .42, 4, 3, 7); panel(b, f, a, e, F, line - .04, .014, dado); }
      if (c === 'h') { panel(b, f, m - .62, m + .62, line, H - .42, .02, 0x2f2b28); for (const t of BOTH) { paper(f, ...(t < 0 ? [a + .06, m - .62] : [m + .62, e - .06]), line + .06, H - .42, 1, 3, 7); rail(f, m + t * .3 - .27, m + t * .3 + .27, line + .1, line + .75, .04, dark); panel(b, f, m + t * .3 - .2, m + t * .3 + .2, line + .85, H - .6, .035, 0x50605f); } panel(b, f, a, e, F, line - .04, .014, dado); }
      if (c === 's') { paper(f, m - .32, m + .32, line + .45, H - .62, 1, 3, 4); panel(b, f, a, e, F, line - .04, .014, dado); rail(f, a, e, line + .18, line + .3, .05); }
      if (c === 'w') { panel(b, f, a, e, F, line - .04, .014, dado); rail(f, a, e, F + P * .52, F + P * .52 + .12, .05); }
      if (c === 'b') { boards(f, m - .72, m + .72, F + .16, H - .45); rail(f, a, e, F, F + .16, .1); }
      if (c === 'g') { const y0 = F + .3; for (let k = 0; k < 4; k++) panel(b, f, a, e, y0 + k * .4, y0 + k * .4 + .37, .03, jitter(b, board, .12)); boards((u, y, d) => f(u, y, d + .03), m - .42, m + .42, y0 + .1, H - .55, 1, 2); }
      if (c === 'k') { boards(f, m - .62, m + .62, F + .1, F + 1.75); panel(b, f, a + .1, e - .1, F + 1.88, H - .36, .012, dark); for (let k = 0; k < 9; k++) { const u = a + .15 + k * (e - a - .3) / 8; panel(b, f, u - .03, u + .03, F + 1.88, H - .36, .03, wood); } }
    }
    rail(f, -half, half, H - .3, H, .09);
    if (set) {   // veranda under the eaves
      const g = frame(side, dist); bar(b, g, -half, half, line - .13, line, -set, .04, board); panel(b, g, -half, half, F, line - .13, -set * .5, dark);
      bar(b, g, -half, half, H - .3, H, -.1, .09, wood);
      for (let i = 0; i <= n; i++) { const p = g(on(i), 0, 0); if (round) { addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F, y1: F + .2, r0: .26, r1: .2, sides: 6, hex: stone }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F + .18, y1: H, r0: .14, r1: .125, sides: 8, hex: wood, capTop: false }); } else addBox(b, p[0] - .1, p[0] + .1, F, H, p[2] - .1, p[2] + .1, wood); }
      for (const s of BOTH) if (!round) addQuad(b, ...(q => s > 0 ? q : q.reverse())([g(s * half, F, -set), g(s * half, F, 0), g(s * half, line, 0), g(s * half, line, -set)]), board);
    } else for (let i = 0; i <= n; i++) post(f, on(i), F, H, .08);
  };
  wall('front', W, U, front, porch); wall('back', W, U, back, 0); wall('left', U, W, left, 0); wall('right', U, W, right, 0);
  const eave = H - .28, ridge = eave + R;
  roof({ cx, cz, turn: !!rot, X, Z, eave, ridge, hip, gx, lift, pitch, seg, inset: over + .15, flat, frontTile, raf });
  if (!hip) for (const side of ['left', 'right']) {   // plastered gable over the end wall
    const f = frame(side, U), top = ridge - .22, at = u => top - (top - H - .1) * Math.min(1, Math.abs(u) / W);
    for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), plaster);
    bar(b, f, -.09, .09, H, top, 0, .05, wood); bar(b, f, -W * .55, W * .55, H + (top - H) * .42, H + (top - H) * .42 + .12, 0, .06, wood);
  }
  return { F, H, U, W, line, frame, box, ridge };
}

// Tile-capped stone and clay walls that step down the slope.
function wall(x0, z0, x1, z1, h = 1.7) {
  const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(len / 6.6)), L = len / n / 2 + .02;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, C = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], e = ax ? [L, 0] : [0, L], g = [ground(C[0] - e[0], C[1] - e[1]), ground(C[0] + e[0], C[1] + e[1])], top = Math.max(...g) + h, lo = Math.max(0, Math.min(...g) - 1.1);
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const f = wallFrame(s, .22, ...C); panel(b, f, -L, L, lo, top, 0, clay);
      if (s === (ax ? 'front' : x0 > 0 ? 'right' : 'left')) for (let r = 0; r < 2; r++) { let u = -L + .05; for (let k = 0; k < 4 && u < L - .2; k++) { const m = k < 3 ? 2 * L * (.17 + b.rng() * .13) : L - .05 - u, y = top - h + .3 + r * .62, e = b.rng() * .07; panel(b, f, u, u + m, y + e, y + .47 - e * .6, .014, jitter(b, 0x8d8474, .15)); u += m + .07; } }
      addQuad(b, f(-L, top - .04, .22), f(L, top - .04, .22), f(L, top + .22, -.12), f(-L, top + .22, -.12), jitter(b, HUE.tile, .1));
      for (let k = 0; k < 3; k++) { const u = -L + (k + .5) * L / 1.5; addQuad(b, f(u - .09, top - .02, .225), f(u + .09, top - .02, .225), f(u + .09, top + .26, -.12), f(u - .09, top + .26, -.12), HUE.roll); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, L, ...C), -.22, .22, Math.max(lo, top - 1), top + .1, 0, clay);
    const a = ax ? [L, .11] : [.11, L]; addBox(b, C[0] - a[0], C[0] + a[0], top + .18, top + .34, C[1] - a[1], C[1] + a[1], HUE.ridge);
  }
}
// Sarangchae: rooms and hall in a row behind a veranda, grey brick under the doors.
const SX = -3.3, SZ = -8.6;
const S = range({ cx: SX, cz: SZ, X: 6.6, Z: 3.1, F: 6.3, P: 2.6, R: 2.4, front: 'DDhDD', back: 'wsswb', left: 'ww', right: 'ww', porch: 1.05, round: true, seg: 2, over: 1.0, block: 1.5, flat: false, dado: 0x6f7c80, raf: 1.3 });
{
  // The canopy: rafters and tiles on their own row of round posts, with a gutter.
  const u0 = SX - S.U - .55, u1 = SX + S.U + .55, z0 = SZ + S.W + .1, z1 = z0 + 2.9, y0 = S.H - .36, y1 = S.H - 1.0, n = 16, w = (u1 - u0) / n, y = z => y0 + (y1 - y0) * (z - z0) / (z1 - z0);
  stoneBase(b, u0 + .1, u1 - .1, 4.3, S.F - .14, SZ + S.W + .4, z1 - .1, { course: .5, block: 1.3, hex: 0x978d7c, cap: .13, lip: .03 });
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, m = a + w / 2, hex = jitter(b, HUE.roll, .12), q = (x, z, e = 0) => [x, y(z) + e, z];
    addQuad(b, q(a, z1), q(c, z1), q(c, z0), q(a, z0), jitter(b, HUE.tile, .1));
    addQuad(b, q(m - .1, z1), q(m, z1, .13), q(m, z0, .13), q(m - .1, z0), hex); addQuad(b, q(m, z1, .13), q(m + .1, z1), q(m + .1, z0), q(m, z0, .13), shade(hex, .84));
    addTri(b, q(m - .1, z1 + .01, -.05), q(m + .1, z1 + .01, -.05), q(m, z1 + .01, .13), HUE.makse);
    if (i % 2 === 0) { const v = (z, k, e) => [m + k * .06, y(z) - e, z]; addQuad(b, v(z1 - .06, -1, .11), v(z0, -1, .11), v(z0, 0, .25), v(z1 - .06, 0, .25), wood); addQuad(b, v(z0, 1, .11), v(z1 - .06, 1, .11), v(z1 - .06, 0, .25), v(z0, 0, .25), wood); }
  }
  addQuad(b, [u0, y0 - .11, z0], [u1, y0 - .11, z0], [u1, y1 - .11, z1], [u0, y1 - .11, z1], 0x54402f);
  const f = wallFrame('front', z1); panel(b, f, u0, u1, y1 - .13, y1 + .01, 0, dark); bar(b, f, u0, u1, y1 - .2, y1 - .06, .02, .16, 0xb4b8b4);
  for (const s of BOTH) { const x = s > 0 ? u1 : u0; addQuad(b, [x, y0 - .16, z0], [x, y1 - .16, z1], [x, y1 + .12, z1], [x, y0 + .12, z0], HUE.lime); addQuad(b, [x - s * .28, y0 + .15, z0], [x - s * .28, y1 + .15, z1], [x, y1 + .12, z1], [x, y0 + .12, z0], HUE.ridge); }
  const pz = z1 - .7, xs = [0, 1, 2, 3, 4, 5].map(i => SX - S.U + i * 2 * S.U / 5);
  bar(b, wallFrame('front', pz), u0 + .35, u1 - .35, y(pz) - .44, y(pz) - .24, -.09, .09, wood);
  for (const x of xs) { addPolyFrustum(b, { cx: x, cz: pz, y0: S.F - .15, y1: S.F + .1, r0: .26, r1: .2, sides: 6, hex: stone }); addPolyFrustum(b, { cx: x, cz: pz, y0: S.F + .08, y1: y(pz) - .24, r0: .14, r1: .12, sides: 8, hex: 0x7d6650, capTop: false }); addStrut(b, [x, y(pz) - .34, pz], [x, S.H - .5, SZ + S.W], .07, wood); }
  for (const u of [-6, -.6]) steps(b, { u, w: 1.5, edge: z1 - .06, y0: ground(u, z1 + .8), y1: S.F - .14, n: 4, base: ground(u, z1 + 1) - .5, tread: .32, hex: stone });
  const g = wallFrame('front', SZ + S.W - .98); panel(b, g, SX - .75, SX + .75, S.H - .4, S.H - .04, .06, dark); panel(b, g, SX - .68, SX + .68, S.H - .35, S.H - .09, .07, 0x4b5a50);
}
// Anchae: hall at the back, left wing with kitchen and main room, right wing
// with rooms, stoke kitchen and store down to the middle gate.
const B = range({ cx: 4.1, cz: -27.2, X: 8.9, Z: 3.1, F: 8.6, P: 2.5, R: 2.5, front: '-doo--', back: 'w-s-sw', porch: .95, seg: 2, raf: 1.5 });
range({ cx: -3.7, cz: -21.6, rot: 1, X: 7.3, Z: 3.3, F: 7.95, P: 2.45, R: 2.3, front: 'dkd--', back: 'ws-kw', left: 'ww', hip: false, end: .7 });
const E = range({ cx: 10.1, cz: -21.6, rot: 1, X: 7.3, Z: 2.85, F: 7.2, P: 2.4, R: 2.1, front: 'bgwsw', back: '--kdb', left: 'ww', hip: false, end: .7 });
steps(b, { u: 3.2, w: 1.2, edge: B.frame('front', B.W + .55)(0, 0)[2], y0: ground(3.2, -23.3) + .1, y1: 8.6, n: 3, base: ground(3, -23) - .4, cheek: false, hex: stone });
{   // Raised roof that lets the smoke of the stoke kitchen out.
  const y = E.ridge - .75, cx = 10.1, cz = -21, f = wallFrame('right', .85, cx, cz), g = wallFrame('left', .85, cx, cz);
  for (const q of [f, g]) { panel(b, q, -1.2, 1.2, y, y + 1.25, 0, dark); for (let i = 0; i < 7; i++) panel(b, q, -1.12 + i * .373 - .035, -1.12 + i * .373 + .035, y, y + 1.2, .03, wood); for (const e of [.62, 1.12]) rail(q, -1.25, 1.25, y + e, y + e + .1, .06); }
  for (const s of ['front', 'back']) panel(b, wallFrame(s, 1.2, cx, cz), -.85, .85, y, y + 1.55, 0, plaster);
  roof({ cx, cz, turn: true, X: 1.75, Z: 1.5, hip: false, eave: y + 1.05, ridge: y + 2, pitch: .7, seg: 1, lift: .12, inset: .7, rh: .26, raf: 0, flat: true });
}
// Second house at the left: a wide front range whose front slope is rust brown, and a long range behind it.
range({ cx: -15, cz: -13.4, X: 6.2, Z: 4, F: 7.35, P: 2.4, R: 2.3, front: 'gddkw', back: 'wsdww', left: 'ww', right: 'ww', hip: false, end: .7, frontTile: 0x5a4940 });
range({ cx: -18.2, cz: -23.4, rot: 1, X: 6.6, Z: 2.6, F: 8.75, P: 2.3, R: 1.9, front: 'dsdg', back: 'wwww', right: 'ww', hip: false, end: .7 });

// Front court: gate range at the front, raised gate at the right side towards the ginkgo, store range at the left.
const hx = 9.8, gz = 5.3, GF = 3.55;
range({ cx: 1, cz: 10.2, X: 7.9, Z: 2.6, F: 3.65, P: 2.25, R: 1.75, hip: false, front: 'wswgsw', back: 'dgbdgb', left: 'ww', right: 'ww', over: .95, end: .65 });
range({ cx: hx, cz: .6, rot: 1, X: 3.2, Z: 2.4, F: 4.35, P: 2.15, R: 1.55, hip: false, front: 'ws', back: 'gd', right: 'ww', over: .95, end: .65 });
{
  const G = range({ cx: hx, cz: gz, rot: 1, X: 2.25, Z: 2.65, F: GF, P: 3.5, R: 1.7, hip: false, over: 1.1, end: .92 });
  for (const side of ['front', 'back']) {
    const f = G.frame(side, G.W); for (const s of BOTH) bar(b, f, s * G.U - .15, s * G.U + .15, GF, G.H, -.2, .1, wood);
    rail(f, -G.U, G.U, G.H - .3, G.H, .1); bar(b, f, -G.U, G.U, GF + 2.45, GF + 2.7, -.15, .08, wood); panel(b, f, -G.U, G.U, GF + 2.7, G.H - .3, -.05, plaster); rail(f, -.08, .08, GF + 2.7, G.H - .3, .05);
  }
  for (const s of ['left', 'right']) { const f = G.frame(s, G.U), q = G.frame(s, G.U - .14); panel(b, f, -G.W, G.W, GF - .4, G.H, .02, plaster); boards((u, y, d) => q(u, y, -d), s === 'left' ? .1 : -G.W + .1, s === 'left' ? G.W - .1 : -.1, GF + .12, GF + 2.35, 1, 4); panel(b, q, -G.W, G.W, GF, G.H - .3, .02, plaster); }
  G.box(-G.U, G.U, GF, GF + .16, -.08, .08, wood); G.box(-G.U, G.U, G.H - .34, G.H - .3, -G.W, G.W, dark);
  const e = hx + G.W + .58, g = ground(e + .4, gz); steps(b, { u: gz, w: 2.6, edge: e, dir: 'x+', y0: g, y1: GF, n: 2, base: g - .3, cheek: false, hex: stone });
}
range({ cx: -9.8, cz: 4.1, rot: 1, X: 5.7, Z: 3.2, F: 4.85, P: 2.2, R: 1.8, front: 'gbgd', back: 'wwww', left: 'ww', right: 'ww', hip: false, end: .7, block: 2.4 });

wall(-5.9, 9.2, -7.4, 9.2); wall(-20.6, -30.6, 19.2, -30.6); wall(19.2, -30.6, 19.2, -20.6); wall(19.2, -20.6, 13, -20.6); wall(15.4, -14.4, 15.4, -2.4); wall(15.4, -2.4, 12, -2.4);
// Small pond with a stone edge in the corner of the front court.
{
  const x0 = 1.2, x1 = 5.8, z0 = 3, z1 = 6.2, y = ground(3, 3) + .1, t = .4;
  for (const [a, c, d, e] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) stoneBase(b, a, c, low(x0, x1, z0, z1), y, d, e, { course: .5, block: 1.4, hex: stone, cap: .12, lip: .02 });
  addQuad(b, [x0 + t, y - .2, z1 - t], [x1 - t, y - .2, z1 - t], [x1 - t, y - .2, z0 + t], [x0 + t, y - .2, z0 + t], 0x46594f);
  for (let i = 0; i < 2; i++) addPolyFrustum(b, { cx: 2.2 + b.rng() * 2.6, cz: 3.9 + b.rng() * 1.5, y0: y - .2, y1: y - .17, r0: .3, r1: .28, sides: 6, hex: jitter(b, 0x6b6a4a, .1) });
}
// Shrine in its own wall behind the anchae, and chimneys.
range({ cx: 16, cz: -26.4, X: 2.6, Z: 2.3, F: 7.35, P: 2.2, R: 1.5, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', porch: .5, over: .8, end: .6, raise: .25 });
for (const [x, z, h] of [[-8, -20.5, 2.2], [1.5, -29.9, 2.3], [13.6, -19.4, 2.1]]) { const g = ground(x, z); addBox(b, x - .32, x + .32, g - .3, g + h, z - .32, z + .32, clay); for (const k of [.6, 1.2]) addBox(b, x - .34, x + .34, g + k, g + k + .1, z - .34, z + .34, HUE.tile); addBox(b, x - .42, x + .42, g + h, g + h + .12, z - .42, z + .42, HUE.ridge); }
// Jar terrace by the left house's court.
{ const g = ground(-12, -24); addBox(b, -13.8, -10.4, g - .8, g + .4, -25.4, -23, stone); for (let i = 0; i < 6; i++) { const x = -13.2 + (i % 3) * 1.1 + (i > 2 ? .4 : 0), z = -24.8 + (i > 2 ? .95 : 0), r = .3 + b.rng() * .1; addPolyFrustum(b, { cx: x, cz: z, y0: g + .38, y1: g + .8, r0: r * .7, r1: r, sides: 6, hex: 0x4f3d33, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: g + .8, y1: g + 1.1, r0: r, r1: r * .7, sides: 6, hex: 0x574338 }); } }
addBox(b, 5.8, 6.2, 0, .4, 9, 9.4, stone); // buried, marks y = 0

// The old ginkgo at (23, 13) is one of the game's own trees (meta treePts), so it turns yellow and drops its leaves with the season.
await finishModel(b, id, { quantum: .002 });
