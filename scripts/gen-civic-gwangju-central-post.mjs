// Chungjang-ro post office, Gwangju, the crossroads building of 1963 that people
// call "Udabang", the city's old meeting place; a marker stone with that name
// stands in front. The plan follows the mapped 681 m2 corner building and its
// rounded corner, the height its mapped 17 m. Storey heights, wall materials,
// window layout, steps and rooms are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(94, [.64, .54, .38]), id = 'civic-gwangju-central-post';
const G = 1.5, F = G + .75, L2 = F + 4.5, H = 3.6, RF = L2 + 3 * H, TOP = RF + .9;
const tile = 0xb3a996, base = 0x77716a, frame = 0x4c5459, glass = 0x445c67, white = 0xc6c4bb, red = 0x8c3226, dark = 0x3a3e41, granite = 0x9a958b;
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L; return { L, f: (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d] }; };
const CX = 9, CZ = 4, R = 5.6, N = 10, FZ = CZ + R, RX = CX + R;
const arcAt = (k, r) => { const t = k / N * Math.PI / 2; return [CX + r * Math.sin(t), CZ + r * Math.cos(t)]; };
const drum = Array.from({ length: N }, (_, k) => wall(arcAt(k, R), arcAt(k + 1, R)));
const front = wall([-18, FZ], [CX, FZ]), right = wall([RX, CZ], [RX, -13.4]);
const rest = [[[RX, -13.4], [-6.5, -13.4]], [[-6.5, -13.4], [-6.5, -4.6]], [[-6.5, -4.6], [-21, -4.6]], [[-21, -4.6], [-21.4, 6]], [[-21.4, 6], [-18, FZ]]].map(([p, q]) => wall(p, q));
// Stone tile courses, drawn as staggered panels over a dark joint.
function tiles(f, u0, u1, y0, y1, hex = tile, w = 1.2, h = .6, d = 0) {
  const m = Math.max(1, Math.round((y1 - y0) / h)), n = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .62));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) panel(b, f, u0 + i * a + .012, u0 + (i + 1) * a - .012, y0 + j * c + .012, y0 + (j + 1) * c - .012, d + .012, jitter(b, hex, .055));
}
// One upper bay: a wide window set 20 cm into the wall, sill, and lit panes.
function bay(f, u0, u1, y, { cols = 3, side = .5, fine = true } = {}) {
  const a = u0 + side, c = u1 - side, s = y + .95, t = y + 2.85;
  if (fine) { tiles(f, u0, u1, y, s, tile, 2.2, .48); tiles(f, u0, u1, t, y + H, tile, 2.2, .75); } else { panel(b, f, u0, u1, y, s, .012, jitter(b, tile, .04)); panel(b, f, u0, u1, t, y + H, .012, jitter(b, tile, .04)); }
  for (const [p, q] of [[u0, a], [c, u1]]) panel(b, f, p, q, s, t, .012, jitter(b, tile, .05));
  curtainWall(b, f, a, c, s, t, { cols, rows: 1, glass, frame, lit: .32, d: -.2, bar: .06, depth: .07 }); bar(b, f, a, c, s + 1.3, s + 1.35, -.2, -.14, frame);
  for (const [p, sgn] of [[a, 1], [c, -1]]) { const q = [f(p, s, -.2), f(p, s, .012), f(p, t, .012), f(p, t, -.2)]; addQuad(b, ...(sgn > 0 ? q.reverse() : q), shade(tile, .8)); }
  addQuad(b, f(a, t, .012), f(c, t, .012), f(c, t, -.2), f(a, t, -.2), shade(tile, .6));
  bar(b, f, a - .06, c + .06, s - .09, s, -.2, .09, white);
}

