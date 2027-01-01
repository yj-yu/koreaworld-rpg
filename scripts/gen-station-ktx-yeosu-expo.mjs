// Yeosu Expo Station, the terminus of the Jeolla line, at full size on its
// mapped footprint. Seen from above it is a fan-shaped hall in three roof
// sections on the west, a round glass drum over the entrance, and an eastern
// bar behind a white roof that curves along the square, with a salmon end
// wall and a light well. Plan and roof colours follow aerial views; heights
// come from shadow lengths; facades, columns and fittings are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2009), id = 'station-ktx-yeosu-expo';
const G = 1.5, F = 1.64, WHITE = 0xc6c8c5, GREY = 0x9c9b96, STEEL = 0x959da1, DARK = 0x3a4348, STONE = 0x8f8a80, SALMON = 0xa8776b, WARM = 0xe6d8b6;
const lerp = (a, c, t) => a + (c - a) * t, mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
// Point at share t of the length of a polyline.
const along = pts => {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return t => { const d = t * L.at(-1); let i = 1; while (i < L.length - 1 && L[i] < d) i++; return mix(pts[i - 1], pts[i], (d - L[i - 1]) / (L[i] - L[i - 1])); };
};
// Vertical wall from p to q; the outer side is to the right of the walk.
const run = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return [(u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d], l];
};
// Flat fan-triangulated sheet, always facing up.
const flat = (pts, y, hex) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - p[1] * q[0]; }); if (a < 0) pts = [...pts].reverse(); for (let i = 1; i + 1 < pts.length; i++) addQuad(b, [pts[0][0], y, pts[0][1]], [pts[i + 1][0], y, pts[i + 1][1]], [pts[i][0], y, pts[i][1]], [pts[0][0], y, pts[0][1]], hex); };

