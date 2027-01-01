// Gyeokpo Port, Buan: the fish market on the harbour. The port has been a
// national fishing port since 1986, with a fish market, a fisheries
// cooperative and a ferry terminal; listings name webfoot octopus, cuttlefish
// and blue crab, and visitors describe a raw fish centre full of stalls and
// tanks. The plan is the largest mapped quayside hall, 72.2 by 23 m, taken to
// be the market. Storeys, heights, roof, stalls, materials and yard are
// estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1986, [.64, .54, .38]), id = 'fport-buan-gyeokpo', rnd = (a, c) => a + (c - a) * b.rng();
const G = 4, F = G + .18, U = 36.1, V = 11.5, N = 13, W = 2 * U / N, L2 = F + 4.3, EAVE = F + 8, RIDGE = F + 10.7;
const white = 0xb6b7b1, grey = 0x868b8b, dark = 0x3a4145, frame = 0x59636a, glass = 0x47606b, stone = 0x877f73, blue = 0x35607c, roofC = 0x587083, tide = 0x7f9296;
const f = wallFrame('front', V), r = wallFrame('back', V), L = wallFrame('left', U), R = wallFrame('right', U);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const tone = [0x3b5d70, 0x82503f, 0x4a665a, 0x8c754a, 0x57526a, 0x74463f];
const trade = ['활어', '꽃게', '주꾸미', '조개', '갑오징어', '건어물', '입구', '젓갈', '백합', '전어', '새우', '바지락', '횟감'];
const eat = ['바지락죽', '회덮밥', '매운탕', '백합죽', '조개구이', '해물칼국수'];
function boards(g, u0, u1, y0, y1, d, hex, w = .62) { // ribbed metal sheet
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .82)); const n = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / n;
  for (let i = 0; i < n; i++) panel(b, g, u0 + i * a, u0 + (i + .72) * a, y0, y1, d + .035, jitter(b, hex, .03));
}

// Base, floor and the quay apron in front.
addBox(b, -U - .1, U + .1, 0, F, -V - .1, V + .1, stone);
addBox(b, -U - .6, U + .6, 0, G + .03, V, V + 3.56, 0x7a776f); paving(b, -U - .55, U + .55, V + .1, V + 3.4, G + .065, { size: 2.2, hex: 0x83817a, bed: false }); addBox(b, -U - .6, U + .6, 0, G + .1, V + 3.4, V + 3.6, 0x9d998f);
addBox(b, -U - .6, U + .6, 0, G + .04, -V - 2, -V, 0x7f7c75);

