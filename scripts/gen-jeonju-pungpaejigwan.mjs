// Pungpaejigwan, the state guest house of Jeonju (Treasure 583): a gabled
// main hall of 3 by 3 bays with column brackets, and two lower hipped-gable
// wings of 5 by 3 bays in one straight row (the east wing was rebuilt in 1999).
// The front follows a visitor photograph: free red columns along an open porch,
// green lattice doors set back between yellow panels, painted green beams with
// brackets, the black name board with cream Chinese letters filling most of the
// middle bay, and a long low stone platform. The row fills its mapped outline of
// 56.6 by 18.5 m; heights, depths and the back are estimated. One draw. Ground at the pivot is y = 1.6, higher to the west.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1473), id = 'jeonju-pungpaejigwan';
const red = 0x7a4032, wood = 0x6c4a38, dark = 0x4a2f27, green = 0x4f7462, plaster = 0xd3cab7, floor = 0x86654a, stone = 0x9a9488, door = 0x2f6656, yellow = 0xb38a3e, maroon = 0x6e332b;

// Letters as merged pixels of a 24 by 24 grid: x, y, w, h in base 26.
const GLYPH = {
  豐: '2CK12KK17229B2295EE15HE1F2194318J3185F22HF228I22EI22G431G831GA3154219421D4219621D621G62158219821D8215A219A21DA216611',
  沛: 'E21K992AJ929F5718561F9415E224G223I224931B931HI31332144215521371248115A116D113K11',
  之: '46F1BJA15D24B3237G32G7224G14F8133I139I31EA12DB12CC12BD12AE12I711G9117F119F115H11',
  館: '28K185E1D91D491C99266I52J924EF71EJ716223EC519641K6225B415E412J22G2135413KG1346127612B72129218F129G125J12KK12841165113711AK11',
};
function hanja(f, text, u, y, size, d, hex) {
  [...text].forEach((c, i) => {
    const s = size / 21, x = u + (i - (text.length - 1) / 2) * size * 1.06 - 12 * s, g = GLYPH[c];
    for (let k = 0; k < g.length; k += 4) {
      const [p, q, w, h] = [...g.slice(k, k + 4)].map(v => parseInt(v, 26));
      panel(b, f, x + p * s, x + (p + w) * s, y - (q + h) * s, y - q * s, d, hex);
    }
  });
}
// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = green, light = false, tip = 0xa98d6c, soffit = 0x54402f }) {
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
// Round column on a square stone.
function post(x, z, y0, y1, r) {
  addBox(b, x - r * 1.5, x + r * 1.5, y0 - .02, y0 + .16, z - r * 1.5, z + r * 1.5, shade(stone, 1.12));
  addPolyFrustum(b, { cx: x, cz: z, y0: y0 + .14, y1, r0: r * 1.04, r1: r * .9, sides: 7, hex: red, capTop: false });
}
const collar = (x, z, y, r) => { for (const [h, k, hex] of [[.1, 1.06, 0x34465a], [.05, 1.09, 0xc8c6bc]]) addPolyFrustum(b, { cx: x, cz: z, y0: y - h, y1: y + h, r0: r * k, r1: r * k, sides: 7, hex, capTop: false }); };
// Tall leaves with close upright bars and three bands of cross bars.
function leaves(f, u0, u1, y0, y1, n, d = 0, bars = 4, frame = dark) {
  const w = (u1 - u0) / n, sill = y0 + (y1 - y0) * .2;
  panel(b, f, u0, u1, y0, y1, d, frame);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .05, c = a + w - .1;
    panel(b, f, a, c, y0 + .05, sill - .06, d + .02, frame === dark ? 0x6b3d2c : shade(frame, 1.15));
    panel(b, f, a, c, sill, y1 - .06, d + .02, frame === dark ? 0xcfc4a8 : 0x9c9c88);
    for (let k = 1; k < bars; k++) panel(b, f, a + (c - a) * k / bars - .016, a + (c - a) * k / bars + .016, sill, y1 - .06, d + .035, frame);
    for (const t of bars > 5 ? [.08, .5, .92] : [.1, .9]) { const y = sill + (y1 - sill) * t; panel(b, f, a, c, y - .013, y + .013, d + .037, frame); }
  }
}
// A bracket block over each column.
function heads(f, us, y, h, reach) {
  for (const u of us) {
    bar(b, f, u - .2, u + .2, y, y + h * .4, 0, .3, red);
    bar(b, f, u - .11, u + .11, y + h * .3, y + h * .62, 0, reach, green);
    bar(b, f, u - .62, u + .62, y + h * .62, y + h, reach - .3, reach - .08, shade(green, 1.15));
    panel(b, f, u - .08, u + .08, y + h * .34, y + h * .58, reach + .01, 0xb89a5c);
  }
}

