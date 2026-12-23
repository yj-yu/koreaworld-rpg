// Hwangtohyeon battlefield (April 1894), Jeongeup. The walled memorial ground of the
// 1980s and the tower of October 1963 on the hill 158 m north-west of it, both laid
// out by eye from aerial photographs: a three-door gate, the axis path, a tiled hall on
// the right, a long gabled hall on the left, the broad granite terrace with two
// relief walls at the head, and the shrine Guminsa in its own court to the west.
// The tower (published: 7.5 m, base 1.2 m high and 4.64 m round, shaft 6.3 m, a stele to
// its left and a relief of the peasant army to its right, 1894.or.kr) stands on an
// eight-sided platform. Bays, heights and colours of the halls are estimated. The figures on
// the terrace are simple originals, not copies of the sculpture that stands there.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1894), id = 'ancient-jeongeup-hwangtohyeon', G = 2.18;   // ground at the pivot, over the lowest corner of the plan
const wood = 0x6b3f32, dark = 0x3f2f28, board = 0x71483a, plaster = 0xd3cab7, stone = 0x9b968b, clay = 0xa39c8e, red = 0x7a382b, green = 0x456a5a;
const granite = 0xaaa498, pale = 0xb9b4a8, cut = 0x4b4943, bronze = 0x5f5138, slab = 0x3f4143;
// Terrain of the game round the pivot, metres above it, every 6 m (x -54 to 36, z -54 to 42).
const LAND = [
  [6.2, 5.3, 4.7, 4.3, 4.3, 4.1, 3.8, 3.5, 3.3, 3.4, 3.3, 3, 2.6, 2.1, 1.8, 1.6], [5, 4.3, 3.7, 3.3, 3.3, 3.2, 3, 2.8, 2.7, 2.7, 2.6, 2.2, 1.8, 1.6, 1.4, 1.3],
  [4, 3.5, 2.8, 2.5, 2.5, 2.5, 2.4, 2.3, 2.2, 2.1, 1.9, 1.4, 1, .9, .8, .9], [3.6, 2.9, 2.4, 2, 2, 2.1, 2.1, 2, 1.8, 1.6, 1.3, .8, .4, .3, .3, .4],
  [3.4, 2.7, 2.2, 1.9, 1.9, 2, 2, 1.8, 1.6, 1.3, 1, .6, .2, -0, -.1, .1], [3.2, 2.6, 2.1, 1.9, 1.9, 2, 1.9, 1.7, 1.4, 1, .7, .3, 0, -.2, -.3, -.1],
  [3.1, 2.3, 1.9, 1.8, 1.9, 1.9, 1.8, 1.5, 1.1, .7, .4, .1, -.1, -.2, -.2, -.1], [2.8, 2.1, 1.8, 1.8, 1.9, 1.8, 1.5, 1.2, .8, .5, .1, -0, -.1, -.1, -.1, 0],
  [2.6, 2.1, 1.9, 1.9, 1.8, 1.6, 1.2, .9, .5, .2, -0, -.1, -.1, -.1, -.1, 0], [2.6, 2.1, 1.9, 1.8, 1.7, 1.4, 1, .6, .3, 0, -.1, -0, -.1, -.2, -.3, -.2],
  [2.5, 2.1, 1.8, 1.6, 1.4, 1.1, .6, .3, 0, -.1, -0, 0, -.1, -.4, -.7, -.6], [2.6, 2.1, 1.7, 1.3, 1, .7, .4, .1, -.1, -.2, -.1, -.1, -.2, -.6, -.9, -.9],
  [2.7, 2.2, 1.6, 1.2, .7, .4, .2, -.1, -.3, -.4, -.4, -.4, -.5, -.9, -1.2, -1.1], [2.9, 2.3, 1.7, 1.1, .6, .2, -0, -.3, -.6, -.8, -.9, -.9, -1, -1.2, -1.4, -1.4],
  [3, 2.4, 1.7, .9, .4, 0, -.3, -.6, -1, -1.3, -1.5, -1.5, -1.5, -1.6, -1.8, -1.8], [3, 2.4, 1.5, .7, .1, -.3, -.6, -.9, -1.2, -1.6, -1.9, -1.9, -1.9, -1.9, -2, -2],
  [3, 2.2, 1.3, .4, -.1, -.6, -.8, -1.1, -1.4, -1.7, -2, -2.1, -2.1, -2, -2.2, -2.2],
];
const ground = (x, z) => {
  const u = Math.max(0, Math.min(14.999, (x + 54) / 6)), v = Math.max(0, Math.min(15.999, (z + 54) / 6)), i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k;
  return G + (LAND[k][i] * (1 - f) + LAND[k][i + 1] * f) * (1 - g) + (LAND[k + 1][i] * (1 - f) + LAND[k + 1][i + 1] * f) * g;
};
const low = (x0, x1, z0, z1) => Math.max(0, Math.min(ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1)) - .45);

