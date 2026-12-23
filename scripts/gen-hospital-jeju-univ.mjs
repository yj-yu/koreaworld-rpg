// Jeju National University Hospital, Ara-dong, Jeju, 2009. The designer's page
// (samoo.com/kr/project/9) gives five storeys over three basements, an entrance
// at the first basement level because the site falls towards the sea, a long
// clinic mass, an inner street running north to south, a three-storey lobby and
// a garden between the wards. The outline is the building record in
// public/korea at 33.4671 N, 126.5453 E. How the volumes divide that outline,
// the cladding, windows, storey heights and roof plant are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2009, [.6, .54, .4]), id = 'hospital-jeju-univ';
const wall = 0xbdbbb2, wallD = 0x9c9b94, basalt = 0x595a5b, basaltD = 0x444546, white = 0xcac9c2, glass = 0x41596a, frame = 0x525b60, sash = 0x4b5a62, roof = 0x777871, blind = 0xb0ada2, wood = 0x8a6a4c, sea = 0x3a6b7c;
const Y0 = 9.5, B1 = 5.3, F = 4.4, L1 = B1 + 4.5, L2 = L1 + F, P = L2 + F, FW = 4.1, T = P + 3 * FW, A = P + F;   // pivot ground, floors, podium roof, ward roof, clinic roof

const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const warm = () => shade(0xc4b691, .8 + b.rng() * .3);
// Ribbon windows behind spandrels. Small panes stand in front of one sash panel, which is all that remains far away.
function ribbon(f, u0, u1, y0, n, fh, { bay = 2.05, group = 6, lit = .13, sill = .95, head = fh - 1.15, hex = wall, end = .7, pier = .45 } = {}) {
  const rec = .32, a = u0 + end, c = u1 - end, bays = Math.max(1, Math.round((c - a) / bay)), w = (c - a) / bays, top = y0 + n * fh;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh, s = y + sill, h = y + head, lo = j ? y - fh + head : y;
    for (let i = 0; i < bays; i++) {
      const on = b.rng() < lit, p = a + i * w, drop = b.rng() < .4 ? s + (h - s) * (.42 + b.rng() * .1) : 0, k = drop || (s + h) / 2, g = on ? warm() : jitter(b, glass, .22);
      panel(b, f, p + .045, p + w - .045, s, k - .03, -rec, g, on ? GLOW : 0); panel(b, f, p + .045, p + w - .045, k + .03, h, -rec, drop ? jitter(b, blind, .1) : g, on ? GLOW : 0);
    }
    panel(b, f, a, c, s, h, -rec - .07, sash);
    bar(b, f, a, c, lo, s, -rec, 0, jitter(b, hex, .025)); bar(b, f, a + .02, c - .02, s - .09, s + .016, -rec, .09, white);
    panel(b, f, a, c, lo + (s - lo) * .5, lo + (s - lo) * .5 + .04, .02, wallD);
  }
  bar(b, f, a, c, top - fh + head, top, -rec, 0, hex);
  for (let i = group; i < bays - 1; i += group) bar(b, f, a + i * w - pier / 2, a + i * w + pier / 2, y0, top, -rec, .08, shade(hex, .93));
  for (const [p, q] of [[u0, a], [c, u1]]) bar(b, f, p, q, y0, top, -rec, .08, shade(hex, 1.02));
}
// Rough basalt courses for the parts that stand in the slope.
function stone(f, l, y0, y1, d = .16) {
  bar(b, f, -.05, l + .05, y0, y1, -.4, d, basalt);
  for (let y = y1 - .55, k = 0; y > Math.max(y0, y1 - 4) + .3; y -= .55, k++) { panel(b, f, 0, l, y, y + .035, d + .02, basaltD); for (let u = .7 + (k % 2) * .8; u < l - .4; u += 3.2) panel(b, f, u, Math.min(l, u + 1.45), y + .06, y + .52, d + .02, jitter(b, 0x5f6061, .16)); }
}
function cap(f, l, y, { h = 1.1, out = .12, hex = wall } = {}) { const e = .12; bar(b, f, -e, l + e, y - .03, y + h, -.3, .12, hex); addQuad(b, f(l, y, -.3), f(0, y, -.3), f(0, y + h, -.3), f(l, y + h, -.3), hex); bar(b, f, -e, l + e, y + h, y + h + .16, -.4, .12 + out, white); addQuad(b, f(l, y + h, -.4), f(0, y + h, -.4), f(0, y + h + .16, -.4), f(l, y + h + .16, -.4), white); }
function deck(pts, y, hex) { for (const t of ShapeUtils.triangulateShape(pts.map(p => new Vector2(...p)), [])) { const q = t.map(i => pts[i]), up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0; addTri(b, ...(up ? q : q.reverse()).map(([x, z]) => [x, y, z]), hex); } }
const flat = (x0, x1, z0, z1, y, hex, k = 0) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, k);

