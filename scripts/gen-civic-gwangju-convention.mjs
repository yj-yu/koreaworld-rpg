// Gwangju convention centre, 30 Sangmunuri-ro (2005): exhibition hall behind a
// concourse lobby whose whole front is glass, four floors above ground, and a
// conference wing bent back along the road corner. Outline and the 31 m height
// follow the mapped building; the 108 x 84 m hall follows its published 9,072 m2.
// Roof profile, cladding, bay widths, terrace and steps are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2005, [.62, .54, .4]), id = 'civic-gwangju-convention';
const F = 5.2, X0 = -104, X1 = 63, ZF = 48, ZC = 28, ZB = -56, H4 = F + 19.6;   // floor (ground at the pivot is y = 3.8), front glass, concourse back
const white = 0xc4c7c6, metal = 0x9aa1a3, metalDark = 0x6b7478, frame = 0x5a646a, glass = 0x47626e, stone = 0x9d958a, stoneDark = 0x7a746b, roofC = 0x8d9598, concrete = 0x96938c;
const front = wallFrame('front', ZF), MID = (X0 + X1) / 2;
// Any wall from p to q, seen from outside with p on the left.
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L; return { L, f: (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d] }; };
const roofAt = x => F + 18.2 + 9.6 * (1 - ((x - MID) / 92) ** 2);
// Ribbed or cassette cladding.
function clad(f, u0, u1, y0, y1, hex, w, h, d = 0) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .55));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * a + .04, u0 + (i + 1) * a - .04, y0 + j * c + .035, y0 + (j + 1) * c - .035, d + .03, jitter(b, hex, .05));
}

// Plinth down to the lowest ground.
addBox(b, X0, X1, 0, F, ZB, ZF, stoneDark);
// Exhibition hall: ribbed metal box, shallow vault, arched trusses over it.
const EX0 = X0, EX1 = 4, HE = F + 16;
const vault = x => HE + 3.4 * (1 - ((x - (EX0 + EX1) / 2) / 54) ** 2);
const bk = wallFrame('back', -ZB);
clad(bk, -EX1, -EX0, F + 5.4, HE, metal, 9, 5.3); panel(b, bk, -EX1, -EX0, F, F + 5.4, .02, concrete);
clad(wallFrame('left', -X0), ZB, ZC, F + 5.4, HE, metal, 9, 5.3); clad(wallFrame('left', -X0), ZB, ZC, F, F + 5.4, stone, 7, 2.7);
for (let i = 0; i < 18; i++) {
  const a = EX0 + i * 6, c = a + 6;
  addQuad(b, [a, vault(a), ZC], [c, vault(c), ZC], [c, vault(c), ZB], [a, vault(a), ZB], shade(roofC, i % 2 ? .95 : 1.03));
  addQuad(b, [c, HE, ZB], [a, HE, ZB], [a, vault(a), ZB], [c, vault(c), ZB], metalDark);
}
for (let k = 0; k < 3; k++) { // trusses and roof lights
  const z = ZB + 12 + k * 28; let p = null;
  for (let i = 0; i <= 10; i++) { const x = EX0 + 3 + i * 10.2, y = vault(x) + .4 + 2.6 * (1 - ((i - 5) / 5) ** 2), q = [x, y, z]; if (p) { addStrut(b, p, q, .24, white); if (i % 2) addStrut(b, [x, vault(x) - .1, z], q, .12, white); } p = q; }
  if (k < 3) for (let i = 1; i < 6; i++) { const x = EX0 + 9 + (i - 1) * 21; addQuad(b, [x - 2.4, vault(x - 2.4) + .3, z + 11], [x + 2.4, vault(x + 2.4) + .3, z + 11], [x + 2.4, vault(x + 2.4) + .3, z + 6], [x - 2.4, vault(x - 2.4) + .3, z + 6], 0x7f979f); }
}
// Loading side: roller doors under a canopy.
for (let i = 0; i < 9; i++) {
  const u = -EX1 + 7 + i * 11.8;
  bar(b, bk, u - 2.9, u + 2.9, F, F + 4.7, .02, .2, metalDark); for (let k = 0; k < 3; k++) panel(b, bk, u - 2.6, u + 2.6, F + .1 + k * 1.47, F + 1.53 + k * 1.47, .22, shade(0x8f8e86, 1 - k % 2 * .06));
  for (const s of BOTH) panel(b, bk, u + s * 3.3 - .2, u + s * 3.3 + .2, F, F + 1.1, .05, 0xa3843e);
  signText(b, bk, String.fromCharCode(0xac00 + 588 * [0, 2, 3, 5, 6, 7, 9, 11, 12][i]), u, F + 7, 2.2, { d: .06, hex: 0xd9dcd9, gap: .2 });
}
bar(b, bk, -EX1, -EX0, F + 5.1, F + 5.4, 0, 3.6, white);

