// Observatory of the North Seoul Dream Forest, Gangbuk-gu. Writes public/models/heroes/dream-forest-tower.glb.
// Seen from above: a pale building climbs from the lobby in the north-east, bends once and ends at the glass front of a
// 14 m tower, whose roof holds a sunken plant court. Published height 49.7 m. Positions, widths and roof slopes were
// read from the satellite picture by eye, with the lean of the tall parts taken out. Sunlit soil under the upper half
// shows that it stands clear of the slope. Panel joints, window bands, the lobby front and the rear are estimates.
// Frame: x east, z south, y 0 at the ground of the registered centre. The lobby yard lies 7 m lower.
import path from 'node:path';
import { createHeritageBuilder, exportHeritageGlb } from './lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, flat, inset, outward, pane, parapet, prism, rib, wallFrame, windows } from './lib/modern-kit.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const b = createHeritageBuilder({ seed: 497, matteOpts: { rough: .62, metal: .04 }, waterOpts: { rough: .1, metal: .2 }, emissive: [.74, .6, .36] });
const white = '#dcdedd', joint = '#b9bdbd', pale = '#c6cac9', seam = '#aeb3b3', dark = '#4b5153', soffit = '#a9adac', pane1 = '#4a6473', steel = '#8d9496';
const YARD = -7, TOP = 42.7, DECK = 27;

const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
// A quad turned so that it faces along `out`.
function face(bucket, q, out, hex) {
  const [p, r, s] = q, u = r.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  b.pushQuad(bucket, ...(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...q].reverse() : q), hex);
}

// ---- the climbing building: three cross-sections, left (north) and right (south) edge, underside and roof ------------
const CUTS = [
  { l: [35, -31], r: [41.4, -22.6], low: YARD - 3, top: 1.2 },
  { l: [12.6, -17.2], r: [20, -7], low: -9, top: 13 },
  { l: [-8, -7.4], r: [-3.8, 4.2], low: 9, top: DECK },
];
for (let k = 0; k < 2; k++) {
  const A = CUTS[k], B = CUTS[k + 1], dx = B.l[0] - A.l[0], dz = B.l[1] - A.l[1], L = Math.hypot(dx, dz);
  // The foot of the lower half is buried in the slope, the upper half rises out of it.
  const at = (side, t, v, d = 0) => {
    const p = lerp(A[side], B[side], t), y0 = A.low + (B.low - A.low) * t, y1 = A.top + (B.top - A.top) * t, s = side === 'l' ? -1 : 1;
    return [p[0] + s * dz / L * d, y0 + (y1 - y0) * v, p[1] - s * dx / L * d];
  };
  const across = (t, w, d = 0) => { const p = at('l', t, 1), q = at('r', t, 1), o = lerp(p, q, w); return [o[0], o[1] + d, o[2]]; };
  const under = (t, w) => lerp(at('l', t, 0), at('r', t, 0), w);
  for (const side of ['l', 'r']) {
    const s = side === 'l' ? -1 : 1, out = [s * dz / L, 0, -s * dx / L], g = (t0, t1, v0, v1, d) => [at(side, t0, v0, d), at(side, t1, v0, d), at(side, t1, v1, d), at(side, t0, v1, d)];
    face(WALL, g(0, 1, 0, 1, 0), out, white);
    // Panels lie along the slope. Upright joints every 2.6 m, two joints with the slope.
    const n = Math.round(L / 2.6);
    for (let i = 1; i < n; i++) face(WALL, g(i / n - .02 / L, i / n + .02 / L, 0, 1, .02), out, joint);
    // The south wall is plain in the picture but for a few small openings. The north wall is not visible: its long
    // window beside the inclined lift is an estimate.
    const depth = t => A.top - A.low + (B.top - B.low - A.top + A.low) * t, v = (t, down) => 1 - down / depth(t);
    const strip = (t0, t1, a, c, d, hex, bucket = WALL) => face(bucket, [at(side, t0, v(t0, c), d), at(side, t1, v(t1, c), d), at(side, t1, v(t1, a), d), at(side, t0, v(t0, a), d)], out, hex);
    const bays = Math.round(L / 2.6), from = k ? 0 : .2, to = 1 - (k ? .04 : 0);
    if (side === 'r') for (let i = 1; i < 5; i++) { const t = i / 5; strip(t, t + .5 / L, 2.6, 3.2, .05, pane1, i % 2 ? LIT : GLASS); }
    else for (let i = 0; i < bays; i++) {
      const t0 = from + (to - from) * i / bays, t1 = from + (to - from) * (i + 1) / bays;
      strip(t0, t1, 1.5, 3.7, .05, pane1, b.rng() < .45 ? LIT : GLASS);
      strip(t0, t0 + .07 / L, 1.5, 3.7, .1, pale);
    }
    if (side === 'l') { strip(from, to, 1.32, 1.5, .12, pale); strip(from, to, 3.7, 3.88, .12, pale); }
    strip(0, 1, 0, .55, .14, pale);
    face(WALL, [at(side, 0, 1, .14), at(side, 1, 1, .14), at(side, 1, 1, -.35), at(side, 0, 1, -.35)].map(p => [p[0], p[1] + .28, p[2]]), [0, 1, 0], pale);
    for (const [d, dir] of [[.14, 1], [-.35, -1]]) face(WALL, [at(side, 0, 1, d), at(side, 1, 1, d), ...[at(side, 1, 1, d), at(side, 0, 1, d)].map(p => [p[0], p[1] + .28, p[2]])], out.map(x => x * dir), pale);
  }
  face(WALL, [across(0, 0), across(1, 0), across(1, 1), across(0, 1)], [0, 1, 0], pale);
  // Standing seams run with the slope, a gutter crosses at the bend.
  for (let i = 1; i < 14; i++) for (const e of [-1, 1]) face(WALL, [across(0, i / 14 + e * .003), across(1, i / 14 + e * .003), across(1, i / 14, .09), across(0, i / 14, .09)], [e * -dz / L, .4, e * dx / L], seam);
  if (k) {
    face(WALL, [under(0, 0), under(1, 0), under(1, 1), under(0, 1)], [0, -1, 0], soffit);
    face(WALL, [across(0, 0, .1), across(.022, 0, .1), across(.022, 1, .1), across(0, 1, .1)], [0, 1, 0], '#8f9696');
    // Lights let into the soffit.
    for (let i = 3; i < 9; i++) face(LIT, [[i / 10, .47], [i / 10 + .012, .47], [i / 10 + .012, .53], [i / 10, .53]].map(([t, w]) => { const p = under(t, w); return [p[0], p[1] - .03, p[2]]; }), [0, -1, 0], '#efe6cf');
  }
}
{ // Low end over the lobby.
  const { l, r, low, top } = CUTS[0], f = wallFrame(r, l);
  const q = [[...f.at(0, low)], [...f.at(f.L, low)], [...f.at(f.L, top)], [...f.at(0, top)]];
  face(WALL, q, [r[0] - CUTS[1].r[0], 0, r[1] - CUTS[1].r[1]], white);
  // Upper end, closed below the terrace.
  const U = CUTS[2]; face(WALL, [[U.l[0], U.low, U.l[1]], [U.r[0], U.low, U.r[1]], [U.r[0], U.top, U.r[1]], [U.l[0], U.top, U.l[1]]], [-1, 0, .2], white);
}

