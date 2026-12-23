// Haenam Dinosaur Museum at the Uhang-ri fossil site, Hwangsan-myeon. The plan
// is the mapped eye-shaped outline, 49 by 28 m, set against a slope. Published
// facts used: eight exhibition halls on the first and second floors, life-size
// dinosaurs on the grounds, and one that comes out through the building wall.
// The roof follows an aerial picture: two half lenses, blue grey and pale, that
// meet in one straight step from tip to tip. The layered stone wall, the species
// and their places are estimated; the animals are generic shapes, not copies of statues.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(83, [.6, .5, .32]), id = 'eco-haenam-dinosaur', G = 3; // entrance floor; y = 0 is 3.4 m below the pivot ground
const strata = [0x8d8069, 0xa1937a, 0x77705f, 0xb0a48c, 0x6c6759, 0x978a73], metal = 0x75807f, glass = 0x3f5a64, frame = 0x4b5254, pale = 0xbdb7a8;
const mix = (a, c, t) => a + (c - a) * t, clamp = (v, a, c) => Math.max(a, Math.min(c, v));
const cat = (p, q, r, s, t) => q.map((_, i) => .5 * (2 * q[i] + (r[i] - p[i]) * t + (2 * p[i] - 5 * q[i] + 4 * r[i] - s[i]) * t * t + (3 * q[i] - p[i] - 3 * r[i] + s[i]) * t * t * t));

// Mapped outline, from the west tip along the front, eased between its corners.
const O = [[-26.6, -4], [-23.4, .2], [-21.3, 4.8], [-14.3, 10.3], [-6.3, 13.6], [1.7, 14.1], [10, 11.7], [16.8, 6.6], [22.3, -1.1], [22, -4.1], [15, -9.1], [3.8, -13.6], [-8.5, -13.7], [-15.5, -11.9]];
const ring = []; O.forEach((_, i) => { const at = k => O[(k + O.length) % O.length], l = Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]), n = Math.max(1, Math.round(l / 2.3)); for (let k = 0; k < n; k++) ring.push(cat(at(i - 1), at(i), at(i + 1), at(i + 2), k / n)); });
const N = ring.length, dir = ring.map((p, i) => { const q = ring[(i + 1) % N], o = ring[(i + N - 1) % N], l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [-(q[1] - o[1]) / l, (q[0] - o[0]) / l]; });
const out = (i, d) => { const k = (i + N) % N; return [ring[k][0] + dir[k][0] * d, ring[k][1] + dir[k][1] * d]; };
const crown = x => Math.cos(clamp((x + 2) / 27, -1, 1) * Math.PI / 2), eave = x => G + 6.4 + 1.5 * crown(x), top = x => G + 7.1 + 3.7 * crown(x) ** .8, lift = x => 1.5 * crown(x) ** .7;
// The roof is half of a lens on either side of one straight line from tip to tip.
const TA = [-27.4, -3.9], TB = [23.1, -2.5], ridge = x => { const c = clamp(x, TA[0], TB[0]); return [c, mix(TA[1], TB[1], (c - TA[0]) / (TB[0] - TA[0]))]; };

