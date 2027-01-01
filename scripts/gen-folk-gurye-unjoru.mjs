// Unjoru, a yangban house finished in 1776 at the foot of Jirisan in Gurye.
// Outlines follow the OpenStreetMap footprints: the long servants' range with
// a raised gate, the sarangchae with its railed pavilion at the west end, the
// middle range with a second small pavilion, the U-shaped anchae, the shrine in
// its own wall and the pond in front. Bays of the gate range (7, gate, 11)
// follow the encyclopedia; heights, joinery, pond and colours are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1776), id = 'folk-gurye-unjoru';
const wood = 0x6f5440, dark = 0x43342a, board = 0x7d6048, plaster = 0xd8cfbc, stone = 0x8f8a80, clay = 0xa39479;

// Ground from public elevation tiles, 67 m = y 0, on an 8 m grid (x -32 to 32, z -32 to 40).
const DEM = `73.83 73.66 73.61 73.56 73.45 73.04 72.46 71.88 71.35 73.07 73.12 73.04 72.96 72.85 72.49 72 71.42 70.88
72.08 72.25 72.18 72.08 71.98 71.72 71.43 70.96 70.42 71 71.22 71.2 71.15 71.09 70.97 70.87 70.51 69.95
70.03 70.25 70.38 70.48 70.46 70.41 70.36 70.03 69.47 69.28 69.36 69.61 69.81 69.81 69.72 69.64 69.38 68.99
68.45 68.6 68.82 68.93 68.88 68.78 68.68 68.55 68.37 67.61 67.91 68.07 68.07 68.02 67.95 67.88 67.81 67.73
66.85 67.05 67.23 67.37 67.42 67.37 67.32 67.26 67.21 66.2 66.22 66.39 66.7 66.8 66.81 66.8 66.72 66.56`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, (x + 32) / 8)), q = Math.max(0, Math.min(8.999, (z + 32) / 8)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 9 + m];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v - 67;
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
// Low railing with cloud-shaped openings, on a floor edge.
function railing(f, u0, u1, y, d) {
  const n = Math.max(1, Math.round((u1 - u0) / .85)), w = (u1 - u0) / n;
  bar(b, f, u0, u1, y, y + .07, d - .07, d, wood); bar(b, f, u0, u1, y + .3, y + .36, d - .05, d + .01, wood);
  for (const [e, g] of [[.02, u => u], [-.03, u => u0 + u1 - u]]) { const p = [g(u0), g(u1)]; addQuad(b, f(p[0], y + .07, d - .04 + e), f(p[1], y + .07, d - .04 + e), f(p[1], y + .3, d - .04 + e), f(p[0], y + .3, d - .04 + e), board); }
  for (let i = 0; i <= n; i++) bar(b, f, u0 + i * w - .035, u0 + i * w + .035, y, y + .5, d - .05, d + .03, wood);
  for (let i = 0; i < n; i++) panel(b, f, u0 + (i + .3) * w, u0 + (i + .7) * w, y + .14, y + .23, d - .012, dark);
  bar(b, f, u0 - .06, u1 + .06, y + .5, y + .57, d - .07, d + .04, wood);
}

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.62, rh = .36, rafter = wood, tip = 0xa98d6c, soffit = 0x54402f }) {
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
        put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(u1, a1, g), point(u1, a1, f));
        if (am > .95) continue;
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
  course(line(4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}

// One range under a tiled roof. X, Z: half size of the eaves (the footprint);
// rot 1 turns it so that its front looks along +x. Wall specs give one letter
// for every bay: w plaster, d paper doors, s small window, b board doors,
// g plank store, k kitchen door and vent, o open floor, - nothing.
function range({ cx, cz, rot = 0, X, Z, F, P = 2.35, R = 2.2, front = '', back = '', left = '', right = '', hip = true, over = 1.05, end = hip ? over : .75, porch = 0, base = true, pitch = .9, seg = 1, round = false, gx, lift = .3, raise = .42, block = 2.1 }) {
  const U = X - end, W = Z - over, H = F + P, T = (x, y, z) => rot ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const frame = (side, d) => { const f = wallFrame(side, d); return (u, y, e = 0) => T(...f(u, y, e)); };
  const box = (x0, x1, y0, y1, z0, z1, hex) => rot ? addBox(b, cx + z0, cx + z1, y0, y1, cz - x1, cz - x0, hex) : addBox(b, cx + x0, cx + x1, y0, y1, cz + z0, cz + z1, hex);
  const ex = rot ? Z : X, ez = rot ? X : Z;
  if (base) { const p = rot ? W : U, q = rot ? U : W, m = .55; stoneBase(b, cx - p - m, cx + p + m, low(cx - ex, cx + ex, cz - ez, cz + ez), F, cz - q - m, cz + q + m, { course: .5, block, hex: stone, cap: .13, lip: .03 }); }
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
  roof({ cx, cz, turn: !!rot, X, Z, eave, ridge, hip, gx, lift, pitch, seg, inset: over + .15 });
  if (!hip) for (const side of ['left', 'right']) {   // plastered gable over the end wall
    const f = frame(side, U), top = ridge - .22, at = u => top - (top - H - .1) * Math.min(1, Math.abs(u) / W);
    for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), plaster);
    bar(b, f, -.09, .09, H, top, 0, .05, wood); bar(b, f, -W * .55, W * .55, H + (top - H) * .42, H + (top - H) * .42 + .12, 0, .06, wood);
  }
  return { F, H, U, W, line, frame, box, ridge };
}

