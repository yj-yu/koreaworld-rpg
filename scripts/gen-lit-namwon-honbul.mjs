// Honbul Literary Museum (Honbul Munhakgwan), Nobong village, Namwon, opened in
// 2004 for the writer Choi Myeong-hee: two one-storey hanok on a terraced
// slope. They stand on their mapped outlines: the L-shaped exhibition hall behind and to the left,
// and Kkotsimgwan with its raised pavilion floor on the right. The register
// gives 482 m2 on one floor. Bays, heights, joinery and the court are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(2004), id = 'lit-namwon-honbul';
const wood = 0x7a563b, dark = 0x43302a, board = 0x86603f, plaster = 0xddd5c4, stone = 0x969085, clay = 0xb3a88f;
const C = 5.7, UP = 7.1, FB = 7.8, FK = 8.1; // lower and upper court, hall floors; the pivot ground is y = 4.4
const low = () => 0;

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
  if (base) { const p = rot ? W : U, q = rot ? U : W, m = .55; stoneBase(b, cx - p - m, cx + p + m, low(cx - ex, cx + ex, cz - ez, cz + ez), F, cz - q - m, cz + q + m, { course: 1, block, hex: stone, cap: .13, lip: .03 }); }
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
  roof({ cx, cz, turn: !!rot, X, Z, eave, ridge, hip, gx, lift, pitch, seg, inset: over + .15, raf, light, r: .13 });
  if (!hip) for (const side of ['left', 'right']) {   // plastered gable over the end wall
    const f = frame(side, U), top = ridge - .22, at = u => top - (top - H - .1) * Math.min(1, Math.abs(u) / W);
    for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(0, H, 0), f(W, H, 0), f(W, at(W), 0), f(0, top, 0)] : [f(-W, H, 0), f(0, H, 0), f(0, top, 0), f(-W, at(W), 0)]), plaster);
    bar(b, f, -.09, .09, H, top, 0, .05, wood); bar(b, f, -W * .55, W * .55, H + (top - H) * .42, H + (top - H) * .42 + .12, 0, .06, wood);
  }
  return { F, H, U, W, line, frame, ridge };
}

