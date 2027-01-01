// Stupa, lion lantern and stele of National Preceptor Bogak on the Cheongnyongsa temple site, Chungju.
// Run: node scripts/regional-landmarks/chungcheong/cheongnyongsa.mjs
import { createHeritageBuilder, addKoreanPine, mulberry32, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, rect, prism, lathe, sheet, stairs, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const { sin, cos, PI, abs, min, max, hypot, exp, round, floor } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const g = (x, m, s) => exp(-(((x - m) / s) ** 2));
const STONE = '#989186', PALE = '#a9a296', DARK = '#4b4640', LICHEN = '#767a6a';
const weather = (a, y) => { const n = .5 + .3 * sin(a * 3.1 + y * 5) + .2 * sin(a * 7.3 - y * 11); return mix(mix(STONE, PALE, n), LICHEN, max(0, n - .72) * 1.6); };

// Radius of a regular octagon (flat to the front) at angle a, for an outer radius of 1. round 0 is the octagon, 1 the circle.
const oct = (a, rounded) => { const s = PI / 4, t = ((a + PI / 2 + s / 2) % s + s) % s - s / 2; return lerp(cos(PI / 8) / cos(t), .97, rounded); };
const facet = a => { const s = PI / 4, k = floor((a + PI / 2 + s / 2) / s), t = a + PI / 2 - k * s; return [((k % 8) + 8) % 8, t / (s / 2)]; };
// A turned body: profile gives the radius at v (0 to 1), carve adds stone at (angle, v).
function turned(b, cx, cz, y0, y1, profile, { nu = 96, nv = 10, rounded = 0, carve = () => 0 } = {}) {
  sheet(b, (u, v) => { const a = -PI / 2 + PI / 8 + u * 2 * PI, r = profile(v) * oct(a, rounded) + carve(a, v); return [cx + r * cos(a), lerp(y0, y1, v), cz + r * sin(a)]; }, nu, nv,
    (u, v) => { const a = -PI / 2 + PI / 8 + u * 2 * PI, c = carve(a, v), e = .05, dent = (carve(a - e, v) + carve(a + e, v) + carve(a, v - e) + carve(a, v + e)) / 4 - c; return mix(weather(a, lerp(y0, y1, v)), DARK, clamp(dent * 22, 0, .75)); });
}
const cap = (b, cx, cz, r, y) => lathe(b, cx, cz, [[r, y - .004], [.001, y]], STONE, { sides: 16 });
// Lotus petals: n single petals round the body, pointing up or down.
const lotus = (n, depth, up) => (a, v) => { const t = abs(((a * n / (2 * PI)) % 1 + 1) % 1 - .5) * 2, w = up ? 1 - v : v, edge = 1 - w ** 3; return depth * sin(PI * clamp(v, .04, .96)) ** .5 * (t < edge ? .55 + .45 * cos(t / max(edge, .05) * PI / 2) : 0); };

const lat = 37.130876, lon = 127.838212, ry = 0;
const ground = (pts) => { const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), false); return H.slice(1).map(h => h - H[0]); };

const b = createHeritageBuilder({ seed: 11, matteOpts: { rough: .9, metal: 0 } });
const T = 1.1; // level terrace cut into the slope
const plan = rect(-4.6, 4.6, -7, 6.6), F = ground([[0, 6.6], [0, -7], [-4.6, 6.6], [4.6, 6.6]]);
prism(b, plan, -5, T, '#8f887b', { roofHex: '#8a8268' });
const rng = mulberry32(4);
// Rough stone facing of the terrace, front and sides
for (const [ax, az, bx, bz] of [[-4.6, 6.6, 4.6, 6.6], [4.6, 6.6, 4.6, -7], [-4.6, -7, -4.6, 6.6]]) {
  const L = hypot(bx - ax, bz - az), n = round(L / .75), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
  for (let r = 0; r < 7; r++) for (let i = 0; i < n; i++) {
    const s = r % 2 ? .5 : 0, u0 = (i + s) * L / n + .03, u1 = min(L, (i + 1 + s) * L / n) - .03, y1 = T - r * .44 - .02, y0 = y1 - .4; if (u1 - u0 < .1) continue;
    const at = (u, y) => [ax + dx * u + nx * -.03 * 0 + (az === 6.6 && bz === 6.6 ? 0 : (ax > 0 ? .03 : -.03)), y, az + dz * u + (az === 6.6 && bz === 6.6 ? .03 : 0)];
    b.pushQuad(WALL, at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1), mix('#a39b8d', '#6d675d', rng()));
  }
}
stairs(b, -1.1, 1.1, 6.6, -2, T, '#a29a8c');
// Paving round the monuments
for (let i = -3; i < 3; i++) for (let j = -6; j < 5; j++) b.pushQuad(WALL, [i * .8 + .02, T + .012, j + .98], [i * .8 + .78, T + .012, j + .98], [i * .8 + .78, T + .012, j + .02], [i * .8 + .02, T + .012, j + .02], mix('#a8a092', '#7f786c', rng() * .8));