// Anchae: main body with the hall in the middle, and two wings to the court.
const yard = ground(7, -8) + .12;
range({ cx: 7.35, cz: -16.3, X: 9.15, Z: 4.35, F: 5.45, P: 2.55, R: 2.75, front: 'kdoodk', back: 'wswwsw', left: 'ww', right: 'ww', porch: 1.05, seg: 2 });
range({ cx: 13.75, cz: -8.9, rot: 1, X: 5.1, Z: 2.85, F: 4.95, P: 2.35, R: 2, front: 'wsww', back: 'dgkw', left: 'ds', end: .8 });
range({ cx: 1.2, cz: -8.1, rot: 1, X: 5.3, Z: 2.85, F: 4.75, P: 2.4, R: 2.1, front: 'kwdg', back: 'ww', left: 'ww', end: .8 });
addQuad(b, [3.4, yard, -5], [11.4, yard, -5], [11.4, yard, -13], [3.4, yard, -13], 0xa39678);
for (const [u, w] of [[5.4, 1], [7.5, 1.3], [9.6, 1]]) steps(b, { u, w, edge: -12.35, y0: yard, y1: 5.45, n: 2, base: yard - .4, tread: .32, cheek: false, hex: stone });

// Sarangchae: rooms and hall behind a veranda, open pavilion at the west end.
const S = range({ cx: -7.6, cz: -6.6, X: 8.5, Z: 3.6, F: 4.85, P: 2.55, R: 2.35, front: '-oodd', back: '-wsww', left: '-', porch: 1.05, seg: 2, round: true });
range({ cx: -11, cz: -11.4, rot: 1, X: 3.9, Z: 2.4, F: 5.1, P: 2.3, R: 1.75, front: 'sw', back: 'dw', right: 'w', base: true, end: .8 });
{
  const x0 = -7.6 - S.U, x1 = x0 + 2 * S.U / 5, z0 = -6.6 - S.W, z1 = -6.6 + S.W, y = S.line + .12;
  addBox(b, x0 - .32, x1, y - .2, y, z0, z1 + .32, board, 0, { bottom: true });
  for (const x of [x0, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) { addPolyFrustum(b, { cx: x, cz: z, y0: S.F, y1: S.F + .3, r0: .28, r1: .2, sides: 6, hex: stone }); addPolyFrustum(b, { cx: x, cz: z, y0: S.F + .28, y1: S.H, r0: .145, r1: .13, sides: 8, hex: wood, capTop: false }); }
  const L = wallFrame('left', -x0 + .32), G = wallFrame('front', z1 + .32);
  railing(L, z0, z1 + .3, y, 0); railing(G, x0 - .3, x1 - .1, y, 0);
  for (const [f, a, c] of [[wallFrame('left', -x0), z0, z1], [wallFrame('front', z1), x0, x1], [wallFrame('right', x0), -z1, -z0], [wallFrame('back', -z1), -x1, -x0]]) bar(b, f, a, c, S.H - .3, S.H, -.1, .08, wood);
  addQuad(b, [x0, S.H - .12, z0], [x1, S.H - .12, z0], [x1, S.H - .12, z1], [x0, S.H - .12, z1], dark);
  const r = wallFrame('left', -x1), k = wallFrame('back', -z0);
  panel(b, r, z0, z1, S.F, S.H, 0, plaster); paper(r, z0 + .5, z0 + 2.3, y + .12, S.H - .5, 2);
  // Rear side with leaves hooked up under the eaves.
  panel(b, k, -x1, -x0, S.F, y + .1, 0, clay); for (const u of [.25, .75]) { const m = -x1 + (x1 - x0) * u; boards(k, m - .6, m + .6, y + .1, S.H - .4); }
  panel(b, wallFrame('front', z0), x0, x1, y, S.H, .02, shade(board, .8));
  for (const u of [.3, .74]) { const x = x0 + (x1 - x0) * u; addBox(b, x - .55, x + .55, S.H - .38, S.H - .33, z1 - 1.25, z1 - .1, HUE.paper, 0, { bottom: true }); for (const d of BOTH) addStrut(b, [x + d * .4, S.H - .35, z1 - 1.1], [x + d * .4, S.H, z1 - 1.1], .015, dark); }
  // Name board over the hall, without lettering.
  const n = wallFrame('front', -6.6 + S.W); panel(b, n, -8.3, -6.9, S.H - .5, S.H - .04, .12, dark); panel(b, n, -8.22, -6.98, S.H - .44, S.H - .1, .13, 0xb9ad95);
  const g = ground(-6, -2);
  for (const u of [-7.6, -2.6]) steps(b, { u, w: 1.5, edge: -6.6 + S.W + .58, y0: g, y1: S.F, n: 4, base: g - .4, tread: .32, hex: stone });
  for (const u of [-7.6, -5, -2.4]) addBox(b, u - .5, u + .5, S.F, S.F + .2, -6.6 + S.W + .06, -6.6 + S.W + .42, stone);
}

// Middle range, its small pavilion and the sloped way to the inner gate.
const M = range({ cx: 8.4, cz: .85, X: 5.1, Z: 3, F: 3.95, P: 2.35, R: 1.95, front: 'bggg', back: 'bggg', right: 'ww', end: .85 });
const Q = range({ cx: .85, cz: 2.6, rot: 1, X: 4.9, Z: 2.9, F: 3.95, P: 2.55, R: 2, seg: 2, front: '-dw', back: 'sd-', right: '-', end: 1 });
{
  const z1 = 2.6 + Q.U, z0 = z1 - 2 * Q.U / 3, x0 = .85 - Q.W, x1 = .85 + Q.W, y = Q.line + .2, f = wallFrame('front', z0);
  addBox(b, x0 - .2, x1 + .2, y - .2, y, z0, z1 + .25, board, 0, { bottom: true });
  panel(b, f, x0, x1, Q.F, Q.H, 0, plaster); paper(f, .85 - 1.3, .85 + 1.3, y + .1, Q.H - .48, 4);
  for (const x of [x0, .85, x1]) { addPolyFrustum(b, { cx: x, cz: z1, y0: Q.F, y1: Q.F + .25, r0: .25, r1: .18, sides: 6, hex: stone }); addPolyFrustum(b, { cx: x, cz: z1, y0: Q.F + .22, y1: Q.H, r0: .13, r1: .12, sides: 7, hex: wood, capTop: false }); }
  addQuad(b, [x0, Q.H - .12, z0], [x1, Q.H - .12, z0], [x1, Q.H - .12, z1], [x0, Q.H - .12, z1], dark);
  bar(b, wallFrame('front', z1), x0, x1, Q.H - .3, Q.H, -.1, .08, wood); railing(wallFrame('front', z1 + .25), x0 - .2, x1 + .2, y, 0);
  for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? x1 : -x0), u0 = s > 0 ? -z1 - .2 : z0, u1 = s > 0 ? -z0 : z1 + .2; bar(b, g, u0, u1, Q.H - .3, Q.H, -.1, .08, wood); railing((u, h, d) => g(u, h, d + .2), u0, u1, y, 0); }
}

