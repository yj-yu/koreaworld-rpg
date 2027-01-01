// Sinheung-dong Japanese style house, Gunsan (Hirotsu house, 1925, Registered
// Heritage 183): a timber house of two storeys and 381.66 square metres. L-shaped
// wings stand side by side, joined by a two-storey vault block, with a Japanese
// garden (pond, stone pagoda, stone lantern). An aerial picture shows the main
// roof as one long gable whose ridge runs from front to back, and a lower wing
// behind it, turned by a third of a right angle along the plot wall. A photograph
// shows the ochre gable in a dark timber frame above red street walls on a
// granite foot. Storey heights, windows, weatherboards, the wings' roof slopes and
// the garden plan are estimated. One draw.
// Ground at the pivot is y = 1.3; it falls half a metre to the right.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1925), id = 'gunsan-sinheungdong-house';
const timber = 0x4b3a2e, dark = 0x352a23, plaster = 0xcfc8b6, stone = 0x8f8a80, wood = timber, glass = 0x58676b, pale = 0xa39277, sided = 0x5f4a39, ochre = 0xb39a6e, red = 0x82443a;

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, a: rot = 0, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = timber, light = false, tip = 0xa98d6c, soffit = 0x54402f, tile = HUE.tile, roll = HUE.roll }) {
  const ca = Math.cos(rot), sa = Math.sin(rot), at = (x, y, z) => [cx + x * ca + z * sa, y, cz - x * sa + z * ca];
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
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (hip || i % 2 === 0) { const e = hip ? u1 : Math.min(len, u1 + w), t = top(e); put(sign, jitter(b, tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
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
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, 0x74797b], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), 0x6a6f72); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), 0x6a6f72);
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

// Sliding windows: n leaves of glass behind a thin timber grid.
function windows(f, u0, u1, y0, y1, n, rows, d = .02) {
  const w = (u1 - u0) / n;
  rail(f, u0 - .08, u1 + .08, y0 - .1, y0, .14); rail(f, u0 - .08, u1 + .08, y1, y1 + .1, .12);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w;
    panel(b, f, a, c, y0, y1, d, i % 2 ? shade(pale, .95) : pale);
    panel(b, f, a + .06, c - .06, y0 + .06, y1 - .06, d + .012, jitter(b, glass, .12));
    panel(b, f, (a + c) / 2 - .016, (a + c) / 2 + .016, y0 + .06, y1 - .06, d + .024, pale);
    for (let k = 1; k < rows; k++) { const y = y0 + (y1 - y0) * k / rows; panel(b, f, a + .06, c - .06, y - .014, y + .014, d + .026, pale); }
  }
}
function rail(f, u0, u1, y0, y1, d) { panel(b, f, u0, u1, y0, y1, d, timber); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), timber); }

