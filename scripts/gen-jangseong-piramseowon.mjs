// Piram Seowon (UNESCO World Heritage), at the foot of a hill in Pilam-ri, facing
// south. Plan taken by eye from aerial photographs: red-arrow gate, Hwagyeonnu
// (3 by 3 bays, two storeys, hipped-gable), a walled front yard, Cheongjeoldang (5 by
// 3 bays, gabled, its open hall turned to the shrine), Jindeokjae and Sunguijae face
// to face behind it, Gyeongjanggak at the upper left, then the inner gate and the
// shrine Udongsa (3 bays, gabled) in its own long court. The woodblock store
// Jangpangak and Hanjangsa stand side by side east of the shrine wall, the keeper's
// houses west of the front yard. Order, bays and roofs follow the Encyclopedia of Korean
// Culture and the Korean Seowon management centre; plank doors and study bays
// follow a field report (dapsa.kr). Heights, joinery and colours are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1590), id = 'jangseong-piramseowon', G = 1.83;   // ground at the pivot, over the lowest corner of the plan
const wood = 0x6a4636, dark = 0x3f2f28, board = 0x71483a, plaster = 0xd8cfbb, stone = 0x969085, clay = 0x978d79, red = 0x7a382b, green = 0x456a5a;
// Terrain of the game round the pivot, metres above it, every 6 m (x -36 to 36, z -57 to 51).
const LAND = [
  [9.5, 9.8, 10, 9.9, 9.6, 9, 8.2, 7.1, 6.3, 5.8, 5.1, 4, 2.5], [8.4, 8.7, 8.8, 8.6, 8.1, 7.3, 6.5, 5.8, 5.1, 4.5, 3.8, 2.8, 1.4],
  [7.3, 7.5, 7.4, 7.2, 6.7, 6, 5.3, 4.7, 4, 3.3, 2.5, 1.6, .4], [6.1, 6, 5.9, 5.7, 5.5, 5.1, 4.5, 3.8, 3, 2.1, 1.3, .4, -.4],
  [4.9, 4.7, 4.5, 4.4, 4.6, 4.4, 3.8, 3, 2, .9, .1, -.5, -1.1], [3.7, 3.6, 3.4, 3.4, 3.7, 3.6, 3, 2.1, 1, 0, -.8, -1.3, -1.6],
  [2.7, 2.7, 2.7, 2.8, 2.9, 2.7, 2.1, 1.3, .3, -.7, -1.5, -1.8, -2], [1.9, 2, 2.2, 2.3, 2.3, 2, 1.3, .5, -.4, -1.2, -1.8, -2.2, -2.4],
  [1.2, 1.5, 1.8, 1.9, 1.9, 1.5, .6, -.2, -.9, -1.5, -1.9, -2.4, -2.6], [.7, 1.2, 1.5, 1.6, 1.5, 1, .2, -.5, -1.1, -1.6, -2, -2.4, -2.6],
  [.4, .9, 1.2, 1.3, 1.1, .6, -.2, -.8, -1.2, -1.6, -2, -2.4, -2.6], [0, .5, .9, .9, .7, .3, -.3, -.9, -1.3, -1.6, -2, -2.4, -2.7],
  [-.5, -.1, .3, .4, .3, 0, -.4, -.9, -1.2, -1.6, -2, -2.5, -2.7], [-1, -.8, -.5, -.2, -.1, -.2, -.5, -.9, -1.3, -1.7, -2.1, -2.5, -2.7],
  [-1.6, -1.4, -1.1, -.7, -.5, -.4, -.6, -.9, -1.3, -1.8, -2.2, -2.5, -2.7], [-1.9, -1.8, -1.5, -1, -.6, -.5, -.6, -.9, -1.3, -1.8, -2.2, -2.5, -2.7],
  [-1.9, -1.8, -1.4, -.9, -.6, -.5, -.7, -1, -1.4, -1.9, -2.3, -2.6, -2.7], [-1.9, -1.8, -1.4, -.9, -.6, -.5, -.7, -1, -1.4, -1.9, -2.3, -2.6, -2.7],
];
const ground = (x, z) => {
  const u = Math.max(0, Math.min(11.999, (x + 36) / 6)), v = Math.max(0, Math.min(16.999, (z + 57) / 6)), i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k;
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
  const r = 1.3 * Z / 2, o = { cz, Z, hip: false, pitch: .95, lift: .2, inset: 1.05, rh: .32, raf: 0, seg: 1, rafter: green };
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
    const g = wallFrame(s, X - .28, cx, cz), n = 8, hw = W * 1.02;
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
  roof({ cx, cz, X, Z, eave: H + .42, ridge: H + .42 + R, hip: false, lift: .42, pitch: 1, seg, inset: Z - W + .1, r: .1, raf, rh: .52, rafter: green, tip: 0xb79a6a, soffit: 0x5c3429 });
  const n = wallFrame('front', W, cx, cz); addQuad(b, n(-1.05, H - .02, .72), n(1.05, H - .02, .72), n(1.05, H + .68, .95), n(-1.05, H + .68, .95), 0x2f2a26); addQuad(b, n(-.92, H + .08, .775), n(.92, H + .08, .775), n(.92, H + .58, .94), n(-.92, H + .58, .94), 0x4d5a54);
  signText(b, (u, y, d) => n(u, y, .775 + (y - H - .08) * .33 + d), name, 0, H + .16, .34, { d: .02, hex: 0xc9b98c, gap: .3 });
}