// Servants' range on the front line: 7 bays, raised gate, 11 bays.
const GF = 2.1, bay = 2.45, gate = -4.1, L0 = -22.95, R0 = 25.8, gz = 18.2;
const wl = gate - bay / 2 - L0, wr = R0 - gate - bay / 2;
range({ cx: L0 + wl / 2 + .3, cz: gz, X: wl / 2 + .3, Z: 2.6, F: GF, P: 2.1, R: 1.55, hip: false, front: 'wswswsw', back: 'gdbgdkg', left: 'w', over: .95, end: .65, pitch: .98, block: 3.2 });
range({ cx: R0 - wr / 2 - .3, cz: gz, X: wr / 2 + .3, Z: 2.6, F: GF, P: 2.1, R: 1.55, hip: false, front: 'swswwswswsw', back: 'dgkddgbdkgg', right: 'w', over: .95, end: .65, pitch: .98, block: 3.2 });
{
  const G = range({ cx: gate, cz: gz, X: 2.15, Z: 2.75, F: GF, P: 3.3, R: 1.6, hip: false, over: 1.1, end: .92, pitch: .7 });
  for (const side of ['front', 'back']) {
    const f = G.frame(side, G.W);
    for (const s of BOTH) bar(b, f, s * G.U - .15, s * G.U + .15, GF, G.H, -.2, .1, wood);
    bar(b, f, -G.U, G.U, G.H - .3, G.H, -.15, .1, wood); bar(b, f, -G.U, G.U, GF + 2.45, GF + 2.7, -.15, .08, wood);
    panel(b, f, -G.U, G.U, GF + 2.7, G.H - .3, -.05, plaster); bar(b, f, -.08, .08, GF + 2.7, G.H - .3, -.05, .05, wood);
  }
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'right' : 'left', G.U, gate, gz), q = wallFrame(s > 0 ? 'left' : 'right', -G.U + .1, gate, gz); panel(b, f, -G.W, G.W, GF + 1.6, G.H, .1, plaster); panel(b, q, -G.W, G.W, GF, G.H - .3, 0, plaster); }
  // Leaves folded back against the passage, and a high threshold.
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'left' : 'right', -G.U + .16, gate, gz); boards(f, s > 0 ? .1 : -G.W + .1, s > 0 ? G.W - .1 : -.1, GF + .12, GF + 2.35, 1, 4); }
  addBox(b, gate - G.U, gate + G.U, GF, GF + .16, gz - .08, gz + .08, wood);
  addQuad(b, [gate - G.U, G.H - .3, gz - G.W], [gate + G.U, G.H - .3, gz - G.W], [gate + G.U, G.H - .3, gz + G.W], [gate - G.U, G.H - .3, gz + G.W], dark);
  steps(b, { u: gate, w: 2.6, edge: gz + G.W + .58, y0: ground(gate, 21), y1: GF, n: 2, base: ground(gate, 21) - .3, tread: .34, cheek: false, hex: stone });
}
range({ cx: -20.4, cz: 13, rot: 1, X: 2.95, Z: 2.5, F: 2.45, P: 2, R: 1.45, hip: false, front: 'bg', back: 'ww', right: 'w', over: .95, end: .65, base: true });

