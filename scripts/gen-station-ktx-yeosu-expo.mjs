// Yeosu Expo Station, the terminus of the Jeolla line. The plan follows the
// OpenStreetMap footprint: a long bar across the end of the tracks whose west
// end swells into a prow over the station square. It is drawn at about 0.62 of
// the mapped length to keep clear of the Expo tower. A 2009 report gives three
// storeys; roof profile, glazing, columns and colours are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2009), id = 'station-ktx-yeosu-expo';
const G = 1.5, F = 1.62, WHITE = 0xc3c6c5, STEEL = 0x959da1, DARK = 0x3a4348, STONE = 0x9f9a90, WARM = 0xe6d8b6;
// Smooth curve through [x, value] pairs.
const curve = pts => x => {
  let i = pts.findIndex(p => p[0] > x); i = i < 1 ? (i ? pts.length - 1 : 1) : i;
  const p = pts[i - 1], q = pts[i], t = Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0])));
  const m = k => k <= 0 || k >= pts.length - 1 ? 0 : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]);
  const h = q[0] - p[0], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * h * m(i - 1) + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * h * m(i);
};
const R0 = -36.2, R1 = 33.2, ZB = -16;
const front = curve([[R0, -3.5], [-33.8, 2.2], [-29, 10.5], [-23.5, 17], [-18.6, 19.6], [-13.6, 13.6], [-8.5, 5.6], [-3, 2.8], [10, 2.3], [20, 1.8], [R1, -1.9]]);
const wave = curve([[R0, 13.9], [-28, 15.9], [-19, 16.55], [-9, 14.4], [2, 12], [12, 11.35], [23, 12.2], [R1, 14]]);
const top = (x, z) => wave(x) + (z > 2 ? 1.02 * ((z - 2) / 17.6) ** 2 : -.5 * ((2 - z) / 18) ** 2);
const wall = x => Math.min(front(x) - 3.1, 6.2);
const lerp = (a, c, t) => a + (c - a) * t;

// Roof: seamed metal skin, thick white edge and a lined soffit.
const NX = 58, NZ = 6, T = .62, xs = Array.from({ length: NX + 1 }, (_, i) => lerp(R0, R1, i / NX));
const E = (x, k, d = 0) => { const z = lerp(ZB, front(x), k / NZ); return [x, top(x, z) - d, z]; };
for (let i = 0; i < NX; i++) {
  const p = xs[i], q = xs[i + 1];
  for (let k = 0; k < NZ; k++) {
    const sky = k === 2 && i > 27 && i % 3 === 1;
    addQuad(b, E(p, k + 1), E(q, k + 1), E(q, k), E(p, k), sky ? 0x74858c : jitter(b, 0xaeb4b5, .035), sky ? GLOW : 0);
    addQuad(b, E(p, k, T), E(q, k, T), E(q, k + 1, T), E(p, k + 1, T), jitter(b, k % 2 ? 0xa39783 : 0xa99d89, .05));
    if (i) addStrut(b, E(p, k, -.02), E(p, k + 1, -.02), .045, 0x9ba2a4);
  }
  addQuad(b, E(p, NZ, T), E(q, NZ, T), E(q, NZ), E(p, NZ), WHITE);
  addQuad(b, E(q, 0, T), E(p, 0, T), E(p, 0), E(q, 0), WHITE);
  addStrut(b, E(p, NZ, -.02), E(q, NZ, -.02), .1, 0x8b9498);
  // Recessed soffit lamps follow the edge.
  const e = E((p + q) / 2, NZ - .28, T + .012);
  if (i % 2) addQuad(b, [e[0] - .3, e[1], e[2] - .1], [e[0] + .3, e[1], e[2] - .1], [e[0] + .3, e[1], e[2] + .1], [e[0] - .3, e[1], e[2] + .1], WARM, GLOW);
}
for (const [x, s] of [[R0, -1], [R1, 1]]) for (let k = 0; k < NZ; k++) {
  const q = [E(x, k, T), E(x, k + 1, T), E(x, k + 1), E(x, k)];
  addQuad(b, ...(s < 0 ? q : q.reverse()), WHITE);
}

