// Baekje cliff Buddhas of Seosan and Taean, and the Bronze Age village of Songgukri. Models of the actual places instead of shared archetypes.
// Run: node scripts/regional-landmarks/chungcheong/ancient-sites.mjs [id ...]
import { createHeritageBuilder, addPaljakRoof, addKoreanPine, mulberry32, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, rect, ellipse, prism, lathe, tube, sheet, stairs, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, abs, min, max, hypot, sqrt, exp, round, floor, atan2 } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const g = (x, m, s) => exp(-(((x - m) / s) ** 2));
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const table = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], smooth(T[i - 1][0], T[i][0], x)); return T.at(-1)[1]; };
// Half an ellipsoid standing out of the wall, and a rounded limb between two points.
const egg = (x, y, cx, cy, rx, ry, h) => h * sqrt(max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
const limb = (x, y, a, b, r, h) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return h * sqrt(max(0, 1 - ((x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2) / (r * r))); };

// ---- carved figures. Each is a relief height in metres at (x, y), feet at 0, for a figure H high --------------------
// The pointed jewel halo behind a head: lotus petals in the middle, rings, and flames at the rim.
function halo(x, y, cy, r, { flame = true, petals = 10 } = {}) {
  const dx = x, dy = y - cy, a = atan2(dx, dy), tip = 1 + .34 * exp(-((a / .34) ** 2)), d = hypot(dx, dy) / (r * tip);
  if (d > 1.02) return 0;
  let h = .035 * (1 - smooth(.97, 1.02, d));
  h += .018 * g(d, .96, .03) + .016 * g(d, .6, .025);
  h += .022 * (d < .57) * smooth(.2, .3, d) * abs(cos(a * petals / 2));
  if (flame && d > .63 && d < .93) h += .014 * (.5 + .5 * sin(a * 18 + d * 16));
  return h;
}
// The head in the coarse rock sheet is only a base. carveHead lays the real one over it.
const headRelief = (x, y, cx, cy, rx, ry, d) => egg(x, y, cx, cy, rx * .92, ry * .92, d * .72);
// A head with almond eyes, broad nose and a smile, as its own fine sheet. (u, v) run from -1 to 1 across and up.
// z(x, y) is the rock surface, d the depth of the head, smile how far the corners of the mouth turn up, worn 0 to 1.
function carveHead(b, { cx, cy, rx, ry, d, smile = .8, worn = 0, z, tones: [stone, pale, dark], nu = 30, nv = 34, crown = false }) {
  const at = (p, q) => { const u = (1 - 2 * p), v = 2 * q - 1; return [u * sqrt(1 - v * v / 2), v * sqrt(1 - u * u / 2)]; };
  const k = 1 - worn, mouth = u => -.46 + smile * .72 * u * u;
  const relief = (u, v) => {
    const a = abs(u); let h = d * max(0, 1 - u * u - v * v) ** .4;
    const f = .13 * g(a, 0, .1 + .11 * smooth(.3, -.2, v)) * smooth(-.27, -.16, v) * (1 - smooth(.25, .55, v))                // nose
      + .05 * g(v, .36 - .5 * (a - .4) ** 2, .05) * smooth(.06, .16, a) * (1 - smooth(.74, .88, a)) - .06 * g(v, .24, .07) * g(a, .4, .28)
      + .075 * g(v, .12 + .06 * a, .085) * g(a, .4, .24) - .035 * g(v, .09 + .1 * (a - .4) ** 2, .02) * (1 - smooth(.6, .68, a)) * smooth(.12, .18, a) // lids and the slit
      + .09 * g(v, -.2, .2) * g(a, .52, .2) - .035 * g(v, -.33 + .4 * (a - .3), .05) * g(a, .4, .1)                            // cheeks lifted by the smile
      + .075 * g(v, mouth(u) + .075, .05) * g(a, 0, .3) + .07 * g(v, mouth(u) - .07, .05) * g(a, 0, .24) - .028 * g(v, mouth(u), .034) * (1 - smooth(.36, .5, a))
      + .06 * g(v, -.8, .12) * g(a, 0, .26) + (crown ? 0 : .05 * smooth(.56 - .16 * a * a, .62 - .16 * a * a, v));
    return h + f * rx * 1.5 * (1 - .6 * worn);
  };
  sheet(b, (p, q) => { const [u, v] = at(p, q), x = cx + u * rx, y = cy + v * ry; return [x, y, z(x, y) + relief(u, v) - .015]; }, nu, nv, (p, q) => {
    const [u, v] = at(p, q), a = abs(u), line = max(g(v, mouth(u), .03) * (1 - smooth(.38, .48, a)), .9 * g(v, .09 + .1 * (a - .4) ** 2, .03) * (1 - smooth(.6, .7, a)) * smooth(.1, .17, a), .45 * g(v, -.27, .035) * g(a, 0, .2), .35 * g(v, .25, .05) * g(a, .4, .3), crown ? 0 : .4 * smooth(.56 - .16 * a * a, .62 - .16 * a * a, v));
    return mix(mix(stone, pale, .75), dark, .8 * k * line + .1 * worn + .4 * smooth(.85, 1, u * u + v * v)); });
}
// Open hand in the round: up = palm raised, else held low with the last two fingers curled.
function carveHand(b, cx, cy, z0, s, up, hex) {
  sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, t = -PI / 2 + v * PI; return [cx + .1 * s * cos(a) * cos(t), cy + .115 * s * sin(t), z0 + .06 * s * sin(a) * cos(t)]; }, 10, 6, hex);
  for (let i = 0; i < 4; i++) { const q = (i - 1.5) * .05 * s, e = up ? 1 : -1, l = (.21 - abs(i - 1.4) * .03) * s; tube(b, !up && i > 1 ? [[cx + q, cy + e * .07 * s, z0], [cx + q, cy + e * .14 * s, z0 + .05 * s], [cx + q, cy + e * .09 * s, z0 + .1 * s]] : [[cx + q, cy + e * .06 * s, z0], [cx + q * 1.1, cy + e * l * .6 - 0, z0 + .02 * s], [cx + q * 1.15, cy + e * (l + .05 * s), z0 + .01 * s]], .026 * s, hex, { sides: 5 }); }
  const t = up ? 1 : -1; tube(b, [[cx + t * .07 * s, cy, z0 + .02 * s], [cx + t * .14 * s, cy + t * .1 * s, z0 + .04 * s]], .028 * s, hex, { sides: 5 });
}
const lotus = (x, y, w, h, d) => (y < 0 || y > h || abs(x) > w ? 0 : d * sqrt(max(0, 1 - (x / w) ** 4)) * (.72 + .28 * abs(cos(x / w * PI * 3.5))) * (1 - .45 * y / h));

