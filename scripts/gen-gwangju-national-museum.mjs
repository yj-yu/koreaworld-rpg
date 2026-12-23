// Gwangju National Museum, main building (1978, Park Chun-myung). Published:
// reinforced concrete in hanok form with a large hipped-gable roof and curved
// eaves, two storeys above ground, after a raised pavilion. The 66 x 48 m
// outline is the mapped footprint. Bays, heights, colours and stairs are
// estimates. Real ground at the pivot is y = 3; the yard falls to the south.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, bar, column, finishModel, jitter, panel, shade, startModel, steps, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1978, [.7, .56, .34]), id = 'gwangju-national-museum';
const F = 7.3, H = 13.1, X = 29.4, Z = 20.4, WX = 25.6, WZ = 16.6;   // terrace, column head, column line, wall line
const cream = 0xcfc7b6, pale = 0xdcd5c6, sill = 0xa9a295, stone = 0xa59d8f, dark = 0x3a3f42, NX = 13, NZ = 9;
const sides = [['front', X, Z, NX, WX, WZ], ['back', X, Z, NX, WX, WZ], ['left', Z, X, NZ, WZ, WX], ['right', Z, X, NZ, WZ, WX]];

// Ground storey: granite-clad, battered plinth, piers and deep window slots.
addBox(b, -X - .1, X + .1, 0, F - .5, -Z - .1, Z + .1, 0x8d877b);
for (const [side, U, D, n] of sides) {
  const f = wallFrame(side, D + .1), w = 2 * U / n;
  bar(b, f, -U - .55, U + .55, 0, 3.7, 0, .45, 0x8c8478);
  for (let i = 0; i < n; i++) {
    const c = -U + (i + .5) * w, stair = side === 'front' && Math.abs(c) < 9.5;
    if (stair) continue;
    const u0 = c - w / 2 + .42, u1 = c + w / 2 - .42;
    for (const k of [0, 1]) if (side === 'front') panel(b, f, c - w / 2 + k * w / 2 + .02, c + k * w / 2 - .02, 1.95, 3.68, .47, jitter(b, 0x8c8478, .1));
    for (let j = 0; j < 3; j++) for (const k of [0, 1]) { if (side !== 'front' && k && j !== 1) continue; const m = (u0 + u1) / 2, y = 3.7 + j * 1.03; // cladding slabs
      if (j === 1) for (const [p, q] of [[u0, u0 + .55], [u1 - .55, u1]]) { if (k) panel(b, f, p, q, y + .015, y + 1.015, .02, jitter(b, stone, .08)); }
      else panel(b, f, (k ? m : u0) + .012, (k || side !== 'front' ? u1 : m) - .012, y + .015, y + 1.015, .02, jitter(b, stone, .08)); }
    const a = u0 + .57, e = u1 - .57, g = (e - a) / 3;
    for (let k = 0; k < 3; k++) panel(b, f, a + k * g, a + (k + 1) * g, 4.75, 5.76, .02, (i + k) % 4 ? 0x3c515b : 0x9a8a68, (i + k) % 4 ? 0 : GLOW);
    for (let k = 0; k <= 3; k++) panel(b, f, a + k * g - .035, a + k * g + .035, 4.73, 5.76, .05, dark);
    bar(b, f, a - .08, e + .08, 4.62, 4.73, .02, .16, pale);
  }
  for (let i = 0; i <= n; i++) { const c = -U + i * w; if (side === 'front' && Math.abs(c) < 8) continue; bar(b, f, c - .4, c + .4, 3.7, F - .5, 0, .3, shade(stone, 1.1)); }
  // Terrace slab, beam ends and balustrade.
  bar(b, f, -U - 1, U + 1, F - .5, F, -.2, .9, pale);
  for (let i = 0; i < n * 2; i++) { const c = -U + (i + .5) * w / 2; if (side === 'back' && i % 2 || side === 'front' && Math.abs(c) < 8) continue; bar(b, f, c - .16, c + .16, F - .82, F - .5, 0, .72, cream); }
  const runs = side === 'front' ? [[-U - .9, -7.2], [7.2, U + .9]] : [[-U - .9, U + .9]];
  for (const [p, q] of runs) {
    for (const [y0, y1, d] of [[.14, .24, .68], [.92, 1.1, .74]]) { bar(b, f, p, q, F + y0, F + y1, d - .16, d + .02, pale); }
    const m = Math.round((q - p) / 2.6);
    for (let i = 0; i <= m; i++) { const c = p + (q - p) * i / m; bar(b, f, c - .13, c + .13, F, F + 1.22, .5, .78, pale);
      if (i < m) { const g = (q - p) / m; for (let k = 1; k < 4; k++) for (const h of side === 'front' ? [0, 1] : [0]) panel(b, f, c + g * k / 4 - (h ? -.06 : .06), c + g * k / 4 + (h ? -.06 : .06), F + .24, F + .92, h ? .56 : .66, cream); } }
  }
}
addBox(b, -X - .2, X + .2, F - .1, F + .02, -Z - .2, Z + .2, 0x9b958a);

