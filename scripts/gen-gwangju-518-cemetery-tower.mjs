// May 18th National Cemetery, Gwangju: the axis from the entrance gate to the
// memorial tower. Two matching square pillars, 40 m high, take the form of old
// flagpole supports, bend out in an elbow and hold a dark oval between them
// (dh.aks.ac.kr Gwangju wiki, ktriptips.com; photograph on visitkorea.or.kr). The entrance gate (Minju-ui Mun) stands on its mapped
// outline. The memorial gate (Chunyeommun), its place on the axis, the stairs
// and every size except the 40 m are estimated. Architecture only.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addQuad, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1997), id = 'gwangju-518-cemetery-tower', G = 4;   // G: ground at the pivot, half way along the axis
const C = { post: 0x8f8b82, stone: 0x99958b, paper: 0xc9c2ae, frame: 0x57483c, board: 0x6e5a48, wall: 0xc9c3b5, dado: 0x98938a, beam: 0x7d7a72, band: 0xa8a296, arm: 0x8a867c, arm2: 0x77736a, tip: 0xb3aea2, rafter: 0x7d776c, soffit: 0x69645b, gable: 0x9a9488, ceil: 0x7a756b, glass: 0x43525a };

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
  const w = size * ([...text].length * 1.04 + .5) / 2; bar(b, f, u - w - .07, u + w + .07, y - size * .3 - .07, y + size * 1.3 + .07, d - .1, d, C.tip); panel(b, f, u - w, u + w, y - size * .3, y + size * 1.3, d + .012, 0x24282a); signText(b, f, text, u, y, size, { d: d + .025, hex: 0xe6dfc8, gap: .12 });
}
const granite = 0xaaa69c, pale = 0xb9b5ab, darkStone = 0x6f6c66, ZT = -106, T = G + 10.7;   // tower axis and terrace level