// Flat timbers on a wall: only the faces that show.
function rail(f, u0, u1, y0, y1, d, hex = wood) { panel(b, f, u0, u1, y0, y1, d, hex); if (d > .05) addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), hex); if (d > .1) addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, .8)); }
function post(f, u, y0, y1, d, w = .1) { panel(b, f, u - w, u + w, y0, y1, d, wood); if (d > .08) addQuad(b, f(u - w, y0, 0), f(u - w, y0, d), f(u - w, y1, d), f(u - w, y1, 0), wood); if (d > .08) addQuad(b, f(u + w, y0, d), f(u + w, y0, 0), f(u + w, y1, 0), f(u + w, y1, d), wood); }
// Board doors: planks between two ledges.
function boards(f, u0, u1, y0, y1, leaves = 2, n = 2) {
  const w = (u1 - u0) / leaves;
  panel(b, f, u0, u1, y0, y1, .012, dark);
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .02, s = (w - .04) / n;
    for (let k = 0; k < n; k++) panel(b, f, a + k * s + .008, a + (k + 1) * s - .008, y0 + .03, y1 - .03, .028, jitter(b, board, .12));
    for (const y of [.5]) panel(b, f, a, a + w - .04, y0 + (y1 - y0) * y - .04, y0 + (y1 - y0) * y + .04, .045, wood);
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
        if (i % 2 === 0) { const e = Math.min(len, u1 + w), t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      if (light) continue;
      const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse);
    }
  };
  // Fascia, boarded soffit and rafters.
  const under = (len, edge) => {
    const n = light ? 2 : len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, dark); addQuad(b, up(p, -.13), up(edge(u0, inset), -.27), up(edge(u1, inset), -.27), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), p = up(edge(u, .1), -.13), q = up(edge(u, inset), -.27), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k, y) => [o[0] + a[0] * k, o[1] - y, o[2] + a[2] * k];
      addQuad(b, v(p, -1.3, 0), v(q, -1.3, 0), v(q, 0, .14), v(p, 0, .14), rafter); addQuad(b, v(q, 1.3, 0), v(p, 1.3, 0), v(p, 0, .14), v(q, 0, .14), rafter); addTri(b, v(p, -1.3, 0), v(p, 0, .14), v(p, 1.3, 0), tip);
    }
  };
  // Ridges: tiles on a lime joint, with a raised end.
  const course = (v, w, h, end = 0) => {
    const d = Math.hypot(v[1][0] - v[0][0], v[1][2] - v[0][2]) || 1, nx = -(v[1][2] - v[0][2]) / d * w / 2, nz = (v[1][0] - v[0][0]) / d * w / 2, c = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of w > .28 ? [[-.1, h * .35, 1, 1, HUE.lime], [h * .35, h, 1.15, 0, HUE.ridge]] : [[-.1, h, 1.1, .1, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), HUE.lime); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), HUE.lime);
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(light ? 2 : 4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(light ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(light ? 1 : 2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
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
  if (base) { const p = rot ? W : U, q = rot ? U : W, m = .55; stoneBase(b, cx - p - m, cx + p + m, low(cx - ex, cx + ex, cz - ez, cz + ez), F, cz - q - m, cz + q + m, { course: .8, block: block * 1.25, hex: stone, cap: .13, lip: .03 }); }
  const line = F + raise;
  const wall = (side, dist, half, spec, set) => {
    if (!spec) return;
    const f = frame(side, dist - set), n = spec.length, w = 2 * half / n, on = i => -half + i * w;
    for (let i = 0; i < n; i++) {
      const c = spec[i], a = on(i) + .1, e = on(i + 1) - .1, m = (a + e) / 2;
      if (c === '-') continue;
      if (c === 'O') {   // open hall, looked through from yard to yard
        const D = 2 * (side === 'front' || !front.includes('O') ? W : 0) - set, q = (u, s, y0, y1) => addQuad(b, ...(s > 0 ? [f(u, y0, 0), f(u, y0, -D), f(u, y1, -D), f(u, y1, 0)] : [f(u, y0, -D), f(u, y0, 0), f(u, y1, 0), f(u, y1, -D)]), plaster);
        if (D > 0) {
          for (let k = 0; k < 3; k++) addQuad(b, f(on(i) + k * w / 3 + .02, line, 0), f(on(i) + (k + 1) * w / 3 - .02, line, 0), f(on(i) + (k + 1) * w / 3 - .02, line, -D), f(on(i) + k * w / 3 + .02, line, -D), jitter(b, board, .1));
          addQuad(b, f(on(i), H + .25, -D), f(on(i + 1), H + .25, -D), f(on(i + 1), H + .25, 0), f(on(i), H + .25, 0), 0x5a4030);
          bar(b, (u, y, d) => f(u, y, d - D * .36), on(i), on(i + 1), H - .28, H, -.1, .1, wood);
          if (spec[i - 1] !== 'O') q(on(i), 1, line, H + .25); if (spec[i + 1] !== 'O') q(on(i + 1), -1, line, H + .25);
        }
        if (side === 'back' && D > 0) { panel(b, f, on(i), on(i + 1), line, H + .25, -D + .02, plaster); boards((u, y, d) => f(u, y, d - D + .03), on(i) + .3, on(i + 1) - .3, line + .1, H - .5, 4, 1); }
        panel(b, f, on(i), on(i + 1), F, line, -.02, dark); bar(b, f, on(i), on(i + 1), line - .16, line, -.02, .05, wood);
        continue;
      }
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
      if (c === 'd') { paper(f, m - .62, m + .62, line + .12, H - .5, 2, 2, 4); panel(b, f, a, e, F, line - .04, .014, clay); }
      if (c === 's') { paper(f, m - .32, m + .32, line + .45, H - .62, 1, 2, 4); panel(b, f, a, e, F, line - .04, .014, clay); rail(f, a, e, line + .18, line + .3, .05); }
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
    panel(b, f, -.09, .09, H, top, .05, wood); panel(b, f, -W * .55, W * .55, H + (top - H) * .42, H + (top - H) * .42 + .12, .06, wood);
  }
  return { F, H, U, W, line, frame, ridge };
}

// Tile-capped stone and clay walls that step down the slope.
function wall(x0, z0, x1, z1, h = 1.7, rows = 4, stones = 1) {
  const D = Math.hypot(x1 - x0, z1 - z0), ex = (x1 - x0) / D, ez = (z1 - z0) / D;
  x0 -= ex * .2; z0 -= ez * .2; x1 += ex * .2; z1 += ez * .2;   // run each end into the corner it meets
  const len = D + .4, at = t => ground(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
  let climb = 0; for (let i = 0; i < 6; i++) climb += Math.abs(at((i + 1) / 6) - at(i / 6));
  const n = Math.max(1, Math.round(len / 14), Math.ceil(climb / 1.05)), L = len / n / 2 + .02;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t, g = [at(i / n), at(t), at((i + 1) / n)], top = Math.max(...g) + h, lo = Math.max(0, Math.min(...g) - .3);
    const face = (s, d) => (u, y, e = 0) => [cx + s * (ex * u - ez * (d + e)), y, cz + s * (ez * u + ex * (d + e))], cap = (s, d) => (u, y, e = 0) => [cx + s * (ex * (d + e) + ez * u), y, cz + s * (ez * (d + e) - ex * u)];
    for (const s of BOTH) {
      const f = face(s, .22), q = face(s, 0); panel(b, f, -L, L, lo, top, 0, clay);
      // Field stones set in clay, denser where people walk up to the wall.
      const n3 = Math.round(L * 2 * stones), t = (top - lo > h + .6 ? h + .3 : h) / rows; for (let r = 0; r < rows; r++) for (let k = 0; k < n3; k++) { const c = 2 * L / n3, m = Math.min(.5, c * (.3 + b.rng() * .16)), u = Math.max(m - L + .02, Math.min(L - m - .02, -L + (k + .5 + (r % 2 ? .25 : -.25)) * c)), y = top - .1 - (r + 1) * t + b.rng() * .06, e = t * (.66 + b.rng() * .2), v = () => (b.rng() - .5) * .12, g = () => .72 + b.rng() * .3; addQuad(b, f(u - m * g(), y, .014), f(u + m * g(), y + v() * .4, .014), f(u + m * g(), y + e, .014), f(u - m * g(), y + e + v() * .4, .014), jitter(b, 0x857d70, .18)); }
      addQuad(b, f(-L, top - .04, .22), f(L, top - .04, .22), f(L, top + .22, -.12), f(-L, top + .22, -.12), jitter(b, HUE.tile, .1));
      panel(b, cap(s, L), -.22, .22, Math.max(lo, top - 1), top + .1, 0, clay);
      addQuad(b, q(-L, top + .16, .13), q(L, top + .16, .13), q(L, top + .38, .03), q(-L, top + .38, .03), HUE.ridge);
    }
  }
}

// Three-door gate. The middle leaves stand open so people can walk through.
function gateHall(cx, cz, X, Z, F, P, tall = 0, taegeuk = false) {
  // Painted taegeuk on the closed leaves: a red and a blue half with two round lobes.
  const disc = (f, u, y, r) => { for (const [cu, q, n, hex, a0, a1, d] of [[0, r, 6, 0x8f3a2c, 0, Math.PI, .05], [0, r, 6, 0x2f4b6e, Math.PI, 2 * Math.PI, .05], [-r / 2, r / 2, 5, 0x2f4b6e, 0, Math.PI, .058], [r / 2, r / 2, 5, 0x8f3a2c, Math.PI, 2 * Math.PI, .058]]) for (let i = 0; i < n; i++) { const p = k => { const a = a0 + (a1 - a0) * k / n; return f(u + cu + Math.cos(a) * q, y + Math.sin(a) * q, d); }; addTri(b, f(u + cu, y, d), p(i), p(i + 1), hex); } };
  const U = X - .75, D = Z - .95, m = U * .4, H = F + P;
  stoneBase(b, cx - U - .45, cx + U + .45, low(cx - U, cx + U, cz - 2, cz + 2), F, cz - D - .5, cz + D + .5, { course: .35, block: 1.6, hex: stone, cap: .13, lip: .03 });
  for (const s of ['front', 'back']) {
    const f = wallFrame(s, D, cx, cz), q = wallFrame(s, .04, cx, cz);
    for (const [a, c, up] of [[-U, -m, 0], [-m, m, tall], [m, U, 0]]) {
      if (a !== -m) { boards(q, a + .16, c - .16, F + .16, H + up - .5, 2, 2); if (taegeuk && s === 'front') disc(q, (a + c) / 2, F + P * .45, .34); rail(q, a, c, F, F + .16, .1); }
      panel(b, q, a, c, H + up - .5, H + up + .5, 0, plaster); rail(q, a, c, H + up - .56, H + up - .42, .08); rail(f, a, c, H + up - .26, H + up, .1, green);
    }
    for (const u of [-U, -m, m, U]) { const up = Math.abs(u) === m ? tall : 0; addPolyFrustum(b, { cx: s === 'front' ? cx + u : cx - u, cz: cz + (s === 'front' ? D : -D), y0: F, y1: H + up, r0: .15, r1: .13, sides: 6, hex: red, capTop: false }); post(q, u, F, H + up, .1, .14); }
    const z = cz + (s === 'front' ? 1 : -1) * (D + .56), g = ground(cx, z + (s === 'front' ? .6 : -.6)), n = Math.max(1, Math.round((F - g) / .24));
    if (F - g > .12) steps(b, { u: cx, w: 2 * U, edge: z, dir: s === 'front' ? 'z+' : 'z-', y0: g, y1: F, n, base: g - .5, tread: .32, cheek: false, hex: stone });
  }
  for (const s of BOTH) for (const side of ['left', 'right']) boards(wallFrame(side, .035, cx + s * (m - .2), cz - D * .5 - .1), -D * .5, D * .5, F + .05, H + tall - .5, 1, 3);
  const r = 1.3 * Z / 2, o = { cz, Z, hip: false, pitch: 1.2, lift: .2, inset: 1.05, rh: .32, raf: 0, seg: 1, rafter: green };
  if (!tall) return roof({ ...o, cx, X, eave: H - .1, ridge: H - .1 + r });
  for (const s of BOTH) roof({ ...o, cx: cx + s * (X + m - .1) / 2, X: (X - m + .1) / 2, eave: H - .1, ridge: H - .1 + r, lift: .1 });
  roof({ ...o, cx, X: m + .75, eave: H + tall - .1, ridge: H + tall - .1 + r });
}

// Daeseongjeon: a gabled shrine three bays wide on a coursed granite base.
// U, W: half size at the columns; X, Z: half size at the eaves; deep: bays
// in depth; porch: depth of the open front bay, 0 for doors on the front line.
function shrine({ cx, cz, U, W, X, Z, F, P, R, deep, porch, stairs, name = '우동사', seg = 3, raf = .95 }) {
  const H = F + P, xs = [-U, -U * .35, U * .35, U], zs = Array.from({ length: deep + 1 }, (_, i) => mix(-W, W, i / deep)), edge = cz + W + 1.25;
  stoneBase(b, cx - U - 1.15, cx + U + 1.15, low(cx - U, cx + U, cz - W, edge), F, cz - W - 1, edge, { course: .55, block: 2, hex: 0x9b9588, cap: .2 });
  for (const [u, w] of stairs) { const g = ground(cx + u, edge + 1.2), n = Math.round((F - g) / .28); steps(b, { u: cx + u, w, edge: edge + .06, y0: g, y1: F, n, base: g - .5, tread: .36, cheek: false, hex: stone }); }
  const col = (x, z, near) => {
    addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .22, r0: .44, r1: .34, sides: near ? 6 : 4, hex: 0xa8a294 });
    for (const [y0, y1, r0, r1] of [[.2, P, .27, .21]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + y0, y1: F + y1, r0, r1, sides: near ? 8 : 4, hex: red, capTop: false });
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
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const w = (c - a) / 4, u = a + (i + .5) * w; if (r < 2) panel(b, f, u - w * .42, u + w * .42, F + .1 + r * .31, F + .36 + r * .31, .03, jitter(b, 0x8d8779, .14)); }
    for (const y of [1.08, 2.3]) rail(f, a, c, F + y, F + y + .16, .07, red);
    // Gable: plaster and tie beams, then hanging wind boards at the verge.
    const top = H + .5 + R - .3, at = u => top - (top - H - .75) * Math.abs(u) / W;
    for (const e of BOTH) addQuad(b, ...(e > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), shade(plaster, .95));
    for (const [y, w] of [[.9, .72]]) rail(f, -W * w, W * w, H + y, H + y + .2, .09, green);
    const g = wallFrame(s, X - .28, cx, cz), n = 6, hw = W * 1.02;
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
    if (near) for (let i = 0; i < 3; i++) for (const s of BOTH) for (const [k, hex] of [[.42, 0xa98a55]]) { const u = (xs[i] + xs[i + 1]) / 2 + s * ((xs[i + 1] - xs[i]) / 2 - k); panel(b, f, u - .045, u + .045, H - .35, H - .07, .138, hex); }
    for (const u of xs) for (const [y, d, w] of near ? [[-.22, .55, 0], [.1, .85, .42], [.38, .62, .6]] : [[.1, .8, .5]]) {
      bar(b, f, u - .085, u + .085, H + y, H + y + .22, .02, d, green); addTri(b, f(u - .085, H + y, d), f(u + .085, H + y, d), f(u, H + y + .2, d + .3), 0xa98a55);
      if (w) bar(b, f, u - w, u + w, H + y + .17, H + y + .29, .02, .15, red);
    }
    bar(b, f, -U - 1, U + 1, H + .52, H + .7, .5, .68, green);
    if (near) for (let i = 0; i < 3; i++) for (const k of [-.25, .25]) { const u = (xs[i] + xs[i + 1]) / 2 + k * (xs[i + 1] - xs[i]); panel(b, f, u - .26, u + .26, H + .14, H + .48, .02, green); panel(b, f, u - .13, u + .13, H + .2, H + .42, .035, 0xa98a55); }
  }
  roof({ cx, cz, X, Z, eave: H + .42, ridge: H + .42 + R, hip: false, lift: .42, pitch: 1.2, seg, inset: Z - W + .1, r: .1, raf, rh: .52, rafter: green, tip: 0xb79a6a, soffit: 0x5c3429 });
  const n = wallFrame('front', W, cx, cz); addQuad(b, n(-1.05, H - .02, .72), n(1.05, H - .02, .72), n(1.05, H + .68, .95), n(-1.05, H + .68, .95), 0x2f2a26); addQuad(b, n(-.92, H + .08, .775), n(.92, H + .08, .775), n(.92, H + .58, .94), n(-.92, H + .58, .94), 0x4d5a54);
  signText(b, (u, y, d) => n(u, y, .775 + (y - H - .08) * .33 + d), name, 0, H + .16, .34, { d: .02, hex: 0xc9b98c, gap: .3 });
}