// Standing Buddha in a heavy robe: right palm up, left palm out and down.
function buddha(x, y, { H, wide = 1, deep = 1 }) {
  const s = H / 2.8, X = x / s / wide, Y = y / s, ax = abs(X); let h = 0;
  const W = table([[0, .43], [.35, .47], [1.1, .5], [1.75, .56], [2.02, .5], [2.16, .26], [2.24, .12]], Y);
  if (Y > .16 && Y < 2.24 && ax < W) {
    h = .30 * (1 - (ax / W) ** 4) ** .5 * smooth(.1, .5, Y + .35);
    const arc = Y - .62 * X * X, leg = 1 - smooth(.8, 1.05, Y);                    // U folds from the chest to the shins
    h += .011 * (abs(sin(arc * 17)) - .5) * smooth(.26, .4, Y) * (1 - smooth(1.72, 1.86, Y)) * (1 - smooth(.3, .42, ax));
    h -= .035 * leg * g(X, 0, .05) * smooth(.2, .35, Y);
    h += .02 * sin(ax * 62) * smooth(.36, .46, ax) * (1 - smooth(1.2, 1.5, Y));      // sleeves falling at the sides
    h -= .05 * g(Y, 1.86 - .5 * ax, .035) * (ax < .25);                              // neckline
  }
  if (Y < .3) for (const f of [-.17, .17]) h = max(h, egg(X, Y, f, .19, .13, .09, .34));
  h = max(h, lotus(X, Y, .66, .17, .3));
  h = max(h, limb(X, Y, [-.5, 1.72], [-.52, 1.32], .14, .3), limb(X, Y, [-.52, 1.32], [-.36, 1.55], .11, .36), limb(X, Y, [.5, 1.72], [.52, 1.24], .14, .3), limb(X, Y, [.52, 1.24], [.36, 1.18], .11, .35));
  h = max(h, egg(X, Y, 0, 2.17, .17, .16, .27), headRelief(X, Y, 0, 2.46, .245, .3, .3));
  for (const e of [-1, 1]) h = max(h, egg(X, Y, e * .26, 2.42, .045, .2, .17));     // ears
  h = max(h, egg(X, Y, 0, 2.72, .13, .1, .24), Y > 2.6 ? egg(X, Y, 0, 2.56, .235, .19, .29) : 0); // plain hair and its knot
  return h * s * deep;
}
// Standing bodhisattva with a tall crown, a jewel held in both hands at the chest.
function bodhisattva(x, y, { H, deep = 1 }) {
  const s = H / 1.7, X = x / s, Y = y / s, ax = abs(X); let h = 0;
  const W = table([[0, .27], [.3, .25], [.72, .23], [.95, .21], [1.14, .27], [1.24, .22], [1.31, .1]], Y);
  if (Y > .1 && Y < 1.31 && ax < W) {
    h = .19 * (1 - (ax / W) ** 4) ** .5;
    h += .013 * sin((Y - .9 * X * X) * 40) * (1 - smooth(.68, .78, Y)) - .025 * g(X, 0, .025) * (1 - smooth(.6, .75, Y));
    h += .02 * g(Y, 1.19 - .9 * X * X, .018) * (ax < .16);                                                       // necklace
  }
  for (const e of [-1, 1]) { h = max(h, limb(X, Y, [e * .25, 1.18], [e * .29, .92], .07, .19), limb(X, Y, [e * .29, .92], [e * .05, .98], .055, .24)); h = max(h, limb(X, Y, [e * .3, 1.05], [e * .34, .18], .045, .1), egg(X, Y, e * .09, .12, .07, .05, .2)); }
  h = max(h, egg(X, Y, 0, 1.01, .055, .06, .29), lotus(X, Y, .36, .1, .2), egg(X, Y, 0, 1.3, .09, .09, .17), headRelief(X, Y, 0, 1.44, .125, .155, .19));
  if (Y > 1.5 && Y < 1.73 && ax < .14) h = max(h, .17 * sqrt(max(0, 1 - (ax / (.14 - .05 * smooth(1.6, 1.73, Y))) ** 4)) + .02 * abs(cos(X * 40)));
  return h * s * deep;
}
// Seated in thought: one ankle on the other knee.
function pensive(x, y, { H }) {
  const s = H / 1.66, X = x / s, Y = y / s; let h = 0;
  h = max(h, lotus(X, Y, .38, .12, .22), egg(X, Y, 0, .42, .3, .24, .2), egg(X, Y, 0, .98, .2, .3, .2));
  h = max(h, limb(X, Y, [-.2, .62], [.24, .58], .1, .3), limb(X, Y, [.17, .6], [.16, .2], .085, .25), egg(X, Y, .17, .15, .08, .05, .26), egg(X, Y, -.24, .6, .1, .1, .3));
  h += h > 0 ? .012 * sin((Y - .8 * X * X) * 42) * (1 - smooth(.52, .6, Y)) * smooth(.12, .2, Y) : 0;
  h = max(h, limb(X, Y, [-.2, 1.14], [-.24, .82], .065, .2), limb(X, Y, [-.24, .82], [-.07, .72], .055, .27), limb(X, Y, [.2, 1.14], [.24, .84], .065, .2), limb(X, Y, [.24, .84], [.1, .66], .055, .27));
  h = max(h, egg(X, Y, 0, 1.24, .08, .08, .17), headRelief(X, Y, 0, 1.38, .125, .155, .19));
  if (Y > 1.45 && Y < 1.68 && abs(X) < .14) h = max(h, .17 * sqrt(max(0, 1 - (abs(X) / .14) ** 4)));
  return h * s;
}
// Rock face as one sheet with a fine grid over the carving [x0, x1, y0, y1] and a coarse one around it.
function rockFace(b, { x: [X0, X1], y: [Y0, Y1], fine: [x0, x1, y0, y1], cell, relief, base, tint }) {
  const line = (a, c, d, e) => { const L = []; for (let v = a; v < c - .3; v += (c - a) / max(1, round((c - a) / .55))) L.push(v); const n = round((d - c) / cell); for (let i = 0; i <= n; i++) L.push(lerp(c, d, i / n)); const m = max(1, round((e - d) / .55)); for (let i = 1; i <= m; i++) L.push(lerp(d, e, i / m)); return L; };
  const U = line(X0, x0, x1, X1).reverse(), V = line(Y0, y0, y1, Y1), nu = U.length - 1, nv = V.length - 1;
  const at = (u, v) => { const x = U[clamp(round(u * nu), 0, nu)], y = V[clamp(round(v * nv), 0, nv)]; return [x, y]; };
  const H = (x, y) => (x > x0 - .01 && x < x1 + .01 && y > y0 - .01 && y < y1 + .01 ? relief(x, y) : 0);
  sheet(b, (u, v) => { const i = clamp(floor(u * nu + 1e-6), 0, nu), j = clamp(floor(v * nv + 1e-6), 0, nv), fu = u * nu - i, fv = v * nv - j; const x = lerp(U[i], U[min(nu, i + 1)], fu), y = lerp(V[j], V[min(nv, j + 1)], fv); const [bx, by, bz] = base(x, y); return [bx, by, bz + H(x, y)]; }, nu, nv, (u, v) => { const [x, y] = at(u, v), e = .05, h = H(x, y), dent = (H(x - e, y) + H(x + e, y) + H(x, y - e) + H(x, y + e)) / 4 - h, low = H(x, y + .09) - h; return tint(x, y, h, clamp(dent * 9 + max(0, low) * .7, -.25, .6)); });
}
const blotch = (x, y) => .5 + .25 * sin(x * 1.7 + 2.2 * sin(y * .9)) + .16 * sin(y * 4.1 + x * 2.3) + .1 * sin(x * 11 + y * 7);
const rockTint = (stone, pale, dark, lichen) => (x, y, h, dent) => { const n = blotch(x, y), c = mix(mix(stone, pale, h > .02 ? .35 + .4 * n : n * .55), lichen, h > .02 ? 0 : .4 * smooth(.72, .95, blotch(x * .6 + 3, y * .7))); return dent > 0 ? mix(c, dark, dent) : mix(c, '#d9cdb8', -dent); };
// Boulder: a lumpy closed body.
const boulder = (b, cx, cy, cz, rx, ry, rz, stone, dark, seed, n = 12) => sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, t = -PI / 2 + v * PI, k = 1 + .1 * sin(a * 3 + seed) + .07 * sin(a * 5 + t * 4 + seed * 2) + .05 * cos(t * 6 + seed), p = q => Math.sign(q) * abs(q) ** .72; return [cx + rx * k * p(cos(a)) * abs(cos(t)) ** .72, cy + ry * k * p(sin(t)), cz + rz * k * p(sin(a)) * abs(cos(t)) ** .72]; }, n * 2, n, (u, v) => mix(stone, dark, .5 * (1 - v) * abs(sin(u * 17 + seed)) + .3 * (blotch(u * 9 + seed, v * 7) > .7)));
const ground = (lat, lon, ry, pts, town = false) => { const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town); return H.slice(1).map(h => h - H[0]); };