// Any vertical wall run, as a frame (u, y, outward).
const run = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return [(u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d], l];
};
const W0 = -32.6, W1 = 30.6, BZ = -14.6;
const under = p => top(p[0], p[1]) - T + .03;
const glass = (p, q, { rows = [F, 4.5, 5.3, 8.1, 10.8, 13.5], door = false, solid = false } = {}) => {
  const [f, l] = run(p, q), hp = under(p), hq = under(q);
  for (let k = 0; k < rows.length; k++) {
    const lo = rows[k], hi = rows[k + 1] ?? 99, a = Math.min(hi, hp), c = Math.min(hi, hq);
    if (a <= lo && c <= lo) break;
    if (door && k === 0) {
      for (const s of [0, 1]) {
        panel(b, f, s * l / 2 + .04, (s + 1) * l / 2 - .04, lo, hi, -.12, 0x5f7680, GLOW);
        bar(b, f, s ? l / 2 + .12 : l / 2 - .17, s ? l / 2 + .17 : l / 2 - .12, lo + .85, lo + 1.5, -.1, .02, 0xb5b9b9);
        bar(b, f, s * l / 2, s * l / 2 + .05, lo, hi, -.12, .02, DARK);
      }
    } else {
      const lit = k !== 1 && !solid && b.rng() < .27;
      const hex = k === 1 ? shade(0x5a666c, .95) : solid ? jitter(b, 0x9b9d99, .05) : lit ? shade(HUE.glassPale, .8 + b.rng() * .45) : jitter(b, 0x456170, .2);
      addQuad(b, f(0, lo), f(l, lo), f(l, Math.max(lo, c)), f(0, Math.max(lo, a)), hex, lit ? GLOW : 0);
      if (!solid && k !== 1 && l > 1.1) bar(b, f, l / 2 - .02, l / 2 + .02, lo, Math.max(lo + .01, Math.min(a, c)), 0, .05, DARK);
    }
    bar(b, f, 0, l, lo - .05, lo + .05, 0, .12, k === 1 || k === 2 ? 0xa6abab : DARK);
  }
  const m = F - .12; bar(b, f, -.05, .05, m, hp, 0, .2, 0xa6abab);
};
// Square front: curved glass wall below the roof edge.
const NF = 46, fx = Array.from({ length: NF + 1 }, (_, i) => lerp(W0, W1, i / NF)), line = fx.map(x => [x, wall(x)]);
const doors = i => { const x = (fx[i] + fx[i + 1]) / 2; return (x > -21.5 && x < -13) || (x > 4 && x < 9.6); };
for (let i = 0; i < NF; i++) glass(line[i], line[i + 1], { door: doors(i) });
for (const [p, q] of [[[W0, BZ], line[0]], [line[NF], [W1, BZ]]]) {
  const n = Math.round(Math.abs(q[1] - p[1]) / 1.5);
  for (let i = 0; i < n; i++) { const m = t => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; glass(m(i / n), m((i + 1) / n), { solid: i > n - 3 && p[0] > 0 }); }
}
// Track side: panelled wall with a window band, platform doors and canopy.
{
  const n = 34, w = (W1 - W0) / n;
  for (let i = 0; i < n; i++) {
    const p = [W1 - i * w, BZ], q = [W1 - (i + 1) * w, BZ], gate = i % 9 > 2 && i % 9 < 6;
    glass(p, q, { rows: [F, 4.5, 5.3, 6.6, 9.2, 13.5], door: gate, solid: !gate && i % 2 === 0 });
  }
  addBox(b, W0 - 1, W1 + 1, 4.72, 5, BZ - 2.6, BZ - .1, WHITE, 0, { bottom: true });
  for (let i = 0; i <= 10; i++) { const x = lerp(W0, W1, i / 10); addStrut(b, [x, 5, BZ - 2.4], [x, 6.6, BZ - .1], .05, STEEL); }
  for (let i = 0; i < 16; i++) { const x = lerp(W0 + 2, W1 - 2, i / 15); addBox(b, x - .5, x + .5, 4.69, 4.72, BZ - 1.4, BZ - 1.25, WARM, GLOW, { bottom: true }); }
}
// Core of the building behind the glass, so nothing shows through.
for (let i = 0; i < NF; i += 2) addQuad(b, [fx[i], F - .02, BZ], [fx[i], F - .02, wall(fx[i])], [fx[i + 2], F - .02, wall(fx[i + 2])], [fx[i + 2], F - .02, BZ], STONE);

// Stone plinth and square paving that follow the curved wall.
for (let i = 0; i < NF; i++) {
  const [x0, z0] = line[i], [x1, z1] = line[i + 1];
  addQuad(b, [x0, 0, z0 + .5], [x1, 0, z1 + .5], [x1, F, z1 + .5], [x0, F, z0 + .5], 0x7e7a71);
  addQuad(b, [x0, F, z0 + .5], [x1, F, z1 + .5], [x1, F, z1 - .1], [x0, F, z0 - .1], jitter(b, STONE, .06));
}
addBox(b, W0 - .4, W1 + .4, 0, F - .01, BZ - .5, -5.5, 0x7e7a71);
for (const x of [W0, W1]) addBox(b, x - .5, x + .5, 0, F, BZ, wall(x) + .5, 0x7e7a71);
for (let x = -31; x < 32; x += 1.75) {
  const far = Math.max(6.6, front(x + .9) + 1.2), near = Math.max(wall(x), wall(x + 1.75)) + .55, n = Math.ceil((far - near) / 1.9);
  for (let k = 0; k < n; k++) { const z = near + k * (far - near) / n, y = G + .05; addQuad(b, [x + .015, y, z + (far - near) / n - .015], [x + 1.735, y, z + (far - near) / n - .015], [x + 1.735, y, z + .015], [x + .015, y, z + .015], jitter(b, k % 3 ? 0x99948a : 0x87837b, .06)); }
}