// Field stone facing with uneven courses, for the terrace.
function rubble(f, u0, u1, y0, y1, w = 1.5, h = .7) {
  panel(b, f, u0, u1, y0, y1, 0, shade(stone, .42));
  const rows = Math.round((y1 - y0) / h), rh = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let u = u0 + .02; u < u1 - .1;) {
    const e = Math.min(u1 - .02, u + w * (.6 + b.rng() * .8)), t = j * rh + y0, k = () => b.rng() * .07;
    addQuad(b, f(u + k(), t + .02 + k(), .04), f(e - k(), t + .02 + k(), .04), f(e - k(), t + rh - .02 - k(), .04), f(u + k(), t + rh - .02 - k(), .04), jitter(b, stone, .2)); u = e + .03;
  }
}
// Terrace: high stone front towards the valley, court of pale earth, winter lawn.
const E = -5.65, X0 = -16.5, X1 = 27, Z0 = -13, Z1 = 26;
addBox(b, X0, X1, 0, C, Z0, Z1, shade(stone, .5));
const F = wallFrame('front', Z1);
rubble(F, X0, E - 3.6, 0, C - .16); rubble(F, E + 3.6, X1, 0, C - .16);
rubble(wallFrame('right', X1), -Z1, 5, 0, C - .16, 2.2, .95); rubble(wallFrame('left', -X0), 0, Z1, 0, C - .16, 2, .8);
for (const [a, c] of [[X0 - .08, E - 3.6], [E + 3.6, X1 + .08]]) for (let u = a; u < c - .1; u += (c - a) / Math.round((c - a) / 2.2)) addBox(b, u + .01, u + (c - a) / Math.round((c - a) / 2.2) - .01, C - .18, C + .04, Z1 - .5, Z1 + .09, jitter(b, 0xa8a196, .06));
const flat = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
flat(X0, X1, 0, Z1 - .5, C + .012, 0x9a8c74);
// Upper court, reaching along Kkotsimgwan, with its own low stone wall and steps.
const ZU = 4.5, XU = 9.8, ZK = 13.2;
addBox(b, X0, X1, C - .1, UP, Z0, ZU, shade(stone, .5)); addBox(b, XU, 15.5, C - .1, UP, ZU, ZK, shade(stone, .5));
flat(X0, 15.5, Z0, ZU, UP + .012, 0x9a8c74); flat(XU, 15.5, ZU, ZK, UP + .012, 0x9a8c74);
rubble(wallFrame('front', ZU), X0, E - 2.5, C, UP - .14, 1.5, .47); rubble(wallFrame('front', ZU), E + 2.5, XU, C, UP - .14, 1.5, .47); rubble(wallFrame('left', -XU), ZU, ZK, C, UP - .14, 1.5, .47); rubble(wallFrame('front', ZK), XU, 14.8, C, UP - .14, 1.5, .47); rubble(wallFrame('left', -X0), Z0, 0, C - .16, UP - .14, 1.6, .65); rubble(wallFrame('left', -X0), 0, ZU, C - .16, UP - .14, 1.6, .65);
for (const [p, q, u, v] of [[X0 - .06, E - 2.5, ZU - .4, ZU + .08], [E + 2.5, XU + .02, ZU - .4, ZU + .08], [XU - .08, XU + .4, ZU + .08, ZK], [XU - .08, 14.8, ZK - .3, ZK + .08], [X0 - .06, X0 + .35, -4, ZU - .4]]) addBox(b, p, q, UP - .16, UP + .06, u, v, 0xa8a196);
for (let k = 0; k < 8; k++) addBox(b, E - 2.45, E + 2.45, C, UP - (k + 1) * .155, ZU + k * .33, ZU + (k + 1) * .33, shade(0xa39c90, k % 2 ? 1.05 : .94));
for (const q of BOTH) addBox(b, E + q * 2.65 - .2, E + q * 2.65 + .2, C, UP + .06, ZU, ZU + .7, stone);
// Planted beds that take up the slope beside the halls.
let seed = 3;
for (const [x0, x1, z0, z1, y] of [[8.7, 14.75, -12.9, -4.3, 8.75], [12.9, 14.75, -4.25, 2.6, 7.95], [5.2, 8.65, -11, -8.6, 7.85]]) {
  addBox(b, x0, x1, UP, y - .06, z0, z1, 0x6f6450); rubble(wallFrame('front', z1 + .02), x0, x1, UP, y, 1.1, .4); rubble(wallFrame('left', -x0 + .02), z0, z1, UP, y, 1.1, .4);
  const n = Math.max(1, Math.round((x1 - x0) * (z1 - z0) / 12)); for (let k = 0; k < n; k++) addBlob(b, { x: x0 + .6 + b.rng() * (x1 - x0 - 1.2), y: y + .28, z: z0 + .7 + (k + .5) / n * (z1 - z0 - 1.4), rx: .95, ry: .52, rz: .7, midHex: k % 2 ? 0x434d33 : 0x5c5a3e, jit: .3, seed: seed += 7 });
}
for (const [a, c, d, e, y] of [[-14.2, E - 2.2, 8, 24.2, C], [E + 2.2, 9.2, 8, 13.4, C], [E + 2.2, 6.8, 13.4, 24.2, C], [-14.2, E - 2.2, -8.6, 3.4, UP], [E + 2.2, 4.4, -8.6, 3.4, UP]]) {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) flat(a + i * (c - a) / 3, a + (i + 1) * (c - a) / 3, d + j * (e - d) / 3, d + (j + 1) * (e - d) / 3, y + .05, jitter(b, 0x857a52, .02));
  for (const [p, q, u, v] of [[a - .16, a, d, e], [c, c + .16, d, e]]) addBox(b, p, q, y, y + .12, u, v, 0xa39c90);
}
// Slab path from the head of the stairs to the hall.
for (let j = 0; j < 22; j++) for (const s of BOTH) { const z = Z1 - 1.3 - j * 1.6, y = z > ZU ? C : UP; if (z < 8 && z > 3.6 || z < -10.6) continue; const w = 1.5 + b.rng() * .25; addQuad(b, [E + (s > 0 ? .06 : -w), y + .04, z + .74], [E + (s > 0 ? w : -.06), y + .04, z + .74], [E + (s > 0 ? w - .05 : -.06), y + .04, z - .72], [E + (s > 0 ? .06 : -w), y + .04, z - .72], jitter(b, 0xa29b8f, .12)); }
// Stairs down to the lane.
for (let k = 0; k < 28; k++) { const y = C - (k + 1) * .165; addBox(b, E - 2.9, E + 2.9, Math.max(0, y - .5), y, Z1 + k * .31, Z1 + (k + 1) * .31, shade(0xa39c90, k % 2 ? 1.05 : .93)); }
for (const s of BOTH) { // sloped cheeks
  const x = E + s * 3.25, a = x - .35, c = x + .35, z = Z1 + 28 * .31, yb = C - 28 * .165;
  addQuad(b, [a, C + .1, Z1 - .5], [a, yb + .1, z], [c, yb + .1, z], [c, C + .1, Z1 - .5], 0xaaa398);
  for (const [q, o] of [[a, -1], [c, 1]]) addQuad(b, ...(v => o > 0 ? v : v.reverse())([[q, 0, z], [q, 0, Z1], [q, C + .1, Z1], [q, yb + .1, z]]), shade(stone, .9));
  addQuad(b, [a, 0, z], [c, 0, z], [c, yb + .1, z], [a, yb + .1, z], shade(stone, .95));
}