// Dark blue-grey leaf over the entrance side, a pale one behind that stands a
// step higher: narrow clerestory, standing seams square to the straight edge.
const sk = (i, t, up = 0) => { const p = out(i, 1.05), s = ridge(p[0]), rear = p[1] < s[1], e = eave(ring[(i + N) % N][0]), h = top(p[0]) + (rear ? lift(p[0]) : 0); return [mix(p[0], s[0], t), e + (h - e) * (rear ? Math.sin(t * Math.PI / 2) ** .95 : t ** 1.12) + up, mix(p[1], s[1], t)]; };
for (let i = 0; i < N; i++) {
  const a0 = out(i, 1.05), a1 = out(i + 1, 1.05), rear = (a0[1] + a1[1]) / 2 < ridge((a0[0] + a1[0]) / 2)[1], hue = rear ? 0xa3a39c : 0x5f6b76, cells = Math.max(1, Math.round(Math.abs(a1[0] - a0[0]) / 1.27));
  if (Math.abs(ridge(a0[0])[0] - ridge(a1[0])[0]) > .05) for (let c = 0; c < cells; c++) { const q = (t, g) => { const p = sk(i, t), r = sk(i + 1, t); return p.map((v, m) => mix(v, r[m], g)); }, g0 = c / cells, g1 = (c + 1) / cells, tone = jitter(b, hue, .035); const K = rear ? 3 : 2; for (let k = 0; k < K; k++) addQuad(b, q(k / K, g0), q(k / K, g1), q((k + 1) / K, g1), q((k + 1) / K, g0), tone);
    if (!rear) { const lo = q(0, g0), hi = q(1, g0), md = q(.5, g0), w = .07, n = (p, d, y) => [p[0] + d, p[1] + y, p[2]]; for (const [m, o] of [[lo, md], [md, hi]]) { const v = [n(m, -w, .03), n(m, w, .03), n(o, w, .03), n(o, -w, .03)].map(p => [p[0], p[1] + .07, p[2]]); addQuad(b, ...(rear ? v.reverse() : v), shade(hue, rear ? .84 : 1.2)); } } }
  const p = out(i, 1.05), q = out(i + 1, 1.05), r = out(i + 1, -.1), s = out(i, -.1), y = eave(ring[i][0]), z = eave(ring[(i + 1) % N][0]);
  addQuad(b, [p[0], y - .6, p[1]], [q[0], z - .6, q[1]], [q[0], z + .04, q[1]], [p[0], y + .04, p[1]], rear ? 0x8f8f89 : 0x4a535a);
  addQuad(b, [s[0], y - .55, s[1]], [r[0], z - .55, r[1]], [q[0], z - .6, q[1]], [p[0], y - .6, p[1]], 0x6f675a);
}
{ const n = 18, at = (k, y, d = 0) => { const x = mix(TA[0], TB[0], k / n), s = ridge(x); return [x, top(x) + y * lift(x), s[1] + d]; };
  for (let k = 0; k < n; k++) { addQuad(b, at(k, -.1), at(k + 1, -.1), at(k + 1, 1), at(k, 1), 0x3c454b); if (k > 2 && k < n - 3) addQuad(b, at(k + .08, .25, .03), at(k + .92, .25, .03), at(k + .92, .78, .03), at(k + .08, .78, .03), k % 3 ? 0x6b7f88 : 0x8a9ea4, k % 3 ? 0 : GLOW); addQuad(b, at(k, .86, .12), at(k + 1, .86, .12), at(k + 1, 1.04, .12), at(k, 1.04, .12), 0xb1b1aa); addQuad(b, at(k, 1.04, .12), at(k + 1, 1.04, .12), at(k + 1, 1.04, -.5), at(k, 1.04, -.5), 0xb1b1aa); }
  for (const k of [5, 7, 12, 14]) { const p = at(k, 0, .55); addBox(b, p[0] - .5, p[0] + .5, p[1] - .4, p[1] + .45, p[2] - .35, p[2] + .35, 0x8b9292); }
  // Concrete cheeks at the two sharp ends.
  for (const [x, s] of [[TA[0], -1], [TB[0], 1]]) { const z = ridge(x)[1]; addBox(b, Math.min(x - s * 1.2, x + s * .25), Math.max(x - s * 1.2, x + s * .25), 0, top(x) - .3, z - .5, z + .5, 0xaaa69b); } }