// Mapped outline. Walls run round it with the outside where run() points d.
const N0 = [-35, 62], N1 = [34.7, 60.1], TIP = [48.2, 111.1], TIP2 = [54, 99], AW = [61.7, 32.8], W0 = [42.1, 30.3], W1 = [54.6, 6.5], W2 = [55.8, -12.2], W3 = [45.1, -52.8], S0 = [29, -86.8], S1 = [-1.3, -77.7], S2 = [1.4, -51.9], SB = [.66, -59], E1 = [-6.9, -56.3], E0 = [-42.2, 44.9], EN = [-19.3, 48.4];
const wing = (p, q, from, floors, wards, o = {}) => { const [l, f] = run(...p, ...q); stone(f, l, 0, from); if (floors) ribbon(f, 0, l, from, floors, F, o); if (wards) { bar(b, f, 0, l, P - .12, P + .3, 0, .2, white); ribbon(f, 0, l, P, 3, FW, o); cap(f, l, T, { out: .75 }); } else cap(f, l, from + floors * F); };
// West wards follow the bent outer edge, the east wards the straight one; both rise three floors over the podium.
wing(W0, W1, L1, 2, true); wing(W1, W2, L1, 2, true); wing(W2, W3, L1, 2, true); wing(W3, S0, P, 0, true); wing(S0, S1, P, 0, true); wing(S1, SB, P, 0, true);   // the hill covers the lower floors on the south side wing(SB, S2, L2, 1, false);
{ // East front: the wards start 6 m behind the north corner of the podium.
  const [l, f] = run(...E1, ...E0), m = l - 6; stone(f, l, 0, L1); ribbon(f, 0, l, L1, 2, F); cap((u, y, d) => f(u + m, y, d), 6, P); bar(b, f, 0, m, P - .12, P + .3, 0, .2, white); ribbon(f, 0, m, P, 3, FW); cap(f, m, T, { out: .75 }); }
wing(E0, EN, L1, 2, false); wing(EN, N0, L1, 2, false); { const [l, f] = run(...S2, ...E1); stone(f, l, 0, L1); ribbon(f, 0, l, L1, 2, F); cap(f, l, P); }
const tE = [(E1[0] - E0[0]) / 107.18, (E1[1] - E0[1]) / 107.18], nE = [-tE[1], tE[0]], onE = (s, d) => [E0[0] + tE[0] * s + nE[0] * d, E0[1] + tE[1] * s + nE[1] * d];
const EP = [onE(6, 0), onE(107.18, 0), onE(107.18, 17), onE(6, 17)], WI = [SB, [24, -63.5], [29, -48], [38.6, -11], [37.6, 2.5], [26.5, 23]];
const up = (p, q, o = {}, blank = false) => { const [l, f] = run(...p, ...q); if (blank) { stone(f, l, P, T, .1); const m = l / 2; bar(b, f, m - 1.7, m + 1.7, P + .5, T - .4, .1, .2, frame); for (let k = 0; k < 3; k++) for (const s of BOTH) panel(b, f, m + (s < 0 ? -1.55 : .06), m + (s < 0 ? -.06 : 1.55), P + .7 + k * FW, P + 4.2 + k * FW, .22, k === 1 ? warm() : jitter(b, glass, .2), k === 1 ? GLOW : 0); cap(f, l, T, { out: .75, hex: basalt }); } else { ribbon(f, 0, l, P, 3, FW, o); cap(f, l, T, { out: .3 }); } };
up(EP[0], EP[3], {}, true); up(EP[2], EP[1], {}, true); up(EP[3], EP[2]);                       // ends of the east wards and their garden side
up(WI[5], W0, {}, true); for (let i = 0; i < 5; i++) up(WI[i], WI[i + 1]);
deck([W0, W1, W2, W3, S0, S1, ...WI], T, roof); deck(EP, T, roof);
for (const w of [[-1.2, -59.5, -1.2, -53.5], [4.8, -52, 4.8, -60]]) { const [l, f] = run(...w); for (let k = 0; k < 3; k++) { panel(b, f, 0, l, P + k * FW + .6, P + k * FW + 3.2, -.05, glass); panel(b, f, l / 2 - .04, l / 2 + .04, P + k * FW + .6, P + k * FW + 3.2, 0, frame); bar(b, f, 0, l, P + k * FW + 3.2, P + (k + 1) * FW + .6, -.1, .1, white); } }
addBox(b, -1.3, 4.9, T + .4, T + .7, -60, -52, white);   // bridge between the wards