// Ground floor, harbour side: a stall front in each bay.
function shutter(g, u0, u1, y0, y1, d) { panel(b, g, u0, u1, y0, y1, d, 0x6f7a7d); for (let y = y0 + .1; y < y1 - .05; y += .21) addQuad(b, g(u0, y, d + .05), g(u1, y, d + .05), g(u1, y + .16, d + .012), g(u0, y + .16, d + .012), jitter(b, 0x8d979a, .05)); }
function tank(x, z, w, col) { // steel stand, glass front, water, lid lamp
  addBox(b, x - w / 2, x + w / 2, G + .06, G + .42, z - .38, z + .38, 0x6d7478); addBox(b, x - w / 2 - .03, x + w / 2 + .03, G + .42, G + .47, z - .41, z + .41, 0x9aa1a3);
  addBox(b, x - w / 2 + .02, x + w / 2 - .02, G + .47, G + 1.02, z - .36, z + .36, col ? 0x5f8f9c : 0x56818f, GLOW); for (const s of BOTH) for (const e of BOTH) addBox(b, x + s * (w / 2 - .02) - .025, x + s * (w / 2 - .02) + .025, G + .47, G + 1.1, z + e * .36 - .025, z + e * .36 + .025, 0x9aa1a3);
  addBox(b, x - w / 2, x + w / 2, G + 1.04, G + 1.1, z - .39, z + .39, 0x9aa1a3); addBox(b, x - w / 2 + .1, x + w / 2 - .1, G + 1.1, G + 1.13, z - .3, z + .3, 0x7fa0a8);
  for (let k = 0; k < 3; k++) { const u = x + rnd(-.3, .3) * w, y = G + rnd(.6, .9), l = .14; addTri(b, [u - l, y, z + .366], [u, y - .05, z + .366], [u, y + .05, z + .366], 0x4c4a41); addTri(b, [u, y - .05, z + .366], [u + l, y, z + .366], [u, y + .05, z + .366], 0x57544a); }
}
function crate(x, z, n, hex) { for (let k = 0; k < n; k++) { const y = G + .06 + k * .3; addBox(b, x - .3, x + .3, y, y + .28, z - .21, z + .21, jitter(b, hex, .08)); addBox(b, x - .32, x + .32, y + .23, y + .285, z - .23, z + .23, shade(hex, .8)); } }
function tub(x, z, q, hex) { addPolyFrustum(b, { cx: x, cz: z, y0: G + .06, y1: G + .42, r0: q * .82, r1: q, sides: 10, hex, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .3, y1: G + .36, r0: q * .9, r1: q * .9, sides: 10, hex: 0x5d7f88 }); }
for (let i = 0; i < N; i++) {
  const u0 = -U + i * W + (i === 7 ? 1.7 : 0), u1 = -U + (i + 1) * W - (i === 5 ? 1.7 : 0), c = (u0 + u1) / 2, t = tone[i % 6], mid = i === 6;
  if (!mid) {
    panel(b, f, u0, u1, F, L2, -.02, 0x5d5b55);
    if (i % 5 === 3) shutter(f, u0 + .35, u1 - .35, F, F + 3, .01);
    else { // lit stall behind half glazed doors
      const m = 4, w = (u1 - u0 - .7) / m; for (let k = 0; k < m; k++) { const a = u0 + .35 + k * w, on = b.rng() < .75; panel(b, f, a, a + w, F + .75, F + 3, .01, on ? shade(0x7a939a, .8 + b.rng() * .3) : 0x44575f, on ? GLOW : 0); panel(b, f, a, a + w, F, F + .75, .02, jitter(b, tide, .06)); bar(b, f, a - .035, a + .035, F, F + 3, .01, .1, 0x9aa1a3); }
      bar(b, f, u0 + .35, u1 - .35, F + .72, F + .78, .02, .1, 0x9aa1a3); bar(b, f, u0 + .35, u1 - .35, F + 2.3, F + 2.36, .02, .1, 0x9aa1a3); }
    bar(b, f, u0 + .2, u1 - .2, F + 3.3, F + 4.12, .02, .2, t); signText(b, f, trade[i], c, F + 3.45, .52, { d: .22, bucket: GLOW, gap: .4, hex: 0xeae3cf });
    // Awning of tarpaulin on folding arms, in broad stripes.
    const S = 8, w = (u1 - u0 - .3) / S; for (let k = 0; k < S; k++) { const a = u0 + .15 + k * w, hex = k % 2 ? 0xb3afa2 : t, P = (u, y, d) => f(u, y, d); addQuad(b, P(a, F + 2.72, 1.9), P(a + w, F + 2.72, 1.9), P(a + w, F + 3.24, .06), P(a, F + 3.24, .06), hex); addQuad(b, P(a, F + 3.2, .06), P(a + w, F + 3.2, .06), P(a + w, F + 2.68, 1.9), P(a, F + 2.68, 1.9), shade(hex, .6)); addQuad(b, P(a, F + 2.5, 1.905), P(a + w, F + 2.5, 1.905), P(a + w, F + 2.72, 1.9), P(a, F + 2.72, 1.9), shade(hex, .9)); }
    for (const s of BOTH) addStrut(b, f(c + s * ((u1 - u0) / 2 - .45), F + 2.3, .08), f(c + s * ((u1 - u0) / 2 - .45), F + 2.7, 1.8), .025, 0x9aa1a3);
    // Goods on the apron.
    if (i % 5 !== 3) { tank(c - 1.35, V + 1.15, 1.7, i % 2); if (i % 3 && i !== 7 && i !== 5) tank(c + .55, V + 1.15, 1.7, (i + 1) % 2); else { tub(c + .2, V + 1.1, .42, 0x8a4432); tub(c + 1.2, V + 1.2, .4, 0x8a4432); } crate(c + 2.05, V + 1.05, 1 + i % 4, i % 2 ? 0x37607a : 0x9c8a4a); if (i % 2) tub(c - .3, V + 2.1, .34, 0x35566b); }
    else { crate(c - 1.5, V + .8, 4, 0x37607a); crate(c - .8, V + .85, 3, 0x37607a); crate(c + 1.4, V + .8, 5, 0x8f8b7e); }
  }
  bar(b, f, u0 - .22, u0 + .22, F, L2, -.02, .24, white); bar(b, f, u0 - .24, u0 + .24, F, F + .9, 0, .27, stone);
  // Upper floor: restaurants, long windows toward the harbour.
  if (!mid) { boards(f, u0 + .16, u1 - .16, L2 + .2, L2 + .95, 0, white); curtainWall(b, f, u0 + .3, u1 - .3, L2 + .95, L2 + 2.75, { cols: 4, rows: 1, glass, frame, lit: .45, d: -.0, bar: .07, depth: .12 }); boards(f, u0 + .16, u1 - .16, L2 + 2.75, EAVE + .15, 0, white);
    if (i % 2) { const q = eat[(i - 1) / 2]; if (q) { bar(b, f, c - 2.1, c + 2.1, L2 + 2.86, L2 + 3.5, .04, .16, i % 4 === 1 ? 0x334a55 : 0x6b4434); signText(b, f, q, c, L2 + 2.97, .42, { d: .175, bucket: GLOW, gap: .25, hex: 0xeae3cf }); } } }
  bar(b, f, u0 - .16, u0 + .16, L2, EAVE + .15, 0, .2, white);
}
bar(b, f, U - .22, U + .1, F, EAVE + .1, -.02, .24, white); bar(b, f, -U, U, L2 - .12, L2 + .2, 0, .34, white); bar(b, f, -U, U, L2 - .02, L2 + .08, .34, .37, blue);