function path(x, z0, z1, w) {
  const n = Math.max(2, Math.round((z1 - z0) / 1.5)), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + i * d + .03, c = a + d - .06, y = z => Math.max(ground(x - w, z), ground(x + w, z), ground(x, z)) + .05; for (const s of BOTH) addQuad(b, [s > 0 ? x + .02 : x - w, y(c), c], [s > 0 ? x + w : x - .02, y(c), c], [s > 0 ? x + w : x - .02, y(a), a], [s > 0 ? x + .02 : x - w, y(a), a], jitter(b, stone, .1)); }
}

// Two-storey gate pavilion. xs, zs: column lines; F: upper floor; shut: plank doors close the upper storey on the south side.
function pavilion({ cx, cz, xs, zs, G, F, H, X, Z, R, gx, name, gate = 0, shut = false, col = wood, beam = wood, r = .19, stone0 = .5, stair = 1, raf = .7, seg = 3, rails = 3, pitch = .7 }) {
  const U = xs.at(-1), W = zs.at(-1), O = .5;
  stoneBase(b, cx - U - .9, cx + U + .9, low(cx - U, cx + U, cz - W, cz + W), G + .18, cz - W - .9, cz + W + .9, { course: .55, block: 2.4, hex: stone, cap: .16, lip: .03 });
  for (const x of xs) for (const z of zs) {
    addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G + .16, y1: G + .18 + stone0, r0: r * 1.75, r1: r * 1.3, sides: 4, hex: 0x8d8779 });
    addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: G + .16 + stone0, y1: F - .2, r0: r * 1.1, r1: r, sides: 6, hex: col, capTop: false });
    if (Math.abs(x) === U || Math.abs(z) === W) addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: F, y1: H, r0: r * .95, r1: r * .85, sides: 6, hex: col, capTop: false });
  }
  // Floor of planks on joists.
  const n = 9, w = 2 * (U + O) / n; for (let i = 0; i < n; i++) addQuad(b, [cx - U - O + i * w + .015, F, cz + W + O], [cx - U - O + (i + 1) * w - .015, F, cz + W + O], [cx - U - O + (i + 1) * w - .015, F, cz - W - O], [cx - U - O + i * w + .015, F, cz - W - O], jitter(b, 0x81583c, .1));
  addBox(b, cx - U - O, cx + U + O, F - .14, F - .01, cz - W - O, cz + W + O, 0x6f4a34, 0, { bottom: true });
  for (const z of zs) addBox(b, cx - U - .3, cx + U + .3, F - .46, F - .14, cz + z - .14, cz + z + .14, beam, 0, { bottom: true });
  for (const x of xs) addBox(b, cx + x - .12, cx + x + .12, F - .42, F - .14, cz - W - .3, cz + W + .3, beam, 0, { bottom: true });
  // Three pairs of plank doors under the floor; the middle pair stands open.
  for (const s of ['front', 'back']) { const f = wallFrame(s, s === 'front' ? gate + .05 : .05 - gate, cx, cz);
    for (let i = 1; i < xs.length; i++) { const a = xs[i - 1] + r, c = xs[i] - r; rail(f, a, c, F - .75, F - .46, .1, col); if (i !== 2) { boards(f, a + .1, c - .1, G + .42, F - .75, 2, 3); rail(f, a, c, G + .18, G + .42, .1, col); } } }
  for (const s of BOTH) for (const e of ['left', 'right']) { const x = s * (xs[2] - r - .05), f = wallFrame(e, e === 'right' ? x + .035 : .035 - x, cx, cz + (gate >= W ? gate - .9 : gate - .85)); boards(f, -.8, .8, G + .24, F - .76, 1, 3); }
  for (const [side, D, L, at] of [['front', W, U, xs], ['back', W, U, xs], ['left', U, W, zs], ['right', U, W, zs]]) {
    const f = wallFrame(side, D, cx, cz), V = L + O;
    // Balustrade: base panels with a slot, posts, a round rail.
    panel(b, f, -V, V, F + .04, F + .36, O - .05, 0x7b5239); addQuad(b, f(V, F + .04, O - .07), f(-V, F + .04, O - .07), f(-V, F + .36, O - .07), f(V, F + .36, O - .07), 0x6d4934);
    rail((u, y, d) => f(u, y, d + O - .08), -V, V, F + .36, F + .43, .08, beam); rail((u, y, d) => f(u, y, d + O), -V - .06, V + .06, F + .74, F + .82, .08, beam); panel(b, f, V, -V, F + .74, F + .82, O, beam);
    const k = (at.length - 1) * 2; for (let i = 0; i <= k; i++) { const u = -V + 2 * V * i / k; panel(b, f, u - .035, u + .035, F, F + .76, O + .03, beam); if (i < k) panel(b, f, u + V / k - .2, u + V / k + .2, F + .15, F + .25, O - .04, dark); }
    if (shut && side === 'front') for (let i = 1; i < at.length; i++) { const a = at[i - 1] + r, c = at[i] - r, y1 = H - .42; panel(b, f, a, c, F, F + .5, -.06, jitter(b, board, .1)); rail(f, a, c, F + .44, F + .56, .06, col); boards((u, y, d) => f(u, y, d - .05), a + .08, c - .08, F + .56, y1, 2, 3); rail(f, a, c, y1, y1 + .14, .06, col); addQuad(b, f(c, F, -.08), f(a, F, -.08), f(a, y1 + .14, -.08), f(c, y1 + .14, -.08), shade(board, .85)); }
    bar(b, f, -L - .2, L + .2, H - .3, H, -.12, .14, shut ? green : beam); bar(b, f, -L - .4, L + .4, H, H + .1, -.18, .2, shut ? red : beam);
    panel(b, f, -L, L, H + .1, H + .62, 0, plaster); panel(b, f, L, -L, H + .1, H + .62, -.01, plaster);
    // Wing brackets on every column, a small block between.
    for (let i = 0; i < at.length; i++) { const u = at[i]; for (const [y, d] of side === 'front' ? [[-.12, .5], [.16, .78]] : [[.02, .72]]) { bar(b, f, u - .08, u + .08, H + y, H + y + .22, .02, d, shut ? green : beam); addTri(b, f(u - .08, H + y, d), f(u + .08, H + y, d), f(u, H + y + .18, d + .24), shut ? 0xa98a55 : beam); } bar(b, f, u - .45, u + .45, H + .3, H + .42, .02, .15, shut ? red : beam);
      if (i) { const m = (u + at[i - 1]) / 2; if (side !== 'back' && (side !== 'front' || Math.abs(m) > .1)) panel(b, f, m - .24, m + .24, H + .16, H + .5, .02, shut ? green : beam); } }
    bar(b, f, -L - .7, L + .7, H + .5, H + .66, .45, .6, shut ? green : beam);
  }
  addQuad(b, [cx - U, H + .6, cz - W], [cx + U, H + .6, cz - W], [cx + U, H + .6, cz + W], [cx - U, H + .6, cz + W], 0x5a4030);
  // Steep stair up from the yard.
  const m = Math.round((F - G) / .34), sx = cx + (xs[2] + xs[3]) / 2 * stair;
  for (let i = 1; i < m; i++) { const y = G + (F - G) * i / m, z = cz - W - O - (m - i) * .24; addBox(b, sx - .6, sx + .6, y - .06, y, z, z + .28, 0x81583c, 0, { bottom: true }); }
  for (const s of BOTH) addStrut(b, [sx + s * .66, G - .05, cz - W - O - m * .24], [sx + s * .66, F - .05, cz - W - O], .08, beam);
  const e = wallFrame('front', W, cx, cz); bar(b, e, -1.3, 1.3, H - .1, H + .72, .84, .92, 0x2f2a26); panel(b, e, -1.16, 1.16, H, H + .62, .93, shut ? 0x2f4a63 : 0x4a453c); signText(b, e, name, 0, H + .1, .42, { d: .94, hex: 0xd6ccb2, gap: .36 });
  roof({ cx, cz, X, Z, eave: H + .5, ridge: H + .5 + R, gx, lift: .62, pitch, seg, inset: Z - W + .05, raf, rh: .46, rafter: shut ? green : wood, tip: 0xb79a6a });
}
// Stone tablet on a plinth, with an optional tiled shelter on four posts.
function stele(x, z, G, h, { roofed = false, w = .4, tilt = 0 } = {}) {
  addBox(b, x - w - .22, x + w + .22, G - .4, G + .35, z - .38, z + .38, 0x8f897c); addBox(b, x - w, x + w, G + .35, G + .35 + h, z - .11, z + .11, 0x77736b);
  addPolyFrustum(b, { cx: x, cz: z, y0: G + .35 + h, y1: G + .72 + h, r0: w * 1.45, r1: w * .8, sides: 4, hex: 0x8a847a });
  const f = wallFrame('front', .115, x, z); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const u = (i - 1) * w * .5, y = G + .52 + k * (h - .28) / 6; panel(b, f, u - .012, u + .014, y, y + (h - .28) / 6 * (.45 + b.rng() * .4), 0, 0x5d5850); }
  if (!roofed) return;
  const D = 1.25; stoneBase(b, x - D - .4, x + D + .4, Math.max(0, low(x - D, x + D, z - D, z + D)), G + .3, z - D - .4, z + D + .4, { course: .4, block: 1.1, hex: stone, cap: .13, lip: .02 });
  for (const s of BOTH) for (const t of BOTH) addPolyFrustum(b, { cx: x + s * D, cz: z + t * D, y0: G + .3, y1: G + 3, r0: .13, r1: .12, sides: 6, hex: red, capTop: false });
  for (const s of ['front', 'back', 'left', 'right']) { const g = wallFrame(s, D, x, z); rail(g, -D, D, G + 2.7, G + 2.95, .08, green); rail(g, -D, D, G + .75, G + .85, .04, red);  }
  roof({ cx: x, cz: z, X: 2.15, Z: 2, eave: G + 2.95, ridge: G + 4.35, hip: false, lift: .2, pitch: .85, seg: 1, inset: .75, raf: 0, rh: .28, rafter: green, light: true });
  for (const s of ['left', 'right']) { const g = wallFrame(s, D, x, z); addTri(b, g(-D, G + 2.95, 0), g(D, G + 2.95, 0), g(0, G + 3.95, 0), plaster); }
}
// Red-arrow gate in front of the academy.
function hongsal(x, z, G, half = 2.1, h = 6) {
  for (const s of BOTH) { addPolyFrustum(b, { cx: x + s * half, cz: z, y0: G - .4, y1: G + .5, r0: .34, r1: .27, sides: 8, hex: 0x9b9588 }); addPolyFrustum(b, { cx: x + s * half, cz: z, y0: G + .5, y1: G + h, r0: .16, r1: .13, sides: 8, hex: red }); }
  for (const y of [h - 1.35, h - .55]) addBox(b, x - half - .45, x + half + .45, G + y, G + y + .15, z - .08, z + .08, red, 0, { bottom: true });
  for (let i = 0; i < 9; i++) { const u = x - half + .3 + i * (2 * half - .6) / 8; addPolyFrustum(b, { cx: u, cz: z, y0: G + h - 1.5, y1: G + h + .4, r0: .04, r1: .01, sides: 3, hex: red }); }
}