// Terrace of the tower on the top of the slope, wider where the relief walls stand.
stoneBase(b, -17, 17, G + 7.2, T, -112, -91, { course: .8, block: 2.6, hex: granite, cap: .2, lip: .08 });
addBox(b, -16.9, 16.9, G + 4.5, G + 7.3, -111.9, -91.1, shade(granite, .7));
for (const s of BOTH) { const x0 = s > 0 ? 17 : -28.6, x1 = s > 0 ? 28.6 : -17; stoneBase(b, x0, x1, G + 7.2, T, -110.6, -98, { course: 1.1, block: 5.8, hex: granite, cap: .2, lip: .08 }); addBox(b, x0 + .1, x1 - .1, G + 4.5, G + 7.3, -110.5, -98.1, shade(granite, .7)); paving(b, x0 + .3, x1 - .3, -110.3, -98.3, T + .02, { size: 3.8, hex: pale, bed: false }); }
paving(b, -16.6, 16.6, -111.6, -91.4, T + .02, { size: 3.3, hex: pale, bed: false });
stoneBase(b, -5.2, 5.2, T, T + .3, ZT - 2.8, ZT + 3.6, { course: .3, block: 2, hex: pale, cap: .1, lip: .04 });
// Two slender shafts that lean together, swing out in an angular elbow round the
// oval and end in slanting tips. [height, inner edge, outer edge], from a photograph.
{
  const y0 = T + .3, K = [[0, 1.9, 3.75], [26.2, 1.4, 2.8], [28, 2.4, 4.05], [30.3, 1.25, 2.6], [38.9, .9, 2.15]], h = 38.9;
  const edge = (y, k) => { let i = 1; while (i < K.length - 1 && y > K[i][0]) i++; const [p, q] = [K[i - 1], K[i]]; return p[k] + (q[k] - p[k]) * (y - p[0]) / (q[0] - p[0]); }, deep = y => 1.6 - .65 * y / h;
  const lv = [0, 6.2, ...Array.from({ length: 13 }, (_, i) => 6.2 + (i + 1) * 20 / 13), 27.1, 28, 29.15, 30.3, ...Array.from({ length: 6 }, (_, i) => 30.3 + (i + 1) * 8.6 / 6)];
  const face = 0xb4b2ab, rim = 0xc6c4bd;
  for (const s of BOTH) {
    const quad = (hex, ...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), hex), P = (y, t, w, o = 0) => [s * mix(edge(y, 1), edge(y, 2), t), y0 + y, ZT + w * (deep(y) + o)];
    for (let i = 1; i < lv.length; i++) {
      const a = lv[i - 1], c = lv[i], hex = jitter(b, face, .05);
      quad(shade(rim, .97), P(a, 1, 1), P(a, 1, -1), P(c, 1, -1), P(c, 1, 1)); quad(rim, P(a, 0, -1), P(a, 0, 1), P(c, 0, 1), P(c, 0, -1));
      for (const w of BOTH) for (const [t0, t1, q] of [[0, .13, rim], [.13, .87, hex], [.87, 1, rim]]) { const v = [P(a, t0, w), P(a, t1, w), P(c, t1, w), P(c, t0, w)]; quad(q, ...(w > 0 ? v : v.reverse())); }
      // Fine courses on the front and back.
      if (i > 1) { const n = Math.max(1, Math.round((c - a) / 1.5)); for (const w of BOTH) for (let k = 0; k < n; k++) { const y = a + (c - a) * (k + .5) / n, v = [P(y - .035, .13, w, .012), P(y - .035, .87, w, .012), P(y + .035, .87, w, .012), P(y + .035, .13, w, .012)]; quad(shade(face, .74), ...(w > 0 ? v : v.reverse())); } }
    }
    // Rough blocks stand out of the lowest six metres.
    for (const w of BOTH) for (let r = 0; r < 14; r++) for (let k = 0; k < 4; k++) if ((r + k) % 2 === 0) { const a = .15 + r * .43, c = a + .36, u = .15 + k * .175, v = [P(a, u, w, .07), P(a, u + .17, w, .07), P(c, u + .17, w, .07), P(c, u, w, .07)]; quad(jitter(b, rim, .05), ...(w > 0 ? v : v.reverse())); }
    // Slanting tip, highest a little inside the inner edge.
    const Q = (t, y, w) => [s * mix(edge(h, 1), edge(h, 2), t), y0 + y, ZT + w * deep(h)], tip = [[0, 39.35], [.3, 39.7], [1, 38.9]];
    quad(rim, Q(0, h, -1), Q(0, h, 1), Q(0, 39.35, 1), Q(0, 39.35, -1));
    for (let i = 1; i < 3; i++) { const [p, q] = [tip[i - 1], tip[i]]; quad(rim, Q(p[0], p[1], 1), Q(q[0], q[1], 1), Q(q[0], q[1], -1), Q(p[0], p[1], -1)); for (const w of BOTH) { const v = [Q(p[0], h, w), Q(q[0], h, w), Q(q[0], q[1], w), Q(p[0], p[1], w)]; quad(face, ...(w > 0 ? v : v.reverse())); } }
  }
  // The oval: dark bronze, lying on its side between the elbows.
  const n = 20, m = 12, at = (i, k) => { const p = k / m * Math.PI, q = i / n * 2 * Math.PI, r = Math.sin(p); return [Math.sin(q) * r * 2.3, y0 + 28 - Math.cos(p) * 1.25, ZT + Math.cos(q) * r * 1.3]; };
  for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const hex = shade(0x4a473f, .85 + .3 * k / m); if (k === 0) addTri(b, at(i, 0), at(i + 1, 1), at(i, 1), hex); else if (k === m - 1) addTri(b, at(i, k), at(i + 1, k), at(i, m), hex); else addQuad(b, at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), hex); }
}
// Black altar table in front, low curved kerbs round it.
stoneBase(b, -1.7, 1.7, T + .72, T + 1, -95.1, -93.7, { course: .28, block: 3.4, hex: 0x33322f, cap: .1, lip: .06 }); for (const x of [-1.1, 1.1]) addBox(b, x - .3, x + .3, T, T + .74, -94.9, -93.9, 0x3b3936);
addBox(b, -.45, .45, T, T + .7, -93, -92.3, darkStone);
for (const s of BOTH) for (const [R, a0, a1] of [[5.2, .45, 1.25], [7.6, .62, 1.3]]) for (let i = 0; i < 5; i++) {
  const p = (r, k) => { const a = s * mix(a0, a1, k / 5); return [Math.sin(a) * r, 0, -101.5 + Math.cos(a) * r]; }, y = (v, h) => [v[0], T + h, v[2]], [a, c] = s > 0 ? [i, i + 1] : [i + 1, i], [A, B, C1, D] = [p(R + .4, a), p(R + .4, c), p(R, c), p(R, a)];
  addQuad(b, y(A, 0), y(B, 0), y(B, .5), y(A, .5), granite); addQuad(b, y(C1, 0), y(D, 0), y(D, .5), y(C1, .5), granite); addQuad(b, y(A, .5), y(B, .5), y(C1, .5), y(D, .5), pale);
  if (i === 0 || i === 4) { const v = [y(p(R, i ? 5 : 0), 0), y(p(R + .4, i ? 5 : 0), 0), y(p(R + .4, i ? 5 : 0), .5), y(p(R, i ? 5 : 0), .5)]; addQuad(b, ...((i ? s : -s) > 0 ? v : v.reverse()), granite); }
}
// Relief walls to both sides: pale granite with green bronze panels, one bend, a
// taller end block with a dark tablet. The reliefs themselves are left out.
for (const s of BOTH) {
  const run = [[5.2, -1.9, 0], [6.4, -1.9, 2.6], [14.4, -2.1, 2.6], [16.6, -1.3, 2.6], [24, -1.5, 2.6], [24.01, -1.5, 3], [27, -1.6, 3], [28.2, -1.6, 0]], d = .4;
  for (let i = 1; i < run.length; i++) {
    const [x0, w0, h0] = run[i - 1], [x1, w1, h1] = run[i]; if (x1 - x0 < .1) continue;
    const thick = i > 5 ? .75 : d, V = (x, w, y, k) => [s * x, T + y, ZT + w + k * thick], quad = (hex, ...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), hex);
    quad(pale, V(x0, w0, 0, 1), V(x1, w1, 0, 1), V(x1, w1, h1, 1), V(x0, w0, h0, 1)); quad(granite, V(x1, w1, 0, -1), V(x0, w0, 0, -1), V(x0, w0, h0, -1), V(x1, w1, h1, -1));
    quad(shade(pale, 1.05), V(x0, w0, h0, 1), V(x1, w1, h1, 1), V(x1, w1, h1, -1), V(x0, w0, h0, -1));
    const at = (t, y, o) => { const v = V(mix(x0, x1, t), mix(w0, w1, t), y, 1); v[2] += o; return v; }, tab = (t0, t1, y0, y1, o, hex) => quad(hex, at(t0, y0, o), at(t1, y0, o), at(t1, y1, o), at(t0, y1, o));
    if (i === 2 || i === 3 || i === 4) { const n = i === 3 ? 1 : 2; for (let k = 0; k < n; k++) { const a = (k + .04) / n, c = (k + .96) / n; tab(a, c, .42, 2.28, .03, 0x466f6c); for (let q = 0; q < 3; q++) tab(mix(a, c, q / 3 + .012), mix(a, c, (q + 1) / 3 - .004), .5, 2.2, .05, jitter(b, 0x6fa19b, .08)); } }
    if (i === 6) { tab(0, 0, 0, 0, 0, pale); quad(granite, V(x0, w0, 0, -1), V(x0, w0, 0, 1), V(x0, w0, 3, 1), V(x0, w0, 3, -1)); tab(.12, .9, .85, 2.6, .03, 0x2e3130); addBox(b, Math.min(s * 24.6, s * 26.6), Math.max(s * 24.6, s * 26.6), T, T + .5, ZT - .8, ZT - .2, granite); }
  }
}