// ---- Seosan: the smiling triad of Baekje on Inbawi rock ---------------------------------------------------------------
sites['ruin-seosan-yonghyeonri-buddha'] = async () => {
  const lat = 36.773951, lon = 126.605144, ry = .3, T = 2.2; // T: terrace in front of the cliff, level with the uphill side
  const b = createHeritageBuilder({ seed: 7, matteOpts: { rough: .92, metal: 0 } });
  const stone = '#80705d', pale = '#a39279', dark = '#40362e', lichen = '#535546';
  const F = T + .75; // foot of the figures above the terrace
  const relief = (x, y0) => { const y = y0 - F;
    const main = max(buddha(x, y, { H: 2.8 }), y > 0 ? halo(x, y, 2.44, .62) : 0);
    const left = max(bodhisattva(x + 1.33, y, { H: 1.7 }), halo(x + 1.33, y, 1.46, .34, { flame: false, petals: 8 }));
    const right = max(pensive(x - 1.3, y, { H: 1.66 }), halo(x - 1.3, y, 1.4, .34, { flame: false, petals: 8 }));
    return max(main, left, right); };
  // The face leans out by ten degrees, so rain falls clear of the carving.
  const lean = y => (y - F) * .17, edge = x => .35 * smooth(2.4, 4.6, abs(x));
  const base = (x, y) => { const out = abs(x) > 2.05 || y < F - .1 || y > F + 3.35 ? 1 : 0; return [x, y, lean(max(y, T)) - 1.6 * edge(x) - .5 * smooth(F + 3.7, F + 5.6, y) + out * (.09 * sin(x * 2.1 + y * 1.3) + .07 * sin(y * 3.7 + x) + .22 * smooth(F + 3.3, F + 3.6, y))]; };
  rockFace(b, { x: [-4.7, 4.7], y: [-3, F + 5], fine: [-2.0, 1.95, F - .05, F + 3.3], cell: .064, relief, base, tint: rockTint(stone, pale, dark, lichen) });
  const z = (x, y) => lean(max(y, T)), tones = [stone, pale, dark];
  carveHead(b, { cx: 0, cy: F + 2.46, rx: .25, ry: .305, d: .31, smile: .85, z, tones });
  carveHead(b, { cx: -1.33, cy: F + 1.44, rx: .13, ry: .16, d: .2, smile: .9, z, tones, nu: 20, nv: 24, crown: true }); carveHead(b, { cx: 1.3, cy: F + 1.38, rx: .13, ry: .16, d: .2, smile: .9, z, tones, nu: 20, nv: 24, crown: true });
  carveHand(b, -.36, F + 1.68, lean(F + 1.68) + .38, 1, true, pale); carveHand(b, .37, F + 1.12, lean(F + 1.12) + .37, 1, false, pale);
  // The body of the cliff behind and the great boulder resting on top like a hat
  boulder(b, 0, F + 1, -6.6, 5.3, 5, 4.9, stone, dark, 1, 13); boulder(b, .3, F + 5.4, -1.5, 4.4, 1.35, 3.3, '#756756', dark, 4);
  boulder(b, -5.6, T, -1.6, 2.1, 3.1, 2.6, '#756756', dark, 2, 9); boulder(b, 5.8, T + 1, -1.8, 2.3, 3.4, 2.7, stone, dark, 6, 9);
  // Terrace of cut stone, wall below it, steps down to the path, rail
  const paving = '#a49c8e', terrace = [[-5.6, -1], [5.6, -1], [5.6, 5.6], [-5.6, 5.6]];
  prism(b, terrace, -7, T, '#8c8477', { roofHex: paving });
  const rk = mulberry32(5), wall = (x0, x1, z, n) => { for (let r = 0; r < 5; r++) for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, x = x0 + (i + (r % 2) * .5) * w; if (x + w > x1 + .01) continue; b.pushQuad(WALL, [x + .05, T - .62 - r * .62, z], [x + w - .05, T - .62 - r * .62, z], [x + w - .05, T - .06 - r * .62, z], [x + .05, T - .06 - r * .62, z], mix('#9a9284', '#6f685d', rk())); } };
  wall(-5.6, 5.6, 5.66, 12);
  for (let i = -5; i < 5; i++) for (let j = 0; j < 5; j++) b.pushQuad(WALL, [i * 1.1 + .03, T + .012, j * 1.1 + 1.03], [i * 1.1 + 1.07, T + .012, j * 1.1 + 1.03], [i * 1.1 + 1.07, T + .012, j * 1.1 + .0], [i * 1.1 + .03, T + .012, j * 1.1 + .0], mix(paving, '#857d70', rk() * .6));
  stairs(b, -5.4, -3.2, 5.6, -1.2, T, '#9b9385');
  for (const [x0, x1] of [[-3, 5.4]]) { for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6); prism(b, rect(x - .07, x + .07, 5.28, 5.42), T, T + 1, '#7a5b3e'); } for (const y of [.5, .92]) tube(b, [[x0, T + y, 5.35], [x1, T + y, 5.35]], .045, '#8a6847', { sides: 6 }); }
  addKoreanPine(b, { x: 7.6, z: -5, y: 2.6, height: 8, seed: 3 }); addKoreanPine(b, { x: -7.8, z: -4.4, y: -3, height: 9, seed: 8 });
  await finishSite(b, { id: 'ruin-seosan-yonghyeonri-buddha', name: '서산 용현리 마애여래삼존상', en: 'Rock-carved Buddha Triad in Yonghyeon-ri, Seosan', gu: '충남 서산시', enGu: 'Seosan, Chungnam', lat, lon, ry, town: false, near: 1200, night: 1, clear: 2,
    footprint: [[-8.5, -9], [8.5, -9], [8.5, 5.8], [-3, 5.8], [-3, 9.8], [-6, 9.8], [-8.5, 4]], coll: [[-5.3, 5.3, -10.5, .3, 9], [-7.6, -4, -4, .8, 5], [4, 8, -4.4, .8, 6], [-5.6, 5.6, 0, 5.6, T], [-3, 5.4, 5.25, 5.45, T + 1]],
    notes: 'Standing Buddha 2.8 m high between a standing bodhisattva holding a jewel and a seated bodhisattva in thought, jewel shaped halos, lotus bases (https://encykorea.aks.ac.kr/Article/E0027818). Moved 18 m north-west onto the only open pale rock and terrace that satellite imagery shows among the trees, which is probably the site; low cloud covers part of it. The heights of the two attendants, the lean of the rock, the terrace and the heading are estimates. The face is turned south of the real direction because the terrain data rises to the east.' });
};