// Middle bay: open passage through a taller white portal with the name.
{
  const h = W / 2 + 1.1, T = F + 11.6, g = wallFrame('front', V + 1.2); for (const s of BOTH) { addBox(b, s * h - .5, s * h + .5, 0, T - 1.6, V - .4, V + 1.2, white); addBox(b, s * h - .54, s * h + .54, G, F + .8, V - .4, V + 1.24, stone); }
  // Curved crest, like a swell.
  const K = 20, top = u => T - .9 + .75 * Math.sin((u / h) * 1.5 + .5); for (let k = 0; k < K; k++) { const a = -h - .5 + k * (2 * h + 1) / K, c = a + (2 * h + 1) / K; addQuad(b, g(a, EAVE - 1.35, 0), g(c, EAVE - 1.35, 0), g(c, top(c), 0), g(a, top(a), 0), jitter(b, white, .025)); addQuad(b, g(a, top(a), .06), g(c, top(c), .06), g(c, top(c), -4), g(a, top(a), -4), blue); addQuad(b, g(a, top(a) - .28, .06), g(c, top(c) - .28, .06), g(c, top(c), .06), g(a, top(a), .06), blue); addQuad(b, g(c, EAVE + .3, -4), g(a, EAVE + .3, -4), g(a, top(a), -4), g(c, top(c), -4), shade(white, .85)); }
  for (const s of BOTH) { const e = s * (h + .5), y = top(e), q = [[e, EAVE - 1.6, V + 1.2], [e, EAVE - 1.6, V - 2.8], [e, y, V - 2.8], [e, y, V + 1.2]]; addQuad(b, ...(s > 0 ? q : q.reverse()), shade(white, .92)); }
  slab(-h, h, EAVE - 1.38, EAVE - 1.34, V - .4, V + 1.2, shade(white, .8));
  signText(b, g, '격포항', 0, EAVE + .95, 1.25, { d: .05, bucket: GLOW, gap: .4, w: .12, hex: 0x24506b }); signText(b, g, '수산시장', 0, EAVE - .85, 1.15, { d: .05, bucket: GLOW, gap: .22, w: .115, hex: 0x24506b });
  curtainWall(b, f, -h + .5, h - .5, L2 + .2, EAVE - 1.3, { cols: 5, rows: 1, glass, frame, lit: .6, d: .02, bar: .07, depth: .12 });
  panel(b, f, -h + .5, h - .5, F + 3.1, L2 - .1, .02, blue); signText(b, f, '활어 회센터', 0, F + 3.38, .55, { d: .04, bucket: GLOW, gap: .4, hex: 0xeae3cf });
  panel(b, f, -h + .5, h - .5, F, F + 3.1, -.0, 0x72888f, GLOW); for (let k = 0; k <= 4; k++) { const u = -h + .5 + k * (2 * h - 1) / 4; bar(b, f, u - .05, u + .05, F, F + 3.1, 0, .14, frame); } bar(b, f, -h + .5, h - .5, F + 2.35, F + 2.43, 0, .12, frame); for (const u of [-.14, .1]) bar(b, f, u, u + .04, F + .9, F + 1.5, .14, .2, 0xb4b7b2);
  addBox(b, -h + .5, h - .5, 0, F + .004, V, V + 1.5, 0x8f8b82);
}