// Paved way of the square, laid to the ground, and the stair behind the memorial gate.
{
  const line = [[-91, 10.7], [-88, 10.15], [-80, 9.75], [-75, 9.15], [-70, 8.35], [-65, 7.55], [-60, 6.75], [-55, 5.85], [-50, 4.95], [-45, 4.05], [-40, 3.3], [-35, 2.7], [-30, 2.25], [-24, 1.7], [-20, 1.55]], W = 6.2, w = W * 2 / 5;
  for (let i = 1; i < line.length; i++) for (let j = 0, n = Math.round((line[i][0] - line[i - 1][0]) / 2.6); j < n; j++) {
    const [p, q] = [line[i - 1], line[i]], g = .025, z0 = mix(p[0], q[0], j / n), z1 = mix(p[0], q[0], (j + 1) / n), a = G + mix(p[1], q[1], j / n), c = G + mix(p[1], q[1], (j + 1) / n);
    addQuad(b, [-W, c - .02, z1], [W, c - .02, z1], [W, a - .02, z0], [-W, a - .02, z0], 0x86827a);
    for (let k = 0; k < 5; k++) { const u = -W + k * w; addQuad(b, [u + g, c, z1 - g], [u + w - g, c, z1 - g], [u + w - g, a, z0 + g], [u + g, a, z0 + g], jitter(b, k === 2 ? pale : granite, .07)); }
    for (const s of BOTH) { const v = [[s * W, a - 1.6, z0], [s * W, a, z0], [s * W, c, z1], [s * W, c - 1.6, z1]]; addQuad(b, ...(s > 0 ? v : v.reverse()), shade(granite, .85)); }
  }
  for (let i = 0; i < 9; i++) { const y = G + 1.55 - i * .155, z = -20 + i * 1.05; addBox(b, -W, W, G - .8, y, z, z + 1.07, shade(granite, i % 2 ? .93 : 1.02)); }
}