// Main hall: x -6.3 to 6.3, z -5.7 to 5.7.
{
  const F = 3.05, X = 6.3, Z = 5.7, H = F + 4.15, w = 2 * X / 3, xs = [0, 1, 2, 3].map(i => -X + i * w), zs = [-Z, -Z / 3, Z / 3, Z];
  stoneBase(b, -7.75, 7.75, .6, F, -7.3, 7.3, { course: .6, block: 2.2, hex: stone, cap: .18 });
  addBox(b, -7.75, 7.75, 1, 2.25, 7.3, 8.6, shade(stone, 1.1)); addBox(b, -1.7, 1.7, 1, 2.65, 7.3, 7.95, shade(stone, 1.15)); addBox(b, -2.1, .9, 1, 1.9, 8.6, 9, shade(stone, .9)); for (const u of [-5, -2.9, 2.9, 5]) panel(b, wallFrame('front', 7.48), u - .07, u + .07, F - .42, F - .28, 0, 0x2f2a26);
  // Door wall behind the porch, raised floor with a red edge.
  const DZ = 3.3; for (const x of xs) { post(x, DZ, F, H - .1, .24); collar(x, Z, H - .62, .26); } addBox(b, -X, X, F, F + .3, DZ, Z - .1, 0x7a4a3a, 0); bar(b, wallFrame('front', Z), -X, X, F + .06, F + .32, -.1, .08, 0x8a4438);
  panel(b, wallFrame('front', DZ - .05), -X, X, F + .3, H + 1.1, 0, maroon);
  for (const x of xs) for (const z of zs) if (Math.abs(x) > X - .1 || Math.abs(z) > Z - .1) post(x, z, F, H, .27);
  for (const [side, U, dist] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
    const f = wallFrame(side, dist), q = 2 * U / 3, us = [0, 1, 2, 3].map(i => -U + i * q), gable = side === 'left' || side === 'right';
    bar(b, f, -U, U, H - .42, H - .02, -.05, .17, green);
    for (const u of us) for (const s of BOTH) if (Math.abs(u + s * .42) < U) panel(b, f, u + s * .42 - .06, u + s * .42 + .06, H - .4, H - .04, .18, 0xa84f38);
    if (!gable) { heads(f, us, H, .95, .75); if (side === 'back') panel(b, f, -U, U, H, H + 1.1, 0, plaster); else { panel(b, f, -U, U, H, 9.4, -.05, 0x4a2b26); bar(b, f, -U, U, H + .72, H + .92, -.05, .16, shade(green, 1.1)); for (const u of us) { bar(b, f, u - .36, u + .36, H + .34, H + .56, .02, .34, shade(green, 1.2)); for (const k of BOTH) panel(b, f, u + k * .3 - .05, u + k * .3 + .05, H + .36, H + .54, .35, 0xb0694a); } } }
    for (let i = 0; i < 3; i++) {
      const a = us[i] + .24, c = us[i + 1] - .24;
      if (side === 'front') {
        const g = wallFrame('front', DZ); leaves(g, a + .5, c - .5, F + .42, H - .85, 4, .02, 6, door);
        for (const u of [a + .22, c - .22]) for (const [p, q] of [[F + .5, F + 1.85], [F + 2, H - .95]]) panel(b, g, u - .1, u + .1, p, q, 0, yellow);
        bar(b, g, a, c, H - .8, H - .68, -.02, .08, red); panel(b, g, a, c, H - .68, H - .05, 0, 0x2b2320);
        for (let k = 0; k < 9; k++) { const u = a + (c - a) * (k + .5) / 9; panel(b, g, u - .06, u + .06, H - .68, H - .05, .02, 0x8c4032); }
        // Carved spacer between the brackets.
        if (i !== 1) { const m = (a + c) / 2; bar(b, f, m - .12, m + .12, H, H + .6, .05, .2, green); bar(b, f, m - .34, m + .34, H + .22, H + .42, .05, .17, shade(green, 1.2)); panel(b, f, m - .07, m + .07, H + .1, H + .5, .21, 0xa84f38); }
        for (const [k, h] of [[0, 0x8f4b3c], [1, 0x3d5876], [2, 0xc0b8a4]]) for (const [e, z] of [[a, 1], [c, -1]]) { const u = e + z * (.45 + k * .13); panel(b, f, u - .05, u + .05, H - .4, H - .04, .185, h); }
      } else {
        const porch = gable && i === (side === 'left' ? 2 : 0), lo = porch && side === 'right' ? -DZ : a - .1, hi = porch && side === 'left' ? DZ : c + .1;
        if (porch) { const p = side === 'left' ? DZ : -Z, q = side === 'left' ? Z : -DZ; { const k = H - 1.5, h = yellow; panel(b, f, p, q, k, H - .42, .03, h); panel(b, (u, y, d) => f(-u, y, d), -q, -p, k, H - .42, -.03, h); bar(b, f, p, q, k - .16, k, -.06, .08, red); } }
        panel(b, f, lo, hi, F, H - .42, 0, plaster);
        bar(b, f, lo, hi, F + 1.25, F + 1.42, 0, .1, red); bar(b, f, lo, hi, F, F + .16, 0, .12, red);
        if (side === 'back' && i === 1) leaves(f, a + .5, c - .5, F + .1, F + 3, 2, .02);
      }
    }
    if (gable) {   // plaster gable with its posts and purlin ends
      const top = z => 13.15 - Math.abs(z) / 8.6 * 5.6 - 1;
      for (let i = 0; i < 6; i++) { const u0 = -U + U * i / 3, u1 = -U + U * (i + 1) / 3; addQuad(b, f(u0, H, 0), f(u1, H, 0), f(u1, top(u1), 0), f(u0, top(u0), 0), plaster); }
      for (const [u, y] of [[0, top(0)], [-q / 2, top(q / 2)], [q / 2, top(q / 2)]]) bar(b, f, u - .16, u + .16, H, y, 0, .1, red);
      for (const y of [H + .75, H + 2.3]) bar(b, f, -U * (y < H + 1 ? .92 : .5), U * (y < H + 1 ? .92 : .5), y, y + .22, 0, .12, red);
      for (const u of [0, -3, 3]) bar(b, f, u - .16, u + .16, top(u) - .1, top(u) + .25, 0, 1.45, shade(green, .9));
    }
  }
  addBox(b, -X, X, F, F + .06, -Z, Z, floor);
  roof({ X: 7.95, Z: 8.6, hip: false, eave: 8.1, ridge: 13.15, lift: .3, pitch: .66, inset: 2.8, raf: .9, rh: .62, r: .11 });
  // The great name board, tilted towards the visitor.
  const t = wallFrame('front', Z), f = (u, y, d = 0) => t(u, y, d + (y - H - .95) * .16 + .55), y = H + .3;
  bar(b, f, -1.85, 1.85, y - .62, y + .62, 0, .1, 0x4f6a60); panel(b, f, -1.74, 1.74, y - .5, y + .54, .11, 0x23211f);
  hanja(f, '館之沛豐', 0, y + .42, .8, .12, 0xe2d2ae);
}