// Walls: thin beds of stone, like the shale of the shore, and a tall glass hall.
const HOLE = 10.2; let u0 = 0;
for (let i = 0; i < N; i++) {
  const p = ring[i], q = ring[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]), T = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + T[0] * u - T[1] * d, y, p[1] + T[1] * u + T[0] * d];
  const mid = (p[0] + q[0]) / 2, face = T[0] > .2, hall = face && mid > -13.6 && mid < 3.4, y1 = eave(p[0]) - .5, y2 = eave(q[0]) - .5, yt = Math.min(y1, y2);
  addQuad(b, f(0, 0), f(l, 0), f(l, y2), f(0, y1), 0x4f4c44);
  if (hall) {
    bar(b, f, 0, l, 0, G + .12, -.1, .2, 0x77705f);
    for (let k = 0; k < 4; k++) { const h = (yt - G - .3) / 4, a = G + .12 + k * h; const on = b.rng() < .45; panel(b, f, 0, l, a, a + h, .06, on ? shade(HUE.glassPale, .8 + b.rng() * .3) : jitter(b, glass, .2), on ? GLOW : 0); bar(b, f, 0, l, a + h - .07, a + h + .07, .06, .22, frame); }
    addQuad(b, f(0, yt - .2, .2), f(l, yt - .2, .2), f(l, y2, .2), f(0, y1, .2), pale); bar(b, f, -.09, .09, G, yt, .05, .42, pale); panel(b, f, l / 2 - .035, l / 2 + .035, G, yt, .1, frame);
  } else {
    const beds = 11, seed = i;
    for (let k = 0; k < beds; k++) {
      const a = yt * (k / beds + .012 * Math.sin(k * 2.3)), c = k === beds - 1 ? yt : yt * ((k + 1) / beds + .012 * Math.sin((k + 1) * 2.3)), d = .1 + .13 * (k * 7 % 5) / 4;
      const win = (seed % 4 === 1) && Math.abs(mid - HOLE) > 4 && (k === 7 || k === 8) && l > 1.2; if (win) continue;
      panel(b, f, 0, l, a, c - .03, d, jitter(b, strata[k % 6], .07)); addQuad(b, f(0, c - .03, d), f(l, c - .03, d), f(l, c - .03, 0), f(0, c - .03, 0), shade(strata[k % 6], 1.12));
      if (l > 1.5) { const m = l * (.25 + b.rng() * .5); panel(b, f, m - .02, m + .02, a, c - .03, d + .008, 0x57513f); }
    }
    if (seed % 4 === 1 && Math.abs(mid - HOLE) > 4 && l > 1.2) { const a = yt * 7 / beds, c = yt * 9 / beds; panel(b, f, .2, l - .2, a + .1, c - .1, .04, 0x7f9299, GLOW); bar(b, f, l / 2 - .04, l / 2 + .04, a, c, .04, .14, frame); }
    addQuad(b, f(0, yt, .24), f(l, yt, .24), f(l, y2, .24), f(0, y1, .24), pale);
  }
}
// Porch, doors and name over the glass hall.
const E = wallFrame('front', 14.1, -4.6);
addBox(b, -10.2, 1, G + 3.35, G + 3.8, 12.2, 17.9, pale, 0, { bottom: true }); addBox(b, -9.9, .7, G + 3.8, G + 3.95, 12.4, 17.6, 0x5a6362);
for (const x of [-9.5, .3]) for (const z of [17.2]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: G + 3.35, r0: .26, r1: .26, sides: 10, hex: pale, capTop: false });
for (const u of [-3, -1, 1, 3]) { bar(b, E, u - .98, u + .98, G, G + 3.35, .1, .3, frame); panel(b, E, u - .86, u + .86, G + .1, G + 2.55, .31, 0x8ba0a4, GLOW); panel(b, E, u - .86, u + .86, G + 2.68, G + 3.25, .31, glass); panel(b, E, u - .03, u + .03, G + .1, G + 2.55, .32, frame); for (const s of BOTH) panel(b, E, u + s * .15 - .025, u + s * .15 + .025, G + .9, G + 1.7, .34, 0xb5b8b5); }
for (const u of [-3.4, 0, 3.4]) addBox(b, -4.6 + u - .45, -4.6 + u + .45, G + 3.31, G + 3.36, 16, 16.2, 0xece0be, GLOW, { bottom: true });
{ const f = wallFrame('front', 17.9, -4.6); addBox(b, -9.2, 0, G + 3.95, G + 5.4, 17.66, 17.82, 0x46504f); signText(b, f, '해남공룡박물관', 0, G + 4.2, .98, { d: -.05, hex: 0xe0d9c6, w: .13, gap: .16 }); }