function path(x, z0, z1, w) {
  const n = Math.max(2, Math.round((z1 - z0) / 1.5)), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + i * d + .03, c = a + d - .06, y = z => Math.max(ground(x - w, z), ground(x + w, z), ground(x, z)) + .05; for (const s of BOTH) addQuad(b, [s > 0 ? x + .02 : x - w, y(c), c], [s > 0 ? x + w : x - .02, y(c), c], [s > 0 ? x + w : x - .02, y(a), a], [s > 0 ? x + .02 : x - w, y(a), a], jitter(b, stone, .1)); }
}

// Granite walk that follows the ground.
function way(x0, z0, x1, z1, w) {
  const D = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(D / 4)), ex = (x1 - x0) / D, ez = (z1 - z0) / D;
  const at = (t, k) => { const x = x0 + ex * t - ez * k, z = z0 + ez * t + ex * k; return [x, Math.max(ground(x, z), ground(x + ez * k, z - ex * k)) + .09, z]; };
  for (let i = 0; i < n; i++) { const a = i * D / n + .02, c = (i + 1) * D / n - .02; addQuad(b, at(a, w / 2), at(c, w / 2), at(c, -w / 2), at(a, -w / 2), jitter(b, 0xa9a18f, .06)); }
}

// Three-door gate in the front wall, the axis path and its branches.
gateHall(-1.8, 31.2, 5.2, 2.7, ground(-1.8, 29) + .3, 2.7, 0, true);
way(-1.9, 27.8, -1.9, -7.3, 2.6); way(-40, -8.9, 15.5, -8.9, 3); way(-3.2, 10.2, -15, 10.2, 2.2); way(-16.8, 2.4, -16.8, 21.6, 3.6); way(9, 11.4, 25.8, 11.4, 4.6); way(-1.9, 34.2, -1.9, 39, 4);
// Hall on the right: seven bays under a hipped-gable roof, facing the gate.
{
  const cx = 17.6, cz = .9, F = G + .75;
  range({ cx, cz, X: 10, Z: 6.4, F, P: 3.1, R: 3.5, front: 'dddBddd', back: 'wwswsww', left: 'wsw', right: 'wsw', over: 1.8, end: 1.7, gx: 6.4, lift: .55, raise: .3, raf: 0, pitch: 1.6, seg: 2, block: 3 });
  const f = wallFrame('front', 4.6, cx, cz), y = F + 2.5; bar(b, f, -1.15, 1.15, y, y + .7, .1, .18, dark); signText(b, f, '제민당', 0, y + .16, .4, { d: .2, hex: 0xd6ccb2, gap: .28 });
  const g = ground(cx, cz + 6); steps(b, { u: cx, w: 4, edge: cz + 5.2, y0: g, y1: F, n: 3, base: g - .3, tread: .34, cheek: false, hex: stone });
}
// Hall on the left: long and gabled, turned to the axis path.
range({ cx: -25, cz: 11.4, rot: 1, X: 9.3, Z: 6, F: G + 1.45, P: 3, R: 3.1, hip: false, front: 'ddBBdd', back: 'wswwsw', left: 'www', right: 'www', over: 1.5, end: 1, lift: .4, raise: .3, raf: 0, pitch: 1.4, seg: 2, block: 3, light: true });
{ const g = ground(-19, 11.4); steps(b, { u: 11.4, w: 5.5, edge: -19.9, y0: g, y1: G + 1.45, n: 4, base: g - .3, tread: .32, dir: 'x+', cheek: false, hex: stone }); }
// Shrine court to the west: inner gate and Guminsa.
gateHall(-38.6, -17, 3.7, 1.9, G + 2.15, 2.5, .35);
shrine({ cx: -37.8, cz: -38.6, U: 5.4, W: 3, X: 7, Z: 4.8, F: G + 3.1, P: 3, R: 2.9, deep: 2, porch: 1.4, stairs: [[-2.6, 1.6], [2.6, 1.6]], name: '구민사', seg: 2, raf: 0 });
way(-38.4, -32, -38.6, -19.4, 2.4);