// Town side: service doors, shutters, air units, upper windows.
for (let i = 0; i < N; i++) {
  const u0 = -U + i * W, u1 = u0 + W, c = (u0 + u1) / 2; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) if (i % 4 || j < 0) panel(b, r, u0 + k * W / 4 + .012, u0 + (k + 1) * W / 4 - .012, F + j * .5, F + (j + 1) * .5 - .02, .03, jitter(b, stone, .08));
  boards(r, u0, u1, i % 4 ? F + 1 : F + 3, L2, 0, tide); boards(r, u0, u1, L2, EAVE + .1, 0, white);
  if (i % 4 === 0) { shutter(r, u0 + .6, u1 - .6, F, F + 3, .02); for (const u of [u0, u1 - .6]) panel(b, r, u, u + .6, F, F + 3, .02, tide); bar(b, r, u0 + .4, u1 - .4, F + 3.02, F + 3.16, .02, .8, white); }
  else if (i % 4 === 2) { bar(b, r, c - .55, c + .55, F, F + 2.2, .03, .12, frame); panel(b, r, c - .46, c + .46, F + .04, F + 2.12, .13, 0x68767a); bar(b, r, c + .28, c + .32, F + .95, F + 1.2, .13, .2, 0xb4b7b2); bar(b, r, c - .9, c + .9, F + 2.4, F + 2.5, .03, .9, white); }
  else { bar(b, r, u0 + .8, u1 - .8, F + 1.9, F + 2.9, .03, .1, frame); panel(b, r, u0 + .9, u1 - .9, F + 2, F + 2.8, .11, 0x465c66); }
  curtainWall(b, r, u0 + .7, u1 - .7, L2 + 1.05, L2 + 2.6, { cols: 3, rows: 1, glass, frame, lit: .35, d: .04, bar: .06, depth: .1 });
  if (i % 3 === 1) for (const s of [0, 1.15]) { const u = u0 + .9 + s; bar(b, r, u, u + .95, L2 + .12, L2 + .85, .04, .42, 0xa5a8a4); const p = r(u + .47, L2 + .48, .43); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = a + Math.PI / 4; addTri(b, p, r(u + .47 - Math.cos(-a) * -.27, L2 + .48 + Math.sin(a) * .27, .43), r(u + .47 + Math.cos(q) * .27, L2 + .48 + Math.sin(q) * .27, .43), 0x3d4447); } }
  addStrut(b, r(u0 + .1, F, .12), r(u0 + .1, EAVE, .12), .06, grey);
}
// Ends: outside stair on one, name on the other.
for (const [g, k] of [[L, 0], [R, 1]]) {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 14; i++) panel(b, g, -V + i * V / 7 + .012, -V + (i + 1) * V / 7 - .012, F + j * .5, F + (j + 1) * .5 - .02, .03, jitter(b, stone, .08));
  boards(g, -V, V, F + 1, L2, 0, tide); boards(g, -V, V, L2, EAVE, 0, white);
  const n = 24; for (let i = 0; i < n; i++) { const a = -V + i * 2 * V / n, c = a + 2 * V / n, y = z => EAVE + (RIDGE - EAVE) * (1 - Math.abs(z) / V) - .05; addQuad(b, g(a, EAVE, 0), g(c, EAVE, 0), g(c, y(c), 0), g(a, y(a), 0), jitter(b, white, .04)); }
  for (const u of [-6.5, 0, 6.5]) curtainWall(b, g, u - 1.8, u + 1.8, L2 + 1.05, L2 + 2.6, { cols: 3, rows: 1, glass, frame, lit: .4, d: .04, bar: .06, depth: .1 });
  if (k) signText(b, g, '격포항 수산시장', 0, F + 2, 1.25, { d: .06, hex: 0x2c5670, gap: .3 });
  else { shutter(g, -8.5, -4, F, F + 3, .04); bar(b, g, -8.7, -3.8, F + 3, F + 3.15, .02, .8, white); }
  // Vent louvres in the gable.
  bar(b, g, -1.1, 1.1, EAVE + .7, EAVE + 1.7, .02, .08, frame); for (let j = 0; j < 6; j++) panel(b, g, -1, 1, EAVE + .78 + j * .15, EAVE + .87 + j * .15, .09, 0x8b9293);
}
{ // steel stair to the restaurants on the left end
  const x1 = -U - .08, x0 = x1 - 1.5, n = 22, z0 = 10.6, dz = .36; for (let i = 0; i < n; i++) slab(x0, x1, F + (i + 1) * (L2 - F) / n - .05, F + (i + 1) * (L2 - F) / n, z0 - (i + 1) * dz, z0 - i * dz + .03, 0x7d8587); const ze = z0 - n * dz; slab(x0, x1, L2 - .12, L2 + .01, ze - 2, ze, 0x7d8587);
  for (const x of [x0, x1 - .05]) addStrut(b, [x, F, z0], [x, L2 - .1, ze], .09, blue); handrail(b, [[x0, F + .1, z0], [x0, L2, ze], [x0, L2, ze - 2], [x1, L2, ze - 2]], { h: 1.05, step: 1.5, rails: 3 }); for (const z of [ze - .1, ze - 1.9]) addPolyFrustum(b, { cx: x0 + .1, cz: z, y0: 0, y1: L2 - .1, r0: .08, r1: .08, sides: 8, hex: blue });
  bar(b, L, ze - 1.5, ze - .4, L2, L2 + 2.15, .02, .1, frame); panel(b, L, ze - 1.4, ze - .5, L2 + .05, L2 + 2.05, .11, 0x86a0a8, GLOW);
  addBox(b, x0 - .2, x1, 0, G + .05, ze - 2.2, V + .02, 0x7f7c75);
}

