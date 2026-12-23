// Naju Hyanggyo. Shrine in front, lecture hall behind. Positions and outlines
// follow the OpenStreetMap footprints: Daeseongjeon (5 by 4 bays, hipped-gable,
// two-tier base and front terrace, lotus column bases, brackets over the
// columns only, front bay open), the two long dormitories, Myeongnyundang (3 by
// 3 bays) with a lower wing on either side, a lotus pond east of it, an inner
// and an outer gate. Heights, joinery, colours, inner gates and trees are
// estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1407), id = 'hyanggyo-naju';
const wood = 0x70473a, dark = 0x43302a, board = 0x7a4a39, plaster = 0xd6cdb9, stone = 0x928c81, clay = 0xa29578, red = 0x74382c, green = 0x476858;

// Ground from public elevation tiles, 32.6 m = y 0, on an 8 m grid (x -32 to 32, z -64 to 64).
const DEM = `39.89 39.52 39.34 39.39 39.48 39.49 39.48 39.11 38.69 38.43 38.21 38.2 38.29 38.32 38.34 38.38 38.19 37.76
37.21 37.07 37.13 37.16 37.16 37.18 37.29 37.13 36.6 36.17 35.89 36.02 36.03 35.95 35.93 36 35.97 35.6
35.17 34.73 34.85 34.87 34.85 34.69 34.8 35 34.88 34.3 33.9 34.08 34.2 34.16 33.99 34.1 34.35 34.39
34 33.81 33.88 34.02 33.99 33.87 33.8 33.97 34.13 34.01 33.96 33.98 33.95 33.99 33.99 33.87 33.87 33.95
33.86 33.93 34.01 34 34.1 34.36 34.28 34.09 33.95 33.97 34.09 34.37 34.48 34.62 34.88 34.91 34.51 34.22
34.48 34.59 34.84 34.99 34.98 35.12 35.17 34.75 34.25 35.05 34.94 35.05 35.23 35.11 35.03 34.97 34.7 34.21
35.28 35.24 35.37 35.62 35.52 35.24 35.12 34.86 34.44 35.6 35.85 35.93 36.11 36 35.76 35.57 35.31 34.73
35.56 35.97 36.01 36.2 36.19 36.11 36.02 35.73 34.94 35.16 35.39 35.6 35.84 36.06 36.2 36.1 35.78 35.07
34.96 35.04 35.13 35.41 35.75 36.02 35.93 35.54 34.99`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, (x + 32) / 8)), q = Math.max(0, Math.min(15.999, (z + 64) / 8)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 9 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v - 32.6;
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
// Daeseongjeon.
{
  const cx = -.25, cz = 15.4, T = 3.15, F = 4, P = 3.75, H = F + P, U = 7.5, W = 5.2, xs = [-U, -4.55, -1.6, 1.6, 4.55, U], X = 9.5, Z = 7.25;
  stoneBase(b, cx - U - 2.1, cx + U + 2.1, 0, T, cz - W - 2, cz + W + 1.9, { course: .6, block: 2.2, hex: stone, cap: .18 });
  stoneBase(b, cx - 7, cx + 7, 0, T - .02, cz + W + 1.95, cz + W + 7, { course: .6, block: 2.2, hex: stone, cap: .18 });
  stoneBase(b, cx - U - 1.1, cx + U + 1.1, T - .1, F, cz - W - 1.05, cz + W + 1.05, { course: .36, block: 2.1, hex: 0x9b9588, cap: .16 });
  const edge = cz + W + 7.06, g0 = ground(0, edge + .6);
  for (const u of [-4.4, 4.4]) steps(b, { u: cx + u, w: 2, edge, y0: g0, y1: T, n: 2, base: g0 - .5, tread: .34, cheek: false, hex: stone });
  for (const u of [-4.55, 0, 4.55]) steps(b, { u: cx + u, w: 1.8, edge: cz + W + 1.1, y0: T, y1: F, n: 3, base: T - .1, tread: .3, cheek: false, hex: stone });
  // Lotus bases and swelling columns; the front bay stands open.
  const col = (x, z, near) => { if (!near) { addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .27, r0: .5, r1: .33, sides: 6, hex: 0x989284 }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .25, y1: H, r0: .28, r1: .23, sides: 6, hex: red, capTop: false }); return; } addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .13, r0: .52, r1: .5, sides: 8, hex: 0xa8a294, altHex: 0x8d8779 }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .13, y1: F + .27, r0: .47, r1: .32, sides: 8, hex: 0x989284, altHex: 0xada799 }); for (const [y0, y1, r0, r1] of [[.27, 1.5, .25, .29], [1.5, P, .29, .22]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + y0, y1: F + y1, r0, r1, sides: 8, hex: red, capTop: false }); };
  for (const x of xs) { col(cx + x, cz + W, true); col(cx + x, cz - W); }
  for (const s of BOTH) for (const z of [-2.6, 0, 2.6]) col(cx + s * U, cz + z);
  const inner = wallFrame('front', 2.6, cx, cz);
  panel(b, inner, -U, U, F, H, 0, plaster);
  for (let i = 0; i < 5; i++) {
    const a = xs[i] + .3, c = xs[i + 1] - .3;
    if (i % 4) { rail(inner, a, c, F, F + .24, .14); boards(inner, a + .12, c - .12, F + .24, H - .85, 2, 3); }
    else { panel(b, inner, a, c, F, F + 1.1, .02, shade(stone, .95)); panel(b, inner, a + .2, c - .2, F + 1.3, H - 1.1, .02, dark); for (let k = 0; k <= 9; k++) { const u = a + .24 + k * (c - a - .48) / 9; panel(b, inner, u - .035, u + .035, F + 1.3, H - 1.1, .05, green); } rail(inner, a + .1, c - .1, F + 1.18, F + 1.3, .1, red); rail(inner, a + .1, c - .1, H - 1.1, H - .98, .1, red); }
    rail(inner, xs[i], xs[i + 1], H - .82, H - .58, .12, red);
  }
  for (const x of xs) post(inner, x, F, H, .13, .2);
  for (const s of ['left', 'right']) {   // two of the four side bays inside, one on the porch
    const f = wallFrame(s, U - .04, cx, cz), k = s === 'right' ? 1 : -1, a = Math.min(-2.6 * k, W * k), c = Math.max(-2.6 * k, W * k);
    panel(b, f, a, c, F, H, 0, plaster); panel(b, f, a, c, F, F + 1.1, .02, shade(stone, .95));
    for (const y of [1.1, 2.35]) rail(f, a, c, F + y, F + y + .17, .07, red);
  }
  const rear = wallFrame('back', W - .04, cx, cz); panel(b, rear, -U, U, F, H, 0, plaster); panel(b, rear, -U, U, F, F + 1.1, .02, shade(stone, .95)); for (const y of [1.1, 2.35]) rail(rear, -U, U, F + y, F + y + .17, .07, red);
  addQuad(b, [cx - U, F + .01, cz + W], [cx + U, F + .01, cz + W], [cx + U, F + .01, cz + 2.6], [cx - U, F + .01, cz + 2.6], 0x8f897c);
  addQuad(b, [cx - U, H + .3, cz + 2.6], [cx + U, H + .3, cz + 2.6], [cx + U, H + .3, cz + W], [cx - U, H + .3, cz + W], 0x5a3a2f);
  // Beams, then bracket sets over the columns only with plaster between.
  const EA = H + .72;
  for (const [side, D, L, at] of [['front', W, U, xs], ['back', W, U, xs], ['left', U, W, [-W, -2.6, 0, 2.6, W]], ['right', U, W, [-W, -2.6, 0, 2.6, W]]]) {
    const f = wallFrame(side, D, cx, cz);
    bar(b, f, -L - .25, L + .25, H - .36, H, -.14, .14, green); bar(b, f, -L - .4, L + .4, H, H + .13, -.2, .24, red);
    for (let i = 1; i < at.length; i++) { const w = at[i] - at[i - 1]; if (side === 'front') for (const s of BOTH) for (const [k, hex] of [[.42, 0xa98a55], [.55, 0x7c3a2e], [.68, 0x3d5a63]]) { const u = (at[i] + at[i - 1]) / 2 + s * (w / 2 - k); panel(b, f, u - .045, u + .045, H - .33, H - .03, .148, hex); } }
    panel(b, f, -L, L, H + .13, H + 1.15, 0, shade(plaster, .92)); panel(b, f, L, -L, H + .13, H + 1.15, -.02, shade(plaster, .8));
    for (const u of at) {
      for (const [y, d, w] of side === 'front' ? [[.13, .62, .3], [.42, .98, .55]] : [[.3, .92, .5]]) { bar(b, f, u - .09, u + .09, H + y, H + y + .2, .02, d, green); addTri(b, f(u - .09, H + y, d), f(u + .09, H + y, d), f(u, H + y + .16, d + .26), 0xa98a55); bar(b, f, u - w, u + w, H + y + .16, H + y + .29, .02, .16, red); }
      rail((p, y, d) => f(p, y, d + .6), u - .5, u + .5, H + .6, H + .74, .16, red);
    }
    bar(b, f, -L - .7, L + .7, H + .74, H + .92, .6, .78, green);
    if (side === 'front') for (let i = 1; i < at.length; i++) { const m = (at[i] + at[i - 1]) / 2; panel(b, f, m - .3, m + .3, H + .18, H + .56, .02, green); panel(b, f, m - .16, m + .16, H + .24, H + .5, .035, 0xa98a55); }
  }
  roof({ cx, cz, X, Z, eave: EA, ridge: EA + 4.35, gx: X - 4.1, zg: 3, lift: .62, pitch: .84, seg: 2, inset: 2.15, r: .115, raf: 1.45, rh: .55, gable: 0x75392d, rafter: green, tip: 0xb79a6a, soffit: 0x5c3429 });
  const n = wallFrame('front', W, cx, cz); addQuad(b, n(-1.15, H - .05, .82), n(1.15, H - .05, .82), n(1.15, H + .72, 1.05), n(-1.15, H + .72, 1.05), dark); addQuad(b, n(-1, H + .04, .86), n(1, H + .04, .86), n(1, H + .63, 1.045), n(-1, H + .63, 1.045), 0x4d5a54);
}