// Conference block behind the south half of the concourse, and the wing.
const slabTop = (pts, y, hex) => addQuad(b, ...pts.map(([x, z]) => [x, y, z]), hex);
slabTop([[EX1, ZC], [X1, ZC], [X1, 21], [EX1, 21]], H4, roofC); slabTop([[EX1, 21], [59.1, 21], [48.2, -32.4], [EX1, -32.4]], H4, roofC); slabTop([[EX1, -32.4], [48.2, -32.4], [37.1, -55.3], [EX1, ZB]], H4, roofC);
const A = [59.1, 21.6], B = [124.5, -22.7], C = [111.3, -74.1], D = [48.2, -32.4];
slabTop([A, B, C, D], H4, roofC);
const faces = [[[X1, ZC], A, 3], [A, B, 1], [B, C, 2], [C, D, 2], [D, [37.1, -55.3], 2], [[37.1, -55.3], [EX1, ZB], 2]];
for (const [p, q, kind] of faces) {
  const { L, f } = wall(p, q), n = Math.max(1, Math.round(L / 8.2)), w = L / n;
  panel(b, f, 0, L, 0, F, 0, stoneDark); bar(b, f, -.2, L + .2, H4 - .2, H4 + 1.1, -.5, .35, white);
  addQuad(b, f(L, H4, -.5), f(0, H4, -.5), f(0, H4 + 1.1, -.5), f(L, H4 + 1.1, -.5), shade(white, .7));
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const u = i * w, y = F + k * 4.9, open = kind < 3 && !(kind === 2 && i % 3 === 2);
    if (k === 0 && kind === 1) { curtainWall(b, f, u + .45, u + w - .45, y, y + 4, { cols: 3, rows: 2, glass, frame, lit: .55, d: .05, bar: .09, depth: .12 }); panel(b, f, u, u + w, y + 4, y + 4.9, .04, stoneDark); }
    else if (open) { panel(b, f, u, u + w, y, y + 1.3, .03, jitter(b, stone, .05)); curtainWall(b, f, u + .45, u + w - .45, y + 1.3, y + 4.1, { cols: kind === 2 ? 2 : 3, rows: 1, glass, frame, lit: .3, d: .02, bar: .09, depth: .14 }); panel(b, f, u, u + w, y + 4.1, y + 4.9, .03, jitter(b, stone, .05)); }
    else clad(f, u, u + w, y, y + 4.9, stone, 4.1, 4.9);
  }
  if (kind < 3) for (let i = 0; i <= n; i++) bar(b, f, i * w - .23, i * w + .23, F, H4 - .2, 0, .24, shade(stone, 1.12));
}