// One block of rooms, turned by a. Levels go up from the floor; every level has
// a height, a skin (w weatherboards under plaster, o ochre plaster, v vault) and its windows on each side:
// [side, centre, width, sill, head, leaves, rows].
function block({ cx, cz, a = 0, X, Z, F, low = 0, levels, lap = .34 }) {
  const c = Math.cos(a), s = Math.sin(a), T = ([x, y, z]) => [cx + x * c + z * s, y, cz - x * s + z * c];
  let y = F;
  for (const [side, U, d] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) { const w = wallFrame(side, d + .12), f = (u, v, e = 0) => T(w(u, v, e)); if (F > low) { panel(b, f, -U - .12, U + .12, low, F, 0, stone); addQuad(b, f(-U - .12, F, 0), f(U + .12, F, 0), f(U + .12, F, -.14), f(-U - .12, F, -.14), shade(stone, 1.1)); for (let u = -U + 1; u < U - .6; u += 2) panel(b, f, u, u + .7, F - .34, F - .12, .012, dark); } }
  for (const { h, skin, wins = [], x = X, z = Z } of levels) {
    for (const [side, U, d] of [['front', x, z], ['back', x, z], ['left', z, x], ['right', z, x]]) {
      const w = wallFrame(side, d), f = (u, v, e = 0) => T(w(u, v, e)), foot = skin === 'w' ? h - .75 : skin === 'o' ? .72 : .9;
      panel(b, f, -U, U, y + foot, y + h, 0, skin === 'o' ? ochre : plaster);
      const n = Math.round(foot / lap);   // boards lap over each other: each leans out at its foot
      if (skin !== 'v') for (let i = 0; i < n; i++) { const p = y + foot * i / n, q = y + foot * (i + 1) / n; addQuad(b, f(-U, p, .05), f(U, p, .05), f(U, q, .012), f(-U, q, .012), jitter(b, sided, .13)); addQuad(b, f(-U, p, 0), f(U, p, 0), f(U, p, .05), f(-U, p, .05), dark); }
      else panel(b, f, -U, U, y, y + foot, 0, plaster);
      const m = Math.max(2, Math.round(U / 1.9)); if (skin !== 'v') for (let i = 0; i <= m; i++) { const u = -U + 2 * U * i / m; panel(b, f, u - .08, u + .08, y, y + h, .07, timber); }
      rail(f, -U, U, y + h - .2, y + h, .09); if (skin !== 'v') rail(f, -U, U, y + foot, y + foot + .1, .08);
      for (const [q, u, wide, y0, y1, k, r, kind] of wins) if (q === side) {
        if (kind) { panel(b, f, u - wide / 2 - .1, u + wide / 2 + .1, y + y0 - .1, y + y1 + .1, .06, shade(plaster, .8)); for (const t of BOTH) panel(b, f, u + t * wide / 4 - wide / 4 + .02, u + t * wide / 4 + wide / 4 - .02, y + y0, y + y1, .1, 0x3f4a47); }
        else windows(f, u - wide / 2, u + wide / 2, y + y0, y + y1, k, r, .09);
      }
    }
    y += h;
  }
  return { y, T };
}
// Lean-to eaves of tiles round a block: from the wall out by e, mitred at m0 and m1.
function skirt(f, u0, u1, y, e, drop, m0 = e, m1 = e) {
  const n = Math.max(2, Math.round((u1 - u0) / .62)), w = (u1 - u0) / n, low = y - drop;
  addQuad(b, f(u0, low, e), f(u1, low, e), f(u1 - m1, y, 0), f(u0 + m0, y, 0), HUE.tile);
  for (let i = 0; i <= n; i++) {
    const u = u0 + i * w, t = Math.min(1, m0 ? (u - u0) / m0 : 1, m1 ? (u1 - u) / m1 : 1), d = e * (1 - t), v = low + drop * t;
    if (t > .06) for (const s of BOTH) { const q = [f(u, low + .13, e), f(u + s * .1, low, e), f(u + s * .1, v, d), f(u, v + .13, d)]; addQuad(b, ...(s > 0 ? q : q.reverse()), s > 0 ? HUE.roll : shade(HUE.roll, .84)); }
  }
  addQuad(b, f(u0, low - .12, e), f(u1, low - .12, e), f(u1, low, e), f(u0, low, e), dark);
  addQuad(b, f(u0 + m0, low - .12, 0), f(u1 - m1, low - .12, 0), f(u1, low - .12, e), f(u0, low - .12, e), 0x54402f);
}

