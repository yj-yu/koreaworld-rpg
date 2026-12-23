// Subtropical greenhouse of Wando Arboretum, Gunoe-myeon, Wando. The plan is
// the mapped group east of the Forest Museum, 34.35861 N, 126.66990 E: a front
// house of 57 by 17 m with two display houses side by side behind it (20 by 30
// and 24 by 29 m), a service block in the bank and a boiler house. Published
// texts give two display rooms and some 500 kinds of plants. Arched steel
// frames, glazing pattern, heights, entrance and signs are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1991, [.5, .5, .34]), id = 'arboretum-wando';
const G = 1.5, FL = 2.15;   // ground at the pivot, floor
const steel = 0xb9beba, steelDark = 0x8d9692, stone = 0x8c8578, conc = 0xa5a298, brick = 0x74594a, timber = 0x7a5a3e;
const mix = (a, c, t) => a + (c - a) * t;
// Hillside along the front, read from the elevation tiles.
const bank = x => G + (x > 0 ? .25 : x > -11 ? mix(.25, 1.1, -x / 11) : x > -21 ? mix(1.1, 2.5, (-x - 11) / 10) : mix(2.5, 4.4, (-x - 21) / 11));
// Panes: pale sky tones high up, the green of the planting lower down, in
// soft drifts instead of single coloured squares.
const wave = (x, y, z) => .5 + .22 * Math.sin(x * .47 + z * .31 + 1.3) + .18 * Math.sin(x * .93 - z * .7 + y * .4) + .1 * Math.sin(y * 1.1 + z * 1.7 + x * .2);
const leaf = [.075, .118, .07], sky = [.225, .315, .325];
function pane(q, h, lit = .1) {
  const m = [0, 1, 2].map(k => (q[0][k] + q[2][k]) / 2), k = Math.max(0, Math.min(1, h * 1.15 + (wave(...m) - .5) * .75)), t = k * k * (3 - 2 * k), g = .95 + b.rng() * .1, on = b.rng() < lit;
  addQuad(b, ...q, leaf.map((v, i) => mix(v, sky[i], t) * g), on ? GLOW : 0);
}
// Palm fronds and broad leaves that press against the glass.
function palm(f, u, y0, h, r) {
  const c = shade(0x2f4a35, .9 + b.rng() * .3), top = y0 + h;
  addQuad(b, f(u - .09, y0, .014), f(u + .09, y0, .014), f(u + .06, top, .014), f(u - .06, top, .014), 0x5d4d3a);
  for (let i = 0; i < 9; i++) {
    const a = -.35 + i / 8 * (Math.PI + .7), l = r * (.8 + b.rng() * .3), dx = Math.cos(a), dy = Math.sin(a), m = [u + dx * l * .55, top + dy * l * .5 + .12], e = [u + dx * l, top + dy * l * .75 - Math.abs(dx) * l * .3], n = [-dy * .15, dx * .15], hex = jitter(b, 0x35553a, .2);
    for (const s of BOTH) { const A = f(u, top, .016), B = f(m[0] + n[0] * s, m[1] + n[1] * s, .016), C = f(m[0], m[1], .016), D = f(e[0], e[1], .016); s > 0 ? (addTri(b, A, C, B, hex), addTri(b, C, D, B, c)) : (addTri(b, A, B, C, hex), addTri(b, B, D, C, c)); }
  }
}
// Glazed house under an elliptical vault. at(u, y, v): u across, v along.
function house({ at, w, len, eave, crown, bays, arc = 10, plinth, ends = [1, 1], walls = [1, 1], vent = true }) {
  const R = w / 2, P = Array.from({ length: arc + 1 }, (_, i) => { const a = Math.PI * i / arc; return [-R * Math.cos(a), eave + (crown - eave) * Math.sin(a) ** .92]; }), dv = len / bays, V = i => -len / 2 + i * dv;
  const fr = k => (u, y, d = 0) => at(u * k, y, k * (len / 2 + d));
  for (let i = 0; i < bays; i++) for (let j = 0; j < arc; j++) for (let h = 0; h < 2; h++) {
    const v0 = V(i + h / 2), v1 = V(i + (h + 1) / 2), [a, y0] = P[j], [c, y1] = P[j + 1];
    pane([at(a, y0, v0), at(a, y0, v1), at(c, y1, v1), at(c, y1, v0)], ((y0 + y1) / 2 - eave) / (crown - eave) * .8 + .35, .05);
  }
  // Ribs stand proud of the glass; glazing bars are flat strips.
  const nrm = j => { const p = P[Math.max(0, j - 1)], q = P[Math.min(arc, j + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
  const o = (j, d, v) => { const n = nrm(j); return at(P[j][0] + n[0] * d, P[j][1] + n[1] * d, v); };
  for (let i = 0; i <= bays; i++) for (let j = 0; j < arc; j++) {
    const v = Math.max(-len / 2 + .07, Math.min(len / 2 - .07, V(i))), t = .07, D = .17;
    addQuad(b, o(j, D, v - t), o(j, D, v + t), o(j + 1, D, v + t), o(j + 1, D, v - t), steel);
    addQuad(b, o(j, 0, v - t), o(j, D, v - t), o(j + 1, D, v - t), o(j + 1, 0, v - t), steelDark); addQuad(b, o(j, D, v + t), o(j, 0, v + t), o(j + 1, 0, v + t), o(j + 1, D, v + t), steelDark);
    if (i < bays) { const m = V(i + .5); addQuad(b, o(j, .03, m - .025), o(j, .03, m + .025), o(j + 1, .03, m + .025), o(j + 1, .03, m - .025), steel); }
  }
  for (let j = 0; j <= arc; j++) { const n = nrm(j), k = [n[1] * .035, -n[0] * .035], q = (s, v) => at(P[j][0] + n[0] * .05 + k[0] * s, P[j][1] + n[1] * .05 + k[1] * s, v); addQuad(b, q(-1, -len / 2), q(-1, len / 2), q(1, len / 2), q(1, -len / 2), steel); }
  // Side walls with stone below.
  BOTH.forEach((s, e) => {
    if (!walls[e]) return; const f = (u, y, d = 0) => at(s * (R + d), y, -s * u);
    for (let i = 0; i < bays; i++) {
      const a = V(i), c = V(i + 1), p = f((a + c) / 2, 0, 0), sill = Math.min(eave - .4, plinth(p[0], p[2])), rows = Math.max(1, Math.round((eave - sill) / 1.5));
      panel(b, f, a, c, 0, sill, .1, jitter(b, stone, .07)); addQuad(b, f(a, sill, .16), f(c, sill, .16), f(c, sill, 0), f(a, sill, 0), conc); panel(b, f, a, c, sill - .14, sill, .16, conc);
      for (let r = 0; r < rows; r++) for (let h = 0; h < 2; h++) { const y0 = mix(sill, eave, r / rows), y1 = mix(sill, eave, (r + 1) / rows), u0 = a + dv * h / 2; pane([f(u0, y0), f(u0 + dv / 2, y0), f(u0 + dv / 2, y1), f(u0, y1)], (y0 - FL) / 9, .2); }
      for (let r = 1; r < rows; r++) { const y = mix(sill, eave, r / rows); panel(b, f, a, c, y - .03, y + .03, .03, steel); }
      panel(b, f, (a + c) / 2 - .025, (a + c) / 2 + .025, sill, eave, .035, steel); bar(b, f, a - .07, a + .07, sill, eave, 0, .17, steel);
    }
    bar(b, f, len / 2 - .14, len / 2, 0, eave, 0, .17, steel); bar(b, f, -len / 2, len / 2, eave - .12, eave + .12, 0, .26, steel);
  });
  // End walls: panes cut by the arch.
  BOTH.forEach((s, e) => {
    if (!ends[e]) return; const f = fr(s), n = Math.round(w / 1.25), top = u => eave + (crown - eave) * Math.sqrt(Math.max(0, 1 - (u / R) ** 2)) ** .92, g = i => -R + w * i / n;
    for (let i = 0; i < n; i++) {
      const a = g(i), c = g(i + 1), p = f((a + c) / 2, 0), sill = Math.max(plinth(p[0], p[2]), FL + .7), ta = Math.max(top(a), eave), tc = Math.max(top(c), eave), lv = [sill, FL + 3, FL + 4.6, FL + 6.4, FL + 8.4, FL + 10.4, 99].filter((v, q) => !q || v > sill + .5);
      panel(b, f, a, c, 0, sill, .08, jitter(b, stone, .07));
      for (let r = 1; r < lv.length; r++) { const y0 = lv[r - 1], A = Math.min(ta, lv[r]), C = Math.min(tc, lv[r]); if (A <= y0 && C <= y0) break; pane([f(a, y0), f(c, y0), f(c, Math.max(y0, C)), f(a, Math.max(y0, A))], (y0 - FL) / 11, .18); if (lv[r] < 99 && A >= lv[r] && C >= lv[r]) panel(b, f, a, c, lv[r] - .035, lv[r] + .035, .035, steel); }
      if (i) (i % 3 ? panel(b, f, a - .03, a + .03, sill, ta, .04, steel) : bar(b, f, a - .06, a + .06, sill, ta, 0, .15, steel));
    }
    for (let k = 0; k < Math.round(w / 5); k++) { const u = -R + 2.6 + k * 5 + b.rng(), q = f(u, 0), y = Math.max(plinth(q[0], q[2]), FL + .7), h = Math.min(top(u) - y - 1.8, 1.6 + b.rng() * 3); if (h > .9) palm(f, u, y, h, 1.5 + b.rng() * .5); }
    for (let j = 0; j < arc; j++) { const q = (i, d) => f(s * P[i][0], P[i][1] + d, .1), z = [q(j, -.12), q(j + 1, -.12), q(j + 1, .2), q(j, .2)]; addQuad(b, ...(s > 0 ? z : z.reverse()), steel); }
  });
  if (vent) {   // ridge vent with open flaps
    const y = crown, L = len / 2 - 1.2, t = 1.05; for (const s of BOTH) {
      addQuad(b, ...(q => s > 0 ? q : q.reverse())([at(s * t, y - .1, L), at(s * t, y - .1, -L), at(s * t, y + .5, -L), at(s * t, y + .5, L)]), 0x4c5654);
      const n = Math.round(L); for (let i = 0; i < n; i++) { const v0 = mix(-L, L, i / n) + .05, v1 = mix(-L, L, (i + 1) / n) - .05; const q = [at(0, y + .95, v1), at(s * (t + .35), y + .55, v1), at(s * (t + .35), y + .55, v0), at(0, y + .95, v0)]; addQuad(b, ...(s > 0 ? q : q.reverse()), shade(0x91a6a6, .92 + b.rng() * .14)); }
    }
    for (const k of BOTH) { const q = [at(-t, y - .1, k * L), at(t, y - .1, k * L), at(t, y + .52, k * L), at(-t, y + .52, k * L)], r = [at(-t, y + .52, k * L), at(t, y + .52, k * L), at(0, y + .95, k * L)]; addQuad(b, ...(k > 0 ? q : q.reverse()), steelDark); addTri(b, ...(k > 0 ? r : r.reverse()), steelDark); }
  }
}
const hill = (x, z) => Math.max(FL + .7, bank(x) + .45 + Math.max(0, -z - 4) * (x < -14 ? .25 : .13));

// Two display houses behind, then the long front house along the path.
house({ at: (u, y, v) => [-18.9 + u, y, -8.7 + v], w: 20, len: 29.9, eave: G + 6.9, crown: G + 11.6, bays: 9, plinth: hill });
house({ at: (u, y, v) => [3.55 + u, y, -8.1 + v], w: 24.4, len: 28.9, eave: G + 7.4, crown: G + 13.4, bays: 9, arc: 12, plinth: hill });
house({ at: (u, y, v) => [-1.2 + v, y, 14.95 - u], w: 17.5, len: 50.4, eave: G + 5.2, crown: G + 8.9, bays: 16, arc: 8, plinth: (x, z) => z > 10 ? hill(x, 0) : hill(x, 0), walls: [1, 0], ends: [1, 1] });

// Palms and tree ferns show through the front glass.
{ const f = wallFrame('front', 23.7, 0, 0); for (const [u, h] of [[-9.6, 1.3], [-6.2, 1.9], [-3.1, 1.2], [9, 1.9], [12.2, 1.1], [18.8, 1.7], [21.9, 1.2]]) palm(f, u, Math.max(FL + .7, bank(u) + .5), h, 1.25 + b.rng() * .35); }

// Service block built into the bank at the west end.
{
  stoneBase(b, -33.5, -26.35, 0, G + 8.2, 6.1, 23.7, { course: .62, block: 1.5, hex: stone, cap: .35, lip: .12 });
  const f = wallFrame('front', 17.6, -29.9, 6.1), r = wallFrame('right', 3.575, -29.925, 14.9);
  for (const u of [-1.7, 1.7]) { bar(b, f, u - .95, u + .95, G + 5.4, G + 7.1, .01, .12, steel); panel(b, f, u - .85, u + .85, G + 5.5, G + 7, .13, 0x55686b, GLOW); panel(b, f, u - .03, u + .03, G + 5.5, G + 7, .14, steel); }
  for (let i = 0; i < 4; i++) addBox(b, -32.4 + i * 1.5, -31.3 + i * 1.5, G + 8.1, G + 9, 11, 12.6, 0x818a88);
}
// Boiler house on the east.
{
  const x0 = 24.6, x1 = 33.2, z0 = 9, z1 = 21.9, y = G + 3.7; addBox(b, x0, x1, 0, y, z0, z1, shade(brick, .7));
  for (const [s, d, h] of [['front', 6.45, 4.3], ['back', 6.45, 4.3], ['right', 4.3, 6.45], ['left', 4.3, 6.45]]) {
    const f = wallFrame(s, d + .01, 28.9, 15.45), n = Math.round(h * 2 / 1.3), w = 2 * h / n; for (let r = 0; r < 8; r++) for (let i = 0; i < n; i++) panel(b, f, -h + i * w + .008, -h + (i + 1) * w - .008, G - 1 + r * .58, G - 1 + r * .58 + .565, .01, jitter(b, brick, .1));
    bar(b, f, -h - .25, h + .25, y - .1, y + .32, 0, .3, conc);
    if (s !== 'left') for (const u of s === 'front' ? [1.8] : [-3.4, 0, 3.4].filter(v => Math.abs(v) < h - 1)) { bar(b, f, u - .75, u + .75, G + 1.4, G + 2.7, .02, .1, steel); panel(b, f, u - .66, u + .66, G + 1.48, G + 2.62, .11, 0x55686b, GLOW); }
    if (s === 'front') { bar(b, f, -2.6, -.5, G, G + 2.4, .02, .1, 0x59635f); panel(b, f, -1.57, -1.53, G + .05, G + 2.35, .11, 0x2d3330); }
  }
  addPolyFrustum(b, { cx: 31.4, cz: 11, y0: y, y1: y + 3.4, r0: .28, r1: .26, sides: 10, hex: 0x8b918e });
}
// Entrance: a gabled glass porch, terrace, steps, ramp and sign.
{
  const cx = 3.5, z = 23.7, f = wallFrame('front', z + 3.4, cx, 0), U = 3.6, H = FL + 3.3, T = H + 1.7;
  addBox(b, cx - 8.5, cx + 8.5, 0, FL, z, z + 5.4, shade(conc, .9)); paving(b, cx - 8.5, cx + 8.5, z + .1, z + 5.4, FL + .02, { size: 1.4, hex: 0x938d82 });
  steps(b, { u: cx - 1, w: 6, edge: z + 5.4, y0: G + .1, y1: FL, n: 3, hex: conc, base: 0 });
  for (const s of BOTH) {
    const g = wallFrame(s > 0 ? 'right' : 'left', U, cx, z + 1.7); for (let i = 0; i < 3; i++) for (let r = 0; r < 2; r++) { const a = -1.7 + i * 3.4 / 3; pane([g(a, FL + r * 1.65), g(a + 1.13, FL + r * 1.65), g(a + 1.13, FL + r * 1.65 + 1.65), g(a, FL + r * 1.65 + 1.65)], .4 + r * .5, .5); }
    for (let i = 0; i <= 3; i++) bar(b, g, -1.7 + i * 3.4 / 3 - .05, -1.7 + i * 3.4 / 3 + .05, FL, H, 0, .1, steel); bar(b, g, -1.7, 1.9, H - .1, H + .12, 0, .3, steel);
    const q = (x, y, d) => [cx + s * x, y, z + d], roof = [q(0, T, 3.9), q(U + .35, H + .02, 3.9), q(U + .35, H + .02, -1.2), q(0, T, -1.2)]; addQuad(b, ...(s > 0 ? roof : roof.reverse()), 0x7f9797); const lo = [q(0, T - .1, 3.9), q(0, T - .1, -1.2), q(U + .35, H - .08, -1.2), q(U + .35, H - .08, 3.9)]; addQuad(b, ...(s > 0 ? lo : lo.reverse()), 0x5d6f70);
    for (let i = 0; i < 5; i++) addStrut(b, q(0, T + .04, 3.85 - i * 1.05), q(U + .35, H + .06, 3.85 - i * 1.05), .06, steel);
  }
  panel(b, f, -U, U, FL, H, 0, 0x4f6a63); addTri(b, f(-U, H, 0), f(U, H, 0), f(0, T - .12, 0), 0x7d9894);
  for (const u of [-U, -1.35, 0, 1.35, U]) bar(b, f, u - .055, u + .055, FL, u ? H : H, 0, .12, steel);
  for (const s of BOTH) { panel(b, f, s > 0 ? .08 : -1.27, s > 0 ? 1.27 : -.08, FL + .06, FL + 2.3, .02, 0x7b988c, GLOW); panel(b, f, s > 0 ? 1.45 : -U + .1, s > 0 ? U - .1 : -1.45, FL + .5, FL + 2.3, .02, 0x6d8a7c, GLOW); bar(b, f, s * .2 - .03, s * .2 + .03, FL + .8, FL + 1.5, .03, .12, 0x6d5a40); }
  bar(b, f, -U, U, FL + 2.36, FL + 2.5, 0, .12, steel); bar(b, f, -2.9, 2.9, FL + 2.62, FL + 3.32, .02, .22, 0x355045); signText(b, f, '아열대온실', 0, FL + 2.76, .44, { d: .235, hex: 0xe6e1cd, bucket: GLOW, gap: .3 });
  handrail(b, [[cx + 8.4, FL, z + .3], [cx + 8.4, FL, z + 5.3], [cx + 3, FL, z + 5.3]], { h: 1, step: 1.5, rails: 2, hex: timber, r: .035 }); handrail(b, [[cx - 8.4, FL, z + .3], [cx - 8.4, FL, z + 5.3], [cx - 5, FL, z + 5.3]], { h: 1, step: 1.5, rails: 2, hex: timber, r: .035 });
  // Name stone, and evergreen shrubs in stone beds along the glass.
  const s = wallFrame('front', .22, 15.5, 27); addBox(b, 13.6, 17.4, 0, G + .6, 26.5, 27.5, 0x857f74); addBox(b, 14, 17, G + .6, G + 1.8, 26.78, 27.22, 0x9c968a); signText(b, s, '완도수목원', 0, G + .95, .46, { d: .012, hex: 0x38403a, gap: .16 });
  for (const [x0, x1] of [[-22, -17.4], [-17.2, -12.4], [-12.2, -6], [13, 23]]) { const y = Math.max(bank(x0), bank(x1)) + .35; stoneBase(b, x0, x1, G - .9, y, 24.1, 25.5, { course: .45, block: 1.1, hex: stone, cap: .12, lip: .03 }); addBox(b, x0 + .1, x1 - .1, 0, G - .8, 24.2, 25.4, stone); const n = Math.round((x1 - x0) / 1.3); for (let i = 0; i < n; i++) addBlob(b, { x: x0 + .7 + i * 1.27, y: y + .32, z: 24.8, rx: .74, ry: .5 + b.rng() * .25, rz: .62, hex: [0x3f5a3a, 0x4a6540, 0x35503a][i % 3], sub: 1, seed: i + 3 }); }
}
await finishModel(b, id, { quantum: .002, fine: 1 });