// ---- lobby in the yard: glass box with a deep flat roof ---------------------------------------------------------------
{
  const P = outward([[34, -30.5], [33, -47], [38.6, -48.6], [47.4, -30], [42, -25.5]]);
  prism(b, P, YARD - 1.5, YARD + .15, '#a7a59d');
  const G = inset(P, -.7);
  G.forEach((p, i) => {
    const q = G[(i + 1) % G.length];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 4) windows(b, p, q, { y0: YARD + .15, floors: 1, fh: 4.1, bay: 2, style: 'curtain', margin: .1, glass: pane1, frame: pale, fin: .1, finDepth: .12, lit: .7 });
    else pane(b, wallFrame(p, q), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), YARD + .15, YARD + 4.25, 0, white);
  });
  const E = inset(P, .5);
  prism(b, E, YARD + 4.1, YARD + 4.7, white, { bottom: true, roofHex: pale });
  parapet(b, E, YARD + 4.7, .18, white, { copeHex: white, t: .35 });
}

// ---- tower ------------------------------------------------------------------------------------------------------------
const [W, N, NE, EA, S] = [[-31.7, -1.7], [-22.3, -8], [-13.8, -6.2], [-12.6, 2.9], [-22, 9.8]];
const T = outward([W, N, NE, EA, S]), edge = (p, q) => { const i = T.indexOf(p); return T[(i + 1) % T.length] === q ? [p, q] : [q, p]; };
prism(b, T, -9, TOP - .7, white, { top: false });
for (const [p, q] of [[W, N], [N, NE], [NE, EA], [EA, S], [S, W]].map(e => edge(...e))) {
  const f = wallFrame(p, q), front = (p === N && q === NE) || (p === NE && q === N) || (p === NE && q === EA) || (p === EA && q === NE);
  // Three glazed storeys look over the roof. The other sides get the same storeys with wall at the corners.
  windows(b, p, q, { y0: DECK, floors: 3, fh: 4.9, bay: 1.9, style: 'curtain', margin: front ? .12 : 1.3, glass: pane1, frame: pale, fin: .1, finDepth: .16, lit: .5 });
  for (let y = 1; y < DECK - 1; y += 3.4) pane(b, f, 0, f.L, y, y + .05, .02, joint);
  for (let i = 1, n = Math.round(f.L / 3); i < n; i++) pane(b, f, i * f.L / n - .02, i * f.L / n + .02, -6, DECK - .4, .02, joint);
  // One upright stair window per solid side.
  if (!front) for (let y = 2.2; y < DECK - 3; y += 3.4) pane(b, f, f.L * .5 - .55, f.L * .5 + .55, y, y + 2.2, .05, pane1, b.rng() < .4 ? LIT : GLASS);
  rib(b, f, -.05, f.L + .05, DECK - .35, DECK, 0, .28, pale);
}
const R = inset(T, .55), C = inset(T, -2.6);
prism(b, R, TOP - .7, TOP, white, { top: false }); flat(b, R, TOP - .7, soffit, { up: false });
parapet(b, R, TOP - .02, .02, white, { t: .4, copeHex: white });
flat(b, inset(R, -.4), TOP - .02, dark, { holes: [C] });
C.forEach((p, i) => { const q = C[(i + 1) % C.length]; b.pushQuad(WALL, [p[0], TOP - 2, p[1]], [q[0], TOP - 2, q[1]], [q[0], TOP, q[1]], [p[0], TOP, p[1]], '#8b9091'); });
flat(b, C, TOP - 2, '#6d7273');
// Plant and a pale slab in the court. The rail stands on the roof edge.
const box = (cx, cz, w, d, y0, h, hex, a = .58) => prism(b, [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [cx + (x * Math.cos(a) + z * Math.sin(a)) / 2, cz + (z * Math.cos(a) - x * Math.sin(a)) / 2]), y0, y0 + h, hex);
box(-18, -2.6, 4.2, 1.7, TOP - 2, 1.9, white); box(-22.4, .4, 2.4, 1.9, TOP - 2, 1.5, steel); box(-21, 4.1, 2.4, 1.9, TOP - 2, 1.5, steel); box(-26, .2, 1.8, 1.5, TOP - 2, 1.2, '#9fa5a6');