// Main wing: ground floor x -7.2 to 2.8 and z -10.4 to 4.4, the upper floor set
// back under one long gable roof, tiled lean-to eaves between the storeys.
const F = 1.95, h1 = 3, h2 = 2.7, G = 1.3;
{
  const cx = -2.2, y = F + h1, X = 4.15, Z = 6.35, cz = -3.75, zf = cz + Z;
  block({ cx, cz: -3, X: 5, Z: 7.4, F, low: .7, levels: [{ h: h1, skin: 'w', wins: [
    ['front', -2.7, 2.6, .8, 2.1, 3, 3], ['right', -4, 6.2, .12, 2.15, 6, 4], ['left', -4.6, 2.4, .9, 2.1, 3, 3], ['left', 0, 2.4, .9, 2.1, 3, 3], ['left', 4.6, 1.8, .9, 2.1, 2, 3], ['back', 2.6, 1.8, 1, 2.1, 2, 3]] }] });
  block({ cx, cz, X, Z, F: y, low: y, levels: [{ h: h2, skin: 'o', wins: [
    ['front', .6, 4, .78, 2.05, 4, 3], ['right', -3.4, 4.6, .78, 2.05, 5, 3], ['right', 2.6, 2.6, .78, 2.05, 3, 3], ['left', -3.2, 2.6, .78, 2.05, 3, 3], ['left', 2.8, 2.6, .78, 2.05, 3, 3], ['back', 0, 2.6, .9, 2, 3, 2]] }] });
  const eave = (side, d, u0, u1, off, ...r) => skirt(wallFrame(side, d, cx, cz + off), u0, u1, ...r);
  for (const side of ['left', 'right']) eave(side, X, side === 'left' ? -8.4 : -9.05, side === 'left' ? 9.05 : 8.4, 0, y + .3, 1.75, .8, side === 'left' ? 1.75 : 2.7, side === 'left' ? 2.7 : 1.75);
  eave('front', Z, -5.9, 5.9, 0, y + .5, 2.7, 1.05, 1.75, 1.75); eave('back', Z, -5.9, 5.9, 0, y + .3, 1.75, .8);
  const ev = y + h2 - .18, rg = ev + 2.75;
  roof({ cx, cz, a: Math.PI / 2, X: Z + .85, Z: X + 1, hip: false, eave: ev, ridge: rg, lift: .1, pitch: .62, seg: 2, inset: .95, raf: .9, rh: .42, r: .085 });
  // Gable ends: ochre plaster between dark posts and beams, a louvred vent, purlin ends capped with zinc.
  for (const side of ['front', 'back']) {
    const f = wallFrame(side, Z, cx, cz), y0 = y + h2, top = rg - .3, at = u => top - (top - y0 - .1) * Math.min(1, Math.abs(u) / X);
    for (const s of BOTH) addQuad(b, ...(s > 0 ? [f(0, y0, 0), f(X, y0, 0), f(X, at(X), 0), f(0, top, 0)] : [f(-X, y0, 0), f(0, y0, 0), f(0, top, 0), f(-X, at(X), 0)]), ochre);
    for (const u of [-2.4, -.8, .8, 2.4]) panel(b, f, u - .08, u + .08, y0, at(u) - .05, .07, timber);
    bar(b, f, -X + .7, X - .7, y0 + .55, y0 + .72, 0, .1, timber);
    if (side === 'front') { panel(b, f, -.42, .42, y0 + .95, y0 + 1.7, .03, 0xbdb7a8); for (let i = 0; i < 4; i++) panel(b, f, -.36, .36, y0 + 1.02 + i * .16, y0 + 1.1 + i * .16, .045, 0x6d6a62); }
    for (const s of BOTH) {   // barge boards under the verge
      const q = (u, d, e) => f(s * u, rg - .22 - (rg - ev) * u / (X + 1) * 1.02 - d, e), v = [q(0, .3, .8), q(X + .95, .3, .8), q(X + .95, 0, .8), q(0, 0, .8)]; addQuad(b, ...(s > 0 ? v : v.reverse()), dark);
      for (const u of [1.45, 2.9]) { const p = q(u, .24, .8); addPolyFrustum(b, { cx: p[0], cz: cz + (side === 'front' ? 1 : -1) * (Z + .4), y0: p[1] - .13, y1: p[1] + .1, r0: .12, r1: .12, sides: 4, hex: 0x8e9696 }); }
    }
  }
  // Entrance porch at the front with its own gable, and a step stone.
  const px = .9; addBox(b, px - 1.4, px + 1.4, .7, 1.75, 4.4, 6.7, 0x8b867c); addBox(b, px - 1, px + 1, .7, 1.5, 6.7, 7.15, 0x9a958a);
  for (const s of BOTH) { const x = px + s * 1.2; addBox(b, x - .1, x + .1, 1.75, 4.15, 6.3, 6.5, timber); addBox(b, x - .06, x + .06, 1.75, 3.9, 4.4, 6.3, sided); }
  const f = wallFrame('front', 4.42, px); windows(f, -1, 1, 1.95, 4, 2, 5, .12); addBox(b, px - 1.3, px + 1.3, 4, 4.2, 6.28, 6.52, timber, 0, { bottom: true });
  roof({ cx: px, cz: 5.5, a: Math.PI / 2, X: 1.65, Z: 1.95, hip: false, eave: 4.15, ridge: 5.25, lift: 0, pitch: .55, seg: 1, inset: .5, raf: 0, rh: .26, r: .08 });
  const p = wallFrame('front', 6.6, px); addTri(b, p(-1.5, 4.15), p(1.5, 4.15), p(0, 5.1), ochre); bar(b, p, -.8, .8, 4.5, 4.62, 0, .06, timber);
}