// Clinic wing: a long mass that narrows to the north, one floor over the podium.
wing(TIP, TIP2, B1, 4, false, { lit: .3, bay: 2 });
{ const [l, f] = run(...TIP2, ...AW); stone(f, l, 0, B1); ribbon(f, 0, l, B1, 4, F); cap(f, l, A, { out: .5 }); }
{ const [l, f] = run(...AW, ...W0); stone(f, l, 0, L1); ribbon(f, 0, l, L1, 3, F); cap(f, l, A, { out: .5 }); }
{ const [l, f] = run(...N1, ...TIP); stone(f, l, 0, B1); ribbon(f, 0, l, B1, 4, F, { lit: .16 }); cap(f, l, A, { out: .5 }); }
{ const [l, f] = run(...W0, ...N1); ribbon(f, 0, l, P, 1, F); cap(f, l, A); }
deck([N1, TIP, TIP2, AW, W0], A, roof);
deck([N0, N1, W0, W1, W2, W3, S0, S1, S2, E1, E0, EN], P, 0x7d7c74);

// North front: a three-storey glazed lobby with the entrance at basement level.
const [LN, nf] = run(...N0, ...N1), M = 38, H = 15.5;
bar(b, nf, 0, LN, 0, B1, -.4, .1, basalt);
for (const [p, q] of [[0, M - H], [M + H, LN]]) { ribbon(nf, p, q, L1, 2, F, { lit: .16 }); curtainWall(b, nf, p + .7, q - .7, B1 + .1, L1 - .8, { cols: Math.round((q - p) / 1.9), rows: 1, glass, frame, lit: .4, d: -.3, bar: .07, depth: .12 }); bar(b, nf, p, q, L1 - .8, L1, -.32, .02, wall); for (const [a, c] of [[p, p + .7], [q - .7, q]]) bar(b, nf, a, c, B1, L1, -.32, .1, basalt); }
{ const [f] = [(u, y, d = 0) => nf(M + u, y, d)], top = P + 1.7;
  curtainWall(b, f, -H + 1.3, H - 1.3, B1 + .1, P - .3, { cols: 14, rows: 7, glass, frame, lit: .32, d: .15, bar: .08, depth: .16 });
  for (const s of BOTH) { bar(b, f, s * (H - .65) - .65, s * (H - .65) + .65, 0, top, -.4, 1.7, basalt); for (let y = B1 + .6, k = 0; y < top - .4; y += .6, k++) { panel(b, f, s * (H - .65) - .65, s * (H - .65) + .65, y, y + .03, 1.72, basaltD); panel(b, f, s * (H - .65) - .6 + (k % 2) * .5, s * (H - .65) + .1 + (k % 2) * .5, y + .06, y + .56, 1.722, jitter(b, 0x5f6061, .16)); } }
  bar(b, f, -H, H, P - .3, top, -.4, 1.9, white); addQuad(b, f(H, P, -.4), f(-H, P, -.4), f(-H, top, -.4), f(H, top, -.4), white); bar(b, f, -H - .3, H + .3, top, top + .2, -.6, 2.6, wallD);
  for (let u = -H + 2.3; u < H - 1; u += 2.2) bar(b, f, u - .05, u + .05, B1 + 4.4, P - .3, .3, .95, wood);   // sun fins
  signText(b, f, '제주대학교병원', 0, P + .02, 1.35, { d: 1.94, hex: sea, bucket: GLOW, w: .15, gap: .32 });
  for (const c of [-3.4, 3.4]) { bar(b, f, c - 2, c + 2, B1 + .04, B1 + 3, .2, .7, frame); for (const s of BOTH) { panel(b, f, c + (s < 0 ? -1.85 : .05), c + (s < 0 ? -.05 : 1.85), B1 + .1, B1 + 2.65, .725, 0x8b9ca0, GLOW); bar(b, f, c + s * .15 - .03, c + s * .15 + .03, B1 + .8, B1 + 1.7, .72, .79, HUE.steel); } panel(b, f, c - 1.8, c + 1.8, B1 + 1.35, B1 + 1.43, .75, 0xb9bdb8); }
  // Canopy, set-down lane and the paved outer yard.
  const y = B1 + 3.6, D = 8; bar(b, f, -11, 11, y, y + .6, .3, D, white); addQuad(b, f(-11, y - .01, D), f(-11, y - .01, .3), f(11, y - .01, .3), f(11, y - .01, D), wood); panel(b, f, -11, 11, y + .08, y + .16, D + .02, sea);
  for (const u of [-9, -3, 3, 9]) { const p = f(u, 0, D - 1); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: B1 - .8, y1: y, r0: .24, r1: .24, sides: 10, hex: 0x9d9e99 }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: B1 - .8, y1: B1 + .5, r0: .4, r1: .36, sides: 10, hex: basaltD }); }
  for (const u of [-6, 0, 6]) for (const d of [2.5, 5.5]) addQuad(b, f(u - .8, y - .03, d + .3), f(u - .8, y - .03, d), f(u + .8, y - .03, d), f(u + .8, y - .03, d + .3), 0xeadfc4, GLOW);
}
const cx = N0[0] + M;
paving(b, cx - 17, cx + 17, 62.2, 65.4, B1 + .02, { size: 1.6, hex: 0x7f7e7a }); addBox(b, cx - 17, cx + 17, 0, B1 - .02, 61, 65.4, basaltD); addBox(b, cx - 17, cx + 17, 0, B1 - .13, 65.4, 70.6, 0x5c5d5e);
for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) { const x = cx - 9.8 + i * 2.8; addPolyFrustum(b, { cx: x, cz: 65.1, y0: B1, y1: B1 + .85, r0: .08, r1: .08, sides: 8, hex: 0x55595a }); addPolyFrustum(b, { cx: x, cz: 65.1, y0: B1 + .64, y1: B1 + .74, r0: .086, r1: .086, sides: 8, hex: 0xb5a04a }); }
for (const x of [cx - 13.5, cx + 13.5]) { addBox(b, x - 1.1, x + 1.1, B1 + .38, B1 + .46, 62.9, 63.4, HUE.woodPale, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .85 - .05, x + s * .85 + .05, B1, B1 + .38, 62.95, 63.35, frame); }
// Low field walls of loose basalt lead in from both sides, after the old lane into a Jeju house.
function fieldWall(pts) { for (let i = 1; i < pts.length; i++) for (const s of [1, -1]) { const [p, q] = s > 0 ? [pts[i - 1], pts[i]] : [pts[i], pts[i - 1]], [l, f] = run(...p, ...q); let u = 0; bar(b, f, 0, l, 0, B1 - .2, 0, .3, basaltD);
  for (let k = 0; k < 3; k++) for (u = -(k % 2) * .4; u < l;) { const w = .7 + b.rng() * .5, a = Math.max(0, u), c = Math.min(l, u + w - .05), y = B1 - .2 + k * .4; if (c > a + .1) { panel(b, f, a, c, y, y + .37 + b.rng() * .04, .26 + b.rng() * .08, jitter(b, 0x5a5b5c, .2)); if (k === 2 && s > 0) addQuad(b, f(a, y + .38, .3), f(c, y + .38, .3), f(c, y + .38, -.3), f(a, y + .38, -.3), jitter(b, 0x67686a, .15)); } u += w; } panel(b, f, 0, l, B1 - .2, B1 + .95, .22, 0x353637); } }
