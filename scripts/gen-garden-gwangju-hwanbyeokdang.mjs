// Hwanbyeokdang, the hillside pavilion Kim Yun-je (1501 to 1572) kept above the
// Changgye stream. 3 by 2 bays under a hipped-gable roof: the two left bays hold
// a heated room behind a front veranda, the right bay is an open timber floor.
// Place, bearing and size follow the OpenStreetMap outline. Terraces, pond,
// walls, shrubs, heights and joinery are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1545), id = 'garden-gwangju-hwanbyeokdang';
const wood = 0x7a5b43, dark = 0x483729, board = 0x8a6a4c, plaster = 0xd9d0bc, stone = 0x8c867b, clay = 0xa39577;

// Ground from public elevation tiles in the model frame, on a 4 m grid (x -16 to 16, z -20 to 20); the pivot is y 3.2.
const DEM = `5.88 5.18 4.47 3.76 3.06 2.38 1.7 0.98 0.26
5.1 4.4 3.69 3.02 2.42 1.79 1.15 0.54 -0.15
4.32 3.61 2.96 2.36 1.76 1.2 0.63 0.02 -0.49
3.54 2.9 2.29 1.69 1.15 0.62 0.08 -0.36 -0.86
2.83 2.23 1.63 1.09 0.56 0.04 -0.35 -0.74 -1.2
2.19 1.57 1.04 0.5 0 -0.39 -0.78 -1.16 -1.51
1.6 1 0.45 -0.04 -0.43 -0.82 -1.19 -1.55 -1.9
1.05 0.45 -0.08 -0.47 -0.86 -1.23 -1.58 -1.94 -2.4
0.48 -0.06 -0.49 -0.9 -1.27 -1.62 -1.98 -2.44 -2.94
-0.04 -0.5 -0.94 -1.3 -1.66 -2.01 -2.46 -2.94 -3.45
-0.52 -0.98 -1.34 -1.69 -2.05 -2.45 -2.9 -3.4 -3.94`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(8-.001, (x + 16) / 4)), q = Math.max(0, Math.min(10-.001, (z + 20) / 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 9 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v + 3.2;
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

// Field-stone terrace: uneven stones in rough courses over a dark core.
function fieldWall(f, u0, u1, y0, y1, hex = stone) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5));
  const rows = Math.max(1, Math.round((y1 - y0) / .36)), h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) for (let u = u0; u < u1 - .1;) {
    const w = Math.min(u1 - u, .38 + b.rng() * .5), e = u1 - u - w < .25 ? u1 - u : w, a = u + .02, c = u + e - .02, y = y0 + r * h + .015, t = y + h - .03, k = .03 + b.rng() * .05, d = .04 + b.rng() * .05, hue = jitter(b, hex, .2);
    addQuad(b, f(a + k, y, d), f(c - .01, y + k * .5, d), f(c - k, t, d), f(a, t - k * .6, d), hue); addQuad(b, f(a, t - k * .6, d), f(c - k, t, d), f(c - k, t, 0), f(a, t - k * .6, 0), shade(hex, 1.1)); u += e;
  }
}
function terrace(x0, x1, z0, z1, y1, y0) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, U = (x1 - x0) / 2, W = (z1 - z0) / 2;
  fieldWall(wallFrame('front', W, cx, cz), -U, U, y0, y1); fieldWall(wallFrame('left', U, cx, cz), -W, W, y0, y1); fieldWall(wallFrame('right', U, cx, cz), -W, W, y0, y1); panel(b, wallFrame('back', W, cx, cz), -U, U, y0, y1, 0, stone);
  addQuad(b, [x0, y1 - .01, z1], [x1, y1 - .01, z1], [x1, y1 - .01, z0], [x0, y1 - .01, z0], 0x8d806a);
  for (let x = x0; x < x1 - .1;) { const w = Math.min(x1 - x, .7 + b.rng() * .6); addBox(b, x + .015, x + w - .015, y1 - .16, y1 + .03, z1 - .42, z1 + .1, jitter(b, 0x989286, .13)); x += w; }
}
// Rough steps through a terrace wall.
function stair(x, w, z, y1) {
  const g = ground(x, z + 1.6), n = Math.max(2, Math.round((y1 - g) / .21));
  for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * (y1 - g) / (n + 1), j = (b.rng() - .5) * .3, hex = jitter(b, 0x989286, .12); addBox(b, x - w / 2, x + j, 0, y, z + i * .34, z + (i + 1) * .34, hex); addBox(b, x + j + .02, x + w / 2, 0, y - .015, z + i * .34, z + (i + 1) * .34, jitter(b, 0x989286, .12)); }
}
const T = 4.25, cz = -4;
terrace(-7.4, 7, -8.2, 1.6, T, 0);
terrace(-3.4, 9.6, 1.6, 5.4, 2.95, 0);
stair(.6, 1.9, 1.72, T); stair(2.2, 2, 5.52, 2.95);