// Passage and the lower wing behind, turned along the plot wall.
{
  const y = 1.75, h = 2.7, W = { cx: -10.4, cz: -18.7, a: -.61, X: 5.5, Z: 2.75 };
  block({ cx: -3.6, cz: -13.4, X: 1.45, Z: 3.1, F: y, low: .6, levels: [{ h, skin: 'w', wins: [['right', 0, 3.4, .5, 2.05, 4, 3]] }] });
  roof({ cx: -3.6, cz: -13.7, a: Math.PI / 2, X: 3.6, Z: 2.1, hip: false, eave: y + h, ridge: y + h + 1.1, lift: 0, pitch: .7, seg: 1, inset: .6, raf: 0, rh: .28 });
  block({ ...W, F: y, low: .5, levels: [{ h, skin: 'w', wins: [['front', -2.4, 3.6, .5, 2.05, 4, 3], ['front', 2.2, 2.4, .8, 2.05, 3, 3], ['back', -2.4, 2.4, .9, 2.05, 3, 3], ['back', 2.4, 2.4, .9, 2.05, 3, 3], ['left', 0, 2, .9, 2.05, 2, 3]] }] });
  roof({ ...W, X: 6.3, Z: 3.55, gx: 3.7, zg: .6, eave: y + h, ridge: y + h + 1.95, lift: .08, pitch: .7, seg: 1, inset: .7, raf: 0, rh: .32 });
}

// Vault block: thick plaster walls, small shuttered openings, a paler roof.
{
  const v = block({ cx: 7.9, cz: -7.5, a: -.26, X: 2.9, Z: 3.95, F: 1.6, low: .5, levels: [{ h: 5.7, skin: 'v', wins: [['front', 0, 1.1, .4, 2.3, 0, 0, 1], ['right', -1.6, .8, 3.7, 4.6, 0, 0, 1], ['right', 1.6, .8, 3.7, 4.6, 0, 0, 1], ['left', 1.4, .8, 3.7, 4.6, 0, 0, 1], ['back', 0, .8, 3.7, 4.6, 0, 0, 1], ['back', 0, .8, 1.3, 2.1, 0, 0, 1]] }] });
  roof({ cx: 7.9, cz: -7.5, a: Math.PI / 2 - .26, X: 4.5, Z: 3.45, gx: 1.3, zg: .05, eave: v.y, ridge: v.y + 1.95, lift: .08, pitch: .74, seg: 1, inset: .5, raf: 0, rh: .3, tile: 0x7d7168, roll: 0x877a70 });
}

// Second wing, an L of one storey round the right side of the garden.
{
  const y = 1.7, h = 2.95, a = Math.atan2(4.3, 20.7) - Math.PI / 2;
  const w1 = { cx: 19.65, cz: 8.6, a, X: 10, Z: 2.55 }, w2 = { cx: 17.1, cz: -2.9, a: -.65, X: 4.9, Z: 2.45 };
  block({ ...w1, F: y, low: 0, levels: [{ h, skin: 'w', wins: [
    ['front', -3.2, 11.2, .12, 2.1, 10, 4], ['front', 6.4, 2.2, .85, 2.05, 2, 3], ['back', -5, 2.4, .9, 2.05, 3, 3], ['back', 0, 2.4, .9, 2.05, 3, 3], ['back', 5, 2.4, .9, 2.05, 3, 3], ['right', 0, 2.6, .9, 2.05, 3, 3]] }] });
  block({ ...w2, F: y, low: 0, levels: [{ h, skin: 'w', wins: [['front', -1.7, 3, .85, 2.05, 3, 3], ['back', -2, 2.2, .9, 2.05, 2, 3], ['back', 2, 2.2, .9, 2.05, 2, 3], ['left', 0, 1.8, .9, 2.05, 2, 3]] }] });
  roof({ ...w1, X: 10.8, Z: 3.4, gx: 7.6, zg: .05, eave: y + h, ridge: y + h + 1.95, lift: .08, pitch: .84, seg: 2, inset: .8, raf: 0, rh: .3 });
  roof({ ...w2, X: 5.7, Z: 3.25, gx: 3, zg: .05, eave: y + h + .02, ridge: y + h + 1.9, lift: .08, pitch: .74, seg: 1, inset: .7, raf: 0, rh: .3 });
}