fieldWall([[cx + 17.6, 63], [cx + 18.4, 67], [cx + 21, 71]]); fieldWall([[cx - 21.5, 71.5], [cx - 18.6, 67.5], [cx - 17.7, 63.4]]);
for (const s of BOTH) for (let i = 0; i < 1; i++) addBlob(b, { x: cx + s * 22, y: B1 - .1, z: 64.8, rx: 1.7, ry: .75, rz: .9, midHex: i % 2 ? 0x46573a : 0x55603c, jit: .3, seed: 11 + i * 5 + s });

// Roof light over the inner street, and the garden court between the wards.
const G0 = [6, 57], G1 = [15, -46], gl = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]), gt = [(G1[0] - G0[0]) / gl, (G1[1] - G0[1]) / gl], gp = (s, d, y) => [G0[0] + gt[0] * s - gt[1] * d, y, G0[1] + gt[1] * s + gt[0] * d];
for (const s of BOTH) { const f = (u, y, d = 0) => s > 0 ? gp(u, 2.6 + d, y) : gp(gl - u, -2.6 - d, y); bar(b, f, 0, gl, P, P + .9, -.2, 0, white);
  const n = 34; for (let i = 0; i < n; i++) { const a = i * gl / n + .06, c = (i + 1) * gl / n - .06, v = (u, d, y) => s > 0 ? gp(u, d, y) : gp(gl - u, -d, y); addQuad(b, v(a, 2.6, P + .92), v(c, 2.6, P + .92), v(c, .08, P + 2.3), v(a, .08, P + 2.3), jitter(b, 0x64808c, .12), i % 4 === 1 ? GLOW : 0); }
  const v = (u, d, y) => s > 0 ? gp(u, d, y) : gp(gl - u, -d, y); addQuad(b, v(0, 2.6, P + .88), v(gl, 2.6, P + .88), v(gl, 0, P + 2.3), v(0, 0, P + 2.3), 0x7b898e); }