// Upper storey: plaster and glazed bays behind the open gallery.
addBox(b, -WX, WX, F, 16.4, -WZ, WZ, 0xb8b0a0);
for (const [side, U, D, n, WU, WD] of sides) {
  const f = wallFrame(side, WD), g = wallFrame(side, D), m = n - 2, w = 2 * WU / m, top = H - .75;
  bar(b, f, -WU, WU, F, F + .45, 0, .12, sill);
  for (let i = 0; i < m; i++) {
    const c = -WU + (i + .5) * w, u0 = c - w / 2 + .3, u1 = c + w / 2 - .3, door = side === 'front' && Math.abs(c) < w * 1.6;
    const y0 = F + (door ? .06 : 1.05), mid = F + 3.1;
    if (!door && side !== 'front' && i % 2) { // plain exhibition wall with a recessed field
      bar(b, f, u0, u1, F + .8, top - .2, 0, .07, cream); panel(b, f, u0 + .3, u1 - .3, F + 1.1, top - .5, .075, jitter(b, 0xc2b9a6, .05)); continue; }
    if (!door) panel(b, f, u0, u1, F + .45, y0, .02, cream);
    const N = door || side !== 'front' ? 4 : 6, gw = (u1 - u0) / N;
    for (let k = 0; k < N; k++) { const on = door || (i * 5 + k * 3) % 7 < 2;
      panel(b, f, u0 + k * gw, u0 + (k + 1) * gw, y0, mid, .03, on ? shade(0xb79c6c, .85 + b.rng() * .3) : jitter(b, 0x3d525c, .15), on ? GLOW : 0);
      panel(b, f, u0 + k * gw, u0 + (k + 1) * gw, mid, top, .03, on ? shade(0xa8946e, .9) : jitter(b, 0x4b626c, .12), on ? GLOW : 0); }
    for (let k = 0; k <= N; k++) (side === 'front' && k % 2 === 0 ? bar(b, f, u0 + k * gw - .04, u0 + k * gw + .04, y0, top, .03, .12, 0x57483a) : panel(b, f, u0 + k * gw - .035, u0 + k * gw + .035, y0, top, .07, 0x57483a));
    for (const y of [y0, mid, top - .07]) bar(b, f, u0, u1, y, y + .09, .03, .13, 0x57483a);
    if (side === 'front') for (let k = 1; k < 4; k++) panel(b, f, u0, u1, mid + (top - mid) * k / 4 - .02, mid + (top - mid) * k / 4 + .02, .06, 0x57483a);
    if (door) for (let k = 0; k < N; k++) bar(b, f, u0 + (k + .5) * gw + (k % 2 ? -.35 : .3), u0 + (k + .5) * gw + (k % 2 ? -.3 : .35), F + .9, F + 1.6, .1, .18, 0xb0a58c);
  }
  for (let i = 0; i <= m; i++) bar(b, f, -WU + i * w - .3, -WU + i * w + .3, F, top, 0, .22, pale);
  bar(b, f, -WU, WU, top, H + .5, 0, .2, cream);
  // Colonnade beams and simplified concrete brackets.
  bar(b, g, -U - .8, U + .8, H - .1, H + .5, -.38, .38, pale);
  bar(b, g, -U - .3, U + .3, H - .72, H - .42, -.17, .17, cream);
  addQuad(b, g(-U, H - .1, -.38), g(U, H - .1, -.38), g(U, H - .1, .38), g(-U, H - .1, .38), 0x9f988a);
  for (let i = 0; i <= n * 2; i++) { const c = -U + i * U / n, big = i % 2 === 0; if (!big && side !== 'front') continue;
    for (const [y, r, wd] of big ? [[.5, .75, .2], [.78, 1.15, .24]] : [[.5, .6, .16]]) { bar(b, g, c - wd, c + wd, H + y, H + y + .3, 0, r, cream); bar(b, g, c - (big ? .95 : .55), c + (big ? .95 : .55), H + y + .02, H + y + .2, 0, .32, shade(cream, .94)); } }
  for (let i = 0; i < n; i++) { const c = -U + (i + .5) * 2 * U / n; if (i % 2 === 0) { const p = g(c, H + .3, -1.9); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: H + .1, y1: H + .4, r0: .3, r1: .3, sides: 8, hex: 0xf0ddb0, bucket: GLOW, capBot: true }); } }
}
// Gallery ceiling.
for (const [x0, x1, z0, z1] of [[-X, X, WZ, Z], [-X, X, -Z, -WZ], [-X, -WX, -WZ, WZ], [WX, X, -WZ, WZ]])
  addQuad(b, [x0, H + .42, z0], [x1, H + .42, z0], [x1, H + .42, z1], [x0, H + .42, z1], 0xb9b09e);
