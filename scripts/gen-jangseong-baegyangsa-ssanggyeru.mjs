// Ssanggyeru, the pavilion of Baegyangsa where two valley streams meet, repaired
// in 2009, with some 180 poem boards inside (dh.aks.ac.kr heritage wiki). It
// stands on its mapped outline of 14.6 by 11 m at the eaves. A photograph from the pond
// gives the front: 3 bays, short white stone posts, red posts and railing, olive
// brackets, a low slab. The depth, the back and the stair are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1370), id = 'jangseong-baegyangsa-ssanggyeru', G = 3;   // G: ground at the pivot
const C = { post: 0x983e2f, stone: 0x99948a, paper: 0xcfc4a6, frame: 0x8a3a2c, board: 0x3f6d5a, wall: 0xd2c6ac, dado: 0xa39883, beam: 0x2f6a56, band: 0x3c5a49, arm: 0x3b7560, arm2: 0x8a4030, tip: 0xcdb070, rafter: 0x3c7560, soffit: 0x54392c, gable: 0x7c3a2c, ceil: 0x3a5d50, motif: [0x9a3e2e, 0xc9a45a, 0x2f5f78], glass: 0x3b5564 };

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = wood, light = false, soffit = 0x54402f }) {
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
    // Tiles between the rolls: three rows in one piece where the slope is not cut by a hip.
    const whole = i => i >= 0 && i < n && top(-len + i * w) === 0 && top(-len + (i + 1) * w) === 0, start = Array.from({ length: n }, (_, i) => i).findIndex(whole);
    const span = i => !whole(i) ? 1 : (i - start) % 3 ? 0 : whole(i + 2) ? 3 : whole(i + 1) ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, HUE.roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (span(i)) { const e = -len + (i + span(i)) * w, t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      if (!light || sign > 0 && len === X) { const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse); }
    }
  };
  // Fascia, boarded soffit and painted rafters.
  const under = (len, edge) => {
    const n = len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, 0x43302a); addQuad(b, up(p, -.13), up(edge(u0, inset), -.13), up(edge(u1, inset), -.13), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), g = (u + len) / 2 / len * n, j = Math.min(n - 1, g | 0), on = d => { const v = edge(mix(-len, len, j / n), d), w = edge(mix(-len, len, (j + 1) / n), d); return v.map((c, k) => mix(c, w[k], g - j) - (k === 1 ? .13 : 0)); }, p = on(0), q = on(inset), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k) => [o[0] + a[0] * k, o[1] - .015, o[2] + a[2] * k];
      addQuad(b, v(p, -1.4), v(q, -1.4), v(q, 1.4), v(p, 1.4), i % 2 ? rafter : shade(rafter, .8));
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
// Tapered eight-sided post without end caps.
function post(x, z, y0, y1, r, hex = C.post, n = 7, top = .9) {
  const p = (i, y, q) => { const a = (i + .5) / n * 2 * Math.PI; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; };
  for (let i = 0; i < n; i++) addQuad(b, p(i, y0, r), p(i + 1, y0, r), p(i + 1, y1, r * top), p(i, y1, r * top), hex);
}
// Square foundation stone, open below.
function pad(x, z, y0, y1, r, hex = C.stone) {
  const p = (i, y, q) => [x + (i % 4 === 0 || i % 4 === 3 ? -q : q), y, z + (i % 4 < 2 ? q : -q)];
  for (let i = 0; i < 4; i++) addQuad(b, p(i, y0, r * 1.12), p(i + 1, y0, r * 1.12), p(i + 1, y1, r), p(i, y1, r), hex);
  flat(x - r, x + r, z - r, z + r, y1, hex);
}
// Side frames of a hall centred on (cx, cz).
const sides = (cx, cz, U, W) => [['front', wallFrame('front', W, cx, cz), U], ['back', wallFrame('back', W, cx, cz), U], ['right', wallFrame('right', U, cx, cz), W], ['left', wallFrame('left', U, cx, cz), W]];
const flat = (x0, x1, z0, z1, y, hex, up = 1) => up > 0 ? addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex) : addQuad(b, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex);
// Timber on a wall: face and top only.
function lath(f, u0, u1, y0, y1, d0, d1, hex) { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, 0), f(u0, y1, 0), hex); }
// Lattice leaves: v verticals and h rails over paper, a board panel below.
function leaves(f, u0, u1, y0, y1, n, { v = 4, h = 6, solid = .26, bucket = 0, paperHex = C.paper } = {}) {
  const w = (u1 - u0) / n, m = y0 + (y1 - y0) * solid;
  panel(b, f, u0, u1, y0, y1, .02, C.frame);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .05, c = u0 + (i + 1) * w - .05;
    if (solid) panel(b, f, a + .03, c - .03, y0 + .07, m - .05, .036, C.board);
    panel(b, f, a, c, m, y1 - .06, .034, paperHex, bucket);
    for (let k = 1; k < v; k++) { const u = a + (c - a) * k / v; panel(b, f, u - .016, u + .016, m, y1 - .06, .05, C.frame); }
    for (let k = 1; k < h; k++) { const y = m + (y1 - .06 - m) * k / h; panel(b, f, a, c, y - .016, y + .016, .052, C.frame); }
  }
}
// One storey under a roof. Specs give one letter per bay: o open, l four leaves,
// d two leaves, s window, w plaster, b boards, g glass. U, W: half size on the column lines.
function hall({ cx = 0, cz = 0, U, W, F, P, nx, nz, xs, r = .22, spec = {}, bracket = .7, sets = 1, inner = false, ceil = C.ceil, foot = true, y0 = F, light = false, round = 7, ...rf }) {
  const H = F + P, us = xs || Array.from({ length: nx + 1 }, (_, i) => -U + 2 * U * i / nx), ws = Array.from({ length: nz + 1 }, (_, i) => -W + 2 * W * i / nz);
  us.forEach((u, i) => ws.forEach((w, j) => {
    const edge = i % us.length === 0 || i === us.length - 1 || j === 0 || j === nz; if (!edge && !inner) return;
    post(cx + u, cz + w, y0, H, r, C.post, round);
    if (foot) pad(cx + u, cz + w, y0 - .1, y0 + .16, r * 1.5);
  }));
  flat(cx - U, cx + U, cz - W, cz + W, H + .02, ceil, -1);
    // Height of the roof over a wall, so that the band closes against the boarded eaves.
  const R = { X: U + 1.6, Z: W + 1.6, eave: H + bracket + .1, ridge: H + 3, ...rf }, under = side => { const t = (side === 'front' || side === 'back' ? W : R.hip === false ? 0 : R.zg + (U - R.gx) / (R.X - R.gx) * (R.Z - R.zg)) / R.Z; return R.ridge - (R.ridge - R.eave) * (1.3 * t - .3 * t * t) - .06; };
  R.inset = Math.max(R.inset || 0, R.X - U, R.Z - W) + .03;
  for (const [side, f, half] of sides(cx, cz, U, W)) {
    const line = side === 'front' || side === 'back' ? us : ws, n = line.length - 1, s = spec[side] || 'o'.repeat(n);
    bar(b, f, -half, half, H - .34, H, -.12, .12, C.beam);
    for (let i = 0; i < n; i++) {
      const a = line[i], c = line[i + 1], m = (a + c) / 2, L = c - a, A = a + r * .8, E = c - r * .8;
      if (C.motif) for (const q of BOTH) C.motif.forEach((x, k) => { const u = q < 0 ? a + r + .12 + k * .15 : c - r - .12 - k * .15; panel(b, f, u - .05, u + .05, H - .31, H - .03, .13, x); });
      const t = s[i]; if (t === 'o' || !t) continue;
      if (t !== 'g') panel(b, f, a, c, F, H - .34, 0, jitter(b, C.wall, .03));
      if (t === 'g') { panel(b, f, a, c, F, H - .34, 0, C.glass, C.lit ? GLOW : 0); bar(b, f, a, c, F, F + .3, 0, .06, C.frame); for (let k = 1; k < 4; k++) bar(b, f, a + L * k / 4 - .04, a + L * k / 4 + .04, F + .3, H - .34, 0, .06, C.frame); bar(b, f, a, c, H - 1.1, H - 1.02, 0, .06, C.frame); continue; }
      if (t === 'l' || t === 'd') { const g = t === 'l' ? Math.min(L / 2 - r - .12, 1.9) : Math.min(L / 2 - r - .2, .95); leaves(f, m - g, m + g, F + .16, H - .62, t === 'l' ? 4 : 2, { v: t === 'l' ? 4 : 3, h: 6 }); lath(f, A, E, F, F + .16, 0, .1, C.frame); lath(f, A, E, H - .62, H - .5, 0, .08, C.frame); }
      if (t === 's') { lath(f, A, E, F + 1.1, F + 1.24, 0, .08, C.frame); leaves(f, m - .8, m + .8, F + 1.24, H - .8, 2, { solid: 0, v: 4, h: 5 }); lath(f, A, E, H - .8, H - .68, 0, .08, C.frame); panel(b, f, A, E, F, F + 1.1, .012, C.dado); }
      if (t === 'w') { lath(f, A, E, F + P * .46, F + P * .46 + .14, 0, .06, C.frame); lath(f, A, E, F, F + .14, 0, .08, C.frame); lath(f, m - .07, m + .07, F + .14, F + P * .46, 0, .05, C.frame); }
      if (t === 'b') { lath(f, A, E, F, F + .16, 0, .1, C.frame); const g = Math.min(L / 2 - r - .1, 1.5), q = Math.round(g * 3); panel(b, f, m - g, m + g, F + .16, H - .7, .015, C.soffit); for (let k = 0; k < q; k++) panel(b, f, m - g + 2 * g * k / q + .015, m - g + 2 * g * (k + 1) / q - .015, F + .16, H - .7, .03, jitter(b, C.board, .12)); for (const y of [F + .8, H - 1.4]) panel(b, f, m - g, m + g, y, y + .1, .045, C.frame); }
    }
        if (bracket) {   // boarded band with one bracket on every column, and between them if sets > 1
      panel(b, f, -half, half, H, Math.max(H + bracket, under(side)), 0, C.band);
      for (let i = 0; i < n * sets + 1; i++) {
        const k = Math.min(n - 1, i / sets | 0), u = line[k] + (line[k + 1] - line[k]) * (i / sets - k);
        const h = bracket; if (h < .5) { bar(b, f, u - .1, u + .1, H + h * .3, H + h * .95, 0, .62, C.arm); panel(b, f, u - .075, u + .075, H + h * .38, H + h * .87, .63, C.tip); continue; }
        bar(b, f, u - .11, u + .11, H + h * .08, H + h * .48, 0, .5, C.arm); panel(b, f, u - .08, u + .08, H + h * .13, H + h * .43, .51, C.tip);
        bar(b, f, u - .46, u + .46, H + h * .48, H + h * .66, .3, .5, C.arm2); bar(b, f, u - .11, u + .11, H + h * .62, H + h * .98, 0, .85, C.arm); panel(b, f, u - .08, u + .08, H + h * .67, H + h * .93, .86, C.tip);
      }
    }
  }
    roof({ cx, cz, rafter: C.rafter, soffit: C.soffit, gable: C.gable, light, ...R });
  }