addTri(b, gp(0, 2.6, P + .9), gp(0, -2.6, P + .9), gp(0, 0, P + 2.3), white); addTri(b, gp(gl, -2.6, P + .9), gp(gl, 2.6, P + .9), gp(gl, 0, P + 2.3), white);
for (const [x, z, w, d] of [[-9, 34, 9, 6], [-4, 18, 8, 7], [1, 0, 8, 8], [6, -18, 6, 8], [24, 14, 8, 8], [27, -6, 8, 9], [23, -26, 7, 9]]) { addBox(b, x - w / 2, x + w / 2, P, P + .45, z - d / 2, z + d / 2, basalt); flat(x - w / 2 + .3, x + w / 2 - .3, z - d / 2 + .3, z + d / 2 - .3, P + .47, 0x6d6845); for (let i = 0; i < 2; i++) addBlob(b, { x: x - w * .2 + i * w * .4, y: P + .7, z: z + (i ? 1 : -1) * d * .2, rx: 1.2, ry: .8, rz: 1.1, sub: 0, midHex: i ? 0x4a5a3c : 0x5d5f3d, jit: .3, seed: 40 + i * 3 + w }); addBox(b, x + w / 2 + .4, x + w / 2 + .9, P + .38, P + .46, z - 1.2, z + 1.2, HUE.woodPale); }

// Lift rooms and air plant.
for (const [x, z, w, d, y, h] of [[-19.4, 5.2, 8, 9, T, 3.4], [46, -8, 9, 12, T, 3.4], [18, -72, 12, 9, T, 3.4], [49, 48, 9, 12, A, 3]]) { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, wall); addBox(b, x - w / 2 - .25, x + w / 2 + .25, y + h, y + h + .22, z - d / 2 - .25, z + d / 2 + .25, white, 0, { bottom: true }); for (const u of [-1.5, 1.5]) panel(b, wallFrame('front', d / 2, x, z), u - .8, u + .8, y + 1.1, y + 2.1, .03, glass); }
function plant(x, z, y, w = 2.8, d = 2.1, h = 2) { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0x9ba09f); for (let k = 0; k < 3; k++) for (const [s, q, l] of [['front', d / 2, w], ['left', w / 2, d]]) panel(b, wallFrame(s, q, x, z), -l * .42, l * .42, y + .5 + k * .4, y + .68 + k * .4, .03, 0x5c6365); addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h + .3, r0: d * .36, r1: d * .36, sides: 10, hex: 0x656c6e }); }
for (const [x, z, y] of [[-26, 23, T], [-23.5, 16, T], [40, -34, T], [49, 72, A]]) plant(x, z, y);
await finishModel(b, id, { quantum: .004, fine: 1 });