// ---- glass link between the climbing building and the tower -----------------------------------------------------------
{
  const P = outward([[-12.9, -6.1], [-8, -7.4], [-3.8, 4.2], [-12.4, 4.6], [-12.6, 2.9]]);
  prism(b, P, 9, 9.5, soffit, { bottom: true });
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 4) windows(b, p, q, { y0: 9.5, floors: 4, fh: 4.2, bay: 1.7, style: 'curtain', margin: .06, glass: pane1, frame: pale, fin: .1, finDepth: .14, lit: .5 }); });
  prism(b, P, 26.3, DECK, white, { top: false }); prism(b, P, DECK - .2, DECK, '#7f9a9a', { bucket: GLASS });
  // Glazing bars of the roof, then a rail round it.
  for (let i = 0; i <= 5; i++) { const p = lerp(P[0], P[P.length - 1], i / 5), q = lerp([-8, -7.4], [-3.8, 4.2], i / 5); rib(b, wallFrame(p, q), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), DECK, DECK + .06, -.05, .05, pale, { ends: false, under: false }); }
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], f = wallFrame(p, q); if (f.L < 4 || (p[0] < -12 && q[0] < -12)) return;
    rib(b, f, 0, f.L, DECK + 1.06, DECK + 1.12, -.12, -.06, steel);
    for (let i = 0, n = Math.ceil(f.L / 1.6); i <= n; i++) rib(b, f, i * (f.L - .05) / n, i * (f.L - .05) / n + .05, DECK, DECK + 1.06, -.12, -.07, steel, { under: false });
  });
}

const s = await exportHeritageGlb(b, { prefix: 'dream-forest-tower', outPath: path.join(ROOT, 'public/models/heroes/dream-forest-tower.glb'), quantum: .002, oneDraw: true, detailRange: 360 });
console.log(`dream-forest-tower: ${s.triangles} triangles (${s.farTriangles} from afar), ${s.drawCalls} draws, ${Math.round(s.bytes / 1024)} KB, y ${s.minY} to ${s.maxY}`);