// Animals: lofted rings along a curve. Points are [x, y, z, half width, half height].
function loft(pts, { sides = 11, sub = 3, hex, belly, stripe = 0, close = true, low = .25 } = {}) {
  const c = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < sub; k++) c.push(cat(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)], k / sub)); c.push(pts.at(-1));
  const R = c.map((p, i) => { const q = c[Math.min(c.length - 1, i + 1)], o = c[Math.max(0, i - 1)]; let t = [0, 1, 2].map(j => q[j] - o[j]); const l = Math.hypot(...t); t = t.map(v => v / l); const up = Math.abs(t[1]) > .93 ? [0, 0, 1] : [0, 1, 0]; let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const m = Math.hypot(...s); s = s.map(v => v / m); const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    return Array.from({ length: sides }, (_, k) => { const a = (k + .5) / sides * Math.PI * 2, x = Math.cos(a) * Math.max(.01, p[3]), y = Math.sin(a) * Math.max(.01, p[4]); return [0, 1, 2].map(j => p[j] + s[j] * x + u[j] * y); }); });
  // Smooth skin: shared normals, a paler belly and soft mottling.
  const V = [], C = [], I = [], A = [], hi = typeof hex === 'number' ? shade(hex, 1) : hex, lo = typeof belly === 'number' ? shade(belly, 1) : belly, st = stripe ? shade(stripe, 1) : hi;
  R.forEach((r, i) => r.forEach((v, k) => { const h = Math.sin((k + .5) / sides * Math.PI * 2), t = clamp((h + low) * 2.2, 0, 1), g = .93 + b.rng() * .14, top = stripe && i % 4 === 0 && h > .2 ? st : hi; V.push(...v); C.push(...[0, 1, 2].map(j => mix(lo[j], top[j], t) * g)); A.push([0, 0, 0]); }));
  for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < sides; k++) { const n = (k + 1) % sides, q = [i * sides + n, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + n]; for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const [o, e, f] = t.map(v => V.slice(v * 3, v * 3 + 3)), u = [0, 1, 2].map(j => e[j] - o[j]), w = [0, 1, 2].map(j => f[j] - o[j]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of t) for (let j = 0; j < 3; j++) A[v][j] += m[j]; I.push(...t); } }
  b.pushIndexedMesh(0, V, A.flatMap(v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }), C, I);
  if (close) for (const [r, p, s] of [[R[0], c[0], 1], [R.at(-1), c.at(-1), -1]]) for (let k = 0; k < sides; k++) { const n = (k + 1) % sides, v = [p.slice(0, 3), r[k], r[n]]; addTri(b, ...(s > 0 ? v : v.reverse()), hex); }
}
const move = (x, y, z, a, k = 1) => p => { const c = Math.cos(a), s = Math.sin(a); return [x + (p[0] * c + p[2] * s) * k, y + p[1] * k, z + (-p[0] * s + p[2] * c) * k, ...p.slice(3).map(v => v * k)]; };
const tooth = (m, x, y, z, s, h) => { const p = [m([x - .05, y, z]), m([x + .05, y, z]), m([x, y, z + .06 * s]), m([x, y + h, z + .02])]; for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) addTri(b, ...(h < 0 ? [p[c], p[a], p[3]] : [p[a], p[c], p[3]]), 0xcfc6ad); };
// Head of a large meat-eater, snout along +z, jaws open.
function hunter(m, hex, belly) {
  loft([[0, .1, -.9, .52, .62], [0, .22, -.2, .6, .66], [0, .22, .5, .5, .5], [0, .12, 1.25, .4, .4], [0, .08, 1.68, .3, .31], [0, .1, 1.86, .1, .12]].map(m), { hex, belly: 0x7b4a40, low: .95, sides: 12 });
  loft([[0, -.4, -.7, .42, .3], [0, -.66, 0, .42, .24], [0, -.98, .8, .32, .18], [0, -1.18, 1.36, .22, .14], [0, -1.22, 1.5, .08, .05]].map(m), { hex: belly, belly, sides: 10 });
  for (const s of BOTH) { for (let i = 0; i < 6; i++) { const z = .25 + i * .26; tooth(m, s * (.4 - i * .035), -.2, z, 1, -.24 - (i % 2) * .08); tooth(m, s * (.34 - i * .03), -.68 - i * .085, z - .1, 1, .2); }
    loft([[s * .44, .56, -.1, .13, .13], [s * .4, .68, .14, .15, .12], [s * .34, .56, .42, .08, .08]].map(m), { hex: shade(HUE.woodDark, 1), belly: hex, sides: 5, sub: 1 }); const e = [m([s * .57, .38, .05]), m([s * .53, .38, .27]), m([s * .53, .55, .22]), m([s * .56, .55, .1])]; addQuad(b, ...(s > 0 ? e.reverse() : e), 0xc79a3a); }
}
const leg = (m, pts, o) => { loft(pts.map(m), { sides: 7, ...o }); const f = pts.at(-1); for (const s of [-1, 0, 1]) loft([[f[0] + s * .12, f[1] + .02, f[2], .13, .12], [f[0] + s * .3, f[1] - .06, f[2] + .5, .11, .08], [f[0] + s * .36, f[1] - .12, f[2] + .78, .03, .03]].map(m), { ...o, sides: 5, sub: 1 }); };