hongsal(0, 45, ground(0, 45), 2.3, 6.4);
const yard = ground(0, 28) + .35;
pavilion({ cx: 0, cz: 27.6, xs: [-4, -1.4, 1.4, 4], zs: [-3.8, -1.3, 1.3, 3.8], G: yard, F: yard + 2.75, H: yard + 5.15, X: 6, Z: 5.9, R: 3.5, gx: 2.7, name: '확연루', shut: true, col: red, raf: 0, seg: 2, rails: 1, pitch: 1.3, gate: 1.3, r: .21, stone0: .35, stair: -1 });
// Lecture hall: board doors to the gate, an open hall to the shrine.
const hall = G + 1.45;
range({ cx: 0, cz: 0, X: 8.8, Z: 5.4, F: hall, P: 2.95, R: 3.3, hip: false, front: 'dBBBd', back: 'dOOOd', left: 'www', right: 'www', over: 1.6, end: 1.1, lift: .45, raise: .42, raf: 0, pitch: 1.35, seg: 2, block: 2.4 });
{ const f = wallFrame('front', 3.8, 0, 0), y = hall + 2.32; bar(b, f, -1.4, 1.4, y, y + .74, .1, .18, dark); panel(b, f, -1.26, 1.26, y + .08, y + .66, .19, 0x5a5447); signText(b, f, '필암서원', 0, y + .16, .4, { d: .2, hex: 0xd6ccb2, gap: .24 }); }
{ const f = wallFrame('back', 3.8, 0, 0), y = hall + 2.42; bar(b, f, -.95, .95, y, y + .58, .1, .18, dark); signText(b, f, '청절당', 0, y + .13, .32, { d: .19, hex: 0xd0c4a4, gap: .28 }); }
for (const s of [1, -1]) for (const u of s > 0 ? [-3.1, 0, 3.1] : [0]) { const e = s * 4.38, g = ground(u, e + s * 1.6), n = Math.max(1, Math.round((hall - g) / .3)); if (hall - g > .15) steps(b, { u, w: 1.6, edge: e, y0: g, y1: hall, n, base: g - .4, tread: .28, dir: s > 0 ? 'z+' : 'z-', cheek: false, hex: stone }); }
// East and west studies across the inner yard.
for (const s of BOTH) {
  const cx = s > 0 ? 10.4 : -11.9, cz = -14.4, F = G + (s > 0 ? .55 : 2.55);
  range({ cx, cz, rot: -s, X: 6.9, Z: 3.2, F, P: 2.35, R: 1.95, hip: false, front: s > 0 ? 'dood' : 'dddd', back: 'wwww', left: 'w', right: 'w', porch: .95, over: 1.05, end: .75, raf: 0, pitch: 1.75, block: 3, light: true });
  const g = (u, y, d) => s > 0 ? [cx - 2.15 - d, y, cz - 1 + u] : [cx + 2.15 + d, y, cz + 1 - u];
  bar(b, g, -.72, .72, F + 1.9, F + 2.33, .1, .16, dark); signText(b, g, s > 0 ? '진덕재' : '숭의재', 0, F + 1.99, .25, { d: .17, hex: 0xd0c4a4, gap: .24 });
  const e = cx - s * 2.75, y = ground(e - s * .6, cz); steps(b, { u: cz, w: 2, edge: e, y0: y, y1: F, n: Math.max(1, Math.round((F - y) / .25)), base: y - .4, tread: .32, dir: s > 0 ? 'x-' : 'x+', cheek: false, hex: stone });
}
// Gyeongjanggak: a small painted store with dragon heads under the eaves.
{
  const cx = -5.4, cz = -21, U = 2.3, W = 1.8, F = G + 3.05, H = F + 2.5;
  stoneBase(b, cx - U - .9, cx + U + .9, low(cx - 3, cx + 3, cz - 2, cz + 2.6), F, cz - W - .9, cz + W + .9, { course: .55, block: 1.5, hex: stone, cap: .15, lip: .03 });
  for (const x of [-U, -.95, .95, U]) for (const z of [-W, W]) { addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: F - .02, y1: F + .2, r0: .3, r1: .23, sides: 4, hex: 0xa8a294 }); addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: F + .18, y1: H, r0: .16, r1: .145, sides: 5, hex: red, capTop: false }); }
  for (const [s, D, L, at] of [['front', W, U, [-U, -.95, .95, U]], ['back', W, U, [-U, -.95, .95, U]], ['left', U, W, [-W, W]], ['right', U, W, [-W, W]]]) {
    const f = wallFrame(s, D, cx, cz); panel(b, f, -L, L, F, H, -.06, plaster);
    for (let i = 1; i < at.length; i++) { const a = at[i - 1] + .18, c = at[i] - .18; if (s === 'front') { boards((u, y, d) => f(u, y, d - .06), a, c, F + .3, H - .55, 2, 1); rail(f, a, c, F, F + .28, .05, red); } else { boards((u, y, d) => f(u, y, d - .06), a, c, F + .95, H - .6, 1, 2); rail(f, a, c, F + .8, F + .95, .05, red); panel(b, f, a, c, F, F + .8, -.04, clay); } rail(f, a, c, H - .58, H - .42, .05, red); }
    bar(b, f, -L - .2, L + .2, H - .34, H, -.12, .12, green); bar(b, f, -L - .4, L + .4, H, H + .1, -.18, .2, red); panel(b, f, -L, L, H + .1, H + .72, 0, shade(plaster, .9));
    const n = s === 'front' ? 3 : s === 'back' ? 1 : 1; for (let i = 0; i <= n; i++) { const u = -L + 2 * L * i / n; for (const [y, d, w, hex] of s === 'front' ? [[.1, .42, .2, green], [.38, .72, .3, 0x35586a]] : [[.2, .7, .3, green]]) { bar(b, f, u - .07, u + .07, H + y, H + y + .18, .02, d, hex); addTri(b, f(u - .07, H + y, d), f(u + .07, H + y, d), f(u, H + y + .16, d + .2), 0xb08e52); bar(b, f, u - w, u + w, H + y + .16, H + y + .26, .02, .14, red); } }
  }
  const e = wallFrame('front', W, cx, cz);
  for (const s of BOTH) { const m = s * .95; for (const [d0, d1, w, y, h] of [[.7, 1.02, .1, .56, .2], [1, 1.24, .13, .6, .24]]) bar(b, e, m - w, m + w, H + y, H + y + h, d0, d1, d0 < .9 ? green : 0x9c7c40); }
  bar(b, e, -.85, .85, H - .05, H + .5, .8, .87, 0x2f2a26); panel(b, e, -.75, .75, H + .02, H + .43, .88, 0x46566a); signText(b, e, '경장각', 0, H + .09, .28, { d: .89, hex: 0xd8cda8, gap: .28 });
  roof({ cx, cz, X: 3.7, Z: 3.4, eave: H + .66, ridge: H + 2.7, gx: 1.5, lift: .45, pitch: 1.15, seg: 2, inset: 1.6, raf: 0, rh: .36, rafter: green, tip: 0xb79a6a });
}
// Shrine court: the inner gate, then Udongsa on a high base.
gateHall(-.6, -26.9, 3.7, 1.8, G + 3.5, 2.45, .4, true);
shrine({ cx: -.8, cz: -42.6, U: 3.7, W: 3.2, X: 5, Z: 5.1, F: G + 6.4, P: 3, R: 3.1, deep: 2, porch: 1.4, stairs: [[-2.4, 1.2], [2.4, 1.2]], name: '우동사', seg: 2, raf: 0 });
stele(3, -20.6, ground(3, -20.6), 1.65, { roofed: true });
// Woodblock store and Hanjangsa, side by side east of the shrine court.
range({ cx: 13.5, cz: -40.6, X: 4.3, Z: 3.3, F: G + 3.7, P: 2.3, R: 2.2, gx: 1.8, front: 'BBB', back: 'www', left: 'w', right: 'w', over: 1.1, end: 1.1, raf: 0, pitch: 1.25, block: 2.4, light: true });
range({ cx: 23.4, cz: -42.4, X: 4.7, Z: 3.5, F: G + 2.75, P: 2.3, R: 2.1, hip: false, front: 'dood', back: 'wwww', left: 'w', right: 'w', over: 1.05, end: .7, raf: 0, pitch: 1.35, block: 2.6, light: true });
// Keeper's houses west of the front yard.
range({ cx: -20.4, cz: -4.6, X: 6.7, Z: 3.4, F: G + 1.95, P: 2.3, R: 2, hip: false, front: 'dodk', back: 'wwww', left: 'w', right: 'w', over: 1.05, end: .7, raf: 0, pitch: 1.75, block: 3, light: true });
range({ cx: -16.6, cz: 10.4, rot: -1, X: 7.4, Z: 2.6, F: G + 1.2, P: 2.2, R: 1.7, hip: false, front: 'dkgw', back: 'wwww', left: 'w', right: 'w', over: .9, end: .7, raf: 0, pitch: 1.75, block: 3, light: true });
path(0, 5.8, 20.5, 1.1); path(0, 34.5, 43.5, 1.3); path(-.6, -36.5, -29.6, 1.1);
// Walls: front yard, shrine court, the court of the woodblock store, keeper's yard.
wall(-13.8, 30, -4.6, 30, 1.7, 3, .65); wall(4.6, 30, 14.6, 30, 1.7, 3, .65); wall(-13.8, 30, -12, 4, 1.7, 2, .08); wall(14.6, 30, 16.2, 3, 1.7, 2, .08); wall(-12, 3, -8.8, 3, 1.7, 2, .25); wall(8.8, 3, 16.2, 3, 1.7, 2, .25);
wall(-9.2, -26.9, -3.4, -26.9, 1.6, 3, .6); wall(2.2, -26.9, 9, -26.9, 1.6, 3, .6); wall(-9.2, -26.9, -9.2, -52.6, 1.6, 2, .08); wall(9, -26.9, 7.4, -52.6, 1.6, 2, .08); wall(-9.2, -52.6, 7.4, -52.6, 1.6, 2, .2);
wall(8.6, -30, 24, -30, 1.6, 2, .08); wall(24, -30, 30, -37, 1.6, 2, .08); wall(30, -37, 29, -48, 1.6, 2, .2); wall(7.6, -48, 29, -48, 1.6, 2, .2);
wall(-27.6, -1, -27.6, 17, 1.5, 2, .2); wall(-27.6, 17, -19, 17, 1.5, 2, .2);
await finishModel(b, id, { quantum: .002 });
