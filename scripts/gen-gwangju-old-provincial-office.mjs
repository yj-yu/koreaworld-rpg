// Old South Jeolla provincial office, Gwangju (1930, designed by Kim Sun-ha;
// registered heritage), restored to its state of 1980. White painted brick over
// a granite base; three tall windows side by side above the entrance with
// simplified Corinthian capitals between them. The assembly hall on its left
// has a strictly symmetrical front, rounded corners, round windows and one tall
// stair window over the door (dh.aks.ac.kr Gwangju wiki, encykorea.aks.ac.kr).
// Both stand on mapped outlines (44.5 by 12 m, 17 by 27.5 m). Heights, window
// counts of the side wings, the porch and all of the rear are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, addBox, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1930), id = 'gwangju-old-provincial-office', G = 3.2;   // G: ground at the pivot
const white = 0xcfcbbf, trim = 0xdad6cb, stone = 0x9b968c, glass = 0x3c4a52, sash = 0xb9b7ae, roofing = 0x647f5c, door = 0x5b4a3a;

const mix = (a, c, t) => a + (c - a) * t;
const lath = (f, u0, u1, y0, y1, d, hex) => { panel(b, f, u0, u1, y0, y1, d, hex); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), hex); };
// Wall with real openings: the wall is laid round them, glass sits back .22 m.
// holes: [u0, u1, y0, y1, bars across, bars up]
function wall(f, u0, u1, y0, y1, holes = [], hex = white, sill = true) {
  const us = [...new Set([u0, u1, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q), D = -.22;
  for (let i = 1; i < us.length; i++) {
    const a = us[i - 1], c = us[i], m = (a + c) / 2, col = holes.filter(h => h[0] < m && h[1] > m).sort((p, q) => p[2] - q[2]); let y = y0;
    for (const h of col) { if (h[2] > y) panel(b, f, a, c, y, h[2], 0, hex); y = h[3]; }
    if (y1 > y) panel(b, f, a, c, y, y1, 0, hex);
  }
  for (const [a, c, lo, hi, nu = 2, nv = 3] of holes) {
    panel(b, f, a, c, lo, hi, D, jitter(b, glass, .14));
    addQuad(b, f(a, lo, 0), f(a, lo, D), f(a, hi, D), f(a, hi, 0), shade(hex, .9)); addQuad(b, f(c, lo, D), f(c, lo, 0), f(c, hi, 0), f(c, hi, D), shade(hex, .9)); addQuad(b, f(a, hi, D), f(c, hi, D), f(c, hi, 0), f(a, hi, 0), shade(hex, .8));
    for (let k = 0; k <= nu; k++) { const u = mix(a + .04, c - .04, k / nu); panel(b, f, u - .035, u + .035, lo, hi, D + .04, sash); }
    for (let k = 0; k <= nv; k++) { const y = mix(lo + .04, hi - .04, k / nv); panel(b, f, a, c, y - .035, y + .035, D + .045, sash); }
    if (sill) bar(b, f, a - .1, c + .1, lo - .12, lo, 0, .1, trim);
  }
}

// Main building.
{
  const X = 22.2, Z = 5.9, F = G + 1.55, s = 3.75, top = F + 3 * s + .1, P = top + .95, low = G - 1.7;
  const sideU = [-2.4, 2.4], win = (u, i, w = .62) => [u - w, u + w, F + i * s + (i ? .95 : .9), F + i * s + 3.05, 2, 3];
  const wing = []; for (let i = 0; i < 5; i++) for (const e of BOTH) wing.push(7.35 + i * 3.1 + e * .82);
  for (const k of BOTH) {
    const f = wallFrame('front', Z), us = wing.map(u => k * u).sort((p, q) => p - q);
    wall(f, k > 0 ? 5.4 : -X, k > 0 ? X : -5.4, F, top, us.flatMap(u => [0, 1, 2].map(i => win(u, i))));
    // Flat piers between the window pairs, tied by bands at each floor.
    for (let i = 0; i <= 5; i++) { const u = k * (5.8 + i * 3.1); lath(f, u - .27, u + .27, F, top - .55, .14, trim); addQuad(b, f(u - .27, F, 0), f(u - .27, F, .14), f(u - .27, top - .55, .14), f(u - .27, top - .55, 0), shade(white, .85)); addQuad(b, f(u + .27, F, .14), f(u + .27, F, 0), f(u + .27, top - .55, 0), f(u + .27, top - .55, .14), shade(white, .85)); }
    for (let i = 0; i < 5; i++) for (const y of [F + s, F + 2 * s]) { const u = k * (7.35 + i * 3.1); panel(b, f, u - 1.2, u + 1.2, y - .42, y + .3, .03, shade(white, .92)); }
  }
  // Entrance block, a little forward and taller: three tall windows between piers with simple leafed capitals.
  const E = 5.4, f = wallFrame('front', Z + .9);
  wall(f, -E, E, F, P + .9, [[-1.25, 1.25, F, F + 2.9, 4, 1], ...[-3.55, 3.55].map(u => [u - .55, u + .55, F + .9, F + 2.9, 2, 3]), ...[-2.55, 0, 2.55].map(u => [u - .78, u + .78, F + s + .55, F + 3 * s - .55, 2, 7])], white, false);
  bar(b, f, -1.25, 1.25, F + 2.2, F + 2.32, -.2, -.1, sash); panel(b, f, -1.2, 1.2, F, F + .7, -.14, door);
  for (const u of [-3.83, -1.275, 1.275, 3.83]) {
    const y0 = F + s + .2, y1 = F + 3 * s - .95;
    bar(b, f, u - .3, u + .3, y0, y0 + .35, 0, .42, trim); bar(b, f, u - .22, u + .22, y0 + .35, y1, 0, .3, trim); for (const e of [-.11, .02]) panel(b, f, u + e, u + e + .07, y0 + .5, y1 - .1, .31, shade(white, .8));
    bar(b, f, u - .25, u + .25, y1, y1 + .1, 0, .36, trim); for (const [e, h] of [[-.2, .42], [0, .52], [.2, .42]]) bar(b, f, u + e - .085, u + e + .085, y1 + .1, y1 + .1 + h, 0, .4 + (e ? 0 : .05), shade(trim, .93)); bar(b, f, u - .38, u + .38, y1 + .6, y1 + .78, 0, .5, trim);
  }
  bar(b, f, -4.35, 4.35, F + 3 * s - .17, F + 3 * s + .25, 0, .55, trim); bar(b, f, -4.35, 4.35, F + s + .02, F + s + .2, 0, .5, trim);
  bar(b, f, -E - .12, E + .12, P + .62, P + .9, -.3, .2, trim); bar(b, f, -3.2, 3.2, P + .9, P + 1.5, -.4, .06, white); bar(b, f, -3.35, 3.35, P + 1.5, P + 1.68, -.45, .16, trim);
  for (const e of BOTH) { const g = wallFrame(e > 0 ? 'right' : 'left', E); panel(b, g, e > 0 ? -Z - .9 : Z, e > 0 ? -Z : Z + .9, F, top, 0, white); panel(b, g, e > 0 ? -Z - .9 : 1.5, e > 0 ? -1.5 : Z + .9, top, P + .9, 0, white); }
  addBox(b, -E, E, top, P + .86, 1.5, Z + .55, roofing);
  // Porch: square piers, a flat canopy with the name, granite steps.
  const pz = Z + .9; for (const u of [-3.75, 3.75]) for (const [d, w] of [[3.1, .34], [.35, .3]]) { addBox(b, u - w, u + w, F, F + 3.05, pz + d - w, pz + d + w, white); addBox(b, u - w - .08, u + w + .08, F, F + .3, pz + d - w - .08, pz + d + w + .08, trim); addBox(b, u - w - .08, u + w + .08, F + 2.8, F + 3.05, pz + d - w - .08, pz + d + w + .08, trim); }
  addBox(b, -4.4, 4.4, F + 3.05, F + 3.75, pz, pz + 3.75, white); addBox(b, -4.52, 4.52, F + 3.75, F + 3.92, pz, pz + 3.87, trim); addBox(b, -4.46, 4.46, F + 3.05, F + 3.15, pz, pz + 3.81, trim);
  signText(b, wallFrame('front', pz + 3.75), '전라남도청', 0, F + 3.24, .44, { d: .03, hex: 0x35322d, gap: .5 });
  addBox(b, -4.6, 4.6, 0, F, pz - .5, pz + 3.9, shade(stone, .92));
  steps(b, { u: 0, w: 7.6, edge: pz + 3.9, y0: G - 1.1, y1: F, n: 15, tread: .32, hex: stone, base: G - 2.6 });
  // Ends and rear.
  for (const side of ['left', 'right']) { const g = wallFrame(side, X); wall(g, -Z, Z, F, top, sideU.flatMap(u => [0, 1, 2].map(i => win(u, i)))); }
  const back = wallFrame('back', Z); wall(back, -X, X, F, top, Array.from({ length: 12 }, (_, k) => -19.25 + k * 3.5).flatMap(u => [0, 1, 2].map(i => win(u, i, .7))));
  // Granite base with basement lights, cornice, parapet, roof.
  for (const [side, d, h] of [['front', Z, X], ['back', Z, X], ['right', X, Z], ['left', X, Z]]) {
    const g = wallFrame(side, d); bar(b, g, -h - .12, h + .12, F - .25, F, 0, .14, shade(stone, 1.12));
    const n = Math.round(2 * h / 1.6), rows = 4; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const w = 2 * h / n; panel(b, g, -h + i * w + .015, -h + (i + 1) * w - .015, mix(low, F - .25, j / rows) + .015, mix(low, F - .25, (j + 1) / rows) - .015, .1, jitter(b, stone, .1)); }
    panel(b, g, -h - .1, h + .1, 0, F - .25, .085, shade(stone, .6));
    bar(b, g, -h - .4, h + .4, top - .5, top - .22, 0, .3, trim); bar(b, g, -h - .5, h + .5, top - .22, top, 0, .42, trim); bar(b, g, -h, h, top, P, -.25, 0, white); bar(b, g, -h - .08, h + .08, P - .14, P + .04, -.32, .1, trim); addQuad(b, g(h, top, -.25), g(-h, top, -.25), g(-h, P, -.25), g(h, P, -.25), shade(white, .85));
  }
  addQuad(b, [-X, top + .05, Z], [X, top + .05, Z], [X, top + .05, -Z], [-X, top + .05, -Z], roofing);
  addBox(b, -3, 3, top, top + 2.4, -4.4, -.8, white); addBox(b, -3.15, 3.15, top + 2.4, top + 2.6, -4.55, -.65, trim); panel(b, wallFrame('back', 4.41), -.5, .5, top + .1, top + 2.1, 0, door);
  addStrut(b, [0, P + 1.6, 6.2], [0, P + 7.6, 6.2], .06, 0xa9adaf);
  for (const u of [-14, 12]) addBox(b, u, u + 1.8, top + .05, top + 1.2, -2.6, -1.2, 0x9a9c9a);
}
// Assembly hall, on the higher ground to the left.
{
  const cx = -38.4, cz = 8.9, X = 8.4, Z = 13.5, R = 2.7, F = G + 3.95, h = 9.6, top = F + h, n = 6, low = G + 1.6;
  const fr = wallFrame('front', Z, cx, cz);
  // Plain ring for a band: straight sides with rounded front corners.
  const ring = d => { const p = [[cx + X + d, cz - Z - d], [cx + X + d, cz + Z - R]]; for (let i = 1; i < n; i++) { const a = i / n * Math.PI / 2; p.push([cx + X - R + Math.cos(a) * (R + d), cz + Z - R + Math.sin(a) * (R + d)]); } p.push([cx + X - R, cz + Z + d]); return [...p, ...p.map(([x, z]) => [2 * cx - x, z]).reverse()]; };
  const band = (d, y0, y1, hex) => { const p = ring(d); p.forEach((v, i) => { const w = p[(i + 1) % p.length]; addQuad(b, [w[0], y0, w[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [w[0], y1, w[1]], hex); }); const m = [cx, cz]; p.forEach((v, i) => { const w = p[(i + 1) % p.length]; addQuad(b, [w[0], y1, w[1]], [v[0], y1, v[1]], [m[0], y1, m[1]], [m[0], y1, m[1]], hex); }); };
  band(.12, low - 1.4, F, stone); band(.35, top - .45, top - .15, trim); band(.0, top - .15, top + .75, white); band(.08, top + .75, top + .9, trim);
  // Curved corners.
  const p = ring(0); p.forEach((v, i) => { const w = p[(i + 1) % p.length], l = Math.hypot(w[0] - v[0], w[1] - v[1]); if (l < 2) addQuad(b, [w[0], F, w[1]], [v[0], F, v[1]], [v[0], top - .45, v[1]], [w[0], top - .45, w[1]], white); });
  // Front: the door, a tall stair window up to the cornice, round windows on both sides.
  const U = X - R; wall(fr, -U, U, F, top - .45, [[-1.15, 1.15, F, F + 2.6, 4, 1], [-.95, .95, F + 3.7, top - .9, 3, 6], ...[-3.9, 3.9].map(u => [u - .75, u + .75, F + .8, F + 2.7, 2, 3])], white, false);
  panel(b, fr, -1.1, 1.1, F, F + .7, -.15, door);
  for (const u of [-3.9, 3.9]) for (const y of [F + 4.7, F + 7.4]) {
    const c = (i, q, d) => fr(u + Math.sin(i / 14 * 2 * Math.PI) * q, y - Math.cos(i / 14 * 2 * Math.PI) * q, d);
    for (let i = 0; i < 14; i++) { addQuad(b, c(i, .62, .1), c(i, .8, .1), c(i + 1, .8, .1), c(i + 1, .62, .1), trim); addQuad(b, c(i, .8, .1), c(i, .8, 0), c(i + 1, .8, 0), c(i + 1, .8, .1), trim); addQuad(b, c(i, 0, .03), c(i, .62, .03), c(i + 1, .62, .03), c(i + 1, 0, .03), glass); }
    panel(b, fr, u - .03, u + .03, y - .62, y + .62, .05, sash); panel(b, fr, u - .62, u + .62, y - .03, y + .03, .055, sash);
  }
  for (const e of BOTH) bar(b, fr, e * 1.3 - .22, e * 1.3 + .22, F + 3.2, top - .45, 0, .22, trim);
  addBox(b, cx - 2.6, cx + 2.6, F + 2.85, F + 3.2, cz + Z, cz + Z + 2.1, trim); for (const e of BOTH) addBox(b, cx + e * 2.2 - .18, cx + e * 2.2 + .18, F, F + 2.85, cz + Z + 1.6, cz + Z + 1.96, white);
  addBox(b, cx - 2.9, cx + 2.9, low - 1.4, F, cz + Z, cz + Z + 2.3, stone); steps(b, { u: cx, w: 4.6, edge: cz + Z + 2.3, y0: G + 2.6, y1: F, n: 7, tread: .32, hex: stone, base: G + 1 });
  // Long sides: the upper windows are split in two, so the hall looks three storeys high. The rear is plain.
  for (const side of ['left', 'right']) { const e = side === 'left' ? 1 : -1, g = wallFrame(side, X, cx, cz), a = e > 0 ? -Z : -Z + R, c = a + 2 * Z - R; wall(g, a, c, F, top - .45, Array.from({ length: 7 }, (_, i) => a + 2 + i * 3.45).flatMap(u => [[u - .7, u + .7, F + .85, F + 2.75, 2, 3], [u - .7, u + .7, F + 4.1, F + 6, 2, 3], [u - .7, u + .7, F + 6.4, F + 8.3, 2, 3]])); }
  wall(wallFrame('back', Z, cx, cz), -X, X, F, top - .45, [-5.6, 0, 5.6].flatMap(u => [[u - .7, u + .7, F + .85, F + 2.75, 2, 3], [u - .7, u + .7, F + 4.1, F + 6, 2, 3], [u - .7, u + .7, F + 6.4, F + 8.3, 2, 3]]));
  band(-.3, top + .88, top + .93, roofing);
}
// Low link between the two.
{
  const f = wallFrame('front', 3, -26.1), F = G + 2.4; wall(f, -3.95, 3.95, F, F + 6.6, [-2.4, 0, 2.4].flatMap(u => [[u - .6, u + .6, F + .9, F + 2.7, 2, 3], [u - .6, u + .6, F + 4.1, F + 5.8, 2, 3]]));
  wall(wallFrame('back', 4, -26.1), -3.95, 3.95, F, F + 6.6, [-2.4, 0, 2.4].flatMap(u => [[u - .6, u + .6, F + .9, F + 2.7, 2, 3], [u - .6, u + .6, F + 4.1, F + 5.8, 2, 3]]));
  addBox(b, -30.05, -22.1, 0, F, -4, 3.1, stone); addBox(b, -30.05, -22.1, F + 6.6, F + 6.95, -4.2, 3.2, trim);
}

await finishModel(b, id, { quantum: .002, fine: 1 });