// One breaks out through the front wall.
{
  const hx = HOLE, hz = 11.75, a = .56, m = move(hx, G + 4.05, hz, a), hex = 0x6b5c40, belly = 0xa08d68, w = (u, y, d) => m([u, y, d]);
  const rim = Array.from({ length: 17 }, (_, i) => { const t = i / 17 * Math.PI * 2, r = i % 2 ? 1.32 : 1; return [Math.cos(t) * 2 * r, Math.sin(t) * 1.95 * r + .1]; });
  rim.forEach((p, i) => { const q = rim[(i + 1) % 17]; addTri(b, w(0, .1, .3), w(...p, .34), w(...q, .34), 0x2b2925); // dark opening, broken lip, lifted slabs
    const o = p[1] > 1.2 ? 1.12 : 1.28 + .2 * (i % 3), P = [p[0] * o, p[1] * o], Q = [q[0] * o, q[1] * o]; addQuad(b, w(...p, .75), w(...P, .3), w(...Q, .3), w(...q, .75), jitter(b, strata[i % 6], .1)); addQuad(b, w(...q, .34), w(...p, .34), w(...p, .75), w(...q, .75), 0x4a4538);
    if (i % 2 && p[1] < 1.2) { const c = [p[0] * 1.62, p[1] * 1.55], s = .3 + b.rng() * .3; addQuad(b, w(c[0] - s, c[1] - s * .7, .42), w(c[0] + s, c[1] - s, .36), w(c[0] + s * .7, c[1] + s, .5), w(c[0] - s * .8, c[1] + s * .6, .44), jitter(b, strata[(i + 2) % 6], .1)); } });
  loft([[0, -.1, -1, 1.35, 1.45], [0, .1, 1, 1.32, 1.4], [0, .55, 2.6, 1.02, 1.1], [0, 1.35, 3.9, .7, .78], [0, 1.95, 4.8, .58, .66]].map(m), { hex, belly, stripe: 0x54482f, sides: 14 });
  hunter(move(...m([0, 2.05, 5.4]), a - .22, 1.12), hex, belly);
  for (const s of BOTH) { loft([[s * 1, -.55, 1.7, .3, .34], [s * 1.35, -1.05, 2.2, .2, .22], [s * 1.2, -1.05, 2.85, .13, .13]].map(m), { hex, belly, sides: 6, sub: 1 }); for (const k of BOTH) loft([[s * 1.2 + k * .06, -1.05, 2.85, .07, .07], [s * 1.2 + k * .12, -1.3, 3.15, .05, .05], [s * 1.2 + k * .1, -1.5, 3.1, .01, .01]].map(m), { hex: 0x3f382c, belly: 0x3f382c, sides: 4, sub: 1 }); }
  for (let i = 0; i < 16; i++) { const p = m([(b.rng() - .5) * 6, 0, 1 + b.rng() * 3.6]), r = .18 + b.rng() * .42; addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .5, y1: G + r * (.35 + b.rng() * .35), r0: r, r1: r * .55, sides: 5, hex: jitter(b, strata[i % 6], .1), angleOff: i }); }
}
// A long-necked plant-eater stands on the forecourt.
{
  const m = move(-15.6, 1.9, 21.5, 1.32, 1.18), o = { hex: 0x6f7464, belly: 0x9a9a85, stripe: 0x626757 };
  loft([[-.7, 1.7, -8.6, .04, .04], [-.9, 1.35, -7, .13, .14], [-.4, 1.75, -5, .3, .33], [0, 2.7, -3, .72, .8], [0, 3.2, -1.4, 1.22, 1.32], [0, 3.3, .3, 1.32, 1.42], [0, 3.6, 1.7, 1.02, 1.12], [0, 4.6, 2.9, .56, .62], [.2, 6, 3.9, .38, .42], [.5, 7.2, 4.6, .3, .33], [.75, 7.7, 5.1, .29, .27], [.95, 7.6, 5.6, .24, .2], [1.1, 7.45, 5.95, .13, .1]].map(m), { ...o, sides: 14 });
  for (const s of BOTH) { loft([[s * .95, 2.9, -1.5, .5, .55], [s * 1.02, 1.6, -1.35, .4, .42], [s * 1.02, .7, -1.6, .32, .3], [s * 1.02, .02, -1.5, .4, .4]].map(m), { ...o, stripe: 0, sides: 9 }); const f = s > 0 ? .55 : -.25; loft([[s * .9, 3, 1.2, .42, .5], [s * .98, 1.8, 1.2 + f * .4, .33, .35], [s * .98, .8, 1.2 + f, .27, .27], [s * .98, .02, 1.3 + f, .35, .35]].map(m), { ...o, stripe: 0, sides: 9 }); }
}
// A smaller hunter on the other side of the path.
{
  const m = move(15.2, 2.38, 25.4, -1.25, .74), o = { hex: 0x685a45, belly: 0x9c8b6c, stripe: 0x443a2d };
  loft([[.5, 3.5, -6.2, .03, .03], [.25, 3.2, -4.2, .2, .22], [0, 3, -2.3, .52, .58], [0, 2.95, -.6, .82, .95], [0, 3.1, .9, .78, .88], [0, 3.6, 2, .5, .56], [0, 4.3, 2.7, .42, .48], [0, 4.7, 3.2, .4, .46]].map(m), { ...o, sides: 13 });
  hunter(move(...m([0, 4.75, 3.7]).slice(0, 3), -.55, .66), o.hex, o.belly);
  for (const s of BOTH) { const f = s > 0 ? .9 : -.7; leg(m, [[s * .62, 2.7, -.6, .46, .6], [s * .7, 1.7, .05 + f * .5, .32, .36], [s * .7, .85, -.55 + f, .18, .2], [s * .7, .15, -.1 + f, .16, .14]], { ...o, stripe: 0 }); loft([[s * .6, 2.6, 1.3, .16, .18], [s * .75, 2.2, 1.6, .1, .11], [s * .65, 2.15, 2, .05, .05]].map(m), { ...o, stripe: 0, sides: 5, sub: 1 }); }
}