// Exhibition hall: the long range faces the court, the wing comes forward.
const look = { over: 1.5, P: 2.75, raf: 1.5, seg: 2, pitch: 1, r: .13, lift: .42, block: 4.2 };
range({ ...look, cx: -8.8, cz: -18.1, X: 17.2, Z: 6.05, F: FB, R: 3.3, front: '---ddooddw', back: 'swswwsw', right: 'wsw', porch: 1.4 });
range({ ...look, cx: -21.2, cz: -16.8, rot: 1, X: 13.4, Z: 6.1, F: FB, R: 3.32, front: 'dwd----', back: 'wswwsww', left: 'wdw', right: 'wsw' });
const B = wallFrame('front', -18.1 + 4.55);
bar(b, B, E - 1.75, E + 1.75, FB + 1.92, FB + 2.62, .1, .2, 0x33261d); signText(b, B, '혼불문학관', E, FB + 2.04, .48, { d: .215, hex: 0xe6dcc2, gap: .2 });
// Kkotsimgwan with the pavilion floor on tall stones.
const K = range({ ...look, cx: 19.75, cz: 9.4, rot: -1, X: 14.55, Z: 5.85, F: FK, R: 3.15, front: 'wddooddd', back: 'wswswsw', left: 'wsw', right: 'wsw', porch: 1.2 });
{ const zc = 18.85, H = K.H, f0 = 8.95, xa = 8.95, xe = 15.6, za = 3.3, g = wallFrame('left', -12.3, 0, zc);
  roof({ cx: 15.2, cz: zc, X: 7.7, Z: 4.7, eave: H - .28, ridge: H + 2.25, lift: .42, pitch: 1, r: .13, seg: 2, inset: 1.5, raf: 1.5 });
  addBox(b, xa - .25, xe, f0 - .16, f0, zc - za - .25, zc + za + .25, board, 0, { bottom: true });
  addQuad(b, [xa, H, zc - za], [xe, H, zc - za], [xe, H, zc + za], [xa, H, zc + za], 0x54402f);
  for (const x of [xa, 12.2, xe - .1]) for (const s of [-1, 0, 1]) { if (s === 0 && x > 9) continue; const z = zc + s * za;
    addPolyFrustum(b, { cx: x, cz: z, y0: C, y1: C + 1.7, r0: .34, r1: .24, sides: 8, hex: stone }); addBox(b, x - .12, x + .12, C + 1.6, H, z - .12, z + .12, wood); }
  for (const [f, u0, u1] of [[wallFrame('front', zc + za), xa - .1, xe], [wallFrame('back', -(zc - za)), -xe, -xa + .1], [wallFrame('left', -xa), zc - za - .1, zc + za + .1]]) {
    bar(b, f, u0, u1, H - .34, H, -.1, .1, wood); bar(b, f, u0, u1, H - .62, H - .5, -.05, .05, wood);
    bar(b, f, u0, u1, f0 - .22, f0 + .02, .02, .32, wood);
    bar(b, f, u0, u1, f0 + .74, f0 + .81, .2, .3, wood); bar(b, f, u0, u1, f0 + .4, f0 + .45, .22, .28, dark);
    const n = Math.round((u1 - u0) / .82); for (let i = 0; i < n; i++) { const p = u0 + i * (u1 - u0) / n, q = p + (u1 - u0) / n; panel(b, f, p + .05, q - .05, f0 + .02, f0 + .4, .25, jitter(b, board, .1)); bar(b, f, p - .03, p + .03, f0, f0 + .76, .2, .3, wood); }
  }
  const p = wallFrame('front', zc + za); bar(b, p, 11.1, 13.7, H - .62, H - .02, .1, .2, 0x33261d); signText(b, p, '소살소살', 12.4, H - .5, .36, { d: .215, hex: 0xe6dcc2, gap: .2 }); }
{ const f = wallFrame('left', -15.4 + 0); bar(b, f, 5.6, 8.2, FK + 1.9, FK + 2.5, .1, .2, 0x33261d); signText(b, f, '꽃심관', 6.9, FK + 2.01, .38, { d: .215, hex: 0xe6dcc2, gap: .25 }); }
// Stone steps up to the floors.
for (const [x, w, z, y] of [[E, 4.6, -12.95, FB]]) for (let k = 0; k < 3; k++) addBox(b, x - w / 2, x + w / 2, UP, y - (k + 1) * .175, z + k * .32, z + (k + 1) * .32, shade(0xa39c90, k % 2 ? 1.05 : .94));
for (const z of [9.4]) for (let k = 0; k < 5; k++) addBox(b, 14.75 - (k + 1) * .34, 14.75 - k * .34, UP, FK - (k + 1) * .167, z - 1.6, z + 1.6, shade(0xa39c90, k % 2 ? 1.05 : .94));
// Name stone, benches, low evergreen shrubs, path lamps.
addPolyFrustum(b, { cx: 1.4, cz: 23.6, y0: C, y1: C + .35, r0: 1.5, r1: 1.35, sides: 8, hex: 0x8a8378 });
{ const f = wallFrame('front', 23.9); for (const [y0, y1, w0, w1] of [[C + .3, C + .95, 1.1, 1.2], [C + .95, C + 1.6, 1.2, .95]]) for (const [g, k] of [[f, 1], [wallFrame('back', -23.4), -1]]) addQuad(b, g(k * 1.4 - w0, y0, 0), g(k * 1.4 + w0, y0, 0), g(k * 1.4 + w1, y1, -.02), g(k * 1.4 - w1, y1, -.02), 0x7d776d);
  for (const s of BOTH) for (const [y0, y1, w0, w1] of [[C + .3, C + .95, 1.1, 1.2], [C + .95, C + 1.6, 1.2, .95]]) addQuad(b, ...(v => s > 0 ? v : v.reverse())([[1.4 + s * w0, y0, 23.9], [1.4 + s * w0, y0, 23.4], [1.4 + s * w1, y1, 23.4], [1.4 + s * w1, y1, 23.9]]), 0x736d64);
  addQuad(b, [.45, C + 1.6, 23.9], [2.35, C + 1.6, 23.9], [2.35, C + 1.6, 23.4], [.45, C + 1.6, 23.4], 0x8a8378); signText(b, f, '혼불', 1.4, C + .68, .55, { d: .02, hex: 0x2f2b27, gap: .3 }); }