// Low gable roof in blue-grey sheet, ridge monitor for ventilation.
const X = U + .9, E = V + 1.1, n = 48, slope = (RIDGE - EAVE) / V, ry = z => RIDGE - slope * Math.abs(z) + .06;
for (let i = 0; i < n; i++) { const a = -X + i * 2 * X / n, c = a + 2 * X / n, hex = jitter(b, roofC, .05); addQuad(b, [a, ry(E), E], [c, ry(E), E], [c, ry(0), 0], [a, ry(0), 0], hex); addQuad(b, [c, ry(E), -E], [a, ry(E), -E], [a, ry(0), 0], [c, ry(0), 0], hex); for (const s of BOTH) { const m = c - .08, q = [[m, ry(E), s * E], [m + .08, ry(E) + .06, s * E], [m + .08, ry(0) + .06, 0], [m, ry(0), 0]]; addQuad(b, ...(s > 0 ? q : q.reverse()), shade(roofC, .75)); } }
for (const s of BOTH) { slab(-X, X, ry(E) - .24, ry(E) + .05, s * E - .1, s * E + .1, white); for (const e of BOTH) { const x = s * X, q = [[x, ry(E) - .22, e * E], [x, ry(0) - .22, 0], [x, ry(0) + .08, 0], [x, ry(E) + .08, e * E]]; addQuad(b, ...(s * e > 0 ? q : q.reverse()), white); } addQuad(b, ...(s > 0 ? [[-X, ry(E) - .2, V - .1], [X, ry(E) - .2, V - .1], [X, ry(E) - .2, E], [-X, ry(E) - .2, E]] : [[-X, ry(E) - .2, -E], [X, ry(E) - .2, -E], [X, ry(E) - .2, -V + .1], [-X, ry(E) - .2, -V + .1]]), 0x8b8f8c); }
for (const [a, c] of [[-30, -8], [8, 30]]) { for (const s of BOTH) { const g = wallFrame(s > 0 ? 'front' : 'back', 1.2, (a + c) / 2), h = (c - a) / 2; panel(b, g, -h, h, RIDGE - .4, RIDGE + .75, 0, 0x4d565a); for (let j = 0; j < 4; j++) bar(b, g, -h, h, RIDGE + .02 + j * .19, RIDGE + .13 + j * .19, 0, .05, 0x8b9293); } for (const s of BOTH) { const x = s < 0 ? a : c, q = [[x, RIDGE - .4, 1.2], [x, RIDGE - .4, -1.2], [x, RIDGE + .75, -1.2], [x, RIDGE + .75, 1.2]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); } slab(a - .3, c + .3, RIDGE + .75, RIDGE + .87, -1.6, 1.6, roofC); }