// Myeongnyundang and its two lower wings.
range({ cx: 2.1, cz: -49.9, X: 6.9, Z: 6.2, F: 5.75, P: 3, R: 3.5, hip: false, over: 1.7, end: 1.2, front: 'BBB', back: 'wBw', left: 'wsw', right: 'wsw', raise: .3, seg: 2, pitch: .8, block: 3.2, raf: 1.5, round: true });
for (const s of BOTH) range({ cx: 2.1 + s * 12.35, cz: -49.6, X: 5.45, Z: 4.7, F: 5.45, P: 2.55, R: 2.55, over: 1.35, front: 'dod', back: 'www', left: 'ww', right: 'ww', porch: 1, block: 3.2, pitch: 1, raf: 2, light: true });
for (const [u, w, z, y1] of [[.5, 1.6, -44.8, 5.75], [3.7, 1.6, -44.8, 5.75], [-10.25, 1.5, -45.68, 5.45], [14.45, 1.5, -45.68, 5.45]]) { const g = ground(u, z + 1); steps(b, { u, w, edge: z, y0: g, y1, n: 4, base: g - .4, tread: .32, cheek: false, hex: stone }); }
range({ cx: -20.9, cz: -46, rot: 1, X: 6.2, Z: 2.6, F: 5.45, P: 2.2, R: 1.6, hip: false, front: 'bwbw', back: 'ww', left: 'w', right: 'w', over: .95, end: .65, block: 3, light: true, raf: 1.9 });