// Memorial gate: three open bays between solid end bays, stone-coloured posts, tiled roof.
{
  const F = G + .35, z = -1; stoneBase(b, -8.6, 8.6, G - .3, F, z - 4, z + 4, { course: .5, block: 2.2, hex: granite, cap: .14, lip: .05 });
  addBox(b, -8.5, 8.5, G - 1.2, G - .28, z - 3.9, z + 3.9, granite);
  hall({ cz: z, U: 7.4, W: 2.7, F, P: 5.1, nx: 5, nz: 2, xs: [-7.4, -5.3, -1.95, 1.95, 5.3, 7.4], r: .3, round: 8, bracket: .75, X: 9.4, Z: 4.6, eave: F + 5.95, ridge: F + 9.1, gx: 6.1, zg: 2, lift: .5, pitch: .72, seg: 2, raf: .6, rh: .46, spec: { front: 'wooow', back: 'wooow', left: 'ww', right: 'ww' } });
  for (const s of BOTH) panel(b, wallFrame(s > 0 ? 'left' : 'right', -5.3 + .02, 0, z), -2.7, 2.7, F, F + 4.8, 0, C.wall);
  plaque(wallFrame('front', 2.7, 0, z), '추념문', 0, F + 4.95, .72, .95);
}
// Entrance gate on its mapped outline, 33.6 by 11 m at the eaves: three open bays, a closed room at each end.
{
  const F = G - .35, z = 106, U = 14.6, W = 3.6, xs = [-U, -9.2, -3.4, 3.4, 9.2, U];
  stoneBase(b, -U - 1.1, U + 1.1, G - 2.2, F, z - W - 1.2, z + W + 1.2, { course: .5, block: 2.2, hex: granite, cap: .16, lip: .05 });
  addBox(b, -U - 1, U + 1, 0, G - 2.15, z - W - 1.1, z + W + 1.1, shade(granite, .7));
  hall({ cz: z, U, W, F, P: 5.9, nx: 5, nz: 2, xs, r: .4, round: 8, bracket: .95, X: 16.8, Z: 5.55, eave: F + 6.95, ridge: F + 10.9, gx: 12.6, zg: 2.4, lift: .65, pitch: .82, seg: 2, raf: .7, rh: .56, spec: { front: 'wooow', back: 'wooow', left: 'ww', right: 'ww' } });
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'left' : 'right', -9.2 + .02, 0, z); panel(b, f, -W, W, F, F + 5.56, 0, C.wall); leaves(f, -.8, .8, F + .1, F + 2.5, 2, { v: 3, h: 5 }); }
  for (const s of BOTH) for (const side of ['front', 'back']) { const f = wallFrame(side, W, s * 11.9, z); bar(b, f, -1.3, 1.3, F + 1.2, F + 1.34, 0, .12, C.frame); panel(b, f, -1.2, 1.2, F + 1.34, F + 3.6, .08, C.glass); for (let k = 0; k < 5; k++) lath(f, -1.24 + k * .6, -1.16 + k * .6, F + 1.34, F + 3.6, 0, .13, C.frame); bar(b, f, -1.3, 1.3, F + 3.6, F + 3.74, 0, .12, C.frame); }
  plaque(wallFrame('front', W, 0, z), '민주의 문', 0, F + 5.75, .85, 1.1);
  for (const e of BOTH) for (let i = 0; i < 4; i++) { const y = F - .02 - i * .17, d = W + 1.25 + i * .36, a = z + e * d, c = z + e * (d + .38); addBox(b, -9.2, 9.2, G - 2.2, y, Math.min(a, c), Math.max(a, c), shade(pale, i % 2 ? 1 : .93)); }
}

await finishModel(b, id, { quantum: .004, fine: 1 });