// Tile-capped stone and clay walls that step down the slope.
function wall(x0, z0, x1, z1, h = 1.7) {
  const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(len / 6.6)), L = len / n / 2 + .02;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, C = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], e = ax ? [L, 0] : [0, L], g = [ground(C[0] - e[0], C[1] - e[1]), ground(C[0] + e[0], C[1] + e[1])], top = Math.max(...g) + h, lo = Math.max(0, Math.min(...g) - .3);
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const f = wallFrame(s, .22, ...C); panel(b, f, -L, L, lo, top, 0, clay);
      for (let r = 0; r < 3; r++) { let u = -L + .05; for (let k = 0; k < 4 && u < L - .2; k++) { const m = k < 3 ? 2 * L * (.17 + b.rng() * .13) : L - .05 - u, y = top - h + .04 + r * .53, e = b.rng() * .07; panel(b, f, u, u + m, y + e, y + .47 - e * .6, .014, jitter(b, 0x8d8474, .15)); u += m + .07; } }
      addQuad(b, f(-L, top - .04, .22), f(L, top - .04, .22), f(L, top + .22, -.12), f(-L, top + .22, -.12), jitter(b, HUE.tile, .1));
      for (let k = 0; k < 3; k++) { const u = -L + (k + .5) * L / 1.5; addQuad(b, f(u - .09, top - .02, .225), f(u + .09, top - .02, .225), f(u + .09, top + .26, -.12), f(u - .09, top + .26, -.12), HUE.roll); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, L, ...C), -.22, .22, Math.max(lo, top - 1), top + .1, 0, clay);
    const a = ax ? [L, .11] : [.11, L]; addBox(b, C[0] - a[0], C[0] + a[0], top + .18, top + .34, C[1] - a[1], C[1] + a[1], HUE.ridge);
  }
}
wall(-22, 10, -22, -24); wall(-22, -24, 16.6, -24); wall(25.2, 15.5, 25.2, -25.4);
// Shrine at the rear, in its own wall.
range({ cx: 21.8, cz: -22.2, X: 2.8, Z: 2.3, F: 5.1, P: 2.2, R: 1.55, hip: false, front: 'bbb', back: 'www', left: 'w', right: 'w', porch: .5, over: .8, end: .6, raise: .25 });
wall(16.8, -25.4, 25.2, -25.4, 1.5); wall(16.8, -25.4, 16.8, -17.6, 1.5); wall(16.8, -17.6, 19.8, -17.6, 1.5); wall(22, -17.6, 25.2, -17.6, 1.5);
{ const z = -17.6, x = 20.9, g = ground(x, z), H = g + 2.1; for (const s of BOTH) addBox(b, x + s * 1 - .1, x + s * 1 + .1, g - .2, H, z - .1, z + .1, wood); for (const s of ['front', 'back']) boards(wallFrame(s, .03, x, z), -.9, .9, g + .05, H - .2); roof({ cx: x, cz: z, X: 1.45, Z: .85, hip: false, eave: H - .02, ridge: H + .55, lift: .1, pitch: .42, seg: 1, r: .07, rh: .24, raf: 0, inset: .7 }); }