// Dormitories, facing each other across the lecture yard.
range({ cx: -18.5, cz: -14.9, rot: 1, X: 17.2, Z: 5.1, F: 2.8, P: 2.6, R: 2.55, hip: false, front: 'dwwoodwowd', back: 'wwwwww', left: 'ww', right: 'ww', porch: 1.3, over: 1.35, end: .8, pitch: 1.2, block: 5.5, raf: 2.6, light: true });
range({ cx: 20.7, cz: -14.6, rot: -1, X: 16.95, Z: 4.5, F: 2.8, P: 2.6, R: 2.4, hip: false, front: 'dwwodowwod', back: 'wwwwww', left: 'ww', right: 'ww', porch: 1.2, over: 1.25, end: .8, pitch: 1.2, block: 5.5, raf: 2.6, light: true });
for (const [x, z, d] of [[-14.05, -9.2, 'x+'], [-14.05, -20.6, 'x+'], [16.85, -10.4, 'x-'], [16.85, -21.4, 'x-']]) { const g = ground(x, z); steps(b, { u: z, w: 2, edge: x + (d === 'x+' ? -.02 : .02), dir: d, y0: g, y1: 2.8, n: 3, base: g - .3, tread: .32, cheek: false, hex: stone }); }

// Side halls of the front court.
range({ cx: -16.2, cz: 33.2, rot: 1, X: 5.2, Z: 2.75, F: 3.35, P: 2.2, R: 1.65, hip: false, front: 'dbwg', back: 'wsww', left: 'w', right: 'w', over: .95, end: .65, light: true, raf: 2.3 });
range({ cx: 13.3, cz: 34.3, rot: -1, X: 3.85, Z: 2.1, F: 3.25, P: 2.1, R: 1.35, hip: false, front: 'bdg', back: 'www', left: 'w', right: 'w', over: .85, end: .6, light: true, raf: 2.3 });