// The pavilion.
{
  const U = 3.55, W = 2.2, F = T + .3, L = F + .55, H = L + 2.35, xs = [-U, -1.18, 1.18, U], back = .85, D = W - back;
  stoneBase(b, -U - .65, U + .65, T - .1, F, cz - W - .6, cz + W + .65, { course: .3, block: .9, hex: 0x969084, cap: .12, lip: .02 });
  const cols = [...xs.flatMap(x => [[x, -W], [x, W]]), [-U, back], [1.18, back], [U, 0], [-1.18, back]];
  for (const [x, z] of cols) {
    addPolyFrustum(b, { cx: x, cz: cz + z, y0: F - .03, y1: F + .24, r0: .3, r1: .23, sides: 7, hex: jitter(b, 0x8d8779, .1) });
    addPolyFrustum(b, { cx: x, cz: cz + z, y0: F + .22, y1: H, r0: .145, r1: .13, sides: 10, hex: jitter(b, wood, .06), capTop: false });
  }
  // Timber floor: long boards between cross beams, dark under-floor behind.
  const deck = (x0, x1, z0, z1) => { const n = Math.round((x1 - x0) / .3); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; addQuad(b, [a + .008, L, cz + z1], [c - .008, L, cz + z1], [c - .008, L, cz + z0], [a + .008, L, cz + z0], jitter(b, board, .1)); } addQuad(b, [x0, L - .012, cz + z1], [x1, L - .012, cz + z1], [x1, L - .012, cz + z0], [x0, L - .012, cz + z0], dark); };
  deck(-U, U, back, W + .12); deck(1.18, U + .12, -W, back);
  for (const [side, d, a, c] of [['front', W, -U, U], ['right', U, -W, W], ['left', U, back, W], ['back', W, -U, -1.18]]) {
    const f = wallFrame(side, d, 0, cz);
    bar(b, f, a - .12, c + .12, L - .2, L + .01, -.05, .13, wood); panel(b, f, a, c, F, L - .2, -.35, 0x3a3029);
  }
  // Room: three solid sides, lattice doors to the veranda and to the open floor.
  const RX = [-U, 1.18], front = wallFrame('front', back, 0, cz), side = wallFrame('right', 1.18, 0, cz), rear = wallFrame('back', W, 0, cz), left = wallFrame('left', U, 0, cz);
  panel(b, front, ...RX, L, H, 0, plaster); panel(b, side, -back, W, L, H, 0, plaster); panel(b, rear, -1.18, U, F, H, 0, plaster); panel(b, left, -W, back, F, H, 0, plaster);
  for (const [a, c] of [[-U, -1.18], [-1.18, 1.18]]) { const m = (a + c) / 2; paper(front, m - .82, m + .82, L + .16, H - .52, 2, 4, 9); rail(front, a, c, L, L + .1, .07); }
  paper(side, -.85 + .75, .75 + .75, L + .16, H - .52, 2, 4, 9);
  for (const [f, a, c] of [[rear, -1.18, 1.18], [rear, 1.18, U], [left, -W, back]]) { const m = (a + c) / 2; panel(b, f, a + .14, c - .14, F + .02, L + .05, .015, clay); for (let i = 0; i < 5; i++) panel(b, f, a + .2 + i * (c - a - .4) / 5, a + .14 + (i + .9) * (c - a - .4) / 5, F + .1 + (i % 2) * .06, L - .06 - (i % 3) * .05, .03, jitter(b, stone, .14)); rail(f, a, c, L + .05, L + .17, .07); rail(f, a, c, L + 1.42, L + 1.53, .06); }
  paper(rear, -.42, .42, L + .5, L + 1.34, 1, 5, 6); paper(left, -1.1, -.26, L + .5, L + 1.34, 1, 5, 6);
  // Open floor: boards at the back and a lifted lattice leaf over the front.
  boards(rear, -U + .16, -1.34, L + .1, H - .42, 3, 3); boards((u, y, d) => rear(-u, y, -d), 1.34, U - .16, L + .1, H - .42, 3, 3); rail(rear, -U, -1.18, H - .42, H - .24, .06);
  // Wall plates, plain brackets, a boarded ceiling and hung poem boards.
  for (const [s, d, l] of [['front', W, U], ['back', W, U], ['left', U, W], ['right', U, W]]) { const f = wallFrame(s, d, 0, cz); bar(b, f, -l - .3, l + .3, H - .26, H, -.1, .1, wood); bar(b, f, -l - .4, l + .4, H + .04, H + .22, -.12, .12, wood); }
  for (const x of xs) for (const s of ['front', 'back']) { const f = wallFrame(s, W, 0, cz); bar(b, f, x - .07, x + .07, H - .2, H + .06, 0, .34, dark); }
  bar(b, front, ...RX, H - .3, H, -.05, .08, wood);
  addQuad(b, [-U, H + .02, cz - W], [U, H + .02, cz - W], [U, H + .02, cz + W], [-U, H + .02, cz + W], 0x6b513c);
  for (let i = 0; i < 9; i++) { const x = -U + .3 + i * (2 * U - .6) / 8; addBox(b, x - .05, x + .05, H - .09, H + .02, cz - W, cz + W, wood, 0, { bottom: true }); }
  const f = wallFrame('front', W, 0, cz); bar(b, f, -.78, .78, H - .74, H - .22, .1, .17, 0x352b23); panel(b, f, -.7, .7, H - .67, H - .29, .18, 0xb9ab90); signText(b, f, '환벽당', 0, H - .62, .28, { d: .19, w: .075, hex: 0x2f2a25, gap: .3 });
  for (const [u, w] of [[-2.4, .5], [2.35, .55]]) { bar(b, front, u - w, u + w, H - .27, H + .01, .1, .15, dark); panel(b, front, u - w + .04, u + w - .04, H - .23, H - .03, .16, 0xa89878); }
  // Stepping stones up to the floor.
  for (const x of [-2.36, 0, 2.36]) { addBox(b, x - .62, x + .62, F - .02, F + .25, cz + W + .2, cz + W + .6, jitter(b, 0x989286, .08)); }
  roof({ cx: 0, cz, X: U + 1.25, Z: W + 1.25, eave: H + .1, ridge: H + 2.45, gx: 2.35, zg: 1.45, lift: .42, pitch: .36, seg: 4, inset: 1.2, r: .072, raf: .36, rh: .36, rafter: wood, tip: 0xb59a77, soffit: 0x8b7a62 });
}