// Memorial terrace: a broad granite floor, a dark stone bed that widens to the
// back, and two relief walls.
const deck = x => G + 2.3 - .032 * (x + 20);
{
  const x0 = -20, x1 = 15.6, z0 = -35.2, z1 = -16.2, n = 9, m = 4, at = (i, k, d = 0) => { const x = x0 + (x1 - x0) * i / n; return [x, deck(x) + d, z0 + (z1 - z0) * k / m]; }, up = (p, d) => [p[0], p[1] + d, p[2]], foot = p => [p[0], Math.max(0, Math.min(deck(p[0]) - .3, ground(p[0], p[2]) - .5)), p[2]];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) addQuad(b, at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), jitter(b, 0xb3b0a5, .05));
    for (const [p, q] of [[at(i, m), at(i + 1, m)], [at(i + 1, 0), at(i, 0)]]) { addQuad(b, foot(p), foot(q), up(q, -.2), up(p, -.2), jitter(b, stone, .08)); addQuad(b, up(p, -.2), up(q, -.2), q, p, pale); }
  }
  for (const [p, q] of [[at(0, 0), at(0, m)], [at(n, m), at(n, 0)]]) { addQuad(b, foot(p), foot(q), up(q, -.2), up(p, -.2), stone); addQuad(b, up(p, -.2), up(q, -.2), q, p, pale); }
  const bed = [[-5.4, 2.6, -34], [-4.6, 1.8, -30], [-4.4, -.2, -26], [-4.6, -.9, -22.5], [-4.8, -1.1, -18.8]];
  for (let i = 1; i < bed.length; i++) { const [a, c, z] = bed[i - 1], [d, e, w] = bed[i]; for (let k = 0; k < 4; k++) { const p = mix(a, c, k / 4), q = mix(a, c, (k + 1) / 4), r = mix(d, e, k / 4), s = mix(d, e, (k + 1) / 4); addQuad(b, [r, deck(r) + .05, w], [s, deck(s) + .05, w], [q, deck(q) + .05, z], [p, deck(p) + .05, z], jitter(b, 0x77766f, .16)); } }
  // Relief walls: stone frame, bronze field with a marching crowd.
  for (const [a, c] of [[-17.2, -5.2], [2.4, 14.4]]) {
    const cx = (a + c) / 2, L = (c - a) / 2, y = deck(c) - .1, f = wallFrame('front', .35, cx, -33.6), r = wallFrame('back', .35, cx, -33.6);
    addBox(b, a, c, y, y + 3.3, -33.95, -33.25, granite); addBox(b, a - .15, c + .15, y + 3.3, y + 3.55, -34.1, -33.1, pale); addBox(b, a - .2, c + .2, y, y + .45, -34.2, -33, pale);
    panel(b, f, -L + .4, L - .4, y + .75, y + 3, .03, 0x4f493d); for (let k = 1; k < 5; k++) panel(b, r, -L + 2 * L * k / 5 - .02, -L + 2 * L * k / 5 + .02, y + .45, y + 3.3, .015, stone);
    for (let k = 0; k < 12; k++) { const u = -L + .95 + k * (2 * L - 1.9) / 11, h = 1.35 + (k * 7 % 4) * .13, v = y + .78, t = jitter(b, 0x7b705a, .12); addQuad(b, f(u - .3, v, .07), f(u + .3, v, .07), f(u + .17, v + h, .1), f(u - .17, v + h, .1), t); addQuad(b, f(u - .1, v + h, .1), f(u + .1, v + h, .1), f(u + .1, v + h + .22, .1), f(u - .1, v + h + .22, .1), shade(t, 1.2)); addTri(b, f(u - .33, v + h + .18, .12), f(u + .33, v + h + .18, .12), f(u, v + h + .36, .14), shade(t, 1.1)); if (k % 2) addQuad(b, f(u + .2, v + .3, .13), f(u + .235, v + .3, .13), f(u + .33, v + 2, .13), f(u + .295, v + 2, .13), 0x958a70); }
  }
  // Marchers with straw hats and bamboo spears, plain shapes.
  for (const [x, z, h] of [[-1.4, -31.4, 2], [-2.9, -30.2, 1.8], [-.4, -29.2, 1.85], [-1.9, -27.8, 1.9], [-3.4, -26.8, 1.75], [-1.1, -25.6, 1.85]]) {
    const y = deck(x) + .04, t = jitter(b, 0x5d574b, .1);
    addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h * .8, r0: .4, r1: .2, sides: 5, hex: t }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .8, y1: y + h, r0: .13, r1: .12, sides: 4, hex: 0x8a7a5a, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .94, y1: y + h * 1.06, r0: .42, r1: .04, sides: 6, hex: 0x756b55 });
    addStrut(b, [x + .36, y, z + .16], [x + .3, y + h * 1.45, z + .3], .03, 0x7d745e);
  }
  for (const u of [-8.4, 6.8]) { const g = ground(u, z1 + 1.6), y = deck(u), k = Math.max(1, Math.round((y - g) / .2) - 1); steps(b, { u, w: 3.4, edge: z1 + .02, y0: g, y1: y, n: k, base: g - .3, tread: .36, cheek: false, hex: pale }); }
}