// Garden: pond with a rock edge, a three-tier pagoda, a lantern, stepping stones, clipped shrubs.
{
  const px = 8.8, pz = 9.6, P = Array.from({ length: 12 }, (_, i) => { const t = Math.PI * i / 6, r = 2.5 + .55 * Math.sin(2 * t + .6) + .3 * Math.cos(3 * t); return [px + Math.cos(t) * r * 1.15, pz - Math.sin(t) * r * .85]; });
  P.forEach(([x, z], i) => {
    const [x1, z1] = P[(i + 1) % 12]; addTri(b, [px, G + .08, pz], [x, G + .08, z], [x1, G + .08, z1], 0x2f3b38);
    addPolyFrustum(b, { cx: x, cz: z, y0: .7, y1: G + .28 + b.rng() * .4, r0: .62, r1: .3 + b.rng() * .15, sides: 5, hex: jitter(b, 0x77736a, .14), angleOff: b.rng() * 3 });
  });
  const prism = (x, z, y0, y1, r0, r1, sides = 4, hex = 0x9d978b) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides, hex: jitter(b, hex, .06), angleOff: Math.PI / 4 });
  prism(12.6, 13.2, .6, G + .35, .72, .66); let y = G + .35;
  for (const r of [.52, .43, .35]) { prism(12.6, 13.2, y, y + r * .95, r * .72, r * .7); prism(12.6, 13.2, y + r * .95, y + r * .95 + .1, r * 1.25, r * 1.3); prism(12.6, 13.2, y + r * .95 + .1, y + r * .95 + .26, r * 1.28, r * .6); y += r * .95 + .24; }
  prism(12.6, 13.2, y, y + .4, .1, .05, 6);
  const L = [4.9, 7.6]; prism(...L, .6, G + .22, .46, .4, 6); prism(...L, G + .22, G + 1.05, .15, .13, 6); prism(...L, G + 1.05, G + 1.22, .2, .36, 6); prism(...L, G + 1.22, G + 1.58, .24, .24, 6); prism(...L, G + 1.58, G + 1.68, .5, .52, 6); prism(...L, G + 1.68, G + 1.92, .52, .1, 6); prism(...L, G + 1.92, G + 2.12, .1, .03, 6);
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'front' : 'back', .215, ...L); panel(b, f, -.09, .09, G + 1.28, G + 1.52, .005, 0x37322b); }
  for (let i = 0; i < 6; i++) prism(.9 + Math.sin(i * 1.7) * .22 - i * .55, 7.7 + i * .72, .7, G + .1, .42, .37, 6, 0x89847a);
  for (const [x, z, r] of [[5.6, 12.4, .8], [9.4, 14.4, 1], [6.9, 14.6, .75], [13.6, 9.8, .8], [12.3, 16.6, .95], [-6.9, 7.4, .9], [-7.6, 9.8, .75], [12.4, 5.9, .75], [-5, 8.2, .6]]) {
    const hex = jitter(b, 0x47523a, .14); prism(x, z, .8, G + r * .55, r * .92, r, 7, hex); prism(x, z, G + r * .55, G + r * .95, r, r * .55, 7, shade(hex, 1.15));
  }
}