// Upper floors on every side.
const NF = 6, FW = front.L / NF;
for (let k = 0; k < 3; k++) {
  const y = L2 + k * H;
  for (let i = 0; i < NF; i++) bay(front.f, i * FW, (i + 1) * FW, y, { cols: 4 });
  for (let i = 0; i < 4; i++) bay(right.f, i * right.L / 4, (i + 1) * right.L / 4, y, { cols: 4 });
  rest.forEach((w, j) => { const n = Math.max(1, Math.round(w.L / 5)); for (let i = 0; i < n; i++) bay(w.f, i * w.L / n, (i + 1) * w.L / n, y, { cols: 2, side: j === 4 ? 1.4 : 1.1, fine: false }); });
  // Glazed drum on the corner.
  drum.forEach(({ L, f }, i) => {
    const on = b.rng() < .4; panel(b, f, 0, L, y + .55, y + 3.2, -.02, on ? shade(0x728e98, .85 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0);
    panel(b, f, 0, L, y, y + .55, 0, shade(white, .9)); panel(b, f, 0, L, y + 3.2, y + H, 0, shade(white, .9));
    bar(b, f, -.03, L + .03, y + .48, y + .58, -.02, .1, frame); bar(b, f, -.03, L + .03, y + 3.16, y + 3.24, -.02, .1, frame); bar(b, f, -.03, L + .03, y + 1.4, y + 1.44, -.02, .05, frame);
    bar(b, f, -.035, .035, y + .5, y + 3.2, -.02, i ? .1 : .3, i ? frame : white);
  });
}
// Vertical piers on the two street sides, cornice and parapet round the roof.
for (let i = 0; i <= NF; i++) bar(b, front.f, Math.max(0, i * FW - .22), Math.min(front.L, i * FW + .22), L2 - .1, RF, .01, .24, white);
for (let i = 0; i <= 4; i++) bar(b, right.f, Math.max(0, i * right.L / 4 - .22), Math.min(right.L, i * right.L / 4 + .22), L2 - .1, RF, .01, .24, white);
for (const { L, f } of [front, right, ...drum, ...rest]) {
  bar(b, f, -.02, L + .02, RF, TOP, -.25, .3, white); bar(b, f, -.03, L + .03, TOP, TOP + .1, -.32, .38, shade(white, .86));
  addQuad(b, f(L, RF, -.25), f(0, RF, -.25), f(0, TOP, -.25), f(L, TOP, -.25), shade(white, .72));
}
for (const { L, f } of [front, ...drum, right]) { bar(b, f, -.02, L + .02, L2 - .75, L2, 0, .42, red); bar(b, f, -.02, L + .02, L2 - .87, L2 - .75, 0, .46, white); }
const top = (pts, y, hex) => addQuad(b, ...pts.map(([x, z]) => [x, y, z]), hex);
top([[-18, FZ], [CX, FZ], [CX, -4.6], [-21, -4.6]], RF, 0x7c7d78); addTri(b, [-18, RF, FZ], [-21, RF, -4.6], [-21.4, RF, 6], 0x7c7d78); top([[-6.5, -4.6], [CX, -4.6], [CX, -13.4], [-6.5, -13.4]], RF, 0x787a75); top([[CX, CZ], [RX, CZ], [RX, -13.4], [CX, -13.4]], RF, 0x7a7c77);
for (let k = 0; k < N; k++) { const p = arcAt(k, R), q = arcAt(k + 1, R); addTri(b, [CX, RF, CZ], [p[0], RF, p[1]], [q[0], RF, q[1]], 0x7b7c78); }

// Ground floor, front: glass bays between granite piers.
const X1 = 3.6, U1 = X1 + 18, Z1 = .4, gf = 4, GW = U1 / gf;
for (const w of rest) { tiles(w.f, 0, w.L, G - 1.5, G + 1.4, base, 3.4, 1.45); tiles(w.f, 0, w.L, G + 1.4, L2, tile, 2.6, .97); }
panel(b, front.f, 0, U1, 0, L2, -.35, dark); tiles(front.f, 0, U1, 0, F, base, 1.2, .56);
for (let i = 0; i < gf; i++) {
  const u = i * GW, c = u + GW / 2, f = front.f;
  addQuad(b, f(u, F, 0), f(u + GW, F, 0), f(u + GW, F, -.35), f(u, F, -.35), granite);
  if (i === 0) { // parcel counter with its own shutter bay
    bar(b, f, u + .5, u + GW - .5, F, F + 2.98, -.34, -.24, frame); for (let k = 0; k < 7; k++) bar(b, f, u + .62, u + GW - .62, F + 1.05 + k * .24, F + 1.24 + k * .24, -.24, -.18, 0x8a8c88);
    panel(b, f, u + .62, u + GW - .62, F + .05, F + .98, -.22, 0x7b8f96, GLOW);
  } else curtainWall(b, f, u + .4, u + GW - .4, F + .02, F + 2.95, { cols: 4, rows: 1, glass, frame, lit: .7, d: -.3, bar: .06, depth: .1 });
  if (i) bar(b, f, u + .4, u + GW - .4, F + 2.2, F + 2.27, -.3, -.2, frame);
  bar(b, f, u + .2, u + GW - .2, F + 2.95, L2 - .87, -.3, .02, shade(base, .8));
  signText(b, f, ['소포', '우편', '예금', '보험'][i], c, F + 3.08, .42, { d: .04, hex: 0xefe8d6, bucket: GLOW, gap: .5 });
  for (const p of [u, u + GW]) if (p === u || i === gf - 1) { bar(b, f, p - .32, p + .32, G + .02, L2 - .87, -.32, .14, granite); for (let y = G + .6; y < L2 - 1; y += .75) panel(b, f, p - .32, p + .32, y, y + .015, .144, dark); }
}
// Right side: glazing with the 24 hour cash corner and a flank wall.
{ const f = right.f, a = CZ - Z1; tiles(f, a, right.L, 0, F, base, 1.2, .56); panel(b, f, a, right.L, F, L2, -.3, dark);
  const w = (right.L - a) / 3; for (let i = 0; i < 3; i++) { const u = a + i * w; if (i < 2) curtainWall(b, f, u + .4, u + w - .4, F + .02, F + 2.95, { cols: 3, rows: 1, glass, frame, lit: .7, d: -.25, bar: .06, depth: .1 }); else tiles(f, u + .3, u + w, F, F + 2.95, tile, 1.2, .74, -.02);
    bar(b, f, u + .2, u + w - .1, F + 2.95, L2 - .87, -.3, .02, shade(base, .8)); bar(b, f, u - .3, u + .3, G + .02, L2 - .87, -.3, .14, granite);
    if (i < 2) signText(b, f, ['현금', '우편함'][i], u + w / 2, F + 3.08, .42, { d: .04, hex: 0xefe8d6, bucket: GLOW, gap: .5 }); } }

// The open corner: broad granite steps turning with the street, lobby behind.
const inset = d => [[X1, FZ - d], ...Array.from({ length: N + 1 }, (_, k) => arcAt(k, R - d)), [RX - d, Z1]];
const S = 5, TR = .42;
for (let k = 0; k < S; k++) {
  const P = inset(k * TR), Q = inset((k + 1) * TR), y0 = k ? G + k * .15 : 0, y1 = G + (k + 1) * .15;
  for (let i = 0; i + 1 < P.length; i++) { const v = (p, y) => [p[0], y, p[1]], tone = .93 + (i * 7 + k * 3) % 5 * .035; addQuad(b, v(P[i], y0), v(P[i + 1], y0), v(P[i + 1], y1), v(P[i], y1), shade(granite, tone * .9)); addQuad(b, v(P[i], y1), v(P[i + 1], y1), v(Q[i + 1], y1), v(Q[i], y1), shade(granite, tone * 1.06)); }
}
{ const P = inset(S * TR), y = F + .001; for (let i = 0; i + 1 < P.length; i++) addTri(b, [X1, y, Z1], [P[i][0], y, P[i][1]], [P[i + 1][0], y, P[i + 1][1]], shade(granite, .96 + i % 2 * .05)); }
{ const back = wall([X1, Z1], [RX, Z1]), side = wall([X1, FZ], [X1, Z1]);
  // side is seen from +x: run the frame the other way round
  const sf = wall([X1, Z1], [X1, FZ]); const g = (u, y, d = 0) => { const p = sf.f(sf.L - u, y, 0); return [p[0] + d, p[1], p[2]]; };
  curtainWall(b, back.f, 0, back.L, F, F + 3.5, { cols: 8, rows: 1, glass, frame, lit: .8, d: 0, bar: .07, depth: .1 }); tiles(back.f, 0, back.L, F + 3.5, L2 - .8, tile, 1.4, .5);
  curtainWall(b, g, .45, side.L, F, F + 3.5, { cols: 6, rows: 1, glass, frame, lit: .75, d: 0, bar: .07, depth: .1 }); tiles(g, 0, side.L, F + 3.5, L2 - .8, tile, 1.4, .5);
  const c = back.L / 2 + .4; bar(b, back.f, c - 1.9, c + 1.9, F, F + 2.75, .1, .5, frame); bar(b, back.f, c - 2.1, c + 2.1, F + 2.75, F + 2.95, .1, 1.3, white);
  for (let k = 0; k < 4; k++) { const u = c - 1.8 + k * .9; panel(b, back.f, u + .04, u + .86, F + .06, F + 2.35, .51, 0x86989c, GLOW); panel(b, back.f, u + .04, u + .86, F + 1, F + 1.08, .516, red); bar(b, back.f, u + (k % 2 ? .1 : .74), u + (k % 2 ? .16 : .8), F + .8, F + 1.5, .51, .6, white); }
  signText(b, back.f, '우체국', c, F + 3.03, .4, { d: .16, hex: 0xefe8d6, bucket: GLOW, gap: .4 });
  // Soffit with round lamps, three columns.
  const P = inset(.02), y = L2 - .8; for (let i = 0; i + 1 < P.length; i++) addTri(b, [X1, y, Z1], [P[i + 1][0], y, P[i + 1][1]], [P[i][0], y, P[i][1]], 0xaaa598);
  for (const [x, z] of [[6, 6], [9.4, 6], [11.4, 3.4], [6.4, 3]]) addPolyFrustum(b, { cx: x, cz: z, y0: y - .05, y1: y + .02, r0: .24, r1: .24, sides: 8, hex: 0xffe9c6, bucket: GLOW, capBot: true, capTop: false });
  for (const [x, z] of [[5.2, FZ - .55], [arcAt(N / 2, R - .55)[0], arcAt(N / 2, R - .55)[1]], [RX - .55, 1.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: y, r0: .3, r1: .3, sides: 14, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + 1, r0: .33, r1: .33, sides: 14, hex: base }); }
  // Railings that split the steps, and the red street letter box.
  for (const k of [2.5, 7.5]) { const q = d => { const p = arcAt(k, R - d); return p; }, a = q(.15), c2 = q(S * TR + .1); handrail(b, [[c2[0], F, c2[1]], [a[0], G + .15, a[1]]], { h: .9, rails: 2, step: 3, r: .028 }); }
  for (const x of [8, 9.1]) { addBox(b, x - .36, x + .36, F + .3, F + 1.5, Z1 + 1.2, Z1 + 1.7, red); addBox(b, x - .4, x + .4, F + 1.5, F + 1.58, Z1 + 1.15, Z1 + 1.75, shade(red, .7)); addBox(b, x - .28, x + .28, F, F + .3, Z1 + 1.25, Z1 + 1.65, dark); addBox(b, x - .25, x + .25, F + 1.2, F + 1.26, Z1 + 1.7, Z1 + 1.72, dark); addBox(b, x - .2, x + .2, F + .75, F + 1.02, Z1 + 1.7, Z1 + 1.715, 0xd8d0bb); }
}

// Names: over the front, round the corner, a blade sign on the front edge.
{ const f = front.f; signText(b, f, '광주충장로우체국', front.L - 9.4, L2 - .66, .56, { d: .44, hex: 0xf1ead9, bucket: GLOW, gap: .32 }); signText(b, right.f, '광주충장로우체국', 9.4, L2 - .66, .56, { d: .44, hex: 0xf1ead9, bucket: GLOW, gap: .5 });
  const g = (u, y, d) => { const t = (u + R * Math.PI / 4) / R; return [CX + (R + d) * Math.sin(t), y, CZ + (R + d) * Math.cos(t)]; };
  signText(b, g, '우체국', 0, L2 + 2 * H + 3.72, .8, { d: .33, hex: 0xa33a2a, gap: .7 });
  signText(b, g, '우체국', 0, L2 - .67, .56, { d: .44, hex: 0xf1ead9, bucket: GLOW, gap: .7 });
  const x = -17.4, y0 = L2 + .8; addBox(b, x - .14, x + .14, y0, y0 + 5.6, FZ + .3, FZ + 1.35, red); for (const y of [y0 + .6, y0 + 5]) addBox(b, x - .05, x + .05, y, y + .1, FZ, FZ + .3, frame);
  for (const s of BOTH) [...'우체국'].forEach((c, i) => signText(b, (u, y, d) => [x + s * d, y, FZ + .825 - s * u], c, 0, y0 + 3.9 - i * 1.65, 1, { d: .15, hex: 0xf1ead9, bucket: GLOW })); }

// The "Udabang" marker stone on the pavement of the crossing.
{ const c = Math.SQRT1_2, o = [13.55, 8.55], g = (u, y, d) => [o[0] + (u + d) * c, y, o[1] + (d - u) * c]; bar(b, g, -.62, .62, G - .3, G + .14, -.3, .3, granite); bar(b, g, -.5, .5, G + .14, G + .82, -.16, .14, 0x6d6c68); addQuad(b, g(.5, G + .14, -.16), g(-.5, G + .14, -.16), g(-.5, G + .82, -.16), g(.5, G + .82, -.16), 0x62615d); signText(b, g, '우다방', 0, G + .36, .27, { d: .15, hex: 0xdcd6c6, gap: .2 }); }

// Roof: stair head, plant, tank and a mast; pipes and units on the yard side.
addBox(b, -5.6, 1.6, RF, RF + 2.7, -11.6, -6.2, shade(tile, .95)); addBox(b, -5.8, 1.8, RF + 2.7, RF + 2.88, -11.8, -6, white); addBox(b, -2.9, -1.9, RF, RF + 2.05, -6.22, -6.16, frame);
for (const x of [-14, -10.6, 6]) { addBox(b, x - 1.3, x + 1.3, RF + .15, RF + 1.5, -1.6, .4, 0x8d9190); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * .62, cz: -.6, y0: RF + 1.5, y1: RF + 1.62, r0: .5, r1: .5, sides: 10, hex: frame }); for (let k = 0; k < 4; k++) addBox(b, x - 1.32, x + 1.32, RF + .35 + k * .26, RF + .47 + k * .26, .4, .43, frame); }
addPolyFrustum(b, { cx: 4.8, cz: -9.4, y0: RF, y1: RF + 1.7, r0: 1.1, r1: 1.1, sides: 12, hex: 0x8a958f });
{ const f = rest[2].f; for (let i = 0; i < 4; i++) { bar(b, f, 1.4 + i * 3.4, 2.5 + i * 3.4, G + 2.9, G + 3.7, 0, .45, 0xb0b0a8); panel(b, f, 1.5 + i * 3.4, 2.2 + i * 3.4, G + 3, G + 3.6, .46, frame); } bar(b, f, 6.4, 7.5, G - .1, G + 2.1, .01, .1, frame); for (const u of [.4, 14]) bar(b, f, u - .06, u + .06, G, RF, 0, .13, 0x8a8c88); }

await finishModel(b, id, { fine: 1, quantum: .001 });