// ---- West fan: outer and inner arcs, north to south.
const outer = along([[-60.2, -21.4], [-60, -12.5], [-58, -3.5], [-54.7, 5.2], [-50.8, 10.8], [-46.6, 16.1], [-38.1, 23.8], [-27.7, 30.2]]);
const inner = along([[-38, -22.7], [-38.6, -16], [-37.6, -9.6], [-34.4, -2.4], [-29.8, 3.6], [-21.2, 10]]);
const cuts = [0, .32, .635, 1], roofY = [[9.9, 11.1], [10.5, 11.7], [11.1, 12.4]]; // [outer, inner] of each section
for (let s = 0; s < 3; s++) {
  const n = 7, a = cuts[s] + (s ? .006 : 0), c = cuts[s + 1] - (s < 2 ? .006 : 0), [ho, hi] = roofY[s], T = .55;
  const at = (t, k, d = 0) => { const p = mix(outer(t), inner(t), k), y = lerp(ho, hi, k) + .5 * Math.sin(k * Math.PI); return [p[0], y - d, p[1]]; };
  for (let i = 0; i < n; i++) {
    const p = lerp(a, c, i / n), q = lerp(a, c, (i + 1) / n);
    for (let k = 0; k < 4; k++) {
      addQuad(b, at(p, k / 4), at(q, k / 4), at(q, (k + 1) / 4), at(p, (k + 1) / 4), jitter(b, GREY, .035));
      if (k < 1) addQuad(b, at(p, (k + 1) / 4, T), at(q, (k + 1) / 4, T), at(q, k / 4, T), at(p, k / 4, T), 0xa09a8c);
    }
    addQuad(b, at(p, 0, T), at(q, 0, T), at(q, 0), at(p, 0), WHITE);
    addQuad(b, at(q, 1, 5), at(p, 1, 5), at(p, 1), at(q, 1), shade(WHITE, .9));
    if (i) for (let k = 0; k < 4; k += 2) addStrut(b, at(p, k / 4, -.02), at(p, (k + 2) / 4, -.02), .05, 0x85847f);
    const e = at((p + q) / 2, .05, T + .01); addBox(b, e[0] - .22, e[0] + .22, e[1] - .02, e[1], e[2] - .22, e[2] + .22, WARM, GLOW, { bottom: true });
  }
  for (const [t, f] of [[a, 1], [c, 0]]) for (let k = 0; k < 4; k++) {
    const q = [at(t, k / 4, f || s === 2 ? .7 : 1.4), at(t, (k + 1) / 4, f || s === 2 ? .7 : 1.4), at(t, (k + 1) / 4), at(t, k / 4)];
    addQuad(b, ...(f ? q.reverse() : q), s === 2 && !f ? WHITE : DARK);
  }
}
// Fan walls: stone base that takes up the rising ground, then glass.
const wallAt = t => mix(outer(t), inner(t), .085), topAt = t => { const s = t < cuts[1] ? 0 : t < cuts[2] ? 1 : 2, k = .085; return lerp(...roofY[s], k) + .5 * Math.sin(k * Math.PI) - .5; };
const FN = 22;
for (let i = 0; i < FN; i++) {
  const p = wallAt(i / FN), q = wallAt((i + 1) / FN), [f, l] = run(p, q), hi = topAt((i + .5) / FN);
  bar(b, f, 0, l, 0, 3.1, 0, .22, jitter(b, STONE, .06));
  curtainWall(b, f, 0, l, 3.1, hi, { cols: 2, rows: 3, lit: .3, frame: DARK, bar: .07, depth: .12 });
  if (i % 2 === 0) { const x = p; addPolyFrustum(b, { cx: outer(i / FN)[0] * .985 + x[0] * .015, cz: lerp(outer(i / FN)[1], x[1], .35), y0: 0, y1: hi - .1, r0: .24, r1: .2, sides: 8, hex: WHITE, capTop: false }); }
}
{ // South end wall towards the square: white frame with glass, and a door pair.
  const p = wallAt(1), q = inner(1), [f, l] = run([p[0], p[1] - .6], q), n = 6;
  bar(b, f, 0, l, 0, F, 0, .3, STONE);
  for (let i = 0; i < n; i++) curtainWall(b, f, i * l / n + .2, (i + 1) * l / n - .2, F, 10.6, { cols: 2, rows: 4, lit: .4, frame: DARK, bar: .07 });
  for (let i = 0; i <= n; i++) bar(b, f, i * l / n - .22, i * l / n + .22, F, 11.4, 0, .3, WHITE);
  bar(b, f, 0, l, 10.6, 11.6, 0, .32, WHITE);
}
{ // North end wall.
  const [f, l] = run([-38, -22.2], wallAt(0));
  bar(b, f, 0, l, 0, 9.9, 0, .05, 0xa5a39b);
  for (let i = 0; i < 6; i++) curtainWall(b, f, 1 + i * (l - 2) / 6 + .15, 1 + (i + 1) * (l - 2) / 6 - .15, 5.6, 8.4, { cols: 2, rows: 1, lit: .3, frame: DARK, d: .06 });
}
// Lower link roof between the fan and the drum.
const link = [...[0, .2, .4, .6, .8, 1].map(t => inner(t)), [-19.5, 5], [-14, -7.5], [-11, -22.6]];
flat(link, 7.6, jitter(b, 0xa19f98, .02));
for (let i = 5; i < link.length; i++) { const p = link[i], q = link[(i + 1) % link.length], [f, l] = run(p, q); bar(b, f, 0, l, i === 5 ? F : 6.9, 8, -.15, .15, WHITE); }
{ const [f, l] = run(link[8], link[0]); for (let i = 0; i < 9; i++) curtainWall(b, f, i * l / 9 + .1, (i + 1) * l / 9 - .1, F, 6.9, { cols: 2, rows: 1, lit: .35, frame: DARK, bar: .06 }); bar(b, f, 0, l, 0, F, 0, .2, STONE); }
for (const [x, z] of [[-30, -18], [-26, -14], [-22, -19]]) { addBox(b, x - 1.2, x + 1.2, 7.6, 9, z - .9, z + .9, 0x8a8f8e); addBox(b, x - .9, x + .9, 9, 9.12, z - .6, z + .6, DARK); }