// Pond in front with a round islet and pine, kerbed above the falling ground.
{
  const x0 = -14, x1 = 9, z0 = 25.6, z1 = 32.4, y = 1.12, t = .45, k = [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]];
  for (const [a, c, d, e] of k) stoneBase(b, a, c, low(x0, x1, z0, z1), y, d, e, { course: .3, block: 1.3, hex: stone, cap: .14, lip: .02 });
  const n = 4, m = 2; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const X = u => x0 + t + (x1 - x0 - 2 * t) * u / n, Z = v => z0 + t + (z1 - z0 - 2 * t) * v / m; addQuad(b, [X(i), y - .22, Z(j + 1)], [X(i + 1), y - .22, Z(j + 1)], [X(i + 1), y - .22, Z(j)], [X(i), y - .22, Z(j)], jitter(b, 0x46594f, .08)); }
  addPolyFrustum(b, { cx: -2.5, cz: 29, y0: y - .3, y1: y + .22, r0: 1.7, r1: 1.55, sides: 12, hex: stone });
  addPolyFrustum(b, { cx: -2.5, cz: 29, y0: y + .2, y1: y + .5, r0: 1.4, r1: .7, sides: 10, hex: 0x6d7748 });
  addStrut(b, [-2.6, y + .3, 29], [-2.1, y + 1.7, 29.1], .13, 0x5d4636); addStrut(b, [-2.1, y + 1.6, 29.1], [-2.6, y + 2.9, 28.9], .1, 0x5d4636);
  for (const [x, h, z, r, s] of [[-1.6, 2.2, 29.3, .95, 1], [-3.2, 2.8, 28.8, .95, 2], [-2.5, 3.5, 29, .85, 3]]) addBlob(b, { x, y: y + h, z, rx: r, ry: r * .42, rz: r * .9, hex: '#4d6240', seed: s, sub: 1 });
  for (let i = 0; i < 6; i++) addPolyFrustum(b, { cx: 1.5 + b.rng() * 5.5, cz: 27 + b.rng() * 4, y0: y - .22, y1: y - .19, r0: .3 + b.rng() * .2, r1: .28, sides: 6, hex: jitter(b, 0x5d7348, .1) });
}
// Chimneys of tile and clay, jar stand and a low persimmon by the wall.
for (const [x, z, h] of [[-15.4, -12.3, 1.9], [17.6, -12, 2.1]]) { const g = ground(x, z); addBox(b, x - .32, x + .32, g - .3, g + h, z - .32, z + .32, clay); for (const k of [.6, 1.2]) addBox(b, x - .34, x + .34, g + k, g + k + .1, z - .34, z + .34, HUE.tile); addBox(b, x - .42, x + .42, g + h, g + h + .12, z - .42, z + .42, HUE.ridge); }
{ const g = ground(-5, -14.5); addBox(b, -7.2, -3, g - .3, g + .35, -16, -13.6, stone); for (let i = 0; i < 5; i++) { const x = -6.5 + i * .75, z = -15.1 + (i % 2) * .7, r = .3 + b.rng() * .1; addPolyFrustum(b, { cx: x, cz: z, y0: g + .33, y1: g + .75, r0: r * .7, r1: r, sides: 6, hex: 0x4f3d33, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: g + .75, y1: g + 1.05, r0: r, r1: r * .7, sides: 6, hex: 0x574338 }); } }
{ const g = ground(-16, 7); addStrut(b, [-16, g - .2, 7], [-15.8, g + 1.8, 7.1], .16, 0x6a584a); for (const [x, h, z, r, s] of [[-15.2, 2.8, 7.4, 1.35, 4], [-16.7, 3.1, 6.6, 1.3, 5], [-15.9, 3.9, 7.1, 1.25, 6]]) { addStrut(b, [-15.8, g + 1.7, 7.1], [x, g + h, z], .08, 0x6a584a); addBlob(b, { x, y: g + h, z, rx: r, ry: r * .75, rz: r, hex: '#5f7345', seed: s, sub: 1, jit: .12 }); } }
await finishModel(b, id, { quantum: .002 });