// Street side along the lane, which runs askew to the house: red plaster on a granite
// foot under tile copings, with a forecourt cut into it for the gate.
{
  const t = Math.atan2(73.1, 205.2), e = [Math.cos(t), Math.sin(t)], on = (u, d = 0) => [-9.6 + e[0] * u - e[1] * d, 13.35 + e[1] * u + e[0] * d];
  const run = (p, q, { hex = red, foot = G + .85, top = G + 2.35, lo = .3, half = .17, tiled = true } = {}) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = [(q[0] - p[0]) / 2 / L, (q[1] - p[1]) / 2 / L];
    const F = (s, along) => along ? (u, y, o = 0) => [c[0] + d[0] * u * s - d[1] * s * (half + o), y, c[1] + d[1] * u * s + d[0] * s * (half + o)] : (u, y, o = 0) => [c[0] + d[0] * s * (L + o) + d[1] * u * s, y, c[1] + d[1] * s * (L + o) - d[0] * u * s];
    for (const s of BOTH) {
      const f = F(s, true), g = F(s, false);
      if (foot > lo) { panel(b, f, -L, L, lo, foot, .05, stone); addQuad(b, f(-L, foot, .05), f(L, foot, .05), f(L, foot, 0), f(-L, foot, 0), shade(stone, 1.12)); if (tiled && s > 0) for (let r = 0; r < 2; r++) for (let u = -L + .06 + r * .4; u < L - .6; u += 1.25) panel(b, f, u, Math.min(L - .04, u + 1.17), foot - .42 - r * .42, foot - .05 - r * .42, .062, jitter(b, 0x9a8f7f, .12)); }
      panel(b, f, -L, L, foot, top, 0, hex); panel(b, g, -half, half, foot, top + .1, 0, hex); if (foot > lo) panel(b, g, -half - .05, half + .05, lo, foot, .05, stone);
      if (!tiled) { addQuad(b, f(-L, top, .06), f(L, top, .06), f(L, top + .1, -half), f(-L, top + .1, -half), 0xc9c5ba); panel(b, f, -L, L, top - .12, top, .06, 0xbdb9ae); continue; }
      const w = .3, m = Math.max(1, Math.round(2 * L / .85)); panel(b, f, -L, L, top - .1, top, w - .06, 0x9a9488); addQuad(b, f(-L, top - .1, 0), f(L, top - .1, 0), f(L, top - .1, w - .06), f(-L, top - .1, w - .06), 0x7f7a70);
      addQuad(b, f(-L, top, w), f(L, top, w), f(L, top + .34, -half), f(-L, top + .34, -half), HUE.tile);
      for (let i = 0; i < m; i++) { const u = -L + (i + .5) * 2 * L / m; addQuad(b, f(u - .08, top + .05, w), f(u + .08, top + .05, w), f(u + .08, top + .4, -half), f(u - .08, top + .4, -half), HUE.roll); }
      addTri(b, g(-half - w, top, 0), g(half + w, top, 0), g(0, top + .36, 0), 0x7b8083);
      panel(b, f, -L, L, top + .3, top + .46, -half + .1, HUE.ridge); addQuad(b, f(-L, top + .46, -half + .1), f(L, top + .46, -half + .1), f(L, top + .46, -half), f(-L, top + .46, -half), HUE.ridge);
    }
  };
  const D = -3.7;   // depth of the forecourt
  run([-10, 1], on(-.2)); run(on(0), on(4.4), { top: G + 2.75 }); run(on(4.4, -.1), on(4.4, D), { top: G + 2.75 });
  run(on(6.2, D), on(11.4, D)); run(on(13.7, D), on(13.7, -.1)); run(on(13.7), on(26.6)); run(on(26.6, -.2), [16.2, 18.7]);
  // Gate: a timber leaf over two granite steps under the left coping; blue double doors at the right.
  const door = (u0, u1, y0, y1, hex, leaves, zinc) => { const c = on((u0 + u1) / 2, D), W = (u1 - u0) / 2, f = (u, y, o = 0) => [c[0] + e[0] * u - e[1] * o, y, c[1] + e[1] * u + e[0] * o], k = (u, y, o = 0) => f(-u, y, -o);
    for (const g of [f, k]) { panel(b, g, -W, W, y0, y1, .03, shade(hex, .7)); for (let i = 0; i < leaves; i++) { const a = -W + i * 2 * W / leaves, w = 2 * W / leaves; panel(b, g, a + .06, a + w - .06, y0 + .06, y1 - .06, .05, jitter(b, hex, .06)); panel(b, g, a + .14, a + w - .14, y0 + (y1 - y0) * .45, y0 + (y1 - y0) * .45 + .08, .065, shade(hex, .75)); } bar(b, g, -W, W, y1, y1 + .18, 0, .1, zinc); }
    for (const s of BOTH) bar(b, f, s * W - .08, s * W + .08, y0 - .3, y1, -.1, .1, zinc); return f; };
  const g = door(4.6, 6.1, G + .42, G + 2.35, 0x4d3e33, 1, 0xa9a69c); for (let i = 0; i < 6; i++) panel(b, g, -.66 + i * .25, -.6 + i * .25, G + 2.55, G + 2.95, .02, timber);
  for (const [d, y] of [[.95, .2], [.5, .4]]) { bar(b, g, -.95, 2, .4, G + y, 0, d, 0x8f8a80); }
  door(11.55, 13.55, G + .1, G + 2, 0x2f6f94, 2, 0x8d9a9c);
  run(on(4.45, D), on(6.25, D), { lo: G + 2.9, foot: G + 2.9, top: G + 3 }); run(on(11.4, D), on(13.7, D), { lo: G + 2.2, foot: G + 2.2, top: G + 2.35 });
  // Plain rendered plot wall at the left and behind.
  const lot = { hex: 0xa8a396, foot: .2, lo: .2, top: G + 2, half: .1, tiled: false };
  run([-8.5, -11], [-8.5, .9], lot); run([-18.5, -18], [-8.5, -11], lot); run([-18.5, -18.1], [-14.4, -24.4], lot);
}
await finishModel(b, id, { fine: 1 });