// Three-door gates; the middle bay stands a little higher.
function gateHall(cx, cz, X, Z, F, P, tall) {
  const U = X - .75, D = Z - .95, m = U * .4, H = F + P;
  stoneBase(b, cx - U - .45, cx + U + .45, low(cx - U, cx + U, cz - 2, cz + 2), F, cz - D - .5, cz + D + .5, { course: .35, block: 1.6, hex: stone, cap: .13, lip: .03 });
  for (const s of ['front', 'back']) {
    const f = wallFrame(s, D, cx, cz), q = wallFrame(s, .04, cx, cz);
    for (const [a, c, up] of [[-U, -m, 0], [-m, m, tall], [m, U, 0]]) { boards(q, a + .16, c - .16, F + .16, H + up - .5, 2, tall ? 3 : 2); rail(q, a, c, F, F + .16, .1); panel(b, q, a, c, H + up - .32, H + up + .5, 0, plaster); rail(f, a, c, H + up - .26, H + up, .1, green); }
    for (const u of [-U, -m, m, U]) { const up = Math.abs(u) === m ? tall : 0; addPolyFrustum(b, { cx: s === 'front' ? cx + u : cx - u, cz: cz + (s === 'front' ? D : -D), y0: F, y1: H + up, r0: .15, r1: .13, sides: 6, hex: red, capTop: false }); post(q, u, F, H + up, .1, .14); }
    steps(b, { u: cx, w: 2 * U, edge: cz + (s === 'front' ? 1 : -1) * (D + .56), dir: s === 'front' ? 'z+' : 'z-', y0: ground(cx, cz), y1: F, n: 1, base: ground(cx, cz) - .5, cheek: false, hex: stone });
  }
  const r = 1.3 * Z / 2, o = { cz, Z, hip: false, pitch: .9, lift: .2, inset: 1.05, rh: .3, raf: 1.7, rafter: green, light: !tall };
  if (!tall) return roof({ ...o, cx, X, eave: H - .1, ridge: H - .1 + r });
  for (const s of BOTH) roof({ ...o, cx: cx + s * (X + m - .1) / 2, X: (X - m + .1) / 2, eave: H - .1, ridge: H - .1 + r, lift: .1 });
  roof({ ...o, cx, X: m + .75, eave: H + tall - .1, ridge: H + tall - .1 + r });
}
gateHall(-3.45, 55.5, 3.7, 1.95, 3.8, 2.7, .75);
gateHall(-.25, 41, 4.4, 2.3, 3.75, 2.9, 0);
gateHall(-.25, 4.4, 3.8, 1.9, 1.95, 2.35, 0);

// Enclosure. The shrine court is narrower than the lecture yard.
wall(-22.6, 55.5, -7, 55.5); wall(.1, 55.5, 18.6, 55.5); wall(-22.6, 55.5, -22.6, 4.4); wall(18.6, 55.5, 18.6, 4.4);
wall(-22.4, 41, -4.5, 41); wall(4, 41, 18.4, 41); wall(-26, 4.4, -3.9, 4.4); wall(3.4, 4.4, 27.6, 4.4);
wall(-26, 4.4, -26, -58.6, 1.7, 2, .5); wall(27.6, 4.4, 27.6, -58.6, 1.7, 2, .5); wall(-26, -58.6, 27.6, -58.6, 1.7, 2, .5);

// Stone paths on the axis, lotus pond, lamps and old ginkgos.
for (const [x, z0, z1, w] of [[-1.8, 43.8, 53, 1.3], [-.25, 29.3, 38.8, 1.6], [2.1, -40.5, 2, 1.4]]) {
  const n = Math.max(2, Math.round((z1 - z0) / 2.2)), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + i * d + .03, c = a + d - .06, y = z => Math.max(ground(x - w, z), ground(x + w, z), ground(x, z)) + .05; addQuad(b, [x - w, y(c), c], [x + w, y(c), c], [x + w, y(a), a], [x - w, y(a), a], jitter(b, stone, .1)); }
}
{
  const x0 = 21.6, x1 = 26.4, z0 = -46.6, z1 = -39, y = ground(24, -46.6) + .1, t = .42;
  for (const [a, c, d, e] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) addBox(b, a, c, low(x0, x1, z0, z1), y, d, e, jitter(b, stone, .08));
  addQuad(b, [x0 + t, y - .2, z1 - t], [x1 - t, y - .2, z1 - t], [x1 - t, y - .2, z0 + t], [x0 + t, y - .2, z0 + t], 0x46594f);
  for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: 22.6 + b.rng() * 2.8, cz: -45.4 + b.rng() * 5.2, y0: y - .2, y1: y - .17, r0: .36, r1: .33, sides: 6, hex: jitter(b, 0x5d7348, .1) });
}
for (const x of [-5.6, 5.1]) { const z = 24.4, y = 3.13; addBox(b, x - .3, x + .3, y, y + .2, z - .3, z + .3, 0x9b9588); addBox(b, x - .14, x + .14, y + .2, y + 1, z - .14, z + .14, 0x9b9588); addBox(b, x - .22, x + .22, y + 1, y + 1.36, z - .22, z + .22, 0xe8d3a0, GLOW); addBox(b, x - .42, x + .42, y + 1.36, y + 1.52, z - .42, z + .42, 0x8f897c); }
// The old ginkgo at (-9, -36.4) is one of the game's own trees (meta treePts), so it changes with the season.
await finishModel(b, id, { quantum: .002 });