// ---- Drum over the entrance.
const CX = -14.6, CZ = -7.4, R = 9.9, DT = 15.2, N = 40, ring = (i, r, y) => { const a = i / N * Math.PI * 2; return [CX + Math.sin(a) * r, y, CZ + Math.cos(a) * r]; };
for (let i = 0; i < N; i++) {
  const p = ring(i, R, 0), q = ring(i + 1, R, 0), [f, l] = run([p[0], p[2]], [q[0], q[2]]), front = Math.cos((i + .5) / N * Math.PI * 2) > .35;
  const lo = front ? 5.2 : 7.7;
  curtainWall(b, f, 0, l, lo, DT - 1, { cols: 1, rows: front ? 3 : 2, lit: .4, frame: 0x7e888c, bar: .07, depth: .12, glass: 0x3f6072 });
  addQuad(b, ring(i, R + .45, DT - 1), ring(i + 1, R + .45, DT - 1), ring(i + 1, R + .45, DT), ring(i, R + .45, DT), WHITE);
  addQuad(b, ring(i + 1, R, DT - 1), ring(i + 1, R + .45, DT - 1), ring(i, R + .45, DT - 1), ring(i, R, DT - 1), shade(WHITE, .8));
  addQuad(b, ring(i, R + .45, DT), ring(i + 1, R + .45, DT), ring(i + 1, R - .35, DT), ring(i, R - .35, DT), WHITE);
  // Blue-grey roof, a shallow cone of seamed sheets.
  addQuad(b, ring(i, R - .35, DT - .1), ring(i + 1, R - .35, DT - .1), ring(i + 1, 5, DT + .45), ring(i, 5, DT + .45), jitter(b, 0x5f6f7e, .05));
  if (i % 2 === 0) addQuad(b, ring(i, 5, DT + .45), ring(i + 1, 5, DT + .45), ring(i + 2, 5, DT + .45), [CX, DT + .65, CZ], jitter(b, 0x64748a, .04));
}
// Glazed entrance under the drum with doors, fins and a flat glass porch.
{
  const n = 9, a0 = -1.15, a1 = 1.15, r = 9.3, P = t => [CX + Math.sin(lerp(a0, a1, t)) * r, CZ + Math.cos(lerp(a0, a1, t)) * r];
  for (let i = 0; i < n; i++) {
    const [f, l] = run(P(i / n), P((i + 1) / n)), door = i > 2 && i < 6;
    if (door) for (const s of [0, 1]) {
      panel(b, f, s * l / 2 + .05, (s + 1) * l / 2 - .05, F, 3.95, 0, 0x5f7680, GLOW);
      bar(b, f, s ? l / 2 + .12 : l / 2 - .2, s ? l / 2 + .2 : l / 2 - .12, F + .8, F + 1.6, .02, .1, 0xb5b9b9);
    } else curtainWall(b, f, 0, l, F, 3.95, { cols: 2, rows: 1, lit: .5, frame: DARK });
    curtainWall(b, f, 0, l, 4, 5.3, { cols: 2, rows: 1, lit: .5, frame: DARK });
    bar(b, f, -.06, .06, F, 5.3, 0, .22, WHITE); bar(b, f, 0, l, 3.92, 4.06, 0, .2, WHITE);
  }
  const y = 5.35;
  addBox(b, CX - 7.6, CX + 7.6, y, y + .22, 1.6, 6.6, 0x7f99a3, 0, { bottom: true });
  addBox(b, CX - 7.8, CX + 7.8, y - .1, y + .3, 6.6, 6.8, WHITE, 0, { bottom: true });
  for (let i = 0; i <= 8; i++) { const x = CX - 7.6 + i * 1.9; addBox(b, x - .06, x + .06, y - .22, y + .5, 1.2, 6.6, WHITE, 0, { bottom: true }); if (i % 2) addBox(b, x + .6, x + 1.3, y - .04, y, 4, 4.2, WARM, GLOW, { bottom: true }); }
  for (const x of [-7.2, -2.6, 2.6, 7.2]) addPolyFrustum(b, { cx: CX + x, cz: 6.1, y0: G - .4, y1: y, r0: .17, r1: .17, sides: 8, hex: WHITE, capTop: false });
  // Station name over the porch.
  const f = wallFrame('front', 6.5, CX);
  bar(b, f, -5.6, 5.6, y + .55, y + 2, 0, .22, 0x33566b); for (const x of [-5, 5]) addStrut(b, [CX + x, y, 6.5], [CX + x, y + .6, 6.5], .06, DARK);
  signText(b, f, '여수엑스포역', 0, y + .82, .92, { d: .25, bucket: GLOW, gap: .22 });
}