// The ground falls 3 m to the left: coursed retaining face, rail, two stairs.
for (const [g, u0, u1] of [[wallFrame('front', V + 3.6), -U - .6, 9], [L, -V, V], [wallFrame('back', V + 2), 9, U + .6]]) { const m = Math.round((u1 - u0) / 1.4), a = (u1 - u0) / m; for (let j = 0; j < 5; j++) for (let i = 0; i < m; i++) panel(b, g, u0 + i * a + .015, u0 + (i + 1) * a - .015, 1.05 + j * .58, 1.61 + j * .58, .02, jitter(b, stone, .11)); panel(b, g, u0, u1, 1, G - .05, .008, shade(stone, .55)); }
for (const [x0, x1, n] of [[-32, -26.5, 15], [-4.5, 4.5, 5], [-18.5, -14, 12]]) { for (let k = 0; k < n; k++) addBox(b, x0, x1, 0, G + .08 - (k + 1) * .175, V + 3.6 + k * .31, V + 3.63 + (k + 1) * .31, shade(0x928e85, k % 2 ? 1.05 : .95)); if (n > 5) for (const x of [x0 + .06, x1 - .06]) handrail(b, [[x, G + .05, V + 3.6], [x, G - n * .175 + .1, V + 3.6 + n * .31]], { h: .95, rails: 2, step: 1.6 }); }
handrail(b, [[-U - .5, G + .1, V + 3.5], [-32, G + .1, V + 3.5]], { h: 1.05, step: 1.5 }); handrail(b, [[-26.5, G + .1, V + 3.5], [-18.5, G + .1, V + 3.5]], { h: 1.05, step: 2 }); handrail(b, [[-14, G + .1, V + 3.5], [-4.7, G + .1, V + 3.5]], { h: 1.05, step: 2 });

// Yard: lamp posts, coiled rope, net pile with floats, hand cart, bollards.
for (const x of [-27, -13.5, 13.5, 27]) { addPolyFrustum(b, { cx: x, cz: V + 3.1, y0: G, y1: G + 5.6, r0: .09, r1: .06, sides: 8, hex: grey }); addStrut(b, [x, G + 5.5, V + 3.1], [x, G + 5.75, V + 2], .05, grey); slab(x - .16, x + .16, G + 5.68, G + 5.8, V + 1.6, V + 2.1, grey); slab(x - .12, x + .12, G + 5.65, G + 5.69, V + 1.65, V + 2.05, 0xffeccb, GLOW); }
for (const [x, z, hex] of [[-32.5, 2.75, 0x3e6660], [16.6, 2.7, 0x37556a]]) { for (let k = 0; k < 3; k++) addPolyFrustum(b, { cx: x + k * .5 - .5, cz: V + z + (k % 2) * .2, y0: G + .05, y1: G + .5 + (k % 2) * .25, r0: .85, r1: .3, sides: 9, hex: jitter(b, hex, .1) }); for (let k = 0; k < 9; k++) { const a = k * .7, px = x + Math.cos(a) * .9, pz = V + z + Math.sin(a) * .45; addPolyFrustum(b, { cx: px, cz: pz, y0: G + .08, y1: G + .3, r0: .1, r1: .1, sides: 7, hex: k % 3 ? 0xa39c86 : 0x9a5a34 }); } }
for (const [x, z] of [[-6.6, 2.9], [23, 2.8]]) for (let k = 0; k < 3; k++) { addPolyFrustum(b, { cx: x, cz: V + z, y0: G + .06 + k * .11, y1: G + .16 + k * .11, r0: .5 - k * .04, r1: .5 - k * .04, sides: 12, hex: jitter(b, 0x8a7a58, .1) }); }
{ const x = 6.9, z = V + 2.7; slab(x - .7, x + .7, G + .34, G + .42, z - .4, z + .4, 0x37607a); for (const s of BOTH) for (const e of BOTH) addPolyFrustum(b, { cx: x + s * .55, cz: z + e * .3, y0: G + .06, y1: G + .34, r0: .1, r1: .1, sides: 8, hex: dark }); for (const e of BOTH) addStrut(b, [x + .68, G + .4, z + e * .32], [x + .85, G + 1.2, z + e * .32], .025, grey); addStrut(b, [x + .85, G + 1.2, z - .32], [x + .85, G + 1.2, z + .32], .025, grey); for (let k = 0; k < 2; k++) { const y = G + .42 + k * .3; addBox(b, x - .5, x + .2, y, y + .28, z - .3, z + .3, 0xa29a88); } }
await finishModel(b, id, { fine: 1, quantum: .002 });