// ---- Taean: two Buddhas with a small bodhisattva between them ---------------------------------------------------------
sites['ruin-taean-dongmunri-buddha'] = async () => {
  const lat = 36.767021, lon = 126.298957, ry = 1.3, T = 1.5;
  const b = createHeritageBuilder({ seed: 9, matteOpts: { rough: .93, metal: 0 } });
  const stone = '#847d70', pale = '#a39c8d', dark = '#433d35', lichen = '#62675a', F = T + .35;
  const relief = (x, y0) => { const y = y0 - F, worn = .95; // granite worn by weather: softer and flatter than Seosan
    return max(buddha(x + 1.35, y, { H: 2.07, wide: 1.22, deep: worn }), buddha(x - 1.35, y, { H: 2.09, wide: 1.2, deep: worn }), bodhisattva(x, y, { H: 1.3, deep: worn }), .7 * halo(x + 1.35, y, 1.8, .42, { flame: false }), .7 * halo(x - 1.35, y, 1.82, .42, { flame: false })); };
  const base = (x, y) => { const niche = smooth(2.35, 2.45, abs(x)) + smooth(F + 2.55, F + 2.65, y) + (1 - smooth(F - .12, F - .04, y)), k = clamp(niche, 0, 1); return [x, y, .42 * k - 1.3 * smooth(3, 4.4, abs(x)) - .9 * smooth(F + 3, F + 4, y) + k * (.07 * sin(x * 2.4 + y) + .05 * sin(y * 4 + x * 1.3))]; };
  rockFace(b, { x: [-4.4, 4.4], y: [-3, F + 3.6], fine: [-2.5, 2.5, F - .14, F + 2.7], cell: .07, relief, base, tint: rockTint(stone, pale, dark, lichen) });
  const z = () => 0, tones = [stone, pale, dark], k = 2.07 / 2.8;
  for (const e of [-1.35, 1.35]) { carveHead(b, { cx: e, cy: F + 2.46 * k, rx: .25 * k * 1.15, ry: .305 * k, d: .23, smile: .45, worn: .45, z, tones, nu: 24, nv: 26 });
    carveHand(b, e - .36 * k * 1.2, F + 1.68 * k, .29, k * 1.15, true, pale); carveHand(b, e + .37 * k * 1.2, F + 1.12 * k, .28, k * 1.15, false, pale); }
  carveHead(b, { cx: 0, cy: F + 1.44 * 1.3 / 1.7, rx: .105, ry: .125, d: .16, smile: .45, worn: .5, z, tones, nu: 16, nv: 18, crown: true });
  boulder(b, 0, F + .6, -5.2, 5, 3.5, 3.9, stone, dark, 3, 12); boulder(b, -5, T - .4, -1.4, 1.7, 2.1, 2, '#736d63', dark, 5, 8); boulder(b, 5.1, T, -1.8, 1.9, 2.4, 2.2, stone, dark, 1, 8);
  const paving = '#a7a196'; prism(b, [[-5.4, -1], [5.4, -1], [5.4, 6], [-5.4, 6]], -7, T, '#8d877c', { roofHex: paving });
  stairs(b, -1.6, 1.6, 6, -.6, T, '#9b958a');
  // Open timber hall over the carving, tiled hip and gable roof
  const post = '#7b3f2f', beam = '#5d6b4f', E = T + 4.5;
  for (const x of [-4, -1.4, 1.4, 4]) for (const z of [1.2, 4.6]) { if (z < 2 && abs(x) < 2) continue; lathe(b, x, z, [[.32, T], [.3, T + .22]], '#9b958a', { sides: 10 }); lathe(b, x, z, [[.17, T + .2], [.17, E - .3]], post, { sides: 10 }); }
  for (const z of [1.2, 4.6]) prism(b, rect(-4.3, 4.3, z - .12, z + .12), E - .42, E - .1, beam, { bottom: true }); for (const x of [-4, -1.4, 1.4, 4]) prism(b, rect(x - .11, x + .11, .9, 4.9), E - .32, E, beam, { bottom: true });
  addPaljakRoof(b, { cx: 0, cz: 2.9, eaveX: 5.6, eaveZ: 3.8, ridgeX: 3.4, eaveH: E, ridgeH: E + 2, topH: E + 2.3, addGlow: false });
  addKoreanPine(b, { x: -7.4, z: -3, y: 0, height: 7, seed: 5 }); addKoreanPine(b, { x: 7.8, z: -4.4, y: 0, height: 8, seed: 2 });
  await finishSite(b, { id: 'ruin-taean-dongmunri-buddha', name: '태안 동문리 마애삼존불', en: 'Rock-carved Buddha Triad in Dongmun-ri, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat, lon, ry, town: false, near: 1200, night: 1, clear: 2,
    footprint: [[-8.2, -7.4], [8.6, -7.4], [8.6, 6.2], [1.8, 6.2], [1.8, 9.4], [-1.8, 9.4], [-1.8, 6.2], [-8.2, 6.2]], coll: [[-4.9, 4.9, -7, .5, 5.5], [-6.6, -3.6, -3.2, .5, 3], [3.6, 7, -4, .4, 3.8], [-5.4, 5.4, 0, 6, T], ...[-4, -1.4, 1.4, 4].map(x => [x - .2, x + .2, 4.4, 4.8, E]), ...[-4, 4].map(x => [x - .2, x + .2, 1, 1.4, E])],
    notes: 'A 1.3 m bodhisattva between Buddhas of 2.07 m and 2.09 m, in a square niche cut into the east face of the rock (https://encykorea.aks.ac.kr/Article/E0058971). Place, heading and roof size of the hall compared with satellite imagery. Its columns and roof form, the rock around the niche and the terrace are estimates.' });
};