// ---- Eastern bar with parapet, plant and light well.
const EX0 = -7.4, EX1 = 50.6, EZ0 = -27.2, EZ1 = -13.8, ET = 13.1;
{
  const back = wallFrame('back', -EZ0, (EX0 + EX1) / 2), U = (EX1 - EX0) / 2, n = 18, w = 2 * U / n;
  panel(b, back, -U, U, 0, ET, 0, 0x9d9a92);
  for (let i = 0; i < n; i++) for (const [lo, hi] of [[2.4, 4.6], [6, 8], [9.6, 11.4]]) { const u = -U + i * w; const m = u + w / 2; panel(b, back, u + .45, u + w - .45, lo - .06, hi + .06, .02, DARK); for (const s of BOTH) { const on = b.rng() < .3; panel(b, back, m + (s < 0 ? .5 - w / 2 : .04), m + (s < 0 ? -.04 : w / 2 - .5), lo, hi, .035, on ? shade(HUE.glassPale, .8) : jitter(b, HUE.glass, .2), on ? GLOW : 0); } }
  bar(b, back, -U, U, 0, G + .5, 0, .2, STONE); bar(b, back, -U - .1, U + .1, 12.5, ET + .1, 0, .3, WHITE);
  for (const [x, dir] of [[EX0, -1], [EX1, 1]]) { const f = wallFrame(dir > 0 ? 'right' : 'left', dir * x, 0, 0); panel(b, f, dir > 0 ? -EZ1 : EZ0, dir > 0 ? -EZ0 : EZ1, 7.6 * (dir < 0), ET + .1, 0, 0xa19e96); }
  // Roof deck around the well, and the parapet's inner side.
  const WX0 = 17, WX1 = 47, WZ0 = -18.4, WZ1 = EZ1;
  const deck = (x0, x1, z0, z1) => addQuad(b, [x0, ET - .55, z1], [x1, ET - .55, z1], [x1, ET - .55, z0], [x0, ET - .55, z0], jitter(b, 0x8f8e88, .04));
  deck(EX0, EX1, EZ0, WZ0); deck(EX0, WX0, WZ0, EZ1); deck(WX1, EX1, WZ0, EZ1);
  for (const [x0, x1, z0, z1] of [[EX0, EX1, EZ0, EZ0 + .35], [EX0, EX0 + .35, EZ0, EZ1], [EX1 - .35, EX1, EZ0, EZ1], [WX0 - .3, WX1 + .3, WZ0 - .3, WZ0]]) addBox(b, x0, x1, ET - .6, ET + .1, z0, z1, WHITE);
  addQuad(b, [WX0, 6, WZ1], [WX1, 6, WZ1], [WX1, 6, WZ0], [WX0, 6, WZ0], 0x43484a);
  const f = wallFrame('front', WZ0, (WX0 + WX1) / 2); curtainWall(b, f, -15, 15, 6, ET - .6, { cols: 10, rows: 1, lit: .3, frame: DARK });
  addQuad(b, [WX0, 6, WZ1], [WX0, 6, WZ0], [WX0, ET - .5, WZ0], [WX0, ET - .5, WZ1], 0x8d8b84); addQuad(b, [WX1, 6, WZ0], [WX1, 6, WZ1], [WX1, ET - .5, WZ1], [WX1, ET - .5, WZ0], 0x8d8b84);
  // Plant rooms, ducts and fans as on the photograph's service roof.
  addBox(b, -4.6, 2.2, ET - .6, ET + 1.7, -20.6, -15.2, 0xb1b0a9); addBox(b, -4.8, 2.4, ET + 1.7, ET + 1.85, -20.8, -15, WHITE);
  addBox(b, 4, 9.4, ET - .6, ET + .9, -18.8, -15.8, 0x8c9394);
  for (let i = 0; i < 9; i++) { const x = 8 + i * 4.4; addBox(b, x - 1, x + 1, ET - .6, ET + .5 + (i % 3) * .2, -24.6, -22.8, i % 2 ? 0xa3a8a7 : 0x858d8f); addPolyFrustum(b, { cx: x, cz: -23.7, y0: ET + .5 + (i % 3) * .2, y1: ET + .66 + (i % 3) * .2, r0: .6, r1: .6, sides: 8, hex: DARK }); }
}
// White roof that sweeps down to the square, in two parts with slats behind.
const line = along([[-4.4, 2.2], [4, 2], [11.6, 1.4], [20, 1.9], [32, 1.4], [43, -.6], [53, -3.4]]);
const share = x => { let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (line(m)[0] < x) lo = m; else hi = m; } return line(lo)[1]; };
const sail = (x0, x1, n, back, yb, yf, over) => {
  const at = (i, k, d = 0) => { const x = lerp(x0, x1, i / n), z0 = back(x), z1 = share(x) + over, t = k / 5; return [x, lerp(yb, yf, t ** 1.7) - d, lerp(z0, z1, t)]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 5; k++) addQuad(b, at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), jitter(b, 0xd0d2cf, .02));
    for (let k = 3; k < 5; k++) addQuad(b, at(i, k, .4), at(i + 1, k, .4), at(i + 1, k + 1, .4), at(i, k + 1, .4), 0xa5a297);
    addQuad(b, at(i, 5, .4), at(i + 1, 5, .4), at(i + 1, 5), at(i, 5), WHITE);
    addQuad(b, at(i + 1, 0, 1), at(i, 0, 1), at(i, 0), at(i + 1, 0), WHITE);
    if (i) addStrut(b, at(i, 0, -.02), at(i, 3, -.02), .05, 0xa9acaa), addStrut(b, at(i, 3, -.02), at(i, 5, -.02), .05, 0xa9acaa);
  }
  for (const [i, f] of [[0, 0], [n, 1]]) for (let k = 0; k < 5; k++) { const q = [[...at(i, k)], [...at(i, k + 1)], [at(i, k + 1)[0], F, at(i, k + 1)[2] - (k === 4 ? over : 0)], [at(i, k)[0], F, at(i, k)[2]]]; addQuad(b, ...(f ? q : q.reverse()), WHITE); }
};
sail(-4.2, 11.6, 6, () => -7.6, 8.9, 7.2, 1.7);
sail(15, 53.4, 14, x => lerp(-9.6, -12, (x - 15) / 38), 13.3, 8.1, 1.9);
for (let i = 0; i <= 13; i++) { const x = 17 + i * 30 / 13, z = lerp(-9.6, -12, (x - 15) / 38); addBox(b, x - .16, x + .16, 12.4, 13, EZ1 - .1, z + .1, WHITE, 0, { bottom: true }); }
addQuad(b, [17, 11.9, -9.6], [47, 11.9, -11.8], [47, 11.9, EZ1], [17, 11.9, EZ1], 0x4c626d);
// Roof pieces that close the gaps beside the sails, and the salmon walls.
addBox(b, EX0, 15, 7.2, 7.6, EZ1, -7.4, 0x9f9d96); { const f = wallFrame('front', EZ1, (EX0 + 17) / 2); curtainWall(b, f, -12.2, 12.2, 7.6, ET - .7, { cols: 9, rows: 1, lit: .3, frame: DARK }); }
addBox(b, 47, 53.4, 7, 12.6, -13.9, -11.6, 0xa19e96);
addBox(b, 11.7, 14.9, 0, 11.4, -9.4, .4, SALMON); addBox(b, 11.5, 15.1, 11.4, 11.6, -9.6, .6, shade(SALMON, 1.15));
addBox(b, 50.6, 57.4, 0, 13.6, -20.4, -11.9, SALMON); addBox(b, 50.4, 57.6, 13.6, 13.8, -20.6, -11.7, shade(SALMON, 1.15));
for (const [lo, hi] of [[2.4, 4.6], [6, 8], [9.6, 11.6]]) curtainWall(b, wallFrame('right', 57.4, 0, -16.1), -2.6, 2.6, lo, hi, { cols: 3, rows: 1, d: .04, lit: .4, frame: DARK });
// Curved glass front under the white roof, with doors and posts.
for (const [x0, x1, n, top] of [[-4.2, 11.6, 6, 6.9], [15, 53, 15, 7.75]]) for (let i = 0; i < n; i++) {
  const X0 = lerp(x0, x1, i / n), X1 = lerp(x0, x1, (i + 1) / n), [f, l] = run([X0, share(X0)], [X1, share(X1)]), door = n > 6 && (i === 4 || i === 9);
  bar(b, f, 0, l, 0, F + .06, 0, .3, STONE);
  if (door) for (const s of [0, 1]) { panel(b, f, s * l / 2 + .05, (s + 1) * l / 2 - .05, F, 4.1, .05, 0x5f7680, GLOW); bar(b, f, s ? l / 2 + .12 : l / 2 - .2, s ? l / 2 + .2 : l / 2 - .12, F + .8, F + 1.6, .07, .15, 0xb5b9b9); }
  else curtainWall(b, f, 0, l, F + .06, 4.1, { cols: 2, rows: 1, lit: .5, frame: DARK });
  bar(b, f, 0, l, 4.1, 4.75, 0, .14, 0x9aa1a2); curtainWall(b, f, 0, l, 4.75, top, { cols: 2, rows: 1, lit: .35, frame: DARK });
  if (door) { bar(b, f, -.4, l + .4, 4.2, 4.42, .1, 1.9, WHITE); }
  if (i % 2 === 0) { const p = f(0, 0, 1.45); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .5, y1: top + .1, r0: .15, r1: .15, sides: 8, hex: WHITE, capTop: false }); }
}