// Concourse: glass front and north end under the arched roof blade.
const COL = 38, w = (X1 - X0) / COL, ROW = [F, F + 3.6, F + 8.2, F + 12.8, F + 17.4, F + 22];
for (let i = 0; i < COL; i++) {
  const u = X0 + i * w, top = [roofAt(u) - .9, roofAt(u + w) - .9];
  for (let j = 0; j < 6; j++) {
    const lo = ROW[j], hi = ROW[j + 1] ?? 99; if (lo >= Math.min(...top)) break;
    const a = Math.min(hi, top[0]), c = Math.min(hi, top[1]), on = b.rng() < (j ? .3 : .75);
    addQuad(b, front(u, lo), front(u + w, lo), front(u + w, c), front(u, a), on ? shade(0x718f9a, .85 + b.rng() * .35) : jitter(b, glass, .2), on ? GLOW : 0);
  }
  bar(b, front, u - .06, u + .06, F, top[0], 0, i % 4 ? .16 : .42, i % 4 ? frame : white);
}
for (let j = 1; j < 6; j++) { const y = ROW[j], r = 92 * Math.sqrt(Math.max(0, 1 - (y + .9 - F - 18.2) / 9.6)); const a = Math.max(X0, MID - r), c = Math.min(X1, MID + r); bar(b, front, a, c, y - .09, y + .09, 0, .2, frame); }
bar(b, front, X0, X1, ROW[1] - .3, ROW[1] + .35, 0, .5, white);
{ // North end wall of glass, south return above the conference roof.
  const g = wall([X0, ZC], [X0, ZF]), e = wall([X1, ZF], [X1, ZC]);
  curtainWall(b, g.f, 0, g.L, F, roofAt(X0) - .9, { cols: 6, rows: 4, glass, frame, lit: .3, bar: .12, depth: .16 });
  curtainWall(b, e.f, 0, e.L, F, roofAt(X1) - .9, { cols: 6, rows: 4, glass, frame, lit: .3, bar: .12, depth: .16 });
}
const ZO = ZF + 6.5, ZR = ZC - 1, N = 26;
for (let i = 0; i < N; i++) {
  const a = X0 - 5 + i * (X1 - X0 + 10) / N, c = a + (X1 - X0 + 10) / N, ya = roofAt(a), yc = roofAt(c), t = .75;
  const P = (x, y, z, k) => [x, y + k, z];
  addQuad(b, P(a, ya, ZO, .9), P(c, yc, ZO, .9), P(c, yc, ZF - 6, .5), P(a, ya, ZF - 6, .5), shade(white, i % 2 ? .9 : .97)); addQuad(b, P(a, ya, ZF - 6, .5), P(c, yc, ZF - 6, .5), P(c, yc, ZR, -1.4), P(a, ya, ZR, -1.4), shade(white, i % 2 ? .88 : .95));
  addQuad(b, P(a, ya, ZO, .9 - t), P(c, yc, ZO, .9 - t), P(c, yc, ZO, .9), P(a, ya, ZO, .9), white);
  addQuad(b, P(a, ya, ZF - .1, -.95), P(c, yc, ZF - .1, -.95), P(c, yc, ZO, .15), P(a, ya, ZO, .15), 0xb4ac9c);
  addQuad(b, [c, H4 - 9, ZR], [a, H4 - 9, ZR], P(a, ya, ZR, -1.4), P(c, yc, ZR, -1.4), metal);
  if (i % 2 && i > 1 && i < N - 2) addQuad(b, P(a, ya, ZF + 2.6, -.5), P(c, yc, ZF + 2.6, -.5), P(c, yc, ZF + 3, -.43), P(a, ya, ZF + 3, -.43), 0xffe9c6, GLOW);
}
for (const x of [X0 - 5, X1 + 5]) { const y = roofAt(x), q = [[x, y - .95, ZR], [x, y - .95, ZF], [x, y + .15, ZO], [x, y + .9, ZO], [x, y + .5, ZF - 6], [x, y - 1.4, ZR]], hex = shade(white, .85); if (x > 0) q.reverse(); addQuad(b, q[0], q[1], q[4], q[5], hex); addQuad(b, q[1], q[2], q[3], q[4], hex); }
// Raking steel columns carry the blade.
for (let i = 0; i <= 11; i++) {
  const x = X0 + 5 + i * (X1 - X0 - 10) / 11;
  addPolyFrustum(b, { cx: x, cz: ZF + 3.4, y0: F, y1: F + .5, r0: .75, r1: .6, sides: 8, hex: stone });
  for (const s of BOTH) addStrut(b, [x, F + .4, ZF + 3.4], [x + s * 3.4, roofAt(x + s * 3.4) - .3, ZF + 4.4], .27, white);
}
// Entrances: three projecting lobbies with leaf doors under flat canopies.
for (const x of [-72, MID, 32]) {
  addBox(b, x - 5.2, x + 5.2, F, F + 3.5, ZF, ZF + 2.4, frame); addBox(b, x - 6.6, x + 6.6, F + 3.5, F + 3.85, ZF, ZF + 5.4, white, 0, { bottom: true });
  for (let k = 0; k < 6; k++) { const u = x - 5 + k * 1.67; panel(b, front, u + .06, u + 1.61, F + .06, F + 2.6, 2.42, shade(0x8aa0a6, .9 + k % 3 * .08), GLOW); panel(b, front, u + .06, u + 1.61, F + 2.68, F + 3.4, 2.42, glass); bar(b, front, u + (k % 2 ? .2 : 1.4), u + (k % 2 ? .26 : 1.46), F + .8, F + 1.7, 2.42, 2.52, white); }
  for (const s of BOTH) addBox(b, x + s * 3.2 - .8, x + s * 3.2 + .8, F + 3.46, F + 3.5, ZF + 3.6, ZF + 3.9, 0xffe9c6, GLOW, { bottom: true });
}
signText(b, front, '전시장', -72, F + 4.15, 1.15, { d: .56, hex: 0xefe9da, bucket: GLOW, gap: .3 }); signText(b, front, '회의실', 32, F + 4.15, 1.15, { d: .56, hex: 0xefe9da, bucket: GLOW, gap: .3 });
// Name: letters on a rail across the middle of the glass.
bar(b, front, MID - 21, MID + 21, F + 12.45, F + 12.75, .2, .7, white);
signText(b, front, '광주 컨벤션센터', MID, F + 13, 3.6, { d: .72, hex: 0xf0ead9, bucket: GLOW, gap: .3, w: .12 });
// Event banners on steel frames, plain trade words.
for (const [x, t, hex] of [[-46, '전시', 0x3f6272], [6, '공연', 0x7a4a38]]) { bar(b, front, x - 3, x + 3, F + 5, F + 15.5, .45, .6, hex); signText(b, front, t[0], x, F + 10.6, 3.4, { d: .63, hex: 0xe6e0d0 }); signText(b, front, t[1], x, F + 6.6, 3.4, { d: .63, hex: 0xe6e0d0 }); }