// Clay and stone walls: the main ground, then the shrine court.
wall(-38.5, 32, -7, 32, 1.7, 2, .12); wall(3.4, 32, 30.6, 32, 1.7, 2, .12); wall(30.6, 32, 30.6, -15.5, 1.7, 1, 0); wall(30.6, -15.5, 24, -15.5, 1.7, 1, 0); wall(24, -15.5, 24, -46, 1.7, 1, 0); wall(24, -46, -49.4, -47.8, 1.7, 1, 0); wall(-38.5, 32, -39.4, -6.4, 1.7, 1, 0);
wall(-25.6, -47.6, -26.4, -15.8, 1.6, 1, 0); wall(-26.4, -16.4, -35.2, -17, 1.6, 2, .2); wall(-42, -17, -49.4, -16, 1.6, 2, .2); wall(-49.4, -16, -49.4, -47.6, 1.6, 1, 0);

// The tower of 1963 on the hill, in its own frame turned to the north-east.
{
  const tx = -98, tz = -123.7, T0 = G + 20.42, a = 1.631, ca = Math.cos(a), sa = Math.sin(a), turn = p => [tx + p[0] * ca + p[2] * sa, p[1] + T0, tz - p[0] * sa + p[2] * ca], { pushTri, pushQuad } = b;
  b.pushQuad = (k, p, q, r, s, hex) => pushQuad(k, turn(p), turn(q), turn(r), turn(s), hex);
  let inner = false; b.pushTri = (k, p, q, r, hex) => inner ? pushTri(k, p, q, r, hex) : pushTri(k, turn(p), turn(q), turn(r), hex);
  const quad = b.pushQuad; b.pushQuad = (...v) => { inner = true; const r = quad(...v); inner = false; return r; };
  // Two eight-sided steps and the paved platform.
  const oct = (r, y0, y1, hex) => { for (let i = 0; i < 8; i++) { const p = k => [Math.sin((k + .5) * Math.PI / 4) * r, Math.cos((k + .5) * Math.PI / 4) * r], [x, z] = p(i), [u, w] = p(i + 1); addQuad(b, [x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z], shade(hex, .85)); addTri(b, [0, y1, 0], [x, y1, z], [u, y1, w], jitter(b, hex, .05)); } };
  oct(10.3, -1.9, .42, 0xa79f8e); oct(6.4, .4, .85, 0xb0a999);
  addBox(b, -1.6, 1.6, .85, 1.1, -1.6, 1.6, granite);
  stoneBase(b, -1, 1, 1.1, 2.05, -1, 1, { course: .5, block: 2, hex: pale, cap: .16, lip: .08 });
  const y0 = 2.05, y1 = 8.15, half = y => .58 - .17 * (y - y0) / (y1 - y0);
  for (const s of ['front', 'back', 'left', 'right']) { const f = (u, y, d) => wallFrame(s, half(y), 0, 0)(u, y, d); for (let k = 0; k < 4; k++) { const p = mix(y0, y1, k / 4), q = mix(y0, y1, (k + 1) / 4) - .012; addQuad(b, f(-half(p), p, 0), f(half(p), p, 0), f(half(q), q, 0), f(-half(q), q, 0), jitter(b, granite, .05)); } }
  addPolyFrustum(b, { cx: 0, cz: 0, y0: y1 - .02, y1: y1 + .45, r0: .58, r1: .04, sides: 4, hex: pale, rot: Math.PI / 4 });
  for (const [s, text] of [['front', '제폭구민'], ['back', '보국안민']]) { const f = (u, y, d) => wallFrame(s, half(y), 0, 0)(u, y, d); for (let i = 0; i < 4; i++) signText(b, f, text[i], 0, 6.6 - i * 1.15, .62, { d: .012, hex: cut }); }
  // Stele on the left, relief of the peasant army on the right.
  for (const s of BOTH) {
    const x = s * 4.2, f = wallFrame('front', .24, x, 0);
    addBox(b, x - 1.9, x + 1.9, .85, 1.2, -.6, .6, granite); addBox(b, x - 1.6, x + 1.6, 1.2, 3.1, -.22, .22, pale); addBox(b, x - 1.72, x + 1.72, 3.1, 3.28, -.32, .32, granite);
    panel(b, f, -1.4, 1.4, 1.4, 2.95, .02, s < 0 ? slab : 0x6e6350);
    if (s < 0) { signText(b, f, '갑오동학혁명기념탑', 0, 2.62, .2, { d: .03, hex: 0xb7b2a2, gap: .2 }); for (let i = 0; i < 8; i++) { const u = -1.15 + i * .33; panel(b, f, u - .016, u + .016, 1.5 + b.rng() * .3, 2.5, .03, 0x8d897d); } }
    else for (let i = 0; i < 8; i++) { const u = -1.15 + i * .33, h = .85 + (i % 3) * .12, t = jitter(b, 0xa8987a, .1); addQuad(b, f(u - .15, 1.42, .05), f(u + .15, 1.42, .05), f(u + .09, 1.42 + h, .07), f(u - .09, 1.42 + h, .07), t); addTri(b, f(u - .17, 1.42 + h, .08), f(u + .17, 1.42 + h, .08), f(u, 1.62 + h, .09), 0x8f7f60); }
  }
  addBox(b, -.7, .7, .85, 1.45, 1.9, 2.5, granite); addBox(b, -.85, .85, 1.45, 1.58, 1.8, 2.6, pale);
  Object.assign(b, { pushTri, pushQuad });
}
await finishModel(b, id, { quantum: .0042 });