// ---- Canopy over the heads of the tracks.
addBox(b, -53, -11.4, 6.9, 7.2, -32.3, -24.4, 0x8f918d, 0, { bottom: true });
for (let x = -52; x < -11; x += 1.6) addBox(b, x - .1, x + .1, 7.2, 7.3, -32.3, -24.4, 0x7d807d);
for (let x = -51; x < -11; x += 7.8) for (const z of [-31.6, -25.2]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 6.9, r0: .2, r1: .2, sides: 8, hex: STEEL, capTop: false });
for (let x = -47; x < -13; x += 7.8) addBox(b, x - .8, x + .8, 6.86, 6.9, -28.5, -28.3, WARM, GLOW, { bottom: true });

// Buried base under all halls, and the brick square in diagonal bands.
flat([...[0, .2, .4, .6, .8, 1].map(wallAt), [-20, 11.5], [CX + 9, 1], [-4, 1.5], [52.6, -3.8], [52.6, -12], [50, EZ0], [EX0, EZ0], [-11, -22.6]], F - .02, STONE);
for (let i = 0; i < 24; i++) {
  const x0 = -19 + i * 3, x1 = x0 + 2.96, z = x => Math.max(1.4, (x < -4.4 ? 3 : share(Math.min(52, x)) + .3)), y = G + .07, S = 4.5, far = 16;
  addQuad(b, [x0 + S, y, far], [x1 + S, y, far], [x1, y, z(x1)], [x0, y, z(x0)], jitter(b, i % 3 ? 0x8b6f5e : 0x9f8b78, .05));
}
for (let x = 2; x <= 50; x += 4) { addPolyFrustum(b, { cx: x, cz: 15.4, y0: G - .2, y1: G + .85, r0: .1, r1: .1, sides: 6, hex: 0x6f777a }); }
for (const x of [6, 24, 38]) { addBox(b, x - 1.4, x + 1.4, G + .42, G + .5, 9.6, 10.1, 0x85664a, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 1.1 - .06, x + s * 1.1 + .06, G, G + .42, 9.65, 10.05, DARK); }
await finishModel(b, id, { quantum: .002, slack: .01, fine: .9 });