// Terrace, wide steps down to the pavement, planters, lamps.
const ZT = ZF + 13, ST = 12, TX = [-96, 60];
addBox(b, X0 - 4, X1, 0, F - .03, ZF, ZT, stoneDark); paving(b, X0 - 3.9, X1 - .1, ZF + .1, ZT - .5, F, { size: 9, hex: 0x8f8c85, bed: false });
addBox(b, X0 - 4, X1, F - .3, F + .015, ZT - .5, ZT + .05, 0xaaa59b);
for (let k = 0; k < ST; k++) for (const [a, c] of [[-84, -60], [-34, -7], [20, 44]]) addBox(b, a, c, k === ST - 1 ? 0 : F - (k + 2) * .165 - .02, F - (k + 1) * .165, ZT + k * .36, ZT + (k + 1) * .36 + .02, shade(0x97938b, k % 2 ? 1.06 : .95));
const tf = wallFrame('front', ZT); for (const [a, c] of [[X0 - 4, -84], [-60, -34], [-7, 20], [44, X1]]) { clad(tf, a, c, 2.4, F - .3, stone, 5, 2.5); handrail(b, [[a + .1, F, ZT - .2], [c - .1, F, ZT - .2]], { h: 1.1, rails: 2, step: 4 }); }
for (const x of [-84, -60, -34, -20.5, -7, 20, 44]) handrail(b, [[x, F, ZT], [x, F - 1.98, ZT + 4.3]], { h: .95, rails: 2, step: 4.8 });
for (const x of [-94, -52, -42, 2, 13, 52]) { addBox(b, x - 3.4, x + 3.4, F, F + .55, ZT - 3.2, ZT - 1.4, stone); addBox(b, x - 3.4, x + 3.4, F + .42, F + .5, ZT - 3.8, ZT - 3.2, 0x7a5c42); for (let k = 0; k < 3; k++) addBox(b, x - 3.2 + k * 2.13, x - 1.07 + k * 2.13, F + .5, F + 1.1 + b.rng() * .12, ZT - 3, ZT - 1.6, jitter(b, 0x47513a, .2)); }
for (const x of [-88, -56, -11, 16]) { addPolyFrustum(b, { cx: x, cz: ZT - .9, y0: F, y1: F + 5, r0: .1, r1: .07, sides: 6, hex: frame }); addBox(b, x - .7, x + .7, F + 5, F + 5.12, ZT - 1.05, ZT - .75, frame); addBox(b, x - .6, x + .6, F + 4.94, F + 5, ZT - 1, ZT - .8, 0xffe9c6, GLOW, { bottom: true }); }
// Roof plant on the conference block and wing.
for (const [x, z, a, c, h] of [[24, 6, 9, 5, 2.6], [32, -24, 7, 6, 2.2], [76, -14, 8, 4, 2.4], [98, -36, 6, 5, 2.4]]) { addBox(b, x - a, x + a, H4, H4 + h, z - c, z + c, metal); for (let k = 0; k < 2; k++) addBox(b, x - a - .08, x + a + .08, H4 + .5 + k * h * .42, H4 + .75 + k * h * .42, z - c - .08, z + c + .08, metalDark); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * a * .45, cz: z, y0: H4 + h, y1: H4 + h + .35, r0: 1.5, r1: 1.5, sides: 10, hex: metalDark }); }
await finishModel(b, id, { fine: 1, quantum: .004 });