const px = Array.from({ length: NX + 1 }, (_, i) => -X + i * 2 * X / NX), pz = Array.from({ length: NZ + 1 }, (_, i) => -Z + i * 2 * Z / NZ);
for (const x of px) for (const z of pz) if (Math.abs(x) > X - .1 || Math.abs(z) > Z - .1) {
  column(b, x, z, F, H, .36, { hex: pale, foot: stone, sides: 8, footH: .3 });
}

// Grand stair with solid cheeks, three flights and lamps.
const n = 25, tread = .4, edge = Z + 1, y0 = 1.5;
steps(b, { u: 0, w: 13.6, edge, y0, y1: F, n, tread, base: 0, cheek: false, hex: 0xaaa396 });
for (const s of BOTH) {
  const L = n * tread, u0 = s * 7.35, c = [u0 - .5, u0 + .5];
  for (let i = 0; i < 3; i++) { const z0 = edge + i * L / 3, z1 = z0 + L / 3, top = F + .55 - i * 1.75; addBox(b, c[0], c[1], 0, top, z0, z1, 0x9d9587); addBox(b, c[0] - .08, c[1] + .08, top, top + .16, z0 - .04, z1 + .04, pale); }
  addBox(b, u0 - .75, u0 + .75, 0, 3.2, edge + L, edge + L + 1.5, 0x9d9587); addBox(b, u0 - .85, u0 + .85, 3.2, 3.4, edge + L - .1, edge + L + 1.6, pale);
  // Stone lantern on each newel.
  const z = edge + L + .75; let y = 3.4;
  for (const [h, r, q, hex, k] of [[.22, .5, .42, stone, 0], [.85, .17, .15, stone, 0], [.2, .3, .44, stone, 0], [.5, .3, .3, 0xe0c48c, GLOW], [.26, .62, .16, 0x8b8478, 0], [.22, .12, .04, stone, 0]]) { addPolyFrustum(b, { cx: u0, cz: z, y0: y, y1: y + h, r0: r, r1: q, sides: 8, hex, bucket: k, capBot: true }); y += h; }
  addBox(b, s * 2.35 - .05, s * 2.35 + .05, F + .9, F + .98, edge - .2, edge, HUE.steel);
}
// Name board.
const f = wallFrame('front', Z);
bar(b, f, -2.4, 2.4, H + .1, H + 1.35, .8, 1, 0x4a3a2c); panel(b, f, -2.2, 2.2, H + .24, H + 1.21, 1.012, 0x23272a);
signText(b, f, '국립광주박물관', 0, H + .45, .54, { d: 1.03, hex: 0xd9c48e });

tiledRoof(b, { X: 33, Z: 24, eave: 14.45, ridge: 24, gx: 22.4, zg: 9.8, lift: 1.35, sag: .32, pitch: 1.5, seg: 3, thick: .3, rollR: .16,
  tile: 0x434a52, roll: 0x59616a, ridgeH: 1.15, ridgeW: .75, gable: 0xc3baa7, rafters: { step: 2.1, r: .18, hex: cream, tip: pale, inset: 3.4, flying: false } });
await finishModel(b, id, { quantum: .002, fine: 1.7, slack: .015 });