// ---- stupa, 2.63 m ----------------------------------------------------------------------------------------------------
{
  const z = 0, y = v => T + v, O = (r, y0, y1) => { turned(b, 0, z, y(y0), y(y1), () => r, { nu: 8, nv: 1 }); lathe(b, 0, z, [[r, y(y1)], [.001, y(y1)]], PALE, { sides: 8, a0: -PI / 2 + PI / 8, a1: 1.5 * PI + PI / 8, smooth: false }); };
  O(.86, -.1, .2); O(.72, .2, .27);
  // lower and upper stones are the same sixteen petalled lotus, one turned over
  turned(b, 0, z, y(.27), y(.5), v => lerp(.7, .5, v ** 1.6), { nv: 5, nu: 80, rounded: .7, carve: lotus(16, .045, false) });
  // middle stone: a flattened ball with a sunk panel on every face, lions and dragons inside by turns
  turned(b, 0, z, y(.5), y(.86), v => .47 + .13 * sin(PI * v), { nv: 11, nu: 96, rounded: .45, carve: (a, v) => {
    const [k, t] = facet(a), e = max(abs(t) / .74, abs(v - .5) / .34); if (e > 1) return 0;
    const beast = k % 2 ? g(t, .02 + .34 * sin(v * 11), .17) * .034 : .036 * max(g(t, .2, .2) * g(v, .58, .13), g(t, -.18, .26) * g(v, .42, .1), g(t, -.42, .08) * g(v, .62, .1));
    return -.024 + beast; } });
  turned(b, 0, z, y(.86), y(1.08), v => lerp(.5, .7, v ** .6), { nv: 5, nu: 80, rounded: .7, carve: lotus(16, .045, true) }); O(.7, 1.08, 1.12);
  // body: near a ball, a dragon coiled round the column at each corner, an armed guardian on each face
  turned(b, 0, z, y(1.12), y(1.76), v => .47 + .08 * sin(PI * clamp(v, .02, .98)), { nv: 18, nu: 128, rounded: .35, carve: (a, v) => {
    const [, t] = facet(a), c = 1 - abs(t), post = c < .2 ? .05 * Math.sqrt(1 - (c / .2) ** 2) * (1 + .32 * sin(v * 34 + Math.sign(t) * c * 14)) : 0;
    if (v > .86) return post + .035 * (sin(a * 24) > 0 ? 1 : .4) * g(v, .94, .07);
    if (post) return post; if (abs(t) > .72 || v < .06) return 0;
    const head = g(t, 0, .13) * g(v, .7, .07) * .05, torso = g(t, 0, .24) * g(v, .47, .16) * .045, legs = (g(t, -.17, .11) + g(t, .17, .11)) * g(v, .2, .13) * .035, blade = g(t - (v - .5) * .5, .42, .05) * (v > .15 && v < .8) * .025;
    return -.022 + max(head, torso, legs, blade); } });
  // roof stone: steep, high ridges, eaves turned up at the corners, dragon heads at their ends
  const roofR = (v) => lerp(.86, .2, v ** .72), corner = a => abs(facet(a)[1]);
  turned(b, 0, z, y(1.72), y(1.82), v => lerp(.5, .84, v), { nv: 3, carve: a => .02 * (sin(a * 32) > 0) });
  sheet(b, (u, v) => { const a = -PI / 2 + PI / 8 + u * 2 * PI, c = corner(a) ** 6, r = roofR(v) * oct(a, 0) * (1 + .03 * c); return [r * cos(a), y(1.82) + .52 * v ** 1.25 + (1 - v) ** 2 * .07 * c + .045 * g(corner(a), 1, .13) * (1 - v * .4), z + r * sin(a)]; }, 80, 8, (u, v) => { const a = -PI / 2 + PI / 8 + u * 2 * PI; return mix(weather(a, 2 + v), DARK, .32 * (1 - v) * (corner(a) < .8)); });
  for (let i = 0; i < 8; i++) { const a = -PI / 2 + PI / 8 + i * PI / 4, r = .89, h = y(1.95); lathe(b, r * cos(a), z + r * sin(a), [[.02, h - .05], [.055, h - .02], [.06, h + .03], [.035, h + .075], [.001, h + .09]], PALE, { sides: 7 }); }
  // finial: lotus, bowl, flower and burning jewel
  lathe(b, 0, z, [[.2, y(2.32)], [.24, y(2.36)], [.17, y(2.39)], [.13, y(2.4)], [.155, y(2.44)], [.12, y(2.485)], [.09, y(2.49)], [.15, y(2.525)], [.07, y(2.53)], [.095, y(2.565)], [.06, y(2.605)], [.001, y(2.63)]], PALE, { sides: 16 });
}
// ---- lion lantern, 2.03 m without its lost finial, in front -------------------------------------------------------------
{
  const z = 3.6, y = v => T + v, B = (hx, hz, y0, y1, hex = STONE) => prism(b, rect(-hx, hx, z - hz, z + hz), y(y0), y(y1), hex, { bottom: y0 > .3 });
  B(.62, .72, -.1, .16);
  // the crouching lion, broad and low like a tortoise, its head to the front
  const blob = (cx, cy, cz, rx, ryy, rz, hex = STONE, n = 14) => sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, t = -PI / 2 + v * PI; return [cx + rx * cos(a) * cos(t), y(cy) + ryy * sin(t), z + cz + rz * sin(a) * cos(t)]; }, n, max(6, n >> 1), (u, v) => mix(hex, DARK, .35 * (1 - v) + .12 * sin(u * 40)));
  blob(0, .32, -.04, .4, .2, .52, STONE, 16); blob(0, .42, .5, .21, .19, .2, PALE, 14);
  for (const s of [-1, 1]) { blob(s * .33, .23, .34, .12, .11, .2); blob(s * .36, .24, -.34, .14, .13, .22); blob(s * .09, .5, .66, .042, .042, .035, PALE, 8); blob(s * .16, .55, .44, .05, .07, .04, STONE, 8); blob(s * .07, .37, .67, .06, .035, .04, STONE, 8); }
  blob(0, .43, .69, .05, .04, .045, PALE, 8); blob(.1, .4, -.52, .06, .13, .06, STONE, 8); blob(.17, .49, -.5, .07, .06, .05, STONE, 8);
  for (let i = -2; i <= 2; i++) b.pushQuad(WALL, [i * .035 - .014, y(.31), z + .688], [i * .035 + .014, y(.31), z + .688], [i * .035 + .014, y(.345), z + .7], [i * .035 - .014, y(.345), z + .7], '#ddd8cc');
  B(.24, .24, .46, .55, PALE); B(.2, .2, .55, .62); B(.165, .165, .62, .98);
  for (const s of [-1, 1]) for (const [u, v] of [[-.05, .76], [.05, .76], [0, .85]]) { lathe(b, u, z + s * .165, [[.034, y(v) - .034], [.034, y(v) + .034]], DARK, { sides: 8 }); }
  // plain eight petal lotus under the light chamber
  turned(b, 0, z, y(.98), y(1.13), v => lerp(.2, .36, v), { nu: 64, nv: 5, rounded: 1, carve: lotus(8, .03, true) }); B(.34, .34, 1.13, 1.2, PALE);
  // light chamber: four round posts, open to the front and the back
  for (const s of [-1, 1]) { for (const t of [-1, 1]) lathe(b, s * .2, z + t * .2, [[.055, y(1.2)], [.055, y(1.62)]], PALE, { sides: 10 }); prism(b, rect(s * .2 - .035, s * .2 + .035, z - .2, z + .2), y(1.2), y(1.62), STONE); }
  prism(b, rect(-.24, .24, z - .24, z + .24), y(1.56), y(1.66), STONE, { bottom: true });
  // square roof stone with thick ridges and eaves slightly turned up
  prism(b, rect(-.44, .44, z - .44, z + .44), y(1.66), y(1.72), PALE, { bottom: true });
  const Q = a => 1 / max(abs(cos(a)), abs(sin(a)));
  sheet(b, (u, v) => { const a = -PI / 2 + PI / 4 + u * 2 * PI, k = (Q(a) - 1) / .4142, r = lerp(.45, .1, v ** .8) * Q(a); return [r * cos(a), y(1.72) + .27 * v ** 1.2 + .05 * k ** 5 * (1 - v * .5), z + r * sin(a)]; }, 48, 6, (u, v) => weather(u * 6, v));
  B(.1, .1, 1.98, 2.03, PALE);
}
// ---- stele, 3.22 x 1.155 x 0.205 m on a square pedestal, behind -----------------------------------------------------------
{
  const z = -4.4, y = v => T + v;
  prism(b, rect(-.98, .98, z - .55, z + .55), y(-.1), y(.12), STONE); prism(b, rect(-.86, .86, z - .44, z + .44), y(.12), y(.46), '#a39c90');
  const w = .5775, d = .1025, top = .46 + 3.22, P = [[-w, z - d], [w, z - d], [w, z + d], [-w, z + d]];
  prism(b, P, y(.46), y(top), '#8f8a82', { roofHex: STONE });
  // worn lines of the inscription: strokes of uneven length, no readable text
  for (const s of [-1, 1]) for (let c = 0; c < 15; c++) for (let r = 0; r < 26; r++) {
    if (rng() < .08 || (s > 0 && r < 2 && c > 9)) continue; const u = -w + .07 + c * .0725, v = .66 + r * .112, hw = .017 + rng() * .008, x = s > 0 ? u : -u;
    const q = [[x - hw, y(v), z + s * (d + .004)], [x + hw, y(v), z + s * (d + .004)], [x + hw, y(v + .06), z + s * (d + .004)], [x - hw, y(v + .06), z + s * (d + .004)]]; b.pushQuad(WALL, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), '#6f6a63');
  }
}
addKoreanPine(b, { x: -7.4, z: -8.4, y: F[1] - .3, scale: 1.4, seed: 5 }); addKoreanPine(b, { x: 7.8, z: -6.8, y: F[1] - .8, scale: 1.25, seed: 9 }); addKoreanPine(b, { x: 7.2, z: 3.2, y: (F[3] + 0) / 2 - .4, scale: 1.1, seed: 2 });
await finishSite(b, { id: 'ruin-chungju-cheongnyongsaji', name: '충주 청룡사지 보각국사탑', en: 'Stupa of State Preceptor Bogak, Cheongnyongsa Temple Site, Chungju', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat, lon, ry, town: false, near: 1000, clear: 2,
  footprint: rect(-5, 5, -7.4, 9), coll: [[-4.6, 4.6, -7, 6.6, T], [-.85, .85, -.85, .85, T + 2.6], [-.62, .62, 2.9, 4.4, T + 2], [-.98, .98, -4.95, -3.85, T + 3.6]],
  notes: 'Published sizes and forms: stupa 263 cm, octagonal, lotus of 16 petals on the lower and upper stones, lions and cloud dragons by turns on the middle stone, coiled dragon columns and armed guardians on the near spherical body, roof with dragon heads on the ridges and a complete finial (https://encykorea.aks.ac.kr/Article/E0056418). Lantern 203 cm on a crouching lion, square, open to the front and back, finial lost (E0056420). Stele 322 x 115.5 x 20.5 cm on a square pedestal without a capstone (E0056419). Moved about 8.5 m east onto the clearing seen in satellite imagery, about 10 x 18 m between the trees; the monuments themselves cannot be told apart there. The three stand in one row as first built; the source says the lantern was moved in front of the main hall later. Widths of the parts, spacing, terrace, steps, carving details, trees and heading are estimates. The strokes on the stele are not a copy of the text.' });