// Railing with a boarded skirt along one side of an upper floor.
function railing(f, u0, u1, y, h = .85) {
  bar(b, f, u0, u1, y + h - .07, y + h, -.05, .05, C.post); bar(b, f, u0, u1, y, y + .08, -.05, .05, C.frame); 
  panel(b, f, u0, u1, y + .08, y + .36, 0, C.board); addQuad(b, f(u1, y + .08, -.01), f(u0, y + .08, -.01), f(u0, y + .36, -.01), f(u1, y + .36, -.01), C.board);
  const n = Math.max(1, Math.round((u1 - u0) / .9)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - .05, u + .05, y + .08, y + h - .07, .055, C.frame); addQuad(b, f(u + .05, y + .43, -.045), f(u - .05, y + .43, -.045), f(u - .05, y + h - .07, -.045), f(u + .05, y + h - .07, -.045), C.frame); }
}
// Name board: dark field, pale frame, letters.
function plaque(f, text, u, y, size, d) {
  const w = size * ([...text].length * 1.04 + .5) / 2; bar(b, f, u - w - .07, u + w + .07, y - size * .3 - .07, y + size * 1.3 + .07, d - .1, d, C.tip); panel(b, f, u - w, u + w, y - size * .3, y + size * 1.3, d + .012, 0x24282a); signText(b, f, text, u, y, size, { d: d + .025, hex: 0xc39c4e, gap: .12 });
}
const U = 4.4, W = 3, F = G + 1.05, F2 = F + 2.15, O = .8, X0 = -U - O, XS = X0 - 1.35;
// A thin granite slab on a bank of rubble, open to the pond (photograph on visitkorea.or.kr).
stoneBase(b, XS - .3, U + 1.2, F - .32, F, -W - 1.2, W + 1.3, { course: .32, block: 1.9, hex: 0xbdb8ab, cap: .08, lip: .05 });
addBox(b, XS - .2, U + 1.1, 0, F - .3, -W - 1.1, W + 1.2, shade(C.stone, .62));
for (const [side, half, d, off] of [['front', (U + 1.2 - XS + .3) / 2, W + 1.2, 0], ['back', (U + 1.2 - XS + .3) / 2, W + 1.1, 0], ['right', W + 1.2, U + 1.1, 0]]) {
  const f = wallFrame(side, d, side === 'right' ? 0 : (U + 1.2 + XS - .3) / 2, 0);
  for (let r = 0; r < 4; r++) for (let u = -half + (r % 2) * .3; u < half - .3;) { const w = Math.min(half - u, .6 + b.rng() * .75), y1 = F - .34 - r * .5, y0 = y1 - .46, m = .08 + b.rng() * .12, k = .07, hex = jitter(b, 0x8e897d, .16), q = (a, y, e) => f(a, y, e), A = u + .03, B = u + w - .03;
    addQuad(b, q(A + k, y0 + k, m), q(B - k, y0 + k, m), q(B - k, y1 - k, m), q(A + k, y1 - k, m), hex); addQuad(b, q(A + k, y1 - k, m), q(B - k, y1 - k, m), q(B, y1, 0), q(A, y1, 0), shade(hex, 1.1)); u += w; }
}
// Short square stone posts, whitish and slightly tapered; a round red post stands on each.
for (let i = 0; i < 4; i++) for (const w of [-W, 0, W]) { const x = -U + i * U * 2 / 3; pad(x, w, F, F + 1.02, .36, 0xc6c2b6); post(x, w, F + 1, F2 - .5, .29, C.post, 8, 1); }
// Floor frame: cross beams, joist ends, boards.
for (const w of [-W, 0, W]) addBox(b, -U - .7, U + .7, F2 - .5, F2 - .2, w - .13, w + .13, 0x6d2f25);
for (let i = 0; i < 4; i++) { const x = -U + i * U * 2 / 3; addBox(b, x - .12, x + .12, F2 - .46, F2 - .2, -W - .75, W + .75, 0x6d2f25); }
addBox(b, -U - O - .06, U + O + .06, F2 - .22, F2, -W - O - .06, W + O + .06, C.post);
// Railing: a red skirt of boards with dark slits, a cream lotus band, posts and a top rail.
function gallery(f, u0, u1) {
  const n = Math.max(1, Math.round((u1 - u0) / .6)), w = (u1 - u0) / n;
  bar(b, f, u0, u1, F2, F2 + .12, -.05, .06, C.post); panel(b, f, u0, u1, F2 + .12, F2 + .68, 0, C.post); addQuad(b, f(u1, F2 + .12, -.02), f(u0, F2 + .12, -.02), f(u0, F2 + .68, -.02), f(u1, F2 + .68, -.02), 0x7a3327);
  bar(b, f, u0, u1, F2 + .98, F2 + 1.08, -.05, .05, C.post);
  for (let i = 0; i <= n; i++) { const u = u0 + i * w; bar(b, f, u - .035, u + .035, F2 + .12, F2 + 1, -.04, .06, i === n || !i ? C.post : 0xc9b88e); if (i < n) { panel(b, f, u + .06, u + w - .06, F2 + .5, F2 + .68, .015, 0xc9b88e); panel(b, f, u + .17, u + w - .17, F2 + .54, F2 + .62, .025, 0x26211d); } }
}
for (const [side, f, h] of sides(0, 0, U + O, W + O)) for (const [a, c] of side === 'left' ? [[-h, h - 1.7]] : [[-h, h]]) gallery(f, a, c);
hall({ U, W, F: F2, P: 2.75, nx: 3, nz: 2, r: .22, round: 8, foot: false, bracket: .72, sets: 1, X: 7.3, Z: 5.55, eave: F2 + 3.62, ridge: F2 + 7.05, gx: 3.65, zg: 2.4, lift: .72, pitch: .56, seg: 3, inset: 2.6, raf: .42, rh: .5 });
// Poem boards hung inside, above head height, on all four sides.
for (const [side, f, h] of sides(0, 0, U, W)) {
  const n = side === 'front' || side === 'back' ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const u = -h + (i + .5) * 2 * h / n, w = h / n * .8, y = F2 + 1.95, d = -.3, q = (a, y0, e) => f(a, y0, e);
    addQuad(b, q(u + w, y, d), q(u - w, y, d), q(u - w, y + .42, d + .08), q(u + w, y + .42, d + .08), 0xb9a67c); addQuad(b, q(u + w - .05, y + .05, d - .015), q(u - w + .05, y + .05, d - .015), q(u - w + .05, y + .37, d + .055), q(u + w - .05, y + .37, d + .055), jitter(b, 0x2b2f2f, .25));
    for (let k = 0; k < 4; k++) { const x = u + w - .12 - k * (2 * w - .24) / 3.4; addQuad(b, q(x, y + .09, d - .025), q(x - .035, y + .09, d - .025), q(x - .035, y + .33, d + .035), q(x, y + .33, d + .035), 0xc9bd9c); }
    addQuad(b, q(u - w, y, d + .02), q(u + w, y, d + .02), q(u + w, y + .42, d + .1), q(u - w, y + .42, d + .1), 0x5e4632);
  }
}
plaque(wallFrame('front', W), '쌍계루', 0, F2 + 2.72, .5, .95);
// Stair on the west side: a landing at the pond end, a flight down to the north, red boards below.
{
  const n = 10, z1 = W + O, z0 = z1 - 1.7, len = 3.3, m = (X0 + XS) / 2; addBox(b, XS, X0, F2 - .2, F2, z0, z1, C.post);
  gallery(wallFrame('front', z1 - .03, m), XS - m, X0 - m); gallery(wallFrame('left', -XS - .03, 0, 0), z0, z1);
  for (let i = 0; i < n; i++) { const y = F2 - (F2 - F) * (i + 1) / (n + 1), z = z0 - (i + .5) * len / n; addBox(b, XS + .06, X0 - .06, y - .07, y, z - .17, z + .17, 0x7a4a34); }
  panel(b, wallFrame('front', z1 - .1, m), XS - m + .1, X0 - m, F, F2 - .2, 0, 0x6d2f25); addBox(b, XS, XS + .2, F, F2 - .2, z1 - .22, z1 - .02, C.post);
  for (const x of [XS + .04, X0 - .04]) { for (const k of BOTH) { const v = [[x, F, z0], [x, F, z0 - len], [x, F + .15, z0 - len], [x, F2, z0]], w = [[x, F, z1 - .1], [x, F, z0], [x, F2 - .2, z0], [x, F2 - .2, z1 - .1]]; for (const q of [v, w]) addQuad(b, ...((x < m ? k : k) > 0 ? q : [...q].reverse()).map(p => [p[0] + (k > 0 ? -.02 : .02), p[1], p[2]]), 0x6d2f25); }
    addStrut(b, [x, F2 + 1, z0], [x, F + 1, z0 - len], .05, C.post); for (const t of [0, .33, .66, 1]) addStrut(b, [x, F2 + (F - F2) * t, z0 - len * t], [x, F2 + (F - F2) * t + 1, z0 - len * t], .05, C.post); }
}

await finishModel(b, id, { quantum: .001, fine: 1 });