// ---- Buyeo Songgukri: a Bronze Age village ----------------------------------------------------------------------------
sites['ancient-buyeo-songgukri'] = async () => {
  const lat = 36.261515, lon = 127.032676, ry = 0; // the excavation field east of the lane, with house marks on the ground
  const b = createHeritageBuilder({ seed: 11, matteOpts: { rough: .97, metal: 0 } }), rk = mulberry32(4);
  const straw = '#93804f', old = '#6e5e3d', wood = '#6e563b', clay = '#8d7350';
  const thatch = (k, i) => mix(straw, old, .2 * abs(sin(i * 2.7 + k * 1.9)) + k * .08);
  // Thatch in steps that hang over each other, on a round hut 3 to 5 m across.
  const round_ = (cx, cz, y, r, h) => {
    lathe(b, cx, cz, [[r * .98, y - 3], [r * .98, y + .55]], clay, { sides: 20 });
    const n = 5, P = []; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, R = t => (r + .55) * (1 - t) ** .92 + .12; P.push([R(t0) + .07, y + .22 + h * t0 - .1], [R(t1) + .02, y + .22 + h * t1]); }
    lathe(b, cx, cz, P, thatch, { sides: 22, smooth: false }); lathe(b, cx, cz, [[r * .5, y + .12], [r + .6, y + .12]].reverse(), old, { sides: 22 });
    lathe(b, cx, cz, [[.3, y + h + .05], [.2, y + h + .32], [.01, y + h + .5]], old, { sides: 8 });
    // Door: a low hood of poles and thatch facing the yard
    const a = atan2(-cz, -cx) , d = [cos(a), sin(a)], n2 = [-d[1], d[0]], at = (u, v, yy) => [cx + d[0] * u + n2[0] * v, y + yy, cz + d[1] * u + n2[1] * v], q = (p, hex) => { b.pushQuad(WALL, ...p, hex); b.pushQuad(WALL, ...[...p].reverse(), hex); };
    q([at(r + 1.1, -.75, .1), at(r - .6, -.75, .3), at(r - .6, 0, 1.75), at(r + 1.1, 0, 1.7)], straw); q([at(r + 1.1, .75, .1), at(r - .6, .75, .3), at(r - .6, 0, 1.75), at(r + 1.1, 0, 1.7)], old);
    q([at(r + .5, -.55, 0), at(r + .5, .55, 0), at(r + .5, .05, 1.35), at(r + .5, -.05, 1.35)], '#2a231b'); tube(b, [at(r + 1.12, -.78, -.2), at(r + 1.12, .06, 1.85)], .05, wood, { sides: 5 }); tube(b, [at(r + 1.12, .78, -.2), at(r + 1.12, -.06, 1.85)], .05, wood, { sides: 5 });
  };
  // Long house or raised hall: x along the ridge. up lifts the floor on posts.
  const long = (cx, cz, a, L, W, y, up, h) => {
    const c = cos(a), s = sin(a), P = (x, yy, z) => [cx + x * c + z * s, y + yy, cz - x * s + z * c], quad = (p, q, r, t, hex) => b.pushQuad(WALL, p, q, r, t, hex), l = L / 2, w = W / 2, e = up ? .6 : .75;
    if (up) { for (let i = 0; i <= round(L / 1.8); i++) for (const z of [-w, w]) { const x = lerp(-l, l, i / round(L / 1.8)); tube(b, [P(x, -3, z), P(x, up + 1.5, z)], .13, wood, { sides: 6 }); }
      const f = (z0, z1, y0, y1, hex) => { const A = [P(-l - .3, y0, z1), P(l + .3, y0, z1), P(l + .3, y0, z0), P(-l - .3, y0, z0)], B = A.map(p => [p[0], p[1] + y1 - y0, p[2]]); for (let i = 0; i < 4; i++) quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], hex); quad(...B, mix(hex, '#ffffff', .08)); quad(...[...A].reverse(), '#4d3d2a'); };
      f(-w - .3, w + .3, up - .2, up, '#836845'); f(-w - .05, w + .05, up, up + 1.45, '#7c6444');
      for (let i = 0; i < 7; i++) tube(b, [P(l * .1 - .28, i * up / 7 + .1, w + 1.2 - i * .16), P(l * .1 + .28, i * up / 7 + .1, w + 1.2 - i * .16)], .035, wood, { sides: 4 }); for (const x of [-.3, .3]) tube(b, [P(l * .1 + x, -.1, w + 1.25), P(l * .1 + x, up + .1, w + .1)], .045, wood, { sides: 5 }); }
    else for (const [p, q] of [[[-l, w], [l, w]], [[l, w], [l, -w]], [[l, -w], [-l, -w]], [[-l, -w], [-l, w]]]) quad(P(p[0], -3, p[1]), P(q[0], -3, q[1]), P(q[0], .6, q[1]), P(p[0], .6, p[1]), clay);
    const y0 = up ? up + 1.25 : .15, n = 4, m = max(6, round(L / 1.1));
    for (const z of [1, -1]) for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const t0 = k / n, t1 = (k + 1) / n, x = j => lerp(-l - .5, l + .5, j / m), D = t => (w + e) * (1 - t), A = P(x(i), y0 + h * t0 - .1, z * (D(t0) + .06)), B = P(x(i + 1), y0 + h * t0 - .1, z * (D(t0) + .06)), C = P(x(i + 1), y0 + h * t1, z * D(t1)), E = P(x(i), y0 + h * t1, z * D(t1)); z > 0 ? quad(A, B, C, E, thatch(k, i)) : quad(B, A, E, C, thatch(k, i)); }
    for (const x of [1, -1]) { const A = P(x * l, y0, w + .2), B = P(x * l, y0, -w - .2), C = P(x * l, y0 + h - .1, 0); b.pushTri(WALL, ...(x > 0 ? [A, B, C] : [B, A, C]), '#6a5537'); }
    for (const z of [1, -1]) quad(...(z > 0 ? [P(-l - .5, y0 - .1, 0), P(l + .5, y0 - .1, 0), P(l + .5, y0 - .1, w + e), P(-l - .5, y0 - .1, w + e)] : [P(-l - .5, y0 - .1, -w - e), P(l + .5, y0 - .1, -w - e), P(l + .5, y0 - .1, 0), P(-l - .5, y0 - .1, 0)]), old);
    tube(b, [P(-l - .55, y0 + h + .05, 0), P(l + .55, y0 + h + .05, 0)], .17, old, { sides: 7 }); if (!up) { quad(P(-.55, -.1, w + .78), P(.55, -.1, w + .78), P(.45, 1.35, w + .35), P(-.45, 1.35, w + .35), '#2a231b'); for (const x of [-.6, .6]) tube(b, [P(x, -.2, w + .84), P(x * .85, 1.5, w + .4)], .05, wood, { sides: 5 }); }
  };
  // Two round huts stand on the two round house marks that are seen on the ground, the others and the long hall around them
  const huts = [[3.8, -6.7, 2.5, 3.1], [5.9, 15.8, 2.5, 3], [-3.5, -20, 2.1, 2.7], [10.5, -20.5, 1.9, 2.5]], longs = [[-6, 16, .12, 8, 4.2, 0, 2.8]];
  const pts = [...huts, ...longs, [-10.5, -4, 0, 0]].map(p => [p[0], p[1]]), H = ground(lat, lon, ry, pts), coll = [];
  huts.forEach(([x, z, r, h], i) => { if (i < 2) lathe(b, x, z, [[4.8, H[i] - 2], [4.8, H[i] + .1], [4.3, H[i] + .22], [.1, H[i] + .24]], ['#8d8265', '#85805a', '#978a68'], { sides: 24 }); round_(x, z, H[i], r, h); coll.push({ pts: ellipse(x, z, r + .2, r + .2, 8), h: H[i] + 2.4 }); });
  longs.forEach(([x, z, a, L, W, up, h], i) => { long(x, z, a, L, W, H[huts.length + i], up, h); coll.push([x - L / 2, x + L / 2, z - W / 2, z + W / 2, H[huts.length + i] + 2.6]); });
  long(-10.5, -4, -PI / 2, 19.8, 3.4, H.at(-1), 1.7, 2.1); coll.push([-12.3, -8.7, -14, 6, H.at(-1) + 5]);
  // Posts of the fence along the south and east edge, set close together, with a gap for the way in
  const edge = [[-12.5, 22.2], [15.5, 20.6], [16.6, 8], [16.8, -14]], fence = []; for (let k = 0; k < 3; k++) { const [p, q] = [edge[k], edge[k + 1]], m = round(hypot(q[0] - p[0], q[1] - p[1]) / 1.15); for (let i = 0; i < m; i++) fence.push([lerp(p[0], q[0], i / m), lerp(p[1], q[1], i / m)]); } const FH = ground(lat, lon, ry, fence), gap = i => i > 9 && i < 13;
  fence.forEach(([x, z], i) => { if (gap(i)) return; const h = 1.9 + rk() * .5; lathe(b, x, z, [[.13, FH[i] - 2.2], [.12, FH[i] + h - .25], [.01, FH[i] + h]], mix(wood, '#8b7352', rk()), { sides: 6 }); if (i < fence.length - 1 && !gap(i + 1)) tube(b, [[x, FH[i] + 1.2, z], [fence[i + 1][0], FH[i + 1] + 1.2, fence[i + 1][1]]], .05, wood, { sides: 4 }); });
  // Hearth, storage jars of the Songgukri type, drying rack
  const hy = ground(lat, lon, ry, [[-1, 3]])[0], jy = ground(lat, lon, ry, [[2.5, 1]])[0], ry_ = ground(lat, lon, ry, [[-4.2, -1]])[0];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; boulder(b, -1 + .65 * cos(a), .12 + hy, 3 + .65 * sin(a), .2, .16, .18, '#7c766c', '#38342f', i, 4); } lathe(b, -1, 3, [[.6, .06 + hy], [.02, .14 + hy]], '#2c2723', { sides: 10 });
  for (const [x, z, s] of [[2.2, .6, 1], [2.9, .9, .8], [2.5, 1.5, .9]]) lathe(b, x, z, [[.1 * s, -.1], [.24 * s, .25 * s], [.27 * s, .42 * s], [.2 * s, .6 * s], [.24 * s, .68 * s], [.18 * s, .66 * s], [.02, .5 * s]].map(([r, y]) => [r, y + jy]), '#a2653f', { sides: 12 });
  for (const x of [-5.5, -3]) for (const s of [-.35, .35]) tube(b, [[x, ry_ - .8, -1 + s * 1.5], [x, ry_ + 1.8, -1 - s * .2]], .05, wood, { sides: 5 }); tube(b, [[-5.8, ry_ + 1.65, -1], [-2.7, ry_ + 1.65, -1]], .05, wood, { sides: 5 });
  await finishSite(b, { id: 'ancient-buyeo-songgukri', name: '부여 송국리 청동기 유적', en: 'Songgung-ri Bronze Age Village, Buyeo', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat, lon, ry, town: false, near: 1300, night: .8, clear: 2, lines: true,
    footprint: [[-15.5, -24], [14, -24.5], [18, -15], [17.8, 8], [16.4, 21.8], [-13, 23.2], [-14, 8]], coll,
    notes: 'Round houses 3 to 5 m across, rectangular houses and a post building of 19.8 by 3.4 m (https://encykorea.aks.ac.kr/Article/E0024420). Placed on the excavation field east of the lane, where satellite imagery shows two round and several long house marks on the ground; no standing huts are visible there. Walls, thatch, the fence and the layout of the houses are a reconstruction and estimates.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