for (const z of [12, 18]) { addBox(b, -14.95, -14.45, C + .38, C + .46, z - .9, z + .9, board); for (const s of BOTH) addBox(b, -14.9, -14.5, C, C + .38, z + s * .65 - .08, z + s * .65 + .08, stone); }
for (const [x, z, r] of [[-15.5, 25, .6], [-11.5, 25, .55], [.4, 25, .5], [12.6, 25.1, .5], [25.6, 25, .6]]) addBlob(b, { x, y: C + r * .62, z, rx: r * 1.25, ry: r * .8, rz: r * .8, midHex: seed % 2 ? 0x434d33 : 0x55573a, jit: .3, seed: seed += 7, sub: 1 });
for (const [x, z, UPY] of [[E - 2.7, 24.8], [E + 2.7, 24.8], [E - 2.7, 9.5], [E + 2.7, 9.5], [E - 2.7, -7, UP], [E + 2.7, -7, UP]]) { const C = UPY ?? 5.7; addBox(b, x - .11, x + .11, C, C + .78, z - .11, z + .11, 0x4c4a45); addBox(b, x - .1, x + .1, C + .52, C + .7, z - .125, z + .125, 0xffe2b0, GLOW); addBox(b, x - .16, x + .16, C + .78, C + .84, z - .16, z + .16, 0x3a3835); }
await finishModel(b, id, { fine: 1, quantum: .002 });