// Wings: s -1 west, 1 east. Three open bays and two closed ones each.
for (const s of BOTH) {
  const F = s < 0 ? 3.4 : 2.6, cx = s * 18.1, X = 8.6, Z = 5.1, H = F + 3.35, w = 2 * X / 5;
  stoneBase(b, cx - 9.7, cx + 9.7, 0, F - .45, -6.5, 6.5, { course: .8, block: 3, hex: stone, cap: .16 });
  addBox(b, cx - X, cx + X, F - .5, F, -Z, Z, floor);
  const xs = Array.from({ length: 6 }, (_, i) => -X + i * w), zs = [-Z, -Z / 3, Z / 3, Z], shut = i => s < 0 ? i > 2 : i < 2;
  for (const x of xs) for (const z of zs) if (Math.abs(x) > X - .1 || Math.abs(z) > Z - .1) post(cx + x, z, F - .45, H, .22);
  for (const [side, U, dist, n] of [['front', X, Z, 5], ['back', X, Z, 5], ['left', Z, X, 3], ['right', Z, X, 3]]) {
    const f = wallFrame(side, dist, cx, 0), g = side === 'front' ? wallFrame(side, Z / 3, cx, 0) : f, q = 2 * U / n, us = Array.from({ length: n + 1 }, (_, i) => -U + i * q);
    bar(b, f, -U, U, H - .36, H, -.12, .14, green); bar(b, f, -U, U, H + .4, H + .66, -.1, .16, shade(red, .9)); panel(b, f, -U, U, H, H + .4, -.02, plaster);
    for (const u of us) { bar(b, f, u - .1, u + .1, H - .2, H + .22, 0, .5, shade(green, 1.1)); for (const k of BOTH) panel(b, f, u + k * .34 - .05, u + k * .34 + .05, H - .34, H - .02, .15, 0xa84f38); }
    bar(b, f, -U, U, F - .34, F + .02, -.1, .14, 0x6f4b38);
    for (let i = 0; i < n; i++) {
      const a = us[i] + .2, c = us[i + 1] - .2, inner = side === (s < 0 ? 'right' : 'left'), closed = side === 'front' ? shut(i) : side === 'back' || inner;
      if (!closed) continue;
      if (side === 'front' || (side === 'back' && i === 2)) { panel(b, g, a - .2, c + .2, F, H + .5, -.02, plaster); if (side === 'front') { const k = s < 0 ? c - .62 : a + .02; bar(b, g, a - .2, c + .2, H - .72, H - .58, 0, .09, maroon); bar(b, g, a - .2, c + .2, F, F + .14, 0, .1, maroon); for (const u of [k, k + .6]) panel(b, g, u - .06, u + .06, F, H - .72, .05, maroon); panel(b, g, k, k + .6, F + 1.25, F + 1.4, .05, maroon); const [p, r] = s < 0 ? [a, k - .1] : [k + .7, c]; leaves(g, p, r, F + .16, H - .75, 3, .01, 5, door); for (const u of [a - .2, c + .2]) bar(b, g, u - .15, u + .15, F, H, -.05, .16, red); } else leaves(f, a + .1, c - .1, F + .12, H - .75, 2, 0, 5); }
      else { panel(b, f, a - .1, c + .1, F, H - .36, 0, plaster); bar(b, f, a, c, F + 1.05, F + 1.2, 0, .08, red); }
    }
  }
  // Beams and boarded ceiling over the open floor, and the room wall beside it.
  for (const x of xs) addBox(b, cx + x - .16, cx + x + .16, H - .1, H + .34, -Z, Z, 0x6d4636, 0, { bottom: true });
  addBox(b, cx - X, cx + X, H + .6, H + .66, -Z, Z, 0x5b4034, 0, { bottom: true });
  const e = cx + (s < 0 ? xs[3] : xs[2]), v = wallFrame(s < 0 ? 'left' : 'right', 0, e, 0);
  { const [p, q] = s < 0 ? [-Z, Z / 3] : [-Z / 3, Z]; panel(b, v, p, q, F, H, 0, plaster); for (const u of s < 0 ? [-3.2, 0] : [0, 3.2]) leaves(v, u - 1.2, u + 1.2, F + .1, H - .7, 3, .02, 3, door); }
  for (const x of xs) collar(cx + x, Z, H - .5, .21);
  steps(b, { u: cx + s * w, w: 2.6, edge: 6.56, y0: s < 0 ? 2.7 : 1.4, y1: F - .45, n: 2, tread: .34, base: s < 0 ? 2 : .4, hex: stone, cheek: false });
  roof({ cx, X: 10.15, Z: 7.7, gx: 7.1, zg: 3.4, eave: H + .72, ridge: H + 4.55, lift: .5, pitch: 1, inset: 2.4, raf: 1.4, rh: .5, gable: 0x6d4335 });
}