// Forecourt: a paved terrace, steps down to the road side, rails and lamps.
addBox(b, -12.5, 6.5, 0, G - .02, 11, 21.4, 0x6f6957); for (const [f, L] of [[wallFrame('front', 21.4, -3), 9.5], [wallFrame('left', 12.5, 0, 17), 4.4], [wallFrame('right', 6.5, 0, 17), 4.4]]) for (let k = 0; k < 4; k++) for (let i = 0, n = Math.round(L); i < n; i++) panel(b, f, -L + i * 2 * L / n + .015, -L + (i + 1) * 2 * L / n - .015, G - .62 * (k + 1), G - .62 * k - .04, .03 + (k * 7 % 3) * .02, jitter(b, strata[(k + i % 2) % 6], .1)); paving(b, -12.5, 6.5, 13, 21.4, G, { size: 1.9, hex: 0x978f7e });
steps(b, { u: -4.6, w: 9, edge: 21.4, y0: 1.75, y1: G, n: 6, tread: .34, base: 0, hex: 0x958d7c });
for (const x of [-12.4, 6.4]) handrail(b, [[x, G, 14.6], [x, G, 21.3], [x < 0 ? -9.4 : .2, G, 21.3]], { step: 1.7, rails: 3 });
for (const x of [-11.8, 5.8]) { addStrut(b, [x, G, 20.6], [x, G + 3.6, 20.6], .06, frame); addPolyFrustum(b, { cx: x, cz: 20.6, y0: G + 3.6, y1: G + 3.95, r0: .16, r1: .2, sides: 6, hex: 0xe9dcb6, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: 20.6, y0: G + 3.95, y1: G + 4.05, r0: .28, r1: .1, sides: 6, hex: frame }); }
await finishModel(b, id, { quantum: .001, fine: 1.3 });