// Low tile-capped wall behind the pavilion.
wall(-8.6, -9, 8.2, -9, 1.35, 3, 1.6); wall(-8.6, -9, -8.6, 0, 1.35, 3, 1.6);

// Square pond, banked up on its downhill side.
{
  const x0 = 1.2, x1 = 7.4, z0 = 8.6, z1 = 13.4, y = 2.2, t = .5, cx = (x0 + x1) / 2, c = (z0 + z1) / 2, U = (x1 - x0) / 2, W = (z1 - z0) / 2;
  for (const [s, d, l] of [['front', W, U], ['back', W, U], ['left', U, W], ['right', U, W]]) { const f = wallFrame(s, d, cx, c), g = wallFrame({ front: 'back', back: 'front', left: 'right', right: 'left' }[s], -d + t, cx, c); fieldWall(f, -l, l, .05, y - .02); panel(b, g, -l + t, l - t, y - .35, y, 0, shade(stone, .7));
    for (let u = -l; u < l - .1;) { const w = Math.min(l - u, .6 + b.rng() * .5), p = f(u + .012, 0, .05), q = f(u + w - .012, 0, -t); addBox(b, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y - .16, y + .02 + b.rng() * .03, Math.min(p[2], q[2]), Math.max(p[2], q[2]), jitter(b, 0x989286, .14)); u += w; } }
  addQuad(b, [x0 + .3, y - .2, z1 - .3], [x1 - .3, y - .2, z1 - .3], [x1 - .3, y - .2, z0 + .3], [x0 + .3, y - .2, z0 + .3], 0x3f5450);
  for (let i = 0; i < 9; i++) { const x = x0 + 1 + b.rng() * 2, z = z0 + .9 + b.rng() * 3; addPolyFrustum(b, { cx: x, cz: z, y0: y - .2, y1: y - .185, r0: .2 + b.rng() * .12, r1: .19, sides: 7, hex: jitter(b, 0x7a6e4c, .15) }); }
}
// Slab path from the lane, a name stone, evergreen camellias and bare crape myrtles.
for (let i = 0; i < 12; i++) { const z = 7.6 + i * .95, x = -.6 - i * .18 + (b.rng() - .5) * .25, y = Math.max(ground(x - .5, z), ground(x + .5, z)) + .05; addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, y - .3), y1: y, r0: .5 + b.rng() * .12, r1: .46, sides: 7, hex: jitter(b, 0x948d80, .13) }); }
{ const x = -4.6, z = 15.6, y = ground(x, z); addBox(b, x - .8, x + .8, y - .4, y + .2, z - .32, z + .32, 0x857f74); addBox(b, x - .62, x + .62, y + .18, y + 1, z - .15, z + .15, 0x9d978a); signText(b, wallFrame('front', .16, x, z), '환벽당', 0, y + .6, .34, { d: .012, w: .075, hex: 0x3b3833, gap: .14 }); }
for (const [x, z, r] of [[-7.9, 3.4, .8], [-6.9, 2.7, .65], [8.2, 3.3, .75], [6.9, 3.9, .55], [6.2, -7.4, .8], [-6.6, -7.3, .7], [8.6, 7.5, .6], [-4.4, 8.4, .6]]) {
  const y = z > 1.6 && z < 5.4 && x > -3.4 ? 2.95 : z < 1.6 ? T : ground(x, z); for (const [u, v, k] of [[0, 0, 1], [r * .75, r * .25, .68]]) addBlob(b, { x: x + u, y: y + r * k * .7, z: z + v, rx: r * k, ry: r * k * .95, rz: r * k, hex: 0x35472f, seed: Math.round(x * 31 + z * 7 + k * 10 + 400) });
}
function bare(x, z, y, h) {   // crape myrtle in winter: pale forked stems
  const hue = 0x9d8a72, go = (p, dir, len, r, n) => { const q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len]; addStrut(b, p, q, r, jitter(b, hue, .1)); if (n) for (const s of n > 1 ? [-1, .1, 1] : BOTH) { const a = b.rng() * 6.28, k = .42 + b.rng() * .25, d = [dir[0] + Math.cos(a) * k * s, dir[1] * .9 + .1, dir[2] + Math.sin(a) * k * s], l = Math.hypot(...d); go(q, d.map(v => v / l), len * .72, r * .6, n - 1); } };
  for (const s of BOTH) go([x + s * .08, y - .1, z], [s * .22, .96, s * .1], h * .36, .075, 3);
}
bare(-4.6, 3.8, ground(-4.6, 3.8), 3.4); bare(9, 10.6, ground(9, 10.6), 3.8); bare(-4.2, 11.6, ground(-4.2, 11.6), 3.2);
await finishModel(b, id, { quantum: .001 });