// Keeper's house in the south-west corner, a plain gabled house on its outline.
{
  const cx = -24.6, cz = 18.8, F = 3.6, X = 4.7, Z = 3.1, H = F + 2.5;
  stoneBase(b, cx - 5.2, cx + 5.2, 2.2, F, cz - 3.7, cz + 3.7, { course: .7, block: 2.6, hex: stone, cap: .14 });
  for (const [side, U, dist, n] of [['front', X, Z, 4], ['back', X, Z, 4], ['left', Z, X, 2], ['right', Z, X, 2]]) {
    const f = wallFrame(side, dist, cx, cz), q = 2 * U / n;
    panel(b, f, -U, U, F, H, 0, plaster); bar(b, f, -U, U, H - .22, H, 0, .12, 0x6a4a38); bar(b, f, -U, U, F, F + .3, 0, .1, 0x6a4a38);
    for (let i = 0; i <= n; i++) bar(b, f, -U + i * q - .1, -U + i * q + .1, F, H, 0, .11, 0x6a4a38);
    if (side === 'front' || side === 'right') for (let i = 0; i < n; i++) if (side === 'front') leaves(f, -U + i * q + .4, -U + (i + 1) * q - .4, F + .3, H - .3, 2, .02);
    if (dist === X) for (const k of BOTH) { const o = [f(0, H, 0), f(k * U, H, 0), f(k * U, H + .4, 0), f(0, H + 1.9, 0)]; addQuad(b, ...(k > 0 ? o : o.reverse()), plaster); }
  }
  roof({ cx, cz, X: 5.6, Z: 4.3, hip: false, eave: H + .05, ridge: H + 2.45, lift: .2, pitch: 1, seg: 1, inset: 1.1, raf: 0, rh: .4 });
}
await finishModel(b, id, { quantum: .002, fine: 1 });