// Columns: leaning pairs under the prow, slim posts along the bar.
const post = (x, z, X, Z, r) => {
  const y = top(X, Z) - T + .05, n = 10, p = (i, t) => { const a = i / n * Math.PI * 2, w = r * (1 - .3 * t); return [lerp(x, X, t) + Math.cos(a) * w, lerp(G, y, t), lerp(z, Z, t) + Math.sin(a) * w]; };
  for (let i = 0; i < n; i++) addQuad(b, p(i + 1, 0), p(i, 0), p(i, 1), p(i + 1, 1), 0xb4b8b7);
  addPolyFrustum(b, { cx: x, cz: z, y0: G - .3, y1: G + .32, r0: r * 1.9, r1: r * 1.6, sides: 10, hex: 0x7b7a74 });
};
for (const [x, z] of [[-27.5, 9.6], [-19.5, 14.6], [-12.8, 9.4]]) for (const s of BOTH) post(x + s * .5, z, x + s * 2.6, z + .6, .3);
for (let x = -4; x < 31; x += 5.6) post(x, front(x) - 1.1, x, front(x) - .7, .19);
post(-33.2, .4, -33.4, .2, .2);

// Entrance canopies and a name beam with a clock.
for (const [x0, x1] of [[-22.4, -12.6], [3, 10.4]]) {
  const z = Math.max(wall(x0), wall(x1));
  addBox(b, x0, x1, 4.62, 4.9, z - .4, z + 2.3, WHITE, 0, { bottom: true });
  addBox(b, x0 - .04, x1 + .04, 4.56, 4.96, z + 2.3, z + 2.38, 0x49697a);
  for (let x = x0 + 1; x < x1; x += 1.6) addBox(b, x - .35, x + .35, 4.59, 4.62, z + 1, z + 1.15, WARM, GLOW, { bottom: true });
  for (const x of [x0 + .5, x1 - .5]) addStrut(b, [x, 4.9, z + 2.1], [x, 7.4, z + .05], .045, STEEL);
}
{
  const f = wallFrame('front', 6.34);
  bar(b, f, -22, -13, 8.35, 9.75, 0, .22, 0x3f5866);
  panel(b, f, -21.7, -13.3, 8.45, 8.56, .235, 0xc4d0d0, GLOW);
  signText(b, f, '여수엑스포역', -17.5, 8.68, .92, { d: .25, bucket: GLOW, gap: .22 });
  // Clock post on the square.
  const X = 13.6, Z = 6.2;
  addBox(b, X - .45, X + .45, G - .4, G + .35, Z - .45, Z + .45, 0x7b7a74);
  addBox(b, X - .14, X + .14, G + .35, 5.2, Z - .14, Z + .14, DARK);
  for (const s of BOTH) {
    const n = 20, z = Z + s * .24;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2, p = (q, r, d) => [X + Math.cos(q) * r, 5.75 + Math.sin(q) * r, z + s * d]; addQuad(b, [X, 5.75, z], p(a, .5, 0), p(c, .5, 0), [X, 5.75, z], 0xd6d5cb, GLOW); addQuad(b, p(a, .5, .03), p(c, .5, .03), p(c, .62, .03), p(a, .62, .03), DARK); addQuad(b, p(a, .62, .03), p(c, .62, .03), [X + Math.cos(c) * .62, 5.75 + Math.sin(c) * .62, Z], [X + Math.cos(a) * .62, 5.75 + Math.sin(a) * .62, Z], DARK); }
    addStrut(b, [X, 5.75, z + s * .03], [X + s * .22, 5.95, z + s * .03], .025, 0x22262a); addStrut(b, [X, 5.75, z + s * .03], [X - s * .06, 6.15, z + s * .03], .018, 0x22262a);
  }
}
// Square furniture: bollards, benches, planters and bins.
for (let x = -9; x <= 30; x += 3) { addPolyFrustum(b, { cx: x, cz: 7.2, y0: G - .2, y1: G + .8, r0: .1, r1: .1, sides: 8, hex: 0x6f777a }); addPolyFrustum(b, { cx: x, cz: 7.2, y0: G + .62, y1: G + .7, r0: .107, r1: .107, sides: 8, hex: 0xcfc7a4, bucket: GLOW, capTop: false }); }
for (const x of [18, 24]) {
  for (let k = 0; k < 4; k++) addBox(b, x - 1.1, x + 1.1, G + .44, G + .5, 4.9 + k * .13, 5 + k * .13, 0x85664a, 0, { bottom: true });
  for (const s of BOTH) addBox(b, x + s * .85 - .05, x + s * .85 + .05, G, G + .44, 4.95, 5.36, DARK);
  addBox(b, x + 1.7, x + 3.6, G - .2, G + .5, 4.7, 5.6, 0x8d897f); addBox(b, x + 1.8, x + 3.5, G + .5, G + .72, 4.8, 5.5, 0x4c6140);
}
await finishModel(b, id, { quantum: .002, slack: .01, fine: .9 });
